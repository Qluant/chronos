const holidayCache = new Map();
let countriesCache = null;

const FALLBACK_COUNTRIES = [
  { countryCode: 'UA', name: 'Ukraine' },
  { countryCode: 'US', name: 'United States' },
  { countryCode: 'GB', name: 'United Kingdom' },
  { countryCode: 'DE', name: 'Germany' },
  { countryCode: 'PL', name: 'Poland' },
  { countryCode: 'FR', name: 'France' },
  { countryCode: 'CA', name: 'Canada' }
];

const fetchHolidaysByYearAndCountry = async (year, countryCode) => {
  const normalizedCountry = String(countryCode || 'UA').toUpperCase().slice(0, 2);
  const numericYear = Number(year) || new Date().getFullYear();
  const cacheKey = `${numericYear}-${normalizedCountry}`;

  if (holidayCache.has(cacheKey)) {
    return holidayCache.get(cacheKey);
  }

  const url = `https://date.nager.at/api/v3/PublicHolidays/${numericYear}/${normalizedCountry}`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      return [];
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      return [];
    }
    const normalized = data.map((item, idx) => ({
      id: `holiday-${normalizedCountry}-${item.date}-${idx}`,
      title: item.localName && item.localName !== item.name
        ? `${item.name} (${item.localName})`
        : item.name,
      name: item.name,
      localName: item.localName,
      date: item.date,
      startDate: `${item.date}T00:00:00.000Z`,
      endDate: `${item.date}T23:59:59.999Z`,
      allDay: true,
      countryCode: normalizedCountry,
      type: 'holiday',
      isHoliday: true,
      color: '#f59e0b'
    }));
    holidayCache.set(cacheKey, normalized);
    return normalized;
  } catch (err) {
    return [];
  }
};

const getAvailableCountries = async () => {
  if (countriesCache) {
    return countriesCache;
  }
  try {
    const response = await fetch('https://date.nager.at/api/v3/AvailableCountries', {
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) {
      return FALLBACK_COUNTRIES;
    }
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      return FALLBACK_COUNTRIES;
    }
    countriesCache = data.sort((a, b) => a.name.localeCompare(b.name));
    return countriesCache;
  } catch (err) {
    return FALLBACK_COUNTRIES;
  }
};

module.exports = {
  fetchHolidaysByYearAndCountry,
  getAvailableCountries,
  FALLBACK_COUNTRIES
};
