{
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F2=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const F0=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:0});
const eur=c=>F2.format((c||0)/100).replace('-','−');
const eur0=c=>F0.format(Math.round((c||0)/100)).replace('-','−');
const PC=v=>Math.round(v*100)+' %';
const pad=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const a=String(s).split('-');return new Date(+a[0],(+a[1]||1)-1,+a[2]||1)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
const today=()=>ds(new Date());
const MON=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const MONL=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const WD=['Mo','Di','Mi','Do','Fr','Sa','So'];
const WDL=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const wd=s=>(pd(s).getDay()+6)%7;
const fDay=s=>{const d=pd(s);return WD[wd(s)]+', '+d.getDate()+'. '+MON[d.getMonth()]};
const fDE=s=>s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4);
const fShort=s=>{const d=pd(s);return d.getDate()+'. '+MON[d.getMonth()]};
const fMon=s=>{const d=pd(s);return MONL[d.getMonth()]+' '+d.getFullYear()};
const mk=d=>'tx-'+d.slice(0,7);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const COLORS=['#ff4a1c','#f2a900','#0b7f81','#6c4ab6','#e64980','#2f9e44','#1c7ed6','#8d6e63','#495057','#d9480f','#3b5bdb','#a61e4d'];
const safeC=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#868e96';
const WAIT=7;
function isoWeek(s){const d=pd(s);d.setDate(d.getDate()+3-wd(s));const w1=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-w1)/864e5-3+(w1.getDay()+6)%7)/7)}
function addMA(s,n,day){const d=pd(s);const y=d.getFullYear(),m=d.getMonth()+n;const last=new Date(y,m+1,0).getDate();return ds(new Date(y,m,Math.min(day||d.getDate(),last)))}
const dBetween=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
function nice(v){if(v<=0)return 100;const e=Math.pow(10,Math.floor(Math.log10(v)));const f=v/e;return(f<=1?1:f<=2?2:f<=5?5:10)*e}
function parseAmt(s){s=String(s||'').trim().replace(/[€\s ]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const v=Number(s);return s&&isFinite(v)?Math.round(v*100):NaN}
const bigC=c=>Math.abs(c)>=10000000?' xl':Math.abs(c)>=100000?' lg':'';
const amtStr=c=>(c/100).toFixed(2).replace('.',',');

function range(kind,off){
const t=pd(today());let from,to,label,short;
if(kind==='w'){const s=new Date(t.getFullYear(),t.getMonth(),t.getDate()-((t.getDay()+6)%7)+off*7);from=ds(s);to=addD(from,7);const e=addD(from,6);short='KW '+isoWeek(from);label=short+' · '+fShort(from)+' – '+fShort(e)+' '+pd(e).getFullYear()}
else if(kind==='m'){const s=new Date(t.getFullYear(),t.getMonth()+off,1);from=ds(s);to=ds(new Date(s.getFullYear(),s.getMonth()+1,1));label=MONL[s.getMonth()]+' '+s.getFullYear();short=MON[s.getMonth()]+' '+s.getFullYear()}
else{const y=t.getFullYear()+off;from=y+'-01-01';to=(y+1)+'-01-01';label=short=String(y)}
return{kind,off,from,to,label,short}}
const inR=(t,r)=>t.d>=r.from&&t.d<r.to;

function baseState(){return{v:1,demo:false,cats:[
{id:'essen',name:'Essen & Trinken',color:'#ff4a1c',type:'out',budget:0},
{id:'freizeit',name:'Freizeit',color:'#6c4ab6',type:'out',budget:0},
{id:'kleidung',name:'Kleidung',color:'#e64980',type:'out',budget:0},
{id:'sport',name:'Sport',color:'#2f9e44',type:'out',budget:0},
{id:'mobil',name:'Mobilität',color:'#1c7ed6',type:'out',budget:0},
{id:'abos',name:'Abos & Handy',color:'#495057',type:'out',budget:0},
{id:'schule',name:'Schule & Lernen',color:'#0b7f81',type:'out',budget:0},
{id:'geschenke',name:'Geschenke',color:'#f2a900',type:'out',budget:0},
{id:'sonst',name:'Sonstiges',color:'#8d6e63',type:'out',budget:0},
{id:'job',name:'Nebenjob',color:'#0b7f81',type:'in',budget:0},
{id:'tg',name:'Taschengeld',color:'#2f9e44',type:'in',budget:0},
{id:'gg',name:'Geldgeschenke',color:'#6c4ab6',type:'in',budget:0},
{id:'sonstin',name:'Sonstige Einnahmen',color:'#868e96',type:'in',budget:0}],
accs:[{id:'giro',name:'Girokonto',start:0},{id:'bar',name:'Bargeld',start:0}],goals:[],rules:[],wish:[],tx:[],aktien:[],analysen:[],depot:[],sparplaene:[],aprefs:{}}}

function demoState(){
const S=baseState();S.demo=true;let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;const pick=a=>a[Math.floor(rnd()*a.length)];
const B={essen:12000,freizeit:6000,kleidung:5000,sport:2500,mobil:6000,abos:2000};S.cats.forEach(c=>{if(B[c.id])c.budget=B[c.id]});const fz=S.cats.find(c=>c.id==='freizeit');fz.budget=0;fz.bpct=10;
const t=today(),T=pd(t),start=ds(new Date(T.getFullYear(),T.getMonth()-4,1));let n=0;
const add=(tt,a,d,c,note,x)=>S.tx.push({id:'d'+(n++),t:tt,a,d,c,acc:tt==='out'&&a<1500&&rnd()<.4?'bar':'giro',n:note,demo:true,ts:n,...(x||{})});
S.goals=[{id:'g-japan',name:'Japan-Reise',target:180000,deadline:ds(new Date(T.getFullYear()+1,7,1)),color:'#ff4a1c',rmode:'fix',rval:9000,demo:true},{id:'g-not',name:'Notgroschen',target:50000,deadline:'',color:'#3b5bdb',demo:true}];
add('save',40000,start,null,'Startguthaben',{g:'g-japan'});add('save',10000,start,null,'Startguthaben',{g:'g-not'});
for(let d=start;d<=t;d=addD(d,1)){
const day=pd(d).getDate(),w=wd(d);
if(day===1){add('in',18000,d,'tg','Taschengeld');add('out',5800,d,'mobil','Deutschlandticket');add('out',599,d,'abos','Spotify Student');add('out',1000,d,'abos','Handyvertrag')}
if(day===5)add('in',36000+Math.round(rnd()*8)*1000,d,'job','Nebenjob Café');
if(day===6){add('save',9000,d,null,'Monatsrate',{g:'g-japan'});add('save',2500,d,null,'Monatsrate',{g:'g-not'})}
if(w<5&&rnd()<.55)add('out',Math.round(25+rnd()*65)*10,d,'essen',pick(['Mensa','Bäcker','Döner','Snack Pause','Mensa']));
if(w===4&&rnd()<.7)add('out',Math.round(150+rnd()*250)*10,d,'essen','Wocheneinkauf');
if(w>=5&&rnd()<.45)add('out',Math.round(80+rnd()*220)*10,d,'freizeit',pick(['Kino','Bowling','Café mit Freunden','Konzert','Minigolf']));
if(w===2&&rnd()<.85)add('out',450,d,'sport','Badminton Hallenbeitrag');
if(rnd()<.045)add('out',Math.round(20+rnd()*55)*100-1,d,'kleidung',pick(['Hoodie','Jeans','Sneaker','Hemd']));
if(rnd()<.03)add('out',Math.round(10+rnd()*25)*100,d,'geschenke',pick(['Geburtstag Lea','Geburtstag Tom','Mitbringsel']));
if(rnd()<.035)add('out',Math.round(60+rnd()*140)*10,d,'schule',pick(['Lektüre','Collegeblöcke','Taschenrechner-Batterien','Kopien']));
if(rnd()<.02)add('in',Math.round(2+rnd()*4)*1000,d,'gg','Geld von Oma');}
const nx=day=>{const d=new Date(T.getFullYear(),T.getMonth(),day);if(ds(d)<=t)d.setMonth(d.getMonth()+1);return ds(d)};
const R=(tpl,day)=>({id:'r-'+tpl.n.replace(/\W/g,''),tpl,freq:'m',day,next:nx(day),on:true,demo:true});
S.rules=[R({t:'in',a:18000,c:'tg',acc:'giro',n:'Taschengeld'},1),R({t:'out',a:5800,c:'mobil',acc:'giro',n:'Deutschlandticket'},1),R({t:'out',a:599,c:'abos',acc:'giro',n:'Spotify Student'},1),R({t:'out',a:1000,c:'abos',acc:'giro',n:'Handyvertrag'},1),R({t:'save',a:9000,c:null,g:'g-japan',acc:'giro',n:'Monatsrate'},6)];
S.wish=[{id:'w-1',name:'Neuer Badmintonschläger',price:8999,added:addD(t,-2),status:'wait',demo:true},{id:'w-2',name:'Kabellose Kopfhörer',price:12900,added:addD(t,-9),status:'wait',demo:true},{id:'w-3',name:'Designer-Cap',price:4500,added:addD(t,-30),status:'skip',demo:true}];
return S}

/* Aktien-Sammlungen: liegen im selben Zustand S (für Sync/Backup), werden aber unter eigenem Schlüssel gespeichert */
const ACOLLS=['aktien','analysen','depot','sparplaene'],LSA='bilanz-aktien-v1';
function norm(s){const b=baseState();if(!s||typeof s!=='object')return b;for(const k of ['cats','accs','goals','rules','wish','tx',...ACOLLS])if(!Array.isArray(s[k]))s[k]=b[k];for(const k of ACOLLS)s[k]=s[k].filter(e=>e&&typeof e==='object'&&!Array.isArray(e)&&typeof e.id==='string'&&e.id.length<=120);if(!s.aprefs||typeof s.aprefs!=='object'||Array.isArray(s.aprefs))s.aprefs={};if(!s.cats.length)s.cats=b.cats;if(!s.accs.length)s.accs=b.accs;s.tx=s.tx.filter(t=>t&&typeof t.a==='number'&&/^\d{4}-\d\d-\d\d$/.test(t.d||'')&&['in','out','save'].includes(t.t));s.tx.forEach(t=>{if(!t.id)t.id=uid()});if(!s.del||typeof s.del!=='object'||Array.isArray(s.del))s.del={};if(!s.prefs||typeof s.prefs!=='object')s.prefs={base:'avg3',planned:0,u:0};s.v=1;return s}

/* ---------- state + persistence: nur auf diesem Gerät, keine Verbindung nach außen ---------- */
const LS='finanzen-tracker-v1';
/* Geräte-Einstellungen der Oberfläche (werden NICHT synchronisiert): zuletzt genutzter Bereich */
const UIK='bilanz-ui';
const uiPref=()=>{try{const o=JSON.parse(localStorage.getItem(UIK)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}};
const setUiPref=(k,v)=>{const o=uiPref();o[k]=v;try{localStorage.setItem(UIK,JSON.stringify(o))}catch(e){}};
let S,pristine=true,sync='demo',persisted=null;const dirty=new Set();
const ui={tab:'start',area:'start',homeOff:0,stat:{kind:'m',off:0,cat:null},sel:{},list:{q:'',type:'all',cat:'',rng:'m0',n:120}};
function markAll(){}
function commit(){pristine=false;persist();render()}
/* Speicher: localStorage hat je nach Browser etwa 5 MB. Ab 4 MB warnen (Umstellung auf IndexedDB nur nach Rücksprache) */
const SPEICHER_WARN=4e6;let speicherGewarnt=false;
function speicherBelegt(){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=(k||'').length+(localStorage.getItem(k)||'').length}}catch(e){}return n*2}
const mb=n=>(n/1e6).toFixed(n<1e6?2:1).replace('.',',')+' MB';
function pruefeSpeicher(){const n=speicherBelegt();if(n>SPEICHER_WARN&&!speicherGewarnt){speicherGewarnt=true;setTimeout(()=>toast('Speicher fast voll ('+mb(n)+' von etwa 5 MB) – mach ein Backup','Details',()=>setTab('more'),9000),2800)}return n}
function persist(){if(pristine)return;stamp();S.updated=Date.now();try{const{aktien,analysen,depot,sparplaene,aprefs,...budget}=S;localStorage.setItem(LS,JSON.stringify(budget));localStorage.setItem(LSA,JSON.stringify({v:1,aktien,analysen,depot,sparplaene,aprefs}));setSync('ok');pruefeSpeicher()}catch(e){setSync('error');toast('Speichern fehlgeschlagen – mach bitte sofort ein Backup')}askPersist()}
async function askPersist(){if(persisted!==null)return;persisted=false;try{if(navigator.storage&&navigator.storage.persist)persisted=(await navigator.storage.persisted())||(await navigator.storage.persist())}catch(e){}if(ui.tab==='more')setSync(sync)}
const SYNC={demo:['Beispieldaten – noch nichts gespeichert','Sobald du etwas einträgst, wird gespeichert – nur auf diesem Gerät.'],ok:['Gespeichert auf diesem Gerät','Kein Konto, keine Cloud, keine Verbindung nach außen.'],error:['Speichern fehlgeschlagen','Speicher voll oder vom Browser blockiert. Mach jetzt ein Backup.']};
function setSync(s){sync=s;$('#sdot').className='sdot '+s;$('#navst').textContent=SYNC[s][0];const t=$('#syncTxt');if(t){t.textContent=SYNC[s][0];$('#syncSub').textContent=SYNC[s][1]+(s==='ok'?(persisted?' Dauerhafter Speicher ist aktiv.':' Leg die App auf den Home-Bildschirm, damit der Browser die Daten dauerhaft behält.'):'');$('#syncDot').className='sdot '+s}}
function boot(){
let local=null,ok=true;try{local=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){ok=false}
let akt=null;try{akt=JSON.parse(localStorage.getItem(LSA)||'null')}catch(e){ok=false}
if(local&&local.v===1){S=norm(local);pristine=false}else{S=demoState();pristine=true}
if(akt&&typeof akt==='object'){for(const k of ACOLLS)if(Array.isArray(akt[k]))S[k]=akt[k];if(akt.aprefs&&typeof akt.aprefs==='object')S.aprefs=akt.aprefs;S=norm(S);if(ACOLLS.some(k=>S[k].length))pristine=false}
rebuildSnap();
route(true);runRules();render();setSync(!ok?'error':pristine?'demo':'ok');if(!pristine)askPersist();
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'))navigator.serviceWorker.register('sw.js').catch(()=>{})}

function runRules(){const t=today();let ch=false;for(const r of S.rules){if(!r.on)continue;let g=0;while(r.next<=t&&g++<500){const x={...r.tpl,id:'r_'+r.id+'_'+r.next,d:r.next,rid:r.id,ts:Date.now()};if(r.demo)x.demo=true;if(!S.tx.some(t=>t.id===x.id))S.tx.push(x);dirty.add(mk(x.d));r.next=nextOf(r,r.next);ch=true}}if(ch){dirty.add('meta');persist()}return ch}
const nextOf=(r,d)=>r.freq==='w'?addD(d,7):addMA(d,r.freq==='y'?12:1,r.day);

/* ---------- lookups ---------- */
const catOf=id=>S.cats.find(c=>c.id===id)||{id,name:'Ohne Kategorie',color:'#868e96',type:'out',budget:0};
const goalOf=id=>{if(isSp(id)){const p=SP().find(x=>'sp-'+x.id===id);return{id,name:p?'Sparplan '+(p.wp||''):'Sparplan (gelöscht)',color:'#3b5bdb',target:0}}return S.goals.find(g=>g.id===id)||{id,name:'Gelöschtes Ziel',color:'#868e96',target:0}};
const accOf=id=>S.accs.find(a=>a.id===id)||{id,name:'–',start:0};
const byNew=(a,b)=>b.d.localeCompare(a.d)||((b.ts||0)-(a.ts||0));
function sums(r){let i=0,o=0,s=0;for(const t of S.tx){if(!inR(t,r))continue;if(t.t==='in')i+=t.a;else if(t.t==='out')o+=t.a;else s+=t.a}return{i,o,s,bal:i-o-s}}
function catSums(r){const m={};for(const t of S.tx)if(t.t==='out'&&inR(t,r))m[t.c]=(m[t.c]||0)+t.a;return m}
function catList(m){return Object.keys(m).map(id=>({...catOf(id),id,v:m[id]})).filter(c=>c.v>0).sort((a,b)=>b.v-a.v)}
function goalSaved(id){let s=0;for(const t of S.tx)if(t.t==='save'&&t.g===id)s+=t.a;return s}
function goalInfo(g){const saved=goalSaved(g.id),rest=Math.max(0,g.target-saved),p=g.target?Math.max(0,Math.min(1,saved/g.target)):0,T=pd(today());
let perM=null,ml=null;if(g.deadline&&rest>0){const D=pd(g.deadline);ml=(D.getFullYear()-T.getFullYear())*12+D.getMonth()-T.getMonth();perM=ml>0?Math.ceil(rest/ml):rest}
const from=ds(new Date(T.getFullYear(),T.getMonth()-3,T.getDate()));let s3=0;for(const t of S.tx)if(t.t==='save'&&t.g===g.id&&t.d>from&&t.d<=today())s3+=t.a;const pace=Math.max(0,s3/3);
let eta=null,etaD=null;if(rest>0&&pace>0){const m=Math.ceil(rest/pace);etaD=ds(new Date(T.getFullYear(),T.getMonth()+m,1));eta=fMon(etaD)}
const ok=g.deadline?(rest<=0||(etaD&&etaD<=g.deadline)):null;return{saved,rest,p,perM,ml,pace,eta,ok}}
/* Budgets: fest oder in % vom Einkommen; Rücklagen für Sparziele */
const BASEL={avg3:'Ø Einnahmen der letzten 3 Monate',month:'Einnahmen dieses Monats',fixed:'geplantes Monatseinkommen'};
const prefs=()=>S.prefs||{base:'avg3',planned:0};
function monthOf(from,n){const d=pd(from);const s0=new Date(d.getFullYear(),d.getMonth()+n,1);return{from:ds(s0),to:ds(new Date(s0.getFullYear(),s0.getMonth()+1,1))}}
function incBase(r){const p=prefs();if(p.base==='fixed')return p.planned||0;const cur=sums(r).i;if(p.base==='month')return cur;let t=0,n=0;for(let i=1;i<=3;i++){const v=sums(monthOf(r.from,-i)).i;if(v>0){t+=v;n++}}return n?Math.round(t/n):cur}
const hasB=c=>c.type==='out'&&((c.bpct||0)>0||(c.budget||0)>0);
const bOf=(c,r)=>(c.bpct||0)>0?Math.round(incBase(r)*c.bpct/100):(c.budget||0);
function resOf(g,r){if(!g.rmode||g.rmode==='none'||!(g.rval>0))return 0;if(goalSaved(g.id)>=g.target&&g.target>0)return 0;return g.rmode==='pct'?Math.round(incBase(r)*g.rval/100):g.rval}
function depIn(g,r){let v=0;for(const t of S.tx)if(t.t==='save'&&t.g===g.id&&inR(t,r))v+=t.a;return v}
/* Sparpläne (Aktien-Bereich): jede Rate ist eine Rücklage wie bei Sparzielen. Einzahlung = Buchung „save“ mit g:'sp-<id>' */
const SP=()=>Array.isArray(S.sparplaene)?S.sparplaene:[];
const isSp=g=>typeof g==='string'&&g.startsWith('sp-');
function spRate(p,r){if(!p||p.on===false)return 0;if(p.start&&p.start>=r.to)return 0;const w=+p.wert||0;if(!(w>0))return 0;return p.modus==='pct'?Math.round(incBase(r)*Math.min(100,w)/100):Math.round(w)}
function spDep(p,r){let v=0;for(const t of S.tx)if(t.t==='save'&&t.g==='sp-'+p.id&&inR(t,r))v+=t.a;return v}
function openRes(r){let o=0;for(const g of S.goals){const rv=resOf(g,r);if(rv>0)o+=Math.max(0,rv-Math.max(0,depIn(g,r)))}for(const p of SP()){const rv=spRate(p,r);if(rv>0)o+=Math.max(0,rv-Math.max(0,spDep(p,r)))}return o}
function planned(r){let p=0;for(const c of S.cats)if(hasB(c))p+=bOf(c,r);for(const g of S.goals)p+=resOf(g,r);for(const x of SP())p+=spRate(x,r);return p}
const parsePct=v=>{const x=parseFloat(String(v||'').replace(',','.'));return isFinite(x)?Math.round(x*10)/10:NaN};
function budgetBar(q,col){if(q<=1)return`<span class="bar${q>=.8?' warn':''}" style="--c:${col}"><i style="width:${(q*100).toFixed(1)}%"></i></span>`;const m=(100/q).toFixed(1);return`<span class="bar over" style="--c:${col}"><i style="width:100%;background:linear-gradient(90deg,${col} 0 ${m}%,var(--acc) ${m}% 100%)"></i><b class="mk" style="left:${m}%"></b></span>`}
const accBal=a=>{let b=a.start||0;for(const t of S.tx)if(t.acc===a.id){if(t.t==='in')b+=t.a;else if(t.t==='out')b-=t.a}return b};
function txLabel(t){return t.n||(t.t==='save'?goalOf(t.g).name:catOf(t.c).name)}
function txSub(t){const parts=t.t==='save'?[(t.a<0?'Entnahme · ':'Sparen · ')+goalOf(t.g).name]:[catOf(t.c).name];parts.push(accOf(t.acc).name);if(t.rid)parts.push('wiederkehrend');return parts.join(' · ')}
function txAmt(t){if(t.t==='in')return`<span class="amt in">+${eur(t.a)}</span>`;if(t.t==='save')return`<span class="amt save">${t.a<0?'↩ ':'→ '}${eur(Math.abs(t.a))}</span>`;return`<span class="amt">−${eur(t.a)}</span>`}
function txRow(t){const c=t.t==='save'?goalOf(t.g).color:catOf(t.c).color;const L=txLabel(t);return`<button class="tx" data-act="edit" data-id="${esc(t.id)}"><span class="av" style="--c:${safeC(c)}">${esc((t.t==='save'?goalOf(t.g).name:catOf(t.c).name).charAt(0).toUpperCase())}</span><span><b>${esc(L)}</b><small>${esc(txSub(t))}</small></span>${txAmt(t)}</button>`}
function txGroups(list){let h='',cur='';const daySum={};for(const t of list)if(t.t==='out')daySum[t.d]=(daySum[t.d]||0)+t.a;for(const t of list){if(t.d!==cur){cur=t.d;h+=`<div class="day"><span>${t.d===today()?'Heute':t.d===addD(today(),-1)?'Gestern':fDay(t.d)}${pd(t.d).getFullYear()!==pd(today()).getFullYear()?' '+pd(t.d).getFullYear():''}</span><span>${daySum[t.d]?'−'+eur(daySum[t.d]):''}</span></div>`}h+=txRow(t)}return h}
const ring=(p,c,sz)=>`<svg viewBox="0 0 100 100" width="${sz}" height="${sz}" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="12"/>${p>0?`<circle cx="50" cy="50" r="42" fill="none" stroke="${safeC(c)}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Math.max(1,p*263.9).toFixed(1)} 264" class="ringa" style="--l:${Math.max(1,p*263.9).toFixed(1)}" transform="rotate(-90 50 50)"/>`:''}</svg>`;
function kpi(l,v,pv,k,col,vs){let d='<em>&nbsp;</em>';if(pv){const ch=(v-pv)/Math.abs(pv);const good=k==='out'?ch<=0:ch>=0;d=`<em class="${Math.abs(ch)<.005?'':good?'gd':'bd'}">${Math.abs(ch)>9.99?(ch>0?'über +999 %':'−999 %'):(ch>=0?'+':'−')+PC(Math.abs(ch))} ${vs}</em>`}return`<div class="kpi" style="--k:${col}"><span>${l}</span><b data-n="${v}">${eur(v)}</b>${d}</div>`}

/* ---------- charts ---------- */
let obs=[];
function watch(el,draw){const ro=new ResizeObserver(()=>draw());ro.observe(el);obs.push(ro)}
function drawCum(el,d){
const svg=el.querySelector('svg'),rd=$('#cumRead');const mx=Math.max(2000,d.prevEnd,d.fc,d.cur[d.tIdx]||0,d.inc)*1.1;let sel=null;
const setRead=i=>{if(i==null){rd.textContent=d.isCur&&d.tIdx<d.days-1?'Prognose Monatsende: '+eur(d.fc):'Summe: '+eur(d.cur[d.tIdx]||0);return}rd.textContent=(i+1)+'. '+MON[d.m]+': '+eur(d.cur[i])+(d.prev[i]!=null?' · Vormonat '+eur(d.prev[i]):'')};
const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;const m={l:4,r:6,t:20,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b;const x=i=>m.l+i*iw/(d.days-1),y=v=>m.t+ih-v/mx*ih;let s='';
const st=nice(mx/3.2);for(let v=st;v<mx;v+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${m.l}" y="${y(v)-5}">${eur0(v)}</text>`;
if(d.inc>0)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(d.inc)}" y2="${y(d.inc)}" stroke="var(--inc)" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/><text x="${W-m.r}" y="${y(d.inc)-6}" text-anchor="end" style="fill:var(--inc)">Einnahmen</text>`;
const pn=Math.min(d.days,d.prev.length);if(pn>1)s+=`<polyline fill="none" stroke="var(--mut)" stroke-width="1.6" stroke-linejoin="round" pathLength="1" class="draw" points="${d.prev.slice(0,pn).map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')}"/>`;
const pts=d.cur.slice(0,d.tIdx+1);s+=`<path d="M${x(0)},${y(0)} ${pts.map((v,i)=>'L'+x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')} L${x(d.tIdx).toFixed(1)},${y(0)} Z" fill="var(--acc)" class="gy"/>`;
if(d.isCur&&d.tIdx<d.days-1)s+=`<line class="fade" x1="${x(d.tIdx)}" y1="${y(d.cur[d.tIdx])}" x2="${x(d.days-1)}" y2="${y(d.fc)}" stroke="var(--acc)" stroke-width="2" stroke-dasharray="5 5"/><circle class="fade" cx="${x(d.days-1)}" cy="${y(d.fc)}" r="4.5" fill="var(--sur)" stroke="var(--acc)" stroke-width="2"/>`;
[0,7,14,21,d.days-1].forEach(i=>{if(i<d.days)s+=`<text x="${x(i)}" y="${H-6}" text-anchor="${i===0?'start':i===d.days-1?'end':'middle'}">${i+1}.</text>`});
if(sel!=null){const cx=x(sel);s+=`<line x1="${cx}" x2="${cx}" y1="${m.t-8}" y2="${H-m.b}" stroke="var(--ink)" stroke-width="1.5"/><circle cx="${cx}" cy="${y(d.cur[sel])}" r="5.5" fill="var(--ink)" stroke="var(--sur)" stroke-width="2"/>`;if(d.prev[sel]!=null)s+=`<circle cx="${cx}" cy="${y(d.prev[sel])}" r="4" fill="var(--mut)" stroke="var(--sur)" stroke-width="2"/>`}
svg.innerHTML=s;
const pick=e=>{const b=svg.getBoundingClientRect();let i=Math.round((e.clientX-b.left-m.l)/iw*(d.days-1));i=Math.max(0,Math.min(d.tIdx,i));if(i!==sel){sel=i;draw();setRead(i)}};
svg.onpointerdown=pick;svg.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)pick(e)};svg.onpointerleave=e=>{if(e.pointerType==='mouse'){sel=null;draw();setRead(null)}}};
setRead(null);watch(el,draw)}

function drawBars(el,groups,key,rd,readFn){
const svg=el.querySelector('svg');if(ui.sel[key]==null||ui.sel[key]>=groups.length)ui.sel[key]=groups.length-1;
const setRead=()=>{rd.textContent=readFn(groups[ui.sel[key]])};
const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H||!groups.length)return;const m={l:2,r:2,t:10,b:24},n=groups.length,k=groups[0].vals.length,gw=(W-m.l-m.r)/n,mx=Math.max(1,...groups.flatMap(g=>g.vals.map(v=>Math.abs(v.v))));
const bw=Math.max(3,Math.min(k===1?34:18,(gw*.72-(k-1)*2)/k)),ih=H-m.t-m.b,sel=ui.sel[key];let s='';
groups.forEach((g,i)=>{const gx=m.l+i*gw;if(i===sel)s+=`<rect x="${gx+1}" y="0" width="${gw-2}" height="${H-m.b+2}" rx="8" fill="var(--bg)"/>`;const x0=gx+(gw-(bw*k+(k-1)*2))/2;
g.vals.forEach((v,j)=>{const h=Math.abs(v.v)/mx*ih;s+=`<rect x="${(x0+j*(bw+2)).toFixed(1)}" y="${(m.t+ih-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(h,v.v?1.5:0).toFixed(1)}" rx="2" fill="${v.color}" class="gy" style="animation-delay:${i*45}ms" opacity="${sel==null||i===sel?1:.55}"/>`});
const show=gw>=30||i%2===(n-1)%2;if(show)s+=`<text x="${gx+gw/2}" y="${H-6}" text-anchor="middle" style="${i===sel?'fill:var(--ink);font-weight:600':''}">${esc(g.label)}</text>`;
s+=`<rect x="${gx}" y="0" width="${gw}" height="${H}" fill="transparent" data-i="${i}"/>`});
s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${m.t+ih+.5}" y2="${m.t+ih+.5}" stroke="var(--line)"/>`;svg.innerHTML=s};
svg.onclick=e=>{const i=e.target.getAttribute&&e.target.getAttribute('data-i');if(i!=null){ui.sel[key]=+i;draw();setRead()}};
setRead();watch(el,draw)}

function drawArea(el,vals,labels,color,rd,readFn){
const svg=el.querySelector('svg');let sel=null;const mx=Math.max(100,...vals)*1.12,mn=Math.min(0,...vals)*1.12;
const setRead=i=>{rd.textContent=readFn(i==null?vals.length-1:i)};
const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;const m={l:4,r:6,t:14,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b,n=vals.length,x=i=>m.l+i*iw/(n-1),y=v=>m.t+ih-(v-mn)/(mx-mn)*ih;let s='';
const st=nice(mx/3);for(let v=st;v<mx;v+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${m.l}" y="${y(v)-5}">${eur0(v)}</text>`;
s+=`<path d="M${x(0)},${y(0)} ${vals.map((v,i)=>'L'+x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')} L${x(n-1)},${y(0)} Z" fill="${color}" class="gy"/>`;
labels.forEach((l,i)=>{if(n<=7||i%2===(n-1)%2)s+=`<text x="${x(i)}" y="${H-6}" text-anchor="${i===0?'start':i===n-1?'end':'middle'}">${esc(l)}</text>`});
if(sel!=null)s+=`<line x1="${x(sel)}" x2="${x(sel)}" y1="${m.t}" y2="${H-m.b}" stroke="var(--ink)" stroke-width="1.5"/><circle cx="${x(sel)}" cy="${y(vals[sel])}" r="5.5" fill="var(--ink)" stroke="var(--sur)" stroke-width="2"/>`;
svg.innerHTML=s;const pick=e=>{const b=svg.getBoundingClientRect();let i=Math.round((e.clientX-b.left-m.l)/iw*(n-1));i=Math.max(0,Math.min(n-1,i));if(i!==sel){sel=i;draw();setRead(i)}};
svg.onpointerdown=pick;svg.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)pick(e)};svg.onpointerleave=e=>{if(e.pointerType==='mouse'){sel=null;draw();setRead(null)}}};
setRead(null);watch(el,draw)}

function arcPath(cx,cy,R,r0,a0,a1){const p=(r,a)=>(cx+r*Math.cos(a)).toFixed(2)+','+(cy+r*Math.sin(a)).toFixed(2);const L=a1-a0>Math.PI?1:0;return`M${p(R,a0)} A${R},${R} 0 ${L} 1 ${p(R,a1)} L${p(r0,a1)} A${r0},${r0} 0 ${L} 0 ${p(r0,a0)} Z`}
function drawDonut(el,list,total){
const svg=el.querySelector('svg');
const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;const R=Math.min(W,H)/2-8,r0=R*.64,cx=W/2,cy=H/2;let a=-Math.PI/2,s='';
if(!list.length){s=`<circle cx="${cx}" cy="${cy}" r="${(R+r0)/2}" fill="none" stroke="var(--line)" stroke-width="${R-r0}"/>`}
const gap=list.length>1?.012:0;
list.forEach(c=>{const da=c.v/total*2*Math.PI,on=ui.stat.cat===c.id,RR=on?R+6:R;let a0=a+gap,a1=a+da-gap;if(a1<=a0)a1=a0+.002;
if(da>=2*Math.PI-1e-6)s+=`<path data-c="${esc(c.id)}" d="${arcPath(cx,cy,RR,r0,a0,a0+Math.PI)} ${arcPath(cx,cy,RR,r0,a0+Math.PI,a0+2*Math.PI-.0001)}" fill="${safeC(c.color)}"/>`;
else s+=`<path data-c="${esc(c.id)}" d="${arcPath(cx,cy,RR,r0,a0,a1)}" fill="${safeC(c.color)}" opacity="${ui.stat.cat&&!on?.3:1}"/>`;a+=da});
svg.innerHTML='<g class="donut">'+s+'</g>'};
svg.onclick=e=>{const c=e.target.getAttribute&&e.target.getAttribute('data-c');if(c!=null){ui.stat.cat=ui.stat.cat===c?null:c;ui.sel.trend=null;render()}};
watch(el,draw)}

/* ---------- views ---------- */
function vHome(){
const r=range('m',ui.homeOff),p=range('m',ui.homeOff-1),s=sums(r),ps=sums(p);const R0=pd(r.from),y=R0.getFullYear(),mo=R0.getMonth(),days=new Date(y,mo+1,0).getDate(),pdays=new Date(y,mo,0).getDate();
const isCur=ui.homeOff===0,tIdx=isCur?pd(today()).getDate()-1:days-1;
const daily=Array(days).fill(0),pdaily=Array(pdays).fill(0);for(const t of S.tx){if(t.t!=='out')continue;if(inR(t,r))daily[pd(t.d).getDate()-1]+=t.a;else if(inR(t,p))pdaily[pd(t.d).getDate()-1]+=t.a}
const cum=[],pcum=[];daily.reduce((a,v,i)=>cum[i]=a+v,0);pdaily.reduce((a,v,i)=>pcum[i]=a+v,0);
const spent=cum[tIdx]||0,avg=spent/(tIdx+1),pEnd=pcum[pdays-1]||0,K=pEnd>0?Math.max(0,10-tIdx):0,rate=(spent+pEnd/pdays*K)/(tIdx+1+K),fc=Math.round(spent+rate*(days-1-tIdx));
const showFc=isCur&&tIdx<days-1&&(pEnd>0||tIdx>=6);CTX.cum={days,cur:cum,prev:pcum,prevEnd:pcum[pdays-1]||0,tIdx,fc:showFc?fc:0,inc:s.i,isCur:showFc,m:mo};
const vs='ggü. '+MON[pd(p.from).getMonth()];const left=days-tIdx;
const top=catList(catSums(r))[0];
const budg=S.cats.filter(hasB),cs=catSums(r),resv=S.goals.filter(g=>resOf(g,r)>0),spv=SP().filter(p=>spRate(p,r)>0),oRes=openRes(r),avail=s.bal-oRes,base=incBase(r),pl=planned(r),usesPct=S.cats.some(c=>hasB(c)&&c.bpct>0)||S.goals.some(g=>g.rmode==='pct'&&g.rval>0);
const goals=S.goals.slice(0,6);
const up=S.rules.filter(x=>x.on&&x.next<=addD(today(),14)).sort((a,b)=>a.next.localeCompare(b.next)).slice(0,4);
const last=S.tx.filter(t=>t.d<=today()).sort(byNew).slice(0,6);
const demoBan=S.tx.some(t=>t.demo)?`<div class="ban"><span>Das sind Beispieldaten, damit du alles ausprobieren kannst.</span><button class="btn sm" data-act="demo">Mit eigenen Daten starten</button></div>`:'';
const realN=S.tx.filter(t=>!t.demo).length,bk=S.lastBackup?dBetween(S.lastBackup,today()):null;
const bkBan=!pristine&&realN>=10&&(bk==null||bk>=30)?`<div class="ban"><span>${bk==null?'Du hast noch nie ein Backup gemacht.':'Letztes Backup vor '+bk+' Tagen.'} Deine Daten liegen nur auf diesem Gerät.</span><button class="btn sm" data-act="json">Backup jetzt</button></div>`:'';
return`${demoBan}${bkBan}<div class="cols"><div class="col"><section class="hero"><div class="lab">${isCur?'Noch verfügbar im '+MONL[mo]:'Übrig im '+MONL[mo]+' '+y}</div><div class="big${avail<0?' neg':''}${bigC(avail)}" data-n="${avail}">${eur(avail)}</div>${oRes>0?`<div class="read">${eur(oRes)} sind für Sparziele reserviert</div>`:''}
<div class="kpis">${kpi('Einnahmen',s.i,ps.i,'in','var(--inc)',vs)}${kpi('Ausgaben',s.o,ps.o,'out','var(--acc)',vs)}${kpi('Gespart',s.s,ps.s,'save','var(--sav)',vs)}</div></section>
<section class="card" style="margin-top:6px"><div class="chead"><b>Ausgaben im Monatsverlauf</b><span class="read" id="cumRead"></span></div><div class="fig" id="cum"><svg role="img" aria-label="Kumulierte Ausgaben im Monat"></svg></div>
<div class="leg"><span><i style="--c:var(--acc)"></i>${MON[mo]}</span><span><i class="ln" style="--c:var(--mut)"></i>${MON[pd(p.from).getMonth()]}</span>${showFc?'<span><i class="da" style="--c:var(--acc)"></i>Prognose</span>':''}<span><i class="da" style="--c:var(--inc)"></i>Einnahmen</span></div></section>
<div class="tri"><div><span>Ø pro Tag</span><b>${eur(avg)}</b></div><div><span>Sparquote</span><b>${s.i?PC(s.s/s.i):'–'}</b></div><div>${isCur?`<span>Noch pro Tag</span><b>${eur(Math.max(0,avail)/left)}</b>`:`<span>Größter Posten</span><b>${top?esc(top.name):'–'}</b>`}</div></div></div><div class="col">
<h2>Budgets <small>${budg.length?eur(budg.reduce((a,c)=>a+(cs[c.id]||0),0))+' von '+eur(budg.reduce((a,c)=>a+bOf(c,r),0)):''}</small></h2>
${usesPct||pl>base?`<p class="read" style="margin:-4px 0 14px">Grundlage: ${BASEL[prefs().base]} · ${eur(base)}${pl>0?` · verplant <span class="${pl>base?'bd':''}">${eur(pl)} (${base?PC(pl/base):'–'})</span>`:''}</p>`:''}
${budg.length||resv.length||spv.length?`<div class="rows">${budg.map(c=>{const b=bOf(c,r),v=cs[c.id]||0,q=b?v/b:(v?2:0),col=safeC(c.color);return`<button class="rb" data-act="catedit" data-id="${esc(c.id)}"><span class="nm"><span class="dot" style="--c:${col}"></span>${esc(c.name)}${c.bpct>0?`<span class="pct">${String(c.bpct).replace('.',',')} %</span>`:''}</span><span class="vl${q>1?' bd':''}">${eur(v)} <span style="color:var(--mut);font-weight:400">/ ${eur0(b)}</span></span>${budgetBar(q,col)}<span class="sub">${q>1?`<span class="bd">${eur(v-b)} über dem Budget (${PC(q)})</span>`:'Noch '+eur(b-v)+(isCur?' · '+eur((b-v)/left)+' pro Tag':'')}</span></button>`}).join('')}${resv.map(g=>{const rv=resOf(g,r),dp=Math.max(0,depIn(g,r)),q=rv?dp/rv:0,col=safeC(g.color);return`<button class="rb" data-act="gdep" data-id="${esc(g.id)}" data-amt="${Math.max(0,rv-dp)}"><span class="nm"><span class="dot" style="--c:${col};border-radius:3px"></span>${esc(g.name)}<span class="pct">Rücklage${g.rmode==='pct'?' '+String(g.rval).replace('.',',')+' %':''}</span></span><span class="vl">${eur(dp)} <span style="color:var(--mut);font-weight:400">/ ${eur0(rv)}</span></span><span class="bar" style="--c:${col}"><i style="width:${Math.min(100,q*100).toFixed(1)}%"></i></span><span class="sub">${q>=1?'Für diesen Monat zurückgelegt':'Noch '+eur(rv-dp)+' zurücklegen · tippen zum Einzahlen'}</span></button>`}).join('')}${spv.map(p=>{const rv=spRate(p,r),dp=Math.max(0,spDep(p,r)),q=rv?dp/rv:0;return`<button class="rb" data-akt="spdep" data-id="${esc(p.id)}"><span class="nm"><span class="dot" style="--c:var(--aktien);border-radius:3px"></span>${esc(p.wp||'Sparplan')}<span class="pct">Sparplan${p.modus==='pct'?' '+String(p.wert).replace('.',',')+' %':''}</span></span><span class="vl">${eur(dp)} <span style="color:var(--mut);font-weight:400">/ ${eur0(rv)}</span></span><span class="bar" style="--c:var(--aktien)"><i style="width:${Math.min(100,q*100).toFixed(1)}%"></i></span><span class="sub">${q>=1?'Für diesen Monat eingezahlt':'Noch '+eur(rv-dp)+' · Ausführung am '+(+p.tag||1)+'. · tippen zum Einzahlen'}</span></button>`}).join('')}</div>`:`<div class="empty">Noch keine Budgets. Tippe unter Einstellungen › Kategorien auf eine Kategorie und leg ein Monatslimit fest – als Betrag oder in % deines Einkommens.</div>`}
<h2>Sparziele <button class="btn sm ghost" data-act="tab" data-tab="goals">Alle</button></h2>
${goals.length?`<div class="hs">${goals.map(g=>{const gi=goalInfo(g);return`<button class="gmini" data-act="tab" data-tab="goals">${ring(gi.p,g.color,56)}<span><b>${esc(g.name)}</b><small>${eur0(gi.saved)} von ${eur0(g.target)} · ${PC(gi.p)}</small><small>${gi.rest<=0?'Erreicht':gi.perM!=null&&gi.ml>0?eur0(gi.perM)+' pro Monat nötig':'Noch '+eur0(gi.rest)}</small></span></button>`}).join('')}</div>`:`<div class="empty">Noch kein Sparziel. <button class="btn sm acc" data-act="gnew" style="margin-top:10px">Ziel anlegen</button></div>`}
${up.length?`<h2>Demnächst</h2><div class="rows">${up.map(x=>`<button class="rb" data-act="ruleedit" data-id="${esc(x.id)}"><span class="nm">${esc(x.tpl.n||catOf(x.tpl.c).name)}</span><span class="vl">${x.tpl.t==='in'?'+':x.tpl.t==='save'?'→ ':'−'}${eur(x.tpl.a)}</span><span class="sub">${x.next===today()?'Heute':fDay(x.next)} · ${{w:'wöchentlich',m:'monatlich',y:'jährlich'}[x.freq]}</span></button>`).join('')}</div>`:''}
<h2>Letzte Buchungen <button class="btn sm ghost" data-act="tab" data-tab="list">Alle</button></h2>
${last.length?txGroups(last):`<div class="empty">Noch keine Buchungen. Tippe auf <b>+</b>, um deine erste Ausgabe oder Einnahme einzutragen.</div>`}</div></div>`}
/* ---------- Startbildschirm: Gesamtvermögen + zwei Bereiche ---------- */
const AKT=window.BilanzAktien||null;
// Stand vor dem Datum e (exklusiv): Kontostände (wie accBal) und Geld in Sparzielen, in Cent
function wealthBefore(e){const ids=new Set(S.accs.map(a=>a.id));let k=0,sp=0;for(const a of S.accs)k+=a.start||0;
// Einzahlung ins Sparziel = Geld verlässt das Konto (Entnahme: negativer Betrag, fließt zurück) – so zählt jeder Euro genau einmal
for(const t of S.tx){if(t.d>=e)continue;if(t.t==='save'){if(!isSp(t.g))sp+=t.a;if(ids.has(t.acc))k-=t.a}else if(ids.has(t.acc)){if(t.t==='in')k+=t.a;else if(t.t==='out')k-=t.a}}return{k,sp}}
const depotAm=e=>{try{return AKT?Math.round(AKT.depotWertAm(e)||0):0}catch(x){return 0}};
function vStart(){
const r=range('m',0),s=sums(r),oRes=openRes(r),avail=s.bal-oRes,mo=pd(r.from).getMonth();
const w=wealthBefore(addD(today(),1)),dep=AKT?Math.round(AKT.depotWert()||0):0,tot=w.k+w.sp+dep;
const fae=AKT?AKT.faelligePruefungen()||0:0;
const T=pd(today()),vals=[],labels=[],full=[];
for(let i=11;i>=0;i--){const e=i===0?addD(today(),1):ds(new Date(T.getFullYear(),T.getMonth()-i+1,1));const x=wealthBefore(e);vals.push(x.k+x.sp+depotAm(e));const m=new Date(T.getFullYear(),T.getMonth()-i,1);labels.push(MON[m.getMonth()]);full.push(i===0?'Heute':'Ende '+MONL[m.getMonth()]+' '+m.getFullYear())}
CTX.wealth={vals,labels,full};
const demoBan=(S.tx.some(t=>t.demo)?`<div class="ban"><span>Das sind Beispieldaten, damit du alles ausprobieren kannst.</span><button class="btn sm" data-act="demo">Mit eigenen Daten starten</button></div>`:'')+(speicherBelegt()>SPEICHER_WARN?`<div class="ban"><span><b>Speicher fast voll</b> (${mb(speicherBelegt())} von etwa 5 MB). Mach jetzt ein Backup.</span><button class="btn sm" data-act="tab" data-tab="more">Details</button></div>`:'');
const arrow='<svg class="i" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
return`${demoBan}<div class="narrow" style="max-width:980px"><section class="hero"><div class="lab">Gesamtvermögen</div><div class="big${tot<0?' neg':''}${bigC(tot)}" data-n="${tot}">${eur(tot)}</div>
<div class="wparts"><div style="--k:var(--budget)"><span>Konten</span><b>${eur(w.k)}</b></div><div style="--k:var(--sav)"><span>Sparziele</span><b>${eur(w.sp)}</b></div><div style="--k:var(--aktien)"><span>Depot</span><b>${eur(dep)}</b></div></div></section>
<section class="card" style="margin-top:14px"><div class="chead"><b>Verlauf der letzten 12 Monate</b><span class="read" id="wRead"></span></div><div class="fig" id="wealth" style="min-height:190px"><svg role="img" aria-label="Gesamtvermögen über 12 Monate"></svg></div></section>
<div class="tiles">
<button class="tile" data-act="tab" data-tab="home" style="--t:var(--budget)"><span class="tl">Budget${arrow}</span><span class="tk">Noch verfügbar im ${MONL[mo]}</span><b class="${avail<0?'neg':''}" data-n="${avail}">${eur(avail)}</b><span class="ts">${oRes>0?eur(oRes)+' für Sparziele reserviert':'Einnahmen '+eur(s.i)+' · Ausgaben '+eur(s.o)}</span></button>
<button class="tile" data-act="tab" data-tab="aktien" style="--t:var(--aktien)"><span class="tl">Aktien${arrow}</span><span class="tk">Depotwert</span><b data-n="${dep}">${eur(dep)}</b><span class="ts">${fae?`<span class="hl">${fae} ${fae===1?'Prüfung':'Prüfungen'} fällig</span>`:'Keine Prüfung fällig'}</span></button>
</div><p class="disc">Aktien: regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`}
function afterStart(){const W=CTX.wealth;drawArea($('#wealth'),W.vals,W.labels,'var(--inc)',$('#wRead'),i=>W.full[i]+': '+eur(W.vals[i])+(i>0?' ('+(W.vals[i]-W.vals[i-1]>=0?'+':'−')+eur(Math.abs(W.vals[i]-W.vals[i-1]))+')':''))}
const CTX={};
const after={start(){afterStart()},home(){drawCum($('#cum'),CTX.cum)},stats(){afterStats()},goals(){afterGoals()},list(){bindList()},more(){setSync(sync);const c=$('#openLast');if(c)c.onchange=()=>{setUiPref('openLast',c.checked);toast(c.checked?'Die App öffnet künftig den zuletzt genutzten Bereich':'Die App startet wieder mit dem Startbildschirm')}}};

function listRange(){const k=ui.list.rng;if(k==='m0')return range('m',0);if(k==='m1')return range('m',-1);if(k==='3m')return{from:range('m',-2).from,to:range('m',0).to};if(k==='y0')return range('y',0);return{from:'0000-00-00',to:'9999-99-99'}}
function listItems(){const r=listRange(),L=ui.list,q=L.q.trim().toLowerCase();const[ck,cid]=L.cat?L.cat.split(':'):[];
return S.tx.filter(t=>inR(t,r)&&(L.type==='all'||t.t===L.type)&&(!ck||(ck==='g'?t.g===cid:t.c===cid))&&(!q||[t.n,t.t==='save'?goalOf(t.g).name:catOf(t.c).name,accOf(t.acc).name,eur(t.a),amtStr(t.a)].join(' ').toLowerCase().includes(q))).sort(byNew)}
function vList(){const L=ui.list;const o=(v,l,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
return`<div class="narrow"><div class="stack" style="gap:10px;position:sticky;top:-4px;background:var(--bg);padding:4px 0 8px;z-index:2">
<input id="lq" class="in" type="search" placeholder="Suchen: Notiz, Kategorie, Betrag" value="${esc(L.q)}" autocomplete="off" aria-label="Buchungen durchsuchen">
<div class="seg" role="group" aria-label="Art">${[['all','Alle'],['out','Ausgaben'],['in','Einnahmen'],['save','Sparen']].map(([k,l])=>`<button data-act="lt" data-k="${k}" aria-pressed="${L.type===k}" style="font-size:14px;padding:8px 2px">${l}</button>`).join('')}</div>
<div class="grid2"><select id="lr" class="in" aria-label="Zeitraum">${o('m0','Dieser Monat',L.rng)}${o('m1','Letzter Monat',L.rng)}${o('3m','Letzte 3 Monate',L.rng)}${o('y0','Dieses Jahr',L.rng)}${o('all','Alles',L.rng)}</select>
<select id="lc" class="in" aria-label="Kategorie">${o('','Alle Kategorien',L.cat)}<optgroup label="Ausgaben">${S.cats.filter(c=>c.type==='out').map(c=>o('c:'+c.id,c.name,L.cat)).join('')}</optgroup><optgroup label="Einnahmen">${S.cats.filter(c=>c.type==='in').map(c=>o('c:'+c.id,c.name,L.cat)).join('')}</optgroup>${S.goals.length?`<optgroup label="Sparziele">${S.goals.map(g=>o('g:'+g.id,g.name,L.cat)).join('')}</optgroup>`:''}</select></div></div><div id="lbody"></div></div>`}
function renderList(){const it=listItems(),L=ui.list;let i=0,o=0,s=0;for(const t of it){if(t.t==='in')i+=t.a;else if(t.t==='out')o+=t.a;else s+=t.a}
$('#lbody').innerHTML=`<div class="read" style="margin-top:4px">${it.length} ${it.length===1?'Buchung':'Buchungen'} · Ausgaben ${eur(o)} · Einnahmen ${eur(i)}${s?' · Gespart '+eur(s):''}</div>`+(it.length?txGroups(it.slice(0,L.n))+(it.length>L.n?`<div style="text-align:center;margin-top:16px"><button class="btn ghost" data-act="lmore">Weitere ${Math.min(150,it.length-L.n)} anzeigen</button></div>`:''):`<div class="empty" style="margin-top:14px">Keine Buchungen für diese Auswahl.</div>`)}
function bindList(){const q=$('#lq');q.oninput=()=>{ui.list.q=q.value;ui.list.n=120;renderList()};$('#lr').onchange=e=>{ui.list.rng=e.target.value;renderList()};$('#lc').onchange=e=>{ui.list.cat=e.target.value;renderList()};renderList()}

function periods(kind,off,n){const a=[];for(let i=n-1;i>=0;i--)a.push(range(kind,off-i));return a}
const plabel=r=>r.kind==='m'?MON[pd(r.from).getMonth()]:r.kind==='w'?'KW'+isoWeek(r.from):r.label;
function vStats(){
const st=ui.stat,r=range(st.kind,st.off),p=range(st.kind,st.off-1),s=sums(r),ps=sums(p),cs=catSums(r),pcs=catSums(p);
const list=catList(cs);if(st.cat&&!list.find(c=>c.id===st.cat))st.cat=null;const sel=list.find(c=>c.id===st.cat);
const vs='ggü. Vorperiode';const unit={w:'Woche',m:'Monat',y:'Jahr'}[st.kind];
CTX.stats={r,list,total:s.o,sel};
const T=today(),end=r.to>addD(T,1)?addD(T,1):r.to;const cnt=Array(7).fill(0),sumW=Array(7).fill(0);for(let d=r.from;d<end;d=addD(d,1))cnt[wd(d)]++;for(const t of S.tx)if(t.t==='out'&&inR(t,r))sumW[wd(t.d)]+=t.a;const avgW=sumW.map((v,i)=>cnt[i]?v/cnt[i]:0),mxW=Math.max(1,...avgW),topW=avgW.indexOf(Math.max(...avgW));
const top5=S.tx.filter(t=>t.t==='out'&&inR(t,r)).sort((a,b)=>b.a-a.a).slice(0,5);
const title=list.length?(sel?`${esc(sel.name)}: ${PC(sel.v/s.o)} deiner Ausgaben`:`${esc(list[0].name)} ist dein größter Posten`):'Noch keine Ausgaben';
return`<div class="cols"><div class="col"><div class="read" style="margin:-2px 0 10px">${esc(r.label)}</div><div class="seg" role="group" aria-label="Zeitraum">${['w','m','y'].map(k=>`<button data-act="skind" data-k="${k}" aria-pressed="${st.kind===k}">${{w:'Woche',m:'Monat',y:'Jahr'}[k]}</button>`).join('')}</div>
<div class="kpis four">${kpi('Einnahmen',s.i,ps.i,'in','var(--inc)',vs)}${kpi('Ausgaben',s.o,ps.o,'out','var(--acc)',vs)}${kpi('Gespart',s.s,ps.s,'save','var(--sav)',vs)}${kpi('Saldo',s.bal,ps.bal,'bal','var(--ink)',vs)}</div>
<h2>${title}</h2>
<div class="card dn"><div class="dfig" id="donut"><svg role="img" aria-label="Ausgaben nach Kategorie"></svg><div class="dc">${sel?`<span>${esc(sel.name)}</span><b>${eur(sel.v)}</b><span>${PC(sel.v/s.o)}</span>`:`<span>Ausgaben</span><b>${eur(s.o)}</b><span>${list.length} Kategorien</span>`}</div></div>
<div class="rows" style="gap:6px">${list.length?list.map(c=>{const pv=pcs[c.id]||0,ch=pv?(c.v-pv)/pv:null;return`<button class="rb" data-act="scat" data-id="${esc(c.id)}" aria-pressed="${st.cat===c.id}"><span class="nm"><span class="dot" style="--c:${safeC(c.color)}"></span>${esc(c.name)}</span><span class="vl">${eur(c.v)}</span><span class="bar" style="--c:${safeC(c.color)}"><i style="width:${(c.v/list[0].v*100).toFixed(1)}%"></i></span><span class="sub">${PC(c.v/s.o)}${ch==null?' · neu':` · <span class="${Math.abs(ch)<.005?'':ch>0?'bd':'gd'}">${ch>=0?'+':'−'}${PC(Math.abs(ch))}</span> ggü. Vorperiode`}${hasB(c)&&st.kind==='m'?` · <span class="${c.v>bOf(c,r)?'bd':''}">Budget ${eur0(bOf(c,r))}</span>`:''}</span></button>`}).join(''):'<div class="empty">Keine Ausgaben in diesem Zeitraum.</div>'}</div></div></div><div class="col">
<h2>${sel?esc(sel.name):'Ausgaben'} je ${unit} <small>Balken antippen</small></h2>
<div class="card"><div class="chead"><b id="trT"></b><span class="read" id="trRead"></span></div><div class="fig" id="trend" style="min-height:190px"><svg></svg></div></div>
<h2>${st.kind==='w'?'Ausgaben pro Tag':st.kind==='m'?'Einnahmen, Ausgaben, Sparen':'Monat für Monat'}</h2>
<div class="card"><div class="chead"><b id="flT"></b><span class="read" id="flRead"></span></div><div class="fig" id="flow" style="min-height:200px"><svg></svg></div>${st.kind==='w'?'':`<div class="leg"><span><i style="--c:var(--inc)"></i>Einnahmen</span><span><i style="--c:var(--acc)"></i>Ausgaben</span><span><i style="--c:var(--sav)"></i>Gespart</span></div>`}</div>
<h2>${s.o?WDL[topW]+' kostet am meisten':'Nach Wochentag'} <small>Ø pro Tag</small></h2>
<div class="rows" style="gap:10px">${WD.map((w,i)=>`<div class="rb" style="grid-template-columns:2.4em minmax(0,1fr) auto;align-items:center;padding:0;margin:0;width:100%"><span>${w}</span><span class="bar" style="grid-column:auto;--c:${i===topW?'var(--acc)':'var(--mut)'}"><i style="width:${(avgW[i]/mxW*100).toFixed(1)}%"></i></span><span class="vl">${eur(avgW[i])}</span></div>`).join('')}</div>
<h2>Größte Ausgaben</h2>${top5.length?top5.map(txRow).join(''):'<div class="empty">Keine Ausgaben in diesem Zeitraum.</div>'}
<div class="btns" style="margin-top:24px"><button class="btn acc grow" data-act="pdfcur">${unit==='Woche'?'Wochen':unit==='Monat'?'Monats':'Jahres'}bericht als PDF</button><button class="btn ghost" data-act="csvcur">CSV</button></div></div></div>`}
function afterStats(){const{r,list,total,sel}=CTX.stats,st=ui.stat;drawDonut($('#donut'),list,total);
const per=periods(st.kind,st.off,st.kind==='y'?5:6);const col=sel?safeC(sel.color):'var(--acc)';
const tg=per.map(pr=>{let v=0;for(const t of S.tx)if(t.t==='out'&&inR(t,pr)&&(!sel||t.c===sel.id))v+=t.a;return{label:plabel(pr),full:pr.label,vals:[{v,color:col}]}});
const avg=tg.reduce((a,g)=>a+g.vals[0].v,0)/tg.length;$('#trT').textContent='Ø '+eur(avg)+' pro '+{w:'Woche',m:'Monat',y:'Jahr'}[st.kind];
drawBars($('#trend'),tg,'trend',$('#trRead'),g=>g.full+': '+eur(g.vals[0].v));
let fg;if(st.kind==='w'){fg=[];for(let d=r.from;d<r.to;d=addD(d,1)){let v=0;for(const t of S.tx)if(t.t==='out'&&t.d===d)v+=t.a;fg.push({label:WD[wd(d)],full:fDay(d),vals:[{v,color:'var(--acc)'}]})}$('#flT').textContent='Montag bis Sonntag'}
else{const ps=st.kind==='m'?periods('m',st.off,6):Array.from({length:12},(_,i)=>{const s0=ds(new Date(+r.from.slice(0,4),i,1));return{from:s0,to:ds(new Date(+r.from.slice(0,4),i+1,1)),label:MONL[i]+' '+r.from.slice(0,4),kind:'m'}});
fg=ps.map(pr=>{const x=sums(pr);return{label:MON[pd(pr.from).getMonth()],full:pr.label,s:x,vals:[{v:x.i,color:'var(--inc)'},{v:x.o,color:'var(--acc)'},{v:Math.max(0,x.s),color:'var(--sav)'}]}});$('#flT').textContent=st.kind==='m'?'Letzte 6 Monate':'Januar bis Dezember';
if(st.kind==='y'&&ui.sel.flow==null&&r.off===0)ui.sel.flow=pd(today()).getMonth()}
drawBars($('#flow'),fg,'flow',$('#flRead'),g=>g.s?g.full+': +'+eur0(g.s.i)+' / −'+eur0(g.s.o)+' / → '+eur0(g.s.s):g.full+': '+eur(g.vals[0].v))}

function vGoals(){
const T=pd(today());let total=0;for(const t of S.tx)if(t.t==='save'&&!isSp(t.g))total+=t.a;
const waiting=S.wish.filter(w=>w.status==='wait').sort((a,b)=>a.added.localeCompare(b.added)),skipped=S.wish.filter(w=>w.status==='skip');
return`<section class="hero"><div class="lab">Insgesamt zurückgelegt</div><div class="big${bigC(total)}" style="color:var(--sav)" data-n="${total}">${eur(total)}</div></section>
<section class="card"><div class="chead"><b>Gespart über 12 Monate</b><span class="read" id="savRead"></span></div><div class="fig" id="sav" style="min-height:180px"><svg role="img" aria-label="Gesparter Betrag über die Zeit"></svg></div></section>
<h2>Deine Ziele <button class="btn sm acc" data-act="gnew">Neues Ziel</button></h2>
<div class="ggrid">${S.goals.length?S.goals.map(g=>{const gi=goalInfo(g);const li=[];
if(gi.rest<=0)li.push('Ziel erreicht – stark!');else{li.push('Noch '+eur(gi.rest));if(gi.perM!=null)li.push(gi.ml>0?eur(gi.perM)+' pro Monat bis '+fMon(g.deadline):'Deadline ist erreicht');li.push(gi.eta?'Bei deinem Tempo ('+eur0(gi.pace)+'/Monat) erreicht im '+gi.eta:'In den letzten 3 Monaten nichts eingezahlt')}
const tag=gi.ok==null?'':gi.ok?'<span class="tag gd">Im Plan</span>':'<span class="tag bd">Hinter dem Plan</span>';
return`<div class="gcard"><div class="gring">${ring(gi.p,g.color,96)}<span>${Math.round(gi.p*100)}%</span></div><div>${tag}<h3>${esc(g.name)}</h3><div class="amtl">${eur(gi.saved)} von ${eur(g.target)}</div><ul>${li.map(x=>`<li>${esc(x)}</li>`).join('')}${g.deadline?`<li>Deadline: ${fDE(g.deadline)}</li>`:''}${resOf(g,range('m',0))?`<li>Rücklage im Budget: ${eur(resOf(g,range('m',0)))} pro Monat${g.rmode==='pct'?' ('+String(g.rval).replace('.',',')+' % vom Einkommen)':''}</li>`:''}</ul>
<div class="btns"><button class="btn sm acc" data-act="gdep" data-id="${esc(g.id)}">Einzahlen</button><button class="btn sm ghost" data-act="gwd" data-id="${esc(g.id)}">Entnehmen</button><button class="btn sm ghost" data-act="gedit" data-id="${esc(g.id)}">Bearbeiten</button></div></div></div>`}).join(''):`<div class="empty">Lege ein Ziel an, z. B. eine Reise oder einen Notgroschen. Die App rechnet aus, wie viel du pro Monat brauchst.</div>`}</div>
<h2>Wunschliste <small>${WAIT} Tage Bedenkzeit</small></h2>
<form id="wform" class="grid2" style="grid-template-columns:minmax(0,1fr) 7.5em auto"><input id="wn" class="in" placeholder="Was willst du kaufen?" maxlength="60" aria-label="Wunsch"><input id="wp" class="in" inputmode="decimal" placeholder="Preis" aria-label="Preis in Euro"><button class="btn" type="submit">Merken</button></form>
<div>${waiting.length?waiting.map(w=>{const left=WAIT-dBetween(w.added,today());return`<div class="wish"><span><b>${esc(w.name)}</b><br><small style="color:var(--mut)">${left>0?'Bedenkzeit: noch '+left+(left===1?' Tag':' Tage'):'Bedenkzeit vorbei – willst du es immer noch?'}</small></span><span class="vl">${eur(w.price)}</span><div class="btns"><button class="btn sm ${left>0?'ghost':''}" data-act="wbuy" data-id="${esc(w.id)}">Gekauft</button><button class="btn sm ghost" data-act="wskip" data-id="${esc(w.id)}">Verzichtet</button><button class="btn sm ghost" data-act="wdel" data-id="${esc(w.id)}" aria-label="Entfernen">Entfernen</button></div></div>`}).join(''):'<div class="empty" style="margin-top:12px">Schreib Spontankäufe erst hier auf. Nach '+WAIT+' Tagen entscheidest du, ob du sie wirklich willst.</div>'}</div>
${skipped.length?`<p class="read" style="margin-top:12px">Durch Verzicht nicht ausgegeben: <b style="color:var(--ink)">${eur(skipped.reduce((a,w)=>a+w.price,0))}</b> (${skipped.length} ${skipped.length===1?'Wunsch':'Wünsche'})</p>`:''}`}
function afterGoals(){const T=pd(today());const vals=[],labels=[],full=[];for(let i=11;i>=0;i--){const e=ds(new Date(T.getFullYear(),T.getMonth()-i+1,1));let v=0;for(const t of S.tx)if(t.t==='save'&&!isSp(t.g)&&t.d<e)v+=t.a;vals.push(Math.max(0,v));const m=new Date(T.getFullYear(),T.getMonth()-i,1);labels.push(MON[m.getMonth()]);full.push(MONL[m.getMonth()]+' '+m.getFullYear())}
drawArea($('#sav'),vals,labels,'var(--sav)',$('#savRead'),i=>'Ende '+full[i]+': '+eur(vals[i])+(i>0?' ('+(vals[i]-vals[i-1]>=0?'+':'−')+eur(Math.abs(vals[i]-vals[i-1]))+')':''));
$('#wform').onsubmit=e=>{e.preventDefault();const n=$('#wn').value.trim(),p=parseAmt($('#wp').value);if(!n){$('#wn').focus();return}if(!(p>0)){$('#wp').classList.add('err');setTimeout(()=>$('#wp')&&$('#wp').classList.remove('err'),400);$('#wp').focus();return}S.wish.push({id:uid(),name:n,price:p,added:today(),status:'wait'});commit(['meta']);toast('Auf die Wunschliste gesetzt')}}

const chev='<svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
function vMore(){const hasDemo=S.tx.some(t=>t.demo)||S.goals.some(g=>g.demo)||S.rules.some(r=>r.demo)||S.wish.some(w=>w.demo);
const catRow=c=>`<button class="lnk" data-act="catedit" data-id="${esc(c.id)}"><span class="nm"><span class="dot" style="--c:${safeC(c.color)}"></span><b>${esc(c.name)}</b></span><small>${c.type==='out'?(c.bpct>0?'Budget '+String(c.bpct).replace('.',',')+' % vom Einkommen · aktuell '+eur(bOf(c,range('m',0))):c.budget?'Budget '+eur(c.budget)+' / Monat':'Kein Budget'):'Einnahme'}</small>${chev}</button>`;
return`<div class="narrow"><div class="card syncc"><span class="sdot" id="syncDot"></span><b id="syncTxt"></b><small id="syncSub"></small></div>
<h2>Export &amp; Backup</h2>
<button class="lnk" data-act="tab" data-tab="sync"><b>Geräte &amp; Sync</b><small>Gleiche Daten auf Handy, Tablet und PC – verschlüsselt, ohne Server</small>${chev}</button>
<button class="lnk" data-act="rep"><b>PDF-Bericht</b><small>Woche, Monat oder Jahr – mit Diagrammen und allen Buchungen</small>${chev}</button>
<button class="lnk" data-act="csvall"><b>CSV-Export</b><small>Alle Buchungen für Excel oder Google Sheets</small>${chev}</button>
<button class="lnk" data-act="json"><b>Backup speichern</b><small>Budget und Aktien als JSON-Datei (unverschlüsselt) · ${S.lastBackup?'zuletzt am '+fDE(S.lastBackup):'noch nie gemacht'}</small>${chev}</button>
<button class="lnk" data-act="imp"><b>Backup wiederherstellen</b><small>JSON-Datei laden – ersetzt die aktuellen Daten (alte Budget-Backups behalten deine Aktien)</small>${chev}</button>
<h2>Budget-Grundlage</h2>
<button class="lnk" data-act="basesheet"><b>${BASEL[prefs().base].replace(/^./,m=>m.toUpperCase())}: ${eur(incBase(range('m',0)))}</b><small>Davon werden %-Budgets und %-Rücklagen berechnet${(()=>{const R0=range('m',0),b=incBase(R0),p=planned(R0);return p?' · verplant: '+eur(p)+(b?' ('+PC(p/b)+')':''):''})()}</small>${chev}</button>
<h2>Ausgaben-Kategorien <button class="btn sm ghost" data-act="catnew" data-k="out">Neu</button></h2>${S.cats.filter(c=>c.type==='out').map(catRow).join('')}
<h2>Einnahme-Kategorien <button class="btn sm ghost" data-act="catnew" data-k="in">Neu</button></h2>${S.cats.filter(c=>c.type==='in').map(catRow).join('')}
<h2>Konten <button class="btn sm ghost" data-act="accnew">Neu</button></h2>${S.accs.map(a=>`<button class="lnk" data-act="accedit" data-id="${esc(a.id)}"><b>${esc(a.name)}</b><small>Kontostand ${eur(accBal(a))}</small>${chev}</button>`).join('')}
<h2>Wiederkehrende Buchungen</h2>${S.rules.length?S.rules.map(r=>`<button class="lnk" data-act="ruleedit" data-id="${esc(r.id)}"><b>${esc(r.tpl.n||(r.tpl.t==='save'?goalOf(r.tpl.g).name:catOf(r.tpl.c).name))} · ${r.tpl.t==='in'?'+':r.tpl.t==='save'?'→ ':'−'}${eur(r.tpl.a)}</b><small>${r.on?{w:'Wöchentlich',m:'Monatlich',y:'Jährlich'}[r.freq]+' · nächste am '+fDE(r.next):'Pausiert'}</small>${chev}</button>`).join(''):'<div class="empty">Keine. Beim Eintragen kannst du „Wiederholen“ wählen, z. B. für Taschengeld oder Abos.</div>'}
<h2>Start der App</h2><label class="ck"><input id="openLast" type="checkbox"${uiPref().openLast?' checked':''}> Zuletzt genutzten Bereich direkt öffnen</label><p class="read" style="margin:0">Statt des Startbildschirms öffnet die App gleich das Budget oder die Aktien – je nachdem, was du zuletzt benutzt hast. Gilt nur auf diesem Gerät.</p>
<h2>Daten</h2>${(()=>{const n=speicherBelegt(),q=Math.min(1,n/5e6);let a=0,t=0;try{a=(localStorage.getItem(LSA)||'').length*2;t=S.aktien.reduce((x,y)=>x+(Array.isArray(y.tk)?y.tk.length:0),0)}catch(e){}return`<div class="card" style="margin-bottom:12px"><div class="chead"><b>Speicher auf diesem Gerät</b><b class="${n>SPEICHER_WARN?'bd':''}">${mb(n)} von etwa 5 MB</b></div><span class="bar${n>SPEICHER_WARN?' over':q>.6?' warn':''}"><i style="width:${(q*100).toFixed(1)}%"></i></span><p class="read" style="margin:6px 0 0">Davon Aktien ${mb(a)} (${S.aktien.length} Aktien, ${t} Tageskurse – pro Aktie höchstens 300). ${n>SPEICHER_WARN?'<b>Fast voll:</b> Mach jetzt ein Backup. Für mehr Platz müsste die App auf IndexedDB umgestellt werden – das ist eine Programmänderung, frag dafür in Claude Code nach.':'Genug Platz für etwa '+Math.max(0,Math.floor((5e6-n)/3e4))+' weitere Aktien.'}</p></div>`})()}<div class="btns">${hasDemo?'<button class="btn ghost" data-act="demo">Beispieldaten entfernen</button>':''}<button class="btn danger" data-act="wipe">Alles löschen</button></div>
<p class="fine">Bilanz · Budget-Beträge in Euro · Woche beginnt am Montag. Deine Daten liegen nur auf diesem Gerät. Die App baut keine Verbindung ins Internet auf – das Backup ist deine einzige Sicherheitskopie.</p></div>`}

/* ---------- Sync zwischen Geräten: verschlüsselte Datei, kein Server ---------- */
const COLLS=['cats','accs','goals','rules','wish','tx',...ACOLLS],PWK='finanzen-sync-pw',SMK='finanzen-sync-meta';
let snap=new Map(),sessPw='';
const ej=e=>{const{u,...r}=e;return JSON.stringify(r)};
function rebuildSnap(){snap=new Map();for(const k of COLLS)for(const e of S[k])snap.set(k+':'+e.id,ej(e))}
function stamp(){const now=Date.now(),seen=new Set();if(!S.del||typeof S.del!=='object')S.del={};for(const k of COLLS)for(const e of S[k]){const key=k+':'+e.id,j=ej(e);seen.add(key);if(snap.get(key)!==j){e.u=now;snap.set(key,j)}}for(const key of [...snap.keys()])if(!seen.has(key)){S.del[key]=now;snap.delete(key)}}
function mergeIn(R){R=norm(R);const before=new Map();for(const k of COLLS)for(const e of S[k])before.set(k+':'+e.id,ej(e));
const del={...(S.del||{})};for(const[k,t]of Object.entries(R.del||{}))if(!(del[k]>=t))del[k]=t;
for(const k of COLLS){const map=new Map(S[k].map(e=>[e.id,e]));for(const e of R[k]){const l=map.get(e.id);if(!l||(e.u||0)>(l.u||0))map.set(e.id,e)}S[k]=[...map.values()].filter(e=>{const t=del[k+':'+e.id];return!(t&&t>=(e.u||0))})}
S.del=del;let add=0,upd=0;const now=new Set();for(const k of COLLS)for(const e of S[k]){const key=k+':'+e.id;now.add(key);if(!before.has(key))add++;else if(ej(e)!==before.get(key))upd++}
let rem=0;for(const key of before.keys())if(!now.has(key))rem++;
if(R.prefs&&(R.prefs.u||0)>((S.prefs||{}).u||0))S.prefs=R.prefs;if(R.aprefs&&(R.aprefs.u||0)>((S.aprefs||{}).u||0))S.aprefs=R.aprefs;if(R.lastBackup&&(!S.lastBackup||R.lastBackup>S.lastBackup))S.lastBackup=R.lastBackup;S.demo=!!(S.demo&&R.demo);
rebuildSnap();pristine=false;persist();return{add,upd,rem}}
const getPw=()=>{try{return localStorage.getItem(PWK)||''}catch(e){return''}};
const setPw=v=>{try{v?localStorage.setItem(PWK,v):localStorage.removeItem(PWK)}catch(e){}};
const getMeta=()=>{try{return JSON.parse(localStorage.getItem(SMK)||'{}')}catch(e){return{}}};
const setMeta=k=>{const m=getMeta();m[k]=Date.now();try{localStorage.setItem(SMK,JSON.stringify(m))}catch(e){}};
const b64=buf=>{const a=new Uint8Array(buf);let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function deriveKey(pw,salt,iter){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function encryptState(pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),iter=600000;const key=await deriveKey(pw,salt,iter);
const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(S)));return JSON.stringify({app:'finanzen-tracker-sync',v:1,kdf:'PBKDF2-SHA256',iter,salt:b64(salt),iv:b64(iv),data:b64(data)})}
async function decryptFile(o,pw){const key=await deriveKey(pw,unb64(o.salt),Math.min(5e6,Math.max(1e5,+o.iter||600000)));const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},key,unb64(o.data));return JSON.parse(new TextDecoder().decode(buf))}
const cryptoOk=()=>!!(window.crypto&&crypto.subtle);
function openPw(mode,cb){const ask=mode==='ask';
openSheet(ask?'Sync-Passwort eingeben':'Sync-Passwort festlegen',`<div class="stack"><p class="read" style="margin:0">${ask?'Das Passwort, mit dem die Sync-Datei erstellt wurde.':'Mindestens 8 Zeichen, am besten ein Satz oder vier zufällige Wörter. Nimm auf allen Geräten dasselbe Passwort.'}</p>
<input id="pw1" class="in" type="password" autocomplete="${ask?'current-password':'new-password'}" placeholder="Passwort" aria-label="Passwort">
${ask?'':'<input id="pw2" class="in" type="password" autocomplete="new-password" placeholder="Passwort wiederholen" aria-label="Passwort wiederholen">'}
<label class="ck"><input id="pwr" type="checkbox" checked> Auf diesem Gerät merken</label>
<button class="btn acc" id="pwok">${ask?'Entsperren':'Speichern'}</button></div>`,root=>{const p1=$('#pw1',root);setTimeout(()=>{try{p1.focus()}catch(e){}},250);
p1.onkeydown=e=>{if(e.key==='Enter')$('#pwok',root).click()};
$('#pwok',root).onclick=()=>{const v=p1.value;if(!ask){if(v.length<8){bad(p1);return toast('Mindestens 8 Zeichen')}if($('#pw2',root).value!==v){bad($('#pw2',root));return toast('Die Passwörter stimmen nicht überein')}}else if(!v)return bad(p1);
const rem=$('#pwr',root).checked;closeSheet();cb(v,rem)}})}
async function syncOut(){if(!cryptoOk())return toast('Sync braucht eine sichere Verbindung (https)');
if(pristine)return toast('Trag zuerst eigene Daten ein oder entferne die Beispieldaten');
const pw=getPw()||sessPw;if(!pw)return openPw('set',(v,rem)=>{sessPw=v;if(rem)setPw(v);syncOut()});
toast('Verschlüssele …',null,null,8000);let txt;try{txt=await encryptState(pw)}catch(e){return toast('Verschlüsseln fehlgeschlagen')}
openSheet('Sync-Datei ist bereit',`<div class="stack"><p style="margin:0">Speichere die Datei dort, wo dein anderes Gerät sie findet: im Cloud-Ordner (Google Drive, iCloud, OneDrive), auf einem USB-Stick oder schick sie dir selbst.</p><p class="read" style="margin:0">Ersetze dabei die alte Sync-Datei, damit du nicht durcheinanderkommst.</p><button class="btn acc" id="sgo">Sync-Datei speichern</button></div>`,root=>{
$('#sgo',root).onclick=async()=>{if(await saveFile('Bilanz-Sync.ftsync',txt)){setMeta('out');closeSheet();if(ui.tab==='sync')render()}}})}
function syncIn(){if(!cryptoOk())return toast('Sync braucht eine sichere Verbindung (https)');const f=$('#syncFile');f.value='';f.click()}
async function readSyncFile(file){let o;try{o=JSON.parse(await file.text())}catch(e){return toast('Diese Datei kann die App nicht lesen')}
if(o&&Array.isArray(o.tx)&&Array.isArray(o.cats))return confirmBox('Backup zusammenführen?','Das ist ein unverschlüsseltes Backup. Seine Einträge werden mit deinen Daten zusammengeführt, nichts wird überschrieben.','Zusammenführen',()=>applyRemote(o));
if(!o||o.app!=='finanzen-tracker-sync'||!o.data)return toast('Das ist keine Sync-Datei dieser App');
const tryPw=async(pw,rem)=>{toast('Entschlüssele …',null,null,8000);try{const R=await decryptFile(o,pw);sessPw=pw;if(rem)setPw(pw);applyRemote(R)}catch(e){toast('Falsches Passwort');openPw('ask',tryPw)}};
const pw=getPw()||sessPw;if(pw){try{toast('Entschlüssele …',null,null,8000);const R=await decryptFile(o,pw);applyRemote(R);return}catch(e){}}openPw('ask',tryPw)}
function applyRemote(R){let res;if(pristine){S=norm(R);rebuildSnap();pristine=false;persist();res={add:COLLS.reduce((a,k)=>a+S[k].length,0),upd:0,rem:0}}else res=mergeIn(R);
setMeta('in');runRules();render();$('#toast').classList.remove('show');
const n=x=>x===1?'1 Eintrag':x+' Einträge';
openSheet('Zusammengeführt',`<div class="stack"><p style="margin:0;font-size:18px">${res.add+res.upd+res.rem?`${n(res.add)} neu, ${n(res.upd)} aktualisiert, ${n(res.rem)} entfernt.`:'Alles war schon auf dem neuesten Stand.'}</p><p class="read" style="margin:0">Damit auch das andere Gerät diesen Stand hat, erstelle jetzt hier eine neue Sync-Datei und lies sie dort ein.</p><div class="btns"><button class="btn acc grow" id="sback">Sync-Datei erstellen</button><button class="btn ghost grow" id="sdone">Fertig</button></div></div>`,root=>{$('#sdone',root).onclick=closeSheet;$('#sback',root).onclick=()=>{closeSheet();syncOut()}})}
function vSync(){const hasPw=!!getPw(),m=getMeta();const t=x=>{if(!x)return'noch nie';const d=new Date(x);return fDE(ds(d))+', '+pad(d.getHours())+':'+pad(d.getMinutes())+' Uhr'};
return`<div class="narrow"><section class="hero"><div class="lab">Geräte verbinden</div><p class="lead">Deine Daten auf Handy, Tablet und PC – ohne Konto und ohne Server.</p></section>
<ol class="steps"><li><b>Sync-Datei erstellen.</b> Sie wird mit deinem Passwort verschlüsselt.</li><li><b>Datei aufs andere Gerät bringen:</b> über deinen Cloud-Ordner, per USB oder indem du sie dir selbst schickst.</li><li><b>Dort „Sync-Datei einlesen“.</b> Beide Stände werden zusammengeführt, nichts geht verloren.</li></ol>
<div class="btns" style="margin-top:18px"><button class="btn acc grow" data-act="syncout">Sync-Datei erstellen</button><button class="btn grow" data-act="syncin">Sync-Datei einlesen</button></div>
<p class="read">Zuletzt erstellt: ${t(m.out)} · zuletzt eingelesen: ${t(m.in)}</p>
<h2>Sync-Passwort</h2>
<button class="lnk" data-act="syncpw"><b>${hasPw?'Passwort ändern':'Passwort festlegen'}</b><small>${hasPw?'Auf diesem Gerät gespeichert':'Auf diesem Gerät noch keins gespeichert'} · überall dasselbe verwenden</small>${chev}</button>
${hasPw?`<button class="lnk" data-act="syncforget"><b>Passwort auf diesem Gerät vergessen</b><small>Beim nächsten Sync wirst du wieder gefragt</small>${chev}</button>`:''}
<h2>Wie sicher ist das?</h2>
<ul class="facts"><li>Die Sync-Datei ist mit AES-256 verschlüsselt. Ohne dein Passwort ist sie nur Zeichensalat, auch für Google, Apple oder Microsoft.</li><li>Die App selbst schickt nichts ins Internet. Du bestimmst, wo die Datei liegt.</li><li>Wichtig ist ein langes Passwort. Wer Datei und Passwort hat, kann deine Daten lesen.</li><li>Passwort vergessen? Einfach ein neues festlegen und auf allen Geräten verwenden. Die Daten auf den Geräten bleiben erhalten.</li></ul>
<p class="fine">Tipp: Synchronisiere in beide Richtungen. Nach dem Einlesen auf Gerät B dort eine neue Datei erstellen und auf Gerät A einlesen.</p></div>`}

/* ---------- Animationen ---------- */
let animNext=true,animT=null;
const reduced=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(root){const els=[...root.querySelectorAll('[data-n]')];if(!els.length||reduced())return;const t0=performance.now(),D=850;
const step=t=>{const p=Math.min(1,(t-t0)/D),e=1-Math.pow(1-p,3);for(const el of els)if(el.isConnected)el.textContent=eur(Math.round(+el.dataset.n*e));if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
function animate(m){m.classList.remove('anim');void m.offsetWidth;[...m.children].forEach((c,i)=>c.style.setProperty('--i',Math.min(i,8)));m.querySelectorAll('.col').forEach(col=>[...col.children].forEach((c,i)=>c.style.setProperty('--i',Math.min(i,8))));
m.classList.add('anim');clearTimeout(animT);animT=setTimeout(()=>m.classList.remove('anim'),1600);countUp(m)}
const openNav=v=>{const n=$('#nav');n.classList.toggle('open',v);$('#navscrim').classList.toggle('open',v);$('.menu').setAttribute('aria-expanded',v);if(v)n.querySelector('[aria-current]')?.focus?.()};

/* ---------- shell ---------- */
const TITLES={start:'Bilanz',home:'Übersicht',list:'Verlauf',goals:'Ziele',stats:'Statistik',sync:'Geräte & Sync',more:'Einstellungen'};
const HASH={start:'start',home:'uebersicht',list:'verlauf',goals:'ziele',stats:'statistik',sync:'sync',more:'einstellungen'};
const VIEWS={start:vStart,home:vHome,list:vList,goals:vGoals,stats:vStats,sync:vSync,more:vMore};
// Bereich je Ansicht: start, budget, aktien – „alle“ (Sync, Einstellungen) behalten den aktuellen Bereich
const AREA={start:'start',home:'budget',list:'budget',goals:'budget',stats:'budget',sync:'alle',more:'alle'};
if(AKT&&AKT.TABS)for(const k of Object.keys(AKT.TABS)){const t=AKT.TABS[k];TITLES[k]=t.title;HASH[k]=t.hash;VIEWS[k]=()=>t.view();AREA[k]='aktien';if(t.after)after[k]=()=>t.after()}
const AREA_HOME={budget:'home',aktien:'aktien'};
let lastTab=null;
function setArea(){const a=AREA[ui.tab];if(a==='budget'||a==='aktien'){ui.area=a;if(uiPref().last!==a)setUiPref('last',a)}else if(a==='start')ui.area='start';
document.body.dataset.bereich=ui.area;document.querySelectorAll('#nav [data-act="area"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===ui.area))}
function render(){obs.forEach(o=>o.disconnect());obs=[];const m=$('#main'),same=lastTab===ui.tab,top=m.scrollTop;
setArea();$('#ttl').textContent=TITLES[ui.tab];
const per=(lab,k,off)=>`<button class="ib" data-act="per" data-k="${k}" data-d="-1" aria-label="Vorheriger Zeitraum"><svg class="i" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><span>${esc(lab)}</span><button class="ib" data-act="per" data-k="${k}" data-d="1" aria-label="Nächster Zeitraum"${off>=0?' disabled':''}><svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`;
$('#per').innerHTML=ui.tab==='home'?per(range('m',ui.homeOff).short,'home',ui.homeOff):ui.tab==='stats'?per(range(ui.stat.kind,ui.stat.off).short,'stat',ui.stat.off):'';
document.querySelectorAll('#nav [data-tab]').forEach(b=>{if(b.dataset.tab===ui.tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
m.innerHTML=VIEWS[ui.tab]();if(animNext)animate(m);animNext=false;after[ui.tab]&&after[ui.tab]();m.scrollTop=same?top:0;lastTab=ui.tab}
let firstRoute=true,openNewTx=false;
function route(silent){const h=location.hash.slice(1),h0=h.split('/')[0];let par='';try{par=decodeURIComponent(h.slice(h0.length+1))}catch(e){par=''}
let t=Object.keys(HASH).find(k=>HASH[k]===h0)||(h==='mehr'?'more':null);if(par!==(ui.param||''))animNext=true;ui.param=par;
if(h==='neu'){t='home';openNewTx=true;try{history.replaceState(null,'','#uebersicht')}catch(e){}}
if(!t){t='start';if(firstRoute&&!h){const p=uiPref();if(p.openLast&&AREA_HOME[p.last])t=AREA_HOME[p.last]}}
firstRoute=false;openNav(false);if(t!==ui.tab)animNext=true;ui.tab=t;if(!silent)render();
if(openNewTx){openNewTx=false;setTimeout(()=>openTx({}),silent?350:50)}}
window.addEventListener('hashchange',()=>route());
function setTab(t){if(ui.tab===t&&location.hash.slice(1)===HASH[t]){$('#main').scrollTo({top:0,behavior:'smooth'});return}if(location.hash.slice(1)!==HASH[t])location.hash=HASH[t];else{ui.tab=t;render()}}

let toastT=null;
function toast(msg,label,fn,ms){const el=$('#toast');$('#toastT').textContent=msg;const b=$('#toastB');b.textContent=label||'';b.onclick=()=>{el.classList.remove('show');fn&&fn()};el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),ms||(label?6000:2600))}
function openSheet(title,html,mount){$('#shT').textContent=title;$('#shB').innerHTML=html;const s=$('#sheet');s.inert=false;s.scrollTop=0;s.classList.add('open');$('#scrim').classList.add('open');mount&&mount($('#shB'))}
function closeSheet(){const s=$('#sheet');s.classList.remove('open');$('#scrim').classList.remove('open');s.inert=true}
$('#scrim').onclick=closeSheet;$('#shX').onclick=closeSheet;document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSheet();openNav(false)}else if((e.key==='n'||e.key==='N')&&ui.area!=='aktien'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')&&!$('#sheet').classList.contains('open')){e.preventDefault();openTx(ui.tab==='goals'&&S.goals.length?{t:'save'}:{})}});
$('#navscrim').onclick=()=>openNav(false);
/* ---------- Wischgesten (nur Touch): Fenster nach unten zuwischen, Menü vom linken Rand aufziehen ---------- */
(()=>{const sh=$('#sheet');let y0=null,dy=0,t0=0;
sh.addEventListener('touchstart',e=>{if(e.touches.length!==1||!sh.classList.contains('open'))return;const t=e.target;if(t.closest&&t.closest('input,textarea,select,.sl'))return;if(!(t.closest&&t.closest('.grab,.sh'))&&sh.scrollTop>0)return;y0=e.touches[0].clientY;dy=0;t0=Date.now()},{passive:true});
sh.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);if(dy>4){sh.style.transition='none';sh.style.transform='translateY('+dy+'px)'}},{passive:true});
const end=()=>{if(y0==null)return;const v=dy/Math.max(1,Date.now()-t0);sh.style.transition='';sh.style.transform='';if(dy>110||(dy>40&&v>0.6))closeSheet();y0=null;dy=0};
sh.addEventListener('touchend',end);sh.addEventListener('touchcancel',end);
let sx=null,sy=null,mode=null;
document.addEventListener('touchstart',e=>{sx=null;if(innerWidth>=900||e.touches.length!==1||sh.classList.contains('open'))return;const t=e.touches[0],offen=$('#nav').classList.contains('open');if(!offen&&t.clientX>24)return;sx=t.clientX;sy=t.clientY;mode=offen?'zu':'auf'},{passive:true});
document.addEventListener('touchend',e=>{if(sx==null)return;const t=e.changedTouches[0],dx=t.clientX-sx;if(Math.abs(t.clientY-sy)<70){if(mode==='auf'&&dx>60)openNav(true);else if(mode==='zu'&&dx<-60)openNav(false)}sx=null},{passive:true})})();
function confirmBox(title,text,label,cb){openSheet(title,`<p style="margin:0 0 18px">${esc(text)}</p><div class="btns"><button class="btn danger grow" id="cOk">${esc(label)}</button><button class="btn ghost grow" id="cNo">Abbrechen</button></div>`,()=>{$('#cNo').onclick=closeSheet;$('#cOk').onclick=()=>{closeSheet();cb()}})}
const segBind=(root,sel,fn)=>root.querySelectorAll(sel+' button').forEach(b=>b.onclick=()=>{root.querySelectorAll(sel+' button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset.v)});
const swatches=(cur)=>`<div class="sw" id="sw">${COLORS.map(c=>`<button type="button" data-v="${c}" style="--c:${c}" aria-label="Farbe ${c}" aria-pressed="${c===cur}"></button>`).join('')}</div>`;
const bad=el=>{el.classList.add('err');el.focus();setTimeout(()=>el.classList.remove('err'),400)};

function openTx(pre,opt){pre=pre||{};opt=opt||{};const ed=pre.id?S.tx.find(t=>t.id===pre.id):null;
const f={t:'out',d:today(),c:null,acc:(S.accs[0]||{}).id,g:(S.goals[0]||{}).id||null,n:'',dir:1,...(ed||pre)};f.dir=ed?(ed.a<0?-1:1):(pre.dir||1);
const a0=ed?Math.abs(ed.a):typeof pre.a==='number'?pre.a:0;
const firstCat=t=>(S.cats.find(c=>c.type===t)||{}).id;if(!f.c||catOf(f.c).type!==f.t)f.c=f.t==='save'?null:firstCat(f.t);
const chip=c=>`<button type="button" class="chip" data-c="${esc(c.id)}" aria-pressed="${f.c===c.id}"><span class="dot" style="--c:${safeC(c.color)}"></span>${esc(c.name)}</button>`;
const chips=t=>S.cats.filter(c=>c.type===t).map(chip).join('')+`<button type="button" class="chip addc" data-nc="${t}">+ Neue Kategorie</button><div class="ncf" data-ncf="${t}" hidden><input class="in" maxlength="30" placeholder="Name der neuen Kategorie" aria-label="Name der neuen Kategorie"><button type="button" class="btn sm">Anlegen</button></div>`;
const html=`<div class="stack">
<div class="seg" id="ft">${[['out','Ausgabe'],['in','Einnahme'],['save','Sparen']].map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${f.t===v}">${l}</button>`).join('')}</div>
<input id="fa" class="amtin" inputmode="decimal" placeholder="0,00 €" value="${a0?amtStr(a0):''}" aria-label="Betrag in Euro" autocomplete="off" enterkeyhint="done">
<div data-for="out" class="chips">${chips('out')}</div><div data-for="in" class="chips">${chips('in')}</div>
<div data-for="save" class="stack" style="gap:10px">${S.goals.length?`<div class="seg" id="fdir"><button type="button" data-v="1" aria-pressed="${f.dir===1}">Einzahlen</button><button type="button" data-v="-1" aria-pressed="${f.dir===-1}">Entnehmen</button></div><div class="chips" id="fg">${S.goals.map(g=>`<button type="button" class="chip" data-g="${esc(g.id)}" aria-pressed="${f.g===g.id}"><span class="dot" style="--c:${safeC(g.color)}"></span>${esc(g.name)}</button>`).join('')}</div>`:`<div class="empty">Du hast noch kein Sparziel. <br><button type="button" class="btn sm acc" id="fng" style="margin-top:10px">Ziel anlegen</button></div>`}</div>
<div class="grid2"><label class="f">Datum<input id="fd" type="date" class="in" value="${esc(f.d)}"></label><label class="f">Konto<select id="facc" class="in">${S.accs.map(a=>`<option value="${esc(a.id)}"${a.id===f.acc?' selected':''}>${esc(a.name)}</option>`).join('')}</select></label></div>
<label class="f">Notiz<input id="fn" class="in" placeholder="z. B. Mensa, Kino, Lohn" maxlength="80" value="${esc(f.n||'')}" autocomplete="off"></label>
${ed?(ed.rid?'<p class="read" style="margin:0">Teil einer wiederkehrenden Buchung – Änderungen gelten nur für diesen Eintrag.</p>':''):`<label class="f">Wiederholen<select id="frep" class="in"><option value="">Nicht wiederholen</option><option value="w">Jede Woche</option><option value="m">Jeden Monat</option><option value="y">Jedes Jahr</option></select></label>`}
<div class="btns"><button type="button" class="btn acc grow" id="fsave">Speichern</button>${ed?'<button type="button" class="btn danger" id="fdel">Löschen</button>':''}</div></div>`;
openSheet(ed?'Buchung bearbeiten':'Neue Buchung',html,root=>{
const show=()=>root.querySelectorAll('[data-for]').forEach(x=>x.hidden=x.dataset.for!==f.t);show();
segBind(root,'#ft',v=>{f.t=v;if(v!=='save'&&catOf(f.c).type!==v)f.c=firstCat(v);root.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===f.c));show()});
if($('#fdir',root))segBind(root,'#fdir',v=>{f.dir=+v});
const pickC=b=>{f.c=b.dataset.c;root.querySelectorAll('[data-c]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>pickC(b));
root.querySelectorAll('[data-nc]').forEach(b=>b.onclick=()=>{const fm=root.querySelector(`[data-ncf="${b.dataset.nc}"]`);fm.hidden=!fm.hidden;if(!fm.hidden)fm.querySelector('input').focus()});
root.querySelectorAll('[data-ncf]').forEach(fm=>{const t=fm.dataset.ncf,inp=fm.querySelector('input'),go=()=>{const n=inp.value.trim();if(!n)return bad(inp);if(S.cats.some(c=>c.type===t&&c.name.toLowerCase()===n.toLowerCase())){bad(inp);return toast('Diese Kategorie gibt es schon')}
const c={id:'c-'+uid(),name:n,color:COLORS[S.cats.filter(x=>x.type===t).length%COLORS.length],type:t,budget:0};S.cats.push(c);commit(['meta']);
const tmp=document.createElement('div');tmp.innerHTML=chip(c);const nb=tmp.firstElementChild;nb.onclick=()=>pickC(nb);root.querySelector(`[data-nc="${t}"]`).before(nb);pickC(nb);inp.value='';fm.hidden=true;toast('Kategorie „'+n+'“ angelegt')};
fm.querySelector('button').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}}});
root.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{f.g=b.dataset.g;root.querySelectorAll('[data-g]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
if($('#fng',root))$('#fng',root).onclick=()=>openGoal();
const fa=$('#fa',root);fa.onkeydown=e=>{if(e.key==='Enter')$('#fsave',root).click()};
if(!ed&&!a0)setTimeout(()=>{try{fa.focus({preventScroll:true})}catch(e){}},280);
$('#fsave',root).onclick=()=>{const a=parseAmt(fa.value);if(!(a>0))return bad(fa);const d=$('#fd',root).value||today();if(f.t==='save'&&!isSp(f.g)&&!S.goals.find(g=>g.id===f.g))return toast('Wähle zuerst ein Sparziel');
const x={t:f.t,a:f.t==='save'?a*f.dir:a,d,c:f.t==='save'?null:f.c,g:f.t==='save'?f.g:null,acc:$('#facc',root).value,n:$('#fn',root).value.trim()};const keys=[mk(d)];
if(ed){keys.push(mk(ed.d));Object.assign(ed,x);delete ed.demo}else{const t={id:uid(),ts:Date.now(),...x};const rep=$('#frep',root).value;if(rep){const r={id:uid(),tpl:{t:x.t,a:x.a,c:x.c,g:x.g,acc:x.acc,n:x.n},freq:rep,day:pd(d).getDate(),next:'',on:true};r.next=nextOf(r,d);t.rid=r.id;S.rules.push(r);keys.push('meta')}S.tx.push(t)}
closeSheet();opt.onSaved&&opt.onSaved();if(opt.onSaved)keys.push('meta');runRules();commit(keys);
if(x.t==='out'){const c=catOf(x.c),B=bOf(c,range('m',0));if(hasB(c)&&d.slice(0,7)===today().slice(0,7)){const v=catSums(range('m',0))[c.id]||0,q=B?v/B:2;if(q>1)return toast('Budget '+c.name+' überschritten: '+eur(v)+' von '+eur(B));if(q>=.8)return toast('Budget '+c.name+' zu '+PC(q)+' aufgebraucht')}}
toast(ed?'Änderung gespeichert':'Gespeichert')};
if(ed)$('#fdel',root).onclick=()=>{closeSheet();delTx(ed.id)}})}
function delTx(id){const i=S.tx.findIndex(t=>t.id===id);if(i<0)return;const[t]=S.tx.splice(i,1);commit([mk(t.d)]);toast('Buchung gelöscht','Rückgängig',()=>{S.tx.push(t);commit([mk(t.d)])})}

function openGoal(id){const g=id?S.goals.find(x=>x.id===id):null;const f={color:g?g.color:COLORS[S.goals.length%COLORS.length],rm:g&&g.rmode&&g.rval>0?g.rmode:'none'};
openSheet(g?'Ziel bearbeiten':'Neues Sparziel',`<div class="stack"><label class="f">Name<input id="gn" class="in" maxlength="40" placeholder="z. B. Japan-Reise" value="${esc(g?g.name:'')}"></label>
<div class="grid2"><label class="f">Zielbetrag (€)<input id="gt" class="in" inputmode="decimal" placeholder="1.500" value="${g?amtStr(g.target):''}"></label><label class="f">Deadline (optional)<input id="gd" class="in" type="date" value="${esc(g?g.deadline||'':'')}"></label></div>
<div style="display:grid;gap:8px;font-size:14px;color:var(--mut)">Jeden Monat im Budget reservieren<div class="seg" id="grm">${[['none','Nein'],['fix','Betrag'],['pct','% vom Einkommen']].map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${v===f.rm}">${l}</button>`).join('')}</div><div id="grw" class="ncf" style="align-items:center"${f.rm==='none'?' hidden':''}><input id="grv" class="in" inputmode="decimal" value="${f.rm==='pct'?String(g.rval).replace('.',','):f.rm==='fix'?amtStr(g.rval):''}" aria-label="Rücklage pro Monat"><span id="gru" style="font-size:16px;color:var(--ink);min-width:1.4em">${f.rm==='pct'?'%':'€'}</span></div><span id="grh" class="read"></span></div>
<div class="f" style="display:grid;gap:6px;font-size:14px;color:var(--mut)">Farbe${swatches(f.color)}</div>
<div class="btns"><button class="btn acc grow" id="gs">Speichern</button>${g?'<button class="btn danger" id="gx">Löschen</button>':''}</div></div>`,root=>{
segBind(root,'#sw',v=>f.color=v);
const base=incBase(range('m',0));const need=()=>{const tg=parseAmt($('#gt',root).value),dl=$('#gd',root).value;if(!(tg>0)||!dl)return null;const rest=Math.max(0,tg-(g?goalSaved(g.id):0)),T=pd(today()),D=pd(dl),ml=(D.getFullYear()-T.getFullYear())*12+D.getMonth()-T.getMonth();return ml>0?Math.ceil(rest/ml):null};
const ghint=()=>{const v=$('#grv',root).value,n=need();let t='';if(f.rm==='pct'){const p=parsePct(v);t=p>0?'= '+eur(Math.round(base*p/100))+' pro Monat ('+BASEL[prefs().base]+': '+eur(base)+')':''}else if(f.rm==='fix'){const a=parseAmt(v);t=a>0&&base?'= '+PC(a/base)+' deines Einkommens':''}if(f.rm!=='none'&&n)t+=(t?' · ':'')+'nötig bis zur Deadline: '+eur(n)+' pro Monat';if(f.rm!=='none')t=(t?t+'. ':'')+'Der Betrag wird von „Noch verfügbar“ abgezogen, bis du ihn einzahlst.';$('#grh',root).textContent=t};
segBind(root,'#grm',v=>{f.rm=v;$('#grw',root).hidden=v==='none';$('#gru',root).textContent=v==='pct'?'%':'€';const n=need();$('#grv',root).value=v==='fix'&&n?amtStr(n):'';ghint()});$('#grv',root).oninput=ghint;$('#gt',root).addEventListener('input',ghint);$('#gd',root).addEventListener('change',ghint);ghint();if(!g)setTimeout(()=>$('#gn',root).focus(),280);
$('#gs',root).onclick=()=>{const n=$('#gn',root).value.trim(),t=parseAmt($('#gt',root).value);if(!n)return bad($('#gn',root));if(!(t>0))return bad($('#gt',root));let rv=0;if(f.rm==='fix'){rv=parseAmt($('#grv',root).value);if(!(rv>0))return bad($('#grv',root))}if(f.rm==='pct'){rv=parsePct($('#grv',root).value);if(!(rv>0&&rv<=100))return bad($('#grv',root))}const v={name:n,target:t,deadline:$('#gd',root).value||'',color:f.color,rmode:f.rm,rval:rv};
if(g){Object.assign(g,v);delete g.demo}else S.goals.push({id:'g-'+uid(),...v});closeSheet();commit(['meta']);toast('Ziel gespeichert')};
if(g)$('#gx',root).onclick=()=>confirmBox('Ziel löschen?','„'+g.name+'“ und alle Einzahlungen dafür werden gelöscht.','Ziel löschen',()=>{const ks=new Set(['meta']);S.tx=S.tx.filter(t=>{if(t.t==='save'&&t.g===g.id){ks.add(mk(t.d));return false}return true});S.rules=S.rules.filter(r=>r.tpl.g!==g.id);S.goals=S.goals.filter(x=>x!==g);commit([...ks]);toast('Ziel gelöscht')})})}

function openCat(id,type){const c=id?S.cats.find(x=>x.id===id):null;const t=c?c.type:type||'out';const f={color:c?c.color:COLORS[S.cats.length%COLORS.length],bm:c?(c.bpct>0?'pct':c.budget>0?'fix':'none'):'none'};const fixed=c&&(c.id==='sonst'||c.id==='sonstin');
openSheet(c?'Kategorie bearbeiten':(t==='out'?'Neue Ausgaben-Kategorie':'Neue Einnahme-Kategorie'),`<div class="stack"><label class="f">Name<input id="cn" class="in" maxlength="30" value="${esc(c?c.name:'')}"></label>
${t==='out'?`<div style="display:grid;gap:8px;font-size:14px;color:var(--mut)">Monatsbudget<div class="seg" id="cbm">${[['none','Keins'],['fix','Betrag'],['pct','% vom Einkommen']].map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${v===f.bm}">${l}</button>`).join('')}</div><div id="cbw" class="ncf" style="align-items:center"${f.bm==='none'?' hidden':''}><input id="cb" class="in" inputmode="decimal" value="${f.bm==='pct'?String(c.bpct).replace('.',','):f.bm==='fix'?amtStr(c.budget):''}" aria-label="Budget"><span id="cbu" style="font-size:16px;color:var(--ink);min-width:1.4em">${f.bm==='pct'?'%':'€'}</span></div><span id="cbh"></span></div>`:''}
<div style="display:grid;gap:6px;font-size:14px;color:var(--mut)">Farbe${swatches(f.color)}</div>
<div class="btns"><button class="btn acc grow" id="cs">Speichern</button>${c&&!fixed?'<button class="btn danger" id="cx">Löschen</button>':''}</div></div>`,root=>{
segBind(root,'#sw',v=>f.color=v);
const R0=range('m',0),base=incBase(R0);const hint=()=>{const h=$('#cbh',root);if(!h)return;const v=$('#cb',root).value;let txt='';if(f.bm==='pct'){const p=parsePct(v);txt=p>0?'= '+eur(Math.round(base*p/100))+' pro Monat ('+BASEL[prefs().base]+': '+eur(base)+')':'Anteil deines Einkommens, z. B. 20 %'}else if(f.bm==='fix'){const a=parseAmt(v);txt=a>0&&base?'= '+PC(a/base)+' deines Einkommens':'Fester Betrag pro Monat, z. B. 60 €'}h.textContent=txt;h.className='read'};
if($('#cbm',root)){segBind(root,'#cbm',v=>{f.bm=v;$('#cbw',root).hidden=v==='none';$('#cbu',root).textContent=v==='pct'?'%':'€';$('#cb',root).value='';hint();if(v!=='none')$('#cb',root).focus()});$('#cb',root).oninput=hint;hint()}
$('#cs',root).onclick=()=>{const n=$('#cn',root).value.trim();if(!n)return bad($('#cn',root));let b=0,bp=0;if(t==='out'&&f.bm==='fix'){b=parseAmt($('#cb',root).value);if(!(b>0))return bad($('#cb',root))}if(t==='out'&&f.bm==='pct'){bp=parsePct($('#cb',root).value);if(!(bp>0&&bp<=100))return bad($('#cb',root))}
if(c)Object.assign(c,{name:n,color:f.color,budget:b,bpct:bp});else S.cats.push({id:'c-'+uid(),name:n,color:f.color,type:t,budget:b,bpct:bp});closeSheet();commit(['meta']);toast('Kategorie gespeichert')};
if(c&&!fixed)$('#cx',root).onclick=()=>{const used=S.tx.filter(x=>x.c===c.id).length;confirmBox('Kategorie löschen?',used?used+' Buchungen werden nach „'+(t==='out'?'Sonstiges':'Sonstige Einnahmen')+'“ verschoben.':'Die Kategorie wird entfernt.','Löschen',()=>{const ks=new Set(['meta']),to=t==='out'?'sonst':'sonstin';S.tx.forEach(x=>{if(x.c===c.id){x.c=to;ks.add(mk(x.d))}});S.rules.forEach(r=>{if(r.tpl.c===c.id)r.tpl.c=to});S.cats=S.cats.filter(x=>x!==c);commit([...ks]);toast('Kategorie gelöscht')})}})}

function openBase(){const p=prefs(),f={b:p.base};
openSheet('Budget-Grundlage',`<div class="stack"><p style="margin:0">Von diesem Betrag werden Budgets und Rücklagen in % berechnet.</p><div class="stack" id="bopt" style="gap:8px">${Object.keys(BASEL).map(k=>{const v=k==='fixed'?(p.planned||0):(()=>{const o=S.prefs;S.prefs={base:k,planned:0};const x=incBase(range('m',0));S.prefs=o;return x})();return`<button type="button" class="chip" data-v="${k}" aria-pressed="${k===f.b}" style="justify-content:space-between;border-radius:14px;min-height:52px"><span>${BASEL[k].replace(/^./,m=>m.toUpperCase())}</span><b>${k==='fixed'?'':eur(v)}</b></button>`}).join('')}</div>
<label class="f" id="bfw"${f.b==='fixed'?'':' hidden'}>Geplantes Einkommen pro Monat (€)<input id="bfv" class="in" inputmode="decimal" placeholder="z. B. 600" value="${p.planned?amtStr(p.planned):''}"></label>
<p class="read" style="margin:0">Tipp: „Ø der letzten 3 Monate“ ist am ruhigsten – dann sind deine Budgets schon am Monatsanfang da, auch wenn das Geld erst später kommt.</p><button class="btn acc" id="bsv">Speichern</button></div>`,root=>{
root.querySelectorAll('#bopt button').forEach(b=>b.onclick=()=>{f.b=b.dataset.v;root.querySelectorAll('#bopt button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#bfw',root).hidden=f.b!=='fixed';if(f.b==='fixed')$('#bfv',root).focus()});
$('#bsv',root).onclick=()=>{let pl=0;if(f.b==='fixed'){pl=parseAmt($('#bfv',root).value);if(!(pl>0))return bad($('#bfv',root))}S.prefs={base:f.b,planned:pl,u:Date.now()};closeSheet();commit(['meta']);toast('Budget-Grundlage gespeichert')}})}
function openAcc(id){const a=id?S.accs.find(x=>x.id===id):null;
openSheet(a?'Konto bearbeiten':'Neues Konto',`<div class="stack"><label class="f">Name<input id="an" class="in" maxlength="30" placeholder="z. B. PayPal" value="${esc(a?a.name:'')}"></label><label class="f">Startguthaben (€)<input id="as" class="in" inputmode="decimal" placeholder="0" value="${a&&a.start?amtStr(a.start):''}"></label>${a?`<p class="read" style="margin:0">Aktueller Stand: ${eur(accBal(a))} (Start + Einnahmen − Ausgaben)</p>`:''}<div class="btns"><button class="btn acc grow" id="asv">Speichern</button>${a&&S.accs.length>1?'<button class="btn danger" id="ax">Löschen</button>':''}</div></div>`,root=>{
$('#asv',root).onclick=()=>{const n=$('#an',root).value.trim();if(!n)return bad($('#an',root));const v=$('#as',root).value.trim();const st=v?parseAmt(v):0;if(isNaN(st))return bad($('#as',root));if(a)Object.assign(a,{name:n,start:st});else S.accs.push({id:'a-'+uid(),name:n,start:st});closeSheet();commit(['meta']);toast('Konto gespeichert')};
if(a&&S.accs.length>1)$('#ax',root).onclick=()=>{const to=S.accs.find(x=>x!==a);confirmBox('Konto löschen?','Buchungen dieses Kontos werden zu „'+to.name+'“ verschoben.','Löschen',()=>{const ks=new Set(['meta']);S.tx.forEach(x=>{if(x.acc===a.id){x.acc=to.id;ks.add(mk(x.d))}});S.rules.forEach(r=>{if(r.tpl.acc===a.id)r.tpl.acc=to.id});S.accs=S.accs.filter(x=>x!==a);commit([...ks])})}})}

function openRule(id){const r=S.rules.find(x=>x.id===id);if(!r)return;const nm=r.tpl.n||(r.tpl.t==='save'?goalOf(r.tpl.g).name:catOf(r.tpl.c).name);
openSheet('Wiederkehrend',`<div class="stack"><div><b style="font-size:18px">${esc(nm)}</b><div class="read">${r.tpl.t==='in'?'Einnahme':r.tpl.t==='save'?'Sparen · '+esc(goalOf(r.tpl.g).name):'Ausgabe · '+esc(catOf(r.tpl.c).name)}</div></div>
<div class="grid2"><label class="f">Betrag (€)<input id="ra" class="in" inputmode="decimal" value="${amtStr(Math.abs(r.tpl.a))}"></label><label class="f">Rhythmus<select id="rf" class="in">${[['w','Jede Woche'],['m','Jeden Monat'],['y','Jedes Jahr']].map(([v,l])=>`<option value="${v}"${r.freq===v?' selected':''}>${l}</option>`).join('')}</select></label></div>
<label class="f">Nächste Buchung am<input id="rn" type="date" class="in" value="${esc(r.next)}"></label><label class="ck"><input id="ro" type="checkbox"${r.on?' checked':''}> Aktiv</label>
<p class="read" style="margin:0">Bereits erzeugte Buchungen bleiben unverändert.</p>
<div class="btns"><button class="btn acc grow" id="rs">Speichern</button><button class="btn danger" id="rx">Löschen</button></div></div>`,root=>{
$('#rs',root).onclick=()=>{const a=parseAmt($('#ra',root).value);if(!(a>0))return bad($('#ra',root));const n=$('#rn',root).value;if(!n)return bad($('#rn',root));r.tpl.a=r.tpl.a<0?-a:a;r.freq=$('#rf',root).value;r.next=n;r.day=pd(n).getDate();r.on=$('#ro',root).checked;delete r.demo;closeSheet();runRules();commit(['meta']);toast('Gespeichert')};
$('#rx',root).onclick=()=>{S.rules=S.rules.filter(x=>x!==r);closeSheet();commit(['meta']);toast('Wiederkehrende Buchung gelöscht','Rückgängig',()=>{S.rules.push(r);commit(['meta'])})}})}

function openReport(){const opts=[['w',0,'Diese Woche'],['w',-1,'Letzte Woche'],['m',0,'Dieser Monat'],['m',-1,'Letzter Monat'],['y',0,'Dieses Jahr']];let cur=0;
openSheet('PDF-Bericht',`<div class="stack"><div class="chips" id="ro">${opts.map((o,i)=>`<button type="button" class="chip" data-i="${i}" aria-pressed="${i===cur}">${o[2]}</button>`).join('')}</div><p class="read" style="margin:0" id="rl"></p><p style="margin:0;font-size:15px">Enthält: Kennzahlen mit Vergleich zur Vorperiode, Ausgaben nach Kategorie, Tagesverlauf, Sparziele und alle Buchungen.</p><button class="btn acc" id="rgo">PDF erstellen</button></div>`,root=>{
const upd=()=>{const o=opts[cur];$('#rl',root).textContent=range(o[0],o[1]).label};upd();
root.querySelectorAll('#ro button').forEach(b=>b.onclick=()=>{cur=+b.dataset.i;root.querySelectorAll('#ro button').forEach(x=>x.setAttribute('aria-pressed',x===b));upd()});
$('#rgo',root).onclick=()=>{const o=opts[cur];closeSheet();exportPDF(range(o[0],o[1]))}})}

/* ---------- export: Dateien direkt auf dem Gerät erzeugen ---------- */
const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function saveFile(name,data){
const type=name.endsWith('.pdf')?'application/pdf':name.endsWith('.csv')?'text/csv':name.endsWith('.ftsync')?'application/octet-stream':'application/json';const blob=new Blob([data],{type});
if(isIOS&&navigator.canShare){try{const file=new File([blob],name,{type});if(navigator.canShare({files:[file]})){await navigator.share({files:[file]});return true}}catch(e){if(e&&e.name==='AbortError')return false}}
try{const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);toast('Gespeichert: '+name);return true}catch(e){toast('Datei konnte nicht gespeichert werden');return false}}
function csv(txs){const q=v=>{v=String(v??'');return/[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};const rows=[['Datum','Typ','Kategorie/Ziel','Konto','Notiz','Betrag (EUR)']];
for(const t of [...txs].sort((a,b)=>a.d.localeCompare(b.d))){rows.push([fDE(t.d),t.t==='out'?'Ausgabe':t.t==='in'?'Einnahme':t.a<0?'Entnahme Sparziel':'Sparen',t.t==='save'?goalOf(t.g).name:catOf(t.c).name,accOf(t.acc).name,t.n||'',((t.t==='out'?-t.a:t.a)/100).toFixed(2).replace('.',',')])}
return'﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n')}
function exportCSV(txs,name){saveFile(name,csv(txs))}
function fileTag(r){return r.kind==='w'?'KW'+pad(isoWeek(r.from))+'_'+addD(r.from,3).slice(0,4):r.kind==='m'?r.from.slice(0,7):r.from.slice(0,4)}

/* Eigener, kleiner PDF-Generator (A4, Helvetica, WinAnsi) – keine fremde Bibliothek nötig */
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],HWB=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
const CP1252={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
function MiniPDF(){
const K=72/25.4,PW=595.28,PH=841.89,pages=[[]];let cur=0,font='F1',size=10,tc='0 0 0',fc='0 0 0',dc='0 0 0',lw=.3;
const codes=s=>{const o=[];for(const ch of String(s)){let c=ch.codePointAt(0);if(CP1252[c])c=CP1252[c];else if(c===8722)c=45;else if(c===8239)c=32;else if(c>255||(c>=127&&c<160&&c!==160))c=63;if(c<32)c=32;o.push(c)}return o};
const enc=s=>codes(s).map(c=>c===40||c===41||c===92?'\\'+String.fromCharCode(c):c>126?'\\'+c.toString(8).padStart(3,'0'):String.fromCharCode(c)).join('');
const tw=(s,f)=>{const W=(f||font)==='F2'?HWB:HW;let w=0;for(const c of codes(s))w+=W[c-32]||556;return w*size/1000/K};
const col=(r,g,b)=>[r,g,b].map(v=>(v/255).toFixed(3)).join(' ');
const X=x=>(x*K).toFixed(2),Y=y=>(PH-y*K).toFixed(2),Pg=()=>pages[cur];
return{
setFont:(f,st)=>{font=st==='bold'?'F2':'F1'},setFontSize:s=>{size=s},
setTextColor:(r,g,b)=>{tc=col(r,g,b)},setFillColor:(r,g,b)=>{fc=col(r,g,b)},setDrawColor:(r,g,b)=>{dc=col(r,g,b)},setLineWidth:w=>{lw=w},
text:(s,x,y,o)=>{s=String(s);let xx=x;if(o&&o.align==='right')xx=x-tw(s);else if(o&&o.align==='center')xx=x-tw(s)/2;Pg().push(`BT /${font} ${size} Tf ${tc} rg ${X(xx)} ${Y(y)} Td (${enc(s)}) Tj ET`)},
rect:(x,y,w,h)=>{Pg().push(`${fc} rg ${X(x)} ${Y(y+h)} ${(w*K).toFixed(2)} ${(h*K).toFixed(2)} re f`)},
circle:(x,y,r)=>{const k=.5523*r,p=(a,b)=>X(a)+' '+Y(b);Pg().push(`${fc} rg ${p(x+r,y)} m ${p(x+r,y-k)} ${p(x+k,y-r)} ${p(x,y-r)} c ${p(x-k,y-r)} ${p(x-r,y-k)} ${p(x-r,y)} c ${p(x-r,y+k)} ${p(x-k,y+r)} ${p(x,y+r)} c ${p(x+k,y+r)} ${p(x+r,y+k)} ${p(x+r,y)} c f`)},
line:(x1,y1,x2,y2)=>{Pg().push(`${dc} RG ${(lw*K).toFixed(2)} w ${X(x1)} ${Y(y1)} m ${X(x2)} ${Y(y2)} l S`)},
addPage:()=>{pages.push([]);cur=pages.length-1},setPage:n=>{cur=n-1},getNumberOfPages:()=>pages.length,
splitTextToSize:(s,w)=>{const out=[];let line='';for(const word of String(s).split(/\s+/)){const t=line?line+' '+word:word;if(tw(t)<=w){line=t;continue}if(line)out.push(line);line=word;while(tw(line)>w&&line.length>1){let i=line.length;while(i>1&&tw(line.slice(0,i))>w)i--;out.push(line.slice(0,i));line=line.slice(i)}}out.push(line);return out},
output:()=>{const objs=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Producer (Bilanz) /Title (Haushaltsbericht) >>'];const kids=[];
for(const p of pages){const c=p.join('\n');objs.push(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);const ci=objs.length;objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${ci} 0 R >>`);kids.push(objs.length+' 0 R')}
objs[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;let out='%PDF-1.4\n';const offs=[];objs.forEach((o,i)=>{offs.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
const xr=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
const b=new Uint8Array(out.length);for(let i=0;i<out.length;i++)b[i]=out.charCodeAt(i)&255;return b.buffer}}}

async function exportPDF(r){

try{const doc=MiniPDF();const P=s=>String(s).replace(/−/g,'-').replace(/[  ]/g,' ').replace(/[→↩–]/g,m=>({'→':'>','↩':'<','–':'-'}[m]));
const rgb=h=>{h=safeC(h).slice(1);return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
const W=210,M=16,CW=W-2*M;let y=18;const ACC=[255,74,28],INK=[20,18,16],MUT=[110,104,98],INC=[11,127,129],SAV=[59,91,219],LINE=[233,229,224],SUR=[245,242,238];
const tc=c=>doc.setTextColor(c[0],c[1],c[2]),fc=c=>doc.setFillColor(c[0],c[1],c[2]),dc=c=>doc.setDrawColor(c[0],c[1],c[2]);const font=(st,sz)=>{doc.setFont('helvetica',st);doc.setFontSize(sz)};
const need=h=>{if(y+h>279){doc.addPage();y=18;return true}return false};
const sec=t=>{need(18);y+=4;font('bold',13);tc(INK);doc.text(P(t),M,y);y+=2;dc(LINE);doc.setLineWidth(.3);doc.line(M,y,W-M,y);y+=6};
const p=range(r.kind,r.off-1),s=sums(r),ps=sums(p),list=catList(catSums(r)),txs=S.tx.filter(t=>inR(t,r)).sort((a,b)=>a.d.localeCompare(b.d)||((a.ts||0)-(b.ts||0)));
fc(ACC);doc.rect(0,0,W,5,'F');
font('bold',24);tc(INK);doc.text(r.kind==='w'?'Wochenbericht':r.kind==='m'?'Monatsbericht':'Jahresbericht',M,y+6);
font('normal',11);tc(MUT);doc.text(P(r.label),M,y+13);doc.text(P('Erstellt am '+fDE(today())),W-M,y+13,{align:'right'});y+=24;
const K=[['Einnahmen',s.i,ps.i,INC],['Ausgaben',s.o,ps.o,ACC],['Gespart',s.s,ps.s,SAV],['Saldo',s.bal,ps.bal,INK]],bw=(CW-9)/4;
K.forEach(([l,v,pv,c],i)=>{const x=M+i*(bw+3);fc(SUR);doc.rect(x,y,bw,24,'F');fc(c);doc.rect(x,y,bw,1.4,'F');font('normal',9);tc(MUT);doc.text(l,x+3,y+7);font('bold',13);tc(INK);doc.text(P(eur(v)),x+3,y+14.5);font('normal',8);tc(MUT);doc.text(P('Vorperiode '+eur(pv)),x+3,y+20.5)});y+=32;
if(s.i){font('normal',10);tc(MUT);doc.text(P('Sparquote '+PC(s.s/s.i)+' · Ausgabenquote '+PC(s.o/s.i)+' · Ø Ausgaben pro Tag '+eur(s.o/Math.max(1,dBetween(r.from,r.to<addD(today(),1)?r.to:addD(today(),1))))),M,y);y+=6}
sec('Ausgaben nach Kategorie');
if(!list.length){font('normal',10);tc(MUT);doc.text('Keine Ausgaben in diesem Zeitraum.',M,y);y+=6}
const mx=list.length?list[0].v:1;list.forEach(c=>{need(9);fc(rgb(c.color));doc.circle(M+1.6,y-1.3,1.6,'F');font('normal',10);tc(INK);doc.text(P(doc.splitTextToSize(c.name,46)[0]),M+5,y);
const bx=M+54,bl=CW-54-42;fc(LINE);doc.rect(bx,y-3,bl,3.6,'F');fc(rgb(c.color));doc.rect(bx,y-3,Math.max(.6,bl*c.v/mx),3.6,'F');font('bold',10);doc.text(P(eur(c.v)),W-M-13,y,{align:'right'});font('normal',10);tc(MUT);doc.text(Math.round(c.v/s.o*100)+'%',W-M,y,{align:'right'});
if(r.kind==='m'&&hasB(c)){const B=bOf(c,r);y+=4.2;font('normal',8);tc(c.v>B?ACC:MUT);doc.text(P('Budget '+eur(B)+(c.bpct>0?' ('+c.bpct+' % vom Einkommen)':'')+' · '+(B?PC(c.v/B):'-')+' genutzt'+(c.v>B?' · '+eur(c.v-B)+' drüber':'')),M+5,y)}y+=7});
sec(r.kind==='y'?'Ausgaben pro Monat':'Ausgaben pro Tag');
const B=[];if(r.kind==='y'){for(let i=0;i<12;i++){const f=ds(new Date(+r.from.slice(0,4),i,1)),t2=ds(new Date(+r.from.slice(0,4),i+1,1));let v=0;for(const t of txs)if(t.t==='out'&&t.d>=f&&t.d<t2)v+=t.a;B.push([MON[i],v])}}else for(let d=r.from;d<r.to;d=addD(d,1)){let v=0;for(const t of txs)if(t.t==='out'&&t.d===d)v+=t.a;B.push([r.kind==='w'?WD[wd(d)]+' '+pd(d).getDate()+'.':String(pd(d).getDate()),v])}
need(52);const ch=38,bmx=Math.max(1,...B.map(b=>b[1])),gw=CW/B.length;font('normal',8);tc(MUT);doc.text(P('max. '+eur(bmx)),M,y);y+=3;
B.forEach((b,i)=>{const h=b[1]/bmx*ch;fc(ACC);if(h>0)doc.rect(M+i*gw+gw*.15,y+ch-h,gw*.7,h,'F');if(r.kind!=='m'||i===0||(i+1)%5===0)doc.text(P(b[0]),M+i*gw+gw/2,y+ch+4.5,{align:'center'});if(r.kind==='w'&&b[1]){tc(INK);doc.text(P(eur0(b[1])),M+i*gw+gw/2,y+ch-h-1.5,{align:'center'});tc(MUT)}});
dc(LINE);doc.line(M,y+ch,W-M,y+ch);y+=ch+11;
if(S.goals.length){sec('Sparziele');S.goals.forEach(g=>{const gi=goalInfo(g);need(12);font('bold',10);tc(INK);doc.text(P(g.name),M,y);font('normal',10);doc.text(P(eur(gi.saved)+' von '+eur(g.target)+' ('+PC(gi.p)+')'),W-M,y,{align:'right'});y+=2.5;fc(LINE);doc.rect(M,y,CW,2.6,'F');fc(rgb(g.color));doc.rect(M,y,Math.max(.6,CW*gi.p),2.6,'F');y+=6;
let msg=gi.rest<=0?'Ziel erreicht.':'Noch '+eur(gi.rest)+(gi.perM!=null&&gi.ml>0?' · '+eur(gi.perM)+' pro Monat bis '+fMon(g.deadline):'')+(gi.eta?' · bei aktuellem Tempo erreicht im '+gi.eta:'')+(resOf(g,range('m',0))?' · Rücklage '+eur(resOf(g,range('m',0)))+' / Monat':'');font('normal',8.5);tc(MUT);doc.text(P(msg),M,y);y+=7})}
sec('Alle Buchungen ('+txs.length+')');
const head=()=>{font('bold',8.5);tc(MUT);doc.text('Datum',M,y);doc.text('Kategorie / Ziel',M+22,y);doc.text('Notiz',M+74,y);doc.text('Konto',M+132,y);doc.text('Betrag',W-M,y,{align:'right'});y+=2;dc(LINE);doc.line(M,y,W-M,y);y+=4.5};head();
if(!txs.length){font('normal',10);tc(MUT);doc.text('Keine Buchungen.',M,y);y+=6}
txs.forEach((t,i)=>{if(need(6))head();if(i%2){fc(SUR);doc.rect(M,y-3.8,CW,5.4,'F')}font('normal',9);tc(INK);doc.text(fDE(t.d),M,y);doc.text(P(doc.splitTextToSize(t.t==='save'?'Sparen: '+goalOf(t.g).name:catOf(t.c).name,50)[0]),M+22,y);tc(MUT);doc.text(P(doc.splitTextToSize(t.n||'',56)[0]||''),M+74,y);doc.text(P(doc.splitTextToSize(accOf(t.acc).name,24)[0]),M+132,y);
const v=t.t==='out'?'-'+eur(t.a):t.t==='in'?'+'+eur(t.a):(t.a<0?'< ':'> ')+eur(Math.abs(t.a));tc(t.t==='in'?INC:t.t==='save'?SAV:INK);font('bold',9);doc.text(P(v),W-M,y,{align:'right'});y+=5.4});
need(10);y+=2;dc(INK);doc.line(M+100,y-3.5,W-M,y-3.5);font('bold',9.5);tc(INK);doc.text(P('Saldo des Zeitraums'),M+100,y+1);doc.text(P(eur(s.bal)),W-M,y+1,{align:'right'});
const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);font('normal',8);tc(MUT);doc.text(P('Bilanz · '+r.label),M,290);doc.text('Seite '+i+' von '+n,W-M,290,{align:'right'})}
await saveFile('Haushalt_'+fileTag(r)+'.pdf',doc.output('arraybuffer'))}catch(e){console.error(e);toast('PDF konnte nicht erstellt werden')}}

/* ---------- actions ---------- */
const byId=(arr,id)=>arr.find(x=>x.id===id);
const A={
tab:b=>{openNav(false);setTab(b.dataset.tab)},area:b=>{openNav(false);setTab(AREA_HOME[b.dataset.v]||'start')},menu:()=>openNav(!$('#nav').classList.contains('open')),
syncout:()=>syncOut(),syncin:()=>syncIn(),syncpw:()=>openPw('set',(v,rem)=>{sessPw=v;setPw(rem?v:'');toast('Passwort gespeichert');render()}),syncforget:()=>{setPw('');sessPw='';toast('Passwort auf diesem Gerät vergessen');render()},add:()=>openTx(ui.tab==='goals'&&S.goals.length?{t:'save'}:{}),edit:b=>openTx({id:b.dataset.id}),
per:b=>{animNext=true;const d=+b.dataset.d;if(b.dataset.k==='home')ui.homeOff=Math.min(0,ui.homeOff+d);else{ui.stat.off=Math.min(0,ui.stat.off+d);ui.sel={}}render()},
skind:b=>{animNext=true;ui.stat={kind:b.dataset.k,off:0,cat:ui.stat.cat};ui.sel={};render()},
scat:b=>{ui.stat.cat=ui.stat.cat===b.dataset.id?null:b.dataset.id;ui.sel.trend=null;render()},
lt:b=>{ui.list.type=b.dataset.k;ui.list.n=120;render()},lmore:()=>{ui.list.n+=150;renderList()},
gnew:()=>openGoal(),gedit:b=>openGoal(b.dataset.id),gdep:b=>openTx({t:'save',g:b.dataset.id,dir:1,...(+b.dataset.amt>0?{a:+b.dataset.amt}:{})}),basesheet:()=>openBase(),gwd:b=>openTx({t:'save',g:b.dataset.id,dir:-1}),
wbuy:b=>{const w=byId(S.wish,b.dataset.id);if(w)openTx({t:'out',a:w.price,n:w.name,c:'sonst'},{onSaved:()=>{w.status='bought';delete w.demo}})},
wskip:b=>{const w=byId(S.wish,b.dataset.id);if(!w)return;w.status='skip';commit(['meta']);toast(eur(w.price)+' nicht ausgegeben – gut gemacht','Rückgängig',()=>{w.status='wait';commit(['meta'])})},
wdel:b=>{const w=byId(S.wish,b.dataset.id);if(!w)return;S.wish=S.wish.filter(x=>x!==w);commit(['meta']);toast('Entfernt','Rückgängig',()=>{S.wish.push(w);commit(['meta'])})},
catedit:b=>openCat(b.dataset.id),catnew:b=>openCat(null,b.dataset.k),accedit:b=>openAcc(b.dataset.id),accnew:()=>openAcc(),ruleedit:b=>openRule(b.dataset.id),
rep:()=>openReport(),pdfcur:()=>exportPDF(range(ui.stat.kind,ui.stat.off)),
csvcur:()=>{const r=range(ui.stat.kind,ui.stat.off);exportCSV(S.tx.filter(t=>inR(t,r)),'Buchungen_'+fileTag(r)+'.csv')},
csvall:()=>exportCSV(S.tx,'Buchungen_alle_'+today()+'.csv'),
json:async()=>{const j=JSON.stringify({app:'finanzen-tracker',exported:new Date().toISOString(),...S},null,1);if(await saveFile('Bilanz_Backup_'+today()+'.json',j)&&!pristine){S.lastBackup=today();persist();render()}},
imp:()=>{const f=$('#impFile');f.value='';f.click()},
demo:()=>confirmBox('Beispieldaten entfernen?','Alle Beispiel-Buchungen, -Ziele und -Wünsche werden gelöscht. Deine eigenen Einträge bleiben.','Entfernen',()=>{
const keep=new Set(S.tx.filter(t=>!t.demo&&t.g).map(t=>t.g));S.tx=S.tx.filter(t=>!t.demo);S.goals=S.goals.filter(g=>!g.demo||keep.has(g.id));S.rules=S.rules.filter(r=>!r.demo);S.wish=S.wish.filter(w=>!w.demo);
if(!S.tx.length)S.cats.forEach(c=>{if(['essen','freizeit','kleidung','sport','mobil','abos'].includes(c.id)){c.budget=0;c.bpct=0}});S.goals.forEach(g=>{if(g.demo){g.rmode='none';g.rval=0}});S.demo=false;pristine=false;markAll();persist();render();toast('Bereit für deine eigenen Daten')}),
wipe:()=>confirmBox('Wirklich alles löschen?','Alle Daten in Budget und Aktien werden gelöscht: Buchungen, Ziele, Kategorien, analysierte Aktien, Logbuch, Depot und Sparpläne. Mach vorher am besten ein Backup.','Alles löschen',()=>{S=baseState();pristine=false;rebuildSnap();persist();render();toast('Alle Daten gelöscht')})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const f=A[b.dataset.act];if(f){e.preventDefault();f(b,e)}});
$('#impFile').onchange=async e=>{const file=e.target.files&&e.target.files[0];if(!file)return;try{const o=JSON.parse(await file.text());if(!o||!Array.isArray(o.tx)||!Array.isArray(o.cats))throw 0;
const hatA=ACOLLS.some(k=>Array.isArray(o[k]));confirmBox('Backup laden?','Das Backup enthält '+o.tx.length+' Buchungen'+(hatA?' und '+(Array.isArray(o.aktien)?o.aktien.length:0)+' Aktien':'')+'. Es ersetzt alle aktuellen Daten'+(hatA?'':' im Budget – deine Aktien-Daten bleiben, weil das Backup keine enthält')+'.','Backup laden',()=>{delete o.app;delete o.exported;if(!hatA){for(const k of ACOLLS)o[k]=S[k];o.aprefs=S.aprefs}S=norm(o);pristine=false;rebuildSnap();runRules();persist();render();toast('Backup geladen')})}catch(err){toast('Die Datei ist kein gültiges Backup')}};
$('#syncFile').onchange=e=>{const file=e.target.files&&e.target.files[0];if(file)readSyncFile(file)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S&&runRules())render()});

/* Schnittstelle für aktien.js: nur Hilfen und Zugriff auf den gemeinsamen Zustand, kein eigener Speicher */
if(AKT&&AKT.init)AKT.init(Object.freeze({$,esc,eur,eur0,PC,pad,ds,pd,addD,today,fDE,fDay,MON,MONL,uid,safeC,COLORS,
get S(){return S},get param(){return ui.param||''},get pristine(){return pristine},commit:()=>commit(),persist:()=>persist(),render:()=>render(),setTab,
openSheet,closeSheet,toast,confirmBox,bad,saveFile,MiniPDF,ring,watch,drawArea,range,sums,incBase,uiPref,setUiPref,spRate,spDep,inR,accBal,runRules:()=>runRules(),
get animNext(){return animNext},set animNext(v){animNext=v},chev}));
boot();
}

