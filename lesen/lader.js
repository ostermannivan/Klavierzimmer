// Holt die grossen Dateien in Stuecken und behaelt sie im Geraet.
const hier=new URL('./',import.meta.url).href,echt=self.fetch.bind(self);
let dbV;const oeffne=()=>dbV||=new Promise(r=>{try{const q=indexedDB.open('klavierzimmer-lesen',1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const dbTu=async(art,f)=>{const db=await oeffne();return new Promise(r=>{if(!db)return r();try{const t=db.transaction('d',art),q=f(t.objectStore('d'));t.oncomplete=()=>r(q.result);t.onerror=t.onabort=()=>r()}catch{r()}})};
let paketV;export const paket=()=>paketV||=echt(hier+'paket.json',{cache:'no-cache'}).then(a=>a.json());
let da=0;
async function stueck([n,groesse,marke],melde,nurVorrat){
  const k=n+'#'+marke;
  if(nurVorrat&&await dbTu('readonly',s=>s.getKey(k))){da+=groesse;melde?.(da);return}
  const alt=await dbTu('readonly',s=>s.get(k));
  if(alt&&alt.byteLength===groesse)return new Uint8Array(alt);
  for(let v=0;;v++)try{
    const a=await echt(hier+n+'?'+marke);if(!a.ok)throw Error(a.status);
    const u=new Uint8Array(groesse);let o=0;
    if(a.body){const l=a.body.getReader();for(;;){const{done,value}=await l.read();if(done)break;u.set(value,o);o+=value.length;melde?.(da+o)}}
    else{const b=new Uint8Array(await a.arrayBuffer());u.set(b);o=b.length}
    if(o!==groesse)throw Error('unvollstaendig');
    da+=o;await dbTu('readwrite',s=>s.put(u.buffer,k));return u;
  }catch(e){if(v>1)throw Error('LADEN '+n+': '+e.message)}
}
export async function datei(name){
  const d=(await paket()).dateien[name];if(d.length===1)return stueck(d[0]);
  const u=new Uint8Array(d.reduce((s,x)=>s+x[1],0));let o=0;for(const x of d){u.set(await stueck(x),o);o+=x[1]}return u;
}
export async function vorrat(melde){const p=await paket(),gilt=new Set(Object.values(p.dateien).flat().map(x=>x[0]+'#'+x[2]));
  for(const k of await dbTu('readonly',s=>s.getAllKeys())||[])if(!gilt.has(k))await dbTu('readwrite',s=>s.delete(k)); // alte Fassungen
  for(const d of Object.values(p.dateien))for(const x of d)await stueck(x,g=>melde(g,p.gesamt),true)}
// Pyodide holt sich seine Dateien selbst und bekommt sie hier aus dem Vorrat
export async function lenkeUm(){const p=await paket();self.fetch=async(u,o)=>{const n=String(u.url||u).split('/').pop();
  if(p.dateien[n])return new Response(await datei(n),{headers:{'content-type':n.endsWith('.wasm')?'application/wasm':n.endsWith('.json')?'application/json':'application/octet-stream'}});return echt(u,o)}}
