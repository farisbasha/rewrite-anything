// Fixes the servers' clock for the proof (the pattern of examples/api-nuxt2-to-nuxt3/rig/clock.cjs): `Date.now()` and
// `new Date()` return RWA_NOW. Loaded on both sides the same way (NODE_OPTIONS=--require /rig/clock.cjs, rig/app.env);
// timers are untouched (they use the monotonic clock). Why: the login answer carries `tokenExpires`, an epoch number made
// from Date.now() under a key the comparator does not mask. PostgreSQL's clock is not fixed, so a time the application
// writes (this instant, in the past) and a time the database writes (now()) stay apart in the timestamps table.
'use strict';
const T = Date.parse(process.env.RWA_NOW || '2026-03-02T12:00:00Z');
const Real = Date;
class FixedDate extends Real {
  constructor(...args) {
    if (args.length === 0) super(T);
    else super(...args);
  }
  static now() {
    return T;
  }
}
global.Date = FixedDate;
