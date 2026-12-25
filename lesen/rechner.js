// Ein Rechner: fuehrt die KI-Modelle aus. Es laufen mehrere davon nebeneinander.
import * as ort from './ort.js?3';
import {datei} from './lader.js?3';
// Gemeinsamer Speicher wird auf dem iPad in voller Hoechstgroesse reserviert. Die ueblichen 4 GB
// lehnt es mit "Out of memory" ab, gebraucht wird weit weniger als 1 GB.
let mem=null;
self.ortSpeicher=()=>{let f;for(const maximum of[16384,12288,8192])try{return mem=new WebAssembly.Memory({initial:256,maximum,shared:true})}catch(e){f=e}throw f};
const sitz=new Map();
async function sitzung(n){
  if(!ort.env.wasm.wasmBinary){ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=(await datei('ort.wasm')).buffer}
  if(!sitz.has(n))sitz.set(n,await ort.InferenceSession.create(await datei(n),{executionProviders:['wasm'],graphOptimizationLevel:'all',enableCpuMemArena:false,enableMemPattern:false}));
  return sitz.get(n);
}
const argmax=a=>{let b=0;for(let i=1;i<a.length;i++)if(a[i]>a[b])b=i;return b};
const frei=t=>t.dispose?.();
async function rechne(name,ein){
  const s=await sitzung(name),f={};for(const[k,d,m]of ein)f[k]=new ort.Tensor('float32',d,m);
  const r=await s.run(f);return s.outputNames.map(k=>({data:r[k].data.slice(),dims:Array.from(r[k].dims)}));
}
async function zeile(x,melde){
  const enc=await sitzung('encoder.onnx'),dec=await sitzung('decoder.onnx');
  const kontext=(await enc.run({input:new ort.Tensor('float32',x,[1,1,256,1280])})).output;
  const kurz=new ort.Tensor('float32',kontext.data.slice(0,512),[1,1,512]);
  const i64=v=>new ort.Tensor('int64',BigInt64Array.of(BigInt(v)),[1,1]);
  let cache=Array.from({length:32},()=>new ort.Tensor('float32',new Float32Array(0),[1,8,0,64]));
  let r=1,p=0,l=0,a=0,s=0;const tokens=[],orte=[];
  for(let i=0;i<608;i++){
    const f={rhythms:i64(r),pitchs:i64(p),lifts:i64(l),articulations:i64(a),slurs:i64(s),context:i?kurz:kontext,cache_len:new ort.Tensor('int64',BigInt64Array.of(BigInt(i)),[1])};
    cache.forEach((c,k)=>f['cache_in'+k]=c);
    const o=await dec.run(f);cache.forEach(frei);cache=cache.map((_,k)=>o['cache_out'+k]);
    r=argmax(o.out_rhythms.data);if(r===2)break;
    p=argmax(o.out_pitchs.data);l=argmax(o.out_lifts.data);a=argmax(o.out_articulations.data);s=argmax(o.out_slurs.data);
    tokens.push(r,p,l,argmax(o.out_positions.data),a,s);orte.push(...o.attention.data);
    if(i%12===0)melde(Math.min(.97,i/300));
  }
  return{tokens:Int32Array.from(tokens),orte:Float32Array.from(orte)};
}
onmessage=async e=>{const m=e.data,t=performance.now();
  try{const wert=m.art==='zeile'?await zeile(m.x,teil=>postMessage({nr:m.nr,teil})):await rechne(m.name,m.ein);
    postMessage({nr:m.nr,wert,ms:performance.now()-t,mb:Math.round(mem.buffer.byteLength/1048576)})}
  catch(x){postMessage({nr:m.nr,fehler:String(x?.message||x),mb:Math.round((mem?.buffer.byteLength||0)/1048576)})}};
