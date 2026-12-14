import { STATION_MAP } from '../data/stationsAndTrains';
import type {
  Booking,
  QuotaCode,
  RecentSearch,
  SavedTraveler,
  TrainClassConfig,
} from '../types/railway';

const STORAGE_KEY = 'railseat_bookings_v1';
const TRAVELERS_KEY = 'railseat_travelers_v1';
const RECENT_SEARCHES_KEY = 'railseat_recent_searches_v1';
const THEME_KEY = 'railseat_theme_v1';

export function formatCurrency(amount: number): string {
  const hasDecimals = Math.abs(amount % 1) > 0.001;
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function getFareBreakdown(
  classConfig: TrainClassConfig,
  quota: QuotaCode,
  seatCount: number,
  insuranceOpted: boolean
) {
  const count = Math.max(seatCount, 0);
  const perSeatBase =
    classConfig.baseFare + (quota === 'TQ' ? classConfig.tatkalCharge : 0);
  const ticketSubtotal = perSeatBase * count;
  const isAc = !['SL', '2S', 'FC'].includes(classConfig.code);
  const convenienceFee = count > 0 ? (isAc ? 30 : 15) : 0;
  const gstAmount = count > 0 && isAc ? Math.round(ticketSubtotal * 0.05) : 0;
  const insuranceFee = count > 0 && insuranceOpted ? Number((0.45 * count).toFixed(2)) : 0;
  const totalPayable = Number(
    (ticketSubtotal + convenienceFee + gstAmount + insuranceFee).toFixed(2)
  );

  return {
    perSeatBase,
    ticketSubtotal,
    convenienceFee,
    gstAmount,
    insuranceFee,
    totalPayable,
  };
}

export function generatePnr(): string {
  const prefixes = ['241', '452', '618', '823', '891'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const rest = String(Math.floor(1000000 + Math.random() * 9000000));
  return `${prefix}${rest}`;
}

export function getDefaultDateOffset(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getInitialSeedBooking(): Booking {
  const tomorrow = getDefaultDateOffset(1);
  return {
    pnr: '8429104752',
    bookedAt: new Date().toISOString(),
    journeyDate: tomorrow,
    trainNumber: '12952',
    trainName: 'Mumbai Tejas Rajdhani',
    trainType: 'Rajdhani',
    fromStation: STATION_MAP.NDLS,
    toStation: STATION_MAP.MMCT,
    departureTime: '16:55',
    arrivalTime: '08:35',
    duration: '15h 40m',
    classCode: '3A',
    quota: 'GN',
    passengers: [
      {
        seatId: 'B1-17',
        coachName: 'B1',
        seatNumber: 17,
        berthType: 'LB',
        berthFullName: 'Lower Berth',
        name: 'Aarav Sharma',
        age: '29',
        gender: 'Male',
        meal: 'Veg',
        bookingStatus: 'CNF',
      },
      {
        seatId: 'B1-20',
        coachName: 'B1',
        seatNumber: 20,
        berthType: 'LB',
        berthFullName: 'Lower Berth',
        name: 'Meera Sharma',
        age: '27',
        gender: 'Female',
        meal: 'Jain',
        bookingStatus: 'CNF',
      },
    ],
    contactMobile: '9876543210',
    contactEmail: 'aarav.sharma@example.com',
    insuranceOpted: true,
    farePerSeat: 2140,
    convenienceFee: 30,
    gstAmount: 214,
    totalPaid: 4524.9,
    paymentMethod: 'UPI (railseat@upi)',
    status: 'CONFIRMED',
  };
}

export function loadBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = [getInitialSeedBooking()];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [getInitialSeedBooking()];
  }
}

export function saveBookings(bookings: Booking[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function getDayIndexFromDateStr(dateStr: string): number {
  if (!dateStr) return 0;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const jsDay = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7; // 0=Mon..6=Sun
}

export function getNextRunningDateStr(
  fromDateStr: string,
  runningDays: [boolean, boolean, boolean, boolean, boolean, boolean, boolean]
): string | null {
  if (!fromDateStr || !runningDays.some(Boolean)) return null;
  const [y, m, d] = fromDateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const base = new Date(y, m - 1, d);
  for (let offset = 1; offset <= 7; offset++) {
    const next = new Date(base);
    next.setDate(base.getDate() + offset);
    const dayIdx = (next.getDay() + 6) % 7;
    if (runningDays[dayIdx]) {
      const yy = next.getFullYear();
      const mm = String(next.getMonth() + 1).padStart(2, '0');
      const dd = String(next.getDate()).padStart(2, '0');
      return `${yy}-${mm}-${dd}`;
    }
  }
  return null;
}

export function loadSavedTravelers(): SavedTraveler[] {
  try {
    const raw = localStorage.getItem(TRAVELERS_KEY);
    if (!raw) {
      const defaults: SavedTraveler[] = [
        { id: 't1', name: 'Aarav Sharma', age: '29', gender: 'Male', meal: 'Veg' },
        { id: 't2', name: 'Meera Sharma', age: '27', gender: 'Female', meal: 'Jain' },
      ];
      localStorage.setItem(TRAVELERS_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTravelersList(travelers: SavedTraveler[]): void {
  try {
    localStorage.setItem(TRAVELERS_KEY, JSON.stringify(travelers));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRecentSearches(): RecentSearch[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentSearch(fromCode: string, toCode: string): RecentSearch[] {
  if (!fromCode || !toCode || fromCode === toCode) return loadRecentSearches();
  const current = loadRecentSearches().filter(
    (item) => !(item.fromCode === fromCode && item.toCode === toCode)
  );
  const next = [{ fromCode, toCode }, ...current].slice(0, 5);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
