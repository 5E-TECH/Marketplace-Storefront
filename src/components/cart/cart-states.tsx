"use client";

import { AlertIcon, RetryIcon, SpinnerIcon } from "../icons";

/** «Savat yuklanmoqda…» (savat-7): savat va qatorlar narxi kelguncha — savat va rasmiylashtirishda bir xil. */
export function CartLoading() {
  return <div className="wrap cart-loading">
    <p className="cart-loading__status" role="status"><SpinnerIcon className="spinner"/>Savat yuklanmoqda…</p>
    <div className="cart-loading__body" aria-hidden="true">
      <div className="cart-loading__list">{[0, 1].map((row) => <div className="cart-loading__row" key={row}>
        <i className="cart-loading__thumb"/><span><i/><i/></span><i className="cart-loading__stepper"/>
      </div>)}</div>
      <div className="cart-loading__sum"><i/><i/><i/><i/></div>
    </div>
  </div>;
}

/** «Savatni yuklab bo‘lmadi» (savat-6) va «Qayta urinish». */
export function CartLoadFailed({ loading, onRetry }: { loading: boolean; onRetry: () => void }) {
  return <div className="wrap cart-state">
    <div className="alert-box" role="alert"><AlertIcon/><span>Savatni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.</span></div>
    <button className="btn btn--block cart-state__retry" type="button" disabled={loading} aria-busy={loading || undefined} onClick={onRetry}>
      <RetryIcon size={18}/>Qayta urinish
    </button>
  </div>;
}
