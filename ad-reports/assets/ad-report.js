/* TPU paid-ad report. Every client's ad report loads this one file.
   The page reads data.json from its own folder; the only thing that changes each month is that file. */
(function () {
  'use strict';
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var fmt = function (n) { return n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-US'); };
  var money = function (n) { return n == null || isNaN(n) ? '—' : '$' + Math.round(n).toLocaleString('en-US'); };
  var cpl = function (n) { return n == null || isNaN(n) ? '—' : '$' + n.toFixed(2); };
  var cpv = function (n) { return n == null || isNaN(n) ? '—' : '$' + (n < 0.1 ? n.toFixed(3) : n.toFixed(2)); };
  var mName = function (id) { var p = id.split('-'); return MONTHS[+p[1] - 1] + ' ' + p[0]; };
  var mShort = function (id) { return MONTHS[+id.split('-')[1] - 1].slice(0, 3); };
  var safeUrl = function (u) { return /^https?:\/\//i.test(u || '') ? u : ''; };
  var longDate = function (d) { var p = (d || '').split('-'); return p.length < 3 ? '' : MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; };

  function grp(p) {
    p = (p || '').toLowerCase();
    if (p.indexOf('acast') > -1) return 'acast';
    if (p.indexOf('short') > -1) return 'shorts';
    if (p.indexOf('youtube') > -1) return 'yt';
    if (p.indexOf('insta') > -1 && p.indexOf('meta') < 0) return 'insta';
    return 'meta';
  }
  var COLOR = { meta: 'var(--c-meta)', insta: 'var(--c-meta)', yt: 'var(--c-yt)', shorts: 'var(--c-short)', acast: 'var(--c-acast)' };
  var GROUPS = [['meta', 'Meta / Instagram'], ['yt', 'YouTube & Shorts'], ['acast', 'Acast audio']];
  var gOf = function (r) { return r.g === 'insta' ? 'meta' : r.g === 'shorts' ? 'yt' : r.g; };
  var rowCpl = function (r) { return r.cpl != null ? r.cpl : (r.lpv && r.spent ? r.spent / r.lpv : null); };

  var D, M, state = { view: 'overview' };

  function prep(d) {
    d.months.forEach(function (m) {
      m.t = { spent: 0, views: 0, lpv: 0, lpvSpent: 0, best: null };
      m.rows.forEach(function (r) {
        r.c = rowCpl(r); r.g = grp(r.platform); r.month = m.id;
        m.t.spent += r.spent || 0; m.t.views += r.views || 0; m.t.lpv += r.lpv || 0;
        if (r.lpv) m.t.lpvSpent += r.spent || 0;
        if (r.lpv && r.c != null && (m.t.best == null || r.c < m.t.best.c)) m.t.best = r;
      });
    });
    return d;
  }

  var ACC = 'var(--acc)', C_VIEWS = '#519FD1', C_LPV = '#C9A46A', C_CPL = '#7D8261';
  function HELP(t, b) { return '<span class="bphw"><button type="button" class="bphelp" aria-label="' + esc(t) + '">?</button><span class="bptip" role="tooltip"><b>' + esc(t) + '</b>' + b + '</span></span>'; }
  var TIP = {
    spent: ['Total spent', 'Everything paid for ads in this period, across Meta (Facebook and Instagram), YouTube, Shorts and Acast.'],
    views: ['Total views', 'How many times the ads were watched or played, added up across platforms. Each platform counts a view by its own rules, so compare ads within a platform before comparing across platforms.'],
    lpv: ['Landing page views', 'Someone clicked an ad and the landing page (the page that sends them on to the episode) fully loaded. It counts people who actually arrived, not just clicks. Only ads with this tracking are counted here; the rest show <i>Not reported</i>.'],
    cpl: ['Cost per landing page view', 'Money spent divided by landing page views, for the ads that tracked them. A lower number means each visit cost less.'],
    best: ['Best cost per landing page view', 'The cheapest single ad by cost per landing page view, among ads that tracked them.'],
    top: ['Most-viewed ad', 'The one ad with the most views. Views only compare fairly with other ads on the same platform.'],
    big: ['Biggest month', 'The month that brought the most landing page visitors from tracked ads.']
  };
  function stat(label, big, note, acc, hero, tc, tip) {
    return '<div class="card' + (hero ? ' hero' : tc ? ' typed' : '') + (tip ? ' hsec' : '') + '"' + (tc && !hero ? ' style="--tc:' + tc + '"' : '') + '>' + (tip ? HELP(tip[0], tip[1]) : '') + '<p class="lbl">' + (tc && !hero ? '<span class="dot"></span>' : '') + esc(label) + '</p><p class="big' + (acc ? ' acc' : '') + '">' + big + '</p>' + (note ? '<p class="note">' + esc(note) + '</p>' : '') + '</div>';
  }
  function extraStats(list, cls, tc) {
    if (!list || !list.length) return '';
    return '<div class="stats ' + (cls || '') + '">' + list.map(function (x) { return stat(x.label, esc(x.value), x.sub, false, false, tc); }).join('') + '</div>';
  }
  function platCards(rows) {
    var out = GROUPS.map(function (g) {
      var R = rows.filter(function (r) { return gOf(r) === g[0]; });
      if (!R.length) return '';
      var sp = 0, vw = 0, vwSp = 0, lp = 0, lpSp = 0;
      R.forEach(function (r) { sp += r.spent || 0; if (r.views) { vw += r.views; vwSp += r.spent || 0; } if (r.lpv) { lp += r.lpv; lpSp += r.spent || 0; } });
      var lines = [];
      if (vw) lines.push(['Views', fmt(vw)]);
      if (lp) lines.push(['Landing page views', fmt(lp)], ['Cost per landing page view', cpl(lpSp / lp)]);
      else if (vw) lines.push(['Cost per view', cpv(vwSp / vw)]);
      return '<div class="card typed" style="--tc:' + COLOR[g[0]] + '"><p class="lbl"><span class="dot"></span>' + g[1] + '</p><p class="big">' + money(sp) + '</p><p class="note">spent on ' + R.length + (R.length === 1 ? ' ad' : ' ads') + '</p>' +
        '<dl class="kv">' + lines.map(function (l) { return '<dt>' + l[0] + '</dt><dd>' + l[1] + '</dd>'; }).join('') + '</dl></div>';
    }).join('');
    return out ? '<div class="stats three">' + out + '</div>' : '';
  }
  function badge(r) { return '<span class="pb ' + r.g + '">' + esc(r.platform) + '</span>'; }
  function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }

  function bars(items, unit) {
    if (!items.length) return '';
    var mx = Math.max.apply(null, items.map(function (i) { return i.v; })) || 1;
    return items.map(function (i) {
      var w = i.v ? Math.max(1.5, i.v / mx * 100) : 0;
      return '<div class="bar"><div class="nm" title="' + esc(i.name) + '">' + esc(short(i.name, 64)) + '</div>' +
        '<div class="track"><div class="fill" style="width:' + w + '%;background:' + COLOR[i.g] + '"></div></div>' +
        '<div class="v">' + (i.v ? fmt(i.v) + ' <small>' + unit + '</small>' : '<small>pending</small>') + '</div></div>';
    }).join('');
  }

  function overview() {
    var T = { spent: 0, views: 0, lpv: 0, lpvSpent: 0 }, all = [];
    M.forEach(function (m) { T.spent += m.t.spent; T.views += m.t.views; T.lpv += m.t.lpv; T.lpvSpent += m.t.lpvSpent; all = all.concat(m.rows); });
    var best = null, topV = null, bigM = null;
    all.forEach(function (r) {
      if (r.lpv && r.c != null && (!best || r.c < best.c)) best = r;
      if (r.views && (!topV || r.views > topV.views)) topV = r;
    });
    M.forEach(function (m) { if (m.t.lpv && (!bigM || m.t.lpv > bigM.t.lpv)) bigM = m; });
    var first = M[0].id, last = M[M.length - 1].id, n = M.length;

    var h = '<p class="lede">Over <b>' + n + ' months</b>, <b>' + money(T.spent) + '</b> in paid ads delivered <b>' + fmt(T.views) + ' views</b> and <b>' + fmt(T.lpv) + ' landing page views</b>.</p>';
    h += '<section><div class="stats">' +
      stat('Total spent', money(T.spent), mShort(first) + ' – ' + mShort(last) + ' ' + last.split('-')[0], false, true, null, TIP.spent) +
      stat('Total views', fmt(T.views), 'YouTube, Meta, Shorts and audio', false, false, C_VIEWS, TIP.views) +
      stat('Landing page views', fmt(T.lpv), 'from ads with landing page tracking', false, false, C_LPV, TIP.lpv) +
      stat('Avg cost per landing page view', T.lpv ? cpl(T.lpvSpent / T.lpv) : '—', 'ads with landing page tracking', true, false, C_CPL, TIP.cpl) + '</div></section>';

    if (D.insights && D.insights.length) {
      h += '<section class="hsec">' + HELP('Where these come from', 'A short summary of what stood out in the numbers in this report.') + '<h2>Key takeaways</h2><p class="sub">What stood out across the campaign.</p><div class="takes">' + D.insights.map(function (i) {
        return '<div class="take"><h3>' + esc(i.title) + '</h3><p>' + esc(i.text) + '</p></div>';
      }).join('') + '</div></section>';
    }
    h += '<section class="hsec">' + HELP('How these are picked', 'The best result in each category across every month. Cost per landing page view only counts ads that tracked landing page views.') + '<h2>Highlights</h2><p class="sub">Best results across all months.</p><div class="stats">' +
      (best ? stat('Best cost per landing page view', '<span class="best">' + cpl(best.c) + '</span>', short(best.asset, 60) + ' · ' + mName(best.month), false, false, C_CPL, TIP.best) : '') +
      (topV ? stat('Most-viewed ad', fmt(topV.views), short(topV.asset, 60) + ' · ' + mName(topV.month), false, false, C_VIEWS, TIP.top) : '') +
      (bigM ? stat('Biggest month for landing page views', fmt(bigM.t.lpv), mName(bigM.id), false, false, C_LPV, TIP.big) : '') +
      (D.stats || []).map(function (x) { return stat(x.label, esc(x.value), x.sub, false, false, /listener|acast/i.test(x.label + ' ' + x.sub) ? COLOR.acast : ACC); }).join('') + '</div></section>';

    // spend by month, stacked by platform group
    var G = GROUPS, gm = gOf;
    h += '<section class="hsec">' + HELP('How this is counted', 'Each card adds up every ad on that platform. <b>Views</b> are plays of the ad, <b>cost per view</b> is spend divided by views, and <b>landing page views</b> are visits that came from the ad (tracked on some ads only).') + '<h2>By platform</h2><p class="sub">Totals for each place the ads ran.</p>' + platCards(all) + '</section>';
    var mx = Math.max.apply(null, M.map(function (m) { return m.t.spent; })) || 1;
    h += '<section class="hsec">' + HELP('How to read this', 'Each bar is one month of ad spend, split by platform. Hover a bar to see that month total.') + '<h2>Monthly spend</h2><p class="sub">Where the budget went each month.</p><div class="box"><div class="legend">' +
      G.map(function (g) { return '<span><i style="background:' + COLOR[g[0]] + '"></i>' + g[1] + '</span>'; }).join('') + '</div><div class="cols">' +
      M.map(function (m) {
        var sum = {}; m.rows.forEach(function (r) { sum[gm(r)] = (sum[gm(r)] || 0) + (r.spent || 0); });
        return '<div class="col" title="' + esc(mName(m.id)) + ': ' + money(m.t.spent) + '"><div class="tot">' + money(m.t.spent) + '</div><div class="stack" style="height:' + (m.t.spent / mx * 88) + '%">' +
          G.map(function (g) { return sum[g[0]] ? '<span class="seg" style="flex:' + sum[g[0]] + ';background:' + COLOR[g[0]] + '"></span>' : ''; }).join('') + '</div></div>';
      }).join('') + '</div><div class="mlabels">' + M.map(function (m) { return '<span>' + mShort(m.id) + '</span>'; }).join('') + '</div></div></section>';

    var top = all.filter(function (r) { return r.views; }).sort(function (a, b) { return b.views - a.views; }).slice(0, 10)
      .map(function (r) { return { name: mShort(r.month) + ' · ' + r.asset, v: r.views, g: r.g }; });
    h += '<section class="hsec">' + HELP('How these are picked', 'The ten ads with the most views across the campaign. Views are counted by each platform, so a YouTube view and a Meta view are not identical measures.') + '<h2>Top ads by views</h2><p class="sub">The ten most-viewed ads across the campaign.</p><div class="box">' + bars(top, 'views') + '</div></section>';

    h += '<section class="hsec">' + HELP('How to read this', 'Spend, views and landing page views for each month, newest first. <i>Not reported</i> means that month did not track landing page views. Select a month to see every ad.') + '<h2>Month by month</h2><p class="sub">Select a month for the ad-by-ad breakdown.</p><div class="tw"><table><thead><tr><th>Month</th><th class="num">Spent</th><th class="num">Views</th><th class="num">Landing page views</th><th class="num">Cost per LPV</th></tr></thead><tbody>' +
      M.slice().reverse().map(function (m) {
        return '<tr class="link" data-go="' + m.id + '"><td><a href="#' + m.id + '">' + mName(m.id) + '</a></td><td class="num">' + money(m.t.spent) + '</td><td class="num">' + fmt(m.t.views) + '</td>' + (m.t.lpv ? '<td class="num">' + fmt(m.t.lpv) + '</td><td class="num">' + cpl(m.t.lpvSpent / m.t.lpv) + '</td>' : '<td class="num nr" colspan="2">Not reported</td>') + '</tr>';
      }).join('') + '</tbody></table></div></section>';
    return h;
  }

  function month(m) {
    var h = '<section style="margin-top:32px"><h2>' + mName(m.id) + '</h2><p class="sub">Every ad that ran this month. Select an ad to open it.</p>';
    (m.notes || []).forEach(function (n) { h += '<p class="mnote">' + esc(n) + '</p>'; });
    h += '<div class="stats">' + stat('Spent', money(m.t.spent), '', false, true, null, TIP.spent) + stat('Views', fmt(m.t.views), '', false, false, C_VIEWS, TIP.views) + stat('Landing page views', m.t.lpv ? fmt(m.t.lpv) : '—', m.t.lpv ? 'tracked ads' : 'Not reported this month', false, false, C_LPV, TIP.lpv) +
      stat('Best cost per LPV', m.t.best ? '<span class="best">' + cpl(m.t.best.c) + '</span>' : '—', m.t.best ? short(m.t.best.asset, 44) : '', false, false, C_CPL, ['Best cost per LPV', TIP.best[1]]) + '</div></section>';

    h += '<section>' + platCards(m.rows) + '</section>';
    if (m.stats && m.stats.length) h += '<section>' + extraStats(m.stats, 'three', (function () { var g = {}; m.rows.forEach(function (r) { g[gOf(r)] = 1; }); var k = Object.keys(g); return k.length === 1 ? COLOR[k[0]] : ACC; })()) + '</section>';
    h += '<section class="hsec">' + HELP('Reading this table', '<ul><li><b>Views:</b> times the ad was watched or played.</li><li><b>Cost / view:</b> spent divided by views.</li><li><b>LPV:</b> landing page views, meaning people who clicked and the page loaded.</li><li><b>Cost / LPV:</b> spent divided by landing page views.</li><li><b>Not reported:</b> that ad did not track landing page views.</li><li><b>Logged as:</b> how the ad was labeled in our tracking sheet.</li></ul>') + '<h2>Ad by ad</h2><p class="sub">Costs and results for each ad.</p><div class="tw"><table><thead><tr><th>Platform</th><th>Ad</th><th class="num">Views</th><th class="num">Cost / view</th><th class="num">LPV</th><th class="num">Cost / LPV</th><th class="num">Spent</th></tr></thead><tbody>' +
      m.rows.map(function (r) {
        var u = safeUrl(r.link), u2 = safeUrl(r.link2);
        var nt = [];
        if (r.subs) nt.push(fmt(r.subs) + ' new subscribers (' + cpl(r.spent / r.subs) + ' each)');
        if (r.notes) nt.push(r.notes);
        return '<tr><td>' + badge(r) + '</td><td>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(r.asset) + '</a>' : esc(r.asset)) +
          (u2 ? '<a class="sm" href="' + esc(u2) + '" target="_blank" rel="noopener">Instagram</a>' : '') + (nt.length ? '<div class="rn">' + esc(nt.join(' · ')) + '</div>' : '') + (r.source ? '<div class="rn src">Logged as: ' + esc(r.source) + '</div>' : '') + '</td>' +
          '<td class="num">' + (r.views ? fmt(r.views) : '—') + '</td><td class="num">' + (r.views && r.spent ? cpv(r.spent / r.views) : '—') + '</td>' + (r.lpv ? '<td class="num">' + fmt(r.lpv) + '</td><td class="num">' + (r.c != null ? cpl(r.c) : '—') + '</td>' : '<td class="num nr" colspan="2">Not reported</td>') + '<td class="num"><b>' + money(r.spent) + '</b></td></tr>';
      }).join('') + '</tbody></table></div></section>';

    var A = m.rows.filter(function (r) { return r.lpv; }).sort(function (a, b) { return b.lpv - a.lpv; }).map(function (r) { return { name: r.asset, v: r.lpv, g: r.g }; });
    var B = m.rows.filter(function (r) { return !r.lpv; }).sort(function (a, b) { return (b.views || 0) - (a.views || 0); }).map(function (r) { return { name: r.asset, v: r.views || 0, g: r.g }; });
    if (A.length) h += '<section class="hsec">' + HELP('How this is counted', 'Visits to the landing page from each ad that had landing page tracking. A longer bar means more visits.') + '<h2>Landing page views by ad</h2><p class="sub">Visits to the landing page from ads with tracking.</p><div class="box">' + bars(A, 'LPV') + '</div></section>';
    if (B.length) h += '<section class="hsec">' + HELP('How this is counted', 'Ads without landing page tracking, ranked by how many times each was viewed.') + '<h2>Views by ad</h2><p class="sub">These ads report views only (no landing page tracking).</p><div class="box">' + bars(B, 'views') + '</div></section>';
    return h;
  }

  function placeTips() {
    document.addEventListener('mouseover', place); document.addEventListener('focusin', place);
    function place(e) {
      var w = e.target.closest && e.target.closest('.bphw'); if (!w) return;
      var t = w.querySelector('.bptip'); if (!t) return;
      t.style.left = ''; t.style.right = '0';
      var r = t.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      if (r.left < 8) { t.style.right = 'auto'; t.style.left = '0'; r = t.getBoundingClientRect(); if (r.right > vw - 8) t.style.left = (-(r.right - vw + 8)) + 'px'; }
    }
  }
  placeTips();

  function render() {
    var v = state.view, m = M.filter(function (x) { return x.id === v; })[0];
    if (!m) v = state.view = 'overview';
    $('monthChips').innerHTML = [['overview', 'Overview']].concat(M.map(function (x) { return [x.id, mShort(x.id)]; })).map(function (c) {
      return '<button class="chip" type="button" data-go="' + c[0] + '" aria-pressed="' + (c[0] === v) + '">' + c[1] + '</button>';
    }).join('');
    $('views').innerHTML = m ? month(m) : overview();
    printBar();
    $('period').textContent = m ? mName(m.id) : mShort(M[0].id) + ' – ' + mShort(M[M.length - 1].id) + ' ' + M[M.length - 1].id.split('-')[0];
  }

  var ICP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>';
  function printBar() {
    $('printBtns').innerHTML = '<button class="tool" type="button" data-print="page">' + ICP + (state.view === 'overview' ? 'This view' : 'This month') + '</button><button class="tool" type="button" data-print="all">' + ICP + 'Every month</button>';
  }
  function doPrint(kind) {
    if (kind === 'all') {
      $('print').innerHTML = overview() + M.map(function (m) { return '<div class="pg">' + month(m) + '</div>'; }).join('');
      document.body.classList.add('print-all');
      var done = function () { document.body.classList.remove('print-all'); $('print').innerHTML = ''; window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
    }
    window.print();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-print]') : null;
    if (b) doPrint(b.getAttribute('data-print'));
  });
  function go(v) { state.view = v; try { history.replaceState(null, '', '#' + v); } catch (e) { location.hash = v; } render(); window.scrollTo(0, 0); }

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-go]') : null;
    if (!el) return;
    if (e.target.closest('a')) e.preventDefault();
    go(el.getAttribute('data-go'));
  });
  window.addEventListener('hashchange', function () { state.view = location.hash.slice(1) || 'overview'; render(); });

  fetch('data.json?v=' + Date.now()).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    D = prep(d); M = D.months.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    document.title = D.client + ' · ' + D.title;
    $('badge').textContent = D.client;
    $('period').textContent = mShort(M[0].id) + ' – ' + mShort(M[M.length - 1].id) + ' ' + M[M.length - 1].id.split('-')[0];
    $('foot').textContent = 'Prepared by ' + D.preparedBy + (D.dataThrough ? ' · Data through ' + longDate(D.dataThrough) : '') + (D.reportDate ? ' · Updated ' + longDate(D.reportDate) : '');
    state.view = location.hash.slice(1) || 'overview';
    render();
  }).catch(function () { $('views').innerHTML = '<p class="msg">The report could not be loaded. Please refresh the page, or contact The Podcast Upload.</p>'; });
})();
