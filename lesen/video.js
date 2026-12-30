// Noten aus Videos mit fallenden Balken: Klaviatur finden, die Balken zu einer langen Rolle zusammensetzen, Töne ablesen.
const hell=(d,i)=>d[i]*.3+d[i+1]*.59+d[i+2]*.11;
/* Ruhiges Bild ohne Balken und Hände: mittlerer Wert je Bildpunkt aus mehreren Bildern */
export function ruheBild(bilder){const n=bilder.length,{width,height}=bilder[0],D=bilder.map(b=>b.data),aus=new Uint8ClampedArray(width*height*4),h=n>>1,a=new Uint8Array(n);
  for(let i=0;i<aus.length;i++){if((i&3)===3){aus[i]=255;continue}for(let k=0;k<n;k++){const v=D[k][i];let j=k;while(j>0&&a[j-1]>v){a[j]=a[j-1];j--}a[j]=v}aus[i]=a[h]}
  return{data:aus,width,height}}
/* Klaviatur: schwarze Tasten in Zweier- und Dreiergruppen, auch auf dunklen oder ungleich beleuchteten Bildern */
export function findeKlaviatur({data,width:w,height:h}){
  const L=new Float32Array(w),lo=new Float32Array(w),hi=new Float32Array(w),R=Math.max(12,Math.round(w/14)),B=16;
  const profil=y=>{for(let x=0;x<w;x++)L[x]=hell(data,(y*w+x)*4)};
  const reihe=y=>{profil(y);const n=Math.ceil(w/B),mi=[],ma=[];for(let b=0;b<n;b++){let p=255,q=0;for(let x=b*B;x<Math.min(w,b*B+B);x++){if(L[x]<p)p=L[x];if(L[x]>q)q=L[x]}mi.push(p);ma.push(q)}
    const r=Math.ceil(R/B);for(let b=0;b<n;b++){let p=255,q=0;for(let k=Math.max(0,b-r);k<=Math.min(n-1,b+r);k++){if(mi[k]<p)p=mi[k];if(ma[k]>q)q=ma[k]}for(let x=b*B;x<Math.min(w,b*B+B);x++){lo[x]=p;hi[x]=q}}
    const st=[];let a=-1;for(let x=0;x<=w;x++){const d=x<w&&hi[x]-lo[x]>26&&L[x]<lo[x]+(hi[x]-lo[x])*.45;if(d&&a<0)a=x;if(!d&&a>=0){st.push([a,x]);a=-1}}
    if(st.length<8)return null;const br=st.map(z=>z[1]-z[0]).sort((p,q)=>p-q),b=br[Math.floor(br.length*.6)];if(b<3)return null;
    const g=st.filter(z=>z[1]-z[0]>b*.55&&z[1]-z[0]<b*1.7&&z[0]>0&&z[1]<w);if(g.length<8)return null;return{m:g.map(z=>(z[0]+z[1])/2),b}};
  // Raster anpassen: Mitte der schwarzen Tasten = x0 + br * (Platz im Oktavmuster)
  const PL=[1,2,4,5,6],passe=({m,b})=>{let best=null;const okt=m.slice(5).map((x,i)=>x-m[i]).sort((p,q)=>p-q);if(okt.length<3)return null; // fünf schwarze Tasten weiter ist eine Oktave
    for(const start of new Set([okt[okt.length>>1]/7,okt[okt.length>>2]/7,b*1.6])){for(const o of[0,1,2,3,4])for(const f of[1,.97,1.03]){let br=start*f,x0=m[0]-br*PL[o],gut=0,feh=0,paare=[];
      for(let runde=0;runde<4;runde++){paare=[];feh=0;for(const x of m){const u=(x-x0)/br,k=Math.floor(u/7);let bk=null,bd=9;for(const kk of[k-1,k,k+1])for(let j=0;j<5;j++){const d=Math.abs(u-kk*7-PL[j]);if(d<bd){bd=d;bk=[kk*7+PL[j],kk*12+[1,3,6,8,10][j]]}}if(bd<.3){paare.push([bk[0],x,bk[1]]);feh+=bd}}
        if(paare.length<6)break;const n=paare.length,mu=paare.reduce((s,p)=>s+p[0],0)/n,mx=paare.reduce((s,p)=>s+p[1],0)/n;let z=0,q=0;for(const p of paare){z+=(p[0]-mu)*(p[1]-mx);q+=(p[0]-mu)**2}if(!q)break;br=z/q;x0=mx-br*mu}
      if(paare.length<6||br<b*1.1||br>b*2.6)continue;
      // Wie viele schwarze Tasten müssten zwischen der ersten und letzten liegen, und stört etwas in den Lücken E-F und H-C?
      const da=new Set(paare.map(p=>p[2])),s0=Math.min(...da),s1=Math.max(...da);let soll=0;for(let s=s0;s<=s1;s++)if([1,3,6,8,10].includes(((s%12)+12)%12))soll++;const guete=da.size/soll*(paare.length/m.length)-feh/paare.length*.8,wert=guete*Math.min(da.size,40);
      if(!best||wert>best.wert)best={x0,br,guete,wert,n:da.size,s0,s1,lage:new Map(paare.map(p=>[p[2],p[1]]))}}}return best};
  let best=null;for(let y=Math.floor(h*.06);y<h*.985;y+=3){const r=reihe(y);if(!r)continue;const p=passe(r);if(!p||p.guete<.72)continue;let H=0;for(let x=0;x<w;x+=2)H+=hi[x]-lo[x];const wert=p.wert*(1+Math.min(1,H/(w/2)/120)*.3);if(!best||wert>best.wert)best={...p,y,wert}}
  if(!best)return null;const{x0,br}=best,S=[1,3,6,8,10],W=[0,2,4,5,7,9,11],schw=[],weiss=[];
  for(let k=-7;k<80;k++){const x=x0+br*(k+.5);if(x>br*.25&&x<w-br*.25)weiss.push({s:W[((k%7)+7)%7]+12*Math.floor(k/7),x,weiss:true})}
  for(let o=-1;o<12;o++)PL.forEach((p,j)=>{const x=x0+br*(o*7+p);if(x>br*.2&&x<w-br*.2)schw.push({s:S[j]+12*o,x:best.lage.get(S[j]+12*o)??x,weiss:false})});
  // Tasten nur dort, wo wirklich eine Klaviatur ist
  const kontrast=(y,t)=>{const v=x=>{let s=0;for(let o=-1;o<=1;o++)s+=hell(data,(y*w+Math.max(0,Math.min(w-1,Math.round(x+o))))*4);return s/3};return(v(t.x-br*.47)+v(t.x+br*.47))/2-v(t.x)};
  const stark=y=>{let s=0,n=0;for(const t of schw){const k=kontrast(y,t);if(t.x>br&&t.x<w-br){s+=k;n+=k>0?1:0}}return s/schw.length};
  const s0=stark(best.y);let oben=best.y,unten=best.y;for(let y=best.y,l=0;y>1&&l<4;y--){if(stark(y)>s0*.5){oben=y;l=0}else l++}for(let y=best.y,l=0;y<h-1&&l<4;y++){if(stark(y)>s0*.45){unten=y;l=0}else l++}
  const mitte=Math.round((oben*2+unten)/3),kk=schw.map(t=>kontrast(mitte,t)),med=[...kk].sort((a,b)=>a-b)[kk.length>>1];let a=schw.findIndex((_,i)=>kk[i]>med*.3),z=schw.length-1;while(z>a&&kk[z]<=med*.3)z--;
  const nutz=[...weiss.filter(t=>t.x>schw[a].x-br*2.2&&t.x<schw[z].x+br*2.2),...schw.slice(a,z+1)],n=z-a+1;
  let basis;if(n>=34){basis=21+1-schw[a].s;if(((schw[a].s%12)+12)%12!==10)basis=Math.round((64.5-(schw[a].s+schw[z].s)/2)/12)*12}else basis=Math.round((62-(schw[a].s+schw[z].s)/2)/12)*12;
  return{tasten:nutz.map(t=>({p:basis+t.s,x:t.x,weiss:t.weiss})).filter(t=>t.p>=21&&t.p<=108).sort((p,q)=>p.p-q.p),oben,unten:Math.min(h-2,Math.round(oben+(unten-oben)/.64)),breite:br,w,h,guete:best.guete};
}
/* Sitzen die Balken genau über den Tasten? Bei gefilmten Klavieren sind sie oft etwas verschoben. */
export function balkenLage(bilder,grund,tast){
  const{w,oben,breite:br,tasten:T}=tast,teil=[0,1,2].map(()=>({c:0,s:0,n:0})),G=grund.data,wx=T.filter(t=>t.weiss),x0=wx[0].x-br/2;
  for(const{data:d}of bilder)for(let y=Math.round(oben*.05);y<oben*.85;y+=5){let a=-1;for(let x=0;x<=w;x++){let an=false;if(x<w){const i=(y*w+x)*4;an=Math.max(Math.abs(d[i]-G[i]),Math.abs(d[i+1]-G[i+1]),Math.abs(d[i+2]-G[i+2]))>75}
      if(an&&a<0)a=x;if(!an&&a>=0){const b=x-a;if(b>br*.3&&b<br*1.25&&a>0&&x<w){const m=(a+x)/2,f=((m-x0)/br-.5)*4*Math.PI,q=teil[Math.min(2,Math.floor(m/w*3))];q.c+=Math.cos(f);q.s+=Math.sin(f);q.n++}a=-1}}}
  const P=teil.map((q,i)=>({x:w*(i+.5)/3,d:Math.atan2(q.s,q.c)/(4*Math.PI)*br,n:q.n,k:q.n?Math.hypot(q.s,q.c)/q.n:0})).filter(p=>p.n>=12&&p.k>.55);if(!P.length)return tast;
  const n=P.reduce((s,p)=>s+p.n,0),mx=P.reduce((s,p)=>s+p.n*p.x,0)/n,md=P.reduce((s,p)=>s+p.n*p.d,0)/n;let z=0,q=0;for(const p of P){z+=p.n*(p.x-mx)*(p.d-md);q+=p.n*(p.x-mx)**2}const st=P.length>1&&q?z/q:0;
  return{...tast,tasten:T.map(t=>({...t,x:t.x+Math.max(-br*.24,Math.min(br*.24,md+st*(t.x-mx)))}))};
}
/* Die Rolle: Jedes Bild zeigt ein Stück der fallenden Balken. Übereinandergelegt ergeben viele Bilder einen langen, sauberen Notenstreifen.
   Leuchteffekte und Funken bewegen sich anders als die Balken und fallen dabei heraus, ausgelassene Bilder schaden nicht. */
export function neueRolle(tast,grund,tempo=0){
  const{w,oben,breite:br,tasten:T}=tast,N=T.length,H=Math.max(20,Math.round(oben-Math.max(2,grund.height*.004))),half=Math.max(1,Math.round(br*.045)),lagen=[];
  for(const t of T)for(const o of t.weiss?[-.38,0,.38]:[-.15,0,.15])lagen.push(Math.max(half,Math.min(w-1-half,Math.round(t.x+o*br))));
  const G=new Uint8ClampedArray(H*N*9),spur=(d,aus)=>{const z=half*2+1;for(let y=0;y<H;y++){let k=y*N*9;const zl=y*w*4;for(let l=0;l<N*3;l++){let r=0,g=0,b=0,i=zl+(lagen[l]-half)*4;for(let o=0;o<z;o++,i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}aus[k++]=r/z;aus[k++]=g/z;aus[k++]=b/z}}return aus};spur(grund.data,G);
  let sum=new Uint16Array(4096*N*3),farb=new Uint16Array(4096*N*3),zahl=new Uint16Array(4096),platz=4096,verloren=false,wege=[],davor=null,tDavor=0,S=0,tAlt=null,letzte=[],puffer=[],erst=null,kanten0=null,bilder=0;const korr=[];
  const wachse=n=>{while(platz<n)platz*=2;const gr=(a,f)=>{if(a.length>=platz*f)return a;const z=new Uint16Array(platz*f);z.set(a);return z};sum=gr(sum,N*3);farb=gr(farb,N*3);zahl=gr(zahl,1)};
  const kanten=D=>{ // Ober- und Unterkanten je Taste, aus der Mitte
    const l=[],Z=N*3;for(let k=0;k<N;k++){let b=0,by=0,bs=0,zu=-9;const fest=()=>{if(b){l.push(k*2+(bs>0?1:0),by);zu=by;b=0}};
      for(let y=3;y<H-3;y++){const i=(y*N+k)*3+1,g=D[i+Z]+D[i+2*Z]-D[i-Z]-D[i-2*Z],s=g>0?1:-1,v=g*s;if(b&&(s!==bs||y-by>3))fest();if(v>76&&v>b&&(y-zu>2||s!==bs)){b=v;by=y;bs=s}}fest()}return l};
  const versatz=(A,B,min,max)=>{ // um wie viele Zeilen ist B gegenüber A nach unten gerutscht?
    const n=max-min+1,h=new Float32Array(n+2);let i=0,j=0,m=0;const je=new Map();for(let q=0;q<A.length;q+=2){je.has(A[q])||je.set(A[q],[]);je.get(A[q]).push(A[q+1])}
    for(let q=0;q<B.length;q+=2)for(const y of je.get(B[q])||[]){const d=B[q+1]-y-min;if(d>=0&&d<n){h[d]++;m++}}let b=-1,w=0;for(let d=0;d<n;d++){const v=h[d]+.7*((h[d-1]||0)+(h[d+1]||0));if(v>w){w=v;b=d}}if(b<0)return null;const a=h[b-1]||0,c=h[b+1]||0;return{d:min+b+(c-a)/(a+h[b]+c||1),w,m}};
  const lege=(D,F,s)=>{const s0=Math.round(s);if(s0+H>=platz)wachse(s0+H+1024);const von=Math.round(H*.04),bis=Math.round(H*.93); // ganz unten leuchtet und sprüht es
    for(let y=von;y<bis;y++){const z=s0+H-1-y;if(z<0||zahl[z]>240)continue;zahl[z]++;const a=y*N*3,b=z*N*3;for(let q=0;q<N*3;q++){sum[b+q]+=D[a+q];farb[b+q]+=F[a+q]}}};
  const nimm=(t,D,F,K)=>{if(tAlt!==null){const x=letzte.at(-1);if(K.length>=8&&x.K.length===K.length&&K.every((v,i)=>v===x.K[i])){if(t-tAlt>.2)tAlt=t-.04;return} // doppeltes Bild, oder das Video steht
      let s=S+tempo*(t-tAlt),best=null;const spiel=Math.max(5,Math.round(tempo*.035));
      for(const x of letzte){const e=s-x.S,v=versatz(x.K,K,Math.round(e)-spiel,Math.round(e)+spiel);if(v&&v.w>=Math.min(2,K.length/2*.9))best=[...(best||[]),x.S+v.d-s]}
      if(best){best.sort((a,b)=>a-b);const c=best[best.length>>1];korr.push(c);s+=c*.8}else if(letzte.length&&K.length>6){const v=versatz(x.K,K,-3,Math.round(tempo*(t-tAlt)*3)+8);if(v&&v.w>=Math.min(K.length,x.K.length)/2*.5)s=x.S+v.d} // Das Video hat gestockt
      S=s}
    tAlt=t;wege.push([t,S]);letzte.push({S,K});if(letzte.length>5)letzte.shift();lege(D,F,S);bilder++};
  const suche=()=>{ // Fallgeschwindigkeit: Bei welcher finden sich die Kanten eines Bildes in den nächsten Bildern wieder?
    const Vm=1600,h=new Float32Array(Vm+1),n=puffer.length;let paare=0;for(let a=0;a<n;a++)for(let b=a+1;b<n&&b<a+13;b++){const A=puffer[a].K,B=puffer[b].K,dt=puffer[b].t-puffer[a].t;if(dt<.012||A.length<4||B.length<4)continue;if(dt>.45)break;paare++;
      const je=new Map();for(let q=0;q<A.length;q+=2){je.has(A[q])||je.set(A[q],[]);je.get(A[q]).push(A[q+1])}const m=2/Math.sqrt(A.length*B.length)*Math.min(1,dt/.15);
      for(let q=0;q<B.length;q+=2)for(const y of je.get(B[q])||[]){const v=(B[q+1]-y)/dt;if(v<20||v>Vm)continue;const br=Math.max(1,(.8+v*.009)/dt);for(let z=Math.max(0,Math.round(v-br)),e=Math.min(Vm,Math.round(v+br));z<=e;z++)h[z]+=m}}
    if(!paare)return{v:0,stark:0,paare,klar:0};let mx=0;for(let v=20;v<=Vm;v++)mx=Math.max(mx,h[v]);let b=0;for(let v=20;v<=Vm;v++)if(h[v]>=mx*.86){b=v;while(b<Vm&&h[b+1]>=h[b])b++;break}
    let z=0,k=0;const r=Math.max(3,Math.round(b*.03));for(let v=Math.max(20,b-r);v<=Math.min(Vm,b+r);v++)if(h[v]>h[b]*.7){const q=h[v]-h[b]*.7;z+=q*v;k+=q}
    let neben=1e-9;for(let v=20;v<=Vm;v++)if(Math.abs(v-b)>b*.25&&h[v]>neben)neben=h[v];
    return{v:k?z/k:0,stark:h[b]/paare,paare,klar:h[b]/neben}};
  return{get tempo(){return tempo},get verloren(){return verloren},
    bild(t,d){const F9=spur(d,new Uint8ClampedArray(H*N*9));if(davor&&t-tDavor<.35){let i=0;while(i<F9.length&&F9[i]===davor[i])i+=7;if(i>=F9.length)return} // noch dasselbe Bild
      davor=F9;tDavor=t;const D=new Uint8Array(H*N*3),F=new Uint8Array(H*N*3);for(let i=0,k=0;i<D.length;i++,k+=3){const a=Math.abs(F9[k]-G[k]),b=Math.abs(F9[k+1]-G[k+1]),c=Math.abs(F9[k+2]-G[k+2]);D[i]=a>b?a>c?a:c:b>c?b:c}
      for(let i=0;i<H*N;i++){F[i*3]=F9[i*9+3];F[i*3+1]=F9[i*9+4];F[i*3+2]=F9[i*9+5]}let voll=0;for(let i=1;i<D.length;i+=33)if(D[i]>55)voll++;if(voll>D.length/33*.4)return; // Vorspann, Blende: keine Balken
      const K=kanten(D);if(tempo)return nimm(t,D,F,K);
      const vor=puffer.at(-1);if(vor&&K.length&&vor.K.length===K.length&&K.every((x,i)=>x===vor.K[i]))return; // doppeltes Bild
      puffer.push({t,D,F,K});if(puffer.length%30===0){const x=suche();if(x.paare>150&&x.klar>1.8&&x.stark>.07){tempo=x.v;for(const p of puffer)nimm(p.t,p.D,p.F,p.K);puffer=[]}else if(puffer.length>=180){puffer.splice(0,60);verloren=true}}},
    fertig(){if(!tempo){const x=suche();if(x.stark<.06||x.klar<1.6)return null;tempo=x.v;for(const p of puffer)nimm(p.t,p.D,p.F,p.K);puffer=[]}
      const v=[];for(let i=0,j=0;i<wege.length;i++){while(j<wege.length&&wege[j][0]<wege[i][0]+1.5)j++;if(j<wege.length)v.push((wege[j][1]-wege[i][1])/(wege[j][0]-wege[i][0]))}v.sort((a,b)=>a-b);
      return{tempo:v.length>9?v[v.length>>1]:tempo,sum,farb,zahl,N,laenge:Math.ceil(S+H),bilder,korr}}};
}

/* Töne aus der Rolle ablesen */
export function rolleLesen(r,tast){
  const{sum,farb,zahl,N,laenge:Z,tempo}=r,T=tast.tasten,br=tast.breite,min=Math.max(3,Math.round(tempo*.035)),aus=[];
  const wert=(z,l)=>zahl[z]?sum[z*N*3+l]/zahl[z]:0;
  for(let k=0;k<N;k++){const w=T[k].weiss,C=new Float32Array(Z),A=new Float32Array(Z),B=new Float32Array(Z);for(let z=0;z<Z;z++){A[z]=wert(z,k*3);C[z]=wert(z,k*3+1);B[z]=wert(z,k*3+2)}
    // Buchstaben auf den Balken dürfen kein Loch reißen: kurze Lücken in der Mitte zählen nicht, wenn beide Ränder farbig bleiben
    const V=new Float32Array(Z);for(let z=0;z<Z;z++)V[z]=w?C[z]:Math.min(A[z],B[z]);
    if(w)for(let z=1;z<Z-1;z++){const m=Math.min(A[z],B[z]);if(m>60&&V[z]<m*.8&&V[z-1]>m*.7){let e=z;while(e<Z&&e-z<br*.5&&V[e]<m*.8&&Math.min(A[e],B[e])>m*.8)e++;if(e<Z&&V[e]>=m*.7)while(z<e){V[z]=Math.min(A[z],B[z]);z++}}}
    // Schwelle: über dem Schimmer der Umgebung
    const weit=Math.round(tempo*1.2),sch=new Float32Array(Z);{const q=32,n=Math.ceil(Z/q),ho=new Float32Array(n),ti=new Float32Array(n);for(let b=0;b<n;b++){let h=0,t=999;for(let z=b*q;z<Math.min(Z,b*q+q);z++){if(V[z]>h)h=V[z];if(V[z]<t)t=V[z]}ho[b]=h;ti[b]=t}
      const rr=Math.ceil(weit/q);for(let b=0;b<n;b++){let h=0,t=999;for(let j=Math.max(0,b-rr);j<=Math.min(n-1,b+rr);j++){if(ho[j]>h)h=ho[j];if(ti[j]<t)t=ti[j]}for(let z=b*q;z<Math.min(Z,b*q+q);z++)sch[z]=Math.max(42,t+(h-t)*.5)}}
    let a=-1;const stueck=(x,y)=>{if(y-x<min)return;const m=Math.floor((x+y)/2),c=[0,0,0];let n=0;for(let z=x+1;z<y-1;z++){const q=zahl[z];if(!q)continue;for(let j=0;j<3;j++)c[j]+=farb[(z*N+k)*3+j]/q;n++}const o=z=>V[Math.max(0,Math.min(Z-1,z))],st=(V[m]+o(m-2)+o(m+2))/3,g=Math.min(4,(y-x)>>1);aus.push({z0:x,z1:y,k,p:T[k].p,schwarz:!w,c:c.map(v=>v/Math.max(1,n)),st,scharf:Math.max(o(x+g)-o(x-4),o(y-1-g)-o(y+3))/st})};
    const teile=(x,y)=>{ // zwei gleiche Töne direkt hintereinander: eine schmale dunkle Kerbe über die ganze Breite
      let von=x;const tief=z=>Math.max(A[z],w?C[z]:0,B[z]);for(let z=x+3;z<y-3;z++){const v=tief(z);if(v>tief(z-1)||v>tief(z+1))continue;let l=0,r=0;for(let o=2;o<=7;o++){if(z-o>=von)l=Math.max(l,tief(z-o));if(z+o<y)r=Math.max(r,tief(z+o))}if(v<Math.min(l,r)*.72&&Math.min(l,r)>45&&z-von>=min&&y-z>=min){stueck(von,z);von=z+1;z+=3}}stueck(von,y)};
    for(let z=0;z<=Z;z++){const an=z<Z&&V[z]>sch[z];if(an&&a<0)a=z;if(!an&&a>=0){teile(a,z);a=-1}}}
  // Stehen Notennamen auf den Balken, zerfallen viele Balken kurz nach dem Anfang. Dann gehören die Stücke zusammen.
  {const paare=[];let lang=0,beleg=0;for(let i=0;i<aus.length;i++){const a=aus[i],b=aus[i+1];if(a.z1-a.z0>br)lang++;if(!b||b.k!==a.k||b.z0-a.z1>br*.9||b.z0-a.z0>br*1.25)continue;let h=0,n=0;for(let z=a.z1+1;z<b.z0-1;z++){h+=Math.max(wert(z,a.k*3),wert(z,a.k*3+1),wert(z,a.k*3+2));n++}if(n>3&&h/n>b.st*.4)beleg++;if(n<=3||h/n>b.st*.4||b.z0-a.z1<br*.4)paare.push(i)}
    if(beleg>2&&paare.length>lang*.15){for(const i of paare.reverse()){const a=aus[i],b=aus[i+1];Object.assign(a,b,{z0:a.z0,scharf:Math.max(a.scharf,b.scharf)});b.weg=true}
      for(const n of aus)if(!n.weg)for(let z=n.z0-1,h=0;z>0&&n.z0-z<br*1.2&&h<5;z--){if(Math.max(wert(z,n.k*3),wert(z,n.k*3+1),wert(z,n.k*3+2))>n.st*.4){h=0;if(z<n.z0-1)n.neu=z}else h++}
      for(const n of aus)if(n.neu!==undefined&&!aus.some(x=>x!==n&&!x.weg&&x.k===n.k&&x.z1>n.neu-3&&x.z0<n.z0))n.z0=n.neu}}
  // Schimmer ist matter als ein Balken und hat keine scharfen Kanten
  for(const sw of[true,false]){const q=aus.filter(n=>!n.weg&&n.schwarz===sw&&n.scharf>.5).map(n=>n.st).sort((a,b)=>a-b);if(!q.length)continue;const soll=q[Math.floor(q.length*.7)];for(const n of aus)if(n.schwarz===sw&&(n.st<soll*.42||n.scharf<.4))n.weg=true}
  for(const n of aus)if(!n.weg&&aus.filter(x=>Math.abs(x.z0-n.z0)<4).length>14)n.weg=true; // so viele Töne auf einmal sind ein Titelbild
  // Ein breiter Balken ragt manchmal über die schwarze Taste daneben: gleiche Farbe, gleicher Anfang, gleiches Ende
  const gut=aus.filter(n=>!n.weg),spiel=6+br*.3,nah=(a,b)=>Math.max(...a.c.map((v,i)=>Math.abs(v-b.c[i])))<40;
  for(const n of gut)if(n.schwarz)for(const d of[-1,1]){const x=gut.find(x=>!x.weg&&x.p===n.p+d&&Math.abs(x.z0-n.z0)<spiel&&Math.abs(x.z1-n.z1)<spiel&&Math.abs(x.z0-n.z0)+Math.abs(x.z1-n.z1)<(x.z1-x.z0)*.7);if(!x||!nah(x,n))continue;
    const m=Math.floor((x.z0+x.z1)/2),a=wert(m,x.k*3),c=wert(m,x.k*3+1),b=wert(m,x.k*3+2);if(Math.min(a,b)>c*.7)n.weg=true;else if(Math.max(d<0?a:b,0)<c*.4&&c<x.st*.8)x.weg=true}
  return gut.filter(n=>!n.weg);
}
