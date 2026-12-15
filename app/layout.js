import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { Toaster } from 'react-hot-toast';
import localFont from 'next/font/local';

// Self-hosted variable fonts (2 compact .woff2 files total covering weights 300–800
// for both Arabic and English — zero external Google Fonts latency or build failures).
const plusJakartaSans = localFont({
  src: './fonts/plus-jakarta-sans-latin.woff2',
  weight: '300 800',
  style: 'normal',
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const cairo = localFont({
  src: './fonts/cairo-arabic.woff2',
  weight: '300 800',
  style: 'normal',
  variable: '--font-cairo',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC',
    },
  ],
});

// Runs synchronously before first paint so saved theme & RTL/LTR direction apply with zero flash.
const INIT_UI_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem('ptms_theme');if(t==='light'||t==='dark'){d.setAttribute('data-theme',t);d.classList.toggle('dark',t==='dark');}var l=localStorage.getItem('ptms_lang');if(l==='en'||l==='ar'){d.lang=l;d.dir=l==='ar'?'rtl':'ltr';}}catch(e){}})();`;

export const metadata = {
  title: 'PTMS – Pharmacy Training Management System',
  description: 'A modern platform for managing pharmacy student training, supervision, and reporting in Al-Hadba\'a University.',
  keywords: 'pharmacy training, student management, Iraq pharmacy, training system',
  icons: {
    icon: '/icon.png',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${cairo.variable} dark`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_UI_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased">
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              {children}
              <Toaster
                position="top-center"
                toastOptions={{
                  duration: 3800,
                  style: {
                    background: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    boxShadow: 'var(--shadow)',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                  },
                  success: {
                    iconTheme: { primary: '#10b981', secondary: '#ffffff' },
                  },
                  error: {
                    iconTheme: { primary: '#ef4444', secondary: '#ffffff' },
                  },
                }}
              />
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
