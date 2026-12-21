/**
 * Generate a reasonably collision-resistant id for local records.
 * determinism.08: the original calls `crypto.randomUUID()`, which Hermes does not have. Ids are never drawn, so a
 * counter plus the clock is enough, and no `Math.random` number is drawn (the original draws none either).
 */
let counter = 0

export function createId(): string {
  counter += 1
  return `id-${Date.now().toString(36)}-${counter.toString(36)}`
}
