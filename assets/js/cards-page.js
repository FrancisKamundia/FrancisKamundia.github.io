/* Bora Pay — virtual cards console. Personal card desk and corporate Bora Pay. */
(function () {
  "use strict";

  const ZS = window.ZS;
  const C = window.ZSCards;
  const { $, $$, icon, esc } = ZS;

  const state = { mode: "personal", selected: null };
  const kes = v => "KES " + ZS.num(v, 2);
  const money = (v, c) => C.money(v, c);
  const curry = c => c === "KES" ? "KES" : c;

  function personName() {
    const p = ZS.profile();
    return (p && p.name) || "Amina Wanjiru";
  }

  function signedEmail() { return ZS.profileEmail(); }

  function cardAvailable(card) {
    return card.type === "Credit" ? Math.max(0, (card.limit || 0) - (card.spent || 0)) : (card.balance || 0);
  }

  function toKes(amount, currency) { return Math.round((Number(amount) || 0) * (C.RATES[currency] || 1) * 100) / 100; }

  function networkMark(network) {
    return network === "Mastercard"
      ? '<span class="mc-mark" aria-label="Mastercard"><i></i><i></i></span>'
      : "VISA";
  }

  /* ---------------- card visual ---------------- */

  function cardMarkup(card, opts) {
    opts = opts || {};
    const holder = opts.holder || personName();
    const cls = "vc-card " + (card.network === "Mastercard" ? "mc" : "visa") +
      (card.frozen ? " frozen" : "") +
      (opts.hero ? " hero" : " clickable") +
      (opts.selected ? " sel" : "");
    const attrs = opts.hero ? "" :
      ' data-select-card="' + esc(card.id) + '" data-ctx="' + esc(opts.ctx || "personal") + '"';
    const amount = cardAvailable(card);
    const amountLabel = card.type === "Credit" ? "AVAILABLE" : "BALANCE";
    const amountCopy = money(amount, card.currency);
    return '<article class="' + cls + '"' + attrs + '>' +
      '<div class="vc-top"><span class="vc-net">' + networkMark(card.network) + "</span>" +
        '<span class="vc-type">' + esc(card.type) + "</span></div>" +
      '<span class="vc-status"><i></i>' + esc(card.status || (card.frozen ? "Frozen" : "Active")) + "</span>" +
      '<div class="vc-chip"></div>' +
      '<div class="vc-num">' + C.cardMask(card.network, card.masked) + "</div>" +
      '<div class="vc-meta">' +
        "<div><span class=\"vc-label\">" + esc(holder.toUpperCase()) + "</span>" +
          '<span class="vc-value">' + esc(card.id) + " · " + esc(card.currency) + "</span>" +
          '<span class="vc-label" style="margin-top:5px">EXPIRES</span>' +
          '<span class="vc-value">' + esc(card.expiry) + "</span></div>" +
        '<div><span class="vc-label">' + amountLabel + "</span>" +
          '<span class="vc-amount">' + amountCopy + "</span></div>" +
      "</div>" +
      '<div class="vc-frozen">' + icon("lock", 14) + " Card frozen</div>" +
    "</article>";
  }

  function heroCards() {
    const cards = C.personalCards();
    const hero = cards.filter(c => c.currency === "KES").concat(cards.filter(c => c.currency !== "KES")).slice(0, 2);
    $("#heroCards").innerHTML = hero.map(c => cardMarkup(c, { hero: true })).join("");
  }

  /* ---------------- stats ---------------- */

  function renderStats() {
    const el = $("#cardsStats");
    if (state.mode === "corporate") {
      const pending = C.claims().filter(c => c.status === "pending").length;
      el.innerHTML =
        stat("Team cards", String(C.corporateCards().length), "Visa & Mastercard", "em") +
        stat("Corporate wallet", kes(C.corporateWallet()), "KES · Bora Corporate") +
        stat("Awaiting approval", String(pending), "Expense claims", "sand") +
        stat("Emails sent", String(ZS.mailbox().length), "to sign-up addresses");
      return;
    }
    const cards = C.personalCards();
    const available = cards.reduce((s, c) => s + toKes(cardAvailable(c), c.currency), 0);
    const spend = C.personalTx().filter(t => t.amount < 0)
      .reduce((s, t) => s + toKes(Math.abs(t.amount), t.currency), 0);
    el.innerHTML =
      stat("Your cards", String(cards.length), "Visa & Mastercard", "em") +
      stat("Available on cards", kes(available), "Debit balances + credit headroom") +
      stat("Spend this cycle", kes(spend), "Card transactions", "sand") +
      stat("Emails sent", String(ZS.mailbox().length), "to " + signedEmail());
  }

  function stat(label, value, hint, tone) {
    return '<div class="vc-stat"><span>' + esc(label) + "</span><b" + (tone ? ' class="' + tone + '"' : "") + ">" +
      esc(value) + "</b><em>" + esc(hint) + "</em></div>";
  }

  /* ---------------- personal ---------------- */

  function quoteRows(q, card) {
    const rows = [];
    if (card) {
      rows.push('<div class="vc-quote-row"><span>Card charge (' + curry(card.currency) + ")</span><b>" +
        money(q.amount, card.currency) + "</b></div>");
    }
    rows.push('<div class="vc-quote-row"><span>Amount (KES)</span><b>' + kes(q.kes) + "</b></div>");
    rows.push('<div class="vc-quote-row"><span>Transaction fee · 1.5%</span><b>' + kes(q.fee) + "</b></div>");
    rows.push('<div class="vc-quote-row"><span>Forex markup · 3.5%</span><b>' +
      (q.fx ? kes(q.fx) : "—") + "</b></div>");
    if (card && card.currency !== "KES") {
      rows.push('<div class="vc-quote-row"><span>Demo rate</span><b>1 ' + curry(card.currency) + " = KES " +
        ZS.num(C.RATES[card.currency], 2) + "</b></div>");
    }
    rows.push('<div class="vc-quote-row total"><span>Total from wallet</span><b>' + kes(q.total) + "</b></div>");
    return rows.join("");
  }

  function personalDesk(card) {
    if (!card) {
      return '<aside class="vc-desk"><span class="vc-desk-tag">' + icon("credit-card", 12) + " Card desk</span>" +
        '<h3>Select a card</h3><p class="vc-desk-sub">Pick a virtual card to fund it or pay dues.</p></aside>';
    }
    const isCredit = card.type === "Credit";
    const fallback = card.currency === "KES" ? 10000 : 100;
    const q = isCredit ? C.duesQuote(card) : C.quote(fallback, card.currency);
    const body = isCredit
      ? '<div class="vc-desk-rows" id="deskQuote">' + quoteRows(q, card) + "</div>" +
        '<button class="btn btn-solid" data-personal-dues="' + esc(card.id) + '">' +
          icon("calendar", 13) + " Pay dues · KES 5,000</button>"
      : '<div class="vc-amount-box"><span>' + curry(card.currency) + '</span>' +
          '<input id="deskFundAmount" inputmode="decimal" autocomplete="off" value="' + fallback + '" aria-label="Amount to fund"></div>' +
        '<div class="vc-desk-rows" id="deskQuote">' + quoteRows(q, card) + "</div>" +
        '<button class="btn btn-solid" data-personal-fund="' + esc(card.id) + '">' +
          icon("plus", 13) + " Fund debit card</button>";

    return '<aside class="vc-desk">' +
      '<span class="vc-desk-tag">' + icon(isCredit ? "calendar" : "wallet", 12) +
        (isCredit ? " Credit card · dues" : " Debit card · wallet funding") + "</span>" +
      "<h3>" + esc(card.network) + " " + esc(card.type.toLowerCase()) + "</h3>" +
      '<p class="vc-desk-sub">' + esc(card.label) + " · " + esc(card.id) + " · " + curry(card.currency) + "</p>" +
      '<div class="vc-desk-rows">' +
        '<div class="vc-desk-row"><span>' + (isCredit ? "Available credit" : "Card balance") + "</span><b>" +
          money(cardAvailable(card), card.currency) + "</b></div>" +
        '<div class="vc-desk-row"><span>Limit</span><b>' + money(card.limit, card.currency) + "</b></div>" +
        '<div class="vc-desk-row"><span>Wallet balance</span><b>' + kes(C.walletBalance()) + "</b></div>" +
      "</div>" +
      '<div style="margin-top:12px">' + body + "</div>" +
      '<div class="vc-actions">' +
        '<button class="btn btn-line btn-sm" data-freeze-personal="' + esc(card.id) + '">' +
          icon("lock", 12) + " " + (card.frozen ? "Unfreeze" : "Freeze") + "</button>" +
        '<button class="btn btn-line btn-sm" data-card-details="' + esc(card.id) + '">' +
          icon("eye", 12) + " Details</button>" +
      "</div>" +
      '<p class="vc-desk-note">' + icon("info", 10) + " 1.5% per transaction" +
        (card.currency !== "KES" ? " · 3.5% forex markup on " + curry(card.currency) : "") +
        ". Demos only; no real card is charged.</p>" +
    "</aside>";
  }

  function txMarkup(t) {
    const neg = t.amount < 0;
    const feeLine = (t.fee ? "Fee " + kes(t.fee) : "") +
      (t.fx ? " · Forex " + kes(t.fx) : "");
    const sub = esc(t.sub) + (feeLine ? " · " + feeLine : "");
    return '<div class="vc-tx hover">' +
      '<span class="vc-tx-ic' + (neg ? " out" : "") + '">' + icon(t.kind === "funding" ? "plus" : t.kind === "dues" ? "calendar" : "credit-card", 14) + "</span>" +
      '<span class="vc-tx-main"><b>' + esc(t.title) + "</b><span>" + sub + "</span></span>" +
      '<span class="vc-tx-right"><span class="vc-tx-amt' + (neg ? "" : " in") + '">' +
        (neg ? "−" : "+") + money(Math.abs(t.amount), t.currency) + "</span>" +
        '<span class="vc-tx-time">' + esc(C.when(t.at)) + "</span></span></div>";
  }

  function renderPersonal() {
    const cards = C.personalCards();
    if (!state.selected || !cards.some(c => c.id === state.selected)) state.selected = cards[0] ? cards[0].id : null;
    const selected = cards.find(c => c.id === state.selected) || null;
    const tx = selected ? C.personalTx(selected.id) : [];

    const grid = cards.map(c => cardMarkup(c, { selected: c.id === state.selected })).join("") +
      '<button class="vc-issue" data-open="issue-personal">' +
        '<span class="vc-issue-ic">' + icon("plus", 18) + "</span>" +
        "<b>Issue a virtual card</b><span>Visa or Mastercard · four currencies</span></button>";

    $("#personalPanel").innerHTML =
      '<div class="vc-layout">' +
        '<div class="vc-col">' +
          '<div class="vc-block">' +
            '<div class="vc-block-head"><div><h3>Your virtual cards</h3>' +
              "<p>Fund a debit card, or pay dues with a credit card.</p></div>" +
              '<button class="btn btn-line btn-sm" data-open="issue-personal">' + icon("plus", 12) + " Issue card</button></div>" +
            '<div class="vc-block-body"><div class="vc-grid">' + grid + "</div></div>" +
          "</div>" +
          '<div class="vc-block">' +
            '<div class="vc-block-head"><div><h3>Card activity</h3>' +
              "<p>" + (selected ? esc(selected.network) + " ••" + esc(selected.masked) + " · fees stated on every line" : "Choose a card") + "</p></div>" +
              '<span class="vc-pill">' + (selected ? curry(selected.currency) : "—") + "</span></div>" +
            '<div class="vc-block-body tight">' +
              (tx.length ? tx.map(txMarkup).join("") : '<div class="vc-empty">No card activity yet. Fund a debit card to start.</div>') +
            "</div>" +
          "</div>" +
        "</div>" +
        personalDesk(selected) +
      "</div>";
  }

  /* ---------------- corporate ---------------- */

  function empCards(empId) { return C.corporateCards().filter(c => c.employeeId === empId); }

  function renderCorporate() {
    const corp = C.corporate();
    const employees = C.employees();
    const cards = C.corporateCards();
    const claims = C.claims();
    const pending = claims.filter(c => c.status === "pending");
    const resolved = claims.filter(c => c.status !== "pending");

    const roster = employees.map(e => {
      const ecards = empCards(e.id);
      const debit = ecards.find(c => c.type === "Debit");
      return '<tr>' +
        '<td><div class="name"><span class="vc-avatar">' + esc(ZS.initials(e.name)) + "</span>" +
          '<span class="vc-name"><b>' + esc(e.name) + "</b><span>" + esc(e.role) + " · " + esc(e.dept) + "</span></span></div></td>" +
        '<td class="mono">' + kes(e.wallet) + "</td>" +
        '<td><span class="vc-pill">' + ecards.length + " card" + (ecards.length === 1 ? "" : "s") + "</span></td>" +
        '<td><span class="vc-pill ' + (e.dept === "Retail" ? "sand" : "em") + '">' + esc(e.dept === "Retail" ? "Retail customer" : "Employee") + "</span></td>" +
        '<td><div class="vc-row-actions">' +
          '<button class="btn btn-line btn-xs" data-open="fund-wallet" data-emp="' + e.id + '">Fund wallet</button>' +
          '<button class="btn btn-line btn-xs" data-open="issue-corp" data-emp="' + e.id + '">Issue card</button>' +
          (debit ? '<button class="btn btn-line btn-xs" data-open="fund-debit" data-card="' + debit.id + '">Top up card</button>' : "") +
        "</div></td></tr>";
    }).join("");

    const cardRows = cards.map(c => {
      const avail = cardAvailable(c);
      return '<tr>' +
        '<td><div class="name"><span class="vc-avatar ' + (c.network === "Mastercard" ? "sand" : "") + '">' + icon("credit-card", 13) + "</span>" +
          '<span class="vc-name"><b>' + esc(c.network) + " ••" + esc(c.masked) + "</b><span>" + esc(c.id) + " · expires " + esc(c.expiry) + "</span></span></div></td>" +
        '<td>' + esc(c.employeeName) + "</td>" +
        '<td><span class="vc-pill ' + (c.type === "Credit" ? "sand" : "em") + '">' + esc(c.type) + " · " + curry(c.currency) + "</span></td>" +
        '<td class="mono">' + money(c.limit, c.currency) + "</td>" +
        '<td class="mono right">' + money(avail, c.currency) + "</td>" +
        '<td><div class="vc-row-actions">' +
          (c.type === "Debit"
            ? '<button class="btn btn-line btn-xs" data-open="fund-debit" data-card="' + c.id + '">Top up</button>'
            : '<button class="btn btn-line btn-xs" data-open="claim" data-card="' + c.id + '">Upload expense</button>') +
        "</div></td></tr>";
    }).join("");

    const queue = pending.length ? pending.map(claimMarkup).join("") :
      '<div class="vc-empty">No claims waiting. Receipts uploaded by staff land here for approval.</div>';
    const history = resolved.length ? resolved.map(claimMarkup).join("") :
      '<div class="vc-empty">No resolved claims yet.</div>';

    const movements = C.corporateTx().slice(0, 6).map(t => {
      const neg = t.amount < 0;
      return '<div class="vc-tx">' +
        '<span class="vc-tx-ic' + (neg ? " out" : "") + '">' + icon(neg ? "arrow-up-right" : "arrow-down-left", 14) + "</span>" +
        '<span class="vc-tx-main"><b>' + esc(t.title) + "</b><span>" + esc(t.sub) + "</span></span>" +
        '<span class="vc-tx-right"><span class="vc-tx-amt' + (neg ? "" : " in") + '">' +
          (neg ? "−" : "+") + kes(Math.abs(t.amount)) + "</span>" +
          '<span class="vc-tx-time">' + esc(C.when(t.at)) + "</span></span></div>";
    }).join("");

    $("#corporatePanel").innerHTML =
      '<div class="vc-corp-top">' +
        '<article class="vc-corp-wallet">' +
          '<span class="vc-cw-label">Corporate wallet · ' + esc(corp.name) + "</span>" +
          '<div class="vc-cw-bal">' + kes(C.corporateWallet()) + "</div>" +
          '<div class="vc-cw-sub">' + esc(corp.plan) + " · " + esc(corp.email) + "</div>" +
          '<div class="vc-actions">' +
            '<button class="btn btn-solid btn-sm" data-open="fund-wallet">' + icon("users", 12) + " Fund staff wallet</button>" +
            '<button class="btn btn-line btn-sm" data-open="issue-corp">' + icon("credit-card", 12) + " Issue card</button>" +
            '<button class="btn btn-line btn-sm" data-open="fund-debit">' + icon("wallet", 12) + " Top up debit</button>" +
            '<button class="btn btn-line btn-sm" data-open="claim">' + icon("upload", 12) + " Upload expense</button>" +
          "</div>" +
        "</article>" +
        '<div class="vc-corp-summary">' +
          "<div><span>Employee &amp; retail profiles</span><b>" + employees.length + "</b></div>" +
          '<div><span>Cards issued</span><b class="em">' + cards.length + "</b></div>" +
          '<div><span>Awaiting approval</span><b class="sand">' + pending.length + "</b></div>" +
        "</div>" +
      "</div>" +

      '<div class="vc-block" style="margin-bottom:18px">' +
        '<div class="vc-block-head"><div><h3>People under the corporate account</h3>' +
          "<p>The corporate wallet funds their wallet, issues their cards, and approves their expenses.</p></div>" +
          '<button class="btn btn-line btn-sm" data-open="fund-wallet">' + icon("plus", 12) + " Fund a wallet</button></div>" +
        '<div class="vc-table-wrap"><table class="vc-table"><thead><tr>' +
          "<th>Profile</th><th>Wallet</th><th>Cards</th><th>Kind</th><th></th>" +
        "</tr></thead><tbody>" + roster + "</tbody></table></div>" +
      "</div>" +

      '<div class="vc-block" style="margin-bottom:18px">' +
        '<div class="vc-block-head"><div><h3>Corporate cards</h3>' +
          "<p>Debit cards are funded by the corporate wallet. Credit card spend is claimed with a receipt.</p></div>" +
          '<button class="btn btn-line btn-sm" data-open="issue-corp">' + icon("plus", 12) + " Issue card</button></div>" +
        '<div class="vc-table-wrap"><table class="vc-table"><thead><tr>' +
          "<th>Card</th><th>Holder</th><th>Type</th><th>Limit</th><th class=\"right\">Available</th><th></th>" +
        "</tr></thead><tbody>" + cardRows + "</tbody></table></div>" +
      "</div>" +

      '<div class="vc-layout">' +
        '<div class="vc-col">' +
          '<div class="vc-block">' +
            '<div class="vc-block-head"><div><h3>Approval queue</h3>' +
              "<p>" + pending.length + " expense claim" + (pending.length === 1 ? "" : "s") + " waiting for the corporate desk.</p></div>" +
              '<button class="btn btn-line btn-sm" data-open="claim">' + icon("upload", 12) + " Upload receipt</button></div>" +
            '<div class="vc-block-body tight">' + queue + "</div>" +
          "</div>" +
          '<div class="vc-block">' +
            '<div class="vc-block-head"><div><h3>Resolved claims</h3><p>Approved allocations and rejected claims.</p></div></div>' +
            '<div class="vc-block-body tight">' + history + "</div>" +
          "</div>" +
        "</div>" +
        '<aside class="vc-col">' +
          '<div class="vc-block">' +
            '<div class="vc-block-head"><div><h3>Corporate movements</h3><p>The last six wallet movements.</p></div></div>' +
            '<div class="vc-block-body tight">' + movements + "</div>" +
          "</div>" +
          '<div class="vc-block">' +
            '<div class="vc-block-head"><div><h3>How approval works</h3></div></div>' +
            '<div class="vc-block-body">' +
              '<div class="vc-desk-rows" style="border-top:0;padding-top:0;margin-top:0">' +
                '<div class="vc-desk-row"><span>1 · Staff uploads</span><b>receipt + narration</b></div>' +
                '<div class="vc-desk-row"><span>2 · Queue</span><b>Corporate Bora Pay</b></div>' +
                '<div class="vc-desk-row"><span>3 · Approval</span><b>Allocate funds</b></div>' +
                '<div class="vc-desk-row"><span>Card fee</span><b>1.5%</b></div>' +
                '<div class="vc-desk-row"><span>Forex markup</span><b>3.5%</b></div>' +
              "</div>" +
              '<p class="vc-desk-note" style="margin-top:10px">Approval debits the corporate wallet for the expense plus fees, then settles the card. Everyone is emailed.</p>' +
            "</div>" +
          "</div>" +
        "</aside>" +
      "</div>";
  }

  function claimMarkup(c) {
    const pending = c.status === "pending";
    const pill = c.status === "approved" ? "em" : c.status === "rejected" ? "rose" : "sand";
    return '<article class="vc-claim">' +
      '<div class="vc-claim-top">' +
        '<div><span class="vc-claim-id">' + esc(c.id) + " · " + esc(c.cardLabel) + "</span>" +
          "<h4>" + esc(c.merchant) + "</h4>" +
          '<span class="vc-claim-from">' + esc(c.employeeName) + " · " + esc(C.when(c.at)) + "</span></div>" +
        '<div class="vc-claim-amt"><b>' + money(c.amount, c.currency) + "</b>" +
          "<span>KES " + ZS.num(c.quote.kes, 2) + "</span></div>" +
      "</div>" +
      "<p>" + esc(c.narration) + "</p>" +
      '<button class="vc-claim-file" data-claim-file="' + esc(c.id) + '">' + icon("file", 12) +
        esc(c.file.name) + " <em>" + esc(c.file.size) + " · view proof</em></button>" +
      '<div class="vc-claim-quote">' +
        "<span>Fee <b>" + kes(c.quote.fee) + "</b></span>" +
        "<span>Forex <b>" + (c.quote.fx ? kes(c.quote.fx) : "—") + "</b></span>" +
        "<span>Allocation <b>" + kes(c.quote.total) + "</b></span>" +
      "</div>" +
      (pending
        ? '<div class="vc-claim-actions">' +
            '<button class="btn btn-solid btn-xs" data-claim-approve="' + esc(c.id) + '">' + icon("check", 11) + " Approve &amp; allocate</button>" +
            '<button class="btn btn-danger btn-xs" data-claim-reject="' + esc(c.id) + '">' + icon("x", 11) + " Reject</button>" +
          "</div>"
        : '<div class="vc-claim-resolved"><span class="vc-pill ' + pill + '">' + esc(c.status) + "</span> " +
            (c.status === "approved"
              ? "Allocated " + kes(c.allocated) + " on " + esc(C.when(c.approvedAt))
              : esc(c.reason || "Rejected by the corporate desk")) +
          "</div>") +
    "</article>";
  }

  /* ---------------- rates + mail ---------------- */

  function renderRates() {
    const el = $("#rateTable");
    if (!el) return;
    el.innerHTML = Object.keys(C.RATES).map(c =>
      "<span>" + (c === "KES" ? "<b>KES</b> base currency" : "1 <b>" + c + "</b> = KES " + ZS.num(C.RATES[c], 2)) + "</span>"
    ).join("");
  }

  function renderSigned() {
    const p = ZS.profile();
    const el = $("#signedChip");
    if (!el) return;
    el.innerHTML = (p ? "Signed in as <b>" + esc(p.name || p.email) + "</b>" : "Demo profile") +
      '<span class="mail-pill">' + icon("mail", 10) + esc(signedEmail()) + "</span>" +
      '<span class="mail-pill">' + icon("check", 10) + " email receipts on</span>";
  }

  function renderMail() {
    const el = $("#mailPanel");
    if (!el) return;
    const list = ZS.mailbox();
    el.innerHTML =
      '<div class="vc-mail-bar"><span>Delivering to <b>' + esc(signedEmail()) + "</b> · " + list.length +
        " demo email" + (list.length === 1 ? "" : "s") + " on file</span>" +
        (list.length ? '<button class="btn btn-ghost btn-xs" data-mail-clear>' + icon("trash", 11) + " Clear outbox</button>" : "") +
      "</div>" +
      '<div class="vc-mail-list">' +
        (list.length ? list.slice(0, 14).map(m =>
          '<article class="vc-mail">' +
            '<span class="vc-mail-ic">' + icon("mail", 13) + "</span>" +
            '<div class="vc-mail-main"><b>' + esc(m.subject) + "</b><p>" + esc(m.detail) + "</p>" +
              '<div class="vc-mail-meta"><code>' + esc(m.to) + "</code><span>" + esc(C.when(m.at)) + "</span>" +
                "<span>" + esc(m.from) + "</span></div></div>" +
            '<span class="vc-pill vc-mail-tag">' + esc(m.tag || "wallet") + "</span>" +
          "</article>").join("")
          : '<div class="vc-mail-empty">No emails yet. Issue a card, fund a wallet or approve a claim and the receipt lands here.</div>') +
      "</div>";
  }

  /* ---------------- render ---------------- */

  function render() {
    renderSigned();
    renderStats();
    heroCards();
    renderRates();
    renderMail();
    $$("#modeTabs button").forEach(b => {
      const on = b.dataset.mode === state.mode;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("#personalPanel").hidden = state.mode !== "personal";
    $("#corporatePanel").hidden = state.mode !== "corporate";
    if (state.mode === "personal") renderPersonal();
    else renderCorporate();
    ZS.hydrateIcons(document);
  }

  /* ---------------- modal ---------------- */

  function closeModal() {
    const m = $("#cardsModal");
    m.classList.remove("open");
    m.setAttribute("aria-hidden", "true");
    m.innerHTML = "";
    document.body.style.overflow = "";
  }

  function openModal(html, opts) {
    opts = opts || {};
    const m = $("#cardsModal");
    m.innerHTML = '<div class="vc-modal-scrim" data-modal-close></div>' +
      '<div class="vc-modal-card' + (opts.wide ? " wide" : "") + '" role="dialog" aria-modal="true">' + html + "</div>";
    m.classList.add("open");
    m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    ZS.hydrateIcons(m);
    const first = m.querySelector("input, select, textarea");
    if (first) setTimeout(() => first.focus(), 80);
  }

  function head(title, sub) {
    return '<div class="vc-modal-head"><div><h3>' + esc(title) + "</h3><p>" + esc(sub) + "</p></div>" +
      '<button class="vc-modal-x" data-modal-close aria-label="Close">' + icon("x", 13) + "</button></div>";
  }

  function footer(note, submit, label) {
    return '<div class="vc-modal-foot"><span class="vc-foot-note">' + icon("shield", 11) + esc(note) + "</span>" +
      '<button type="button" class="btn btn-ghost btn-sm" data-modal-close>Cancel</button>' +
      '<button type="submit" class="btn btn-solid btn-sm">' + esc(label || submit) + "</button></div>";
  }

  function employeeOptions(selected) {
    return C.employees().map(e =>
      '<option value="' + esc(e.id) + '"' + (e.id === selected ? " selected" : "") + ">" +
      esc(e.name) + " · " + esc(e.role) + "</option>").join("");
  }

  function cardOptions(cards, selected) {
    return cards.map(c =>
      '<option value="' + esc(c.id) + '"' + (c.id === selected ? " selected" : "") + ">" +
      esc(c.id) + " · " + esc(c.network) + " " + esc(c.type) + " " + curry(c.currency) + " ••" + esc(c.masked) +
      (c.employeeName ? " · " + esc(c.employeeName) : "") + "</option>").join("");
  }

  function currencySelect(id) {
    return '<select class="select" id="' + id + '">' + Object.keys(C.RATES).map(c =>
      '<option value="' + c + '">' + c + "</option>").join("") + "</select>";
  }

  /* ----- personal modals ----- */

  function openIssuePersonal() {
    openModal(
      head("Issue a virtual card", "Visa or Mastercard, debit or credit, in four currencies. No fee to issue.") +
      '<form data-kind="issue-personal">' +
        '<div class="vc-modal-body"><div class="vc-form">' +
          '<div class="vc-form-grid">' +
            '<label class="vc-field"><span>Network</span><select class="select" id="ipNetwork"><option>Visa</option><option>Mastercard</option></select></label>' +
            '<label class="vc-field"><span>Type</span><select class="select" id="ipType"><option>Debit</option><option>Credit</option></select></label>' +
            '<label class="vc-field"><span>Currency</span>' + currencySelect("ipCurrency") + "</label>" +
            '<label class="vc-field"><span>Label</span><input class="input" id="ipLabel" maxlength="22" placeholder="e.g. Travel" value="Everyday"></label>' +
            '<label class="vc-field wide"><span>Spend limit</span><input class="input" id="ipLimit" inputmode="numeric" value="50000"></label>' +
          "</div>" +
          '<div class="vc-quote">' +
            '<div class="vc-quote-row"><span>Issue fee</span><b>Free</b></div>' +
            '<div class="vc-quote-row"><span>Transaction fee</span><b>1.5%</b></div>' +
            '<div class="vc-quote-row"><span>Forex markup</span><b>3.5% on foreign currency</b></div>' +
          "</div>" +
          '<div class="vc-modal-error" id="modalError"></div>' +
          '<p class="vc-desk-note">Demo: the card number is generated locally and is not a real card. A receipt email goes to ' + esc(signedEmail()) + ".</p>" +
        "</div></div>" +
        footer("Demo card · no real card number", "Issue card") +
      "</form>"
    );
  }

  function openDues(card) {
    const q = C.duesQuote(card);
    openModal(
      head("Pay club dues", "Fund the credit card from your wallet and settle Q4 2026 dues in one movement.") +
      '<form data-kind="pay-dues" data-card="' + esc(card.id) + '">' +
        '<div class="vc-modal-body"><div class="vc-form">' +
          '<div class="vc-quote">' +
            '<div class="vc-quote-row"><span>Dues</span><b>KES 5,000.00</b></div>' +
            '<div class="vc-quote-row"><span>Credit card</span><b>' + esc(card.network) + " ••" + esc(card.masked) + "</b></div>" +
            '<div class="vc-quote-row"><span>Card charge</span><b>' + money(q.amount, card.currency) + "</b></div>" +
            '<div class="vc-quote-row"><span>Transaction fee · 1.5%</span><b>' + kes(q.fee) + "</b></div>" +
            '<div class="vc-quote-row"><span>Forex markup · 3.5%</span><b>' + (q.fx ? kes(q.fx) : "—") + "</b></div>" +
            '<div class="vc-quote-row total"><span>Total from wallet</span><b>' + kes(q.total) + "</b></div>" +
          "</div>" +
          '<div class="vc-modal-error" id="modalError"></div>' +
          '<p class="vc-desk-note">Wallet balance ' + kes(C.walletBalance()) + ". The wallet is debited and the card is charged with the dues reference on the receipt.</p>" +
        "</div></div>" +
        footer("Demo dues · no real money moves", "Pay dues", "Pay KES 5,000 dues") +
      "</form>"
    );
  }

  /* ----- corporate modals ----- */

  function openFundWallet(empId) {
    openModal(
      head("Fund a staff wallet", "Move money from the corporate wallet into an employee or retail customer wallet. Internal transfer, no fee.") +
      '<form data-kind="fund-wallet">' +
        '<div class="vc-modal-body"><div class="vc-form">' +
          '<label class="vc-field wide"><span>Profile</span><select class="select" id="fwEmp">' + employeeOptions(empId) + "</select></label>" +
          '<label class="vc-field wide"><span>Amount (KES)</span><input class="input" id="fwAmount" inputmode="decimal" value="10000"></label>' +
          '<div class="vc-quote"><div class="vc-quote-row"><span>Corporate wallet</span><b>' + kes(C.corporateWallet()) + "</b></div>" +
            '<div class="vc-quote-row"><span>Transfer fee</span><b>Free</b></div></div>' +
          '<div class="vc-modal-error" id="modalError"></div>' +
        "</div></div>" +
        footer("Corporate wallet · internal transfer", "Fund wallet", "Fund wallet") +
      "</form>"
    );
  }

  function openIssueCorporate(empId) {
    openModal(
      head("Issue a corporate card", "Create a Visa or Mastercard virtual card for an employee or retail customer.") +
      '<form data-kind="issue-corp">' +
        '<div class="vc-modal-body"><div class="vc-form">' +
          '<label class="vc-field wide"><span>Profile</span><select class="select" id="icEmp">' + employeeOptions(empId) + "</select></label>" +
          '<div class="vc-form-grid">' +
            '<label class="vc-field"><span>Network</span><select class="select" id="icNetwork"><option>Visa</option><option>Mastercard</option></select></label>' +
            '<label class="vc-field"><span>Type</span><select class="select" id="icType"><option>Debit</option><option>Credit</option></select></label>' +
            '<label class="vc-field"><span>Currency</span>' + currencySelect("icCurrency") + "</label>" +
            '<label class="vc-field"><span>Spend limit</span><input class="input" id="icLimit" inputmode="numeric" value="30000"></label>' +
          "</div>" +
          '<div class="vc-quote"><div class="vc-quote-row"><span>Issue fee</span><b>Free</b></div>' +
            '<div class="vc-quote-row"><span>Transaction fee</span><b>1.5%</b></div>' +
            '<div class="vc-quote-row"><span>Forex markup</span><b>3.5% on foreign currency</b></div></div>' +
          '<div class="vc-modal-error" id="modalError"></div>' +
          '<p class="vc-desk-note">The holder is emailed immediately. Credit card expenses need a receipt and narration for approval.</p>' +
        "</div></div>" +
        footer("Corporate card · demo only", "Issue card") +
      "</form>"
    );
  }

  function debitCards() { return C.corporateCards().filter(c => c.type === "Debit"); }

  function openFundDebit(cardId) {
    const cards = debitCards();
    if (!cards.length) { ZS.toast("No debit cards", "Issue a corporate debit card first.", "warn"); return; }
    const card = cards.find(c => c.id === cardId) || cards[0];
    openModal(
      head("Top up a corporate debit card", "The corporate wallet funds the holder's debit card. Fees are charged to the corporate wallet.") +
      '<form data-kind="fund-debit">' +
        '<div class="vc-modal-body"><div class="vc-form">' +
          '<label class="vc-field wide"><span>Card</span><select class="select" id="fdCard">' + cardOptions(cards, card.id) + "</select></label>" +
          '<label class="vc-field wide"><span>Amount</span><input class="input" id="fdAmount" inputmode="decimal" value="' +
            (card.currency === "KES" ? "12000" : "300") + '"></label>' +
          '<div class="vc-quote" id="fdQuote">' + quoteRows(C.quote(card.currency === "KES" ? 12000 : 300, card.currency), card) + "</div>" +
          '<div class="vc-modal-error" id="modalError"></div>' +
          '<p class="vc-desk-note">Corporate wallet ' + kes(C.corporateWallet()) + "</p>" +
        "</div></div>" +
        footer("Funds settle on the card immediately", "Top up card", "Fund debit card") +
      "</form>"
    );
    function refresh() {
      const c = C.corporateCard($("#fdCard").value);
      const q = C.quote(Number($("#fdAmount").value) || 0, c.currency);
      $("#fdQuote").innerHTML = quoteRows(q, c);
    }
    $("#fdCard").addEventListener("change", refresh);
    $("#fdAmount").addEventListener("input", refresh);
  }

  function creditCardsFor(empId) {
    return C.corporateCards().filter(c => c.employeeId === empId && c.type === "Credit");
  }

  function openClaim(cardId) {
    const cards = C.corporateCards().filter(c => c.type === "Credit");
    if (!cards.length) { ZS.toast("No credit cards", "Issue a corporate credit card first.", "warn"); return; }
    const card = cards.find(c => c.id === cardId) || cards[0];
    const empId = card.employeeId;
    openModal(
      head("Upload a credit card expense", "Attach the receipt or proof of payment, add a narration, then send it to the corporate Bora Pay queue.") +
      '<form data-kind="claim">' +
        '<div class="vc-modal-body"><div class="vc-form">' +
          '<div class="vc-form-grid">' +
            '<label class="vc-field"><span>Profile</span><select class="select" id="clEmp">' + employeeOptions(empId) + "</select></label>" +
            '<label class="vc-field"><span>Credit card</span><select class="select" id="clCard">' + cardOptions(creditCardsFor(empId), card.id) + "</select></label>" +
            '<label class="vc-field"><span>Merchant</span><input class="input" id="clMerchant" placeholder="e.g. County permits" maxlength="40"></label>' +
            '<label class="vc-field"><span>Amount (<b id="clCur">' + curry(card.currency) + "</b>)</span>" +
              '<input class="input" id="clAmount" inputmode="decimal" placeholder="0"></label>' +
            '<label class="vc-field wide"><span>Narration</span>' +
              '<textarea class="textarea" id="clNarration" maxlength="180" placeholder="What was bought, for which trip or activity, and why it belongs to the company."></textarea></label>' +
          "</div>" +
          '<label class="vc-file" for="clFile">' +
            '<span class="vc-file-ic">' + icon("upload", 15) + "</span>" +
            "<span><b id=\"clFileName\">Attach receipt or proof of payment</b><span id=\"clFileMeta\">PDF, PNG or JPG · stays in your browser</span></span>" +
            '<input type="file" id="clFile" accept=".pdf,.png,.jpg,.jpeg,.webp,.heic">' +
          "</label>" +
          '<div class="vc-quote" id="clQuote">' + quoteRows(C.quote(0, card.currency), card) + "</div>" +
          '<div class="vc-modal-error" id="modalError"></div>' +
          '<p class="vc-desk-note">On approval the corporate wallet allocates the expense plus the 1.5% fee' +
            (card.currency !== "KES" ? " and the 3.5% forex markup" : "") + " and an email goes to both parties.</p>" +
        "</div></div>" +
        footer("Expense routed to the corporate queue", "Send for approval", "Upload &amp; send to queue") +
      "</form>",
      { wide: true }
    );

    function refreshCards() {
      const eid = $("#clEmp").value;
      const list = creditCardsFor(eid);
      $("#clCard").innerHTML = cardOptions(list, list[0] && list[0].id);
      refreshQuote();
    }
    function refreshQuote() {
      const c = C.corporateCard($("#clCard").value);
      if (!c) return;
      $("#clCur").textContent = curry(c.currency);
      $("#clQuote").innerHTML = quoteRows(C.quote(Number($("#clAmount").value) || 0, c.currency), c);
    }
    $("#clEmp").addEventListener("change", refreshCards);
    $("#clCard").addEventListener("change", refreshQuote);
    $("#clAmount").addEventListener("input", refreshQuote);
    $("#clFile").addEventListener("change", e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      $("#clFileName").textContent = f.name;
      $("#clFileMeta").textContent = Math.max(1, Math.round(f.size / 1024)) + " KB · attached for the approver";
    });
  }

  function openReject(claimId) {
    const c = C.claims().find(x => x.id === claimId);
    if (!c) return;
    openModal(
      head("Reject " + c.id, "The holder is emailed with the reason and can resubmit with a clearer receipt.") +
      '<form data-kind="reject" data-claim="' + esc(claimId) + '">' +
        '<div class="vc-modal-body"><div class="vc-form">' +
          '<p>' + esc(c.employeeName) + " · " + esc(c.merchant) + " · " + money(c.amount, c.currency) + "</p>" +
          '<label class="vc-field wide"><span>Reason</span>' +
            '<textarea class="textarea" id="rjReason" maxlength="140" placeholder="e.g. Receipt does not match the amount claimed."></textarea></label>' +
          '<div class="vc-modal-error" id="modalError"></div>' +
        "</div></div>" +
        footer("Rejection is recorded on the claim", "Reject claim") +
      "</form>"
    );
  }

  function openProof(claimId) {
    const c = C.claims().find(x => x.id === claimId);
    if (!c) return;
    openModal(
      head("Proof of payment · " + c.id, c.file.name + " · " + c.file.size) +
      '<div class="vc-modal-body">' +
        '<div class="vc-quote" style="margin-bottom:14px">' +
          '<div class="vc-quote-row"><span>Profile</span><b>' + esc(c.employeeName) + "</b></div>" +
          '<div class="vc-quote-row"><span>Card</span><b>' + esc(c.cardLabel) + "</b></div>" +
          '<div class="vc-quote-row"><span>Merchant</span><b>' + esc(c.merchant) + "</b></div>" +
          '<div class="vc-quote-row"><span>Amount</span><b>' + money(c.amount, c.currency) + "</b></div>" +
          '<div class="vc-quote-row"><span>Narration</span><b style="max-width:290px">' + esc(c.narration) + "</b></div>" +
          '<div class="vc-quote-row"><span>Status</span><b>' + esc(c.status) + "</b></div>" +
        "</div>" +
        '<p class="vc-desk-note">The uploaded file stays on the device in this demo. The button below generates a demo proof-of-payment record with the claim details and the attached file name.</p>' +
      "</div>" +
      '<div class="vc-modal-foot"><span class="vc-foot-note">' + icon("shield", 11) + "Demo record</span>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-modal-close>Close</button>' +
        '<button type="button" class="btn btn-solid btn-sm" data-download-claim="' + esc(c.id) + '">' + icon("download", 12) + " Download proof</button>" +
      "</div>"
    );
  }

  function openCardDetails(cardId) {
    const card = C.personalCard(cardId);
    if (!card) return;
    openModal(
      head(card.network + " " + card.type + " · " + curry(card.currency), "Demo card details. No real card number exists.") +
      '<div class="vc-modal-body"><div class="vc-detail-rows">' +
        '<div class="vc-detail-row"><span>Card</span><b>' + C.cardMask(card.network, card.masked) + "</b></div>" +
        '<div class="vc-detail-row"><span>Card ID</span><b>' + esc(card.id) + "</b></div>" +
        '<div class="vc-detail-row"><span>Network</span><b>' + esc(card.network) + "</b></div>" +
        '<div class="vc-detail-row"><span>Type</span><b>' + esc(card.type) + "</b></div>" +
        '<div class="vc-detail-row"><span>Currency</span><b>' + curry(card.currency) + "</b></div>" +
        '<div class="vc-detail-row"><span>Expires</span><b>' + esc(card.expiry) + "</b></div>" +
        '<div class="vc-detail-row"><span>Status</span><b>' + esc(card.frozen ? "Frozen" : "Active") + "</b></div>" +
        '<div class="vc-detail-row"><span>Limit</span><b>' + money(card.limit, card.currency) + "</b></div>" +
        '<div class="vc-detail-row"><span>' + (card.type === "Credit" ? "Available" : "Balance") + "</span><b>" +
          money(cardAvailable(card), card.currency) + "</b></div>" +
        '<div class="vc-detail-row"><span>Issued</span><b>' + esc(card.issued) + "</b></div>" +
      "</div></div>" +
      '<div class="vc-modal-foot"><span class="vc-foot-note">' + icon("lock", 11) + "CVV is never stored in this demo</span>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-modal-close>Close</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-copy-card="' + esc(card.id) + '">' + icon("copy", 12) + " Copy reference</button>" +
      "</div>"
    );
  }

  /* ---------------- actions ---------------- */

  function afterAction(title, desc) {
    closeModal();
    render();
    ZS.toast(title, desc, "success");
  }

  function handlePersonalFund(cardId) {
    const card = C.personalCard(cardId);
    const input = $("#deskFundAmount");
    const amount = Number(input ? input.value : 0);
    const res = C.fundDebit(cardId, amount);
    if (!res.ok) { ZS.toast("Could not fund card", res.error, "warn"); return; }
    render();
    ZS.toast("Debit card funded", money(res.quote.amount, card.currency) + " · fee " + kes(res.quote.fee) +
      " · email sent to " + signedEmail(), "success");
  }

  function handleDues(cardId) {
    const card = C.personalCard(cardId);
    const res = C.payDues(cardId);
    if (!res.ok) { ZS.toast("Dues not paid", res.error, "warn"); return; }
    render();
    ZS.toast("Dues paid", "KES 5,000 · " + card.network + " ••" + card.masked + " · total " +
      kes(res.quote.total) + " · email sent", "success");
  }

  function handleApprove(claimId) {
    const res = C.approveClaim(claimId);
    if (!res.ok) { ZS.toast("Could not approve", res.error, "warn"); return; }
    render();
    ZS.toast("Expense approved", claimId + " · " + kes(res.quote.total) + " allocated · email sent to employee", "success");
  }

  /* ---------------- form submit ---------------- */

  document.addEventListener("submit", e => {
    const form = e.target.closest("form[data-kind]");
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.kind;
    const err = $("#modalError");
    const fail = msg => {
      if (err) { err.textContent = msg; err.classList.add("show"); }
      else ZS.toast("Check the details", msg, "warn");
    };

    if (kind === "issue-personal") {
      const res = C.issuePersonal({
        network: $("#ipNetwork").value,
        type: $("#ipType").value,
        currency: $("#ipCurrency").value,
        label: $("#ipLabel").value,
        limit: $("#ipLimit").value
      });
      if (!res.ok) return fail(res.error);
      state.selected = res.card.id;
      afterAction("Virtual card issued", res.card.network + " " + res.card.type.toLowerCase() + " · " +
        curry(res.card.currency) + " ••" + res.card.masked + " · email sent");
      return;
    }

    if (kind === "fund-personal") {
      const card = C.personalCard(state.selected);
      if (!card) return fail("Choose a card first.");
      const res = C.fundDebit(card.id, Number($("#fpAmount").value));
      if (!res.ok) return fail(res.error);
      afterAction("Card funded", money(res.quote.amount, card.currency) + " · total " + kes(res.quote.total) +
        " · email sent");
      return;
    }

    if (kind === "pay-dues") {
      const res = C.payDues(form.dataset.card);
      if (!res.ok) return fail(res.error);
      afterAction("Dues paid", "KES 5,000 settled · total from wallet " + kes(res.quote.total) + " · email sent");
      return;
    }

    if (kind === "fund-wallet") {
      const res = C.fundEmployeeWallet($("#fwEmp").value, Number($("#fwAmount").value));
      if (!res.ok) return fail(res.error);
      afterAction("Wallet funded", res.employee.name + " · " + kes(res.amount) + " · both parties emailed");
      return;
    }

    if (kind === "issue-corp") {
      const res = C.issueCorporateCard($("#icEmp").value, {
        network: $("#icNetwork").value,
        type: $("#icType").value,
        currency: $("#icCurrency").value,
        limit: $("#icLimit").value
      });
      if (!res.ok) return fail(res.error);
      afterAction("Corporate card issued", res.card.employeeName + " · " + res.card.network + " " +
        res.card.type.toLowerCase() + " · " + curry(res.card.currency) + " ••" + res.card.masked);
      return;
    }

    if (kind === "fund-debit") {
      const res = C.fundEmployeeDebit($("#fdCard").value, Number($("#fdAmount").value));
      if (!res.ok) return fail(res.error);
      const emp = C.employee(res.card.employeeId);
      afterAction("Debit card funded", res.card.id + (emp ? " · " + emp.name : "") + " · " +
        money(res.quote.amount, res.card.currency) + " · fee " + kes(res.quote.fee));
      return;
    }

    if (kind === "claim") {
      const fileInput = $("#clFile");
      const file = fileInput.files && fileInput.files[0];
      const res = C.submitClaim({
        employeeId: $("#clEmp").value,
        cardId: $("#clCard").value,
        merchant: $("#clMerchant").value,
        amount: Number($("#clAmount").value),
        narration: $("#clNarration").value,
        file: file ? { name: file.name, size: Math.max(1, Math.round(file.size / 1024)) + " KB" } : null
      });
      if (!res.ok) return fail(res.error);
      afterAction("Expense sent to the queue", res.claim.id + " · " + res.claim.employeeName +
        " · receipt and narration attached · approver emailed");
      return;
    }

    if (kind === "reject") {
      const res = C.rejectClaim(form.dataset.claim, $("#rjReason").value);
      if (!res.ok) return fail(res.error);
      afterAction("Claim rejected", form.dataset.claim + " · holder emailed with the reason");
      return;
    }
  });

  /* ---------------- wiring ---------------- */

  document.addEventListener("click", e => {
    const el = e.target.closest(
      "[data-mode],[data-open],[data-modal-close],[data-select-card],[data-freeze-personal]," +
      "[data-personal-fund],[data-personal-dues],[data-card-details],[data-copy-card]," +
      "[data-claim-approve],[data-claim-reject],[data-claim-file],[data-download-claim],[data-mail-clear]"
    );
    if (!el) return;

    if (el.hasAttribute("data-modal-close")) { closeModal(); return; }
    if (el.dataset.mode) {
      state.mode = el.dataset.mode === "corporate" ? "corporate" : "personal";
      render();
      const target = state.mode === "corporate" ? $("#corporatePanel") : $("#personalPanel");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (el.dataset.selectCard) {
      if (el.dataset.ctx === "corporate") return;
      state.selected = el.dataset.selectCard;
      render();
      return;
    }

    if (el.dataset.open) {
      const open = el.dataset.open;
      if (open === "issue-personal") openIssuePersonal();
      else if (open === "fund-wallet") openFundWallet(el.dataset.emp);
      else if (open === "issue-corp") openIssueCorporate(el.dataset.emp);
      else if (open === "fund-debit") openFundDebit(el.dataset.card);
      else if (open === "claim") openClaim(el.dataset.card);
      return;
    }

    if (el.dataset.freezePersonal) {
      const res = C.togglePersonalFreeze(el.dataset.freezePersonal);
      if (!res.ok) { ZS.toast("Could not update card", res.error, "warn"); return; }
      render();
      ZS.toast(res.card.frozen ? "Card frozen" : "Card unfrozen",
        res.card.network + " ••" + res.card.masked + " · email sent", "success");
      return;
    }

    if (el.dataset.personalFund) { handlePersonalFund(el.dataset.personalFund); return; }
    if (el.dataset.personalDues) {
      const card = C.personalCard(el.dataset.personalDues);
      if (card) openDues(card);
      return;
    }
    if (el.dataset.cardDetails) { openCardDetails(el.dataset.cardDetails); return; }
    if (el.dataset.copyCard) {
      const card = C.personalCard(el.dataset.copyCard);
      if (card) ZS.copy(card.id + " · " + card.network + " ••" + card.masked + " · " + curry(card.currency),
        "Card reference copied");
      return;
    }

    if (el.dataset.claimApprove) { handleApprove(el.dataset.claimApprove); return; }
    if (el.dataset.claimReject) { openReject(el.dataset.claimReject); return; }
    if (el.dataset.claimFile) { openProof(el.dataset.claimFile); return; }
    if (el.dataset.downloadClaim) {
      const c = C.claims().find(x => x.id === el.dataset.downloadClaim);
      if (!c) return;
      const body = [
        "BORA PAY · VIRTUAL CARD EXPENSE PROOF (DEMO)",
        "--------------------------------------------",
        "Claim:        " + c.id,
        "Profile:      " + c.employeeName,
        "Card:         " + c.cardLabel,
        "Merchant:     " + c.merchant,
        "Amount:       " + money(c.amount, c.currency) + " (" + kes(c.quote.kes) + ")",
        "Fee 1.5%:     " + kes(c.quote.fee),
        "Forex 3.5%:   " + (c.quote.fx ? kes(c.quote.fx) : "—"),
        "Allocation:   " + kes(c.quote.total),
        "Narration:    " + c.narration,
        "Document:     " + c.file.name + " (" + c.file.size + ")",
        "Status:       " + c.status,
        "",
        "Demo record. No real card was charged and no money moved."
      ].join("\n");
      ZS.downloadFile(c.id + "-proof.txt", body, "text/plain;charset=utf-8");
      return;
    }

    if (el.hasAttribute("data-mail-clear")) {
      ZS.clearMailbox();
      render();
      ZS.toast("Outbox cleared", "Demo email history removed from this browser.", "info");
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && $("#cardsModal").classList.contains("open")) closeModal();
  });

  document.addEventListener("input", e => {
    if (!e.target || e.target.id !== "deskFundAmount") return;
    const card = C.personalCard(state.selected);
    const box = $("#deskQuote");
    if (!card || !box) return;
    const amount = Number(String(e.target.value).replace(/[^\d.]/g, ""));
    box.innerHTML = quoteRows(C.quote(amount || 0, card.currency), card);
  });

  document.addEventListener("zs:mail", () => { renderMail(); renderStats(); });

  const initial = new URLSearchParams(location.search).get("mode");
  if (initial === "corporate") state.mode = "corporate";

  render();
})();
