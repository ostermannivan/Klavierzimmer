// Reihenfolge der Takte: Sprunghinweise aus gekauften PDFs („Take up again at B“) und die Eingabe „1–18, 3–34“.

/* ---------- Eingabe und Anzeige ---------- */
// namen: Taktnummern, wie sie im Stück stehen; Rückgabe: Stellen in namen oder null, wenn etwas nicht passt
export function liesAblauf(text,namen){
  const aus=[],stelle=s=>namen.indexOf(String(+s));
  for(const teil of text.split(/[,;+\n]/).map(s=>s.trim()).filter(Boolean)){
    const m=/^(?:Takte?\s*)?(\d+)(?:\s*(?:[-–—]|bis)\s*(\d+))?$/i.exec(teil);if(!m)return null;
    const a=stelle(m[1]),b=m[2]?stelle(m[2]):a;if(a<0||b<a)return null;
    for(let i=a;i<=b;i++)aus.push(i);if(aus.length>4000)return null;
  }
  return aus.length?aus:null;
}
export function schreibAblauf(folge,namen){
  const aus=[];let a=0;
  for(let i=1;i<=folge.length;i++)if(folge[i]!==folge[i-1]+1){aus.push(i-1>a?namen[folge[a]]+'–'+namen[folge[i-1]]:namen[folge[a]]);a=i}
  return aus.join(', ');
}

/* ---------- Hinweise im PDF ---------- */
const ZURUECK=/\b(take\s+up\s+again\s+(at|from)|(go|jump)\s+back\s+to|repeat\s+from|play\s+again\s+from)\b/i,VOR=/\b(go|jump|skip)\s+(directly\s+|straight\s+)?to\b/i;
const hinweis=t=>ZURUECK.test(t)||VOR.test(t);
const texteVon=async(seite,v)=>(await seite.getTextContent()).items.filter(x=>x.str?.trim()).map(x=>{const[a,b]=v.convertToViewportPoint(x.transform[4],x.transform[5]);return{x:a,x1:a+x.width*v.scale,y:b-x.height*v.scale/2,t:x.str.replace(/\s+/g,' ')}});
export async function hatHinweise(doc){for(let i=1;i<=doc.numPages;i++){const s=await doc.getPage(i);if((await s.getTextContent()).items.some(x=>x.str&&hinweis(x.str.replace(/\s+/g,' '))))return true}return false}

const mal=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
async function bilderVon(seite,v,OPS){ // Lage aller Bilder auf der Seite
  const l=await seite.getOperatorList(),stapel=[],aus=[];let m=[...v.transform];
  l.fnArray.forEach((f,i)=>{const a=l.argsArray[i];
    if(f===OPS.save)stapel.push(m);
    else if(f===OPS.restore)m=stapel.pop()||m;
    else if(f===OPS.transform)m=mal(m,a);
    else if(f===OPS.paintFormXObjectBegin){stapel.push(m);if(a?.[0])m=mal(m,a[0])}
    else if(f===OPS.paintFormXObjectEnd)m=stapel.pop()||m;
    else if(f===OPS.paintImageXObject||f===OPS.paintInlineImageXObject){const xs=[m[4],m[4]+m[0]+m[2]],ys=[m[5],m[5]+m[1]+m[3]];aus.push({x:Math.min(...xs),x1:Math.max(...xs),y:Math.min(...ys),y1:Math.max(...ys)})}});
  return aus;
}
function systemeVon(d,b,h){ // Klaviersysteme mit ihren durchgehenden Taktstrichen aus dem gezeichneten Blatt
  const dunkel=(x,y)=>d[(y*b+x)*4]<128,linien=[];
  for(let y=0;y<h;y++){let n=0;for(let x=0;x<b;x++)if(dunkel(x,y))n++;if(n>b*.6){const l=linien.at(-1);if(l&&y-l.y1<=1)l.y1=y;else linien.push({y,y1:y})}}
  const zeilen=[];for(let i=0;i+4<linien.length;){const g=linien.slice(i,i+5),e=(g[4].y-g[0].y)/4;if(g.every((l,k)=>Math.abs(l.y-g[0].y-k*e)<.25*e)&&e>6&&e<40){zeilen.push({o:g[0].y,u:g[4].y1,e});i+=5}else i++}
  const aus=[];
  for(let i=0;i+1<zeilen.length;i++){const o=zeilen[i].o,u=zeilen[i+1].u,e=zeilen[i].e,x=[];if(u-o>40*e)continue;
    for(let k=0;k<b;k++){let y=o,fehl=0;for(;y<=u&&fehl<=2;y++)if(!dunkel(k,y))fehl++;if(fehl<=2){const l=x.at(-1);if(l&&k-l.b<=1.2*e)l.b=k;else x.push({a:k,b:k})}}
    if(x.length<2)continue;
    if(x.length>2&&x[1].a-x[0].a<.075*b)x.splice(1,1); // Wiederholungszeichen gleich hinter Schlüssel und Taktart
    aus.push({o,u,x});i++}
  return aus;
}
/* Der schwarze Buchstabe im Kasten, ohne Rahmen, auf 20 mal 20 Punkte gebracht */
function klein(ctx,r){
  const X=Math.round(r.x+(r.x1-r.x)*.12),Y=Math.round(r.y+(r.y1-r.y)*.12),w=Math.round((r.x1-r.x)*.76),h=Math.round((r.y1-r.y)*.76),d=ctx.getImageData(X,Y,w,h).data;
  let x0=w,x1=0,y0=h,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4]<70){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const c=document.createElement('canvas');c.width=c.height=20;const z=c.getContext('2d',{willReadFrequently:true});z.fillStyle='#fff';z.fillRect(0,0,20,20);
  if(x1>x0&&y1>y0){const b=x1-x0+1,g=y1-y0+1,f=20/Math.max(b,g);z.drawImage(ctx.canvas,X+x0,Y+y0,b,g,(20-b*f)/2,(20-g*f)/2,b*f,g*f)}
  const e=z.getImageData(0,0,20,20).data;return Array.from({length:400},(_,i)=>255-e[i*4]);
}
const gleich=(a,b)=>{let u=0,s=1;for(let i=0;i<400;i++){u+=Math.abs(a[i]-b[i]);s+=a[i]+b[i]}return 1-u/s};
/* Buchstaben, Hinweise und Systeme einer fertig gezeichneten Seite */
export async function liesSeite(seite,v,ctx,OPS){
  const c=ctx.canvas,p=v.scale,texte=await texteVon(seite,v),kasten=(await bilderVon(seite,v,OPS)).filter(r=>r.y1-r.y>16*p&&r.y1-r.y<30*p&&r.x1-r.x>16*p&&r.x1-r.x<45*p);
  const systeme=systemeVon(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height),marken=[],spruenge=[];
  for(const r of kasten){const my=(r.y+Math.min(r.y1,r.y+20*p))/2,s=systeme.findIndex(s=>s.o>my),y=systeme[s];if(!y||y.o-my>130*p)continue;
    const t=texte.filter(t=>Math.abs(t.y-my)<11*p&&t.x<r.x&&r.x-t.x1<60*p&&!kasten.some(k=>k!==r&&k.x>t.x&&k.x<r.x&&Math.abs(k.y-r.y)<20*p)).sort((a,b)=>a.x-b.x).map(t=>t.t).join(' ');
    if(t&&hinweis(t)){const breit=r.x1-r.x>r.y1-r.y+4*p,q=19*p,x=breit?r.x1:(r.x+r.x1)/2;let k=1;y.x.forEach((l,i)=>{if(i&&Math.abs((l.a+l.b)/2-x)<Math.abs((y.x[k].a+y.x[k].b)/2-x))k=i});
      const n=/(\d)\s*(?:st|nd|rd|th)?\s*time/i.exec(t.replace(/\bcontinue.*$/i,''))?.[1];
      spruenge.push({s,takt:k-1,n:n?+n:VOR.test(t)?2:1,bild:klein(ctx,breit?{x:r.x,x1:r.x+q,y:r.y,y1:r.y+q}:r)})}
    else if(!breitR(r,p)){const x=(r.x+r.x1)/2;let k=0;y.x.slice(0,-1).forEach((l,i)=>{if(Math.abs((l.a+l.b)/2-x)<Math.abs((y.x[k].a+y.x[k].b)/2-x))k=i});marken.push({s,takt:k,bild:klein(ctx,r)})}
  }
  return{takte:systeme.map(s=>s.x.length-1),marken,spruenge};
}
const breitR=(r,p)=>Math.abs((r.x1-r.x)-(r.y1-r.y))>4*p;
/* Alle Seiten zusammen: { Takt: [{ n: beim wievielten Mal, ziel: Takt }] }, null wenn etwas nicht sicher ist. zahl: Takte im gelesenen Stück */
export function spruengeAus(seiten,zahl){
  let vor=0;const marken=[],aus={};let summe=0;seiten.forEach(s=>s.takte.forEach(n=>summe+=n));if(summe!==zahl)return null;
  const alle=[];seiten.forEach(s=>{const ab=s.takte.map(n=>{const a=vor;vor+=n;return a});s.marken.forEach(m=>marken.push({takt:ab[m.s]+m.takt,bild:m.bild}));s.spruenge.forEach(j=>alle.push({...j,takt:ab[j.s]+j.takt}))});
  if(!alle.length)return null;
  for(const j of alle){const l=marken.map(m=>({m,g:gleich(m.bild,j.bild)})).sort((a,b)=>b.g-a.g);
    if(!l.length||l[0].g<.75||(l[1]&&l[0].g-l[1].g<.03))return null;
    (aus[j.takt]||=[]).push({n:j.n,ziel:l[0].m.takt})}
  return aus;
}
