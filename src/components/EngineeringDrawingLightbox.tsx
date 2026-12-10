'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { withBasePath } from '@/lib/assetPath';

export interface EngineeringDrawingLightboxProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly caption?: string;
  /** Either an image/SVG URL or custom inline SVG ReactNode. */
  readonly src?: string;
  readonly customContent?: ReactNode;
  /** Optional gallery navigation (e.g. for 14 handbook drawings). */
  readonly onPrev?: () => void;
  readonly onNext?: () => void;
  readonly indexLabel?: string;
}

export function EngineeringDrawingLightbox({
  open,
  onClose,
  title,
  caption,
  src,
  customContent,
  onPrev,
  onNext,
  indexLabel,
}: EngineeringDrawingLightboxProps) {
  const [zoomPct, setZoomPct] = useState<number>(100);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
      if (e.key === '+' || e.key === '=') setZoomPct((z) => Math.min(250, z + 25));
      if (e.key === '-') setZoomPct((z) => Math.max(60, z - 25));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, onPrev, onNext]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-slate-950/85 p-3 backdrop-blur-xs md:p-6"
      data-testid="engineering-drawing-lightbox"
      onClick={onClose}
    >
      {/* Top Control Bar */}
      <div
        className="mx-auto flex w-full max-w-6xl shrink-0 flex-wrap items-center justify-between gap-2 rounded-t-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Maximize2 className="size-4 shrink-0 text-sky-400" />
            <h3 className="truncate text-sm font-bold">{title}</h3>
            {indexLabel && (
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                {indexLabel}
              </span>
            )}
          </div>
          {caption && (
            <p className="mt-0.5 truncate text-[11px] text-slate-400">{caption}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onPrev && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-slate-600 bg-slate-800 px-2 text-xs text-white hover:bg-slate-700 hover:text-white"
              onClick={() => {
                setZoomPct(100);
                onPrev();
              }}
              data-testid="lightbox-prev"
            >
              <ChevronLeft className="size-3.5" />
              上一张
            </Button>
          )}
          {onNext && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-slate-600 bg-slate-800 px-2 text-xs text-white hover:bg-slate-700 hover:text-white"
              onClick={() => {
                setZoomPct(100);
                onNext();
              }}
              data-testid="lightbox-next"
            >
              下一张
              <ChevronRight className="size-3.5" />
            </Button>
          )}

          <div className="mx-1 h-4 w-px bg-slate-700" />

          <Button
            size="sm"
            variant="outline"
            className="h-7 border-slate-600 bg-slate-800 px-2 text-xs text-white hover:bg-slate-700 hover:text-white"
            onClick={() => setZoomPct((z) => Math.max(60, z - 25))}
            data-testid="lightbox-zoom-out"
            title="缩小 (-)"
          >
            <ZoomOut className="size-3.5" />
          </Button>
          <span
            className="w-12 text-center font-mono text-xs text-sky-300"
            data-testid="lightbox-zoom-pct"
          >
            {zoomPct}%
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-7 border-slate-600 bg-slate-800 px-2 text-xs text-white hover:bg-slate-700 hover:text-white"
            onClick={() => setZoomPct((z) => Math.min(250, z + 25))}
            data-testid="lightbox-zoom-in"
            title="放大 (+)"
          >
            <ZoomIn className="size-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 border-slate-600 bg-slate-800 px-2 text-xs text-white hover:bg-slate-700 hover:text-white"
            onClick={() => setZoomPct(100)}
            title="恢复 100%"
          >
            <RotateCcw className="size-3.5" />
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="ml-1 h-7 gap-1 px-2.5 text-xs"
            onClick={onClose}
            data-testid="lightbox-close"
          >
            <X className="size-3.5" />
            关闭
          </Button>
        </div>
      </div>

      {/* Scrollable High-Resolution Drafting Canvas */}
      <div
        className="mx-auto flex flex-1 w-full max-w-6xl items-center justify-center overflow-auto rounded-b-xl border-x border-b border-slate-700 bg-slate-100 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="origin-center rounded-lg bg-white p-3 shadow-xl transition-transform duration-150"
          style={{
            width: `${zoomPct}%`,
            maxWidth: zoomPct <= 100 ? '1040px' : 'none',
            minWidth: '320px',
          }}
        >
          {customContent ? (
            customContent
          ) : src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={withBasePath(src)}
              alt={title}
              className="h-auto w-full object-contain"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
