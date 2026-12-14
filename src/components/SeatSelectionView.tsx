import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  DoorOpen,
  Info,
  Lock,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  CLASS_META,
  QUOTA_META,
  getCoachRakeFormation,
  getStationInfo,
} from '../data/stationsAndTrains';
import type {
  Booking,
  Coach,
  QuotaCode,
  Seat,
  SelectedSeat,
  Train,
  TrainClassCode,
} from '../types/railway';
import { generateCoachesForTrainClass } from '../utils/coachLayouts';
import { formatReadableDate, getFareBreakdown } from '../utils/bookingStorage';

interface SeatSelectionViewProps {
  train: Train;
  initialClassCode: TrainClassCode;
  date: string;
  quota: QuotaCode;
  bookings: Booking[];
  selectedSeats: SelectedSeat[];
  onChangeClass: (classCode: TrainClassCode) => void;
  onUpdateSelectedSeats: (seats: SelectedSeat[]) => void;
  onBackToTrains: () => void;
  onProceedToCheckout: () => void;
}

type PreferenceFilter = 'ALL' | 'LOWER' | 'WINDOW_SIDE' | 'SIDE_LOWER';

const MAX_SEATS_PER_PNR = 6;

export const SeatSelectionView: React.FC<SeatSelectionViewProps> = ({
  train,
  initialClassCode,
  date,
  quota,
  bookings,
  selectedSeats,
  onChangeClass,
  onUpdateSelectedSeats,
  onBackToTrains,
  onProceedToCheckout,
}) => {
  const classConfig =
    train.classes.find((c) => c.code === initialClassCode) ?? train.classes[0];

  const coaches: Coach[] = useMemo(
    () =>
      generateCoachesForTrainClass({
        trainNumber: train.number,
        date,
        classCode: classConfig.code,
        coachesCount: classConfig.coachesCount,
        quota,
        existingBookings: bookings,
      }),
    [train.number, date, classConfig, quota, bookings]
  );

  const [activeCoachName, setActiveCoachName] = useState<string>(
    coaches[0]?.name ?? ''
  );
  const [targetSeatCount, setTargetSeatCount] = useState<number>(2);
  const [prefFilter, setPrefFilter] = useState<PreferenceFilter>('ALL');
  const [prioritizeLower, setPrioritizeLower] = useState<boolean>(
    quota === 'SS'
  );
  const [hoveredSeat, setHoveredSeat] = useState<Seat | null>(null);
  const [limitAlert, setLimitAlert] = useState<string | null>(null);

  const rakeFormation = useMemo(() => getCoachRakeFormation(train), [train]);

  // Ensure active coach stays valid if class changes
  const activeCoach =
    coaches.find((c) => c.name === activeCoachName) ?? coaches[0];

  const selectedIds = useMemo(
    () => new Set(selectedSeats.map((s) => s.seatId)),
    [selectedSeats]
  );

  const matchesPreference = (seat: Seat): boolean => {
    if (seat.status === 'booked') return false;
    if (prefFilter === 'LOWER') return seat.berthType === 'LB' || seat.berthType === 'W';
    if (prefFilter === 'WINDOW_SIDE') return seat.isWindow;
    if (prefFilter === 'SIDE_LOWER') return seat.berthType === 'SL';
    if (prioritizeLower) {
      return seat.berthType === 'LB' || seat.berthType === 'SL' || seat.berthType === 'W';
    }
    return false;
  };

  const toggleSeat = (seat: Seat) => {
    if (seat.status === 'booked') return;
    setLimitAlert(null);

    if (selectedIds.has(seat.id)) {
      onUpdateSelectedSeats(selectedSeats.filter((s) => s.seatId !== seat.id));
      return;
    }

    if (selectedSeats.length >= MAX_SEATS_PER_PNR) {
      setLimitAlert(`Maximum ${MAX_SEATS_PER_PNR} seats can be booked per PNR.`);
      return;
    }

    const next: SelectedSeat = {
      seatId: seat.id,
      coachName: seat.coachName,
      classCode: classConfig.code,
      seatNumber: seat.seatNumber,
      berthType: seat.berthType,
      berthFullName: seat.berthFullName,
      isWindow: seat.isWindow,
    };
    onUpdateSelectedSeats([...selectedSeats, next]);
  };

  const handleAutoPick = () => {
    if (!activeCoach) return;
    setLimitAlert(null);

    const available = activeCoach.seats.filter((s) => s.status !== 'booked');
    if (available.length === 0) {
      setLimitAlert(`No seats available in Coach ${activeCoach.name}. Try another coach.`);
      return;
    }

    // Group by bayOrRow so we try to seat passengers together in the same bay/row
    const grouped = new Map<number, Seat[]>();
    for (const s of available) {
      const list = grouped.get(s.bayOrRow) ?? [];
      list.push(s);
      grouped.set(s.bayOrRow, list);
    }

    // Score each bay/row by preference matches + having enough seats together
    let bestPick: Seat[] = [];
    let bestScore = -1;

    for (const [, groupSeats] of grouped) {
      const sortedGroup = [...groupSeats].sort((a, b) => {
        const aPref = matchesPreference(a) ? 1 : 0;
        const bPref = matchesPreference(b) ? 1 : 0;
        if (aPref !== bPref) return bPref - aPref;
        return a.seatNumber - b.seatNumber;
      });
      const slice = sortedGroup.slice(0, targetSeatCount);
      const prefCount = slice.filter(matchesPreference).length;
      const togetherBonus = slice.length === targetSeatCount ? 10 : slice.length;
      const score = togetherBonus * 10 + prefCount * 3;
      if (score > bestScore) {
        bestScore = score;
        bestPick = slice;
      }
    }

    // If one bay didn't have enough, fill remainder from nearest available seats
    if (bestPick.length < targetSeatCount) {
      const pickedIds = new Set(bestPick.map((s) => s.id));
      const extras = available
        .filter((s) => !pickedIds.has(s.id))
        .slice(0, targetSeatCount - bestPick.length);
      bestPick = [...bestPick, ...extras];
    }

    onUpdateSelectedSeats(
      bestPick.map((seat) => ({
        seatId: seat.id,
        coachName: seat.coachName,
        classCode: classConfig.code,
        seatNumber: seat.seatNumber,
        berthType: seat.berthType,
        berthFullName: seat.berthFullName,
        isWindow: seat.isWindow,
      }))
    );
  };

  const fare = getFareBreakdown(
    classConfig,
    quota,
    selectedSeats.length,
    false
  );

  // Group activeCoach seats by bayOrRow
  const baysOrRows = useMemo(() => {
    if (!activeCoach) return [];
    const map = new Map<number, Seat[]>();
    for (const s of activeCoach.seats) {
      const arr = map.get(s.bayOrRow) ?? [];
      arr.push(s);
      map.set(s.bayOrRow, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [activeCoach]);

  const renderSeatButton = (seat: Seat, compact = false) => {
    const isSelected = selectedIds.has(seat.id);
    const isBooked = seat.status === 'booked';
    const isLadies = seat.status === 'ladies';
    const isPrefMatch = prefFilter !== 'ALL' && matchesPreference(seat);

    let styleClass =
      'bg-white border-emerald-400 text-slate-800 hover:border-indigo-600 hover:bg-indigo-50/70 hover:shadow-sm cursor-pointer';
    if (isBooked) {
      styleClass =
        'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-75';
    } else if (isSelected) {
      styleClass =
        'bg-indigo-600 border-indigo-700 text-white shadow-md shadow-indigo-600/30 ring-2 ring-indigo-300 scale-[1.03] cursor-pointer';
    } else if (isLadies) {
      styleClass =
        'bg-rose-50/80 border-rose-300 text-rose-900 hover:border-rose-500 hover:bg-rose-100 cursor-pointer';
    }

    const prefRing =
      !isSelected && isPrefMatch
        ? 'ring-2 ring-amber-400 border-amber-500 bg-amber-50/70'
        : '';

    return (
      <button
        key={seat.id}
        type="button"
        disabled={isBooked}
        onClick={() => toggleSeat(seat)}
        onMouseEnter={() => setHoveredSeat(seat)}
        onMouseLeave={() => setHoveredSeat(null)}
        aria-label={`Coach ${seat.coachName} Seat ${seat.seatNumber} ${seat.berthFullName} ${isBooked ? 'Booked' : isSelected ? 'Selected' : 'Available'}`}
        className={`relative flex flex-col items-center justify-center rounded-lg border-2 transition-all select-none ${
          compact ? 'h-12 w-12 sm:h-13 sm:w-14' : 'h-14 w-14 sm:h-15 sm:w-16'
        } ${styleClass} ${prefRing}`}
      >
        {/* Top corner indicator */}
        {isSelected && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </span>
        )}
        {!isSelected && seat.isWindow && !isBooked && (
          <span
            title="Window / Side"
            className="absolute right-1 top-0.5 h-1.5 w-1.5 rounded-full bg-sky-500"
          />
        )}
        <span className="font-mono-num text-xs sm:text-sm font-extrabold leading-none">
          {seat.seatNumber}
        </span>
        <span
          className={`mt-1 text-[10px] font-bold uppercase tracking-tight leading-none ${
            isSelected
              ? 'text-indigo-100'
              : isBooked
                ? 'text-slate-400'
                : isLadies
                  ? 'text-rose-600'
                  : 'text-emerald-700'
          }`}
        >
          {isBooked ? 'SOLD' : seat.berthType}
        </span>
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      {/* Top Sticky Context Bar */}
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={onBackToTrains}
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Back to train list"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                  {train.number}
                </span>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {train.name}
                </h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 border border-indigo-200">
                  {QUOTA_META[quota].label}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {getStationInfo(train.fromCode).city} ({train.fromCode},{' '}
                {train.departureTime}) → {getStationInfo(train.toCode).city} (
                {train.toCode}, {train.arrivalTime}) · {formatReadableDate(date)}
              </p>
            </div>
          </div>

          {/* Class Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {train.classes.map((cls) => {
              const active = cls.code === classConfig.code;
              const price =
                cls.baseFare + (quota === 'TQ' ? cls.tatkalCharge : 0);
              return (
                <button
                  key={cls.code}
                  type="button"
                  onClick={() => {
                    if (cls.code !== classConfig.code) {
                      onChangeClass(cls.code);
                    }
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-num text-xs font-extrabold">
                      {cls.code}
                    </span>
                    <span
                      className={`font-mono-num text-xs font-bold ${
                        active ? 'text-indigo-100' : 'text-slate-500'
                      }`}
                    >
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* BookMyShow-style "How many seats?" + Preference Filter + Auto-Pick */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-600">
                Seats for Auto-Pick:
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTargetSeatCount(n)}
                    className={`h-7 w-7 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      targetSeatCount === n
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleAutoPick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5 text-amber-700" />
              Auto-Pick {targetSeatCount} Together
            </button>

            <button
              type="button"
              onClick={() => setPrioritizeLower((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                prioritizeLower
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
              }`}
              title="Prioritize Lower Berth / Side Lower / Window seats during Auto-Pick"
            >
              <span>Senior / Family Lower Berth</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1">
              Highlight Preference:
            </span>
            {(
              [
                { id: 'ALL', label: 'None' },
                { id: 'LOWER', label: 'Lower / Window' },
                { id: 'WINDOW_SIDE', label: 'All Window / Side' },
                ...(!['CC', 'EC', 'EA', 'EV', '2S', '1A', 'FC'].includes(
                  classConfig.code
                )
                  ? [{ id: 'SIDE_LOWER', label: 'Side Lower (SL)' }]
                  : []),
              ] as { id: PreferenceFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPrefFilter(opt.id)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  prefFilter === opt.id
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {limitAlert && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-amber-700 shrink-0" />
            <span>{limitAlert}</span>
          </div>
          <button
            type="button"
            onClick={() => setLimitAlert(null)}
            className="text-amber-700 hover:text-amber-950 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main 2-Column Layout: Left = Coach Selector + Visual Map, Right = Sticky Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Train Rake / Coach Position Order */}
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Train Rake Position (Engine → Rear)
              </span>
              <span className="text-[11px] font-semibold text-indigo-600">
                Active: {activeCoach?.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {rakeFormation.map((unit, idx) => {
                const isSelectedCoach = unit.label === activeCoach?.name;
                const isSameClass =
                  unit.kind === 'coach' && unit.classCode === classConfig.code;

                if (unit.kind !== 'coach') {
                  return (
                    <span
                      key={`${unit.label}-${idx}`}
                      className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-extrabold tracking-wider ${
                        unit.kind === 'engine'
                          ? 'bg-slate-900 text-amber-300'
                          : unit.kind === 'pantry'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {unit.label}
                    </span>
                  );
                }

                return (
                  <button
                    key={`${unit.label}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (unit.classCode && unit.classCode !== classConfig.code) {
                        onChangeClass(unit.classCode);
                      }
                      setActiveCoachName(unit.label);
                    }}
                    className={`font-mono-num shrink-0 rounded-md border px-2 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                      isSelectedCoach
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                        : isSameClass
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:border-indigo-400'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                    title={
                      unit.classCode
                        ? `${CLASS_META[unit.classCode].name} (${unit.label})`
                        : unit.label
                    }
                  >
                    {unit.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Showtime-style Coach Strip */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  1. Select Coach ({CLASS_META[classConfig.code].name})
                </h2>
                <p className="text-[11px] text-slate-500">
                  {CLASS_META[classConfig.code].shortDesc} · Switch coaches anytime
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {coaches.length} Coaches
              </span>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {coaches.map((coach) => {
                const isActive = activeCoach?.name === coach.name;
                const pickedInCoach = selectedSeats.filter(
                  (s) => s.coachName === coach.name
                ).length;

                return (
                  <button
                    key={coach.name}
                    type="button"
                    onClick={() => setActiveCoachName(coach.name)}
                    className={`relative shrink-0 rounded-xl border px-3.5 py-2 text-left transition-all cursor-pointer min-w-[104px] ${
                      isActive
                        ? 'border-indigo-600 bg-indigo-50/90 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-white'
                    }`}
                  >
                    {pickedInCoach > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white shadow">
                        {pickedInCoach}
                      </span>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-sm font-extrabold text-slate-900">
                        {coach.name}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          coach.availableCount > 20
                            ? 'text-emerald-700'
                            : coach.availableCount > 0
                              ? 'text-amber-700'
                              : 'text-rose-600'
                        }`}
                      >
                        {coach.availableCount} avl
                      </span>
                    </div>
                    <p className="text-[10px] font-medium text-slate-500 mt-0.5">
                      {coach.windowOrLowerCount} LB/Win
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Legend + Hover Inspector */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border-2 border-emerald-400 bg-white inline-block" />
                <span className="font-semibold text-slate-700">Available</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border-2 border-indigo-700 bg-indigo-600 inline-block" />
                <span className="font-semibold text-slate-700">Selected</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border-2 border-slate-200 bg-slate-100 inline-block" />
                <span className="font-semibold text-slate-500">Booked</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border-2 border-rose-300 bg-rose-50 inline-block" />
                <span className="font-semibold text-rose-800">Ladies/Priority</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-500 inline-block" />
                <span className="font-semibold text-slate-600">Window</span>
              </div>
            </div>

            <div className="text-[11px] font-semibold text-indigo-700 min-h-4">
              {hoveredSeat ? (
                <span>
                  Coach {hoveredSeat.coachName} · Seat {hoveredSeat.seatNumber} ·{' '}
                  {hoveredSeat.berthFullName}
                  {hoveredSeat.isWindow ? ' (Window)' : ''}
                </span>
              ) : (
                <span className="text-slate-400">
                  Hover or tap any seat to inspect &amp; select
                </span>
              )}
            </div>
          </div>

          {/* Interactive Coach Floorplan */}
          {activeCoach && (
            <div className="rounded-3xl border-2 border-slate-300 bg-gradient-to-b from-slate-100 via-white to-slate-100 p-4 sm:p-6 shadow-inner">
              {/* Front Nose / Engine Direction */}
              <div className="mb-4 flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-2.5 text-white">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    FRONT
                  </span>
                  <span>▲ Engine Direction</span>
                </div>
                <span className="font-mono-num text-xs font-bold text-indigo-300">
                  Coach {activeCoach.name} · {classConfig.code}
                </span>
                <div className="flex items-center gap-2 text-[11px] text-slate-300">
                  <DoorOpen className="h-3.5 w-3.5" />
                  <span>WC / Entry</span>
                </div>
              </div>

              {/* Seat Map Grid by Layout Type */}
              <div className="space-y-3">
                {/* BAY-8 (3A, 3E, SL) & BAY-6 (2A) */}
                {(activeCoach.layoutType === 'bay-8' ||
                  activeCoach.layoutType === 'bay-6') &&
                  baysOrRows.map(([bayNum, baySeats]) => {
                    const mainLeft = baySeats.filter(
                      (s) => s.side === 'main-left'
                    );
                    const mainRight = baySeats.filter(
                      (s) => s.side === 'main-right'
                    );
                    const sideSeats = baySeats.filter((s) => s.side === 'side');

                    return (
                      <div
                        key={bayNum}
                        className="relative flex items-stretch gap-2 sm:gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-2.5 sm:p-3.5"
                      >
                        {/* Left Window Strip */}
                        <div
                          title="Window Side"
                          className="hidden sm:flex w-1.5 rounded-full bg-sky-300/80 self-stretch"
                        />

                        {/* Main Compartment (Facing Rows) */}
                        <div className="flex-1 flex flex-col justify-between gap-2">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span>Bay {bayNum}</span>
                            <span>Main Compartment</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {mainLeft.map((s) => renderSeatButton(s))}
                          </div>
                          <div className="my-0.5 flex items-center gap-2">
                            <div className="h-px flex-1 border-t border-dashed border-slate-300" />
                            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                              Facing Bay
                            </span>
                            <div className="h-px flex-1 border-t border-dashed border-slate-300" />
                          </div>
                          <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {mainRight.map((s) => renderSeatButton(s))}
                          </div>
                        </div>

                        {/* Central Walkway / Aisle */}
                        <div className="flex flex-col items-center justify-center px-1 sm:px-2 border-x border-dashed border-slate-300/90">
                          <span className="[writing-mode:vertical-rl] rotate-180 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                            Aisle
                          </span>
                        </div>

                        {/* Side Berths */}
                        <div className="flex flex-col justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center">
                            Side
                          </span>
                          {sideSeats.map((s) => renderSeatButton(s))}
                        </div>

                        {/* Right Window Strip */}
                        <div
                          title="Side Window"
                          className="hidden sm:flex w-1.5 rounded-full bg-sky-300/80 self-stretch"
                        />
                      </div>
                    );
                  })}

                {/* FIRST AC (1A) CABINS & COUPES */}
                {activeCoach.layoutType === 'first-ac' &&
                  baysOrRows.map(([bayNum, compSeats]) => {
                    const compLabel =
                      compSeats[0]?.compartmentLabel ?? `Cabin ${bayNum}`;
                    const isCoupe = compLabel.startsWith('Coupe');
                    const left = compSeats.filter((s) => s.side === 'main-left');
                    const right = compSeats.filter(
                      (s) => s.side === 'main-right'
                    );

                    return (
                      <div
                        key={bayNum}
                        className="flex items-stretch gap-3 rounded-2xl border border-amber-200 bg-amber-50/30 p-3 sm:p-4"
                      >
                        <div className="hidden sm:flex w-1.5 rounded-full bg-sky-300/80 self-stretch" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                              <Lock className="h-3 w-3" />
                              {compLabel} ({isCoupe ? '2 Berths' : '4 Berths'})
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              Lockable Private Suite
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex gap-2">
                              {left.map((s) => renderSeatButton(s))}
                            </div>
                            <span className="text-xs font-bold text-slate-400">
                              ↔
                            </span>
                            <div className="flex gap-2">
                              {right.map((s) => renderSeatButton(s))}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-center justify-center px-2 border-l border-dashed border-amber-300 text-slate-400">
                          <DoorOpen className="h-4 w-4 mb-1" />
                          <span className="text-[9px] font-bold uppercase tracking-wider">
                            Corridor
                          </span>
                        </div>
                      </div>
                    );
                  })}

                {/* CHAIR CAR (CC 3+2 & EC 2+2) */}
                {(activeCoach.layoutType === 'chair-3-2' ||
                  activeCoach.layoutType === 'chair-2-2') && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <span>Window · Left Wing</span>
                      <span>Aisle</span>
                      <span>Right Wing · Window</span>
                    </div>
                    {baysOrRows.map(([rowNum, rowSeats]) => {
                      const leftWing = rowSeats.filter(
                        (s) => s.side === 'left-wing'
                      );
                      const rightWing = rowSeats.filter(
                        (s) => s.side === 'right-wing'
                      );
                      return (
                        <div
                          key={rowNum}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-2.5 py-2 sm:px-4"
                        >
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <div className="hidden sm:block h-10 w-1.5 rounded-full bg-sky-300/80" />
                            <span className="font-mono-num w-7 text-[11px] font-bold text-slate-400">
                              R{rowNum}
                            </span>
                            <div className="flex gap-1.5 sm:gap-2">
                              {leftWing.map((s) => renderSeatButton(s, true))}
                            </div>
                          </div>

                          <div className="flex-1 flex justify-center">
                            <div className="h-8 w-px border-l border-dashed border-slate-300" />
                          </div>

                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <div className="flex gap-1.5 sm:gap-2">
                              {rightWing.map((s) => renderSeatButton(s, true))}
                            </div>
                            <div className="hidden sm:block h-10 w-1.5 rounded-full bg-sky-300/80" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Rear Door */}
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-200 px-4 py-2 text-xs font-bold text-slate-600">
                <span>▼ Rear End</span>
                <span className="flex items-center gap-1.5">
                  <DoorOpen className="h-3.5 w-3.5" />
                  Washrooms &amp; Luggage Rack
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Booking Summary Dock */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Selected Seats ({selectedSeats.length}/{MAX_SEATS_PER_PNR})
                </h2>
                <p className="text-xs text-slate-500">
                  {CLASS_META[classConfig.code].name} ({classConfig.code})
                </p>
              </div>
              {selectedSeats.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdateSelectedSeats([])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>

            {selectedSeats.length === 0 ? (
              <div className="py-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Sparkles className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-slate-800">
                  Tap seats on the coach map
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Select up to {MAX_SEATS_PER_PNR} exact seats/berths or click{' '}
                  <strong>Auto-Pick Together</strong> above.
                </p>
              </div>
            ) : (
              <>
                <ul className="my-4 space-y-2 max-h-60 overflow-y-auto pr-1">
                  {selectedSeats.map((s) => (
                    <li
                      key={s.seatId}
                      className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-num rounded-lg bg-indigo-600 px-2 py-1 text-xs font-extrabold text-white">
                          {s.coachName}-{s.seatNumber}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {s.berthFullName} ({s.berthType})
                          </p>
                          <p className="text-[10px] font-medium text-slate-500">
                            {s.isWindow ? 'Window / Side Position' : 'Interior Position'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-xs font-bold text-slate-800">
                          ₹{fare.perSeatBase.toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSelectedSeats(
                              selectedSeats.filter((x) => x.seatId !== s.seatId)
                            )
                          }
                          aria-label={`Remove ${s.seatId}`}
                          className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-rose-600 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      Base Fare ({selectedSeats.length} × ₹
                      {fare.perSeatBase.toLocaleString('en-IN')})
                    </span>
                    <span className="font-mono-num font-semibold text-slate-900">
                      ₹{fare.ticketSubtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>IRCTC Convenience Fee</span>
                    <span className="font-mono-num font-semibold text-slate-900">
                      ₹{fare.convenienceFee.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {fare.gstAmount > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>GST (5% AC)</span>
                      <span className="font-mono-num font-semibold text-slate-900">
                        ₹{fare.gstAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-extrabold text-slate-900">
                    <span>Total Payable</span>
                    <span className="font-mono-num text-base text-indigo-700">
                      ₹{fare.totalPayable.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onProceedToCheckout}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3 text-sm font-extrabold text-white shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-blue-700 cursor-pointer transition-all"
                >
                  <span>
                    Proceed with {selectedSeats.length}{' '}
                    {selectedSeats.length === 1 ? 'Seat' : 'Seats'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
