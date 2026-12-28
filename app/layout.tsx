import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Sans_Arabic, Noto_Kufi_Arabic } from 'next/font/google'
import './globals.css'

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
})

const kufi = Noto_Kufi_Arabic({
  subsets: ['arabic'],
  weight: ['500', '700', '800'],
  variable: '--font-kufi',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'منصة غرسة | قسم التشجير والحدائق',
  description:
    'منصة غرسة لقسم التشجير والحدائق بدائرة الشؤون الفنية: تقديم طلبات الشتلات للأفراد والمدارس والجهات الحكومية والقطاع الخاص ومشاريع التشجير.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#1f4a32',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl" className={`bg-background ${plexArabic.variable} ${kufi.variable}`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
