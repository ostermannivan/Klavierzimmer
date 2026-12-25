// Liest Noten aus Bildern. Laeuft im Hintergrund, alles bleibt auf dem Geraet.
// Erkennung: homr (https://github.com/liebharc/homr, AGPL-3.0), Modelle CC BY-SA 4.0.
import * as ort from './ort.js';
import {loadPyodide} from './pyodide.mjs';

const hier=new URL('./',import.meta.url).href;
const sag=(art,x={})=>postMessage({art,...x});
let paket,py,phase=0;

/* ---------- Grosse Dateien: in Stuecken laden, dann im Geraet behalten ---------- */
const db=await new Promise(r=>{try{const q=indexedDB.open('klavierzimmer-lesen',1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const dbTu=(art,f)=>new Promise(r=>{if(!db)return r();try{const t=db.transaction('d',art),q=f(t.objectStore('d'));t.oncomplete=()=>r(q.result);t.onerror=t.onabort=()=>r()}catch{r()}});
let geladen=0;
async function stueck(n,groesse){
  const alt=await dbTu('readonly',s=>s.get(n));
  if(alt&&alt.byteLength===groesse){geladen+=groesse;sag('laden',{geladen,gesamt:paket.gesamt});return new Uint8Array(alt)}
  for(let v=0;;v++)try{
    const a=await echtesFetch(hier+n);if(!a.ok)throw Error(a.status);
    const teile=[];let da=0;
    if(a.body){const l=a.body.getReader();for(;;){const{done,value}=await l.read();if(done)break;teile.push(value);da+=value.length;sag('laden',{geladen:geladen+da,gesamt:paket.gesamt})}}
    else{const b=new Uint8Array(await a.arrayBuffer());teile.push(b);da=b.length}
    if(da!==groesse)throw Error('unvollstaendig');
    const u=new Uint8Array(groesse);let o=0;for(const t of teile){u.set(t,o);o+=t.length}
    geladen+=da;await dbTu('readwrite',s=>s.put(u.buffer,n));return u;
  }catch(e){if(v>1)throw Error('LADEN '+n+': '+e.message)}
}
const echtesFetch=self.fetch.bind(self);
async function datei(name){
  const d=paket.dateien[name];if(d.length===1)return stueck(...d[0]);
  const u=new Uint8Array(d.reduce((s,x)=>s+x[1],0));let o=0;for(const x of d){u.set(await stueck(...x),o);o+=x[1]}return u;
}
// Pyodide holt sich seine Dateien selbst; hier bekommt es sie aus dem Vorrat.
self.fetch=async(u,o)=>{const n=String(u.url||u).split('/').pop();
  if(paket&&paket.dateien[n])return new Response(await datei(n),{headers:{'content-type':n.endsWith('.wasm')?'application/wasm':n.endsWith('.json')?'application/json':'application/octet-stream'}});
  return echtesFetch(u,o)};

/* ---------- Rechnen ---------- */
const sitz=new Map();
const modellVon=n=>n.startsWith('segnet')?'segnet.onnx':n.startsWith('numbers')?'numbers.onnx':n.startsWith('staff_pieces')?'pieces.onnx':n.startsWith('staff_rel')?'relations.onnx':n;
async function sitzung(n){
  if(!sitz.has(n)){sitz.set(n,await ort.InferenceSession.create(await datei(n),{executionProviders:['wasm'],graphOptimizationLevel:'all'}))}
  return sitz.get(n);
}
async function weg(n){const s=sitz.get(n);if(s){sitz.delete(n);await s.release()}}
let felder=0,felderSoll=1,zeile=0,zeilenSoll=0;
self.ortRechne=async(name,ein)=>{
  const n=modellVon(name),s=await sitzung(n),f={};
  for(const[k,d,m]of ein)f[k]=new ort.Tensor('float32',d,m);
  const r=await s.run(f);
  if(n==='segnet.onnx'){felder+=ein[0][2][0];sag('suche',{teil:Math.min(1,felder/felderSoll)})}
  return s.outputNames.map(k=>({data:r[k].data,dims:Array.from(r[k].dims)}));
};
self.zeilenZahl=n=>{zeilenSoll=n;sag('zeilen',{soll:n})};
const argmax=a=>{let b=0;for(let i=1;i<a.length;i++)if(a[i]>a[b])b=i;return b};
self.ortZeile=async x=>{
  await weg('segnet.onnx');
  const enc=await sitzung('encoder.onnx'),dec=await sitzung('decoder.onnx');
  const kontext=(await enc.run({input:new ort.Tensor('float32',x,[1,1,256,1280])})).output;
  const kurz=new ort.Tensor('float32',kontext.data.slice(0,512),[1,1,512]);
  const i64=v=>new ort.Tensor('int64',BigInt64Array.of(BigInt(v)),[1,1]);
  let cache=Array.from({length:32},()=>new ort.Tensor('float32',new Float32Array(0),[1,8,0,64]));
  let r=1,p=0,l=0,a=0,s=0;const tokens=[],orte=[];
  for(let i=0;i<608;i++){
    const f={rhythms:i64(r),pitchs:i64(p),lifts:i64(l),articulations:i64(a),slurs:i64(s),context:i?kurz:kontext,cache_len:new ort.Tensor('int64',BigInt64Array.of(BigInt(i)),[1])};
    cache.forEach((c,k)=>f['cache_in'+k]=c);
    const o=await dec.run(f);cache=cache.map((_,k)=>o['cache_out'+k]);
    r=argmax(o.out_rhythms.data);if(r===2)break;
    p=argmax(o.out_pitchs.data);l=argmax(o.out_lifts.data);a=argmax(o.out_articulations.data);s=argmax(o.out_slurs.data);
    tokens.push(r,p,l,argmax(o.out_positions.data),a,s);orte.push(...o.attention.data);
    if(i%12===0)sag('zeile',{zeile,soll:zeilenSoll,teil:Math.min(.97,i/220)});
  }
  zeile++;sag('zeile',{zeile,soll:zeilenSoll,teil:0});
  return{tokens:Int32Array.from(tokens),orte:Float32Array.from(orte)};
};

/* ---------- Ablauf ---------- */
async function bereit(){
  if(py)return;
  paket=await(await echtesFetch(hier+'paket.json')).json();
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=(await datei('ort.wasm')).buffer;
  py=await loadPyodide({indexURL:hier,stdout:t=>self.laut&&console.log(t),stderr:t=>self.laut&&console.log(t)});
  await py.loadPackage(['numpy','opencv-python','typing-extensions','pillow'],{messageCallback(){},checkIntegrity:false});
  py.unpackArchive(await datei('homr.zip'),'zip',{extractDir:'/home/pyodide'});
  await py.runPythonAsync('import lesen');
  // Den Rest schon jetzt holen, damit der Balken nur einmal laeuft
  for(const n of['segnet.onnx','relations.onnx','pieces.onnx','encoder.onnx','decoder.onnx','numbers.onnx'])await datei(n);
}
onmessage=async e=>{
  const m=e.data;self.laut=m.laut;
  try{
    if(m.art==='bereit'){await bereit();sag('bereit')}
    if(m.art==='neu'){await bereit();py.runPython('lesen.neu()');sag('neu')}
    if(m.art==='seite'){
      felder=0;zeile=0;zeilenSoll=0;felderSoll=6*Math.ceil(1920*m.h/m.b/320); // Bilder werden auf 1920 Punkte Breite gebracht
      const pfad=`/tmp/s${m.nr}.png`;py.FS.writeFile(pfad,new Uint8Array(m.bild));
      const n=await py.runPythonAsync(`await lesen.seite(${JSON.stringify(pfad)})`);
      py.FS.unlink(pfad);sag('seite',{nr:m.nr,stimmen:n});
    }
    if(m.art==='fertig'){py.globals.set('titel',m.titel);const x=py.runPython('lesen.fertig(titel)');sag('fertig',{xml:x})}
  }catch(x){console.error(x);sag('fehler',{text:String(x&&x.message||x)})}
};
sag('da');
