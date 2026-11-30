import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: 'GradeHub — Unified Grade & GPA Tracker',
  description: 'Multi-platform academic analytics and What-If grade simulator',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        {children}
        <Script src="https://google.com" strategy="afterInteractive" />
      </body>
    </html>
  );
}
