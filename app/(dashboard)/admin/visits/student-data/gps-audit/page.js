'use client';
import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import dynamic from 'next/dynamic';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import {
  Navigation,
  Users,
  MapPin,
  XCircle,
  Map as MapIcon,
  Search,
  RefreshCw,
  Download,
  ExternalLink,
  AlertTriangle,
  X,
} from 'lucide-react';

const MapInner = dynamic(() => import('@/components/MapInner'), { ssr: false });

const IRAQ_PLACES = [
  // NINEVEH sub-districts
  { ar: 'زمار', en: 'Zammar', latMin: 36.50, latMax: 36.66, lngMin: 42.54, lngMax: 42.72 },
  { ar: 'قيارة', en: 'Qayyarah', latMin: 35.73, latMax: 35.87, lngMin: 43.20, lngMax: 43.38 },
  { ar: 'تلكيف', en: 'Telkef', latMin: 36.46, latMax: 36.59, lngMin: 43.03, lngMax: 43.19 },
  { ar: 'بعشيقة', en: 'Ba-ashiqa', latMin: 36.46, latMax: 36.59, lngMin: 43.35, lngMax: 43.52 },
  { ar: 'الحمدانية', en: 'Hamdaniyah', latMin: 36.17, latMax: 36.31, lngMin: 43.40, lngMax: 43.60 },
  { ar: 'شيخان', en: 'Shaykhan', latMin: 36.58, latMax: 36.74, lngMin: 43.24, lngMax: 43.48 },
  { ar: 'الحضر', en: 'Al-Hadr', latMin: 35.50, latMax: 35.66, lngMin: 42.62, lngMax: 42.82 },
  { ar: 'البعاج', en: 'Al-Baaj', latMin: 35.97, latMax: 36.12, lngMin: 41.77, lngMax: 41.99 },
  { ar: 'ربيعة', en: 'Rabiah', latMin: 36.60, latMax: 36.78, lngMin: 42.00, lngMax: 42.22 },
  { ar: 'محلبية', en: 'Mahlabia', latMin: 36.20, latMax: 36.32, lngMin: 42.60, lngMax: 42.78 },
  { ar: 'بادوش', en: 'Badush', latMin: 36.36, latMax: 36.47, lngMin: 42.88, lngMax: 43.04 },
  { ar: 'سنجار', en: 'Sinjar', latMin: 36.27, latMax: 36.46, lngMin: 41.77, lngMax: 42.02 },
  { ar: 'تلعفر', en: 'Tal Afar', latMin: 36.32, latMax: 36.52, lngMin: 42.26, lngMax: 42.52 },
  { ar: 'الموصل', en: 'Mosul', latMin: 36.24, latMax: 36.48, lngMin: 43.04, lngMax: 43.25 },
  // DOHUK
  { ar: 'زاخو', en: 'Zakho', latMin: 37.06, latMax: 37.20, lngMin: 42.65, lngMax: 42.85 },
  { ar: 'عمادية', en: 'Amadiyah', latMin: 37.03, latMax: 37.17, lngMin: 43.44, lngMax: 43.59 },
  { ar: 'زركا', en: 'Zerka', latMin: 36.84, latMax: 36.94, lngMin: 42.89, lngMax: 42.98 },
  { ar: 'سميل', en: 'Semel', latMin: 36.80, latMax: 36.91, lngMin: 42.74, lngMax: 42.88 },
  { ar: 'عقرة', en: 'Aqrah', latMin: 36.70, latMax: 36.80, lngMin: 43.84, lngMax: 43.98 },
  { ar: 'دهوك', en: 'Dohuk', latMin: 36.82, latMax: 37.02, lngMin: 42.96, lngMax: 43.12 },
  // ERBIL
  { ar: 'شقلاوة', en: 'Shaqlawa', latMin: 36.36, latMax: 36.48, lngMin: 44.24, lngMax: 44.42 },
  { ar: 'كويسنجق', en: 'Koisanjaq', latMin: 36.02, latMax: 36.16, lngMin: 44.54, lngMax: 44.72 },
  { ar: 'خبات', en: 'Khabat', latMin: 36.17, latMax: 36.31, lngMin: 43.76, lngMax: 43.96 },
  { ar: 'مخمور', en: 'Makhmur', latMin: 35.71, latMax: 35.85, lngMin: 43.50, lngMax: 43.68 },
  { ar: 'سوران', en: 'Soran', latMin: 36.58, latMax: 36.72, lngMin: 44.44, lngMax: 44.64 },
  { ar: 'أربيل', en: 'Erbil', latMin: 36.12, latMax: 36.32, lngMin: 43.95, lngMax: 44.15 },
  // SULAYMANIYAH
  { ar: 'رانية', en: 'Rania', latMin: 36.21, latMax: 36.35, lngMin: 44.80, lngMax: 44.98 },
  { ar: 'دوكان', en: 'Dokan', latMin: 35.87, latMax: 36.01, lngMin: 44.88, lngMax: 45.06 },
  { ar: 'قلعة دزة', en: 'Qala Diza', latMin: 36.12, latMax: 36.24, lngMin: 45.06, lngMax: 45.22 },
  { ar: 'كلار', en: 'Kalar', latMin: 34.57, latMax: 34.70, lngMin: 45.24, lngMax: 45.42 },
  { ar: 'پنجوين', en: 'Penjwen', latMin: 35.56, latMax: 35.70, lngMin: 45.86, lngMax: 46.04 },
  { ar: 'حلبجة', en: 'Halabja', latMin: 35.13, latMax: 35.28, lngMin: 45.93, lngMax: 46.13 },
  { ar: 'السليمانية', en: 'Sulaymaniyah', latMin: 35.47, latMax: 35.65, lngMin: 45.36, lngMax: 45.54 },
  // KIRKUK
  { ar: 'الحويجة', en: 'Hawija', latMin: 35.30, latMax: 35.44, lngMin: 43.73, lngMax: 43.97 },
  { ar: 'داقوق', en: 'Daquq', latMin: 34.94, latMax: 35.08, lngMin: 44.22, lngMax: 44.46 },
  { ar: 'كركوك', en: 'Kirkuk', latMin: 35.38, latMax: 35.55, lngMin: 44.28, lngMax: 44.52 },
  // SALAH AD-DIN
  { ar: 'بيجي', en: 'Baiji', latMin: 34.87, latMax: 35.01, lngMin: 43.38, lngMax: 43.58 },
  { ar: 'الشرقاط', en: 'Shirqat', latMin: 35.44, latMax: 35.60, lngMin: 43.18, lngMax: 43.36 },
  { ar: 'بلد', en: 'Balad', latMin: 33.94, latMax: 34.08, lngMin: 43.82, lngMax: 44.02 },
  { ar: 'الدجيل', en: 'Dujail', latMin: 33.78, latMax: 33.92, lngMin: 44.14, lngMax: 44.34 },
  { ar: 'الضلوعية', en: 'Dhuluyiah', latMin: 33.75, latMax: 33.89, lngMin: 43.77, lngMax: 43.97 },
  { ar: 'يثرب', en: 'Yathrib', latMin: 33.92, latMax: 34.02, lngMin: 44.30, lngMax: 44.40 },
  { ar: 'العلم', en: 'Al-Alam', latMin: 34.65, latMax: 34.75, lngMin: 43.64, lngMax: 43.75 },
  { ar: 'تكريت', en: 'Tikrit', latMin: 34.46, latMax: 34.64, lngMin: 43.60, lngMax: 43.82 },
  { ar: 'سامراء', en: 'Samarra', latMin: 34.12, latMax: 34.30, lngMin: 43.78, lngMax: 44.00 },
  // ANBAR
  { ar: 'هيت', en: 'Hit', latMin: 33.58, latMax: 33.72, lngMin: 42.74, lngMax: 42.94 },
  { ar: 'حديثة', en: 'Haditha', latMin: 34.06, latMax: 34.20, lngMin: 42.28, lngMax: 42.48 },
  { ar: 'عانة', en: 'Ana', latMin: 34.41, latMax: 34.54, lngMin: 41.92, lngMax: 42.08 },
  { ar: 'راوة', en: 'Rawah', latMin: 34.43, latMax: 34.55, lngMin: 41.83, lngMax: 41.99 },
  { ar: 'القائم', en: 'Al-Qaim', latMin: 34.32, latMax: 34.46, lngMin: 40.98, lngMax: 41.18 },
  { ar: 'الكرمة', en: 'Karma', latMin: 33.38, latMax: 33.52, lngMin: 43.81, lngMax: 43.99 },
  { ar: 'أبو غريب', en: 'Abu Ghraib', latMin: 33.22, latMax: 33.36, lngMin: 43.96, lngMax: 44.15 },
  { ar: 'الرمادي', en: 'Ramadi', latMin: 33.32, latMax: 33.52, lngMin: 43.12, lngMax: 43.40 },
  { ar: 'الفلوجة', en: 'Fallujah', latMin: 33.28, latMax: 33.48, lngMin: 43.68, lngMax: 43.92 },
  // DIYALA
  { ar: 'المقدادية', en: 'Muqdadiyah', latMin: 33.90, latMax: 34.04, lngMin: 44.82, lngMax: 45.00 },
  { ar: 'خانقين', en: 'Khanaqin', latMin: 34.24, latMax: 34.38, lngMin: 45.32, lngMax: 45.50 },
  { ar: 'جلولاء', en: 'Jalawla', latMin: 34.21, latMax: 34.35, lngMin: 45.05, lngMax: 45.25 },
  { ar: 'قرة تبة', en: 'Qara Tapa', latMin: 34.40, latMax: 34.54, lngMin: 44.84, lngMax: 45.02 },
  { ar: 'الخالص', en: 'Khalis', latMin: 33.78, latMax: 33.88, lngMin: 44.45, lngMax: 44.58 },
  { ar: 'بعقوبة', en: 'Baqubah', latMin: 33.68, latMax: 33.84, lngMin: 44.55, lngMax: 44.73 },
  // BAGHDAD areas
  { ar: 'المدائن', en: 'Madain', latMin: 33.05, latMax: 33.15, lngMin: 44.52, lngMax: 44.65 },
  { ar: 'المحمودية', en: 'Mahmudiyah', latMin: 33.00, latMax: 33.14, lngMin: 44.28, lngMax: 44.46 },
  { ar: 'اللطيفية', en: 'Latifiyah', latMin: 32.93, latMax: 33.07, lngMin: 44.18, lngMax: 44.36 },
  { ar: 'اليوسفية', en: 'Yusufiyah', latMin: 32.99, latMax: 33.13, lngMin: 44.10, lngMax: 44.28 },
  { ar: 'الكاظمية', en: 'Kadhimiyah', latMin: 33.34, latMax: 33.42, lngMin: 44.29, lngMax: 44.37 },
  { ar: 'الكرادة', en: 'Karrada', latMin: 33.27, latMax: 33.33, lngMin: 44.39, lngMax: 44.47 },
  { ar: 'الأعظمية', en: 'Adhamiyah', latMin: 33.34, latMax: 33.41, lngMin: 44.37, lngMax: 44.45 },
  { ar: 'الدورة', en: 'Dora', latMin: 33.22, latMax: 33.29, lngMin: 44.33, lngMax: 44.46 },
  { ar: 'مدينة الصدر', en: 'Sadr City', latMin: 33.33, latMax: 33.42, lngMin: 44.45, lngMax: 44.56 },
  { ar: 'بغداد', en: 'Baghdad', latMin: 33.18, latMax: 33.48, lngMin: 44.22, lngMax: 44.57 },
  // WASIT
  { ar: 'النعمانية', en: 'Numaniyah', latMin: 32.47, latMax: 32.61, lngMin: 45.30, lngMax: 45.48 },
  { ar: 'الحي', en: 'Al-Hayy', latMin: 32.10, latMax: 32.24, lngMin: 45.95, lngMax: 46.13 },
  { ar: 'بدرة', en: 'Badra', latMin: 33.03, latMax: 33.17, lngMin: 45.92, lngMax: 46.11 },
  { ar: 'زرباطية', en: 'Zurbatiyah', latMin: 33.14, latMax: 33.28, lngMin: 46.16, lngMax: 46.34 },
  { ar: 'العزيزية', en: 'Aziziyah', latMin: 32.84, latMax: 32.98, lngMin: 45.00, lngMax: 45.18 },
  { ar: 'الكوت', en: 'Kut', latMin: 32.40, latMax: 32.56, lngMin: 45.74, lngMax: 45.92 },
  // BABIL
  { ar: 'المسيب', en: 'Musayyib', latMin: 32.71, latMax: 32.85, lngMin: 44.21, lngMax: 44.39 },
  { ar: 'المحاويل', en: 'Mahawil', latMin: 32.75, latMax: 32.89, lngMin: 44.46, lngMax: 44.62 },
  { ar: 'الهاشمية', en: 'Hashimiyah', latMin: 32.38, latMax: 32.52, lngMin: 44.55, lngMax: 44.73 },
  { ar: 'الإسكندرية', en: 'Iskandariyah', latMin: 32.84, latMax: 32.98, lngMin: 44.28, lngMax: 44.46 },
  { ar: 'القاسم', en: 'Al-Qasim', latMin: 32.56, latMax: 32.70, lngMin: 44.65, lngMax: 44.83 },
  { ar: 'الكفل', en: 'Al-Kifl', latMin: 32.18, latMax: 32.28, lngMin: 44.32, lngMax: 44.44 },
  { ar: 'جرف الصخر', en: 'Jurf Al-Sakhr', latMin: 32.80, latMax: 32.96, lngMin: 44.14, lngMax: 44.28 },
  { ar: 'النيل', en: 'Al-Neel', latMin: 32.55, latMax: 32.69, lngMin: 44.13, lngMax: 44.31 },
  { ar: 'الشوملي', en: 'Shomali', latMin: 32.24, latMax: 32.38, lngMin: 44.70, lngMax: 44.88 },
  { ar: 'الحلة', en: 'Hilla', latMin: 32.38, latMax: 32.56, lngMin: 44.33, lngMax: 44.51 },
  // KARBALA
  { ar: 'عين التمر', en: 'Ain Al-Tamur', latMin: 32.50, latMax: 32.62, lngMin: 43.40, lngMax: 43.56 },
  { ar: 'طويريج', en: 'Tuwayrij', latMin: 32.48, latMax: 32.58, lngMin: 44.15, lngMax: 44.28 },
  { ar: 'الحر', en: 'Al-Hurr', latMin: 32.58, latMax: 32.68, lngMin: 43.92, lngMax: 44.04 },
  { ar: 'كربلاء', en: 'Karbala', latMin: 32.52, latMax: 32.68, lngMin: 43.93, lngMax: 44.07 },
  // NAJAF
  { ar: 'الحيدرية', en: 'Haydariyah', latMin: 32.25, latMax: 32.38, lngMin: 44.20, lngMax: 44.34 },
  { ar: 'المشخاب', en: 'Mishkhab', latMin: 31.71, latMax: 31.85, lngMin: 44.40, lngMax: 44.58 },
  { ar: 'المناذرة', en: 'Manadhira', latMin: 31.92, latMax: 32.04, lngMin: 44.50, lngMax: 44.64 },
  { ar: 'الكوفة', en: 'Kufa', latMin: 31.96, latMax: 32.08, lngMin: 44.35, lngMax: 44.52 },
  { ar: 'النجف', en: 'Najaf', latMin: 31.88, latMax: 32.02, lngMin: 44.18, lngMax: 44.38 },
  // QADISIYYAH
  { ar: 'الشامية', en: 'Shamiyah', latMin: 31.90, latMax: 32.04, lngMin: 44.52, lngMax: 44.70 },
  { ar: 'عفك', en: 'Afak', latMin: 32.00, latMax: 32.14, lngMin: 45.16, lngMax: 45.34 },
  { ar: 'الحمزة', en: 'Hamza', latMin: 31.61, latMax: 31.75, lngMin: 44.86, lngMax: 45.04 },
  { ar: 'الدغارة', en: 'Daghara', latMin: 32.08, latMax: 32.18, lngMin: 44.88, lngMax: 44.98 },
  { ar: 'الديوانية', en: 'Diwaniyah', latMin: 31.93, latMax: 32.07, lngMin: 44.85, lngMax: 45.03 },
  // MUTHANNA
  { ar: 'الرميثة', en: 'Rumaitha', latMin: 31.46, latMax: 31.60, lngMin: 45.12, lngMax: 45.32 },
  { ar: 'الخضر', en: 'Al-Khadhir', latMin: 31.26, latMax: 31.40, lngMin: 45.82, lngMax: 46.02 },
  { ar: 'السماوة', en: 'Samawa', latMin: 31.24, latMax: 31.40, lngMin: 45.22, lngMax: 45.40 },
  // DHI QAR
  { ar: 'سوق الشيوخ', en: 'Suq Al-Shuyukh', latMin: 30.80, latMax: 30.94, lngMin: 46.35, lngMax: 46.53 },
  { ar: 'الجبايش', en: 'Jabayish', latMin: 31.08, latMax: 31.22, lngMin: 46.90, lngMax: 47.10 },
  { ar: 'الرفاعي', en: 'Rifai', latMin: 31.65, latMax: 31.77, lngMin: 46.04, lngMax: 46.16 },
  { ar: 'الشطرة', en: 'Shatra', latMin: 31.33, latMax: 31.47, lngMin: 46.08, lngMax: 46.26 },
  { ar: 'قلعة سكر', en: 'Qalat Sukkar', latMin: 31.80, latMax: 31.92, lngMin: 46.00, lngMax: 46.14 },
  { ar: 'الناصرية', en: 'Nasiriyah', latMin: 30.93, latMax: 31.07, lngMin: 46.18, lngMax: 46.38 },
  // MAYSAN
  { ar: 'المجر الكبير', en: 'Majjar Al-Kabir', latMin: 31.52, latMax: 31.64, lngMin: 47.08, lngMax: 47.24 },
  { ar: 'قلعة صالح', en: 'Qalat Salih', latMin: 31.45, latMax: 31.59, lngMin: 47.18, lngMax: 47.36 },
  { ar: 'علي الغربي', en: 'Ali Al-Gharbi', latMin: 32.40, latMax: 32.54, lngMin: 46.60, lngMax: 46.78 },
  { ar: 'علي الشرقي', en: 'Ali Al-Sharqi', latMin: 32.05, latMax: 32.17, lngMin: 46.66, lngMax: 46.79 },
  { ar: 'العمارة', en: 'Amarah', latMin: 31.73, latMax: 31.87, lngMin: 46.98, lngMax: 47.18 },
  // BASRA
  { ar: 'الزبير', en: 'Zubair', latMin: 30.32, latMax: 30.46, lngMin: 47.62, lngMax: 47.80 },
  { ar: 'أبو الخصيب', en: 'Abu Al-Khasib', latMin: 30.38, latMax: 30.51, lngMin: 47.91, lngMax: 48.09 },
  { ar: 'الفاو', en: 'Faw', latMin: 29.87, latMax: 30.09, lngMin: 48.35, lngMax: 48.60 },
  { ar: 'القرنة', en: 'Qurnah', latMin: 30.94, latMax: 31.08, lngMin: 47.34, lngMax: 47.52 },
  { ar: 'الهارثة', en: 'Hartha', latMin: 30.53, latMax: 30.66, lngMin: 47.79, lngMax: 47.93 },
  { ar: 'أم قصر', en: 'Umm Qasr', latMin: 29.96, latMax: 30.10, lngMin: 47.84, lngMax: 48.02 },
  { ar: 'سفوان', en: 'Safwan', latMin: 30.02, latMax: 30.16, lngMin: 47.70, lngMax: 47.88 },
  { ar: 'البصرة', en: 'Basra', latMin: 30.44, latMax: 30.60, lngMin: 47.68, lngMax: 47.88 },
];

const _SORTED = [...IRAQ_PLACES].sort(
  (a, b) => (a.latMax - a.latMin) * (a.lngMax - a.lngMin) - (b.latMax - b.latMin) * (b.lngMax - b.lngMin)
);

function detectCity(lat, lng) {
  if (!lat || !lng) return null;
  const la = Number(lat);
  const lo = Number(lng);
  for (const p of _SORTED) {
    if (la >= p.latMin && la <= p.latMax && lo >= p.lngMin && lo <= p.lngMax) {
      return { ar: p.ar, en: p.en };
    }
  }
  return null;
}

export default function GpsAuditPage() {
  const { locale } = useTranslation();
  const ar = locale === 'ar';

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterGps, setFilterGps] = useState('all');
  const [filterCity, setFilterCity] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [mapStudent, setMapStudent] = useState(null);
  const [exporting, setExporting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*, profiles!user_id(id, name, email, phone, gender)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setStudents(data || []);
    } catch {
      toast.error(ar ? 'فشل تحميل البيانات' : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enriched = useMemo(
    () =>
      students.map((s) => ({
        ...s,
        _profile: Array.isArray(s.profiles) ? s.profiles[0] : s.profiles,
        _city: detectCity(s.latitude, s.longitude),
        _hasGps: !!(s.latitude && s.longitude),
      })),
    [students]
  );

  const cityOptions = useMemo(() => {
    const seen = new Map();
    enriched.forEach((s) => {
      if (s._city && !seen.has(s._city.en)) seen.set(s._city.en, s._city);
    });
    return Array.from(seen.values()).sort((a, b) =>
      (ar ? a.ar : a.en).localeCompare(ar ? b.ar : b.en, ar ? 'ar' : 'en')
    );
  }, [enriched, ar]);

  const filtered = useMemo(() => {
    let r = enriched;
    if (filterGps === 'has_gps') r = r.filter((s) => s._hasGps);
    else if (filterGps === 'no_gps') r = r.filter((s) => !s._hasGps);
    if (filterCity) r = r.filter((s) => s._city?.en === filterCity);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(
        (s) =>
          s._profile?.name?.toLowerCase().includes(q) ||
          s._profile?.phone?.includes(q) ||
          s.pharmacy_name?.toLowerCase().includes(q) ||
          s._city?.ar?.includes(q) ||
          s._city?.en?.toLowerCase().includes(q)
      );
    }
    return [...r].sort((a, b) => {
      const cmp = (a._profile?.name || '').localeCompare(b._profile?.name || '', 'ar', { sensitivity: 'accent' });
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [enriched, filterGps, filterCity, search, sortOrder]);

  const withGps = enriched.filter((s) => s._hasGps).length;
  const withoutGps = enriched.length - withGps;

  const handleExport = async () => {
    if (!filtered.length) return toast.error(ar ? 'لا توجد بيانات للتصدير' : 'No data to export');
    setExporting(true);
    try {
      const headers = ar
        ? ['#', 'اسم الطالب', 'الهاتف', 'اسم الصيدلية', 'القضاء/الناحية/القرية', 'خط العرض', 'خط الطول', 'رابط الخريطة']
        : ['#', 'Student Name', 'Phone', 'Pharmacy', 'District/Sub-district/Village', 'Latitude', 'Longitude', 'Map Link'];
      const rows = filtered.map((s, i) => [
        i + 1,
        s._profile?.name || '',
        s._profile?.phone || '',
        s.pharmacy_name || '',
        s._city ? (ar ? s._city.ar : s._city.en) : (ar ? 'غير معروفة' : 'Unknown'),
        s._hasGps ? Number(s.latitude) : '',
        s._hasGps ? Number(s.longitude) : '',
        s._hasGps ? `https://www.google.com/maps?q=${s.latitude},${s.longitude}` : '',
      ]);
      const XLSX = await import('xlsx');
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [{ wch: 5 }, { wch: 28 }, { wch: 14 }, { wch: 26 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 50 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, ar ? 'تدقيق المواقع' : 'GPS Audit');
      XLSX.writeFile(wb, `gps_audit_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success(ar ? 'تم التصدير بنجاح' : 'Exported successfully');
    } catch (err) {
      console.error(err);
      toast.error(ar ? 'فشل التصدير' : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const CityBadge = ({ city }) =>
    !city ? (
      <span className="text-xs text-[var(--text-muted)]">—</span>
    ) : (
      <StatusBadge variant="indigo">{ar ? city.ar : city.en}</StatusBadge>
    );

  const CoordBadge = ({ value, tone = 'indigo' }) =>
    value ? (
      <span
        className={`inline-block rounded-md px-2 py-0.5 font-mono text-xs font-bold ${tone === 'blue'
          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
          : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
          }`}
      >
        {Number(value).toFixed(6)}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500">
        <AlertTriangle className="h-3 w-3 shrink-0" />
        <span>{ar ? 'غير محدد' : 'Not set'}</span>
      </span>
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title={ar ? 'تدقيق المواقع' : 'GPS Location Audit'}
        description={
          ar
            ? 'إحداثيات GPS لجميع الطلبة مع الكشف التلقائي عن المدينة'
            : 'GPS coordinates with automatic Iraqi city detection'
        }
        icon={Navigation}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          tone="indigo"
          label={ar ? 'إجمالي الطلبة' : 'Total Students'}
          value={enriched.length}
          active={filterGps === 'all'}
          onClick={() => setFilterGps('all')}
        />
        <StatCard
          icon={MapPin}
          tone="emerald"
          label={ar ? 'لديهم GPS' : 'Has GPS'}
          value={withGps}
          active={filterGps === 'has_gps'}
          onClick={() => setFilterGps((p) => (p === 'has_gps' ? 'all' : 'has_gps'))}
        />
        <StatCard
          icon={XCircle}
          tone="rose"
          label={ar ? 'بدون GPS' : 'No GPS'}
          value={withoutGps}
          active={filterGps === 'no_gps'}
          onClick={() => setFilterGps((p) => (p === 'no_gps' ? 'all' : 'no_gps'))}
        />
        <StatCard
          icon={MapIcon}
          tone="blue"
          label={ar ? 'الأقضية والنواحي والقرى' : 'Districts & Villages'}
          value={cityOptions.length}
        />
      </div>

      {/* Toolbar */}
      <div className="card !p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={ar ? 'بحث باسم الطالب أو الصيدلية...' : 'Search by name or pharmacy...'}
            className="flex-1 min-w-[200px]"
          />

          <select className="form-control sm:w-52" value={filterCity} onChange={(e) => setFilterCity(e.target.value)}>
            <option value="">{ar ? 'الأقضية والنواحي والقرى' : 'Districts & Villages'}</option>
            {cityOptions.map((c) => (
              <option key={c.en} value={c.en}>{ar ? c.ar : c.en}</option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-1">
            {[
              { key: 'all', label: ar ? 'الكل' : 'All' },
              { key: 'has_gps', label: ar ? 'لديهم GPS' : 'Has GPS' },
              { key: 'no_gps', label: ar ? 'بدون GPS' : 'No GPS' },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterGps(key)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${filterGps === key
                  ? 'bg-[var(--accent)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select className="form-control sm:w-40" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
            <option value="asc">{ar ? 'الاسم: أ — ي' : 'Name: A — Z'}</option>
            <option value="desc">{ar ? 'الاسم: ي — أ' : 'Name: Z — A'}</option>
          </select>

          <button type="button" className="btn btn-secondary btn-sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{ar ? 'تحديث' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={handleExport}
            disabled={exporting || !filtered.length}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{ar ? 'تصدير Excel' : 'Export Excel'}</span>
          </button>
        </div>

        {(filterCity || filterGps !== 'all' || search) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-light)] text-xs text-[var(--text-muted)]">
            <span>{ar ? 'الفلاتر النشطة:' : 'Active filters:'}</span>
            {filterCity && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 font-semibold text-[var(--accent)]">
                <span>{ar ? cityOptions.find((c) => c.en === filterCity)?.ar : filterCity}</span>
                <button type="button" onClick={() => setFilterCity('')} aria-label="Clear city filter">
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            <span className="ms-auto font-bold text-[var(--accent)]">
              {ar ? `${filtered.length} نتيجة` : `${filtered.length} results`}
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={Search} title={ar ? 'لا توجد نتائج' : 'No results found'} />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block table-wrapper shadow-[var(--shadow-sm)]">
            <table className="min-w-[1000px]">
              <thead>
                <tr>
                  <th className="w-12 text-center">#</th>
                  <th>{ar ? 'اسم الطالب' : 'Student Name'}</th>
                  <th>{ar ? 'الهاتف' : 'Phone'}</th>
                  <th>{ar ? 'اسم الصيدلية' : 'Pharmacy'}</th>
                  <th>{ar ? 'القضاء/الناحية/القرية' : 'District/Sub-district/Village'}</th>
                  <th>{ar ? 'خط العرض (Lat)' : 'Latitude'}</th>
                  <th>{ar ? 'خط الطول (Lng)' : 'Longitude'}</th>
                  <th className="text-end">{ar ? 'الموقع' : 'Location'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, idx) => (
                  <tr key={s.id}>
                    <td className="text-center text-xs text-[var(--text-muted)] tabular-nums">{idx + 1}</td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${s._hasGps
                            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/10 text-rose-500'
                            }`}
                        >
                          {s._profile?.name?.charAt(0) || '?'}
                        </div>
                        <span className="font-semibold text-sm">{s._profile?.name || '—'}</span>
                      </div>
                    </td>
                    <td className="text-xs text-[var(--text-muted)] tabular-nums">{s._profile?.phone || '—'}</td>
                    <td className="text-xs max-w-[180px] break-words">{s.pharmacy_name || <span className="text-[var(--text-muted)]">—</span>}</td>
                    <td><CityBadge city={s._city} /></td>
                    <td><CoordBadge value={s._hasGps ? s.latitude : null} tone="indigo" /></td>
                    <td><CoordBadge value={s._hasGps ? s.longitude : null} tone="blue" /></td>
                    <td className="text-end">
                      {s._hasGps ? (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMapStudent(s)}>
                          <MapIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>{ar ? 'عرض الموقع' : 'View Location'}</span>
                        </button>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Cards */}
          <div className="lg:hidden space-y-3">
            {filtered.map((s, idx) => (
              <div key={s.id} className="card !p-4 space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">#{idx + 1}</span>
                    <p className="font-bold text-sm text-[var(--text-primary)]">{s._profile?.name || '—'}</p>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5 space-y-0.5">
                      {s._profile?.phone && <p>{s._profile.phone}</p>}
                      {s.pharmacy_name && <p>{s.pharmacy_name}</p>}
                    </div>
                  </div>
                  <StatusBadge variant={s._hasGps ? 'success' : 'error'}>
                    {s._hasGps ? 'GPS' : (ar ? 'لا يوجد GPS' : 'No GPS')}
                  </StatusBadge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <CityBadge city={s._city} />
                </div>

                <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs font-mono space-y-1">
                  {s._hasGps ? (
                    <>
                      <p><span className="text-[var(--text-muted)]">{ar ? 'خط العرض: ' : 'Lat: '}</span><strong className="text-[var(--accent)]">{Number(s.latitude).toFixed(6)}</strong></p>
                      <p><span className="text-[var(--text-muted)]">{ar ? 'خط الطول: ' : 'Lng: '}</span><strong className="text-blue-500">{Number(s.longitude).toFixed(6)}</strong></p>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-sans font-semibold text-rose-500">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>{ar ? 'لم يتم تحديد الموقع' : 'Location not set'}</span>
                    </span>
                  )}
                </div>

                {s._hasGps && (
                  <button type="button" className="btn btn-secondary btn-sm w-full" onClick={() => setMapStudent(s)}>
                    <MapIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>{ar ? 'عرض الموقع' : 'View Location'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-[var(--text-muted)]">
            {ar ? `إجمالي: ${filtered.length} طالب` : `Total: ${filtered.length} student(s)`}
          </p>
        </>
      )}

      {/* Map Modal */}
      <Modal
        open={!!mapStudent}
        onClose={() => setMapStudent(null)}
        title={mapStudent ? `${ar ? 'موقع الطالب' : 'Student Location'} — ${mapStudent._profile?.name || '—'}` : ''}
        subtitle={
          mapStudent && (
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              {mapStudent.pharmacy_name && <span>{mapStudent.pharmacy_name}</span>}
              {mapStudent._city && <StatusBadge variant="indigo">{ar ? mapStudent._city.ar : mapStudent._city.en}</StatusBadge>}
            </div>
          )
        }
        icon={MapPin}
        size="lg"
        footer={
          mapStudent && (
            <>
              <a
                href={`https://www.google.com/maps?q=${mapStudent.latitude},${mapStudent.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{ar ? 'فتح في خرائط جوجل' : 'Open in Google Maps'}</span>
              </a>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setMapStudent(null)}>
                {ar ? 'إغلاق' : 'Close'}
              </button>
            </>
          )
        }
      >
        {mapStudent && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3 text-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {ar ? 'خط العرض' : 'Latitude'}
                </p>
                <p className="mt-1 font-mono text-sm sm:text-base font-extrabold text-[var(--accent)]">
                  {Number(mapStudent.latitude).toFixed(6)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {ar ? 'خط الطول' : 'Longitude'}
                </p>
                <p className="mt-1 font-mono text-sm sm:text-base font-extrabold text-blue-600 dark:text-blue-400">
                  {Number(mapStudent.longitude).toFixed(6)}
                </p>
              </div>
            </div>
            <MapInner lat={mapStudent.latitude} lng={mapStudent.longitude} />
          </div>
        )}
      </Modal>
    </div>
  );
}
