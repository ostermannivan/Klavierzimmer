// Aus Tönen werden Noten: MIDI-Dateien, Videos mit farbigen Tasten oder Balken und Musikaufnahmen.
import{ruheBild,findeKlaviatur,balkenLage,neueRolle,rolleLesen}from'./video.js?1';
// Alle Wege liefern Töne { t: Beginn in s, d: Dauer in s, p: Tonhöhe, hand?: 'l'|'r' }, danach geht es gemeinsam weiter.

/* ---------- MIDI-Datei ---------- */
export function liesMidi(buf){
  const u=new Uint8Array(buf),v=new DataView(buf);if(v.getUint32(0)!==0x4d546864)throw Error('Das ist keine MIDI-Datei.');
  const n=v.getUint16(10),teil=v.getUint16(12);if(teil&0x8000)throw Error('Diese MIDI-Datei nutzt eine Zeitangabe, die ich nicht lesen kann.');
  let i=8+v.getUint32(4),takt=[4,4],vz=null;const roh=[],tempi=[];
  const zahl=()=>{let w=0,b;do{b=u[i++];w=w<<7|b&127}while(b&128);return w};
  for(let s=0;s<n&&i<u.length;s++){
    const ende=i+8+v.getUint32(i+4);i+=8;let t=0,st=0;const an=new Map();
    while(i<ende){t+=zahl();if(u[i]&128)st=u[i++];
      if(st===0xff){const a=u[i++],l=zahl();if(a===0x51)tempi.push({t,us:u[i]<<16|u[i+1]<<8|u[i+2]});if(a===0x58&&!t)takt=[u[i],2**u[i+1]];if(a===0x59&&vz==null)vz=u[i]<<24>>24;i+=l;continue}
      if(st===0xf0||st===0xf7){i+=zahl();continue}
      const a=st&0xf0,k=st&15,x=u[i++],y=a===0xc0||a===0xd0?0:u[i++];if(k===9)continue;const id=k*128+x;
      if(a===0x90&&y){an.has(id)||an.set(id,[]);an.get(id).push(t)}
      else if(a===0x80||a===0x90){const b=an.get(id)?.shift();if(b!=null&&t>b)roh.push({q:b/teil,dq:(t-b)/teil,p:x,spur:s*16+k})}
    }
    i=ende;
  }
  if(!roh.length)throw Error('In dieser MIDI-Datei sind keine Töne.');
  const spuren=[...new Set(roh.map(x=>x.spur))].map(s=>{const l=roh.filter(x=>x.spur===s);return{s,m:l.reduce((a,x)=>a+x.p,0)/l.length}}).sort((a,b)=>b.m-a.m);
  if(spuren.length===2)roh.forEach(x=>x.hand=x.spur===spuren[0].s?'r':'l');else teileHaende(roh.map(x=>Object.assign(x,{t:x.q})));
  tempi.sort((a,b)=>a.t-b.t);return{noten:roh,bpm:Math.round(6e7/(tempi[0]?.us||5e5)),takt,vz};
}

/* ---------- Hände, Tempo, Raster ---------- */
export function teileHaende(l){ // Trennlinie zwischen den Händen wandert mit; große Lücken im Klang ziehen sie an
  l.sort((a,b)=>a.t-b.t||a.p-b.p);let tief=48,hoch=69;
  for(let i=0;i<l.length;){let j=i;while(j<l.length&&l[j].t-l[i].t<.06)j++;const g=l.slice(i,j).sort((a,b)=>a.p-b.p);
    let best=0,wert=1e9;for(let k=0;k<=g.length;k++){const L=g.slice(0,k),R=g.slice(k);let w=0;
      L.forEach(n=>w+=Math.abs(n.p-tief));R.forEach(n=>w+=Math.abs(n.p-hoch));for(const h of[L,R])if(h.length)w+=Math.max(0,h.at(-1).p-h[0].p-13)*6;if(w<wert){wert=w;best=k}}
    g.forEach((n,k)=>n.hand=k<best?'l':'r');const m=a=>a.reduce((s,n)=>s+n.p,0)/a.length;
    if(best)tief+=.18*(m(g.slice(0,best))-tief);if(best<g.length)hoch+=.18*(m(g.slice(best))-hoch);if(hoch-tief<10){const c=(hoch+tief)/2;hoch=c+5;tief=c-5}i=j}
  return l;
}
export function findeTempo(l){ // Schlaglänge, bei der die Anfänge am besten auf Schläge, Achtel und Sechzehntel fallen
  const on=[...new Set(l.map(n=>Math.round(n.t*200)/200))].sort((a,b)=>a-b),fenster=on.filter(t=>t<on[0]+60);
  const F=(f,a=fenster)=>{let c=0,s=0;for(const t of a){c+=Math.cos(2*Math.PI*f*t);s+=Math.sin(2*Math.PI*f*t)}return[Math.hypot(c,s)/a.length,Math.atan2(s,c)]};
  let T=.6,best=-1;for(let b=55;b<=165;b*=1.0008){const x=60/b,w=(F(1/x)[0]*.8+F(2/x)[0]*.8+F(4/x)[0]*1.1)*Math.exp(-.5*(Math.log2(b/92)/.75)**2);if(w>best){best=w;T=x}}
  // Schlag für Schlag mitgehen, damit Schwankungen nicht weglaufen. Mehrere Startpunkte und Tempi treten an, der gleichmäßigste Rhythmus gewinnt.
  const gew=on.map(t=>l.reduce((s,n)=>Math.abs(n.t-t)<.03?s+Math.min(1.5,n.d)*(n.p<55?1.5:1):s,.2)),ende=Math.max(...l.map(n=>n.t+n.d));
  const geh=(T,ph)=>{let b=ph+Math.round((on[0]-ph)/T)*T;while(b>on[0]+T*.12)b-=T;const s=[b-T,b];let k=0,P=T;
    while(b<ende+2*T){b+=P;while(k<on.length&&on[k]<b-P*.55)k++;let e=0,g=0;for(let j=k;j<on.length&&on[j]<b+P*.3;j++){const r=(on[j]-b)/P,h=Math.round(r*2)/2,d=r-h;if(Math.abs(d)<.13){const w=h===0?2:1;e+=d*w;g+=w}}if(g){e/=g;b+=e*P*.5;P=Math.min(T*1.15,Math.max(T/1.15,P+e*P*.12))}s.push(b)}
    let i=0,w=0,sum=0;on.forEach((t,j)=>{while(i<s.length-2&&s[i+1]<=t)i++;const x=(t-s[i])/(s[i+1]-s[i])*4,r=Math.round(x),f=Math.abs(x-r);w+=gew[j]*([1,.3,.62,.3,1][r]??0)*(1-Math.min(1,f*3.2));sum+=gew[j]});return{s,wert:w/sum}};
  const ph=F(1/T,on.filter(t=>t<on[0]+12*T))[1]/(2*Math.PI)*T;let sieger=null;
  for(const f of[1,.98,1.02,.95,1.05,.91,1.09])for(const h of[0,.5]){const g=geh(T*f,ph+h*T),w=g.wert*(f===1?1.01:1);if(!sieger||w>sieger.w)sieger={w,s:g.s,T:T*f}}
  const s=sieger.s,ab=s.slice(1).map((x,i)=>x-s[i]).sort((a,b)=>a-b);return{T:ab[ab.length>>1],schlaege:s};
}
export function aufSchlaege(l,{schlaege}){ // Sekunden in Schläge umrechnen, gezählt ab dem ersten Schlag mit einem Ton
  const q=t=>{let a=0,b=schlaege.length-2;while(a<b){const m=a+b+1>>1;schlaege[m]<=t?a=m:b=m-1}return a+(t-schlaege[a])/(schlaege[a+1]-schlaege[a])};
  const r=l.map(n=>({p:n.p,hand:n.hand,q:q(n.t),dq:q(n.t+n.d)-q(n.t)})),null0=Math.floor(Math.min(...r.map(n=>n.q))+.13);r.forEach(n=>n.q-=null0);return r;
}
function tonart(l){
  const D=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],M=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17],h=Array(12).fill(0);l.forEach(n=>h[n.p%12]+=Math.min(2,n.dq)+.25);
  const mw=a=>a.reduce((s,x)=>s+x,0)/12,kor=(a,b)=>{const x=mw(a),y=mw(b);let s=0,p=0,q=0;for(let i=0;i<12;i++){s+=(a[i]-x)*(b[i]-y);p+=(a[i]-x)**2;q+=(b[i]-y)**2}return s/Math.sqrt(p*q||1)};
  let best=-2,f=0;for(let g=0;g<12;g++)for(const[P,moll]of[[D,0],[M,1]]){const w=kor(h,P.map((_,i)=>P[(i-g+12)%12]));if(w>best){best=w;const dur=moll?(g+3)%12:g;f=dur*7%12;if(f>6)f-=12}}return f;
}

/* ---------- Notentext ---------- */
export function baueXml(l,{bpm=90,takt=[4,4],vz=null,schub=0,titel=''}={}){ // l: {q, dq, p, hand} in Vierteln; schub: Schläge Pause vor dem ersten Ton
  const voll=takt[0]*16/takt[1],f=vz??tonart(l),grp=takt[1]===8&&takt[0]%3===0?6:4,schlagQ=grp===6?1.5:1;
  const buchst=p=>{for(let x=f-3;x<=f+8;x++)if(((x*7%12)+12)%12===p%12){const i=x+1,st='FCGDAEB'[((i%7)+7)%7],al=Math.floor(i/7),g={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[st];return{st,al,ok:(p-al-g)/12-1}}};
  const hand={r:new Map(),l:new Map()};let ende=0;
  for(const n of l){const s=Math.max(0,Math.round((n.q+schub*schlagQ)*4)),m=hand[n.hand==='l'?'l':'r'],d=Math.max(1,Math.round(n.dq*4));if(!m.has(s))m.set(s,{p:new Set(),d:0});const x=m.get(s);x.p.add(n.p);x.d=Math.max(x.d,d);ende=Math.max(ende,s+1)}
  const takte=Math.ceil(ende/voll),ganz=takte*voll,WERT={16:['whole'],12:['half',1],8:['half'],6:['quarter',1],4:['quarter'],3:['eighth',1],2:['eighth'],1:['16th']};
  const spur=(m,staff)=>{const aus=Array.from({length:takte},()=>[]),st=[...m.keys()].sort((a,b)=>a-b);let pos=0;
    const lege=(von,len,ps)=>{let erst=true;while(len>0){const nr=Math.floor(von/voll),im=von%voll;let platz=Math.min(len,voll-im);const g=im%grp;let v;
        if(g)platz=Math.min(platz,grp-g);for(v of[16,12,8,6,4,3,2,1])if(v<=platz&&!(v===16&&voll<16)&&!(grp===6&&g===0&&v===8)&&!(g===0&&grp===4&&v===6&&im%8===4))break;
        len-=v;aus[nr].push({im,v,ps,von:!erst,bis:len>0});von+=v;erst=false}};
    st.forEach((s,i)=>{if(s>pos)lege(pos,s-pos,null);const nx=st[i+1]??Math.min(ganz,Math.ceil((s+m.get(s).d)/voll)*voll),x=m.get(s);let d=Math.min(x.d,nx-s);if(d>=(nx-s)*.55||nx-s-d<=1)d=nx-s;lege(s,d,[...x.p].sort((a,b)=>a-b));pos=s+d});
    if(pos<ganz)lege(pos,ganz-pos,null);
    return aus.map(e=>{const akz={};if(!e.some(x=>x.ps))return`<note><rest measure="yes"/><duration>${voll}</duration><voice>${staff===1?1:5}</voice><staff>${staff}</staff></note>`;
      return e.map((x,i)=>{const [typ,pkt]=WERT[x.v],kurz=y=>y&&y.ps&&y.v<4&&Math.floor(y.im/grp)===Math.floor(x.im/grp),vor=kurz(e[i-1]),nach=kurz(e[i+1]),balken=x.ps&&x.v<4&&(vor||nach)?`<beam number="1">${!vor?'begin':nach?'continue':'end'}</beam>`:'';
        const fuss=`<voice>${staff===1?1:5}</voice><type>${typ}</type>${pkt?'<dot/>':''}`;
        if(!x.ps)return`<note><rest/><duration>${x.v}</duration>${fuss}<staff>${staff}</staff></note>`;
        return x.ps.map((p,k)=>{const b=buchst(p),z=b.st+b.ok,tv=f>0&&'FCGDAEB'.indexOf(b.st)<f?1:f<0&&'BEADGCF'.indexOf(b.st)<-f?-1:0,zeigen=(akz[z]??tv)!==b.al&&!x.von;if(!x.von)akz[z]=b.al;
          return`<note>${k?'<chord/>':''}<pitch><step>${b.st}</step>${b.al?`<alter>${b.al}</alter>`:''}<octave>${b.ok}</octave></pitch><duration>${x.v}</duration>${x.von?'<tie type="stop"/>':''}${x.bis?'<tie type="start"/>':''}${fuss}${zeigen?`<accidental>${{'-2':'flat-flat','-1':'flat',0:'natural',1:'sharp',2:'double-sharp'}[b.al]}</accidental>`:''}<staff>${staff}</staff>${k?'':balken}${x.von||x.bis?`<notations>${x.von?'<tied type="stop"/>':''}${x.bis?'<tied type="start"/>':''}</notations>`:''}</note>`}).join('')}).join('')})};
  const R=spur(hand.r,1),L=spur(hand.l,2),mL=l.filter(n=>n.hand==='l'),hochL=mL.length&&mL.reduce((s,n)=>s+n.p,0)/mL.length>62,e=t=>String(t).replace(/[&<>]/g,c=>'&#'+c.charCodeAt(0)+';');
  return`<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><work><work-title>${e(titel)}</work-title></work><part-list><score-part id="P1"><part-name></part-name></score-part></part-list><part id="P1">${R.map((r,i)=>`<measure number="${i+1}">${i?'':`<attributes><divisions>4</divisions><key><fifths>${f}</fifths></key><time><beats>${takt[0]}</beats><beat-type>${takt[1]}</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>${hochL?'G':'F'}</sign><line>${hochL?2:4}</line></clef></attributes><direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${bpm}</per-minute></metronome></direction-type><sound tempo="${bpm}"/></direction>`}${r}<backup><duration>${voll}</duration></backup>${L[i]}</measure>`).join('')}</part></score-partwise>`;
}

/* ---------- Video mit farbigen Balken oder Tasten ---------- */
export function findeTastatur({data,width:w,height:h}){ // schwarze Tasten suchen: viele gleich breite dunkle Stücke auf hellem Grund, in Zweier- und Dreiergruppen
  const hell=(x,y)=>{const i=(y*w+x)*4;return data[i]*.3+data[i+1]*.59+data[i+2]*.11};
  const reihe=y=>{const r=[];let a=-1;for(let x=0;x<=w;x++){const d=x<w&&hell(x,y)<95;if(d&&a<0)a=x;if(!d&&a>=0){r.push([a,x]);a=-1}}
    if(r.length<8)return null;const b=r.map(z=>z[1]-z[0]).sort((p,q)=>p-q)[r.length>>1];const g=r.filter(z=>z[1]-z[0]>b*.55&&z[1]-z[0]<b*1.7);if(g.length<8||b<3)return null;
    const m=g.map(z=>(z[0]+z[1])/2),ab=m.slice(1).map((x,i)=>x-m[i]),kl=[...ab].sort((p,q)=>p-q)[Math.floor(ab.length*.3)];
    const S=ab.map(x=>x/kl);let best=0,off=0;const soll=[1,0,1,1,0];for(let o=0;o<5;o++){const t=S.filter((x,i)=>(x<1.32)===!!soll[(i+o)%5]&&x<2.3).length;if(t>best){best=t;off=o}}
    // die weißen Lücken dazwischen müssen wirklich hell sein
    let weiss=0;for(let i=1;i<g.length;i++)if(hell(Math.round((g[i-1][1]+g[i][0])/2),y)>130)weiss++;
    return{m,off,guete:best/ab.length*Math.min(1,weiss/(g.length-1)*1.15),b}};
  let best=null;const alle=[];for(let y=Math.floor(h*.3);y<h*.985;y+=2){const r=reihe(y);if(r&&r.guete>.8){alle.push([y,r]);const wert=r.guete*r.m.length;if(!best||wert>best.wert)best={...r,y,wert}}}
  if(!best)return null;
  const gut=alle.filter(([,r])=>Math.abs(r.m.length-best.m.length)<=2).map(a=>a[0]);let oben=best.y,unten=best.y;for(const y of[...gut].reverse())if(y<oben&&oben-y<=8)oben=y;for(const y of gut)if(y>unten&&y-unten<=8)unten=y;
  // Lage auf dem Raster der weißen Tasten
  const KL=[1,3,6,8,10],UNTER=[1,2,4,5,6],n=best.m.length,pos=best.m.map((_,i)=>{const k=i+best.off;return{s:KL[k%5]+12*Math.floor(k/5),w:UNTER[k%5]+7*Math.floor(k/5)}});
  const mx=best.m.reduce((a,b)=>a+b,0)/n,mw=pos.reduce((a,b)=>a+b.w,0)/n;let z=0,q=0;pos.forEach((p,i)=>{z+=(p.w-mw)*(best.m[i]-mx);q+=(p.w-mw)**2});const br=z/q,x0=mx-br*mw; // x0: linke Kante des ersten C
  // Oktavlage: 36 schwarze Tasten sind ein ganzes Klavier, sonst liegt die Mitte bei c'
  let basis;if(n>=35)basis=22-pos[0].s;else{const mitte=(pos[0].s+pos.at(-1).s)/2;basis=Math.round((62-mitte)/12)*12}
  const tasten=[],WS=[0,2,4,5,7,9,11];for(let k=-7;k<70;k++){const x=x0+br*(k+.5);if(x>br*.3&&x<w-br*.3)tasten.push({p:basis+WS[((k%7)+7)%7]+12*Math.floor(k/7),x,weiss:true})}
  pos.forEach((p,i)=>tasten.push({p:basis+p.s,x:best.m[i],weiss:false}));
  const hoehe=(unten-oben)/.62;return{tasten:tasten.filter(t=>t.p>=21&&t.p<=108).sort((a,b)=>a.p-b.p),oben,unten:Math.min(h-2,oben+hoehe),breite:br,w,h};
}
function trenneHaende(l){ // zwei Farben sind zwei Hände
  const ton=c=>{const m=Math.max(...c),n=Math.min(...c),d=m-n||1,[r,g,b]=c;return(m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4)*60},ab=(a,b)=>Math.min(Math.abs(a-b),360-Math.abs(a-b));
  if(l.length>3){const H=l.map(n=>ton(n.c)),hist=Array(36).fill(0);H.forEach(x=>hist[Math.floor(x/10)%36]++);const g=hist.map((_,i)=>hist[(i+35)%36]+hist[i]+hist[(i+1)%36]),A=g.indexOf(Math.max(...g))*10+5;let B=-1,bw=0;g.forEach((x,i)=>{if(ab(i*10+5,A)>=35&&x>bw){bw=x;B=i*10+5}});
    // Zwei Hände spielen meist gleichzeitig. Wechselt nur irgendwann die Farbe, sind es keine zwei Hände
    const gemeinsam=gr=>{const f=[new Map(),new Map()];l.forEach((n,i)=>f[gr[i]].set(Math.floor(n.t/3),1));const[k,g]=f[0].size<f[1].size?f:[f[1],f[0]];return[...k.keys()].filter(x=>g.has(x)).length/Math.max(1,k.size)};
    const gr=H.map(x=>ab(x,A)<=ab(x,B)?0:1);if(B>=0&&bw>l.length*.06&&gemeinsam(gr)>.4){const m=[0,1].map(z=>{const q=l.filter((_,i)=>gr[i]===z);return q.reduce((s,n)=>s+n.p,0)/q.length}),r=m[0]>m[1]?0:1;l.forEach((n,i)=>n.hand=gr[i]===r?'r':'l');l.zweiFarben=true}}
  l.sort((a,b)=>a.t-b.t);if(!l.zweiFarben)teileHaende(l);return l;
}
export function toeneAusFarben(proben,zeiten,tasten){ // proben[k]: Uint8Array mit r,g,b je Bild
  const N=zeiten.length,l=[],bild=(zeiten.at(-1)-zeiten[0])/Math.max(1,N-1);
  tasten.forEach((t,k)=>{const s=proben[k][0],z2=proben[k][1],grund=s=>[0,1,2].map(c=>{const h=new Uint32Array(256);for(let i=0;i<N;i++)h[s[i*3+c]]++;let z=0,v=0;while(z+h[v]<N/2)z+=h[v++];return v}),mL=grund(s),mR=z2&&grund(z2);
    let a=-1,sum=[0,0,0],luecke=0;const zu=e=>{const n=e-a;if(zeiten[Math.min(N-1,e)]-zeiten[a]>Math.max(.045,bild*1.5))l.push({t:zeiten[a],d:zeiten[Math.min(N-1,e)]-zeiten[a],p:t.p,schwarz:!t.weiss,c:sum.map(x=>x/n)});a=-1;sum=[0,0,0]};
    const bunt=(s,i,med)=>{const r=s[i*3],g=s[i*3+1],b=s[i*3+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);return Math.max(Math.abs(r-med[0]),Math.abs(g-med[1]),Math.abs(b-med[2]))>48&&mx>70&&(mx-mn)/mx>.28};
    for(let i=0;i<N;i++){const r=s[i*3],g=s[i*3+1],b=s[i*3+2],an=bunt(s,i,mL)&&(!z2||bunt(z2,i,mR)); // schwarze Tasten: links und rechts der Mitte, sonst zählt ein Balken der Nachbartaste mit
      if(an&&a>=0&&i-a>2){const n=i-a;if(Math.max(Math.abs(r-sum[0]/n),Math.abs(g-sum[1]/n),Math.abs(b-sum[2]/n))>95)zu(i)}
      if(an){if(a<0)a=i;sum[0]+=r;sum[1]+=g;sum[2]+=b}else if(a>=0)zu(i)}
    if(a>=0)zu(N-1)});
  // Klingen beide weißen Nachbarn, sieht die schwarze Taste dazwischen nur so aus, als wäre sie dabei: gleiche Farbe wie die Nachbarn heißt, sie war es nicht
  const nachbar=(n,d)=>l.find(x=>x.p===n.p+d&&Math.min(x.t+x.d,n.t+n.d)-Math.max(x.t,n.t)>n.d*.7);
  for(let i=l.length-1;i>=0;i--){const n=l[i];if(!n.schwarz)continue;const u=nachbar(n,-1),o=nachbar(n,1);if(u&&o&&[u,o].some(x=>Math.max(...x.c.map((v,j)=>Math.abs(v-n.c[j])))<22))l.splice(i,1)}
  return trenneHaende(l);
}
const warte=(e,n,ms=15000)=>new Promise((ja,nein)=>{const t=setTimeout(()=>nein(Error('Das Video lässt sich nicht lesen.')),ms);e.addEventListener(n,()=>{clearTimeout(t);ja()},{once:true});e.addEventListener('error',()=>{clearTimeout(t);nein(Error('Dieses Videoformat kann das Gerät nicht öffnen.'))},{once:true})});
function videoElement(url){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src=url;v.style.cssText='position:fixed;right:0;bottom:0;width:160px;height:90px;opacity:.01;pointer-events:none';document.body.append(v);return v}
const weg=v=>{v.pause();v.removeAttribute('src');v.load();v.remove()};
async function frisch(vid){const alt=vid.v,v=videoElement(vid.url),p=warte(v,'loadeddata');weg(alt);vid.v=v;await p;return v} // nach vielem Springen spielt ein neues Element zuverlässiger
export async function oeffneVideo(datei){
  const url=URL.createObjectURL(datei),v=videoElement(url);
  await warte(v,'loadeddata');const w=Math.min(1280,v.videoWidth),h=Math.round(w*v.videoHeight/v.videoWidth),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});
  const bild=async t=>{const p=warte(v,'seeked');v.currentTime=t;await p;x.drawImage(v,0,0,w,h);return x.getImageData(0,0,w,h)};
  // Aus vielen Stellen ein ruhiges Bild rechnen: ohne Balken, Hände und Leuchten ist die Klaviatur gut zu finden
  if(!(v.duration>0&&v.duration<1e5))throw Error('Das Video lässt sich nicht lesen.');
  const bilder=[];for(let k=0;k<13;k++)bilder.push(await bild(v.duration*(.04+.92*k/12)));const ruhe=ruheBild(bilder);let tast=findeKlaviatur(ruhe);
  if(!tast)for(const b of bilder){const t=findeTastatur(b);if(t&&t.tasten.length>(tast?.tasten.length||0))tast=t}
  if(tast&&tast.tasten.filter(t=>!t.weiss).length<34){ // Ausschnitt einer Klaviatur: Die Balken liegen im Schnitt um das mittlere C herum
    let z=0,n=0;for(const b of bilder)for(const t of tast.tasten){const X=Math.round(t.x);for(let y=4;y<tast.oben*.85;y+=6){const i=(y*w+X)*4;if(Math.max(Math.abs(b.data[i]-ruhe.data[i]),Math.abs(b.data[i+1]-ruhe.data[i+1]),Math.abs(b.data[i+2]-ruhe.data[i+2]))>75){z+=t.p;n++}}}
    if(n>60){const d=Math.round((61-z/n)/12)*12;if(tast.tasten[0].p+d>=21&&tast.tasten.at(-1).p+d<=108)tast.tasten.forEach(t=>t.p+=d)}}
  let voll=6;if(tast){const bunt=b=>{let n=0;for(let y=0;y<tast.oben;y+=9)for(let i=y*w*4,e=i+w*4;i<e;i+=36)if(Math.abs(b.data[i]-ruhe.data[i])+Math.abs(b.data[i+1]-ruhe.data[i+1])+Math.abs(b.data[i+2]-ruhe.data[i+2])>150)n++;return n};bilder.map((b,k)=>[bunt(b),k]).sort((p,q)=>p[0]-q[0]).slice(6,7).forEach(p=>voll=p[1])}
  x.putImageData(bilder[voll],0,0);return{v,url,canvas:c,tast,bilder,ruhe,dauer:v.duration,zu(){weg(this.v);URL.revokeObjectURL(url)}};
}
/* Das Video von vorn ablaufen lassen und jedes Bild übergeben. nimm(t) gibt false zurück, wenn es reicht.
   Ergebnis: true, oder false, wenn das Abspielen nicht klappt oder das Bild dabei stehen bleibt. bild() ist eine Prüfsumme des Bildes */
async function spiele(vid,tempo,nimm,bild){
  const v=await frisch(vid);let t=-1,summe=null,neuBei=0,geprueft=false;v.playbackRate=v.defaultPlaybackRate=tempo;
  for(;;){const wie=await new Promise(ja=>{let fertig=false,vor=performance.now(),rvfc=false;
      const schluss=w=>{if(!fertig){fertig=true;clearInterval(uhr);v.pause();ja(w)}},aus=()=>schluss(t>v.duration-1.5); // „zu Ende“, obwohl noch Bilder fehlen?
      const tu=z=>{if(fertig)return;if(z>t+.004){vor=performance.now();t=z;if(nimm(z)===false)return schluss(true);const b=bild();if(b!==summe){summe=b;neuBei=z}else if(z-neuBei>1.5&&!geprueft)return schluss('steht')}if(v.ended)aus()};
      const uhr=setInterval(()=>{if(document.hidden)vor=performance.now();else if(v.ended)aus();else if(performance.now()-vor>4000)schluss(false)},300); // vier Sekunden kein neues Bild
      if(v.requestVideoFrameCallback){const je=(_,m)=>{if(fertig)return;rvfc=true;tu(m.mediaTime);if(!fertig)v.requestVideoFrameCallback(je)};v.requestVideoFrameCallback(je)}
      const immer=()=>{if(fertig||rvfc)return;if(v.currentTime>.5||!v.requestVideoFrameCallback||vid.ohneMeldung||t>=0){vid.ohneMeldung=true;tu(v.currentTime)}requestAnimationFrame(immer)};requestAnimationFrame(immer); // Safari meldet einzelne Bilder nicht immer
      v.addEventListener('ended',aus,{once:true});v.play().catch(()=>schluss(false))});
    if(wie!=='steht')return wie;
    // Steht das Bild im Video wirklich, oder nur die Anzeige? Ein zweites Element sieht nach
    geprueft=true;const w=videoElement(vid.url);await warte(w,'loadeddata');await springe(w,t);vid.v=w;const anders=bild(true)!==summe;vid.v=v;weg(w);if(anders)return false}
}
const springe=(v,t)=>new Promise(ja=>{const u=setTimeout(da,4000);function da(){clearTimeout(u);v.removeEventListener('seeked',da);ja()}v.addEventListener('seeked',da);v.currentTime=t});
async function schritte(vid,weite,nimm){const v=await frisch(vid);for(let t=.02;t<v.duration-.02;t+=weite){await springe(v,t);if(nimm(t)===false)break}}
/* Fallende Balken */
async function liesBalken(vid,melde,abbruch){
  const{canvas,ruhe}=vid,w=canvas.width,h=canvas.height,tast=vid.bilder?balkenLage(vid.bilder,ruhe,vid.tast):vid.tast,H=Math.min(h,Math.ceil(tast.oben)+1),c=document.createElement('canvas');vid.bilder=null;c.width=w;c.height=H;
  const x=c.getContext('2d',{willReadFrequently:true});let r,n,daten=null,letzt,luecken,zuGrob;
  const hol=()=>{const v=vid.v;x.drawImage(v,0,0,v.videoWidth,H*v.videoHeight/h,0,0,w,H);return daten=x.getImageData(0,0,w,H).data},summe=neu=>{const d=neu||!daten?hol():daten;let q=0;for(let i=0;i<d.length;i+=404)q=(q*31+d[i])%1e9;return q};
  const anfang=tempo=>{r=neueRolle(tast,ruhe,tempo);n=0;letzt=-1;luecken=[];zuGrob=false},nimmt=(t,ab)=>{letzt=t;r.bild(t,hol());n++;melde(ab+(1-ab)*t/vid.dauer);return true};
  // Erst die Fallgeschwindigkeit, dafür reichen ein paar Sekunden mit Balken
  const suche=t=>!abbruch()&&nimmt(t,0)&&!r.tempo;anfang(0);if(!await spiele(vid,1,suche,summe)&&!abbruch()){vid.springen=true;anfang(0);await schritte(vid,.04,suche)}
  if(abbruch())return null;if(!r.tempo)r.fertig();const tempo=r.tempo,ab=Math.min(.5,letzt/vid.dauer*.5);if(!tempo)return null;
  // Dann alles von vorn, möglichst in doppeltem Tempo
  const lies=t=>{if(abbruch())return false;if(letzt>=0&&t-letzt<.028)return true;if(letzt>=0){luecken.push(t-letzt);if(luecken.length===60){luecken.sort((a,b)=>a-b);if(luecken[48]>.13){zuGrob=true;return false}}}return nimmt(t,ab)};
  let gut=false;for(const rate of[2,1]){if(gut||vid.springen||abbruch())break;anfang(tempo);gut=await spiele(vid,rate,lies,summe)&&!zuGrob}
  if(!gut&&!abbruch()){anfang(tempo);await schritte(vid,.08,lies)}
  if(abbruch())return null;const e=r.fertig();if(!e)return null;
  return{toene:trenneHaende(rolleLesen(e,tast).map(n=>({t:n.z0/e.tempo,d:(n.z1-n.z0)/e.tempo,p:n.p,schwarz:n.schwarz,c:n.c}))),bilder:n,quelle:'Balken'};
}
export async function liesVideo(vid,melde,abbruch){
  const a=await liesBalken(vid,melde,abbruch);if(abbruch())return null;if(a&&a.toene.length>=8)return a;
  const b=await liesTasten(vid,melde,abbruch);return !b||a&&a.toene.length>=b.toene.length?a||b:b;
}
/* Ohne Balken: die farbig leuchtenden Tasten */
async function liesTasten(vid,melde,abbruch){
  let v=vid.v;const{tast,canvas}=vid,w=canvas.width,h=canvas.height,T=tast.tasten,hoch=tast.unten-tast.oben,streif=document.createElement('canvas');streif.width=w;streif.height=9;const x=streif.getContext('2d',{willReadFrequently:true});
  const yB=[.018,.0215,.025].map(a=>Math.max(1,tast.oben-h*a)),yS=tast.oben+hoch*.4,yW=tast.oben+hoch*.86,fx=v.videoWidth/w,fy=v.videoHeight/h;
  let max=4096,n=0;const neu=()=>T.map(t=>t.weiss?[new Uint8Array(max*3)]:[new Uint8Array(max*3),new Uint8Array(max*3)]);let balken=neu(),taste=neu();const zeit=[];
  const lies=t=>{if(zeit.length&&t<=zeit.at(-1)+.004)return;if(n>=max){max*=2;const gr=a=>a.map(q=>q.map(o=>{const z=new Uint8Array(max*3);z.set(o);return z}));balken=gr(balken);taste=gr(taste)}
    [...yB,yS,yW].forEach((y,i)=>x.drawImage(v,0,y*fy,v.videoWidth,Math.max(1,fy),0,i,w,1));const d=x.getImageData(0,0,w,5).data;
    T.forEach((t,k)=>balken[k].forEach((_,m)=>{const X=Math.round(t.x+(t.weiss?0:(m?1:-1)*tast.breite*.17)),r=(z,c)=>{let s=0;for(let o=-1;o<=1;o++)s+=d[(z*w+Math.min(w-1,Math.max(0,X+o)))*4+c];return s/3};for(let c=0;c<3;c++){const q=[r(0,c),r(1,c),r(2,c)].sort((a,b)=>a-b);balken[k][m][n*3+c]=q[1];taste[k][m][n*3+c]=r(t.weiss?4:3,c)}}));zeit.push(t);n++};
  const nimm=t=>{if(abbruch())return false;v=vid.v;lies(t);melde(t/vid.dauer);return true};let z=0;if(vid.springen||!await spiele(vid,vid.dauer>40?1.5:1,nimm,()=>z++)&&!abbruch())await schritte(vid,.04,nimm);
  if(abbruch())return null;
  const A=toeneAusFarben(balken,zeit,T),B=toeneAusFarben(taste,zeit,T),guete=l=>{const s=l.filter(n=>n.d>.06&&n.d<4).length;return s-(l.length-s)*2},l=guete(A)>=guete(B)*.8?A:B;
  return{toene:l,bilder:n,quelle:'Tasten'};
}

function sauber(l){ // sehr leise Funde sind meist Obertöne; ein leiserer Ton, der in denselben klingenden fällt, ist nur sein Nachklang
  if(!l.length)return l;const v=l.map(n=>n.v).sort((a,b)=>a-b)[Math.floor(l.length*.6)],o=[];
  for(const n of l.filter(n=>n.v>=.65*v).sort((a,b)=>a.t-b.t||a.p-b.p)){const x=o.findLast(x=>x.p===n.p&&x.t<n.t&&n.t<x.t+x.d+.07);if(x&&n.v<.82*x.v)x.d=Math.max(x.d,n.t+n.d-x.t);else o.push({...n})}
  return o;
}
/* ---------- Musikaufnahme (Basic Pitch von Spotify) ---------- */
export async function liesMusik(datei,melde,abbruch){
  const roh=await datei.arrayBuffer(),AC=window.AudioContext||window.webkitAudioContext,ac=new AC();let b;try{b=await ac.decodeAudioData(roh)}catch{throw Error('Aus dieser Datei bekomme ich keinen Ton heraus.')}finally{ac.close?.()}
  const oc=new OfflineAudioContext(1,Math.ceil(b.duration*22050),22050),q=oc.createBufferSource();q.buffer=b;q.connect(oc.destination);q.start();const mono=await oc.startRendering();
  const{hoere}=await import('./ton.js?1');const l=await hoere(mono.getChannelData(0),new URL('ton/model.json',import.meta.url).href,melde);if(abbruch())return null;
  return{toene:teileHaende(sauber(l.filter(n=>n.p>=21&&n.p<=108&&n.d>.05)))};
}

/* ---------- Taktart und erster Schlag ---------- */
export function findeTakt(l){ // schwere Schläge: tiefe, lange und volle Anfänge kehren alle drei oder vier Schläge wieder
  const g=new Map();for(const n of l){const b=Math.round(n.q);if(Math.abs(n.q-b)>.13)continue;g.has(b)||g.set(b,{tief:127,w:0});const x=g.get(b);x.tief=Math.min(x.tief,n.p);x.w+=Math.min(4,n.dq)*(n.hand==='l'?1.6:1)}
  const n=Math.max(1,...g.keys())+1,m=[...g.values()].reduce((s,x)=>s+x.tief,0)/g.size,w=Array.from({length:n},(_,i)=>{const x=g.get(i);return x?x.w+Math.max(0,m-x.tief)*.35:0}),alle=w.reduce((a,b)=>a+b,0)/n||1;
  let best={wert:-1};for(const k of[4,3])for(let p=0;p<k;p++){let s=0,c=0;for(let i=p;i<n;i+=k){s+=w[i];c++}const v=c?s/c/alle*(k===4?1.04:.96)*(p?.94:1):0;if(v>best.wert)best={wert:v,takt:[k,4],schub:(k-p)%k}}
  return{takt:best.takt,schub:best.schub};
}
/* Klaviatur von Hand ausgerichtet */
export function handTastatur({w,h,links,rechts,oben,unten,von,bis}){
  if(rechts-links<50)rechts=links+50;if(unten-oben<12)unten=oben+12;const weiss=[];for(let p=von;p<=bis;p++)if(![1,3,6,8,10].includes(p%12))weiss.push(p);
  const br=(rechts-links)/weiss.length,tasten=[];for(let p=von;p<=bis;p++){const i=weiss.indexOf(p);tasten.push(i>=0?{p,x:links+br*(i+.5),weiss:true}:{p,x:links+br*(weiss.indexOf(p-1)+1),weiss:false})}
  return{tasten,oben,unten,breite:br,w,h};
}
