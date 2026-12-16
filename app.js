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
  if(d<=10) return pre+'<b>'+d+'</b><span>أيام</span>';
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
function viewHome(){
  const list = ordered();
  const nx = list[0];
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

  return '<div class="screen">'+
    '<div class="top"><div><span class="hi-sub">'+greeting()+'</span><h1 class="hi-name">يا مصطفى</h1></div>'+
      '<div class="streak"><span class="f"><svg width="15" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S8.5 9 8.5 11A3.5 3.5 0 0 0 12 14.5" stroke="#FFB020" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 22a7 7 0 0 0 7-7c0-4-3-6.5-3-6.5" stroke="#FF5470" stroke-width="1.8" stroke-linecap="round"/></svg></span><b>'+streak()+'</b><i>يوم ورا يوم</i></div></div>'+
    '<a class="next" href="#/s/'+nx.id+'">'+
      '<div class="ringwrap">'+ring(pctOf(nx),66,6,COLORS[nx.id])+'</div>'+
      '<div class="lbl">امتحانك الجاي</div>'+
      '<div class="count">'+cdHtml(d)+'</div>'+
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

  const cta = (tab!=='learn' || true) && s.mcq.length
    ? '<div class="cta-fixed"><div class="inner"><a class="btn primary" href="#/s/'+s.id+'/quiz">ابدأ الاختبار · '+s.mcq.length+' سؤال</a></div></div>'
    : '';
  return '<div class="screen" style="'+vars(s.id)+'">'+
    '<div class="sbar"><button class="iconbtn" data-back="1">→</button><div class="tt">'+esc(s.title)+'</div>'+
      '<div style="width:42px"></div></div>'+
    '<div class="hero"><div class="row"><div><h1>'+esc(s.title)+'</h1>'+
      '<div class="date">'+examLabel(s.exam)+' · '+examTime(s.exam)+'</div></div>'+ring(pct,64,6)+'</div>'+
      '<div class="cd">'+cdHtml(d)+'</div>'+
      '<div class="stats"><div><b>'+s.mcq.length+'</b>اختيار</div><div><b>'+s.essays.length+'</b>مقالي</div>'+
        '<div><b>'+s.terms.length+'</b>مصطلح</div><div><b>'+(pg.mcq.best||0)+'</b>أحسن درجة</div></div></div>'+
    '<div class="chips">'+chips+'</div>'+
    '<div id="pane">'+body+'</div><div style="height:96px"></div></div>'+cta;
}

/* ================= LEARN ================= */
function viewLearn(s){
  const p = prog(s.id);
  let n = 0;
  const secs = s.sections.map((sec,si)=>{
    const chunks = sec.chunks.map((c)=>{
      n++;
      const isRead = p.read.indexOf(c.id) >= 0;
      const ideas = (c.idea||[]).map(x=>'<p'+dirOf(x)+'>'+esc(x)+'</p>').join('');
      const ex = c.example ? '<div class="ex">'+esc(c.example)+'</div>' : '';
      const checks = (c.checks||[]).map(ch=>{
        const opts = ch.options.map((o,oi)=>'<button class="o" data-check="'+ch.id+'" data-i="'+oi+'" data-correct="'+ch.correct+'" data-why="'+esc(ch.why||'')+'">'+esc(o)+'</button>').join('');
        return '<div class="chk"><div class="qq"'+dirOf(ch.q)+'>'+esc(ch.q)+'</div>'+opts+'</div>';
      }).join('');
      return '<div class="chunk" id="'+c.id+'"><div class="num">جزء '+n+'</div>'+ideas+ex+checks+
        '<div class="qtools"><button class="linkbtn" data-read="'+c.id+'">'+(isRead?'✓ قريته':'علّمه كمقروء')+'</button></div></div>';
    }).join('');
    return '<div class="sec-head"><div class="n">'+(si+1)+'</div><h2>'+esc(sec.title)+'</h2></div>'+chunks;
  }).join('');
  return '<div class="p small" style="margin:0 0 4px">'+esc(s.intro||'')+'</div>'+secs;
}

/* ================= TERMS ================= */
function viewTerms(s){
  if(UI.termsMode==='cards') return viewCards(s);
  const rows = s.terms.map(t=>'<div class="term"><div class="en">'+esc(t.en)+'</div>'+
    '<div class="ar">'+esc(t.ar)+'</div><div class="ln">'+esc(t.line)+'</div></div>').join('');
  const known = termsKnown(s);
  return '<div class="seg"><button data-tm="list" class="on">الجدول</button><button data-tm="cards">بطاقات التكرار</button></div>'+
    '<p class="small" style="margin:0 0 6px">'+s.terms.length+' مصطلح · عرفت '+known+' منهم</p>'+
    '<div class="list" style="gap:0">'+rows+'</div>';
}
function viewCards(s){
  const p = prog(s.id);
  const due = s.terms.map(t=>({t, box:(p.terms[t.id]&&p.terms[t.id].box)||0})).filter(x=>x.box<3).sort((a,b)=>a.box-b.box);
  const head = '<div class="seg"><button data-tm="list">الجدول</button><button data-tm="cards" class="on">بطاقات التكرار</button></div>';
  if(!due.length){
    return head+'<div class="empty"><h3>خلصت كل المصطلحات</h3><p>كل مصطلح عرفته ٣ مرات على التوالي خرج من القائمة. تقدر ترجع للجدول تراجعهم.</p></div>';
  }
  const card = due[0].t;
  return head+'<div class="flipwrap"><div class="small" style="display:flex;justify-content:space-between">'+
    '<span>فاضل '+due.length+' مصطلح</span><span>'+s.terms.length+' إجمالًا</span></div>'+
    '<button class="flip" id="flip"><div class="en">'+esc(card.en)+'</div><div class="tip">دوس تشوف المعنى</div></button>'+
    '<div class="trow"><button class="btn ok" data-grade="1">أعرفها</button><button class="btn no" data-grade="0">مش عارف</button></div>'+
    '<p class="small" style="text-align:center">اللي تعرفه بيبعد، واللي تغلط فيه بيرجع تاني.</p></div>';
}

/* ================= ESSAY ================= */
function viewEssay(s){
  if(!s.essays.length && !s.short.length){
    return '<div class="empty"><h3>مفيش أسئلة مقالية هنا</h3><p>بنك المادة دي كله اختيار من متعدد.</p></div>';
  }
  const p = prog(s.id);
  const one = (q, idx)=>{
    const draft = p.drafts[q.id] || '';
    const shown = UI.openId[q.id];
    const ans = (q.answer||[]).map(a=>'<p'+dirOf(a)+'>'+esc(a)+'</p>').join('');
    return '<div class="item"><div class="q"'+dirOf(q.q)+'>'+(idx+1)+'. '+esc(q.q)+'</div>'+
      '<textarea class="ta" data-draft="'+q.id+'" placeholder="اكتب إجابتك هنا الأول، وبعدين افتح النموذج وقارن.">'+esc(draft)+'</textarea>'+
      '<div class="tools"><button data-hint="'+q.id+'">تلميح</button><button data-open="'+q.id+'">'+(shown?'اقفل النموذج':'الإجابة النموذجية')+'</button></div>'+
      (UI.openId[q.id+'-hint'] ? '<p class="small" style="margin-top:8px">'+esc(q.hint||'')+'</p>' : '')+
      (shown ? '<div class="a">'+ans+'</div>' : '')+'</div>';
  };
  return '<p class="small" style="margin:0 0 12px">اكتب إجابتك الأول، وبعدين افتح النموذج وقارن. المكتوب بيتحفظ لوحده.</p>'+
    '<div class="list">'+s.essays.map(one).join('')+'</div>'+
    (s.short.length ? '<div class="sec-head"><div class="n">2</div><h2>أسئلة قصيرة</h2></div><div class="list">'+
      s.short.slice(0,40).map(one).join('')+'</div>' : '');
}

/* ================= REVIEW ================= */
function viewReview(s){
  const kinds = [['mcq','اختيار ('+s.mcq.length+')'],['essay','مقالي ('+s.essays.length+')'],['short','قصير ('+s.short.length+')'],['open','مفتوح ('+(s.open||[]).length+')']];
  const seg = '<div class="seg">'+kinds.map(([k,l])=>'<button data-rv="'+k+'"'+(UI.review===k?' class="on"':'')+'>'+l+'</button>').join('')+'</div>';
  let body = '';
  if(UI.review==='mcq'){
    body = '<div class="list">'+s.mcq.map((q,i)=>{
      const opts = q.options.map((o,oi)=>'<div class="'+(oi===q.correct?'a':'ln')+'" style="font-size:13px;margin-top:4px;'+(oi===q.correct?'':'color:#8A93A6')+'">'+(oi===q.correct?'✓ ':'')+esc(o)+'</div>').join('');
      return '<div class="item"><div class="q"'+dirOf(q.q)+'>'+(i+1)+'. '+esc(q.q)+'</div>'+(q.lecture?'<span class="lectag">'+esc(q.lecture)+'</span>':'')+opts+
        (q.why?'<p class="small" style="margin-top:8px;color:#9FEBC6">'+esc(q.why)+'</p>':'')+'</div>';
    }).join('')+'</div>';
  } else if(UI.review==='essay' || UI.review==='short'){
    const arr = UI.review==='essay' ? s.essays : s.short;
    body = '<div class="list">'+arr.map((q,i)=>'<div class="item"><div class="q"'+dirOf(q.q)+'>'+(i+1)+'. '+esc(q.q)+'</div>'+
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

function viewQuizStart(s){
  const n = s.mcq.length;
  const sizes = [20,50].filter(k=>k<n);
  const cards = sizes.map(k=>'<button class="lenopt" data-len="'+k+'"><b>'+k+'</b><span>سؤال عشوائي من البنك</span>'+(k===20?'<i>مقترح</i>':'')+'</button>').join('');
  return '<div class="screen" style="'+vars(s.id)+'">'+
    '<div class="sbar"><button class="iconbtn" data-close="1">✕</button><div class="tt">'+esc(s.title)+'</div><div style="width:42px"></div></div>'+
    '<h1 style="font-size:26px;font-weight:900;margin:8px 0 8px">اختار طول الاختبار</h1>'+
    '<p class="small" style="margin:0 0 18px">الأسئلة بتتسحب عشوائي من بنك المادة ('+n+' سؤال)، وكل مرة غير اللي قبلها. الإجابات مش بتظهر غير لما تسلّم.</p>'+
    cards +
    '<button class="lenopt full" data-len="'+n+'"><b>'+n+'</b><span>كل الأسئلة · امتحان كامل</span></button>'+
    '<p class="small" style="text-align:center;margin-top:16px">أحسن نتيجة قبل كده '+((prog(s.id).mcq.best)||0)+' من '+n+'</p></div>';
}

function startQuiz(s, k){
  const idx = s.mcq.map((_,i)=>i);
  for(let i=idx.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=idx[i]; idx[i]=idx[j]; idx[j]=t; }
  const list = idx.slice(0, Math.min(k, s.mcq.length)).map(i=>s.mcq[i]);
  QS[s.id] = { list:list, answers:list.map(()=>null), index:0, hint:false, submitted:false, prevBest: prog(s.id).mcq.best||0 };
  markLast(s.id,'quiz');
  rerender();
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
  const N = st.list.length;
  const q = st.list[st.index];
  const answered = st.answers.filter(a=>a!==null).length;
  const pct = Math.round((answered / N) * 100);
  const opts = q.options.map((o,i)=>{
    const picked = st.answers[st.index]===i;
    return '<button class="opt'+(picked?' picked':'')+'" data-pick="'+i+'" style="animation-delay:'+(i*45)+'ms">'+
      '<span class="bg">'+(LETTERS[i]||i+1)+'</span><span'+(dirOf(o)?' class="ltr"':'')+'>'+esc(o)+'</span></button>';
  }).join('');
  const last = st.index === N-1;
  return '<div class="screen quiz" style="'+vars(s.id)+'">'+
    '<div class="qtop"><button class="iconbtn" data-close="1">✕</button>'+
      '<div class="qprog"><i style="width:'+Math.max(3,pct)+'%"></i></div>'+
      '<div class="qcount"><b>'+(st.index+1)+'</b> / '+N+'</div></div>'+
    '<div class="qcard"><div class="qtag">'+esc(s.title)+'</div>'+
      '<p class="qtext"'+dirOf(q.q)+'>'+esc(q.q)+'</p>'+
      '<div class="opts">'+opts+'</div>'+
      '<div class="qtools"><button class="linkbtn" data-qhint="1">'+(st.hint?'اقفل التلميح':'تلميح')+'</button>'+
        '<span style="flex:1"></span><span class="small">جاوبت '+answered+' من '+N+'</span></div>'+
      (st.hint ? '<div class="qhint"><b>تلميح</b>'+esc(q.hint||'')+'</div>' : '')+
    '</div>'+
    '<div class="qnav">'+
      '<button class="btn ghost" data-qprev="1"'+(st.index===0?' disabled':'')+'>السابق</button>'+
      (last ? '<button class="btn primary" data-qsubmit="1">سلّم وشوف الدرجة</button>'
            : '<button class="btn primary" data-qnext="1">التالي</button>')+
    '</div></div>';
}

function viewResult(s, st){
  const n = st.list ? st.list.length : s.mcq.length;
  const list = st.list || s.mcq;
  const score = list.reduce((a,q,i)=> a + (st.answers[i]===q.correct?1:0), 0);
  const pct = Math.round((score/n)*100);
  const wrong = list.map((q,i)=>({q,i})).filter(x=>st.answers[x.i]!==x.q.correct);
  const R = 92, C = 2*Math.PI*R, off = C - (pct/100)*C;
  const head = pct>=90?'وحش، جاهز للامتحان':(pct>=75?'شغل حلو':(pct>=50?'محتاج مراجعة':'لسه بدري'));
  const sub = pct>=90?'جاهز للامتحان. ثبّت بمذاكرة خفيفة.':(pct>=75?'قريب جدًا. راجع اللي غلطت فيه وخلاص.':(pct>=50?'راجع الشرح في الأجزاء اللي غلطت فيها.':'متبدأش بالأسئلة، اقرأ الشرح الأول.'));
  const wrongHtml = wrong.slice(0,40).map(({q,i})=>
    '<div class="wrong"><p class="wq"'+dirOf(q.q)+'>'+(i+1)+'. '+esc(q.q)+'</p>'+(q.lecture?'<span class="lectag">'+esc(q.lecture)+'</span>':'')+
    '<p class="wa bad"'+dirOf(st.answers[i]!==null?q.options[st.answers[i]]:'')+'>إجابتك: '+(st.answers[i]===null?'سيبتها فاضية':esc(q.options[st.answers[i]]))+'</p>'+
    '<p class="wa ok"'+dirOf(q.options[q.correct])+'>الصح: '+esc(q.options[q.correct])+'</p>'+
    (q.why?'<p class="wy">'+esc(q.why)+'</p>':'')+'</div>').join('');
  return '<div class="screen" style="'+vars(s.id)+'">'+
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
    '</div>'+
    (wrong.length ? '<div class="wrongbox"><div class="sec-title"><h2>اللي غلطت فيه</h2><span>'+wrong.length+' سؤال</span></div>'+wrongHtml+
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

/* ================= ROUTER ================= */
let CUR = null;

function render(){
  const raw = location.hash.replace(/^#\/?/,'');
  const parts = raw.split('/').filter(Boolean);
  if(parts[0]==='s' && parts[1] && byId(parts[1])){
    const s = byId(parts[1]); CUR = s.id;
    const tab = parts[2] || 'learn';
    app.innerHTML = viewSubject(s, tab);
    if(tab==='quiz' && QS[s.id] && QS[s.id].submitted) countUp();
  } else {
    CUR = null;
    app.innerHTML = viewHome();
  }
  window.scrollTo({top:0,behavior:'instant'});
}

function rerender(){ render(); }

document.addEventListener('click', (e)=>{
  const el = e.target.closest('[data-tab],[data-back],[data-close],[data-tm],[data-rv],[data-read],[data-check],[data-grade],[data-open],[data-hint],[data-pick],[data-qprev],[data-qnext],[data-qsubmit],[data-qhint],[data-restart],[data-qa],[data-len]');
  if(!el) return;
  const d = el.dataset;
  const s = CUR ? byId(CUR) : null;

  if(d.tab && s){ go('#/s/'+s.id+'/'+d.tab); return; }
  if(d.back){ go('#/'); return; }
  if(d.close){ go('#/s/'+s.id); return; }
  if(d.qa){ go('#/s/'+s.id+'/review'); return; }
  if(d.tm){ UI.termsMode = d.tm; rerender(); return; }
  if(d.rv){ UI.review = d.rv; rerender(); return; }

  if(d.read && s){
    const p = prog(s.id); const i = p.read.indexOf(d.read);
    if(i>=0) p.read.splice(i,1); else p.read.push(d.read);
    save(); rerender(); return;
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

  if(d.grade && s){
    const p = prog(s.id);
    const due = s.terms.map(t=>({t,box:(p.terms[t.id]&&p.terms[t.id].box)||0})).filter(x=>x.box<3).sort((a,b)=>a.box-b.box);
    if(!due.length) return;
    const card = due[0].t; const ok = d.grade==='1';
    const prev = p.terms[card.id] || {box:0,right:0,wrong:0};
    p.terms[card.id] = { box: ok?Math.min(3,prev.box+1):0, right:prev.right+(ok?1:0), wrong:prev.wrong+(ok?0:1) };
    save(); rerender(); return;
  }

  if(d.open){ UI.openId[d.open] = !UI.openId[d.open]; rerender(); return; }
  if(d.hint){ UI.openId[d.hint+'-hint'] = !UI.openId[d.hint+'-hint']; rerender(); return; }

  if(d.len && s){ startQuiz(s, Number(d.len)); return; }
  if(d.pick && s){
    const st = QS[s.id]; if(!st) return;
    st.answers[st.index] = Number(d.pick);
    rerender(); return;
  }
  if(d.qhint && s){ const st=QS[s.id]; st.hint=!st.hint; rerender(); return; }
  if(d.qprev && s){ const st=QS[s.id]; st.index=Math.max(0,st.index-1); st.hint=false; rerender(); return; }
  if(d.qnext && s){ const st=QS[s.id]; st.index=Math.min(s.mcq.length-1,st.index+1); st.hint=false; rerender(); return; }
  if(d.qsubmit && s){
    const st=QS[s.id]; st.submitted=true;
    const score = st.list.reduce((a,q,i)=> a + (st.answers[i]===q.correct?1:0),0);
    const p = prog(s.id);
    p.mcq = { best: Math.max(p.mcq.best||0, score), total: st.list.length, last: score, attempts: (p.mcq.attempts||0)+1 };
    markToday(); markLast(s.id,'quiz'); save(); rerender(); countUp(); return;
  }
  if(d.restart && s){
    const len = QS[s.id] ? QS[s.id].list.length : 20;
    QS[s.id] = null; startQuiz(s, len); return;
  }
});

document.addEventListener('input', (e)=>{
  const t = e.target;
  if(t && t.dataset && t.dataset.draft && CUR){
    const p = prog(CUR); p.drafts[t.dataset.draft] = t.value; save();
  }
});

document.addEventListener('click', (e)=>{
  const f = e.target.closest('#flip');
  if(!f || !CUR) return;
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
