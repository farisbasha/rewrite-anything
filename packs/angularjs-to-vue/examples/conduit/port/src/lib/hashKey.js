// ng-repeat's default tracking for objects ($$hashKey: the object's identity), used as the v-for key (rule comp.15).
const keys = new WeakMap();
let uid = 0;

export function hashKey(value) {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return typeof value + ':' + value;
  let key = keys.get(value);
  if (!key) {
    key = 'object:' + ++uid;
    keys.set(value, key);
  }
  return key;
}
