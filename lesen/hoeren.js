/* Akustisches Klavier über das Mikrofon, nur für den Warten-Modus.
   Die App weiß, welche Töne als Nächstes kommen. Deshalb muss hier nichts frei erkannt werden: Nach jedem neuen Anschlag wird nur geprüft,
   ob die erwarteten Töne im Klang stecken. Lautstärke spielt keine Rolle, und ein Teil eines Akkords reicht, je nach eingestellter Genauigkeit. */
export const FENSTER_LANG=8192,FENSTER_KURZ=1024;
// Anteil der Töne eines Akkords, der gehört werden muss, und wie deutlich ein einzelner Ton sein muss
export const STUFEN=[null,{teil:.3,guete:.37,leise:.55},{teil:.45,guete:.41,leise:.58},{teil:.6,guete:.43,leise:.63},{teil:.75,guete:.48,leise:.68},{teil:1,guete:.55,leise:.72}];

function fft(re,im){ // Radix 2, an Ort und Stelle
  const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=n;len<<=1){const w=-2*Math.PI/len,h=len>>1,cr=Math.cos(w),ci=Math.sin(w);
    for(let i=0;i<n;i+=len){let a=1,b=0;for(let k=i;k<i+h;k++){const l=k+h,x=re[l]*a-im[l]*b,y=re[l]*b+im[l]*a;re[l]=re[k]-x;im[l]=im[k]-y;re[k]+=x;im[k]+=y;const t=a*cr-b*ci;b=a*ci+b*cr;a=t}}}
}
const hann=n=>Float32Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n)),HL=hann(FENSTER_LANG),HK=hann(FENSTER_KURZ);
function betrag(x,ab,fenster){const n=fenster.length,re=new Float64Array(n),im=new Float64Array(n);for(let i=0;i<n;i++)re[i]=x[ab+i]*fenster[i];fft(re,im);const m=new Float32Array(n/2);for(let i=0;i<n/2;i++)m[i]=Math.hypot(re[i],im[i])*4/n;return m}

export class Lauscher{
  constructor(rate){this.rate=rate;this.stimmung=0;this.ruhe=1e-4;this.kurz=[];this.anschlag=-1e9;this.verbraucht=-1e9;this.toene=[];this.stufe=2;this.pegel=0;this.laut=0;this.fluss=[];this.vor=null;this.davor=[];this.bilder=[];this.treffer=-1e9}
  ziel(toene,stufe=this.stufe){this.toene=[...new Set(toene)];this.stufe=stufe}
  /* x: die letzten 8192 Abtastwerte, t: Zeit in ms. Ergebnis: null, {anschlag:true} beim Anschlag oder {da:[Töne]} bei Treffer, {falsch:true} wenn etwas anderes gespielt wurde */
  hoer(x,t){
    const n=x.length;let e=0;for(let i=n-FENSTER_KURZ;i<n;i++)e+=x[i]*x[i];e=Math.sqrt(e/FENSTER_KURZ);this.pegel=e;
    const u=Math.floor(t/800);if(u!==this.block){this.block=u;this.leise=[e,...(this.leise||[])].slice(0,7)}else this.leise[0]=Math.min(this.leise[0],e);
    this.ruhe=Math.max(1e-5,Math.min(.01,...this.leise)); // Grundrauschen im Zimmer: das Leiseste der letzten Sekunden
    this.laut=Math.max(this.laut*.9985,e);const boden=Math.max(this.ruhe*.2,this.laut*.0033,1e-7); // gleicht leise und laute Mikrofone aus
    // Neuer Anschlag: Viele Frequenzen werden auf einmal lauter
    const k=betrag(x,n-FENSTER_KURZ,HK),l=new Float32Array(k.length);for(let i=0;i<l.length;i++)l[i]=Math.log1p(k[i]/boden);
    const alt=this.kurz.find(y=>t-y.t<=45)||this.kurz.at(-1);let f=0;if(alt)for(let i=2;i<l.length*.45;i++){const d=l[i]-Math.max(alt.l[i],alt.l[i-1]*.97,alt.l[i+1]*.97);if(d>0)f+=d}
    this.kurz.push({t,l});while(this.kurz.length&&t-this.kurz[0].t>80)this.kurz.shift();
    this.fluss.push(f);if(this.fluss.length>40)this.fluss.shift();const s=[...this.fluss].sort((a,b)=>a-b),mitte=s[s.length>>1];
    let neu=false;if(f>Math.max(6,mitte*2.2+4)&&e>this.ruhe*1.6&&t-this.anschlag>75){this.anschlag=t;this.geprueft=false;const v=this.davor.find(y=>t-y.t<=70);this.vor=v?this.spitzen(v.x):null;neu=true}
    this.davor.push({t,x:Float32Array.from(x)});while(t-this.davor[0].t>70)this.davor.shift();
    if(neu)return{anschlag:true};
    const seit=t-this.anschlag;if(!this.toene.length)return null;if(this.anschlag<=this.verbraucht||seit<45||seit>650)return this.still(x,t);
    const sp=this.spitzen(x),st=STUFEN[this.stufe],da=this.toene.filter(p=>this.guete(sp,p)>=st.guete),noetig=Math.max(1,Math.ceil(this.toene.length*st.teil-1e-6));
    if(da.length>=noetig){this.verbraucht=this.anschlag;this.treffer=t;this.bilder=[];this.lerneStimmung(sp,da);return{da}}
    if(seit>420&&!this.geprueft){this.geprueft=true;return{falsch:true}}
    return null;
  }
  still(x,t){ // Leise Anschläge heben sich im Ganzen kaum ab. Dann zählt, ob genau die erwarteten Töne lauter geworden sind
    if(t-this.treffer<110||this.bilder.length&&t-this.bilder.at(-1).t<55)return null;const sp=this.spitzen(x),st=STUFEN[this.stufe],vor=this.bilder.findLast(b=>t-b.t>=160);this.bilder.push({t,sp});if(this.bilder.length>8)this.bilder.shift();
    if(!vor||this.pegel<this.ruhe*1.3)return null;const da=this.toene.filter(p=>this.guete(sp,p,vor.sp)>=st.leise);if(da.length<Math.max(1,Math.ceil(this.toene.length*st.teil-1e-6)))return null;
    this.treffer=t;this.verbraucht=Math.max(this.anschlag,t-60);this.bilder=[];this.lerneStimmung(sp,da);return{da}}
  spitzen(x){ // Spitzen im Klang: Frequenz und Höhe über der Umgebung
    const m=betrag(x,x.length-FENSTER_LANG,HL),b=this.rate/FENSTER_LANG,aus=[],bis=Math.min(m.length-40,Math.floor(5200/b));let max=0;for(let i=4;i<bis;i++)if(m[i]>max)max=m[i];
    for(let i=4;i<bis;i++){if(m[i]<=m[i-1]||m[i]<m[i+1]||m[i]<max*.002)continue;
      let u=0,w=Math.max(8,Math.round(i*.06));for(let j=-w;j<=w;j++)u+=m[Math.max(0,i+j)];u/=2*w+1;if(m[i]<u*1.7)continue;
      const a=Math.log(m[i-1]+1e-12),c=Math.log(m[i]),d=Math.log(m[i+1]+1e-12),v=(a-d)/(2*(a-2*c+d)||1);aus.push({f:(i+v)*b,h:m[i]})}
    aus.max=max;aus.bin=b;return aus}
  teil(sp,p,h){ // passende Spitze zum h-ten Teilton
    const f0=440*2**((p-69+this.stimmung/100)/12),f=f0*h*Math.sqrt(1+.00035*h*h),tol=Math.max(f*.024,sp.bin*.62);let best=null;
    for(const s of sp){if(s.f<f-tol)continue;if(s.f>f+tol)break;if(!best||s.h>best.h)best=s}return best&&{...best,soll:f}}
  guete(sp,p,vor=this.vor){ // 0 bis 1: Wie viele der Teiltöne, die man sauber trennen kann, sind da und durch den Anschlag lauter geworden?
    const f0=440*2**((p-69)/12),klein=sp.bin*1.9/.0595;let g=0,sum=0,treffer=0;
    for(let h=1;h<=12&&f0*h<4800;h++){if(f0*h<klein&&f0*(h+1)<4800)continue;const w=1/Math.sqrt(sum?treffer+1.5+h*.35:1+h*.35);sum+=w;if(sum>4.2)break;
      const s=this.teil(sp,p,h);if(!s)continue;treffer++;const v=vor&&this.teil(vor,p,h),lauter=!v||s.h>v.h*1.18;g+=w*(lauter?1:.25)*Math.min(1,.45+s.h/sp.max*6)}
    return sum?g/sum:0}
  lerneStimmung(sp,da){ // Akustische Klaviere sind selten genau auf 440 Hz
    const c=[];for(const p of da)for(let h=1;h<=4;h++){const s=this.teil(sp,p,h);if(s&&s.f>200)c.push(1200*Math.log2(s.f/s.soll))}if(c.length<2)return;c.sort((a,b)=>a-b);
    this.stimmung=Math.max(-60,Math.min(60,this.stimmung+c[c.length>>1]*.12))}
}
