'use client';
import { useState, useRef } from 'react';
import { ZoomIn, ZoomOut, Crop, Check } from 'lucide-react';
import Modal from '@/components/ui/Modal';

export default function ImageCropperModal({ imageSrc, onCrop, onClose, locale }) {
  const [zoom, setZoom] = useState(1);
  const [minZoom, setMinZoom] = useState(1);
  const [maxZoom, setMaxZoom] = useState(5);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const imgRef = useRef(null);
  const containerRef = useRef(null);

  const getBaseDimensions = () => {
    if (!imgRef.current) return { width: 300, height: 300 };
    const img = imgRef.current;
    const naturalWidth = img.naturalWidth;
    const naturalHeight = img.naturalHeight;
    const ar = naturalWidth / naturalHeight;

    let baseWidth = 300;
    let baseHeight = 300;

    if (ar > 1) {
      baseWidth = 300;
      baseHeight = 300 / ar;
    } else {
      baseWidth = 300 * ar;
      baseHeight = 300;
    }
    return { width: baseWidth, height: baseHeight };
  };

  const clampOffset = (x, y, currentZoom) => {
    const { width: baseWidth, height: baseHeight } = getBaseDimensions();
    const w = baseWidth * currentZoom;
    const h = baseHeight * currentZoom;

    const minX = 100 - w / 2;
    const maxX = w / 2 - 100;
    const minY = 100 - h / 2;
    const maxY = h / 2 - 100;

    const finalMinX = Math.min(minX, maxX);
    const finalMaxX = Math.max(minX, maxX);
    const finalMinY = Math.min(minY, maxY);
    const finalMaxY = Math.max(minY, maxY);

    return {
      x: Math.max(finalMinX, Math.min(finalMaxX, x)),
      y: Math.max(finalMinY, Math.min(finalMaxY, y)),
    };
  };

  const handleImageLoad = (e) => {
    const img = e.target;
    const naturalWidth = img.naturalWidth;
    const naturalHeight = img.naturalHeight;
    const ar = naturalWidth / naturalHeight;

    let baseWidth = 300;
    let baseHeight = 300;

    if (ar > 1) {
      baseWidth = 300;
      baseHeight = 300 / ar;
    } else {
      baseWidth = 300 * ar;
      baseHeight = 300;
    }

    const calculatedMinZoom = Math.max(200 / baseWidth, 200 / baseHeight);
    const calculatedMaxZoom = Math.max(naturalWidth / baseWidth, calculatedMinZoom * 1.5, 3);

    setMinZoom(calculatedMinZoom);
    setMaxZoom(calculatedMaxZoom);
    setZoom(calculatedMinZoom);
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomChange = (nextZoom) => {
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const rawX = e.clientX - dragStart.current.x;
    const rawY = e.clientY - dragStart.current.y;
    setOffset(clampOffset(rawX, rawY, zoom));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    setIsDragging(true);
    dragStart.current = { x: e.touches[0].clientX - offset.x, y: e.touches[0].clientY - offset.y };
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    const rawX = e.touches[0].clientX - dragStart.current.x;
    const rawY = e.touches[0].clientY - dragStart.current.y;
    setOffset(clampOffset(rawX, rawY, zoom));
  };

  const handleSave = () => {
    if (!imgRef.current || !containerRef.current) return;
    const img = imgRef.current;
    const container = containerRef.current;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    const vpLeft = containerRect.left + 50;
    const vpTop = containerRect.top + 50;

    const cropX = vpLeft - imgRect.left;
    const cropY = vpTop - imgRect.top;

    const scale = img.naturalWidth / imgRect.width;

    ctx.drawImage(
      img,
      cropX * scale,
      cropY * scale,
      200 * scale,
      200 * scale,
      0,
      0,
      256,
      256
    );

    const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
    onCrop(croppedDataUrl);
  };

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={locale === 'ar' ? 'قص وضبط الصورة' : 'Crop & Adjust Image'}
      icon={Crop}
      size="sm"
      zIndex={2000}
      footer={
        <>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            {locale === 'ar' ? 'إلغاء' : 'Cancel'}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
            <Check className="h-4 w-4" />
            {locale === 'ar' ? 'قص وحفظ' : 'Crop & Save'}
          </button>
        </>
      }
    >
      <div
        className="flex flex-col items-center gap-4 select-none"
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          ref={containerRef}
          className={`relative w-[280px] h-[280px] sm:w-[300px] sm:h-[300px] bg-slate-950 rounded-2xl overflow-hidden border border-[var(--border)] touch-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUp}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={imageSrc}
            alt="To crop"
            onLoad={handleImageLoad}
            className="absolute left-1/2 top-1/2 max-w-full max-h-full pointer-events-none"
            style={{
              transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          />

          <div
            className="absolute inset-0 m-auto w-[200px] h-[200px] rounded-full border-2 border-indigo-400 pointer-events-none"
            style={{ boxShadow: '0 0 0 9999px rgba(9, 14, 26, 0.65)' }}
          />
        </div>

        <div className="w-full space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <ZoomOut className="h-3.5 w-3.5" />
              {locale === 'ar' ? 'تصغير' : 'Zoom Out'}
            </span>
            <span className="inline-flex items-center gap-1">
              {locale === 'ar' ? 'تكبير' : 'Zoom In'}
              <ZoomIn className="h-3.5 w-3.5" />
            </span>
          </div>
          <input
            type="range"
            min={minZoom}
            max={maxZoom}
            step="0.01"
            value={zoom}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            className="w-full accent-indigo-600 dark:accent-indigo-500 cursor-pointer"
          />
        </div>
      </div>
    </Modal>
  );
}
