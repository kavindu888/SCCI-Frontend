import { useSyncExternalStore } from 'react';

// After the welcome, the login page is replaced by the dashboard. This keeps the finished welcome picture on screen
// for the cross-fade: the login page starts it, App draws it (see LoginHandoffVeil).
let state = null;
const listeners = new Set();

export const startHandoff = (snapshot) => {
  state = { snapshot, key: Date.now() };
  listeners.forEach((l) => l());
};
export const endHandoff = () => {
  state = null;
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useHandoff = () => useSyncExternalStore(subscribe, () => state);
