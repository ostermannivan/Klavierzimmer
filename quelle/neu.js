/* ---------- Lernstand ---------- */
const heute=(v=0)=>{const d=new Date();d.setDate(d.getDate()-v);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let tage={};try{tage=JSON.parse(localStorage.getItem('kz-tage')||'{}')}catch{}
function uebezeit(ms){if(ms<2000)return;tage[heute()]=(tage[heute()]||0)+ms/1000;try{localStorage.setItem('kz-tage',JSON.stringify(tage))}catch{}}
// Pro Hand und Takt ein Wert von 0 bis 1, die letzte Runde zählt am meisten
function werte(){
  if(!lauf||lauf.art==='vor'||!stueck)return;
  if(!lauf.gutTakt.size&&!lauf.proTakt.size)return;
  const h=E().hand,st=stueck.stand||={},b=st[h]||={};
  for(const t of new Set([...lauf.gutTakt.keys(),...lauf.proTakt.keys()])){const g=lauf.gutTakt.get(t)||0,f=lauf.proTakt.get(t)||0;if(g+f<1)continue;const w=g/(g+f);b[t]=b[t]==null?w:b[t]*.4+w*.6}
  lauf.gutTakt=new Map();
}
const taktStand=(o,i)=>o.stand?.b?.[i];
const stufe=w=>w==null?'':w>=.9?'gut':w>=.6?'halb':'schwach';
const sitzen=o=>Array.from({length:o.anzahl||0},(_,i)=>i).filter(i=>taktStand(o,i)>=.9).length;
const streifen=o=>`<div class="streifen" aria-hidden="true">${Array.from({length:Math.min(o.anzahl||0,48)},(_,i)=>{const n=o.anzahl,k=n>48?Math.floor(i*n/48):i,s=stufe(taktStand(o,k));return`<i class="${s==='schwach'?'halb':s}"></i>`}).join('')}</div>`;
function schwierigeStelle(){ // die schwächsten bis zu vier Takte am Stück
  const st=stueck.stand?.[E().hand]||{};if(!Object.keys(st).length)return null;let best=null;const n=Math.min(4,takte.length);
  for(let a=0;a+n<=takte.length;a++){let s=0,k=0;for(let i=a;i<a+n;i++)if(st[i]!=null){s+=1-st[i];k++}if(k&&s>.02&&(!best||s>best.s))best={a,b:a+n-1,s}}
  if(!best)return null;while(best.b>best.a&&!(1-(st[best.a]??1)>.02))best.a++;while(best.b>best.a&&!(1-(st[best.b]??1)>.02))best.b--;return[best.a,best.b];
}
function uebeSchwierige(){
  stopp();const s=schwierigeStelle();if(!s){meldung('Spiel das Stück erst einmal durch. Dann weiß die App, wo es hakt.',5000);return}
  E().schleife=s;E().modus='warten';E().bpm=Math.max(20,Math.round(stueck.grund*.7));lagen();stelleAuf(startQ());merkeStueck();zeigeStand();start();
}

/* ---------- Startseite ---------- */
const FARBEN=['#ffd3e2','#bfeae4','#dcd2fa','#ffe08a','#ffc9b0','#c5e3ff'];
const farbeVon=id=>FARBEN[[...id].reduce((s,c)=>(s*31+c.charCodeAt(0))>>>0,7)%FARBEN.length];
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let filter='alle',imHeim=true;
async function zeigeHeim(){
  stopp();imHeim=true;$('heim').hidden=false;document.body.classList.remove('pruefen');
  const vorher=stueck;let neuGeladen=false;for(const o of await alle())if(!o.anzahl){try{await ladeStueck(o);o.bild&&await sichere(o);neuGeladen=true}catch{}}
  if(neuGeladen&&vorher)await ladeStueck(vorher);
  const l=(await alle()).sort((a,b)=>(b.zuletzt||b.neu||0)-(a.zuletzt||a.neu||0)),w=l.find(o=>o.id===stueck?.id)||l[0];
  const n=sitzen(w),z=w.anzahl||0,schwer=w.stand&&Object.values(w.stand).some(h=>Object.values(h).some(x=>x<.9));
  $('held').innerHTML=`<div><h2>${esc(w.titel)}</h2>${streifen(w)}<p>${w.stand?.b?`${n} von ${z} Takten sitzen mit beiden Händen.`:'Noch nicht mit beiden Händen gespielt.'}</p><div class="knoepfe"><button id="weiterueben">${w.zuletzt?'Weiter üben':'Loslegen'}</button>${schwer?'<button id="schwer" class="zweit">Schwierige Stelle</button>':''}</div></div><div class="bild">${w.bild?`<img alt="" src="${w.bild}">`:''}</div>`;
  $('weiterueben').onclick=()=>oeffne(w);if(schwer)$('schwer').onclick=async()=>{if(await oeffne(w))uebeSchwierige()};
  const min=v=>Math.round((tage[heute(v)]||0)/60),wt=(new Date().getDay()+6)%7,summe=Array.from({length:wt+1},(_,i)=>min(i)).reduce((a,b)=>a+b,0),hm=min(0);
  $('wochentitel').textContent=`${summe} Minuten diese Woche`;$('wochentext').textContent=hm>=S.ziel?`Heute ${hm} Minuten. Dein Tagesziel ist geschafft.`:`Heute ${hm} von ${S.ziel} Minuten.`;
  const mx=Math.max(S.ziel,...Array.from({length:wt+1},(_,i)=>min(i)));
  $('tage').innerHTML=['Mo','Di','Mi','Do','Fr','Sa','So'].map((t,i)=>{const m=i<=wt?min(wt-i):0;return`<div class="${i===wt?'heute':''}"><i class="${m?'':'leer'}" style="height:${m/mx*66}%" title="${m} Minuten"></i>${t}</div>`}).join('');
  $('filter').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===filter));
  const zeige=l.filter(o=>filter==='alle'||(o.status||'uebe')===filter);
  $('karten').innerHTML=zeige.length?'':'<p>Hier ist noch kein Stück.</p>';
  for(const o of zeige){const k=document.createElement('div');k.className='karte';
    k.innerHTML=`<button class="deckel" style="background:${farbeVon(o.id)}" aria-label="${esc(o.titel)} öffnen">${o.bild?`<img alt="" src="${o.bild}">`:''}</button><div class="titel"><b>${esc(o.titel)}</b><button aria-label="Mehr zu ${esc(o.titel)}">⋯</button></div>${streifen(o)}<small>${o.zweifel?`${o.zweifel===1?'1 Takt':o.zweifel+' Takte'} bitte prüfen`:o.status==='kann'?'Kann ich':o.stand?.b?`${sitzen(o)} von ${o.anzahl} Takten sitzen`:'Neu'}</small>`;
    k.querySelector('.deckel').onclick=()=>oeffne(o);k.querySelector('.titel button').onclick=()=>stueckMenue(o);$('karten').append(k)}
}
$('filter').onclick=e=>{if(e.target.dataset.v){filter=e.target.dataset.v;zeigeHeim()}};
$('bib').onclick=()=>{merkeStueck();zeigeHeim()};
function stueckMenue(o){
  const d=$('dstueck');$('sname').value=o.titel;$('sloeschen').textContent='Stück löschen';$('sloeschen').hidden=o.id.startsWith('beispiel');
  $('stempo').value=o.grund||90;const status=()=>$('sstatus').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===(o.status||'uebe')));status();
  $('sstatus').onclick=e=>{if(e.target.dataset.v){o.status=e.target.dataset.v;status()}};
  $('spruefen').onclick=async()=>{await fertig();if(await oeffne(o))pruefen()};
  $('ssichern').hidden=window.top!==window;$('ssichern').onclick=()=>{const a=document.createElement('a'),z=new Uint8Array(o.daten)[0]===0x50;a.href=URL.createObjectURL(new Blob([o.daten]));a.download=o.titel+(z?'.mxl':'.musicxml');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};
  const fertig=async()=>{o.titel=$('sname').value.trim()||o.titel;const g=Math.round(+$('stempo').value);if(g>=20&&g<=300&&g!==o.grund){o.einst&&(o.einst.bpm=Math.round(o.einst.bpm*g/o.grund));o.grund=o.grundFest=g;if(stueck?.id===o.id)Object.assign(stueck,{grund:g,grundFest:g,einst:o.einst})}if(stueck?.id===o.id){stueck.titel=o.titel;stueck.status=o.status;$('bib').textContent=o.titel}await sichere(o);d.close();await zeigeHeim()};
  $('sfertig').onclick=fertig;let sicher=false;
  $('sloeschen').onclick=async()=>{if(!sicher){sicher=true;$('sloeschen').textContent='Wirklich löschen? Noch einmal tippen';return}
    await loesche(o.id);await loesche('bilder-'+o.id);d.close();if(stueck?.id===o.id){stueck=null;await ladeStueck((await alle())[0])}zeigeHeim()};
  d.showModal();
}
async function oeffne(o){try{if(stueck?.id!==o.id)await ladeStueck(o);imHeim=false;$('heim').hidden=true;document.body.classList.remove('pruefen');neuSatz();zeigeStand();return true}catch(e){meldung(e.message||'Die Datei ließ sich nicht öffnen.',6000);return false}}

/* ---------- Einlesen: PDF und Foto ---------- */
let auftrag=null;
$('einlesen').onclick=()=>{if(auftrag)return meldung('Es wird gerade schon ein Stück eingelesen.');$('datei').click()};
$('datei').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(f.length)await nimmDateien(f)};
const istPdf=k=>k[0]===0x25&&k[1]===0x50&&k[2]===0x44&&k[3]===0x46;
async function nimmDateien(f){
  const titel=f[0].name.replace(/\.[^.]+$/,'').replace(/_/g,' ');
  if(/\.(musicxml|mxl|xml)$/i.test(f[0].name)){try{await neuesStueck(titel,await f[0].arrayBuffer())}catch(e){meldung(e.message,7000)}return}
  if(auftrag)return meldung('Es wird gerade schon ein Stück eingelesen.');
  await liesEin(titel,f);
}
async function neuesStueck(titel,daten,mehr={}){
  const alt=stueck,o={id:'s'+Date.now(),titel,daten,neu:Date.now(),...mehr};
  try{if(new Uint8Array(daten)[0]===0x50)o.daten=await entpacke(daten);await ladeStueck(o)}catch(e){if(alt)await ladeStueck(alt);throw e}
  await sichere(o);imHeim=false;$('heim').hidden=true;neuSatz();return o;
}
async function entpacke(buf){ // .mxl ist ein ZIP mit einer Notendatei darin
  try{const u=new Uint8Array(buf),v=new DataView(buf);let e=u.length-22;while(e>0&&v.getUint32(e,true)!==0x06054b50)e--;
    let p=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i--;){const art=v.getUint16(p+10,true),gr=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),n=new TextDecoder().decode(u.subarray(p+46,p+46+nl)),o=v.getUint32(p+42,true);
      if(/\.(xml|musicxml)$/i.test(n)&&!/^META-INF/i.test(n)){const s=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),d=u.slice(s,s+gr);return art?await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer():d.buffer}
      p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}}catch{}
  return buf;
}
const blobVon=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
async function seitenVon(dateien){ // zählt die Seiten und zeichnet jede erst, wenn sie dran ist
  const holer=[],auf=[];
  const mal=async(b,h,f)=>{const c=document.createElement('canvas');c.width=b;c.height=h;const x=c.getContext('2d',{alpha:false});x.fillStyle='#fff';x.fillRect(0,0,b,h);await f(x);
    const png=await(await blobVon(c,'image/png')).arrayBuffer(),k=document.createElement('canvas');k.width=1200;k.height=Math.round(h*1200/b);k.getContext('2d').drawImage(c,0,0,k.width,k.height);
    const klein=await(await blobVon(k,'image/jpeg',.8)).arrayBuffer();c.width=c.height=k.width=k.height=1;return{png,b,h,klein}};
  for(const d of dateien){const buf=await d.arrayBuffer();
    if(istPdf(new Uint8Array(buf))){
      const pdf=await import('./lesen/pdf.js');pdf.GlobalWorkerOptions.workerSrc=new URL('lesen/pdf.worker.js',location.href).href;
      const doc=await pdf.getDocument({data:buf,wasmUrl:new URL('lesen/',location.href).href}).promise;auf.push(()=>doc.loadingTask.destroy());
      for(let i=1;i<=doc.numPages;i++)holer.push(async()=>{const s=await doc.getPage(i),v0=s.getViewport({scale:1}),v=s.getViewport({scale:1920/v0.width});
        const r=await mal(Math.round(v.width),Math.round(v.height),x=>s.render({canvasContext:x,canvas:x.canvas,viewport:v}).promise);s.cleanup();return r});
    }else holer.push(async()=>{let bm;try{bm=await createImageBitmap(new Blob([buf],{type:d.type}),{imageOrientation:'from-image'})}catch{throw Error(`„${d.name}“ ist weder ein PDF noch ein lesbares Bild.`)}
      const f=Math.min(1,2600/Math.max(bm.width,bm.height)*(bm.height>bm.width?1.3:1)),r=await mal(Math.round(bm.width*f),Math.round(bm.height*f),async x=>x.drawImage(bm,0,0,x.canvas.width,x.canvas.height));bm.close();return r});
  }
  return{n:holer.length,hole:i=>holer[i](),zu:()=>auf.forEach(f=>f())};
}
function auftragStand(t,anteil){$('auftrag').hidden=!t;if(t){$('auftragtext').textContent=t;$('auftrag').querySelector('i').style.width=Math.round(anteil*100)+'%'}}
function starteArbeiter(){
  const w=new Worker(new URL('lesen/arbeiter.js?3',location.href),{type:'module'}),warten=[];
  const a={w,melde:()=>{},ende(){w.terminate();warten.splice(0).forEach(x=>x.nein(Error('ABBRUCH')))},
    frage:(m,bis,t)=>new Promise((ja,nein)=>{warten.push({bis,ja,nein});if(m)w.postMessage(m,t||[])})};
  w.onmessage=e=>{const m=e.data;if(m.art==='fehler'){warten.splice(0).forEach(x=>x.nein(Object.assign(Error(m.text),{bei:m.bei,speicher:m.speicher})));return}const i=warten.findIndex(x=>x.bis===m.art);if(i>=0)warten.splice(i,1)[0].ja(m);else a.melde(m)};
  w.onerror=e=>warten.splice(0).forEach(x=>x.nein(Error('LADEN '+(e.message||''))));
  return a;
}
async function liesEin(titel,dateien,rechner){
  if(window.top!==window)return meldung('Das hier ist nur die Vorschau. Noten einlesen und Klavier verbinden gehen erst, wenn die App auf deiner eigenen Adresse liegt.',9000);
  let schloss,seiten,nochmal=false;auftrag={ab:false};const a0=auftrag;
  rechner||=S.rechner||((navigator.hardwareConcurrency||4)>=4?3:2); // so viele Seitenteile gleichzeitig
  try{localStorage.setItem('kz-liest',rechner)}catch{}
  try{
    auftragStand(`„${titel}“ wird vorbereitet …`,.01);
    seiten=await seitenVon(dateien);const bilder=[];
    if(a0.ab)return;
    navigator.wakeLock?.request('screen').then(w=>{if(auftrag===a0)schloss=w;else w.release()}).catch(()=>{});try{navigator.storage?.persist?.()}catch{}
    const a=a0.a=starteArbeiter();let nr=0;const n=seiten.n;
    const stand=x=>auftragStand(`„${titel}“ wird gelesen, Seite ${nr+1} von ${n}. Lass die App dabei offen.`,.06+.94*(nr+x)/n);
    a.melde=m=>{if(m.art==='laden')auftragStand(`Notenerkennung wird geladen: ${Math.round(m.geladen/1e6)} von ${Math.round(m.gesamt/1e6)} MB. Das ist nur beim ersten Mal nötig.`,m.geladen/m.gesamt);
      if(m.art==='suche')stand(m.teil*.3);if(m.art==='zeile')stand(.3+.7*Math.min(1,(m.zeile+m.teil)/(m.soll||1)))};
    await a.frage(null,'da');await a.frage({art:'neu',rechner},'neu');
    let gefunden=0;
    for(;nr<n;nr++){stand(0);const s=await seiten.hole(nr),r=await a.frage({art:'seite',nr,bild:s.png,b:s.b,h:s.h},'seite',[s.png]);if(r.stimmen)bilder.push(s.klein);gefunden+=r.stimmen;console.info('Seite',nr+1,r.speicher,r.zeiten)}
    if(!gefunden)throw Error('KEINE');
    const {xml}=await a.frage({art:'fertig',titel},'fertig');a.ende();
    const {text,zweifel}=ordneXml(xml),daten=new TextEncoder().encode(text).buffer,warHeim=imHeim;
    const o={id:'s'+Date.now(),titel,daten,neu:Date.now(),zweifel,gelesen:true};
    await sichere({id:'bilder-'+o.id,seiten:bilder});
    if(warHeim&&!document.querySelector('dialog[open]')){await ladeStueck(o);await sichere(stueck);await oeffne(stueck);await pruefen()}
    else{await sichere(o);meldung(`„${titel}“ ist eingelesen. Du findest es bei deinen Stücken.`,8000);if(imHeim)zeigeHeim()}
  }catch(e){
    if(!a0.ab){console.warn(e);const t=String(e.message),eng=/memory|alloc|speicher/i.test(t);
      if(eng&&rechner>1)nochmal=true; // sparsamer noch einmal versuchen
      else meldung((t==='KEINE'?'Auf den Seiten habe ich keine Notenzeilen gefunden. Fotografiere das Blatt gerade, hell und ganz im Bild.':/weder ein PDF/.test(t)?t:(/LADEN|fetch|import/i.test(t)?'Die Notenerkennung ließ sich nicht laden. Prüfe die Internetverbindung und versuche es noch einmal.':'Das Einlesen hat nicht geklappt.')+` Technischer Hinweis für Claude: ${t.trim().split('\n').at(-1).slice(0,160)} (${e.bei||'Vorbereitung'}${e.speicher?', '+e.speicher:''})`),45000)}
  }finally{a0.a?.ende();try{seiten?.zu()}catch{}try{localStorage.removeItem('kz-liest')}catch{}if(auftrag===a0){auftrag=null;auftragStand('')}try{schloss?.release()}catch{}}
  if(nochmal&&!a0.ab)return liesEin(titel,dateien,1);
}
function nachAbsturz(){ // Seite wurde beim Einlesen vom System beendet: ab jetzt sparsamer
  let n;try{n=+localStorage.getItem('kz-liest');localStorage.removeItem('kz-liest')}catch{}
  if(!n)return;S.rechner=1;merke();meldung('Das letzte Einlesen wurde unterbrochen. Starte es bitte noch einmal, die App arbeitet jetzt sparsamer und dafür langsamer.',15000);
}
$('abbruch').onclick=()=>{if(auftrag){auftrag.ab=true;auftrag.a?.ende();auftrag=null;auftragStand('')}};

/* ---------- Notentext: Kennungen, zweifelhafte Takte, Korrekturen ---------- */
const xmlLesen=t=>new DOMParser().parseFromString(t,'text/xml');
function zweifelIn(doc){ // Takte, deren Notenwerte nicht zur Taktart passen
  const z=new Set();for(const teil of doc.querySelectorAll('part')){let div=1,soll=0;const ms=[...teil.children].filter(m=>m.tagName==='measure');
    ms.forEach((m,i)=>{let t=0,max=0;for(const e of m.children){const d=+(e.querySelector(':scope>duration')?.textContent||0);
      if(e.tagName==='attributes'){div=+(e.querySelector('divisions')?.textContent||div);const b=e.querySelector('time beats'),k=e.querySelector('time beat-type');if(b&&k)soll=+b.textContent*4/+k.textContent}
      else if(e.tagName==='backup')t-=d;else if(e.tagName==='forward'||(e.tagName==='note'&&!e.querySelector('chord,grace')))t+=d;max=Math.max(max,t)}
      const ist=max/div;if(soll&&Math.abs(ist-soll)>.01&&!(ist<soll&&(i===0||i===ms.length-1||m.querySelector('repeat')||ms[i-1]?.querySelector('repeat'))))z.add(i)})}
  return z;
}
function ordneXml(t){const d=xmlLesen(t);let i=0;d.querySelectorAll('part-name,instrument-name').forEach(e=>e.textContent='');d.querySelectorAll('note').forEach(n=>{if(!n.getAttribute('id'))n.setAttribute('id','n'+i);i++});return{text:new XMLSerializer().serializeToString(d),zweifel:zweifelIn(d).size}}
let pr=null; // {doc,zurueck,wahl,zweifel}
async function pruefen(){
  if(new Uint8Array(stueck.daten)[0]===0x50)return meldung('Diese Datei lässt sich hier nicht bearbeiten.');
  const s=await tx1('bilder-'+stueck.id);document.body.classList.add('pruefen');document.body.classList.remove('fallend');
  $('original').innerHTML='';$('original').hidden=!s;(s?.seiten||[]).forEach((b,i)=>{const m=new Image();m.alt='Original, Seite '+(i+1);m.src=URL.createObjectURL(new Blob([b],{type:'image/jpeg'}));$('original').append(m)});
  const o=ordneXml(new TextDecoder().decode(stueck.daten));pr={doc:xmlLesen(o.text),zurueck:[],wahl:null};await prNeu();$('blatt').scrollTop=0;
  if(pr.zweifel.size)naechsterZweifel();
}
async function prNeu(){
  const oben=$('blatt').scrollTop;stueck.daten=new TextEncoder().encode(new XMLSerializer().serializeToString(pr.doc)).buffer;pr.zweifel=zweifelIn(pr.doc);stueck.zweifel=pr.zweifel.size;
  await ladeStueck(stueck);$('blatt').scrollTop=oben;prStand();
}
function prStand(){
  if(!pr)return;const n=pr.wahl&&noten.find(x=>x.id===pr.wahl);
  document.querySelectorAll('g.note.gewaehlt').forEach(e=>e.classList.remove('gewaehlt'));if(pr.wahl)elemente.get(pr.wahl)?.classList.add('gewaehlt');
  $('wtext').textContent=n?`${n.name} in Takt ${takte[n.takt].n}, ${n.hand==='l'?'linke Hand':n.hand==='r'?'rechte Hand':'andere Stimme'}`:pr.zweifel.size?`${pr.zweifel.size===1?'Ein Takt ist':pr.zweifel.size+' Takte sind'} orange markiert: Dort passen die Notenwerte nicht zur Taktart. Tippe eine falsche Note an, um sie zu ändern.`:'Vergleiche die Noten kurz mit dem Original. Tippe eine falsche Note an, um sie zu ändern.';
  $('werkzeug').querySelectorAll('[data-t]').forEach(b=>b.hidden=!n);$('wzweifel').hidden=!!n||!pr.zweifel.size;$('wzurueck').disabled=!pr.zurueck.length;
}
let zz=-1;
function naechsterZweifel(){const l=[...pr.zweifel].sort((a,b)=>a-b);const i=l.find(x=>x>zz)??l[0];zz=i;const f=taktFlaeche(i);if(f)$('blatt').scrollTo({top:Math.max(0,f.t-30),behavior:'smooth'});originalZu(i)}
function originalZu(i){const o=$('original'),t=takte[i]&&taktFlaeche(i);if(t)o.scrollTo({top:Math.max(0,o.scrollHeight*(t.t/$('noten').scrollHeight)-40),behavior:'smooth'})}
function prTippe(ev){
  const o=$('noten').getBoundingClientRect();let best=null,ab=26;
  elemente.forEach((e,id)=>{const r=(e.querySelector('.notehead')||e).getBoundingClientRect(),d=Math.hypot(r.left+r.width/2-ev.clientX,r.top+r.height/2-ev.clientY);if(d<ab){ab=d;best=id}});
  pr.wahl=best&&noten.some(n=>n.id===best)?best:null;prStand();if(pr.wahl){tonAn();const n=noten.find(n=>n.id===pr.wahl);klang(n.p,jetzt(),600);originalZu(n.takt)}
}
async function prTu(t){
  const n=[...pr.doc.querySelectorAll('note')].find(x=>x.getAttribute('id')===pr.wahl);if(!n)return;
  pr.zurueck.push(new XMLSerializer().serializeToString(pr.doc));
  const neu=(tag,txt)=>{const e=pr.doc.createElement(tag);if(txt!=null)e.textContent=txt;return e};
  const p=n.querySelector('pitch'),step=p?.querySelector('step'),okt=p?.querySelector('octave');
  if(t==='hoch'||t==='tief'){const S7='CDEFGAB';let k=S7.indexOf(step.textContent)+7*+okt.textContent+(t==='hoch'?1:-1);step.textContent=S7[k%7];okt.textContent=Math.floor(k/7);
    p.querySelector('alter')?.remove();const v=tonartWert(n,step.textContent);if(v)step.after(neu('alter',v));n.querySelector('accidental')?.remove()}
  if(['kreuz','b','auf'].includes(t)){const w={kreuz:1,b:-1,auf:0}[t];p.querySelector('alter')?.remove();if(w)step.after(neu('alter',w));n.querySelector('accidental')?.remove();
    const v=neu('accidental',{kreuz:'sharp',b:'flat',auf:'natural'}[t]),nach=[...n.children].filter(e=>['type','dot','duration','voice','tie'].includes(e.tagName)).at(-1);nach.after(v)}
  if(t==='weg'){ // Akkordton entfernen, einzelne Note wird zur Pause
    const n2=n.nextElementSibling,folge=n2?.tagName==='note'&&n2.querySelector('chord');
    if(n.querySelector('chord'))n.remove();else if(folge){n2.querySelector('chord').remove();n.remove()}else{p.replaceWith(neu('rest'));n.querySelectorAll('accidental,notations,stem,beam,tie').forEach(e=>e.remove())}pr.wahl=null}
  if(/^[1-5]$/.test(t)){let no=n.querySelector('notations');if(!no){no=neu('notations');const l=n.querySelector('lyric');l?l.before(no):n.append(no)}let te=no.querySelector('technical');if(!te){te=neu('technical');no.append(te)}const f=te.querySelector('fingering');if(f?.textContent===t)f.remove();else if(f)f.textContent=t;else te.append(neu('fingering',t));if(!te.children.length)te.remove();if(!no.children.length)no.remove()}
  await prNeu();const x=noten.find(n=>n.id===pr.wahl);if(x&&!/^[1-5]$/.test(t))klang(x.p,jetzt(),600);
}
function tonartWert(n,s){let q=0;const teil=n.closest('part');for(const k of teil.querySelectorAll('key fifths')){if(k.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)q=+k.textContent}
  return q>0&&'FCGDAEB'.indexOf(s)<q?1:q<0&&'BEADGCF'.indexOf(s)<-q?-1:0}
$('werkzeug').onclick=e=>{const t=e.target.dataset.t;if(t)prTu(t)};
$('wzurueck').onclick=async()=>{const t=pr.zurueck.pop();if(t){pr.doc=xmlLesen(t);pr.wahl=null;await prNeu()}};
$('wzweifel').onclick=naechsterZweifel;
$('wfertig').onclick=async()=>{stueck.zweifel=0;pr=null;zz=-1;document.body.classList.remove('pruefen');$('original').querySelectorAll('img').forEach(i=>URL.revokeObjectURL(i.src));$('original').innerHTML='';await sichere(stueck);ansicht();neuSatz()};

/* ---------- Fallende Noten ---------- */
const fc=$('fall').getContext('2d');let fallQ=0;
function ansicht(){document.body.classList.toggle('fallend',S.ansicht==='fallend');for(const g of['ansicht','ansicht2'])$(g).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.ansicht))}
for(const g of['ansicht','ansicht2'])$(g).onclick=e=>{const v=e.target.dataset.v;if(v){S.ansicht=v;merke();ansicht();if(v==='noten'){letzteZeile=-1;zeigerAuf(aktQ)}}};
function malFall(){
  requestAnimationFrame(malFall);if(!document.body.classList.contains('fallend')||imHeim||!stueck||!noten.length)return;
  const c=$('fall'),b=c.clientWidth,h=c.clientHeight,r=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(b*r)||c.height!==Math.round(h*r)){c.width=Math.round(b*r);c.height=Math.round(h*r)}
  let q=aktQ;if(lauf&&lauf.art!=='warten'&&lauf.t0)q=lauf.von+(jetzt()-lauf.t0)/lauf.ms;
  fallQ=lauf&&lauf.art!=='warten'||Math.abs(fallQ-q)>6?q:fallQ+(q-fallQ)*.2;
  const px=h/Math.max(4,Math.min(8,taktart[0]*4/taktart[1]*1.6));fc.setTransform(r,0,0,r,0,0);fc.fillStyle='#fff';fc.fillRect(0,0,b,h);
  const l0=$('tasten').getBoundingClientRect().left;
  tasten.forEach((k,p)=>{if(p%12===0||p%12===5){fc.fillStyle='#e6e6ea';fc.fillRect(k.getBoundingClientRect().left-l0,0,1,h)}});
  takte.forEach(t=>{const y=h-(t.q-fallQ)*px;if(y>0&&y<=h){fc.fillStyle='#c9c9cf';fc.fillRect(0,y,b,1);fc.fillStyle='#66666d';fc.font='14px system-ui';fc.textAlign='left';fc.fillText(t.n,6,y-5)}});
  fc.textAlign='center';
  for(const n of noten){const y=h-(n.q-fallQ)*px,hh=Math.max(14,n.dauer*px-3);if(y<0||y-hh>h)continue;const k=tasten.get(n.p);if(!k)continue;
    const f=k.getBoundingClientRect(),x=f.left-l0+1,w=f.width-2,m=meine(n);fc.globalAlpha=m?1:.25;fc.fillStyle=n.da?'#1f8f3f':n.weg?'#d32030':n.hand==='l'?'#7a5bd6':n.hand==='r'?'#12857a':'#8a8a92';
    fc.beginPath();fc.roundRect(x,y-hh,w,hh,Math.min(7,w/2));fc.fill();if(m&&w>16){fc.fillStyle='#fff';fc.font='600 13px system-ui';fc.fillText(n.name,x+w/2,y-5)}}
  fc.globalAlpha=1;fc.fillStyle='#d81b60';fc.fillRect(0,h-2,b,2);
}

/* ---------- Aufnahme und Ergebnis ---------- */
let band=[];
function spielBand(){if(!band.length)return;tonAn();const t0=jetzt()+150,a=band[0].t;band.forEach(x=>klang(x.p,t0+x.t-a,x.d||400,x.v))}
function ergebnis(quote,schlimm){
  $('ezahl').textContent=quote+' %';$('estreifen').innerHTML=streifen(stueck);
  $('etext').textContent=schlimm?`richtig gespielt. Am meisten hakt es in Takt ${takte[schlimm[0]].n}.`:'richtig gespielt. Fehlerfrei!';
  $('eschwer').hidden=!schwierigeStelle();$('eband').hidden=!band.length;$('derg').showModal();
}
$('eschwer').onclick=()=>{stille();$('derg').close();uebeSchwierige()};$('enochmal').onclick=()=>{stille();$('derg').close();start()};$('eband').onclick=()=>{stille();spielBand()};$('ezu').onclick=()=>{stille();$('derg').close()};
