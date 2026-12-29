/* BESPOKE SKIN — core application
   Storage, navigation, home page helpers, product artwork, and the 50-question skin analysis.
   No external network requests. Everything runs from this folder. */
window.BS = (function () {
  'use strict';
  var D = window.BS_DATA;
  var BS = {};

  var KEYS = {
    draft: 'bs_draft_v1',
    draftPhoto: 'bs_draft_photo_v1_',
    subIndex: 'bs_sub_index_v1',
    subPrefix: 'bs_sub_v1_',
    settings: 'bs_settings_v1',
    catalog: 'bs_catalog_v1',
    sampleSel: 'bs_sample_sel_v1'
  };

  /* ------------------------------------------------------------------ utilities */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function uid(prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function scrollToEl(sel) {
    try {
      var el = $(sel);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) {
      try { var el2 = $(sel); if (el2) el2.scrollIntoView(); } catch (e2) {}
    }
  }

  /* ------------------------------------------------------------------ storage */
  function store(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function persist(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      toast('This device\u2019s storage is full. Please remove an uploaded photo and try again.');
      return false;
    }
  }
  function drop(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
  }

  function getSettings() {
    var saved = store(KEYS.settings, null) || {};
    var def = clone(D.DEFAULT_SETTINGS);
    var out = Object.assign({}, def, saved);
    out.shippingRates = Object.assign({}, def.shippingRates, saved.shippingRates || {});
    Object.keys(def.shippingRates).forEach(function (rc) {
      var row = out.shippingRates[rc];
      if (!Array.isArray(row) || row.length !== 5) out.shippingRates[rc] = def.shippingRates[rc].slice();
    });
    if (!out.password) out.password = def.password;
    if (!(Number(out.packagingAllowanceGrams) >= 0)) out.packagingAllowanceGrams = def.packagingAllowanceGrams;
    return out;
  }
  function saveSettings(s) { return persist(KEYS.settings, s); }

  function getCatalog() {
    var c = store(KEYS.catalog, null);
    if (Array.isArray(c)) return c;
    return clone(D.CATALOG);
  }
  function saveCatalog(list) { return persist(KEYS.catalog, list); }

  function subIndex() {
    var a = store(KEYS.subIndex, []);
    return Array.isArray(a) ? a : [];
  }
  function getStoredSub(ref) { return store(KEYS.subPrefix + ref, null); }
  function demoSub() {
    var d = clone(D.DEMO);
    var sel = store(KEYS.sampleSel, null);
    d.selection = sel;
    if (sel && sel.order) d.order = sel.order;
    if (sel && sel.declinedAt) d.customerDeclinedAt = sel.declinedAt;
    return d;
  }
  function saveDemoSel(sel) { return persist(KEYS.sampleSel, sel); }
  function getSub(ref) {
    if (ref === D.DEMO.ref) return demoSub();
    return getStoredSub(ref);
  }
  function saveSub(sub) {
    if (!sub || !sub.ref) return false;
    var ok = persist(KEYS.subPrefix + sub.ref, sub);
    if (!ok) return false;
    var idx = subIndex();
    if (idx.indexOf(sub.ref) < 0) {
      idx.unshift(sub.ref);
      persist(KEYS.subIndex, idx);
    }
    updateAdminBadge();
    return true;
  }
  function removeSub(ref) {
    if (ref === D.DEMO.ref) return false;
    drop(KEYS.subPrefix + ref);
    var idx = subIndex().filter(function (r) { return r !== ref; });
    persist(KEYS.subIndex, idx);
    updateAdminBadge();
    return true;
  }
  function listStoredSubs() {
    return subIndex().map(getStoredSub).filter(Boolean).sort(function (a, b) {
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }
  function allSubsWithSample() {
    var list = listStoredSubs();
    list.push(demoSub());
    return list;
  }
  function nextRef() {
    var d = new Date();
    var ymd = String(d.getFullYear()) + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
    var prefix = 'BSK-' + ymd + '-';
    var existing = subIndex();
    var n = 1;
    while (existing.indexOf(prefix + pad(n, 3)) >= 0 || getStoredSub(prefix + pad(n, 3))) n++;
    return prefix + pad(n, 3);
  }
  function nextOrderNo() {
    var d = new Date();
    var ymd = String(d.getFullYear()) + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
    var prefix = 'ORD-' + ymd + '-';
    var taken = {};
    listStoredSubs().forEach(function (s) { if (s.order && s.order.no) taken[s.order.no] = true; });
    var demo = demoSub();
    if (demo.order && demo.order.no) taken[demo.order.no] = true;
    var n = 1;
    while (taken[prefix + pad(n, 3)]) n++;
    return prefix + pad(n, 3);
  }

  /* ------------------------------------------------------------------ money, region, weight, dates */
  function fmtCurAmount(amount, cur) {
    cur = cur || 'USD';
    if (D.DECIMALS[cur] == null) cur = 'USD';
    var dec = D.DECIMALS[cur];
    var sym = D.SYMBOL[cur] || (cur + ' ');
    var rounded = dec === 0 ? Math.round(amount) : Math.round(amount * 100) / 100;
    var parts = rounded.toFixed(dec).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sym + parts.join('.');
  }
  function toCur(usd, cur) { return usd * (D.RATES[cur] || 1); }
  function fmtMoney(usd, cur) { cur = cur || 'USD'; return fmtCurAmount(toCur(Number(usd) || 0, cur), cur); }

  function getCountry(key) {
    for (var i = 0; i < D.COUNTRIES.length; i++) if (D.COUNTRIES[i].key === key) return D.COUNTRIES[i];
    return D.COUNTRIES[0];
  }
  function getRegion(code) {
    for (var i = 0; i < D.REGIONS.length; i++) if (D.REGIONS[i].code === code) return D.REGIONS[i];
    return D.REGIONS[0];
  }
  function regionOfCountry(key) { return getRegion(getCountry(key).region); }
  function currencyChoices(countryKey) {
    var c = getCountry(countryKey);
    var out = [c.currency];
    if (c.alt && c.alt !== c.currency) out.push(c.alt);
    return out;
  }
  function tierIndexForGrams(g) {
    for (var i = 0; i < D.WEIGHT_TIERS.length; i++) if (g <= D.WEIGHT_TIERS[i].max) return i;
    return D.WEIGHT_TIERS.length - 1;
  }
  function shippingFor(regionCode, tierIdx) {
    var s = getSettings();
    var row = s.shippingRates[regionCode] || s.shippingRates.US || [0, 0, 0, 0, 0];
    return Number(row[tierIdx]) || 0;
  }

  function dateFmt(iso) {
    try {
      return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
    } catch (e) { return String(iso || '').slice(0, 10); }
  }
  function dateTimeFmt(iso) {
    try {
      return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
    } catch (e) { return String(iso || ''); }
  }

  /* ------------------------------------------------------------------ product artwork (inline SVG) */
  var TONES = {
    mist:  { bg: '#EEEAE2', glass: '#FBFAF7', glass2: '#E9E4DB', shade: '#C8C1B5', cap: '#2B2926', line: '#9F978A' },
    sand:  { bg: '#EFE7DA', glass: '#EADCC7', glass2: '#D9C7AB', shade: '#BBA584', cap: '#2B2926', line: '#917C5E' },
    sage:  { bg: '#E6E8E1', glass: '#DFE5D8', glass2: '#C7CFBE', shade: '#A6B099', cap: '#2B2F28', line: '#7D8673' },
    pearl: { bg: '#F1EFEA', glass: '#FFFFFF', glass2: '#E6E2D9', shade: '#CFC9BE', cap: '#8B8478', line: '#A39C90' },
    slate: { bg: '#E4E4E1', glass: '#4B4C49', glass2: '#363734', shade: '#262421', cap: '#1F1E1B', line: '#BDB9B0' },
    clay:  { bg: '#EDE4DC', glass: '#E8D8CC', glass2: '#D5BDAB', shade: '#B79A84', cap: '#2B2926', line: '#917764' }
  };

  function productArt(style, tone, imageData) {
    if (imageData) return '<img class="pimg" src="' + esc(imageData) + '" alt="">';
    var t = TONES[tone] || TONES.mist;
    var light = '<rect x="%X%" y="%Y%" width="7" height="%H%" rx="3.5" fill="#FFFFFF" opacity=".45"/>';
    var label = function (x, y, w, h) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + t.bg + '" opacity=".9"/>' +
        '<line x1="' + (x + 10) + '" y1="' + (y + 16) + '" x2="' + (x + w - 12) + '" y2="' + (y + 16) + '" stroke="' + t.line + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<line x1="' + (x + 10) + '" y1="' + (y + 27) + '" x2="' + (x + w - 24) + '" y2="' + (y + 27) + '" stroke="' + t.line + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<line x1="' + (x + 10) + '" y1="' + (y + 38) + '" x2="' + (x + w - 32) + '" y2="' + (y + 38) + '" stroke="' + t.line + '" stroke-width="2.4" stroke-linecap="round"/>';
    };
    var body = '';
    if (style === 'pump') {
      body = '<rect x="64" y="106" width="72" height="120" rx="16" fill="' + t.glass + '" stroke="' + t.shade + '" stroke-width="1.5"/>' +
        '<rect x="86" y="84" width="28" height="24" rx="4" fill="' + t.cap + '"/>' +
        '<rect x="90" y="58" width="20" height="28" rx="5" fill="' + t.cap + '"/>' +
        '<path d="M110 64 H134 a4 4 0 0 1 4 4 V72 H110 Z" fill="' + t.cap + '"/>' +
        label(78, 138, 44, 52) +
        '<rect x="72" y="118" width="7" height="94" rx="3.5" fill="#FFFFFF" opacity=".45"/>';
    } else if (style === 'toner') {
      body = '<rect x="56" y="80" width="88" height="146" rx="18" fill="' + t.glass + '" stroke="' + t.shade + '" stroke-width="1.5"/>' +
        '<rect x="66" y="48" width="68" height="34" rx="8" fill="' + t.cap + '"/>' +
        label(72, 124, 56, 62) +
        '<rect x="64" y="94" width="7" height="116" rx="3.5" fill="#FFFFFF" opacity=".45"/>';
    } else if (style === 'dropper') {
      body = '<rect x="64" y="128" width="72" height="98" rx="14" fill="' + t.glass + '" stroke="' + t.shade + '" stroke-width="1.5"/>' +
        '<rect x="74" y="108" width="52" height="22" rx="4" fill="' + t.cap + '"/>' +
        '<rect x="84" y="60" width="32" height="50" rx="13" fill="' + t.cap + '" opacity=".88"/>' +
        '<line x1="100" y1="118" x2="100" y2="206" stroke="' + t.line + '" stroke-width="2" opacity=".5"/>' +
        label(78, 152, 44, 46) +
        '<rect x="72" y="140" width="6" height="72" rx="3" fill="#FFFFFF" opacity=".45"/>';
    } else if (style === 'essence') {
      body = '<rect x="66" y="96" width="68" height="130" rx="16" fill="' + t.glass + '" stroke="' + t.shade + '" stroke-width="1.5"/>' +
        '<rect x="86" y="70" width="28" height="28" rx="4" fill="' + t.cap + '"/>' +
        '<rect x="90" y="44" width="20" height="30" rx="8" fill="' + t.cap + '"/>' +
        '<path d="M110 50 H132 a4 4 0 0 1 4 4 V58 H110 Z" fill="' + t.cap + '"/>' +
        label(78, 130, 44, 58) +
        '<rect x="74" y="108" width="7" height="104" rx="3.5" fill="#FFFFFF" opacity=".45"/>';
    } else if (style === 'tube') {
      body = '<rect x="70" y="54" width="60" height="20" rx="3" fill="' + t.shade + '"/>' +
        '<path d="M68 74 H132 V210 a10 10 0 0 1 -10 10 H78 a10 10 0 0 1 -10 -10 Z" fill="' + t.glass + '" stroke="' + t.shade + '" stroke-width="1.5"/>' +
        '<rect x="84" y="214" width="32" height="22" rx="6" fill="' + t.cap + '"/>' +
        label(80, 122, 40, 56) +
        '<rect x="76" y="92" width="6" height="100" rx="3" fill="#FFFFFF" opacity=".45"/>';
    } else if (style === 'jar') {
      body = '<rect x="50" y="130" width="100" height="94" rx="20" fill="' + t.glass + '" stroke="' + t.shade + '" stroke-width="1.5"/>' +
        '<rect x="44" y="98" width="112" height="38" rx="12" fill="' + t.cap + '"/>' +
        label(66, 152, 68, 52) +
        '<rect x="58" y="142" width="7" height="70" rx="3.5" fill="#FFFFFF" opacity=".45"/>';
    } else { /* ampoule */
      body = '<path d="M84 82 H116 V106 L124 124 V208 a14 14 0 0 1 -14 14 H90 a14 14 0 0 1 -14 -14 V124 L84 106 Z" fill="' + t.glass + '" stroke="' + t.shade + '" stroke-width="1.5"/>' +
        '<rect x="88" y="56" width="24" height="28" rx="6" fill="' + t.cap + '"/>' +
        label(84, 142, 32, 46) +
        '<rect x="82" y="130" width="6" height="76" rx="3" fill="#FFFFFF" opacity=".45"/>';
    }
    return '<svg class="part" viewBox="0 0 200 250" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">' +
      '<rect width="200" height="250" fill="' + t.bg + '"/>' +
      '<circle cx="152" cy="42" r="72" fill="' + t.glass + '" opacity=".32"/>' +
      '<ellipse cx="100" cy="228" rx="62" ry="7" fill="' + t.line + '" opacity=".28"/>' +
      body + '</svg>';
  }

  var CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="5 12.5 10 17.5 19 7.5"/></svg>';

  /* ------------------------------------------------------------------ question helpers */
  function questionById(id) {
    for (var i = 0; i < D.QUESTIONS.length; i++) if (D.QUESTIONS[i].id === Number(id)) return D.QUESTIONS[i];
    return null;
  }
  function stepByN(n) {
    for (var i = 0; i < D.STEPS.length; i++) if (D.STEPS[i].n === Number(n)) return D.STEPS[i];
    return D.STEPS[0];
  }
  function isQuestionVisible(q, answers) {
    if (!q) return false;
    if (q.id >= 15 && q.id <= 18) return answers['14'] !== 'Never';
    return true;
  }
  function visibleQuestionIds(step, answers) {
    return step.questions.filter(function (id) { return isQuestionVisible(questionById(id), answers); });
  }
  function extraTextVisible(q, ans) {
    var e = q && q.extraText;
    if (!e) return false;
    if (e.always) return true;
    if (e.whenEquals != null) return ans === e.whenEquals;
    if (e.whenAny) return Array.isArray(ans) && ans.some(function (v) { return e.whenAny.indexOf(v) >= 0; });
    return false;
  }
  function extraInputVisible(q, ans) {
    var e = q && q.extraInput;
    if (!e) return false;
    return ans === e.whenEquals;
  }
  function answerDisplay(q, val) {
    if (val == null || val === '' || (Array.isArray(val) && val.length === 0)) return '';
    if (q && q.type === 'select') {
      var c = getCountry(val);
      return c.label + ' \u00B7 ' + c.currency + (c.alt ? ' / ' + c.alt : '');
    }
    if (Array.isArray(val)) return val.join('; ');
    return String(val);
  }

  /* ------------------------------------------------------------------ toast */
  var toastTimer = null;
  function toast(msg) {
    if (typeof document === 'undefined') return;
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }

  /* Copy on this screen may be refused (iPhone / Android); then select the visible text so it can be long-pressed to copy. */
  function selectTextEl(el) {
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      return true;
    } catch (e) { return false; }
  }
  /* This screen does not allow clipboard writes, so the button selects the visible text instead;
     the person then presses and holds the selection to copy it. */
  function copyOrSelect(text, el, opts) {
    var o = opts || {};
    var ok = el ? selectTextEl(el) : false;
    toast(ok ? (o.fail || 'Text selected \u2014 press and hold it to copy.') : (o.failBare || 'Press and hold the text to copy it.'));
  }

  /* ------------------------------------------------------------------ home page (dynamic parts) */
  var homeState = { region: 'US', cur: 'USD' };

  function renderHomeRegions() {
    var sel = document.getElementById('regionSelect');
    if (!sel) return;
    sel.innerHTML = D.REGIONS.map(function (r) {
      return '<option value="' + r.code + '">' + esc(r.name) + ' \u2014 ' + esc(r.currency) + (r.alt ? ' / ' + esc(r.alt) : '') + '</option>';
    }).join('');
    sel.value = homeState.region;
    renderHomeShipping();
  }
  function renderHomeCurrencyToggle() {
    var region = getRegion(homeState.region);
    var currs = [region.currency];
    if (region.alt) currs.push(region.alt);
    var wrap = document.getElementById('homeCurToggle');
    var label = document.getElementById('homeCurrency');
    if (label) label.textContent = homeState.cur;
    if (!wrap) return;
    if (currs.length < 2) {
      wrap.innerHTML = '';
      wrap.hidden = true;
    } else {
      wrap.hidden = false;
      wrap.innerHTML = currs.map(function (c) {
        return '<button type="button" data-act="home-cur" data-cur="' + c + '" class="' + (c === homeState.cur ? 'on' : '') + '" aria-pressed="' + (c === homeState.cur ? 'true' : 'false') + '">' + c + '</button>';
      }).join('');
    }
  }
  function renderHomeShipping() {
    var region = getRegion(homeState.region);
    var s = getSettings();
    var rates = s.shippingRates[region.code] || [0, 0, 0, 0, 0];
    var cur = homeState.cur;
    var html = '<thead><tr><th scope="col">Packaged weight</th><th scope="col">Estimated EMS</th></tr></thead><tbody>';
    D.WEIGHT_TIERS.forEach(function (tier, i) {
      html += '<tr><td>' + esc(tier.label) + '</td><td class="num">' + esc(fmtMoney(rates[i] || 0, cur)) + '</td></tr>';
    });
    html += '</tbody>';
    var table = document.getElementById('homeShipTable');
    if (table) table.innerHTML = html;
    var note = document.getElementById('homeShipNote');
    if (note) {
      var txt = 'Korea Post EMS estimate for ' + region.name + ', shown in ' + cur + '. Final shipping is confirmed on the finished parcel weight before payment.';
      if (cur !== 'USD') txt += ' Converted from USD for reference \u2014 the PayPal invoice is issued in USD.';
      note.textContent = txt;
    }
    renderHomeCurrencyToggle();
  }
  function renderHomeFaq() {
    var list = document.getElementById('faqList');
    if (!list) return;
    var s = getSettings();
    list.innerHTML = D.FAQS.map(function (f) {
      var a = f.dynamic === 'reviewTime' ? s.reviewTime : f.a;
      return '<details class="faq-item"><summary><span>' + esc(f.q) + '</span><span class="plus" aria-hidden="true"></span></summary><p class="faq-a">' + esc(a) + '</p></details>';
    }).join('');
  }
  function renderHomeRefs() { renderHomeFaq(); renderHomeShipping(); }

  /* ------------------------------------------------------------------ view switching */
  var VIEWS = ['home', 'quiz', 'selection', 'admin'];
  var currentViewName = 'home';

  function showView(name, opts) {
    if (VIEWS.indexOf(name) < 0) name = 'home';
    currentViewName = name;
    VIEWS.forEach(function (v) {
      var el = document.getElementById('view-' + v);
      if (el) el.hidden = (v !== name);
    });
    $all('.tab').forEach(function (b) {
      var on = b.getAttribute('data-goto') === name;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (name === 'quiz') renderQuiz();
    if (name === 'selection' && typeof BS.renderSelection === 'function') BS.renderSelection();
    if (name === 'admin' && typeof BS.renderAdmin === 'function') BS.renderAdmin();
    if (name === 'home') renderHomeRefs();
    if (typeof BS.jeongViewChange === 'function') BS.jeongViewChange(name);
    var o = opts || {};
    if (typeof BS.updateChatDock === 'function') BS.updateChatDock();
    if (o.scroll !== false && typeof window !== 'undefined') {
      try { window.scrollTo(0, 0); } catch (e) {}
    }
  }

  function updateAdminBadge() {
    if (typeof document === 'undefined') return;
    var badge = document.getElementById('adminBadge');
    if (!badge) return;
    var n = listStoredSubs().filter(function (s) { return s.statusIndex === 0; }).length;
    if (typeof BS.chatUnreadForAdmin === 'function') n += BS.chatUnreadForAdmin();
    if (n > 0) { badge.hidden = false; badge.textContent = n > 9 ? '9+' : String(n); }
    else badge.hidden = true;
  }

  /* ------------------------------------------------------------------ quiz state */
  function newQuiz() {
    return {
      answers: {}, texts: {}, extras: {},
      contacts: { name: '', email: '' },
      consents: { A: false, B: false, C: false, D: false },
      photos: { front: null, left: null, right: null },
      step: 1,
      startedAt: new Date().toISOString(),
      mode: 'form', submittedRef: null,
      restored: false, missing: null, confirmReset: false, errorMsg: ''
    };
  }
  var quiz = newQuiz();

  function loadDraftIntoQuiz() {
    var d = store(KEYS.draft, null);
    if (d && typeof d === 'object' && d.answers) {
      quiz = Object.assign(newQuiz(), d);
      quiz.mode = 'form';
      quiz.submittedRef = null;
      quiz.restored = true;
      quiz.confirmReset = false;
      quiz.missing = null;
      quiz.errorMsg = '';
      if (!quiz.texts) quiz.texts = {};
      if (!quiz.extras) quiz.extras = {};
      if (!quiz.contacts) quiz.contacts = { name: '', email: '' };
      if (!quiz.consents) quiz.consents = { A: false, B: false, C: false, D: false };
      if (!quiz.step || quiz.step < 1 || quiz.step > 14) quiz.step = 1;
      quiz.photos = { front: null, left: null, right: null };
      D.PHOTO_SLOTS.forEach(function (slot) {
        var p = store(KEYS.draftPhoto + slot.key, null);
        if (typeof p === 'string' && p.indexOf('data:image') === 0) quiz.photos[slot.key] = p;
      });
      return true;
    }
    return false;
  }
  function saveDraft() {
    var d = {
      answers: quiz.answers, texts: quiz.texts, extras: quiz.extras,
      contacts: quiz.contacts, consents: quiz.consents,
      step: quiz.step, startedAt: quiz.startedAt, savedAt: new Date().toISOString()
    };
    persist(KEYS.draft, d);
  }
  function hasProgress() {
    return quiz.step > 1 ||
      Object.keys(quiz.answers).length > 0 ||
      Object.keys(quiz.texts).some(function (k) { return !!quiz.texts[k]; });
  }
  function resetQuiz(rerender) {
    drop(KEYS.draft);
    D.PHOTO_SLOTS.forEach(function (s) { drop(KEYS.draftPhoto + s.key); });
    quiz = newQuiz();
    if (rerender) renderQuiz();
  }

  /* ------------------------------------------------------------------ quiz rendering */
  function optionButton(q, opt, ans) {
    var isMulti = q.type === 'multi';
    var selected = isMulti ? (Array.isArray(ans) && ans.indexOf(opt) >= 0) : (ans === opt);
    return '<button type="button" class="opt ' + (isMulti ? 'multi' : 'single') + (selected ? ' selected' : '') + '" data-act="q-opt" data-qid="' + q.id + '" data-value="' + esc(opt) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<span class="mark" aria-hidden="true">' + (isMulti ? CHECK_SVG : '') + '</span><span>' + esc(opt) + '</span></button>';
  }

  function questionHtml(q) {
    var ans = quiz.answers[q.id];
    var missing = quiz.missing === q.id;
    var h = '<div class="q' + (missing ? ' needs' : '') + '" id="q' + q.id + '" data-q="' + q.id + '">';
    h += '<div class="q-head"><span class="q-num">Q ' + pad(q.id, 2) + '</span>';
    if (q.optional) h += '<span class="q-opt-flag">Optional</span>';
    h += '</div>';
    h += '<h2 class="q-text">' + esc(q.q) + '</h2>';
    if (q.helper) h += '<p class="q-helper">' + esc(q.helper) + '</p>';

    if (q.type === 'select') {
      h += '<select class="select" data-field="q-select" data-qid="' + q.id + '" aria-label="' + esc(q.q) + '">';
      h += '<option value="">Please select your country</option>';
      D.COUNTRIES.forEach(function (c) {
        h += '<option value="' + c.key + '"' + (ans === c.key ? ' selected' : '') + '>' + esc(c.label) + ' \u2014 ' + esc(c.currency) + (c.alt ? ' / ' + esc(c.alt) : '') + '</option>';
      });
      h += '</select>';
      if (ans) {
        var cc = getCountry(ans);
        h += '<p class="q-helper mt8">Currency: ' + esc(cc.currency) + (cc.alt ? ' (or ' + esc(cc.alt) + ')' : '') + ' \u00B7 Region: ' + esc(getRegion(cc.region).name) + '</p>';
      }
    } else if (q.type === 'textarea') {
      h += '<textarea class="textarea" data-text="' + q.id + '" placeholder="' + esc(q.placeholder || '') + '" aria-label="' + esc(q.q) + '">' + esc(quiz.texts[q.id] || '') + '</textarea>';
    } else {
      h += '<div class="opts" role="group" aria-label="' + esc(q.q) + '">';
      q.options.forEach(function (opt) { h += optionButton(q, opt, ans); });
      h += '</div>';
      if (q.id === 1 && ans === 'Under 18') {
        h += '<div class="notice warn" id="under18Notice"><b>Customers under 18</b>Our service accepts skin profiles from customers aged 18 and over, and we do not yet operate a guardian consent process. Please ask a parent or guardian to contact us before continuing \u2014 we cannot proceed with this profile.</div>';
      }
      if (q.extraText && extraTextVisible(q, ans)) {
        var e = q.extraText;
        h += '<div class="follow-box"><label class="field-label" for="ex_' + e.key + '">' + esc(e.label) + '</label>' +
          '<textarea class="textarea" id="ex_' + e.key + '" data-extra="' + e.key + '" placeholder="' + esc(e.placeholder || '') + '">' + esc(quiz.extras[e.key] || '') + '</textarea></div>';
      }
      if (q.extraInput && extraInputVisible(q, ans)) {
        var inp = q.extraInput;
        h += '<div class="follow-box"><label class="field-label" for="ex_' + inp.key + '">' + esc(inp.label) + '</label>' +
          '<div class="row"><span class="strong">' + esc(inp.prefix || '') + '</span>' +
          '<input class="input grow" type="' + (inp.type || 'text') + '" inputmode="numeric" id="ex_' + inp.key + '" data-extra="' + inp.key + '" placeholder="' + esc(inp.placeholder || '') + '" value="' + esc(quiz.extras[inp.key] || '') + '"></div></div>';
      }
    }
    h += '</div>';
    return h;
  }

  function photoBlockHtml() {
    var h = '<div class="q" id="q48Photos" data-q="48-photos">';
    h += '<div class="q-head"><span class="q-num">PHOTOGRAPHS</span><span class="q-opt-flag">Optional</span></div>';
    h += '<h2 class="q-text">Add your skin photographs</h2>';
    h += '<p class="photo-text">' + esc(D.PHOTO_TEXT) + '</p>';
    h += '<div class="photo-grid">';
    D.PHOTO_SLOTS.forEach(function (slot) {
      var data = quiz.photos && quiz.photos[slot.key];
      h += '<div class="photo-slot">';
      h += '<span class="slot-label">' + esc(slot.label) + '</span>';
      if (data) {
        h += '<div class="photo-frame has"><img src="' + esc(data) + '" alt="' + esc(slot.label) + ' preview"></div>';
        h += '<div class="row"><label class="btn soft sm file-btn">Replace<input type="file" accept="image/*" data-photo="' + slot.key + '" aria-label="Replace ' + esc(slot.label) + '"></label>';
        h += '<button type="button" class="btn quiet sm" data-act="q-remove-photo" data-slot="' + slot.key + '">Remove</button></div>';
      } else {
        h += '<div class="photo-frame">No photo yet</div>';
        h += '<label class="btn soft sm file-btn">Add photo<input type="file" accept="image/*" data-photo="' + slot.key + '" aria-label="Upload ' + esc(slot.label) + '"></label>';
      }
      h += '</div>';
    });
    h += '</div>';
    h += '<p class="q-helper mt12">Photographs stay private. You can submit your profile without any photograph.</p>';
    h += '</div>';
    return h;
  }

  function summaryHtml() {
    var h = '<div class="summary-block">';
    D.STEPS.forEach(function (step) {
      if (step.n === 14) return;
      var ids = visibleQuestionIds(step, quiz.answers);
      h += '<div class="summary-step"><div class="summary-step-head"><h3>' + step.code + ' \u2014 ' + esc(step.title) + '</h3>' +
        '<button type="button" class="linkbtn" data-act="q-edit-step" data-step="' + step.n + '">Edit</button></div>';
      ids.forEach(function (id) {
        var q = questionById(id);
        var isText = q.type === 'textarea';
        var raw = isText ? (quiz.texts[id] || '').trim() : answerDisplay(q, quiz.answers[id]);
        h += '<div class="qa"><p class="q">' + id + '. ' + esc(q.q) + '</p>' +
          '<p class="a' + (raw ? '' : ' empty') + '">' + (raw ? esc(raw) : '\u2014') + '</p></div>';
        if (q.extraText && extraTextVisible(q, quiz.answers[id])) {
          var et = (quiz.extras[q.extraText.key] || '').trim();
          h += '<div class="qa"><p class="q">' + esc(q.extraText.label) + '</p><p class="a empty">' + (et ? esc(et) : '\u2014') + '</p></div>';
        }
        if (q.extraInput && extraInputVisible(q, quiz.answers[id])) {
          var ei = (quiz.extras[q.extraInput.key] || '').trim();
          h += '<div class="qa"><p class="q">' + esc(q.extraInput.label) + '</p><p class="a empty">' + (ei ? esc((q.extraInput.prefix || '') + ei) : '\u2014') + '</p></div>';
        }
        if (q.id === 48) {
          var n = 0;
          if (quiz.answers[48] === 'Yes') D.PHOTO_SLOTS.forEach(function (s) { if (quiz.photos && quiz.photos[s.key]) n++; });
          var ptext = quiz.answers[48] === 'Yes' ? (n ? n + ' photo' + (n > 1 ? 's' : '') + ' attached' : 'None uploaded') : 'No photographs';
          h += '<div class="qa"><p class="q">Photographs</p><p class="a empty">' + esc(ptext) + '</p></div>';
        }
      });
      h += '</div>';
    });
    h += '</div>';
    return h;
  }

  function stepConsentHtml() {
    var h = '';
    if (quiz.errorMsg) h += '<div class="notice bad" id="consentError"><b>Almost there</b>' + esc(quiz.errorMsg) + '</div>';
    h += '<div class="card mt12" id="contactCard">';
    h += '<div class="q-head"><span class="q-num">CONTACT</span></div>';
    h += '<h2 class="q-text">Where should we send your selection?</h2>';
    h += '<p class="q-helper">Your name and email are used only for your personal selection and order.</p>';
    h += '<div class="form-grid two">';
    h += '<div class="field"><label for="contactName">Full name</label><input class="input" id="contactName" autocomplete="name" data-field="contact-name" value="' + esc(quiz.contacts.name || '') + '" placeholder="Your full name"></div>';
    h += '<div class="field"><label for="contactEmail">Email address</label><input class="input" id="contactEmail" type="email" inputmode="email" autocomplete="email" data-field="contact-email" value="' + esc(quiz.contacts.email || '') + '" placeholder="you@example.com"></div>';
    h += '</div></div>';

    h += '<div class="mt12">';
    D.CONSENTS.forEach(function (c) {
      var checked = !!quiz.consents[c.key];
      h += '<div class="consent-card" id="consent' + c.key + '"><h3 class="consent-title">' + c.key + '. ' + esc(c.title) + '</h3><p>' + esc(c.text) + '</p>';
      h += '<button type="button" class="check-row" role="checkbox" aria-checked="' + (checked ? 'true' : 'false') + '" data-act="q-consent" data-key="' + c.key + '"><span class="cbox" aria-hidden="true">' + CHECK_SVG + '</span><span>' + esc(c.box) + '</span></button></div>';
    });
    h += '</div>';

    h += '<div class="mt20" id="summaryBlock"><div class="sec-head"><h2 class="sec-title sm">Review Your Answers</h2><p class="sec-lead">Check everything below. You can edit any section before submitting.</p></div>' + summaryHtml() + '</div>';
    return h;
  }

  function quizNavHtml(step) {
    var isLast = step.n === 14;
    var h = '<div class="sticky-actions"><div class="quiz-actions">';
    if (!isLast) {
      if (step.n > 1) h += '<button type="button" class="btn soft back" data-act="q-back">Back</button>';
      h += '<button type="button" class="btn" data-act="q-next">Continue</button>';
    } else {
      h += '<button type="button" class="btn soft back editbtn" data-act="q-edit-step" data-step="1">Edit My Answers</button>';
      h += '<button type="button" class="btn editbtn" data-act="q-submit">Submit My Skin Profile</button>';
    }
    h += '</div></div>';
    return h;
  }

  function quizConfirmationHtml(ref) {
    var sub = getSub(ref);
    if (!sub) return '<div class="card mt20">We could not find this submission on this device.</div>';
    var s = getSettings();
    var tpl = D.EMAIL_TEMPLATES[0];
    var subject = tpl.subject.replace(/\{\{ref\}\}/g, sub.ref).replace(/\{\{name\}\}/g, sub.name || 'there');
    var body = tpl.body.replace(/\{\{name\}\}/g, sub.name || 'there').replace(/\{\{ref\}\}/g, sub.ref);
    var h = '<div class="confirm-screen">';
    h += '<div class="confirm-mark" aria-hidden="true"><img src="mascot.png" alt="" width="68" height="90"></div>';
    h += '<h1>YOUR SKIN PROFILE HAS BEEN RECEIVED.</h1>';
    h += '<p>Thank you for sharing your skin profile with us.</p>';
    h += '<p>Your information will be personally reviewed so we can prepare a Korean skincare selection based on your concerns, preferences, and budget.</p>';
    h += '<p>We will contact you when your personalized selection is ready.</p>';
    h += '<div class="ref-box">';
    h += '<div class="ref-line"><span class="k">Customer reference number</span><span class="v refcode">' + esc(sub.ref) + '</span></div>';
    h += '<div class="ref-line"><span class="k">Submission date</span><span class="v">' + esc(dateFmt(sub.createdAt)) + '</span></div>';
    h += '<div class="ref-line"><span class="k">Status</span><span class="v">Received \u2014 successfully submitted</span></div>';
    h += '<div class="ref-line"><span class="k">Expected review time</span><span class="v wrap">' + esc(s.reviewTime) + '</span></div>';
    h += '</div>';
    h += '<div class="notice ok"><b>Confirmation email</b>A confirmation email will be sent to <span class="break">' + esc(sub.email) + '</span>.</div>';
    h += '<details class="adm-fold mt12 preview-mail"><summary>Preview your confirmation email</summary><div class="fold-body">' +
      '<p class="small muted">To: ' + esc(sub.email) + '</p>' +
      '<p class="small strong">Subject: ' + esc(subject) + '</p>' +
      '<pre class="mail-pre">' + esc(body) + '</pre></div></details>';
    h += '<div class="sel-actions mt20">' +
      '<button type="button" class="btn block" data-goto="selection">View My Selection</button>' +
      '<button type="button" class="btn soft block" data-goto="home">Back to Home</button></div>';
    h += '<div class="mt12 center"><button type="button" class="linkbtn quiet" data-act="q-start-new">Start another skin analysis</button></div>';
    h += '</div>';
    return h;
  }

  function renderQuiz(preserveScroll) {
    var root = document.getElementById('quizRoot');
    if (!root) return;
    var y = window.pageYOffset || 0;
    if (quiz.mode === 'done' && quiz.submittedRef) {
      root.innerHTML = quizConfirmationHtml(quiz.submittedRef);
      if (!preserveScroll) { try { window.scrollTo(0, 0); } catch (e) {} }
      return;
    }
    var step = stepByN(quiz.step);
    var pct = Math.round(((quiz.step - 1) / (D.STEPS.length - 1)) * 100);
    var html = '';

    if (quiz.restored) {
      html += '<div class="draft-banner"><span class="grow">Welcome back \u2014 your progress was saved. You are on Step ' + quiz.step + ' of ' + D.STEPS.length + '.</span>' +
        '<button type="button" class="btn soft sm" data-act="q-resume-dismiss">Got it</button></div>';
    }
    html += '<div class="quiz-top"><span class="quiz-step-label">Step ' + quiz.step + ' of ' + D.STEPS.length + '</span><span class="quiz-step-label">' + pct + '% complete</span></div>';
    html += '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Skin analysis progress"><div class="progress-bar" style="width:' + pct + '%"></div></div>';
    html += '<div class="quiz-title-row"><h1 class="quiz-title"><span class="code">' + step.code + '</span>' + esc(step.title) + '</h1>';
    if (hasProgress() || quiz.restored) html += '<button type="button" class="linkbtn quiet" data-act="q-reset-ask">Start over</button>';
    html += '</div>';

    if (quiz.confirmReset) {
      html += '<div class="notice bad mt12"><b>Start over?</b>This clears every answer saved on this device and returns you to Step 1.' +
        '<div class="row mt8"><button type="button" class="btn sm" data-act="q-reset-yes">Yes, start over</button>' +
        '<button type="button" class="btn soft sm" data-act="q-reset-cancel">Cancel</button></div></div>';
    }

    if (step.n === 14) {
      html += stepConsentHtml();
    } else {
      html += '<div class="q-list">';
      step.questions.forEach(function (id) {
        var q = questionById(id);
        if (!isQuestionVisible(q, quiz.answers)) return;
        html += questionHtml(q);
      });
      if (step.n === 12 && quiz.answers['48'] === 'Yes') html += photoBlockHtml();
      html += '</div>';
    }
    html += quizNavHtml(step);

    root.innerHTML = html;
    if (preserveScroll) { try { window.scrollTo(0, y); } catch (e) {} }
    else { try { window.scrollTo(0, 0); } catch (e) {} }
  }

  /* ------------------------------------------------------------------ quiz logic */
  function toggleOption(qid, value) {
    qid = String(qid);
    var q = questionById(qid);
    if (!q) return;
    var cur = quiz.answers[qid];
    if (q.type === 'single') {
      quiz.answers[qid] = (cur === value) ? '' : value;
    } else if (q.type === 'multi') {
      var arr = Array.isArray(cur) ? cur.slice() : [];
      var idx = arr.indexOf(value);
      if (idx >= 0) {
        arr.splice(idx, 1);
      } else if (q.exclusive && q.exclusive.indexOf(value) >= 0) {
        arr = [value];
      } else {
        if (q.exclusive) arr = arr.filter(function (v) { return q.exclusive.indexOf(v) < 0; });
        arr.push(value);
      }
      quiz.answers[qid] = arr;
    }
    if (qid === '14' && quiz.answers['14'] === 'Never') {
      [15, 16, 17, 18].forEach(function (id) { delete quiz.answers[String(id)]; });
    }
    if (qid === '45' && quiz.answers['45'] !== 'Custom budget') {
      delete quiz.extras.q45_custom;
    }
    if (String(quiz.missing) === qid) quiz.missing = null;
    quiz.restored = false;
    quiz.errorMsg = '';
    saveDraft();
    renderQuiz(true);
  }

  function validateStep(step) {
    if (step.n === 1 && quiz.answers['1'] === 'Under 18') return 'under18';
    var ids = visibleQuestionIds(step, quiz.answers);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var q = questionById(id);
      if (q.optional || q.type === 'textarea') continue;
      var v = quiz.answers[String(id)];
      if (q.type === 'multi') {
        if (!Array.isArray(v) || v.length === 0) return id;
      } else if (v == null || v === '') {
        return id;
      }
      if (q.extraInput && extraInputVisible(q, v)) {
        var ex = String(quiz.extras[q.extraInput.key] || '').trim();
        if (!ex || !(Number(ex) > 0)) return id;
      }
    }
    return null;
  }

  function quizNext() {
    var step = stepByN(quiz.step);
    var miss = validateStep(step);
    if (miss === 'under18') {
      toast('Customers under 18 cannot proceed without guardian consent.');
      scrollToEl('#under18Notice');
      return;
    }
    if (miss) {
      quiz.missing = miss;
      quiz.restored = false;
      quiz.errorMsg = '';
      saveDraft();
      renderQuiz(true);
      scrollToEl('#q' + miss);
      toast('Question ' + miss + ' needs an answer before we continue.');
      return;
    }
    if (quiz.step >= D.STEPS.length) return;
    quiz.step += 1;
    quiz.missing = null;
    quiz.errorMsg = '';
    quiz.confirmReset = false;
    quiz.restored = false;
    saveDraft();
    renderQuiz();
  }

  function submitProfile() {
    var name = String(quiz.contacts.name || '').trim();
    var email = String(quiz.contacts.email || '').trim();
    var missing = [];
    if (!name) missing.push('your full name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) missing.push('a valid email address');
    if (!quiz.consents.A || !quiz.consents.B || !quiz.consents.C) missing.push('consents A, B and C');
    if (missing.length) {
      quiz.errorMsg = 'Please complete: ' + missing.join(', ') + '.';
      quiz.restored = false;
      saveDraft();
      renderQuiz(true);
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) scrollToEl('#contactCard');
      else scrollToEl('#consentA');
      toast('A few details are still needed before submitting.');
      return;
    }
    if (quiz.answers['14'] === 'Never') {
      [15, 16, 17, 18].forEach(function (id) { delete quiz.answers[String(id)]; });
    }
    var ref = nextRef();
    var photos = {};
    if (quiz.answers['48'] === 'Yes') {
      D.PHOTO_SLOTS.forEach(function (slot) {
        if (quiz.photos && quiz.photos[slot.key]) photos[slot.key] = quiz.photos[slot.key];
      });
    }
    var sub = {
      ref: ref,
      createdAt: new Date().toISOString(),
      name: name,
      email: email,
      countryKey: quiz.answers['2'] || 'US',
      statusIndex: 0,
      questionnaireStatus: 'Submitted',
      published: false,
      consents: clone(quiz.consents),
      answers: clone(quiz.answers),
      texts: clone(quiz.texts),
      extras: clone(quiz.extras),
      photos: photos,
      privateNotes: '',
      recommendation: { products: [], shippingOverride: null, publishedAt: null },
      checklist: {},
      order: null,
      selection: null
    };
    if (!saveSub(sub)) {
      quiz.errorMsg = 'We could not save your profile on this device because storage is full. Please remove a photograph and try again.';
      renderQuiz(true);
      return;
    }
    drop(KEYS.draft);
    D.PHOTO_SLOTS.forEach(function (s) { drop(KEYS.draftPhoto + s.key); });
    quiz = newQuiz();
    quiz.mode = 'done';
    quiz.submittedRef = ref;
    renderQuiz();
    updateAdminBadge();
  }

  /* ------------------------------------------------------------------ photo upload (resize to keep storage small) */
  function compressImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var maxDim = 820;
          var scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
          canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          cb(canvas.toDataURL('image/jpeg', 0.72));
        } catch (e) {
          toast('We could not prepare that image. Please try another one.');
        }
      };
      img.onerror = function () { toast('We could not read that image. Please try another one.'); };
      img.src = reader.result;
    };
    reader.onerror = function () { toast('We could not read that file. Please try another one.'); };
    reader.readAsDataURL(file);
  }

  function handlePhotoInput(input) {
    var slot = input.getAttribute('data-photo');
    var file = input.files && input.files[0];
    if (!file || !slot) return;
    if (!/^image\//.test(file.type)) { toast('Please choose an image file.'); return; }
    if (file.size > 20 * 1024 * 1024) { toast('That image is too large. Please choose one under 20 MB.'); return; }
    toast('Preparing your photograph\u2026');
    compressImage(file, function (dataUrl) {
      if (!persist(KEYS.draftPhoto + slot, dataUrl)) return;
      quiz.photos[slot] = dataUrl;
      quiz.restored = false;
      saveDraft();
      renderQuiz(true);
      toast('Photograph added.');
    });
  }

  /* ------------------------------------------------------------------ event handling */
  function handleClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var gotoEl = t.closest('[data-goto]');
    if (gotoEl) {
      e.preventDefault();
      showView(gotoEl.getAttribute('data-goto'));
      return;
    }
    var el = t.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');

    if (act === 'home-cur') {
      homeState.cur = el.getAttribute('data-cur');
      renderHomeShipping();
      return;
    }
    if (act === 'q-opt') { toggleOption(el.getAttribute('data-qid'), el.getAttribute('data-value')); return; }
    if (act === 'q-next') { quizNext(); return; }
    if (act === 'q-back') {
      if (quiz.step > 1) {
        quiz.step -= 1; quiz.missing = null; quiz.errorMsg = ''; quiz.confirmReset = false; quiz.restored = false;
        saveDraft(); renderQuiz();
      }
      return;
    }
    if (act === 'q-edit-step') {
      quiz.step = Number(el.getAttribute('data-step')) || 1;
      quiz.missing = null; quiz.errorMsg = ''; quiz.confirmReset = false; quiz.restored = false;
      saveDraft(); renderQuiz();
      return;
    }
    if (act === 'q-consent') {
      var k = el.getAttribute('data-key');
      quiz.consents[k] = !quiz.consents[k];
      el.setAttribute('aria-checked', quiz.consents[k] ? 'true' : 'false');
      if (quiz.errorMsg) { quiz.errorMsg = ''; var errBox = document.getElementById('consentError'); if (errBox) errBox.remove(); }
      quiz.restored = false;
      saveDraft();
      return;
    }
    if (act === 'q-remove-photo') {
      var slot = el.getAttribute('data-slot');
      quiz.photos[slot] = null;
      drop(KEYS.draftPhoto + slot);
      saveDraft();
      renderQuiz(true);
      return;
    }
    if (act === 'q-resume-dismiss') { quiz.restored = false; renderQuiz(true); return; }
    if (act === 'q-reset-ask') { quiz.confirmReset = true; renderQuiz(true); return; }
    if (act === 'q-reset-cancel') { quiz.confirmReset = false; renderQuiz(true); return; }
    if (act === 'q-reset-yes') { resetQuiz(true); toast('Started over \u2014 Step 1.'); return; }
    if (act === 'q-submit') { submitProfile(); return; }
    if (act === 'q-start-new') { resetQuiz(true); return; }

    if (act.indexOf('sel-') === 0 && typeof BS.selectionAction === 'function') { BS.selectionAction(act, el, e); return; }
    if (act.indexOf('adm-') === 0 && typeof BS.adminAction === 'function') { BS.adminAction(act, el, e); return; }
  }

  function handleChange(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var field = t.getAttribute('data-field');
    if (field === 'q-select') {
      var qid = t.getAttribute('data-qid');
      quiz.answers[qid] = t.value || '';
      if (String(quiz.missing) === String(qid)) quiz.missing = null;
      quiz.restored = false;
      saveDraft();
      renderQuiz(true);
      return;
    }
    if (field === 'contact-name') { quiz.contacts.name = t.value; quiz.restored = false; saveDraft(); return; }
    if (field === 'contact-email') { quiz.contacts.email = t.value; quiz.restored = false; saveDraft(); return; }
    if (t.getAttribute('data-photo')) { handlePhotoInput(t); return; }
    if (field && field.indexOf('sel-') === 0 && typeof BS.selectionChange === 'function') { BS.selectionChange(field, t, e); return; }
    if (field && field.indexOf('adm-') === 0 && typeof BS.adminChange === 'function') { BS.adminChange(field, t, e); return; }
  }

  function handleInput(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var field = t.getAttribute('data-field');
    if (field === 'contact-name') { quiz.contacts.name = t.value; quiz.restored = false; saveDraft(); return; }
    if (field === 'contact-email') { quiz.contacts.email = t.value; quiz.restored = false; saveDraft(); return; }
    var textId = t.getAttribute('data-text');
    if (textId) { quiz.texts[textId] = t.value; quiz.restored = false; saveDraft(); return; }
    var extraKey = t.getAttribute('data-extra');
    if (extraKey) { quiz.extras[extraKey] = t.value; quiz.restored = false; saveDraft(); return; }
    if (field && field.indexOf('sel-') === 0 && typeof BS.selectionInput === 'function') { BS.selectionInput(field, t, e); return; }
    if (field && field.indexOf('adm-') === 0 && typeof BS.adminInput === 'function') { BS.adminInput(field, t, e); return; }
  }

  /* ------------------------------------------------------------------ init & exports */
  function init() {
    loadDraftIntoQuiz();
    renderHomeRegions();
    renderHomeFaq();
    updateAdminBadge();
    document.addEventListener('click', handleClick);
    document.addEventListener('change', handleChange);
    document.addEventListener('input', handleInput);
    var sel = document.getElementById('regionSelect');
    if (sel) {
      sel.addEventListener('change', function () {
        homeState.region = sel.value;
        var r = getRegion(sel.value);
        homeState.cur = r.currency;
        renderHomeShipping();
      });
    }
    if (typeof BS.initSelection === 'function') BS.initSelection();
    if (typeof BS.initChat === 'function') BS.initChat();
    if (typeof BS.initAdmin === 'function') BS.initAdmin();
    if (typeof BS.initJeong === 'function') BS.initJeong();
  }

  BS.D = D;
  BS.KB = KEYS;
  BS.esc = esc; BS.$ = $; BS.$all = $all; BS.uid = uid; BS.clone = clone; BS.pad = pad; BS.scrollToEl = scrollToEl;
  BS.store = store; BS.persist = persist; BS.drop = drop;
  BS.getSettings = getSettings; BS.saveSettings = saveSettings;
  BS.getCatalog = getCatalog; BS.saveCatalog = saveCatalog;
  BS.subIndex = subIndex; BS.getSub = getSub; BS.getStoredSub = getStoredSub; BS.saveSub = saveSub; BS.removeSub = removeSub;
  BS.listStoredSubs = listStoredSubs; BS.allSubsWithSample = allSubsWithSample; BS.demoSub = demoSub; BS.saveDemoSel = saveDemoSel;
  BS.nextRef = nextRef; BS.nextOrderNo = nextOrderNo;
  BS.fmtMoney = fmtMoney; BS.fmtCurAmount = fmtCurAmount; BS.toCur = toCur;
  BS.getCountry = getCountry; BS.getRegion = getRegion; BS.regionOfCountry = regionOfCountry; BS.currencyChoices = currencyChoices;
  BS.tierIndexForGrams = tierIndexForGrams; BS.shippingFor = shippingFor;
  BS.dateFmt = dateFmt; BS.dateTimeFmt = dateTimeFmt;
  BS.productArt = productArt; BS.CHECK_SVG = CHECK_SVG; BS.TONES = TONES;
  BS.showView = showView; BS.toast = toast; BS.updateAdminBadge = updateAdminBadge; BS.renderHomeRefs = renderHomeRefs;
  BS.copyOrSelect = copyOrSelect; BS.selectTextEl = selectTextEl;
  BS.renderQuiz = renderQuiz; BS.questionById = questionById; BS.stepByN = stepByN;
  BS.isQuestionVisible = isQuestionVisible; BS.visibleQuestionIds = visibleQuestionIds;
  BS.extraTextVisible = extraTextVisible; BS.extraInputVisible = extraInputVisible; BS.answerDisplay = answerDisplay;
  BS.quizState = function () { return quiz; };
  BS.quizNext = quizNext;
  BS.validateStep = validateStep;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
  return BS;
})();
