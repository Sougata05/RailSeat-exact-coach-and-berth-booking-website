import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Printer,
  Search,
  Ticket,
  TrainFront,
  XCircle,
  ArrowRight,
  Calendar,
  MapPin,
} from 'lucide-react';
import { CLASS_META, QUOTA_META } from '../data/stationsAndTrains';
import type { Booking } from '../types/railway';
import { formatCurrency, formatReadableDate } from '../utils/bookingStorage';

interface TicketViewProps {
  booking: Booking;
  onCancelBooking: (pnr: string) => void;
  onCancelPassenger?: (pnr: string, seatId: string) => void;
  onBookAnother: () => void;
}

const TicketQrSvg: React.FC<{ pnr: string }> = ({ pnr }) => {
  // Deterministic decorative QR matrix based on PNR string
  const size = 9;
  const cells: boolean[] = [];
  for (let i = 0; i < size * size; i++) {
    const ch = pnr.charCodeAt(i % pnr.length);
    cells.push(((ch * (i + 7)) % 5) < 2);
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2 inline-block">
      <div
        className="grid gap-0.5"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {cells.map((filled, idx) => (
          <span
            key={idx}
            className={`h-2 w-2 rounded-[1px] ${
              filled ? 'bg-slate-900' : 'bg-slate-100'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export const TicketView: React.FC<TicketViewProps> = ({
  booking,
  onCancelBooking,
  onCancelPassenger,
  onBookAnother,
}) => {
  const [copied, setCopied] = useState(false);
  const isCancelled = booking.status === 'CANCELLED';
  const isPartial = booking.status === 'PARTIAL_CANCELLED';
  const boarding = booking.boardingStation ?? booking.fromStation;

  const handleCopySummary = () => {
    const seatsText = booking.passengers
      .map(
        (p) =>
          `${p.name} (${p.coachName}-${p.seatNumber} ${p.berthType} · ${p.bookingStatus})`
      )
      .join(', ');
    const summary = `RailSeat E-Ticket | PNR: ${booking.pnr} | ${booking.trainNumber} ${booking.trainName} | ${boarding.code} (${booking.departureTime}) -> ${booking.toStation.code} (${booking.arrivalTime}) on ${formatReadableDate(booking.journeyDate)} | Class ${booking.classCode} | ${seatsText}`;
    navigator.clipboard?.writeText(summary).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      {/* Status Banner */}
      <div
        className={`mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 no-print ${
          isCancelled
            ? 'border-rose-200 bg-rose-50 text-rose-900'
            : 'border-emerald-200 bg-emerald-50 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-3">
          {isCancelled ? (
            <XCircle className="h-7 w-7 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="h-7 w-7 text-emerald-600 shrink-0" />
          )}
          <div>
            <h1 className="text-base sm:text-lg font-extrabold">
              {isCancelled
                ? 'Ticket Cancelled — Seats Released'
                : isPartial
                  ? 'Partially Cancelled — Active Seats Confirmed'
                  : 'Booking Confirmed! Your Exact Seats Are Reserved'}
            </h1>
            <p className="text-xs opacity-80">
              PNR: <strong className="font-mono-num">{booking.pnr}</strong> · Sent
              to {booking.contactEmail} &amp; +91 {booking.contactMobile}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print E-Ticket
          </button>
          <button
            type="button"
            onClick={onBookAnother}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Book Another
          </button>
        </div>
      </div>

      {/* Printable Boarding Pass / IRCTC E-Ticket */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-md overflow-hidden">
        {/* Ticket Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-400/30">
              <TrainFront className="h-6 w-6 text-amber-300" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-300">
                Electronic Reservation Slip (ERS)
              </p>
              <h2 className="text-lg font-extrabold">
                {booking.trainNumber} · {booking.trainName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-left sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                PNR Number
              </p>
              <p className="font-mono-num text-xl font-extrabold text-amber-300 tracking-wider">
                {booking.pnr}
              </p>
            </div>
            <TicketQrSvg pnr={booking.pnr} />
          </div>
        </div>

        {/* Route & Journey Summary */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Boarding From
              </p>
              <p className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
                {booking.departureTime}
              </p>
              <p className="text-sm font-bold text-slate-800">
                {boarding.name} ({boarding.code})
              </p>
              {booking.boardingStation &&
                booking.boardingStation.code !== booking.fromStation.code && (
                  <p className="text-[11px] font-semibold text-indigo-700">
                    Booked from {booking.fromStation.code} · Boarding at{' '}
                    {booking.boardingStation.code}
                  </p>
                )}
              <p className="text-xs text-slate-500">
                {formatReadableDate(booking.journeyDate)}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center text-center">
              <span className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-700">
                {CLASS_META[booking.classCode].name} ({booking.classCode})
              </span>
              <p className="text-xs font-semibold text-slate-500 mt-2">
                Duration: {booking.duration} · {QUOTA_META[booking.quota].label}
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Destination
              </p>
              <p className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
                {booking.arrivalTime}
              </p>
              <p className="text-sm font-bold text-slate-800">
                {booking.toStation.name} ({booking.toStation.code})
              </p>
              <p className="text-xs text-slate-500">{booking.trainType}</p>
            </div>
          </div>

          {/* Passenger & Exact Seat Table */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2.5">
              Passenger &amp; Exact Seat Allocation
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Passenger Name</th>
                    <th className="px-4 py-2.5">Age / Gender</th>
                    <th className="px-4 py-2.5">Coach &amp; Seat</th>
                    <th className="px-4 py-2.5">Berth / Position</th>
                    <th className="px-4 py-2.5">Status</th>
                    {!isCancelled && onCancelPassenger && (
                      <th className="px-4 py-2.5 no-print text-right">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {booking.passengers.map((pax, idx) => (
                    <tr key={pax.seatId} className="bg-white">
                      <td className="px-4 py-3 font-mono-num text-xs font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {pax.name}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600">
                        {pax.age} yrs · {pax.gender}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono-num inline-block whitespace-nowrap rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-extrabold text-white">
                          {pax.coachName} / {pax.seatNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-slate-700">
                        {pax.berthFullName} ({pax.berthType})
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            pax.bookingStatus === 'CNF'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {pax.bookingStatus === 'CNF' ? 'CONFIRMED' : 'CANCELLED'}
                        </span>
                      </td>
                      {!isCancelled && onCancelPassenger && (
                        <td className="px-4 py-3 no-print text-right">
                          {pax.bookingStatus === 'CNF' ? (
                            <button
                              type="button"
                              onClick={() => onCancelPassenger(booking.pnr, pax.seatId)}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              Cancel Seat
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-400">
                              Released
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Footer + Cancel */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="text-xs text-slate-500 space-y-0.5">
              <p>
                Payment Method:{' '}
                <strong className="text-slate-800">{booking.paymentMethod}</strong>
              </p>
              <p>
                Total Paid:{' '}
                <strong className="font-mono-num text-slate-900">
                  ₹{formatCurrency(booking.totalPaid)}
                </strong>{' '}
                {booking.insuranceOpted ? '· Travel Insurance Included' : ''}
              </p>
            </div>

            {!isCancelled && (
              <button
                type="button"
                onClick={() => onCancelBooking(booking.pnr)}
                className="no-print inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <XCircle className="h-4 w-4" />
                Cancel Ticket &amp; Release Seats
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface PnrLookupViewProps {
  bookings: Booking[];
  onCancelBooking: (pnr: string) => void;
  onCancelPassenger?: (pnr: string, seatId: string) => void;
  onBookAnother: () => void;
}

export const PnrLookupView: React.FC<PnrLookupViewProps> = ({
  bookings,
  onCancelBooking,
  onCancelPassenger,
  onBookAnother,
}) => {
  const [pnrInput, setPnrInput] = useState(bookings[0]?.pnr ?? '');
  const [searchedPnr, setSearchedPnr] = useState(bookings[0]?.pnr ?? '');

  const found = bookings.find(
    (b) => b.pnr.trim() === searchedPnr.trim()
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-6">
        <h1 className="text-xl font-extrabold text-slate-900">
          PNR Status Enquiry
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Enter your 10-digit PNR number to inspect live coach &amp; berth status
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearchedPnr(pnrInput.trim());
          }}
          className="mt-4 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              maxLength={10}
              value={pnrInput}
              onChange={(e) => setPnrInput(e.target.value)}
              placeholder="Enter 10-digit PNR (e.g. 8429104752)"
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Check Status
          </button>
        </form>

        {bookings.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400">
              Recent PNRs:
            </span>
            {bookings.slice(0, 5).map((b) => (
              <button
                key={b.pnr}
                type="button"
                onClick={() => {
                  setPnrInput(b.pnr);
                  setSearchedPnr(b.pnr);
                }}
                className="font-mono-num rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                {b.pnr}
              </button>
            ))}
          </div>
        )}
      </div>

      {searchedPnr && !found ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">
            No ticket found for PNR{' '}
            <span className="font-mono-num text-indigo-700">{searchedPnr}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Try clicking one of the recent PNR chips above or book a new ticket.
          </p>
        </div>
      ) : (
        found && (
          <TicketView
            booking={found}
            onCancelBooking={onCancelBooking}
            onCancelPassenger={onCancelPassenger}
            onBookAnother={onBookAnother}
          />
        )
      )}
    </div>
  );
};

interface MyBookingsViewProps {
  bookings: Booking[];
  onViewTicket: (booking: Booking) => void;
  onCancelBooking: (pnr: string) => void;
  onBookNew: () => void;
}

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({
  bookings,
  onViewTicket,
  onCancelBooking,
  onBookNew,
}) => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">My Bookings</h1>
          <p className="text-xs text-slate-500">
            All booked journeys and exact reserved seats saved locally
          </p>
        </div>
        <button
          type="button"
          onClick={onBookNew}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
        >
          + Book New Ticket
        </button>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <p className="text-base font-bold text-slate-800">No bookings yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Search for a train and pick your favourite berth or window seat!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const isCancelled = b.status === 'CANCELLED';
            return (
              <div
                key={b.pnr}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                      PNR: {b.pnr}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        isCancelled
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-xs font-bold text-indigo-700">
                      {b.classCode} · {b.passengers.length} Passenger(s)
                    </span>
                  </div>

                  <h2 className="text-base font-extrabold text-slate-900">
                    {b.trainNumber} · {b.trainName}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                      {b.fromStation.city} ({b.fromStation.code}) →{' '}
                      {b.toStation.city} ({b.toStation.code})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatReadableDate(b.journeyDate)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {b.passengers.map((p) => (
                      <span
                        key={p.seatId}
                        className="font-mono-num rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800"
                      >
                        {p.coachName}-{p.seatNumber} ({p.berthType}) · {p.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex sm:flex-row md:flex-col items-end justify-between gap-2 shrink-0">
                  <p className="font-mono-num text-lg font-extrabold text-slate-900">
                    ₹{formatCurrency(b.totalPaid)}
                  </p>
                  <div className="flex items-center gap-2">
                    {!isCancelled && (
                      <button
                        type="button"
                        onClick={() => onCancelBooking(b.pnr)}
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onViewTicket(b)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      <span>View E-Ticket</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
