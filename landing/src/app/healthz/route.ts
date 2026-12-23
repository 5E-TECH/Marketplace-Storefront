/**
 * Konteyner sog‘ligi: Docker healthcheck, deploy (`deploy/deploy.sh`) va monitor (`MONITOR_LANDING_URL`) shu manzilni so‘raydi.
 * Do‘kon saytidagi kabi backendga murojaat qilmaydi (`../src/app/healthz/route.ts`).
 *
 * SF-09: `version` — image qaysi commit’dan qurilgani (Dockerfile `APP_VERSION`). Deploy yangi versiya chiqqanini,
 * orqaga qaytish esa oldingi versiya qaytganini shu bilan tasdiqlaydi. Lokal va CI build’da — `dev`.
 * Javob keshlanmaydi: CDN eski javobni bersa, monitor to‘xtagan sahifani sog‘lom deb o‘ylardi.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { status: "ok", service: "landing", version: process.env.APP_VERSION?.trim() || "dev" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
