"use client";

import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { Icon } from "@/components/ui/Icon";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const STEP = 0.75;
const DOUBLE_TAP_MS = 300;

export type PhotoZoomLabels = {
  title: string;
  close: string;
  zoomIn: string;
  zoomOut: string;
  hint: string;
  previous: string;
  next: string;
  /** "{n} / {total}" */
  position: string;
};

const clamp = (value: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));

/**
 * Full-screen photo viewer opened from the product dialog. Pinch with two
 * fingers or double tap to zoom, drag to move around, + / − buttons on any
 * screen. It is a modal <dialog> of its own, above the product dialog, so it
 * does not depend on the browser's page zoom (which phones often skip inside
 * dialogs).
 */
export function PhotoZoom({
  photos,
  startIndex = 0,
  alt,
  labels,
  onClose,
}: {
  /** Every photo of the product, in order. */
  photos: readonly string[];
  startIndex?: number;
  alt: string;
  labels: PhotoZoomLabels;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(() => Math.min(Math.max(0, startIndex), photos.length - 1));
  const src = photos[index];
  const many = photos.length > 1;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const natural = useRef<{ w: number; h: number } | null>(null);
  const scaleRef = useRef(1);
  const pinch = useRef<{ distance: number; scale: number; x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  const [scale, setScale] = useState(1);
  // Size of the photo at scale 1: as large as it fits on the screen.
  const [fitted, setFitted] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const fit = useCallback(() => {
    const viewport = viewportRef.current;
    const size = natural.current;
    if (!viewport || !size) return;
    const ratio = Math.min(viewport.clientWidth / size.w, viewport.clientHeight / size.h);
    setFitted({ w: size.w * ratio, h: size.h * ratio });
  }, []);

  useEffect(() => {
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [fit]);

  /** Zooms to `next`, keeping the point (x, y) of the screen in place. */
  const zoomTo = useCallback((next: number, x?: number, y?: number) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const target = clamp(next);
    const ratio = target / scaleRef.current;
    if (ratio === 1) return;
    const px = x ?? viewport.clientWidth / 2;
    const py = y ?? viewport.clientHeight / 2;
    const left = (viewport.scrollLeft + px) * ratio - px;
    const top = (viewport.scrollTop + py) * ratio - py;
    scaleRef.current = target;
    setScale(target);
    requestAnimationFrame(() => {
      viewport.scrollLeft = left;
      viewport.scrollTop = top;
    });
  }, []);

  /** Shows another photo, back at 100%. */
  const goTo = (next: number) => {
    if (!many) return;
    const target = (next + photos.length) % photos.length;
    scaleRef.current = 1;
    setScale(1);
    setFitted(null);
    natural.current = null;
    setIndex(target);
    viewportRef.current?.scrollTo({ left: 0, top: 0 });
  };

  const pointIn = (clientX: number, clientY: number) => {
    const box = viewportRef.current?.getBoundingClientRect();
    return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
  };

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2) {
      const [a, b] = [event.touches[0], event.touches[1]];
      const middle = pointIn((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      pinch.current = { distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), scale: scaleRef.current, ...middle };
      return;
    }
    if (event.touches.length === 1) {
      const now = Date.now();
      if (now - lastTap.current < DOUBLE_TAP_MS) {
        const point = pointIn(event.touches[0].clientX, event.touches[0].clientY);
        zoomTo(scaleRef.current > 1 ? 1 : DOUBLE_TAP_SCALE, point.x, point.y);
        lastTap.current = 0;
      } else {
        lastTap.current = now;
      }
    }
  };

  const onTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const start = pinch.current;
    if (!start || event.touches.length !== 2) return;
    const [a, b] = [event.touches[0], event.touches[1]];
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (start.distance > 0) zoomTo(start.scale * (distance / start.distance), start.x, start.y);
  };

  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) pinch.current = null;
  };

  const width = fitted ? fitted.w * scale : undefined;
  const height = fitted ? fitted.h * scale : undefined;

  return (
    <dialog
      ref={dialogRef}
      className="photo-zoom"
      aria-label={labels.title}
      onClose={(event) => {
        // React passes "close" on to the product dialog around it, which would close too.
        event.stopPropagation();
        onClose();
      }}
      // Keys stay here: the arrows change photo, never the product behind the viewer.
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "ArrowLeft") goTo(index - 1);
        else if (event.key === "ArrowRight") goTo(index + 1);
      }}
      onClick={(event) => {
        // A click on the dark background (not on the photo or a button) closes it.
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
    >
      <div
        ref={viewportRef}
        className={`photo-zoom-viewport${scale > 1 ? " is-zoomed" : ""}`}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onDoubleClick={(event) => {
          const point = pointIn(event.clientX, event.clientY);
          zoomTo(scaleRef.current > 1 ? 1 : DOUBLE_TAP_SCALE, point.x, point.y);
        }}
        onWheel={(event) => {
          // Ctrl + wheel (or a trackpad pinch) zooms on computers.
          if (!event.ctrlKey) return;
          const point = pointIn(event.clientX, event.clientY);
          zoomTo(scaleRef.current * (event.deltaY < 0 ? 1.15 : 1 / 1.15), point.x, point.y);
        }}
      >
        <div
          className="photo-zoom-stage"
          style={width && height ? { width: `max(100%, ${width}px)`, height: `max(100%, ${height}px)` } : undefined}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- uploaded photos are served as they are */}
          <img
            key={src}
            src={src}
            alt={alt}
            draggable={false}
            style={width && height ? { width, height } : undefined}
            onLoad={(event) => {
              natural.current = { w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight };
              fit();
            }}
          />
        </div>
      </div>
      <div className="photo-zoom-tools">
        <button type="button" onClick={() => zoomTo(scaleRef.current - STEP)} disabled={scale <= MIN_SCALE} aria-label={labels.zoomOut}>
          −
        </button>
        <span aria-live="polite">{Math.round(scale * 100)}%</span>
        <button type="button" onClick={() => zoomTo(scaleRef.current + STEP)} disabled={scale >= MAX_SCALE} aria-label={labels.zoomIn}>
          +
        </button>
      </div>
      {many && (
        <>
          <button type="button" className="photo-zoom-nav is-previous" onClick={() => goTo(index - 1)} aria-label={labels.previous}>
            <span aria-hidden="true">‹</span>
          </button>
          <button type="button" className="photo-zoom-nav is-next" onClick={() => goTo(index + 1)} aria-label={labels.next}>
            <span aria-hidden="true">›</span>
          </button>
          <span className="photo-zoom-position" aria-live="polite">
            {labels.position.replace("{n}", String(index + 1)).replace("{total}", String(photos.length))}
          </span>
        </>
      )}
      <p className="photo-zoom-hint">{labels.hint}</p>
      <button type="button" className="photo-zoom-close" onClick={() => dialogRef.current?.close()} aria-label={labels.close} autoFocus>
        <Icon name="x" size={22} />
      </button>
    </dialog>
  );
}
