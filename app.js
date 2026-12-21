'use strict';
const KEY = 'study.progress.v1';
const app = document.getElementById('app');
let DATA = [];
let P = load();
const QS = {};          // live quiz state per subject
const UI = { tab: 'learn', termsMode: 'list', review: 'mcq', openId: {} };

const COLORS = { internet:'#22D3EE', costing:'#FFB020', creative:'#B388FF', marketing:'#FF6FB5', english:'#8CE99A' };
const TABS = [
  ['learn','الشرح'], ['terms','المصطلحات'], ['essay','المقالي'], ['review','المراجعة']
];

function load(){ try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch(e){ return {}; } }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(P)); } catch(e){} }
function prog(id){
  if(!P[id]) P[id] = { read:[], mcq:{best:0,total:0,last:null,attempts:0}, essay:[], terms:{}, drafts:{} };
  const p = P[id];
  p.read = p.read || []; p.terms = p.terms || {}; p.essay = p.essay || [];
  p.mcq = p.mcq || {best:0,total:0,last:null,attempts:0}; p.drafts = p.drafts || {};
  p.hist = p.hist || {}; p.wrong = p.wrong || [];
  return p;
}
function meta(){ if(!P.__meta) P.__meta = { days:[], last:null }; return P.__meta; }
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function markToday(){ const m=meta(), t=todayKey(); if(m.days[m.days.length-1]!==t){ m.days.push(t); if(m.days.length>90) m.days.shift(); } save(); }
function streak(){
  const m=meta(); if(!m.days.length) return 0;
  const set=new Set(m.days); let n=0; const d=new Date();
  if(!set.has(todayKey())) d.setDate(d.getDate()-1);
  for(;;){ const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    if(!set.has(k)) break; n++; d.setDate(d.getDate()-1); }
  return n;
}
function markLast(id, tab){ meta().last = { id, tab, at: Date.now() }; save(); }

function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function dirOf(t){
  const s=String(t||''), lat=(s.match(/[A-Za-z]/g)||[]).length, ara=(s.match(/[\u0600-\u06FF]/g)||[]).length;
  return lat>ara ? ' class="ltr"' : '';
}
const TZ = 'Africa/Cairo';
function cairoDay(d){ try { return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(d); } catch(e){ return d.toISOString().slice(0,10); } }
function daysLeft(iso){ const a = new Date(cairoDay(new Date())+'T00:00:00Z'), b = new Date(cairoDay(new Date(iso))+'T00:00:00Z'); return Math.round((b-a)/86400000); }
function cdHtml(d, compact){
  if(d<0) return '<span class="pre">امتحانك خلص</span>';
  if(d===0) return '<span class="pre">'+(compact?'النهاردة':'امتحانك النهاردة')+'</span>';
  const pre = compact ? '' : '<span class="pre">فاضل</span>';
  if(d===1) return pre+'<b class="w">يوم</b>';
  if(d===2) return pre+'<b class="w">يومين</b>';
  if(d<=10) return pre+'<b>'+d+'</b>&nbsp;<span>أيام</span>';
  return pre+'<b>'+d+'</b><span>يوم</span>';
}
function examLabel(iso){
  try { return new Date(iso).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:TZ}); } catch(e){ return iso.slice(0,10); }
}
function examTime(iso){ try { return new Date(iso).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit',timeZone:TZ})+' بتوقيت القاهرة'; } catch(e){ return ''; } }
function qTotal(s){ return s.mcq.length + (s.essays||[]).length + (s.short||[]).length + (s.open||[]).length; }
function chunksOf(s){ return s.sections.reduce((n,sec)=>n+sec.chunks.length,0); }
function termsKnown(s){ return s.terms.filter(t=>((prog(s.id).terms[t.id]&&prog(s.id).terms[t.id].box)||0)>=3).length; }
function pctOf(s){
  const total = chunksOf(s) + s.terms.length;
  if(!total) return 0;
  return Math.min(100, Math.round(((prog(s.id).read.length + termsKnown(s)) / total) * 100));
}
function ordered(){ return DATA.slice().sort((a,b)=> new Date(a.exam)-new Date(b.exam)); }
function byId(id){ return DATA.find(x=>x.id===id); }
function rgba(hex,a){ const h=hex.replace('#',''); const n=parseInt(h,16);
  return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'; }
function vars(id){ const c=COLORS[id]||'#7C5CFF';
  return '--c:'+c+';--c-soft:'+rgba(c,.16)+';--c-line:'+rgba(c,.34)+';'; }
function ring(pct,size,sw,color){
  size=size||58; sw=sw||6; const r=(size-sw)/2, c=2*Math.PI*r, off=c-(Math.max(0,Math.min(100,pct))/100)*c;
  return '<div class="ring" style="width:'+size+'px;height:'+size+'px;'+(color?'--c:'+color:'')+'">'+
    '<svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'">'+
    '<circle class="t" cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke-width="'+sw+'"/>'+
    '<circle class="p" cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke-width="'+sw+'" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'"/></svg>'+
    '<b>'+pct+'<i>%</i></b></div>';
}
function greeting(){ const h=new Date().getHours(); return h<12?'صباح الخير':(h<18?'مساء الخير':'مساء الخير'); }
function go(hash){ location.hash = hash; }

/* ================= HOME ================= */
const NAV = [
 ['home','الرئيسية','#/','M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5'],
 ['today','خطتي النهاردة','#/today','M7 3v3M17 3v3M3.5 8.5h17M4.5 5.5h15a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z'],
 ['subjects','المواد','#/subjects','M4 5.5h6.5V19H4zM13.5 5.5H20V19h-6.5z'],
 ['progress','تقدمي','#/progress','M4 19V9M10 19V5M16 19v-7M20 19H3']
];
function navBar(active){
  return '<nav class="navb">'+NAV.map(([k,label,href,d])=>
    '<a class="nvi'+(k===active?' on':'')+'" href="'+href+'">'+
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'+
      '<span>'+label+'</span></a>').join('')+'</nav>';
}
function viewSubjects(){
  const cards = DATA.map(s=>{
    const p = prog(s.id), m = Math.round(s.sections.reduce((a,sec)=>a+mastery(s,sec),0)/s.sections.length)||0;
    return '<a class="subcard" href="#/s/'+s.id+'" style="--c:'+(COLORS[s.id]||'#8E6FFF')+'">'+
      '<div class="sc-top"><b>'+esc(s.title)+'</b><span>'+cdHtml(daysLeft(s.exam),true)+'</span></div>'+
      '<div class="sc-meta">'+s.sections.length+' فصل · '+s.mcq.length+' سؤال · '+s.terms.length+' مصطلح</div>'+
      '<div class="sc-bar"><i style="width:'+m+'%"></i></div>'+
      '<div class="sc-foot"><span>إتقانك '+m+'%</span>'+(p.wrong&&p.wrong.length?'<span class="sc-warn">'+p.wrong.length+' غلطة مستنية</span>':'')+'</div></a>';
  }).join('');
  return '<div class="screen"><div class="top"><div><span class="hi-sub">كل موادك</span><h1 class="hi-name">المواد</h1></div></div>'+cards+'</div>';
}
function viewProgress(){
  const rows = DATA.map(s=>{
    const p = prog(s.id);
    const m = Math.round(s.sections.reduce((a,sec)=>a+mastery(s,sec),0)/s.sections.length)||0;
    const chs = s.sections.map(sec=>{
      const cm = mastery(s,sec);
      return '<div class="prow"><span class="pt">'+esc(sec.title)+'</span><span class="pb"><i style="width:'+cm+'%"></i></span><b>'+(cm?cm+'%':'—')+'</b></div>';
    }).join('');
    return '<div class="pcard" style="--c:'+(COLORS[s.id]||'#8E6FFF')+'"><div class="pc-top"><b>'+esc(s.title)+'</b><span>'+(p.mcq&&p.mcq.bestPct?('أحسن نتيجة '+p.mcq.bestPct+'% من '+p.mcq.bestTotal):'لسه مبدأتش')+'</span></div>'+
      '<div class="pc-stats"><span>إتقان '+m+'%</span><span>'+(p.wrong?p.wrong.length:0)+' غلطة</span><span>'+termsKnown(s)+' مصطلح متحفظ</span></div>'+chs+'</div>';
  }).join('');
  return '<div class="screen"><div class="top"><div><span class="hi-sub">صورة سريعة</span><h1 class="hi-name">تقدمي</h1></div>'+
    '<div class="streak"><b>'+streak()+'</b><i>يوم ورا يوم</i></div></div>'+
    '<p class="small">الإتقان محسوب من إجاباتك الصح والغلط على أسئلة كل فصل، مش من عدد اللي قريته.</p>'+rows+'</div>';
}
function planMeta(){ if(!P.__plan){ P.__plan = {start: todayKey()}; save(); } return P.__plan; }
function planDay(){
  const s0 = new Date(planMeta().start + 'T00:00:00');
  const now = new Date(todayKey() + 'T00:00:00');
  return Math.max(0, Math.round((now - s0)/86400000));
}
function subjectPlan(s){
  const days = Math.max(1, daysLeft(s.exam));
  const chs = s.sections.slice().sort((a,b)=>mastery(s,a)-mastery(s,b));
  const per = Math.max(1, Math.ceil(chs.length/days));
  const out = [];
  for(let d=0; d<days; d++) out.push(chs.slice(d*per, (d+1)*per));
  return out;
}
function todayItems(){
  const subs = DATA.filter(s=>daysLeft(s.exam)>=0);
  const items = [];
  subs.forEach(s=>{
    const pl = subjectPlan(s);
    const d = Math.min(planDay(), pl.length-1);
    const chs = pl[d] || [];
    if(chs.length) items.push({s:s, chs:chs, qn:12});
  });
  items.sort((a,b)=>new Date(a.s.exam)-new Date(b.s.exam));
  items.forEach((it,i)=>{ it.qn = i===0 ? 25 : (i===1 ? 20 : 12); });
  return items;
}
function viewToday(){
  const items = todayItems();
  const body = items.length ? items.map(it=>{
    const secs = it.chs.map(c=>it.s.sections.indexOf(c)+1);
    return '<div class="tcard" style="border-color:'+(COLORS[it.s.id]||'#8E6FFF')+'33">'+
      '<div class="th2"><span class="dot" style="background:'+(COLORS[it.s.id]||'#8E6FFF')+'"></span>'+esc(it.s.title)+'</div>'+
      '<div class="tsub">'+it.chs.map(c=>esc(c.title)).join(' · ')+'</div>'+
      '<div class="tmeta">'+it.chs.length+' فصل · '+it.qn+' سؤال · امتحانك '+cdHtml(daysLeft(it.s.exam),true)+'</div>'+
      '<div class="row2"><a class="btn ghost" href="#/s/'+it.s.id+'">افتح الشرح</a>'+
        '<button class="btn primary" data-plan="'+it.s.id+':'+secs[0]+'">ابدأ أسئلة الفصل</button></div></div>';
  }).join('') : '<div class="empty"><h3>مفيش امتحانات جاية</h3><p>الخطة بتتولد من تاريخ امتحاناتك.</p></div>';
  return '<div class="screen"><div class="sbar"><button class="iconbtn" data-back="1">→</button>'+
    '<div class="tt">خطتي النهاردة</div><div style="width:42px"></div></div>'+
    '<h1 class="fxh">خطتي النهاردة</h1>'+
    '<p class="small">الخطة ماشية من النهاردة لحد كل امتحان، والامتحان الأقرب واخد أكبر نصيب. الفصول الضعيفة بتتقدم الأول.</p>'+
    body+'</div>';
}

function viewHome(){
  const list = ordered();
  const up = list.filter(function(s){ return daysLeft(s.exam) >= 0; });
  const nx = up[0] || list[list.length-1];
  const d = daysLeft(nx.exam);
  const last = meta().last;
  const ls = last ? byId(last.id) : null;
  const cards = list.map((s,i)=>{
    const p = pctOf(s);
    const dd = daysLeft(s.exam);
    const ready = s.ready !== false;
    return '<a class="subj" style="'+vars(s.id)+'animation-delay:'+(i*55)+'ms" href="#/s/'+s.id+'">'+
      '<div class="subj-head"><div><h3>'+esc(s.title)+'</h3>'+
        '<div class="sub">'+(ready ? (qTotal(s)+' سؤال · '+s.terms.length+' مصطلح') : 'المحتوى بيتجهز')+'</div></div>'+
        '<div class="days">'+cdHtml(dd,true)+'</div></div>'+
      '<div class="subj-foot">'+ring(p,54,5)+
        '<div class="tx"><b>'+(p>0?'خلصت '+p+'%':'لسه مبدأتش')+'</b>'+
        '<span>'+(p>0? 'قرأت '+prog(s.id).read.length+' جزء · '+(prog(s.id).mcq.attempts||0)+' محاولة اختبار' : 'ابدأ من الشرح أو على طول اختبار')+'</span>'+
        '<div class="bar"><i style="width:'+p+'%"></i></div></div></div></a>';
  }).join('');

  const tp = todayItems();
  const todayHtml = '<div class="today"><div class="th"><b>خطتي النهاردة</b><a href="#/today">الخطة كلها ←</a></div>'+
    (tp.length ? tp.map(it=>'<a class="trow" href="#/today"><span class="dot" style="background:'+(COLORS[it.s.id]||'#8E6FFF')+'"></span>'+
      '<span class="tt2">'+esc(it.s.title)+'</span><span class="tn">'+it.chs.length+' فصل · '+it.qn+' سؤال</span></a>').join('')
      : '<div class="trow"><span class="tt2">مفيش امتحانات جاية</span></div>')+'</div>';
  return '<div class="screen">'+
    '<a class="searchbar" href="#/search"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>دور على جزء أو مصطلح أو سؤال</span></a>'+
    '<div class="top"><div><span class="hi-sub">'+greeting()+'</span><h1 class="hi-name">يا مصطفى</h1></div>'+
      '<div class="streak"><span class="f"><svg width="15" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S8.5 9 8.5 11A3.5 3.5 0 0 0 12 14.5" stroke="#FFB020" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 22a7 7 0 0 0 7-7c0-4-3-6.5-3-6.5" stroke="#FF5470" stroke-width="1.8" stroke-linecap="round"/></svg></span><b>'+streak()+'</b><i>يوم ورا يوم</i></div></div>'+
    todayHtml+'<a class="next" href="#/s/'+nx.id+'">'+
      '<div class="ringwrap">'+ring(pctOf(nx),66,6,COLORS[nx.id])+'</div>'+
      '<div class="lbl">امتحانك الجاي</div>'+
      '<div class="count">'+(d>0?('<b>'+d+'</b><span>يوم</span>'):(d===0?'<span class="pre">امتحانك النهاردة</span>':'<span class="pre">امتحانك خلص</span>'))+'</div>'+
      '<h2>'+esc(nx.title)+'</h2>'+
      '<div class="meta">'+examLabel(nx.exam)+' · '+examTime(nx.exam)+'</div>'+
      '<div class="meta" style="margin-top:2px;opacity:.8">'+nx.mcq.length+' سؤال · '+nx.terms.length+' مصطلح · '+nx.sections.length+' محاور</div>'+
      '<div class="go">ابدأ المذاكرة <span>←</span></div></a>'+
    (ls ? '<a class="resume" href="#/s/'+ls.id+'/'+(last.tab||'learn')+'"><div class="ic"><svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M8 5l10 7-10 7V5z" fill="#A78BFA"/></svg></div>'+
      '<div class="tx"><b>كمّل من حيث ما وقفت</b><span>'+esc(ls.title)+' · '+(tabName(last.tab))+'</span></div><span class="ar">‹</span></a>' : '')+
    '<div class="sec-title"><h2>المواد</h2><span>'+list.length+' مواد</span></div>'+
    cards + '</div>';
}
function tabName(t){ const f=TABS.find(x=>x[0]===t); return f?f[1]:(t==='quiz'?'اختبار':'الشرح'); }

/* ================= SUBJECT ================= */
function viewSubject(s, tab){
  tab = tab || 'learn';
  if(tab==='quiz') return viewQuiz(s);
  if(tab==='fix') return viewFix(s);
  UI.tab = tab;
  markLast(s.id, tab);
  const pct = pctOf(s);
  const pg = prog(s.id);
  const d = daysLeft(s.exam);
  const chips = TABS.map(([k,label])=>'<button class="chip'+(k===tab?' on':'')+'" data-tab="'+k+'">'+label+'</button>').join('');
  let body = '';
  if(tab==='learn') body = viewLearn(s);
  else if(tab==='terms') body = viewTerms(s);
  else if(tab==='essay') body = viewEssay(s);
  else body = viewReview(s);

  const cta = s.mcq.length
    ? '<div class="cta-inline">'+
      (s.preset?'<button class="btn primary" data-preset="1">'+esc(s.preset.title)+' · '+presetCount(s)+' سؤال</button>':'')+
      '<a class="btn ghost" href="#/s/'+s.id+'/quiz">اختبار المادة كامل · '+s.mcq.length+' سؤال</a>'+
      (wrongIds(s).length?'<a class="btn ghost" href="#/s/'+s.id+'/fix">ذاكر اللي غلطت فيه · '+wrongIds(s).length+'</a>':'')+'</div>'
    : '';
  return '<div class="screen" style="'+vars(s.id)+'">'+
    '<div class="sbar"><button class="iconbtn" data-back="1">→</button><div class="tt">'+esc(s.title)+'</div>'+
      '<div style="width:42px"></div></div>'+
    '<div class="hero"><div class="row"><div><h1>'+esc(s.title)+'</h1>'+
      '<div class="date">'+examLabel(s.exam)+' · '+examTime(s.exam)+'</div></div>'+ring(pct,64,6)+'</div>'+
      '<div class="cd">'+cdHtml(d)+'</div>'+
      '<div class="stats"><div><b>'+s.mcq.length+'</b>اختيار</div><div><b>'+(s.essays.length+s.short.length)+'</b>مقالي</div>'+
        '<div><b>'+s.terms.length+'</b>مصطلح</div><div><b>'+bestLabel(s)+'</b>أحسن نتيجة</div></div></div>'+
    (s.examNote?'<div class="exnote"><b>الامتحان بيسأل في إيه</b><p'+dirOf(s.examNote)+'>'+esc(s.examNote)+'</p></div>':'')+
    '<div class="chips">'+chips+'</div>'+
    (wrongIds(s).length?'<a class="fixcta" href="#/s/'+s.id+'/fix"><b>ذاكر اللي غلطت فيه</b><span>كل اللي غلطت فيه لحد دلوقتي: '+wrongIds(s).length+' سؤال</span></a>':'')+
    '<div id="pane">'+body+'</div><div style="height:96px"></div></div>'+cta;
}

/* ================= LEARN ================= */
function mastery(s, sec){
  const h = prog(s.id).hist || {};
  const qs = s.mcq.filter(q => q.sec === (s.sections.indexOf(sec)+1));
  let r=0, w=0;
  qs.forEach(q => { const x = h[q.id]; if(x){ r += x.r||0; w += x.w||0; } });
  const n = r + w;
  return n ? Math.round(100*r/n) : 0;
}
function chunkHtml(s, c, n, p){
  const isRead = p.read.indexOf(c.id) >= 0;
  let body;
  if(c.why){
    body = '<div class="k kwhy"><b>ليه ده مهم</b><p'+dirOf(c.why)+'>'+esc(c.why)+'</p></div>'+
      '<div class="k kcore">'+(c.core||[]).map(x=>'<p'+dirOf(x)+'>'+esc(x)+'</p>').join('')+'</div>'+
      (c.example ? '<div class="k kex"><b>مثال من حياتك</b><p'+dirOf(c.example)+'>'+esc(c.example)+'</p></div>' : '')+
      (c.remember ? '<div class="k krem"><b>احفظها</b><span'+dirOf(c.remember)+'>'+esc(c.remember)+'</span></div>' : '')+
      (c.mistake ? '<div class="k kmis"><b>الغلطة الشائعة</b><p'+dirOf(c.mistake)+'>'+esc(c.mistake)+'</p></div>' : '');
  } else {
    body = (c.idea||[]).map(x=>'<p'+dirOf(x)+'>'+esc(x)+'</p>').join('') + (c.example ? '<div class="ex">'+esc(c.example)+'</div>' : '');
  }
  const fig = c.fig ? '<figure class="fig">'+(c.fig.svg||(c.fig.img?'<img src="'+esc(c.fig.img)+'" alt="" loading="lazy">':''))+'<figcaption>'+esc(c.fig.cap)+'</figcaption></figure>' : '';
  const checks = (c.checks||[]).map(ch=>{
    const opts = ch.options.map((o,oi)=>'<button class="o" data-check="'+ch.id+'" data-i="'+oi+'" data-correct="'+ch.correct+'" data-why="'+esc(ch.why||'')+'">'+esc(o)+'</button>').join('');
    return '<div class="chk"><div class="qq"'+dirOf(ch.q)+'>'+esc(ch.q)+'</div>'+opts+'</div>';
  }).join('');
  return '<div class="chunk" id="'+c.id+'"><div class="num">جزء '+n+(c.title?' · '+esc(c.title):'')+'</div>'+body+fig+checks+
    '<div class="qtools"><button class="linkbtn" data-read="'+c.id+'">'+(isRead?'✓ قريته':'علّمه كمقروء')+'</button></div></div>';
}
function partOf(s, sec){
  const parts = s.parts || [{id:'all', title:'', sub:'', chs:s.sections.map((x,k)=>k+1)}];
  for(const p of parts){ const n = s.sections.indexOf(sec)+1; if((p.chs||[]).indexOf(n)>=0) return p; }
  return parts[0];
}
function exBlock(s){
  const ex = s.exercises || [];
  if(!ex.length) return '';
  return '<div class="exwrap"><div class="exh">التمارين اللي الدكتور قال عليها</div>'+ex.map((e,i)=>
    '<div class="excard"><div class="ext">'+(i+1)+'. '+esc(e.title)+'</div>'+
    (e.note?'<div class="exn">'+esc(e.note)+'</div>':'')+
    (e.task?'<div class="extask">'+esc(e.task)+'</div>':'')+
    (e.steps||[]).map((st,k)=>'<div class="exstep"><b>خطوة '+(k+1)+'</b><p'+dirOf(st)+'>'+esc(st)+'</p></div>').join('')+
    (e.code?'<pre class="excode" dir="ltr">'+esc(e.code)+'</pre>':'')+
    '</div>').join('')+'</div>';
}
function arw(dir){
  const d = dir==='l' ? 'M8 2 L3 6 L8 10' : 'M4 2 L9 6 L4 10';
  return '<svg class="arw" viewBox="0 0 12 12" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function qWord(n){
  const k = Number(n)||0;
  if(k === 1) return 'سؤال واحد';
  if(k === 2) return 'سؤالين';
  if(k >= 3 && k <= 10) return k+' أسئلة';
  return k+' سؤال';
}
function partBody(s, sec, ci, base, p){
  const c = sec.chunks[ci]; if(!c) return '';
  const next = sec.chunks[ci+1];
  return chunkHtml(s, c, ci+1, p) +
    (next ? '<button class="btn ghost pnext" data-pnext="'+next.id+'" data-ch="'+sec.__n+'">الجزء اللي بعده'+arw('l')+'</button>' : '');
}
function chunkBase(s, nn){
  let base = 0;
  for(let i=0;i<nn-1;i++){ const x = s.sections[i]; if(x) base += x.chunks.length; }
  return base;
}
function centerPTab(strip, act, smooth){
  if(!strip || !act) return;
  const r = act.getBoundingClientRect(), sr = strip.getBoundingClientRect();
  const left = strip.scrollLeft + (r.left - sr.left) - (strip.clientWidth - act.offsetWidth)/2;
  strip.scrollTo({left: Math.max(0, left), behavior: smooth ? 'smooth' : 'instant'});
}
function centerPTabs(){
  document.querySelectorAll('.ptabs').forEach(strip=>centerPTab(strip, strip.querySelector('.ptab.on'), false));
}
function viewLearn(s){
  const p = prog(s.id);
  const parts = s.parts || [{id:'all', title:'', sub:'', chs:s.sections.map((x,k)=>k+1)}];
  const chByN = n => s.sections[n-1];
  const toc = '<div class="toc"><div class="toct">المحتوى · '+s.sections.length+' فصول</div>'+
    parts.map(pt=>'<div class="tocpart">'+esc(pt.title)+(pt.sub?'<i>'+esc(pt.sub)+'</i>':'')+'</div>'+
      (pt.chs||[]).map((n,ix)=>{
        const sec = chByN(n); if(!sec) return '';
        const m = mastery(s, sec);
        return '<button class="tocrow" data-jump="ch-'+n+'"><span class="n">'+n+'</span>'+
          '<span class="t plain">'+esc(sec.title)+'</span><span class="m'+(m>=70?' g':'')+'">'+(m?m+'%':'—')+'</span></button>';
      }).join('')
    ).join('')+'</div>';
  let n = 0;
  const body = parts.map(pt=>{
    const head = '<div class="parthead'+(pt.id==='basics'?' basics':'')+'"><h2>'+esc(pt.title)+'</h2>'+(pt.sub?'<span>'+esc(pt.sub)+'</span>':'')+'</div>';
    const exs = pt.id==='practical' ? exBlock(s) : '';
    const chs = (pt.chs||[]).map((nn,ix)=>{
      const sec = chByN(nn); if(!sec) return '';
      const base = n; n += sec.chunks.length;
      sec.__n = nn;
      const qs = s.mcq.filter(q=>q.sec===nn).length;
      const tm = s.terms.filter(x=>x.sec===nn).length;
      const m = mastery(s, sec);
      const key = 'ch-'+nn;
      UI.grpSel = UI.grpSel || {};
      UI.chunkSel = UI.chunkSel || {};
      UI.grpOpen = UI.grpOpen || {};
      const groups = [];
      for(let i=0;i<sec.chunks.length;i+=5) groups.push(sec.chunks.slice(i,i+5));
      const gSel = Math.min(Number(UI.grpSel[key]||0), Math.max(0,groups.length-1));
      const grpBtns = '<div class="pgroups">'+groups.map((g,gi)=>{
        const readN = g.filter(c=>p.read.indexOf(c.id)>=0).length;
        const first = gi*5 + 1, last = gi*5 + g.length;
        return '<button class="pgroup'+(gi===gSel?' on':'')+'" data-grp="'+gi+'" data-ch="'+nn+'">'+
          '<b>الأجزاء '+first+'-'+last+'</b><i>قريت '+readN+' من '+g.length+'</i></button>';
      }).join('')+'</div>';
      const onlyGroup = groups.length <= 1;
      if(onlyGroup) UI.grpOpen = Object.assign(UI.grpOpen||{}, {[key]:true});
      let strip = '', body = '';
      if(UI.grpOpen && UI.grpOpen[key]){
        const g = groups[gSel] || [];
        const selId = (g.some(c=>c.id===UI.chunkSel[key]) ? UI.chunkSel[key] : (g[0] && g[0].id));
        const gStart = gSel*5;
        strip = '<div class="ptabs">'+g.map((c,gi)=>{
          const isRead = p.read.indexOf(c.id)>=0;
          return '<button class="ptab'+(c.id===selId?' on':'')+(isRead?' rd':'')+'" data-ptab="'+c.id+'" data-ch="'+nn+'" aria-label="جزء '+(gStart+gi+1)+'"><span>'+(gStart+gi+1)+'</span>'+(isRead?'<i>✓</i>':'')+'</button>';
        }).join('')+'</div>';
        const ci = Math.max(0, sec.chunks.findIndex(c=>c.id===selId));
        body = '<div class="ptbody">'+partBody(s, sec, ci, base, p)+'</div>';
      }
      const chunks = (onlyGroup ? '' : grpBtns) + strip + body;
      return '<div class="chap" id="ch-'+nn+'"><div class="sec-head"><div class="n">'+nn+'</div><h2 class="plain">'+esc(sec.title)+'</h2></div>'+
        '<div class="chapmeta">'+sec.chunks.length+' جزء · '+tm+' مصطلح · '+qs+' سؤال'+(m?' · إتقانك '+m+'%':'')+'</div>'+
        chunks+
        (qs?'<button class="btn primary chq" data-chq="'+nn+'">اختبر الفصل ('+qWord(qs)+')</button>':'')+
        '<div class="chapnav">'+
          (nn>1?'<button class="btn ghost" data-jump="ch-'+(nn-1)+'">'+arw('r')+' الفصل السابق</button>':'<span></span>')+
          (nn<s.sections.length?'<button class="btn primary" data-jump="ch-'+(nn+1)+'">الفصل التالي'+arw('l')+'</button>':'<span></span>')+
        '</div></div>';
    }).join('');
    return '<div class="part">'+head+exs+chs+'</div>';
  }).join('');
  return '<div class="p small" style="margin:0 0 6px">'+esc(s.intro||'')+'</div>'+toc+body;
}

function viewTerms(s){
  if(UI.termsMode==='cards') return viewCards(s);
  const rows = s.terms.map(t=>'<div class="term" id="term-'+t.id+'"><div class="en">'+esc(t.en)+'</div>'+
    '<div class="ar">'+esc(t.ar)+'</div><div class="ln">'+esc(t.line)+'</div></div>').join('');
  const known = termsKnown(s);
  return '<div class="seg"><button data-tm="list" class="on">الجدول</button><button data-tm="cards">بطاقات التكرار</button></div>'+
    '<p class="small" style="margin:0 0 6px">'+s.terms.length+' مصطلح · عرفت '+known+' منهم</p>'+
    '<div class="list" style="gap:0">'+rows+'</div>';
}
function gradeTerm(s, ok){
  const p = prog(s.id);
  const due = s.terms.map(t=>({t:t,box:(p.terms[t.id]&&p.terms[t.id].box)||0})).filter(x=>x.box<3).sort((a,b)=>a.box-b.box);
  if(!due.length) return;
  const card = due[0].t;
  const prev = p.terms[card.id] || {box:0,right:0,wrong:0};
  p.terms[card.id] = { box: ok?Math.min(3,prev.box+1):0, right:prev.right+(ok?1:0), wrong:prev.wrong+(ok?0:1) };
  UI.deckRun = UI.deckRun || {};
  if(UI.deckRun[s.id]) UI.deckRun[s.id].done = Math.min(UI.deckRun[s.id].total, UI.deckRun[s.id].done + 1);
  save(); rerender(true);
}
function viewCards(s){
  const p = prog(s.id);
  const due = s.terms.map(t=>({t:t,box:(p.terms[t.id]&&p.terms[t.id].box)||0})).filter(x=>x.box<3).sort((a,b)=>a.box-b.box);
  const head = '<div class="seg"><button data-tm="list">الجدول</button><button data-tm="cards" class="on">بطاقات</button></div>';
  UI.deckRun = UI.deckRun || {};
  if(!UI.deckRun[s.id]) UI.deckRun[s.id] = { total: due.length, done: 0 };
  const run = UI.deckRun[s.id];
  if(!due.length){
    return head+'<div class="empty"><h3>خلصت كل المصطلحات</h3><p>كل مصطلح عرفته ٣ مرات على التوالي خرج من القائمة. تقدر ترجع للجدول تراجعهم.</p></div>';
  }
  const card = due[0].t;
  const behind = (k)=> due[k] ? '<div class="deckcard b'+k+'"><div class="en">'+esc(due[k].t.en)+'</div></div>' : '';
  return head+
    '<div class="deckmeta"><span>خلصت '+run.done+' من '+run.total+' في الجولة دي</span><span>'+s.terms.length+' مصطلح إجمالًا</span></div>'+
    '<div class="deck">'+behind(2)+behind(1)+
      '<div class="deckcard top" id="flip" data-on="0"><div class="en">'+esc(card.en)+'</div><div class="tip">دوس تشوف المعنى</div></div>'+
    '</div>'+
    '<div class="swipehint"><span>أعرفها '+arw('r')+'</span><span>'+arw('l')+' مش عارف</span></div>'+
    '<div class="trow"><button class="btn ok" data-grade="1">أعرفها</button><button class="btn no" data-grade="0">مش عارف</button></div>'+
    '<p class="small" style="text-align:center">اسحب البطاقة يمين لو عارفها، شمال لو مش عارفها. اللي تعرفه بيبعد، واللي تغلط فيه بيرجع.</p>';
}

/* ================= ESSAY ================= */
function viewEssay(s){
  if(!s.essays.length && !s.short.length){
    return '<div class="empty"><h3>مفيش أسئلة مقالية هنا</h3><p>بنك المادة دي كله اختيار من متعدد.</p></div>';
  }
  const p = prog(s.id);
  const all = s.essays.map(q=>({q:q,kind:'essay'})).concat(s.short.map(q=>({q:q,kind:'short'})));
  UI.essayIdx = UI.essayIdx || {};
  const i = Math.min(Math.max(0, Number(UI.essayIdx[s.id]||0)), all.length-1);
  const cur = all[i], q = cur.q;
  const draft = p.drafts[q.id] || '';
  const shown = UI.openId[q.id];
  const ans = (q.answer||[]).map(a=>'<p'+dirOf(a)+'>'+esc(a)+'</p>').join('');
  const kindLabel = cur.kind==='essay' ? 'سؤال مقالي' : 'سؤال قصير';
  const pos = cur.kind==='essay' ? i : (i - s.essays.length);
  const kindTotal = cur.kind==='essay' ? s.essays.length : s.short.length;
  const card = '<div class="ecard">'+
    '<div class="ehead"><span>'+kindLabel+'</span><b>'+(pos+1)+' من '+kindTotal+'</b></div>'+
    '<div class="q"'+dirOf(q.q)+'>'+esc(q.q)+'</div>'+
    '<textarea class="ta" data-draft="'+q.id+'" placeholder="اكتب إجابتك هنا الأول، وبعدين افتح النموذج وقارن.">'+esc(draft)+'</textarea>'+
    '<div class="tools"><button data-hint="'+q.id+'">تلميح</button><button data-open="'+q.id+'">'+(shown?'اقفل النموذج':'الإجابة النموذجية')+'</button></div>'+
    (UI.openId[q.id+'-hint'] ? '<p class="small" style="margin-top:8px">'+esc(q.hint||'')+'</p>' : '')+
    (shown ? '<div class="a">'+ans+'</div>' : '')+
    '</div>';
  const bar = '<div class="ebar">'+
    '<button class="btn ghost" data-esy="'+(i-1)+'"'+(i===0?' disabled':'')+'>'+arw('r')+' اللي قبله</button>'+
    '<button class="btn primary" data-esy="'+(i+1)+'"'+(i>=all.length-1?' disabled':'')+'>اللي بعده'+arw('l')+'</button></div>';
  return '<p class="small" style="margin:0 0 12px">سؤال واحد في المرة. اكتب إجابتك الأول، وبعدين افتح النموذج وقارن. المكتوب بيتحفظ لوحده.</p>'+card+bar;
}

/* ================= REVIEW ================= */
function viewReview(s){
  const kinds = [['mcq','اختيار ('+s.mcq.length+')'],['essay','مقالي ('+s.essays.length+')'],['short','قصير ('+s.short.length+')'],['open','مفتوح ('+(s.open||[]).length+')']];
  const seg = '<div class="seg">'+kinds.map(([k,l])=>'<button data-rv="'+k+'"'+(UI.review===k?' class="on"':'')+'>'+l+'</button>').join('')+'</div>';
  let body = '';
  if(UI.review==='mcq'){
    const arr = s.mcq.slice().sort((a,b)=>(a.lvl||2)-(b.lvl||2));
    const LV = {1:'سهل',2:'متوسط',3:'صعب'};
    body = '<div class="list">'+arr.map((q,i)=>{
      let inner = '';
      if(q.type==='match'){
        inner = '<div class="mpairs">'+q.pairs.map(p=>'<div class="mp"><span>'+esc(p[0])+'</span><i>←</i><b'+dirOf(p[1])+'>'+esc(p[1])+'</b></div>').join('')+'</div>';
      } else if(q.type==='order'){
        inner = '<div class="mpairs">'+q.items.map((x,k)=>'<div class="mp"><span>'+(k+1)+'</span><i>·</i><b'+dirOf(x)+'>'+esc(x)+'</b></div>').join('')+'</div>';
      } else {
        inner = (q.sit?'<div class="sit"'+dirOf(q.sit)+'>'+esc(q.sit)+'</div>':'')+
          q.options.map((o,oi)=>'<div class="'+(oi===q.correct?'a':'ln')+'" style="font-size:13px;margin-top:4px;'+(oi===q.correct?'':'color:#8A93A6')+'">'+(oi===q.correct?'✓ ':'')+esc(o)+'</div>').join('');
      }
      const chip = (q.lecture?'<span class="lectag">'+esc(q.lecture)+'</span>':'')+
        '<span class="lectag">'+LV[q.lvl||2]+'</span>'+
        (q.type==='match'?'<span class="lectag">توصيل</span>':(q.type==='order'?'<span class="lectag">ترتيب</span>':(q.type==='neg'?'<span class="lectag">مش صح</span>':(q.type==='scenario'?'<span class="lectag">موقف</span>':''))));
      return '<div class="item" id="q-'+q.id+'"><div class="q"'+dirOf(q.q)+'>'+(i+1)+'. '+esc(q.q)+'</div>'+chip+inner+
        (q.why?'<p class="small" style="margin-top:8px;color:#9FEBC6">'+esc(q.why)+'</p>':'')+'</div>';
    }).join('')+'</div>';
  } else if(UI.review==='essay' || UI.review==='short'){
    const arr = UI.review==='essay' ? s.essays : s.short;
    body = '<div class="list">'+arr.map((q,i)=>'<div class="item" id="q-'+q.id+'"><div class="q"'+dirOf(q.q)+'>'+(i+1)+'. '+esc(q.q)+'</div>'+
      '<div class="a">'+(q.answer||[]).map(a=>'<p'+dirOf(a)+'>'+esc(a)+'</p>').join('')+'</div></div>').join('')+'</div>';
  } else {
    const arr = s.open||[];
    const done = arr.filter(q=>q.answer&&q.answer.length).length;
    body = arr.length ? '<p class="small" style="margin:0 0 10px">الأسئلة دي جاية من الملفات من غير مفتاح إجابة. '+
        (done ? 'كتبنا إجابة لـ '+done+' سؤال منهم من ملفات المادة نفسها وذكرنا المصدر، والباقي لسه من غير نموذج.' : 'لسه مفيش إجابة نموذجية لأي سؤال منهم.')+'</p>'+
      '<div class="list">'+arr.map((q,i)=>{
        const has=q.answer&&q.answer.length;
        return '<div class="item"><div class="q"'+dirOf(q.q)+'>'+(i+1)+'. '+esc(q.q)+'</div>'+
          (has ? '<div class="a">'+q.answer.map(x=>'<p'+dirOf(x)+'>'+esc(x)+'</p>').join('')+'</div>'+(q.src?'<div class="src">'+esc(q.src)+'</div>':'')
               : '<span class="tagx">مفيش إجابة نموذجية</span>')+'</div>';
      }).join('')+'</div>'
      : '<div class="empty"><h3>مفيش أسئلة مفتوحة</h3><p>كل أسئلة المادة دي ليها إجابة.</p></div>';
  }
  return seg+body;
}

/* ================= QUIZ ================= */
const LETTERS = ['أ','ب','ج','د','هـ','و','ز','ح'];

function wrongQuestions(s){
  return wrongIds(s).map(id=>s.mcq.find(q=>q.id===id)).filter(Boolean);
}
function viewFix(s){
  const st = QS[s.id];
  if(st && st.mode==='fix') return viewQuiz(s);
  const qs = wrongQuestions(s);
  if(!qs.length){
    return '<div class="screen" style="'+vars(s.id)+'"><div class="sbar"><button class="iconbtn" data-back="1">→</button>'+
      '<div class="tt">'+esc(s.title)+'</div><div style="width:42px"></div></div>'+
      '<div class="empty"><h3>مفيش حاجة غلط</h3><p>لسه مغلطتش في أي سؤال في المادة دي. ابدأ اختبار وهتلاقي اللي تغلط فيه هنا.</p></div></div>';
  }
  const byCh = {};
  qs.forEach(q=>{ const k=q.sec||0; byCh[k]=(byCh[k]||0)+1; });
  const rows = Object.keys(byCh).sort((a,b)=>a-b).map(k=>{
    const sec = s.sections[Number(k)-1];
    return '<div class="frow"><span>'+esc(sec?sec.title:'أسئلة عامة')+'</span><b>'+byCh[k]+'</b></div>';
  }).join('');
  return '<div class="screen" style="'+vars(s.id)+'"><div class="sbar"><button class="iconbtn" data-back="1">→</button>'+
    '<div class="tt">'+esc(s.title)+'</div><div style="width:42px"></div></div>'+
    '<h1 class="fxh">ذاكر اللي غلطت فيه</h1>'+
    '<p class="small">'+qs.length+' سؤال غلطت فيهم. اللي تجاوبه صح بيتشال من القائمة، واللي تغلط فيه بيفضل لحد ما تعدّيه.</p>'+
    '<div class="fixlist">'+rows+'</div>'+
    '<button class="btn primary" data-fixstart="1" style="margin-top:16px">ابدأ · '+qs.length+' سؤال</button></div>';
}

function presetCount(s){ const p=s.preset; if(!p) return 0; return Object.keys(p.per).reduce((a,k)=>a+Number(p.per[k]),0); }
function startPreset(s){
  const p = s.preset; if(!p) return;
  let list = [];
  Object.keys(p.per).forEach(k=>{
    const pool = s.mcq.filter(q=>q.sec===Number(k));
    list = list.concat(shuffle(pool).slice(0, Math.min(Number(p.per[k]), pool.length)));
  });
  if(!list.length) return;
  list.sort((a,b)=>(a.lvl||2)-(b.lvl||2));
  QS[s.id] = { list:list, answers:list.map(()=>null), index:0, hint:false, submitted:false,
    prevBest: prog(s.id).mcq.best||0, prevBestLen: ((prog(s.id).mcq.bestByLen||{})[list.length] ?? null),
    sec:null, mode:'preset', startedAt:Date.now(), limit:(p.minutes||120)*60000,
    mt: list.map(q=> q.type==='match' ? shuffle(q.pairs.map((_,i)=>i)) : null),
    ord: list.map(q=> q.type==='order' ? shuffle(q.items.map((_,i)=>i)) : null) };
  markLast(s.id,'quiz'); go('#/s/'+s.id+'/quiz');
}
function viewQuizStart(s){
  const n = s.mcq.length;
  const sizes = [20,50].filter(k=>k<n);
  const th = s.preset ? Object.keys(s.preset.per).filter(k=>Number(k)<6).reduce((a,k)=>a+Number(s.preset.per[k]),0) : 0;
  const pr = s.preset ? presetCount(s)-th : 0;
  const presetCard = s.preset ? '<button class="preset" data-preset="1">'+
      '<div class="pt">'+esc(s.preset.title)+'</div>'+
      '<div class="pn">'+presetCount(s)+' سؤال · '+th+' نظري + '+pr+' عملي · وقت زي الامتحان</div>'+
      '<div class="px">'+esc(s.preset.note)+'</div>'+
      '<div class="pb2">ابدأ البريسِت ←</div></button>' : '';
  const cards = sizes.map(k=>'<button class="lenopt" data-len="'+k+'"><b>'+k+'</b><span>سؤال عشوائي من البنك</span>'+(k===20?'<i>مقترح</i>':'')+'</button>').join('');
  return '<div class="screen" style="'+vars(s.id)+'">'+
    '<div class="sbar"><button class="iconbtn" data-close="1">✕</button><div class="tt">'+esc(s.title)+'</div><div style="width:42px"></div></div>'+
    '<h1 style="font-size:26px;font-weight:900;margin:8px 0 8px">اختار طول الاختبار</h1>'+
    '<p class="small" style="margin:0 0 18px">الأسئلة بتتسحب عشوائي من بنك المادة ('+n+' سؤال)، وكل مرة غير اللي قبلها. الإجابات مش بتظهر غير لما تسلّم.</p>'+
    presetCard + cards +
    '<button class="lenopt full" data-len="'+n+'"><b>'+n+'</b><span>كل الأسئلة · امتحان كامل</span></button>'+
    '<p class="small" style="text-align:center;margin-top:16px">'+(function(){const m=prog(s.id).mcq||{}; return m.bestPct?('أحسن نتيجة لحد دلوقتي: '+m.bestPct+'% من '+m.bestTotal+' سؤال'):'لسه ماعملتش اختبار';})()+'</p></div>';
}

function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const x=a[i]; a[i]=a[j]; a[j]=x; } return a; }
function isCorrect(q, a){
  if(a==null) return false;
  if(q.type==='match'){ if(!Array.isArray(a)) return false; return q.pairs.every((p,i)=>a[i]===i); }
  if(q.type==='order'){ if(!Array.isArray(a)) return false; return q.items.every((x,i)=>a[i]===i); }
  return a===q.correct;
}
function ansText(q){
  if(q.type==='match') return q.pairs.map(p=>p[0]+' = '+p[1]).join(' · ');
  if(q.type==='order') return q.items.join(' ← ');
  return q.options[q.correct];
}
function startQuiz(s, k, sec, poolIn){
  let pool = poolIn ? poolIn.slice() : (sec ? s.mcq.filter(q=>q.sec===sec) : s.mcq);
  if(!pool.length) return;
  pool = shuffle(pool);
  const list = pool.slice(0, Math.min(k, pool.length));
  list.sort((a,b)=>(a.lvl||2)-(b.lvl||2));
  QS[s.id] = { list:list, answers:list.map(()=>null), index:0, hint:false, submitted:false,
    prevBest: prog(s.id).mcq.best||0, prevBestLen: ((prog(s.id).mcq.bestByLen||{})[list.length] ?? null),
    sec:sec||null, mode: poolIn?'fix':(sec?'chapter':'exam'),
    mt: list.map(q=> q.type==='match' ? shuffle(q.pairs.map((_,i)=>i)) : null),
    ord: list.map(q=> q.type==='order' ? shuffle(q.items.map((_,i)=>i)) : null) };
  markLast(s.id,'quiz'); rerender();
}
function viewQuiz(s){
  if(!s.mcq.length){
    return '<div class="screen" style="'+vars(s.id)+'"><div class="sbar"><button class="iconbtn" data-back="1">→</button>'+
      '<div class="tt">'+esc(s.title)+'</div><div style="width:42px"></div></div>'+
      '<div class="empty"><h3>المادة دي مفيهاش اختيار من متعدد</h3><p>بنك أسئلتها كله مقالي وأسئلة مفتوحة. تلاقيها في تبويب المقالي والمراجعة.</p></div></div>';
  }
  const st = QS[s.id];
  if(!st) return viewQuizStart(s);
  if(st.submitted) return viewResult(s, st);
  const N = st.list.length, q = st.list[st.index];
  const answered = st.answers.filter(a=>a!=null).length;
  const pct = Math.round((answered / N) * 100);
  let inner = '';
  if(q.type==='match'){
    const order = st.mt[st.index] || [];
    const cur = Array.isArray(st.answers[st.index]) ? st.answers[st.index] : [];
    inner = '<p class="qtext"'+dirOf(q.q)+'>'+esc(q.q)+'</p><div class="match">'+
      q.pairs.map((p,i)=>{
        const sel = (cur[i]==null? -1 : cur[i]);
        const opts = order.map(mi=>'<option value="'+mi+'"'+(sel===mi?' selected':'')+'>'+esc(q.pairs[mi][1])+'</option>').join('');
        return '<div class="mrow"><span class="mt"'+dirOf(p[0])+'>'+esc(p[0])+'</span>'+
          '<select data-mt="'+i+'"><option value="-1">اختار المعنى</option>'+opts+'</select></div>';
      }).join('')+'</div>';
  } else if(q.type==='order'){
    const cur = st.ord[st.index] || [];
    inner = '<p class="qtext"'+dirOf(q.q)+'>'+esc(q.q)+'</p><div class="ord">'+
      cur.map((ii,pos)=>'<div class="orow"><span class="on">'+(pos+1)+'</span>'+
        '<span class="mvwrap"><button class="mv" data-up="'+pos+'"'+(pos===0?' disabled':'')+' aria-label="طلع">↑</button>'+
        '<button class="mv" data-dn="'+pos+'"'+(pos===cur.length-1?' disabled':'')+' aria-label="نزّل">↓</button></span>'+
        '<span class="ot"'+dirOf(q.items[ii])+'>'+esc(q.items[ii])+'</span></div>').join('')+'</div>';
  } else {
    const opts = q.options.map((o,i)=>{
      const picked = st.answers[st.index]===i;
      return '<button class="opt'+(picked?' picked':'')+'" data-pick="'+i+'" style="animation-delay:'+(i*45)+'ms">'+
        '<span class="bg">'+(LETTERS[i]||i+1)+'</span><span'+(dirOf(o)?' class="ltr"':'')+'>'+esc(o)+'</span></button>';
    }).join('');
    inner = (q.sit?'<div class="sit"'+dirOf(q.sit)+'>'+esc(q.sit)+'</div>':'')+
      (q.type==='neg'?'<div class="negchip">المطلوب: اللي مش صح</div>':'')+
      '<p class="qtext"'+dirOf(q.q)+'>'+esc(q.q)+'</p><div class="opts">'+opts+'</div>';
  }
  const last = st.index === N-1;
  return '<div class="screen quiz" style="'+vars(s.id)+'">'+
    '<div class="qtop"><button class="iconbtn" data-close="1">✕</button>'+
      '<div class="qprog"><i style="width:'+Math.max(3,pct)+'%"></i></div>'+
      '<div class="qcount"><b>'+(st.index+1)+'</b> / '+N+'</div>'+
      (st.mode==='preset'?'<div class="qtimer" id="qtimer">--:--</div>':'')+'</div>'+
    '<div class="qcard"><div class="qtag">'+esc(s.title)+(st.sec?' · الفصل '+st.sec:'')+'</div>'+inner+
      '<div class="qtools">'+(q.hint?'<button class="linkbtn" data-qhint="1">'+(st.hint?'اقفل التلميح':'تلميح')+'</button>':'')+
        '<span style="flex:1"></span><span class="small">جاوبت '+answered+' من '+N+'</span></div>'+
      (st.hint && q.hint ? '<div class="qhint"><b>تلميح</b>'+esc(q.hint)+'</div>' : '')+
    '</div>'+
    '<div class="qnav">'+
      '<button class="btn ghost" data-qprev="1"'+(st.index===0?' disabled':'')+'>السابق</button>'+
      (last ? '<button class="btn primary" data-qsubmit="1">سلّم وشوف الدرجة</button>'
            : '<button class="btn primary" data-qnext="1">التالي</button>')+
    '</div></div>';
}
function wrongIds(s){ return prog(s.id).wrong || []; }
function submitQuiz(s){
  const st = QS[s.id]; if(!st || st.submitted) return;
  st.submitted = true; stopTick();
  let score = 0; const p = prog(s.id);
  st.list.forEach((q,i)=>{
    const ok = isCorrect(q, st.answers[i]);
    if(ok) score++;
    const h = p.hist[q.id] || {r:0,w:0};
    const k = p.wrong.indexOf(q.id);
    if(ok){ h.r++; if(k>=0) p.wrong.splice(k,1); }
    else { h.w++; if(k<0) p.wrong.push(q.id); }
    p.hist[q.id] = h;
  });
  p.mcq = p.mcq || {};
  p.mcq.bestByLen = p.mcq.bestByLen || {};
  const LEN = st.list.length;
  p.mcq.bestByLen[LEN] = Math.max(p.mcq.bestByLen[LEN]||0, score);
  const bp = Math.round((score/LEN)*100);
  if(bp >= (p.mcq.bestPct||0)){ p.mcq.bestPct = bp; p.mcq.bestTotal = LEN; }
  p.mcq.best = Math.max(p.mcq.best||0, score);
  p.mcq.total = LEN; p.mcq.last = score; p.mcq.attempts = (p.mcq.attempts||0)+1;
  markToday(); markLast(s.id,'quiz'); save(); rerender(); countUp();
}
function bestLine(s, n){
  const st = QS[s.id];
  const b = st ? st.prevBestLen : ((prog(s.id).mcq.bestByLen||{})[n] ?? null);
  if(b == null) return 'أول محاولة على '+n+' سؤال';
  return 'أحسن نتيجة قبل كده على '+n+' سؤال: '+b+' من '+n+' ('+Math.round((b/n)*100)+'%)';
}
function bestLabel(s){
  const m = prog(s.id).mcq || {};
  if(!m.bestPct) return '—';
  return m.bestPct+'% من '+m.bestTotal;
}
function viewResult(s, st){
  const n = st.list.length, list = st.list;
  const score = list.reduce((a,q,i)=> a + (isCorrect(q, st.answers[i])?1:0), 0);
  const pct = Math.round((score/n)*100);
  const wrong = list.map((q,i)=>({q,i})).filter(x=>!isCorrect(x.q, st.answers[x.i]));
  const R = 92, C = 2*Math.PI*R, off = C - (pct/100)*C;
  const head = pct>=90?'وحش، جاهز للامتحان':(pct>=75?'شغل حلو':(pct>=50?'محتاج مراجعة':'لسه بدري'));
  const sub = pct>=90?'جاهز للامتحان. ثبّت بمذاكرة خفيفة.':(pct>=75?'قريب جدًا. راجع اللي غلطت فيه وخلاص.':(pct>=50?'راجع الشرح في الأجزاء اللي غلطت فيها.':'متبدأش بالأسئلة، اقرأ الشرح الأول.'));
  const myText = (q,i)=>{
    const a = st.answers[i];
    if(q.type==='match') return Array.isArray(a) ? a.map((m,j)=> m==null||m<0 ? '—' : q.pairs[m][1]).join(' · ') : 'سيبتها فاضية';
    if(q.type==='order') return Array.isArray(a) ? a.map(mi=>q.items[mi]).join(' ← ') : 'سيبتها فاضية';
    return a==null ? 'سيبتها فاضية' : q.options[a];
  };
  const wrongHtml = wrong.slice(0,40).map(({q,i})=>
    '<div class="wrong"><p class="wq"'+dirOf(q.q)+'>'+(i+1)+'. '+esc(q.q)+'</p>'+
    (q.lecture?'<span class="lectag">'+esc(q.lecture)+'</span>':'')+
    '<p class="wa bad"'+dirOf(myText(q,i))+'><b>إجابتك:</b> '+esc(myText(q,i))+'</p>'+
    '<p class="wa ok"'+dirOf(ansText(q))+'><b>الصح:</b> '+esc(ansText(q))+'</p>'+
    (q.why?'<p class="wy">'+esc(q.why)+'</p>':'')+'</div>').join('');
  const left = wrongIds(s).length;
  return '<div class="screen" style="'+vars(s.id)+'">'+
    '<div class="sbar"><button class="iconbtn" data-back="1">→</button><div class="tt">'+esc(s.title)+' · النتيجة</div><div style="width:42px"></div></div>'+
    '<div class="result"><div class="scorewrap celebrate">'+
      '<svg width="214" height="214" viewBox="0 0 214 214"><defs><linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">'+
      '<stop offset="0%" stop-color="#8E6FFF"/><stop offset="100%" stop-color="'+(COLORS[s.id]||'#4AD6FF')+'"/></linearGradient></defs>'+
      '<circle class="t" cx="107" cy="107" r="'+R+'" fill="none" stroke-width="13"/>'+
      '<circle class="p" cx="107" cy="107" r="'+R+'" fill="none" stroke-width="13" stroke-dasharray="'+C.toFixed(1)+'" '+
      'style="--full:'+C.toFixed(1)+';--off:'+off.toFixed(1)+'"/></svg>'+
      '<div class="val" id="scoreval" data-target="'+pct+'">0<i>%</i></div></div>'+
      '<h1>'+head+'</h1><div class="sub">'+sub+'</div>'+
      '<div class="stats"><div class="stat g"><b>'+score+'</b><span>صح</span></div>'+
        '<div class="stat r"><b>'+wrong.length+'</b><span>غلط</span></div>'+
        '<div class="stat v"><b>'+pct+'<i style="font-size:14px">%</i></b><span>النسبة</span></div></div>'+
      '<p class="small">أحسن نتيجة قبل كده '+(st.prevBest||0)+' من '+n+'</p>'+
      '<div class="row2" style="margin-top:18px"><button class="btn primary" data-restart="1">أعد الاختبار</button>'+
        '<a class="btn" href="#/s/'+s.id+'">رجوع للمادة</a></div>'+
      (left?'<a class="fixcta" href="#/s/'+s.id+'/fix"><b>ذاكر اللي غلطت فيه</b><span>كل اللي غلطت فيه لحد دلوقتي: '+left+' سؤال</span></a>':'')+
    '</div>'+
    (wrong.length ? '<div class="wrongbox"><div class="sec-title"><h2>اللي غلطت فيه</h2><span>في المحاولة دي: '+wrong.length+' سؤال</span></div>'+wrongHtml+
      (wrong.length>40?'<p class="small" style="text-align:center;margin-top:14px">فيه '+(wrong.length-40)+' سؤال تاني غلط، تقدر تشوفهم كلهم من تبويب المراجعة.</p>':'')+'</div>'
      : '<div class="empty" style="margin-top:22px"><h3>كله صح</h3><p>مفيش ولا غلطة. جرّب تاني بعد شوية عشان تتأكد إنك مش بتحفظ الشكل.</p></div>')+
    '</div>';
}

function countUp(){
  const el = document.getElementById('scoreval'); if(!el) return;
  const target = parseInt(el.dataset.target||'0',10) || 0;
  let cur = 0; const t0 = performance.now();
  function step(t){
    const k = Math.min(1,(t-t0)/850);
    cur = Math.round(target * (1-Math.pow(1-k,3)));
    el.innerHTML = cur+'<i>%</i>';
    if(k<1) requestAnimationFrame(step);
  }
  el.innerHTML = '0<i>%</i>'; requestAnimationFrame(step);
}

/* ================= SEARCH ================= */
function searchResults(q){
  const t = String(q||'').trim().toLowerCase();
  if(t.length < 2) return '<p class="small" style="margin-top:14px">اكتب حرفين على الأقل.</p>';
  const out = [];
  DATA.forEach(s=>{
    (s.sections||[]).forEach(sec=>{
      (sec.chunks||[]).forEach((c,ci)=>{
        const blob = [c.title, (c.core||c.idea||[]).join(' '), c.example, c.why, c.remember, c.mistake].join(' ');
        if(String(blob).toLowerCase().indexOf(t) >= 0)
          out.push({sid:s.id, stitle:s.title, type:'جزء', label:(c.title || ('جزء '+(ci+1))), sub:sec.title, cid:c.id, kind:'part', ref:c.id});
      });
    });
    (s.terms||[]).forEach(x=>{
      if((x.en+' '+x.ar+' '+x.line).toLowerCase().indexOf(t) >= 0)
        out.push({sid:s.id, stitle:s.title, type:'مصطلح', label:x.en, sub:x.ar, kind:'term', ref:x.id});
    });
    (s.mcq||[]).forEach(q=>{
      if(String(q.q).toLowerCase().indexOf(t) >= 0)
        out.push({sid:s.id, stitle:s.title, type:'سؤال', label:String(q.q).slice(0,110), sub:'', kind:'q', ref:q.id});
    });
    (s.essays||[]).concat(s.short||[]).forEach(q=>{
      if(String(q.q).toLowerCase().indexOf(t) >= 0)
        out.push({sid:s.id, stitle:s.title, type:'مقالي', label:String(q.q).slice(0,110), sub:'', kind:'essay', ref:q.id});
    });
  });
  if(!out.length) return '<div class="empty"><h3>مفيش نتائج</h3><p>جرب كلمة تانية أو أقصر.</p></div>';
  const seen = out.slice(0,80);
  return '<p class="small" style="margin:12px 0 6px">'+out.length+' نتيجة</p><div class="list">'+
    seen.map(r=>'<button class="srow" data-sgo="'+r.sid+'|'+(r.cid||'')+'|'+r.kind+'|'+r.ref+'">'+
      '<div class="stype">'+r.type+' · '+esc(r.stitle)+'</div>'+
      '<div class="slabel"'+dirOf(r.label)+'>'+esc(r.label)+'</div>'+
      (r.sub?'<div class="ssub">'+esc(r.sub)+'</div>':'')+'</button>').join('')+'</div>';
}
function viewSearch(){
  return '<div class="sbar"><button class="iconbtn" data-back="1">'+arw('r')+'</button><div class="tt">بحث</div><div style="width:42px"></div></div>'+
    '<div class="sbox"><input class="sinput" id="sinput" value="'+esc(UI.q||'')+'" placeholder="جزء، مصطلح، أو سؤال…" autocomplete="off" inputmode="search"></div>'+
    '<div id="sres">'+searchResults(UI.q||'')+'</div>';
}

/* ================= ROUTER ================= */
let CUR = null;

function render(){
  const raw = location.hash.replace(/^#\/?/,'');
  const parts = raw.split('/').filter(Boolean);
  let nav='home';
  if(parts[0]==='today'){ CUR=null; app.innerHTML = viewToday()+navBar('today'); window.scrollTo({top:0,behavior:'instant'}); return; }
  if(parts[0]==='subjects'){ CUR=null; app.innerHTML = viewSubjects()+navBar('subjects'); window.scrollTo({top:0,behavior:'instant'}); return; }
  if(parts[0]==='progress'){ CUR=null; app.innerHTML = viewProgress()+navBar('progress'); window.scrollTo({top:0,behavior:'instant'}); return; }
  if(parts[0]==='search'){ CUR=null; app.innerHTML = viewSearch()+navBar('home'); window.scrollTo({top:0,behavior:'instant'}); return; }
  if(parts[0]==='s' && parts[1] && byId(parts[1])){
    const s = byId(parts[1]); CUR = s.id;
    const tab = parts[2] || 'learn';
    app.innerHTML = viewSubject(s, tab)+navBar(tab==='quiz'?'subjects':(tab==='learn'?'subjects':'subjects'));
    if(tab==='quiz' && QS[s.id] && QS[s.id].submitted) countUp();
  } else {
    CUR = null;
    app.innerHTML = viewHome()+navBar('home');
  }
  if(!KEEP_SCROLL) window.scrollTo({top:0,behavior:'instant'});
  centerPTabs();
  tickTimer();
}

let TICK = null;
function stopTick(){ if(TICK){ clearInterval(TICK); TICK = null; } }
function tickTimer(){
  stopTick();
  const s = CUR ? byId(CUR) : null; const st = s ? QS[s.id] : null;
  if(!s || !st || st.mode!=='preset' || st.submitted || !st.startedAt) return;
  const paint = ()=>{
    const el = document.getElementById('qtimer'); if(!el) return;
    const left = Math.max(0, st.limit - (Date.now()-st.startedAt));
    const m = Math.floor(left/60000), sec = Math.floor((left%60000)/1000);
    el.textContent = (m<10?'0':'')+m+':'+(sec<10?'0':'')+sec;
    el.classList.toggle('low', left < 10*60000);
    if(left<=0){ stopTick(); submitQuiz(s); }
  };
  paint(); TICK = setInterval(paint, 1000);
}
let KEEP_SCROLL = false;

function scrollAnchor(){
  const y = window.scrollY;
  let best = null, bt = -1e9;
  document.querySelectorAll('#app [id]').forEach(el=>{
    const t = el.getBoundingClientRect().top;
    if(t <= 130 && t > bt){ bt = t; best = el; }
  });
  return { id: best ? best.id : null, top: bt, y: y };
}
function restoreScroll(a){
  if(!a) return;
  if(a.id){
    const el = document.getElementById(a.id);
    if(el){
      const t = el.getBoundingClientRect().top;
      window.scrollTo({ top: Math.max(0, window.scrollY + (t - a.top)), behavior:'instant' });
      return;
    }
  }
  window.scrollTo({ top: a.y, behavior:'instant' });
}
function rerender(keep){
  if(!keep){ render(); return; }
  const a = scrollAnchor();
  KEEP_SCROLL = true;
  try { render(); } finally { KEEP_SCROLL = false; }
  restoreScroll(a);
}

document.addEventListener('click', (e)=>{
  const el = e.target.closest('[data-tab],[data-back],[data-close],[data-tm],[data-rv],[data-read],[data-check],[data-grade],[data-open],[data-hint],[data-pick],[data-qprev],[data-qnext],[data-qsubmit],[data-qhint],[data-restart],[data-qa],[data-len],[data-chq],[data-jump],[data-up],[data-dn],[data-fixstart],[data-plan],[data-preset],[data-ptab],[data-pnext],[data-grp],[data-esy],[data-sgo]');
  if(!el) return;
  const d = el.dataset;
  const s = CUR ? byId(CUR) : null;

  if(d.tab && s){ go('#/s/'+s.id+'/'+d.tab); return; }
  if(d.back){ go('#/'); return; }
  if(d.close){ go('#/s/'+s.id); return; }
  if(d.qa){ go('#/s/'+s.id+'/review'); return; }
  if(d.tm){ UI.termsMode = d.tm; rerender(true); return; }
  if(d.rv){ UI.review = d.rv; rerender(true); return; }

  if(d.read && s){
    const p = prog(s.id); const i = p.read.indexOf(d.read);
    if(i>=0) p.read.splice(i,1); else p.read.push(d.read);
    save(); rerender(true); return;
  }

  if(d.check){
    const box = el.parentElement;
    const correct = Number(el.dataset.correct);
    box.querySelectorAll('[data-check]').forEach(b=>{
      const bi = Number(b.dataset.i);
      b.classList.remove('ok','bad');
      if(bi===correct) b.classList.add('ok');
      else if(b===el) b.classList.add('bad');
      b.disabled = true;
    });
    if(el.dataset.why){
      const w = document.createElement('div'); w.className='why'; w.textContent = el.dataset.why;
      box.appendChild(w);
    }
    markToday();
    return;
  }

  if(d.grade && s){ gradeTerm(s, d.grade==='1'); return; }
  if(d.esy && s){
    UI.essayIdx = UI.essayIdx || {};
    const st2 = s.essays.length + s.short.length;
    UI.essayIdx[s.id] = Math.min(Math.max(0, Number(d.esy)), st2-1);
    rerender(true); return;
  }
  if(d.sgo){
    const pr = String(d.sgo).split('|');
    const sid = pr[0], cid = pr[1]||'', kind = pr[2]||'part', ref = pr[3]||'';
    const s2 = byId(sid);
    const jump = (el)=>{
      if(!el) return;
      el.scrollIntoView({block:'center'});
      el.classList.add('hl');
      setTimeout(()=>el.classList.remove('hl'), 2600);
    };
    if(s2 && kind==='term'){
      go('#/s/'+sid+'/terms');
      setTimeout(()=>jump(document.getElementById('term-'+ref)), 380);
      return;
    }
    if(s2 && (kind==='q' || kind==='essay')){
      UI.review = kind==='essay' ? 'essay' : 'mcq';
      go('#/s/'+sid+'/review');
      setTimeout(()=>jump(document.getElementById('q-'+ref)), 380);
      return;
    }
    if(s2 && cid){
      const secIdx = s2.sections.findIndex(x=>x.chunks.some(c=>c.id===cid));
      if(secIdx >= 0){
        const ci = s2.sections[secIdx].chunks.findIndex(c=>c.id===cid);
        UI.grpSel = UI.grpSel || {}; UI.grpOpen = UI.grpOpen || {}; UI.chunkSel = UI.chunkSel || {};
        UI.grpSel['ch-'+(secIdx+1)] = Math.floor(ci/5);
        UI.grpOpen['ch-'+(secIdx+1)] = true;
        UI.chunkSel['ch-'+(secIdx+1)] = cid;
      }
    }
    go(s2 ? '#/s/'+sid : '#/');
    setTimeout(()=>{ const el3 = cid ? document.getElementById(cid) : null; if(el3) el3.scrollIntoView({block:'start'}); }, 320);
    return;
  }
  if(d.grp && s){
    const chap = el.closest('.chap');
    const nn = Number(d.ch);
    const key = 'ch-'+nn;
    UI.grpSel = UI.grpSel || {}; UI.grpOpen = UI.grpOpen || {}; UI.chunkSel = UI.chunkSel || {};
    const gi = Number(d.grp);
    const sameOpen = UI.grpOpen[key] && Number(UI.grpSel[key]||0)===gi;
    UI.grpOpen[key] = !sameOpen;
    UI.grpSel[key] = gi;
    const sec3 = s.sections[nn-1];
    if(sec3){
      const first = sec3.chunks[gi*5];
      if(first) UI.chunkSel[key] = first.id;
    }
    const y0 = window.scrollY;
    rerender(true);
    window.scrollTo({top:y0,behavior:'instant'});
    return;
  }
  if((d.ptab || d.pnext) && s){
    const target = d.ptab || d.pnext;
    const chap = el.closest('.chap');
    const nn = Number(d.ch || (chap && chap.id.replace('ch-','')));
    const sec2 = s.sections[nn-1];
    if(!sec2) return;
    const ci = sec2.chunks.findIndex(c=>c.id===target);
    if(ci < 0) return;
    UI.chunkSel = UI.chunkSel || {};
    UI.grpSel = UI.grpSel || {}; UI.grpOpen = UI.grpOpen || {};
    const gi2 = Math.floor(ci/5);
    UI.chunkSel['ch-'+nn] = target;
    sec2.__n = nn;
    if(Number(UI.grpSel['ch-'+nn]||0) !== gi2 || !UI.grpOpen['ch-'+nn]){
      UI.grpSel['ch-'+nn] = gi2; UI.grpOpen['ch-'+nn] = true;
      const yKeep = window.scrollY;
      rerender(true);
      window.scrollTo({top:yKeep,behavior:'instant'});
      return;
    }
    UI.grpSel['ch-'+nn] = gi2;
    if(chap){
      const body = chap.querySelector('.ptbody');
      if(body) body.innerHTML = partBody(s, sec2, ci, chunkBase(s, nn), prog(s.id));
      chap.querySelectorAll('[data-ptab]').forEach(t=>t.classList.toggle('on', t.dataset.ptab===target));
      const strip = chap.querySelector('.ptabs');
      const act = chap.querySelector('[data-ptab="'+target+'"]');
      centerPTab(strip, act, true);
    }
    return;
  }
  if(d.open){ UI.openId[d.open] = !UI.openId[d.open]; rerender(true); return; }
  if(d.hint){ UI.openId[d.hint+'-hint'] = !UI.openId[d.hint+'-hint']; rerender(true); return; }

  if(d.jump){ const el2 = document.getElementById(d.jump); if(el2){ const sb = document.querySelector('.sbar'), ch = document.querySelector('.chips'); const off = (sb?sb.offsetHeight:0) + (ch?ch.offsetHeight:0) + 10; const y = el2.getBoundingClientRect().top + window.pageYOffset - off; window.scrollTo({top:Math.max(0,y),behavior:'smooth'}); } return; }
  if(d.chq && s){ startQuiz(s, 9999, Number(d.chq)); go('#/s/'+s.id+'/quiz'); return; }
  if(d.fixstart && s){ startQuiz(s, 9999, null, wrongQuestions(s)); go('#/s/'+s.id+'/quiz'); return; }
  if(d.plan){ const pv=d.plan.split(':'); const ps=byId(pv[0]); if(ps){ QS[ps.id]=null; startQuiz(ps, 9999, Number(pv[1])); go('#/s/'+ps.id+'/quiz'); } return; }
  if((d.up!==undefined || d.dn!==undefined) && s){
    const st = QS[s.id]; if(!st) return;
    const arr = st.ord[st.index]; if(!arr) return;
    const pos = Number(d.up!==undefined ? d.up : d.dn);
    const to = d.up!==undefined ? pos-1 : pos+1;
    if(to<0 || to>=arr.length) return;
    const tmp = arr[pos]; arr[pos] = arr[to]; arr[to] = tmp;
    st.answers[st.index] = arr.slice(); rerender(true); return;
  }
  if(d.preset && s){ startPreset(s); return; }
  if(d.len && s){ startQuiz(s, Number(d.len)); return; }
  if(d.pick && s){
    const st = QS[s.id]; if(!st) return;
    st.answers[st.index] = Number(d.pick);
    rerender(true); return;
  }
  if(d.qhint && s){ const st=QS[s.id]; st.hint=!st.hint; rerender(true); return; }
  if(d.qprev && s){ const st=QS[s.id]; st.index=Math.max(0,st.index-1); st.hint=false; rerender(true); return; }
  if(d.qnext && s){ const st=QS[s.id]; st.index=Math.min(s.mcq.length-1,st.index+1); st.hint=false; rerender(true); return; }
  if(d.qsubmit && s){ submitQuiz(s); return; }
  if(d.restart && s){
    const len = QS[s.id] ? QS[s.id].list.length : 20;
    QS[s.id] = null; startQuiz(s, len); return;
  }
});

document.addEventListener('change', (e)=>{
  const t2 = e.target;
  if(!t2 || !t2.dataset || t2.dataset.mt===undefined || !CUR) return;
  const s = byId(CUR); const st = QS[s.id]; if(!st) return;
  const i = Number(t2.dataset.mt), v = Number(t2.value);
  const q = st.list[st.index];
  const arr = Array.isArray(st.answers[st.index]) ? st.answers[st.index].slice() : q.pairs.map(()=>null);
  arr[i] = v < 0 ? null : v;
  st.answers[st.index] = arr.every(x=>x==null) ? null : arr;
  rerender(true);
});

document.addEventListener('input', (e)=>{
  if(e.target && e.target.id==='sinput'){
    UI.q = e.target.value;
    const box = document.getElementById('sres');
    if(box) box.innerHTML = searchResults(UI.q);
    return;
  }
  const t = e.target;
  if(t && t.dataset && t.dataset.draft && CUR){
    const p = prog(CUR); p.drafts[t.dataset.draft] = t.value; save();
  }
});

let SWP = null;
document.addEventListener('pointerdown', (e)=>{
  const c = e.target.closest('#flip'); if(!c || !CUR) return;
  SWP = { x:e.clientX, y:e.clientY, el:c, dx:0, moved:false };
  c.style.transition = 'none';
});
document.addEventListener('pointermove', (e)=>{
  if(!SWP) return;
  const dx = e.clientX - SWP.x, dy = e.clientY - SWP.y;
  if(!SWP.moved && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy)) SWP.moved = true;
  if(!SWP.moved) return;
  SWP.dx = dx;
  SWP.el.style.transform = 'translateX('+dx+'px) rotate('+(dx/24)+'deg)';
  SWP.el.style.opacity = String(Math.max(.35, 1-Math.abs(dx)/300));
});
document.addEventListener('pointerup', ()=>{
  if(!SWP) return;
  const el = SWP.el, dx = SWP.dx, moved = SWP.moved;
  SWP = null;
  el.style.transition = 'transform .24s ease, opacity .24s ease';
  if(moved && Math.abs(dx) > 85){
    const know = dx > 0;
    el.style.transform = 'translateX('+(know?420:-420)+'px) rotate('+(dx/18)+'deg)';
    el.style.opacity = '0';
    window.__swAllow = false;
    setTimeout(()=>{
      if(!CUR) return;
      const s2 = byId(CUR);
      if(s2 && location.hash.indexOf('terms') > 0) gradeTerm(s2, know);
    }, 200);
  } else {
    el.style.transform = ''; el.style.opacity = '';
    window.__swAllow = !moved;
  }
});
document.addEventListener('click', (e)=>{
  const f = e.target.closest('#flip');
  if(!f || !CUR) return;
  if(window.__swAllow === false){ window.__swAllow = true; return; }
  const s = byId(CUR); const p = prog(s.id);
  const due = s.terms.map(t=>({t,box:(p.terms[t.id]&&p.terms[t.id].box)||0})).filter(x=>x.box<3).sort((a,b)=>a.box-b.box);
  if(!due.length) return;
  const card = due[0].t;
  if(f.dataset.on==='1'){ f.dataset.on='0'; f.innerHTML='<div class="en">'+esc(card.en)+'</div><div class="tip">دوس تشوف المعنى</div>'; }
  else { f.dataset.on='1'; f.innerHTML='<div class="ar">'+esc(card.ar)+'</div><div class="ln">'+esc(card.line)+'</div><div class="tip">دوس ترجع</div>'; }
});

window.addEventListener('hashchange', render);

function init(){
  app.innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
  fetch('data.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
    DATA = data; render();
  }).catch(()=>{
    app.innerHTML = '<div class="empty"><h3>المحتوى مش راضي يتحمّل</h3><p>جرب تحدّث الصفحة.</p></div>';
  });
}
init();
