import { chinaCities } from '../static/city';
import { US_STATES, US_CITIES, CITY_TO_STATE } from '@/static/us_locations';
import { US_PARKS } from '@/static/us_parks';
import { decodePolylineWithBBox } from '@core/polyline';
import { parseMovingTime } from '@core/activityIndex';
import {
  MUNICIPALITY_CITIES_ARR,
  RUN_TITLES,
  ACTIVITY_TYPES,
  RICH_TITLE,
} from './const';

export type Coordinate = [number, number];

export type RunIds = Array<number> | [];

// Check for units environment variable
const IS_IMPERIAL = import.meta.env.VITE_USE_IMPERIAL === 'true';
export const M_TO_DIST = IS_IMPERIAL ? 1609.344 : 1000; // Meters to Mi or Km
export const M_TO_ELEV = IS_IMPERIAL ? 3.28084 : 1; // Meters to Feet or Meters
export const DIST_UNIT = IS_IMPERIAL ? 'mi' : 'km'; // Label
export const ELEV_UNIT = IS_IMPERIAL ? 'ft' : 'm'; // Label

export interface Activity {
  run_id: number;
  name: string;
  distance: number;
  moving_time: string;
  type: string;
  subtype: string;
  start_date: string;
  start_date_local: string;
  location_country?: string | null;
  summary_polyline?: string | null;
  average_heartrate?: number | null;
  elevation_gain: number | null;
  average_speed: number;
  streak: number;
}

const titleForShow = (run: Activity): string => {
  const date = run.start_date_local.slice(0, 11);
  const distance = (run.distance / M_TO_DIST).toFixed(2);
  const name = titleForRun(run);
  return `${name} ${date} ${distance} ${DIST_UNIT}${
    !run.summary_polyline ? ' (No map data for this run)' : ''
  }`;
};

const formatPace = (d: number): string => {
  if (Number.isNaN(d)) return '0';
  const pace = (M_TO_DIST / 60.0) * (1.0 / d);
  const minutes = Math.floor(pace);
  const seconds = Math.floor((pace - minutes) * 60.0);
  return `${minutes}'${seconds.toFixed(0).toString().padStart(2, '0')}"`;
};

const convertMovingTime2Sec = (moving_time: string): number =>
  parseMovingTime(moving_time);

const formatRunTime = (moving_time: string): string => {
  const totalSeconds = convertMovingTime2Sec(moving_time);
  const seconds = totalSeconds % 60;
  const minutes = (totalSeconds - seconds) / 60;
  if (minutes === 0) {
    return seconds + 's';
  }
  return minutes + 'min';
};

// for scroll to the map
const scrollToMap = () => {
  const mapContainer = document.getElementById('map-container');
  if (!mapContainer) return;
  const rect = mapContainer.getBoundingClientRect();
  const alreadyVisible = rect.top >= 0 && rect.top <= window.innerHeight * 0.4;
  if (alreadyVisible) return;
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  mapContainer.scrollIntoView({
    behavior: reduceMotion ? 'auto' : 'smooth',
    block: 'start',
  });
};

const CITY_PATTERN = /([\u4e00-\u9fa5]{2,}(?:市|自治州|特别行政区|盟|地区))/g;
const PROVINCE_PATTERN = /[\u4e00-\u9fa5]{2,}(?:省|自治区)/;
const COUNTRY_PATTERN = /[\u4e00-\u9fa5].*[\u4e00-\u9fa5]/;
const COORD_PATTERN =
  /'latitude': ([-]?\d+\.\d+).*?'longitude': ([-]?\d+\.\d+)/;

const extractCities = (str: string): string[] => {
  const locations: string[] = [];
  CITY_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CITY_PATTERN.exec(str)) !== null) {
    locations.push(match[0]);
  }
  return locations;
};

const extractCoordinate = (str: string): [number, number] | null => {
  const match = COORD_PATTERN.exec(str);
  if (match) {
    return [parseFloat(match[2]), parseFloat(match[1])];
  }
  return null;
};

// Index each city name by its position in chinaCities to preserve first-match order.
const cityOrderMap = new Map<string, number>();
chinaCities.forEach((c, idx) => {
  if (!cityOrderMap.has(c.name)) cityOrderMap.set(c.name, idx);
});
const municipalitySet = new Set(MUNICIPALITY_CITIES_ARR);

// Places that only name a park or landmark, mapped to the nearest city
const US_PLACE_TO_CITY: Record<string, string> = {
  'Table Rock State Park': 'Greenville',
  'Brier Creek': 'Raleigh',
  'Newfound Gap': 'Gatlinburg',
  'Boone Fork': 'Boone',
  'Mount Mitchell': 'Burnsville',
  'Deep Gap': 'Burnsville',
};

// Counties the geocoder only names in Chinese
const US_COUNTY_NAMES: Record<string, string> = {
  韋克縣: 'Wake County',
  橙縣: 'Orange County',
  圣马刁县: 'San Mateo County',
};
const US_COUNTY_PATTERN = / County$|[县縣]$/;
const US_STREET_OR_PLACE_PATTERN =
  /\b(road|street|drive|avenue|boulevard|lane|way|highway|parkway|route|trail|path|greenway|loop|connector|bridge|parking|lot|park|lodge|center|rack|apartments)\b|^\d+$/i;

// For places outside US_CITIES: the town just before the county, or the county
const townOrCounty = (parts: string[]): string => {
  const index = parts.findIndex((part) => US_COUNTY_PATTERN.test(part));
  if (index < 0) return '';
  const town = parts[index - 1];
  return town && !US_STREET_OR_PLACE_PATTERN.test(town)
    ? town
    : (US_COUNTY_NAMES[parts[index]] ?? parts[index]);
};

// US locations arrive with Chinese or English names
const extractUSCity = (location: string): { city: string; state: string } => {
  const state =
    Object.entries(US_STATES).find(([zh]) => location.includes(zh))?.[1] ?? '';
  const parts = location.split(',').map((part) => part.trim());
  // A county or state can share a city's name, such as Washington County
  const cityText = parts
    .filter(
      (part) =>
        !US_COUNTY_PATTERN.test(part) &&
        !Object.keys(US_STATES).some(
          (name) => name.endsWith('州') && part.includes(name)
        )
    )
    .join(',');
  const knownCity =
    Object.entries(US_CITIES).find(([zh]) => cityText.includes(zh))?.[1] ??
    Object.values(US_CITIES).find((en) => cityText.includes(en)) ??
    Object.entries(US_PLACE_TO_CITY).find(([place]) =>
      location.includes(place)
    )?.[1];
  return {
    city: knownCity ?? townOrCounty(parts),
    state: state || CITY_TO_STATE[knownCity ?? ''] || '',
  };
};

const isUSLocation = (location: string): boolean =>
  ['美利坚合众国', '美利堅合眾國', '美国'].some((name) =>
    location.includes(name)
  );

// Sync scripts may join language variants with ";", keep the first one
const firstVariant = (name: string): string => name.split(';')[0].trim();

type LocatedActivity = Pick<Activity, 'location_country' | 'summary_polyline'>;

interface LocationResult {
  country: string;
  province: string;
  city: string;
  coordinate: [number, number] | null;
}

const EMPTY_LOCATION: LocationResult = {
  country: '',
  province: '',
  city: '',
  coordinate: null,
};

// Cache by location_country string (~204 unique strings across 3,833 activities!)
const locationStringCache = new Map<string, LocationResult>();

const parkCache = new Map<string, string>();

// The park an activity starts in, if any
const parkForRun = (run: LocatedActivity, location: string): string => {
  const route = run.summary_polyline;
  if (!route) return '';
  let park = parkCache.get(route);
  if (park === undefined) {
    // NaN is outside every box
    const [lng, lat] = decodePolylineWithBBox(route)?.coords[0] ?? [NaN, NaN];
    const parts = location.split(',').map((part) => part.trim());
    park =
      US_PARKS.find(
        ({ boxes, towns }) =>
          !towns?.some((town) => parts.includes(town)) &&
          boxes.some(
            ([south, west, north, east]) =>
              lat >= south && lat <= north && lng >= west && lng <= east
          )
      )?.name ?? '';
    parkCache.set(route, park);
  }
  return park;
};

// A park takes the place of the town or county
const locationForRun = (run: LocatedActivity): LocationResult => {
  const result = parseLocation(run);
  if (result.country !== 'United States') return result;
  const park = parkForRun(run, run.location_country ?? '');
  return park ? { ...result, city: park } : result;
};

const parseLocation = (run: LocatedActivity): LocationResult => {
  const location = run.location_country;
  if (!location) return EMPTY_LOCATION;

  const cached = locationStringCache.get(location);
  if (cached) return cached;

  let city = '';
  let province = '';
  let country = '';
  let coordinate: [number, number] | null = null;

  if (isUSLocation(location)) {
    const us = extractUSCity(location);
    city = us.city;
    province = us.state;
    country = 'United States';
    coordinate = extractCoordinate(location);
  } else {
    const cityMatch = extractCities(location);
    const provinceMatch = PROVINCE_PATTERN.exec(location);

    if (cityMatch.length > 0) {
      let bestOrder = Infinity;
      for (let i = 0; i < cityMatch.length; i++) {
        const ord = cityOrderMap.get(cityMatch[i]);
        if (ord !== undefined && ord < bestOrder) {
          bestOrder = ord;
          city = cityMatch[i];
        }
      }
    }
    if (provinceMatch) {
      province = provinceMatch[0];
      coordinate = extractCoordinate(location);
    }
    const l = location.split(',');
    let countryMatch = COUNTRY_PATTERN.exec(l[l.length - 1]);
    if (!countryMatch && l.length >= 3) {
      countryMatch = COUNTRY_PATTERN.exec(l[2]);
    }
    if (countryMatch) {
      country = countryMatch[0];
    }

    // Outside China, take the first Chinese-named part as the city
    if (!city && country && !/中国|中華/.test(country)) {
      city =
        l
          .map((part) => part.trim())
          .find(
            (part) =>
              /[\u4e00-\u9fa5]/.test(part) &&
              part !== country &&
              !part.includes('/') &&
              !Object.keys(US_STATES).some((state) => part.includes(state))
          ) ?? '';
    }

    if (municipalitySet.has(city)) {
      province = city;
    }
  }

  const r: LocationResult = {
    country: firstVariant(country),
    province: firstVariant(province),
    city: firstVariant(city),
    coordinate,
  };
  locationStringCache.set(location, r);
  return r;
};

const intComma = (x = '') => {
  if (x.toString().length <= 5) {
    return x;
  }
  return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const getActivitySport = (act: Activity): string => {
  if (act.type === 'Run') {
    if (act.subtype === 'generic') {
      const runDistance = act.distance / 1000;
      if (runDistance > 20 && runDistance < 40) {
        return RUN_TITLES.HALF_MARATHON_RUN_TITLE;
      } else if (runDistance >= 40) {
        return RUN_TITLES.FULL_MARATHON_RUN_TITLE;
      }
      return ACTIVITY_TYPES.RUN_GENERIC_TITLE;
    } else if (act.subtype === 'trail') return ACTIVITY_TYPES.RUN_TRAIL_TITLE;
    else if (act.subtype === 'treadmill')
      return ACTIVITY_TYPES.RUN_TREADMILL_TITLE;
    else return ACTIVITY_TYPES.RUN_GENERIC_TITLE;
  } else if (act.type === 'hiking') {
    return ACTIVITY_TYPES.HIKING_TITLE;
  } else if (act.type === 'cycling') {
    return ACTIVITY_TYPES.CYCLING_TITLE;
  } else if (act.type === 'walking') {
    return ACTIVITY_TYPES.WALKING_TITLE;
  } else if (act.type.includes('skiing')) {
    return ACTIVITY_TYPES.SKIING_TITLE;
  }
  return '';
};

const titleForRun = (run: Activity): string => {
  if (RICH_TITLE) {
    if (run.name != '') {
      return run.name;
    }
    const { city } = locationForRun(run);
    const activity_sport = getActivitySport(run);
    if (city && city.length > 0 && activity_sport.length > 0) {
      return `${city} ${activity_sport}`;
    }
  }
  const runDistance = run.distance / 1000;
  const runHour = +run.start_date_local.slice(11, 13);
  if (runDistance > 20 && runDistance < 40) {
    return RUN_TITLES.HALF_MARATHON_RUN_TITLE;
  }
  if (runDistance >= 40) {
    return RUN_TITLES.FULL_MARATHON_RUN_TITLE;
  }
  if (runHour >= 0 && runHour <= 10) {
    return RUN_TITLES.MORNING_RUN_TITLE;
  }
  if (runHour > 10 && runHour <= 14) {
    return RUN_TITLES.MIDDAY_RUN_TITLE;
  }
  if (runHour > 14 && runHour <= 18) {
    return RUN_TITLES.AFTERNOON_RUN_TITLE;
  }
  if (runHour > 18 && runHour <= 21) {
    return RUN_TITLES.EVENING_RUN_TITLE;
  }
  return RUN_TITLES.NIGHT_RUN_TITLE;
};

const filterYearRuns = (run: Activity, year: string) => {
  if (run && run.start_date_local) {
    return run.start_date_local.slice(0, 4) === year;
  }
  return false;
};

// Match the parsed city, since the raw location may not contain its display name
const filterCityRuns = (run: Activity, city: string) =>
  locationForRun(run).city === city;

const timeOfDayForRun = (run: Activity): string => {
  const hour = +run.start_date_local.slice(11, 13);
  if (hour >= 5 && hour < 7) return '🌄 Dawn';
  if (hour >= 7 && hour < 10) return '🌅 Morning';
  if (hour >= 10 && hour < 14) return '☀️ Midday';
  if (hour >= 14 && hour < 17) return '🌤️ Afternoon';
  if (hour >= 17 && hour < 20) return '🌆 Evening';
  return '🌙 Night';
};

const filterTimeOfDayRuns = (run: Activity, period: string) =>
  timeOfDayForRun(run) === period;

const filterTitleRuns = (run: Activity, title: string) =>
  titleForRun(run) === title;

const filterAndSortRuns = (
  activities: Activity[],
  item: string,
  filterFunc: (_run: Activity, _bvalue: string) => boolean,
  sortFunc: (_a: Activity, _b: Activity) => number
) => {
  const s =
    item !== 'Total'
      ? activities.filter((run) => filterFunc(run, item))
      : activities.slice();
  return s.sort(sortFunc);
};

// Direct ISO/YYYY-MM-DD HH:MM:SS string compare — >20x faster than new Date(s.replace(' ', 'T')).getTime()!
const sortDateFunc = (a: Activity, b: Activity) => {
  const sa = a.start_date_local;
  const sb = b.start_date_local;
  return sb < sa ? -1 : sb > sa ? 1 : 0;
};
const sortDateFuncReverse = (a: Activity, b: Activity) => sortDateFunc(b, a);

export {
  titleForShow,
  formatPace,
  scrollToMap,
  locationForRun,
  intComma,
  titleForRun,
  filterYearRuns,
  filterCityRuns,
  filterTitleRuns,
  timeOfDayForRun,
  filterTimeOfDayRuns,
  filterAndSortRuns,
  sortDateFunc,
  sortDateFuncReverse,
  formatRunTime,
  convertMovingTime2Sec,
};
