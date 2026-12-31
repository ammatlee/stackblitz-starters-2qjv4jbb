import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AuthProvider } from '../components/AuthProvider';
import SiteHeader from '../components/SiteHeader';
import OfflineBanner from '../components/OfflineBanner';
import FeedbackButton from '../components/FeedbackButton';
import ModuleHelp from '../components/ModuleHelp';
import { DialogProvider } from '../components/DialogProvider';

export const metadata: Metadata = {
  title: 'RDK-Class | Class & Technical Assistant',
  description: 'Integrated digital working assistant for classification surveyors.',
  manifest: '/manifest.webmanifest',
  themeColor: '#102b46',
  icons: { icon: '/icon-192.png', apple: '/icon-512.png' },
  appleWebApp: { capable: true, title: 'RDK', statusBarStyle: 'default' },
  // Terjemahan otomatis browser mengubah DOM dan membuat React gagal membuang node lama (blok menumpuk saat ganti tab)
  other: { google: 'notranslate' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" translate="no">
      <body className="antialiased">
        <AuthProvider>
          <DialogProvider>
            <a className="rdk-skip-link" href="#rdk-main-content">Lewati navigasi</a>
            <SiteHeader />
            <div id="rdk-main-content" className="rdk-app-content" tabIndex={-1}>
              {children}
            </div>
            <OfflineBanner />
            <FeedbackButton />
            <ModuleHelp />
          </DialogProvider>
        </AuthProvider>
      </body>
    </html>
  );
}