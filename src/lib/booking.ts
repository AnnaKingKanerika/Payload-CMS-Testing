/**
 * Which Microsoft Bookings calendar a visitor gets, by location: the rules of the WordPress
 * shortcode [dynamic_calendly_widget] (dk_get_bookings_link_by_location), unchanged.
 *   Canada → Dylan · USA: Northeast / Midwest → Dylan, South / West / territories → Bhupen,
 *   any other state → Dylan · every other country → the India region calendar (Kshitij).
 * (WordPress also had county exceptions for California → Sharad and Georgia → Vish; location
 * headers carry no county, so they never applied there either. Kept below for when one does.)
 */

const LINKS = {
  dylan: 'https://outlook.office.com/book/TeamKanerika@kanerika.com/s/7Ron7_wbs0Oqq9tZcCCDHw2?ismsaljsauthenabled',
  bhupen: 'https://outlook.office.com/book/TeamKanerika@kanerika.com/s/lpOqsCH6dEWXbh_YjekeFA2',
  sharad: 'https://bookings.cloud.microsoft/book/TeamKanerika@kanerika.com/s/Kd6VueQkC0in73SVlFFccw2?ismsaljsauthenabled',
  vish: 'https://bookings.cloud.microsoft/book/TeamKanerika@kanerika.com/s/9nsDAqAXAECVYw_ayH-wqQ2?ismsaljsauthenabled',
  rest: 'https://outlook.office.com/book/ScheduleaFreeConsultationRegionIndia@kanerika.com/s/16GT1EloZkG-vHdIONuWMw2?ismsaljsauthenabled',
}

const DYLAN_STATES = [
  'connecticut', 'maine', 'massachusetts', 'new hampshire', 'rhode island', 'vermont',
  'new jersey', 'new york', 'pennsylvania',
  'illinois', 'indiana', 'michigan', 'ohio', 'wisconsin',
  'iowa', 'kansas', 'minnesota', 'missouri', 'nebraska', 'north dakota', 'south dakota',
]

const BHUPEN_STATES = [
  'delaware', 'florida', 'georgia', 'maryland', 'north carolina', 'south carolina',
  'virginia', 'district of columbia', 'west virginia',
  'alabama', 'kentucky', 'mississippi', 'tennessee',
  'arkansas', 'louisiana', 'oklahoma', 'texas',
  'arizona', 'colorado', 'idaho', 'montana', 'nevada', 'new mexico', 'utah', 'wyoming',
  'alaska', 'hawaii', 'washington', 'oregon', 'california', 'puerto rico',
  'guam', 'american samoa', 'u.s. virgin islands', 'northern mariana islands',
]

const CA_COUNTIES = ['los angeles', 'orange', 'san diego', 'riverside', 'san bernardino', 'ventura', 'santa barbara', 'imperial', 'kern', 'san luis obispo']
const GA_COUNTIES = ['cherokee', 'clayton', 'cobb', 'dekalb', 'douglas', 'fayette', 'forsyth', 'fulton', 'gwinnett', 'henry', 'rockdale']

/** US state / territory codes (Vercel sends "TX"; Cloudflare sends "Texas"). */
const US_STATES: Record<string, string> = {
  AL: 'alabama', AK: 'alaska', AZ: 'arizona', AR: 'arkansas', CA: 'california', CO: 'colorado', CT: 'connecticut', DE: 'delaware',
  DC: 'district of columbia', FL: 'florida', GA: 'georgia', HI: 'hawaii', ID: 'idaho', IL: 'illinois', IN: 'indiana', IA: 'iowa',
  KS: 'kansas', KY: 'kentucky', LA: 'louisiana', ME: 'maine', MD: 'maryland', MA: 'massachusetts', MI: 'michigan', MN: 'minnesota',
  MS: 'mississippi', MO: 'missouri', MT: 'montana', NE: 'nebraska', NV: 'nevada', NH: 'new hampshire', NJ: 'new jersey',
  NM: 'new mexico', NY: 'new york', NC: 'north carolina', ND: 'north dakota', OH: 'ohio', OK: 'oklahoma', OR: 'oregon',
  PA: 'pennsylvania', RI: 'rhode island', SC: 'south carolina', SD: 'south dakota', TN: 'tennessee', TX: 'texas', UT: 'utah',
  VT: 'vermont', VA: 'virginia', WA: 'washington', WV: 'west virginia', WI: 'wisconsin', WY: 'wyoming',
  PR: 'puerto rico', GU: 'guam', AS: 'american samoa', VI: 'u.s. virgin islands', MP: 'northern mariana islands',
}

/** A state given as a code ("TX") or a name ("Texas") → its lower-case name. */
export const usStateName = (region: string) => {
  const r = region.trim()
  return (US_STATES[r.toUpperCase()] ?? r).toLowerCase()
}

/** The Bookings calendar for a country (ISO code, e.g. "US"), state / region and county. */
export function bookingUrlFor(country: string, state = '', county = ''): string {
  const c = country.trim().toLowerCase()
  const s = usStateName(state)
  const k = county.trim().toLowerCase()
  if (['ca', 'canada'].includes(c)) return LINKS.dylan
  if (['us', 'usa', 'united states', 'united states of america'].includes(c)) {
    if (s === 'california' && CA_COUNTIES.includes(k)) return LINKS.sharad
    if (s === 'georgia' && GA_COUNTIES.includes(k)) return LINKS.vish
    if (DYLAN_STATES.includes(s)) return LINKS.dylan
    if (BHUPEN_STATES.includes(s)) return LINKS.bhupen
    return LINKS.dylan
  }
  return LINKS.rest
}
