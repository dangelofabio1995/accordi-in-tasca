"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { importFromUrl } from "@/lib/github";
import { localizeChord, parseChordPro, renderSong, transposeChord } from "@/lib/chordpro";
import { EMPTY, loadStore, saveStore } from "@/lib/storage";
import type { Song, StoreData } from "@/lib/types";

type View = "library"|"favorites"|"recent"|"setlists"|"import";
const DEMO = `{title: Strada di casa}\n{artist: Brano dimostrativo originale}\n{key: C}\n{capo: 0}\n\n{start_of_verse: Strofa}\n[C]Scende piano il sole e la [G]sera porta via\n[Am]tutte le parole lungo [F]questa strada mia\n{end_of_verse}\n\n{start_of_chorus: Ritornello}\nE torno [C]a casa, seguendo [G]la città\ncon una [Am]melodia che ancora [F]suonerà\n{end_of_chorus}`;

export default function Home() {
  const [data,setData] = useState<StoreData>(EMPTY); const [ready,setReady]=useState(false); const [view,setView]=useState<View>("library");
  const [selected,setSelected]=useState<string>(); const [query,setQuery]=useState(""); const [italian,setItalian]=useState(true); const [steps,setSteps]=useState(0);
  const [live,setLive]=useState(false); const [font,setFont]=useState(22); const [speed,setSpeed]=useState(0); const [toast,setToast]=useState("");
  useEffect(()=>{ const stored=loadStore(); if(!stored.songs.length) stored.songs=[parseChordPro(DEMO,"Demo inclusa")]; setData(stored); setReady(true); navigator.serviceWorker?.register("/sw.js"); },[]);
  useEffect(()=>{ if(ready) saveStore(data); },[data,ready]);
  useEffect(()=>{ if(!live||!speed)return; const id=setInterval(()=>window.scrollBy({top:1,behavior:"auto"}),Math.max(18,160-speed*14)); return()=>clearInterval(id); },[live,speed]);
  const song=data.songs.find(s=>s.id===selected); const list=useMemo(()=>{ const q=query.toLocaleLowerCase("it"); let songs=data.songs;
    if(view==="favorites") songs=songs.filter(s=>data.favorites.includes(s.id)); if(view==="recent") songs=data.recent.map(id=>data.songs.find(s=>s.id===id)).filter(Boolean) as Song[];
    return songs.filter(s=>`${s.title} ${s.artist}`.toLocaleLowerCase("it").includes(q)).sort((a,b)=>a.title.localeCompare(b.title,"it")); },[data,query,view]);
  function update(mutator:(draft:StoreData)=>void){ setData(old=>{const draft=structuredClone(old);mutator(draft);return draft;}); }
  function openSong(id:string){setSelected(id);setSteps(0);update(d=>{d.recent=[id,...d.recent.filter(x=>x!==id)].slice(0,20)});}
  function toggleFavorite(id:string){update(d=>{d.favorites=d.favorites.includes(id)?d.favorites.filter(x=>x!==id):[...d.favorites,id]});}
  function addToSetlist(id:string){const name=prompt("Nome della setlist",data.setlists[0]?.name||"Serata");if(!name)return;update(d=>{let s=d.setlists.find(x=>x.name===name);if(!s){s={id:crypto.randomUUID(),name,songIds:[],createdAt:Date.now()};d.setlists.push(s)}if(!s.songIds.includes(id))s.songIds.push(id)});flash("Aggiunta alla setlist");}
  function flash(message:string){setToast(message);setTimeout(()=>setToast(""),2200)}
  if(!ready)return <main className="loading">Accordo gli strumenti…</main>;
  if(song)return <SongPage song={song} italian={italian} setItalian={setItalian} steps={steps} setSteps={setSteps} favorite={data.favorites.includes(song.id)} toggleFavorite={()=>toggleFavorite(song.id)} addToSetlist={()=>addToSetlist(song.id)} close={()=>{setSelected(undefined);setLive(false)}} live={live} setLive={setLive} font={font} setFont={setFont} speed={speed} setSpeed={setSpeed}/>;
  return <div className="app"><header><div><span className="eyebrow">CANZONIERE PERSONALE</span><h1>Accordi in tasca</h1></div><button className="round" onClick={()=>setView("import")} aria-label="Importa">＋</button></header>
    <nav>{([['library','Libreria'],['favorites','Preferiti'],['recent','Recenti'],['setlists','Setlist']] as [View,string][]).map(([v,label])=><button key={v} className={view===v?'active':''} onClick={()=>setView(v)}>{label}</button>)}</nav>
    {view==="import"?<ImportPanel onCancel={()=>setView("library")} onSongs={songs=>{update(d=>{for(const song of songs){const i=d.songs.findIndex(s=>s.id===song.id);if(i>=0)d.songs[i]={...song,createdAt:d.songs[i].createdAt};else d.songs.push(song)}});flash(`${songs.length} canzoni importate`);setView("library")}}/>:view==="setlists"?<Setlists data={data} openSong={openSong} remove={(setId,songId)=>update(d=>{const s=d.setlists.find(x=>x.id===setId);if(s)s.songIds=s.songIds.filter(x=>x!==songId)})}/>:<><div className="search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca titolo o artista"/></div><div className="count">{list.length} {list.length===1?'canzone':'canzoni'}</div><section className="song-list">{list.map(s=><button className="song-card" key={s.id} onClick={()=>openSong(s.id)}><span className="initial">{s.title[0]}</span><span><strong>{s.title}</strong><small>{s.artist}{s.key?` · ${s.key}`:''}{s.capo?` · Capo ${s.capo}`:''}</small></span><span className="chevron">›</span></button>)}{!list.length&&<div className="empty">Qui è ancora vuoto.<br/>Importa una canzone per iniziare.</div>}</section></>}
    <footer>♪ Tutto salvato su questo dispositivo</footer>{toast&&<div className="toast">{toast}</div>}</div>;
}

function SongPage(p:{song:Song;italian:boolean;setItalian:(v:boolean)=>void;steps:number;setSteps:(v:number)=>void;favorite:boolean;toggleFavorite:()=>void;addToSetlist:()=>void;close:()=>void;live:boolean;setLive:(v:boolean)=>void;font:number;setFont:(v:number)=>void;speed:number;setSpeed:(v:number)=>void}){
 const lines=renderSong(p.song.content,p.steps,p.italian); const displayKey=p.song.key?transposeChord(p.song.key,p.steps):"—"; const key=p.italian?localizeChord(displayKey):displayKey;
 return <main className={p.live?'song-page live':'song-page'} style={{'--song-font':`${p.font}px`} as React.CSSProperties}><div className="song-top"><button onClick={p.close}>‹ Libreria</button><div><button onClick={p.toggleFavorite}>{p.favorite?'★':'☆'}</button><button onClick={p.addToSetlist}>＋ Setlist</button><button onClick={()=>p.setLive(!p.live)}>{p.live?'Esci Live':'Live'}</button></div></div>
   <div className="song-heading"><span className="eyebrow">{p.song.artist}</span><h1>{p.song.title}</h1><p>Tonalità <b>{key}</b>{p.song.capo?<> · Capo <b>{p.song.capo}</b></>:null}</p></div>
   <div className="controls"><div className="segmented"><button className={p.italian?'active':''} onClick={()=>p.setItalian(true)}>Do Re Mi</button><button className={!p.italian?'active':''} onClick={()=>p.setItalian(false)}>C D E</button></div><div className="transpose"><button onClick={()=>p.setSteps(p.steps-1)}>−</button><span>Trasponi {p.steps>0?`+${p.steps}`:p.steps}</span><button onClick={()=>p.setSteps(p.steps+1)}>＋</button></div></div>
   {p.live&&<div className="live-controls"><label>Testo <input type="range" min="18" max="38" value={p.font} onChange={e=>p.setFont(+e.target.value)}/></label><label>Scorrimento <input type="range" min="0" max="10" value={p.speed} onChange={e=>p.setSpeed(+e.target.value)}/></label></div>}
   <article className="chord-sheet">{lines.map((line,i)=>line.type==="blank"?<div className="blank" key={i}/>:line.type==="section"?<h3 key={i}>{line.text}</h3>:<div className="lyric-line" key={i}>{line.segments?.map((seg,j)=><span className="syllable" key={j}>{seg.chord&&<b>{seg.chord}</b>}<span>{seg.lyric||'\u00a0'}</span></span>)}</div>)}</article>
   <p className="source">Fonte: {p.song.sourceUrl?<a href={p.song.sourceUrl} target="_blank">{p.song.source}</a>:p.song.source}</p></main>
}

function ImportPanel({onCancel,onSongs}:{onCancel:()=>void;onSongs:(s:Song[])=>void}){const [tab,setTab]=useState<'paste'|'file'|'url'>('url');const [text,setText]=useState('');const [url,setUrl]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const file=useRef<HTMLInputElement>(null);
 async function go(){setBusy(true);setError('');try{if(tab==='paste')onSongs([parseChordPro(text)]);else if(tab==='file'){const files=Array.from(file.current?.files||[]);onSongs(await Promise.all(files.map(async f=>parseChordPro(await f.text(),f.name))))}else{const items=await importFromUrl(url);onSongs(items.map(x=>parseChordPro(x.content,url,x.sourceUrl)))} }catch(e){setError(e instanceof Error?e.message:'Importazione non riuscita')}finally{setBusy(false)}}
 return <section className="import"><button className="back" onClick={onCancel}>‹ Indietro</button><span className="eyebrow">AGGIUNGI MUSICA</span><h2>Importa canzoni</h2><div className="tabs"><button className={tab==='url'?'active':''} onClick={()=>setTab('url')}>URL / GitHub</button><button className={tab==='file'?'active':''} onClick={()=>setTab('file')}>File</button><button className={tab==='paste'?'active':''} onClick={()=>setTab('paste')}>Incolla</button></div>
 {tab==='url'&&<><label>URL di un file raw o repository GitHub</label><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://github.com/utente/repository"/><p className="hint">Nei repository vengono cercati automaticamente .cho, .chopro, .pro e .crd (massimo 500 file).</p></>}
 {tab==='file'&&<><label>Scegli uno o più file ChordPro</label><input ref={file} type="file" multiple accept=".cho,.chopro,.pro,.crd,text/plain"/></>}
 {tab==='paste'&&<><label>Testo con accordi ChordPro</label><textarea value={text} onChange={e=>setText(e.target.value)} rows={14} placeholder={'{title: Titolo}\n{artist: Artista}\n[C]Testo [G]della canzone'}/></>}
 {error&&<p className="error">{error}</p>}<button className="primary" disabled={busy} onClick={go}>{busy?'Importazione…':'Importa'}</button></section>}

function Setlists({data,openSong,remove}:{data:StoreData;openSong:(id:string)=>void;remove:(a:string,b:string)=>void}){return <section className="setlists"><div className="count">{data.setlists.length} setlist</div>{data.setlists.map(set=><div className="set" key={set.id}><h2>{set.name}</h2>{set.songIds.map(id=>{const s=data.songs.find(x=>x.id===id);return s?<div className="set-row" key={id}><button onClick={()=>openSong(id)}><b>{s.title}</b><small>{s.artist}</small></button><button aria-label="Rimuovi" onClick={()=>remove(set.id,id)}>×</button></div>:null})}</div>)}{!data.setlists.length&&<div className="empty">Apri una canzone e scegli “＋ Setlist”.</div>}</section>}
