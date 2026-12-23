import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadTypeScript, root } from './load-typescript.mjs';

/**
 * SF-09: deploy.sh va rollback.sh mantiqi — soxta `docker` bilan (tests/fixtures/fake-docker.sh), serversiz.
 * Haqiqiy docker bilan xuddi shu oqim CI dagi landing job’ida (`deploy/selftest.sh`).
 */
function stage({ network = true, production = true, apiUrl = 'http://api-gateway:3000/api/v1' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sf09-'));
  const app = path.join(dir, 'app');
  const bin = path.join(dir, 'bin');
  const state = path.join(dir, 'state');
  fs.mkdirSync(path.join(app, 'deploy'), { recursive: true });
  for (const file of ['compose.prod.yaml', 'deploy/lib.sh', 'deploy/deploy.sh', 'deploy/rollback.sh']) fs.copyFileSync(path.join(root, file), path.join(app, file));
  fs.mkdirSync(bin);
  fs.copyFileSync(path.join(root, 'tests/fixtures/fake-docker.sh'), path.join(bin, 'docker'));
  fs.chmodSync(path.join(bin, 'docker'), 0o755);
  for (const sub of ['tags', 'images', 'networks']) fs.mkdirSync(path.join(state, sub), { recursive: true });
  if (network) fs.writeFileSync(path.join(state, 'networks/marketplace_edge'), '');
  if (production) fs.writeFileSync(path.join(app, '.env.production'), 'MAINTENANCE=false\n');
  const read = (file) => (fs.existsSync(path.join(state, file)) ? fs.readFileSync(path.join(state, file), 'utf8') : null);
  const versionOf = (ref) => {
    const id = fs.existsSync(path.join(state, 'images', ref)) ? ref : read(`tags/${ref}`);
    return id === null ? null : read(`images/${id}`);
  };
  const run = (script, version) => {
    if (version !== undefined) fs.writeFileSync(path.join(app, '.env.deploy'), `API_BASE_URL=${apiUrl}\nAPP_VERSION=${version}\n`);
    const result = spawnSync('bash', [`deploy/${script}`], {
      cwd: app,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, FAKE_DOCKER_STATE: state, LANDING_HEALTH_ATTEMPTS: '2', LANDING_HEALTH_DELAY: '0' },
    });
    return { code: result.status, out: `${result.stdout}${result.stderr}` };
  };
  return {
    deploy: (version) => run('deploy.sh', version),
    rollback: () => run('rollback.sh'),
    running: () => (read('container') === null ? null : read(`images/${read('container')}`)),
    versionOf,
    calls: () => read('calls') ?? '',
    breakVersion: (version) => fs.appendFileSync(path.join(state, 'broken'), `${version}\n`),
    failBuild: () => fs.writeFileSync(path.join(state, 'build-fails'), ''),
    imageCount: () => fs.readdirSync(path.join(state, 'images')).length,
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
  };
}

test('TC1: birinchi deploy → yangi versiya ishlaydi, orqaga qaytish tegi yo‘q', (t) => {
  const s = stage();
  t.after(s.cleanup);
  const result = s.deploy('aaa111');
  assert.equal(result.code, 0, result.out);
  assert.match(result.out, /birinchi deploy/);
  assert.match(result.out, /versiya aaa111/);
  assert.equal(s.running(), 'aaa111');
  assert.equal(s.versionOf('marketplace-landing:rollback-previous'), null);
});

test('TC3: ikkinchi deploy ishlayotganini rollback-previous qiladi; rollback.sh oldingi versiyani qaytaradi', (t) => {
  const s = stage();
  t.after(s.cleanup);
  assert.equal(s.deploy('aaa111').code, 0);
  const second = s.deploy('bbb222');
  assert.equal(second.code, 0, second.out);
  assert.equal(s.running(), 'bbb222');
  assert.equal(s.versionOf('marketplace-landing:rollback-previous'), 'aaa111');
  // Teg build’dan OLDIN qo‘yiladi: aks holda :latest allaqachon yangi image bo‘lardi.
  const calls = s.calls().split('\n');
  const lastTag = calls.findLastIndex((line) => line.startsWith('tag ') && line.endsWith('marketplace-landing:rollback-previous'));
  const lastBuild = calls.findLastIndex((line) => / build landing$/.test(line));
  assert.ok(lastTag !== -1 && lastTag < lastBuild, 'rollback-previous build’dan oldin qo‘yilishi kerak');

  const builds = () => s.calls().split('\n').filter((line) => / build landing$/.test(line)).length;
  const buildsBefore = builds();
  const rollback = s.rollback();
  assert.equal(rollback.code, 0, rollback.out);
  assert.match(rollback.out, /versiya bbb222 → versiya aaa111/);
  assert.match(rollback.out, /Orqaga qaytildi: versiya aaa111/);
  assert.equal(s.running(), 'aaa111');
  assert.equal(s.versionOf('marketplace-landing:latest'), 'aaa111');
  assert.equal(builds(), buildsBefore, 'orqaga qaytishda build bo‘lmaydi');

  // Qayta chaqirish xavfsiz: rollback-previous o‘zgarmaydi.
  assert.equal(s.rollback().code, 0);
  assert.equal(s.running(), 'aaa111');
  // Orqaga qaytgandan keyingi deploy odatdagidek: ishlayotgan (aaa111) → rollback-previous.
  assert.equal(s.deploy('ccc333').code, 0);
  assert.equal(s.versionOf('marketplace-landing:rollback-previous'), 'aaa111');
  assert.equal(s.running(), 'ccc333');
});

test('o‘sha versiya qayta deploy qilinsa (job qayta ishga tushirildi) rollback-previous yo‘qolmaydi', (t) => {
  const s = stage();
  t.after(s.cleanup);
  s.deploy('aaa111');
  s.deploy('bbb222');
  const again = s.deploy('bbb222');
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /allaqachon deploy qilingan/);
  assert.equal(s.versionOf('marketplace-landing:rollback-previous'), 'aaa111');
});

test('yangi versiya /healthz da javob bermasa — loglar, avtomatik orqaga qaytish, chiqish kodi 1', (t) => {
  const s = stage();
  t.after(s.cleanup);
  s.deploy('aaa111');
  s.breakVersion('bbb222');
  const result = s.deploy('bbb222');
  assert.equal(result.code, 1, result.out);
  assert.match(result.out, /yangi versiya \(bbb222\) \/healthz da javob bermadi/);
  assert.match(result.out, /soxta konteyner loglari/);
  assert.match(result.out, /Avtomatik orqaga qaytish/);
  assert.equal(s.running(), 'aaa111');
  // Tuzatilgan versiya keyin odatdagidek chiqadi va orqaga qaytish yo‘li sog‘lom versiyaga qaraydi.
  assert.equal(s.deploy('ccc333').code, 0);
  assert.equal(s.versionOf('marketplace-landing:rollback-previous'), 'aaa111');
});

test('build yiqilsa ishlayotgan konteynerga tegilmaydi', (t) => {
  const s = stage();
  t.after(s.cleanup);
  s.deploy('aaa111');
  s.failBuild();
  const ups = () => s.calls().split('\n').filter((line) => / up -d /.test(line)).length;
  const upsBefore = ups();
  const result = s.deploy('bbb222');
  assert.notEqual(result.code, 0);
  assert.match(result.out, /soxta build xatosi/);
  assert.equal(s.running(), 'aaa111');
  assert.equal(ups(), upsBefore, 'build yiqilganda konteyner qayta ko‘tarilmaydi');
});

test('rollback-previous yo‘q (birinchi deploydan keyin) → rollback.sh xato beradi, konteyner o‘zgarmaydi', (t) => {
  const s = stage();
  t.after(s.cleanup);
  s.deploy('aaa111');
  const result = s.rollback();
  assert.equal(result.code, 1);
  assert.match(result.out, /rollback-previous yo‘q/);
  assert.equal(s.running(), 'aaa111');
});

test('eski image’lar tozalanadi, joriy va rollback-previous saqlanadi', (t) => {
  const s = stage();
  t.after(s.cleanup);
  for (const version of ['aaa111', 'bbb222', 'ccc333', 'ddd444']) assert.equal(s.deploy(version).code, 0);
  assert.equal(s.imageCount(), 2);
  assert.equal(s.versionOf('marketplace-landing:rollback-previous'), 'ccc333');
});

test('tayyorgarlik yetishmasa deploy boshlanmaydi: .env.production, tarmoq, API_BASE_URL', (t) => {
  for (const [options, message] of [
    [{ production: false }, /\.env\.production yo‘q/],
    [{ network: false }, /marketplace_edge tarmog‘i yo‘q/],
    [{ apiUrl: '' }, /API_BASE_URL bo‘sh/],
  ]) {
    const s = stage(options);
    t.after(s.cleanup);
    const result = s.deploy('aaa111');
    assert.equal(result.code, 1, result.out);
    assert.match(result.out, message);
    assert.doesNotMatch(s.calls(), /build|up /);
  }
});

test('compose.prod.yaml: prodda mock yo‘q, tashqi port yo‘q, marketplace_edge da `landing` nomi bilan', () => {
  const compose = fs.readFileSync(path.join(root, 'compose.prod.yaml'), 'utf8');
  assert.match(compose, /^\s+MOCK_API: "false"$/m);
  assert.doesNotMatch(compose, /^\s+ports:/m);
  assert.match(compose, /name: \$\{LANDING_EDGE_NETWORK:-marketplace_edge\}/);
  assert.match(compose, /aliases:\n\s+- landing\n/);
  assert.match(compose, /image: \$\{LANDING_IMAGE:-marketplace-landing\}:latest/);
});

test('CI: deploy-landing faqat main ga push’da, check va landing o‘tgandan keyin; serverdagi papka bir xil', () => {
  const ci = fs.readFileSync(path.join(root, '../.github/workflows/ci.yml'), 'utf8');
  const job = ci.slice(ci.indexOf('\n  deploy-landing:'));
  assert.ok(job.length > 1, 'deploy-landing job’i yo‘q');
  assert.match(job, /needs: \[check, landing, deploy-production\]/);
  assert.match(job, /github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /needs\.check\.result == 'success' && needs\.landing\.result == 'success'/);
  assert.match(job, /\/home\/deploy\/marketplace-landing\/"/);
  assert.match(job, /bash \/home\/deploy\/marketplace-landing\/deploy\/deploy\.sh/);
  assert.match(ci, /bash deploy\/selftest\.sh/);
});

test('/healthz: versiya APP_VERSION dan (bo‘sh — dev), backendsiz, keshlanmaydi', async (t) => {
  const { GET } = loadTypeScript('src/app/healthz/route.ts');
  const saved = process.env.APP_VERSION;
  t.after(() => { if (saved === undefined) delete process.env.APP_VERSION; else process.env.APP_VERSION = saved; });
  process.env.APP_VERSION = 'abc123def456';
  const response = GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { status: 'ok', service: 'landing', version: 'abc123def456' });
  process.env.APP_VERSION = '  ';
  assert.equal((await GET().json()).version, 'dev');
  delete process.env.APP_VERSION;
  assert.equal((await GET().json()).version, 'dev');
});
