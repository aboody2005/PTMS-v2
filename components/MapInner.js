'use client';
import { useEffect, useState, useRef, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from '@/context/LanguageContext';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, ExternalLink, Loader2, MapPin } from 'lucide-react';

const customIcon = typeof window !== 'undefined' ? new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
}) : null;

function LocationMarker({ position, setPosition, onChange, isPicker }) {
  const markerRef = useRef(null);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latLng = marker.getLatLng();
          setPosition([latLng.lat, latLng.lng]);
          if (onChange) {
            onChange({ lat: latLng.lat, lng: latLng.lng });
          }
        }
      },
    }),
    [onChange, setPosition]
  );

  const map = useMapEvents({
    click(e) {
      if (!isPicker) return;
      const { lat, lng } = e.latlng;
      setPosition([lat, lng]);
      if (onChange) {
        onChange({ lat, lng });
      }
    },
  });

  useEffect(() => {
    if (position && position[0] && position[1]) {
      map.setView(position, map.getZoom());
    }
  }, [position, map]);

  return position && position[0] && position[1] ? (
    <Marker
      position={position}
      icon={customIcon}
      draggable={isPicker}
      eventHandlers={eventHandlers}
      ref={markerRef}
    />
  ) : null;
}

/** Ensures Leaflet recalculates tiles cleanly inside animated modals or resizing panels. */
function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => {
      try {
        map.invalidateSize({ animate: false });
      } catch {}
    };

    const t1 = setTimeout(invalidate, 100);
    const t2 = setTimeout(invalidate, 320);

    const container = map.getContainer();
    let ro;
    if (typeof ResizeObserver !== 'undefined' && container) {
      ro = new ResizeObserver(invalidate);
      ro.observe(container);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (ro) ro.disconnect();
    };
  }, [map]);

  return null;
}

export default function MapInner({ lat, lng, onChange, disabled }) {
  const { locale } = useTranslation();
  const defaultLat = lat || 33.3152;
  const defaultLng = lng || 44.3661;

  const [position, setPosition] = useState([defaultLat, defaultLng]);
  const [detecting, setDetecting] = useState(false);

  const isPicker = !!onChange && !disabled;

  useEffect(() => {
    if (lat && lng) {
      Promise.resolve().then(() => {
        setPosition((prev) => (prev[0] === lat && prev[1] === lng ? prev : [lat, lng]));
      });
    }
  }, [lat, lng]);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      return toast.error(locale === 'ar' ? 'تحديد الموقع الجغرافي غير مدعوم في متصفحك.' : 'Geolocation is not supported by your browser.');
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLat = pos.coords.latitude;
        const newLng = pos.coords.longitude;
        setPosition([newLat, newLng]);
        if (onChange) {
          onChange({ lat: newLat, lng: newLng });
        }
        toast.success(locale === 'ar' ? 'تم تحديد موقعك بنجاح!' : 'Location detected successfully!');
        setDetecting(false);
      },
      (err) => {
        console.error(err);
        toast.error(locale === 'ar' ? 'تعذر الحصول على الموقع. يرجى تفعيل إذن الوصول للموقع.' : 'Unable to retrieve location. Please allow location permissions.');
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${position[0]},${position[1]}`;

  return (
    <div className="flex flex-col gap-3">
      {/* Map Container */}
      <div className="relative w-full h-[320px] rounded-xl overflow-hidden border border-[var(--border)] shadow-[var(--shadow-xs)] z-[1]">
        <MapContainer center={position} zoom={15} className="h-full w-full">
          <MapResizeHandler />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker position={position} setPosition={setPosition} onChange={onChange} isPicker={isPicker} />
        </MapContainer>
      </div>

      {/* Coordinates & External Action */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-mono text-[var(--text-secondary)]">
          <MapPin className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
          <span>{Number(position[0]).toFixed(5)}, {Number(position[1]).toFixed(5)}</span>
        </div>

        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary btn-sm"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>{locale === 'ar' ? 'فتح في خرائط جوجل' : 'Open in Google Maps'}</span>
        </a>
      </div>

      {/* Picker controls */}
      {isPicker && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
          <button
            type="button"
            onClick={detectLocation}
            disabled={detecting}
            className="btn btn-primary btn-sm w-full"
          >
            {detecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{locale === 'ar' ? 'جاري تحديد الموقع...' : 'Detecting...'}</span>
              </>
            ) : (
              <>
                <Crosshair className="h-4 w-4" />
                <span>{locale === 'ar' ? 'استخدام موقع الـ GPS الحالي الخاص بي' : 'Use My Current GPS Location'}</span>
              </>
            )}
          </button>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            {locale === 'ar'
              ? '* انقر على الخريطة لتحديد الموقع يدوياً، أو اسحب العلامة الزرقاء، أو استخدم زر الـ GPS.'
              : '* Click the map to pin your location, drag the marker, or use the GPS button.'}
          </p>
        </div>
      )}
    </div>
  );
}
