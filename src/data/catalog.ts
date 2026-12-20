import type { City, ServiceArea, ServiceCategory } from '../types/domain'
import countryPlaces from './pakistanPlaces.json'

export const PAKISTAN_CITIES: City[] = [
  {
    id: 'city-khi',
    slug: 'karachi',
    name: 'Karachi',
    province: 'Sindh',
    lat: 24.8607,
    lng: 67.0011,
  },
  {
    id: 'city-lhr',
    slug: 'lahore',
    name: 'Lahore',
    province: 'Punjab',
    lat: 31.5204,
    lng: 74.3587,
  },
  {
    id: 'city-isb',
    slug: 'islamabad',
    name: 'Islamabad',
    province: 'ICT',
    lat: 33.6844,
    lng: 73.0479,
  },
  {
    id: 'city-rwp',
    slug: 'rawalpindi',
    name: 'Rawalpindi',
    province: 'Punjab',
    lat: 33.5651,
    lng: 73.0169,
  },
  { id: 'city-ryk', slug: 'rahim-yar-khan', name: 'Rahim Yar Khan', province: 'Punjab', lat: 28.42, lng: 70.30 },
  { id: 'city-bwp', slug: 'bahawalpur', name: 'Bahawalpur', province: 'Punjab', lat: 29.3956, lng: 71.6836 },
  { id: 'city-mul', slug: 'multan', name: 'Multan', province: 'Punjab', lat: 30.1575, lng: 71.5249 },
  ...countryPlaces.map(({ur: _ur, ...place}) => ({...place, lat: Number.NaN, lng: Number.NaN})),
]

export const PAKISTAN_AREAS: ServiceArea[] = [
  // Karachi
  { id: 'area-khi-dha', cityId: 'city-khi', name: 'DHA & Clifton', lat: 24.8054, lng: 67.0321 },
  { id: 'area-khi-gulshan', cityId: 'city-khi', name: 'Gulshan-e-Iqbal', lat: 24.9204, lng: 67.0942 },
  { id: 'area-khi-pechs', cityId: 'city-khi', name: 'PECHS & Bahadurabad', lat: 24.8719, lng: 67.0598 },
  { id: 'area-khi-nazimabad', cityId: 'city-khi', name: 'North Nazimabad', lat: 24.9372, lng: 67.0422 },
  { id: 'area-khi-jauhar', cityId: 'city-khi', name: 'Gulistan-e-Jauhar', lat: 24.9181, lng: 67.1292 },
  // Lahore
  { id: 'area-lhr-gulberg', cityId: 'city-lhr', name: 'Gulberg', lat: 31.5117, lng: 74.3497 },
  { id: 'area-lhr-dha', cityId: 'city-lhr', name: 'DHA Phase 1–6', lat: 31.4716, lng: 74.3837 },
  { id: 'area-lhr-model', cityId: 'city-lhr', name: 'Model Town', lat: 31.4828, lng: 74.3247 },
  { id: 'area-lhr-johar', cityId: 'city-lhr', name: 'Johar Town', lat: 31.4697, lng: 74.2728 },
  // Islamabad
  { id: 'area-isb-f6', cityId: 'city-isb', name: 'F-6 / F-7 Markaz', lat: 33.7294, lng: 73.0631 },
  { id: 'area-isb-f10', cityId: 'city-isb', name: 'F-10 / F-11', lat: 33.6941, lng: 73.0124 },
  { id: 'area-isb-g11', cityId: 'city-isb', name: 'G-11 / G-13', lat: 33.6681, lng: 72.9992 },
  // Rawalpindi
  { id: 'area-rwp-saddar', cityId: 'city-rwp', name: 'Saddar & Chaklala', lat: 33.5988, lng: 73.0539 },
  { id: 'area-rwp-bahria', cityId: 'city-rwp', name: 'Bahria Town', lat: 33.5269, lng: 73.1112 },
  { id: 'area-ryk-central', cityId: 'city-ryk', name: 'Central city', lat: 28.42, lng: 70.30 },
  { id: 'area-bwp-central', cityId: 'city-bwp', name: 'Central city', lat: 29.3956, lng: 71.6836 },
  { id: 'area-mul-central', cityId: 'city-mul', name: 'Central city', lat: 30.1575, lng: 71.5249 },
  { id: 'area-ryk-abbasia', cityId: 'city-ryk', name: 'Abbasia Town', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-ryk-satellite', cityId: 'city-ryk', name: 'Satellite Town', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-ryk-model', cityId: 'city-ryk', name: 'Model Town', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-khi-korangi', cityId: 'city-khi', name: 'Korangi', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-khi-malir', cityId: 'city-khi', name: 'Malir', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-khi-lyari', cityId: 'city-khi', name: 'Lyari', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-lhr-cantt', cityId: 'city-lhr', name: 'Cantt', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-lhr-iqbal', cityId: 'city-lhr', name: 'Allama Iqbal Town', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-mul-cantt', cityId: 'city-mul', name: 'Cantt', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-mul-bosan', cityId: 'city-mul', name: 'Bosan Road', lat: Number.NaN, lng: Number.NaN },
  { id: 'area-bwp-model', cityId: 'city-bwp', name: 'Model Town', lat: Number.NaN, lng: Number.NaN },
  ...countryPlaces.map(place => ({id: 'area-'+place.slug+'-central', cityId: place.id, name:'City / district centre',lat:Number.NaN,lng:Number.NaN})),
]

export const DEFAULT_CATEGORIES: ServiceCategory[] = [
  {
    id: 'cat-electrical',
    slug: 'electrical',
    name: 'Electricians',
    pluralName: 'Electricians',
    headline: 'Power back on.',
    description:
      'Distribution boards, UPS & inverter wiring, breaker faults, ceiling fans, and full house diagnostics.',
    sampleJobs: ['Breaker board fault', 'UPS & inverter setup', 'Ceiling fan installation'],
    panelTheme: 'dark',
    active: true,
  },
  {
    id: 'cat-mechanics',
    slug: 'mechanics',
    name: 'Mechanics',
    pluralName: 'Mechanics',
    headline: 'Back on the road.',
    description:
      'Doorstep motorcycle and car diagnostics, battery jump-starts, brake service, and roadside repairs.',
    sampleJobs: ['Car battery & starter', '70cc / 125cc tuning', 'Brake pad replacement'],
    panelTheme: 'light',
    active: true,
  },
  {
    id: 'cat-plumbing',
    slug: 'plumbing',
    name: 'Plumbers',
    pluralName: 'Plumbers',
    headline: 'Fixed. Properly.',
    description:
      'Motor pump fittings, concealed pipe leaks, mixer taps, water tank cleaning, and geyser connections.',
    sampleJobs: ['Water motor repair', 'Gas geyser install', 'Concealed leak trace'],
    panelTheme: 'orange',
    active: true,
  },
  {
    id: 'cat-ac',
    slug: 'ac-repair',
    name: 'AC repair',
    pluralName: 'AC repair',
    headline: 'Cool air restored.',
    description:
      'Inverter split AC servicing, gas refilling, PCB troubleshooting, and seasonal uninstallation.',
    sampleJobs: ['Master AC wash', 'R32 / R410A gas charge', 'Split unit relocation'],
    panelTheme: 'concrete',
    active: true,
  },
  {
    id: 'cat-carpentry',
    slug: 'carpentry',
    name: 'Carpentry',
    pluralName: 'Carpentry',
    headline: 'Built to fit.',
    description:
      'Custom wardrobes, door locks and hinges, kitchen cabinet repairs, and flat-pack furniture assembly.',
    sampleJobs: ['Door lock & alignment', 'Cabinet hinge rebuild', 'Custom shelving'],
    panelTheme: 'dark',
    active: true,
  },
  {
    id: 'cat-painting',
    slug: 'painting',
    name: 'Painters',
    pluralName: 'Painters',
    headline: 'Clean walls. Sharp finish.',
    description:
      'Weather-shield exterior coats, interior emulsion, dampness treatment, and wood polish.',
    sampleJobs: ['Single room repaint', 'Seepage & putty repair', 'Door varnish & polish'],
    panelTheme: 'light',
    active: true,
  },
  {
    id: 'cat-cleaning',
    slug: 'cleaning',
    name: 'Cleaning',
    pluralName: 'Cleaning',
    headline: 'Spotless spaces.',
    description:
      'Deep kitchen & bath sanitation, sofa shampooing, move-in home prep, and office upkeep.',
    sampleJobs: ['Deep home clean', 'Sofa & carpet wash', 'Move-in sanitation'],
    panelTheme: 'concrete',
    active: true,
  },
  {
    id: 'cat-appliance',
    slug: 'appliance-repair',
    name: 'Appliance repair',
    pluralName: 'Appliance repair',
    headline: 'Running like new.',
    description:
      'Automatic washing machines, refrigerators, microwaves, water dispensers, and stabilizers.',
    sampleJobs: ['Washing machine drum', 'Fridge compressor relay', 'Microwave magnetron'],
    panelTheme: 'orange',
    active: true,
  },
  {
    id: 'cat-home-maint',
    slug: 'home-maintenance',
    name: 'Home maintenance',
    pluralName: 'Home maintenance',
    headline: 'Everyday upkeep.',
    description:
      'Curtain rods, wall mounting, masonry touch-ups, welding gates, and general handyman work.',
    sampleJobs: ['TV & shelf mounting', 'Gate hinge weld', 'Tile grouting'],
    panelTheme: 'light',
    active: true,
  },
  {
    id: 'cat-moving',
    slug: 'moving-help',
    name: 'Moving & shifting',
    pluralName: 'Moving & shifting',
    headline: 'Careful lifting.',
    description:
      'Room packing, furniture dismantling and reassembly, and local household shifting help.',
    sampleJobs: ['Bed frame dismantle', 'Box packing', 'Appliance shifting'],
    panelTheme: 'concrete',
    active: true,
  },
]

export function getCityById(cityId: string): City | undefined {
  return PAKISTAN_CITIES.find((c) => c.id === cityId)
}

export function getAreaById(areaId: string | null | undefined): ServiceArea | undefined {
  if (!areaId) return undefined
  return PAKISTAN_AREAS.find((a) => a.id === areaId) ?? PAKISTAN_CITIES.flatMap(c=>[{id:c.id+':all',cityId:c.id,name:'Whole city',lat:NaN,lng:NaN},{id:c.id+':other',cityId:c.id,name:'Other / unlisted area',lat:NaN,lng:NaN}]).find(a=>a.id===areaId)
}

export function getAreasForCity(cityId: string): ServiceArea[] {
  return [...PAKISTAN_AREAS.filter((a) => a.cityId === cityId), ...(getCityById(cityId)?[{id:cityId+':other',cityId,name:'Other / unlisted area',lat:NaN,lng:NaN}]:[])]
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function findNearestArea(lat: number, lng: number): { city: City; area: ServiceArea } {
  let bestArea = PAKISTAN_AREAS[0]
  let bestDistance = Infinity
  for (const area of PAKISTAN_AREAS) {
    const dist = haversineKm(lat, lng, area.lat, area.lng)
    if (dist < bestDistance) {
      bestDistance = dist
      bestArea = area
    }
  }
  const city = getCityById(bestArea.cityId) ?? PAKISTAN_CITIES[0]
  return { city, area: bestArea }
}


// GPS is deliberately approximate: never map distant coordinates to an unrelated city.
export function matchSupportedLocation(lat: number, lng: number, accuracyMeters = 0) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || accuracyMeters > 35000) return null
  const city = PAKISTAN_CITIES.filter(c=>Number.isFinite(c.lat)&&Number.isFinite(c.lng)).sort((a,b) => haversineKm(lat,lng,a.lat,a.lng)-haversineKm(lat,lng,b.lat,b.lng))[0]
  if (haversineKm(lat,lng,city.lat,city.lng)>35) return null
  const area = getAreasForCity(city.id).filter(a=>Number.isFinite(a.lat)&&Number.isFinite(a.lng)).sort((a,b)=>haversineKm(lat,lng,a.lat,a.lng)-haversineKm(lat,lng,b.lat,b.lng))[0]
  // Only select a particular area on sufficiently accurate, close readings.
  return { cityId: city.id, areaId: area && accuracyMeters < 3000 && haversineKm(lat,lng,area.lat,area.lng)<4 ? area.id : null, source: 'gps' as const }
}

export function coversArea(worker: {cityId:string; serviceAreaIds:string[]}, cityId:string, areaId:string|null) {
 return worker.cityId===cityId && (!areaId || worker.serviceAreaIds.includes(cityId+':all') || worker.serviceAreaIds.includes(areaId))
}
