'use strict';
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_W='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const GIS='https://accounts.google.com/gsi/client';
const KEY='geolern_state_v1', LKEY='geolern_local_v1';
const DAYS=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const INTERVALS=[0,1,3,7,14,30];

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const z=n=>String(n).padStart(2,'0');
const ld=(d=new Date())=>d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return ld(d)};
const fmtDate=s=>{if(!s)return'';const[y,m,d]=s.split('-');return d+'.'+m+'.'+y};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const loadScript=src=>new Promise((res,rej)=>{if(document.querySelector('script[src="'+src+'"]')&&window.__ls&&window.__ls[src])return res();const s=document.createElement('script');s.src=src;s.onload=()=>{(window.__ls=window.__ls||{})[src]=1;res()};s.onerror=()=>rej(new Error('Konnte '+src+' nicht laden (Internetverbindung?)'));document.head.appendChild(s)});

/* ---------- Daten ---------- */
function defaults(){
 return {v:1,updated:0,
  modules:DEFAULT_MODULES.map(m=>({...m})),
  notes:[],cards:[],questions:[],
  glossary:GLOSSARY.map((g,i)=>({id:'g'+i,term:g[0],en:g[1],def:g[2],mod:g[3]})),
  plan:[],exams:[],sessions:[],pdfs:[],refs:[]};
}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v)return Object.assign(defaults(),s)}catch(e){}const d=defaults();d.updated=Date.now();localStorage.setItem(KEY,JSON.stringify(d));return d}
let S=load();
let L=(()=>{try{return JSON.parse(localStorage.getItem(LKEY))||{}}catch(e){return{}}})();
function save(){S.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('Speichern fehlgeschlagen: '+e.message)}}
function saveL(){localStorage.setItem(LKEY,JSON.stringify(L))}
const modName=id=>{const m=S.modules.find(x=>x.id===id);return m?m.name:'Ohne Modul'};
const modOpts=(sel,empty)=>(empty?'<option value="">'+esc(empty)+'</option>':'')+S.modules.map(m=>`<option value="${m.id}"${m.id===sel?' selected':''}>${esc(m.name)}</option>`).join('');
const due=c=>(c.due||'')<=ld();
function modStats(id){const cs=S.cards.filter(c=>c.mod===id);const known=cs.filter(c=>(c.box||0)>=3).length;const min=S.sessions.filter(s=>s.mod===id).reduce((a,s)=>a+s.min,0);return{cards:cs.length,known,pct:cs.length?Math.round(known/cs.length*100):0,due:cs.filter(due).length,min,notes:S.notes.filter(n=>n.mod===id).length}}
const fmtMin=m=>m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+' min';

/* ---------- PDF-Speicher (IndexedDB) ---------- */
const DB={db:null,
 open(){return new Promise((res,rej)=>{if(this.db)return res(this.db);const r=indexedDB.open('geolern',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdfs');r.onsuccess=()=>{this.db=r.result;res(this.db)};r.onerror=()=>rej(r.error)})},
 async tx(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('pdfs',mode);const st=t.objectStore('pdfs');const r=fn(st);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)})},
 put(k,v){return this.tx('readwrite',s=>s.put(v,k))},
 get(k){return this.tx('readonly',s=>s.get(k))},
 del(k){return this.tx('readwrite',s=>s.delete(k))},
 keys(){return this.tx('readonly',s=>s.getAllKeys())}
};

/* ---------- Router ---------- */
let V={modTab:'notes',geoTab:'zeit',bibTab:'pdf',editNote:null,mineralQ:'',glossQ:''};
function route(){
 const h=location.hash.slice(1)||'start';const [p,arg]=h.split('/');
 const fn=Views[p]||Views.start;
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.r===(p==='mod'?'module':p)));
 $('#view').innerHTML=fn(arg);window.scrollTo(0,0);
 if(Views['after_'+p])Views['after_'+p](arg);
}
function rerender(){const y=window.scrollY;route();window.scrollTo(0,y)}
window.addEventListener('hashchange',route);

/* ---------- Ansichten ---------- */
const Views={};
Views.start=()=>{
 const today=ld(),dueN=S.cards.filter(due).length;
 const minToday=S.sessions.filter(s=>s.date===today).reduce((a,s)=>a+s.min,0);
 const wk=[];for(let i=0;i<7;i++)wk.push(addDays(-i));
 const minWeek=S.sessions.filter(s=>wk.includes(s.date)).reduce((a,s)=>a+s.min,0);
 const next=S.exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const dIdx=(new Date().getDay()+6)%7;
 const plan=S.plan.filter(p=>+p.day===dIdx).sort((a,b)=>a.start.localeCompare(b.start));
 const known=S.cards.filter(c=>(c.box||0)>=3).length;
 const active=S.modules.map(m=>({m,s:modStats(m.id)})).filter(x=>x.s.cards||x.s.min||x.s.notes).sort((a,b)=>b.s.min-a.s.min).slice(0,6);
 const days=next?Math.round((new Date(next.date)-new Date(today))/864e5):null;
 return `<h1>Hallo! 👋</h1>
 <div class="grid">
  <div class="card stat"><div class="n">${dueN}</div><div class="l">Karteikarten heute fällig</div>${dueN?'<button class="p s" type="button" style="margin-top:8px" onclick="A.startCards()">Jetzt lernen</button>':''}</div>
  <div class="card stat"><div class="n">${fmtMin(minToday)}</div><div class="l">Lernzeit heute · ${fmtMin(minWeek)} in 7 Tagen</div></div>
  <div class="card stat"><div class="n">${S.cards.length?Math.round(known/S.cards.length*100):0} %</div><div class="l">Karten sicher gelernt (${known} von ${S.cards.length})</div></div>
  <div class="card stat"><div class="n">${next?(days===0?'Heute':days+' Tage'):'–'}</div><div class="l">${next?'bis '+esc(next.title||modName(next.mod))+' ('+fmtDate(next.date)+')':'Keine Prüfung geplant'}</div></div>
 </div>
 <h2>Heute im Lernplan (${DAYS[dIdx]})</h2>
 <div class="card list">${plan.length?plan.map(p=>`<div class="item"><b>${esc(p.start)}–${esc(p.end)}</b><div class="grow">${esc(p.title||'Lernen')} <span class="tag">${esc(modName(p.mod))}</span></div><button class="s" type="button" onclick="A.timerFor('${p.mod}')">⏱ Starten</button></div>`).join(''):'<span class="muted">Für heute ist nichts eingeplant. <a href="#planer">Zum Planer</a></span>'}</div>
 <h2>Aktive Module</h2>
 ${active.length?'<div class="grid">'+active.map(({m,s})=>`<a class="card" style="text-decoration:none;color:inherit" href="#mod/${m.id}"><b>${esc(m.name)}</b><div class="small muted">${s.cards} Karten · ${s.due} fällig · ${fmtMin(s.min)}</div><div class="bar" style="margin-top:8px"><i style="width:${s.pct}%"></i></div></a>`).join('')+'</div>':'<div class="card muted">Noch keine Lernaktivität. Öffne ein <a href="#module">Modul</a> und lege Notizen oder Karteikarten an, oder übernimm Karten aus <a href="#geo">Geo-Wissen</a>.</div>'}`;
};

Views.module=()=>{
 const groups={};S.modules.forEach(m=>{(groups[m.sem||'–']=groups[m.sem||'–']||[]).push(m)});
 const total=S.modules.reduce((a,m)=>a+(+m.cp||0),0);
 return `<h1>Module</h1><p class="muted small">Vorlage: Modulplan B.Sc. Geowissenschaften, Ruhr-Universität Bochum (PO 2026). Insgesamt ${total} CP angelegt. Module kannst du anpassen, löschen oder neu anlegen.</p>
 ${Object.keys(groups).sort().map(g=>`<h2>${g==='–'?'Ohne Semester':'Semester '+esc(g)}</h2><div class="grid">${groups[g].map(m=>{const s=modStats(m.id);return `<a class="card" style="text-decoration:none;color:inherit" href="#mod/${m.id}"><b>${esc(m.name)}</b><div class="small muted">${esc(m.cp)} CP${m.info?' · '+esc(m.info):''}</div><div class="small muted">${s.cards} Karten · ${s.notes} Notizen · ${fmtMin(s.min)}</div><div class="bar" style="margin-top:8px"><i style="width:${s.pct}%"></i></div></a>`}).join('')}</div>`).join('')}
 <h2>Neues Modul</h2><div class="card"><div class="row"><div><label for="nm">Name</label><input id="nm"></div><div style="flex:0 1 90px"><label for="ncp">CP</label><input id="ncp" type="number" min="0" max="60"></div><div style="flex:0 1 110px"><label for="nsem">Semester</label><input id="nsem" placeholder="z. B. 5"></div><button class="p" type="button" style="align-self:flex-end" onclick="A.addModule()">Anlegen</button></div></div>`;
};

Views.mod=id=>{
 const m=S.modules.find(x=>x.id===id);if(!m)return '<p>Modul nicht gefunden. <a href="#module">Zurück</a></p>';
 const s=modStats(id);const t=V.modTab;
 const tabs=[['notes','Notizen'],['cards','Karteikarten'],['quiz','Quiz'],['pdf','PDFs'],['gloss','Glossar'],['lit','Literatur']];
 let body='';
 if(t==='notes'){
  const ns=S.notes.filter(n=>n.mod===id).sort((a,b)=>b.updated-a.updated);const e=V.editNote&&S.notes.find(n=>n.id===V.editNote);
  body=`<div class="card"><label for="nt">Titel</label><input id="nt" value="${esc(e?e.title:'')}" placeholder="z. B. Vorlesung 3 – Plattentektonik"><label for="nb">Notiz</label><textarea id="nb" style="min-height:200px">${esc(e?e.body:'')}</textarea><div class="row" style="margin-top:8px"><button class="p" type="button" onclick="A.saveNote('${id}')">${e?'Änderungen speichern':'Notiz speichern'}</button>${e?'<button type="button" onclick="A.cancelNote()">Abbrechen</button>':''}</div></div>
  <div class="card list">${ns.length?ns.map(n=>`<div class="item"><div class="grow"><b>${esc(n.title||'Ohne Titel')}</b><div class="small muted pre">${esc((n.body||'').slice(0,220))}${(n.body||'').length>220?' …':''}</div></div><button class="s" type="button" onclick="A.editNote('${n.id}')">Bearbeiten</button><button class="s d" type="button" onclick="A.del('notes','${n.id}')" aria-label="Löschen">🗑</button></div>`).join(''):'<span class="muted">Noch keine Notizen.</span>'}</div>`;
 }else if(t==='cards'){
  const cs=S.cards.filter(c=>c.mod===id);
  body=`<div class="card"><div class="row"><div><label for="cf">Vorderseite (Frage)</label><textarea id="cf" style="min-height:70px"></textarea></div><div><label for="cb">Rückseite (Antwort)</label><textarea id="cb" style="min-height:70px"></textarea></div></div><div class="row" style="margin-top:8px"><button class="p" type="button" onclick="A.addCard('${id}')">Karte hinzufügen</button><button type="button" onclick="A.startCards('${id}')" ${s.due?'':'disabled'}>Fällige lernen (${s.due})</button><button type="button" onclick="A.startCards('${id}',true)" ${cs.length?'':'disabled'}>Alle wiederholen</button></div></div>
  <div class="card list">${cs.length?cs.map(c=>`<div class="item"><div class="grow"><b class="pre">${esc(c.front)}</b><div class="small muted pre">${esc(c.back)}</div></div><span class="tag" title="Lernfach">Fach ${c.box||0}</span><button class="s d" type="button" onclick="A.del('cards','${c.id}')" aria-label="Löschen">🗑</button></div>`).join(''):'<span class="muted">Noch keine Karten.</span>'}</div>`;
 }else if(t==='quiz'){
  const qs=S.questions.filter(q=>q.mod===id);
  body=`<div class="card"><p class="small muted">Das Quiz mischt deine eigenen Fragen mit automatisch erzeugten Fragen aus den Karteikarten (mind. 4 Karten nötig).</p><button class="p" type="button" onclick="A.startQuiz('${id}')">Quiz starten</button></div>
  <div class="card"><h3>Eigene Multiple-Choice-Frage</h3><label for="qq">Frage</label><input id="qq"><div class="row">${[0,1,2,3].map(i=>`<div><label for="qo${i}">Antwort ${i+1}${i===0?' (richtig)':''}</label><input id="qo${i}"></div>`).join('')}</div><button class="p" type="button" style="margin-top:8px" onclick="A.addQuestion('${id}')">Frage speichern</button></div>
  <div class="card list">${qs.length?qs.map(q=>`<div class="item"><div class="grow"><b>${esc(q.q)}</b><div class="small muted">✔ ${esc(q.options[0])}</div></div><button class="s d" type="button" onclick="A.del('questions','${q.id}')" aria-label="Löschen">🗑</button></div>`).join(''):'<span class="muted">Noch keine eigenen Fragen.</span>'}</div>`;
 }else if(t==='pdf'){body=pdfList(id)}
 else if(t==='gloss'){body=glossView(id)}
 else if(t==='lit'){body=litView(id)}
 return `<p><a href="#module">← Alle Module</a></p><h1>${esc(m.name)}</h1>
 <div class="small muted">${esc(m.cp)} CP · Semester ${esc(m.sem||'–')}${m.info?' · '+esc(m.info):''} · Lernzeit ${fmtMin(s.min)} · ${s.pct} % der Karten sicher</div>
 <div class="row" style="margin:10px 0"><button class="s" type="button" onclick="A.timerFor('${id}')">⏱ Lernzeit starten</button><button class="s" type="button" onclick="A.editModule('${id}')">✏️ Modul bearbeiten</button><button class="s d" type="button" onclick="A.delModule('${id}')">Modul löschen</button></div>
 <div class="tabs" role="tablist">${tabs.map(([k,l])=>`<button type="button" role="tab" aria-selected="${t===k}" class="${t===k?'on':''}" onclick="A.tab('modTab','${k}')">${l}</button>`).join('')}</div>${body}`;
};

function pdfList(mod){
 const ps=S.pdfs.filter(p=>!mod||p.mod===mod);
 return `<div class="card"><div class="row"><div><label for="pf">PDF hinzufügen</label><input id="pf" type="file" accept="application/pdf" multiple></div>${mod?'':`<div><label for="pm">Modul</label><select id="pm">${modOpts('', 'Ohne Modul')}</select></div>`}<button class="p" type="button" style="align-self:flex-end" onclick="A.addPdfs(${mod?`'${mod}'`:'null'})">Hochladen</button></div><p class="small muted">PDFs werden auf diesem Gerät gespeichert und bei der Synchronisierung in dein Google Drive übertragen.</p></div>
 <div class="card list">${ps.length?ps.map(p=>`<div class="item"><span style="font-size:22px">📄</span><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${mod?'':esc(modName(p.mod))+' · '}Seite ${p.page||1}${p.pages?' von '+p.pages:''} · ${(p.size/1048576).toFixed(1)} MB</div>${p.pages?`<div class="bar" style="margin-top:4px"><i style="width:${Math.round((p.page||1)/p.pages*100)}%"></i></div>`:''}</div><button class="s p" type="button" onclick="A.openPdf('${p.id}')">Weiterlesen</button><button class="s d" type="button" onclick="A.delPdf('${p.id}')" aria-label="Löschen">🗑</button></div>`).join(''):'<span class="muted">Noch keine PDFs.</span>'}</div>`;
}
function glossView(mod){
 const q=V.glossQ.toLowerCase();
 const gs=S.glossary.filter(g=>(!mod||g.mod===mod)&&(!q||(g.term+' '+g.en+' '+g.def).toLowerCase().includes(q))).sort((a,b)=>a.term.localeCompare(b.term,'de'));
 return `<div class="card"><div class="row"><div><label for="gt">Begriff</label><input id="gt"></div><div><label for="ge">Englisch</label><input id="ge"></div>${mod?'':`<div><label for="gm">Modul</label><select id="gm">${modOpts('', 'Ohne Modul')}</select></div>`}</div><label for="gd">Definition</label><textarea id="gd" style="min-height:60px"></textarea><div class="row" style="margin-top:8px"><button class="p" type="button" onclick="A.addGloss(${mod?`'${mod}'`:'null'})">Begriff speichern</button><button type="button" onclick="A.glossToCards(${mod?`'${mod}'`:'null'})">Als Karteikarten übernehmen</button></div></div>
 <div class="card"><label for="gq">Suchen</label><input id="gq" value="${esc(V.glossQ)}" oninput="A.glossSearch(this.value)" placeholder="Begriff, englisch oder Definition"></div>
 <div class="card list" id="glist">${gs.length?gs.map(g=>`<div class="item"><div class="grow"><b>${esc(g.term)}</b>${g.en?` <span class="muted small">(${esc(g.en)})</span>`:''}${mod?'':` <span class="tag">${esc(modName(g.mod))}</span>`}<div class="small">${esc(g.def)}</div></div><button class="s d" type="button" onclick="A.del('glossary','${g.id}')" aria-label="Löschen">🗑</button></div>`).join(''):'<span class="muted">Keine Einträge.</span>'}</div>`;
}
function apa(r){
 const au=(r.authors||'').split(';').map(s=>s.trim()).filter(Boolean);
 let a=au.length>1?au.slice(0,-1).join(', ')+', & '+au[au.length-1]:(au[0]||'');
 const y=r.year?`(${esc(r.year)})`:'(o. J.)';
 const doi=r.doi?(' https://doi.org/'+esc(r.doi.replace(/^https?:\/\/doi.org\//,''))):(r.url?' '+esc(r.url):'');
 if(r.type==='book')return `${esc(a)} ${y}. <i>${esc(r.title)}</i>.${r.publisher?' '+esc(r.publisher)+'.':''}${doi}`;
 if(r.type==='web')return `${esc(a||r.publisher)} ${y}. <i>${esc(r.title)}</i>.${r.publisher&&a?' '+esc(r.publisher)+'.':''}${doi}`;
 return `${esc(a)} ${y}. ${esc(r.title)}. <i>${esc(r.journal)}${r.volume?', '+esc(r.volume):''}</i>${r.issue?'('+esc(r.issue)+')':''}${r.pages?', '+esc(r.pages):''}.${doi}`;
}
function litView(mod){
 const rs=S.refs.filter(r=>!mod||r.mod===mod).sort((a,b)=>(a.authors||'').localeCompare(b.authors||'','de'));
 return `<div class="card"><div class="row"><div><label for="lt">Typ</label><select id="lt"><option value="article">Zeitschriftenartikel</option><option value="book">Buch</option><option value="web">Webseite</option></select></div>${mod?'':`<div><label for="lm">Modul</label><select id="lm">${modOpts('', 'Ohne Modul')}</select></div>`}</div>
 <label for="la">Autor:innen (Nachname, Initialen; getrennt mit Semikolon)</label><input id="la" placeholder="Grotzinger, J.; Jordan, T. H.">
 <div class="row"><div style="flex:0 1 100px"><label for="ly">Jahr</label><input id="ly"></div><div><label for="lti">Titel</label><input id="lti"></div></div>
 <div class="row"><div><label for="lj">Zeitschrift</label><input id="lj"></div><div style="flex:0 1 80px"><label for="lv">Band</label><input id="lv"></div><div style="flex:0 1 80px"><label for="li">Heft</label><input id="li"></div><div style="flex:0 1 100px"><label for="lp">Seiten</label><input id="lp"></div></div>
 <div class="row"><div><label for="lpu">Verlag / Herausgeber</label><input id="lpu"></div><div><label for="ld">DOI</label><input id="ld"></div><div><label for="lu">URL</label><input id="lu"></div></div>
 <div class="row" style="margin-top:8px"><button class="p" type="button" onclick="A.addRef(${mod?`'${mod}'`:'null'})">Quelle speichern</button><button type="button" onclick="A.copyRefs(${mod?`'${mod}'`:'null'})">Literaturverzeichnis kopieren</button></div></div>
 <div class="card"><h3>Literaturverzeichnis (APA)</h3>${rs.length?rs.map(r=>`<div class="item" style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)"><div class="apa grow" style="flex:1">${apa(r)}</div><button class="s d" type="button" onclick="A.del('refs','${r.id}')" aria-label="Löschen">🗑</button></div>`).join(''):'<span class="muted">Noch keine Quellen.</span>'}</div>`;
}

Views.lernen=()=>{
 const dueN=S.cards.filter(due).length;
 return `<h1>Lernen</h1>
 <div class="card"><h3>🃏 Karteikarten</h3><p class="small muted">Wiederholung nach dem Leitner-Prinzip: Gewusste Karten wandern ein Fach weiter (Wiederholung nach 1, 3, 7, 14, 30 Tagen), nicht gewusste zurück in Fach 1.</p>
 <div class="row"><div><label for="lc">Modul</label><select id="lc">${modOpts('', 'Alle Module')}</select></div><button class="p" type="button" style="align-self:flex-end" onclick="A.startCards(val('lc')||null)">Fällige lernen</button><button type="button" style="align-self:flex-end" onclick="A.startCards(val('lc')||null,true)">Alle wiederholen</button></div><p class="small muted">Insgesamt ${dueN} Karten fällig.</p></div>
 <div class="card"><h3>❓ Quiz</h3><div class="row"><div><label for="lq">Modul</label><select id="lq">${modOpts('', 'Alle Module')}</select></div><div style="flex:0 1 110px"><label for="ln">Fragen</label><select id="ln"><option>5</option><option selected>10</option><option>20</option></select></div><button class="p" type="button" style="align-self:flex-end" onclick="A.startQuiz(val('lq')||null,+val('ln'))">Quiz starten</button></div></div>
 <div class="card"><h3>⏱ Pomodoro-Timer</h3>${timerHtml()}</div>`;
};

/* ---------- Timer ---------- */
const T={running:false,mode:'work',end:0,left:25*60,mod:'',work:25,brk:5,startedAt:0,iv:null};
function timerHtml(){
 const m=Math.floor(T.left/60),s=T.left%60;
 return `<div class="row"><div><label for="tm">Modul</label><select id="tm" onchange="T.mod=this.value">${modOpts(T.mod,'Ohne Modul')}</select></div><div style="flex:0 1 100px"><label for="tw">Lernen (min)</label><input id="tw" type="number" min="1" max="120" value="${T.work}" onchange="A.setDur()"></div><div style="flex:0 1 100px"><label for="tb">Pause (min)</label><input id="tb" type="number" min="1" max="60" value="${T.brk}" onchange="A.setDur()"></div></div>
 <div class="timer" id="tdisp">${z(m)}:${z(s)}</div><div class="muted" style="text-align:center" id="tmode">${T.mode==='work'?'Lernphase':'Pause'}${T.running?' läuft':''}</div>
 <div class="row" style="justify-content:center;margin-top:10px"><button class="p" type="button" onclick="A.timerToggle()">${T.running?'Pause':'Start'}</button><button type="button" onclick="A.timerStop()">Beenden & speichern</button></div>`;
}
function tick(){
 if(!T.running)return;
 T.left=Math.max(0,Math.round((T.end-Date.now())/1000));
 const txt=z(Math.floor(T.left/60))+':'+z(T.left%60);
 const d=document.getElementById('tdisp');if(d)d.textContent=txt;
 const p=$('#tpill');p.style.display='block';p.textContent=(T.mode==='work'?'⏱ ':'☕ ')+txt;
 if(T.left<=0){
  beep();
  if(T.mode==='work'){logSession(T.work);T.mode='break';T.left=T.brk*60}else{T.mode='work';T.left=T.work*60}
  T.end=Date.now()+T.left*1000;T.startedAt=Date.now();
  if(location.hash==='#lernen')rerender();
 }
}
function logSession(min){if(min<1)return;S.sessions.push({date:ld(),mod:T.mod||'',min:Math.round(min)});save()}
function beep(){try{const c=new (window.AudioContext||window.webkitAudioContext)();[0,0.35,0.7].forEach(t=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(0.2,c.currentTime+t);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+t+0.3);o.start(c.currentTime+t);o.stop(c.currentTime+t+0.3)})}catch(e){}if(navigator.vibrate)navigator.vibrate([300,150,300])}

/* ---------- Planer ---------- */
Views.planer=()=>{
 const today=ld();
 const ex=S.exams.slice().sort((a,b)=>a.date.localeCompare(b.date));
 const last=[];for(let i=6;i>=0;i--)last.push(addDays(-i));
 const per=last.map(d=>S.sessions.filter(s=>s.date===d).reduce((a,s)=>a+s.min,0));const mx=Math.max(60,...per);
 const byMod={};S.sessions.forEach(s=>byMod[s.mod]=(byMod[s.mod]||0)+s.min);
 return `<h1>Planer</h1>
 <h2>Wochenplan</h2><div class="card"><div class="row"><div><label for="pd">Tag</label><select id="pd">${DAYS.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}</select></div><div style="flex:0 1 110px"><label for="ps">Von</label><input id="ps" type="time" value="17:00"></div><div style="flex:0 1 110px"><label for="pe">Bis</label><input id="pe" type="time" value="18:30"></div><div><label for="pmod">Modul</label><select id="pmod">${modOpts('', 'Ohne Modul')}</select></div><div><label for="pt">Thema</label><input id="pt" placeholder="z. B. Karteikarten Minerale"></div><button class="p" type="button" style="align-self:flex-end" onclick="A.addPlan()">Eintragen</button></div></div>
 <div class="grid">${DAYS.map((d,i)=>{const ps=S.plan.filter(p=>+p.day===i).sort((a,b)=>a.start.localeCompare(b.start));return `<div class="card"><b>${d}</b>${ps.length?ps.map(p=>`<div class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><span style="flex:1"><b>${esc(p.start)}–${esc(p.end)}</b> ${esc(p.title||'')}<br><span class="tag">${esc(modName(p.mod))}</span></span><button class="s d" type="button" onclick="A.del('plan','${p.id}')" aria-label="Löschen">🗑</button></div>`).join(''):'<div class="small muted">frei</div>'}</div>`}).join('')}</div>
 <h2>Prüfungen & Abgaben</h2><div class="card"><div class="row"><div style="flex:0 1 160px"><label for="ed">Datum</label><input id="ed" type="date"></div><div><label for="em">Modul</label><select id="em">${modOpts('', 'Ohne Modul')}</select></div><div><label for="et">Bezeichnung</label><input id="et" placeholder="z. B. Klausur Mineralogie"></div><button class="p" type="button" style="align-self:flex-end" onclick="A.addExam()">Eintragen</button></div>
 <div class="list" style="margin-top:8px">${ex.length?ex.map(e=>{const d=Math.round((new Date(e.date)-new Date(today))/864e5);return `<div class="item"><b>${fmtDate(e.date)}</b><div class="grow">${esc(e.title||'Prüfung')} <span class="tag">${esc(modName(e.mod))}</span></div><span class="small ${d<0?'muted':''}">${d<0?'vorbei':d===0?'heute':'in '+d+' Tagen'}</span><button class="s d" type="button" onclick="A.del('exams','${e.id}')" aria-label="Löschen">🗑</button></div>`}).join(''):'<span class="muted">Keine Termine.</span>'}</div></div>
 <h2>Lernzeit-Statistik</h2><div class="card"><div style="display:flex;gap:6px;align-items:flex-end;height:140px">${per.map((m,i)=>`<div style="flex:1;text-align:center"><div style="height:${Math.round(m/mx*110)}px;background:var(--acc);border-radius:6px 6px 0 0;min-height:2px" title="${m} min"></div><div class="small muted">${DAYS[(new Date(last[i]).getDay()+6)%7].slice(0,2)}</div><div class="small">${m}</div></div>`).join('')}</div><p class="small muted">Minuten pro Tag, letzte 7 Tage</p>
 <table><tr><th>Modul</th><th>Lernzeit gesamt</th></tr>${Object.keys(byMod).length?Object.entries(byMod).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<tr><td>${esc(modName(k))}</td><td>${fmtMin(v)}</td></tr>`).join(''):'<tr><td colspan="2" class="muted">Noch keine Lernzeit erfasst.</td></tr>'}</table></div>`;
};

/* ---------- Geo-Wissen ---------- */
Views.geo=()=>{
 const t=V.geoTab;let body='';
 if(t==='zeit'){
  const tot=4567;
  body=`<div class="card"><h3>Äonen (maßstabsgetreu)</h3><div style="display:flex;height:34px;border-radius:8px;overflow:hidden">${EONS.map(e=>`<div title="${e.name}" style="width:${(e.from-e.to)/tot*100}%;background:${e.color}"></div>`).join('')}</div>
  <div class="small muted" style="margin-top:6px">Das Phanerozoikum (rechts, hellblau) macht nur ca. 12 % der Erdgeschichte aus.</div>
  ${EONS.map(e=>`<div class="era" style="background:${e.color}33;color:inherit;margin-top:6px"><b>${e.name}</b><div><span class="small">${e.en} · ${e.from.toLocaleString('de-DE')}–${e.to.toLocaleString('de-DE')} Ma</span><br>${e.ev}</div></div>`).join('')}</div>
  <div class="card"><h3>Perioden des Phanerozoikums</h3>${['Känozoikum','Mesozoikum','Paläozoikum'].map(era=>`<div class="small muted" style="margin:10px 0 4px;font-weight:600">${era}</div>`+PERIODS.filter(p=>p.era===era).reverse().map(p=>`<div class="era" style="background:${p.color}"><b>${p.name}</b><div><span class="small">${p.en} · ${p.from.toLocaleString('de-DE')}–${p.to.toLocaleString('de-DE')} Ma</span><br>${p.ev}</div></div>`).join('')).join('')}
  <p class="small muted">Ma = Millionen Jahre vor heute. Altersangaben nach der Internationalen Chronostratigraphischen Tabelle (ICS).</p>
  ${importRow('zeit','m07')}</div>`;
 }else if(t==='min'){
  const q=V.mineralQ.toLowerCase();
  const ms=MINERALS.filter(m=>!q||m.join(' ').toLowerCase().includes(q));
  body=`<div class="card"><label for="mq">Suchen (Name, Formel, Kristallsystem, Strich …)</label><input id="mq" value="${esc(V.mineralQ)}" oninput="A.minSearch(this.value)"></div>
  <div class="card"><h3>Mohs-Härteskala</h3><div class="tw"><table><tr>${MINERALS.slice(0,10).map(m=>`<td style="text-align:center"><b>${m[3]}</b><br><span class="small">${m[0]}</span></td>`).join('')}</tr></table></div></div>
  <div class="grid" id="mgrid">${mineralCards(ms)}</div><div class="card">${importRow('min','m05')}</div>`;
 }else{
  body=`<div class="card"><h3>Gesteinskreislauf</h3>${rockCycle()}</div>
  <div class="card tw"><table><tr><th>Gestein</th><th>Gruppe</th><th>Typ</th><th>Merkmale</th></tr>${ROCKS.map(r=>`<tr><td><b>${r[0]}</b><br><span class="small muted">${r[1]}</span></td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join('')}</table>${importRow('gest','m05')}</div>`;
 }
 return `<h1>Geo-Wissen</h1><div class="tabs">${[['zeit','Erdzeitalter'],['min','Minerale'],['gest','Gesteine']].map(([k,l])=>`<button type="button" class="${t===k?'on':''}" onclick="A.tab('geoTab','${k}')">${l}</button>`).join('')}</div>${body}`;
};
function mineralCards(ms){return ms.length?ms.map(m=>`<div class="card"><b>${m[0]}</b> <span class="small muted">${m[1]}</span><div style="font-size:15px;margin:4px 0">${m[2]}</div><div class="mohs" title="Mohs ${m[3]}–${m[4]}">${[1,2,3,4,5,6,7,8,9,10].map(i=>`<i class="${i<=Math.round(m[4])?'f':''}"></i>`).join('')}</div><table class="small" style="margin-top:6px"><tr><td>Härte</td><td>${m[3]===m[4]?m[3]:m[3]+'–'+m[4]}</td></tr><tr><td>Strich</td><td>${m[5]}</td></tr><tr><td>Glanz</td><td>${m[6]}</td></tr><tr><td>System</td><td>${m[7]}</td></tr></table><div class="small muted">${m[8]}</div></div>`).join(''):'<div class="card muted">Kein Treffer.</div>'}
function importRow(kind,def){return `<div class="row" style="margin-top:10px"><div><label for="imp_${kind}">Als Karteikarten übernehmen in Modul</label><select id="imp_${kind}">${modOpts(def)}</select></div><button class="p" type="button" style="align-self:flex-end" onclick="A.importGeo('${kind}')">Karten erstellen</button></div>`}
function rockCycle(){
 const N={magma:[90,270,'Magma'],mag:[90,110,'Magmatite'],sed:[260,40,'Sediment'],sedit:[350,170,'Sedimentite'],meta:[250,280,'Metamorphite']};
 const E=[['magma','mag','Kristallisation'],['mag','sed','Verwitterung, Erosion'],['sed','sedit','Diagenese'],['sedit','meta','Druck, Temperatur'],['meta','magma','Aufschmelzung'],['mag','meta','Metamorphose'],['meta','sed','Hebung, Verwitterung'],['sedit','magma','']];
 const r=40;let s='';
 E.forEach(([a,b,l])=>{if(!l&&a==='sedit')return;const[x1,y1]=N[a],[x2,y2]=N[b];const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy);const sx=x1+dx/d*r,sy=y1+dy/d*r,ex=x2-dx/d*(r+4),ey=y2-dy/d*(r+4);s+=`<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="currentColor" stroke-width="1.6" marker-end="url(#ah)"/>`;if(l){const mx=(sx+ex)/2,my=(sy+ey)/2;s+=`<text x="${mx}" y="${my-4}" font-size="10" text-anchor="middle" fill="currentColor" style="paint-order:stroke;stroke:var(--card);stroke-width:4px">${l}</text>`}});
 const col={magma:'#e4572e',mag:'#d98c5f',sed:'#e9c46a',sedit:'#c9a66b',meta:'#7b8fa1'};
 Object.entries(N).forEach(([k,[x,y,l]])=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${col[k]}"/><text x="${x}" y="${y+4}" font-size="11" font-weight="700" text-anchor="middle" fill="#1b1b1b">${l}</text>`});
 return `<svg viewBox="0 0 420 330" style="width:100%;max-width:520px;display:block;margin:auto;color:var(--text)" role="img" aria-label="Gesteinskreislauf"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>${s}</svg>`;
}

/* ---------- Bibliothek ---------- */
Views.bib=()=>{
 const t=V.bibTab;
 return `<h1>Bibliothek</h1><div class="tabs">${[['pdf','PDFs'],['lit','Literaturverzeichnis'],['gloss','Glossar']].map(([k,l])=>`<button type="button" class="${t===k?'on':''}" onclick="A.tab('bibTab','${k}')">${l}</button>`).join('')}</div>${t==='pdf'?pdfList(null):t==='lit'?litView(null):glossView(null)}`;
};

/* ---------- Einstellungen ---------- */
Views.settings=()=>{
 return `<h1>Einstellungen</h1>
 <div class="card"><h3>☁️ Google-Drive-Synchronisierung</h3>
 <p class="small muted">Lerndaten und PDFs werden in einem versteckten App-Ordner deines Google Drive gespeichert (nur diese App hat Zugriff darauf). Die Einrichtung ist in der Anleitung beschrieben.</p>
 <label for="cid">Google OAuth Client-ID</label><input id="cid" value="${esc(L.clientId||'')}" placeholder="1234…apps.googleusercontent.com">
 <div class="row" style="margin-top:8px"><button type="button" onclick="A.saveCid()">Client-ID speichern</button><button class="p" type="button" onclick="A.sync()">Jetzt synchronisieren</button></div>
 <p class="small" id="syncst" aria-live="polite">${L.lastSyncAt?'Letzte Synchronisierung: '+new Date(L.lastSyncAt).toLocaleString('de-DE'):'Noch nicht synchronisiert.'}</p></div>
 <div class="card"><h3>💾 Sicherung</h3><p class="small muted">Export enthält alle Lerndaten ohne die PDF-Dateien.</p><div class="row"><button type="button" onclick="A.exportData()">Daten exportieren</button><div><label for="imf">Daten importieren (.json)</label><input id="imf" type="file" accept="application/json,.json" onchange="A.importData(this)"></div></div></div>
 <div class="card"><h3>📱 Als App installieren</h3><ul class="small"><li><b>iPhone/iPad (Safari):</b> Teilen → „Zum Home-Bildschirm“</li><li><b>Android (Chrome):</b> Menü ⋮ → „App installieren“</li><li><b>Windows (Edge/Chrome):</b> Symbol „App installieren“ in der Adressleiste</li></ul></div>
 <div class="card"><h3>Darstellung</h3><p class="small muted">Hell/Dunkel richtet sich automatisch nach der Systemeinstellung deines Geräts.</p></div>
 <div class="card"><button class="d" type="button" onclick="A.reset()">Alle Daten auf diesem Gerät löschen</button></div>`;
};

/* ---------- Modal ---------- */
function modal(html){$('#mbody').innerHTML=html;$('#modal').style.display='block';document.body.style.overflow='hidden'}

/* ---------- Lern-Sitzungen ---------- */
let CS=null,QS=null,PV=null;
function cardScreen(){
 if(!CS.queue.length){return `<h2>Fertig! 🎉</h2><p>${CS.done} Karten wiederholt, davon ${CS.right} gewusst.</p><button class="p" type="button" onclick="A.closeModal()">Schließen</button>`}
 const c=S.cards.find(x=>x.id===CS.queue[0]);
 return `<div class="small muted">${esc(modName(c.mod))} · noch ${CS.queue.length} Karten · Fach ${c.box||0}</div>
 <div class="flash" style="margin-top:10px"><div>${esc(c.front)}</div>${CS.show?`<div class="back">${esc(c.back)}</div>`:''}</div>
 <div class="row" style="margin-top:12px">${CS.show?`<button type="button" style="border-color:var(--bad)" onclick="A.rate(0)">✗ Nicht gewusst</button><button type="button" style="border-color:var(--warn)" onclick="A.rate(1)">~ Schwer</button><button type="button" class="p" onclick="A.rate(2)">✓ Gewusst</button>`:`<button class="p" type="button" onclick="A.reveal()">Antwort zeigen</button>`}</div>`;
}
function quizScreen(){
 if(QS.i>=QS.items.length){return `<h2>Ergebnis: ${QS.score} / ${QS.items.length}</h2><div class="bar"><i style="width:${Math.round(QS.score/QS.items.length*100)}%"></i></div><p>${QS.score===QS.items.length?'Perfekt! 🏆':QS.score/QS.items.length>=0.7?'Gut gemacht! 👍':'Weiter üben – das wird! 💪'}</p><button class="p" type="button" onclick="A.closeModal()">Schließen</button>`}
 const it=QS.items[QS.i];
 return `<div class="small muted">Frage ${QS.i+1} von ${QS.items.length} · ${QS.score} richtig</div><h3 class="pre">${esc(it.q)}</h3>
 ${it.opts.map((o,k)=>`<button type="button" class="opt ${QS.ans!=null?(k===it.correct?'ok':k===QS.ans?'bad':''):''}" ${QS.ans!=null?'disabled':''} onclick="A.answer(${k})">${esc(o)}</button>`).join('')}
 ${QS.ans!=null?`<button class="p" type="button" style="margin-top:10px" onclick="A.nextQ()">Weiter →</button>`:''}`;
}

/* ---------- PDF-Viewer ---------- */
async function renderPdfPage(){
 if(!PV)return;
 const page=await PV.doc.getPage(PV.page);
 const wrap=document.getElementById('pvwrap');if(!wrap)return;
 const base=page.getViewport({scale:1});
 const scale=(wrap.clientWidth-4)/base.width*PV.zoom;
 const vp=page.getViewport({scale});const dpr=window.devicePixelRatio||1;
 const cv=document.getElementById('pvc');cv.width=Math.floor(vp.width*dpr);cv.height=Math.floor(vp.height*dpr);cv.style.width=Math.floor(vp.width)+'px';
 const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 if(PV.task)try{PV.task.cancel()}catch(e){}
 PV.task=page.render({canvasContext:ctx,viewport:vp});
 try{await PV.task.promise}catch(e){}
 document.getElementById('pvn').value=PV.page;
 const p=S.pdfs.find(x=>x.id===PV.id);if(p&&p.page!==PV.page){p.page=PV.page;save()}
}

/* ---------- Google Drive Sync ---------- */
const Sync={token:null,exp:0,
 async getToken(){
  if(this.token&&Date.now()<this.exp-60000)return this.token;
  if(!L.clientId)throw new Error('Bitte zuerst die Google Client-ID eintragen und speichern.');
  await loadScript(GIS);
  return new Promise((res,rej)=>{
   const tc=google.accounts.oauth2.initTokenClient({client_id:L.clientId,scope:'https://www.googleapis.com/auth/drive.appdata',
    callback:r=>{if(r.error)return rej(new Error(r.error_description||r.error));this.token=r.access_token;this.exp=Date.now()+(r.expires_in||3600)*1000;res(this.token)},
    error_callback:e=>rej(new Error(e&&e.type==='popup_closed'?'Anmeldung abgebrochen.':'Anmeldung fehlgeschlagen ('+(e&&e.type||'unbekannt')+').'))});
   tc.requestAccessToken();
  });
 },
 async api(url,opt={}){const t=await this.getToken();opt.headers=Object.assign({Authorization:'Bearer '+t},opt.headers||{});const r=await fetch(url,opt);if(!r.ok)throw new Error('Google Drive meldet Fehler '+r.status+': '+(await r.text()).slice(0,160));return r},
 async list(){let files=[],pt='';do{const r=await this.api('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name)'+(pt?'&pageToken='+pt:''));const j=await r.json();files=files.concat(j.files||[]);pt=j.nextPageToken||''}while(pt);return files},
 async upload(name,blob,id){
  if(id){await this.api('https://www.googleapis.com/upload/drive/v3/files/'+id+'?uploadType=media',{method:'PATCH',body:blob});return id}
  const fd=new FormData();fd.append('metadata',new Blob([JSON.stringify({name,parents:['appDataFolder']})],{type:'application/json'}));fd.append('file',blob);
  const r=await this.api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd});return (await r.json()).id;
 },
 async get(id){return this.api('https://www.googleapis.com/drive/v3/files/'+id+'?alt=media')},
 async del(id){await this.api('https://www.googleapis.com/drive/v3/files/'+id,{method:'DELETE'})},
 async run(st){
  st('Anmeldung bei Google …');await this.getToken();
  st('Lade Dateiliste …');const files=await this.list();const by={};files.forEach(f=>by[f.name]=f);
  let remote=null;if(by['state.json']){remote=await (await this.get(by['state.json'].id)).json()}
  const synced=L.syncedVersion;
  const localChanged=S.updated!==synced, remoteChanged=remote&&remote.updated!==synced;
  const localEmpty=!S.notes.length&&!S.cards.length&&!S.questions.length&&!S.pdfs.length&&!S.refs.length&&!S.plan.length&&!S.sessions.length;
  let useRemote=false;
  if(remote&&remoteChanged){
   if(!localChanged||(synced==null&&localEmpty))useRemote=true;
   else useRemote=confirm('Sowohl auf diesem Gerät als auch in Google Drive gibt es neue Änderungen.\n\nOK = Stand aus Google Drive übernehmen (lokale Änderungen gehen verloren)\nAbbrechen = Stand dieses Geräts hochladen');
  }
  if(useRemote){S=Object.assign(defaults(),remote);localStorage.setItem(KEY,JSON.stringify(S));st('Daten aus Drive übernommen …')}
  else if(!remote||localChanged){st('Lade Lerndaten hoch …');await this.upload('state.json',new Blob([JSON.stringify(S)],{type:'application/json'}),by['state.json']&&by['state.json'].id)}
  // PDFs
  const local=new Set(await DB.keys());const want=new Set(S.pdfs.map(p=>p.id));
  for(const p of S.pdfs){const n='pdf_'+p.id+'.pdf';
   if(local.has(p.id)&&!by[n]){st('Lade PDF hoch: '+p.name);await this.upload(n,await DB.get(p.id))}
   else if(!local.has(p.id)&&by[n]){st('Lade PDF herunter: '+p.name);const b=await (await this.get(by[n].id)).blob();await DB.put(p.id,new Blob([b],{type:'application/pdf'}))}}
  for(const f of files){const m=f.name.match(/^pdf_(.+)\.pdf$/);if(m&&!want.has(m[1])){st('Entferne gelöschtes PDF …');await this.del(f.id)}}
  for(const k of local){if(!want.has(k))await DB.del(k)}
  L.syncedVersion=S.updated;L.lastSyncAt=Date.now();saveL();
  return useRemote;
 }
};

/* ---------- Aktionen ---------- */
const A={
 tab(k,v){V[k]=v;V.editNote=null;rerender()},
 closeModal(){$('#modal').style.display='none';document.body.style.overflow='';if(PV){if(PV.doc)PV.doc.destroy();PV=null}CS=null;QS=null;rerender()},
 del(coll,id){if(!confirm('Wirklich löschen?'))return;S[coll]=S[coll].filter(x=>x.id!==id);save();rerender()},
 addModule(){const n=val('nm');if(!n)return alert('Bitte einen Namen eingeben.');S.modules.push({id:'m'+uid(),name:n,cp:Math.max(0,Math.min(60,+val('ncp')||0)),sem:val('nsem')||'–'});save();rerender()},
 editModule(id){const m=S.modules.find(x=>x.id===id);const n=prompt('Modulname',m.name);if(n===null)return;const cp=prompt('Credit Points',m.cp);const sem=prompt('Semester',m.sem);if(n.trim())m.name=n.trim();if(cp!==null&&!isNaN(+cp))m.cp=Math.max(0,+cp);if(sem!==null)m.sem=sem.trim()||'–';save();rerender()},
 delModule(id){if(!confirm('Modul löschen? Notizen, Karten und Fragen dieses Moduls werden ebenfalls gelöscht. PDFs, Glossar und Literatur bleiben ohne Modul erhalten.'))return;S.modules=S.modules.filter(m=>m.id!==id);['notes','cards','questions'].forEach(k=>S[k]=S[k].filter(x=>x.mod!==id));['pdfs','glossary','refs','plan','exams'].forEach(k=>S[k].forEach(x=>{if(x.mod===id)x.mod=''}));save();location.hash='#module'},
 saveNote(mod){const t=val('nt'),b=document.getElementById('nb').value;if(!t&&!b.trim())return alert('Die Notiz ist leer.');if(V.editNote){const n=S.notes.find(x=>x.id===V.editNote);n.title=t;n.body=b;n.updated=Date.now()}else S.notes.push({id:uid(),mod,title:t,body:b,updated:Date.now()});V.editNote=null;save();rerender()},
 editNote(id){V.editNote=id;rerender();document.getElementById('nt').focus()},
 cancelNote(){V.editNote=null;rerender()},
 addCard(mod){const f=val('cf'),b=val('cb');if(!f||!b)return alert('Bitte Vorder- und Rückseite ausfüllen.');S.cards.push({id:uid(),mod,front:f,back:b,box:0,due:ld()});save();rerender();document.getElementById('cf').focus()},
 addQuestion(mod){const q=val('qq'),o=[0,1,2,3].map(i=>val('qo'+i));if(!q||o.filter(Boolean).length<2||!o[0])return alert('Bitte Frage, die richtige Antwort (Feld 1) und mindestens eine falsche Antwort eingeben.');S.questions.push({id:uid(),mod,q,options:o.filter(Boolean)});save();rerender()},
 startCards(mod,all){
  let cs=S.cards.filter(c=>(!mod||c.mod===mod)&&(all||due(c)));
  if(!cs.length)return alert(all?'Keine Karten vorhanden.':'Aktuell sind keine Karten fällig. 🎉');
  CS={queue:shuffle(cs.map(c=>c.id)),show:false,done:0,right:0,seen:{}};modal(cardScreen());
 },
 reveal(){CS.show=true;$('#mbody').innerHTML=cardScreen()},
 rate(r){
  const id=CS.queue.shift();const c=S.cards.find(x=>x.id===id);
  if(!CS.seen[id]){CS.seen[id]=1;CS.done++;if(r===2)CS.right++}
  if(r===0){c.box=1;c.due=ld();CS.queue.push(id)}
  else if(r===1){c.box=Math.max(1,c.box||1);c.due=addDays(1)}
  else{c.box=Math.min(5,(c.box||0)+1);c.due=addDays(INTERVALS[c.box])}
  save();CS.show=false;$('#mbody').innerHTML=cardScreen();
 },
 startQuiz(mod,n=10){
  const own=S.questions.filter(q=>!mod||q.mod===mod).map(q=>{const o=shuffle(q.options);return{q:q.q,opts:o,correct:o.indexOf(q.options[0])}});
  const cs=S.cards.filter(c=>!mod||c.mod===mod);const pool=cs.length>=4?cs:S.cards;
  let auto=[];if(pool.length>=4){auto=shuffle(cs).map(c=>{const wrong=shuffle([...new Set(pool.filter(x=>x.id!==c.id&&x.back!==c.back).map(x=>x.back))]).slice(0,3);if(wrong.length<3)return null;const o=shuffle([c.back,...wrong]);return{q:c.front,opts:o,correct:o.indexOf(c.back)}}).filter(Boolean)}
  const items=shuffle(own.concat(auto)).slice(0,n);
  if(!items.length)return alert('Für ein Quiz brauchst du eigene Fragen oder mindestens 4 Karteikarten.');
  QS={items,i:0,score:0,ans:null};modal(quizScreen());
 },
 answer(k){QS.ans=k;if(k===QS.items[QS.i].correct)QS.score++;$('#mbody').innerHTML=quizScreen()},
 nextQ(){QS.i++;QS.ans=null;$('#mbody').innerHTML=quizScreen()},
 setDur(){const w=Math.max(1,Math.min(120,Math.round(+val('tw')||25))),b=Math.max(1,Math.min(60,Math.round(+val('tb')||5)));T.work=w;T.brk=b;if(!T.running&&!T.startedAt){T.mode='work';T.left=w*60}rerender()},
 timerFor(mod){T.mod=mod||'';location.hash='#lernen';setTimeout(()=>{if(!T.running)A.timerToggle()},50)},
 timerToggle(){
  if(T.running){T.left=Math.max(0,Math.round((T.end-Date.now())/1000));T.running=false;clearInterval(T.iv)}
  else{if(!T.startedAt)T.startedAt=Date.now();T.end=Date.now()+T.left*1000;T.running=true;clearInterval(T.iv);T.iv=setInterval(tick,500);tick()}
  if(location.hash==='#lernen')rerender();
 },
 timerStop(){
  if(T.running)T.left=Math.max(0,Math.round((T.end-Date.now())/1000));
  const spent=T.mode==='work'?(T.work*60-T.left)/60:0;
  clearInterval(T.iv);T.running=false;T.mode='work';T.left=T.work*60;T.startedAt=0;$('#tpill').style.display='none';
  if(spent>=1){logSession(spent);alert(Math.round(spent)+' Minuten Lernzeit gespeichert.')}
  rerender();
 },
 addPlan(){const s=val('ps'),e=val('pe');if(!s||!e||e<=s)return alert('Bitte eine gültige Uhrzeit angeben (Ende nach Beginn).');S.plan.push({id:uid(),day:+val('pd'),start:s,end:e,mod:val('pmod'),title:val('pt')});save();rerender()},
 addExam(){const d=val('ed');if(!d)return alert('Bitte ein Datum wählen.');S.exams.push({id:uid(),date:d,mod:val('em'),title:val('et')});save();rerender()},
 minSearch(q){V.mineralQ=q;const g=document.getElementById('mgrid');const s=q.toLowerCase();if(g)g.innerHTML=mineralCards(MINERALS.filter(m=>!s||m.join(' ').toLowerCase().includes(s)))},
 glossSearch(q){V.glossQ=q;const p=location.hash.slice(1).split('/');const mod=p[0]==='mod'?p[1]:null;const tmp=document.createElement('div');tmp.innerHTML=glossView(mod);document.getElementById('glist').innerHTML=tmp.querySelector('#glist').innerHTML},
 importGeo(kind){
  const mod=val('imp_'+kind);let list=[];
  if(kind==='zeit'){EONS.forEach(e=>list.push(['geo:eon:'+e.name,`Äon: ${e.name} – Zeitraum und Merkmale?`,`${e.from.toLocaleString('de-DE')}–${e.to.toLocaleString('de-DE')} Ma (${e.en})\n${e.ev}`]));PERIODS.forEach((p,i)=>{list.push(['geo:per:'+p.name,`Periode: ${p.name} – Zeitraum und Ära?`,`${p.from.toLocaleString('de-DE')}–${p.to.toLocaleString('de-DE')} Ma, ${p.era} (${p.en})\n${p.ev}`]);if(i<PERIODS.length-1)list.push(['geo:next:'+p.name,`Welche Periode folgt auf ${p.name}?`,PERIODS[i+1].name])})}
  else if(kind==='min'){MINERALS.forEach(m=>{list.push(['geo:min:'+m[0],`Mineral: ${m[0]} – Formel?`,`${m[2]} (${m[1]})`]);list.push(['geo:minp:'+m[0],`Mineral: ${m[0]} – Härte, Strich, Glanz, Kristallsystem?`,`Härte ${m[3]===m[4]?m[3]:m[3]+'–'+m[4]} · Strich ${m[5]} · ${m[6]} · ${m[7]}\n${m[8]}`])})}
  else{ROCKS.forEach(r=>list.push(['geo:rock:'+r[0],`Gestein: ${r[0]} – Gruppe und Merkmale?`,`${r[2]}, ${r[3]} (${r[1]})\n${r[4]}`]))}
  const have=new Set(S.cards.map(c=>c.src).filter(Boolean));let n=0;
  list.forEach(([src,f,b])=>{if(!have.has(src)){S.cards.push({id:uid(),mod,front:f,back:b,box:0,due:ld(),src});n++}});
  save();alert(n?n+' Karteikarten in „'+modName(mod)+'“ angelegt.':'Diese Karten sind bereits vorhanden.');
 },
 addGloss(mod){const t=val('gt'),d=val('gd');if(!t||!d)return alert('Bitte Begriff und Definition eingeben.');S.glossary.push({id:uid(),term:t,en:val('ge'),def:d,mod:mod||val('gm')});save();rerender()},
 glossToCards(mod){const gs=S.glossary.filter(g=>!mod||g.mod===mod);const have=new Set(S.cards.map(c=>c.src).filter(Boolean));let n=0;gs.forEach(g=>{const src='gl:'+g.id;if(!have.has(src)&&g.mod){S.cards.push({id:uid(),mod:g.mod,front:'Begriff: '+g.term+(g.en?' ('+g.en+')':''),back:g.def,box:0,due:ld(),src});n++}});save();alert(n?n+' Karten angelegt (jeweils im Modul des Begriffs).':'Keine neuen Karten – bereits vorhanden oder Begriffe ohne Modul.')},
 addRef(mod){const t=val('lti');if(!t)return alert('Bitte mindestens einen Titel eingeben.');S.refs.push({id:uid(),type:val('lt'),mod:mod||val('lm'),authors:val('la'),year:val('ly'),title:t,journal:val('lj'),volume:val('lv'),issue:val('li'),pages:val('lp'),publisher:val('lpu'),doi:val('ld'),url:val('lu')});save();rerender()},
 async copyRefs(mod){const rs=S.refs.filter(r=>!mod||r.mod===mod).sort((a,b)=>(a.authors||'').localeCompare(b.authors||'','de'));const tmp=document.createElement('div');const txt=rs.map(r=>{tmp.innerHTML=apa(r);return tmp.textContent}).join('\n');if(!txt)return alert('Keine Quellen vorhanden.');try{await navigator.clipboard.writeText(txt);alert('Literaturverzeichnis kopiert.')}catch(e){prompt('Zum Kopieren markieren:',txt)}},
 async addPdfs(mod){
  const inp=document.getElementById('pf');if(!inp.files.length)return alert('Bitte eine PDF-Datei auswählen.');
  const m=mod||val('pm');
  for(const f of inp.files){if(f.type&&f.type!=='application/pdf'&&!/\.pdf$/i.test(f.name))continue;const id=uid();await DB.put(id,f);S.pdfs.push({id,name:f.name.replace(/\.pdf$/i,''),mod:m,page:1,pages:0,size:f.size,added:Date.now()})}
  save();rerender();
 },
 async delPdf(id){if(!confirm('PDF löschen? (Wird beim nächsten Sync auch aus Drive entfernt.)'))return;await DB.del(id);S.pdfs=S.pdfs.filter(p=>p.id!==id);save();rerender()},
 async openPdf(id){
  const p=S.pdfs.find(x=>x.id===id);const blob=await DB.get(id);
  if(!blob)return alert('Diese PDF ist auf diesem Gerät noch nicht vorhanden. Bitte zuerst synchronisieren.');
  modal('<p class="muted">PDF wird geladen …</p>');
  try{
   await loadScript(PDFJS);pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS_W;
   const doc=await pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;
   if(p.pages!==doc.numPages){p.pages=doc.numPages;save()}
   PV={id,doc,page:Math.min(Math.max(1,p.page||1),doc.numPages),zoom:1,task:null};
   $('#modal .box').style.maxWidth='1000px';
   $('#mbody').innerHTML=`<h3 style="margin-right:40px">${esc(p.name)}</h3><div class="row" style="margin-bottom:8px"><button type="button" class="s" onclick="A.pg(-1)" aria-label="Vorherige Seite">◀</button><div style="flex:0 1 150px" class="row"><input id="pvn" type="number" min="1" max="${doc.numPages}" style="width:70px;flex:0 0 70px" onchange="A.goPage(this.value)" aria-label="Seite"><span class="small">/ ${doc.numPages}</span></div><button type="button" class="s" onclick="A.pg(1)" aria-label="Nächste Seite">▶</button><button type="button" class="s" onclick="A.zm(-0.2)" aria-label="Verkleinern">−</button><button type="button" class="s" onclick="A.zm(0.2)" aria-label="Vergrößern">+</button></div><div id="pvwrap" style="overflow:auto"><canvas id="pvc"></canvas></div>`;
   await renderPdfPage();
  }catch(e){$('#mbody').innerHTML='<p>PDF konnte nicht geöffnet werden: '+esc(e.message)+'</p><p class="small muted">Beim ersten Öffnen wird der PDF-Betrachter einmalig aus dem Internet geladen.</p>'}
 },
 pg(d){if(!PV)return;const n=PV.page+d;if(n<1||n>PV.doc.numPages)return;PV.page=n;renderPdfPage();document.getElementById('pvwrap').scrollTop=0},
 goPage(v){if(!PV)return;const n=Math.max(1,Math.min(PV.doc.numPages,parseInt(v)||1));PV.page=n;renderPdfPage()},
 zm(d){if(!PV)return;PV.zoom=Math.max(0.5,Math.min(3,PV.zoom+d));renderPdfPage()},
 saveCid(){L.clientId=val('cid');saveL();alert('Client-ID gespeichert.')},
 async sync(){
  if(val('cid')&&val('cid')!==L.clientId){L.clientId=val('cid');saveL()}
  const el=document.getElementById('syncst');const st=t=>{if(el)el.textContent=t};
  try{const r=await Sync.run(st);st('✓ Synchronisiert: '+new Date().toLocaleString('de-DE')+(r?' (Daten aus Drive übernommen)':''));if(location.hash!=='#settings')rerender()}
  catch(e){st('⚠ '+e.message)}
 },
 exportData(){const b=new Blob([JSON.stringify(S,null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='geolern-sicherung-'+ld()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},
 importData(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||!d.v||!Array.isArray(d.modules))throw new Error('Keine gültige GeoLern-Sicherung.');if(!confirm('Aktuelle Daten durch die Sicherung ersetzen?'))return;S=Object.assign(defaults(),d);save();alert('Import erfolgreich.');rerender()}catch(e){alert('Import fehlgeschlagen: '+e.message)}};r.readAsText(f)},
 async reset(){if(!confirm('Wirklich ALLE Daten auf diesem Gerät löschen? (Google Drive bleibt unverändert.)'))return;localStorage.removeItem(KEY);localStorage.removeItem(LKEY);try{for(const k of await DB.keys())await DB.del(k)}catch(e){}location.reload()}
};
window.A=A;window.T=T;window.val=val;

document.addEventListener('keydown',e=>{
 if($('#modal').style.display!=='block')return;
 if(e.key==='Escape')A.closeModal();
 if(CS&&!/INPUT|TEXTAREA/.test(e.target.tagName)){if(e.key===' '&&!CS.show){e.preventDefault();A.reveal()}else if(CS.show&&['1','2','3'].includes(e.key))A.rate(+e.key-1)}
 if(PV&&e.target.tagName!=='INPUT'){if(e.key==='ArrowRight')A.pg(1);if(e.key==='ArrowLeft')A.pg(-1)}
});
let rz;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(PV)renderPdfPage()},200)});
$('#tpill').addEventListener('click',()=>{});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
route();
