'use client';
import dynamic from 'next/dynamic';
import { useTranslation } from '@/context/LanguageContext';

function MapLoadingFallback() {
  const { locale } = useTranslation();
  return (
    <div className="h-[320px] w-full rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] flex items-center justify-center text-sm text-[var(--text-muted)]">
      <div className="flex items-center gap-2.5">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
        <span>{locale === 'ar' ? 'جاري تحميل الخريطة...' : 'Loading map...'}</span>
      </div>
    </div>
  );
}

// Leaflet must be dynamically imported - no SSR
const MapComponent = dynamic(() => import('./MapInner'), {
  ssr: false,
  loading: () => <MapLoadingFallback />,
});

export default function LocationPicker({ lat, lng, onChange, disabled }) {
  return <MapComponent lat={lat} lng={lng} onChange={onChange} disabled={disabled} />;
}
