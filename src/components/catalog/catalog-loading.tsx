import { SpinnerIcon } from "../icons";

/** Skelet karta: rasm, ikki qator va tugma o‘rni (S2-katalog.holatlar 8–9, sf-sayt-qidiruv qid-2). */
export function SkeletonCards({ count }: { count: number }) {
  return <>{Array.from({ length: Math.max(0, count) }, (_, index) => <div className="loading-card" aria-hidden="true" key={`skeleton-${index}`}>
    <i className="loading-card__image"/><i className="loading-card__line"/><i className="loading-card__line loading-card__line--short"/><i className="loading-card__button"/>
  </div>)}</>;
}

/** Ro‘yxat yuklanmoqda: «Tovarlar yuklanmoqda…» yoki «Qidirilmoqda…» va to‘r o‘rnida skelet. */
export function CatalogLoading({ label }: { label: string }) {
  return <div className="catalog-loading" role="status">
    <p className="catalog-status"><SpinnerIcon className="spinner"/>{label}</p>
    <div className="product-grid catalog-grid" aria-hidden="true"><SkeletonCards count={8}/></div>
  </div>;
}

/** Sahifaga birinchi kirish (route `loading.tsx`): sarlavha va qidiruv joyida, kontent o‘rnida skelet. */
export function CatalogRouteLoading({ label }: { label: string }) {
  return <main className="catalog catalog--route-loading"><div className="wrap"><CatalogLoading label={label}/></div></main>;
}
