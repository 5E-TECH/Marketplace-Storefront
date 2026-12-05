"use client";

import Image from "next/image";
import { useRef, useState, type MouseEvent } from "react";
import { getSafeImageSrc } from "@/lib/product-storage";
import { CameraIcon, PlayIcon } from "../icons";

const PLACEHOLDER = "/placeholder-product.svg";
const SIZES = "(max-width: 767px) 100vw, (max-width: 1023px) 520px, 640px";
/** Video havolasi saytning o‘zida o‘ynamaydigan xizmatga (YouTube) olib borsa — yangi oynada ochiladi. */
const EXTERNAL_VIDEO = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//i;

type Slide = { id: string; kind: "image"; src: string; alt: string } | { id: string; kind: "empty" } | { id: "video"; kind: "video"; src: string };

/**
 * Rasm va video (S2-mahsulot): yonma-yon aylantiriladigan lenta, har slaydda «1 / 4». Kompyuterda pastida 4 ustunli
 * kichik rasmlar va «Video» katagi; planshet va telefonda birinchi slaydda «Video» tugmasi. Rasm yo‘q bo‘lsa — kamera
 * belgisi. Qoldiq 0 da rasm xira va kulrang (sf-sayt-mahsulot mah-1).
 */
export function ProductGallery({ name, images, videoUrl, muted = false }: { name: string; images: string[]; videoUrl?: string; muted?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const photos = images.filter((src) => src && src !== PLACEHOLDER);
  const slides: Slide[] = [
    ...(photos.length ? photos.map((src, index): Slide => ({ id: `rasm-${index + 1}`, kind: "image", src, alt: index === 0 ? name : `${name}: ${index + 1}-rasm` })) : [{ id: "rasm-1", kind: "empty" } as Slide]),
    ...(videoUrl ? [{ id: "video", kind: "video", src: videoUrl } as Slide] : []),
  ];
  const external = videoUrl ? EXTERNAL_VIDEO.test(videoUrl) : false;
  const poster = photos[0] ? getSafeImageSrc(photos[0]) : undefined;

  // Havola JS siz ham slaydga olib boradi; JS bilan sahifa sakramaydi — faqat lenta suriladi.
  const goTo = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const slide = track.current?.querySelector<HTMLElement>(`#${id}`);
    if (!slide || !track.current) return;
    event.preventDefault();
    track.current.scrollTo({ left: slide.offsetLeft - track.current.offsetLeft, behavior: "smooth" });
  };
  const play = (video: HTMLVideoElement | null) => {
    setPlaying(true);
    requestAnimationFrame(() => { void video?.play().catch(() => undefined); });
  };

  return <div className={`gallery${muted ? " gallery--out" : ""}`}>
    <div className="gallery__track" role="group" aria-label={videoUrl ? "Mahsulot rasmlari va videosi" : "Mahsulot rasmlari"} ref={track}>
      {slides.map((slide, index) => <div className={`gallery__slide gallery__slide--${slide.kind}`} id={slide.id} key={slide.id}>
        {slide.kind === "image" && <Image src={getSafeImageSrc(slide.src)} alt={slide.alt} fill sizes={SIZES} priority={index === 0}/>}
        {slide.kind === "empty" && <CameraIcon size={28}/>}
        {slide.kind === "video" && (external
          ? <>
              {poster && <Image src={poster} alt="" fill sizes={SIZES}/>}
              <a className="gallery__play" href={slide.src} target="_blank" rel="noopener noreferrer" aria-label="Videoni ko‘rish (yangi oynada)"><PlayIcon size={24}/></a>
            </>
          : <VideoSlide src={slide.src} poster={poster} playing={playing} onPlay={play}/>)}
        {index === 0 && videoUrl && <a className="gallery__video-chip" href="#video" aria-label="Videoni ko‘rish" onClick={(event) => goTo(event, "video")}><PlayIcon size={18}/>Video</a>}
        {slides.length > 1 && <span className="gallery__count">{index + 1} / {slides.length}</span>}
      </div>)}
    </div>
    {slides.length > 1 && <nav className="gallery__thumbs" aria-label="Rasmlar">
      {slides.map((slide, index) => slide.kind === "video"
        ? <a className="gallery__thumb gallery__thumb--video" href="#video" aria-label="Videoni ko‘rish" key={slide.id} onClick={(event) => goTo(event, slide.id)}><PlayIcon size={18}/><span>Video</span></a>
        : <a className="gallery__thumb" href={`#${slide.id}`} aria-label={`${index + 1}-rasm`} key={slide.id} onClick={(event) => goTo(event, slide.id)}>
            {slide.kind === "image" ? <Image src={getSafeImageSrc(slide.src)} alt="" fill sizes="160px"/> : <CameraIcon/>}
          </a>)}
    </nav>}
  </div>;
}

function VideoSlide({ src, poster, playing, onPlay }: { src: string; poster?: string; playing: boolean; onPlay: (video: HTMLVideoElement | null) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  return <>
    <video ref={video} preload="none" poster={poster} controls={playing} playsInline aria-label="Mahsulot videosi" src={src}/>
    {!playing && <button className="gallery__play" type="button" aria-label="Videoni ko‘rish" onClick={() => onPlay(video.current)}><PlayIcon size={24}/></button>}
  </>;
}
