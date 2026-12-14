import React from 'react';
import {
  TrainFront,
  TicketCheck,
  Search,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';

export type ActiveTab = 'book' | 'pnr' | 'bookings';
export type BookingStep = 'search' | 'seats' | 'checkout' | 'ticket';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  bookingStep: BookingStep;
  bookingsCount: number;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onResetSearch: () => void;
}

const STEP_LABELS: { key: BookingStep; label: string; num: number }[] = [
  { key: 'search', label: 'Search Trains', num: 1 },
  { key: 'seats', label: 'Pick Exact Seats', num: 2 },
  { key: 'checkout', label: 'Passengers & Pay', num: 3 },
  { key: 'ticket', label: 'E-Ticket', num: 4 },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  bookingStep,
  bookingsCount,
  theme = 'light',
  onToggleTheme,
  onResetSearch,
}) => {
  const currentStepIdx = STEP_LABELS.findIndex((s) => s.key === bookingStep);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => {
            onTabChange('book');
            onResetSearch();
          }}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white shadow-sm group-hover:shadow-md transition-shadow">
            <TrainFront className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Rail<span className="text-indigo-600">Seat</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 border border-amber-200/70">
                <Sparkles className="h-2.5 w-2.5" />
                Live Seat Map
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">
              All-India trains · Interactive coach &amp; berth picker
            </p>
          </div>
        </button>

        {/* Booking Stepper on desktop */}
        {activeTab === 'book' && bookingStep !== 'search' && (
          <nav
            aria-label="Booking progress"
            className="hidden lg:flex items-center gap-2 rounded-full bg-slate-100/90 px-3 py-1.5 border border-slate-200/80"
          >
            {STEP_LABELS.map((step, idx) => {
              const isDone = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <React.Fragment key={step.key}>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                        isCurrent
                          ? 'bg-indigo-600 text-white'
                          : isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {isDone ? '✓' : step.num}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isCurrent
                          ? 'text-indigo-700'
                          : isDone
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < STEP_LABELS.length - 1 && (
                    <span className="text-slate-300 text-xs">/</span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        )}

        {/* Nav tabs */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onTabChange('book')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'book'
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Search className="h-4 w-4" />
            <span>Book Trains</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('pnr')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'pnr'
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <TicketCheck className="h-4 w-4" />
            <span className="hidden xs:inline">PNR Status</span>
            <span className="xs:hidden">PNR</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('bookings')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>My Bookings</span>
            {bookingsCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white">
                {bookingsCount}
              </span>
            )}
          </button>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
