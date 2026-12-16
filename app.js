'use strict';

const KEY = 'study.progress.v1';
const app = document.getElementById('app');
let DATA = [];
let P = load();

function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
}
function save() {
    try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* private mode */ }
}
function prog(id) {
    if (!P[id]) P[id] = { read: [], mcq: { best: 0, total: 0, last: null, attempts: 0 }, essay: [], terms: {} };
    return P[id];
}
function dirOf(t) {
    const s = String(t || '');
    const lat = (s.match(/[A-Za-z]/g) || []).length;
    const ara = (s.match(/[\u0600-\u06FF]/g) || []).length;
    return lat > ara ? ' dir="ltr" style="text-align:left"' : '';
}
function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function daysLeft(iso) {
    return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}
function dayText(n) {
    if (n < 0) return 'خلص';
    if (n === 0) return 'النهاردة';
    if (n === 1) return 'بكرة';
    if (n === 2) return 'بعد بكرة';
    if (n <= 10) return 'فاضل ' + n + ' أيام';
    return 'فاضل ' + n + ' يوم';
}
function dayPill(n) {
    if (n < 0) return 'pill muted';
    if (n <= 3) return 'pill warn';
    if (n <= 7) return 'pill soon';
    return 'pill';
}
function examLabel(iso) {
    try {
        return new Date(iso).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return iso.slice(0, 10); }
}
function chunksOf(s) {
    return s.sections.reduce((n, sec) => n + sec.chunks.length, 0);
}
const ACCENT = { internet: '#1f6f5c', costing: '#7a5c2e', creative: '#3f5d8a', marketing: '#8a4b52', english: '#4a6b4f' };
function ordered() {
    return DATA.slice().sort((a, b) => new Date(a.exam) - new Date(b.exam));
}

function skeleton() {
    app.innerHTML = `<div class="masthead"><span class="eyebrow">مذاكرة</span><h1>ذاكر الخمس مواد من هنا</h1></div>
        <div class="label"><h2>المواد</h2></div>
        <div class="skeleton"><div class="sk"></div><div class="sk"></div><div class="sk"></div></div>`;
}

/* ---------- home ---------- */
function renderHome() {
    const list = ordered().map((s) => {
        const p = prog(s.id);
        const left = daysLeft(s.exam);
        const total = chunksOf(s);
        const pct = total ? Math.round((p.read.length / total) * 100) : 0;
        const body = s.ready
            ? `<div class="card-body">
                 <div class="meter"><div class="bar"><i style="width:${pct}%"></i></div><span>${pct ? pct + "%" : "لسه مبدأتش"}</span></div>
                 <div class="card-foot">
                    <span>قرأت <b>${p.read.length}</b> من <b>${total}</b> جزء</span>
                    ${s.mcq.length ? `<span>أحسن درجة <b>${p.mcq.best}</b> من <b>${s.mcq.length}</b></span>` : `<span><b>${(s.essays||[]).length + (s.short||[]).length + (s.open||[]).length}</b> سؤال مفتوح</span>`}
                 </div>
               </div>`
            : `<div class="card-body"><div class="card-foot"><span>المحتوى بيتجهز</span></div></div>`;
        return `<a class="card" style="--c:${ACCENT[s.id] || "var(--line)"}" href="#/s/${s.id}/learn">
            <div class="card-top">
                <span><span class="card-title">${esc(s.title)}</span><span class="card-when">${examLabel(s.exam)}</span></span>
                <span class="${dayPill(left)}">${dayText(left)}</span>
            </div>
            ${body}
        </a>`;
    }).join('');

    app.innerHTML = `<div class="masthead">
        <span class="eyebrow">مذاكرة</span>
        <h1>ذاكر الخمس مواد من هنا</h1>
        <p class="lede">كل مادة فيها شرح بالعامية، ومصطلحات، وأسئلة سريعة بعد كل جزء، واختبار بنمط الامتحان، ووضع مراجعة. اختار المادة وابدأ.</p>
    </div>
    <div class="label"><h2>المواد</h2><span>مرتبة بأقرب امتحان</span></div>
    <div class="cards">${list}</div>
    <div class="label"><h2>إزاي تستخدمه</h2></div>
    <div class="how">
        <p><strong>اقرأ جزء صغير، وبعدها جاوب.</strong> كل جزء وراه سؤالين تلاتة عشان يثبت. متكملش قبل ما تجاوب.</p>
        <p><strong>الاختبار زي الامتحان.</strong> مش بيوريك الإجابة وانت بتحل. تسلم، تاخد درجتك ونسبتك، وتشوف كل غلط مع الإجابة الصح وسببها.</p>
        <p><strong>تقدمك محفوظ على الجهاز.</strong> تقدر تقفل وترجع تكمل من نفس المكان.</p>
    </div>
    <footer class="foot">الأسئلة والمصطلحات متجمعة من ملفات الكلية وبنوك الأسئلة.</footer>`;
    window.scrollTo(0, 0);
}

/* ---------- subject shell ---------- */
const TABS = [
    ['learn', 'الشرح'],
    ['terms', 'المصطلحات'],
    ['quiz', 'اختيار من متعدد'],
    ['essay', 'المقالي'],
    ['review', 'مراجعة'],
];

function renderSubject(s, tab) {
    const left = daysLeft(s.exam);
    const p = prog(s.id);
    const total = chunksOf(s);
    const tabs = TABS.map(([id, label]) => `<a class="tab ${tab === id ? 'on' : ''}" href="#/s/${s.id}/${id}" ${tab === id ? 'aria-current="page"' : ''}>${label}</a>`).join('');
    const summary = s.ready
        ? `<div class="chips">
             <span class="chip"><b>${examLabel(s.exam)}</b></span>
             <span class="chip">من 1 لـ 3 العصر</span>
             <span class="chip">${p.read.length} من ${total} جزء</span>
             <span class="chip"><b>${s.mcq.length}</b> اختيار من متعدد</span>
           </div>`
        : `<div class="chips"><span class="chip"><b>${examLabel(s.exam)}</b></span><span class="chip">من 1 لـ 3 العصر</span></div>`;

    app.innerHTML = `<a class="crumb" href="#/">→ كل المواد</a>
        <header class="subject-head">
            <h1>${esc(s.title)}</h1>
            ${summary}
            <p class="intro">${esc(s.intro)}</p>
        </header>
        ${s.ready ? `<nav class="tabs" aria-label="أقسام المادة">${tabs}</nav>` : ''}
        <div id="tabbody"></div>
        <footer class="foot">آخر تحديث للمحتوى: 16 ديسمبر 2026</footer>`;

    const body = document.getElementById('tabbody');
    if (!s.ready) {
        body.innerHTML = `<div class="empty">
            <h3>المحتوى بيتجهز</h3>
            <p>المادة دي بتتجهز من ملفات الكلية. هتلاقي هنا الشرح والمصطلحات والاختبارات بنفس الشكل، وأول ما تجهز هتلاقيها مفتوحة.</p>
        </div>`;
        window.scrollTo(0, 0);
        return;
    }
    if (tab === 'learn') renderLearn(s, body);
    else if (tab === 'terms') renderTerms(s, body);
    else if (tab === 'quiz') renderQuiz(s, body);
    else if (tab === 'essay') renderEssay(s, body);
    else renderReview(s, body);
    window.scrollTo(0, 0);
}

/* ---------- learn ---------- */
function renderLearn(s, body) {
    const p = prog(s.id);
    const total = chunksOf(s);
    const pct = total ? Math.round((p.read.length / total) * 100) : 0;
    const chips = s.sections.map((sec, si) => {
        const done = sec.chunks.every((c) => p.read.includes(c.id));
        return `<button type="button" class="secchip ${done ? 'done' : ''}" data-goto="${si}">${esc(sec.title)}</button>`;
    }).join('');
    const sections = s.sections.map((sec, si) => {
        const chunks = sec.chunks.map((c) => {
            const read = p.read.includes(c.id);
            const idea = c.idea.map((t) => `<p class="p">${esc(t)}</p>`).join('');
            const ex = c.example ? `<div class="example"><span>مثال من الحياة</span><p>${esc(c.example)}</p></div>` : '';
            const checks = (c.checks || []).length
                ? `<div class="checks"><div class="checks-label">جرّب حالك</div>${c.checks.map((q) => quickCheck(q)).join('')}</div>`
                : '';
            return `<div class="chunk">
                ${c.title ? `<h4 class="chunk-title">${esc(c.title)}</h4>` : ''}
                <div class="prose">${idea}${ex}</div>
                ${checks}
                <button type="button" class="mark ${read ? 'on' : ''}" data-read="${c.id}">${read ? 'قرأته ✓' : 'علّم إنك قرأته'}</button>
            </div>`;
        }).join('');
        return `<div class="sec ${si === 0 ? 'open' : ''}" id="sec-${si}">
            <button type="button" class="sec-head" data-sec="${si}"><span>${esc(sec.title)}</span><span class="sec-count">${sec.chunks.length} أجزاء</span></button>
            <div class="sec-body">${chunks}</div>
        </div>`;
    }).join('');

    body.innerHTML = `<div class="meter" style="margin-bottom:16px">
            <div class="bar"><i style="width:${pct}%"></i></div>
            <span>${p.read.length} من ${total} جزء</span>
        </div>
        <div class="secbar">${chips}</div>
        <div class="acc">${sections}</div>`;

    body.querySelectorAll('.sec-head').forEach((btn) => {
        btn.addEventListener('click', () => btn.parentElement.classList.toggle('open'));
    });
    body.querySelectorAll('[data-goto]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const i = btn.getAttribute('data-goto');
            const sec = body.querySelector('#sec-' + i);
            if (sec) {
                sec.classList.add('open');
                const y = sec.getBoundingClientRect().top + window.scrollY - 64;
                window.scrollTo({ top: y, behavior: 'smooth' });
            }
        });
    });
    body.querySelectorAll('[data-read]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-read');
            const pp = prog(s.id);
            if (!pp.read.includes(id)) { pp.read.push(id); save(); }
            btn.classList.add('on');
            btn.textContent = 'قرأته ✓';
            const counter = body.querySelector('.meter span');
            if (counter) counter.textContent = pp.read.length + ' من ' + total + ' جزء';
            const fill = body.querySelector('.meter .bar i');
            if (fill) fill.style.width = Math.round((pp.read.length / total) * 100) + '%';
        });
    });
    body.querySelectorAll('.qc').forEach((box) => {
        const q = JSON.parse(box.getAttribute('data-q'));
        box.querySelectorAll('.opt').forEach((opt, i) => {
            opt.addEventListener('click', () => {
                if (box.getAttribute('data-done')) return;
                box.setAttribute('data-done', '1');
                const right = i === q.correct;
                box.querySelectorAll('.opt').forEach((o, j) => {
                    if (j === q.correct) o.classList.add('right');
                    else if (j === i) o.classList.add('wrong');
                    o.disabled = true;
                });
                const fb = document.createElement('p');
                fb.className = 'fb ' + (right ? 'right' : 'wrong');
                fb.textContent = (right ? 'صح. ' : 'لأ. ') + q.why;
                box.appendChild(fb);
            });
        });
    });
}

function quickCheck(q) {
    const opts = q.options.map((o) => `<button type="button" class="opt"${dirOf(o)}>${esc(o)}</button>`).join('');
    return `<div class="qc" data-q="${esc(JSON.stringify(q))}"><p class="qc-q"${dirOf(q.q)}>${esc(q.q)}</p><div class="opts">${opts}</div></div>`;
}

/* ---------- terms ---------- */
function renderTerms(s, body) {
    const p = prog(s.id);
    const boxes = p.terms;
    const known = s.terms.filter((t) => ((boxes[t.id] && boxes[t.id].box) || 0) >= 3).length;
    const rows = s.terms.map((t) => `<tr><td><bdi class="en">${esc(t.en)}</bdi></td><td>${esc(t.ar)}</td><td>${esc(t.line)}</td></tr>`).join('');
    body.innerHTML = `<div class="switch"><button type="button" class="tab on" data-mode="list">الجدول</button><button type="button" class="tab" data-mode="cards">بطاقات التكرار</button></div>
        <div id="termsbody">
            <div class="table-wrap"><table class="table"><thead><tr><th>المصطلح</th><th>المعنى</th><th>سطر تكرره</th></tr></thead><tbody>${rows}</tbody></table></div>
            <p class="p small" style="margin-top:12px">اقرأ العمود الأول بالإنجليزي، وبعدين العربي، وبعدين السطر الأخير اللي بتقوله لنفسك.</p>
        </div>`;

    body.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            body.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('on'));
            btn.classList.add('on');
            if (btn.getAttribute('data-mode') === 'list') renderTerms(s, body);
            else renderCards(s, body.querySelector('#termsbody'));
        });
    });
}

function renderCards(s, box) {
    const p = prog(s.id);
    const due = s.terms
        .map((t) => ({ t, box: (p.terms[t.id] && p.terms[t.id].box) || 0 }))
        .filter((x) => x.box < 3)
        .sort((a, b) => a.box - b.box);
    if (!due.length) {
        box.innerHTML = `<div class="empty"><h3>خلصت كل المصطلحات</h3><p>راجعهم تاني بعد شوية، أو افتح الاختبار.</p></div>`;
        return;
    }
    const card = due[0].t;
    box.innerHTML = `<div class="cards2">
        <div class="cards-top"><span>فاضل ${due.length} مصطلح</span><span>${s.terms.length} إجمالًا</span></div>
        <button type="button" class="flip" id="flip"><span class="flip-en"><bdi>${esc(card.en)}</bdi></span><span class="flip-hint">دوس تشوف المعنى</span></button>
        <div class="cards-actions"><button type="button" class="btn ok" data-ok="1">أعرفها</button><button type="button" class="btn" data-ok="0">مش عارف</button></div>
        <p class="p small">اللي بتقول عليه "أعرفها" بيبعد شوية، واللي بتغلط فيه بيرجع. لما تعرفه 3 مرات على التوالي بيخرج من القائمة.</p>
    </div>`;
    const flip = box.querySelector('#flip');
    let shown = false;
    flip.addEventListener('click', () => {
        shown = !shown;
        flip.classList.toggle('back', shown);
        flip.innerHTML = shown
            ? `<span class="flip-ar">${esc(card.ar)}</span><span class="flip-line">${esc(card.line)}</span>`
            : `<span class="flip-en"><bdi>${esc(card.en)}</bdi></span><span class="flip-hint">دوس تشوف المعنى</span>`;
    });
    box.querySelectorAll('[data-ok]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const ok = btn.getAttribute('data-ok') === '1';
            const pp = prog(s.id);
            const prev = pp.terms[card.id] || { box: 0, right: 0, wrong: 0 };
            pp.terms[card.id] = { box: ok ? Math.min(3, prev.box + 1) : 0, right: prev.right + (ok ? 1 : 0), wrong: prev.wrong + (ok ? 0 : 1) };
            save();
            renderCards(s, box);
        });
    });
}

/* ---------- mcq quiz (behaviour unchanged) ---------- */
const quizState = {};

function renderQuiz(s, body) {
    if (!s.mcq.length) {
        const hasOther = (s.open || []).length + (s.essays || []).length + (s.short || []).length;
        body.innerHTML = `<div class="empty"><h3>المادة دي مفيهاش اختيار من متعدد</h3><p>${hasOther ? 'بنك أسئلتها كله أسئلة مفتوحة ومقالية. تلاقيها في تبويب المقالي وفي المراجعة.' : 'مفيش أسئلة محمّلة للمادة دي.'}</p></div>`;
        return;
    }
    const p = prog(s.id);
    if (!quizState[s.id]) {
        quizState[s.id] = { answers: s.mcq.map(() => null), index: 0, hint: false, submitted: false, prevBest: p.mcq.best };
    }
    const st = quizState[s.id];

    if (st.submitted) {
        const score = s.mcq.reduce((n, q, i) => n + (st.answers[i] === q.correct ? 1 : 0), 0);
        const pct = Math.round((score / s.mcq.length) * 100);
        const wrong = s.mcq.map((q, i) => ({ q, i })).filter((x) => st.answers[x.i] !== x.q.correct);
        const wrongHtml = wrong.map(({ q, i }) => `<div class="wrong">
            <p class="wrong-q">${i + 1}. ${esc(q.q)}</p>
            <p class="wrong-yours">إجابتك: ${st.answers[i] === null ? 'سيبتها فاضية' : esc(q.options[st.answers[i]])}</p>
            <p class="wrong-right">الصح: ${esc(q.options[q.correct])}</p>
            ${q.why ? `<p class="wrong-why">${esc(q.why)}</p>` : ''}</div>`).join('');
        body.innerHTML = `<div class="score"><span class="score-num">${pct}%</span><span class="score-sub">${score} من ${s.mcq.length} — أحسن نتيجة قبل كده ${st.prevBest || 0} من ${s.mcq.length}</span></div>
            ${wrong.length ? `<p class="lead">اللي غلطت فيه (${wrong.length}):</p>${wrongHtml}` : `<div class="done-box">كله صح. لو عايز تتأكد إنك مش بتحفظ الشكل، اعمله تاني بعد شوية.</div>`}
            <p style="margin-top:16px"><button type="button" class="btn primary" id="restart">ابدأ الاختبار من الأول</button></p>`;
        document.getElementById('restart').addEventListener('click', () => {
            quizState[s.id] = { answers: s.mcq.map(() => null), index: 0, hint: false, submitted: false, prevBest: prog(s.id).mcq.best };
            renderQuiz(s, body);
        });
        return;
    }

    const q = s.mcq[st.index];
    const answered = st.answers.filter((a) => a !== null).length;
    const opts = q.options.map((o, i) => `<button type="button" class="opt ${st.answers[st.index] === i ? 'picked' : ''}"${dirOf(o)} data-pick="${i}">${esc(o)}</button>`).join('');
    body.innerHTML = `<div class="quiz-top"><span>سؤال ${st.index + 1} من ${s.mcq.length}</span><span>جاوبت ${answered}</span></div>
        <div class="bar"><i style="width:${(answered / s.mcq.length) * 100}%"></i></div>
        <div class="q"><p class="q-text"${dirOf(q.q)}>${esc(q.q)}</p><div class="opts">${opts}</div>
            <div class="q-tools"><button type="button" class="link-btn" id="hintbtn">${st.hint ? 'اخفي الهينت' : 'هينت'}</button></div>
            ${st.hint ? `<p class="hint">${esc(q.hint)}</p>` : ''}
        </div>
        <div class="quiz-nav">
            <button type="button" class="btn" id="prev" ${st.index === 0 ? 'disabled' : ''}>السابق</button>
            ${st.index < s.mcq.length - 1
                ? `<button type="button" class="btn primary" id="next">التالي</button>`
                : `<button type="button" class="btn primary" id="submit">سلّم وشوف الدرجة</button>`}
        </div>
        ${st.index === s.mcq.length - 1 && answered < s.mcq.length ? `<p class="warn">فيه ${s.mcq.length - answered} سؤال لسه من غير إجابة. تقدر ترجع ليهم قبل التسليم.</p>` : ''}`;

    body.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
        st.answers[st.index] = Number(b.getAttribute('data-pick'));
        renderQuiz(s, body);
    }));
    document.getElementById('hintbtn').addEventListener('click', () => { st.hint = !st.hint; renderQuiz(s, body); });
    const prev = document.getElementById('prev');
    if (prev) prev.addEventListener('click', () => { st.index -= 1; st.hint = false; renderQuiz(s, body); });
    const next = document.getElementById('next');
    if (next) next.addEventListener('click', () => { st.index += 1; st.hint = false; renderQuiz(s, body); });
    const submit = document.getElementById('submit');
    if (submit) submit.addEventListener('click', () => {
        st.submitted = true;
        const score = s.mcq.reduce((n, item, i) => n + (st.answers[i] === item.correct ? 1 : 0), 0);
        const pp = prog(s.id);
        pp.mcq = { best: Math.max(pp.mcq.best, score), total: s.mcq.length, last: score, attempts: pp.mcq.attempts + 1 };
        save();
        renderQuiz(s, body);
    });
}

/* ---------- essay ---------- */
const essayShown = {};
const essayHint = {};

function renderEssay(s, body) {
    if (!s.essays.length) {
        body.innerHTML = `<div class="empty"><h3>مفيش أسئلة مقالية طويلة</h3><p>أسئلة المادة دي كلها اختيار من متعدد أو إجابات قصيرة. الإجابات القصيرة موجودة في تبويب المراجعة.</p></div>`;
        return;
    }
    const p = prog(s.id);
    const items = s.essays.map((e, i) => {
        const shown = (essayShown[s.id] || []).includes(e.id);
        const hint = (essayHint[s.id] || []).includes(e.id);
        const done = p.essay.includes(e.id);
        return `<div class="essay ${done ? 'done' : ''}">
            <p class="essay-q"${dirOf(e.q)}>${i + 1}. ${esc(e.q)}</p>
            <textarea class="ta" rows="3" placeholder="اكتب إجابتك هنا في نقط"></textarea>
            <div class="essay-tools">
                <button type="button" class="link-btn" data-hint="${e.id}">${hint ? 'اخفي الهينت' : 'هينت'}</button>
                <button type="button" class="link-btn" data-show="${e.id}">${shown ? 'اخفي الإجابة' : 'الإجابة النموذجية'}</button>
                <button type="button" class="link-btn ${done ? 'done' : ''}" data-done="${e.id}">${done ? 'اتقفلت ✓' : 'أنا عارفها'}</button>
            </div>
            ${hint ? `<p class="hint">${esc(e.hint)}</p>` : ''}
            ${shown ? `<ul class="answer">${e.answer.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
        </div>`;
    }).join('');
    body.innerHTML = `<p class="p small" style="max-width:36rem">اكتب إجابتك الأول، وبعدها افتح الإجابة النموذجية وقارن. متفتحهاش قبل ما تكتب.</p>
        <div class="essays">${items}</div>
        <p class="lead">قفلت ${p.essay.length} من ${s.essays.length} سؤال.</p>`;

    body.querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => {
        const id = b.getAttribute('data-show');
        essayShown[s.id] = essayShown[s.id] || [];
        essayShown[s.id] = essayShown[s.id].includes(id) ? essayShown[s.id].filter((x) => x !== id) : essayShown[s.id].concat(id);
        renderEssay(s, body);
    }));
    body.querySelectorAll('[data-hint]').forEach((b) => b.addEventListener('click', () => {
        const id = b.getAttribute('data-hint');
        essayHint[s.id] = essayHint[s.id] || [];
        essayHint[s.id] = essayHint[s.id].includes(id) ? essayHint[s.id].filter((x) => x !== id) : essayHint[s.id].concat(id);
        renderEssay(s, body);
    }));
    body.querySelectorAll('[data-done]').forEach((b) => b.addEventListener('click', () => {
        const id = b.getAttribute('data-done');
        const pp = prog(s.id);
        if (!pp.essay.includes(id)) { pp.essay.push(id); save(); }
        renderEssay(s, body);
    }));
}

/* ---------- review ---------- */
function renderReview(s, body) {
    const mcq = s.mcq.map((q) => `<li class="rv">
        <p class="rv-q"${dirOf(q.q)}>${esc(q.q)}</p>
        <ul class="rv-opts">${q.options.map((o, i) => `<li class="${i === q.correct ? 'right' : ''}"${dirOf(o)}>${esc(o)}</li>`).join('')}</ul>
        <p class="rv-why">${esc(q.why)}</p></li>`).join('');
    const essays = s.essays.map((e) => `<li class="rv">
        <p class="rv-q">${esc(e.q)}</p>
        <ul class="answer">${e.answer.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></li>`).join('');
    const shortHtml = (s.short || []).map((e) => `<li class="rv">
        <p class="rv-q"${dirOf(e.q)}>${esc(e.q)}</p>
        <ul class="answer">${e.answer.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></li>`).join('');
    const openHtml = (s.open || []).map((e) => `<li class="rv">
        <p class="rv-q"${dirOf(e.q)}>${esc(e.q)}</p>
        <p class="rv-why">من غير إجابة نموذجية.</p></li>`).join('');
    body.innerHTML = `<p class="p small" style="max-width:36rem">هنا الإجابة ظاهرة على طول عشان تراجع بسرعة. لو عايز تجرب نفسك، افتح تبويب الاختبار.</p>
        <div class="label"><h2>اختيار من متعدد</h2><span>${s.mcq.length} سؤال</span></div>
        <ol class="rv-list">${mcq}</ol>
        ${s.essays.length ? `<div class="label"><h2>مقالي</h2><span>${s.essays.length} سؤال</span></div><ol class="rv-list">${essays}</ol>` : ''}
        ${(s.short || []).length ? `<div class="label"><h2>أسئلة قصيرة بإجاباتها</h2><span>${s.short.length} سؤال</span></div><ol class="rv-list">${shortHtml}</ol>` : ''}
        ${(s.open || []).length ? `<div class="label"><h2>أسئلة مفتوحة</h2><span>${s.open.length} سؤال</span></div><p class="p small" style="max-width:36rem">الأسئلة دي من بنك الكلية ومفيش ليها إجابة نموذجية في الملف الأصلي، فهي للمراجعة والمناقشة بس ومش بتدخل في الاختبار.</p><ol class="rv-list">${openHtml}</ol>` : ''}`;
}

/* ---------- router ---------- */
function route() {
    const hash = location.hash.replace(/^#\/?/, '');
    const parts = hash.split('/').filter(Boolean);
    if (parts[0] === 's' && parts[1]) {
        const s = DATA.find((x) => x.id === parts[1]);
        if (s) { renderSubject(s, parts[2] || 'learn'); return; }
    }
    renderHome();
}

function init() {
    skeleton();
    fetch('data.json', { cache: 'no-cache' }).then((r) => r.json()).then((data) => {
        DATA = data;
        window.addEventListener('hashchange', route);
        route();
    }).catch(() => {
        app.innerHTML = `<div class="empty"><h3>المحتوى مش راضي يتحمّل</h3><p>جرب تعمل تحديث للصفحة.</p></div>`;
    });
}
init();
