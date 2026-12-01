import { bookingUrlFor } from '@/lib/booking'

/**
 * GET or POST /next/booking-url → the visitor's Microsoft Bookings calendar (src/lib/booking.ts),
 * in the shape WordPress's admin-ajax "dk_ip_fallback_location" returned:
 *   { success: true, data: { booking_url, location_info } }
 * The location comes from the hosting's visitor-location headers: Vercel (x-vercel-ip-*), or
 * Cloudflare (cf-ipcountry, cf-region) when it sits in front. Without them (local development,
 * an unknown visitor) the rest-of-world calendar is used, so the form always loads.
 */
function locate(request: Request) {
  const h = request.headers
  const dec = (v: string | null) => {
    try {
      return v ? decodeURIComponent(v) : ''
    } catch {
      return v ?? ''
    }
  }
  const country = (h.get('x-vercel-ip-country') || h.get('cf-ipcountry') || '').toUpperCase()
  const region = dec(h.get('cf-region')) || dec(h.get('x-vercel-ip-country-region'))
  const regionCode = (h.get('cf-region-code') || h.get('x-vercel-ip-country-region') || '').toUpperCase()
  const city = dec(h.get('x-vercel-ip-city') || h.get('cf-ipcity'))
  return { country: country === 'XX' || country === 'T1' ? '' : country, region, regionCode, city }
}

function answer(request: Request) {
  const loc = locate(request)
  return Response.json(
    {
      success: true,
      data: {
        booking_url: bookingUrlFor(loc.country, loc.region || loc.regionCode),
        location_info: { city: loc.city || 'Unknown', state: loc.region, region_code: loc.regionCode, country: loc.country || 'Unknown' },
      },
    },
    // Per visitor: never cached.
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}

export const GET = answer
export const POST = answer
