-- Travel planner core schema.

create table users (
    id                uuid primary key,
    email             varchar(255) not null,
    display_name      varchar(100) not null,
    password_hash     varchar(255) not null,
    avatar_url        varchar(1000),
    home_country_code varchar(2),
    bio               varchar(500),
    created_at        timestamptz  not null default now(),
    updated_at        timestamptz  not null default now()
);

-- Emails are compared case-insensitively; the application always stores them lowercased.
create unique index ux_users_email on users (email);

create table refresh_tokens (
    id         uuid primary key,
    user_id    uuid         not null references users (id) on delete cascade,
    token_hash varchar(64)  not null,
    expires_at timestamptz  not null,
    revoked_at timestamptz,
    created_at timestamptz  not null default now()
);

create unique index ux_refresh_tokens_hash on refresh_tokens (token_hash);
create index ix_refresh_tokens_user on refresh_tokens (user_id);

create table trips (
    id              uuid primary key,
    owner_id        uuid         not null references users (id) on delete cascade,
    title           varchar(200) not null,
    summary         varchar(1000),
    start_date      date,
    end_date        date,
    cover_image_url varchar(1000),
    -- PRIVATE: members only. UNLISTED: anyone with the id. PUBLIC: listed in the discover feed.
    visibility      varchar(16)  not null default 'PRIVATE',
    base_currency   varchar(3)      not null default 'EUR',
    created_at      timestamptz  not null default now(),
    updated_at      timestamptz  not null default now()
);

create index ix_trips_owner on trips (owner_id);
create index ix_trips_visibility_start on trips (visibility, start_date desc);

create table trip_members (
    id        uuid primary key,
    trip_id   uuid        not null references trips (id) on delete cascade,
    user_id   uuid        not null references users (id) on delete cascade,
    -- OWNER, EDITOR (can add bookings), VIEWER (read only)
    role      varchar(16) not null,
    joined_at timestamptz not null default now()
);

create unique index ux_trip_members on trip_members (trip_id, user_id);
create index ix_trip_members_user on trip_members (user_id);

-- Uploaded tickets/confirmations. Kept separate from bookings so one PDF can
-- back several bookings (e.g. an outbound and a return flight).
create table documents (
    id             uuid primary key,
    owner_id       uuid         not null references users (id) on delete cascade,
    original_name  varchar(300) not null,
    content_type   varchar(120),
    size_bytes     bigint       not null,
    storage_path   varchar(600) not null,
    extracted_text text,
    -- PENDING, PARSED, NEEDS_REVIEW, FAILED
    parse_status   varchar(16)  not null default 'PENDING',
    parse_error    varchar(500),
    created_at     timestamptz  not null default now()
);

create index ix_documents_owner on documents (owner_id);

create table bookings (
    id                 uuid primary key,
    -- Null while an imported booking is still waiting to be assigned to a trip.
    trip_id            uuid references trips (id) on delete cascade,
    created_by         uuid         not null references users (id) on delete cascade,
    document_id        uuid references documents (id) on delete set null,
    -- FLIGHT, TRAIN, HOTEL, ACTIVITY, RESTAURANT, TRANSPORT, OTHER
    type               varchar(16)  not null,
    title              varchar(300) not null,
    notes              text,
    provider           varchar(150),
    confirmation_code  varchar(100),

    starts_at          timestamptz,
    ends_at            timestamptz,
    time_zone          varchar(64),

    -- Primary location. For transport legs this is the arrival/destination side.
    place_name         varchar(250),
    address            varchar(400),
    city               varchar(120),
    country_code       varchar(2),
    latitude           double precision,
    longitude          double precision,
    iata_code          varchar(8),

    -- Departure side, transport bookings only.
    origin_place_name  varchar(250),
    origin_city        varchar(120),
    origin_country_code varchar(2),
    origin_latitude    double precision,
    origin_longitude   double precision,
    origin_iata_code   varchar(8),

    carrier_code       varchar(8),
    vehicle_number     varchar(16),
    seat               varchar(16),
    booking_class      varchar(40),

    price_amount       numeric(12, 2),
    price_currency     varchar(3),

    -- MANUAL, IMPORT_PDF, IMPORT_ICS, IMPORT_TEXT, IMPORT_IMAGE
    source             varchar(16)  not null default 'MANUAL',
    created_at         timestamptz  not null default now(),
    updated_at         timestamptz  not null default now()
);

create index ix_bookings_trip_start on bookings (trip_id, starts_at);
create index ix_bookings_inbox on bookings (created_by) where trip_id is null;
create index ix_bookings_country on bookings (country_code);

create table expenses (
    id             uuid primary key,
    trip_id        uuid           not null references trips (id) on delete cascade,
    booking_id     uuid references bookings (id) on delete set null,
    paid_by        uuid references users (id) on delete set null,
    created_by     uuid           not null references users (id) on delete cascade,
    description    varchar(300)   not null,
    -- FLIGHT, LODGING, FOOD, ACTIVITY, TRANSPORT, SHOPPING, FEES, OTHER
    category       varchar(16)    not null,
    amount         numeric(12, 2) not null,
    currency       varchar(3)        not null,
    -- Amount converted into the trip's base currency, so totals are summable.
    base_amount    numeric(12, 2),
    exchange_rate  numeric(18, 8),
    spent_on       date           not null,
    created_at     timestamptz    not null default now()
);

create index ix_expenses_trip on expenses (trip_id, spent_on);

create table reviews (
    id         uuid primary key,
    booking_id uuid        not null references bookings (id) on delete cascade,
    author_id  uuid        not null references users (id) on delete cascade,
    rating     smallint    not null check (rating between 1 and 5),
    body       varchar(4000),
    visited_on date,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- One review per person per thing visited; editing updates it in place.
create unique index ux_reviews_booking_author on reviews (booking_id, author_id);

create table email_links (
    id         uuid primary key,
    trip_id    uuid          not null references trips (id) on delete cascade,
    added_by   uuid          not null references users (id) on delete cascade,
    label      varchar(250)  not null,
    url        varchar(2000) not null,
    -- GMAIL, OUTLOOK, APPLE_MAIL, OTHER
    provider   varchar(16)   not null default 'OTHER',
    note       varchar(1000),
    created_at timestamptz   not null default now()
);

create index ix_email_links_trip on email_links (trip_id);
