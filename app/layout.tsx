import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Lesvoorbereiding AI',
  description: 'Genereer lesvoorbereidingen voor PAV met AI.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>
        <div className="app-shell">
          <header className="app-header">
            <div>
              <h1>Lesvoorbereiding AI</h1>
              <p>Snelle lesvoorbereidingen voor PAV Mavo en PAV Nederlands.</p>
            </div>
          </header>
          <main className="app-main">{children}</main>
        </div>
      </body>
    </html>
  );
}
