import type {
  ConnectingRoute,
  Station,
  Train,
  TrainClassCode,
  TrainClassConfig,
  TrainLookupSummary,
  TrainStop,
  TrainType,
} from '../types/railway';

export const INITIAL_STATIONS: Station[] = [
  { code: 'NDLS', name: 'New Delhi', city: 'New Delhi', state: 'Delhi', zone: 'NR' },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zone: 'WR' },
  { code: 'CSMT', name: 'Mumbai CSMT', city: 'Mumbai', state: 'Maharashtra', zone: 'CR' },
  { code: 'HWH', name: 'Howrah Jn', city: 'Kolkata', state: 'West Bengal', zone: 'ER' },
  { code: 'SBC', name: 'KSR Bengaluru City Jn', city: 'Bengaluru', state: 'Karnataka', zone: 'SWR' },
  { code: 'MAS', name: 'MGR Chennai Central', city: 'Chennai', state: 'Tamil Nadu', zone: 'SR' },
  { code: 'PUNE', name: 'Pune Jn', city: 'Pune', state: 'Maharashtra', zone: 'CR' },
  { code: 'ADI', name: 'Ahmedabad Jn', city: 'Ahmedabad', state: 'Gujarat', zone: 'WR' },
  { code: 'JP', name: 'Jaipur Jn', city: 'Jaipur', state: 'Rajasthan', zone: 'NWR' },
  { code: 'LKO', name: 'Lucknow Charbagh NR', city: 'Lucknow', state: 'Uttar Pradesh', zone: 'NR' },
  { code: 'BPL', name: 'Bhopal Jn', city: 'Bhopal', state: 'Madhya Pradesh', zone: 'WCR' },
  { code: 'SC', name: 'Secunderabad Jn', city: 'Hyderabad', state: 'Telangana', zone: 'SCR' },
  { code: 'PNBE', name: 'Patna Jn', city: 'Patna', state: 'Bihar', zone: 'ECR' },
  { code: 'BSB', name: 'Varanasi Jn', city: 'Varanasi', state: 'Uttar Pradesh', zone: 'NR' },
  { code: 'ST', name: 'Surat', city: 'Surat', state: 'Gujarat', zone: 'WR' },
  { code: 'NGP', name: 'Nagpur Jn', city: 'Nagpur', state: 'Maharashtra', zone: 'CR' },
  { code: 'BBS', name: 'Bhubaneswar', city: 'Bhubaneswar', state: 'Odisha', zone: 'ECOR' },
];

export let STATIONS: Station[] = [...INITIAL_STATIONS];

export const STATION_MAP: Record<string, Station> = Object.fromEntries(
  INITIAL_STATIONS.map((s) => [s.code, s])
);

export function getStationInfo(code: string): Station {
  return (
    STATION_MAP[code] ?? {
      code,
      name: code,
      city: code,
      state: 'India',
      zone: 'IR',
    }
  );
}

export const POPULAR_ROUTES: { from: string; to: string; label: string }[] = [
  { from: 'NDLS', to: 'MMCT', label: 'New Delhi → Mumbai' },
  { from: 'NDLS', to: 'BSB', label: 'New Delhi → Varanasi' },
  { from: 'SBC', to: 'MAS', label: 'Bengaluru → Chennai' },
  { from: 'CSMT', to: 'PUNE', label: 'Mumbai → Pune' },
  { from: 'NDLS', to: 'BPL', label: 'New Delhi → Bhopal' },
  { from: 'HWH', to: 'BBS', label: 'Kolkata → Bhubaneswar' },
];

export const CLASS_META: Record<
  TrainClassCode,
  { name: string; shortDesc: string; coachPrefix: string }
> = {
  '1A': { name: 'AC First Class', shortDesc: 'Private Cabins & Coupes', coachPrefix: 'H' },
  '2A': { name: 'AC 2 Tier', shortDesc: 'Spacious 6-Berth Bays', coachPrefix: 'A' },
  '3A': { name: 'AC 3 Tier', shortDesc: 'Standard 8-Berth Bays', coachPrefix: 'B' },
  '3E': { name: 'AC 3 Economy', shortDesc: 'Modern Comfort Bays', coachPrefix: 'M' },
  SL: { name: 'Sleeper Class', shortDesc: 'Non-AC Open Bays', coachPrefix: 'S' },
  EA: { name: 'Exec. Anubhuti', shortDesc: '2+2 Luxury Recliner', coachPrefix: 'EA' },
  EC: { name: 'Exec. Chair Car', shortDesc: '2+2 Wide Luxury Seats', coachPrefix: 'E' },
  EV: { name: 'Vistadome AC', shortDesc: '2+2 Glass-Roof Coaches', coachPrefix: 'EV' },
  CC: { name: 'AC Chair Car', shortDesc: '3+2 Reclining Seating', coachPrefix: 'C' },
  FC: { name: 'First Class', shortDesc: 'Non-AC Private Cabins', coachPrefix: 'F' },
  '2S': { name: 'Second Sitting', shortDesc: '3+2 Reserved Seating', coachPrefix: 'D' },
};

export const FILTERABLE_CLASSES: TrainClassCode[] = [
  '1A',
  '2A',
  '3A',
  '3E',
  'SL',
  'CC',
  'EC',
  '2S',
];

export const QUOTA_META: Record<string, { label: string; badge: string; desc: string }> = {
  GN: { label: 'General Quota', badge: 'GN', desc: 'Standard reservation' },
  TQ: { label: 'Tatkal Quota', badge: 'TQ', desc: 'Last-minute booking (+charges)' },
  LD: { label: 'Ladies Quota', badge: 'LD', desc: 'Dedicated berths for women' },
  SS: { label: 'Senior Citizen', badge: 'SS', desc: 'Lower berth priority' },
};

const TRAIN_TYPES_BY_INDEX: TrainType[] = [
  'Vande Bharat',
  'Rajdhani',
  'Shatabdi',
  'Duronto',
  'Jan Shatabdi',
  'Amrit Bharat',
  'Namo Bharat',
  'Garib Rath',
  'Humsafar',
  'Suvidha',
  'Superfast',
  'Mail Express',
  'Passenger / Local',
];

const CITY_TERMINAL_GROUPS: string[][] = [
  ['NDLS', 'DLI', 'NZM', 'ANVT', 'DEE', 'DEC', 'DSJ'],
  ['MMCT', 'CSMT', 'LTT', 'BDTS', 'DR', 'PNVL', 'KYN', 'TNA'],
  ['HWH', 'SDAH', 'KOAA', 'SHM', 'SRC'],
  ['SBC', 'YPR', 'SMVB', 'BNC', 'KJM'],
  ['MAS', 'MS', 'TBM', 'PER'],
  ['SC', 'HYB', 'KCG', 'LPI', 'CHZ'],
  ['PNBE', 'PPTA', 'RJPB', 'DNR'],
  ['PUNE', 'SVJR', 'KK'],
  ['BSB', 'BNRS', 'BSBS', 'DDU'],
  ['LKO', 'LJN', 'ASH', 'GTNR'],
  ['BPL', 'RKMP', 'SHRN'],
  ['ADI', 'SBIB', 'GIMB'],
  ['CNB', 'CPA', 'GOY'],
  ['AGC', 'AF', 'IDH'],
  ['TVC', 'KCVL', 'TVCN'],
  ['ERS', 'ERN', 'AWY'],
  ['NGP', 'AJNI', 'NITR'],
  ['KOTA', 'DKNT', 'NKOT'],
];

const TERMINAL_GROUP_MAP = new Map<string, string[]>();
for (const group of CITY_TERMINAL_GROUPS) {
  for (const code of group) {
    TERMINAL_GROUP_MAP.set(code, group);
  }
}

export function getCityTerminals(code: string): string[] {
  return TERMINAL_GROUP_MAP.get(code) ?? [code];
}

// Compact tuple types stored in /public/data/
type RawStationTuple = [string, string, string, string, string]; // [code, name, city, state, zone]
type RawStopTuple = [string, number, number, number]; // [code, arrMins, depMins, distKm]
type RawTrainTuple = [
  string, // number
  string, // name
  number, // typeIdx
  TrainClassCode[], // classes
  number, // runningDaysMask (Mon=1 .. Sun=64)
  RawStopTuple[], // stops
];

interface ParsedSlab {
  start: number;
  end: number;
  fares: Record<string, number>;
}

interface FareRulesData {
  rates: Record<string, Record<string, Record<string, number>>>;
  reservationFee: Record<string, number>;
  superfastSurcharge: Record<string, number>;
  tatkal: {
    charge_percentage: Record<string, number>;
    minimum_distance_km: Record<string, number>;
    min_max_charges: Record<string, { min: number; max: number }>;
  };
}

let rawTrains: RawTrainTuple[] = [];
let stationTrainIndex = new Map<string, number[]>();
let fareRules: FareRulesData | null = null;
const parsedSlabsCache = new Map<string, ParsedSlab[]>();
let datasetLoaded = false;
let datasetLoadPromise: Promise<{ stationCount: number; trainCount: number }> | null = null;

function buildStationIndex(trains: RawTrainTuple[]): Map<string, number[]> {
  const index = new Map<string, number[]>();
  for (let i = 0; i < trains.length; i++) {
    const stops = trains[i][5];
    const seenInTrain = new Set<string>();
    for (let j = 0; j < stops.length; j++) {
      const code = stops[j][0];
      if (!seenInTrain.has(code)) {
        seenInTrain.add(code);
        let arr = index.get(code);
        if (!arr) {
          arr = [];
          index.set(code, arr);
        }
        arr.push(i);
      }
    }
  }
  return index;
}

export async function loadRailwayDataset(): Promise<{
  stationCount: number;
  trainCount: number;
}> {
  if (datasetLoaded) {
    return { stationCount: STATIONS.length, trainCount: rawTrains.length };
  }
  if (datasetLoadPromise) return datasetLoadPromise;

  datasetLoadPromise = (async () => {
    const base = import.meta.env.BASE_URL || '/';
    const [stRes, trRes, frRes] = await Promise.all([
      fetch(`${base}data/stations.json`),
      fetch(`${base}data/trains.json`),
      fetch(`${base}data/fareRules.json`),
    ]);

    if (!stRes.ok || !trRes.ok) {
      throw new Error('Failed to load Indian Railways dataset files.');
    }

    const [stJson, trJson, frJson] = await Promise.all([
      stRes.json() as Promise<RawStationTuple[]>,
      trRes.json() as Promise<RawTrainTuple[]>,
      frRes.ok ? (frRes.json() as Promise<FareRulesData>) : Promise.resolve(null),
    ]);

    const loadedStations: Station[] = stJson.map(([code, name, city, state, zone]) => ({
      code,
      name,
      city,
      state,
      zone,
    }));

    STATIONS = loadedStations;
    for (const s of loadedStations) {
      STATION_MAP[s.code] = s;
    }

    rawTrains = trJson;
    stationTrainIndex = buildStationIndex(trJson);
    fareRules = frJson;
    datasetLoaded = true;

    return { stationCount: STATIONS.length, trainCount: rawTrains.length };
  })();

  return datasetLoadPromise;
}

export function getDatasetStats(): {
  loaded: boolean;
  stationCount: number;
  trainCount: number;
} {
  return {
    loaded: datasetLoaded,
    stationCount: STATIONS.length,
    trainCount: rawTrains.length,
  };
}

function getSlabs(tableName: string): ParsedSlab[] {
  const cached = parsedSlabsCache.get(tableName);
  if (cached) return cached;
  const table = fareRules?.rates?.[tableName];
  if (!table) return [];
  const parsed: ParsedSlab[] = [];
  for (const [key, fares] of Object.entries(table)) {
    const [s, e] = key.split('-').map(Number);
    if (!Number.isNaN(s) && !Number.isNaN(e)) {
      parsed.push({ start: s, end: e, fares });
    }
  }
  parsed.sort((a, b) => a.start - b.start || a.end - b.end);
  parsedSlabsCache.set(tableName, parsed);
  return parsed;
}

function getFareTableName(
  type: TrainType,
  trainName: string,
  cls: TrainClassCode
): string {
  const up = trainName.toUpperCase();
  const isAc = !['SL', '2S', 'FC'].includes(cls);
  if (cls === 'EV') return 'AC_Vistadome';
  if (cls === 'EA') return 'Executive';
  if (type === 'Amrit Bharat' || up.includes('AMRIT BHARAT')) {
    return isAc ? 'Mail_Express_AC' : 'Amrit_Bharat';
  }
  if (type === 'Namo Bharat' || up.includes('NAMO BHARAT')) return 'Namo_Bharat_RRTS';
  if (type === 'Rajdhani') return up.includes('TEJAS') ? 'Tejas_Rajdhani' : 'Rajdhani';
  if (type === 'Vande Bharat' || type === 'Shatabdi') return 'Shatabdi_Vande';
  if (type === 'Duronto') return 'Duronto';
  if (type === 'Jan Shatabdi') return 'Jan_Shatabdi';
  if (type === 'Humsafar') return 'Humsafar';
  if (type === 'Garib Rath') return 'Garib_Rath';
  if (type === 'Passenger / Local') return 'Ordinary_NonSuburban';
  return isAc ? 'Mail_Express_AC' : 'Mail_Express_NonAC';
}

function lookupBaseFareDetails(
  type: TrainType,
  trainName: string,
  cls: TrainClassCode,
  distanceKm: number
): {
  baseFare: number;
  ticketBase: number;
  reservationFee: number;
  superfastSurcharge: number;
} {
  const dist = Math.max(10, distanceKm);
  if (fareRules) {
    const tableName = getFareTableName(type, trainName, cls);
    const slabs = getSlabs(tableName);
    let effectiveCls: string = cls;
    if (tableName === 'Executive' && cls === 'EA') effectiveCls = 'EC';
    if (tableName === 'Garib_Rath' && cls === '3E') effectiveCls = '3A';
    if (tableName === 'Shatabdi_Vande') {
      if (type === 'Vande Bharat' || trainName.toUpperCase().includes('VANDE BHARAT')) {
        if (cls === 'CC') effectiveCls = 'CC3';
        else if (cls === 'EC') effectiveCls = 'EC3';
      }
    }

    const effectiveDist =
      ['Mail_Express_NonAC', 'Ordinary_NonSuburban', 'Amrit_Bharat'].includes(tableName) &&
      cls === 'SL' &&
      dist < 200
        ? 200
        : dist;

    let chosenSlab: ParsedSlab | null = null;
    for (const slab of slabs) {
      if (effectiveDist >= slab.start && effectiveDist <= slab.end) {
        chosenSlab = slab;
        break;
      }
    }
    if (!chosenSlab && slabs.length > 0) {
      chosenSlab = slabs[slabs.length - 1];
    }

    if (chosenSlab) {
      const f = chosenSlab.fares;
      const val =
        f[effectiveCls] ??
        f[`${effectiveCls}_Peak`] ??
        f[`${effectiveCls}_Lean`] ??
        f[cls] ??
        f[`${cls}_Peak`];
      if (typeof val === 'number' && val > 0) {
        const resFee = fareRules.reservationFee?.[cls] ?? 0;
        const isSf = [
          'Superfast',
          'Vande Bharat',
          'Shatabdi',
          'Jan Shatabdi',
          'Rajdhani',
          'Duronto',
          'Humsafar',
          'Garib Rath',
        ].includes(type);
        const sfCharge =
          isSf && !['Rajdhani', 'Shatabdi', 'Duronto', 'Vande Bharat'].includes(type)
            ? fareRules.superfastSurcharge?.[cls] ?? 0
            : 0;
        const ticketBase = Math.round(val);
        return {
          baseFare: Math.round(ticketBase + resFee + sfCharge),
          ticketBase,
          reservationFee: resFee,
          superfastSurcharge: sfCharge,
        };
      }
    }
  }

  // Fallback per-km fare calculation
  const perKm: Record<TrainClassCode, number> = {
    '1A': 3.5,
    '2A': 2.1,
    '3A': 1.48,
    '3E': 1.35,
    SL: 0.55,
    EA: 4.5,
    EC: 3.9,
    EV: 3.6,
    CC: 2.0,
    FC: 1.9,
    '2S': 0.35,
  };
  const minFare: Record<TrainClassCode, number> = {
    '1A': 550,
    '2A': 380,
    '3A': 290,
    '3E': 260,
    SL: 145,
    EA: 650,
    EC: 520,
    EV: 480,
    CC: 240,
    FC: 260,
    '2S': 50,
  };
  const resDefault: Record<TrainClassCode, number> = {
    '1A': 60,
    '2A': 50,
    '3A': 40,
    '3E': 40,
    SL: 20,
    EA: 60,
    EC: 60,
    EV: 60,
    CC: 40,
    FC: 50,
    '2S': 15,
  };
  const total = Math.max(minFare[cls], Math.round(dist * perKm[cls]));
  const resFee = resDefault[cls];
  return {
    baseFare: total,
    ticketBase: Math.max(0, total - resFee),
    reservationFee: resFee,
    superfastSurcharge: 0,
  };
}

function lookupTatkalCharge(cls: TrainClassCode, baseFare: number): number {
  if (cls === '1A' || cls === 'EV' || cls === 'FC') return 0;
  const rules = fareRules?.tatkal;
  if (rules) {
    const pct = rules.charge_percentage?.[cls] ?? rules.charge_percentage?.default ?? 30;
    const bounds = rules.min_max_charges?.[cls];
    if (bounds) {
      const raw = Math.round((baseFare * pct) / 100);
      return Math.min(bounds.max, Math.max(bounds.min, raw));
    }
  }
  const fallback: Record<TrainClassCode, number> = {
    '1A': 0,
    '2A': 500,
    '3A': 400,
    '3E': 350,
    SL: 200,
    EA: 500,
    EC: 500,
    EV: 0,
    CC: 225,
    FC: 0,
    '2S': 15,
  };
  return fallback[cls];
}

function getCoachesCount(type: TrainType, cls: TrainClassCode): number {
  if (type === 'Vande Bharat') return cls === 'EC' || cls === 'EA' ? 2 : 8;
  if (type === 'Shatabdi') return cls === 'EC' || cls === 'EA' ? 2 : 10;
  if (type === 'Rajdhani' || type === 'Duronto') {
    if (cls === '1A') return 1;
    if (cls === '2A') return 4;
    if (cls === '3A') return 8;
    return 4;
  }
  if (cls === '1A' || cls === 'FC' || cls === 'EA' || cls === 'EV') return 1;
  if (cls === '2A' || cls === 'EC') return 2;
  if (cls === '3A' || cls === 'CC') return 5;
  if (cls === '3E') return 3;
  if (cls === 'SL') return 7;
  return 4;
}

function minsToHHMM(totalMins: number): string {
  const m = ((totalMins % 1440) + 1440) % 1440;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function formatDuration(totalMins: number): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function maskToRunningDays(
  mask: number
): [boolean, boolean, boolean, boolean, boolean, boolean, boolean] {
  return [
    Boolean(mask & 1),
    Boolean(mask & 2),
    Boolean(mask & 4),
    Boolean(mask & 8),
    Boolean(mask & 16),
    Boolean(mask & 32),
    Boolean(mask & 64),
  ];
}

function computeRating(type: TrainType, trainNumber: string): number {
  const baseByType: Record<TrainType, number> = {
    'Vande Bharat': 4.8,
    Rajdhani: 4.6,
    Shatabdi: 4.5,
    Duronto: 4.4,
    'Jan Shatabdi': 4.2,
    'Amrit Bharat': 4.3,
    'Namo Bharat': 4.5,
    'Garib Rath': 4.0,
    Humsafar: 4.3,
    Suvidha: 4.0,
    Superfast: 4.1,
    'Mail Express': 3.9,
    'Passenger / Local': 3.6,
  };
  let hash = 0;
  for (let i = 0; i < trainNumber.length; i++) {
    hash = (hash * 31 + trainNumber.charCodeAt(i)) % 100;
  }
  const delta = ((hash % 5) - 2) * 0.1;
  return Number(Math.min(4.9, Math.max(3.4, baseByType[type] + delta)).toFixed(1));
}

function buildTrainFromTuple(
  tuple: RawTrainTuple,
  fromIdx: number,
  toIdx: number
): Train {
  const [number, name, typeIdx, classCodes, daysMask, rawStops] = tuple;
  const type = TRAIN_TYPES_BY_INDEX[typeIdx] ?? 'Mail Express';
  const fromStop = rawStops[fromIdx];
  const toStop = rawStops[toIdx];

  const depMins = fromStop[2] >= 0 ? fromStop[2] : fromStop[1];
  const arrMins = toStop[1] >= 0 ? toStop[1] : toStop[2];

  const rawDist = Math.max(0, toStop[3] - fromStop[3]);
  let durationMinutes = arrMins >= 0 && depMins >= 0 ? arrMins - depMins : -1;
  if (durationMinutes <= 0) {
    durationMinutes = Math.max(20, Math.round(((rawDist || 40) / 52) * 60));
  }

  const effectiveDepMins = depMins >= 0 ? depMins : 480;
  const effectiveArrMins = arrMins >= 0 && arrMins > effectiveDepMins
    ? arrMins
    : effectiveDepMins + durationMinutes;

  const distanceKm =
    rawDist > 0 ? rawDist : Math.max(10, Math.round((durationMinutes / 60) * 50));

  const dayOffset = Math.max(
    0,
    Math.floor(effectiveArrMins / 1440) - Math.floor(effectiveDepMins / 1440)
  );

  const fromBaseDay = Math.floor(effectiveDepMins / 1440) + 1;
  const stops: TrainStop[] = rawStops.slice(fromIdx, toIdx + 1).map((s, idx, list) => {
    const st = getStationInfo(s[0]);
    const a = s[1];
    const d = s[2];
    const refMins = a >= 0 ? a : d >= 0 ? d : effectiveDepMins;
    const stopDay = Math.max(1, Math.floor(refMins / 1440) + 1 - fromBaseDay + 1);
    let halt = '-';
    if (idx > 0 && idx < list.length - 1 && a >= 0 && d >= 0 && d >= a) {
      halt = `${d - a}m`;
    }
    return {
      code: s[0],
      name: st.name,
      arrival: idx === 0 ? 'Source' : a >= 0 ? minsToHHMM(a) : minsToHHMM(d),
      departure:
        idx === list.length - 1 ? 'Dest' : d >= 0 ? minsToHHMM(d) : minsToHHMM(a),
      day: stopDay,
      halt,
    };
  });

  const classes: TrainClassConfig[] = classCodes.map((code) => {
    const details = lookupBaseFareDetails(type, name, code, distanceKm);
    return {
      code,
      label: CLASS_META[code].name,
      baseFare: details.baseFare,
      tatkalCharge: lookupTatkalCharge(code, details.baseFare),
      coachesCount: getCoachesCount(type, code),
      fareBreakdown: {
        ticketBase: details.ticketBase,
        reservationFee: details.reservationFee,
        superfastSurcharge: details.superfastSurcharge,
      },
    };
  });

  return {
    number,
    name,
    type,
    fromCode: fromStop[0],
    toCode: toStop[0],
    originCode: rawStops[0][0],
    destinationCode: rawStops[rawStops.length - 1][0],
    departureTime: minsToHHMM(effectiveDepMins),
    arrivalTime: minsToHHMM(effectiveArrMins),
    duration: formatDuration(durationMinutes),
    durationMinutes,
    dayOffset,
    distanceKm,
    runningDays: maskToRunningDays(daysMask),
    stops,
    classes,
    pantryAvailable:
      ['Vande Bharat', 'Rajdhani', 'Shatabdi', 'Duronto', 'Humsafar'].includes(type) ||
      (type === 'Superfast' && distanceKm > 600),
    rating: computeRating(type, number),
  };
}

function findMatchingTrainPairs(
  fromCodes: string[],
  toCodes: string[]
): Train[] {
  if (!datasetLoaded) return [];
  const fromSet = new Set(fromCodes);
  const toSet = new Set(toCodes);

  // Collect candidate train indices via inverted index
  const candidateFrom = new Set<number>();
  for (const fc of fromCodes) {
    const indices = stationTrainIndex.get(fc);
    if (indices) {
      for (let i = 0; i < indices.length; i++) candidateFrom.add(indices[i]);
    }
  }

  const candidateBoth = new Set<number>();
  for (const tc of toCodes) {
    const indices = stationTrainIndex.get(tc);
    if (indices) {
      for (let i = 0; i < indices.length; i++) {
        if (candidateFrom.has(indices[i])) candidateBoth.add(indices[i]);
      }
    }
  }

  const results: Train[] = [];
  for (const idx of candidateBoth) {
    const tuple = rawTrains[idx];
    const stops = tuple[5];
    let fromIdx = -1;
    let toIdx = -1;

    // Prefer exact user-selected station if present inside the terminal group
    for (let i = 0; i < stops.length; i++) {
      const code = stops[i][0];
      if (fromSet.has(code)) {
        if (fromIdx === -1 || code === fromCodes[0]) {
          fromIdx = i;
        }
      }
    }
    if (fromIdx === -1) continue;

    for (let i = fromIdx + 1; i < stops.length; i++) {
      const code = stops[i][0];
      if (toSet.has(code)) {
        if (toIdx === -1 || code === toCodes[0]) {
          toIdx = i;
        }
      }
    }
    if (toIdx === -1 || fromIdx >= toIdx) continue;

    results.push(buildTrainFromTuple(tuple, fromIdx, toIdx));
  }

  return results;
}

/**
 * Searches all 9,329 real Indian Railways trains between `fromCode` and `toCode`
 * (matching any train whose route stops at `fromCode` before `toCode`).
 * Optionally expands to nearby city terminals (e.g., NDLS/NZM/DLI ↔ MMCT/CSMT/BDTS/LTT).
 */
export function getTrainsForRoute(
  fromCode: string,
  toCode: string,
  includeCityTerminals = false
): Train[] {
  if (!fromCode || !toCode || fromCode === toCode) return [];
  if (!datasetLoaded) return [];

  const fromCodes = includeCityTerminals ? getCityTerminals(fromCode) : [fromCode];
  const toCodes = includeCityTerminals ? getCityTerminals(toCode) : [toCode];

  return findMatchingTrainPairs(fromCodes, toCodes);
}

export function getNearbyTerminalExtraCount(
  fromCode: string,
  toCode: string
): number {
  if (!datasetLoaded || !fromCode || !toCode || fromCode === toCode) return 0;
  const fromGroup = getCityTerminals(fromCode);
  const toGroup = getCityTerminals(toCode);
  if (fromGroup.length <= 1 && toGroup.length <= 1) return 0;

  const exactCount = findMatchingTrainPairs([fromCode], [toCode]).length;
  const cityCount = findMatchingTrainPairs(fromGroup, toGroup).length;
  return Math.max(0, cityCount - exactCount);
}

/**
 * Searches all 9,329 trains by 5-digit train number or name.
 */
export function searchTrainsByNumberOrName(
  query: string,
  limit = 25
): TrainLookupSummary[] {
  if (!datasetLoaded) return [];
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const exactNum: RawTrainTuple[] = [];
  const prefixNum: RawTrainTuple[] = [];
  const nameMatches: RawTrainTuple[] = [];

  for (let i = 0; i < rawTrains.length; i++) {
    const t = rawTrains[i];
    const numLow = t[0].toLowerCase();
    const nameLow = t[1].toLowerCase();
    if (numLow === q) {
      exactNum.push(t);
    } else if (numLow.startsWith(q)) {
      prefixNum.push(t);
    } else if (nameLow.includes(q) || numLow.includes(q)) {
      nameMatches.push(t);
    }
    if (exactNum.length + prefixNum.length + nameMatches.length >= 120) break;
  }

  return [...exactNum, ...prefixNum, ...nameMatches]
    .slice(0, limit)
    .map((t) => {
      const stops = t[5];
      const lastStop = stops[stops.length - 1];
      return {
        number: t[0],
        name: t[1],
        type: TRAIN_TYPES_BY_INDEX[t[2]] ?? 'Mail Express',
        originCode: stops[0][0],
        destinationCode: lastStop[0],
        stopsCount: stops.length,
        distanceKm: lastStop[3],
        classes: t[3],
        runningDays: maskToRunningDays(t[4]),
      };
    });
}

export function getTrainFullSchedule(trainNumber: string): Train | null {
  if (!datasetLoaded) return null;
  const tuple = rawTrains.find((t) => t[0] === trainNumber);
  if (!tuple || tuple[5].length < 2) return null;
  return buildTrainFromTuple(tuple, 0, tuple[5].length - 1);
}

export function getTrainSegment(
  trainNumber: string,
  fromCode: string,
  toCode: string
): Train | null {
  if (!datasetLoaded) return null;
  const tuple = rawTrains.find((t) => t[0] === trainNumber);
  if (!tuple) return null;
  const stops = tuple[5];
  const fi = stops.findIndex((s) => s[0] === fromCode);
  const ti = stops.findIndex((s, idx) => idx > fi && s[0] === toCode);
  if (fi === -1 || ti === -1) return null;
  return buildTrainFromTuple(tuple, fi, ti);
}

/**
 * Finds realistic 1-stop connecting train routes (Leg 1 + Leg 2) via major junctions
 * when direct service is limited or unavailable.
 */
export function getConnectingTrainsForRoute(
  fromCode: string,
  toCode: string,
  maxResults = 8
): ConnectingRoute[] {
  if (!datasetLoaded || !fromCode || !toCode || fromCode === toCode) return [];

  const fromTrainIndices = (stationTrainIndex.get(fromCode) ?? [])
    .slice()
    .sort((a, b) => rawTrains[a][2] - rawTrains[b][2])
    .slice(0, 75);
  const toTrainIndices = (stationTrainIndex.get(toCode) ?? [])
    .slice()
    .sort((a, b) => rawTrains[a][2] - rawTrains[b][2])
    .slice(0, 75);

  if (fromTrainIndices.length === 0 || toTrainIndices.length === 0) return [];

  // Map reachable intermediate stations from `fromCode`
  const viaReachable = new Map<
    string,
    Array<{
      trainIdx: number;
      fromIdx: number;
      viaIdx: number;
      arrTimeOfDay: number;
      leg1Duration: number;
    }>
  >();

  for (const tIdx of fromTrainIndices) {
    const stops = rawTrains[tIdx][5];
    const fromIdx = stops.findIndex((s) => s[0] === fromCode);
    if (fromIdx === -1 || fromIdx >= stops.length - 1) continue;

    const depMins = stops[fromIdx][2] >= 0 ? stops[fromIdx][2] : stops[fromIdx][1];
    if (depMins < 0) continue;

    for (let j = fromIdx + 1; j < stops.length; j++) {
      const viaCode = stops[j][0];
      if (viaCode === toCode || viaCode === fromCode) continue;
      // Prefer junctions with at least 8 trains passing through
      if ((stationTrainIndex.get(viaCode)?.length ?? 0) < 6) continue;

      const arrMins = stops[j][1] >= 0 ? stops[j][1] : stops[j][2];
      if (arrMins < 0) continue;
      const dur = arrMins - depMins;
      if (dur <= 10) continue;

      let list = viaReachable.get(viaCode);
      if (!list) {
        list = [];
        viaReachable.set(viaCode, list);
      }
      if (list.length < 10) {
        list.push({
          trainIdx: tIdx,
          fromIdx,
          viaIdx: j,
          arrTimeOfDay: ((arrMins % 1440) + 1440) % 1440,
          leg1Duration: dur,
        });
      }
    }
  }

  const candidates: Array<{
    t1Idx: number;
    t1From: number;
    t1Via: number;
    t2Idx: number;
    t2Via: number;
    t2To: number;
    viaCode: string;
    layoverMinutes: number;
    totalDurationMinutes: number;
  }> = [];

  for (const t2Idx of toTrainIndices) {
    const stops = rawTrains[t2Idx][5];
    const toIdx = stops.findIndex((s) => s[0] === toCode);
    if (toIdx <= 0) continue;
    const finalArr = stops[toIdx][1] >= 0 ? stops[toIdx][1] : stops[toIdx][2];
    if (finalArr < 0) continue;

    for (let j = 0; j < toIdx; j++) {
      const viaCode = stops[j][0];
      const leg1Options = viaReachable.get(viaCode);
      if (!leg1Options) continue;

      const leg2Dep = stops[j][2] >= 0 ? stops[j][2] : stops[j][1];
      if (leg2Dep < 0) continue;
      const leg2Duration = finalArr - leg2Dep;
      if (leg2Duration <= 10) continue;

      const leg2DepOfDay = ((leg2Dep % 1440) + 1440) % 1440;

      for (const l1 of leg1Options) {
        if (l1.trainIdx === t2Idx) continue;
        let layover = leg2DepOfDay - l1.arrTimeOfDay;
        if (layover < 0) layover += 1440;
        if (layover < 45 || layover > 300) continue;

        candidates.push({
          t1Idx: l1.trainIdx,
          t1From: l1.fromIdx,
          t1Via: l1.viaIdx,
          t2Idx,
          t2Via: j,
          t2To: toIdx,
          viaCode,
          layoverMinutes: layover,
          totalDurationMinutes: l1.leg1Duration + layover + leg2Duration,
        });
      }
    }
  }

  candidates.sort((a, b) => a.totalDurationMinutes - b.totalDurationMinutes);

  const results: ConnectingRoute[] = [];
  const viaCount = new Map<string, number>();
  const seenPairs = new Set<string>();

  for (const c of candidates) {
    const pairKey = `${rawTrains[c.t1Idx][0]}-${rawTrains[c.t2Idx][0]}`;
    if (seenPairs.has(pairKey)) continue;
    const vc = viaCount.get(c.viaCode) ?? 0;
    if (vc >= 2) continue;

    seenPairs.add(pairKey);
    viaCount.set(c.viaCode, vc + 1);

    const leg1 = buildTrainFromTuple(rawTrains[c.t1Idx], c.t1From, c.t1Via);
    const leg2 = buildTrainFromTuple(rawTrains[c.t2Idx], c.t2Via, c.t2To);

    results.push({
      id: `${pairKey}-${c.viaCode}`,
      leg1,
      leg2,
      viaCode: c.viaCode,
      layoverMinutes: c.layoverMinutes,
      totalDurationMinutes: c.totalDurationMinutes,
      totalDistanceKm: leg1.distanceKm + leg2.distanceKm,
    });

    if (results.length >= maxResults) break;
  }

  return results;
}

export interface RakeCoachUnit {
  label: string;
  classCode?: TrainClassCode;
  kind: 'engine' | 'luggage' | 'pantry' | 'coach';
}

export function getCoachRakeFormation(train: Train): RakeCoachUnit[] {
  const units: RakeCoachUnit[] = [
    { label: 'ENG', kind: 'engine' },
    { label: 'EOG', kind: 'luggage' },
  ];

  // Order coaches realistically from Front (1A/EC/EA -> 2A -> 3A/CC -> 3E -> SL -> 2S)
  const order: TrainClassCode[] = [
    '1A',
    'EA',
    'EC',
    'EV',
    'FC',
    '2A',
    '3A',
    '3E',
    'CC',
    'SL',
    '2S',
  ];

  const byCode = new Map(train.classes.map((c) => [c.code, c]));
  let pantryInserted = false;

  for (const code of order) {
    const cfg = byCode.get(code);
    if (!cfg) continue;
    if (train.pantryAvailable && !pantryInserted && (code === 'SL' || code === '2S')) {
      units.push({ label: 'PC', kind: 'pantry' });
      pantryInserted = true;
    }
    const prefix = CLASS_META[code].coachPrefix;
    for (let i = 1; i <= cfg.coachesCount; i++) {
      units.push({
        label: `${prefix}${i}`,
        classCode: code,
        kind: 'coach',
      });
    }
  }

  if (train.pantryAvailable && !pantryInserted && units.length > 4) {
    units.splice(Math.floor(units.length / 2), 0, { label: 'PC', kind: 'pantry' });
  }

  units.push({ label: 'SLR', kind: 'luggage' });
  return units;
}
