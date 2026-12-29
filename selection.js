/* BESPOKE SKIN — My Selection (private recommendation page), checkout and PayPal invoice flow */
(function () {
  'use strict';
  var BS = window.BS;
  var D = BS.D;
  var esc = BS.esc;

  var PREVIEW_KEY = 'bs_preview_ref_v1';
  var CO_KEY = 'bs_checkout_v1_';
  var ROUTINE_ORDER = ['Cleanser', 'Exfoliant', 'Treatment', 'Toner', 'Essence', 'Serum', 'Ampoule', 'Moisturizer', 'Eye Cream', 'Sunscreen', 'Mask', 'Other'];

  var selState = {
    ref: null,
    previewRef: null,
    orderError: '',
    errorFields: []
  };

  /* ------------------------------------------------------------------ helpers */
  function getPreviewRef() {
    try {
      var v = window.sessionStorage.getItem(PREVIEW_KEY);
      return v || null;
    } catch (e) { return selState.previewRef || null; }
  }
  function setPreviewRef(ref) {
    selState.previewRef = ref;
    try {
      if (ref) window.sessionStorage.setItem(PREVIEW_KEY, ref);
      else window.sessionStorage.removeItem(PREVIEW_KEY);
    } catch (e) {}
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    if (/^https?:\/\/[^\s]+$/i.test(u)) return u;
    return '';
  }

  function ensureSel(sub) {
    if (!sub.selection || typeof sub.selection !== 'object') sub.selection = {};
    var s = sub.selection;
    if (!s.selected || typeof s.selected !== 'object') s.selected = {};
    if (!s.qty || typeof s.qty !== 'object') s.qty = {};
    var products = (sub.recommendation && sub.recommendation.products) || [];
    products.forEach(function (p) {
      if (s.selected[p.rid] === undefined) s.selected[p.rid] = true;
      var q = Number(s.qty[p.rid]);
      if (!(q >= 1)) s.qty[p.rid] = 1;
    });
    Object.keys(s.selected).forEach(function (k) {
      var exists = products.some(function (p) { return p.rid === k; });
      if (!exists) { delete s.selected[k]; delete s.qty[k]; }
    });
    var choices = BS.currencyChoices(sub.countryKey);
    if (choices.indexOf(s.currency) < 0) s.currency = choices[0];
    if (s.declinedAt === undefined) s.declinedAt = null;
    if (s.checkoutOpen === undefined) s.checkoutOpen = false;
    return s;
  }
  function saveSel(sub) {
    if (sub.ref === D.DEMO.ref) return BS.saveDemoSel(sub.selection);
    return BS.saveSub(sub);
  }
  function loadCheckout(sub) {
    var co = BS.store(CO_KEY + sub.ref, null);
    if (!co || typeof co !== 'object') {
      co = {
        fullName: sub.name || '', email: sub.email || '', country: sub.countryKey || 'US',
        state: '', city: '', postal: '', street: '', apt: '', phone: '', delivery: ''
      };
    }
    return co;
  }
  function saveCheckout(sub, co) { BS.persist(CO_KEY + sub.ref, co); }

  function computeTotals(sub) {
    var s = ensureSel(sub);
    var products = (sub.recommendation && sub.recommendation.products) || [];
    var selected = products.filter(function (p) { return !!s.selected[p.rid]; });
    var subtotal = 0, units = 0, weight = 0;
    selected.forEach(function (p) {
      var q = Math.max(1, Math.min(9, Number(s.qty[p.rid]) || 1));
      units += q;
      subtotal += (Number(p.priceUsd) || 0) * q;
      weight += (Number(p.weightG) || 0) * q;
    });
    var settings = BS.getSettings();
    var allowance = Number(settings.packagingAllowanceGrams) || 0;
    var packaged = weight > 0 ? weight + allowance : 0;
    var tierIdx = weight > 0 ? BS.tierIndexForGrams(packaged) : 0;
    var region = BS.regionOfCountry(sub.countryKey);
    var shipEstimate = weight > 0 ? BS.shippingFor(region.code, tierIdx) : 0;
    var ov = sub.recommendation ? sub.recommendation.shippingOverride : null;
    var hasOverride = weight > 0 && ov != null && ov !== '' && Number(ov) >= 0;
    var ship = hasOverride ? Number(ov) : shipEstimate;
    return {
      selected: selected, selectedCount: selected.length, units: units,
      subtotal: subtotal, weight: weight, packaged: packaged, tierIdx: tierIdx,
      region: region, shipEstimate: shipEstimate, ship: ship, hasOverride: hasOverride,
      total: subtotal + ship
    };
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
  function statusBadgeClass(i) {
    if (i === 10) return 'red';
    if (i === 9) return 'green';
    if (i === 6 || i === 7 || i === 8) return 'green';
    if (i === 5) return 'amber';
    if (i === 0 || i === 1 || i === 2) return 'amber';
    return 'quiet';
  }

  function hasPublishedProducts(sub) {
    return !!(sub && sub.published && sub.recommendation && sub.recommendation.products && sub.recommendation.products.length);
  }
  function defaultRef() {
    var stored = BS.listStoredSubs().filter(hasPublishedProducts);
    if (stored.length) return stored[0].ref;
    return D.DEMO.ref;
  }
  function candidates() {
    var out = [{ ref: D.DEMO.ref, label: 'Sample selection \u2014 preview' }];
    BS.listStoredSubs().forEach(function (s) {
      if (hasPublishedProducts(s)) out.push({ ref: s.ref, label: s.ref + ' \u2014 ' + (s.name || 'Client') });
    });
    var pv = getPreviewRef();
    if (pv && pv !== D.DEMO.ref) {
      var exists = out.some(function (o) { return o.ref === pv; });
      if (!exists) {
        var ps = BS.getSub(pv);
        if (ps) out.push({ ref: pv, label: ps.ref + ' \u2014 ' + (ps.name || 'Client') + ' (owner preview)' });
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------ HTML pieces */
  function currencyToggleHtml(sub, s) {
    var choices = BS.currencyChoices(sub.countryKey);
    if (choices.length < 2) return '';
    return '<span class="cur-toggle" role="group" aria-label="Display currency">' + choices.map(function (c) {
      return '<button type="button" data-act="sel-currency" data-cur="' + c + '" class="' + (c === s.currency ? 'on' : '') + '" aria-pressed="' + (c === s.currency ? 'true' : 'false') + '">' + c + '</button>';
    }).join('') + '</span>';
  }

  function profileCardHtml(sub, s) {
    var ans = sub.answers || {};
    var texts = sub.texts || {};
    var extras = sub.extras || {};
    var country = BS.getCountry(sub.countryKey);
    var region = BS.getRegion(country.region);
    var concerns = Array.isArray(ans['11']) ? ans['11'] : [];
    var budget = BS.answerDisplay(BS.questionById(45), ans['45']);
    if (ans['45'] === 'Custom budget' && extras.q45_custom) budget = 'USD $' + extras.q45_custom + ' (custom)';
    var skinType = ans['6'] || '\u2014';
    var mainConcern = ans['12'] || '\u2014';
    var sensitivity = ans['19'] || '\u2014';
    var routinePref = ans['42'] || '\u2014';

    var h = '<div class="profile-card">';
    h += '<h2>Your Skin Profile</h2>';
    h += '<p class="muted small">' + esc(skinType) + ' \u00B7 Main concern: ' + esc(mainConcern) + ' \u00B7 ' + esc(country.label) + '</p>';
    if (concerns.length) {
      h += '<div class="chips" aria-label="Main skin concerns">';
      concerns.forEach(function (c) { h += '<span class="chip">' + esc(c) + '</span>'; });
      h += '</div>';
    }
    h += '<div class="profile-grid">';
    h += '<div class="pg-item"><span class="k">Skin type</span><span class="v">' + esc(skinType) + '</span></div>';
    h += '<div class="pg-item"><span class="k">Highest priority</span><span class="v">' + esc(mainConcern) + '</span></div>';
    h += '<div class="pg-item"><span class="k">Sensitivity</span><span class="v">' + esc(sensitivity) + '</span></div>';
    h += '<div class="pg-item"><span class="k">Preferred budget</span><span class="v">' + esc(budget || '\u2014') + '</span></div>';
    h += '<div class="pg-item"><span class="k">Routine preference</span><span class="v">' + esc(routinePref) + '</span></div>';
    h += '<div class="pg-item"><span class="k">Destination</span><span class="v">' + esc(country.label) + ' \u00B7 ' + esc(region.name) + ' (' + esc(s.currency) + ')</span></div>';
    h += '</div>';
    if (ans['50']) h += '<p class="small muted mt8">Goal: \u201C' + esc(texts['50'] || '') + '\u201D</p>';
    h += '</div>';
    return h;
  }

  function routineHtml(sub, s) {
    var products = ((sub.recommendation && sub.recommendation.products) || []).filter(function (p) { return !!s.selected[p.rid]; });
    var h = '<div class="routine-card"><h2>Your Recommended Routine</h2>';
    if (!products.length) {
      h += '<p class="routine-empty">Select a product below to see how it fits into your morning and evening routine.</p></div>';
      return h;
    }
    function rank(p) {
      var i = ROUTINE_ORDER.indexOf(p.category);
      return i < 0 ? ROUTINE_ORDER.length : i;
    }
    var am = products.filter(function (p) { return p.when !== 'Evening'; }).slice().sort(function (a, b) { return rank(a) - rank(b); });
    var pm = products.filter(function (p) { return p.when !== 'Morning'; }).slice().sort(function (a, b) { return rank(a) - rank(b); });
    function col(title, list) {
      var c = '<div class="routine-col"><h3>' + title + '</h3>';
      if (!list.length) c += '<p class="routine-empty">No step selected for this time of day.</p>';
      list.forEach(function (p, i) {
        c += '<div class="routine-item"><span class="rn">' + (i + 1) + '</span><span><span class="strong">' + esc(p.name) + '</span>' +
          '<small>' + esc(p.brand) + ' \u00B7 ' + esc(p.frequency || '') + '</small></span></div>';
      });
      return c + '</div>';
    }
    h += '<div class="routine-cols">' + col('Morning', am) + col('Evening', pm) + '</div></div>';
    return h;
  }

  function productCardHtml(sub, s, p, cur, locked) {
    var selected = !!s.selected[p.rid];
    var qty = Math.max(1, Math.min(9, Number(s.qty[p.rid]) || 1));
    var h = '<article class="prod-card' + (selected ? '' : ' unselected') + '" data-rid="' + esc(p.rid) + '">';
    h += '<div class="prod-head">';
    h += '<div class="prod-art">' + BS.productArt(p.art || 'jar', p.tone || 'mist', p.image) + '</div>';
    h += '<div class="prod-info">';
    h += '<div class="prod-brand">' + esc(p.brand || '') + '</div>';
    h += '<h3 class="prod-name">' + esc(p.name || '') + '</h3>';
    h += '<div class="prod-meta">' + esc(p.category || '') + (p.volume ? ' \u00B7 ' + esc(p.volume) : '') + ' \u00B7 ' + esc(p.weightG || 0) + ' g</div>';
    h += '<div class="prod-price">' + esc(BS.fmtMoney(p.priceUsd || 0, cur)) + (cur !== 'USD' ? '<small>USD $' + (Number(p.priceUsd) || 0).toFixed(2) + '</small>' : '') + '</div>';
    h += '</div></div>';

    h += '<div class="prod-pick">';
    h += '<span class="pick-label">' + (selected ? 'In your selection' : 'Not selected') + '</span>';
    h += '<span class="pick-right">';
    if (selected && !locked) {
      h += '<span class="qty" role="group" aria-label="Quantity for ' + esc(p.name || '') + '">' +
        '<button type="button" data-act="sel-qty" data-rid="' + esc(p.rid) + '" data-delta="-1" aria-label="Decrease quantity"' + (qty <= 1 ? ' disabled' : '') + '>\u2212</button>' +
        '<span class="qn" aria-live="polite">' + qty + '</span>' +
        '<button type="button" data-act="sel-qty" data-rid="' + esc(p.rid) + '" data-delta="1" aria-label="Increase quantity"' + (qty >= 9 ? ' disabled' : '') + '>+</button></span>';
    } else if (selected && locked) {
      h += '<span class="small muted">\u00D7 ' + qty + '</span>';
    }
    h += '<button type="button" class="pick-check" role="checkbox" aria-checked="' + (selected ? 'true' : 'false') + '" data-act="sel-toggle" data-rid="' + esc(p.rid) + '"' + (locked ? ' aria-disabled="true"' : '') + '>' +
      '<span class="cbox" aria-hidden="true">' + BS.CHECK_SVG + '</span><span>' + (selected ? 'Selected' : 'Select') + '</span></button>';
    h += '</span></div>';

    h += '<div class="prod-body"><dl class="dl">';
    h += '<div class="dl-row reason"><dt>Why this product was selected</dt><dd>' + esc(p.reason || '\u2014') + '</dd></div>';
    h += '<div class="dl-row"><dt>Main ingredients</dt><dd>' + esc(p.main || '\u2014') + '</dd></div>';
    h += '<div class="dl-row"><dt>Purpose</dt><dd>' + esc(p.purpose || '\u2014') + '</dd></div>';
    h += '<div class="dl-row"><dt>How to use</dt><dd>' + esc(p.usage || '\u2014') + '</dd></div>';
    h += '<div class="dl-row"><dt>When to use it</dt><dd><span class="when-tag">' + esc(p.when || '') + '</span> ' + esc(p.frequency || '') + '</dd></div>';
    h += '<div class="dl-row prec"><dt>Precautions</dt><dd>' + esc(p.precautions || '\u2014') + '</dd></div>';
    h += '</dl></div>';
    h += '</article>';
    return h;
  }

  function totalsHtml(sub, s, t, cur) {
    var tierLabel = D.WEIGHT_TIERS[t.tierIdx].label;
    var h = '<div class="totals" id="totalsCard">';
    h += '<div class="sel-kicker" style="margin-bottom:8px"><h2 style="margin:0;font-family:var(--font-display);font-size:22px;font-weight:500;letter-spacing:.01em;text-transform:none">Your Selection Summary</h2></div>';
    if (t.selectedCount === 0) {
      h += '<p class="total-note">No products are selected yet. Tick the products you would like to purchase.</p></div>';
      return h;
    }
    h += '<div class="total-row"><span class="k">Selected products (' + t.selectedCount + ' item' + (t.selectedCount > 1 ? 's' : '') + ', ' + t.units + ' unit' + (t.units > 1 ? 's' : '') + ')</span><span class="v">' + esc(BS.fmtMoney(t.subtotal, cur)) + '</span></div>';
    h += '<div class="total-row"><span class="k">Estimated packaged weight</span><span class="v">' + esc(t.packaged) + ' g \u00B7 ' + esc(tierLabel) + '</span></div>';
    h += '<div class="total-row"><span class="k">International shipping \u2014 ' + esc(t.region.name) + ' \u00B7 Korea Post EMS</span><span class="v">' + esc(BS.fmtMoney(t.ship, cur)) +
      (t.hasOverride ? '<small>Confirmed for your parcel</small>' : '<small>Estimate \u00B7 confirmed before payment</small>') + '</span></div>';
    h += '<div class="total-row grand"><span class="k">' + (t.hasOverride ? 'Total' : 'Estimated total') + '</span><span class="v">' + esc(BS.fmtMoney(t.total, cur)) +
      (cur !== 'USD' ? '<small>PayPal invoice in USD: $' + t.total.toFixed(2) + '</small>' : '<small>Before customs duties or import taxes</small>') + '</span></div>';
    h += '<p class="total-note">Shipping is estimated on the finished packaged weight (products + protective packaging) and always confirmed by us before any payment. Customs duties, import taxes and local fees are not included and may apply on delivery.</p>';
    h += '</div>';
    return h;
  }

  function orderItemsHtml(items, cur) {
    var h = '';
    items.forEach(function (it) {
      h += '<div class="total-row"><span class="k">' + esc(it.name) + ' <span class="muted">\u00D7 ' + esc(it.qty) + '</span></span><span class="v">' + esc(BS.fmtMoney((Number(it.priceUsd) || 0) * (Number(it.qty) || 1), cur)) + '</span></div>';
    });
    return h;
  }

  function checkoutHtml(sub, s, t, cur, co) {
    var errFields = selState.errorFields || [];
    function err(name) { return errFields.indexOf(name) >= 0 ? ' field-err' : ''; }
    function countryOptions(selectedKey) {
      return D.COUNTRIES.map(function (c) {
        return '<option value="' + c.key + '"' + (c.key === selectedKey ? ' selected' : '') + '>' + esc(c.label) + ' \u2014 ' + esc(c.currency) + '</option>';
      }).join('');
    }
    var h = '<div class="checkout-card" id="checkoutCard">';
    h += '<h2>Checkout</h2>';
    h += '<p>Enter your delivery details below. Payment is handled securely through a PayPal invoice \u2014 no card details are ever stored on this website.</p>';
    h += '<div class="form-grid two">';
    h += '<div class="field"><label for="coFullName">Full name</label><input class="input' + err('fullName') + '" id="coFullName" autocomplete="name" data-field="sel-co" data-co="fullName" value="' + esc(co.fullName) + '"></div>';
    h += '<div class="field"><label for="coEmail">Email address</label><input class="input' + err('email') + '" id="coEmail" type="email" inputmode="email" autocomplete="email" data-field="sel-co" data-co="email" value="' + esc(co.email) + '"></div>';
    h += '<div class="field"><label for="coCountry">Country</label><select class="select' + err('country') + '" id="coCountry" data-field="sel-co" data-co="country">' + countryOptions(co.country) + '</select></div>';
    h += '<div class="field"><label for="coState">State / Province / Region</label><input class="input' + err('state') + '" id="coState" autocomplete="address-level1" data-field="sel-co" data-co="state" value="' + esc(co.state) + '"></div>';
    h += '<div class="field"><label for="coCity">City</label><input class="input' + err('city') + '" id="coCity" autocomplete="address-level2" data-field="sel-co" data-co="city" value="' + esc(co.city) + '"></div>';
    h += '<div class="field"><label for="coPostal">Postal code</label><input class="input' + err('postal') + '" id="coPostal" autocomplete="postal-code" data-field="sel-co" data-co="postal" value="' + esc(co.postal) + '"></div>';
    h += '<div class="field span2"><label for="coStreet">Street address</label><input class="input' + err('street') + '" id="coStreet" autocomplete="address-line1" data-field="sel-co" data-co="street" value="' + esc(co.street) + '"></div>';
    h += '<div class="field"><label for="coApt">Apartment / Unit number (optional)</label><input class="input" id="coApt" autocomplete="address-line2" data-field="sel-co" data-co="apt" value="' + esc(co.apt) + '"></div>';
    h += '<div class="field"><label for="coPhone">Phone number</label><input class="input' + err('phone') + '" id="coPhone" type="tel" inputmode="tel" autocomplete="tel" data-field="sel-co" data-co="phone" value="' + esc(co.phone) + '"></div>';
    h += '<div class="field span2"><label for="coDelivery">Delivery instructions (optional)</label><textarea class="textarea" id="coDelivery" data-field="sel-co" data-co="delivery" placeholder="Gate code, safe place, preferred delivery time">' + esc(co.delivery) + '</textarea></div>';
    h += '</div>';

    h += '<hr class="hr">';
    h += '<h3 class="display" style="margin:0 0 6px;font-size:20px;font-weight:500">Order Summary</h3>';
    h += orderItemsHtml(t.selected.map(function (p) {
      return { name: p.name, qty: Math.max(1, Math.min(9, Number(s.qty[p.rid]) || 1)), priceUsd: Number(p.priceUsd) || 0 };
    }), cur);
    h += '<div class="total-row" style="border-top:1px solid var(--line);margin-top:4px"><span class="k">Product subtotal</span><span class="v">' + esc(BS.fmtMoney(t.subtotal, cur)) + '</span></div>';
    h += '<div class="total-row"><span class="k">International shipping (' + esc(D.WEIGHT_TIERS[t.tierIdx].label) + ')' + (t.hasOverride ? ' \u2014 confirmed' : ' \u2014 estimate') + '</span><span class="v">' + esc(BS.fmtMoney(t.ship, cur)) + '</span></div>';
    h += '<div class="total-row"><span class="k">Customs duties &amp; import taxes</span><span class="v small muted">Not included \u00B7 paid on delivery if applied</span></div>';
    h += '<div class="total-row grand"><span class="k">' + (t.hasOverride ? 'Total' : 'Estimated total') + '</span><span class="v">' + esc(BS.fmtMoney(t.total, cur)) +
      (cur !== 'USD' ? '<small>PayPal invoice in USD: $' + t.total.toFixed(2) + '</small>' : '') + '</span></div>';

    h += '<div class="paypal-box">';
    h += '<h3>Payment by PayPal Invoice</h3>';
    h += '<p><strong>No card details are stored on this website.</strong> When you place your order request, we confirm the final packaged weight and the shipping cost for ' + esc(BS.getCountry(co.country).label) + ', then send your PayPal invoice to ' + esc(co.email || 'your email') + '. You pay securely on PayPal, and your order is confirmed only after PayPal verifies the payment.</p>';
    h += '</div>';

    if (selState.orderError) h += '<p class="error-line" id="orderError">' + esc(selState.orderError) + '</p>';
    h += '<div class="sel-actions">';
    h += '<button type="button" class="btn block" data-act="sel-place-order">Place Order Request</button>';
    h += '<button type="button" class="btn soft block" data-act="sel-checkout-close">Back to My Selection</button>';
    h += '</div>';
    h += '</div>';
    return h;
  }

  function orderCardHtml(sub, s, order, cur) {
    var st = effStatus(sub);
    var h = '<div class="order-status-card" id="orderCard">';
    h += '<div class="adm-sec-head" style="margin-bottom:6px"><h2>Order ' + esc(order.no) + '</h2><span class="badge ' + statusBadgeClass(st) + '">' + esc(D.STATUSES[st] || '') + '</span></div>';
    h += '<p class="small muted">Requested on ' + esc(BS.dateTimeFmt(order.createdAt)) + ' \u00B7 Reference ' + esc(sub.ref) + '</p>';
    h += '<hr class="hr">';
    h += orderItemsHtml(order.items || [], cur);
    h += '<div class="total-row" style="border-top:1px solid var(--line);margin-top:4px"><span class="k">Product subtotal</span><span class="v">' + esc(BS.fmtMoney(order.subtotalUsd, cur)) + '</span></div>';
    h += '<div class="total-row"><span class="k">International shipping' + (order.shipChargeUsd != null ? ' \u2014 confirmed' : ' \u2014 estimate') + '</span><span class="v">' + esc(BS.fmtMoney(order.shipChargeUsd != null ? order.shipChargeUsd : (order.shipEstimateUsd || 0), cur)) + '</span></div>';
    h += '<div class="total-row grand"><span class="k">' + (order.shipChargeUsd != null ? 'Total' : 'Estimated total') + '</span><span class="v">' + esc(BS.fmtMoney(order.shipChargeUsd != null ? (order.subtotalUsd + order.shipChargeUsd) : (order.subtotalUsd + (order.shipEstimateUsd || 0)), cur)) +
      (cur !== 'USD' ? '<small>PayPal invoice in USD</small>' : '') + '</span></div>';

    h += '<div class="mt12">';
    if (order.cancelledAt) {
      h += '<div class="notice bad"><b>Order cancelled</b>This order request was cancelled. Please reply to your selection email if you would like to order again.</div>';
    } else if (order.paidAt) {
      h += '<div class="notice ok"><b>Payment confirmed via PayPal</b>' + esc(BS.dateTimeFmt(order.paidAt)) + '. Thank you \u2014 we are purchasing your products in South Korea and preparing your parcel for ' + esc(BS.getCountry(sub.countryKey).label) + '.</div>';
      if (order.tracking) {
        h += '<div class="track-box"><b>Carrier</b>' + esc(order.carrier || 'Korea Post EMS') + '<div class="mt8"><b>Tracking number</b><span class="trk-code">' + esc(order.tracking) + '</span></div></div>';
        h += '<p class="total-note">We will email you as soon as the carrier confirms delivery.</p>';
      } else {
        h += '<p class="total-note">We will email your tracking number to ' + esc(order.fields && order.fields.email ? order.fields.email : sub.email) + ' as soon as your parcel is with Korea Post EMS.</p>';
      }
    } else if (order.paypalInvoiceUrl) {
      var url = safeUrl(order.paypalInvoiceUrl);
      h += '<div class="paypal-box">';
      h += '<h3>Your PayPal invoice is ready</h3>';
      h += '<p>Amount due: <strong>' + esc(BS.fmtMoney(order.shipChargeUsd != null ? (order.subtotalUsd + order.shipChargeUsd) : (order.subtotalUsd + (order.shipEstimateUsd || 0)), 'USD')) + ' USD</strong>. Your order is confirmed only after PayPal verifies your payment.</p>';
      if (url) {
        h += '<a class="paypal-link" href="' + esc(url) + '" target="_blank" rel="noopener">Pay with PayPal</a>';
        h += '<div class="copy-row"><code>' + esc(url) + '</code><button type="button" class="btn soft sm" data-act="sel-copy-invoice">Copy link</button></div>';
      } else {
        h += '<p>Your invoice link is being finalised. We will email it to ' + esc(order.fields && order.fields.email ? order.fields.email : sub.email) + '.</p>';
      }
      if (order.customerPaidClaimedAt) {
        h += '<div class="notice ok"><b>Thank you</b>You let us know on ' + esc(BS.dateTimeFmt(order.customerPaidClaimedAt)) + '. We will confirm the payment with PayPal and update this page and your email.</div>';
      } else {
        h += '<button type="button" class="btn soft block" data-act="sel-claim-paid">I have completed the PayPal payment</button>';
      }
      h += '</div>';
    } else {
      h += '<div class="paypal-box">';
      h += '<h3>PayPal invoice being prepared</h3>';
      h += '<p>We are confirming the final packaged weight and the shipping cost for ' + esc(BS.getCountry((order.fields && order.fields.country) || sub.countryKey).label) + '. Your PayPal invoice will be sent to <strong>' + esc(order.fields && order.fields.email ? order.fields.email : sub.email) + '</strong>. You can pay directly on PayPal once it arrives \u2014 no card details are needed here.</p>';
      h += '<p>Your order is confirmed only after PayPal verifies your payment.</p>';
      if (order.customerPaidClaimedAt) {
        h += '<div class="notice ok"><b>Thank you</b>You let us know on ' + esc(BS.dateTimeFmt(order.customerPaidClaimedAt)) + ' that the payment is complete. We will confirm it with PayPal.</div>';
      }
      h += '</div>';
    }
    h += '</div>';
    h += '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ main render */
  function renderSelection(preserveScroll) {
    var root = document.getElementById('selectionRoot');
    if (!root) return;
    var y = window.pageYOffset || 0;

    var pv = getPreviewRef();
    var pvSub = pv ? BS.getSub(pv) : null;
    var ref;
    if (pvSub) {
      ref = pv;
      selState.previewRef = pv;
    } else {
      selState.previewRef = null;
      if (selState.ref && BS.getSub(selState.ref)) ref = selState.ref;
      else ref = defaultRef();
    }
    selState.ref = ref;
    var sub = BS.getSub(ref);
    if (!sub) {
      root.innerHTML = '<div class="adm-empty mt20">No selection found. <button type="button" class="linkbtn" data-goto="home">Go to Home</button></div>';
      return;
    }
    var isSample = !!sub.isSample;
    var isPreview = !!(selState.previewRef === sub.ref && !isSample);
    var isPublished = hasPublishedProducts(sub);
    var s = ensureSel(sub);
    var cur = s.currency;
    var totals = computeTotals(sub);
    var order = sub.order || null;
    var locked = !!(order && !order.cancelledAt);
    var st = effStatus(sub);
    var products = (sub.recommendation && sub.recommendation.products) || [];
    var country = BS.getCountry(sub.countryKey);

    var html = '';

    /* header */
    html += '<div class="sel-top">';
    html += '<div class="sel-brand"><span class="sel-mascot" aria-hidden="true"><img src="mascot.png" alt="" width="40" height="53"></span>' +
      '<div class="sel-kicker"><span>My Selection</span><span class="badge quiet">Private \u00B7 not public</span>' +
      (isSample ? '<span class="badge quiet">Sample preview</span>' : '') +
      (isPreview ? '<span class="badge amber">Owner preview' + (isPublished ? '' : ' \u00B7 not yet published') + '</span>' : '') + '</div></div>';
    html += '<h1 class="sel-title">YOUR PERSONAL KOREAN SKINCARE SELECTION</h1>';
    html += '<p class="sel-sub">Prepared personally by hand \u00B7 Reference <span class="strong">' + esc(sub.ref) + '</span>' +
      (sub.recommendation && sub.recommendation.publishedAt ? ' \u00B7 ' + esc(BS.dateFmt(sub.recommendation.publishedAt)) : (sub.createdAt ? ' \u00B7 ' + esc(BS.dateFmt(sub.createdAt)) : '')) + '</p>';

    var cands = candidates();
    if (cands.length > 1) {
      html += '<div class="sel-controls"><div class="field"><label for="selRefSelect">Viewing</label><select id="selRefSelect" class="select" data-field="sel-ref">' +
        cands.map(function (c) { return '<option value="' + esc(c.ref) + '"' + (c.ref === sub.ref ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') +
        '</select></div>' + (BS.currencyChoices(sub.countryKey).length > 1 ? '<div class="field" style="flex:0 0 auto;min-width:0"><span class="field-label">Currency</span>' + currencyToggleHtml(sub, s) + '</div>' : '') + '</div>';
    }
    html += '</div>';

    if (isPreview) {
      html += '<div class="notice warn"><b>Owner preview</b>' +
        (isPublished
          ? 'This selection is published. You are viewing the customer\u2019s page exactly as they see it.'
          : 'This is how the customer will see this selection. It has not been published yet \u2014 publishing happens from the Admin tab.') +
        ' <div class="row mt8"><button type="button" class="btn sm" data-act="sel-exit-preview">Exit preview</button><button type="button" class="btn soft sm" data-goto="admin">Back to Admin</button></div></div>';
    }

    /* pending submissions notice when the customer is looking at the sample */
    var pending = BS.listStoredSubs().filter(function (x) { return !hasPublishedProducts(x); });
    if (isSample && pending.length && !isPreview) {
      var psub = pending[0];
      var pst = effStatus(psub);
      html += '<div class="card mt12" id="pendingCard"><div class="sel-kicker" style="margin-bottom:6px"><span class="badge ' + statusBadgeClass(pst) + '">' + esc(D.STATUSES[pst] || '') + '</span></div>' +
        '<p style="margin:0 0 4px;font-weight:600">Your skin profile ' + esc(psub.ref) + ' has been received.</p>' +
        '<p class="small muted" style="margin:0 0 8px">Submitted ' + esc(BS.dateFmt(psub.createdAt)) + '. ' + esc(BS.getSettings().reviewTime) + ' We will email you at ' + esc(psub.email) + ' as soon as your personal selection is ready.</p>' +
        '<p class="small muted" style="margin:0">While you wait, the sample selection below shows how a personal selection reads.</p></div>';
    }

    if (isSample) {
      html += '<div class="sample-note">This is a sample selection for a sample skin profile, shown so you can explore how your personal selection will work. <button type="button" class="linkbtn" data-goto="quiz">Start my skin analysis</button></div>';
    }

    if (!products.length) {
      html += '<div class="adm-empty mt16">No products have been added to this selection yet. Our team is still preparing it \u2014 you will be notified as soon as it is ready.</div>';
      root.innerHTML = html;
      if (preserveScroll) { try { window.scrollTo(0, y); } catch (e) {} }
      return;
    }

    /* profile + routine */
    html += '<div class="mt16">' + profileCardHtml(sub, s) + '</div>';
    html += routineHtml(sub, s);

    /* products */
    html += '<div class="products-head"><h2>Your Recommended Products</h2>' +
      (!locked ? '<div class="row"><button type="button" class="btn soft sm" data-act="sel-select-all">Select All</button><button type="button" class="btn soft sm" data-act="sel-select-none">Deselect All</button></div>' : '<span class="badge quiet">Selection locked \u00B7 order in progress</span>') +
      '</div>';
    html += '<p class="purpose-note">\u201CEvery product is selected with a purpose. You don\u2019t have to purchase everything. Choose only what you feel is right for your routine.\u201D</p>';
    products.forEach(function (p) { html += productCardHtml(sub, s, p, cur, locked); });

    /* totals */
    html += '<div class="mt14">' + totalsHtml(sub, s, totals, cur) + '</div>';

    /* order / checkout / actions */
    if (order) {
      html += orderCardHtml(sub, s, order, cur);
    } else if (s.checkoutOpen && totals.selectedCount > 0) {
      var co = loadCheckout(sub);
      html += checkoutHtml(sub, s, totals, cur, co);
    } else {
      if (s.declinedAt) {
        html += '<div class="quiet-msg" id="declinedMsg"><h3>That is completely fine.</h3>' +
          '<p>Your selection stays saved here for as long as you need it. There is no pressure and no follow-up required \u2014 come back whenever you feel ready.</p>' +
          '<button type="button" class="btn soft" data-act="sel-reconsider">Review my selection again</button></div>';
      }
      if (totals.selectedCount > 0 && !s.declinedAt) {
        html += '<div class="sel-actions">' +
          '<button type="button" class="btn block" data-act="sel-checkout-open">Proceed to Checkout</button>' +
          '<button type="button" class="btn quiet block" data-act="sel-decline">I Don\u2019t Want to Purchase at This Time</button>' +
          '</div>';
      }
    }

    html += '<div class="footer">BESPOKE SKIN \u00B7 Shipping from South Korea \u00B7 Payment by PayPal invoice</div>';

    root.innerHTML = html;
    if (preserveScroll) { try { window.scrollTo(0, y); } catch (e) {} }
    else { try { window.scrollTo(0, 0); } catch (e) {} }
  }

  /* ------------------------------------------------------------------ actions */
  function currentSub() {
    if (!selState.ref) return null;
    return BS.getSub(selState.ref);
  }
  function rerender(keep) { renderSelection(keep !== false); }

  function placeOrder(sub) {
    var s = ensureSel(sub);
    var t = computeTotals(sub);
    if (t.selectedCount === 0) {
      selState.orderError = 'Please select at least one product before placing an order.';
      rerender();
      return;
    }
    var co = loadCheckout(sub);
    var required = [
      ['fullName', 'Full name'], ['email', 'Email address'], ['country', 'Country'],
      ['state', 'State / Province / Region'], ['city', 'City'], ['postal', 'Postal code'],
      ['street', 'Street address'], ['phone', 'Phone number']
    ];
    var missing = [];
    var fields = [];
    required.forEach(function (f) {
      if (!String(co[f[0]] || '').trim()) { missing.push(f[1]); fields.push(f[0]); }
    });
    if (String(co.email || '').trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(co.email).trim())) {
      missing.push('a valid email address'); fields.push('email');
    }
    if (!BS.getCountry(co.country)) { missing.push('a supported country'); fields.push('country'); }
    if (missing.length) {
      selState.orderError = 'Please complete: ' + missing.join(', ') + '.';
      selState.errorFields = fields;
      rerender();
      BS.scrollToEl('#checkoutCard');
      return;
    }
    var no = BS.nextOrderNo();
    var order = {
      no: no,
      createdAt: new Date().toISOString(),
      items: t.selected.map(function (p) {
        return {
          rid: p.rid, name: p.name || '', brand: p.brand || '', category: p.category || '',
          priceUsd: Number(p.priceUsd) || 0,
          qty: Math.max(1, Math.min(9, Number(s.qty[p.rid]) || 1)),
          weightG: Number(p.weightG) || 0
        };
      }),
      subtotalUsd: t.subtotal, weightG: t.weight, packagedG: t.packaged, tierIdx: t.tierIdx,
      shipEstimateUsd: t.shipEstimate,
      shipChargeUsd: t.hasOverride ? t.ship : null,
      totalUsd: t.total, currency: s.currency,
      fields: BS.clone(co),
      paypalInvoiceUrl: '', customerPaidClaimedAt: null, paidAt: null,
      carrier: 'Korea Post EMS', tracking: '', shippedAt: null, deliveredAt: null, cancelledAt: null
    };
    sub.order = order;
    if (sub.ref === D.DEMO.ref) s.order = order;
    s.checkoutOpen = false;
    s.declinedAt = null;
    if (sub.ref !== D.DEMO.ref) {
      sub.statusIndex = 5; /* Awaiting Payment */
    }
    selState.orderError = '';
    selState.errorFields = [];
    saveSel(sub);
    BS.checkoutRefreshAfterOrder && BS.checkoutRefreshAfterOrder(sub);
    renderSelection(false);
    BS.scrollToEl('#orderCard');
    BS.toast('Order request received \u2014 ' + no);
  }

  function selectionAction(act, el, e) {
    var sub = currentSub();
    if (!sub) return;
    var s = ensureSel(sub);
    var order = sub.order || null;
    var locked = !!(order && !order.cancelledAt);

    if (act === 'sel-exit-preview') {
      setPreviewRef(null);
      selState.ref = null;
      renderSelection(false);
      BS.toast('Preview closed.');
      return;
    }
    if (act === 'sel-currency') {
      var cur = el.getAttribute('data-cur');
      if (BS.currencyChoices(sub.countryKey).indexOf(cur) >= 0) {
        s.currency = cur;
        saveSel(sub);
        rerender(true);
      }
      return;
    }
    if (act === 'sel-toggle') {
      if (locked) { BS.toast('Your selection is locked while we prepare your invoice.'); return; }
      var rid = el.getAttribute('data-rid');
      s.selected[rid] = !s.selected[rid];
      if (!s.selected[rid]) s.declinedAt = s.declinedAt || null;
      saveSel(sub);
      rerender(true);
      return;
    }
    if (act === 'sel-select-all') {
      if (locked) return;
      ((sub.recommendation && sub.recommendation.products) || []).forEach(function (p) { s.selected[p.rid] = true; });
      saveSel(sub);
      rerender(true);
      return;
    }
    if (act === 'sel-select-none') {
      if (locked) return;
      ((sub.recommendation && sub.recommendation.products) || []).forEach(function (p) { s.selected[p.rid] = false; });
      saveSel(sub);
      rerender(true);
      return;
    }
    if (act === 'sel-qty') {
      if (locked) return;
      var rid2 = el.getAttribute('data-rid');
      var delta = Number(el.getAttribute('data-delta')) || 0;
      var q = Math.max(1, Math.min(9, (Number(s.qty[rid2]) || 1) + delta));
      s.qty[rid2] = q;
      saveSel(sub);
      rerender(true);
      return;
    }
    if (act === 'sel-checkout-open') {
      if (computeTotals(sub).selectedCount === 0) { BS.toast('Select at least one product first.'); return; }
      s.checkoutOpen = true;
      s.declinedAt = null;
      selState.orderError = '';
      selState.errorFields = [];
      saveSel(sub);
      renderSelection(false);
      BS.scrollToEl('#checkoutCard');
      return;
    }
    if (act === 'sel-checkout-close') {
      s.checkoutOpen = false;
      selState.orderError = '';
      selState.errorFields = [];
      saveSel(sub);
      rerender(true);
      BS.scrollToEl('#totalsCard');
      return;
    }
    if (act === 'sel-decline') {
      s.declinedAt = new Date().toISOString();
      s.checkoutOpen = false;
      saveSel(sub);
      rerender(true);
      BS.scrollToEl('#declinedMsg');
      return;
    }
    if (act === 'sel-reconsider') {
      s.declinedAt = null;
      saveSel(sub);
      rerender(true);
      return;
    }
    if (act === 'sel-place-order') { placeOrder(sub); return; }
    if (act === 'sel-copy-invoice') {
      if (order && order.paypalInvoiceUrl) {
        var row = el.closest ? el.closest('.copy-row') : null;
        BS.copyOrSelect(order.paypalInvoiceUrl, row ? row.querySelector('code') : null, {
          ok: 'Invoice link copied.',
          fail: 'Link selected \u2014 press and hold it to copy.'
        });
      }
      return;
    }
    if (act === 'sel-claim-paid') {
      if (!order) return;
      order.customerPaidClaimedAt = new Date().toISOString();
      if (sub.ref === D.DEMO.ref) { s.order = order; saveSel(sub); }
      else saveSel(sub);
      rerender(true);
      BS.toast('Thank you \u2014 we will confirm your payment with PayPal.');
      return;
    }
  }

  function selectionChange(field, t, e) {
    if (field === 'sel-ref') {
      var val = t.value;
      setPreviewRef(null);
      selState.ref = val;
      selState.orderError = '';
      selState.errorFields = [];
      renderSelection(false);
      return;
    }
    if (field === 'sel-co') {
      var sub = currentSub();
      if (!sub) return;
      var co = loadCheckout(sub);
      var key = t.getAttribute('data-co');
      if (!key) return;
      co[key] = t.value;
      saveCheckout(sub, co);
      if (key === 'country') {
        var c = BS.getCountry(t.value);
        var choices = BS.currencyChoices(t.value);
        var s = ensureSel(sub);
        if (choices.indexOf(s.currency) < 0) { s.currency = c.currency; saveSel(sub); }
        renderSelection(true);
      }
      return;
    }
  }

  function selectionInput(field, t, e) {
    if (field === 'sel-co') {
      var sub = currentSub();
      if (!sub) return;
      var co = loadCheckout(sub);
      var key = t.getAttribute('data-co');
      if (!key) return;
      co[key] = t.value;
      saveCheckout(sub, co);
    }
  }

  /* Called by Admin when a customer data deletion happens etc. */
  BS.renderSelection = renderSelection;
  BS.selectionAction = selectionAction;
  BS.selectionChange = selectionChange;
  BS.selectionInput = selectionInput;
  BS.openSelectionFor = function (ref, opts) {
    var o = opts || {};
    if (o.preview) setPreviewRef(ref);
    else setPreviewRef(null);
    selState.ref = ref;
    selState.orderError = '';
    selState.errorFields = [];
    BS.showView('selection');
    BS.scrollToEl('#checkoutCard');
  };
  BS.getSelectionState = function () { return selState; };
  BS.computeSelectionTotals = computeTotals;
  BS.loadCheckoutDraft = loadCheckout;
  BS.saveCheckoutDraft = saveCheckout;
  BS.clearSelectionPreview = function () { setPreviewRef(null); };
})();
