import type { Song } from "./types";

const DIRECTIVES: Record<string, keyof Pick<Song, "title" | "artist" | "album" | "key">> = {
  title: "title", t: "title", artist: "artist", subtitle: "artist", st: "artist", album: "album", key: "key", k: "key",
};

export function parseChordPro(content: string, source = "Importazione manuale", sourceUrl?: string): Song {
  const meta: Partial<Song> = {};
  for (const match of content.matchAll(/^\s*\{([^}:]+)\s*:\s*([^}]+)\}\s*$/gm)) {
    const name = match[1].trim().toLowerCase(); const value = match[2].trim();
    if (DIRECTIVES[name]) (meta as Record<string, unknown>)[DIRECTIVES[name]] = value;
    if (name === "capo") meta.capo = Number.parseInt(value, 10) || 0;
  }
  const firstText = content.split("\n").find(line => line.trim() && !line.trim().startsWith("{"))?.replace(/\[[^\]]+\]/g, "").trim();
  const normalized = content.replace(/\r\n?/g, "\n").trim();
  const fingerprint = `${meta.title || firstText || "Senza titolo"}|${meta.artist || ""}|${normalized.slice(0, 120)}`;
  return { id: hash(fingerprint), title: meta.title || firstText || "Senza titolo", artist: meta.artist || "Artista sconosciuto", album: meta.album,
    key: meta.key, capo: meta.capo || 0, content: normalized, source, sourceUrl, createdAt: Date.now(), updatedAt: Date.now() };
}

function hash(value: string) { let h = 2166136261; for (let i=0;i<value.length;i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); } return `song-${(h>>>0).toString(36)}`; }

const NOTES_SHARP = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const FLAT_TO_SHARP: Record<string,string> = { Db:"C#", Eb:"D#", Gb:"F#", Ab:"G#", Bb:"A#", Cb:"B", Fb:"E" };
const IT: Record<string,string> = { C:"Do", D:"Re", E:"Mi", F:"Fa", G:"Sol", A:"La", B:"Si" };

export function transposeChord(chord: string, steps: number) {
  return chord.split("/").map(part => {
    const m = part.match(/^([A-G])([#b]?)(.*)$/); if (!m) return part;
    const root = FLAT_TO_SHARP[m[1]+m[2]] || m[1]+m[2]; const idx = NOTES_SHARP.indexOf(root); if (idx < 0) return part;
    const next = NOTES_SHARP[(idx + steps % 12 + 12) % 12]; return next + m[3];
  }).join("/");
}

export function localizeChord(chord: string) {
  return chord.replace(/(^|\/)([A-G])([#b]?)/g, (_, slash, root, accidental) => `${slash}${IT[root]}${accidental}`);
}

export type RenderLine = { type: "lyrics" | "section" | "blank"; segments?: { chord?: string; lyric: string }[]; text?: string };
export function renderSong(content: string, steps: number, italian: boolean): RenderLine[] {
  return content.split("\n").flatMap<RenderLine>(line => {
    const directive = line.match(/^\s*\{([^}:]+)(?::\s*([^}]+))?\}\s*$/);
    if (directive) {
      const key = directive[1].toLowerCase();
      if (["start_of_chorus","soc","start_of_verse","sov","start_of_bridge","sob","comment","c"].includes(key)) return [{ type:"section" as const, text: directive[2] || ({soc:"Ritornello",sov:"Strofa",sob:"Bridge"} as Record<string,string>)[key] || "" }];
      return [];
    }
    if (!line.trim()) return [{ type:"blank" as const }];
    const segments: { chord?:string; lyric:string }[] = []; let pos = 0; const re = /\[([^\]]+)\]/g; let m: RegExpExecArray | null;
    while ((m = re.exec(line))) { if (m.index > pos) segments.push({ lyric: line.slice(pos,m.index) }); const transposed = transposeChord(m[1],steps); segments.push({ chord: italian ? localizeChord(transposed) : transposed, lyric:"" }); pos = re.lastIndex; }
    if (pos < line.length) segments.push({ lyric:line.slice(pos) }); return [{ type:"lyrics" as const, segments }];
  });
}
