// Reihenfolge der Takte mit Wiederholungen, Fingersätze und Blattspiel. Reine Rechenarbeit ohne Zugriff auf die Seite.

/* ---------- Reihenfolge der Takte ---------- */
// takte: { anfang, ende: Wiederholungszeichen; klammer: [1] oder [2] oder null; segno, coda, zurCoda, fine, dc, ds }
export function reihenfolge(takte){
  const n=takte.length,M=takte.map((t,i)=>({...t,anfang:!!(t.anfang||takte[i-1]?.beides),ende:!!(t.ende||t.beides)}));
  M.forEach((m,i)=>{const k=M[i+1]?.klammer;if(m.klammer&&k&&!m.klammer.some(x=>k.includes(x)))m.ende=m.ende||Math.max(...k)>Math.max(...m.klammer)}); // erste Klammer ohne Zeichen führt trotzdem zurück
  const letzte=i=>{let a=i,b=i,x=2;while(a>0&&M[a-1].klammer)a--;while(b<n-1&&M[b+1].klammer)b++;for(;a<=b;a++)x=Math.max(x,...M[a].klammer);return x};
  const aus=[],segno=Math.max(0,M.findIndex(m=>m.segno)),coda=M.findLastIndex(m=>m.coda);let i=0,start=0,mal=1,zurueck=false,vor=false;
  while(i<n&&aus.length<n*8){const m=M[i];
    if(m.anfang&&start!==i){start=i;mal=1}else if(!m.klammer&&M[i-1]?.klammer&&aus.at(-1)===i-1){start=i;mal=1}
    if(m.klammer&&(zurueck?!m.klammer.includes(letzte(i)):!m.klammer.includes(mal))){i++;continue}
    aus.push(i);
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
