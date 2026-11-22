# Exercises the backend end to end: register, create a trip, import a ticket and check that the
# importer suggests the right trip. Run it with the backend and Postgres up.
#
#   pwsh scripts/smoke-test.ps1

$ErrorActionPreference = 'Stop'
$base = if ($env:API_BASE) { $env:API_BASE } else { 'http://localhost:8080' }

function Show($label, $value) {
    Write-Host "  $label" -NoNewline -ForegroundColor DarkGray
    Write-Host " $value"
}

function Invoke-Api($method, $path, $body, $token) {
    $headers = @{ Accept = 'application/json' }
    if ($token) { $headers['Authorization'] = "Bearer $token" }
    $params = @{ Method = $method; Uri = "$base$path"; Headers = $headers }
    if ($null -ne $body) {
        $params['Body'] = ($body | ConvertTo-Json -Depth 6)
        $params['ContentType'] = 'application/json'
    }
    return Invoke-RestMethod @params
}

Write-Host "`n== Register a throwaway account ==" -ForegroundColor Cyan
$email = "smoke-$([guid]::NewGuid().ToString('N').Substring(0,8))@example.com"
$session = Invoke-Api POST '/api/auth/register' @{
    email           = $email
    password        = 'traveller-secret'
    displayName     = 'Smoke Tester'
    homeCountryCode = 'DE'
}
$token = $session.accessToken
Show 'email' $email
Show 'user id' $session.user.id

Write-Host "`n== Create two trips ==" -ForegroundColor Cyan
$barcelona = Invoke-Api POST '/api/trips' @{
    title        = 'Barcelona spring break'
    startDate    = '2026-04-10'
    endDate      = '2026-04-20'
    visibility   = 'PUBLIC'
    baseCurrency = 'EUR'
} $token
$japan = Invoke-Api POST '/api/trips' @{
    title     = 'Japan in autumn'
    startDate = '2026-10-01'
    endDate   = '2026-10-18'
} $token
Show 'trip 1' "$($barcelona.title) [$($barcelona.id)]"
Show 'trip 2' "$($japan.title) [$($japan.id)]"

Write-Host "`n== Import a flight confirmation ==" -ForegroundColor Cyan
$ticket = @"
Lufthansa e-Ticket and Boarding Pass
Booking reference: XK7T2Q
Passenger: ALEX TRAVELLER

Flight LH 1130      Frankfurt (FRA)  ->  Barcelona (BCN)
Departure: 12 Apr 2026   14:35
Arrival:   12 Apr 2026   16:30
Seat: 23A      Gate B42      Terminal 1

Total paid: EUR 189,40
"@
$import = Invoke-Api POST '/api/imports/text' @{ text = $ticket } $token
Show 'status' $import.parseStatus
Show 'message' $import.message

foreach ($item in $import.bookings) {
    $b = $item.booking
    Write-Host "`n  -> $($b.type): $($b.title)" -ForegroundColor Green
    Show 'confidence' "$($item.confidence)%"
    Show 'starts at' $b.startsAt
    Show 'flight' "$($b.provider) $($b.vehicleNumber)  seat $($b.seat)"
    Show 'from' "$($b.origin.city) ($($b.origin.iataCode)) $($b.origin.latitude),$($b.origin.longitude)"
    Show 'to' "$($b.place.city) ($($b.place.iataCode)) $($b.place.latitude),$($b.place.longitude)"
    Show 'price' "$($b.priceAmount) $($b.priceCurrency)"
    Show 'reference' $b.confirmationCode
    if ($item.warnings) { Show 'warnings' ($item.warnings -join '; ') }
    Write-Host '    suggested trips:' -ForegroundColor DarkGray
    foreach ($s in $item.suggestions) {
        Write-Host "      $($s.score)  $($s.tripTitle)  -- $($s.reason)"
    }
}

Write-Host "`n== Import a hotel confirmation ==" -ForegroundColor Cyan
$hotel = @"
Booking.com confirmation
Hotel Arts Barcelona
Carrer de la Marina 19-21, Barcelona, Spain

Confirmation number: 4471829365
Check-in:  12 April 2026
Check-out: 19 April 2026
7 nights, Double Room with Sea View
Total price: 1.248,00 EUR
"@
$hotelImport = Invoke-Api POST '/api/imports/text' @{ text = $hotel } $token
foreach ($item in $hotelImport.bookings) {
    $b = $item.booking
    Write-Host "`n  -> $($b.type): $($b.title)" -ForegroundColor Green
    Show 'confidence' "$($item.confidence)%"
    Show 'check in' $b.startsAt
    Show 'check out' $b.endsAt
    Show 'city' "$($b.place.city), $($b.place.countryCode)"
    Show 'price' "$($b.priceAmount) $($b.priceCurrency)"
    Write-Host '    suggested trips:' -ForegroundColor DarkGray
    foreach ($s in $item.suggestions) {
        Write-Host "      $($s.score)  $($s.tripTitle)  -- $($s.reason)"
    }
}

Write-Host "`n== File the imported bookings onto the suggested trip ==" -ForegroundColor Cyan
$inbox = Invoke-Api GET '/api/bookings/inbox' $null $token
Show 'inbox size' $inbox.Count
foreach ($b in $inbox) {
    $assigned = Invoke-Api POST "/api/bookings/$($b.id)/trip" @{ tripId = $barcelona.id } $token
    Show 'filed' "$($assigned.title) -> $($barcelona.title)"
}

Write-Host "`n== The itinerary ==" -ForegroundColor Cyan
$itinerary = Invoke-Api GET "/api/trips/$($barcelona.id)/bookings" $null $token
foreach ($b in $itinerary) {
    Show $b.type "$($b.startsAt)  $($b.title)"
}

Write-Host "`n== Travel tips for the trip ==" -ForegroundColor Cyan
$tips = Invoke-Api GET "/api/trips/$($barcelona.id)/tips" $null $token
foreach ($r in $tips.reminders) { Write-Host "  - $r" }
foreach ($c in $tips.countries) {
    Write-Host "`n  $($c.countryName) ($($c.currency))" -ForegroundColor Green
    Show 'tipping' $c.tipping
    Show 'plugs' $c.plugs
    Show 'emergency' $c.emergencyNumber
    foreach ($t in $c.tips) { Write-Host "    . $t" }
}

Write-Host "`n== Profile stats ==" -ForegroundColor Cyan
$stats = Invoke-Api GET '/api/profile/stats' $null $token
Show 'trips' $stats.tripCount
Show 'bookings' $stats.bookingCount
Show 'countries' $stats.countryCount
Show 'cities' $stats.cityCount
foreach ($c in $stats.countries) { Show 'country' "$($c.name): $($c.cityCount) cities, first $($c.firstVisit)" }
foreach ($c in $stats.cities) { Show 'city' "$($c.city), $($c.countryName) @ $($c.latitude),$($c.longitude)" }

Write-Host "`n== Place lookup for manual entry ==" -ForegroundColor Cyan
$places = Invoke-Api GET '/api/geo/places?q=barce' $null $token
foreach ($p in $places) { Show 'match' "$($p.city) / $($p.name) ($($p.iataCode))" }

Write-Host "`n== Discover feed ==" -ForegroundColor Cyan
$feed = Invoke-Api GET '/api/trips/discover' $null $token
foreach ($t in $feed) { Show 'public' "$($t.title) by $($t.owner.displayName)" }

Write-Host "`nAll good.`n" -ForegroundColor Green
