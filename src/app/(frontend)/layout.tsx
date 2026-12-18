import type { Metadata } from 'next'
import { Schibsted_Grotesk, Space_Grotesk } from 'next/font/google'
import React from 'react'

import { AdditionalCss } from '@/components/site/AdditionalCss'
import { BackToTop } from '@/components/site/BackToTop'
import { CustomCodeHost } from '@/components/site/customCode/CustomCodeHost'
import { Footer } from '@/components/site/Footer'
import { FormErrors } from '@/components/site/FormErrors'
import { Header } from '@/components/site/Header'
import { NavigationProgress } from '@/components/site/NavigationProgress'
import { PopupHost } from '@/components/site/popups/PopupHost'
import { SiteSchema } from '@/components/site/SchemaCode'
import { SiteAdminBar } from '@/components/site/SiteAdminBar'
import { getSeoSettings } from '@/lib/site/data'
import { AppearanceCss } from '@/components/site/AppearanceCss'

import './styles.css'

/** kanerika.com's typeface (Elementor global typography). */
const schibsted = Schibsted_Grotesk({
  subsets: ['latin'],
  // The weights kanerika.com loads: text set to 500 / 700 is drawn with 400 / 800 there, so the
  // same here (a real 500 runs wider and wraps lines differently).
  weight: ['400', '600', '800'],
  display: 'swap',
  variable: '--font-sans',
})

/** Secondary typeface (Elementor buttons, copyright line, some headings). */
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-space',
})


/** kanerika.com's icons (public/brand), used until Settings → General has a Site Icon. */
const brandIcons: Metadata['icons'] = {
  icon: [
    { url: '/brand/favicon-32.png', sizes: '32x32', type: 'image/png' },
    { url: '/brand/favicon-192.png', sizes: '192x192', type: 'image/png' },
  ],
  apple: '/brand/apple-touch-icon.png',
}

/**
 * The site's metadata: default title "Site name | Tagline" (pages set their own), the Site Icon and
 * og:site_name / og:locale (Settings → General; the SEO site name wins), and the search engines'
 * verification tags (Tools → Payload SEO → Webmaster Tools).
 */
export async function generateMetadata(): Promise<Metadata> {
  const { verification: v, siteName, separator, tagline, language, siteIcon } = await getSeoSettings()
  const other: Record<string, string> = {}
  if (v.bing) other['msvalidate.01'] = v.bing
  if (v.pinterest) other['p:domain_verify'] = v.pinterest
  if (v.baidu) other['baidu-site-verification'] = v.baidu
  if (v.facebook) other['facebook-domain-verification'] = v.facebook
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://kanerika.com'),
    title: { default: tagline ? `${siteName} ${separator} ${tagline}` : siteName, template: `%s ${separator} ${siteName}` },
    icons: siteIcon ? { icon: siteIcon, apple: siteIcon } : brandIcons,
    openGraph: { siteName, locale: language.replace('-', '_') },
    verification: { google: v.google || undefined, yandex: v.yandex || undefined, other },
  }
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // Settings → General "Site Language".
  const { language } = await getSeoSettings()
  return (
    // data-scroll-behavior: the site scrolls smoothly (styles.css), but Next.js turns that off while
    // changing pages, so a new page opens at its top (header) instead of gliding up from the footer.
    <html className={`${schibsted.variable} ${spaceGrotesk.variable}`} data-scroll-behavior="smooth" lang={language}>
      <body>
        <NavigationProgress />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {/* WordPress admin bar: only for logged-in CMS users. */}
        <SiteAdminBar />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <BackToTop />
        {/* Site forms: the browser's "required / wrong format" messages shown under each field. */}
        <FormErrors />
        {/* Tools → Payload SEO → Schema: Organization / WebSite and the site-wide schema code. */}
        <SiteSchema />
        {/* Reuse Templates → Popups: only their open rules; the window loads when one opens. */}
        <PopupHost />
        {/* Tools → Custom Codes: snippets for the page shown (Elementor → Custom Code). */}
        <CustomCodeHost />
        {/* Appearance > Additional CSS: last, so it overrides every other style. */}
        {/* Appearance → Styles: button and heading styles, brand colours (src/lib/appearance). */}
        <AppearanceCss />
        <AdditionalCss />
      </body>
    </html>
  )
}
