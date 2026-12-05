import type { TrustIcon } from "@/lib/site";
import { TRUST_SHORT } from "@/lib/site";
import { BoxIcon, CheckIcon, NoCardIcon, PhoneIcon } from "./icons";

/**
 * Ishonch belgisi: to‘lov — yashil «check» (2.2), qolgani kulrang chiziq 1.8 (S2-bosh, S2-katalog). Savatdagi kichik
 * 16 px qatorda chiziq qalinroq: 2.5 va 2 (sf-sayt-savat).
 */
export function TrustIconView({ icon, size = 20 }: { icon: TrustIcon; size?: number }) {
  const small = size <= 16;
  if (icon === "check") return <CheckIcon size={size} width={small ? 2.5 : 2.2} className="trust-icon trust-icon--ok"/>;
  const Icon = icon === "box" ? BoxIcon : icon === "phone" ? PhoneIcon : NoCardIcon;
  return <Icon size={size} width={small ? 2 : 1.8} className="trust-icon"/>;
}

/** Ishonch qatori (S2-katalog `ishonch`, savat, mahsulot): 4 ta qisqa fakt. */
export function TrustRow({ className, size }: { className?: string; size?: number }) {
  return <ul className={`trust-row${className ? ` ${className}` : ""}`} aria-label="Xarid shartlari">
    {TRUST_SHORT.map((item) => <li key={item.icon}><TrustIconView icon={item.icon} size={size}/><span>{item.text}</span></li>)}
  </ul>;
}
