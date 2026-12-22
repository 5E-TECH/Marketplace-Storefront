"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import {
  cleanCode, CODE_LENGTH, EXPIRED_TEXT, FALLBACK_WAIT_SECONDS, formatWait, invalidCodeText, isFullCode, LOGIN_REASONS, LOGIN_TEXTS,
  loginFailure, rateText, RESEND_SECONDS, type LoginFailure, type LoginReason,
} from "@/lib/customer-auth";
import { PHONE_TEXTS, toE164 } from "@/lib/phone";
import { customerService } from "@/services/customer.service";
import { PhoneField } from "../form/phone-field";
import { describedBy, FieldError } from "../form/text-field";
import { AlertIcon, CheckIcon, ChevronLeftIcon, MessageIcon } from "../icons";

type Step = "phone" | "code";

const failureOf = (error: unknown): LoginFailure => error instanceof ApiError
  ? loginFailure(["network", "timeout", "aborted"].includes(error.kind) ? 0 : error.status, error.details)
  : { kind: "server" };

/** Soniyalar sanog‘i: muddat (ms) berilsa har soniya yangilanadi. */
function useSecondsLeft(deadline: number | null, now: number, setNow: (value: number) => void): number {
  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline, setNow]);
  return deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
}

/**
 * Kirish (sahifa №22, holatlar: telefon, kod, xato, muddati o‘tgan, blok, SMS kelmadi). Telefon → `POST
 * /customer/auth/otp` → kod → `POST /customer/auth/verify` (route handler tokenni HttpOnly cookie’ga yozadi) → kabinet.
 * Qayta yuborish — 60 soniyadan keyin (backend: raqamga daqiqasiga 1 ta kod); blok — qolgan vaqt bilan.
 */
export function LoginView({ next, reason }: { next: string; reason: LoginReason | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [digits, setDigits] = useState("");
  const [code, setCode] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [now, setNow] = useState(0);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const [entered, setEntered] = useState(false);
  const resendLeft = useSecondsLeft(resendAt, now, setNow);
  const blockedLeft = useSecondsLeft(blockedUntil, now, setNow);
  const blocked = blockedUntil !== null && blockedLeft > 0;
  const codeInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const phone = toE164(digits);

  const wait = (seconds: number, set: (value: number) => void) => {
    const current = Date.now();
    setNow(current);
    set(current + seconds * 1000);
  };

  const fail = (failure: LoginFailure, at: Step) => {
    if (failure.kind === "blocked") return wait(failure.retryAfter, setBlockedUntil);
    if (failure.kind === "operator") return setPhoneError(PHONE_TEXTS.operator);
    if (failure.kind === "phone") return setPhoneError(PHONE_TEXTS.incomplete);
    if (failure.kind === "invalid") return setCodeError(invalidCodeText(failure.attemptsLeft));
    if (failure.kind === "code") return setCodeError(LOGIN_TEXTS.codeIncomplete);
    if (failure.kind === "expired") { setResendAt(null); return setCodeError(EXPIRED_TEXT); }
    if (failure.kind === "rate") {
      // Raqam chegarasi: avvalgi kod hali amal qiladi — kod qadamiga o‘tib, uni kiritish mumkin.
      if (failure.retryAfter && at === "phone") { setStep("code"); wait(failure.retryAfter, setResendAt); return setNotice(rateText(failure.retryAfter)); }
      if (at === "code") wait(failure.retryAfter ?? FALLBACK_WAIT_SECONDS, setResendAt);
      return setAlert(rateText(at === "code" ? null : failure.retryAfter));
    }
    setAlert(failure.kind === "network" ? LOGIN_TEXTS.network : LOGIN_TEXTS.server);
  };

  const send = async (at: Step) => {
    if (busy || !phone) return;
    setBusy("send");
    setAlert(null);
    setNotice(null);
    setPhoneError(null);
    try {
      const sent = await customerService.sendCode(phone);
      wait(RESEND_SECONDS, setResendAt);
      setCode("");
      setCodeError(null);
      if (at === "code") setNotice(LOGIN_TEXTS.resent);
      else if (sent.delivery === "DELAYED") setNotice(LOGIN_TEXTS.codeDelayed);
      setStep("code");
      requestAnimationFrame(() => codeInput.current?.focus());
    } catch (error) {
      fail(failureOf(error), at);
    } finally {
      setBusy(null);
    }
  };

  const submitPhone = (event: FormEvent) => {
    event.preventDefault();
    if (!phone) { setPhoneError(PHONE_TEXTS.incomplete); phoneInput.current?.focus(); return; }
    void send("phone");
  };

  const submitCode = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !phone || blocked) return;
    if (!isFullCode(code)) { setCodeError(LOGIN_TEXTS.codeIncomplete); codeInput.current?.focus(); return; }
    setBusy("verify");
    setAlert(null);
    setNotice(null);
    setCodeError(null);
    try {
      await customerService.verifyCode(phone, code);
      setEntered(true);
      router.replace(next);
      router.refresh();
    } catch (error) {
      fail(failureOf(error), "code");
      codeInput.current?.focus();
    } finally {
      setBusy(null);
    }
  };

  const changePhone = () => {
    setStep("phone");
    setCode("");
    setCodeError(null);
    setNotice(null);
    setAlert(null);
    setBlockedUntil(null);
    requestAnimationFrame(() => phoneInput.current?.focus());
  };

  const reasonBox = reason && step === "phone" && <p className="login__reason" role="status">{LOGIN_REASONS[reason]}</p>;
  const alertBox = alert && <div className="alert-box login__alert" role="alert"><AlertIcon/><span>{alert}</span></div>;

  if (blocked) return <div className="wrap login">
    <section className="notice-card login__blocked" aria-labelledby="blok">
      <h1 className="notice-card__title" id="blok"><AlertIcon size={24}/><span>{LOGIN_TEXTS.blockedTitle}</span></h1>
      <p role="timer" aria-live="off">{LOGIN_TEXTS.blockedText(formatWait(blockedLeft))}</p>
    </section>
    <button className="btn btn--block login__secondary" type="button" onClick={changePhone}>{LOGIN_TEXTS.changePhone}</button>
  </div>;

  if (step === "phone") return <div className="wrap login">
    {reasonBox}
    <h1>{LOGIN_TEXTS.title}</h1>
    <p className="login__lead">{LOGIN_TEXTS.lead}</p>
    <form className="login__form" noValidate onSubmit={submitPhone}>
      <PhoneField ref={phoneInput} id="kirish-telefon" digits={digits} error={phoneError} autoFocus
        onChange={(value) => { setDigits(value); if (phoneError) setPhoneError(null); }}/>
      {alertBox}
      <button className="btn btn--primary btn--block login__submit" type="submit" disabled={busy !== null} aria-busy={busy === "send" || undefined}>
        {busy === "send" ? LOGIN_TEXTS.sendingCode : LOGIN_TEXTS.getCode}
      </button>
    </form>
  </div>;

  return <div className="wrap login">
    <button className="login__back" type="button" onClick={changePhone}><ChevronLeftIcon size={20}/><span>{LOGIN_TEXTS.changePhone}</span></button>
    <h1>{LOGIN_TEXTS.codeTitle}</h1>
    <p className="login__lead">{phone ? LOGIN_TEXTS.codeSent(phone) : null}</p>
    {notice && <p className="login__notice" role="status"><CheckIcon size={20} width={2.2}/><span>{notice}</span></p>}
    <form className="login__form" noValidate onSubmit={(event) => void submitCode(event)}>
      <div className="field">
        <label className="field__label" htmlFor="kirish-kod">{LOGIN_TEXTS.codeLabel}</label>
        <div className={`input-box login__code${codeError ? " is-invalid" : ""}`}>
          <input id="kirish-kod" ref={codeInput} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={CODE_LENGTH}
            placeholder="______" value={code} aria-invalid={codeError ? true : undefined} aria-describedby={describedBy("kirish-kod", codeError, LOGIN_TEXTS.codeHint)}
            onChange={(event) => { setCode(cleanCode(event.target.value)); if (codeError) setCodeError(null); }}/>
        </div>
        {codeError && <FieldError id="kirish-kod" error={codeError}/>}
        <p className="field__hint" id="kirish-kod-izoh">{LOGIN_TEXTS.codeHint}</p>
      </div>
      {alertBox}
      <button className="btn btn--primary btn--block login__submit" type="submit" disabled={busy !== null || entered} aria-busy={busy === "verify" || entered || undefined}>
        {busy === "verify" || entered ? LOGIN_TEXTS.entering : LOGIN_TEXTS.enter}
      </button>
    </form>
    <button className="btn btn--block login__secondary" type="button" disabled={resendLeft > 0 || busy !== null} aria-busy={busy === "send" || undefined} onClick={() => void send("code")}>
      {resendLeft > 0 ? <span>{LOGIN_TEXTS.resendIn(formatWait(resendLeft))}</span> : LOGIN_TEXTS.resend}
    </button>
    <details className="login__help">
      <summary><MessageIcon size={20}/><span>{LOGIN_TEXTS.noSms}</span></summary>
      <ul>{(phone ? LOGIN_TEXTS.noSmsSteps(phone) : []).map((line) => <li key={line}>{line}</li>)}</ul>
    </details>
  </div>;
}
