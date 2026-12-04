import { Price } from "./ui";

/**
 * Savat hisobi. Yetkazish narxi posilka og‘irligi va manzilga bog‘liq — buyurtma berishda hisoblanadi.
 * Mehmon buyurtmasi (ism, telefon, manzil) SF-05 da; eski checkout olib tashlangan (SF-04).
 */
export function CartSummary({ quantity, subtotal }: { quantity: number; subtotal: number }) {
  return <aside className="order-summary" data-testid="cart-summary">
    <h2>Hisob</h2>
    <p><span>Tovarlar ({quantity})</span><b><Price value={subtotal}/></b></p>
    <p><span>Yetkazish</span><b>Bitta posilka</b></p>
    <hr/>
    <p className="order-total"><span>Tovarlar jami</span><Price value={subtotal}/></p>
    <button className="button button--primary" type="button" disabled>Buyurtma berish</button>
    <small>Buyurtma berish keyingi bosqichda ochiladi: ism, telefon va manzil bilan, kirishsiz.</small>
  </aside>;
}
