import type { StoreData } from "./types";
const KEY = "accordi-in-tasca-v1";
export const EMPTY: StoreData = { songs:[], favorites:[], recent:[], setlists:[] };
export function loadStore(): StoreData { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return EMPTY; } }
export function saveStore(data: StoreData) { localStorage.setItem(KEY, JSON.stringify(data)); }
