import Link from "next/link";
import { AlertIcon } from "../icons";

export type AddFailure = "unavailable" | "failed";

/** sf-sayt-mahsulot mah-7 va mah-8 matnlari [taklif]. */
export const ADD_ERRORS: Record<AddFailure, string> = {
  unavailable: "Bu tovar hozir sotuvda emas — savatga qo‘shilmadi.",
  failed: "Savatga qo‘shib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
};

/**
 * «Savatga» yoki «Buyurtma berish» xatosi — shu tugma yoki qator ostida (popup emas). Tugma o‘z holida qoladi:
 * yana bosish — qayta urinish. `otherHref` — «Buyurtma berish» ostida «Boshqa tovarlarni ko‘rish» (mah-7).
 */
export function AddError({ reason, otherHref }: { reason: AddFailure; otherHref?: string }) {
  return <>
    <div className="alert-box add-error" role="alert"><AlertIcon/><span>{ADD_ERRORS[reason]}</span></div>
    {reason === "unavailable" && otherHref && <Link className="btn btn--block add-error__other" href={otherHref}>Boshqa tovarlarni ko‘rish</Link>}
  </>;
}
