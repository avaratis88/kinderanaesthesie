const {JSDOM}=require('jsdom');const fs=require('fs');const dir=process.argv[2];
const html=fs.readFileSync(dir+'/index.html','utf8').replace('<script src="app.js"></script>','');
const dom=new JSDOM(html,{runScripts:'outside-only'});const w=dom.window;
w.HTMLDialogElement&&(w.HTMLDialogElement.prototype.showModal=()=>{});
w.eval(fs.readFileSync(dir+'/app.js','utf8')+'\n;window.__t={DRUGS,EMERGENCY,EXTRA,PUMPS,LAS,ALL,calc,pumpMlh,render,state,readInputs};');
const t=w.__t;let bad=0;
for(const kg of [3,10,20,40,70,100]){for(const d of [...t.DRUGS,...t.EMERGENCY,...t.EXTRA]){const r=t.calc(d,{weight:kg,ageMonths:120,fg:false});if(r.na)continue;if(!(isFinite(r.aLo)&&isFinite(r.aHi))){console.log('NaN',d.id,kg);bad++}if(r.max!=null&&r.aHi>r.max+1e-9){console.log('over',d.id,kg);bad++}}}
// Altersabhängige Dosen und Höchstdosen (Kinderformularium/Leitlinien): [id, kg, Alter in Monaten, lo, hi] · lo null = gesperrt
const by=id=>t.ALL.find(d=>d.id===id);
for(const [id,kg,m,lo,hi] of [['prometh',17,48,null],['prometh',20,84,10,10],['prometh',70,168,25,25],['e_adr_im',10,12,100,100],['e_adr_im',70,168,500,500],['metro',17,48,255,255],['metro',50,168,500,500],
 ['vecu',6,4,.06,.12],['vecu',4,null,.04,.08],['vecu',10,12,1,1],['pred',10,12,25,25],['pred',30,96,50,50],['pred',60,168,100,100],['pred',61,168,250,1000],['la_Lidocain',8,6,24,24],['la_Lidocain',10,12,50,50],
 ['la_Ropivacain',3.5,0,7,7],['la_Mepivacain',4,1,null],['propofol',3.5,0,3.5,10.5],['propofol',10,12,25,40],['succi',7,6,14,14],['succi',50,144,50,50],['mida_nas',40,120,8,10],['clinda',80,168,600,600],['dimet',50,144,4,4],['dimet',70,168,7,7],['para_r',3.5,0,105,105],['clon_po',50,168,150,150]]){
  const r=t.calc(by(id),{weight:kg,ageMonths:m,fg:false});
  if(lo===null?!r.na:r.na||Math.abs(r.aLo-lo)>1e-6||Math.abs(r.aHi-hi)>1e-6){console.log('Dosis falsch',id,kg,m,r.na||[r.aLo,r.aHi]);bad++}}
// ng/kg/min: 50 ng/kg/min bei 10 kg und 10 µg/ml = 3 ml/h
{const p=t.PUMPS.find(x=>x.id==='p_alpro');if(Math.abs(t.pumpMlh(p,{rate:50,conc:10},10)-3)>1e-9){console.log('Laufrate ng falsch');bad++}}
// render all views at several weights, catch errors
for(const [y,kg] of [['0',''],['0','3.5'],['4','17'],['12','70'],['','']]){w.document.querySelector('#ageY').value=y;w.document.querySelector('#weight').value=kg;try{t.readInputs();t.render()}catch(e){console.log('render err',y,kg,e.message);bad++}}
w.document.querySelector('#ageY').value='14';w.document.querySelector('#weight').value='70';t.readInputs();t.render();
const txt=w.document.querySelector('#view-medikamente').textContent;
for(const n of ['Paracetamol','Novaminsulfon','Ibuprofen','Tramadol','Nalbuphin','Diazepam'])console.log(n, (txt.split(n)[1]||'').slice(0,110).replace(/\s+/g,' '));
console.log('Regional:',w.document.querySelector('#view-regional').textContent.split('Maximaldosis')[1].slice(0,400).replace(/\s+/g,' '));
// Vollständigkeit: alles aus den anderen Reitern steht auch unter Medikamente
for(const n of [...t.ALL.map(d=>d.name),...t.PUMPS.map(p=>p.name.replace(/ \(.*/,'')),...t.LAS.map(l=>l[0])])if(!txt.includes(n)){console.log('fehlt unter Medikamente:',n);bad++}
if(new Set(t.ALL.map(d=>d.id)).size!==t.ALL.length){console.log('doppelte id');bad++}
// Updatehistorie: oberster Eintrag gehört zur Cache-Version, Nummern absteigend
const cache=+fs.readFileSync(dir+'/sw.js','utf8').match(/ka-v(\d+)/)[1];
const vers=[...w.document.querySelectorAll('#history h3')].map(h=>+(h.textContent.match(/Version (\d+)/)||[])[1]);
if(vers[0]!==cache){console.log('Updatehistorie: Eintrag für Version',cache,'fehlt oben, gefunden:',vers[0]);bad++}
if(vers.some((v,i)=>i&&!(v<vers[i-1]))){console.log('Updatehistorie: Reihenfolge',vers.join(' '));bad++}
console.log(bad?'FEHLER '+bad:'alles ok');
