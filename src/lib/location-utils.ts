/**
 * Location utilities for displaying stylist location data
 * Uses Google Maps Geocoding API to fill in missing location details
 * while protecting exact coordinates from being exposed.
 */

/** Country code to flag emoji mapping */
const COUNTRY_FLAG_MAP: Record<string, string> = {
  // Full names
  'Germany': '🇩🇪', 'Deutschland': '🇩🇪',
  'Kenya': '🇰🇪',
  'Belgium': '🇧🇪', 'Belgique': '🇧🇪', 'België': '🇧🇪',
  'United Kingdom': '🇬🇧',
  'United States': '🇺🇸',
  'France': '🇫🇷',
  'Switzerland': '🇨🇭', 'Schweiz': '🇨🇭', 'Suisse': '🇨🇭',
  'Austria': '🇦🇹', 'Österreich': '🇦🇹',
  'Netherlands': '🇳🇱', 'Nederland': '🇳🇱',
  'Italy': '🇮🇹', 'Italia': '🇮🇹',
  'Spain': '🇪🇸', 'España': '🇪🇸',
  'Portugal': '🇵🇹',
  'Poland': '🇵🇱', 'Polska': '🇵🇱',
  'Sweden': '🇸🇪', 'Sverige': '🇸🇪',
  'Norway': '🇳🇴', 'Norge': '🇳🇴',
  'Denmark': '🇩🇰', 'Danmark': '🇩🇰',
  'Finland': '🇫🇮', 'Suomi': '🇫🇮',
  'Ireland': '🇮🇪',
  'Czech Republic': '🇨🇿', 'Czechia': '🇨🇿', 'Česko': '🇨🇿',
  'Greece': '🇬🇷', 'Ελλάδα': '🇬🇷',
  'Turkey': '🇹🇷', 'Türkiye': '🇹🇷',
  'South Africa': '🇿🇦',
  'Nigeria': '🇳🇬',
  'Ghana': '🇬🇭',
  'Tanzania': '🇹🇿',
  'Uganda': '🇺🇬',
  'Ethiopia': '🇪🇹',
  'Senegal': '🇸🇳',
  'Cameroon': '🇨🇲',
  'Canada': '🇨🇦',
  'Brazil': '🇧🇷', 'Brasil': '🇧🇷',
  'Australia': '🇦🇺',
  'Japan': '🇯🇵',
  'India': '🇮🇳',
  // ISO 3166-1 alpha-2 codes
  'DE': '🇩🇪', 'KE': '🇰🇪', 'BE': '🇧🇪', 'GB': '🇬🇧', 'UK': '🇬🇧',
  'US': '🇺🇸', 'USA': '🇺🇸', 'FR': '🇫🇷', 'CH': '🇨🇭', 'AT': '🇦🇹',
  'NL': '🇳🇱', 'IT': '🇮🇹', 'ES': '🇪🇸', 'PT': '🇵🇹', 'PL': '🇵🇱',
  'SE': '🇸🇪', 'NO': '🇳🇴', 'DK': '🇩🇰', 'FI': '🇫🇮', 'IE': '🇮🇪',
  'CZ': '🇨🇿', 'GR': '🇬🇷', 'TR': '🇹🇷', 'ZA': '🇿🇦', 'NG': '🇳🇬',
  'GH': '🇬🇭', 'TZ': '🇹🇿', 'UG': '🇺🇬', 'ET': '🇪🇹', 'SN': '🇸🇳',
  'CM': '🇨🇲', 'CA': '🇨🇦', 'BR': '🇧🇷', 'AU': '🇦🇺', 'JP': '🇯🇵',
  'IN': '🇮🇳',
};

/** Country code to ISO alpha-2 mapping */
const COUNTRY_CODE_MAP: Record<string, string> = {
  'Germany': 'DE', 'Deutschland': 'DE',
  'Kenya': 'KE',
  'Belgium': 'BE', 'Belgique': 'BE', 'België': 'BE',
  'United Kingdom': 'GB',
  'United States': 'US',
  'France': 'FR',
  'Switzerland': 'CH', 'Schweiz': 'CH', 'Suisse': 'CH',
  'Austria': 'AT', 'Österreich': 'AT',
  'Netherlands': 'NL', 'Nederland': 'NL',
  'Italy': 'IT', 'Italia': 'IT',
  'Spain': 'ES', 'España': 'ES',
  'Portugal': 'PT',
  'Poland': 'PL', 'Polska': 'PL',
  'Sweden': 'SE', 'Sverige': 'SE',
  'Norway': 'NO', 'Norge': 'NO',
  'Denmark': 'DK', 'Danmark': 'DK',
  'Finland': 'FI', 'Suomi': 'FI',
  'Ireland': 'IE',
  'Czech Republic': 'CZ', 'Czechia': 'CZ', 'Česko': 'CZ',
  'Greece': 'GR', 'Ελλάδα': 'GR',
  'Turkey': 'TR', 'Türkiye': 'TR',
  'South Africa': 'ZA',
  'Nigeria': 'NG',
  'Ghana': 'GH',
  'Tanzania': 'TZ',
  'Uganda': 'UG',
  'Ethiopia': 'ET',
  'Senegal': 'SN',
  'Cameroon': 'CM',
  'Canada': 'CA',
  'Brazil': 'BR', 'Brasil': 'BR',
  'Australia': 'AU',
  'Japan': 'JP',
  'India': 'IN',
};

/**
 * Get the flag emoji for a country name or ISO code.
 * Falls back to generating flag from ISO 3166-1 alpha-2 regional indicator symbols.
 */
export function getCountryFlag(country: string): string {
  if (!country) return '';
  
  // Direct lookup
  const flag = COUNTRY_FLAG_MAP[country];
  if (flag) return flag;
  
  // Try to generate flag from 2-letter ISO code using regional indicator symbols
  const code = country.toUpperCase().trim();
  if (code.length === 2 && /^[A-Z]{2}$/.test(code)) {
    // Convert to regional indicator symbol pairs (Unicode flag emoji)
    const codePoints = [...code].map(c => 0x1F1E6 + c.charCodeAt(0) - 65);
    return String.fromCodePoint(...codePoints);
  }
  
  return '';
}

/**
 * Get the ISO 3166-1 alpha-2 country code for a country name.
 */
export function getCountryCode(country: string): string {
  if (!country) return '';
  
  // If already a 2-letter code, return it
  const upper = country.toUpperCase().trim();
  if (upper.length === 2 && /^[A-Z]{2}$/.test(upper)) return upper;
  
  return COUNTRY_CODE_MAP[country] || '';
}

export interface LocationData {
  city?: string;
  country?: string;
  countryCode?: string;
  postalCode?: string;
  flag?: string;
}

/**
 * Build a formattted location string from stylist data.
 * Combines city, PLZ, country code, and flag.
 * 
 * Format examples:
 *  - "Berlin 10115, 🇩🇪 DE"
 *  - "01127, 🇩🇪 DE"  (city missing but postal code & country available)
 *  - "Nairobi, 🇰🇪 KE"  (no postal code)
 *  - undefined  (no data at all)
 */
export function formatStylistLocation(data: {
  location_city?: string;
  location_country?: string;
  location_postal_code?: string;
}): string | undefined {
  const city = data.location_city?.trim();
  const country = data.location_country?.trim();
  const postalCode = data.location_postal_code?.trim();
  
  // Use country as ISO code or full name
  const flag = country ? getCountryFlag(country) : '';
  const countryCode = country ? getCountryCode(country) : '';
  
  if (!city && !country && !postalCode) return undefined;
  
  // Build main part: "City PLZ" or just "City" or just "PLZ"
  // We want to ensure PLZ is included if available
  const mainParts = [city, postalCode].filter(Boolean);
  const mainPart = mainParts.join(' ');
  
  // Build country part: "🇩🇪 DE"
  const countryParts = [flag, countryCode].filter(Boolean);
  const countryPart = countryParts.join(' ');
  
  if (mainPart && countryPart) {
    return `${mainPart}, ${countryPart}`;
  }
  
  return mainPart || countryPart || undefined;
}

/**
 * Formats a price with its currency symbol (defaults to Euro for this region).
 * Handles both numeric prices and strings that might already have symbols.
 */
export function formatPrice(price: string | number | undefined, currency: string = '€'): string {
  if (price === undefined || price === null) return 'Contact for price';
  
  const priceStr = String(price).trim();
  
  // If it already has a common currency symbol, return as is
  if (/[€$£¥Ksh]/.test(priceStr)) {
    return priceStr;
  }
  
  // If it's a number, format it
  const numericPrice = parseFloat(priceStr.replace(/[^0-9.]/g, ''));
  if (isNaN(numericPrice)) return priceStr;
  
  // In many European regions, the symbol follows the amount (e.g., 180 €)
  // but for the UK and USA it precedes it. 
  // For Strandly, we'll prefix it as and standard in many regions: €180
  return `${currency}${numericPrice}`;
}

/**
 * Extract location data from a stylist object
 */
export function extractLocationData(stylist: any): LocationData {
  if (!stylist) return { postalCode: undefined };

  const city = stylist.location_city?.trim() || undefined;
  const country = stylist.location_country?.trim() || undefined;
  const postalCode = stylist.location_postal_code?.trim() || undefined;
  
  return {
    city,
    country,
    countryCode: country ? getCountryCode(country) : undefined,
    postalCode,
    flag: country ? getCountryFlag(country) : undefined,
  };
}

/**
 * Reverse-geocode coordinates using the Google Maps Geocoding API
 * to retrieve city and country when they're missing from the database.
 * 
 * Uses the Maps JavaScript API Geocoder (already loaded with the map).
 * Only returns city-level info — never exposes exact street addresses.
 */
export async function reverseGeocodeLocation(
  lat: number,
  lng: number
): Promise<{ city?: string; country?: string; postalCode?: string } | null> {
  // Check if Google Maps API is loaded
  if (typeof google === 'undefined' || !google.maps) {
    console.warn('Google Maps API not loaded, cannot reverse geocode');
    return null;
  }

  try {
    const geocoder = new google.maps.Geocoder();
    const response = await geocoder.geocode({ location: { lat, lng } });
    
    if (!response.results || response.results.length === 0) {
      return null;
    }
    
    let city: string | undefined;
    let country: string | undefined;
    let postalCode: string | undefined;
    
    // Iterate through results to find the most relevant data
    for (const result of response.results) {
      for (const component of result.address_components) {
        // Get city (locality or postal town)
        if (!city && (component.types.includes('locality') || component.types.includes('postal_town'))) {
          city = component.long_name;
        }
        // District/Neighborhood precision (e.g. "Pieschen")
        // We prioritize these if they are found because they give better local context
        if (!city && (
          component.types.includes('sublocality') || 
          component.types.includes('sublocality_level_1') ||
          component.types.includes('neighborhood')
        )) {
          city = component.long_name;
        }
        // Fallback to administrative area for city
        if (!city && (component.types.includes('administrative_area_level_1') || component.types.includes('administrative_area_level_2') || component.types.includes('administrative_area_level_3'))) {
          city = component.long_name;
        }
        // Get country (short name = ISO code like "DE")
        if (!country && component.types.includes('country')) {
          country = component.short_name; // e.g. "DE", "KE"
        }
        // Get postal code
        if (!postalCode && component.types.includes('postal_code')) {
          postalCode = component.long_name;
        }
      }
      
      // If we have some data, keep looking for better results but don't stop too early
      // unless we have the holy trinity: city (or district), country, and postal code
      if (city && country && postalCode) break;
    }
    
    return { city, country, postalCode };
  } catch (error) {
    console.error('Reverse geocoding failed:', error);
    return null;
  }
}
