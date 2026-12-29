/* BESPOKE SKIN — Admin dashboard (owner only, Korean UI)
   Lock screen, submissions, full profile, internal checklists, manual recommendation builder,
   product database, shipping settings, email templates and customer data deletion. */
(function () {
  'use strict';
  var BS = window.BS;
  var D = BS.D;
  var esc = BS.esc;

  var ADMIN_SESSION_KEY = 'bs_admin_ok_v1';

  var STATUS_KO = ['신규 접수', '검토 중', '추천 준비 중', '추천 발송 완료', '고객 선택 대기', '결제 대기', '결제 완료', '배송 준비', '배송 중', '배송 완료', '취소됨'];

  var admState = {
    tab: 'subs',
    openRef: null,
    unlockedMem: false,
    lockErr: false,
    pendingNoteSub: null,
    noteTimer: null,
    recEdit: null,
    recErr: '',
    catalogEdit: null,
    catErr: '',
    settingsDraft: null,
    confirmDelRef: null,
    confirmRecDel: null,
    confirmOrderCancel: null,
    confirmCatDel: null,
    confirmCatReset: false,
    confirmChatClear: false,
    chatReplyDraft: ''
  };

  /* ------------------------------------------------------------------ small helpers */
  function isUnlocked() {
    if (admState.unlockedMem) return true;
    try { return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1'; }
    catch (e) { return false; }
  }
  function statusClass(i) {
    if (i === 10) return 'red';
    if (i === 6 || i === 7 || i === 8 || i === 9) return 'green';
    if (i === 0 || i === 1 || i === 2 || i === 5) return 'amber';
    return 'quiet';
  }
  function effStatus(sub) {
    if (sub.ref === D.DEMO.ref && sub.order) {
      if (sub.order.cancelledAt) return 10;
      if (sub.order.deliveredAt) return 9;
      if (sub.order.tracking) return 8;
      if (sub.order.paidAt) return 7;
      return 5;
    }
    return typeof sub.statusIndex === 'number' ? sub.statusIndex : 0;
  }
  function statusBadge(i) {
    return '<span class="badge ' + statusClass(i) + '" title="' + esc(D.STATUSES[i] || '') + '">' + esc(STATUS_KO[i] || '') + '</span>';
  }
  function budgetText(sub) {
    var v = (sub.answers && sub.answers['45']) || '';
    if (v === 'Custom budget' && sub.extras && sub.extras.q45_custom) return 'USD $' + sub.extras.q45_custom + ' (custom)';
    return v || '\u2014';
  }
  function userAnswer(sub, id) {
    var q = BS.questionById(id);
    if (!q) return '';
    if (q.type === 'textarea') return String((sub.texts && sub.texts[id]) || '').trim();
    return BS.answerDisplay(q, sub.answers ? sub.answers[id] : '');
  }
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
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          cb(canvas.toDataURL('image/jpeg', 0.72));
        } catch (e) { BS.toast('이미지를 변환하지 못했습니다.'); }
      };
      img.onerror = function () { BS.toast('이미지를 읽지 못했습니다.'); };
      img.src = reader.result;
    };
    reader.onerror = function () { BS.toast('파일을 읽지 못했습니다.'); };
    reader.readAsDataURL(file);
  }

  /* ------------------------------------------------------------------ lock screen */
  function lockHtml() {
    var h = '<div class="lock-card" id="adminLock">';
    h += '<h1>관리자 전용</h1>';
    h += '<p>BESPOKE SKIN 관리자 대시보드입니다. 고객의 스킨 프로필과 사진이 들어 있으니 비밀번호를 입력해 주세요.</p>';
    h += '<div class="field"><label for="admPass">비밀번호</label><input class="input" type="password" id="admPass" autocomplete="off" placeholder="관리자 비밀번호" aria-describedby="admLockHint"></div>';
    if (admState.lockErr) h += '<p class="error-line">비밀번호가 맞지 않습니다. 다시 입력해 주세요.</p>';
    h += '<button type="button" class="btn block mt12" data-act="adm-unlock">잠금 해제</button>';
    h += '<p class="lock-hint" id="admLockHint">테스트용 초기 비밀번호: <strong>bespoke2026</strong><br>(「배송·설정」 탭에서 바꿀 수 있습니다. 이 잠금은 기기 안에서만 동작하는 간단한 잠금입니다.)</p>';
    h += '</div>';
    return h;
  }
  function tryUnlock(val) {
    if (String(val) === String(BS.getSettings().password)) {
      admState.unlockedMem = true;
      admState.lockErr = false;
      try { window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1'); } catch (e) {}
      renderAdmin(false);
    } else {
      admState.lockErr = true;
      renderAdmin(true);
    }
  }

  /* ------------------------------------------------------------------ submissions list */
  function subsListHtml() {
    var stored = BS.listStoredSubs();
    var h = '';
    if (!stored.length) {
      h += '<div class="adm-empty"><p style="margin:0 0 6px;font-weight:600">아직 접수된 스킨 프로필이 없습니다.</p><p style="margin:0">50문항 스킨 분석을 제출하면 이곳에 표시됩니다. 먼저 테스트로 한 건 제출해 보세요.</p></div>';
    } else {
      h += '<p class="adm-note">고객이 제출한 스킨 프로필입니다. 카드를 누르면 전체 응답과 추천 빌더가 열립니다. 신규 접수는 <span class="badge amber">새 접수</span> 배지로 표시됩니다.</p>';
      stored.forEach(function (sub) {
        var st = sub.statusIndex || 0;
        var rec = sub.recommendation && sub.recommendation.products ? sub.recommendation.products : [];
        var photoCount = 0;
        if (sub.photos) Object.keys(sub.photos).forEach(function (k) { if (sub.photos[k]) photoCount++; });
        h += '<button type="button" class="sub-card" data-act="adm-open" data-ref="' + esc(sub.ref) + '">' +
          '<div class="sub-top"><span class="sub-name">' + esc(sub.name || '이름 없음') + '</span><span class="sub-ref">' + esc(sub.ref) + '</span></div>' +
          '<div class="sub-meta">' + esc(BS.getCountry(sub.countryKey).label) + ' \u00B7 ' + esc(BS.dateFmt(sub.createdAt)) + ' \u00B7 ' + esc(sub.email || '') + '</div>' +
          '<div class="sub-meta">피부 타입: ' + esc(userAnswer(sub, 6) || '\u2014') + ' \u00B7 최우선 고민: ' + esc(userAnswer(sub, 12) || '\u2014') + ' \u00B7 예산: ' + esc(budgetText(sub)) + '</div>' +
          '<div class="sub-badges">' + statusBadge(st) +
          (st === 0 ? '<span class="badge amber">새 접수</span>' : '') +
          (rec.length ? (sub.published ? '<span class="badge green">추천 게시됨 (' + rec.length + '개)</span>' : '<span class="badge quiet">추천 작성 중 (' + rec.length + '개)</span>') : '') +
          (sub.order ? '<span class="badge char">주문 ' + esc(sub.order.no) + ' \u00B7 ' + esc(STATUS_KO[effStatus(sub)] || '') + '</span>' : '') +
          (photoCount ? '<span class="badge quiet">사진 ' + photoCount + '장</span>' : '') +
          '</div></button>';
      });
    }
    h += '<p class="adm-note mt12">샘플 데이터 (고객 아님 \u00B7 수정 불가)</p>';
    var demo = BS.demoSub();
    var demoRec = demo.recommendation && demo.recommendation.products ? demo.recommendation.products.length : 0;
    h += '<button type="button" class="sub-card" data-act="adm-open" data-ref="' + esc(D.DEMO.ref) + '">' +
      '<div class="sub-top"><span class="sub-name">Sample Client</span><span class="sub-ref">' + esc(D.DEMO.ref) + '</span></div>' +
      '<div class="sub-meta">United States \u00B7 샘플 추천 ' + demoRec + '개 \u00B7 My Selection 기본 예시</div>' +
      '<div class="sub-badges"><span class="badge quiet">샘플</span>' + statusBadge(effStatus(demo)) + (demo.order ? '<span class="badge char">주문 ' + esc(demo.order.no) + '</span>' : '') + '</div></button>';
    return h;
  }

  /* ------------------------------------------------------------------ recommendation builder helpers */
  function newRecDraft() {
    return {
      name: '', brand: '', category: 'Other', priceUsd: '', weightG: '', volume: '',
      main: '', reason: '', purpose: '', usage: '', frequency: '',
      when: 'Morning & Evening', precautions: '', art: 'jar', tone: 'mist',
      internalNote: '', image: null, catalogId: ''
    };
  }
  function recDraftFromProduct(p) {
    return {
      name: p.name || '', brand: p.brand || '', category: p.category || 'Other',
      priceUsd: p.priceUsd == null ? '' : p.priceUsd, weightG: p.weightG == null ? '' : p.weightG,
      volume: p.volume || '', main: p.main || '', reason: p.reason || '', purpose: p.purpose || '',
      usage: p.usage || '', frequency: p.frequency || '', when: p.when || 'Morning & Evening',
      precautions: p.precautions || '', art: p.art || 'jar', tone: p.tone || 'mist',
      internalNote: p.internalNote || '', image: p.image || null, catalogId: p.catalogId || ''
    };
  }
  function recDraftFromCatalog(c) {
    return {
      name: c.name || '', brand: c.brand || '', category: c.category || 'Other',
      priceUsd: c.priceUsd == null ? '' : c.priceUsd, weightG: c.weightG == null ? '' : c.weightG,
      volume: '', main: c.main || '', reason: '', purpose: c.purpose || '',
      usage: c.usage || '', frequency: c.frequency || '', when: c.when || 'Morning & Evening',
      precautions: c.precautions || '', art: c.art || 'jar', tone: c.tone || 'mist',
      internalNote: c.notes || '', image: c.image || null, catalogId: c.id || ''
    };
  }
  function optionsHtml(list, current) {
    return list.map(function (o) {
      return '<option value="' + esc(o) + '"' + (current === o ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }
  function recFormHtml() {
    var ed = admState.recEdit;
    if (!ed) return '';
    var d = ed.draft;
    var h = '<div class="fill mt12" id="recForm">';
    h += '<div class="adm-sec-head"><h3 style="margin:0;font-size:14px">' + (ed.rid ? '추천 제품 수정' : '추천 제품 추가') + '</h3><button type="button" class="linkbtn quiet" data-act="adm-rec-cancel">닫기</button></div>';
    if (admState.recErr) h += '<p class="error-line">' + esc(admState.recErr) + '</p>';
    function inp(label, key, type) {
      var v = d[key] == null ? '' : d[key];
      return '<div class="adm-field"><label>' + esc(label) + '</label><input class="adm-input" type="' + (type || 'text') + '"' +
        (type === 'number' ? ' inputmode="decimal" step="any" min="0"' : '') +
        ' data-field="adm-rec" data-rec="' + key + '" value="' + esc(v) + '"></div>';
    }
    function ta(label, key) {
      var v = d[key] == null ? '' : d[key];
      return '<div class="adm-field mt8"><label>' + esc(label) + '</label><textarea class="adm-textarea" data-field="adm-rec" data-rec="' + key + '">' + esc(v) + '</textarea></div>';
    }
    function sel(label, key, list) {
      return '<div class="adm-field"><label>' + esc(label) + '</label><select class="adm-select" data-field="adm-rec" data-rec="' + key + '">' + optionsHtml(list, d[key]) + '</select></div>';
    }
    h += '<div class="adm-row two">' + inp('제품명 *', 'name') + inp('브랜드 *', 'brand') + '</div>';
    h += '<div class="adm-row two mt8">' + sel('카테고리', 'category', D.CATEGORIES) + sel('사용 시점', 'when', ['Morning & Evening', 'Morning', 'Evening']) + '</div>';
    h += '<div class="adm-row two mt8">' + inp('가격 (USD) *', 'priceUsd', 'number') + inp('중량 (g) *', 'weightG', 'number') + '</div>';
    h += '<div class="adm-row two mt8">' + inp('용량 표기 (선택, 예: 200 ml)', 'volume') + inp('사용 빈도 (예: Every evening.)', 'frequency') + '</div>';
    h += ta('주요 성분', 'main');
    h += ta('추천 이유 (고객에게 표시) *', 'reason');
    h += ta('사용 목적', 'purpose');
    h += ta('사용법', 'usage');
    h += ta('주의사항', 'precautions');
    h += ta('내부 메모 (고객 비노출)', 'internalNote');
    h += '<div class="adm-row two mt8">' + sel('이미지 스타일', 'art', ['pump', 'toner', 'dropper', 'essence', 'tube', 'jar', 'ampoule']) + sel('이미지 색감', 'tone', ['mist', 'sand', 'sage', 'pearl', 'slate', 'clay']) + '</div>';
    h += '<div class="adm-field mt8"><label>제품 이미지 (선택 \u2014 비우면 위 스타일로 자동 그림)</label><div class="row">' +
      '<div class="rec-thumb">' + BS.productArt(d.art || 'jar', d.tone || 'mist', d.image) + '</div>' +
      '<label class="btn soft sm file-btn">이미지 업로드<input type="file" accept="image/*" data-field="adm-img" data-adm-img="rec" aria-label="제품 이미지 업로드"></label>' +
      (d.image ? '<button type="button" class="btn quiet sm" data-act="adm-rec-img-remove">이미지 제거</button>' : '') +
      '</div></div>';
    h += '<div class="adm-actions"><button type="button" class="btn sm" data-act="adm-rec-save" data-ref="' + esc(admState.openRef || '') + '">저장</button><button type="button" class="btn soft sm" data-act="adm-rec-cancel">취소</button></div>';
    h += '</div>';
    return h;
  }

  function clItemHtml(ref, group, idx, text, checked) {
    return '<label class="cl-item' + (checked ? ' checked' : '') + '">' +
      '<input type="checkbox" data-field="adm-cl" data-ref="' + esc(ref) + '" data-group="' + group + '" data-idx="' + idx + '"' + (checked ? ' checked' : '') + '>' +
      '<span class="cbox" aria-hidden="true">' + BS.CHECK_SVG + '</span><span class="cl-text">' + esc(text) + '</span></label>';
  }

  function answersCardHtml(sub) {
    var ans = sub.answers || {};
    var texts = sub.texts || {};
    var extras = sub.extras || {};
    var answered = 0;
    D.STEPS.forEach(function (step) {
      BS.visibleQuestionIds(step, ans).forEach(function (id) {
        var q = BS.questionById(id);
        var v = q.type === 'textarea' ? String(texts[id] || '').trim() : ans[String(id)];
        if (Array.isArray(v) ? v.length : (v != null && v !== '')) answered++;
      });
    });
    var h = '<div class="adm-card"><div class="adm-sec-head"><h2>전체 응답</h2><span class="badge quiet">' + answered + '개 문항 응답</span></div>';
    D.STEPS.forEach(function (step) {
      if (step.n === 14) return;
      var ids = BS.visibleQuestionIds(step, ans);
      if (!ids.length) return;
      h += '<details class="adm-fold mt8"' + (step.n === 1 ? ' open' : '') + '><summary>' + step.code + ' \u2014 ' + esc(step.title) + ' (' + ids.length + '문항)</summary><div class="fold-body">';
      ids.forEach(function (id) {
        var q = BS.questionById(id);
        var raw = q.type === 'textarea' ? String(texts[id] || '').trim() : BS.answerDisplay(q, ans[String(id)]);
        h += '<div class="qa-adm"><div class="q">' + id + '. ' + esc(q.q) + '</div><div class="a">' + (raw ? esc(raw) : '<span class="muted">(응답 없음)</span>') + '</div></div>';
        if (q.extraText && BS.extraTextVisible(q, ans[String(id)])) {
          var et = String(extras[q.extraText.key] || '').trim();
          h += '<div class="qa-adm"><div class="q">' + esc(q.extraText.label) + '</div><div class="a">' + (et ? esc(et) : '<span class="muted">(응답 없음)</span>') + '</div></div>';
        }
        if (q.extraInput && BS.extraInputVisible(q, ans[String(id)])) {
          var ei = String(extras[q.extraInput.key] || '').trim();
          h += '<div class="qa-adm"><div class="q">' + esc(q.extraInput.label) + '</div><div class="a">' + (ei ? esc((q.extraInput.prefix || '') + ei) : '<span class="muted">(응답 없음)</span>') + '</div></div>';
        }
        if (id === 48) {
          var cn = 0;
          if (sub.photos) Object.keys(sub.photos).forEach(function (k) { if (sub.photos[k] && ans['48'] === 'Yes') cn++; });
          h += '<div class="qa-adm"><div class="q">첨부 사진</div><div class="a">' + (ans['48'] === 'Yes' ? (cn ? cn + '장 업로드' : '없음') : '없음 (Q48 No)') + '</div></div>';
        }
      });
      h += '</div></details>';
    });
    h += '</div>';
    return h;
  }

  function detailHtml(ref) {
    var sub = BS.getSub(ref);
    if (!sub) { admState.openRef = null; return subsListHtml(); }
    var isSample = ref === D.DEMO.ref;
    var st = effStatus(sub);
    var country = BS.getCountry(sub.countryKey);
    var region = BS.getRegion(country.region);
    var ans = sub.answers || {};
    var regionName = region.name;

    var h = '<div class="adm-card">';
    h += '<div class="row" style="justify-content:space-between;margin-bottom:6px">' +
      '<button type="button" class="linkbtn quiet" data-act="adm-back">\u2190 접수 목록</button>' +
      '<button type="button" class="linkbtn" data-act="adm-preview" data-ref="' + esc(ref) + '">고객 화면 미리보기 \u2192</button></div>';
    h += '<div class="adm-sec-head" style="margin-bottom:4px"><h2 style="font-size:18px">' + esc(sub.name || (isSample ? 'Sample Client' : '이름 없음')) + '</h2><span class="sub-ref">' + esc(sub.ref) + '</span></div>';
    h += '<p class="adm-note">' + esc(country.label) + ' \u00B7 ' + esc(sub.email || '') + ' \u00B7 접수 ' + esc(BS.dateTimeFmt(sub.createdAt)) + ' \u00B7 ' + esc(D.STATUSES[st] || '') + '</p>';
    h += '<div class="sub-badges mt8">' + statusBadge(st) +
      (sub.published && sub.recommendation && sub.recommendation.products && sub.recommendation.products.length ? '<span class="badge green">고객에게 게시됨</span>' : '<span class="badge quiet">미게시</span>') +
      (sub.order ? '<span class="badge char">주문 ' + esc(sub.order.no) + '</span>' : '') +
      (isSample ? '<span class="badge quiet">샘플 데이터 \u00B7 수정 불가</span>' : '') + '</div>';
    if (!isSample) {
      h += '<div class="adm-field mt12"><label for="admStatusSel">진행 상태 변경 (11단계)</label>' +
        '<select id="admStatusSel" class="adm-select" data-field="adm-status" data-ref="' + esc(ref) + '">' +
        D.STATUSES.map(function (s, i) {
          return '<option value="' + i + '"' + (i === st ? ' selected' : '') + '>' + (i + 1) + '. ' + STATUS_KO[i] + ' \u2014 ' + esc(s) + '</option>';
        }).join('') + '</select></div>';
    } else {
      h += '<div class="notice warn mt12"><b>샘플 데이터</b>My Selection에 기본으로 보이는 예시 추천입니다. 수정·삭제할 수 없습니다. 실제 흐름을 테스트하려면 50문항 분석을 제출해 주세요.</div>';
    }
    h += '</div>';

    /* profile summary */
    var concerns = Array.isArray(ans['11']) ? ans['11'] : [];
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>프로필 요약</h2></div><div class="profile-grid" style="margin-top:0">';
    h += '<div class="pg-item"><span class="k">피부 타입</span><span class="v">' + esc(userAnswer(sub, 6) || '\u2014') + '</span></div>';
    h += '<div class="pg-item"><span class="k">최우선 고민</span><span class="v">' + esc(userAnswer(sub, 12) || '\u2014') + '</span></div>';
    h += '<div class="pg-item"><span class="k">선호 예산</span><span class="v">' + esc(budgetText(sub)) + '</span></div>';
    h += '<div class="pg-item"><span class="k">선호 루틴</span><span class="v">' + esc(userAnswer(sub, 42) || '\u2014') + '</span></div>';
    h += '<div class="pg-item"><span class="k">제품 반응</span><span class="v">' + esc(userAnswer(sub, 19) || '\u2014') + '</span></div>';
    h += '<div class="pg-item"><span class="k">거주지</span><span class="v">' + esc(country.label) + ' \u00B7 ' + esc(regionName) + '</span></div>';
    h += '</div>';
    if (concerns.length) {
      h += '<div class="chips">';
      concerns.forEach(function (c) { h += '<span class="chip">' + esc(c) + '</span>'; });
      h += '</div>';
    }
    h += '</div>';

    /* full answers */
    h += answersCardHtml(sub);

    /* photos */
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>업로드 사진</h2><span class="internal-badge">내부 열람 \u00B7 고객 비노출</span></div>';
    var photoKeys = [];
    if (sub.photos) D.PHOTO_SLOTS.forEach(function (slot) { if (sub.photos[slot.key]) photoKeys.push(slot); });
    if (photoKeys.length) {
      h += '<p class="adm-note">고객이 자발적으로 제출한 사진입니다. 추천 준비 목적 외에는 사용하지 않으며, 고객 데이터 삭제 시 함께 삭제됩니다.</p><div class="photo-adm mt8">';
      photoKeys.forEach(function (slot) {
        h += '<figure><img src="' + esc(sub.photos[slot.key]) + '" alt="' + esc(slot.label) + ' 고객 사진"><figcaption>' + esc(slot.label) + '</figcaption></figure>';
      });
      h += '</div>';
    } else {
      h += '<p class="adm-note">업로드된 사진이 없습니다. (Q48에서 No를 선택했거나 사진을 첨부하지 않았습니다.)</p>';
    }
    h += '</div>';

    if (isSample) {
      h += '<div class="adm-card"><div class="adm-sec-head"><h2>샘플 추천 구성</h2></div>';
      var dprods = (sub.recommendation && sub.recommendation.products) || [];
      dprods.forEach(function (p) {
        h += '<div class="rec-item"><div class="rec-thumb">' + BS.productArt(p.art, p.tone, p.image) + '</div><div class="rec-info"><div class="rb">' + esc(p.brand || '') + '</div><div class="rn">' + esc(p.name || '') + '</div><div class="rm">' + esc(p.category || '') + ' \u00B7 USD $' + (Number(p.priceUsd) || 0).toFixed(2) + ' \u00B7 ' + esc(p.weightG || 0) + 'g \u00B7 ' + esc(p.when || '') + '</div></div></div>';
      });
      h += '</div>';
      return h;
    }

    /* internal notes */
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>내부 메모</h2><span class="internal-badge">고객 비노출</span></div>';
    h += '<textarea class="adm-textarea" data-field="adm-note" data-ref="' + esc(ref) + '" placeholder="고객에게는 보이지 않는 메모 (예: 특이사항, 재고 확인, 상담 기록)" aria-label="내부 메모">' + esc(sub.privateNotes || '') + '</textarea>';
    h += '<p class="adm-note mt8">입력하면 자동 저장됩니다.</p></div>';

    /* customs & regulatory checklist */
    var cl = sub.checklist || {};
    var common = D.CHECKLIST_COMMON;
    var regional = D.CHECKLISTS[region.code] || [];
    var commonChecked = Array.isArray(cl.common) ? cl.common : [];
    var regChecked = Array.isArray(cl.region) ? cl.region : [];
    var done = 0;
    common.forEach(function (_, i) { if (commonChecked[i]) done++; });
    regional.forEach(function (_, i) { if (regChecked[i]) done++; });
    var total = common.length + regional.length;
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>통관\u00B7규제 체크리스트 \u2014 ' + esc(country.label) + '</h2><span class="internal-badge">내부 메모 \u00B7 고객 비노출</span></div>';
    h += '<p class="adm-note">' + esc(regionName) + ' 권역 기준 참고용 체크리스트입니다. 법적 판단은 구매\u00B7발송 전에 한 번 더 확인하세요. <span class="cl-progress">완료 ' + done + ' / ' + total + '</span></p>';
    h += '<div class="mt8 small strong">공통</div>';
    common.forEach(function (text, i) { h += clItemHtml(ref, 'common', i, text, !!commonChecked[i]); });
    h += '<div class="mt8 small strong">' + esc(regionName) + ' \u00B7 ' + esc(region.code) + ' 전용</div>';
    regional.forEach(function (text, i) { h += clItemHtml(ref, 'region', i, text, !!regChecked[i]); });
    if (codeNote(region.code)) h += '<p class="adm-note mt8">' + esc(codeNote(region.code)) + '</p>';
    h += '</div>';

    /* recommendation builder */
    if (!sub.recommendation || typeof sub.recommendation !== 'object') sub.recommendation = { products: [], shippingOverride: null, publishedAt: null };
    if (!Array.isArray(sub.recommendation.products)) sub.recommendation.products = [];
    var products = sub.recommendation.products;
    var pub = !!(sub.published && products.length);
    h += '<div class="adm-card" id="builderCard"><div class="adm-sec-head"><div><h2>추천 제품 빌더</h2><p>제품을 추가\u00B7수정\u00B7정렬한 뒤 「고객에게 게시」를 누르면 고객의 My Selection에 표시됩니다.</p></div><span class="internal-badge">내부 메모 비노출</span></div>';
    h += '<div class="row">' +
      '<button type="button" class="btn soft sm" data-act="adm-preview" data-ref="' + esc(ref) + '">고객용 미리보기</button>' +
      '<button type="button" class="btn sm' + (pub ? ' soft' : '') + '" data-act="adm-publish" data-ref="' + esc(ref) + '" data-on="' + (pub ? '0' : '1') + '">' + (pub ? '게시 취소' : '고객에게 게시') + '</button>' +
      '</div>';
    if (!products.length) {
      h += '<p class="adm-note mt12">아직 추천 제품이 없습니다. 「＋ 새 제품 추가」를 누르거나 아래 「제품 DB에서 불러오기」로 제품을 넣어 주세요.</p>';
    } else {
      products.forEach(function (p, i) {
        h += '<div class="rec-item"><div class="rec-thumb">' + BS.productArt(p.art || 'jar', p.tone || 'mist', p.image) + '</div><div class="rec-info">' +
          '<div class="rb">' + esc(p.brand || '') + '</div><div class="rn">' + esc(p.name || '') + '</div>' +
          '<div class="rm">' + esc(p.category || '') + ' \u00B7 USD $' + (Number(p.priceUsd) || 0).toFixed(2) + ' \u00B7 ' + esc(p.weightG || 0) + 'g \u00B7 ' + esc(p.when || '') + (p.volume ? ' \u00B7 ' + esc(p.volume) : '') + '</div>' +
          (p.internalNote ? '<div class="rm mt8"><span class="internal-badge">내부 메모</span> ' + esc(p.internalNote) + '</div>' : '') +
          '<div class="rec-actions">' +
          '<button type="button" class="icon-btn" data-act="adm-rec-up" data-ref="' + esc(ref) + '" data-rid="' + esc(p.rid) + '" aria-label="위로"' + (i === 0 ? ' disabled' : '') + '>\u2191</button>' +
          '<button type="button" class="icon-btn" data-act="adm-rec-down" data-ref="' + esc(ref) + '" data-rid="' + esc(p.rid) + '" aria-label="아래로"' + (i === products.length - 1 ? ' disabled' : '') + '>\u2193</button>' +
          '<button type="button" class="icon-btn" data-act="adm-rec-edit" data-ref="' + esc(ref) + '" data-rid="' + esc(p.rid) + '">수정</button>' +
          (admState.confirmRecDel === p.rid
            ? '<button type="button" class="icon-btn danger" data-act="adm-rec-del-yes" data-ref="' + esc(ref) + '" data-rid="' + esc(p.rid) + '">정말 삭제</button>' +
              '<button type="button" class="icon-btn" data-act="adm-rec-del-cancel">취소</button>'
            : '<button type="button" class="icon-btn danger" data-act="adm-rec-del" data-ref="' + esc(ref) + '" data-rid="' + esc(p.rid) + '">삭제</button>') +
          '</div></div></div>';
      });
    }
    if (!admState.recEdit) {
      var catList = BS.getCatalog();
      var catOpts = '<option value="">제품 DB에서 불러오기\u2026</option>' + catList.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.brand) + ' \u2014 ' + esc(c.name) + ' (USD $' + (Number(c.priceUsd) || 0).toFixed(2) + ')</option>';
      }).join('');
      h += '<div class="row mt12"><button type="button" class="btn soft sm" data-act="adm-rec-new">\uFF0B 새 제품 추가</button>' +
        '<div class="adm-field grow" style="min-width:190px"><select class="adm-select" data-field="adm-cat-pick" data-ref="' + esc(ref) + '" aria-label="제품 DB에서 불러오기">' + catOpts + '</select></div></div>';
    }
    if (admState.recEdit) h += recFormHtml();

    /* shipping override */
    var settings = BS.getSettings();
    var allowance = Number(settings.packagingAllowanceGrams) || 0;
    if (products.length && !isSample) {
      var fullW = 0;
      products.forEach(function (p) { fullW += Number(p.weightG) || 0; });
      var packaged = fullW + allowance;
      var tier = BS.tierIndexForGrams(packaged);
      var est = BS.shippingFor(region.code, tier);
      var ov = sub.recommendation.shippingOverride;
      h += '<div class="fill mt12"><div class="adm-field"><label for="admShipOverride">배송비 확정값 (USD) \u2014 비우면 자동 추정 사용</label>' +
        '<input id="admShipOverride" class="adm-input" type="number" inputmode="decimal" min="0" step="0.01" data-field="adm-ship-override" data-ref="' + esc(ref) + '" value="' + (ov != null && ov !== '' ? esc(ov) : '') + '" placeholder="자동 추정: USD $' + est + '">' +
        '<span class="adm-note">전체 추천 제품 기준: ' + fullW + 'g + 포장 ' + allowance + 'g = ' + packaged + 'g (' + esc(D.WEIGHT_TIERS[tier].label) + ') \u2192 ' + esc(regionName) + ' EMS 약 USD $' + est + '.<br>고객 화면에서는 고객이 선택한 제품 기준으로 자동 계산되며, 이 값을 입력하면 그 금액으로 확정됩니다.</span></div></div>';
    }
    h += '</div>';

    /* order · payment · shipping */
    var order = sub.order || null;
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>주문\u00B7결제\u00B7배송</h2>' + (order ? statusBadge(effStatus(sub)) : '') + '</div>';
    if (!order) {
      h += '<p class="adm-note">아직 고객 주문이 없습니다. 고객이 My Selection에서 체크아웃을 완료하면 이곳에 주문 정보, 배송비 확정, PayPal 인보이스 링크 입력란이 나타납니다.</p></div>';
    } else {
      var o = order;
      var f = o.fields || {};
      var charge = o.shipChargeUsd != null ? Number(o.shipChargeUsd) : Number(o.shipEstimateUsd || 0);
      var totalUsd = Number(o.subtotalUsd || 0) + charge;
      h += '<p class="adm-note">주문번호 <strong>' + esc(o.no) + '</strong> \u00B7 요청 ' + esc(BS.dateTimeFmt(o.createdAt)) + ' \u00B7 고객 표시 통화 ' + esc(o.currency || 'USD') + '</p>';
      (o.items || []).forEach(function (it) {
        h += '<div class="total-row"><span class="k">' + esc(it.name) + ' \u00D7 ' + esc(it.qty) + '</span><span class="v">USD $' + ((Number(it.priceUsd) || 0) * (Number(it.qty) || 1)).toFixed(2) + '</span></div>';
      });
      var addrLines = [f.fullName, (f.street || '') + (f.apt ? ' ' + f.apt : ''), (f.city || '') + ', ' + (f.state || '') + ' ' + (f.postal || ''), BS.getCountry(f.country || sub.countryKey).label, f.phone, f.email];
      var addrText = addrLines.filter(function (x) { return x && String(x).trim(); }).join('\n');
      if (f.delivery) addrText += '\n배송 요청: ' + f.delivery;
      h += '<div class="fill mt8"><div class="strong small">배송지</div><div class="adm-note mt8" style="white-space:pre-line">' + esc(addrText) + '</div></div>';
      h += '<div class="total-row mt8"><span class="k">상품 소계</span><span class="v">USD $' + Number(o.subtotalUsd || 0).toFixed(2) + '</span></div>';
      h += '<div class="total-row"><span class="k">패키지 중량 (포장 포함)</span><span class="v">' + esc(o.packagedG || 0) + 'g \u00B7 ' + esc(D.WEIGHT_TIERS[o.tierIdx != null ? o.tierIdx : 0].label) + '</span></div>';
      h += '<div class="total-row"><span class="k">EMS 자동 추정</span><span class="v">USD $' + Number(o.shipEstimateUsd || 0).toFixed(2) + '</span></div>';
      h += '<div class="adm-row two mt8">' +
        '<div class="adm-field"><label for="admOrderShip">확정 배송비 (USD) \u2014 비우면 추정치 사용</label><input id="admOrderShip" class="adm-input" type="number" inputmode="decimal" min="0" step="0.01" data-field="adm-order-ship" data-ref="' + esc(ref) + '" value="' + (o.shipChargeUsd != null ? esc(o.shipChargeUsd) : '') + '" placeholder="' + Number(o.shipEstimateUsd || 0).toFixed(2) + '"></div>' +
        '<div class="adm-field"><label for="admInvoice">PayPal 인보이스 링크</label><input id="admInvoice" class="adm-input break" type="url" inputmode="url" data-field="adm-invoice" data-ref="' + esc(ref) + '" value="' + esc(o.paypalInvoiceUrl || '') + '" placeholder="https://www.paypal.com/invoice/p/..."></div>' +
        '</div>';
      h += '<div class="total-row grand"><span class="k">' + (o.shipChargeUsd != null ? '인보이스 총액 (USD)' : '예상 총액 (USD)') + '</span><span class="v">$' + totalUsd.toFixed(2) + '</span></div>';

      h += '<div class="adm-sec-head mt12"><h3 style="margin:0;font-size:13px">결제 처리</h3>' +
        (o.paidAt ? '<span class="badge green">결제 확인 ' + esc(BS.dateTimeFmt(o.paidAt)) + '</span>' :
          (o.customerPaidClaimedAt ? '<span class="badge amber">고객 결제완료 주장 ' + esc(BS.dateTimeFmt(o.customerPaidClaimedAt)) + '</span>' : '<span class="badge quiet">결제 전</span>')) + '</div>';
      h += '<div class="adm-actions">' +
        ((o.cancelledAt || o.paidAt) ? '' :
          (o.paidAt ? '' : '<button type="button" class="btn sm" data-act="adm-mark-paid" data-ref="' + esc(ref) + '">PayPal 결제 확인됨 처리</button>')) +
        (o.paidAt ? '<button type="button" class="btn soft sm" data-act="adm-unmark-paid" data-ref="' + esc(ref) + '">결제 완료 취소</button>' : '') +
        '</div>';
      h += '<p class="adm-note mt8">PayPal 인보이스 링크를 입력하면 고객 화면의 주문 카드에 「Pay with PayPal」 버튼이 나타납니다. 고객이 실제로 결제했는지 PayPal에서 확인한 뒤 「결제 확인됨 처리」를 눌러 주세요.</p>';

      h += '<div class="adm-row two mt12">' +
        '<div class="adm-field"><label for="admCarrier">택배사</label><input id="admCarrier" class="adm-input" data-field="adm-carrier" data-ref="' + esc(ref) + '" value="' + esc(o.carrier || 'Korea Post EMS') + '"></div>' +
        '<div class="adm-field"><label for="admTracking">운송장 번호</label><input id="admTracking" class="adm-input" data-field="adm-tracking" data-ref="' + esc(ref) + '" value="' + esc(o.tracking || '') + '" placeholder="예: EM123456789KR"></div>' +
        '</div>';
      h += '<div class="adm-actions">' +
        '<button type="button" class="btn sm" data-act="adm-mark-shipped" data-ref="' + esc(ref) + '">배송 시작 처리</button>' +
        '<button type="button" class="btn soft sm" data-act="adm-mark-delivered" data-ref="' + esc(ref) + '">배송 완료 처리</button>' +
        '</div>';
      if (o.cancelledAt) {
        h += '<div class="notice bad mt8"><b>취소된 주문</b>' + esc(BS.dateTimeFmt(o.cancelledAt)) + '에 취소 처리되었습니다.</div>';
      } else if (admState.confirmOrderCancel === ref) {
        h += '<div class="notice bad mt8"><b>주문을 취소할까요?</b>고객 화면에 취소 안내가 표시되고 상태가 「취소됨」으로 바뀝니다.' +
          '<div class="row mt8"><button type="button" class="btn sm danger" data-act="adm-cancel-order-yes" data-ref="' + esc(ref) + '">주문 취소 확정</button>' +
          '<button type="button" class="btn soft sm" data-act="adm-cancel-order-no">닫기</button></div></div>';
      } else {
        h += '<div class="mt8"><button type="button" class="linkbtn quiet" data-act="adm-cancel-order-ask" data-ref="' + esc(ref) + '">주문 취소\u2026</button></div>';
      }
      h += '<p class="adm-note mt12">고객 알림 메일(주문 접수\u00B7결제 완료\u00B7배송 시작\u00B7운송장 안내 등)은 「이메일 템플릿」 탭에서 복사해 보낼 수 있습니다.</p>';
      h += '</div>';
    }

    /* danger zone */
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>고객 데이터 삭제</h2></div>';
    if (admState.confirmDelRef === ref) {
      h += '<div class="notice bad"><b>정말 삭제할까요?</b>이 고객의 모든 데이터(프로필\u00B7응답\u00B7사진\u00B7추천\u00B7주문\u00B7메모\u00B7체크리스트)가 이 기기에서 영구 삭제됩니다. 되돌릴 수 없습니다.' +
        '<div class="row mt8"><button type="button" class="btn sm danger" data-act="adm-del-yes" data-ref="' + esc(ref) + '">영구 삭제</button>' +
        '<button type="button" class="btn soft sm" data-act="adm-del-cancel">취소</button></div></div>';
    } else {
      h += '<p class="adm-note">고객이 데이터 삭제를 요청하면 이 버튼으로 프로필\u00B7사진\u00B7추천\u00B7주문 기록을 한 번에 삭제합니다.</p>' +
        '<div class="adm-actions"><button type="button" class="btn soft sm danger" data-act="adm-del-ask" data-ref="' + esc(ref) + '">고객 데이터 삭제\u2026</button></div>';
    }
    h += '</div>';

    return h;
  }

  function codeNote(code) {
    if (code === 'EU') return '고객 거주 국가가 영국(GB)이면 SCPN\u00B7UK 책임자\u00B7GBP 결제를, EU 국가면 CPNP\u00B7EU 책임자\u00B7EUR 결제를 확인하세요.';
    if (code === 'IN' || code === 'ID') return '기본 통화는 현지 통화이며 고객이 USD 표시로 전환할 수도 있습니다. PayPal 인보이스는 USD로 발행됩니다.';
    return '';
  }

  /* ------------------------------------------------------------------ catalog tab */
  function catalogDraftFromItem(p) {
    return {
      id: p.id || null, name: p.name || '', brand: p.brand || '', category: p.category || 'Other',
      priceUsd: p.priceUsd == null ? '' : p.priceUsd, weightG: p.weightG == null ? '' : p.weightG,
      origin: p.origin || 'South Korea', availability: p.availability || 'In stock in Korea',
      main: p.main || '', full: p.full || '', desc: p.desc || '', usage: p.usage || '', purpose: p.purpose || '',
      frequency: p.frequency || '', when: p.when || 'Morning & Evening', precautions: p.precautions || '',
      notes: p.notes || '', art: p.art || 'jar', tone: p.tone || 'mist', image: p.image || null
    };
  }
  function catalogFormHtml() {
    var ed = admState.catalogEdit;
    if (!ed) return '';
    var d = ed.draft;
    var h = '<div class="adm-card" id="catForm"><div class="adm-sec-head"><h3 style="margin:0;font-size:15px">' + (ed.id ? '제품 DB 수정' : '제품 DB 새 제품') + '</h3><button type="button" class="linkbtn quiet" data-act="adm-cat-cancel">닫기</button></div>';
    if (admState.catErr) h += '<p class="error-line">' + esc(admState.catErr) + '</p>';
    function inp(label, key, type) {
      var v = d[key] == null ? '' : d[key];
      return '<div class="adm-field"><label>' + esc(label) + '</label><input class="adm-input" type="' + (type || 'text') + '"' +
        (type === 'number' ? ' inputmode="decimal" step="any" min="0"' : '') +
        ' data-field="adm-cat" data-cat="' + key + '" value="' + esc(v) + '"></div>';
    }
    function ta(label, key) {
      var v = d[key] == null ? '' : d[key];
      return '<div class="adm-field mt8"><label>' + esc(label) + '</label><textarea class="adm-textarea" data-field="adm-cat" data-cat="' + key + '">' + esc(v) + '</textarea></div>';
    }
    function sel(label, key, list) {
      return '<div class="adm-field"><label>' + esc(label) + '</label><select class="adm-select" data-field="adm-cat" data-cat="' + key + '">' + optionsHtml(list, d[key]) + '</select></div>';
    }
    h += '<div class="adm-row two">' + inp('제품명 *', 'name') + inp('브랜드 *', 'brand') + '</div>';
    h += '<div class="adm-row two mt8">' + sel('카테고리', 'category', D.CATEGORIES) + sel('사용 시점', 'when', ['Morning & Evening', 'Morning', 'Evening']) + '</div>';
    h += '<div class="adm-row two mt8">' + inp('가격 (USD) *', 'priceUsd', 'number') + inp('포장 중량 (g) *', 'weightG', 'number') + '</div>';
    h += '<div class="adm-row two mt8">' + inp('원산지', 'origin') + inp('판매 가능 여부', 'availability') + '</div>';
    h += '<div class="adm-row two mt8">' + inp('사용 빈도', 'frequency') + inp('용량/메모 없음 \u2192 제품 메모에 기재', 'notes') + '</div>';
    h += ta('주요 성분', 'main');
    h += ta('전성분 (Full ingredient list)', 'full');
    h += ta('제품 설명', 'desc');
    h += ta('사용 목적', 'purpose');
    h += ta('사용법', 'usage');
    h += ta('알려진 주의사항', 'precautions');
    h += '<div class="adm-row two mt8">' + sel('이미지 스타일', 'art', ['pump', 'toner', 'dropper', 'essence', 'tube', 'jar', 'ampoule']) + sel('이미지 색감', 'tone', ['mist', 'sand', 'sage', 'pearl', 'slate', 'clay']) + '</div>';
    h += '<div class="adm-field mt8"><label>제품 이미지 (선택)</label><div class="row">' +
      '<div class="rec-thumb">' + BS.productArt(d.art || 'jar', d.tone || 'mist', d.image) + '</div>' +
      '<label class="btn soft sm file-btn">이미지 업로드<input type="file" accept="image/*" data-field="adm-img" data-adm-img="cat" aria-label="제품 이미지 업로드"></label>' +
      (d.image ? '<button type="button" class="btn quiet sm" data-act="adm-cat-img-remove">이미지 제거</button>' : '') +
      '</div></div>';
    h += '<div class="adm-actions"><button type="button" class="btn sm" data-act="adm-cat-save">저장</button><button type="button" class="btn soft sm" data-act="adm-cat-cancel">취소</button></div>';
    h += '</div>';
    return h;
  }
  function catalogTabHtml() {
    var list = BS.getCatalog();
    var h = '';
    if (admState.catalogEdit) h += catalogFormHtml();
    h += '<div class="adm-card"><div class="adm-sec-head"><div><h2>제품 DB (' + list.length + '개)</h2><p>추천 빌더에서 불러올 수 있는 기본 제품 목록입니다. 여기서 수정해도 이미 만들어진 추천에는 반영되지 않습니다.</p></div>' +
      '<button type="button" class="btn sm" data-act="adm-cat-new">＋ 제품 추가</button></div>';
    if (!list.length) h += '<p class="adm-note">제품 DB가 비어 있습니다. 「＋ 제품 추가」로 제품을 넣거나 기본 목록을 되돌려 보세요.</p>';
    list.forEach(function (p) {
      h += '<div class="rec-item"><div class="rec-thumb">' + BS.productArt(p.art || 'jar', p.tone || 'mist', p.image) + '</div><div class="rec-info">' +
        '<div class="rb">' + esc(p.brand || '') + '</div><div class="rn">' + esc(p.name || '') + '</div>' +
        '<div class="rm">' + esc(p.category || '') + ' \u00B7 USD $' + (Number(p.priceUsd) || 0).toFixed(2) + ' \u00B7 ' + esc(p.weightG || 0) + 'g \u00B7 ' + esc(p.origin || 'South Korea') + ' \u00B7 ' + esc(p.availability || '') + '</div>' +
        '<div class="rec-actions">' +
        (admState.confirmCatDel === p.id
          ? '<button type="button" class="icon-btn danger" data-act="adm-cat-del-yes" data-id="' + esc(p.id) + '">정말 삭제</button>' +
            '<button type="button" class="icon-btn" data-act="adm-cat-del-cancel">취소</button>'
          : '<button type="button" class="icon-btn" data-act="adm-cat-edit" data-id="' + esc(p.id) + '">수정</button>' +
            '<button type="button" class="icon-btn danger" data-act="adm-cat-del" data-id="' + esc(p.id) + '">삭제</button>') +
        '</div></div></div>';
    });
    h += '</div>';
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>기본 제품 DB</h2></div>';
    if (admState.confirmCatReset) {
      h += '<div class="notice bad"><b>기본 목록으로 되돌릴까요?</b>직접 추가\u00B7수정한 제품은 사라지고 처음 기본 12개 제품으로 되돌아갑니다.' +
        '<div class="row mt8"><button type="button" class="btn sm danger" data-act="adm-cat-reset-yes">되돌리기 확정</button>' +
        '<button type="button" class="btn soft sm" data-act="adm-cat-reset-cancel">취소</button></div></div>';
    } else {
      h += '<p class="adm-note">제품 DB를 처음 기본 목록(12개)으로 되돌립니다. 이미 만들어진 고객 추천은 그대로 남습니다.</p>' +
        '<div class="adm-actions"><button type="button" class="btn soft sm" data-act="adm-cat-reset-ask">기본 목록으로 되돌리기\u2026</button></div>';
    }
    h += '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ settings tab */
  function settingsTabHtml() {
    if (!admState.settingsDraft) admState.settingsDraft = BS.clone(BS.getSettings());
    var d = admState.settingsDraft;
    var h = '';
    h += '<div class="adm-card" id="admJeongCard"><div class="adm-sec-head"><div><h2>정(Jeong) 마스코트 배치</h2>' +
      '<p>홈 화면의 정(Jeong) 위치·크기·기울기를 마우스나 손가락으로 드래그해서 직접 정할 수 있습니다. 이 화면은 관리자에게만 보이며 고객 화면에는 나타나지 않습니다.</p></div></div>' +
      '<div class="adm-actions"><button type="button" class="btn sm" data-act="adm-jeong-layout">정(Jeong) 위치 직접 배치하기</button></div></div>';
    h += '<div class="adm-card"><div class="adm-sec-head"><h2>검토 소요시간 \u00B7 포장 중량</h2></div>';
    h += '<div class="adm-field"><label for="admReviewTime">검토 소요시간 안내 문구 (고객 FAQ Q7 \u00B7 제출 완료 화면에 표시)</label>' +
      '<textarea id="admReviewTime" class="adm-textarea" data-field="adm-set" data-set="reviewTime">' + esc(d.reviewTime) + '</textarea></div>';
    h += '<div class="adm-field mt8"><label for="admPackaging">포장 허용 중량 (g) \u2014 제품 중량 합계에 더해 패키지 중량을 추정합니다</label>' +
      '<input id="admPackaging" class="adm-input" type="number" inputmode="numeric" min="0" step="10" data-field="adm-set" data-set="packagingAllowanceGrams" value="' + esc(d.packagingAllowanceGrams) + '"></div>';
    h += '</div>';

    h += '<div class="adm-card"><div class="adm-sec-head"><div><h2>Korea Post EMS 추정 배송비 (USD)</h2><p>권역별 \u00B7 중량대별 추정액입니다. 고객 화면에는 선택한 통화로 환산되어 표시되고, 체크아웃에서는 결제 전 추정치로 안내됩니다.</p></div></div>';
    var shortTiers = ['\u2264500g', '501g\u20131kg', '1.01\u20131.5kg', '1.51\u20132kg', '>2kg'];
    h += '<div class="ship-wrap" style="background:transparent"><table class="rate-table"><thead><tr><th>권역</th>' + shortTiers.map(function (t) { return '<th>' + esc(t) + '</th>'; }).join('') + '</tr></thead><tbody>';
    D.REGIONS.forEach(function (r) {
      h += '<tr><td class="small strong">' + esc(r.name) + '<br><span class="muted">' + esc(r.currency) + '</span></td>';
      for (var i = 0; i < 5; i++) {
        var val = d.shippingRates[r.code] && d.shippingRates[r.code][i] != null ? d.shippingRates[r.code][i] : 0;
        h += '<td><input class="adm-input" type="number" inputmode="decimal" min="0" step="1" data-field="adm-rate" data-rc="' + r.code + '" data-tier="' + i + '" value="' + esc(val) + '" aria-label="' + esc(r.name) + ' ' + esc(D.WEIGHT_TIERS[i].label) + '"></td>';
      }
      h += '</tr>';
    });
    h += '</tbody></table></div></div>';

    h += '<div class="adm-card"><div class="adm-sec-head"><h2>관리자 비밀번호</h2></div>';
    h += '<div class="adm-field"><label for="admPassword">비밀번호 (이 관리자 화면 잠금에 사용)</label>' +
      '<input id="admPassword" class="adm-input" type="text" data-field="adm-set" data-set="password" value="' + esc(d.password) + '" autocomplete="off"></div>';
    h += '<p class="adm-note mt8">이 잠금은 이 미니앱 안에서만 동작하는 간단한 비밀번호 잠금입니다. 실제 고객 개인정보를 장기간 보관하는 정식 운영 단계에서는 별도 인증\u00B7암호화 저장소(서버)가 필요합니다.</p>';
    h += '</div>';

    h += '<div class="adm-actions"><button type="button" class="btn" data-act="adm-save-settings">설정 저장</button>' +
      '<button type="button" class="btn soft" data-act="adm-settings-discard">저장 전 내용 되돌리기</button></div>';
    return h;
  }

  /* ------------------------------------------------------------------ email templates tab */
  function emailsTabHtml() {
    var h = '<div class="adm-card"><div class="adm-sec-head"><div><h2>고객\u00B7사장님 알림 이메일 템플릿 (' + D.EMAIL_TEMPLATES.length + '종)</h2>' +
      '<p>이 미니앱은 외부로 메일을 자동 발송하지 않습니다. 아래 문구를 복사해 사용 중인 메일 계정에서 보내세요. {{ref}}, {{name}}, {{order_no}}, {{private_link}}, {{tracking}} 등을 실제 값으로 바꿔 보냅니다.</p></div></div>';
    D.EMAIL_TEMPLATES.forEach(function (t) {
      h += '<details class="tpl-card mt8"><summary><span class="badge ' + (t.audience === 'Owner' ? 'char' : 'quiet') + '">' + (t.audience === 'Owner' ? '사장님' : '고객') + '</span>' + esc(t.name) + '</summary>' +
        '<div class="tpl-body"><div class="tpl-copy-source"><div class="tpl-subject">제목: ' + esc(t.subject) + '</div><pre>' + esc(t.body) + '</pre></div>' +
        '<button type="button" class="btn soft sm" data-act="adm-copy-tpl" data-id="' + esc(t.id) + '">제목\u00B7본문 복사</button>' +
        '<p class="adm-note mt8">복사 버튼이 동작하지 않으면 아래 문구를 길게 눌러 직접 복사할 수 있어요.</p></div></details>';
    });
    h += '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ chat tab */
  function chatTabHtml() {
    var msgs = (typeof BS.getChatMessages === 'function' && BS.getChatMessages()) || [];
    var unread = 0;
    msgs.forEach(function (m) { if (m.from === 'customer' && !m.readByAdmin) unread++; });
    var h = '<div class="adm-card"><div class="adm-sec-head"><div><h2>고객 채팅 상담 (' + msgs.length + '개 메시지)</h2>' +
      '<p>고객이 하트 버튼으로 남긴 문의가 시간순으로 표시됩니다. 답장을 보내면 고객 화면 하트 버튼 위에 작은 하트 두 개가 켜집니다.</p></div>' +
      (unread ? '<span class="badge amber">새 메시지 ' + unread + '</span>' : '') + '</div>';
    h += '<p class="adm-note chat-mvp-note">안내: 오프라인 MVP 상태라 실제 외부 서버를 연결하기 전까지 고객 채팅은 이 기기 안에서만 저장·연동됩니다.</p>';
    if (!msgs.length) {
      h += '<div class="adm-empty mt12"><p style="margin:0 0 6px;font-weight:600">아직 고객 채팅 메시지가 없습니다.</p><p style="margin:0">고객 화면의 하트 버튼으로 문의가 들어오면 이곳에 표시됩니다.</p></div>';
    } else {
      h += '<div class="adm-chat-thread mt12">';
      msgs.forEach(function (m) {
        var mine = m.from === 'team';
        var isNew = !mine && !m.readByAdmin;
        h += '<div class="adm-chat-msg ' + (mine ? 'team' : 'customer') + '">' +
          '<div class="adm-chat-meta"><span class="who">' + (mine ? '내 답장 (BESPOKE SKIN)' : '고객' + (m.name ? ' · ' + esc(m.name) : '')) + '</span>' +
          (isNew ? '<span class="badge amber">새 메시지</span>' : '') +
          '<span class="when">' + esc(BS.dateTimeFmt(m.createdAt)) + '</span></div>' +
          '<div class="adm-chat-bubble">' + esc(m.text) + '</div></div>';
      });
      h += '</div>';
    }
    h += '<div class="adm-field mt12"><label for="admChatReply">답장 입력</label>' +
      '<textarea id="admChatReply" class="adm-textarea" data-field="adm-chat-reply" maxlength="1000" placeholder="고객에게 보낼 답장을 입력하세요.">' + esc(admState.chatReplyDraft || '') + '</textarea></div>';
    h += '<div class="adm-actions"><button type="button" class="btn sm" data-act="adm-chat-send">답장 보내기</button>' +
      (msgs.length && !admState.confirmChatClear ? '<button type="button" class="btn soft sm danger" data-act="adm-chat-clear-ask">대화 비우기\u2026</button>' : '') + '</div>';
    if (admState.confirmChatClear) {
      h += '<div class="notice bad mt8"><b>대화를 모두 비울까요?</b>고객과 주고받은 채팅 메시지가 이 기기에서 모두 삭제됩니다. 되돌릴 수 없습니다.' +
        '<div class="row mt8"><button type="button" class="btn sm danger" data-act="adm-chat-clear-yes">대화 모두 삭제</button>' +
        '<button type="button" class="btn soft sm" data-act="adm-chat-clear-cancel">취소</button></div></div>';
    }
    h += '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ main render */
  function renderAdmin(preserveScroll) {
    var root = document.getElementById('adminRoot');
    if (!root) return;
    var y = window.pageYOffset || 0;

    if (!isUnlocked()) {
      root.innerHTML = lockHtml();
      if (preserveScroll) { try { window.scrollTo(0, y); } catch (e) {} }
      return;
    }

    if (admState.tab === 'settings' && !admState.settingsDraft) admState.settingsDraft = BS.clone(BS.getSettings());

    var stored = BS.listStoredSubs();
    var newCount = stored.filter(function (s) { return s.statusIndex === 0; }).length;
    var chatUnread = (typeof BS.chatUnreadForAdmin === 'function') ? BS.chatUnreadForAdmin() : 0;
    var html = '<div class="admin-bar"><div><h1>관리자</h1><p>BESPOKE SKIN \u00B7 접수 ' + stored.length + '건' + (newCount ? ' (\uC2E0\uADDC ' + newCount + '\uAC74)' : '') + (chatUnread ? ' \u00B7 채팅 ' + chatUnread + '\uAC74' : '') + ' \u00B7 고객 비노출 내부 화면</p></div>' +
      '<button type="button" class="btn soft sm" data-act="adm-lock">잠금</button></div>';
    html += '<div class="admin-tabs" role="tablist">' +
      '<button type="button" class="atab' + (admState.tab === 'subs' ? ' on' : '') + '" data-act="adm-tab" data-tab="subs" role="tab">접수 목록' + (newCount ? ' \u00B7 ' + newCount : '') + '</button>' +
      '<button type="button" class="atab' + (admState.tab === 'chat' ? ' on' : '') + '" data-act="adm-tab" data-tab="chat" role="tab">채팅 상담' + (chatUnread ? '<span class="atab-count" id="atabChatCount">' + chatUnread + '</span>' : '') + '</button>' +
      '<button type="button" class="atab' + (admState.tab === 'catalog' ? ' on' : '') + '" data-act="adm-tab" data-tab="catalog" role="tab">제품 DB</button>' +
      '<button type="button" class="atab' + (admState.tab === 'settings' ? ' on' : '') + '" data-act="adm-tab" data-tab="settings" role="tab">배송\u00B7설정</button>' +
      '<button type="button" class="atab' + (admState.tab === 'emails' ? ' on' : '') + '" data-act="adm-tab" data-tab="emails" role="tab">이메일 템플릿</button>' +
      '</div>';
    html += '<div class="admin-panel" id="adminPanel">';
    if (admState.tab === 'subs') html += (admState.openRef ? detailHtml(admState.openRef) : subsListHtml());
    else if (admState.tab === 'chat') html += chatTabHtml();
    else if (admState.tab === 'catalog') html += catalogTabHtml();
    else if (admState.tab === 'settings') html += settingsTabHtml();
    else html += emailsTabHtml();
    html += '</div>';

    root.innerHTML = html;
    if (admState.tab === 'chat' && typeof BS.chatMarkReadByAdmin === 'function') {
      if (BS.chatMarkReadByAdmin()) {
        BS.updateAdminBadge();
        var chatCnt = document.getElementById('atabChatCount');
        if (chatCnt) chatCnt.hidden = true;
      }
    }
    if (preserveScroll) { try { window.scrollTo(0, y); } catch (e) {} }
    else { try { window.scrollTo(0, 0); } catch (e) {} }
  }

  /* ------------------------------------------------------------------ builders: save */
  function saveRecEdit(sub) {
    var ed = admState.recEdit;
    if (!ed) return;
    var d = ed.draft;
    var errs = [];
    if (!String(d.name || '').trim()) errs.push('제품명');
    if (!String(d.brand || '').trim()) errs.push('브랜드');
    if (String(d.priceUsd == null ? '' : d.priceUsd).trim() === '' || !(Number(d.priceUsd) >= 0)) errs.push('가격 (USD)');
    if (String(d.weightG == null ? '' : d.weightG).trim() === '' || !(Number(d.weightG) > 0)) errs.push('중량 (g)');
    if (!String(d.reason || '').trim()) errs.push('추천 이유');
    if (errs.length) {
      admState.recErr = '필수 항목을 확인해 주세요: ' + errs.join(', ');
      renderAdmin(true);
      BS.scrollToEl('#recForm');
      return;
    }
    var product = {
      rid: ed.rid || BS.uid('r'),
      catalogId: d.catalogId || '',
      name: String(d.name).trim(), brand: String(d.brand).trim(), category: d.category || 'Other',
      priceUsd: Number(d.priceUsd), weightG: Number(d.weightG),
      volume: String(d.volume || '').trim(), main: d.main || '', reason: String(d.reason).trim(),
      purpose: d.purpose || '', usage: d.usage || '', frequency: d.frequency || '',
      when: d.when || 'Morning & Evening', precautions: d.precautions || '',
      art: d.art || 'jar', tone: d.tone || 'mist', image: d.image || null,
      internalNote: d.internalNote || ''
    };
    if (!sub.recommendation || typeof sub.recommendation !== 'object') sub.recommendation = { products: [], shippingOverride: null, publishedAt: null };
    if (!Array.isArray(sub.recommendation.products)) sub.recommendation.products = [];
    if (ed.rid) {
      var idx = -1;
      sub.recommendation.products.forEach(function (p, i) { if (p.rid === ed.rid) idx = i; });
      if (idx >= 0) sub.recommendation.products[idx] = product;
      else sub.recommendation.products.push(product);
    } else {
      sub.recommendation.products.push(product);
    }
    if (!BS.saveSub(sub)) return;
    admState.recEdit = null;
    admState.recErr = '';
    renderAdmin(true);
    BS.toast(ed.rid ? '제품을 수정했습니다.' : '제품을 추가했습니다.');
    if (!ed.rid) BS.scrollToEl('#builderCard');
  }

  function saveCatalogEdit() {
    var ed = admState.catalogEdit;
    if (!ed) return;
    var d = ed.draft;
    var errs = [];
    if (!String(d.name || '').trim()) errs.push('제품명');
    if (!String(d.brand || '').trim()) errs.push('브랜드');
    if (String(d.priceUsd == null ? '' : d.priceUsd).trim() === '' || !(Number(d.priceUsd) >= 0)) errs.push('가격 (USD)');
    if (String(d.weightG == null ? '' : d.weightG).trim() === '' || !(Number(d.weightG) > 0)) errs.push('중량 (g)');
    if (errs.length) {
      admState.catErr = '필수 항목을 확인해 주세요: ' + errs.join(', ');
      renderAdmin(true);
      BS.scrollToEl('#catForm');
      return;
    }
    var list = BS.getCatalog();
    var item = {
      id: ed.id || BS.uid('c'),
      name: String(d.name).trim(), brand: String(d.brand).trim(), category: d.category || 'Other',
      priceUsd: Number(d.priceUsd), weightG: Number(d.weightG),
      origin: String(d.origin || 'South Korea').trim(), availability: String(d.availability || 'In stock in Korea').trim(),
      main: d.main || '', full: d.full || '', desc: d.desc || '', usage: d.usage || '', purpose: d.purpose || '',
      frequency: d.frequency || '', when: d.when || 'Morning & Evening', precautions: d.precautions || '',
      notes: d.notes || '', art: d.art || 'jar', tone: d.tone || 'mist', image: d.image || null
    };
    if (ed.id) {
      var idx = -1;
      list.forEach(function (p, i) { if (p.id === ed.id) idx = i; });
      if (idx >= 0) list[idx] = item; else list.push(item);
    } else list.push(item);
    if (!BS.saveCatalog(list)) return;
    admState.catalogEdit = null;
    admState.catErr = '';
    renderAdmin(true);
    BS.toast(ed.id ? '제품 DB를 수정했습니다.' : '제품 DB에 추가했습니다.');
  }

  function saveSettingsFromDraft() {
    var d = admState.settingsDraft;
    if (!d) return;
    if (!String(d.reviewTime || '').trim()) { BS.toast('검토 소요시간 안내 문구를 입력해 주세요.'); return; }
    if (!String(d.password || '').trim()) { BS.toast('관리자 비밀번호를 입력해 주세요.'); return; }
    d.reviewTime = String(d.reviewTime).trim();
    d.password = String(d.password).trim();
    d.packagingAllowanceGrams = Math.max(0, Number(d.packagingAllowanceGrams) || 0);
    D.REGIONS.forEach(function (r) {
      if (!Array.isArray(d.shippingRates[r.code])) d.shippingRates[r.code] = [0, 0, 0, 0, 0];
      for (var i = 0; i < 5; i++) d.shippingRates[r.code][i] = Math.max(0, Number(d.shippingRates[r.code][i]) || 0);
    });
    if (!BS.saveSettings(d)) return;
    admState.settingsDraft = BS.clone(d);
    BS.renderHomeRefs();
    renderAdmin(true);
    BS.toast('설정이 저장되었습니다. 고객 화면 FAQ와 배송 안내에 반영됩니다.');
  }

  /* ------------------------------------------------------------------ actions */
  function adminAction(act, el, e) {
    var ref = el.getAttribute('data-ref');

    if (act === 'adm-jeong-layout') {
      if (typeof BS.openJeongEditor === 'function') BS.openJeongEditor();
      return;
    }

    if (act === 'adm-unlock') {
      var inp = document.getElementById('admPass');
      tryUnlock(inp ? inp.value : '');
      return;
    }
    if (act === 'adm-lock') {
      admState.unlockedMem = false;
      admState.lockErr = false;
      try { window.sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (err) {}
      admState.openRef = null; admState.recEdit = null; admState.catalogEdit = null;
      admState.settingsDraft = null; admState.confirmDelRef = null; admState.confirmRecDel = null;
      admState.confirmOrderCancel = null; admState.confirmCatDel = null; admState.confirmCatReset = false;
      admState.confirmChatClear = false; admState.chatReplyDraft = '';
      admState.pendingNoteSub = null; if (admState.noteTimer) { clearTimeout(admState.noteTimer); admState.noteTimer = null; }
      renderAdmin(false);
      return;
    }
    if (act === 'adm-tab') {
      admState.tab = el.getAttribute('data-tab');
      admState.openRef = null;
      admState.recEdit = null; admState.recErr = '';
      admState.catalogEdit = null; admState.catErr = '';
      admState.confirmDelRef = null; admState.confirmRecDel = null; admState.confirmOrderCancel = null;
      admState.confirmCatDel = null; admState.confirmCatReset = false; admState.confirmChatClear = false;
      if (admState.tab === 'settings') admState.settingsDraft = BS.clone(BS.getSettings());
      renderAdmin(false);
      return;
    }
    if (act === 'adm-open') {
      admState.openRef = ref;
      admState.recEdit = null; admState.recErr = '';
      admState.confirmRecDel = null; admState.confirmDelRef = null; admState.confirmOrderCancel = null;
      renderAdmin(false);
      return;
    }
    if (act === 'adm-back') {
      admState.openRef = null; admState.recEdit = null; admState.recErr = '';
      admState.confirmRecDel = null; admState.confirmDelRef = null; admState.confirmOrderCancel = null;
      renderAdmin(false);
      return;
    }
    if (act === 'adm-preview') {
      if (ref === D.DEMO.ref) BS.openSelectionFor(D.DEMO.ref, { preview: false });
      else BS.openSelectionFor(ref, { preview: true });
      return;
    }

    /* recommendation builder */
    if (act === 'adm-publish') {
      var sub = BS.getStoredSub(ref);
      if (!sub) return;
      var on = el.getAttribute('data-on') === '1';
      if (on) {
        if (!sub.recommendation || !sub.recommendation.products || !sub.recommendation.products.length) {
          BS.toast('먼저 추천 제품을 1개 이상 추가해 주세요.');
          return;
        }
        sub.recommendation.publishedAt = new Date().toISOString();
        sub.published = true;
        if (sub.statusIndex <= 2) sub.statusIndex = 3;
        BS.saveSub(sub);
        BS.toast('고객에게 게시되었습니다. My Selection에 표시됩니다.');
      } else {
        sub.published = false;
        if (sub.recommendation) sub.recommendation.publishedAt = null;
        BS.saveSub(sub);
        BS.toast('게시를 취소했습니다.');
      }
      renderAdmin(true);
      return;
    }
    if (act === 'adm-rec-new') {
      admState.recEdit = { rid: null, draft: newRecDraft() };
      admState.recErr = '';
      admState.confirmRecDel = null;
      renderAdmin(true);
      BS.scrollToEl('#recForm');
      return;
    }
    if (act === 'adm-rec-edit') {
      var subE = BS.getStoredSub(ref);
      if (!subE) return;
      var rid = el.getAttribute('data-rid');
      var prod = null;
      ((subE.recommendation && subE.recommendation.products) || []).forEach(function (p) { if (p.rid === rid) prod = p; });
      if (!prod) return;
      admState.recEdit = { rid: rid, draft: recDraftFromProduct(prod) };
      admState.recErr = '';
      admState.confirmRecDel = null;
      renderAdmin(true);
      BS.scrollToEl('#recForm');
      return;
    }
    if (act === 'adm-rec-cancel') {
      admState.recEdit = null; admState.recErr = '';
      renderAdmin(true);
      return;
    }
    if (act === 'adm-rec-del') {
      admState.confirmRecDel = el.getAttribute('data-rid');
      renderAdmin(true);
      return;
    }
    if (act === 'adm-rec-del-cancel') {
      admState.confirmRecDel = null;
      renderAdmin(true);
      return;
    }
    if (act === 'adm-rec-del-yes') {
      var subD = BS.getStoredSub(ref);
      if (!subD || !subD.recommendation) return;
      var ridD = el.getAttribute('data-rid');
      subD.recommendation.products = (subD.recommendation.products || []).filter(function (p) { return p.rid !== ridD; });
      if (admState.recEdit && admState.recEdit.rid === ridD) admState.recEdit = null;
      admState.confirmRecDel = null;
      BS.saveSub(subD);
      renderAdmin(true);
      BS.toast('제품을 삭제했습니다.');
      return;
    }
    if (act === 'adm-rec-up' || act === 'adm-rec-down') {
      var subU = BS.getStoredSub(ref);
      if (!subU || !subU.recommendation) return;
      var arr = subU.recommendation.products || [];
      var i = -1;
      var ridU = el.getAttribute('data-rid');
      arr.forEach(function (p, k) { if (p.rid === ridU) i = k; });
      var j = act === 'adm-rec-up' ? i - 1 : i + 1;
      if (i >= 0 && j >= 0 && j < arr.length) {
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        BS.saveSub(subU);
        renderAdmin(true);
      }
      return;
    }
    if (act === 'adm-rec-save') {
      var subS = BS.getStoredSub(ref);
      if (subS) saveRecEdit(subS);
      return;
    }
    if (act === 'adm-rec-img-remove') {
      if (admState.recEdit) { admState.recEdit.draft.image = null; renderAdmin(true); }
      return;
    }
    if (act === 'adm-cat-img-remove') {
      if (admState.catalogEdit) { admState.catalogEdit.draft.image = null; renderAdmin(true); }
      return;
    }

    /* order actions (stored subs only) */
    if (act === 'adm-mark-paid') {
      var subO = BS.getStoredSub(ref); if (!subO || !subO.order) return;
      subO.order.paidAt = new Date().toISOString();
      subO.statusIndex = 6;
      BS.saveSub(subO);
      renderAdmin(true);
      BS.toast('결제 완료로 처리했습니다. 고객 화면이 업데이트됩니다.');
      return;
    }
    if (act === 'adm-unmark-paid') {
      var subO2 = BS.getStoredSub(ref); if (!subO2 || !subO2.order) return;
      subO2.order.paidAt = null;
      if (subO2.statusIndex === 6 || subO2.statusIndex === 7) subO2.statusIndex = 5;
      BS.saveSub(subO2);
      renderAdmin(true);
      BS.toast('결제 완료 처리를 취소했습니다.');
      return;
    }
    if (act === 'adm-mark-shipped') {
      var subSh = BS.getStoredSub(ref); if (!subSh || !subSh.order) return;
      if (!String(subSh.order.tracking || '').trim()) {
        BS.toast('운송장 번호를 먼저 입력해 주세요.');
        BS.scrollToEl('#admTracking');
        return;
      }
      subSh.order.shippedAt = new Date().toISOString();
      if (!subSh.order.paidAt) subSh.order.paidAt = subSh.order.shippedAt;
      subSh.statusIndex = 8;
      BS.saveSub(subSh);
      renderAdmin(true);
      BS.toast('배송 시작으로 처리했습니다. 고객 화면에 운송장이 표시됩니다.');
      return;
    }
    if (act === 'adm-mark-delivered') {
      var subDl = BS.getStoredSub(ref); if (!subDl || !subDl.order) return;
      subDl.order.deliveredAt = new Date().toISOString();
      subDl.statusIndex = 9;
      BS.saveSub(subDl);
      renderAdmin(true);
      BS.toast('배송 완료로 처리했습니다.');
      return;
    }
    if (act === 'adm-cancel-order-ask') {
      admState.confirmOrderCancel = ref;
      renderAdmin(true);
      return;
    }
    if (act === 'adm-cancel-order-no') {
      admState.confirmOrderCancel = null;
      renderAdmin(true);
      return;
    }
    if (act === 'adm-cancel-order-yes') {
      var subC = BS.getStoredSub(ref); if (!subC || !subC.order) return;
      subC.order.cancelledAt = new Date().toISOString();
      subC.statusIndex = 10;
      admState.confirmOrderCancel = null;
      BS.saveSub(subC);
      renderAdmin(true);
      BS.toast('주문을 취소했습니다.');
      return;
    }

    /* customer deletion */
    if (act === 'adm-del-ask') {
      admState.confirmDelRef = ref;
      renderAdmin(true);
      return;
    }
    if (act === 'adm-del-cancel') {
      admState.confirmDelRef = null;
      renderAdmin(true);
      return;
    }
    if (act === 'adm-del-yes') {
      if (!ref || ref === D.DEMO.ref) return;
      BS.removeSub(ref);
      BS.drop('bs_checkout_v1_' + ref);
      if (BS.getSelectionState && BS.getSelectionState().previewRef === ref && BS.clearSelectionPreview) BS.clearSelectionPreview();
      admState.openRef = null;
      admState.confirmDelRef = null;
      admState.recEdit = null;
      renderAdmin(false);
      BS.toast('고객 데이터를 삭제했습니다.');
      return;
    }

    /* chat consultation */
    if (act === 'adm-chat-send') {
      var ta = document.getElementById('admChatReply');
      var text = ta ? String(ta.value || '').trim() : String(admState.chatReplyDraft || '').trim();
      if (!text) {
        BS.toast('답장 내용을 입력해 주세요.');
        if (ta) try { ta.focus(); } catch (errTa) {}
        return;
      }
      if (typeof BS.sendTeamReply !== 'function' || !BS.sendTeamReply(text)) return;
      admState.chatReplyDraft = '';
      renderAdmin(true);
      if (typeof BS.updateChatDock === 'function') BS.updateChatDock();
      BS.toast('답장을 보냈습니다. 고객 하트 버튼 위에 작은 하트가 표시됩니다.');
      return;
    }
    if (act === 'adm-chat-clear-ask') { admState.confirmChatClear = true; renderAdmin(true); return; }
    if (act === 'adm-chat-clear-cancel') { admState.confirmChatClear = false; renderAdmin(true); return; }
    if (act === 'adm-chat-clear-yes') {
      if (typeof BS.clearChatMessages === 'function') BS.clearChatMessages();
      admState.confirmChatClear = false;
      admState.chatReplyDraft = '';
      renderAdmin(true);
      BS.updateAdminBadge();
      BS.toast('채팅 대화를 모두 비웠습니다.');
      return;
    }

    /* catalog */
    if (act === 'adm-cat-new') {
      admState.catalogEdit = { id: null, draft: catalogDraftFromItem({}) };
      admState.catErr = '';
      renderAdmin(true);
      BS.scrollToEl('#catForm');
      return;
    }
    if (act === 'adm-cat-edit') {
      var id = el.getAttribute('data-id');
      var list = BS.getCatalog();
      var item = null;
      list.forEach(function (p) { if (p.id === id) item = p; });
      if (!item) return;
      admState.catalogEdit = { id: id, draft: catalogDraftFromItem(item) };
      admState.catErr = '';
      renderAdmin(true);
      BS.scrollToEl('#catForm');
      return;
    }
    if (act === 'adm-cat-cancel') {
      admState.catalogEdit = null; admState.catErr = '';
      renderAdmin(true);
      return;
    }
    if (act === 'adm-cat-save') {
      saveCatalogEdit();
      return;
    }
    if (act === 'adm-cat-del') {
      admState.confirmCatDel = el.getAttribute('data-id');
      renderAdmin(true);
      return;
    }
    if (act === 'adm-cat-del-cancel') {
      admState.confirmCatDel = null;
      renderAdmin(true);
      return;
    }
    if (act === 'adm-cat-del-yes') {
      var idD = el.getAttribute('data-id');
      var listD = BS.getCatalog().filter(function (p) { return p.id !== idD; });
      if (!BS.saveCatalog(listD)) return;
      if (admState.catalogEdit && admState.catalogEdit.id === idD) admState.catalogEdit = null;
      admState.confirmCatDel = null;
      renderAdmin(true);
      BS.toast('제품 DB에서 삭제했습니다.');
      return;
    }
    if (act === 'adm-cat-reset-ask') { admState.confirmCatReset = true; renderAdmin(true); return; }
    if (act === 'adm-cat-reset-cancel') { admState.confirmCatReset = false; renderAdmin(true); return; }
    if (act === 'adm-cat-reset-yes') {
      if (!BS.saveCatalog(BS.clone(D.CATALOG))) return;
      admState.catalogEdit = null;
      admState.confirmCatReset = false;
      admState.confirmCatDel = null;
      renderAdmin(true);
      BS.toast('기본 제품 DB(12개)로 되돌렸습니다.');
      return;
    }

    /* settings */
    if (act === 'adm-save-settings') { saveSettingsFromDraft(); return; }
    if (act === 'adm-settings-discard') {
      admState.settingsDraft = BS.clone(BS.getSettings());
      renderAdmin(true);
      BS.toast('저장된 설정으로 되돌렸습니다.');
      return;
    }

    /* email template copy */
    if (act === 'adm-copy-tpl') {
      var tid = el.getAttribute('data-id');
      var tpl = null;
      D.EMAIL_TEMPLATES.forEach(function (t) { if (t.id === tid) tpl = t; });
      if (tpl) {
        var tbody = el.closest ? el.closest('.tpl-body') : null;
        var tsrc = tbody ? tbody.querySelector('.tpl-copy-source') : null;
        BS.copyOrSelect('Subject: ' + tpl.subject + '\n\n' + tpl.body, tsrc, {
          ok: '복사되었습니다.',
          fail: '제목과 본문을 선택했어요 \u2014 길게 눌러 복사해 주세요.'
        });
      }
      return;
    }
  }

  /* ------------------------------------------------------------------ change / input */
  function adminChange(field, t, e) {
    if (field === 'adm-status') {
      var ref = t.getAttribute('data-ref');
      var sub = BS.getStoredSub(ref);
      if (!sub) return;
      sub.statusIndex = Number(t.value) || 0;
      BS.saveSub(sub);
      renderAdmin(true);
      BS.toast('상태를 「' + (STATUS_KO[sub.statusIndex] || '') + '」로 변경했습니다.');
      return;
    }
    if (field === 'adm-cl') {
      var refC = t.getAttribute('data-ref');
      var subC = BS.getStoredSub(refC);
      if (!subC) return;
      var group = t.getAttribute('data-group');
      var idx = Number(t.getAttribute('data-idx'));
      if (!subC.checklist || typeof subC.checklist !== 'object') subC.checklist = {};
      if (!Array.isArray(subC.checklist[group])) subC.checklist[group] = [];
      subC.checklist[group][idx] = !!t.checked;
      BS.saveSub(subC);
      renderAdmin(true);
      return;
    }
    if (field === 'adm-cat-pick') {
      var refP = t.getAttribute('data-ref');
      var subP = BS.getStoredSub(refP);
      if (!subP) return;
      var cid = t.value;
      if (!cid) return;
      var cat = null;
      BS.getCatalog().forEach(function (c) { if (c.id === cid) cat = c; });
      if (!cat) return;
      admState.recEdit = { rid: null, draft: recDraftFromCatalog(cat) };
      admState.recErr = '';
      t.value = '';
      renderAdmin(true);
      BS.scrollToEl('#recForm');
      BS.toast('제품 DB에서 불러왔습니다. 추천 이유와 사용법을 확인해 주세요.');
      return;
    }
    if (field === 'adm-note') {
      if (admState.noteTimer) { clearTimeout(admState.noteTimer); admState.noteTimer = null; }
      if (admState.pendingNoteSub) { BS.saveSub(admState.pendingNoteSub); admState.pendingNoteSub = null; }
      return;
    }
    if (field === 'adm-rec') { if (admState.recEdit) admState.recEdit.draft[t.getAttribute('data-rec')] = t.value; return; }
    if (field === 'adm-cat') { if (admState.catalogEdit) admState.catalogEdit.draft[t.getAttribute('data-cat')] = t.value; return; }
    if (field === 'adm-ship-override') {
      var refSo = t.getAttribute('data-ref');
      var subSo = BS.getStoredSub(refSo);
      if (!subSo || !subSo.recommendation) return;
      var v = String(t.value).trim();
      subSo.recommendation.shippingOverride = v === '' ? null : Math.max(0, Number(v) || 0);
      BS.saveSub(subSo);
      renderAdmin(true);
      BS.toast(v === '' ? '배송비 확정값을 비웠습니다. 자동 추정치가 적용됩니다.' : '배송비를 USD $' + Number(subSo.recommendation.shippingOverride).toFixed(2) + '으로 확정했습니다.');
      return;
    }
    if (field === 'adm-order-ship') {
      var refOs = t.getAttribute('data-ref');
      var subOs = BS.getStoredSub(refOs);
      if (!subOs || !subOs.order) return;
      var v2 = String(t.value).trim();
      subOs.order.shipChargeUsd = v2 === '' ? null : Math.max(0, Number(v2) || 0);
      if (subOs.recommendation) subOs.recommendation.shippingOverride = subOs.order.shipChargeUsd;
      BS.saveSub(subOs);
      renderAdmin(true);
      BS.toast(v2 === '' ? '배송비를 자동 추정치로 되돌렸습니다.' : '확정 배송비를 저장했습니다.');
      return;
    }
    if (field === 'adm-invoice') {
      var refIv = t.getAttribute('data-ref');
      var subIv = BS.getStoredSub(refIv);
      if (!subIv || !subIv.order) return;
      subIv.order.paypalInvoiceUrl = String(t.value || '').trim();
      BS.saveSub(subIv);
      renderAdmin(true);
      BS.toast(subIv.order.paypalInvoiceUrl ? 'PayPal 인보이스 링크를 저장했습니다. 고객 화면에 표시됩니다.' : '인보이스 링크를 비웠습니다.');
      return;
    }
    if (field === 'adm-carrier') {
      var refCa = t.getAttribute('data-ref');
      var subCa = BS.getStoredSub(refCa);
      if (!subCa || !subCa.order) return;
      subCa.order.carrier = String(t.value || '').trim() || 'Korea Post EMS';
      BS.saveSub(subCa);
      return;
    }
    if (field === 'adm-tracking') {
      var refTr = t.getAttribute('data-ref');
      var subTr = BS.getStoredSub(refTr);
      if (!subTr || !subTr.order) return;
      subTr.order.tracking = String(t.value || '').trim();
      BS.saveSub(subTr);
      renderAdmin(true);
      return;
    }
    if (field === 'adm-img') {
      handleAdmImage(t, t.getAttribute('data-adm-img'));
      return;
    }
    if (field === 'adm-set') {
      if (!admState.settingsDraft) admState.settingsDraft = BS.clone(BS.getSettings());
      var key = t.getAttribute('data-set');
      if (key === 'packagingAllowanceGrams') admState.settingsDraft.packagingAllowanceGrams = Number(t.value) || 0;
      else admState.settingsDraft[key] = t.value;
      return;
    }
    if (field === 'adm-rate') {
      if (!admState.settingsDraft) admState.settingsDraft = BS.clone(BS.getSettings());
      var rc = t.getAttribute('data-rc');
      var ti = Number(t.getAttribute('data-tier'));
      if (!Array.isArray(admState.settingsDraft.shippingRates[rc])) admState.settingsDraft.shippingRates[rc] = [0, 0, 0, 0, 0];
      admState.settingsDraft.shippingRates[rc][ti] = Math.max(0, Number(t.value) || 0);
      return;
    }
  }

  function adminInput(field, t, e) {
    if (field === 'adm-chat-reply') {
      admState.chatReplyDraft = t.value;
      return;
    }
    if (field === 'adm-note') {
      var ref = t.getAttribute('data-ref');
      var sub = BS.getStoredSub(ref);
      if (!sub) return;
      sub.privateNotes = t.value;
      admState.pendingNoteSub = sub;
      if (admState.noteTimer) clearTimeout(admState.noteTimer);
      admState.noteTimer = setTimeout(function () {
        admState.noteTimer = null;
        if (admState.pendingNoteSub) { BS.saveSub(admState.pendingNoteSub); admState.pendingNoteSub = null; }
      }, 600);
      return;
    }
    if (field === 'adm-rec') {
      if (admState.recEdit) admState.recEdit.draft[t.getAttribute('data-rec')] = t.value;
      return;
    }
    if (field === 'adm-cat') {
      if (admState.catalogEdit) admState.catalogEdit.draft[t.getAttribute('data-cat')] = t.value;
      return;
    }
    if (field === 'adm-set') {
      if (!admState.settingsDraft) admState.settingsDraft = BS.clone(BS.getSettings());
      var key = t.getAttribute('data-set');
      if (key === 'packagingAllowanceGrams') admState.settingsDraft.packagingAllowanceGrams = t.value;
      else admState.settingsDraft[key] = t.value;
      return;
    }
    if (field === 'adm-rate') {
      if (!admState.settingsDraft) admState.settingsDraft = BS.clone(BS.getSettings());
      var rc = t.getAttribute('data-rc');
      var ti = Number(t.getAttribute('data-tier'));
      if (!Array.isArray(admState.settingsDraft.shippingRates[rc])) admState.settingsDraft.shippingRates[rc] = [0, 0, 0, 0, 0];
      admState.settingsDraft.shippingRates[rc][ti] = Number(t.value) || 0;
      return;
    }
  }

  function handleAdmImage(t, scope) {
    var file = t.files && t.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { BS.toast('이미지 파일을 선택해 주세요.'); return; }
    if (file.size > 20 * 1024 * 1024) { BS.toast('20MB 이하의 이미지를 선택해 주세요.'); return; }
    BS.toast('이미지 준비 중\u2026');
    compressImage(file, function (dataUrl) {
      if (scope === 'rec' && admState.recEdit) {
        admState.recEdit.draft.image = dataUrl;
        renderAdmin(true);
        BS.toast('이미지를 추가했습니다.');
      } else if (scope === 'cat' && admState.catalogEdit) {
        admState.catalogEdit.draft.image = dataUrl;
        renderAdmin(true);
        BS.toast('이미지를 추가했습니다.');
      }
    });
  }

  /* ------------------------------------------------------------------ init & exports */
  function initAdmin() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'admPass') {
        e.preventDefault();
        tryUnlock(e.target.value || '');
      }
    });
  }

  BS.renderAdmin = renderAdmin;
  BS.adminAction = adminAction;
  BS.adminChange = adminChange;
  BS.adminInput = adminInput;
  BS.initAdmin = initAdmin;
})();
