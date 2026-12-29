/* BESPOKE SKIN — Jeong (정) home hero mascot placement editor (Admin only)
   The saved placement lives in localStorage['bs_jeong_layout'] as
   { x, y, size, rotate, pin }.  x and y are percentages of the home hero box
   for the mascot's top-left corner, so the spot holds on phone and desktop.
   No external network requests. */
(function () {
  'use strict';
  var BS = window.BS;
  if (!BS) return;

  var KEY = 'bs_jeong_layout';
  var SIZE_MIN = 48, SIZE_MAX = 150;
  var ROT_MIN = -35, ROT_MAX = 35;
  var DEFAULT_SIZE = 84;
  var DEFAULT_ROT = 7;
  var RATIO = 114 / 86; /* mascot.png height / width */

  var state = {
    editing: false,
    layout: null,
    drag: null
  };

  function clamp(n, lo, hi) {
    n = Number(n);
    if (!isFinite(n)) n = lo;
    return Math.min(hi, Math.max(lo, n));
  }
  function round(n, d) {
    var m = Math.pow(10, d == null ? 2 : d);
    return Math.round(Number(n) * m) / m;
  }
  function heroEl() { return document.querySelector('#view-home .hero'); }
  function mascotEl() { return document.getElementById('heroMascot'); }
  function homeVisible() {
    var v = document.getElementById('view-home');
    return !!(v && !v.hidden);
  }

  /* ------------------------------------------------------------------ saved layout */
  function readLayout() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (e) {}
    if (!raw) return null;
    try {
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return null;
      if (o.x == null || o.y == null) return null;
      if (!isFinite(Number(o.x)) || !isFinite(Number(o.y))) return null;
      return {
        x: clamp(o.x, 0, 100),
        y: clamp(o.y, 0, 100),
        size: clamp(o.size == null ? DEFAULT_SIZE : o.size, SIZE_MIN, SIZE_MAX),
        rotate: clamp(o.rotate == null ? DEFAULT_ROT : o.rotate, ROT_MIN, ROT_MAX),
        pin: !!o.pin
      };
    } catch (e) { return null; }
  }

  function writeLayout(layout) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(layout));
      return true;
    } catch (e) {
      BS.toast('저장 공간이 부족해 위치를 저장하지 못했습니다.');
      return false;
    }
  }

  /* ------------------------------------------------------------------ rendering */
  function clearHeroVars(hero) {
    hero.classList.remove('jeong-abs', 'jeong-pin', 'jeong-editing');
    hero.style.removeProperty('--jeong-size');
    hero.style.removeProperty('--jeong-rot');
    hero.style.removeProperty('--jeong-x');
    hero.style.removeProperty('--jeong-y');
    hero.style.removeProperty('--jeong-pin-left');
    hero.style.removeProperty('--jeong-pin-top');
  }

  function updatePinVars(layout) {
    var hero = heroEl();
    if (!hero || !layout || !layout.pin) return;
    if (!homeVisible()) return;
    var r = hero.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var docTop = r.top + (window.pageYOffset || 0);
    var docLeft = r.left + (window.pageXOffset || 0);
    hero.style.setProperty('--jeong-pin-left', round(docLeft + (layout.x / 100) * r.width, 1) + 'px');
    hero.style.setProperty('--jeong-pin-top', round(docTop + (layout.y / 100) * r.height, 1) + 'px');
  }

  /* Customer view (editing off): apply the saved placement, or the original flow layout. */
  function applyLayout() {
    var hero = heroEl(), mascot = mascotEl();
    if (!hero || !mascot) return;
    if (state.editing) { paintEditing(); return; }
    var layout = readLayout();
    if (!layout) { clearHeroVars(hero); return; }
    hero.classList.add('jeong-abs');
    hero.classList.remove('jeong-editing');
    hero.classList.toggle('jeong-pin', !!layout.pin);
    hero.style.setProperty('--jeong-size', layout.size + 'px');
    hero.style.setProperty('--jeong-rot', layout.rotate + 'deg');
    hero.style.setProperty('--jeong-x', round(layout.x, 3) + '%');
    hero.style.setProperty('--jeong-y', round(layout.y, 3) + '%');
    updatePinVars(layout);
  }

  /* Edit view: always positioned inside the Hero (so dragging maps to Hero percentages). */
  function paintEditing() {
    var hero = heroEl(), mascot = mascotEl();
    if (!hero || !mascot || !state.layout) return;
    var L = state.layout;
    hero.classList.add('jeong-abs', 'jeong-editing');
    hero.classList.remove('jeong-pin');
    hero.style.setProperty('--jeong-size', L.size + 'px');
    hero.style.setProperty('--jeong-rot', L.rotate + 'deg');
    hero.style.setProperty('--jeong-x', round(L.x, 3) + '%');
    hero.style.setProperty('--jeong-y', round(L.y, 3) + '%');
  }

  /* The original flow position of Jeong in the Hero, measured while classes are off. */
  function measureDefault() {
    var hero = heroEl(), mascot = mascotEl();
    if (!hero || !mascot) return { x: 0, y: 0, size: DEFAULT_SIZE, rotate: DEFAULT_ROT, pin: false };
    var hadEditing = hero.classList.contains('jeong-editing');
    clearHeroVars(hero);
    var prevAnim = mascot.style.animation;
    mascot.style.animation = 'none';
    var hr = hero.getBoundingClientRect();
    var mr = mascot.getBoundingClientRect();
    mascot.style.animation = prevAnim;
    var size = round(mr.width, 1) || DEFAULT_SIZE;
    var x = hr.width ? clamp(((mr.left - hr.left) / hr.width) * 100, 0, 100) : 0;
    var y = hr.height ? clamp(((mr.top - hr.top) / hr.height) * 100, 0, 100) : 0;
    if (hadEditing) hero.classList.add('jeong-editing');
    return {
      x: round(x, 2), y: round(y, 2),
      size: Math.round(clamp(size, SIZE_MIN, SIZE_MAX)),
      rotate: DEFAULT_ROT, pin: false
    };
  }

  function clampLayout() {
    var hero = heroEl();
    if (!hero || !state.layout) return;
    var hr = hero.getBoundingClientRect();
    if (!hr.width || !hr.height) return;
    var mw = state.layout.size, mh = state.layout.size * RATIO;
    var maxX = Math.max(0, ((hr.width - mw) / hr.width) * 100);
    var maxY = Math.max(0, ((hr.height - mh) / hr.height) * 100);
    state.layout.x = clamp(state.layout.x, 0, maxX);
    state.layout.y = clamp(state.layout.y, 0, maxY);
  }

  /* ------------------------------------------------------------------ mini toolbar */
  function ensureBar() {
    if (document.getElementById('jeongBar')) return;
    var bar = document.createElement('div');
    bar.id = 'jeongBar';
    bar.className = 'jeong-bar';
    bar.hidden = true;
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '정(Jeong) 위치 편집');
    bar.innerHTML =
      '<div class="jeong-bar-head">' +
        '<div class="jeong-bar-title"><b>정(Jeong)</b> 위치 편집</div>' +
        '<div class="jeong-bar-hint">정(Jeong)을 드래그해 옮기세요</div>' +
      '</div>' +
      '<label class="jeong-row" for="jeongSize">' +
        '<span class="jeong-row-label">크기</span>' +
        '<input type="range" class="jeong-range" id="jeongSize" min="' + SIZE_MIN + '" max="' + SIZE_MAX + '" step="1" aria-label="정(Jeong) 크기">' +
        '<span class="jeong-row-val" id="jeongSizeVal"></span>' +
      '</label>' +
      '<label class="jeong-row" for="jeongRot">' +
        '<span class="jeong-row-label">기울기</span>' +
        '<input type="range" class="jeong-range" id="jeongRot" min="' + ROT_MIN + '" max="' + ROT_MAX + '" step="1" aria-label="정(Jeong) 기울기">' +
        '<span class="jeong-row-val" id="jeongRotVal"></span>' +
      '</label>' +
      '<div class="jeong-seg" role="group" aria-label="홈에서 스크롤할 때 정(Jeong) 위치">' +
        '<button type="button" data-jeong-pin="0">스크롤 따라가기</button>' +
        '<button type="button" data-jeong-pin="1">홈 상단 고정</button>' +
      '</div>' +
      '<div class="jeong-actions">' +
        '<button type="button" class="btn soft sm" data-jeong-act="reset">기본값으로</button>' +
        '<button type="button" class="btn soft sm" data-jeong-act="cancel">취소</button>' +
        '<button type="button" class="btn sm" data-jeong-act="save">위치 저장</button>' +
      '</div>';
    document.body.appendChild(bar);

    var size = document.getElementById('jeongSize');
    var rot = document.getElementById('jeongRot');
    size.addEventListener('input', function () {
      if (!state.editing || !state.layout) return;
      state.layout.size = Math.round(clamp(Number(size.value), SIZE_MIN, SIZE_MAX));
      clampLayout();
      paintEditing();
      syncBar();
    });
    rot.addEventListener('input', function () {
      if (!state.editing || !state.layout) return;
      state.layout.rotate = Math.round(clamp(Number(rot.value), ROT_MIN, ROT_MAX));
      paintEditing();
      syncBar();
    });
    bar.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var seg = t.closest('[data-jeong-pin]');
      if (seg) {
        if (!state.layout) return;
        state.layout.pin = seg.getAttribute('data-jeong-pin') === '1';
        syncBar();
        return;
      }
      var actEl = t.closest('[data-jeong-act]');
      if (!actEl) return;
      var act = actEl.getAttribute('data-jeong-act');
      if (act === 'reset') {
        if (!state.editing) return;
        state.layout = measureDefault();
        clampLayout();
        paintEditing();
        syncBar();
        BS.toast('기본 위치로 되돌렸습니다. 「위치 저장」을 눌러야 반영됩니다.');
      } else if (act === 'cancel') {
        closeEditor();
      } else if (act === 'save') {
        saveEditor();
      }
    });
  }

  function syncBar() {
    var bar = document.getElementById('jeongBar');
    if (!bar || !state.layout) return;
    var L = state.layout;
    var size = document.getElementById('jeongSize');
    var rot = document.getElementById('jeongRot');
    if (size && document.activeElement !== size) size.value = String(Math.round(L.size));
    if (rot && document.activeElement !== rot) rot.value = String(Math.round(L.rotate));
    var sv = document.getElementById('jeongSizeVal');
    var rv = document.getElementById('jeongRotVal');
    if (sv) sv.textContent = Math.round(L.size) + 'px';
    if (rv) rv.textContent = (L.rotate > 0 ? '+' : '') + Math.round(L.rotate) + '°';
    BS.$all('[data-jeong-pin]', bar).forEach(function (b) {
      var on = (b.getAttribute('data-jeong-pin') === '1') === !!L.pin;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ------------------------------------------------------------------ open / close / save */
  function openEditor() {
    ensureBar();
    var hero = heroEl(), mascot = mascotEl();
    if (!hero || !mascot) return;
    BS.showView('home');
    var saved = readLayout();
    state.editing = true;
    document.body.classList.add('jeong-editing');
    var bar = document.getElementById('jeongBar');
    if (bar) bar.hidden = false;
    state.layout = saved ? saved : measureDefault();
    clampLayout();
    paintEditing();
    syncBar();
  }

  function closeEditor() {
    state.editing = false;
    state.drag = null;
    document.body.classList.remove('jeong-editing');
    var bar = document.getElementById('jeongBar');
    if (bar) bar.hidden = true;
    var hero = heroEl(), mascot = mascotEl();
    if (hero) hero.classList.remove('jeong-editing');
    if (mascot) mascot.classList.remove('dragging');
    applyLayout();
  }

  function saveEditor() {
    if (!state.layout) return;
    var L = state.layout;
    var out = {
      x: round(clamp(L.x, 0, 100), 2),
      y: round(clamp(L.y, 0, 100), 2),
      size: Math.round(clamp(L.size, SIZE_MIN, SIZE_MAX)),
      rotate: Math.round(clamp(L.rotate, ROT_MIN, ROT_MAX)),
      pin: !!L.pin
    };
    if (!writeLayout(out)) return;
    closeEditor();
    BS.toast('정(Jeong) 위치를 저장했습니다.');
  }

  /* ------------------------------------------------------------------ drag (mouse + touch) */
  function onDown(e) {
    if (!state.editing || !state.layout) return;
    var mascot = mascotEl(), hero = heroEl();
    if (!mascot || !hero) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    var hr = hero.getBoundingClientRect();
    var mw = state.layout.size, mh = mw * RATIO;
    state.drag = {
      id: e.pointerId,
      sx: e.clientX, sy: e.clientY,
      left: (state.layout.x / 100) * hr.width,
      top: (state.layout.y / 100) * hr.height,
      hw: hr.width, hh: hr.height, mw: mw, mh: mh
    };
    try { mascot.setPointerCapture(e.pointerId); } catch (err) {}
    mascot.classList.add('dragging');
  }

  function onMove(e) {
    var d = state.drag;
    if (!d || e.pointerId !== d.id) return;
    e.preventDefault();
    var dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    var maxL = Math.max(0, d.hw - d.mw), maxT = Math.max(0, d.hh - d.mh);
    var nl = clamp(d.left + dx, 0, maxL);
    var nt = clamp(d.top + dy, 0, maxT);
    state.layout.x = d.hw ? (nl / d.hw) * 100 : 0;
    state.layout.y = d.hh ? (nt / d.hh) * 100 : 0;
    paintEditing();
  }

  function onUp(e) {
    var d = state.drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    state.drag = null;
    var mascot = mascotEl();
    if (mascot) {
      try { mascot.releasePointerCapture(d.id); } catch (err) {}
      mascot.classList.remove('dragging');
    }
  }

  /* ------------------------------------------------------------------ view changes */
  function jeongViewChange(name) {
    if (state.editing && name !== 'home') {
      closeEditor();
      BS.toast('배치 편집을 취소했습니다.');
    }
    if (name === 'home') applyLayout();
  }

  function initJeong() {
    ensureBar();
    var mascot = mascotEl();
    if (mascot) mascot.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', function () {
      if (state.editing) { clampLayout(); paintEditing(); }
      else applyLayout();
    });
    applyLayout();
  }

  BS.initJeong = initJeong;
  BS.openJeongEditor = openEditor;
  BS.jeongViewChange = jeongViewChange;
  BS.applyJeongLayout = applyLayout;
})();
