// Seed for both sides (mongo shell, database spacex-api): fixed ids, a small connected data set, and two API keys in the
// `auth` database that the API's auth middleware reads. Written for the proof; values are illustrative, not SpaceX data.
const id = (h) => ObjectId(h);
const ROCKET_F9 = id('5e9d0d95eda69973a809d1ec'), ROCKET_FH = id('5e9d0d95eda69974db09d1ed');
const PAD_SLC40 = id('5e9e4501f509094ba4566f84'), PAD_LC39A = id('5e9e4502f509094188566f88');
const LZ1 = id('5e9e3032383ecb267a34e7c7'), SHIP_OCISLY = id('5ea6ed2e080df4000697c908');
const CREW_A = id('5ebf1a6e23a9a60006e03a7a'), CREW_B = id('5ebf1b7323a9a60006e03a7b');
const CAP_C206 = id('5e9e2c5df359188aba3b2676'), CORE_B1058 = id('5e9e28a6f3591817f23b2663');
const DRAGON2 = id('5e9d058859b1ffd8e2ad5f90');
const PAY_DEMO2 = id('5eb0e4d1b6c3bb0006eeb257'), PAY_CRS = id('5eb0e4d0b6c3bb0006eeb253');
const L_DEMO2 = id('5eb87d46ffd86e000604b388'), L_CRS20 = id('5eb87d42ffd86e000604b384'), L_NEXT = id('5fe3af58b3467846b324215f');
const HIST_1 = id('5f6fb2cfdcfdf403df37971e'), STAR_1 = id('5eed770f096e590006985610');
const USER_1 = id('5f0b5a2c8a3d6a00062c1d01'), COMPANY = id('5eb75edc42fea42237d7f3ed'), ROADSTER = id('5eb75f0842fea42237d7f3f4');
const t = (s) => ISODate(s);

db.rockets.insertMany([
  { _id: ROCKET_F9, name: 'Falcon 9', type: 'rocket', active: true, stages: 2, boosters: 0, cost_per_launch: 50000000, success_rate_pct: 98, first_flight: '2010-06-04', country: 'United States', company: 'SpaceX', description: 'Two-stage rocket.' },
  { _id: ROCKET_FH, name: 'Falcon Heavy', type: 'rocket', active: true, stages: 2, boosters: 2, cost_per_launch: 90000000, success_rate_pct: 100, first_flight: '2018-02-06', country: 'United States', company: 'SpaceX', description: 'Three cores.' },
]);
db.launchpads.insertMany([
  { _id: PAD_SLC40, name: 'CCSFS SLC 40', full_name: 'Cape Canaveral Space Force Station Space Launch Complex 40', status: 'active', locality: 'Cape Canaveral', region: 'Florida', timezone: 'America/New_York', latitude: 28.5618571, longitude: -80.577366, launch_attempts: 1, launch_successes: 1, rockets: [ROCKET_F9], launches: [L_CRS20] },
  { _id: PAD_LC39A, name: 'KSC LC 39A', full_name: 'Kennedy Space Center Historic Launch Complex 39A', status: 'active', locality: 'Cape Canaveral', region: 'Florida', timezone: 'America/New_York', latitude: 28.6080585, longitude: -80.6039558, launch_attempts: 1, launch_successes: 1, rockets: [ROCKET_F9, ROCKET_FH], launches: [L_DEMO2] },
]);
db.landpads.insertMany([
  { _id: LZ1, name: 'LZ-1', full_name: 'Landing Zone 1', status: 'retired', type: 'RTLS', locality: 'Cape Canaveral', region: 'Florida', latitude: 28.485833, longitude: -80.544444, landing_attempts: 1, landing_successes: 1, launches: [L_CRS20] },
]);
db.ships.insertMany([
  { _id: SHIP_OCISLY, name: 'Of Course I Still Love You', legacy_id: 'OCISLY', type: 'Barge', roles: ['ASDS barge'], active: true, home_port: 'Port Canaveral', year_built: 2015, launches: [L_DEMO2] },
]);
db.crews.insertMany([
  { _id: CREW_A, name: 'Robert Behnken', status: 'active', agency: 'NASA', launches: [L_DEMO2] },
  { _id: CREW_B, name: 'Douglas Hurley', status: 'active', agency: 'NASA', launches: [L_DEMO2] },
]);
db.capsules.insertMany([
  { _id: CAP_C206, serial: 'C206', status: 'active', type: 'Dragon 2.0', reuse_count: 0, water_landings: 1, land_landings: 0, last_update: 'Splashed down.', launches: [L_DEMO2] },
]);
db.cores.insertMany([
  { _id: CORE_B1058, serial: 'B1058', block: 5, status: 'active', reuse_count: 0, rtls_attempts: 0, rtls_landings: 0, asds_attempts: 1, asds_landings: 1, last_update: 'Landed on OCISLY.', launches: [L_DEMO2] },
]);
db.dragons.insertMany([
  { _id: DRAGON2, name: 'Dragon 2', type: 'capsule', active: true, crew_capacity: 7, sidewall_angle_deg: 15, orbit_duration_yr: 2, dry_mass_kg: 6350, dry_mass_lb: 14000, first_flight: '2019-03-02', description: 'Crew capsule.' },
]);
db.payloads.insertMany([
  { _id: PAY_DEMO2, name: 'Crew Demo-2', type: 'Crew Dragon', reused: false, launch: L_DEMO2, customers: ['NASA (CCtCap)'], norad_ids: [45623], nationalities: ['United States'], manufacturers: ['SpaceX'], mass_kg: 12055, orbit: 'ISS', dragon: { capsule: CAP_C206, mass_returned_kg: null, flight_time_sec: null, manifest: null, water_landing: true, land_landing: false } },
  { _id: PAY_CRS, name: 'CRS-20', type: 'Dragon 1.1', reused: true, launch: L_CRS20, customers: ['NASA (CRS)'], norad_ids: [45341], nationalities: ['United States'], manufacturers: ['SpaceX'], mass_kg: 1977, orbit: 'ISS' },
]);
db.launches.insertMany([
  { _id: L_CRS20, flight_number: 91, name: 'CRS-20', date_utc: '2020-03-07T04:50:31.000Z', date_unix: 1583556631, date_local: '2020-03-06T23:50:31-05:00', date_precision: 'hour', upcoming: false, success: true, rocket: ROCKET_F9, launchpad: PAD_SLC40, payloads: [PAY_CRS], crew: [], ships: [], capsules: [], cores: [{ core: CORE_B1058, flight: 1, gridfins: true, legs: true, reused: false, landing_attempt: true, landing_success: true, landing_type: 'RTLS', landpad: LZ1 }], failures: [], details: 'Last flight of the first Dragon.', tbd: false, net: false, auto_update: true },
  { _id: L_DEMO2, flight_number: 94, name: 'CCtCap Demo Mission 2', date_utc: '2020-05-30T19:22:00.000Z', date_unix: 1590866520, date_local: '2020-05-30T15:22:00-04:00', date_precision: 'hour', upcoming: false, success: true, rocket: ROCKET_F9, launchpad: PAD_LC39A, payloads: [PAY_DEMO2], crew: [{ crew: CREW_A, role: 'Joint Operations Commander' }, { crew: CREW_B, role: 'Spacecraft Commander' }], ships: [SHIP_OCISLY], capsules: [CAP_C206], cores: [], failures: [], details: 'First crewed flight.', tbd: false, net: false, auto_update: true },
  { _id: L_NEXT, flight_number: 200, name: 'Proof Mission', date_utc: '2027-01-15T12:00:00.000Z', date_unix: 1800014400, date_local: '2027-01-15T07:00:00-05:00', date_precision: 'month', upcoming: true, success: null, rocket: ROCKET_FH, launchpad: PAD_LC39A, payloads: [], crew: [], ships: [], capsules: [], cores: [], failures: [], details: null, tbd: true, net: false, auto_update: true },
]);
db.histories.insertMany([
  { _id: HIST_1, title: 'First crewed orbital flight', event_date_utc: '2020-05-30T19:22:00Z', event_date_unix: 1590866520, details: 'Demo-2 launched two NASA astronauts.', links: { article: null } },
]);
db.starlinks.insertMany([
  { _id: STAR_1, version: 'v1.0', launch: L_CRS20, longitude: 10.5, latitude: -20.25, height_km: 550.1, velocity_kms: 7.59, spaceTrack: { NORAD_CAT_ID: 44235, OBJECT_NAME: 'STARLINK-31' } },
]);
db.companies.insertMany([
  { _id: COMPANY, name: 'SpaceX', founder: 'Elon Musk', founded: 2002, employees: 9500, vehicles: 4, launch_sites: 3, test_sites: 3, ceo: 'Elon Musk', headquarters: { address: 'Rocket Road', city: 'Hawthorne', state: 'California' }, summary: 'Designs, manufactures and launches rockets.' },
]);
db.roadsters.insertMany([
  { _id: ROADSTER, name: "Elon Musk's Tesla Roadster", launch_date_utc: '2018-02-06T20:45:00.000Z', launch_date_unix: 1517949900, launch_mass_kg: 1350, norad_id: 43205, orbit_type: 'heliocentric', period_days: 557, details: 'Launched on the first Falcon Heavy.' },
]);
db.users.insertMany([
  { _id: USER_1, name: 'Proof Reader', key: 'user-key-1', role: 'user' },
]);
// API keys: an admin with every role, and a key that may only create capsules.
const ALL = ['cache:clear', 'capsule:create', 'capsule:delete', 'capsule:update', 'company:update', 'core:create', 'core:delete',
  'core:update', 'crew:create', 'crew:delete', 'crew:update', 'dragon:create', 'dragon:delete', 'dragon:update', 'history:create',
  'history:delete', 'history:update', 'landpad:create', 'landpad:delete', 'landpad:update', 'launch:create', 'launch:delete',
  'launch:update', 'launchpad:create', 'launchpad:delete', 'launchpad:update', 'payload:create', 'payload:delete',
  'payload:update', 'roadster:update', 'rocket:create', 'rocket:delete', 'rocket:update', 'ship:create', 'ship:delete',
  'ship:update', 'starlink:create', 'starlink:delete', 'starlink:update', 'user:create', 'user:delete', 'user:list', 'user:one',
  'user:query', 'user:update'];
db.getSiblingDB('auth').users.insertMany([
  { name: 'proof-admin', key: 'rwa-admin-key', roles: ALL },
  { name: 'proof-capsules', key: 'rwa-capsule-key', roles: ['capsule:create'] },
]);
