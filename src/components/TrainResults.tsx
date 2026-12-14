import React, { useMemo, useState } from 'react';
import {
  Clock,
  Utensils,
  Star,
  Route,
  ChevronDown,
  ChevronUp,
  Armchair,
  Sparkles,
  Filter,
  Loader2,
  Building2,
  CalendarCheck,
  ReceiptIndianRupee,
  GitBranch,
  ArrowRight,
} from 'lucide-react';
import { CLASS_META, getStationInfo } from '../data/stationsAndTrains';
import type {
  Booking,
  ConnectingRoute,
  SearchQuery,
  Train,
  TrainClassCode,
  TrainType,
} from '../types/railway';
import { generateCoachesForTrainClass } from '../utils/coachLayouts';
import {
  formatReadableDate,
  getDayIndexFromDateStr,
  getFareBreakdown,
  getNextRunningDateStr,
} from '../utils/bookingStorage';

interface TrainResultsProps {
  query: SearchQuery;
  trains: Train[];
  connectingRoutes?: ConnectingRoute[];
  bookings: Booking[];
  loading?: boolean;
  datasetError?: string | null;
  includeCityTerminals?: boolean;
  nearbyExtraCount?: number;
  onToggleCityTerminals?: () => void;
  onChangeDate?: (nextDate: string) => void;
  onSelectTrainClass: (train: Train, classCode: TrainClassCode) => void;
}

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_SHORT_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const TRAIN_TYPE_STYLES: Record<TrainType, string> = {
  'Vande Bharat': 'bg-orange-50 text-orange-700 border-orange-200',
  Rajdhani: 'bg-rose-50 text-rose-700 border-rose-200',
  Shatabdi: 'bg-sky-50 text-sky-700 border-sky-200',
  Duronto: 'bg-purple-50 text-purple-700 border-purple-200',
  'Jan Shatabdi': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'Amrit Bharat': 'bg-amber-50 text-amber-800 border-amber-200',
  'Namo Bharat': 'bg-teal-50 text-teal-700 border-teal-200',
  'Garib Rath': 'bg-lime-50 text-lime-800 border-lime-200',
  Humsafar: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  Suvidha: 'bg-violet-50 text-violet-700 border-violet-200',
  Superfast: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Mail Express': 'bg-slate-100 text-slate-700 border-slate-200',
  'Passenger / Local': 'bg-stone-100 text-stone-700 border-stone-200',
};

type SortKey = 'departure' | 'duration' | 'fare';
type DepWindow = 'ALL' | 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';

const PAGE_SIZE = 25;

export const TrainResults: React.FC<TrainResultsProps> = ({
  query,
  trains,
  connectingRoutes = [],
  bookings,
  loading = false,
  datasetError = null,
  includeCityTerminals = false,
  nearbyExtraCount = 0,
  onToggleCityTerminals,
  onChangeDate,
  onSelectTrainClass,
}) => {
  const [sortBy, setSortBy] = useState<SortKey>('departure');
  const [typeFilter, setTypeFilter] = useState<TrainType | 'ALL'>('ALL');
  const [depWindow, setDepWindow] = useState<DepWindow>('ALL');
  const [onlyRunningOnDate, setOnlyRunningOnDate] = useState<boolean>(false);
  const [expandedRouteTrain, setExpandedRouteTrain] = useState<string | null>(null);
  const [expandedFareTrain, setExpandedFareTrain] = useState<string | null>(null);
  const [showConnecting, setShowConnecting] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);

  const selectedDayIdx = getDayIndexFromDateStr(query.date);
  const selectedDayName = DAY_SHORT_NAMES[selectedDayIdx];

  const fromStation = getStationInfo(query.fromCode);
  const toStation = getStationInfo(query.toCode);

  const availableTypes = useMemo(() => {
    const set = new Set(trains.map((t) => t.type));
    return Array.from(set);
  }, [trains]);

  const filteredTrains = useMemo(() => {
    const list = trains.filter((train) => {
      if (onlyRunningOnDate && !train.runningDays[selectedDayIdx]) return false;
      if (typeFilter !== 'ALL' && train.type !== typeFilter) return false;
      if (
        query.classFilter !== 'ALL' &&
        !train.classes.some((c) => c.code === query.classFilter)
      ) {
        return false;
      }
      if (depWindow !== 'ALL') {
        const hour = Number(train.departureTime.split(':')[0]);
        if (depWindow === 'MORNING' && (hour < 5 || hour >= 12)) return false;
        if (depWindow === 'AFTERNOON' && (hour < 12 || hour >= 17)) return false;
        if (depWindow === 'EVENING' && (hour < 17 || hour >= 21)) return false;
        if (depWindow === 'NIGHT' && hour >= 5 && hour < 21) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'duration') return a.durationMinutes - b.durationMinutes;
      if (sortBy === 'fare') {
        const minA = Math.min(...a.classes.map((c) => c.baseFare));
        const minB = Math.min(...b.classes.map((c) => c.baseFare));
        return minA - minB;
      }
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [
    trains,
    onlyRunningOnDate,
    selectedDayIdx,
    typeFilter,
    query.classFilter,
    depWindow,
    sortBy,
  ]);

  const visibleTrains = useMemo(
    () => filteredTrains.slice(0, visibleLimit),
    [filteredTrains, visibleLimit]
  );

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-base font-bold text-slate-900">
            Loading All-India Railway Dataset...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Indexing 9,300+ trains and 10,900+ stations across all Indian Railways zones
          </p>
        </div>
      </section>
    );
  }

  if (datasetError) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-base font-bold text-rose-900">
            Could not load railway dataset
          </p>
          <p className="mt-1 text-xs text-rose-700">{datasetError}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Results Summary + Sort & Filter Bar */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {filteredTrains.length}{' '}
              {filteredTrains.length === 1 ? 'Train' : 'Trains'} Available
              <span className="ml-2 text-sm font-semibold text-indigo-600">
                {fromStation.city} ({query.fromCode}) → {toStation.city} (
                {query.toCode})
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {formatReadableDate(query.date)} · Click any class below to open the
              live interactive coach &amp; berth map
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {nearbyExtraCount > 0 && onToggleCityTerminals && (
              <button
                type="button"
                onClick={onToggleCityTerminals}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  includeCityTerminals
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>
                  {includeCityTerminals
                    ? 'Showing all city terminals'
                    : `+${nearbyExtraCount} via nearby terminals`}
                </span>
              </button>
            )}
            <span className="text-xs font-semibold text-slate-500">Sort by:</span>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'departure', label: 'Departure' },
                  { id: 'duration', label: 'Fastest' },
                  { id: 'fare', label: 'Lowest Fare' },
                ] as { id: SortKey; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    sortBy === opt.id
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setOnlyRunningOnDate((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border transition-colors cursor-pointer ${
              onlyRunningOnDate
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
            }`}
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            <span>Runs on {selectedDayName}</span>
          </button>

          <span className="hidden sm:inline text-slate-300 mx-0.5">|</span>

          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
            <Filter className="h-3.5 w-3.5" />
            Train Type:
          </span>
          <button
            type="button"
            onClick={() => setTypeFilter('ALL')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              typeFilter === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {availableTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                typeFilter === type
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {type}
            </button>
          ))}

          <span className="hidden sm:inline text-slate-300 mx-1">|</span>

          <span className="text-xs font-semibold text-slate-500">Departure:</span>
          {(
            [
              { id: 'ALL', label: 'Any Time' },
              { id: 'MORNING', label: '5am–12pm' },
              { id: 'AFTERNOON', label: '12pm–5pm' },
              { id: 'EVENING', label: '5pm–9pm' },
              { id: 'NIGHT', label: '9pm–5am' },
            ] as { id: DepWindow; label: string }[]
          ).map((win) => (
            <button
              key={win.id}
              type="button"
              onClick={() => setDepWindow(win.id)}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                depWindow === win.id
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {win.label}
            </button>
          ))}
        </div>
      </div>

      {/* Train Cards */}
      {filteredTrains.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">
            {trains.length === 0
              ? `No direct trains found between ${query.fromCode} and ${query.toCode}`
              : 'No trains match your selected filters'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {trains.length === 0 && nearbyExtraCount > 0
              ? `There are ${nearbyExtraCount} direct trains running between nearby terminals in ${fromStation.city} and ${toStation.city}.`
              : trains.length === 0
                ? 'Try swapping stations or selecting a nearby major junction.'
                : 'Try clearing the departure time or train type filters above.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {trains.length === 0 && nearbyExtraCount > 0 && onToggleCityTerminals && (
              <button
                type="button"
                onClick={onToggleCityTerminals}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Show {nearbyExtraCount} Nearby Terminal Trains
              </button>
            )}
            {trains.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('ALL');
                  setDepWindow('ALL');
                  setOnlyRunningOnDate(false);
                }}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleTrains.map((train) => {
            const isRouteExpanded = expandedRouteTrain === train.number;
            const isFareExpanded = expandedFareTrain === train.number;
            const runsOnSelectedDay = train.runningDays[selectedDayIdx];
            const nextRunDate = !runsOnSelectedDay
              ? getNextRunningDateStr(query.date, train.runningDays)
              : null;
            return (
              <article
                key={train.number}
                className={`rounded-2xl border bg-white shadow-xs hover:shadow-md transition-all overflow-hidden ${
                  runsOnSelectedDay
                    ? 'border-slate-200 hover:border-indigo-200/80'
                    : 'border-amber-200/80 bg-amber-50/10'
                }`}
              >
                <div className="p-4 sm:p-5">
                  {/* Top Row: Train Identity & Running Days */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                        {train.number}
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                        {train.name}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          TRAIN_TYPE_STYLES[train.type]
                        }`}
                      >
                        {train.type}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        <Star className="h-3 w-3 fill-emerald-500 text-emerald-500" />
                        {train.rating.toFixed(1)}
                      </span>
                      {train.pantryAvailable && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <Utensils className="h-3 w-3 text-amber-600" />
                          Pantry / E-Catering
                        </span>
                      )}
                      {!runsOnSelectedDay && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          Does not run on {selectedDayName}
                          {nextRunDate && onChangeDate && (
                            <button
                              type="button"
                              onClick={() => onChangeDate(nextRunDate)}
                              className="underline decoration-amber-600 hover:text-indigo-700 cursor-pointer"
                            >
                              Switch to {formatReadableDate(nextRunDate)}
                            </button>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1 text-[11px] font-bold">
                        <span className="text-slate-400 mr-1">Runs:</span>
                        {DAY_LABELS.map((day, i) => (
                          <span
                            key={i}
                            className={`flex h-5 w-5 items-center justify-center rounded ${
                              i === selectedDayIdx
                                ? train.runningDays[i]
                                  ? 'bg-emerald-600 text-white ring-2 ring-emerald-200'
                                  : 'bg-rose-100 text-rose-700 ring-1 ring-rose-300'
                                : train.runningDays[i]
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'text-slate-300'
                            }`}
                          >
                            {day}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFareTrain(isFareExpanded ? null : train.number)
                        }
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      >
                        <ReceiptIndianRupee className="h-3.5 w-3.5" />
                        <span>Fare Breakup</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRouteTrain(
                            isRouteExpanded ? null : train.number
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        <Route className="h-3.5 w-3.5" />
                        <span>Schedule</span>
                        {isRouteExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Middle Row: Schedule Timeline */}
                  <div className="my-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 sm:gap-8 flex-1">
                      <div>
                        <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-slate-900">
                          {train.departureTime}
                        </p>
                        <p className="text-xs font-bold text-slate-700">
                          {train.fromCode} · {getStationInfo(train.fromCode).city}
                        </p>
                      </div>

                      <div className="flex-1 max-w-xs flex flex-col items-center">
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500 mb-1">
                          <Clock className="h-3 w-3" />
                          <span>{train.duration}</span>
                          <span className="text-slate-300">•</span>
                          <span>{train.distanceKm} km</span>
                        </div>
                        <div className="relative w-full flex items-center">
                          <span className="h-2 w-2 rounded-full bg-indigo-600" />
                          <div className="h-0.5 flex-1 bg-gradient-to-r from-indigo-600 via-slate-300 to-emerald-600" />
                          <span className="h-2 w-2 rounded-full bg-emerald-600" />
                        </div>
                      </div>

                      <div className="text-right sm:text-left">
                        <div className="flex items-baseline gap-1.5 justify-end sm:justify-start">
                          <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-slate-900">
                            {train.arrivalTime}
                          </p>
                          {train.dayOffset > 0 && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              +{train.dayOffset}d
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-700">
                          {train.toCode} · {getStationInfo(train.toCode).city}
                        </p>
                      </div>
                    </div>

                    <div className="hidden lg:flex items-center gap-1.5 rounded-xl bg-indigo-50/70 border border-indigo-100 px-3 py-2 text-xs text-indigo-800">
                      <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span>
                        <strong>Live Seat Map</strong> available for all classes
                      </span>
                    </div>
                  </div>

                  {/* Class Cards Strip (Click to Open BookMyShow Seat Map!) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                    {train.classes.map((cls) => {
                      const coaches = generateCoachesForTrainClass({
                        trainNumber: train.number,
                        date: query.date,
                        classCode: cls.code,
                        coachesCount: cls.coachesCount,
                        quota: query.quota,
                        existingBookings: bookings,
                      });
                      const totalAvailable = coaches.reduce(
                        (sum, c) => sum + c.availableCount,
                        0
                      );
                      const fare =
                        cls.baseFare +
                        (query.quota === 'TQ' ? cls.tatkalCharge : 0);
                      const isHighlighted =
                        query.classFilter === 'ALL' ||
                        query.classFilter === cls.code;

                      return (
                        <button
                          key={cls.code}
                          type="button"
                          onClick={() => onSelectTrainClass(train, cls.code)}
                          className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition-all cursor-pointer ${
                            isHighlighted
                              ? 'border-slate-200 bg-slate-50/80 hover:border-indigo-500 hover:bg-indigo-50/50 hover:shadow-sm'
                              : 'border-slate-100 bg-slate-50/40 opacity-65 hover:opacity-100 hover:border-indigo-400'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-mono-num text-sm font-extrabold text-slate-900 group-hover:text-indigo-700">
                              {cls.code}
                            </span>
                            <span className="font-mono-num text-sm font-extrabold text-slate-900">
                              ₹{fare.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">
                            {CLASS_META[cls.code].name}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between w-full">
                            <span
                              className={`text-[11px] font-bold ${
                                totalAvailable > 35
                                  ? 'text-emerald-700'
                                  : totalAvailable > 0
                                    ? 'text-amber-700'
                                    : 'text-rose-600'
                              }`}
                            >
                              {totalAvailable > 0
                                ? `AVL ${totalAvailable}`
                                : 'FULL'}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white group-hover:bg-indigo-700">
                              <Armchair className="h-3 w-3" />
                              Pick Seats
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Expandable Fare Breakup */}
                {isFareExpanded && (
                  <div className="border-t border-slate-100 bg-emerald-50/40 px-5 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 mb-2">
                      Per-Passenger Fare Breakup ({query.quota} Quota · {train.distanceKm} km)
                    </p>
                    <div className="overflow-x-auto rounded-xl border border-emerald-200/70 bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Class</th>
                            <th className="px-3 py-2">Base Fare</th>
                            <th className="px-3 py-2">Res. Fee</th>
                            <th className="px-3 py-2">SF Charge</th>
                            {query.quota === 'TQ' && <th className="px-3 py-2">Tatkal</th>}
                            <th className="px-3 py-2">GST (5% AC)</th>
                            <th className="px-3 py-2">Total / Seat</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono-num">
                          {train.classes.map((cls) => {
                            const bd = getFareBreakdown(cls, query.quota, 1, false);
                            const ticketBase = cls.fareBreakdown?.ticketBase ?? cls.baseFare;
                            const resFee = cls.fareBreakdown?.reservationFee ?? 0;
                            const sf = cls.fareBreakdown?.superfastSurcharge ?? 0;
                            return (
                              <tr key={cls.code}>
                                <td className="px-3 py-2 font-sans font-bold text-slate-900">
                                  {cls.code} · {CLASS_META[cls.code].name}
                                </td>
                                <td className="px-3 py-2">₹{ticketBase}</td>
                                <td className="px-3 py-2">₹{resFee}</td>
                                <td className="px-3 py-2">₹{sf}</td>
                                {query.quota === 'TQ' && (
                                  <td className="px-3 py-2">₹{cls.tatkalCharge}</td>
                                )}
                                <td className="px-3 py-2">₹{bd.gstAmount}</td>
                                <td className="px-3 py-2 font-extrabold text-indigo-700">
                                  ₹{bd.ticketSubtotal + bd.gstAmount}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Expandable Route Stops */}
                {isRouteExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Journey Stops &amp; Timings ({train.stops.length} stops)
                      </p>
                      {train.originCode &&
                        train.destinationCode &&
                        (train.originCode !== train.fromCode ||
                          train.destinationCode !== train.toCode) && (
                          <span className="text-[11px] font-semibold text-slate-500">
                            Full Train Route: {train.originCode} → {train.destinationCode}
                          </span>
                        )}
                    </div>
                    <div className="max-h-64 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pr-1">
                      {train.stops.map((stop, idx) => (
                        <div
                          key={`${stop.code}-${idx}`}
                          className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono-num font-bold text-indigo-700">
                              {stop.code}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              Day {stop.day}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-800 truncate mt-0.5">
                            {stop.name}
                          </p>
                          <p className="font-mono-num text-[11px] text-slate-500 mt-0.5">
                            {stop.arrival === 'Source'
                              ? `Dep ${stop.departure}`
                              : stop.departure === 'Dest'
                                ? `Arr ${stop.arrival}`
                                : `${stop.arrival} - ${stop.departure}`}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
          {visibleLimit < filteredTrains.length && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-800 shadow-xs hover:border-indigo-400 hover:bg-indigo-50/40 cursor-pointer"
              >
                Show More Trains ({filteredTrains.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* 1-Stop Connecting Routes */}
      {connectingRoutes.length > 0 && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <GitBranch className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  1-Stop Connecting Journeys ({connectingRoutes.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Smart transfer options via major junctions with 45m–5h layover
                </p>
              </div>
            </div>
            {filteredTrains.length > 0 && (
              <button
                type="button"
                onClick={() => setShowConnecting((prev) => !prev)}
                className="self-start sm:self-auto rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                {showConnecting
                  ? 'Hide Connecting Options'
                  : `View ${connectingRoutes.length} Connecting Routes`}
              </button>
            )}
          </div>

          {(filteredTrains.length === 0 || showConnecting) && (
            <div className="mt-4 space-y-3">
              {connectingRoutes.map((route) => {
                const viaSt = getStationInfo(route.viaCode);
                const lh = Math.floor(route.layoverMinutes / 60);
                const lm = route.layoverMinutes % 60;
                const layoverLabel = lh > 0 ? `${lh}h ${lm}m` : `${lm}m`;
                const th = Math.floor(route.totalDurationMinutes / 60);
                const tm = route.totalDurationMinutes % 60;

                return (
                  <div
                    key={route.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-indigo-700">
                        Via {viaSt.city} ({route.viaCode}) · {layoverLabel} layover
                      </span>
                      <span className="font-mono-num font-semibold text-slate-500">
                        Total: {th}h {String(tm).padStart(2, '0')}m · {route.totalDistanceKm} km
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        { label: 'Leg 1', train: route.leg1 },
                        { label: 'Leg 2', train: route.leg2 },
                      ].map(({ label, train }) => (
                        <div
                          key={`${route.id}-${label}-${train.number}`}
                          className="rounded-xl border border-slate-200 bg-white p-3 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                {label}
                              </span>
                              <span className="font-mono-num text-[11px] font-bold text-slate-500">
                                {train.duration}
                              </span>
                            </div>
                            <p className="text-xs font-extrabold text-slate-900 mt-0.5 truncate">
                              <span className="font-mono-num mr-1.5 text-indigo-700">
                                {train.number}
                              </span>
                              {train.name}
                            </p>
                            <p className="font-mono-num text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                              <span>
                                {train.fromCode} {train.departureTime}
                              </span>
                              <ArrowRight className="h-3 w-3 text-slate-400" />
                              <span>
                                {train.toCode} {train.arrivalTime}
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {train.classes.slice(0, 4).map((cls) => (
                              <button
                                key={cls.code}
                                type="button"
                                onClick={() => onSelectTrainClass(train, cls.code)}
                                className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-600 hover:text-white transition-colors cursor-pointer"
                              >
                                {cls.code} · ₹{cls.baseFare}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
