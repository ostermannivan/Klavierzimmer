// Liest Noten aus Bildern. Laeuft im Hintergrund, alles bleibt auf dem Geraet.
// Erkennung: homr (https://github.com/liebharc/homr, AGPL-3.0), Modelle CC BY-SA 4.0.
import {loadPyodide} from './pyodide.mjs?3';
import {datei,vorrat,lenkeUm} from './lader.js?3';
const hier=new URL('./',import.meta.url).href;
const sag=(art,x={})=>postMessage({art,...x});
let py,schritt='start';

/* ---------- Mehrere Rechner nebeneinander ---------- */
let rechner=[],schlange=[],lfd=0;const offen=new Map();
function stelleEin(n){while(rechner.length<n){const r={w:new Worker(new URL('rechner.js?3',import.meta.url),{type:'module'}),frei:true,mb:0};
  r.w.onmessage=e=>{const m=e.data,a=offen.get(m.nr);if(!a)return;if(m.teil!=null){a.teil=m.teil;stand();return}
    offen.delete(m.nr);r.frei=true;r.mb=m.mb;zeiten[a.m.art+(a.m.name||'')]=(zeiten[a.m.art+(a.m.name||'')]||0)+(m.ms||0);
    if(m.fehler)a.nein(Error(m.fehler));else a.ja(m.wert);teileZu()};
  r.w.onerror=e=>{for(const[nr,a]of offen)if(a.r===r){offen.delete(nr);a.nein(Error('LADEN '+(e.message||'rechner')))}};
  rechner.push(r)}}
function teileZu(){for(const r of rechner)if(r.frei&&schlange.length){const a=schlange.shift();a.r=r;r.frei=false;offen.set(a.m.nr,a);r.w.postMessage(a.m)}}
const gib=m=>new Promise((ja,nein)=>{schlange.push({m:{...m,nr:++lfd},ja,nein,teil:0});teileZu()});
let zeiten={},felder=0,felderSoll=1,zeilen=0,zeilenSoll=0;
function stand(){sag('zeile',{soll:zeilenSoll,zeile:zeilen,teil:[...offen.values()].reduce((s,a)=>s+a.teil,0)})}
self.felderZahl=n=>{felderSoll=Math.max(1,n);felder=0};
self.zeilenZahl=n=>{zeilenSoll=n;zeilen=0;stand()};
const modellVon=n=>n.startsWith('segnet')?'segnet.onnx':n.startsWith('numbers')?'numbers.onnx':n.startsWith('staff_pieces')?'pieces.onnx':'relations.onnx';
self.ortRechne=async(n,ein)=>{const name=modellVon(n),r=await gib({art:'modell',name,ein});if(name==='segnet.onnx')sag('suche',{teil:Math.min(1,++felder/felderSoll)});return r};
self.ortZeile=async x=>{const r=await gib({art:'zeile',x});zeilen++;stand();return r};
const speicher=()=>`Python ${Math.round((py?._module?.HEAP8?.length||0)/1048576)} MB, Rechner ${rechner.map(r=>r.mb).join('+')} MB`;

/* ---------- Ablauf ---------- */
async function bereit(n){
  stelleEin(n);if(py)return;
  schritt='laden';await vorrat((geladen,gesamt)=>sag('laden',{geladen,gesamt}));
  schritt='python';await lenkeUm();
  py=await loadPyodide({indexURL:hier,stdout:t=>self.laut&&console.log(t),stderr:t=>self.laut&&console.log(t)});
  await py.loadPackage(['numpy','opencv-python','typing-extensions','pillow'],{messageCallback(){},checkIntegrity:false});
  py.unpackArchive(await datei('homr.zip'),'zip',{extractDir:'/home/pyodide'});
  await py.runPythonAsync('import lesen');
}
onmessage=async e=>{
  const m=e.data;if(m.laut)self.laut=true;
  try{
    if(m.art==='neu'){await bereit(m.rechner||1);schritt='neu';py.runPython('lesen.neu()');sag('neu')}
    if(m.art==='seite'){schritt='seite '+(m.nr+1);zeiten={};
      const pfad=`/tmp/s${m.nr}.png`;py.FS.writeFile(pfad,new Uint8Array(m.bild));
      const n=await py.runPythonAsync(`await lesen.seite(${JSON.stringify(pfad)})`);
      py.FS.unlink(pfad);sag('seite',{nr:m.nr,stimmen:n,speicher:speicher(),zeiten})}
    if(m.art==='fertig'){schritt='fertig';py.globals.set('titel',m.titel);sag('fertig',{xml:py.runPython('lesen.fertig(titel)')})}
  }catch(x){console.error(x);sag('fehler',{text:String(x&&x.message||x),bei:schritt,speicher:speicher()})}
};
sag('da');
