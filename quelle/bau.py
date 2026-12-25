import re
s=open('/root/k/index.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:70]
    s=s.replace(a,b) if n==0 else s.replace(a,b,n)
s=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="A piano practice app in German with a library home page. Reads sheet music from a PDF or photo on the device, connects to a digital piano over MIDI, and practises with a wait mode, bar loops, separate hands, tempo control, falling notes and progress for each bar. White score with a thin pink line, keyboard below and a pink start button.">',s)
# Kopf und Aufbau
r('<body>\n','<body>\n<style>\n'+open('stil.css').read()+'</style>\n'+open('heim.html').read())
r('<button id="bib" aria-haspopup="dialog">Stück wählen</button>','<button id="zurueck" aria-label="Zur Startseite"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M15 5l-7 7 7 7"/></svg></button><button id="bib">Stück wählen</button>')
r('''#bib::after{content:"";display:inline-block;margin:0 0 3px 10px;border:5px solid transparent;border-top-color:currentColor;border-bottom:0}\n''','#zurueck{padding:0 6px;flex:none}#bib{padding-left:4px!important}\n')
r('  <button id="midi">','  <div class="seg" id="ansicht" role="group" aria-label="Ansicht"><button data-v="noten">Noten</button><button data-v="fallend">Fallend</button></div>\n  <button id="midi">')
r('#midi{display:flex','#midi,#midi2{display:flex');r('#midi::before','#midi::before,#midi2::before');r('#midi.an::before','#midi.an::before,#midi2.an::before')
r('<main id="blatt">','<div id="original" hidden></div>\n<div id="buehne"><main id="blatt">');r('</div></div></main>','</div></div></main><canvas id="fall" aria-hidden="true"></canvas></div>')
r('#hinweis{position:relative;height:0;z-index:5}','#hinweis{position:relative;height:0;z-index:30}#hinweis.oben{position:fixed;left:0;right:0;bottom:20px}')
r('''<div class="seg" id="modus"''','''<div class="seg" id="ansicht2" role="group" aria-label="Ansicht"><button data-v="noten">Noten</button><button data-v="fallend">Fallend</button></div>
    <div class="seg" id="modus"''')
werk='''<section id="werkzeug" aria-label="Noten prüfen"><p id="wtext" role="status"></p>
  <button data-t="hoch">Ton höher</button><button data-t="tief">Ton tiefer</button><button data-t="kreuz" aria-label="Kreuz">♯</button><button data-t="auf" aria-label="Auflösungszeichen">♮</button><button data-t="b" aria-label="B-Vorzeichen">♭</button><button data-t="weg">Löschen</button>
  <span data-t class="gr">Finger</span><button data-t="1">1</button><button data-t="2">2</button><button data-t="3">3</button><button data-t="4">4</button><button data-t="5">5</button>
  <button id="wzweifel">Nächster markierter Takt</button><button id="wzurueck">Rückgängig</button><button class="haupt" id="wfertig">Fertig</button></section>
'''
r('</section>\n\n<style>\ndialog{','</section>\n'+werk+'\n<style>\ndialog{')
a=s.index('<dialog id="dbib">');b=s.index('<dialog id="dmehr">')
s=s[:a]+'''<dialog id="dstueck"><h2>Stück</h2><input type="text" id="sname" aria-label="Titel">
  <div class="seg" id="sstatus" role="group" aria-label="Status"><button data-v="uebe">Übe ich</button><button data-v="kann">Kann ich</button><button data-v="spaeter">Später</button></div>
  <label class="zeile" style="margin-bottom:14px">Originaltempo (Viertel pro Minute)<input type="number" id="stempo" min="20" max="300" style="width:90px;height:44px;border:1px solid #c9c6be;border-radius:9px;padding:0 10px"></label>
  <button class="breit" id="spruefen">Noten prüfen, korrigieren, Fingersatz eintragen</button><button class="breit" id="ssichern">Notendatei sichern (MusicXML)</button><button class="breit weg" id="sloeschen">Stück löschen</button>
  <div class="fuss"><button class="haupt" id="sfertig">Fertig</button></div></dialog>
<dialog id="derg"><div class="zahl" id="ezahl"></div><p id="etext"></p><div id="estreifen"></div>
  <div class="fuss"><button id="eband">Aufnahme anhören</button><button id="enochmal">Nochmal</button><button id="ezu">Schließen</button><button class="haupt" id="eschwer">Schwierige Stelle üben</button></div></dialog>
'''+s[b:]
s=re.sub(r'#liste.*\n','',s);r('.zeile{','#dstueck .weg{color:#a50f22}\n.zeile{')
r('  <div class="fuss"><button class="haupt" data-zu>Fertig</button></div></dialog>','''  <label class="zeile">Lernstand über den Takten zeigen<input type="checkbox" id="punkte"></label>
  <label class="zeile">Tagesziel<select id="ziel"><option value="5">5 Minuten</option><option value="10">10 Minuten</option><option value="15">15 Minuten</option><option value="20">20 Minuten</option><option value="30">30 Minuten</option><option value="45">45 Minuten</option></select></label>
  <button id="mpruefen" style="margin-top:14px">Noten prüfen, korrigieren, Fingersatz eintragen</button>
  <p style="font-size:14px">Uses homr (<a href="https://github.com/liebharc/homr">https://github.com/liebharc/homr</a>), licensed under AGPL-3.0. Der angepasste Quelltext liegt in lesen/homr_zip0.zip, die Modelle stehen unter CC BY-SA 4.0. Außerdem: Verovio, Pyodide, ONNX Runtime, OpenCV und PDF.js.</p>
  <div class="fuss"><button class="haupt" data-zu>Fertig</button></div></dialog>''')
# Speicher
r("hilfe:true,klang:'ipad',zoom:54}","hilfe:true,klang:'ipad',zoom:54,ansicht:'noten',punkte:true,ziel:15}")
r("indexedDB.open('klavierzimmer',1);q.onupgradeneeded=()=>q.result.createObjectStore('stuecke',{keyPath:'id'})","indexedDB.open('klavierzimmer',2);q.onupgradeneeded=()=>{for(const n of['stuecke','bilder'])if(!q.result.objectStoreNames.contains(n))q.result.createObjectStore(n,{keyPath:'id'})}")
r("const tx=(art,f)=>new Promise((r,x)=>{const q=f(db.transaction('stuecke',art).objectStore('stuecke'))","const tx=(art,f,w='stuecke')=>new Promise((r,x)=>{const q=f(db.transaction(w,art).objectStore(w))")
r("[...fluechtig.values()];","[...fluechtig.values()].filter(o=>!istBild(o.id));\nconst istBild=id=>id.startsWith('bilder-'),wo=id=>istBild(id)?'bilder':'stuecke';\nconst tx1=async id=>(db&&await tx('readonly',s=>s.get(id),wo(id)))||fluechtig.get(id);")
r("s=>s.put(o));return","s=>s.put(o),wo(o.id));return");r("s=>s.delete(id)):","s=>s.delete(id),wo(id)):")
r("function merkeStueck(){if(stueck){const{id,titel,daten,einst,neu}=stueck;sichere({id,titel,daten,einst,neu})}}","function merkeStueck(){if(stueck&&!pr)return sichere(stueck)}")
# MIDI
r("!/through/i.test(p.name||'')","!/through|midiweb/i.test(p.name||'')")
r("  e.forEach(p=>p.onmidimessage=","  if(midi)[...midi.inputs.values()].forEach(p=>p.onmidimessage=")
r("if(a===0x90&&v>0)druck(n)","if(a===0x90&&v>0)druck(n,v/127)")
r("$('midi').classList.toggle('an',!!e.length);","for(const b of['midi','midi2'])$(b).classList.toggle('an',!!e.length);$('midi2').firstChild.textContent=e.length?(e[0].name||'Klavier'):'Klavier verbinden';")
r("$('midi').onclick=","$('midi2').onclick=()=>$('midi').click();\n$('midi').onclick=")
# Laden
r("  stueck=o;try{","  o.anzahl=takte.length;stueck=o;try{")
r("baueTasten();zeichne();stelleAuf(startQ());zeigeStand();\n}","baueTasten();zeichne();if(!pr)o.bild=machBild();stelleAuf(startQ());zeigeStand();\n}\nfunction machBild(){ // erste Notenzeile als kleines Bild\n  try{const v=$('svg').querySelector('svg'),k=v.cloneNode(true),z=k.querySelectorAll('g.system'),e=v.querySelector('g.system'),b=v.getBoundingClientRect(),st=[...e.querySelectorAll('g.staff>path')].map(p=>p.getBoundingClientRect());\n    [...z].slice(1).forEach(x=>x.remove());const o=Math.max(0,Math.min(...st.map(x=>x.top))-b.top-34),u=Math.max(...st.map(x=>x.bottom))-b.top+34,w=b.width;\n    k.setAttribute('viewBox',`0 ${o} ${w} ${u-o}`);k.setAttribute('width',w);k.setAttribute('height',u-o);const kk=k.querySelector('svg');kk.setAttribute('width',w);kk.setAttribute('height',b.height);k.querySelectorAll('.tempo,.harm,.verse,.mNum').forEach(x=>x.remove());\n    return'data:image/svg+xml;utf8,'+encodeURIComponent(new XMLSerializer().serializeToString(k))}catch{return''}\n}")
r("if(wahl&&wahl.a!=null)","if(pr)pr.zweifel?.forEach(i=>h+=kasten(taktFlaeche(i),'zweifel'));\n  else if(S.punkte&&stueck.stand)takte.forEach((_,i)=>{const w=stufe(stueck.stand[E().hand]?.[i]),f=w&&taktFlaeche(i);if(f)h+=kasten({l:f.l+3,t:f.t+f.h+2,w:f.w-6,h:5},'takt-'+w)});\n  if(wahl&&wahl.a!=null)")
r('o.grund=Math.round(bpm||90);','o.grund=o.grundFest||Math.round(bpm||90);')
# Ueben
r("runde=1;lauf={art:E().modus};","runde=1;lauf={art:E().modus,seit:jetzt()};stueck.zuletzt=Date.now();band=[];")
r("  if(!lauf)return;cancelAnimationFrame(lauf.raf);","  if(!lauf)return;werte();if(lauf.art!=='vor')uebezeit(jetzt()-lauf.seit);cancelAnimationFrame(lauf.raf);")
r("if(stueck){merkeStueck();zeigeStand();zeigeTasten()}","if(stueck){merkeStueck();zeigeStand();zeigeTasten();lagen()}")
r("lauf.proTakt=new Map();\n","lauf.proTakt=new Map();lauf.gutTakt=new Map();lauf.gewertet=false;if(runde>1)band=[];\n")
r("  let t='';\n","  const art=lauf.art;werte();let t='';\n")
r("else{stopp();zeigerAuf(startQ());if(t)meldung(t,6000)}","else{stopp();zeigerAuf(startQ());if(art!=='vor'&&ges)ergebnis(quote,schlimm)}")
r("lauf.treffer++};","lauf.treffer++;lauf.gutTakt.set(n.takt,(lauf.gutTakt.get(n.takt)||0)+1)};")
r("function druck(p){\n","function druck(p,v=.6){\n  if(imHeim||pr)return;\n  if(lauf&&lauf.art!=='vor')band.push({p,v,t:jetzt()});\n")
r("function los(p){","function los(p){const x=band.findLast(x=>x.p===p&&!x.d);if(x)x.d=jetzt()-x.t;")
# Bedienung
r("  if(!stueck)return;const o=$('noten')","  if(!stueck)return;if(pr)return prTippe(ev);const o=$('noten')")
r("function neuSatz(){if(!stueck)return;","function neuSatz(){if(!stueck||!$('blatt').clientWidth)return;")
r("zeichne();letzteZeile=-1;stelleAuf(q)}","zeichne();letzteZeile=-1;stelleAuf(q);if(pr)prStand()}")
r("for(const k of['metro','steigern','hilfe']){","$('ziel').value=S.ziel;$('ziel').onchange=e=>{S.ziel=+e.target.value;merke()};\n$('mpruefen').onclick=()=>{$('dmehr').close();pruefen()};$('zurueck').onclick=()=>$('bib').click();\nfor(const k of['metro','steigern','hilfe','punkte']){")
r("merke();zeigeTasten()}}","merke();zeigeTasten();if(stueck)lagen()}}")
r("  stopp();wahl={a:null};","  if(S.ansicht==='fallend'){S.ansicht='noten';ansicht()}\n  stopp();wahl={a:null};")
a=s.index('async function zeigeListe()');b=s.index("addEventListener('keydown'")
s=s[:a]+open('neu.js').read()+s[b:]
r("e.code==='Space'&&!document","e.code==='Space'&&!imHeim&&!pr&&!document")
r("  m.hidden=!t;","  $('hinweis').classList.toggle('oben',imHeim);m.hidden=!t;") if "  m.hidden=!t;" in s else r("clearTimeout(mTimer);m.hidden=!t;","clearTimeout(mTimer);$('hinweis').classList.toggle('oben',imHeim);m.hidden=!t;")
r("function stopp(fertig){","function stopp(){")
r("if(!lauf.gewertet)","") if "if(!lauf.gewertet)" in s else None
r("if(!lauf||lauf.art==='vor'||!stueck)return;","if(!lauf||lauf.art==='vor'||!stueck||lauf.gewertet||!lauf.gutTakt)return;lauf.gewertet=true;")
a=s.index("  const l=await alle();let letztes;");b=s.index("  midiAn(true);window.bereit=true;")
s=s[:a]+'''  let letztes;try{letztes=localStorage.getItem('kz-letztes')}catch{}
  for(const o of await alle())if(!o.anzahl||!o.bild){try{await ladeStueck(o);await sichere(o)}catch(e){console.warn(o.titel,e)}}
  const l=await alle(),w=l.find(o=>o.id===letztes)||l.find(o=>o.id==='beispiel-menuett')||l[0];
  try{await ladeStueck(w)}catch{await ladeStueck(l.find(o=>o.id==='beispiel-menuett'))}
  ansicht();await zeigeHeim();malFall();nachAbsturz();
'''+s[b:]
r("$('lade').textContent='Die Datei verovio.js fehlt.","$('heim').hidden=true,$('lade').textContent='Die Datei verovio.js fehlt.")
open('/root/omr/site/index.html','w').write(s)
