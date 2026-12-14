import { CLASS_META } from '../data/stationsAndTrains';
import type {
  BerthType,
  Booking,
  Coach,
  CoachLayoutType,
  QuotaCode,
  Seat,
  SeatStatus,
  TrainClassCode,
} from '../types/railway';

const BERTH_NAMES: Record<BerthType, string> = {
  LB: 'Lower Berth',
  MB: 'Middle Berth',
  UB: 'Upper Berth',
  SL: 'Side Lower',
  SU: 'Side Upper',
  W: 'Window Seat',
  M: 'Middle Seat',
  A: 'Aisle Seat',
};

function deterministicNoise(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h) % 1000) / 1000;
}

export function getLayoutTypeForClass(classCode: TrainClassCode): CoachLayoutType {
  switch (classCode) {
    case '1A':
    case 'FC':
      return 'first-ac';
    case '2A':
      return 'bay-6';
    case 'CC':
    case '2S':
      return 'chair-3-2';
    case 'EC':
    case 'EA':
    case 'EV':
      return 'chair-2-2';
    case '3A':
    case '3E':
    case 'SL':
    default:
      return 'bay-8';
  }
}

export function generateCoachesForTrainClass(params: {
  trainNumber: string;
  date: string;
  classCode: TrainClassCode;
  coachesCount: number;
  quota: QuotaCode;
  existingBookings: Booking[];
}): Coach[] {
  const { trainNumber, date, classCode, coachesCount, quota, existingBookings } = params;
  const prefix = CLASS_META[classCode].coachPrefix;
  const layoutType = getLayoutTypeForClass(classCode);

  // Collect seats already confirmed by the user in localStorage for this train/date/class
  const userBookedSeatIds = new Set<string>();
  for (const booking of existingBookings) {
    if (
      booking.status !== 'CANCELLED' &&
      booking.trainNumber === trainNumber &&
      booking.journeyDate === date &&
      booking.classCode === classCode
    ) {
      for (const pax of booking.passengers) {
        if (pax.bookingStatus === 'CNF') {
          userBookedSeatIds.add(`${pax.coachName}-${pax.seatNumber}`);
        }
      }
    }
  }

  const coaches: Coach[] = [];

  for (let c = 1; c <= coachesCount; c++) {
    const coachName = `${prefix}${c}`;
    const seats: Seat[] = [];

    // Occupancy ratio varies slightly per coach and quota for realism
    const baseOccupancy =
      quota === 'TQ' ? 0.58 : quota === 'LD' ? 0.35 : 0.42 + ((c % 3) * 0.08);

    const pushSeat = (
      seatNumber: number,
      berthType: BerthType,
      bayOrRow: number,
      side: Seat['side'],
      isWindow: boolean,
      compartmentLabel?: string
    ) => {
      const seatId = `${coachName}-${seatNumber}`;
      let status: SeatStatus = 'available';

      if (userBookedSeatIds.has(seatId)) {
        status = 'booked';
      } else {
        const r = deterministicNoise(`${trainNumber}|${date}|${classCode}|${quota}|${seatId}`);
        if (r < baseOccupancy) {
          status = 'booked';
        } else if (
          quota === 'LD' ||
          (r > 0.91 && (berthType === 'LB' || berthType === 'W'))
        ) {
          // Highlight a few dedicated Ladies / Priority seats like BookMyShow special tags
          if (quota === 'LD' && r < 0.7) {
            status = 'ladies';
          }
        }
      }

      seats.push({
        id: seatId,
        coachName,
        seatNumber,
        berthType,
        berthFullName: BERTH_NAMES[berthType],
        bayOrRow,
        compartmentLabel,
        side,
        isWindow,
        status,
      });
    };

    if (layoutType === 'bay-8') {
      const totalBays = classCode === '3E' ? 10 : 9;
      for (let bay = 1; bay <= totalBays; bay++) {
        const start = (bay - 1) * 8;
        pushSeat(start + 1, 'LB', bay, 'main-left', true);
        pushSeat(start + 2, 'MB', bay, 'main-left', false);
        pushSeat(start + 3, 'UB', bay, 'main-left', false);
        pushSeat(start + 4, 'LB', bay, 'main-right', true);
        pushSeat(start + 5, 'MB', bay, 'main-right', false);
        pushSeat(start + 6, 'UB', bay, 'main-right', false);
        pushSeat(start + 7, 'SL', bay, 'side', true);
        pushSeat(start + 8, 'SU', bay, 'side', true);
      }
    } else if (layoutType === 'bay-6') {
      const totalBays = 8;
      for (let bay = 1; bay <= totalBays; bay++) {
        const start = (bay - 1) * 6;
        pushSeat(start + 1, 'LB', bay, 'main-left', true);
        pushSeat(start + 2, 'UB', bay, 'main-left', false);
        pushSeat(start + 3, 'LB', bay, 'main-right', true);
        pushSeat(start + 4, 'UB', bay, 'main-right', false);
        pushSeat(start + 5, 'SL', bay, 'side', true);
        pushSeat(start + 6, 'SU', bay, 'side', true);
      }
    } else if (layoutType === 'first-ac') {
      // Alternating 4-berth Cabins and 2-berth Coupes (24 seats total)
      const compartments = [
        { label: 'Cabin A', size: 4 },
        { label: 'Coupe B', size: 2 },
        { label: 'Cabin C', size: 4 },
        { label: 'Coupe D', size: 2 },
        { label: 'Cabin E', size: 4 },
        { label: 'Coupe F', size: 2 },
        { label: 'Cabin G', size: 4 },
        { label: 'Coupe H', size: 2 },
      ];
      let seatNum = 1;
      compartments.forEach((comp, idx) => {
        const bay = idx + 1;
        if (comp.size === 4) {
          pushSeat(seatNum++, 'LB', bay, 'main-left', true, comp.label);
          pushSeat(seatNum++, 'UB', bay, 'main-left', false, comp.label);
          pushSeat(seatNum++, 'LB', bay, 'main-right', true, comp.label);
          pushSeat(seatNum++, 'UB', bay, 'main-right', false, comp.label);
        } else {
          pushSeat(seatNum++, 'LB', bay, 'main-left', true, comp.label);
          pushSeat(seatNum++, 'UB', bay, 'main-right', false, comp.label);
        }
      });
    } else if (layoutType === 'chair-3-2') {
      const rows = 15;
      for (let row = 1; row <= rows; row++) {
        const start = (row - 1) * 5;
        pushSeat(start + 1, 'W', row, 'left-wing', true);
        pushSeat(start + 2, 'M', row, 'left-wing', false);
        pushSeat(start + 3, 'A', row, 'left-wing', false);
        pushSeat(start + 4, 'A', row, 'right-wing', false);
        pushSeat(start + 5, 'W', row, 'right-wing', true);
      }
    } else if (layoutType === 'chair-2-2') {
      const rows = 13;
      for (let row = 1; row <= rows; row++) {
        const start = (row - 1) * 4;
        pushSeat(start + 1, 'W', row, 'left-wing', true);
        pushSeat(start + 2, 'A', row, 'left-wing', false);
        pushSeat(start + 3, 'A', row, 'right-wing', false);
        pushSeat(start + 4, 'W', row, 'right-wing', true);
      }
    }

    const availableCount = seats.filter((s) => s.status !== 'booked').length;
    const windowOrLowerCount = seats.filter(
      (s) =>
        s.status !== 'booked' &&
        (s.berthType === 'LB' || s.berthType === 'SL' || s.berthType === 'W')
    ).length;

    coaches.push({
      name: coachName,
      classCode,
      layoutType,
      seats,
      availableCount,
      windowOrLowerCount,
    });
  }

  return coaches;
}
