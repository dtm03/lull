# lull - Travel Planner

Plan trips in one place: flights, stays, restaurants, and activities on a timeline and map;
import tickets into an inbox and attach them to the right trip; browse public itineraries in
Discover; share trips with editors or viewers; and see country-level travel tips plus a profile
of places you have visited.

| Part                     | Stack                                               |
| ------------------------ | --------------------------------------------------- |
| `backend/`               | Spring Boot 4 (Java 21), Postgres, Flyway, JWT auth |
| `mobile/`                | Expo 58, React Native, TypeScript, React Query      |
| `scripts/smoke-test.ps1` | End-to-end API walkthrough                          |

## Screenshots

<!-- Three across, then two centered — keeps the readme from scrolling forever -->

<p align="center">
  <img src="docs/screenshots/my-trips.jpg" width="31%" alt="My trips" />
  &nbsp;
  <img src="docs/screenshots/trip-detail.jpg" width="31%" alt="Trip detail" />
  &nbsp;
  <img src="docs/screenshots/add-edit-activity.jpg" width="31%" alt="Add / edit activity" />
</p>
<p align="center">
  <sub>My trips · Trip detail · Add / edit activity</sub>
</p>

## What the mobile app does

**Tabs**

- **My trips** — your trips; **New trip** and **Import a ticket** from the header.
- **Discover** — public trips; bookmark to copy a trip into My trips.
- **Profile** — visited countries (map + list), cities, sign out.

**Trip detail**

- Custom header: back, title, share (owners/editors) or bookmark (public read-only copies).
- Trip dates, notes (editable via **Edit note** for owners/editors), member badges.
- **Add activity** (orange) and **Edit note** (white secondary) side by side when you can edit.
- **Itinerary** — bookings grouped by day; tap to edit.
- **Map** — OpenStreetMap via Leaflet in a WebView; markers and legs for located bookings.
- **Tips** — reminder cards (light bulb) and per-country cards (tipping, currency, plugs, etc.);
  reminder cards use the same surface styling as country cards for contrast on the gradient.

**Stack screens** (no native stack header on forms)

- **Create trip** — title, notes, dates, currency, visibility.
- **Import ticket** — upload or paste; **Add to a trip** lists inbox bookings with suggested trips.
- **Add / edit activity** — shared `BookingEditor`; activity types in two rows (transport, then
  restaurant / stay / activity / other).
- **Share trip** — private / link / public visibility, invite by email, remove travellers.

Immersive form screens use **`FormScreenShell`**: full-bleed sky→peach gradient (`LullBackground`),
floating **`ScreenBackButton`**, scroll content with safe-area top padding. Tab roots and trip
detail use **`Screen`** with the same gradient and custom header rows where needed.

**Theming** (`mobile/src/theme.ts`, `ui.tsx`)

- Warm paper / sky / peach / sun palette; eggshell cards (`colors.surface`).
- Primary (orange) buttons use warm gray label text (`colors.onPrimary`).
- Floating transparent tab bar; Manrope typography.

**Places**

- City and venue search uses Photon (OpenStreetMap) in demo and live client code — not Google Places.

## Demo mode (no backend)

```powershell
cd mobile
npm install
npm run start:demo
```

Sets `EXPO_PUBLIC_DEMO_MODE=true`. You are signed in as a demo user with in-memory data (resets on
Metro reload). Fixtures: `mobile/src/api/demo/` (`fixtures.ts`, `store.ts`, `api.ts`).

Sample content includes Barcelona and Japan trips (bookings with map pins), a public Iceland trip
in Discover, one inbox import, profile stats, and trip tips derived from booking countries.

To use the real API: `npm start` with the backend running and **do not** set `EXPO_PUBLIC_DEMO_MODE`
in `mobile/.env`. Restart Expo after env changes.

## Running with the backend

You need Java 21, Node 20+, and Docker.

**1. Database**

```powershell
docker compose up -d
```

**2. API**

```powershell
cd backend
./mvnw spring-boot:run
```

Port **8080**; Flyway migrations on startup.

**3. Mobile**

```powershell
cd mobile
npx expo start
```

Expo Go on the same LAN picks up the dev machine’s host for `EXPO_PUBLIC_API_URL` automatically.
Override in `mobile/.env`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.50:8080
```

**Auth:** email + password; tokens in secure storage. Biometric unlock on reopen is available when
the device supports it. Passkeys / WebAuthn are not wired up yet (needs HTTPS and a native build).

## Mobile layout (developer map)

```
mobile/src/
  navigation/RootNavigator.tsx   # Tabs + per-tab stacks
  screens/                       # One file per major screen (AddBooking = add + edit)
  components/
    FormScreenShell.tsx          # Gradient + back + scroll shell for forms
    LullBackground.tsx           # Blue–peach gradient
    ui.tsx                       # Screen, Button, Field, ScreenBackButton, …
  api/
    endpoints.ts                 # demo vs live switch
    demo/                        # In-memory API + fixtures
    live.ts                      # REST client
  theme.ts                       # Colors, typography, booking type visuals
  layout.ts                      # Safe area / tab bar insets
```

## Backend layout (developer map)

```
com.travelplanner/
  auth/          # Register, login, JWT refresh
  trip/          # CRUD, members, visibility, copy public trip
  booking/       # Trip bookings, inbox assign
  importing/     # Upload / paste, RuleBasedTicketParser, TripSuggestionService
  tips/          # TripTipsService + countries.tsv data
  profile/       # Visited countries / cities from bookings
  geo/           # Airports.tsv, country directory, place search endpoint
```

Imports do **not** auto-attach to a trip; parsed bookings land in the **inbox** until the user
assigns them (mobile Import screen or API).

## How ticket import works

1. Upload PDF, calendar, email, image, or paste plain text.
2. `DocumentTextExtractor` → text (PDFBox, ICS reader, HTML strip).
3. `RuleBasedTicketParser` → structured booking; airport codes → coordinates from `airports.tsv`.
4. Warnings reduce confidence instead of silent guesses.
5. `TripSuggestionService` scores your trips (dates + location overlap) with readable reasons.
6. User confirms trip on the Import screen → `assignToTrip`.

`TicketParser` is an interface — swap the implementation without changing controllers.

## Things worth knowing

**Ticket times** are wall-clock values from the document, stored in UTC fields and shown as printed
(no implicit time zone on the ticket).

**Travel tips** come from `geo/countries.tsv` plus trip bookings — no LLM, no extra API cost.

**Maps** need no API key and run in Expo Go (WebView + Leaflet).

## Tests

```powershell
cd backend
./mvnw test

cd ..
powershell -File scripts/smoke-test.ps1   # backend must be running
```

```powershell
cd mobile
npx tsc --noEmit
```

## Possible additions

- Expenses with exchange rates
- Reviews / ratings, email deep links to confirmations
- OCR for ticket screenshots; Apple Wallet / Google Wallet imports

## License

[PolyForm Noncommercial 1.0.0](LICENSE) — use, learn, and fork freely for personal and
noncommercial work (charities, schools, hobbies, etc.). **Not** for products or services aimed at
commercial advantage (startups, paid apps, SaaS). For a commercial license, contact the maintainers.

## Before you publish

- No real API keys or `.env` files are in the repo (see `.gitignore`). `docker-compose.yml` and
  `application.yml` defaults are **local dev only**; set `TRAVELPLANNER_JWT_SECRET` and DB
  credentials via environment (`.env.example` at the repo root).
- Demo tokens in `mobile/src/api/demo/` are fake placeholders, not secrets.
