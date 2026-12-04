import { Banknote, Package, PhoneCall, Truck } from "lucide-react";
import { Container } from "./ui";

/**
 * Bosh sahifadagi xarid afzalliklari — lid-sotuv modeli (SF-04): operator tasdiqlaydi, hamma tovar bitta posilkada,
 * to'lov qabul qilganda. Kabinetdagi buyurtma kuzatuvi va onlayn qaytarish olib tashlangan.
 */
const items = [
  { icon: Truck, title: "O‘zbekiston bo‘ylab yetkazish", text: "Elchi Pochta olib boradi" },
  { icon: Banknote, title: "Qabul qilganda to‘lash", text: "Naqd yoki kuryer terminali orqali" },
  { icon: PhoneCall, title: "Operator tasdiqlaydi", text: "Qo‘ng‘iroq yoki SMS orqali" },
  { icon: Package, title: "Hammasi bitta posilkada", text: "Yetkazish bir marta, og‘irlikka qarab" },
] as const;

export function ServiceHighlights() {
  return <Container><ul className="service-highlights" aria-label="Elchi Market afzalliklari">
    {items.map(({ icon: Icon, title, text }) => <li key={title}><span aria-hidden><Icon/></span><div><b>{title}</b><small>{text}</small></div></li>)}
  </ul></Container>;
}
