import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Clock,
  History,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  TrainFront,
} from 'lucide-react';
import {
  FILTERABLE_CLASSES,
  POPULAR_ROUTES,
  QUOTA_META,
  STATIONS,
  getStationInfo,
  getTrainFullSchedule,
  getTrainSegment,
  searchTrainsByNumberOrName,
} from '../data/stationsAndTrains';
import type {
  QuotaCode,
  RecentSearch,
  SearchQuery,
  Station,
  Train,
  TrainClassCode,
} from '../types/railway';
import { getDefaultDateOffset } from '../utils/bookingStorage';

interface SearchBarProps {
  query: SearchQuery;
  recentSearches?: RecentSearch[];
  onSearch: (nextQuery: SearchQuery) => void;
  onBookTrainSegment?: (train: Train, classCode: TrainClassCode) => void;
  datasetStats?: {
    loading: boolean;
    stationCount: number;
    trainCount: number;
  };
}

interface StationInputProps {
  label: string;
  valueCode: string;
  excludeCode: string;
  onSelect: (station: Station) => void;
}

const StationAutocomplete: React.FC<StationInputProps> = ({
  label,
  valueCode,
  excludeCode,
  onSelect,
}) => {
  const selected = getStationInfo(valueCode);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const trimmed = text.trim().toLowerCase();
    if (!trimmed) {
      const top: Station[] = [];
      for (let i = 0; i < STATIONS.length && top.length < 40; i++) {
        if (STATIONS[i].code !== excludeCode) top.push(STATIONS[i]);
      }
      return top;
    }

    const exactCode: Station[] = [];
    const prefixCode: Station[] = [];
    const prefixNameOrCity: Station[] = [];
    const contains: Station[] = [];

    for (let i = 0; i < STATIONS.length; i++) {
      const st = STATIONS[i];
      if (st.code === excludeCode) continue;
      const codeLow = st.code.toLowerCase();
      const nameLow = st.name.toLowerCase();
      const cityLow = st.city.toLowerCase();
      const stateLow = st.state.toLowerCase();

      if (codeLow === trimmed) {
        exactCode.push(st);
      } else if (codeLow.startsWith(trimmed)) {
        prefixCode.push(st);
      } else if (cityLow.startsWith(trimmed) || nameLow.startsWith(trimmed)) {
        prefixNameOrCity.push(st);
      } else if (
        nameLow.includes(trimmed) ||
        cityLow.includes(trimmed) ||
        stateLow.includes(trimmed) ||
        codeLow.includes(trimmed)
      ) {
        contains.push(st);
      }

      if (
        exactCode.length +
          prefixCode.length +
          prefixNameOrCity.length +
          contains.length >=
        120
      ) {
        break;
      }
    }

    return [...exactCode, ...prefixCode, ...prefixNameOrCity, ...contains].slice(
      0,
      50
    );
  }, [text, excludeCode]);

  return (
    <div ref={wrapperRef} className="relative flex-1 min-w-0">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={() => {
          setText('');
          setOpen((prev) => !prev);
        }}
        className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-left hover:border-indigo-300 hover:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all cursor-pointer"
      >
        <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="font-mono-num rounded bg-indigo-100 px-1.5 py-0.5 text-xs font-bold text-indigo-800">
              {selected?.code ?? valueCode}
            </span>
            <span className="truncate text-sm font-bold text-slate-900">
              {selected?.city ?? valueCode}
            </span>
          </div>
          <p className="truncate text-[11px] text-slate-500 mt-0.5">
            {selected?.name} ({selected?.zone})
          </p>
        </div>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden min-w-[260px]">
          <div className="border-b border-slate-100 p-2">
            <input
              type="text"
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Search ${STATIONS.length.toLocaleString('en-IN')} stations (code, city, name)...`}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <ul className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-slate-500">
                No matching station found
              </li>
            ) : (
              filtered.map((st) => (
                <li key={st.code}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(st);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-indigo-50/70 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {st.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {st.city}, {st.state}
                      </p>
                    </div>
                    <span className="font-mono-num ml-2 shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                      {st.code}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  recentSearches = [],
  onSearch,
  onBookTrainSegment,
  datasetStats,
}) => {
  const [draft, setDraft] = useState<SearchQuery>(query);
  const [swapped, setSwapped] = useState(false);
  const [searchMode, setSearchMode] = useState<'route' | 'train'>('route');
  const [trainQuery, setTrainQuery] = useState('');
  const [inspectedTrainNum, setInspectedTrainNum] = useState<string | null>(null);
  const [segmentFromIdx, setSegmentFromIdx] = useState(0);
  const [segmentToIdx, setSegmentToIdx] = useState(1);

  const today = getDefaultDateOffset(0);
  const tomorrow = getDefaultDateOffset(1);
  const dayAfter = getDefaultDateOffset(2);

  const trainMatches = useMemo(() => {
    if (searchMode !== 'train' || !trainQuery.trim()) return [];
    return searchTrainsByNumberOrName(trainQuery, 12);
  }, [searchMode, trainQuery]);

  const inspectedTrain = useMemo(() => {
    if (!inspectedTrainNum) return null;
    return getTrainFullSchedule(inspectedTrainNum);
  }, [inspectedTrainNum]);

  const handleSwap = () => {
    setSwapped((s) => !s);
    const next = { ...draft, fromCode: draft.toCode, toCode: draft.fromCode };
    setDraft(next);
    onSearch(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(draft);
  };

  const applyQuickRoute = (from: string, to: string) => {
    const next = { ...draft, fromCode: from, toCode: to };
    setDraft(next);
    onSearch(next);
  };

  return (
    <section className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white pb-8 pt-6 sm:pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-200 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              No More Random Seat Allotment — Pick Your Exact Coach & Berth
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Book Indian Railway Tickets with{' '}
              <span className="text-amber-300">Visual Seat Selection</span>
            </h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>
              {datasetStats && !datasetStats.loading
                ? `${datasetStats.trainCount.toLocaleString('en-IN')} Trains · ${datasetStats.stationCount.toLocaleString('en-IN')} Stations · All-India Dataset`
                : 'Loading All-India Railway Dataset...'}
            </span>
          </div>
        </div>

        {/* Main Search Card */}
        <div className="rounded-2xl bg-white p-4 sm:p-5 text-slate-900 shadow-2xl shadow-indigo-950/40 border border-slate-200/80">
          {/* Search Mode Switcher */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSearchMode('route')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  searchMode === 'route'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                Between Stations
              </button>
              <button
                type="button"
                onClick={() => setSearchMode('train')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  searchMode === 'train'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TrainFront className="h-3.5 w-3.5" />
                Train # / Name &amp; Timetable
              </button>
            </div>

            {recentSearches.length > 0 && searchMode === 'route' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <History className="h-3 w-3" />
                  Recent:
                </span>
                {recentSearches.map((r) => (
                  <button
                    key={`rec-${r.fromCode}-${r.toCode}`}
                    type="button"
                    onClick={() => applyQuickRoute(r.fromCode, r.toCode)}
                    className="font-mono-num rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                  >
                    {r.fromCode} → {r.toCode}
                  </button>
                ))}
              </div>
            )}
          </div>

          {searchMode === 'train' ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={trainQuery}
                    onChange={(e) => {
                      setTrainQuery(e.target.value);
                      setInspectedTrainNum(null);
                    }}
                    placeholder="Enter 5-digit train number or name (e.g. 12952, 22436, Vande Bharat, Rajdhani)..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {['12952', '22436', '20607', '12301'].map((sampleNum) => (
                    <button
                      key={sampleNum}
                      type="button"
                      onClick={() => {
                        setTrainQuery(sampleNum);
                        const full = getTrainFullSchedule(sampleNum);
                        if (full) {
                          setInspectedTrainNum(sampleNum);
                          setSegmentFromIdx(0);
                          setSegmentToIdx(Math.max(1, full.stops.length - 1));
                        }
                      }}
                      className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                    >
                      #{sampleNum}
                    </button>
                  ))}
                </div>
              </div>

              {trainQuery.trim() && !inspectedTrain && (
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {trainMatches.length === 0 ? (
                    <p className="p-4 text-center text-xs text-slate-500">
                      No matching trains found for "{trainQuery}".
                    </p>
                  ) : (
                    trainMatches.map((tm) => (
                      <button
                        key={tm.number}
                        type="button"
                        onClick={() => {
                          setInspectedTrainNum(tm.number);
                          setSegmentFromIdx(0);
                          setSegmentToIdx(Math.max(1, tm.stopsCount - 1));
                        }}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-indigo-50/60 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                              {tm.number}
                            </span>
                            <span className="text-sm font-bold text-slate-900 truncate">
                              {tm.name}
                            </span>
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                              {tm.type}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {getStationInfo(tm.originCode).city} ({tm.originCode}) →{' '}
                            {getStationInfo(tm.destinationCode).city} ({tm.destinationCode}) ·{' '}
                            {tm.stopsCount} stops · {tm.distanceKm} km
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-indigo-600">
                          View Timetable →
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {inspectedTrain && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                          {inspectedTrain.number}
                        </span>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {inspectedTrain.name}
                        </h3>
                        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                          {inspectedTrain.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {inspectedTrain.duration} · {inspectedTrain.distanceKm} km ·{' '}
                          {inspectedTrain.stops.length} stops
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedTrainNum(null)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer self-start"
                    >
                      ← Back to train search
                    </button>
                  </div>

                  {/* Segment picker */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-white rounded-xl p-3 border border-slate-200">
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Board From
                      </label>
                      <select
                        value={segmentFromIdx}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          setSegmentFromIdx(idx);
                          if (segmentToIdx <= idx) {
                            setSegmentToIdx(
                              Math.min(inspectedTrain.stops.length - 1, idx + 1)
                            );
                          }
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900"
                      >
                        {inspectedTrain.stops.slice(0, -1).map((st, idx) => (
                          <option key={`${st.code}-${idx}`} value={idx}>
                            {st.code} · {st.name} (Dep {st.departure})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Alight At
                      </label>
                      <select
                        value={segmentToIdx}
                        onChange={(e) => setSegmentToIdx(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900"
                      >
                        {inspectedTrain.stops.map((st, idx) =>
                          idx > segmentFromIdx ? (
                            <option key={`${st.code}-${idx}`} value={idx}>
                              {st.code} · {st.name} (Arr {st.arrival})
                            </option>
                          ) : null
                        )}
                      </select>
                    </div>
                    <div className="sm:col-span-4 flex flex-wrap gap-1.5">
                      {inspectedTrain.classes.map((cls) => (
                        <button
                          key={cls.code}
                          type="button"
                          onClick={() => {
                            const fromCode = inspectedTrain.stops[segmentFromIdx]?.code;
                            const toCode = inspectedTrain.stops[segmentToIdx]?.code;
                            if (!fromCode || !toCode || !onBookTrainSegment) return;
                            const seg = getTrainSegment(
                              inspectedTrain.number,
                              fromCode,
                              toCode
                            );
                            if (seg) onBookTrainSegment(seg, cls.code);
                          }}
                          className="rounded-lg bg-indigo-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Book {cls.code}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Full Timetable */}
                  <div className="max-h-56 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {inspectedTrain.stops.map((stop, idx) => {
                      const inRange = idx >= segmentFromIdx && idx <= segmentToIdx;
                      return (
                        <div
                          key={`${stop.code}-${idx}`}
                          className={`rounded-lg border px-2.5 py-2 text-xs ${
                            inRange
                              ? 'border-indigo-300 bg-white'
                              : 'border-slate-200/70 bg-slate-100/70 opacity-65'
                          }`}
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
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            {/* From + Swap + To */}
            <div className="lg:col-span-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
              <StationAutocomplete
                label="From Station"
                valueCode={draft.fromCode}
                excludeCode={draft.toCode}
                onSelect={(st) => setDraft({ ...draft, fromCode: st.code })}
              />

              <button
                type="button"
                onClick={handleSwap}
                title="Swap stations"
                aria-label="Swap source and destination stations"
                className="self-center sm:mb-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-indigo-600 shadow-sm hover:bg-indigo-50 hover:border-indigo-300 transition-all cursor-pointer"
              >
                <ArrowLeftRight
                  className={`h-4 w-4 transition-transform duration-300 ${
                    swapped ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <StationAutocomplete
                label="To Station"
                valueCode={draft.toCode}
                excludeCode={draft.fromCode}
                onSelect={(st) => setDraft({ ...draft, toCode: st.code })}
              />
            </div>

            {/* Journey Date */}
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="journey-date"
                  className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  Journey Date
                </label>
                <div className="flex items-center gap-1">
                  {[
                    { label: 'Today', val: today },
                    { label: 'Tmrw', val: tomorrow },
                    { label: '+2d', val: dayAfter },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setDraft({ ...draft, date: chip.val })}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                        draft.date === chip.val
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative flex items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 focus-within:border-indigo-500 focus-within:bg-white">
                <Calendar className="h-4 w-4 text-indigo-600 mr-2 shrink-0" />
                <input
                  id="journey-date"
                  type="date"
                  min={today}
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Quota */}
            <div className="lg:col-span-2">
              <label
                htmlFor="quota-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Quota
              </label>
              <select
                id="quota-select"
                value={draft.quota}
                onChange={(e) =>
                  setDraft({ ...draft, quota: e.target.value as QuotaCode })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none cursor-pointer"
              >
                {Object.entries(QUOTA_META).map(([code, meta]) => (
                  <option key={code} value={code}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Button */}
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-blue-700 active:scale-[0.99] transition-all cursor-pointer"
              >
                <Search className="h-4 w-4" />
                <span>Search Trains</span>
              </button>
            </div>
          </div>

          {/* Class Filter + Popular Quick Routes */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Class:
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = { ...draft, classFilter: 'ALL' as const };
                  setDraft(next);
                  onSearch(next);
                }}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  draft.classFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Classes
              </button>
              {(FILTERABLE_CLASSES as TrainClassCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    const next = { ...draft, classFilter: code };
                    setDraft(next);
                    onSearch(next);
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    draft.classFilter === code
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Popular:
              </span>
              {POPULAR_ROUTES.map((r) => {
                const isActive = draft.fromCode === r.from && draft.toCode === r.to;
                return (
                  <button
                    key={`${r.from}-${r.to}`}
                    type="button"
                    onClick={() => applyQuickRoute(r.from, r.to)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
          )}
        </div>
      </div>
    </section>
  );
};
