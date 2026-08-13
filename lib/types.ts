export type Song = {
  id: string; title: string; artist: string; album?: string; key?: string; capo?: number;
  content: string; source: string; sourceUrl?: string; createdAt: number; updatedAt: number;
};
export type Setlist = { id: string; name: string; songIds: string[]; createdAt: number };
export type StoreData = { songs: Song[]; favorites: string[]; recent: string[]; setlists: Setlist[] };
