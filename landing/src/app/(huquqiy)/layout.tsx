import "./legal.css";

/**
 * SF-07 huquqiy sahifalar (`/oferta`, `/maxfiylik`, `/qaytarish`) — sotuvchi sahifasi domenida. Uslublar shu
 * guruhda: sotuvchi sahifasining HTML ichidagi CSS i (SF-03 `inlineCss`) kattalashmaydi. Statik sahifalar.
 */
export default function LegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
