/* BESPOKE SKIN — Personal consultation chat
   Floating heart button, 1:1 consultation sheet, and the storage helpers
   shared with the Admin "채팅 상담" tab. Messages live in localStorage under
   their own key (bs_chat_messages). No network requests. */
window.BS = window.BS || {};
(function () {
  'use strict';
  var BS = window.BS;
  var esc = BS.esc;

  var CHAT_KEY = 'bs_chat_messages';
  var MAX_LEN = 1000;

  var HEART_PATH = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

  var INTRO = 'Hello! Have a question about your skin profile, shipping to your country, or a product? Leave us a message and our team in Seoul will reply personally.';

  var CHIPS = [
    { key: 'shipping', label: 'Shipping & EMS', text: 'Hi! Could you let me know the estimated EMS shipping cost and delivery time for my country?' },
    { key: 'product', label: 'Product Question', text: 'Hi! I have a question about one of the products in my selection.' },
    { key: 'budget', label: 'Budget & Routine', text: 'Hi! Could you help me plan a routine that fits my budget?' },
    { key: 'order', label: 'My Order', text: 'Hi! I\u2019d like to check the status of my order.' }
  ];

  var state = { open: false };

  /* ------------------------------------------------------------------ storage */
  function readMessages() {
    var raw = null;
    try { raw = window.localStorage.getItem(CHAT_KEY); } catch (e) {}
    if (!raw) return [];
    try {
      var a = JSON.parse(raw);
      if (!Array.isArray(a)) return [];
      return a.filter(function (m) { return m && typeof m === 'object' && typeof m.text === 'string' && m.text; });
    } catch (e) { return []; }
  }
  function writeMessages(list) {
    try {
      window.localStorage.setItem(CHAT_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      BS.toast('This device\u2019s storage is full, so the message could not be saved.');
      return false;
    }
  }
  function unreadForCustomer() {
    var n = 0;
    readMessages().forEach(function (m) { if (m.from === 'team' && !m.readByCustomer) n++; });
    return n;
  }
  function unreadForAdmin() {
    var n = 0;
    readMessages().forEach(function (m) { if (m.from === 'customer' && !m.readByAdmin) n++; });
    return n;
  }
  function markCustomerRead() {
    var list = readMessages();
    var changed = false;
    list.forEach(function (m) { if (m.from === 'team' && !m.readByCustomer) { m.readByCustomer = true; changed = true; } });
    if (changed) writeMessages(list);
    return changed;
  }
  function markAdminRead() {
    var list = readMessages();
    var changed = false;
    list.forEach(function (m) { if (m.from === 'customer' && !m.readByAdmin) { m.readByAdmin = true; changed = true; } });
    if (changed) writeMessages(list);
    return changed;
  }
  function sendTeamReply(text) {
    var t = String(text || '').trim();
    if (!t) return false;
    var list = readMessages();
    list.forEach(function (m) { if (m.from === 'customer') m.readByAdmin = true; });
    list.push({
      id: BS.uid('msg'), from: 'team', text: t.slice(0, MAX_LEN), name: '',
      createdAt: new Date().toISOString(), readByAdmin: true, readByCustomer: false
    });
    if (!writeMessages(list)) return false;
    updateChatDock();
    return true;
  }
  function clearChatMessages() {
    try { window.localStorage.removeItem(CHAT_KEY); } catch (e) {}
    updateChatDock();
    return true;
  }
  function prefillName() {
    var list = readMessages();
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i].from === 'customer' && list[i].name) return list[i].name;
    }
    return '';
  }

  /* ------------------------------------------------------------------ heart button */
  function activeViewId() {
    var el = document.querySelector('.view:not([hidden])');
    return el ? el.id : '';
  }
  function updateChatDock() {
    if (typeof document === 'undefined') return;
    var dock = document.getElementById('chatDock');
    if (!dock) return;
    var v = activeViewId();
    dock.hidden = state.open || v === 'view-admin' || v === 'view-quiz';
    var unread = unreadForCustomer();
    var hearts = document.getElementById('chatMiniHearts');
    if (hearts) hearts.hidden = unread <= 0;
    var fab = document.getElementById('chatFab');
    if (fab) fab.setAttribute('aria-label', unread > 0 ? 'Personal consultation \u2014 new reply from our team' : 'Personal consultation');
  }

  /* ------------------------------------------------------------------ consultation sheet */
  function timeFmt(iso) {
    try {
      return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
    } catch (e) { return String(iso || ''); }
  }
  function buildOverlay() {
    if (document.getElementById('chatOverlay')) return;
    var div = document.createElement('div');
    div.className = 'chat-overlay';
    div.id = 'chatOverlay';
    div.hidden = true;
    div.innerHTML =
      '<section class="chat-sheet" role="dialog" aria-modal="true" aria-labelledby="chatTitle">' +
        '<header class="chat-head">' +
          '<div class="chat-head-main">' +
            '<span class="chat-avatar" aria-hidden="true"><img src="mascot.png" alt="" width="18" height="24"></span>' +
            '<div class="chat-head-copy">' +
              '<h2 class="chat-title" id="chatTitle">Personal Consultation</h2>' +
              '<p class="chat-sub">Chat directly with our team in Seoul.</p>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="chat-close" data-act="chat-close" aria-label="Close consultation">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
          '</button>' +
        '</header>' +
        '<div class="chat-thread" id="chatThread"></div>' +
        '<div class="chat-compose">' +
          '<div class="chat-chips" role="group" aria-label="Quick questions">' +
            CHIPS.map(function (c) {
              return '<button type="button" class="chat-chip" data-act="chat-chip" data-chip="' + c.key + '">' + esc(c.label) + '</button>';
            }).join('') +
          '</div>' +
          '<label class="chat-name-label" for="chatName">Name or reference <span class="chat-opt">(optional)</span></label>' +
          '<input class="input chat-name" id="chatName" type="text" autocomplete="name" maxlength="60" placeholder="Your name or BSK-...">' +
          '<div class="chat-entry">' +
            '<textarea class="textarea chat-input" id="chatInput" rows="1" maxlength="1000" placeholder="Write your message..." aria-label="Your message"></textarea>' +
            '<button type="button" class="btn chat-send" data-act="chat-send">Send</button>' +
          '</div>' +
          '<p class="chat-status" id="chatStatus" role="status" aria-live="polite"></p>' +
        '</div>' +
      '</section>';
    document.body.appendChild(div);
  }
  function renderThread() {
    var thread = document.getElementById('chatThread');
    if (!thread) return;
    var msgs = readMessages();
    var h = '<div class="chat-msg team">' +
      '<div class="chat-who">BESPOKE SKIN \u00B7 Seoul</div>' +
      '<div class="chat-bubble">' + esc(INTRO) + '</div></div>';
    msgs.forEach(function (m) {
      if (m.from === 'team') {
        h += '<div class="chat-msg team">' +
          '<div class="chat-who">BESPOKE SKIN \u00B7 Seoul</div>' +
          '<div class="chat-bubble">' + esc(m.text) + '</div>' +
          '<div class="chat-time">' + esc(timeFmt(m.createdAt)) + '</div></div>';
      } else {
        h += '<div class="chat-msg me">' +
          (m.name ? '<div class="chat-who">' + esc(m.name) + '</div>' : '') +
          '<div class="chat-bubble">' + esc(m.text) + '</div>' +
          '<div class="chat-time">' + esc(timeFmt(m.createdAt)) + '</div></div>';
      }
    });
    thread.innerHTML = h;
    try { thread.scrollTop = thread.scrollHeight; } catch (e) {}
  }
  function setStatus(text, isErr) {
    var el = document.getElementById('chatStatus');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('err', !!isErr);
  }
  function autoGrow(el) {
    if (!el) return;
    try {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight || 44, 120) + 'px';
    } catch (e) {}
  }
  function openChat() {
    if (state.open) return;
    buildOverlay();
    var ov = document.getElementById('chatOverlay');
    state.open = true;
    markCustomerRead();
    var nameEl = document.getElementById('chatName');
    if (nameEl && !nameEl.value) nameEl.value = prefillName();
    setStatus('');
    renderThread();
    ov.hidden = false;
    document.body.classList.add('chat-lock');
    updateChatDock();
    BS.updateAdminBadge();
  }
  function closeChat() {
    if (!state.open) return;
    state.open = false;
    var ov = document.getElementById('chatOverlay');
    if (ov) ov.hidden = true;
    document.body.classList.remove('chat-lock');
    updateChatDock();
  }
  function applyChip(key) {
    var chip = null;
    CHIPS.forEach(function (c) { if (c.key === key) chip = c; });
    if (!chip) return;
    var ta = document.getElementById('chatInput');
    if (!ta) return;
    ta.value = chip.text;
    autoGrow(ta);
    setStatus('');
    try {
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    } catch (e) {}
  }
  function sendCustomerMessage() {
    var ta = document.getElementById('chatInput');
    var nameEl = document.getElementById('chatName');
    if (!ta) return;
    var text = String(ta.value || '').trim();
    if (!text) {
      setStatus('Please write a message first.', true);
      try { ta.focus(); } catch (e) {}
      return;
    }
    var name = nameEl ? String(nameEl.value || '').trim().slice(0, 60) : '';
    var list = readMessages();
    list.push({
      id: BS.uid('msg'), from: 'customer', text: text.slice(0, MAX_LEN), name: name,
      createdAt: new Date().toISOString(), readByAdmin: false, readByCustomer: true
    });
    if (!writeMessages(list)) return;
    ta.value = '';
    ta.style.height = '';
    renderThread();
    setStatus('Message sent. Our team in Seoul will reply here.');
    updateChatDock();
    BS.updateAdminBadge();
  }

  /* ------------------------------------------------------------------ events */
  function handleChatClick(e) {
    var ov = document.getElementById('chatOverlay');
    var t = e.target;
    if (ov && t === ov) { closeChat(); return; }
    if (!t || !t.closest) return;
    var el = t.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'chat-open') { e.preventDefault(); openChat(); return; }
    if (act === 'chat-close') { closeChat(); return; }
    if (act === 'chat-chip') { applyChip(el.getAttribute('data-chip')); return; }
    if (act === 'chat-send') { sendCustomerMessage(); return; }
  }

  function initChat() {
    buildOverlay();
    updateChatDock();
    document.addEventListener('click', handleChatClick);
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-field') === 'chat-input') autoGrow(t);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) closeChat();
    });
  }

  /* ------------------------------------------------------------------ exports */
  BS.initChat = initChat;
  BS.updateChatDock = updateChatDock;
  BS.openChat = openChat;
  BS.closeChat = closeChat;
  BS.getChatMessages = readMessages;
  BS.chatUnreadForAdmin = unreadForAdmin;
  BS.chatUnreadForCustomer = unreadForCustomer;
  BS.chatMarkReadByAdmin = markAdminRead;
  BS.sendTeamReply = sendTeamReply;
  BS.clearChatMessages = clearChatMessages;
  BS.CHAT_HEART_PATH = HEART_PATH;
})();
