import type { Metadata } from 'next'
import { Schibsted_Grotesk, Space_Grotesk } from 'next/font/google'
import React from 'react'

import { BackToTop } from '@/components/site/BackToTop'
import { Footer } from '@/components/site/Footer'
import { Header } from '@/components/site/Header'
import { SiteAdminBar } from '@/components/site/SiteAdminBar'

import './styles.css'

/** kanerika.com's typeface (Elementor global typography). */
const schibsted = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-sans',
})

/** Secondary typeface (Elementor buttons, copyright line, some headings). */
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
  variable: '--font-space',
})


export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://kanerika.com'),
  title: { default: 'Kanerika', template: '%s | Kanerika' },
  icons: {
    icon: [
      { url: '/brand/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/favicon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/brand/apple-touch-icon.png',
  },
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-scroll-behavior: the site scrolls smoothly (styles.css), but Next.js turns that off while
    // changing pages, so a new page opens at its top (header) instead of gliding up from the footer.
    <html className={`${schibsted.variable} ${spaceGrotesk.variable}`} data-scroll-behavior="smooth" lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {/* WordPress admin bar: only for logged-in CMS users. */}
        <SiteAdminBar />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <BackToTop />
      </body>
    </html>
  )
}
