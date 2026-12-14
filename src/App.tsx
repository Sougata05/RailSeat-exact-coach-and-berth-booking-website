import { useEffect, useMemo, useState } from 'react';
import { Navbar, type ActiveTab, type BookingStep } from './components/Navbar';
import { SearchBar } from './components/SearchBar';
import { TrainResults } from './components/TrainResults';
import { SeatSelectionView } from './components/SeatSelectionView';
import { CheckoutView } from './components/CheckoutView';
import {
  MyBookingsView,
  PnrLookupView,
  TicketView,
} from './components/TicketAndPnrViews';
import {
  getConnectingTrainsForRoute,
  getDatasetStats,
  getNearbyTerminalExtraCount,
  getTrainsForRoute,
  loadRailwayDataset,
} from './data/stationsAndTrains';
import type {
  Booking,
  RecentSearch,
  SavedTraveler,
  SearchQuery,
  SelectedSeat,
  Train,
  TrainClassCode,
} from './types/railway';
import {
  getDefaultDateOffset,
  loadBookings,
  loadRecentSearches,
  loadSavedTravelers,
  loadThemePreference,
  recordRecentSearch,
  saveBookings,
  saveThemePreference,
  saveTravelersList,
} from './utils/bookingStorage';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('book');
  const [bookingStep, setBookingStep] = useState<BookingStep>('search');

  const [query, setQuery] = useState<SearchQuery>(() => ({
    fromCode: 'NDLS',
    toCode: 'MMCT',
    date: getDefaultDateOffset(1),
    quota: 'GN',
    classFilter: 'ALL',
  }));

  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings());
  const [savedTravelers, setSavedTravelers] = useState<SavedTraveler[]>(() =>
    loadSavedTravelers()
  );
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>(() =>
    loadRecentSearches()
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    loadThemePreference()
  );

  const [selectedTrain, setSelectedTrain] = useState<Train | null>(null);
  const [selectedClassCode, setSelectedClassCode] =
    useState<TrainClassCode>('3A');
  const [selectedSeats, setSelectedSeats] = useState<SelectedSeat[]>([]);
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [includeCityTerminals, setIncludeCityTerminals] =
    useState<boolean>(false);
  const [datasetState, setDatasetState] = useState<{
    loading: boolean;
    error: string | null;
    stationCount: number;
    trainCount: number;
  }>(() => {
    const stats = getDatasetStats();
    return {
      loading: !stats.loaded,
      error: null,
      stationCount: stats.stationCount,
      trainCount: stats.trainCount,
    };
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    loadRailwayDataset()
      .then((stats) => {
        if (!cancelled) {
          setDatasetState({
            loading: false,
            error: null,
            stationCount: stats.stationCount,
            trainCount: stats.trainCount,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDatasetState((prev) => ({
            ...prev,
            loading: false,
            error:
              err instanceof Error
                ? err.message
                : 'Failed to load railway dataset',
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    saveBookings(bookings);
  }, [bookings]);

  useEffect(() => {
    saveTravelersList(savedTravelers);
  }, [savedTravelers]);

  const trains = useMemo(() => {
    if (datasetState.loading) return [];
    return getTrainsForRoute(
      query.fromCode,
      query.toCode,
      includeCityTerminals
    );
  }, [query.fromCode, query.toCode, includeCityTerminals, datasetState.loading]);

  const nearbyExtraCount = useMemo(() => {
    if (datasetState.loading) return 0;
    return getNearbyTerminalExtraCount(query.fromCode, query.toCode);
  }, [query.fromCode, query.toCode, datasetState.loading]);

  const connectingRoutes = useMemo(() => {
    if (datasetState.loading) return [];
    return getConnectingTrainsForRoute(query.fromCode, query.toCode, 6);
  }, [query.fromCode, query.toCode, datasetState.loading]);

  const scrollToTop = () => {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  };

  const handleSearch = (nextQuery: SearchQuery) => {
    setQuery(nextQuery);
    setBookingStep('search');
    setSelectedTrain(null);
    setSelectedSeats([]);
    setRecentSearches(recordRecentSearch(nextQuery.fromCode, nextQuery.toCode));
  };

  const handleChangeDate = (nextDate: string) => {
    setQuery((prev) => ({ ...prev, date: nextDate }));
  };

  const handleSelectTrainClass = (train: Train, classCode: TrainClassCode) => {
    setSelectedTrain(train);
    setSelectedClassCode(classCode);
    setSelectedSeats([]);
    setBookingStep('seats');
    scrollToTop();
  };

  const handleBookTrainSegment = (train: Train, classCode: TrainClassCode) => {
    setQuery((prev) => ({
      ...prev,
      fromCode: train.fromCode,
      toCode: train.toCode,
    }));
    setRecentSearches(recordRecentSearch(train.fromCode, train.toCode));
    handleSelectTrainClass(train, classCode);
  };

  const handleChangeClassInSeatMap = (classCode: TrainClassCode) => {
    setSelectedClassCode(classCode);
    setSelectedSeats([]);
  };

  const handleSaveTraveler = (traveler: Omit<SavedTraveler, 'id'>) => {
    setSavedTravelers((prev) => {
      const exists = prev.some(
        (t) =>
          t.name.toLowerCase() === traveler.name.toLowerCase() &&
          t.age === traveler.age
      );
      if (exists) return prev;
      return [{ id: `tr-${Date.now()}`, ...traveler }, ...prev].slice(0, 8);
    });
  };

  const handleConfirmBooking = (newBooking: Booking) => {
    setBookings((prev) => [newBooking, ...prev]);
    setActiveBooking(newBooking);
    setSelectedSeats([]);
    setBookingStep('ticket');
    scrollToTop();
  };

  const handleCancelBooking = (pnr: string) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.pnr !== pnr) return b;
        const cancelled: Booking = {
          ...b,
          status: 'CANCELLED',
          passengers: b.passengers.map((p) => ({
            ...p,
            bookingStatus: 'CAN',
          })),
        };
        if (activeBooking?.pnr === pnr) {
          setActiveBooking(cancelled);
        }
        return cancelled;
      })
    );
  };

  const handleCancelPassenger = (pnr: string, seatId: string) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.pnr !== pnr) return b;
        const nextPassengers = b.passengers.map((p) =>
          p.seatId === seatId ? { ...p, bookingStatus: 'CAN' as const } : p
        );
        const remainingConfirmed = nextPassengers.filter(
          (p) => p.bookingStatus === 'CNF'
        ).length;
        const nextStatus: Booking['status'] =
          remainingConfirmed === 0
            ? 'CANCELLED'
            : remainingConfirmed < nextPassengers.length
              ? 'PARTIAL_CANCELLED'
              : 'CONFIRMED';
        const updated: Booking = {
          ...b,
          status: nextStatus,
          passengers: nextPassengers,
        };
        if (activeBooking?.pnr === pnr) {
          setActiveBooking(updated);
        }
        return updated;
      })
    );
  };

  const handleResetToSearch = () => {
    setActiveTab('book');
    setBookingStep('search');
    setSelectedTrain(null);
    setSelectedSeats([]);
    scrollToTop();
  };

  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'CONFIRMED' || b.status === 'PARTIAL_CANCELLED'
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          scrollToTop();
        }}
        bookingStep={bookingStep}
        bookingsCount={activeBookingsCount}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
        }
        onResetSearch={handleResetToSearch}
      />

      <main className="flex-1">
        {activeTab === 'book' && (
          <>
            {bookingStep === 'search' && (
              <>
                <SearchBar
                  key={`${query.fromCode}-${query.toCode}-${query.date}-${query.quota}-${query.classFilter}`}
                  query={query}
                  recentSearches={recentSearches}
                  onSearch={handleSearch}
                  onBookTrainSegment={handleBookTrainSegment}
                  datasetStats={datasetState}
                />
                <TrainResults
                  key={`${query.fromCode}-${query.toCode}-${includeCityTerminals}`}
                  query={query}
                  trains={trains}
                  connectingRoutes={connectingRoutes}
                  bookings={bookings}
                  loading={datasetState.loading}
                  datasetError={datasetState.error}
                  includeCityTerminals={includeCityTerminals}
                  nearbyExtraCount={nearbyExtraCount}
                  onToggleCityTerminals={() =>
                    setIncludeCityTerminals((prev) => !prev)
                  }
                  onChangeDate={handleChangeDate}
                  onSelectTrainClass={handleSelectTrainClass}
                />
              </>
            )}

            {bookingStep === 'seats' && selectedTrain && (
              <SeatSelectionView
                train={selectedTrain}
                initialClassCode={selectedClassCode}
                date={query.date}
                quota={query.quota}
                bookings={bookings}
                selectedSeats={selectedSeats}
                onChangeClass={handleChangeClassInSeatMap}
                onUpdateSelectedSeats={setSelectedSeats}
                onBackToTrains={() => {
                  setBookingStep('search');
                  scrollToTop();
                }}
                onProceedToCheckout={() => {
                  setBookingStep('checkout');
                  scrollToTop();
                }}
              />
            )}

            {bookingStep === 'checkout' && selectedTrain && (
              <CheckoutView
                train={selectedTrain}
                classCode={selectedClassCode}
                date={query.date}
                quota={query.quota}
                selectedSeats={selectedSeats}
                savedTravelers={savedTravelers}
                onSaveTraveler={handleSaveTraveler}
                onBackToSeats={() => {
                  setBookingStep('seats');
                  scrollToTop();
                }}
                onConfirmBooking={handleConfirmBooking}
              />
            )}

            {bookingStep === 'ticket' && activeBooking && (
              <TicketView
                booking={activeBooking}
                onCancelBooking={handleCancelBooking}
                onCancelPassenger={handleCancelPassenger}
                onBookAnother={handleResetToSearch}
              />
            )}
          </>
        )}

        {activeTab === 'pnr' && (
          <PnrLookupView
            bookings={bookings}
            onCancelBooking={handleCancelBooking}
            onCancelPassenger={handleCancelPassenger}
            onBookAnother={handleResetToSearch}
          />
        )}

        {activeTab === 'bookings' && (
          <MyBookingsView
            bookings={bookings}
            onViewTicket={(booking) => {
              setActiveBooking(booking);
              setActiveTab('book');
              setBookingStep('ticket');
              scrollToTop();
            }}
            onCancelBooking={handleCancelBooking}
            onBookNew={handleResetToSearch}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 no-print">
        <div className="mx-auto max-w-7xl px-4">
          <p className="font-semibold text-slate-700">
            RailSeat · All-India Train Search with Interactive Coach &amp; Berth
            Selection
          </p>
          <p className="mt-1 text-slate-400">
            Interactive demonstration app — bookings &amp; seat reservations are
            persisted locally in your browser.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
