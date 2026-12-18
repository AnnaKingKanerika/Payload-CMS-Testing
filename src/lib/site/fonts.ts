import { Schibsted_Grotesk, Space_Grotesk } from 'next/font/google'

/** kanerika.com's typeface (Elementor global typography). */
export const schibsted = Schibsted_Grotesk({
  subsets: ['latin'],
  // The weights kanerika.com loads: text set to 500 / 700 is drawn with 400 / 800 there, so the
  // same here (a real 500 runs wider and wraps lines differently).
  weight: ['400', '600', '800'],
  display: 'swap',
  variable: '--font-sans',
})

/** Secondary typeface (Elementor buttons, copyright line, some headings). */
export const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-space',
})
