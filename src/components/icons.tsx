/**
 * Chiziqli belgilar S2 taxtalaridan (sf-tizim, sf-karkas, S2-*, sf-sayt-*): viewBox 24, yumaloq uchlar, `fill:none`.
 * Yo‘llar taxtalardagi `<path d>` bilan harfma-harf bir xil — lucide o‘rniga, chunki taxta chizig‘i boshqacha.
 */
type IconProps = { size?: number; width?: number; className?: string };

function Svg({ size = 20, width = 2, className, children }: IconProps & { children: React.ReactNode }) {
  return <svg className={`icon${className ? ` ${className}` : ""}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}

export const SearchIcon = (p: IconProps) => <Svg {...p}><path d="M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0zM20 20l-3.8-3.8"/></Svg>;
export const CartIcon = (p: IconProps) => <Svg size={22} {...p}><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.2L20 8H6M8.6 20a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0zM15.6 20a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0z"/></Svg>;
export const CheckIcon = (p: IconProps) => <Svg width={2.5} {...p}><path d="M5 12.5l4.5 4.5L19 7.5"/></Svg>;
export const BoxIcon = (p: IconProps) => <Svg {...p}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></Svg>;
export const PhoneIcon = (p: IconProps) => <Svg {...p}><path d="M6.5 3.5h3l1.5 5-2 1.5a12 12 0 0 0 5 5l1.5-2 5 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/></Svg>;
export const NoCardIcon = (p: IconProps) => <Svg {...p}><path d="M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM3 10h18M4 3l16 18"/></Svg>;
export const TruckIcon = (p: IconProps) => <Svg {...p}><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></Svg>;
export const PlusIcon = (p: IconProps) => <Svg {...p}><path d="M12 5v14M5 12h14"/></Svg>;
export const MinusIcon = (p: IconProps) => <Svg {...p}><path d="M5 12h14"/></Svg>;
export const ChevronRightIcon = (p: IconProps) => <Svg {...p}><path d="M9 5l7 7-7 7"/></Svg>;
export const ChevronLeftIcon = (p: IconProps) => <Svg {...p}><path d="M15 5l-7 7 7 7"/></Svg>;
export const ChevronDownIcon = (p: IconProps) => <Svg {...p}><path d="M6 9l6 6 6-6"/></Svg>;
export const CloseIcon = (p: IconProps) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18"/></Svg>;
export const AlertIcon = (p: IconProps) => <Svg {...p}><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0zM12 7.5v5M12 16h.01"/></Svg>;
export const SpinnerIcon = (p: IconProps) => <Svg {...p}><path d="M21 12a9 9 0 1 1-6.2-8.56"/></Svg>;
export const RetryIcon = (p: IconProps) => <Svg {...p}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/></Svg>;
export const FilterIcon = (p: IconProps) => <Svg {...p}><path d="M4 6h16M7 12h10M10 18h4"/></Svg>;
export const PauseIcon = (p: IconProps) => <Svg {...p}><path d="M9 6v12M15 6v12"/></Svg>;
export const PlayIcon = (p: IconProps) => <Svg {...p}><path d="M8 5.5v13l10.5-6.5z"/></Svg>;
export const CameraIcon = (p: IconProps) => <Svg {...p}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM8.5 13a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0z"/></Svg>;
export const ShareIcon = (p: IconProps) => <Svg {...p}><path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/></Svg>;
export const TelegramIcon = (p: IconProps) => <Svg {...p}><path d="M21 3L3 10.5l7 3 3 7.5z"/><path d="M10 13.5L21 3"/></Svg>;
export const LinkIcon = (p: IconProps) => <Svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></Svg>;
export const BellIcon = (p: IconProps) => <Svg {...p}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/></Svg>;
export const MessageIcon = (p: IconProps) => <Svg {...p}><path d="M4 5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 3.5V6a1 1 0 0 1 1-1zM8 10h8M8 13.5h5"/></Svg>;
export const TrashIcon = (p: IconProps) => <Svg {...p}><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/></Svg>;
export const PrintIcon = (p: IconProps) => <Svg {...p}><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/></Svg>;
