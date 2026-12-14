export type TrainClassCode =
  | '1A'
  | '2A'
  | '3A'
  | '3E'
  | 'SL'
  | 'CC'
  | 'EC'
  | 'EA'
  | 'EV'
  | 'FC'
  | '2S';

export type QuotaCode = 'GN' | 'TQ' | 'LD' | 'SS';

export type BerthType =
  | 'LB'
  | 'MB'
  | 'UB'
  | 'SL'
  | 'SU'
  | 'W'
  | 'M'
  | 'A';

export type SeatStatus = 'available' | 'booked' | 'ladies';

export type CoachLayoutType =
  | 'bay-8'
  | 'bay-6'
  | 'first-ac'
  | 'chair-3-2'
  | 'chair-2-2';

export interface Station {
  code: string;
  name: string;
  city: string;
  state: string;
  zone: string;
}

export interface TrainStop {
  code: string;
  name: string;
  arrival: string;
  departure: string;
  day: number;
  halt: string;
}

export interface TrainClassConfig {
  code: TrainClassCode;
  label: string;
  baseFare: number;
  tatkalCharge: number;
  coachesCount: number;
  fareBreakdown?: {
    ticketBase: number;
    reservationFee: number;
    superfastSurcharge: number;
  };
}

export interface ConnectingRoute {
  id: string;
  leg1: Train;
  leg2: Train;
  viaCode: string;
  layoverMinutes: number;
  totalDurationMinutes: number;
  totalDistanceKm: number;
}

export interface TrainLookupSummary {
  number: string;
  name: string;
  type: TrainType;
  originCode: string;
  destinationCode: string;
  stopsCount: number;
  distanceKm: number;
  classes: TrainClassCode[];
  runningDays: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
}

export interface SavedTraveler {
  id: string;
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  meal: 'Veg' | 'Non-Veg' | 'Jain' | 'No Food';
}

export interface RecentSearch {
  fromCode: string;
  toCode: string;
}

export type TrainType =
  | 'Vande Bharat'
  | 'Rajdhani'
  | 'Shatabdi'
  | 'Duronto'
  | 'Jan Shatabdi'
  | 'Amrit Bharat'
  | 'Namo Bharat'
  | 'Garib Rath'
  | 'Humsafar'
  | 'Suvidha'
  | 'Superfast'
  | 'Mail Express'
  | 'Passenger / Local';

export interface Train {
  number: string;
  name: string;
  type: TrainType;
  fromCode: string;
  toCode: string;
  originCode?: string;
  destinationCode?: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  durationMinutes: number;
  dayOffset: number;
  distanceKm: number;
  runningDays: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  stops: TrainStop[];
  classes: TrainClassConfig[];
  pantryAvailable: boolean;
  rating: number;
}

export interface Seat {
  id: string; // e.g., "B1-17"
  coachName: string;
  seatNumber: number;
  berthType: BerthType;
  berthFullName: string;
  bayOrRow: number;
  compartmentLabel?: string; // e.g. "Cabin A", "Coupe B" for 1A
  side: 'main-left' | 'main-right' | 'side' | 'left-wing' | 'right-wing';
  isWindow: boolean;
  status: SeatStatus;
}

export interface Coach {
  name: string;
  classCode: TrainClassCode;
  layoutType: CoachLayoutType;
  seats: Seat[];
  availableCount: number;
  windowOrLowerCount: number;
}

export interface SelectedSeat {
  seatId: string;
  coachName: string;
  classCode: TrainClassCode;
  seatNumber: number;
  berthType: BerthType;
  berthFullName: string;
  isWindow: boolean;
}

export interface PassengerForm {
  seatId: string;
  coachName: string;
  seatNumber: number;
  berthType: BerthType;
  berthFullName: string;
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  meal: 'Veg' | 'Non-Veg' | 'Jain' | 'No Food';
}

export interface BookedPassenger extends PassengerForm {
  bookingStatus: 'CNF' | 'CAN';
}

export interface Booking {
  pnr: string;
  bookedAt: string;
  journeyDate: string;
  trainNumber: string;
  trainName: string;
  trainType: TrainType;
  fromStation: Station;
  toStation: Station;
  boardingStation?: Station;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  classCode: TrainClassCode;
  quota: QuotaCode;
  passengers: BookedPassenger[];
  contactMobile: string;
  contactEmail: string;
  insuranceOpted: boolean;
  farePerSeat: number;
  convenienceFee: number;
  gstAmount: number;
  totalPaid: number;
  paymentMethod: string;
  status: 'CONFIRMED' | 'PARTIAL_CANCELLED' | 'CANCELLED';
}

export interface SearchQuery {
  fromCode: string;
  toCode: string;
  date: string;
  quota: QuotaCode;
  classFilter: TrainClassCode | 'ALL';
}
