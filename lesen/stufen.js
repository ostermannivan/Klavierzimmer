// Schwierigkeitsstufen. Beide Funktionen ändern das MEI-Dokument direkt und lassen Takte, Wiederholungen und Taktarten stehen.
// noten: {id, p, q, dauer, hand, takt} · takte: {id, q, lang} · Zeiten in Vierteln, Tonhöhen als MIDI-Zahl
const NS='http://www.music-encoding.org/ns/mei',XID='xml:id',GR={c:0,d:2,e:4,f:5,g:7,a:9,b:11},KREUZE='fcgdaeb',BES='beadgcf';
const zahl=v=>v==='s'?1:v==='f'?-1:v==='x'||v==='ss'?2:v==='ff'?-2:0,wort=a=>({'-2':'ff','-1':'f',0:'n',1:'s',2:'x'})[a];
const neu=(mei,art,a={})=>{const e=mei.createElementNS(NS,art);for(const k in a)e.setAttribute(k,a[k]);return e};
const vorzeichen=x=>{const a=x.querySelector('accid');for(const e of[a,x])for(const k of['accid.ges','accid'])if(e?.hasAttribute(k))return zahl(e.getAttribute(k));return 0};
const verweise=(mei,f)=>mei.querySelectorAll('[startid],[endid],[plist]').forEach(f);
function ohneVerzierung(mei){
  mei.querySelectorAll('graceGrp,note[grace],chord[grace]').forEach(x=>x.remove());
  mei.querySelectorAll('beam').forEach(b=>{if(!b.querySelector('note,chord,rest,space'))b.remove()});
  mei.querySelectorAll('trill,mordent,turn,arpeg').forEach(x=>x.remove());
}
function ohneRollen(mei,noten){ // Töne eines Arpeggios gelten als ein Griff
  const nach=new Map(noten.map(n=>[n.id,n])),l=noten.map(n=>({...n})),z=new Map(l.map(n=>[n.id,n]));
  mei.querySelectorAll('arpeg[plist]').forEach(a=>{const g=a.getAttribute('plist').split(/\s+/).flatMap(i=>{const x=mei.querySelector(`[*|id="${i.slice(1)}"]`);return x?x.localName==='note'?[x]:[...x.querySelectorAll('note')]:[]}).map(x=>x.getAttribute(XID)).filter(i=>nach.has(i));if(!g.length)return;const q=Math.min(...g.map(i=>nach.get(i).q));g.forEach(i=>{const n=z.get(i);n.dauer+=n.q-q;n.q=q})});
  return l;
}
function haende(noten){ // Töne, die zusammen angeschlagen werden, je Hand
  const m=new Map();for(const n of noten){if(n.hand!=='r'&&n.hand!=='l')continue;const k=n.hand+n.q.toFixed(3);m.has(k)||m.set(k,{q:n.q,hand:n.hand,takt:n.takt,noten:[]});m.get(k).noten.push(n)}
  const l=[...m.values()].sort((a,b)=>a.q-b.q);l.forEach(g=>g.noten.sort((a,b)=>a.p-b.p||a.dauer-b.dauer));return l;
}
/** Welche Töne eines Griffs in der mittleren Stufe bleiben: der wichtige Außenton und höchstens einer dazu, im Umfang unter einer Oktave. */
export function mittelWahl(ps,hand){
  if(ps.length<2)return ps.slice();
  if(hand==='r'){const o=ps.at(-1),z=ps.slice(0,-1).filter(p=>o-p<=9);return z.length?[z.find(p=>o-p>=3)??z.at(-1),o]:[o]}
  const u=ps[0],z=ps.slice(1).filter(p=>p-u<=11);return z.length?[u,z.at(-1)]:[u];
}
export function mittel(mei,{noten}){
  const nach=new Map([...mei.querySelectorAll('note')].map(n=>[n.getAttribute(XID),n])),folge=new Map([...mei.querySelectorAll('tie')].map(t=>[(t.getAttribute('startid')||'').slice(1),(t.getAttribute('endid')||'').slice(1)])),ersatz=new Map();let weg=0;
  for(const g of haende(ohneRollen(mei,noten))){const w=new Set(mittelWahl(g.noten.map(n=>n.p),g.hand)),bleibt=g.noten.filter(n=>w.has(n.p)).at(g.hand==='r'?-1:0);
    for(const n of g.noten){if(w.has(n.p)||!nach.has(n.id))continue;weg++;
      for(let i=n.id,k=0;i&&nach.has(i)&&k<99;i=folge.get(i),k++){const x=nach.get(i),c=x.closest('chord');nach.delete(i);
        const lass=t=>{const s=neu(mei,'space');for(const a of['dur','dots'])if(t.hasAttribute(a))s.setAttribute(a,t.getAttribute(a));t.replaceWith(s)};
        if(c){x.remove();const rest=c.querySelector('note');if(rest)ersatz.set(i,rest.getAttribute(XID));else{ersatz.set(c.getAttribute(XID),bleibt.id);ersatz.set(i,bleibt.id);lass(c)}}else{ersatz.set(i,bleibt.id);lass(x)}}}}
  const vorher=mei.querySelectorAll('graceGrp,[grace],trill,mordent,turn').length;ohneVerzierung(mei);
  const da=new Set([...mei.querySelectorAll(`[*|id]`)].map(e=>e.getAttribute(XID)));
  verweise(mei,x=>{for(const a of['startid','endid']){const v=x.getAttribute(a);if(!v||da.has(v.slice(1)))continue;let z=ersatz.get(v.slice(1));for(let k=0;z&&!da.has(z)&&k<9;k++)z=ersatz.get(z);if(x.localName==='tie'||!z||!da.has(z))return x.remove();x.setAttribute(a,'#'+z)}
    if(x.hasAttribute('startid')&&x.getAttribute('startid')===x.getAttribute('endid')&&x.localName==='slur')x.remove()});
  return(weg+vorher)/Math.max(1,noten.length);
}

/** Melodie: oberste Töne der rechten Hand. Was unter einem gehaltenen Melodieton klingt, ist Begleitung. */
export function melodie(gr){
  const l=[];let h=null;
  for(const g of gr){const n=g.noten.at(-1);if(h&&h.q+h.dauer>g.q+.06&&n.p<h.p)continue;if(h)h.bis=Math.min(h.q+h.dauer,n.q);h={...n};h.bis=n.q+n.dauer;l.push(h)}
  // Ein Ton, der im Takt zwischen den Schlägen immer wieder kommt und weit weg liegt, ist Begleitung
  const weit=(a,b)=>a&&b&&Math.abs(a.p-b.p)>=3,glatt=n=>Math.abs(n.im-Math.round(n.im))<.02,weg=new Set(),je=new Map();
  l.forEach((n,i)=>{if(glatt(n))return;const k=n.takt+' '+n.p,z=je.get(k)||je.set(k,{i:[],w:0}).get(k);z.i.push(i);if([l[i-1],l[i+1]].some(m=>m&&!glatt(m)))z.x=true;if(weit(n,l[i-1])&&weit(n,l[i+1]))z.w++});
  for(const z of je.values())if(z.i.length>2&&z.w&&!z.x)z.i.forEach(i=>weg.add(i));
  let v=null;
  return l.filter((n,i)=>{if(!weg.has(i)||!v){v=n;return true}v.bis=Math.max(v.bis,n.bis);return false});
}
/** Bass: je Zeitfenster der tiefste Ton. Ein höheres Fenster im selben Takt zählt nur, wenn dort wirklich ein neuer Bass kommt. */
export function bass(gr,q0,lang,fenster){
  const aus=[];for(let w=0;w<lang-.01;w+=fenster){const g=gr.filter(x=>x.q>=q0+w-.01&&x.q<q0+Math.min(lang,w+fenster)-.01);if(!g.length)continue;
    const t=g.reduce((a,b)=>b.noten[0].p<a.noten[0].p?b:a),n=t.noten[0],erster=g[0].q-q0-w,alt=aus.at(-1);
    if(alt&&(n.p===alt.n.p||n.p>alt.n.p+7))continue;aus.push({n,q:erster<=1.01?w:Math.round((g[0].q-q0)*2)/2})}
  return aus;
}
const WERTE=[[16,1],[12,2,1],[8,2],[6,4,1],[4,4],[3,8,1],[2,8],[1,16]];
function zerlege(von,len,voll,grp){const l=[];while(len>0){const g=von%grp;let platz=Math.min(len,voll-von);if(g)platz=Math.min(platz,grp-g);
  const w=WERTE.find(([v])=>v<=platz&&!(grp===6&&g===0&&v===8)&&!(grp===6&&v===16)&&!(grp===4&&g===0&&v===6&&von%8===4))||WERTE.at(-1);l.push([von,w]);von+=w[0];len-=w[0]}return l}
export function leicht(mei,{noten,takte}){
  const quelle=new Map([...mei.querySelectorAll('note')].map(n=>[n.getAttribute(XID),{b:n.getAttribute('pname'),a:vorzeichen(n)}]));
  // Tonart und Taktart je Takt
  let vz=0,takt=[4,4];const lage=new Map();mei.querySelectorAll('keySig,meterSig,measure').forEach(e=>{if(e.localName==='measure')lage.set(e.getAttribute(XID),{vz,takt});else if(e.localName==='keySig'){const s=e.getAttribute('sig');if(s!=null)vz=(parseInt(s)||0)*(/f/.test(s)?-1:1)}else if(e.hasAttribute('count'))takt=[parseInt(e.getAttribute('count'))||4,+e.getAttribute('unit')||4]});
  const nr=[...new Set([...mei.querySelectorAll('staff')].map(s=>+s.getAttribute('n')))].sort((a,b)=>a-b);if(nr.length<2)return 0;
  const [re,li]=nr.slice(-2),alle=haende(ohneRollen(mei,noten)),R=melodie(alle.filter(g=>g.hand==='r').map(g=>({...g,noten:g.noten.map(n=>({...n,im:n.q-takte[n.takt].q}))}))),L=alle.filter(g=>g.hand==='l');let z=0,offen={};
  ohneVerzierung(mei);const mass=new Map([...mei.querySelectorAll('measure')].map(m=>[m.getAttribute(XID),m]));
  takte.forEach((t,i)=>{const m=mass.get(t.id);if(!m)return;const{vz,takt:[zae,nen]}=lage.get(t.id),voll=Math.max(1,Math.round(t.lang*4)),zus=nen===8&&zae%3===0,grp=zus?6:4,akz=[{},{}];
    const mel=[];for(const n of R){if(n.takt!==i)continue;const im=(n.q-t.q)*4,r=Math.round(im);const v=mel.at(-1);if(Math.abs(im-r)>.08||r>=voll){if(v)v.bis=Math.max(v.bis,Math.ceil((n.bis-t.q)*4-.08));continue}if(v&&v.von===r)continue;mel.push({von:r,bis:Math.round((n.bis-t.q)*4),n})}
    mel.forEach((x,k)=>{const nx=mel[k+1]?.von??voll;x.ueber=!mel[k+1]&&x.bis>=voll+2;x.bis=Math.max(x.von+1,Math.min(x.bis,nx));if(nx-x.bis<=2)x.bis=nx});
    const fen=zus?(zae===3?1.5:zae===9?4.5:zae===6?1.5:3):zae===3?t.lang:Math.max(1,nen===2||zae>=4?2:t.lang),bs=bass(L.filter(g=>g.takt===i),t.q,t.lang,fen).map(x=>({von:Math.round(x.q*4),n:x.n}));
    bs.forEach((x,k)=>x.bis=bs[k+1]?.von??voll);
    [[re,mel,0],[li,bs,1]].forEach(([s,l,h])=>{const st=[...m.querySelectorAll('staff')].find(x=>+x.getAttribute('n')===s);if(!st)return;
      st.querySelectorAll('layer').forEach(x=>x.remove());const ly=neu(mei,'layer',{n:'1'});st.append(ly);
      const halt=offen[h];offen[h]=null;if(halt&&!(l[0]?.von===0)){l.unshift({von:0,bis:Math.min(l[0]?.von??voll,Math.max(2,Math.round((halt.n.bis-t.q)*4))),n:halt.n,anfang:halt.id});}
      if(!l.length)return ly.append(neu(mei,'mRest'));
      const el=[];let pos=0;const pause=b=>{if(b>pos)zerlege(pos,b-pos,voll,grp).forEach(([v,w])=>el.push({v,w}));pos=b};
      for(const x of l){pause(x.von);let vor=x.anfang;const teile=zerlege(x.von,x.bis-x.von,voll,grp);teile.forEach(([v,w])=>{const id='stufe'+(++z);el.push({v,w,n:x.n,id,vor});vor=id});pos=x.bis;if(x.ueber&&!h)offen[h]={id:vor,n:x.n}}
      pause(voll);
      let bal=null;el.forEach((x,k)=>{const at={dur:x.w[1]};if(x.w[2])at.dots=1;let e;
        if(x.n){const q=quelle.get(x.n.id)||{b:'c',a:0},ok=(x.n.p-q.a-GR[q.b])/12-1,ton=q.b+ok,soll=vz>0&&KREUZE.indexOf(q.b)<vz?1:vz<0&&BES.indexOf(q.b)<-vz?-1:0;e=neu(mei,'note',{[XID]:x.id,...at,pname:q.b,oct:ok});
          if((akz[h][ton]??soll)!==q.a&&!x.vor)e.append(neu(mei,'accid',{accid:wort(q.a)}));else if(q.a)e.setAttribute('accid.ges',wort(q.a));if(!x.vor)akz[h][ton]=q.a;
          if(x.vor)m.append(neu(mei,'tie',{startid:'#'+x.vor,endid:'#'+x.id}))}
        else e=neu(mei,'rest',at);
        const kurz=y=>y&&y.n&&y.w[1]>=8&&Math.floor(y.v/grp)===Math.floor(x.v/grp);
        if(kurz(x)&&(kurz(el[k-1])||kurz(el[k+1]))){if(!kurz(el[k-1])){bal=neu(mei,'beam');ly.append(bal)}bal.append(e)}else ly.append(e)});
    })});
  mei.querySelectorAll('staffDef').forEach(d=>{const n=+d.getAttribute('n'),c=d.querySelector('clef');if(c&&(n===re||n===li)){c.setAttribute('shape',n===re?'G':'F');c.setAttribute('line',n===re?'2':'4');for(const a of['dis','dis.place'])c.removeAttribute(a)}});
  const da=new Set([...mei.querySelectorAll('[*|id]')].map(e=>e.getAttribute(XID)));verweise(mei,x=>{if(['startid','endid'].some(a=>x.hasAttribute(a)&&!da.has(x.getAttribute(a).slice(1)))||x.localName==='octave')x.remove()});
  mei.querySelectorAll('hairpin,beamSpan').forEach(x=>x.remove());
  return 1;
}
