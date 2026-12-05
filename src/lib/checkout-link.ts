/**
 * Mahsulot sahifasidagi «Markazgacha / Eshikkacha» tanlovi rasmiylashtirishga shu parametr bilan o‘tadi
 * (S2-mahsulot → sf-sayt-rasmiylashtirish): `?yetkazish=eshik`; markaz — standart, parametrsiz.
 */
export type DeliveryMode = "markaz" | "eshik";
export const DELIVERY_PARAM = "yetkazish";

export const checkoutHref = (mode?: DeliveryMode) => mode === "eshik" ? `/buyurtma?${DELIVERY_PARAM}=eshik` : "/buyurtma";
export const parseDeliveryMode = (value: string | string[] | undefined): DeliveryMode => (Array.isArray(value) ? value[0] : value) === "eshik" ? "eshik" : "markaz";
