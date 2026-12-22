/* ذاكر — شريط «ميوز» الموحّد: عنوان ضخم + 3 كروت أرقام + شريط تقدم + كارت يومك الحالي */
(function () {
  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) { return ''; }
  }
  function daysLeft(iso) {
    var ms = new Date(iso).getTime() - Date.now();
    return Math.ceil(ms / 86400000);
  }
  function build() {
    var S = window.S;
    if (!S || !S.exam) return;
    var wrap = document.querySelector('.wrap');
    var tabs = document.getElementById('tabs');
    if (!wrap || !tabs || document.getElementById('muse-band')) return;

    var N = (S.sections || []).length;
    var qs = (S.mcq || []).length + (S.essays || []).length + (S.open || []).length;
    var d = daysLeft(S.exam);
    var done = 0;
    try { if (window.P && P.done) { for (var i = 1; i <= N; i++) if (P.done[i]) done++; } } catch (e) {}
    var pct = N ? Math.round((done / N) * 100) : 0;

    var band = document.createElement('div');
    band.id = 'muse-band';
    band.className = 'muse-band';
    band.innerHTML =
      '<div class="muse-eyebrow">مذاكرة · ليلة الامتحان</div>' +
      '<h1 class="muse-h1">' + (S.title || '') + '</h1>' +
      '<div class="muse-sub">' + (S.intro || '').slice(0, 150) + '</div>' +
      '<div class="muse-stats">' +
        '<div class="muse-stat"><b>' + (d > 0 ? d : 0) + '</b><span>يوم متبقي</span></div>' +
        '<div class="muse-stat"><b>' + N + '</b><span>فصل</span></div>' +
        '<div class="muse-stat"><b>' + qs + '</b><span>سؤال</span></div>' +
      '</div>' +
      '<div class="muse-prog"><div class="muse-prog-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="muse-prog-lbl">خلصت ' + done + ' من ' + N + ' فصول · ' + pct + '%</div></div>' +
      '<div class="muse-today">' +
        '<div class="muse-today-h">الامتحان: ' + fmtDate(S.exam) + '</div>' +
        '<div class="muse-today-b">' + (S.examNote || 'افتح تاب الخطة وشوف مذاكرة النهاردة بالساعات.') + '</div>' +
        '<button class="muse-btn" type="button">ابدأ مذاكرة النهاردة</button>' +
      '</div>';
    var topbar = wrap.querySelector('.top');
    if (topbar && topbar.parentNode === wrap) wrap.insertBefore(band, topbar.nextSibling);
    else tabs.parentNode.insertBefore(band, tabs);

    var btn = band.querySelector('.muse-btn');
    btn.addEventListener('click', function () {
      var t = document.querySelector('[data-t=plan]') || document.querySelector('[data-t=start]');
      if (t) t.click();
      window.scrollTo({ top: band.offsetHeight + 40, behavior: 'smooth' });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
