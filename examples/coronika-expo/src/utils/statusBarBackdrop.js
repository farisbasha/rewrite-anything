// The original sets `<StatusBar backgroundColor={...}>` in every Layout. Edge-to-edge (every Expo app on Android) that prop
// does nothing: the status bar shows what the app draws under it (system-bars.04). This keeps React Native's own rule for
// that prop, the stack of mounted <StatusBar> elements in StatusBar.js (pushStackEntry on mount, replaceStackEntry on
// update, popStackEntry on unmount, the last entry that sets the colour wins), and SystemBarsView draws the colour under
// the bar.
const stack = [];
const listeners = new Set();
const emit = () => {
  for (const listener of listeners) listener();
};

export const pushBackdrop = (color) => {
  const entry = { color };
  stack.push(entry);
  emit();
  return entry;
};

export const replaceBackdrop = (entry, color) => {
  if (entry.color === color) return;
  entry.color = color;
  emit();
};

export const popBackdrop = (entry) => {
  const index = stack.indexOf(entry);
  if (index >= 0) stack.splice(index, 1);
  emit();
};

export const currentBackdrop = () => {
  for (let i = stack.length - 1; i >= 0; i -= 1) if (stack[i].color) return stack[i].color;
  return undefined;
};

export const subscribeBackdrop = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
