import './globals.css';
import Sidebar from '@/components/Sidebar';

export const metadata = {
  title: {
    default: 'ProdTrack · Work Order Produksi',
    template: '%s · ProdTrack',
  },
  description:
    'Sistem pengelolaan work order produksi: perencanaan, progres, quality control, dan log aktivitas.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <div className="app">
          <Sidebar />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
