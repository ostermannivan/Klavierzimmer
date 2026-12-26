// Reihenfolge der Takte mit Wiederholungen, Fingersätze und Blattspiel. Reine Rechenarbeit ohne Zugriff auf die Seite.

/* ---------- Reihenfolge der Takte ---------- */
// takte: { anfang, ende: Wiederholungszeichen; klammer: [1] oder [2] oder null; segno, coda, zurCoda, fine, dc, ds }
// spruenge: { Takt: [{ n, ziel }] }: nach dem n-ten Spielen dieses Takts geht es bei ziel weiter; sie gelten statt eines Wiederholungszeichens dort
export function reihenfolge(takte,spruenge={}){
  const n=takte.length,M=takte.map((t,i)=>({...t,anfang:!!(t.anfang||takte[i-1]?.beides),ende:!!(t.ende||t.beides)}));
  M.forEach((m,i)=>{const k=M[i+1]?.klammer;if(m.klammer&&k&&!m.klammer.some(x=>k.includes(x)))m.ende=m.ende||Math.max(...k)>Math.max(...m.klammer)}); // erste Klammer ohne Zeichen führt trotzdem zurück
  const letzte=i=>{let a=i,b=i,x=2;while(a>0&&M[a-1].klammer)a--;while(b<n-1&&M[b+1].klammer)b++;for(;a<=b;a++)x=Math.max(x,...M[a].klammer);return x};
  const aus=[],segno=Math.max(0,M.findIndex(m=>m.segno)),coda=M.findLastIndex(m=>m.coda);const oft={};let i=0,start=0,mal=1,zurueck=false,vor=false;
  while(i<n&&aus.length<n*8){const m=M[i];
    if(m.anfang&&start!==i){start=i;mal=1}else if(!m.klammer&&M[i-1]?.klammer&&aus.at(-1)===i-1){start=i;mal=1}
    if(m.klammer&&(zurueck?!m.klammer.includes(letzte(i)):!m.klammer.includes(mal))){i++;continue}
    aus.push(i);
    if(spruenge[i]){oft[i]=(oft[i]||0)+1;const j=spruenge[i].find(x=>x.n===oft[i]);mal=1;i=start=j&&j.ziel<n?j.ziel:i+1;continue}
    if(zurueck&&m.fine)break;
    if(zurueck&&m.zurCoda&&coda>i&&!vor){vor=true;i=start=coda;continue}
    if(m.ende&&!zurueck){const max=m.klammer?letzte(i):2;if(mal<max){mal++;i=start;continue}start=i+1;mal=1}
    if((m.dc||m.ds)&&!zurueck){zurueck=true;i=start=m.ds?segno:0;continue}
    i++}
  return aus;
}

/* ---------- Fingersatz ---------- */
// Bequeme Abstände in Halbtönen zwischen zwei Fingern der rechten Hand (nach Parncutt u. a. 1997): äußerst, bequem und entspannt, nach unten und nach oben
const SPANNE={12:[-5,-3,1,5,8,10],13:[-4,-2,3,7,10,12],14:[-3,-1,5,9,12,14],15:[-1,1,7,10,13,15],23:[1,1,1,3,4,5],24:[1,1,3,4,5,7],25:[2,2,5,6,8,10],34:[1,1,1,3,3,4],35:[1,1,3,4,5,7],45:[1,1,1,2,3,5]};
const schwarz=p=>[1,3,6,8,10].includes(((p%12)+12)%12);
export const G={sprung:8,weich:.88,hart:1.1,unter:2.7,unterS:3.6,daumenS:2.8,kleinS:3.4,vier:.4,fuenf:.05,drei:.15,zwei:2,ton:.8};
function abstand(f1,a,f2,b,v,mass){ // a, b: Tonhöhen; v: +1 rechte Hand, -1 linke Hand
  let d=(b-a)*v;if(f1===f2)return d?G.sprung+Math.min(6,Math.abs(d)*.3):0;if(f1>f2){[f1,f2]=[f2,f1];[a,b]=[b,a];d=-d}
  const s=SPANNE[f1*10+f2],m=x=>x>3?x*mass:x;let k=0;
  if(d>m(s[3]))k+=(d-m(s[3]))*G.weich;if(d>m(s[4]))k+=(d-m(s[4]))*G.hart;if(d>m(s[5]))k+=12;
  if(d>=0||f1!==1){if(d<s[2])k+=(s[2]-d)*G.weich*.8;if(d<s[1])k+=(s[1]-d)*G.hart+(f1>1&&d<=0?9:0)}
  else{k+=schwarz(a)?schwarz(b)?G.unter+1:G.unter+G.unterS:schwarz(b)?G.unter*.6:G.unter;if(d<-2)k+=(-2-d)*G.weich*1.2;if(d<s[0])k+=12;if(f2===5)k+=5;if(f2===2)k+=G.zwei}
  return k;
}
const KOMBI=[[],[],[],[],[],[]];for(let m=1;m<32;m++){const l=[1,2,3,4,5].filter(i=>m>>(i-1)&1);KOMBI[l.length].push(l)}
const eigen=(f,p,ton)=>(f===1&&ton!=null&&((p-ton)%12+12)%12===0?-G.ton:0)+(f===4?G.vier:f===5?G.fuenf:f===3?G.drei:0)+(schwarz(p)?f===1?G.daumenS:f===5?G.kleinS:0:0);
/* gruppen: [{ t: Beginn, bis: Ende, noten: [{ id, p, f?: fester Finger }] }] einer Hand, nach Zeit geordnet; Rückgabe: Map id → { f, wichtig } */
export function fingersatz(gruppen,hand,mass=1,ton=null){ // ton: Grundton; der Daumen landet gern dort, wie bei den Tonleitern
  const v=hand==='l'?-1:1,g=gruppen.map(x=>({...x,noten:[...x.noten].sort((a,b)=>(a.p-b.p)*v).filter((n,i,l)=>!i||n.p!==l[i-1].p).slice(0,5)})).filter(x=>x.noten.length);
  let vor=null;const spur=[];
  g.forEach((x,i)=>{const N=x.noten,alle=KOMBI[N.length],frei=alle.filter(k=>k.every((f,j)=>!N[j].f||N[j].f===f)),l=(frei.length?frei:alle).map(k=>{
      let w=0;k.forEach((f,j)=>{w+=eigen(f,N[j].p,ton);for(let h=j+1;h<k.length;h++)w+=abstand(f,N[j].p,k[h],N[h].p,v,mass)*(h===j+1?1:.6)});return{k,w,von:-1}});
    if(vor){const y=g[i-1],pause=x.t-y.bis,ruhe=pause>.9?.12:pause>.2?.5:1;
      for(const b of l){let best=1e9;vor.forEach((a,ai)=>{const A=y.noten,B=N;let u;
          if(A.length===1&&B.length===1)u=abstand(a.k[0],A[0].p,b.k[0],B[0].p,v,mass);
          else{u=(abstand(a.k.at(-1),A.at(-1).p,b.k.at(-1),B.at(-1).p,v,mass)+abstand(a.k[0],A[0].p,b.k[0],B[0].p,v,mass))*.45;
            for(const[j,n]of A.entries()){const h=B.findIndex(m=>m.p===n.p);if(h>=0)u+=a.k[j]===b.k[h]?-.6:1.5}}
          const s=a.w+u*ruhe;if(s<best){best=s;b.von=ai}});b.w+=best}}
    spur.push(vor=l)});
  const aus=new Map();if(!g.length)return aus;let z=spur.at(-1).reduce((b,x,i,l)=>x.w<l[b].w?i:b,0);const wahl=[];for(let i=g.length-1;i>=0;i--){wahl[i]=spur[i][z].k;z=spur[i][z].von}
  g.forEach((x,i)=>{const k=wahl[i],y=g[i-1],a=wahl[i-1];let w=!y||x.t-y.bis>.9;
    if(!w){const lage=(n,f)=>n.p*v-[0,0,2,4,5,7][f],eins=x.noten.length===1&&y.noten.length===1;
      w=eins?x.noten[0].p!==y.noten[0].p&&(Math.abs(lage(x.noten[0],k[0])-lage(y.noten[0],a[0]))>2||k[0]===a[0]):x.noten.length>1&&(x.noten.length!==y.noten.length||k+''!==a+'')||x.noten.length===1}
    x.noten.forEach((n,j)=>aus.set(n.id,{f:k[j],wichtig:w}))});
  return aus;
}

/* ---------- Blattspiel ---------- */
const zufall=s=>{let a=0;for(const c of String(s))a=Math.imul(a^c.charCodeAt(0),2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const STUFEN=['Hände abwechselnd, ganz ruhige Noten','Links lange Töne, rechts Viertel','Achtel und erste Vorzeichen','Größerer Umfang, links Zweiklänge','Dreivierteltakt und gebrochene Akkorde','Punktierte Noten und Moll','Sechzehntel, links Achtelbegleitung','Synkopen, viele Vorzeichen'];
const TON=[['C',0],['G',7],['F',5],['D',2],['B',10],['A',9],['Es',3],['E',4],['As',8],['H',11]],VZ={C:0,G:1,F:-1,D:2,B:-2,A:3,Es:-3,E:4,As:-4,H:5};
export function blattspiel(stufe,saat){ // liefert Töne in Vierteln, dazu Takt, Tonart und Tempo
  const z=zufall(saat+'/'+stufe),w=l=>l[Math.floor(z()*l.length)],St=Math.max(1,Math.min(8,stufe)),moll=St>=6&&z()<.45;
  const [name,g]=w(TON.slice(0,[0,1,1,3,4,5,7,8,10][St])),vz=VZ[name],grund=moll?(g+9)%12:g,leiter=moll?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
  const drei=St===5||(St>5&&z()<.35),schl=drei?3:4,takte=St<4?4:8,hoch=St<=3?[0,4]:St<=5?[-1,7]:[-2,9];
  const folge=takte===4?[0,w([3,5]),4,0]:[0,w([5,3]),w([3,1]),4,0,w([3,5]),4,0];
  const stamm=(b,k)=>{const o=Math.floor(k/7),s=((k%7)+7)%7;return b+leiter[s]+12*o},erh=(k,akk)=>moll&&akk===4&&((k%7)+7)%7===6?1:0;
  let R=60+grund;if(R>67)R-=12;if(St<=2)R=60;let L=48+grund;if(L>54)L-=12;
  const zelle=(rest,stark)=>{const l=[[1,[1]]];if(rest>=2)l.push([2,[2]],[2,[1,1]]);if(St>=3)l.push([1,[.5,.5]],[1,[.5,.5]]);if(St>=6&&rest>=2&&stark)l.push([2,[1.5,.5]],[2,[1.5,.5]]);if(St>=7)l.push([1,[.25,.25,.25,.25]],[1,[.5,.25,.25]]);if(St>=8&&rest>=2)l.push([2,[.5,1,.5]],[2,[.5,1,.5]]);if(St===1&&rest>=2)return w([[2,[2]],[2,[2]],[2,[1,1]]]);return w(l)};
  const l=[];let k=w([0,2,4]),richtung=1;
  const melodie=(t,akk,basis,hand,ende)=>{const st=t*schl;let s=0;
    const nimm=(q,d,deg)=>{l.push({q,dq:d,p:stamm(basis,deg)+erh(deg,akk),hand})},akkTon=x=>[0,2,4].includes((((x-akk)%7)+7)%7);
    if(ende){const u=k>3&&hoch[1]>=7?7:0,a=k>u||hoch[0]>u-1?u+1:u-1;if(St>1&&Math.abs(a-k)<4){nimm(st,1,Math.min(hoch[1],a)===u?u-1:Math.min(hoch[1],a));nimm(st+1,schl-1,u)}else nimm(st,schl,u);return}
    while(s<schl-1e-6){const[len,m]=zelle(schl-s,s%2===0);let o=0;m.forEach((d,i)=>{
        if(z()<.28)richtung=-richtung;if(k>=hoch[1])richtung=-1;if(k<=hoch[0])richtung=1;
        if(t||s||i){k+=richtung*(z()<(St<3?.12:.2)?2:z()<.1&&St>4?3:1);k=Math.max(hoch[0],Math.min(hoch[1],k))}
        if(!i&&(s===0||St<4)&&!akkTon(k)){const c=[k-1,k+1,k-2,k+2].filter(x=>akkTon(x)&&x>=hoch[0]&&x<=hoch[1]);if(c.length)k=c[0]}
        nimm(st+s+o,d,k);o+=d});s+=len}};
  for(let t=0;t<takte;t++){const akk=folge[t],st=t*schl,ende=t===takte-1,b=x=>stamm(L,x)+erh(x,akk),leg=(q,d,...x)=>x.forEach(y=>l.push({q:st+q,dq:d,p:b(y),hand:'l'})),r=akk>4?akk-7:akk;
    if(St===1&&t>=2){melodie(t,akk,48,'l',ende);if(t===2)k=Math.max(0,Math.min(4,k));continue}
    melodie(t,akk,R,'r',ende);if(St===1)continue;
    if(ende||St===2)leg(0,schl,...(St>=4?[r,r+4]:[r]));
    else if(St===3){leg(0,2,r);leg(2,2,r+(r>2?-3:4)-(r>2?0:0))}
    else if(St===4)leg(0,schl,...w([[r,r+4],[r,r+2]]));
    else if(St===5||(schl===3&&St===6)){leg(0,1,r);leg(1,1,r+2);leg(2,1,r+4)}
    else if(St===6){leg(0,2,r,r+2,r+4);leg(2,2,r,r+2,r+4)}
    else for(let q=0;q<schl*2;q++)leg(q/2,.5,St===7?[r,r+4,r+2,r+4][q%4]:[r,r+4,r+7,r+4][q%4])}
  // Hände auseinanderhalten: links rückt eine Oktave tiefer, wenn es sonst eng wird
  const links=l.filter(n=>n.hand==='l'),eng=links.some(x=>l.some(y=>y.hand==='r'&&y.q<x.q+x.dq&&x.q<y.q+y.dq&&y.p-x.p<1));if(eng&&St>1){if(Math.min(...links.map(n=>n.p))>=45)links.forEach(n=>n.p-=12);else l.forEach(n=>{if(n.hand==='r')n.p+=12})}
  return{l,takt:[schl,4],vz,bpm:[60,60,60,63,72,69,63,66][St-1],ton:moll?{C:'a',G:'e',F:'d',D:'h',B:'g',A:'fis',Es:'c',E:'cis',As:'f',H:'gis'}[name]+'-Moll':name+'-Dur'};
}

/* Leichtere Griffe: Rechts bleibt der oberste Ton (Melodie), links der tiefste (Bass). Für jeden zu weiten Ton wird die
   Lösung gewählt, die am wenigsten auffällt: weglassen, eine Oktave heranrücken oder von der anderen Hand spielen lassen.
   griff: Töne einer Hand, tief nach hoch [{id,p}]. andere: Töne, die die andere Hand gerade spielt oder hält [{id,p,neu,frei}];
   neu = beginnt im selben Moment, frei = darf einen Ton dazubekommen. */
export function griffWahl(griff,hand,andere,max,art='auto'){
  const fest=hand==='l'?griff[0]:griff.at(-1),bleibt=griff.filter(n=>Math.abs(n.p-fest.p)<=max),fern=griff.filter(n=>!bleibt.includes(n)),
    weg=[],um=[],hin=[],da=bleibt.map(n=>n.p),dort=andere.map(n=>n.p);
  if(art==='arpeggio')return{fest,bleibt:griff,weg,um,hin,arpeggio:fern.length>0,klang:griff.map(n=>n.p)};
  for(const n of fern){
    if(art==='weg'){weg.push(n);continue}
    const klasse=p=>p%12===n.p%12,wahl=[[da.some(klasse)?.4:dort.some(klasse)?.8:3.2,'weg']];
    let p=n.p;while(Math.abs(p-fest.p)>max)p+=p<fest.p?12:-12;
    if((p-fest.p)*(n.p-fest.p)>0&&!da.includes(p)&&!dort.includes(p)&&da.length<4){
      const nah=Math.min(...da.map(x=>Math.abs(x-p))),tief=Math.min(p,...da);
      let k=1+(nah<3?2:0)+(nah<7&&tief<43?4:nah<5&&tief<48?1.8:0); // enge Griffe klingen im Bass dumpf
      if(hand==='l'?dort.some(x=>x<p):dort.some(x=>x>p))k+=2;wahl.push([k,'um',p])}
    const neu=andere.filter(x=>x.neu),ziel=neu.length&&neu.length<4&&neu.every(x=>x.frei);
    if(ziel&&!dort.includes(n.p)){const alle=[...neu.map(x=>x.p),n.p],innen=hand==='l'?n.p<Math.min(...neu.map(x=>x.p)):n.p>Math.max(...neu.map(x=>x.p));
      if(innen&&Math.max(...alle)-Math.min(...alle)<=Math.min(max,12))wahl.push([1.2,'hin'])}
    const[,w,q]=wahl.sort((a,b)=>a[0]-b[0])[0];
    if(w==='weg')weg.push(n);else if(w==='um'){um.push({n,p:q,okt:(q-n.p)/12});da.push(q)}else{hin.push(n);dort.push(n.p)}
  }
  return{fest,bleibt,weg,um,hin,arpeggio:false,klang:da.sort((a,b)=>a-b)};
}

/* Akkorde bestimmen. noten: [{q,dauer,p}] in Vierteln, takte: [{q,ende}], schlag: Länge eines Schlags, vz: Vorzeichen (+ Kreuze, − Be).
   Jeder Takt wird so in Abschnitte geteilt, dass die Akkorde möglichst gut passen und möglichst selten wechseln. */
const AKK=[['',[0,4,7],0],['m',[0,3,7],0],['7',[0,4,7,10],.05],['m7',[0,3,7,10],.07],['maj7',[0,4,7,11],.08],['°',[0,3,6],.08],['m7♭5',[0,3,6,10],.1],['sus4',[0,5,7],.13],['sus2',[0,2,7],.15],['+',[0,4,8],.16]];
const QUINT=[['C',0],['G',1],['D',2],['A',3],['E',4],['H',5],['Fis',6],['Cis',7],['Gis',8],['Dis',9],['Ais',10],['F',-1],['B',-2],['Es',-3],['As',-4],['Des',-5],['Ges',-6]];
// Arpeggios, bei denen die Hand weiter greifen oder sich drehen müsste. Der tiefste Ton der linken Hand (rechts der höchste) bleibt, weite Töne rücken um Oktaven heran.
export function figuren(noten,takte,max,takt=[4,4]){
  const aus=[],e=1e-3;
  for(const hand of'rl')takte.forEach((t,i)=>{
    const a=noten.filter(n=>n.hand===hand&&n.takt===i),m=new Map();for(const n of a){const k=Math.round(n.q*1000);m.set(k,[...m.get(k)||[],n])}
    const folge=[...m.values()].filter(g=>g.length===1).map(g=>g[0]).sort((x,y)=>x.q-y.q),lang=t.ende-t.q;if(folge.length<3)return;
    const schlag=takt[1]===8&&takt[0]%3===0?1.5:1,um=[];
    // So viele Schläge zusammen betrachten, dass mindestens drei Töne in einer Handlage liegen
    const teile=[schlag,2*schlag,lang].filter(w=>w<=lang+e&&Math.abs(lang/w-Math.round(lang/w))<e),in_=q=>w=>folge.filter(n=>n.q>=q-e&&n.q<q+w-e);
    const w=teile.find(w=>{const z=[];for(let q=t.q;q<t.ende-e;q+=w){const k=in_(q)(w).length;k&&z.push(k)}return z.filter(k=>k>=3).length>=z.length/2});if(!w)return;
    for(let q=t.q;q<t.ende-e;q+=w){
      const s=in_(q)(w);if(s.length<3||s.some((n,k)=>k&&n.q-s[k-1].q>(hand==='l'?1:.75)+e))continue;
      const spr=s.slice(1).map((n,k)=>Math.abs(n.p-s[k].p)).filter(x=>x);if(new Set(s.map(n=>n.p%12)).size>4||spr.filter(x=>x>=3).length<spr.length*.6)continue; // Läufe und Melodien bleiben
      const f=hand==='l'?Math.min(...s.map(n=>n.p)):Math.max(...s.map(n=>n.p)),r=hand==='l'?1:-1;
      for(const n of s){const d=(n.p-f)*r;if(d<=max)continue;let z=d;while(z>max)z-=12;if(z<=0){if(d<=12)continue;z=d;while(z>12)z-=12}um.push({n,p:f+z*r,okt:(z-d)/12*r})}
    }
    if(um.length)aus.push({hand,takt:i,um,alle:a});
  });
  return aus;
}
export const tonNamen=(pc,vz=0)=>QUINT.filter(([,q])=>((q*7)%12+12)%12===pc).sort((a,b)=>Math.abs(a[1]-vz-2)-Math.abs(b[1]-vz-2))[0][0];
export function akkorde(noten,takte,schlag=1,vz=0){
  const N=[...noten].sort((a,b)=>a.q-b.q),aus=[],leiter=new Set([-1,0,1,2,3,4,5].map(i=>(((i+vz)*7)%12+12)%12));
  const bester=(a,b)=>{
    const g=new Array(12).fill(0);let sum=0,bass=null,bg=0;const l=[];
    for(const n of N){if(n.q>=b-1e-3)break;const e=n.q+n.dauer;if(e<=a+1e-3)continue;const d=Math.min(b,e)-Math.max(a,n.q);if(d<=0)continue;l.push([n,d]);
      const w=Math.sqrt(d)*(n.p<60?1.25:1)*(n.q>=a-1e-3&&Math.abs((n.q-a)/schlag-Math.round((n.q-a)/schlag))<.02?1.25:1);g[n.p%12]+=w;sum+=w}
    if(!sum)return null;const tief=Math.min(...l.map(([n])=>n.p));for(const[n,d]of l){if(n.p>tief+12)continue;const s=d*(n.q<=a+1e-3?2.5:1)*(1-(n.p-tief)/16);if(s>bg){bg=s;bass=n.p%12}}
    const arten=g.filter(x=>x>sum*.04).length;let best=null;
    for(let r=0;r<12;r++)for(const[s,t,k]of AKK){
      let p=-k;const da=t.map(i=>g[(r+i)%12]/sum),drin=da.reduce((x,y)=>x+y,0);p+=drin-1.1*(1-drin);
      if(da[0]<.05)p-=.35;if(da[1]<.04)p-=.22;if(da[2]<.03)p-=s==='°'||s==='+'||s==='m7♭5'?.3:.06;if(t.length>3&&da[3]<.09)p-=.3;
      if(bass===r)p+=.22;else if(t.some(i=>(r+i)%12===bass))p+=t.length>3?-.14:.04;
      if(t.every(i=>leiter.has((r+i)%12)))p+=.07; // Töne der Tonart liegen näher, vor allem wenn die Terz fehlt
      if(!best||p>best.p)best={p,r,s,bass}}
    return arten<2&&best.p<.9?{...best,p:.2,s:null}:best}; // ein einzelner Ton ist noch kein Akkord
  for(const t of takte){
    const n=Math.max(1,Math.round((t.ende-t.q)/schlag)),L=(t.ende-t.q)/n,opt=[{w:0,l:[]}];
    for(let e=1;e<=n;e++){opt[e]=null;for(let a=0;a<e;a++){const len=e-a;if(!opt[a]||(len===3&&n===4)||(a%2&&len>1&&n%3))continue;
      const x=bester(t.q+a*L,t.q+e*L),w=opt[a].w+(x?x.p*len:0)-(a?.42:0);if(!opt[e]||w>opt[e].w)opt[e]={w,l:[...opt[a].l,x&&{q:t.q+a*L,...x}]}}}
    for(const x of opt[n].l)if(x&&x.s!==null&&x.p>-.1){const name=tonNamen(x.r,vz)+x.s+(x.bass!==x.r?'/'+tonNamen(x.bass,vz):'');if(aus.at(-1)?.name!==name)aus.push({q:x.q,name})}
  }
  return aus;
}

/* Gehörtraining: kurze Melodien zum Nachspielen, in acht Stufen */
export const HOERSTUFEN=['Drei Töne, nur Schritte','Vier Töne, Schritte und kleine Sprünge','Fünf Töne im Fünftonraum','Vier Töne in der ganzen Oktave','Fünf Töne, auch in G- und F-Dur','Sechs Töne, auch in Moll','Sieben Töne mit großen Sprüngen','Acht Töne mit Vorzeichen'];
export function hoerMelodie(stufe,saat){
  let h=2166136261;for(const c of String(saat)+'|'+stufe)h=Math.imul(h^c.charCodeAt(0),16777619);const z=()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296},w=l=>l[Math.floor(z()*l.length)];
  const[anz,oben,sprung,tonarten]=[[3,4,1,['C-Dur']],[4,4,2,['C-Dur']],[5,4,3,['C-Dur']],[4,7,4,['C-Dur']],[5,7,3,['C-Dur','G-Dur','F-Dur']],[6,7,4,['a-Moll','d-Moll','e-Moll','G-Dur']],[7,8,6,['C-Dur','D-Dur','a-Moll','B-Dur']],[8,8,5,['C-Dur','F-Dur','a-Moll','g-Moll']]][stufe-1];
  const T={'C-Dur':[60,0],'G-Dur':[55,1],'F-Dur':[65,-1],'D-Dur':[62,2],'B-Dur':[58,-2],'a-Moll':[57,0],'d-Moll':[62,-1],'e-Moll':[64,1],'g-Moll':[55,-2]},ton=w(tonarten),moll=/Moll/.test(ton),[g,vz]=T[ton],L=moll?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11],p=s=>g+12*Math.floor(s/7)+L[(s%7+7)%7];
  let s=w([0,2,4]);const st=[s];let gleich=0;
  while(st.length<anz){const rest=anz-st.length;let l=[];for(let d=-sprung;d<=sprung;d++){const n=s+d;if(n<0||n>oben||!d&&(gleich||stufe<3))continue;if(rest===1&&stufe<4&&![0,2,4].includes(n%7))continue;if(st.length>1&&n===st.at(-2)&&z()<.6)continue;l.push(...Array(Math.abs(d)===1?4:Math.abs(d)===2?3:2).fill(n))}
    if(!l.length)l=[s?s-1:1];const n=w(l);gleich=n===s;s=n;st.push(s)}
  const noten=st.map(x=>({p:p(x),d:1}));if(stufe===8){const i=1+Math.floor(z()*(anz-3)),r=noten[i+1].p-noten[i-1].p;if(st[i]!==st[i+1]){const q=noten[i+1].p+(r>0?-1:1);if(q!==noten[i-1].p&&Math.abs(q-noten[i-1].p)<=12)noten[i].p=q}}
  if(stufe>=7)for(let i=0;i+1<anz-1;i+=2)if(z()<.4)noten[i].d=noten[i+1].d=.5;noten.at(-1).d=2;
  return{ton,moll,tonP:g%12,vz,grund:g,noten,bpm:stufe<4?72:84,klang:moll?[g,g+3,g+7]:[g,g+4,g+7]};
}

/* Rhythmus und Lautstärke auswerten. l: getroffene Töne [{dt (ms, minus = zu früh), m (Takt), h ('r'/'l'), v (0–1)}],
   viertel: ms je Viertel, dynamik: gedruckte Angaben [{m,wert,text}]. Eine gleichbleibende Verschiebung (Technik, Gewohnheit) wird herausgerechnet. */
const sek=ms=>(Math.round(Math.abs(ms)/10)/100).toFixed(2).replace('.',',')+' Sekunden';
export function auswertung(l,viertel=600,dynamik=[],nr=m=>m+1){
  const mitte=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?n%2?s[n>>1]:(s[n/2-1]+s[n/2])/2:0},mw=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,takte=new Map();
  for(const x of l){if(!takte.has(x.m))takte.set(x.m,[]);takte.get(x.m).push(x)}
  const t=l.filter(x=>x.dt!=null),mi=t.length?mitte(t.map(x=>x.dt)):0,tol=Math.max(50,viertel*.08),reihe=[...takte].sort((a,b)=>a[0]-b[0]).map(([m,x])=>{const d=x.filter(y=>y.dt!=null).map(y=>y.dt-mi),v=h=>mw(x.filter(y=>y.h===h&&y.v!=null).map(y=>y.v));return{m,n:x.length,dt:d.length?mw(d):null,r:v('r'),l:v('l'),v:mw(x.map(y=>y.v))}});
  const bereiche=(ok)=>{const b=[];for(const x of reihe){const a=ok(x);if(!a)continue;const e=b.at(-1);if(e&&e.a===a&&x.m===e.bis+1){e.bis=x.m;e.w.push(x)}else b.push({a,von:x.m,bis:x.m,w:[x]})}return b},ort=b=>b.von===b.bis?`Takt ${nr(b.von)}`:`Takt ${nr(b.von)} bis ${nr(b.bis)}`;
  const rhythmus=[],laut=[],treff=t.length?Math.round(100*t.filter(x=>Math.abs(x.dt-mi)<=tol).length/t.length):null;
  if(t.length>=8){
    const b=bereiche(x=>x.dt==null||x.n<2?0:x.dt<-tol?-1:x.dt>tol?1:0).sort((x,y)=>Math.max(...y.w.map(k=>Math.abs(k.dt)))-Math.max(...x.w.map(k=>Math.abs(k.dt)))).slice(0,3).sort((x,y)=>x.von-y.von);
    for(const x of b)rhythmus.push({takt:[x.von,x.bis],text:`${ort(x)}: Du kommst zu ${x.a<0?'früh':'spät'}, im Schnitt ${sek(mw(x.w.map(k=>k.dt)))} ${x.a<0?'vor':'nach'} dem Schlag.`});
    if(!b.length)rhythmus.push({text:treff>=85?'Du bleibst sehr gleichmäßig im Takt.':'Kein Takt ist deutlich zu früh oder zu spät, aber einzelne Töne schwanken noch.'});
    if(Math.abs(mi)>=60&&Math.abs(mi)<=200)rhythmus.push({text:`Insgesamt spielst du etwa ${sek(mi)} ${mi<0?'vor':'nach'} dem Schlag. Das kann auch an der Bluetooth-Verbindung liegen.`});
  }
  const vs=l.map(x=>x.v).filter(v=>v!=null),schwank=vs.length?Math.sqrt(mw(vs.map(v=>(v-mw(vs))**2))):0;
  if(vs.length>=8&&schwank>.004){
    const R=mw(l.filter(x=>x.h==='r').map(x=>x.v)),L=mw(l.filter(x=>x.h==='l').map(x=>x.v));
    if(R!=null&&L!=null)laut.push({text:L>R+.02?'Deine linke Hand ist lauter als die rechte. Nimm die Begleitung zurück, damit die Melodie trägt.':R-L<.05?'Beide Hände sind etwa gleich laut. Die Melodie darf noch etwas mehr herauskommen.':'Die rechte Hand ist lauter als die linke. So kommt die Melodie gut heraus.'});
    const d=[...dynamik].sort((a,b)=>a.m-b.m);let vor=null;for(let i=0;i<d.length;i++){const bis=d[i+1]?.m??1e9,w=reihe.filter(x=>x.m>=d[i].m&&x.m<bis).map(x=>x.v);if(!w.length)continue;const v=mitte(w);if(vor&&vor.wert!==d[i].wert){const auf=d[i].wert>vor.wert;if(auf?v<vor.v+.02:v>vor.v-.02)laut.push({takt:[d[i].m,d[i].m],text:`Ab Takt ${nr(d[i].m)} steht ${d[i].text}. Du wirst dort noch nicht ${auf?'lauter':'leiser'}.`})}vor={v,wert:d[i].wert}}
    const aus=reihe.map((x,i)=>{const u=reihe.slice(Math.max(0,i-2),i+3).filter(y=>y!==x&&!d.some(k=>k.m>Math.min(x.m,y.m)&&k.m<=Math.max(x.m,y.m))).map(y=>y.v);return{x,d:u.length>1?x.v-mitte(u):0}}).filter(k=>Math.abs(k.d)>.12).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,2).sort((a,b)=>a.x.m-b.x.m);
    for(const k of aus)laut.push({takt:[k.x.m,k.x.m],text:`Takt ${nr(k.x.m)} ist deutlich ${k.d>0?'lauter':'leiser'} als die Takte daneben.`});
  }else if(vs.length>=8)laut.push({text:'Alle Töne kamen gleich laut an. Die Lautstärke lässt sich nur mit einem verbundenen Klavier messen.'});
  return{takte:reihe,mitte:mi,toleranz:tol,treff,rhythmus,laut,genug:t.length>=8};
}
