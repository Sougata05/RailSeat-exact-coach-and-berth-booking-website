# RailSeat — Pick Your Exact Coach & Berth

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5%2F7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Trains](https://img.shields.io/badge/Indian%20Railways-9%2C329%20Trains-indigo?style=flat-square)
![Stations](https://img.shields.io/badge/Stations-10%2C926-emerald?style=flat-square)

**RailSeat** is an interactive All-India railway ticket booking web app built to solve one of the biggest pain points in rail booking: **random berth allotment**. Instead of requesting a berth preference and hoping for the best, travelers can browse real Indian Railways routes, inspect live coach rake formations, and pick their exact coach, bay, and berth or window seat visually.

---

## Project Idea

Traditional train booking platforms allocate seats automatically after payment. **RailSeat** combines:
- **All-India Railway Timetable Search** across **9,329 trains** and **10,926 stations**
- **Interactive Visual Coach & Berth Picker** tailored to every Indian Railways coach layout (`1A` Cabins/Coupes, `2A` 6-Berth Bays, `3A` / `3E` / `SL` 8-Berth Bays, `CC` / `2S` 3+2 Seating, `EC` / `EA` / `EV` 2+2 Executive & Vistadome Seating)

---

## Key Features

### 1. All-India Search & Train Lookup
- **10,926 Stations Autocomplete:** Frequency-ranked search by station code (`NDLS`, `MMCT`, `SBC`, `HWH`), city, station name, or state.
- **9,329 Trains Across 13 Categories:** Includes *Vande Bharat*, *Rajdhani*, *Shatabdi*, *Duronto*, *Jan Shatabdi*, *Amrit Bharat*, *Namo Bharat*, *Garib Rath*, *Humsafar*, *Suvidha*, *Superfast*, *Mail Express*, and *Passenger / Local*.
- **Direct Train # / Name Lookup:** Search any train directly by number or name, inspect its complete timetable, and book any intermediate `Board From → Alight At` segment.
- **Nearby City Terminals Toggle:** Expand exact station searches to include metro terminal clusters (e.g., `NDLS / NZM / DLI / ANVT` ↔ `MMCT / CSMT / BDTS / LTT`).
- **Recent Searches & Popular Routes:** 1-click route chips persisted in `localStorage`.

### 2. Smart Filtering, Fares & Connecting Routes
- **Run-Day Awareness:** Highlights whether each train operates on the chosen journey date, filters by `Runs on <Day>`, and offers a 1-click jump to the next running date.
- **1-Stop Connecting Journeys:** Automatically suggests transfer routes via major junctions (45m–5h layover) when planning across smaller or non-direct corridors.
- **Distance-Slab Fare Breakup:** Computes base fare, reservation fee, superfast surcharge, Tatkal charges, and 5% AC GST using Indian Railways fare tables.

### 3. Visual Coach & Berth Selection
- **Train Rake Position Strip:** Interactive coach formation bar (`ENG · EOG · ... · PC · ... · SLR`) to switch coaches or classes visually.
- **Auto-Pick Together + Senior/Family Lower Berth Priority:** Automatically finds adjacent seats in the same bay or row, with optional Lower Berth / Window prioritization.
- **Berth Preference Highlighting:** Highlight `Lower / Window`, `All Window / Side`, or `Side Lower (SL)` berths directly on the coach map.

### 4. Checkout, E-Ticket & PNR Management
- **Boarding Point Selector:** Choose to board from any downstream halt along the selected route.
- **Saved Travelers:** Save and reuse frequent passenger profiles in 1 click.
- **Printable E-Ticket & Copy Summary:** Electronic Reservation Slip with QR code, print layout, and 1-click summary copy.
- **PNR Lookup & Partial Cancellation:** Cancel individual passenger seats (`PARTIAL_CANCELLED`) or the entire ticket (`CANCELLED`), automatically releasing seats back onto the coach map.
- **Light & Dark Mode:** Theme toggle persisted in `localStorage`.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** `lucide-react`
- **Fonts:** Plus Jakarta Sans & JetBrains Mono
- **Linting:** `oxlint`
- **Persistence:** Browser `localStorage` (bookings, saved travelers, recent searches, theme)

---

## Booking Flow

```mermaid
flowchart LR
  A["Search Route or Train #"] --> B["Filter by Run-Day, Type, Time & Fare"]
  B --> C["Inspect Rake Position & Coach Map"]
  C --> D["Pick Exact Berth / Seat or Auto-Pick"]
  D --> E["Boarding Point & Saved Travelers"]
  E --> F["Confirm PNR, Print / Copy or Partial Cancel"]
```

---

## Supported Coach Layouts

| Class | Name | Prefix | Layout | Capacity / Coach |
| :--- | :--- | :--- | :--- | :--- |
| `1A` / `FC` | AC First Class / First Class | `H` / `F` | Alternating 4-berth Cabins & 2-berth Coupes | 24 berths |
| `2A` | AC 2 Tier | `A` | 8 bays × 6 berths (`LB`, `UB`, `SL`, `SU`) | 48 berths |
| `3A` / `SL` | AC 3 Tier / Sleeper | `B` / `S` | 9 bays × 8 berths (`LB`, `MB`, `UB`, `SL`, `SU`) | 72 berths |
| `3E` | AC 3 Economy | `M` | 10 bays × 8 berths (`LB`, `MB`, `UB`, `SL`, `SU`) | 80 berths |
| `CC` / `2S` | AC Chair Car / Second Sitting | `C` / `D` | 15 rows × 3+2 seating (`W`, `M`, `A`) | 75 seats |
| `EC` / `EA` / `EV` | Exec. Chair / Anubhuti / Vistadome | `E` / `EA` / `EV` | 13 rows × 2+2 luxury seating (`W`, `A`) | 52 seats |

---

## Under the Hood

- **Compact Static Dataset:** Raw all-India railway timetables are normalized into compact tuple arrays (`public/data/trains.json` ~4.15 MB, `public/data/stations.json` ~557 KB, `public/data/fareRules.json` ~158 KB) and fetched asynchronously on boot without bloating the JS bundle.
- **Sub-Millisecond Route Lookup:** On load, an inverted `stationCode → trainIndex[]` index powers direct route searches, metro terminal expansion, and 1-stop connecting train discovery.
- **Deterministic Availability + Live State:** Base coach occupancy is deterministically seeded per train/date/class/quota and merged live with confirmed and partially cancelled bookings stored in `localStorage`.

---

## Project Structure

```text
public/
  data/
    stations.json         # 10,926 Indian Railways stations [code, name, city, state, zone]
    trains.json           # 9,329 trains with routes, timings, classes & running-day masks
    fareRules.json        # 17 distance-slab fare tables, surcharges & Tatkal rules
src/
  components/
    Navbar.tsx            # Top navigation, booking stepper & dark mode toggle
    SearchBar.tsx         # Station search, Train #/Name lookup & recent searches
    TrainResults.tsx      # Train cards, run-day filter, fare breakup & 1-stop routes
    SeatSelectionView.tsx # Rake strip, coach switcher & visual berth/seat map
    CheckoutView.tsx      # Boarding point selector, saved travelers & payment summary
    TicketAndPnrViews.tsx # E-ticket slip, copy/print, PNR enquiry & partial cancellation
  data/
    stationsAndTrains.ts  # Async dataset loader, inverted station index & route/fare engine
  types/
    railway.ts            # Core TypeScript interfaces for trains, coaches, seats & bookings
  utils/
    bookingStorage.ts     # localStorage persistence, fare breakdown & date helpers
    coachLayouts.ts       # Deterministic coach & berth map generator per train/date/quota
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check & build for production
npm run build

# Run linter
npm run lint
```

---

## Data & Disclaimer

- **Timetable, Station & Fare Data:** Compiled from open-source Indian Railways datasets ([raveendra47/RAILCLI](https://github.com/raveendra47/RAILCLI), [prasenjit-27/Indian-Railway-Data](https://github.com/prasenjit-27/Indian-Railway-Data), and [SyaamantakDas/IVB](https://github.com/SyaamantakDas/IVB)).
- **Demonstration App:** Bookings, PNRs, seat reservations, and saved travelers are persisted locally in your browser via `localStorage`, and static railway timetable & fare datasets are served from `public/data/`. This project is not affiliated with IRCTC or Indian Railways.
