import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tether | Your personal operator',
  description: 'A private workspace for turning instructions into completed tasks.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
