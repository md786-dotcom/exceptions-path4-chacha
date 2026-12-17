import '@fontsource-variable/archivo/wdth.css';
import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';

export const metadata: Metadata = {
  title: { default: 'Dunder Mifflin Shipment Tracker', template: '%s | Dunder Mifflin Shipment Tracker' },
  description: 'See where your paper is, as it moves.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // the security policy's nonce needs a fresh render per request
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="masthead">
          <Link className="wordmark" href="/">Dunder Mifflin <span>Shipment Tracker</span></Link>
          <Link href="/shipments">Dispatch board</Link>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
