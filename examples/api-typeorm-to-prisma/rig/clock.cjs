// Fixes the servers' clock for the proof: `Date.now()`, `new Date()` and `Date()` return RWA_NOW. Loaded on both sides
// the same way (NODE_OPTIONS=--require /rig/clock.cjs, rig/app.env); timers are untouched (they use the monotonic
// clock). Why: the login answer carries `tokenExpires`, an epoch number made from Date.now() under a key the comparator
// does not mask. PostgreSQL's clock is not fixed, so a time the application writes (this instant, in the past) and a
// time the database writes (now()) stay apart in the timestamps table.
// The global stays the real Date seen through a Proxy, not a subclass: Mongoose (loaded by the application even on
// PostgreSQL) maps schema types by function name and refuses a class named anything but `Date`.
'use strict';
const T = Date.parse(process.env.RWA_NOW || '2026-03-02T12:00:00Z');
const Real = Date;
Real.now = () => T;
global.Date = new Proxy(Real, {
  construct(target, args, newTarget) {
    return Reflect.construct(target, args.length === 0 ? [T] : args, newTarget);
  },
  apply() {
    return new Real(T).toString();
  },
});
