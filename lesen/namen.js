/* Einheitliche Namen: macht aus Dateinamen, PDF-Angaben und dem Text der ersten Seite Titel, Komponist und Niveau.
   Dazu eine grobe Schätzung, wie schwer ein Stück ist. */
const flach=s=>String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
// Name, dann Schreibweisen. Ein Nachname allein steht nur da, wo er eindeutig genug ist.
const LEUTE=`Johann Sebastian Bach|j s bach|js bach|bach
Wolfgang Amadeus Mozart|w a mozart|mozart
Ludwig van Beethoven|l v beethoven|l van beethoven|beethoven
Frédéric Chopin|f chopin|fryderyk chopin|frederic francois chopin|chopin
Claude Debussy|c debussy|debussy
Erik Satie|e satie|eric satie|satie
Georg Friedrich Händel|g f haendel|g f handel|gf haendel|george frideric handel|george frederick handel|georg friedrich handel|george friederic handel|haendel|handel
Johan Halvorsen|johan august halvorsen|j halvorsen|halvorsen
Franz Schubert|f schubert|schubert
Robert Schumann|r schumann|schumann
Clara Schumann
Johannes Brahms|j brahms|brahms
Franz Liszt|f liszt|liszt
Felix Mendelssohn Bartholdy|felix mendelssohn|mendelssohn bartholdy|mendelssohn
Edvard Grieg|e grieg|grieg
Pjotr Iljitsch Tschaikowski|p i tschaikowski|peter tschaikowski|peter tschaikowsky|pyotr ilyich tchaikovsky|peter ilyich tchaikovsky|p i tchaikovsky|tchaikovsky|tschaikowski|tschaikowsky
Sergei Rachmaninow|sergei rachmaninoff|s rachmaninoff|rachmaninoff|rachmaninow|rachmaninov
Antonio Vivaldi|vivaldi
Johann Pachelbel|j pachelbel|pachelbel
Joseph Haydn|franz joseph haydn|j haydn|haydn
Muzio Clementi|clementi
Carl Czerny|czerny
Friedrich Burgmüller|burgmueller
Christian Petzold|petzold
Domenico Scarlatti|scarlatti
Maurice Ravel|ravel
Gabriel Fauré|faure
Antonín Dvořák|dvorak
Béla Bartók|bartok
Dmitri Schostakowitsch|dmitri shostakovich|shostakovich|schostakowitsch
Scott Joplin|joplin
Ludovico Einaudi|l einaudi|einaudi
Yiruma
Yann Tiersen|tiersen
Hans Zimmer
Alan Menken
Max Richter
Tony Ann
John Williams
Joe Hisaishi|hisaishi
Ennio Morricone|morricone
James Horner
Howard Shore
Klaus Badelt
Ramin Djawadi|djawadi
Philip Glass
Michael Nyman
Nils Frahm
Ólafur Arnalds|olafur arnalds
Riopy
Fabrizio Paterlini
Brian Crain
George Gershwin|gershwin
John Lennon
Paul McCartney
Elton John
Billy Joel
Adele
Coldplay
Ed Sheeran
Leonard Cohen
Andrew Lloyd Webber
Elliot Goldenthal
Vince Guaraldi
Herbert Grönemeyer|groenemeyer
Reinhard Mey
Udo Jürgens
Rolf Zuckowski
Franz Xaver Gruber`.split('\n').map(z=>{const[n,...a]=z.split('|');return{n,a:[flach(n),...a].sort((x,y)=>y.length-x.length)}});
const WER=new Map(LEUTE.flatMap(p=>p.a.map(a=>[a,p.n])));
// Bekannte Stücke: nur für fehlende Komponisten und richtige Umlaute
const WERKE=[
  [/^(die )?schoene und das biest$|^beauty and the beast$|^la belle et la bete( histoire eternelle)?$/,'Die Schöne und das Biest','Alan Menken'],
  [/^interstellar( main theme| theme)?$/,null,'Hans Zimmer'],[/^cornfield chase$/,null,'Hans Zimmer'],
  [/^(fuer|fur) elise$/,'Für Elise','Ludwig van Beethoven'],[/^(mondscheinsonate|moonlight sonata)\b/,null,'Ludwig van Beethoven'],
  [/^cla(ir|ire) de lune$/,'Clair de Lune','Claude Debussy'],[/^gymnopedie\b/,null,'Erik Satie'],[/^gnossienne\b/,null,'Erik Satie'],
  [/^nuvole bianche$/,'Nuvole Bianche','Ludovico Einaudi'],[/^river flows in you$/,'River Flows in You','Yiruma'],[/^comptine d un autre ete( l apres midi)?$/,'Comptine d’un autre été','Yann Tiersen'],
  [/^(canon|kanon)( in d(( |-)(dur|major))?)?$/,null,'Johann Pachelbel']];

const TON={c:'c',d:'d',e:'e',f:'f',g:'g',a:'a',b:'h',h:'h'};
function tonart(n,v,g){n=n.toLowerCase();const dur=/^(dur|major|maj)$/i.test(g),kreuz=/#|♯|sharp|is/i.test(v||''),be=/^b$|♭|flat|^e?s$/i.test((v||'').trim());
  let t=kreuz?TON[n]+'is':be?(n==='b'||n==='h'?'b':n==='a'||n==='e'?n+'s':TON[n]+'es'):TON[n];return dur?t[0].toUpperCase()+t.slice(1)+'-Dur':t+'-Moll'}
const TONART='([A-Ga-g])\\s?(#|b|♯|♭|-?sharp|-?flat)?[\\s-]+(major|minor|maj|min)\\b\\.?'; // englische Angaben, deutsche bleiben
const tonarten=s=>s.replace(new RegExp('\\(\\s*'+TONART+'\\s*\\)','gi'),(m,n,v,g)=>`(${tonart(n,v,g)})`).replace(new RegExp('\\b(in\\s+)?'+TONART+'(?=\\s*$|\\s*[-–,)])','gi'),(m,i,n,v,g)=>i?i+tonart(n,v,g):`(${tonart(n,v,g)})`);
const HOHL=/\b(piano|klavier)[\s-]*(solo|version|noten|sheets?|arrangement|cover|partitur)\b|\bsolo[\s-]*(piano|klavier)\b|\b(for|fuer|für)\s+(solo\s+)?(piano|klavier)(\s+solo)?\b|\bsheet\s*music\b|\bklaviernoten\b|\b(noviscore|musicnotes(\.com)?|musescore|sheetmusicplus|imslp\d*|partitur|full score|free download|kostenlos)\b/gi;
const WORTSTUFE={leicht:'Leicht',einfach:'Leicht',easy:'Leicht',beginner:'Leicht',anfaenger:'Leicht','anfänger':'Leicht',mittel:'Mittel',mittelschwer:'Mittel',intermediate:'Mittel',schwer:'Schwer',advanced:'Schwer',difficult:'Schwer',expert:'Expert',experte:'Expert'};
const KLEIN=new Set('der die das den dem des und oder in im am an auf von vom zu zur mit für ein eine the a of and or on to for from by with de la le les du des et un une d l e di del'.split(' '));
const leerRe=/^(img|dsc[nf]?|pxl|mvimg|scan(ned)?|foto|photo|bild|image|picture|document|dokument|doc|untitled|unbenannt|ohne titel|neues stück|download|file|datei|noten|sheet|score|musik|music|audio|aufnahme|neue aufnahme|recording|new recording|screenshot|bildschirmfoto|whatsapp( image)?|adobe scan|camscanner|page|seite|cover|preview|print|output)?([\s_.,:()-]|\d|\b(um|at|am|pm|uhr|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b)*$/i;
const kennung=s=>/^[0-9a-f]{8}-?[0-9a-f]{4}/i.test(s)||/^[0-9a-f]{12,}$/i.test(s)||/^(?=.*\d)[A-Za-z0-9]{14,}$/.test(s);
export const nichtssagend=s=>{s=String(s||'').trim();return s.length<2||leerRe.test(s)||kennung(s)};

/* Komponist in einheitlicher Schreibweise; mehrere mit & verbunden */
export function komponist(s){
  s=String(s||'').replace(/\([^)]*\d[^)]*\)/g,' ').replace(/\b\d{4}\s*[-–]\s*\d{4}\b/g,' ').replace(/^\s*(composed\s+by|music\s+by|musik\s*:|words and music by|von|by)\s+/i,'').replace(/\s+/g,' ').trim();if(!s)return'';
  const l=s.split(/\s*(?:&|\/|;|,|\bund\b|\band\b)\s*/).map(x=>x.trim()).filter(Boolean);
  if(l.length===2&&/,/.test(s)&&WER.has(flach(l[1]+' '+l[0])))return WER.get(flach(l[1]+' '+l[0])); // Nachname, Vorname
  return[...new Set(l.map(x=>WER.get(flach(x))||gross(x)))].join(', ').replace(/, ([^,]*)$/,' & $1')}
export const kenntKomponist=s=>!!s&&komponist(s).split(/ & |, /).every(x=>LEUTE.some(p=>p.n===x));

function gross(s){ // nur wenn alles groß oder alles klein geschrieben ist
  if(!/\p{L}/u.test(s)||s!==s.toUpperCase()&&s!==s.toLowerCase())return s;
  if(s.replace(/[^\p{L}]/gu,'').length<4&&s===s.toUpperCase())return s;
  let erst=true;return s.toLowerCase().replace(/[\p{L}\p{N}’']+/gu,(w,i,a)=>{const e=erst;erst=false;
    if(/^(i{1,3}|iv|vi{0,3}|ix|bwv|kv|hwv|woo)$/.test(w)&&!e)return w.toUpperCase();
    if(/^(dur|moll)$/.test(w))return w[0].toUpperCase()+w.slice(1);
    if(!e&&KLEIN.has(w))return w;return w[0].toUpperCase()+w.slice(1)}).replace(/(\p{L})-(Moll)/gu,(m,t)=>t.toLowerCase()+'-Moll').replace(/(\p{L})-(Dur)/gu,(m,t)=>t.toUpperCase()+'-Dur')}

/* Ein Name aus Datei oder PDF. fest: Titel und Komponist sind schon getrennt, nur glätten. umgekehrt: „Titel - Komponist“ */
export function ausName(roh,{fest=false,umgekehrt=false}={}){
  let s=String(roh||'').normalize('NFC').replace(/\.(pdf|jpe?g|png|heic|webp|tiff?|midi?|musicxml|mxl|xml|mp3|m4a|wav|aac|flac|aiff?)$/i,'').trim();
  s=s.replace(/^microsoft word\s*-\s*/i,'').replace(/\.docx?$/i,'');
  const kette=!/\s/.test(s)&&(s.match(/[-_+]/g)||[]).length>1&&!/[-_]-|_-_/.test(s); // aus dem Netz: woerter-mit-strichen
  s=(kette?s.replace(/[-_+]+/g,' '):s.replace(/_/g,' ')).replace(/\s+/g,' ').trim();
  if(nichtssagend(s)||kennung(String(roh).trim()))return{titel:'',komponist:'',niveau:'',leer:true,kette};
  let niveau='';const nimm=n=>{niveau||=n;return' '};
  s=s.replace(/[([]?\s*\b(?:niveau|level|lvl|stufe|schwierigkeitsgrad|grade|grad)\b[\s:.#-]*(\d{1,2}|expert)\b\s*[)\]]?/gi,(m,n)=>nimm(/\d/.test(n)?String(+n):'Expert'))
    .replace(/[([]\s*(original(?:fassung|version|noten| version)?|urtext(?: edition)?)\s*[)\]]|(?:^|\s)[-–,]?\s*(originalfassung|originalversion|original version|urtext(?: edition)?)$/gi,()=>nimm('Original'))
    .replace(/[([]\s*(leicht|einfach|easy|beginner|anfänger|anfaenger|mittel|mittelschwer|intermediate|schwer|advanced|difficult|experte?)(?:\s+(?:piano|klavier|version|fassung))?\s*[)\]]/gi,(m,w)=>nimm(WORTSTUFE[w.toLowerCase()]))
    .replace(/(?:\s[-–,]?\s*|^)(easy|beginner|intermediate|advanced)\s+(?:piano|klavier)(?:\s+(?:solo|version))?\s*$/i,(m,w)=>nimm(WORTSTUFE[w.toLowerCase()]));
  s=s.replace(HOHL,' ').replace(/\s*\((\d{1,2}|kopie|copy)\)\s*$/i,'').replace(/\s+(kopie|copy)(\s+\d+)?$/i,'');
  if(kette)s=s.replace(/\b(noten|sheets?|pdf|free)\b/gi,' ');
  s=tonarten(s.replace(/[([]\s*[)\]]/g,' '));
  s=s.replace(/\s+/g,' ').replace(/^[\s,;:–-]+|[\s,;:–-]+$/g,'').replace(/\s+\)/g,')');
  let wer='',getrennt=false;
  if(!fest){
    const t=s.split(/\s+[-–—|]\s+/).map(x=>x.trim()).filter(x=>x&&/[\p{L}\d]/u.test(x));
    if(t.length>1){
      let i=t.findIndex(x=>WER.has(flach(x))||kenntKomponist(x));
      if(i<0)i=umgekehrt?1:t[0].length<=60&&t[0].length>=3&&!/^(op|nr|no|bwv|teil|satz|\d)/i.test(t[1])?0:-1;
      if(i>=0){wer=komponist(t[i]);t.splice(i,1);getrennt=true}s=t.join(' – ')}
    if(!wer){ // Komponist mitten im Namen
      const w=flach(s);let f=/^(.*?)\s+(?:von|by)\s+(.+)$/i.exec(s);
      if(f&&WER.has(flach(f[2]))&&!/\b(thema|theme|variationen|variations)\b/i.test(f[1])){wer=WER.get(flach(f[2]));s=f[1]}
      else if(kette||/^\S+(\s\S+)*$/.test(w)&&!/\b(thema|theme|variation\w*|hommage|tribute)\b/.test(w)){
        const worte=s.split(' ');aus:for(let n=Math.min(4,worte.length-1);n>=(kette?1:2);n--)for(let i=0;i+n<=worte.length;i++){const k=flach(worte.slice(i,i+n).join(' '));if((i===0||i+n===worte.length||kette)&&WER.has(k)){wer=WER.get(k);worte.splice(i,n);s=worte.join(' ').replace(/^[\s,:–-]+|[\s,:–-]+$/g,'');break aus}}}}
  }
  let titel=tonarten(gross(s)).replace(/\s+/g,' ').trim();titel=titel.replace(/\bNo\.?\s*(\d)/g,'Nr. $1').replace(/\bNr\.?\s*(\d)/g,'Nr. $1').replace(/\bop\.?\s*(\d)/gi,'Op. $1');
  if(titel&&!/^[\p{Lu}\d„"(¡¿]/u.test(titel))titel=titel[0].toUpperCase()+titel.slice(1);
  for(const[re,t,k]of WERKE)if(re.test(flach(titel.replace(/\([^)]*\)/g,'')))){if(t){const z=/\s*\([^)]*\)\s*$/.exec(titel);titel=t+(z?' '+z[0].trim():'')}wer||=k;break}
  return{titel,komponist:wer,niveau,leer:nichtssagend(titel),kette,getrennt}}

/* Erste Seite eines PDFs: teile = [{s,x,y,h,b}], y wächst nach unten, hoehe der Seite */
export function ausSeite(teile,hoehe){
  const z=[];for(const t of teile.filter(t=>t.s.trim()&&t.y<hoehe*.6).sort((a,b)=>a.y-b.y||a.x-b.x)){const r=z.find(r=>Math.abs(r.y-t.y)<2.5&&t.x>=r.ende-3&&t.x-r.ende<Math.max(9,t.h*1.2)&&Math.abs(r.h-t.h)<t.h*.4);
    if(r){r.s+=(t.x-r.ende>t.h*.12&&!/\s$/.test(r.s)?' ':'')+t.s;r.ende=t.x+t.b}else z.push({s:t.s,y:t.y,x:t.x,h:t.h,ende:t.x+t.b})}
  for(const r of z)r.s=r.s.replace(/\s+/g,' ').trim();
  const ganz=z.map(r=>r.s).join('\n');let wer='',niveau='';
  for(const r of z){const m=/^\W*(?:composers?|compositeurs?|komponist(?:en)?|composed by|music by|musik(?: von)?|música de)\b\s*:?\s*(.+)$/i.exec(r.s);if(m){wer=komponist(m[1].split(/\s{3,}/)[0]);break}}
  if(!wer)for(const r of z){const k=r.s.replace(/^(by|von)\s+/i,'').replace(/\([^)]*\)/g,'').trim();if(k.length<45&&WER.has(flach(k))){wer=WER.get(flach(k));break}}
  const n=/^\W*(?:level|niveau|stufe|grade)\s*:?\s*(\d{1,2})\b/im.exec(ganz);if(n)niveau=String(+n[1]);else if(/\burtext\b/i.test(ganz))niveau='Original';else if(/^\W*easy piano\W*$/im.test(ganz))niveau='Leicht';
  const l=z.filter(r=>(r.s.match(/\p{L}/gu)||[]).length>=3&&/^[\p{L}\p{N}\s.,:;'’`"“”„!?&()#♯♭/–-]+$/u.test(r.s)&&!nichtssagend(r.s)&&!/copyright|©|all rights/i.test(r.s)&&!WER.has(flach(r.s))),max=Math.max(0,...l.map(r=>r.h)),t=l.find(r=>r.h>=max*.98);
  const a=t&&t.s.length<=70?ausName(t.s):null;
  return{titel:a&&!a.leer?a.titel:'',komponist:wer||a?.komponist||'',niveau:niveau||a?.niveau||''}}

/* Alles zusammen. Ein ordentlicher Dateiname geht vor, denn den hat jemand mit Absicht vergeben. */
export function angaben({datei,info={},seite=null,xml=null}){
  const f=ausName(datei),kauf=/noviscore/i.test(`${info.Author||''} ${info.Producer||''}`),m=info.Title?ausName(info.Title,{umgekehrt:kauf}):{leer:true},s=seite||{},x=xml||{};
  const titel=!f.leer&&!f.kette?f.titel:[m.leer?'':m.titel,x.titel,f.leer?'':f.titel,s.titel].find(Boolean)||'';
  let wer=[f.komponist,x.komponist,s.komponist,/^walt disney$/i.test(m.komponist||'')?'':m.komponist].filter(Boolean);
  const erst=wer[0]||'',mehr=s.komponist&&erst!==s.komponist&&!f.getrennt&&kenntKomponist(erst)&&kenntKomponist(s.komponist)&&!s.komponist.includes(erst)&&!erst.includes(s.komponist)?' & '+s.komponist:'';
  const k=erst+mehr,w=titel&&!k?ausName(titel):null;
  return{titel,komponist:k||w?.komponist||'',niveau:f.niveau||m.niveau||x.niveau||s.niveau||''}}

export const nivText=n=>!n?'':/^\d/.test(n)?'Niveau '+n:n;
export const gleichesStueck=(a,b)=>!!flach(a.titel)&&flach(a.titel)===flach(b.titel)&&(!a.komponist||!b.komponist||flach(a.komponist)===flach(b.komponist));

/* Freie Klassiker: Stufe wie in der Auswahlliste; Original heißt: so vom Komponisten für Klavier geschrieben */
const FREI={'bach-praeludium-c':1,'satie-gymnopedie-1':1,'beethoven-mondschein-1':2,'beethoven-fuer-elise':2,'chopin-prelude-e':2,'haendel-passacaglia':2,'chopin-walzer-a':2,'satie-gnossienne-1':2,'debussy-clair-de-lune':3,'chopin-nocturne-es':3};
export const ausFrei=id=>{const k=id.replace(/^frei-/,'');return FREI[k]?{schwer:FREI[k],niveau:k==='haendel-passacaglia'?'':'Original'}:null};

/* 1 leicht, 2 mittel, 3 schwer: Griffe je Sekunde mit Akkorden und Sprüngen, dazu weite Griffe und schwarze Tasten */
export const STUFEN=['','Leicht','Mittel','Schwer'];
export function schwere(noten,bpm,ende,takte){
  if(!noten.length||!ende)return 0;const h={l:new Map(),r:new Map()},W=ende/Math.max(1,takte),M=new Map();let griffe=0,weit=0;
  for(const n of noten){const m=h[n.hand]||h.r,k=Math.round(n.q*1e3)/1e3;m.has(k)||m.set(k,[]);m.get(k).push(n.p)}
  for(const[a,b]of[[h.l,h.r],[h.r,h.l]]){let vor=null;for(const[q,g]of[...a].sort((x,y)=>x[0]-y[0])){const u=Math.min(...g),o=Math.max(...g),mi=(u+o)/2,i=Math.floor(q/W);
    M.set(i,(M.get(i)||0)+1+.35*(g.length-1)+(vor==null?0:Math.min(1.5,Math.max(0,Math.abs(mi-vor)-5)*.12))+(b.size&&!b.has(q)?.3:0));vor=mi;griffe++;if(o-u>=11)weit++}}
  const l=[...M.values()].map(w=>w/W*bpm/60).sort((a,b)=>a-b),tempo=(l[l.length>>1]+l[Math.floor(l.length*.8)])/2,schwarz=noten.filter(n=>[1,3,6,8,10].includes(n.p%12)).length/noten.length,x=.8*tempo+6*schwarz+4*weit/griffe;
  return x<6?1:x<=8.5?2:3}
