import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Building2,
  UserPlus,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { CLASS_META, QUOTA_META, getStationInfo } from '../data/stationsAndTrains';
import type {
  Booking,
  PassengerForm,
  QuotaCode,
  SavedTraveler,
  SelectedSeat,
  Train,
  TrainClassCode,
} from '../types/railway';
import {
  formatCurrency,
  formatReadableDate,
  generatePnr,
  getFareBreakdown,
} from '../utils/bookingStorage';

interface CheckoutViewProps {
  train: Train;
  classCode: TrainClassCode;
  date: string;
  quota: QuotaCode;
  selectedSeats: SelectedSeat[];
  savedTravelers?: SavedTraveler[];
  onSaveTraveler?: (traveler: Omit<SavedTraveler, 'id'>) => void;
  onBackToSeats: () => void;
  onConfirmBooking: (booking: Booking) => void;
}

const PAYMENT_OPTIONS = [
  { id: 'UPI (GPay / PhonePe / Paytm)', label: 'UPI / QR Instant Pay', icon: Smartphone, badge: 'Zero Fee' },
  { id: 'Credit / Debit Card', label: 'Credit / Debit Card', icon: CreditCard, badge: 'Visa / RuPay' },
  { id: 'NetBanking', label: 'NetBanking', icon: Building2, badge: 'All Banks' },
  { id: 'RailWallet', label: 'IRCTC / RailWallet', icon: Wallet, badge: '1-Click' },
];

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  train,
  classCode,
  date,
  quota,
  selectedSeats,
  savedTravelers = [],
  onSaveTraveler,
  onBackToSeats,
  onConfirmBooking,
}) => {
  const classConfig =
    train.classes.find((c) => c.code === classCode) ?? train.classes[0];

  const [passengers, setPassengers] = useState<PassengerForm[]>(() =>
    selectedSeats.map((s) => ({
      seatId: s.seatId,
      coachName: s.coachName,
      seatNumber: s.seatNumber,
      berthType: s.berthType,
      berthFullName: s.berthFullName,
      name: '',
      age: '',
      gender: 'Male',
      meal: train.pantryAvailable ? 'Veg' : 'No Food',
    }))
  );

  const [boardingCode, setBoardingCode] = useState<string>(train.fromCode);
  const [contactMobile, setContactMobile] = useState('9876543210');
  const [contactEmail, setContactEmail] = useState('traveler@example.com');
  const [insuranceOpted, setInsuranceOpted] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_OPTIONS[0].id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  const boardingOptions =
    train.stops.length > 1 ? train.stops.slice(0, -1) : train.stops;
  const selectedBoardingStop =
    boardingOptions.find((s) => s.code === boardingCode) ?? boardingOptions[0];

  const fare = getFareBreakdown(
    classConfig,
    quota,
    selectedSeats.length,
    insuranceOpted
  );

  const updatePassenger = (
    idx: number,
    patch: Partial<PassengerForm>
  ) => {
    setPassengers((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, ...patch } : p))
    );
  };

  const handleAutofillDemo = () => {
    const sampleNames = [
      { name: 'Rohan Verma', age: '28', gender: 'Male' as const },
      { name: 'Ananya Verma', age: '26', gender: 'Female' as const },
      { name: 'Kabir Mehta', age: '34', gender: 'Male' as const },
      { name: 'Priya Nair', age: '31', gender: 'Female' as const },
      { name: 'Vikram Singh', age: '45', gender: 'Male' as const },
      { name: 'Sneha Joshi', age: '24', gender: 'Female' as const },
    ];
    setPassengers((prev) =>
      prev.map((p, i) => ({
        ...p,
        name: p.name.trim() || sampleNames[i % sampleNames.length].name,
        age: p.age.trim() || sampleNames[i % sampleNames.length].age,
        gender: sampleNames[i % sampleNames.length].gender,
      }))
    );
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (p.name.trim().length < 2) {
        setErrorMsg(`Please enter a valid full name for Passenger ${i + 1} (${p.coachName}-${p.seatNumber}).`);
        return;
      }
      const ageNum = Number(p.age);
      if (!p.age || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
        setErrorMsg(`Please enter a valid age (1–120) for Passenger ${i + 1}.`);
        return;
      }
    }

    if (!/^\d{10}$/.test(contactMobile.trim())) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!contactEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address for the E-Ticket.');
      return;
    }

    setIsPaying(true);

    setTimeout(() => {
      const fromStation = getStationInfo(train.fromCode);
      const toStation = getStationInfo(train.toCode);
      const boardingStation =
        boardingCode && boardingCode !== train.fromCode
          ? getStationInfo(boardingCode)
          : undefined;

      const booking: Booking = {
        pnr: generatePnr(),
        bookedAt: new Date().toISOString(),
        journeyDate: date,
        trainNumber: train.number,
        trainName: train.name,
        trainType: train.type,
        fromStation,
        toStation,
        boardingStation,
        departureTime:
          selectedBoardingStop?.departure &&
          selectedBoardingStop.departure !== 'Dest'
            ? selectedBoardingStop.departure
            : train.departureTime,
        arrivalTime: train.arrivalTime,
        duration: train.duration,
        classCode: classConfig.code,
        quota,
        passengers: passengers.map((p) => ({
          ...p,
          name: p.name.trim(),
          bookingStatus: 'CNF',
        })),
        contactMobile: contactMobile.trim(),
        contactEmail: contactEmail.trim(),
        insuranceOpted,
        farePerSeat: fare.perSeatBase,
        convenienceFee: fare.convenienceFee,
        gstAmount: fare.gstAmount,
        totalPaid: fare.totalPayable,
        paymentMethod,
        status: 'CONFIRMED',
      };

      setIsPaying(false);
      onConfirmBooking(booking);
    }, 600);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToSeats}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Passenger Details &amp; Payment
            </h1>
            <p className="text-xs text-slate-500">
              Your chosen seats are held while you complete passenger details
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAutofillDemo}
          className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
        >
          Auto-fill Sample Passengers
        </button>
      </div>

      {errorMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-8 space-y-5">
          {/* Boarding Point Selector */}
          {boardingOptions.length > 1 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <label
                    htmlFor="boarding-station-select"
                    className="block text-xs font-extrabold text-slate-900"
                  >
                    Boarding Station
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Default is {train.fromCode}, or board at any intermediate halt
                  </p>
                </div>
              </div>
              <select
                id="boarding-station-select"
                value={boardingCode}
                onChange={(e) => setBoardingCode(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none cursor-pointer"
              >
                {boardingOptions.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.code} · {st.name} (Dep {st.departure})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Passenger Cards */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                Passenger Details ({passengers.length})
              </h2>
              {savedTravelers.length > 0 && (
                <span className="text-[11px] font-semibold text-slate-500">
                  Click a saved traveler below to fill Passenger 1..{passengers.length}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {passengers.map((pax, idx) => (
                <div
                  key={pax.seatId}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Passenger {idx + 1}
                      </span>
                      {onSaveTraveler && pax.name.trim().length >= 2 && pax.age && (
                        <button
                          type="button"
                          onClick={() =>
                            onSaveTraveler({
                              name: pax.name.trim(),
                              age: pax.age,
                              gender: pax.gender,
                              meal: pax.meal,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                        >
                          <UserPlus className="h-3 w-3" />
                          Save Profile
                        </button>
                      )}
                    </div>
                    <span className="font-mono-num inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">
                      Confirmed Seat: {pax.coachName}-{pax.seatNumber} ({pax.berthFullName})
                    </span>
                  </div>

                  {savedTravelers.length > 0 && (
                    <div className="mb-3 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Saved:
                      </span>
                      {savedTravelers.map((t) => (
                        <button
                          key={`${pax.seatId}-${t.id}`}
                          type="button"
                          onClick={() =>
                            updatePassenger(idx, {
                              name: t.name,
                              age: t.age,
                              gender: t.gender,
                              meal: t.meal,
                            })
                          }
                          className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                        >
                          {t.name} ({t.age}, {t.gender[0]})
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Full Name (as per ID)
                      </label>
                      <input
                        type="text"
                        required
                        value={pax.name}
                        onChange={(e) =>
                          updatePassenger(idx, { name: e.target.value })
                        }
                        placeholder="e.g. Rohan Verma"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Age
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        required
                        value={pax.age}
                        onChange={(e) =>
                          updatePassenger(idx, { age: e.target.value })
                        }
                        placeholder="28"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Gender
                      </label>
                      <select
                        value={pax.gender}
                        onChange={(e) =>
                          updatePassenger(idx, {
                            gender: e.target.value as PassengerForm['gender'],
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Meal Preference
                      </label>
                      <select
                        value={pax.meal}
                        onChange={(e) =>
                          updatePassenger(idx, {
                            meal: e.target.value as PassengerForm['meal'],
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="Veg">Veg Meal</option>
                        <option value="Non-Veg">Non-Veg Meal</option>
                        <option value="Jain">Jain Meal</option>
                        <option value="No Food">No Food</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Contact & Insurance */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">
              Contact Details &amp; Travel Insurance
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Mobile Number (Ticket SMS &amp; WhatsApp)
                </label>
                <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 focus-within:border-indigo-500 focus-within:bg-white">
                  <Phone className="h-4 w-4 text-slate-400 mr-2" />
                  <span className="text-sm font-bold text-slate-500 mr-1.5">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={contactMobile}
                    onChange={(e) => setContactMobile(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Email Address (E-Ticket PDF)
                </label>
                <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 focus-within:border-indigo-500 focus-within:bg-white">
                  <Mail className="h-4 w-4 text-slate-400 mr-2" />
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={insuranceOpted}
                onChange={(e) => setInsuranceOpted(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
              />
              <div className="text-xs">
                <p className="font-bold text-emerald-950 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Opt for IRCTC Travel Insurance (₹0.45 / passenger)
                </p>
                <p className="text-emerald-800 mt-0.5">
                  Covers trip protection &amp; emergency assistance up to ₹10,00,000.
                </p>
              </div>
            </label>
          </div>

          {/* Payment Method */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              Select Payment Mode
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`h-5 w-5 ${
                          active ? 'text-indigo-600' : 'text-slate-500'
                        }`}
                      />
                      <span className="text-sm font-bold text-slate-900">
                        {opt.label}
                      </span>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {opt.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sticky Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-num rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                  {train.number}
                </span>
                <span className="text-xs font-bold text-indigo-700">
                  {CLASS_META[classConfig.code].name} ({classConfig.code})
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 mt-1.5">
                {train.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {train.fromCode} ({train.departureTime}) → {train.toCode} (
                {train.arrivalTime})
              </p>
              <p className="text-xs font-semibold text-slate-700 mt-1">
                {formatReadableDate(date)} · {QUOTA_META[quota].label}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Your Reserved Berths / Seats
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedSeats.map((s) => (
                  <span
                    key={s.seatId}
                    className="font-mono-num rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-xs font-bold text-indigo-800"
                  >
                    {s.coachName}-{s.seatNumber} ({s.berthType})
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Ticket Fare ({selectedSeats.length} pax)</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  ₹{fare.ticketSubtotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Convenience Fee</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  ₹{fare.convenienceFee.toLocaleString('en-IN')}
                </span>
              </div>
              {fare.gstAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST (5%)</span>
                  <span className="font-mono-num font-semibold text-slate-900">
                    ₹{fare.gstAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              {fare.insuranceFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Travel Insurance</span>
                  <span className="font-mono-num font-semibold text-slate-900">
                    ₹{fare.insuranceFee.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-extrabold text-slate-900">
                <span>Grand Total</span>
                <span className="font-mono-num text-lg text-indigo-700">
                  ₹{formatCurrency(fare.totalPayable)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPaying}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-70 cursor-pointer transition-all"
            >
              {isPaying ? (
                <span>Confirming Seats &amp; Issuing PNR...</span>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>
                    Pay ₹{formatCurrency(fare.totalPayable)} &amp; Book
                  </span>
                  <CheckCircle2 className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
};
