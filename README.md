# Travel Planner

Every flight, hotel and activity from every trip in one place. Import a ticket and the app works
out which trip it belongs to from its date and location, shows the trip as a timeline and on a
map, shares it with friends, and keeps a running tally of the countries and cities you have been
to.

- `backend/` — Spring Boot 4 (Java 21), Postgres, Flyway, JWT auth
- `mobile/` — Expo / React Native with TypeScript
- `scripts/smoke-test.ps1` — exercises the whole API end to end

## Running it

You need Java 21, Node 20+, and Docker. All three are already set up on this machine.

**1. Start the database**

```powershell
docker compose up -d
```

**2. Start the backend**

```powershell
cd backend
./mvnw spring-boot:run
```

It listens on port 8080 and applies the Flyway migrations on startup.

**3. Start the app**

```powershell
cd mobile
npx expo start
```

Scan the QR code with Expo Go on your phone. The app finds the backend by reusing the host Expo
is already serving the bundle from, so no IP address needs configuring — as long as the phone and
this computer are on the same network. To point it somewhere else, create `mobile/.env`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.50:8080
```

### Frontend only (design / UI work)

You can run **just the mobile app** with built-in sample data — no Docker, database, or backend.
A yellow **“Demo data — backend off”** banner appears at the top.

```powershell
cd mobile
npm install
npm run start:demo
```

That sets `EXPO_PUBLIC_DEMO_MODE=true` for the Expo process. You land signed in as a demo user
with two trips (Barcelona with flights, hotel, restaurant, activity + map pins), one inbox item,
Discover feed entry, profile stats, and travel tips.

To switch back to the real API, use `npm start` and make sure `EXPO_PUBLIC_DEMO_MODE` is **not**
set in `mobile/.env`. Restart Expo after changing env vars.

Demo fixtures live in `mobile/src/api/demo/`. Edits there change what you see on the next reload.

## How the ticket import works

1. You upload a PDF, calendar invite, saved email or screenshot, or paste the text directly.
2. `DocumentTextExtractor` pulls out readable text (PDFBox for PDFs, a small iCalendar reader for
   `.ics`, tag stripping for HTML emails).
3. `RuleBasedTicketParser` recognises the booking: airport pairs, flight numbers, check-in and
   check-out dates, confirmation codes, prices in either European or Anglo notation. Airport codes
   are resolved to coordinates from `backend/src/main/resources/geo/airports.tsv`, which is how
   bookings land on the map without any geocoding service.
4. Anything it is unsure about becomes a warning and lowers the confidence score instead of being
   guessed at.
5. `TripSuggestionService` scores every trip you belong to on how well the date fits (up to 60
   points) and how close the location is to where the trip already goes (up to 40), and explains
   each suggestion in words — "falls inside 10 Apr – 20 Apr, Barcelona is already on this trip".
6. The draft sits in your inbox until you file it onto a trip, so an import is never lost.

Parsing sits behind the `TicketParser` interface. Swapping the rules for a language model later
means replacing one class; nothing else in the import flow needs to change.

## Things worth knowing

**Ticket times have no time zone.** A boarding pass says 14:35 without saying 14:35 _where_, so
times are stored as the wall-clock time printed on the ticket, normalised to UTC, and always
rendered from the UTC fields. A 14:35 departure therefore reads as 14:35 no matter where your
phone is.

**Travel tips are data, not a model.** `geo/countries.tsv` holds tipping customs, currency, plug
types, driving side and emergency numbers, and `TripTipsService` combines that with your home
country and the trip's own bookings. That means it works offline and costs nothing; the tips for
your home country are skipped.

**Maps use OpenStreetMap through Leaflet in a WebView.** No API key and no custom native build,
so everything runs in Expo Go.

**Passkeys are not wired up yet.** They need an `apple-app-site-association` / `assetlinks.json`
file served from a public HTTPS domain and a custom native build, neither of which exists while
the backend runs on localhost. Sign-in is email and password, the tokens live in the phone's
secure keychain, and Face ID or a fingerprint unlocks the app on reopen. The auth layer is shaped
so WebAuthn can be added once the backend is deployed.

## Tests

```powershell
cd backend
./mvnw test                                    # parser and date-extraction unit tests

cd ..
powershell -File scripts/smoke-test.ps1        # full API walkthrough, needs the backend running
```

## Possible additions

- Per-expense tracking with exchange rates, so spend totals convert into the trip currency
- Links to the emails behind a booking
- Reading screenshots of tickets, which needs OCR, import wallet files
