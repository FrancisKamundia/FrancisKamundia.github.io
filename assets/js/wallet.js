/* Bora — Bora Wallet: home, activity, cards, profile and seven money flows. */
(function () {
  "use strict";

  const ZS = window.ZS;
  const D = ZS.seed;
  const { $, $$, icon, esc, num } = ZS;

  const GLYPH = { zap: "sun" };
  const billIcon = n => GLYPH[n] || n;

  const VC = window.ZSCards || null;
  const profile = ZS.profile ? ZS.profile() : null;
  const me = {
    name: (profile && profile.name) || D.user.name,
    email: (profile && profile.email) || D.user.email,
    phone: (profile && profile.phone) || D.user.phone,
    org: (profile && profile.org) || D.org.name
  };
  me.first = me.name.split(/\s+/)[0];

  const state = {
    balance: VC ? VC.walletBalance() : D.bankAccounts[0].balance,
    hide: false,
    view: "home",
    act: "all",
    bio: true,
    alerts: true,
    pin: "",
    seq: 9152,
    vcCard: null,
    vcNew: { network: "Visa", type: "Debit", currency: "KES" },
    vcDraft: { label: "", limit: "" }
  };

  const tx = D.bankTx.map(t => Object.assign({}, t));
  const accounts = D.bankAccounts.map(a => Object.assign({}, a));
  accounts[0].balance = state.balance;

  const flow = { type: null, step: null, recipient: 0, bill: 0, net: "Safaricom", rail: "safaricom", phone: me.phone, acct: "", amount: "", note: "", receipt: null, processing: false };

  const META = {
    send: { title: "Send money", verb: "Sending" },
    request: { title: "Request money", verb: "Requesting" },
    bill: { title: "Pay a bill", verb: "Paying" },
    airtime: { title: "Buy airtime", verb: "Buying" },
    bank: { title: "Move to bank", verb: "Moving" },
    add: { title: "Add money", verb: "Adding" },
    dues: { title: "Club dues", verb: "Paying" }
  };

  const RAIL = {
    send: "Bora Wallet · instant",
    request: "Secure pay link · SMS",
    bill: "Paybill · instant",
    airtime: "Airtime · instant",
    bank: "Bank transfer · free",
    add: "M-Pesa STK · instant",
    dues: "Paybill 510600 · instant"
  };

  const FOOTNOTE = {
    send: "Arrives instantly on M-Pesa or the wallet",
    request: "They'll get a text with a secure pay link",
    bill: "Receipt lands in your activity automatically",
    airtime: "Sent to the number above in seconds",
    bank: "Free transfer · settles with the next window",
    add: "Approve the STK prompt on your phone",
    dues: "Once per quarter · cancel before 30 Nov"
  };

  const cash = (v, d) => num(v, d === undefined ? (Number.isInteger(v) ? 0 : 2) : d);

  const PUSH_TYPES = { add: true, bill: true, dues: true };
  const ALT_TYPES = { add: true, bill: true, dues: true };
  const ALT_RAILS = { card: true, paypal: true, pesapal: true, crypto: true };
  const RAIL_LABEL = {
    safaricom: "M-Pesa", airtel: "Airtel Money",
    card: "Visa / Mastercard", paypal: "PayPal", pesapal: "PesaPal", crypto: "Crypto"
  };

  function isPushRail() {
    return flow.rail === "safaricom" || flow.rail === "airtel";
  }

  function usesStk() {
    if (!ZS.stkPush) return false;
    if (flow.type === "airtime") return flow.net === "Safaricom" || flow.net === "Airtel";
    if (flow.type === "send") {
      const r = D.recipients[flow.recipient];
      return !!(r && /^M-Pesa/.test(r.tag));
    }
    return !!PUSH_TYPES[flow.type] && isPushRail();
  }

  function usesAlt() {
    return !!ALT_TYPES[flow.type] && !!ALT_RAILS[flow.rail] && !!ZS.altPay;
  }

  function providerName() {
    if (flow.type === "airtime") {
      return flow.net === "Airtel" ? "Airtel Money" : flow.net === "Safaricom" ? "M-Pesa" : flow.net;
    }
    return RAIL_LABEL[flow.rail] || "M-Pesa";
  }

  function providerKey() {
    if (flow.type === "airtime") return flow.net === "Airtel" ? "airtel" : "safaricom";
    return flow.rail === "airtel" ? "airtel" : "safaricom";
  }

  function altAction() {
    return { card: "Continue to card", paypal: "Continue to PayPal", pesapal: "Open PesaPal", crypto: "Pay with crypto" }[flow.rail] || "Continue";
  }

  function railName() {
    if (flow.type === "add") return usesStk() ? providerName() + " STK · instant" : providerName() + " · secure checkout";
    if (flow.type === "bill") return usesStk() ? "Paybill · " + providerName() : providerName() + " checkout";
    if (flow.type === "dues") return usesStk() ? "Paybill 510600 · " + providerName() : providerName() + " checkout";
    if (flow.type === "airtime") return (usesStk() ? providerName() + " STK" : flow.net) + " · instant";
    if (flow.type === "send") return usesStk() ? providerName() + " · instant" : "Bora Wallet · instant";
    return RAIL[flow.type];
  }

  /* ---------------- shared bits ---------------- */

  function appToast(title, desc, type) {
    const wrap = $("#appToasts");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = "w-toast";
    const glyph = type === "warn" ? "alert" : type === "info" ? "info" : "check";
    el.innerHTML = '<i class="w-toast-ic">' + icon(glyph, 11) + "</i><div><b>" + esc(title) + "</b>" +
      (desc ? "<span>" + esc(desc) + "</span>" : "") + "</div>";
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, 3200);
  }

  function setBalance(v) {
    state.balance = Math.round(v * 100) / 100;
    accounts[0].balance = state.balance;
    if (VC) VC.setWallet(state.balance);
  }

  function txRow(t, i) {
    const neg = t.amount < 0;
    const tone = neg ? "cat-" + (t.cat || "Transfer") : "in";
    const cls = neg ? "" : " in";
    const sign = neg ? "−" : "+";
    return '<button class="w-tx" data-txindex="' + i + '">' +
      '<span class="wt-ic ' + tone + '">' + icon(billIcon(t.icon), 15) + "</span>" +
      '<span class="wt-main"><b>' + esc(t.title) + "</b><span>" + esc(t.subtitle) + "</span></span>" +
      '<span class="wt-right"><span class="wt-amt' + cls + '">' + sign + cash(Math.abs(t.amount)) + "</span>" +
      '<span class="wt-time">' + ZS.relTime(t.min) + "</span></span></button>";
  }

  function greet(label, name, action) {
    return '<div class="w-greet">' +
      '<span class="w-avatar">' + esc(ZS.initials(me.name)) + "</span>" +
      '<div class="w-greet-txt"><span>' + esc(label) + "</span><b>" + esc(name) + "</b></div>" +
      action + "</div>";
  }

  /* ---------------- home ---------------- */

  function quickActions() {
    const qs = [
      ["send", "Send", "arrow-up-right", "em"],
      ["request", "Request", "arrow-down-left", "sand"],
      ["bill", "Pay bill", "receipt", "sky"],
      ["airtime", "Airtime", "smartphone", ""],
      ["scan", "Scan", "qr", "scan"]
    ];
    return '<div class="w-quick">' + qs.map(q =>
      '<button data-flow="' + q[0] + '"><span class="w-qi ' + q[3] + '">' + icon(q[2], 17) + "</span>" + q[1] + "</button>"
    ).join("") + "</div>";
  }

  function duesBanner() {
    return '<div class="w-due"><span class="wd-ic">' + icon("calendar", 16) + "</span>" +
      '<div class="wd-main"><b>2026 club dues · Q4</b><span>KES 5,000 due 30 Nov</span></div>' +
      '<button class="wd-btn" data-flow="dues">Pay</button></div>';
  }

  function accountsList() {
    return accounts.map((a, i) =>
      '<button class="w-acct" data-account="' + i + '">' +
        '<span class="wa-ic ' + a.kind + '">' + icon(a.kind === "mpesa" ? "smartphone" : a.kind, 15) + "</span>" +
        '<span class="wa-main"><b>' + esc(a.name) + "</b><span>" + esc(a.number) + "</span></span>" +
        '<span class="wa-val">' + cash(a.balance, a.kind === "wallet" ? 2 : 0) + "</span></button>"
    ).join("");
  }

  function productPromos() {
    const items = [
      ["gift", "Rewards", "3,480 points", "loyalty.html"],
      ["coins", "Save", "With Tradium", "savings.html"],
      ["church", "Give", "Tithe & offering", "church.html"],
      ["stamp", "Law", "Find a lawyer", "boralaw.html"]
    ];
    return '<div class="w-sec"><div class="w-sec-head"><h4>More from Bora</h4>' +
      '<a href="index.html#products">See all ' + icon("chevron-right", 10) + "</a></div>" +
      '<div class="w-promos">' + items.map(it =>
        '<a class="w-promo" href="' + it[3] + '"><span class="wp-ic ' + it[0] + '">' + icon(it[0], 14) + "</span>" +
        "<b>" + it[1] + "</b><span>" + it[2] + "</span></a>").join("") + "</div></div>";
  }

  function viewHome() {
    const recent = tx.slice(0, 4).map(txRow).join("");
    return greet("Tue 17 Nov · Nakuru", "Good morning, " + me.first,
        '<button class="w-bell" data-act="notify" aria-label="Notifications">' + icon("bell", 15) + "<i></i></button>") +
      '<div class="w-balance">' +
        '<div class="wb-top"><span class="wb-label">Available balance</span>' +
          '<button class="wb-eye" data-act="hide" aria-label="Hide balance">' + icon(state.hide ? "eye-off" : "eye", 14) + "</button></div>" +
        '<div class="wb-amt"><small>KES</small>' + (state.hide ? "•••••" : cash(state.balance, 2)) + "</div>" +
        '<div class="wb-sub"><i></i>3 rails linked · updated just now</div>' +
        '<div class="wb-actions"><button class="wb-btn light" data-flow="add">' + icon("plus", 12) + "Add money</button>" +
          '<button class="wb-btn" data-flow="send">' + icon("arrow-up-right", 12) + "Send</button></div>" +
      "</div>" +
      quickActions() + duesBanner() + productPromos() +
      '<div class="w-sec"><div class="w-sec-head"><h4>Your rails</h4>' +
        '<button data-act="rails">Manage ' + icon("chevron-right", 10) + "</button></div>" + accountsList() + "</div>" +
      '<div class="w-sec"><div class="w-sec-head"><h4>Recent activity</h4>' +
        '<button data-goto="activity">See all ' + icon("chevron-right", 10) + "</button></div>" + recent + "</div>";
  }

  /* ---------------- activity ---------------- */

  function viewActivity() {
    const inflow = tx.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const outflow = tx.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    const segs = [["all", "All"], ["in", "Money in"], ["out", "Money out"]];
    const buckets = [["Today", t => t.min < 1440], ["Yesterday", t => t.min >= 1440 && t.min < 2880], ["Earlier", t => t.min >= 2880]];
    let groups = "";
    buckets.forEach(([label, test]) => {
      const rows = tx.map((t, i) => [t, i]).filter(([t]) =>
        test(t) && (state.act === "all" || (state.act === "in" ? t.amount > 0 : t.amount < 0)));
      if (!rows.length) return;
      groups += '<div class="w-group"><h6>' + label + "</h6>" + rows.map(([t, i]) => txRow(t, i)).join("") + "</div>";
    });

    return greet("Activity", "Every shilling, receipted",
        '<button class="w-bell" data-act="export" aria-label="Export statement">' + icon("download", 15) + "</button>") +
      '<div class="w-sum2"><div class="in"><span>Money in</span><b>+' + cash(inflow) + "</b></div>" +
        '<div><span>Money out</span><b>−' + cash(outflow) + "</b></div></div>" +
      '<div class="w-seg">' + segs.map(([k, l]) =>
        '<button class="' + (state.act === k ? "on" : "") + '" data-seg="' + k + '">' + l + "</button>").join("") + "</div>" +
      (groups || '<div class="w-group"><h6>No movements</h6>' +
        '<div class="w-list-row"><span class="w-lr-main">Nothing matches this filter yet.</span></div></div>');
  }

  /* ---------------- virtual cards ---------------- */

  function vcAvailable(card) {
    if (card.type === "Credit") {
      return card.available != null ? card.available : Math.max((card.limit || 0) - (card.spent || 0), 0);
    }
    return card.balance || 0;
  }

  function vcTile(card) {
    const cls = (card.network === "Mastercard" ? " mc" : "") + (card.frozen ? " frozen" : "");
    return '<button class="w-vcard' + cls + '" data-vc="' + esc(card.id) + '">' +
      '<span class="wv-top"><span class="wv-net">' + esc(card.network === "Mastercard" ? "MASTERCARD" : "VISA") + "</span>" +
        '<span class="wv-type">' + esc(card.type) + " · " + esc(card.currency) + "</span></span>" +
      '<span class="wv-num">•••• ' + esc(card.masked) + "</span>" +
      '<span class="wv-foot"><b>' + esc(VC.money(vcAvailable(card), card.currency)) + "</b>" +
        "<span>" + esc(card.frozen ? "Frozen" : card.label) + "</span></span></button>";
  }

  function vcTxRow(t) {
    const card = VC.personalCard(t.cardId);
    const neg = t.amount < 0;
    const fee = t.fee ? " · fee " + VC.money(t.fee, "KES") : "";
    return '<div class="w-vc-row"><span class="wt-ic cat-Cards">' + icon(neg ? "credit-card" : "arrow-down-left", 15) + "</span>" +
      '<span class="wt-main"><b>' + esc(t.title) + "</b><span>" +
        esc((card ? card.network + " ••" + card.masked : "Card") + fee) + "</span></span>" +
      '<span class="wt-right"><span class="wt-amt' + (neg ? "" : " in") + '">' + (neg ? "−" : "+") +
        esc(VC.money(Math.abs(t.amount), t.currency)) + "</span>" +
      '<span class="wt-time">' + esc(VC.when(t.at)) + "</span></span></div>";
  }

  function viewCards() {
    const cards = VC ? VC.personalCards() : [];
    const vtx = VC ? VC.personalTx().slice(0, 4) : [];
    const recent = vtx.map(vcTxRow).join("") ||
      '<div class="w-list-row"><span class="w-lr-main">No virtual card spend yet.</span></div>';

    return greet("Bora Pay", "Virtual cards",
        '<button class="w-bell" data-act="mail" aria-label="Email receipts">' + icon("mail", 15) + "</button>") +
      '<div class="w-vcards">' + cards.map(vcTile).join("") +
        '<button class="w-vcard wv-new" data-vc-action="issue"><span class="wv-plus">' + icon("plus", 14) +
          '</span><span class="wv-new-txt"><b>New virtual card</b><span>Visa or Mastercard · KES, USD, EUR, GBP</span></span></button>' +
      "</div>" +
      '<div class="w-vc-note">' + icon("info", 11) +
        "<span>1.5% per transaction · 3.5% forex on foreign-currency spend. Demo cards — no real card number exists.</span></div>" +
      '<a class="w-vc-corp" href="cards.html?mode=corporate"><span class="wv-corp-ic">' + icon("briefcase", 14) + "</span>" +
        "<div><b>Bora Corporate</b><span>Fund staff wallets, issue cards, approve expenses</span></div>" +
        icon("chevron-right", 12) + "</a>" +
      '<div class="w-sec"><div class="w-sec-head"><h4>Recent card activity</h4>' +
        '<a href="cards.html">All ' + icon("chevron-right", 10) + "</a></div>" +
        '<div class="w-vc-list">' + recent + "</div></div>";
  }

  /* ---------------- profile ---------------- */

  function profileRow(glyph, label, extra) {
    return '<button class="w-list-row" ' + (extra || 'data-act="soon"') + ">" + icon(glyph, 15) +
      '<span class="w-lr-main">' + esc(label) + "</span>" + icon("chevron-right", 13, "w-lr-chev") + "</button>";
  }

  function switchRow(glyph, label, on, key) {
    return '<div class="w-list-row">' + icon(glyph, 15) +
      '<span class="w-lr-main">' + esc(label) + "</span>" +
      '<button class="w-sw ' + (on ? "on" : "") + '" data-act="toggle" data-sw="' + key + '" role="switch" aria-checked="' + on + '"></button></div>';
  }

  function viewProfile() {
    return '<div class="w-prof"><span class="w-prof-av">' + esc(ZS.initials(me.name)) + "</span>" +
        "<h3>" + esc(me.name) + "</h3><p>" + esc(me.email) + "</p>" +
        '<span class="w-badge">' + icon("shield", 10) + esc(me.org) + " · member</span></div>" +
      '<div class="w-list">' +
        profileRow("user", "Personal details") +
        profileRow("link", "Linked rails") +
        profileRow("mail", "Email receipts & alerts", 'data-act="mail"') +
        profileRow("lock", "Security & PIN") +
        profileRow("help", "Help centre") +
      "</div>" +
      '<div class="w-prof-sec"><h6>Preferences</h6><div class="w-list">' +
        switchRow("fingerprint", "Sign in with biometrics", state.bio, "bio") +
        switchRow("bell", "Payment alerts", state.alerts, "alerts") +
      "</div></div>" +
      '<button class="w-signout" data-act="signout">' + icon("log-out", 14) + "Sign out</button>" +
      '<div class="w-ver">Bora Wallet 3.2 · demo build</div>';
  }

  /* ---------------- render ---------------- */

  function render() {
    const root = $("#appView");
    if (!root) return;
    root.innerHTML = state.view === "activity" ? viewActivity()
      : state.view === "cards" ? viewCards()
      : state.view === "profile" ? viewProfile()
      : viewHome();
    ZS.hydrateIcons(root);
    $$("#tabbar .tab").forEach(t => t.classList.toggle("on", t.dataset.view === state.view));
    const app = $(".app");
    if (app) app.scrollTop = 0;
  }

  /* ---------------- sheets ---------------- */

  function openSheet(html) {
    const layer = $("#sheetLayer");
    layer.innerHTML = html;
    layer.classList.add("open");
    ZS.hydrateIcons(layer);
  }
  function closeSheet() {
    const layer = $("#sheetLayer");
    if (!layer) return;
    layer.classList.remove("open");
    layer.innerHTML = "";
  }

  function openMoveSheet() {
    const moves = [
      ["send", "Send", "arrow-up-right", "em"],
      ["request", "Request", "arrow-down-left", "sand"],
      ["scan", "Scan code", "qr", "scan"],
      ["bill", "Pay bill", "receipt", "sky"],
      ["airtime", "Airtime", "smartphone", ""],
      ["bank", "To bank", "bank", "em"],
      ["add", "Top up", "plus", "sand"]
    ];
    openSheet('<div class="w-sheet-scrim" data-close-sheet></div><div class="w-sheet">' +
      '<div class="w-sheet-grab"></div>' +
      '<div class="w-sheet-head"><div><h3>Move money</h3><p>Three rails, one balance</p></div>' +
        '<button class="w-sheet-x" data-close-sheet aria-label="Close">' + icon("x", 14) + "</button></div>" +
      '<div class="w-sheet-grid">' + moves.map(m =>
        '<button data-flow="' + m[0] + '"><span class="w-qi ' + m[3] + '">' + icon(m[2], 17) + "</span>" + m[1] + "</button>"
      ).join("") + "</div></div>");
  }

  function openAccountSheet(i) {
    const a = accounts[i];
    const glyph = a.kind === "mpesa" ? "smartphone" : a.kind;
    openSheet('<div class="w-sheet-scrim" data-close-sheet></div><div class="w-sheet">' +
      '<div class="w-sheet-grab"></div>' +
      '<div class="w-sheet-head"><div><h3>' + esc(a.name) + "</h3><p>" + esc(a.subtitle) + " · " + esc(a.number) + "</p></div>" +
        '<button class="w-sheet-x" data-close-sheet aria-label="Close">' + icon("x", 14) + "</button></div>" +
      '<div class="wf-total" style="margin:10px 2px 0"><span>Balance</span><b>KES ' + cash(a.balance, 2) + "</b></div>" +
      '<div class="w-sheet-grid">' +
        '<button data-flow="send"><span class="w-qi em">' + icon("arrow-up-right", 17) + "</span>Send</button>" +
        '<button data-flow="add"><span class="w-qi sand">' + icon("plus", 17) + "</span>Add money</button>" +
        '<button data-flow="bank"><span class="w-qi sky">' + icon(glyph, 17) + "</span>To bank</button>" +
      "</div></div>");
  }

  function openTxSheet(i) {
    const t = tx[i];
    if (!t) return;
    const neg = t.amount < 0;
    openSheet('<div class="w-sheet-scrim" data-close-sheet></div><div class="w-sheet">' +
      '<div class="w-sheet-grab"></div>' +
      '<div class="w-sheet-head"><div><h3>' + esc(t.title) + "</h3><p>" + esc(t.subtitle) + "</p></div>" +
        '<button class="w-sheet-x" data-close-sheet aria-label="Close">' + icon("x", 14) + "</button></div>" +
      '<div class="wf-total" style="margin:12px 2px 4px"><span>' + (neg ? "Paid" : "Received") + "</span>" +
        "<b>" + (neg ? "−" : "+") + "KES " + cash(Math.abs(t.amount)) + "</b></div>" +
      '<div class="wf-summary" style="margin-top:10px">' +
        '<div class="wf-srow"><span>Channel</span><b>' + esc(t.channel) + "</b></div>" +
        '<div class="wf-srow"><span>Category</span><b>' + esc(t.cat) + "</b></div>" +
        '<div class="wf-srow"><span>When</span><b>' + ZS.relTime(t.min) + "</b></div>" +
      "</div>" +
      '<button class="w-btn-ghost" style="margin-top:12px" data-act="soon" data-msg="A dispute note has been opened for this payment.">' +
        "Raise a query</button></div>");
  }

  function openRailsSheet() {
    openSheet('<div class="w-sheet-scrim" data-close-sheet></div><div class="w-sheet">' +
      '<div class="w-sheet-grab"></div>' +
      '<div class="w-sheet-head"><div><h3>Linked rails</h3><p>Funds settle into the Bora Wallet</p></div>' +
        '<button class="w-sheet-x" data-close-sheet aria-label="Close">' + icon("x", 14) + "</button></div>" +
      '<div class="w-acct-list" style="margin-top:12px">' + accountsList() + "</div></div>");
  }

  /* ---------------- virtual card sheets ---------------- */

  function sheetHead(title, sub) {
    return '<div class="w-sheet-head"><div><h3>' + esc(title) + "</h3><p>" + esc(sub) + "</p></div>" +
      '<button class="w-sheet-x" data-close-sheet aria-label="Close">' + icon("x", 14) + "</button></div>";
  }

  function quoteHTML(q, currency) {
    return '<div class="w-vc-qrow"><span>Card receives</span><b>' + esc(VC.money(q.amount, currency)) + "</b></div>" +
      '<div class="w-vc-qrow"><span>Wallet debit</span><b>KES ' + ZS.num(q.kes, 2) + "</b></div>" +
      '<div class="w-vc-qrow"><span>Transaction fee · 1.5%</span><b>KES ' + ZS.num(q.fee, 2) + "</b></div>" +
      (q.fx ? '<div class="w-vc-qrow"><span>Forex markup · 3.5%</span><b>KES ' + ZS.num(q.fx, 2) + "</b></div>" : "") +
      '<div class="w-vc-qrow total"><span>Total from wallet</span><b>KES ' + ZS.num(q.total, 2) + "</b></div>";
  }

  function openVirtualSheet(cardId) {
    const card = VC && VC.personalCard(cardId);
    if (!card) return;
    state.vcCard = cardId;
    const credit = card.type === "Credit";
    const q = credit ? VC.duesQuote(card) : VC.quote(0, card.currency);
    const body = credit
      ? '<div class="w-vc-dues"><span class="wv-dues-ic">' + icon("calendar", 14) + "</span>" +
          "<div><b>Q4 2026 club dues</b><span>KES 5,000 · Kijani Cooperative</span></div></div>" +
        '<div class="w-vc-quote" id="vcQuote">' + quoteHTML(q, card.currency) + "</div>"
      : '<div class="wf-label">Fund with ' + esc(card.currency) + "</div>" +
        '<div class="wf-amount"><span>' + esc(card.currency) + '</span><input id="vcAmount" inputmode="decimal" autocomplete="off" placeholder="0"></div>' +
        '<div class="w-vc-quote" id="vcQuote">' + quoteHTML(q, card.currency) + "</div>";

    openSheet('<div class="w-sheet-scrim" data-close-sheet></div><div class="w-sheet">' +
      '<div class="w-sheet-grab"></div>' +
      sheetHead(card.network + " · " + card.type, card.currency + " ••" + card.masked + " · expires " + card.expiry) +
      body +
      (credit
        ? '<button class="w-btn-primary" data-vc-action="dues">Pay dues from wallet</button>'
        : '<button class="w-btn-primary" data-vc-action="fund">Fund card from wallet</button>') +
      '<button class="w-btn-ghost" data-vc-action="freeze">' + (card.frozen ? "Unfreeze card" : "Freeze card") + "</button>" +
      '<div class="wf-note">' + icon("mail", 11) + "Receipt emailed to " + esc(me.email) + "</div></div>");
  }

  function updateVcQuote() {
    const card = state.vcCard ? VC.personalCard(state.vcCard) : null;
    const input = $("#vcAmount");
    const box = $("#vcQuote");
    if (!card || !input || !box) return;
    const amount = Number(String(input.value).replace(/[^\d.]/g, ""));
    box.innerHTML = quoteHTML(VC.quote(amount || 0, card.currency), card.currency);
  }

  function fundVirtualCard() {
    const card = state.vcCard ? VC.personalCard(state.vcCard) : null;
    const input = $("#vcAmount");
    if (!card || !input) return;
    const amount = Number(String(input.value).replace(/[^\d.]/g, ""));
    if (!(amount > 0)) { appToast("Enter an amount", "Type how much to move onto the card.", "warn"); return; }
    const q = VC.quote(amount, card.currency);
    if (q.total > state.balance) {
      appToast("Not enough in the wallet", "You need KES " + ZS.num(q.total, 2) + " including fees.", "warn");
      return;
    }
    const res = VC.fundDebit(card.id, amount, { debitWallet: false });
    if (!res.ok) { appToast("Card not funded", res.error, "warn"); return; }
    setBalance(state.balance - res.quote.total);
    closeSheet();
    render();
    appToast("Card funded", VC.money(res.quote.amount, card.currency) + " · wallet −KES " + ZS.num(res.quote.total, 2));
  }

  function payDuesVirtual() {
    const card = state.vcCard ? VC.personalCard(state.vcCard) : null;
    if (!card) return;
    const q = VC.duesQuote(card);
    if (q.total > state.balance) {
      appToast("Not enough in the wallet", "Dues plus fees come to KES " + ZS.num(q.total, 2) + ".", "warn");
      return;
    }
    const res = VC.payDues(card.id, { debitWallet: false });
    if (!res.ok) { appToast("Dues not paid", res.error, "warn"); return; }
    setBalance(state.balance - res.quote.total);
    closeSheet();
    render();
    appToast("Dues paid", "KES 5,000 on " + card.network + " ••" + card.masked + " · wallet −KES " + ZS.num(res.quote.total, 2));
  }

  function freezeVirtualCard() {
    const card = state.vcCard ? VC.personalCard(state.vcCard) : null;
    if (!card) return;
    const res = VC.togglePersonalFreeze(card.id);
    if (!res.ok) { appToast("Card unchanged", res.error, "warn"); return; }
    closeSheet();
    render();
    appToast(res.card.frozen ? "Card frozen" : "Card unfrozen",
      res.card.frozen ? "New spend is blocked until you unfreeze it." : "The card can spend again.");
  }

  function openIssueVirtualSheet() {
    const n = state.vcNew;
    const pick = (key, val, on) => '<button class="w-vc-pick' + (on ? " on" : "") + '" data-vc-pick="' + key +
      '" data-vc-val="' + val + '">' + val + "</button>";
    openSheet('<div class="w-sheet-scrim" data-close-sheet></div><div class="w-sheet">' +
      '<div class="w-sheet-grab"></div>' + sheetHead("New virtual card", "Issued instantly · demo only") +
      '<div class="wf-label">Network</div><div class="wf-nets">' +
        pick("network", "Visa", n.network === "Visa") + pick("network", "Mastercard", n.network === "Mastercard") + "</div>" +
      '<div class="wf-label">Type</div><div class="wf-nets">' +
        pick("type", "Debit", n.type === "Debit") + pick("type", "Credit", n.type === "Credit") + "</div>" +
      '<div class="wf-label">Currency</div><div class="wf-nets wf-nets-4">' +
        ["KES", "USD", "EUR", "GBP"].map(c => pick("currency", c, n.currency === c)).join("") + "</div>" +
      '<div class="wf-label">Label</div><div class="wf-field">' + icon("credit-card", 14) +
        '<input id="vcLabel" maxlength="22" placeholder="e.g. Travel" value="' + esc(state.vcDraft.label) + '"></div>' +
      '<div class="wf-label">Spending limit</div><div class="wf-field">' + icon("chart", 14) +
        '<input id="vcLimit" inputmode="decimal" placeholder="' + (n.type === "Credit" ? "100000" : "50000") +
        '" value="' + esc(state.vcDraft.limit) + '"></div>' +
      '<button class="w-btn-primary" data-vc-action="issue-submit">Issue card</button>' +
      '<div class="wf-note">' + icon("shield", 11) + "Visa & Mastercard demo cards · emailed to " + esc(me.email) + "</div></div>");
  }

  function submitVirtualCard() {
    const labelEl = $("#vcLabel");
    const limitEl = $("#vcLimit");
    state.vcDraft = { label: labelEl ? labelEl.value : "", limit: limitEl ? limitEl.value : "" };
    const n = state.vcNew;
    const res = VC.issuePersonal({
      network: n.network, type: n.type, currency: n.currency,
      label: state.vcDraft.label.trim() || (n.type + " card"),
      limit: Number(state.vcDraft.limit) || 0
    });
    if (!res.ok) { appToast("Card not issued", res.error, "warn"); return; }
    state.vcDraft = { label: "", limit: "" };
    closeSheet();
    render();
    appToast("Virtual card issued",
      res.card.network + " " + res.card.type.toLowerCase() + " · " + res.card.currency + " ••" + res.card.masked);
  }

  function openMailSheet() {
    const list = ZS.mailbox ? ZS.mailbox() : [];
    const rows = list.slice(0, 12).map(m =>
      '<div class="w-mail-row"><span class="w-mail-dot"></span><div><b>' + esc(m.subject) + "</b>" +
      "<span>" + esc(m.to) + " · " + esc(VC ? VC.when(m.at) : "") + "</span>" +
      "<p>" + esc(m.detail) + "</p></div></div>").join("") ||
      '<div class="w-list-row"><span class="w-lr-main">No emails yet. Pay, fund a card or file a claim and the receipt lands here.</span></div>';
    openSheet('<div class="w-sheet-scrim" data-close-sheet></div><div class="w-sheet">' +
      '<div class="w-sheet-grab"></div>' + sheetHead("Email receipts", "Sent to the address you signed up with") +
      '<div class="w-mail-list">' + rows + "</div>" +
      (list.length ? '<button class="w-btn-ghost" data-mail-clear style="margin-top:10px">Clear outbox</button>' : "") +
      "</div>");
  }

  /* ---------------- QR scanning ---------------- */

  function digitsOf(v) { return String(v == null ? "" : v).replace(/\D/g, ""); }

  function openScan() {
    closeSheet();
    if (!ZS.scanQR) {
      appToast("Scanner unavailable", "Reload the wallet to load the QR scanner.", "warn");
      return;
    }
    ZS.scanQR({ title: "Scan to pay", onResult: handleScan });
  }

  function handleScan(raw) {
    const p = ZS.parseScan(raw);
    let i;

    if (p.kind === "send" || p.kind === "request") {
      i = -1;
      if (p.phone) {
        const tail = digitsOf(p.phone).slice(-9);
        i = D.recipients.findIndex(r => tail && digitsOf(r.phone).slice(-9) === tail);
      }
      if (i < 0 && p.name) {
        const name = p.name.toLowerCase();
        i = D.recipients.findIndex(r => r.name.toLowerCase().indexOf(name) >= 0);
      }
      if (i < 0) {
        appToast("Number not saved", "That code points at " + (p.phone || "an unknown payee") + ", which isn't in your recipients.", "warn");
        return;
      }
      startFlow(p.kind);
      flow.recipient = i;
      if (p.amount) flow.amount = String(p.amount);
      if (p.note) flow.note = p.note;
      renderFlow();
      appToast(p.kind === "request" ? "Request ready" : "Recipient found",
        D.recipients[i].name + (p.amount ? " · KES " + ZS.num(p.amount) : ""), "success");
      return;
    }

    if (p.kind === "bill") {
      i = -1;
      const paybill = digitsOf(p.paybill);
      if (paybill) i = D.bills.findIndex(b => digitsOf(b.tag).indexOf(paybill) >= 0);
      if (i < 0) {
        appToast("Biller not found", "No saved biller matches paybill " + (p.paybill || "—") + ".", "warn");
        return;
      }
      startFlow("bill");
      flow.bill = i;
      if (p.account) flow.acct = p.account;
      if (p.amount) flow.amount = String(p.amount);
      renderFlow();
      appToast("Bill found", D.bills[i].name + (p.account ? " · " + p.account : ""), "success");
      return;
    }

    if (p.kind === "pay") {
      if (!p.link) { appToast("Paylink missing", "That code didn't carry a paylink reference.", "warn"); return; }
      appToast("Opening paylink", "Hosted checkout · " + p.link, "info");
      setTimeout(function () { location.href = "pay.html?link=" + encodeURIComponent(p.link); }, 200);
      return;
    }

    if (p.kind === "rewards") {
      appToast("Rewards pass", "Pass " + (p.id || "—") + " belongs to Kijani Mall. Open Rewards to redeem it.", "info");
      return;
    }

    if (p.kind === "url") {
      try {
        const u = new URL(p.url, location.href);
        if (u.origin === location.origin) { location.href = u.pathname + u.search; return; }
      } catch (e) {}
      appToast("External link", "This demo doesn't follow links off the Bora site.", "warn");
      return;
    }

    if (p.kind === "wallet") {
      closeFlow();
      state.view = "home";
      render();
      appToast("Wallet code", "That code opens your Bora Wallet.", "info");
      return;
    }

    appToast("Code not recognised", "Nothing in that code matches a recipient, biller or paylink.", "warn");
  }

  function consumeScanHash() {
    if (location.hash !== "#scan") return false;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    return true;
  }

  /* ---------------- flow: shared data ---------------- */

  function flowAmount() {
    if (flow.type === "dues") return 5000;
    const n = Number(String(flow.amount).replace(/[^\d.]/g, ""));
    return Math.round((n || 0) * 100) / 100;
  }

  function targetLabel() {
    switch (flow.type) {
      case "send":
      case "request": return flow.recipient != null ? D.recipients[flow.recipient].name : "Recipient";
      case "bill": return flow.bill != null ? D.bills[flow.bill].name : "Biller";
      case "airtime": return flow.net + " · " + flow.phone;
      case "bank": return "Stanbic Bank • 4471";
      case "add": return "Bora Wallet •••• 0612";
      case "dues": return "Kijani Cooperative";
      default: return "";
    }
  }

  function syncFields() {
    const a = $("#wfAmount"); if (a) flow.amount = a.value;
    const n = $("#wfNote"); if (n) flow.note = n.value;
    const ac = $("#wfAcct"); if (ac) flow.acct = ac.value;
    const ph = $("#wfPhone"); if (ph) flow.phone = ph.value;
  }

  function validate() {
    const t = flow.type;
    if ((t === "send" || t === "request") && flow.recipient == null) return "Choose a recipient first";
    if (t === "bill") {
      if (flow.bill == null) return "Choose a biller first";
      if (flow.acct.trim().length < 3) return "Add the account or meter number";
    }
    if (t === "airtime" && (flow.phone.match(/\d/g) || []).length < 9) return "Enter a valid phone number";
    const amt = flowAmount();
    if (amt <= 0) return "Enter an amount above zero";
    if (t !== "request" && amt > state.balance) return "That is more than your wallet balance";
    return null;
  }

  function stepLabel() {
    const total = usesStk() ? 2 : 3;
    if (flow.step === "form") return "Step 1 of " + total + " · Details";
    if (flow.step === "review") return "Step 2 of " + total + " · Review";
    if (flow.step === "pin") return "Step 3 of 3 · PIN";
    return "Saved to your activity";
  }

  function flowHead() {
    const done = flow.step === "success";
    return '<div class="wf-head">' +
      '<button class="wf-back" data-flow-' + (done ? "close" : "back") + ' aria-label="' + (done ? "Close" : "Back") + '">' +
        icon(done ? "x" : "arrow-left", 15) + "</button>" +
      '<div class="wf-head-txt"><h2>' + esc(META[flow.type].title) + "</h2><p>" + stepLabel() + "</p></div>" +
      '<span class="wf-org">' + esc(done ? "9:41" : D.org.short) + "</span></div>";
  }

  /* ---------------- flow: forms ---------------- */

  function amountBlock() {
    return '<div class="wf-label">Amount</div>' +
      '<div class="wf-amount"><span>KES</span><input id="wfAmount" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(flow.amount) + '"></div>';
  }

  function noteBlock() {
    return '<div class="wf-label">Note (optional)</div>' +
      '<div class="wf-field">' + icon("message", 14) +
      '<input id="wfNote" maxlength="60" placeholder="What is this for?" value="' + esc(flow.note) + '"></div>';
  }

  function recipientBlock(verb) {
    return '<div class="wf-label">' + verb + '</div><div class="wf-recip-list">' +
      D.recipients.map((r, i) =>
        '<button class="wf-recip' + (flow.recipient === i ? " on" : "") + '" data-recip="' + i + '">' +
          '<span class="w-avatar">' + esc(ZS.initials(r.name)) + "</span>" +
          "<span><b>" + esc(r.name) + "</b><span>" + esc(r.tag) + "</span></span>" +
          '<span class="wf-check">' + icon("check", 10) + "</span></button>"
      ).join("") + "</div>";
  }

  function billBlock() {
    return '<div class="wf-label">Biller</div><div class="wf-bills">' +
      D.bills.map((b, i) =>
        '<button class="wf-bill' + (flow.bill === i ? " on" : "") + '" data-bill="' + i + '">' +
          icon(billIcon(b.icon), 16) + "<b>" + esc(b.name) + "</b><span>" + esc(b.tag) + "</span></button>"
      ).join("") + "</div>";
  }

  function networkBlock() {
    return '<div class="wf-label">Network</div><div class="wf-nets">' +
      ["Safaricom", "Airtel", "Telkom"].map(n =>
        '<button class="wf-net' + (flow.net === n ? " on" : "") + '" data-net="' + n + '">' + n + "</button>"
      ).join("") + "</div>";
  }

  function railBlock(label) {
    const rails = [
      ["safaricom", "M-Pesa"], ["airtel", "Airtel"],
      ["card", "Card"], ["paypal", "PayPal"],
      ["pesapal", "PesaPal"], ["crypto", "Crypto"]
    ];
    return '<div class="wf-label">' + label + '</div><div class="wf-nets wf-nets-6">' +
      rails.map(([k, l]) =>
        '<button class="wf-net' + (flow.rail === k ? " on" : "") + '" data-rail="' + k + '" aria-label="' + RAIL_LABEL[k] + '">' + l + "</button>"
      ).join("") + "</div>";
  }

  const KIND_ICON = { mpesa: "smartphone", wallet: "wallet", bank: "bank", card: "credit-card", paypal: "globe", pesapal: "layers", crypto: "coins" };

  function transferBlock(fromKind, fromName, fromSub, toKind, toName, toSub) {
    return '<div class="wf-label">Where it goes</div><div class="wf-transfer">' +
      '<div class="w-acct"><span class="wa-ic ' + fromKind + '">' + icon(KIND_ICON[fromKind] || fromKind, 15) + "</span>" +
        '<span class="wa-main"><b>' + fromName + "</b><span>" + fromSub + "</span></span>" +
        '<span class="wa-val">' + (fromKind === "wallet" ? "KES " + cash(state.balance, 2) : "Linked") + "</span></div>" +
      '<div class="wf-arrow"><span>' + icon("arrow-down", 13) + "</span></div>" +
      '<div class="w-acct"><span class="wa-ic ' + toKind + '">' + icon(KIND_ICON[toKind] || toKind, 15) + "</span>" +
        '<span class="wa-main"><b>' + toName + "</b><span>" + toSub + "</span></span>" +
        '<span class="wa-val">' + (toKind === "wallet" ? "KES " + cash(state.balance, 2) : "Settlement") + "</span></div></div>";
  }

  function addFromBlock() {
    const map = {
      safaricom: { kind: "mpesa", name: "M-Pesa", sub: me.phone },
      airtel: { kind: "mpesa", name: "Airtel Money", sub: me.phone },
      card: { kind: "card", name: "Visa / Mastercard", sub: "3-D Secure checkout" },
      paypal: { kind: "paypal", name: "PayPal", sub: "PayPal balance" },
      pesapal: { kind: "pesapal", name: "PesaPal", sub: "Cards & mobile money" },
      crypto: { kind: "crypto", name: "Crypto", sub: "USDT / BTC" }
    };
    const f = map[flow.rail] || map.safaricom;
    return transferBlock(f.kind, f.name, f.sub, "wallet", "Bora Wallet", "•••• 0612");
  }

  function formBody() {
    const t = flow.type;
    let body = "";
    if (t === "send") body = recipientBlock("To") + amountBlock() + noteBlock();
    else if (t === "request") body = recipientBlock("From") + amountBlock() + noteBlock();
    else if (t === "bill") body = billBlock() + railBlock("Pay from") +
      '<div class="wf-label">Account number</div><div class="wf-field">' + icon("receipt", 14) +
      '<input id="wfAcct" autocomplete="off" placeholder="e.g. 6612-08" value="' + esc(flow.acct) + '"></div>' +
      amountBlock();
    else if (t === "airtime") body = networkBlock() +
      '<div class="wf-label">Phone number</div><div class="wf-field">' + icon("smartphone", 14) +
      '<input id="wfPhone" inputmode="tel" value="' + esc(flow.phone) + '"></div>' + amountBlock();
    else if (t === "bank") body = transferBlock("wallet", "Bora Wallet", "•••• 0612", "bank", "Stanbic Bank", "•••• 4471") + amountBlock();
    else if (t === "add") body = railBlock("Top up from") + addFromBlock() + amountBlock();
    else if (t === "dues") body = '<div class="wf-label">Quarterly dues</div><div class="wf-club">' +
      '<div class="club-top"><span class="club-logo">KC</span><div><b>Kijani Cooperative</b><span>Paybill 510600 · member dues</span></div></div>' +
      '<div class="club-amt">KES 5,000.00</div>' +
      '<div class="club-meta"><span>Q4 2026</span><span>Due 30 Nov</span></div></div>' +
      railBlock("Pay from");

    return '<div class="wf-body">' + body + "</div>" +
      '<div class="wf-foot"><button class="w-btn-primary" data-flow-next>Continue</button>' +
      '<div class="wf-note">' + icon("shield", 11) + esc(formFootnote(t)) + "</div></div>";
  }

  function formFootnote(t) {
    if (usesAlt() && ALT_TYPES[t]) return "You'll finish in the secure " + providerName() + " window.";
    if (usesStk() && (t === "add" || t === "bill" || t === "dues")) return "An " + providerName() + " STK prompt will land on " + me.phone + ".";
    return FOOTNOTE[t];
  }

  /* ---------------- flow: review ---------------- */

  function reviewRows() {
    const t = flow.type;
    const rows = [];
    if (t === "send" || t === "request") {
      const r = D.recipients[flow.recipient];
      rows.push([t === "send" ? "To" : "From", esc(r.name) + "<small>" + esc(r.tag) + "</small>"]);
    }
    if (t === "bill") rows.push(["Biller", esc(D.bills[flow.bill].name) + "<small>" + esc(D.bills[flow.bill].tag) + "</small>"], ["Account", esc(flow.acct)]);
    if (t === "airtime") rows.push(["Network", esc(flow.net)], ["Phone", esc(flow.phone)]);
    if (t === "bank") rows.push(["From", "Bora Wallet<small>•••• 0612</small>"], ["To", "Stanbic Bank<small>•••• 4471</small>"]);
    if (t === "add") {
      const sub = usesStk() ? me.phone : flow.rail === "crypto" ? "USDT / BTC" : flow.rail === "pesapal" ? "Hosted gateway" : "Secure checkout";
      rows.push(["From", providerName() + "<small>" + esc(sub) + "</small>"], ["To", "Bora Wallet<small>•••• 0612</small>"]);
    }
    if (t === "dues") rows.push(["Member", esc(me.name)], ["Period", "Q4 2026"], ["Paybill", "510600"]);
    rows.push(["Rail", esc(railName())], ["Fee", "Free"]);
    if (flow.note.trim()) rows.push(["Note", esc(flow.note)]);
    return rows;
  }

  function reviewBody() {
    const amt = flowAmount();
    return '<div class="wf-body"><div class="wf-label">' +
      (flow.type === "request" ? "Request summary" : "Payment summary") + '</div><div class="wf-summary">' +
      reviewRows().map(([k, v]) => '<div class="wf-srow"><span>' + k + "</span><b>" + v + "</b></div>").join("") +
      '</div><div class="wf-total"><span>Total</span><b>KES ' + cash(amt) + "</b></div></div>" +
      '<div class="wf-foot"><button class="w-btn-primary" data-flow-next>' +
        (usesStk() ? "Send STK push" : usesAlt() ? altAction() : "Confirm with PIN") + "</button>" +
      '<button class="w-btn-ghost" data-flow-edit>Edit details</button>' +
      '<div class="wf-note">' + icon("lock", 11) +
        (usesStk()
          ? (providerName() === "Airtel Money" ? "An " : "A ") + providerName() + " prompt lands on " + me.phone
          : usesAlt() ? "You'll confirm in the secure " + providerName() + " window."
          : "Protected by your 4-digit PIN") +
      "</div></div>";
  }

  /* ---------------- flow: pin ---------------- */

  function pinLine() {
    const amt = "KES " + cash(flowAmount());
    const t = flow.type;
    if (t === "request") return "Requesting " + amt + " from " + targetLabel();
    if (t === "airtime") return META[t].verb + " " + amt + " airtime for " + flow.net;
    if (t === "add") return "Adding " + amt + " from " + providerName();
    if (t === "bank") return "Moving " + amt + " to Stanbic • 4471";
    return META[t].verb + " " + amt + " to " + targetLabel();
  }

  function pinBody() {
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => '<button class="wf-key" data-key="' + n + '">' + n + "</button>").join("") +
      '<button class="wf-key alt" data-key="bio" aria-label="Use biometrics">' + icon("fingerprint", 16) + "</button>" +
      '<button class="wf-key" data-key="0">0</button>' +
      '<button class="wf-key alt" data-key="del" aria-label="Delete">' + icon("x", 13) + "</button>";
    return '<div class="wf-pin"><div class="wf-lock">' + icon("lock", 19) + "</div>" +
      "<h3>Enter your PIN</h3><p>" + esc(pinLine()) + "</p>" +
      '<div class="wf-dots" id="wfDots">' + [0, 1, 2, 3].map(() => "<i></i>").join("") + "</div>" +
      '<div class="wf-keypad">' + keys + "</div>" +
      '<div class="wf-pin-hint">Demo · any four digits, or use the fingerprint</div>' +
      '<button class="wf-cancel" data-flow-edit>Cancel</button></div>';
  }

  function paintDots() {
    $$("#wfDots i").forEach((d, i) => d.classList.toggle("on", i < state.pin.length));
  }

  /* ---------------- flow: success ---------------- */

  function successBody() {
    const r = flow.receipt;
    const t = flow.type;
    const titles = { send: "Sent", request: "Request sent", bill: "Bill paid", airtime: "Airtime delivered", bank: "On its way", add: "Money added", dues: "Dues paid" };
    const subs = {
      send: "to " + targetLabel(),
      request: "to " + targetLabel() + " · they'll get a text",
      bill: targetLabel(),
      airtime: flow.net + " · " + flow.phone,
      bank: "Stanbic Bank • 4471",
      add: "Bora Wallet •••• 0612",
      dues: "Kijani Cooperative · Q4 2026"
    };
    const rows = [
      ["Reference", esc(r.ref)],
      ["To", esc(targetLabel())],
      ["Rail", esc(railName())]
    ];
    if (r.providerReceipt) {
      if (r.provider) rows.push(["Provider", esc(r.provider)]);
      rows.push(["Provider receipt", esc(r.providerReceipt)]);
      if (r.ref2) rows.push([r.ref2Label || "Reference", esc(r.ref2)]);
    }
    rows.push(["Date", esc(r.date)], ["Fee", "Free"]);
    return '<div class="wf-success"><div class="wf-success-check">' + icon("check", 26) + "</div>" +
      "<h3>" + esc(titles[t]) + "</h3><p>" + esc(subs[t]) + "</p>" +
      '<div class="wf-success-amt">KES ' + cash(r.amount) + "</div>" +
      '<div class="wf-receipt">' + rows.map(([k, v]) =>
        '<div class="wf-rrow"><span>' + k + "</span><b>" + v + "</b></div>").join("") + "</div></div>" +
      '<div class="wf-foot"><button class="w-btn-primary" data-flow-close>Done</button>' +
      '<button class="w-btn-ghost" data-goto="activity">View activity</button>' +
      '<div class="wf-note">' + icon("check-circle", 11) + "Receipt saved to your activity</div></div>";
  }

  /* ---------------- flow: lifecycle ---------------- */

  function renderFlow() {
    const layer = $("#flowLayer");
    layer.innerHTML = flowHead() +
      (flow.step === "form" ? formBody()
        : flow.step === "review" ? reviewBody()
        : flow.step === "pin" ? pinBody()
        : successBody());
    layer.classList.add("open");
    ZS.hydrateIcons(layer);
  }

  function startFlow(type) {
    Object.assign(flow, {
      type, step: "form",
      recipient: type === "send" || type === "request" ? 0 : null,
      bill: type === "bill" ? 0 : null,
      net: "Safaricom",
      rail: "safaricom",
      processing: false,
      phone: me.phone,
      acct: "",
      amount: type === "dues" ? "5000" : "",
      note: "",
      receipt: null
    });
    flow.processing = false;
    state.pin = "";
    closeSheet();
    renderFlow();
  }

  function closeFlow() {
    const layer = $("#flowLayer");
    layer.classList.remove("open");
    layer.innerHTML = "";
    flow.step = null;
    flow.type = null;
    state.pin = "";
    render();
  }

  function nextStep() {
    if (flow.step === "form") {
      syncFields();
      const err = validate();
      if (err) { appToast("Check the details", err, "warn"); return; }
      flow.step = "review";
      renderFlow();
    } else if (flow.step === "review") {
      if (usesStk()) { startStk(); return; }
      if (usesAlt()) { startAlt(); return; }
      flow.step = "pin";
      state.pin = "";
      renderFlow();
    }
  }

  function stkAccount() {
    switch (flow.type) {
      case "add": return "BORAWALLET";
      case "bill": return D.bills[flow.bill].name.toUpperCase().replace(/\s+/g, "").slice(0, 16);
      case "dues": return "KIJANICOOP";
      case "airtime": return flow.phone.replace(/\D/g, "").slice(-9);
      case "send": return D.recipients[flow.recipient].name.toUpperCase().replace(/\s+/g, "").slice(0, 16);
      default: return "BORA";
    }
  }

  function stkDescription() {
    switch (flow.type) {
      case "add": return "Wallet top-up";
      case "bill": return D.bills[flow.bill].name;
      case "dues": return "Club dues · Q4 2026";
      case "airtime": return "Airtime · " + flow.net;
      case "send": return "To " + D.recipients[flow.recipient].name;
      default: return "Bora Wallet";
    }
  }

  function startStk() {
    if (flow.processing) return;
    flow.processing = true;
    ZS.stkPush({
      provider: providerKey(),
      phone: me.phone,
      amount: flowAmount(),
      accountRef: stkAccount(),
      description: stkDescription()
    }).then(res => {
      flow.processing = false;
      if (!res || !res.ok) {
        if (res && res.cancelled) appToast("Payment not sent", "The push was closed before approval — nothing was charged.", "warn");
        else appToast("Payment failed", (res && res.resultDesc) || "The STK request did not complete.", "warn");
        return;
      }
      complete(res);
    });
  }

  function startAlt() {
    if (flow.processing) return;
    flow.processing = true;
    ZS.altPay({
      method: flow.rail,
      amount: flowAmount(),
      description: stkDescription(),
      accountRef: stkAccount(),
      merchant: flow.type === "add" ? "Bora Wallet" : targetLabel(),
      name: me.name,
      email: me.email,
      phone: me.phone
    }).then(res => {
      flow.processing = false;
      if (!res || !res.ok) {
        if (res && res.cancelled) appToast("Payment not sent", "The checkout was closed before you paid — nothing was charged.", "warn");
        else appToast("Payment failed", (res && res.reason) || "The payment did not complete.", "warn");
        return;
      }
      complete(res);
    });
  }

  function complete(res) {
    if (!res && (flow.step !== "pin" || state.pin.length !== 4)) return;
    if (res && !res.ok) return;
    const amt = flowAmount();
    const ref = "ZR-" + state.seq;
    state.seq += 1;
    const meta = ZS.payMeta ? ZS.payMeta(res) : {};

    if (flow.type !== "request") {
      const signed = flow.type === "add" ? amt : -amt;
      setBalance(state.balance + signed);
      tx.unshift({
        title: movementTitle(), subtitle: movementSub(ref, res), amount: signed,
        channel: movementChannel(), min: 0, icon: movementIcon(), cat: movementCat()
      });
      // Persist to the ledger API when one is connected; the demo is unchanged
      // when it is not (ZSApi.record resolves offline without side effects).
      if (window.ZSApi) {
        ZSApi.record({
          amountMinor: amt * 100,
          rail: flow.rail,
          direction: flow.type === "add" ? "in" : "out",
          description: stkDescription(),
          payerPhone: me.phone
        });
      }
    }

    flow.receipt = {
      ref: ref,
      amount: amt,
      date: ZS.dateTime(new Date()),
      provider: meta.provider || "",
      providerReceipt: meta.receipt || "",
      ref2: meta.ref2 || "",
      ref2Label: meta.ref2Label || ""
    };
    if (ZS.notify) {
      const subject = (flow.type === "request" ? "Request sent · " : "Payment · ") + "KES " + cash(amt, 2);
      ZS.notify(me.email, subject,
        movementTitle() + " · " + railName() +
        (flow.receipt.providerReceipt ? " · " + flow.receipt.providerReceipt : " · " + ref) +
        ". Fee Free. Receipt saved to your Bora activity.", "wallet");
    }
    flow.step = "success";
    state.pin = "";
    renderFlow();
    appToast(flow.type === "request" ? "Request on its way" : "Payment complete",
      (flow.receipt.providerReceipt || ref) + " · saved to your activity");
  }

  function movementTitle() {
    switch (flow.type) {
      case "send": return "Sent to " + D.recipients[flow.recipient].name;
      case "bill": return D.bills[flow.bill].name;
      case "airtime": return "Airtime · " + flow.net;
      case "bank": return "Bora Wallet → Stanbic";
      case "add": return providerName() + " top-up";
      case "dues": return "Dues — Q4 2026";
      default: return "Payment";
    }
  }
  function movementSub(ref, res) {
    const receipt = res && res.receipt ? " · " + res.receipt : "";
    switch (flow.type) {
      case "send": return (usesStk() ? providerName() : "Bora Wallet") + " · Ref " + ref + receipt;
      case "bill": return D.bills[flow.bill].tag + " · " + flow.acct + receipt;
      case "airtime": return flow.net + " · " + flow.phone + receipt;
      case "bank": return "Instant transfer · Ref " + ref;
      case "add": return providerName() + " · Ref " + ref + receipt;
      case "dues": return "Kijani Cooperative · 510600" + receipt;
      default: return ref;
    }
  }
  function movementChannel() {
    if (flow.type === "add") return providerName();
    if (flow.type === "airtime") return providerName();
    if ((flow.type === "bill" || flow.type === "dues") && usesAlt()) return providerName();
    if (flow.type === "send" && usesStk()) return providerName();
    return { bill: "Paybill", dues: "Paybill", bank: "Bank", send: "Wallet" }[flow.type] || "Wallet";
  }
  function movementIcon() {
    return { send: "arrow-up-right", bill: billIcon(D.bills[flow.bill] ? D.bills[flow.bill].icon : "receipt"), airtime: "smartphone", bank: "bank", add: "arrow-down-left", dues: "calendar" }[flow.type] || "receipt";
  }
  function movementCat() {
    return { bill: "Utilities", airtime: "Utilities", add: "Income", bank: "Transfer", send: "Transfer", dues: "Transfer" }[flow.type] || "Transfer";
  }

  function pressKey(k) {
    if (flow.step !== "pin") return;
    if (k === "del") state.pin = state.pin.slice(0, -1);
    else if (k === "bio") state.pin = "1234";
    else if (state.pin.length < 4) state.pin += k;
    paintDots();
    if (state.pin.length === 4) setTimeout(complete, 300);
  }

  /* ---------------- wiring ---------------- */

  document.addEventListener("click", e => {
    const hit = e.target.closest(
      "[data-flow],[data-account],[data-txindex],[data-act],[data-goto],[data-view],[data-seg]," +
      "[data-recip],[data-bill],[data-net],[data-rail],[data-key],[data-flow-next],[data-flow-back],[data-flow-edit]," +
      "[data-flow-close],[data-close-sheet],[data-vc],[data-vc-action],[data-vc-pick],[data-mail-clear]"
    );
    if (!hit) return;

    const el = hit;

    if (el.dataset.key !== undefined) { pressKey(el.dataset.key); return; }
    if (el.hasAttribute("data-close-sheet")) { closeSheet(); return; }
    if (el.dataset.vc !== undefined) { openVirtualSheet(el.dataset.vc); return; }
    if (el.dataset.vcPick) {
      const labelEl = $("#vcLabel");
      const limitEl = $("#vcLimit");
      state.vcDraft = { label: labelEl ? labelEl.value : "", limit: limitEl ? limitEl.value : "" };
      state.vcNew[el.dataset.vcPick] = el.dataset.vcVal;
      openIssueVirtualSheet();
      return;
    }
    if (el.dataset.vcAction === "issue") { openIssueVirtualSheet(); return; }
    if (el.dataset.vcAction === "issue-submit") { submitVirtualCard(); return; }
    if (el.dataset.vcAction === "fund") { fundVirtualCard(); return; }
    if (el.dataset.vcAction === "dues") { payDuesVirtual(); return; }
    if (el.dataset.vcAction === "freeze") { freezeVirtualCard(); return; }
    if (el.hasAttribute("data-mail-clear")) {
      if (ZS.clearMailbox) ZS.clearMailbox();
      openMailSheet();
      appToast("Outbox cleared", "Demo emails removed from this device.", "info");
      return;
    }
    if (el.hasAttribute("data-flow-next")) { nextStep(); return; }
    if (el.hasAttribute("data-flow-back")) {
      if (flow.step === "review") { flow.step = "form"; renderFlow(); }
      else if (flow.step === "pin") { flow.step = "review"; state.pin = ""; renderFlow(); }
      else closeFlow();
      return;
    }
    if (el.hasAttribute("data-flow-edit")) {
      if (flow.step === "pin") { flow.step = "review"; state.pin = ""; }
      renderFlow();
      return;
    }
    if (el.hasAttribute("data-flow-close")) { closeFlow(); return; }
    if (el.dataset.flow === "scan") { openScan(); return; }
    if (el.dataset.flow) { startFlow(el.dataset.flow); return; }
    if (el.dataset.account !== undefined) { openAccountSheet(Number(el.dataset.account)); return; }
    if (el.dataset.txindex !== undefined) { openTxSheet(Number(el.dataset.txindex)); return; }

    if (el.dataset.recip !== undefined) {
      flow.recipient = Number(el.dataset.recip);
      $$("#flowLayer .wf-recip").forEach(b => b.classList.toggle("on", b === el));
      return;
    }
    if (el.dataset.bill !== undefined) {
      flow.bill = Number(el.dataset.bill);
      $$("#flowLayer .wf-bill").forEach(b => b.classList.toggle("on", b === el));
      return;
    }
    if (el.dataset.net !== undefined) {
      flow.net = el.dataset.net;
      $$("#flowLayer .wf-net").forEach(b => b.classList.toggle("on", b === el));
      return;
    }
    if (el.dataset.rail !== undefined) {
      syncFields();
      flow.rail = el.dataset.rail;
      renderFlow();
      return;
    }
    if (el.dataset.seg !== undefined) { state.act = el.dataset.seg; render(); return; }
    if (el.dataset.view !== undefined) {
      state.view = el.dataset.view;
      closeSheet();
      render();
      return;
    }
    if (el.dataset.goto === "activity") {
      closeSheet(); closeFlow();
      state.view = "activity";
      render();
      return;
    }

    const act = el.dataset.act;
    if (act === "hide") { state.hide = !state.hide; render(); }
    else if (act === "notify" || act === "mail") openMailSheet();
    else if (act === "rails") openRailsSheet();
    else if (act === "toggle") {
      state[el.dataset.sw] = !state[el.dataset.sw];
      render();
    } else if (act === "export") {
      appToast("Statement ready", "November statement is on its way to " + me.email + ".");
    } else if (act === "signout") {
      appToast("Signed out", "This is a demo — your session stays open.", "info");
    } else if (act === "soon") {
      appToast("Bora Wallet", el.dataset.msg || "This is a demo action.", "info");
    }
  });

  document.addEventListener("input", e => {
    if (e.target && e.target.id === "vcAmount") updateVcQuote();
  });

  document.addEventListener("keydown", e => {
    if (flow.step === "pin" && /^[0-9]$/.test(e.key)) pressKey(e.key);
    else if (flow.step === "pin" && e.key === "Backspace") { e.preventDefault(); pressKey("del"); }
    else if (e.key === "Escape") {
      if ($("#sheetLayer").classList.contains("open")) closeSheet();
      else if (flow.step) closeFlow();
    }
  });

  const startDemo = $("#startDemo");
  if (startDemo) startDemo.addEventListener("click", () => {
    const device = $(".device");
    if (device) device.scrollIntoView({ behavior: "smooth", block: "center" });
    appToast("Meet Bora Wallet", "Tap the green button to move money.");
  });

  const moveBtn = $("#moveBtn");
  if (moveBtn) moveBtn.addEventListener("click", openMoveSheet);

  render();
  if (consumeScanHash()) setTimeout(openScan, 160);
})();
