/**
 * The suffix of the marker a web capture writes as `changes/<state>.unfollowed.json` when it did not follow all the changes of a
 * state (drivers/web/flow.ts writes it). The judge (state-set.ts) never reads a change missing next to it as one the port skipped.
 */
export const UNFOLLOWED_SUFFIX = '.unfollowed.json';
