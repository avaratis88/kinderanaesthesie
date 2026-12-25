const {JSDOM}=require('jsdom');const fs=require('fs');const dir=process.argv[2];
const html=fs.readFileSync(dir+'/index.html','utf8').replace('<script src="app.js"></script>','');
const dom=new JSDOM(html,{runScripts:'outside-only'});const w=dom.window;
w.HTMLDialogElement&&(w.HTMLDialogElement.prototype.showModal=()=>{});
w.eval(fs.readFileSync(dir+'/app.js','utf8')+'\n;window.__t={DRUGS,EMERGENCY,EXTRA,PUMPS,LAS,ALL,calc,render,state,readInputs};');
const t=w.__t;let bad=0;
for(const kg of [3,10,20,40,70,100]){for(const d of [...t.DRUGS,...t.EMERGENCY,...t.EXTRA]){const r=t.calc(d,{weight:kg,ageMonths:120,fg:false});if(r.na)continue;if(!(isFinite(r.aLo)&&isFinite(r.aHi))){console.log('NaN',d.id,kg);bad++}if(r.max!=null&&r.aHi>r.max+1e-9){console.log('over',d.id,kg);bad++}}}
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
