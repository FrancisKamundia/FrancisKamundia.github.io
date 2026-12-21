/* Bora Law ERP — client portal runtime: one-time link sign-in, matters, shared documents, invoices, trust ledger and messages. */
(function () {
  "use strict";

  const ZS = window.ZS;
  const { $ } = ZS;
  const esc = ZS.esc;
  const h = s => esc(s == null ? "" : s);
  const ic = (n, s) => ZS.icon(n, s || 14);
  const KES = n => ZS.money(Math.round(Number(n) || 0));
  const toast = (title, desc, type) => ZS.toast(title, desc, type || "success");

  const DEMO_VERSION = 4;
  const STORE = ZS.store("lawerp", null);
  const SESSION = ZS.store("lawerpPortal", null);
  const VAT_RATE = 0.16, WHT_RATE = 0.05;
  const STAGE_TONE = { "Intake": "mute", "Conflict check": "rose", "Open": "sky", "Work in progress": "amber", "Hearing": "sand", "Billing": "sky", "Closed": "em" };

  let state = STORE.read();
  let session = SESSION.read();
  let tab = "overview";
  let stkBusy = null;

  /* ---------- dates ---------- */
  const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  function iso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function parseISO(s) { const p = String(s).split("-").map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  const TODAY_ISO = iso(TODAY);
  function daysFrom(s) { return Math.round((parseISO(s) - TODAY) / 86400000); }
  function fmtD(s) { return parseISO(s).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" }); }
  function fmtShort(s) { return parseISO(s).toLocaleDateString("en-KE", { day: "2-digit", month: "short" }); }
  function nowTime() { return new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", hour12: false }); }
  function stamp(dIso) { return fmtD(dIso) + " · " + nowTime(); }
  const rand = n => Math.random().toString(36).slice(2, 2 + n).toUpperCase();

  function sync() {
    const fresh = STORE.read();
    if (fresh) state = fresh;
    return state;
  }
  function save() { STORE.write(state); }
  function badge(text, tone) { return '<span class="badge badge-' + (tone || "mute") + '">' + h(text) + "</span>"; }

  /* ---------- audit chain (same algorithm as the firm workspace) ---------- */
  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      h1 = Math.imul(h1 ^ str.charCodeAt(i), 16777619) >>> 0;
      h2 = (Math.imul(h2, 31) + str.charCodeAt(i)) >>> 0;
    }
    return ((h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")) + (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0"))).padEnd(64, "0").slice(0, 64);
  }
  function auditLine(r) { return [r.seq, r.at, r.actor, r.action, r.detail, r.prevHash].join("|"); }
  let auditQueue = Promise.resolve();
  function appendAudit(action, detail, actorLabel) {
    auditQueue = auditQueue.catch(() => {}).then(async () => {
      sync();
      const list = state.audit;
      const last = list[list.length - 1];
      const rec = {
        seq: list.length + 1,
        at: fmtD(TODAY_ISO) + " · " + nowTime(),
        actor: actorLabel,
        action, detail,
        prevHash: last ? last.hash : "GENESIS",
        hash: ""
      };
      rec.hash = await sha256Hex(auditLine(rec));
      list.push(rec);
      save();
      return rec;
    });
    return auditQueue;
  }
  function portalActor() { return (session && session.email ? session.email : "client") + " · Client portal"; }

  /* ---------- lookups ---------- */
  function firm() { return (state && state.firm) || { name: "Law firm" }; }
  function client() { return state && session ? (state.clients || []).find(c => c.id === session.client) || null : null; }
  function validSession() {
    if (!session || !session.client || !state || !Array.isArray(state.clients)) return false;
    return state.clients.some(c => c.id === session.client);
  }
  function matter(id) { return ((state && state.matters) || []).find(m => m.id === id) || null; }
  function staffName(slug) {
    if (slug === "portal") return "Client portal";
    const s = ((state && state.staff) || []).find(x => x.slug === slug);
    return s ? s.name : "Firm";
  }
  function invites() { return (state && state.portal && state.portal.invites) || []; }
  function activeInvites() {
    return invites().filter(i => !i.revoked && !i.used && !i.usedAt && daysFrom(i.expires) >= 0);
  }
  function normCode(code) { return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function fmtCode(code) { return normCode(code).replace(/(.{4})(?=.)/g, "$1-"); }
  function myMatters() { return ((state && state.matters) || []).filter(m => m.client === session.client); }
  function myDocs() {
    const ids = {};
    myMatters().forEach(m => { ids[m.id] = 1; });
    return ((state && state.docs) || []).filter(d => d.shared && ids[d.matterId]);
  }
  function myInvoices() {
    return ((state && state.invoices) || []).filter(i => i.client === session.client && i.status === "issued");
  }
  function myTrust() { return (((state && state.trust) || {}).txs || []).filter(t => t.client === session.client); }
  function myMessages() {
    const list = (state && state.portal && state.portal.messages) || [];
    return list.filter(m => m.client === session.client).sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
  }
  function myDeadlines() {
    const ids = {};
    myMatters().forEach(m => { ids[m.id] = 1; });
    return ((state && state.deadlines) || []).filter(d => d.matterId && ids[d.matterId]).sort((a, b) => a.date.localeCompare(b.date));
  }
  function invTotals(inv) {
    const sub = (inv.lines || []).reduce((s, l) => s + (Number(l.qty) || 1) * (Number(l.rate) || 0), 0);
    const vat = inv.vat ? Math.round(sub * VAT_RATE) : 0;
    const total = sub + vat;
    const wht = Math.round(sub * WHT_RATE);
    const credited = ((state && state.creditNotes) || []).filter(c => c.invoiceId === inv.id).reduce((s, c) => s + c.amount, 0);
    const paid = (inv.payments || []).reduce((s, p) => s + p.amount, 0);
    const balance = Math.max(0, total - credited - paid);
    return { sub, vat, total, wht, credited, paid, balance };
  }
  function invState(inv) {
    const t = invTotals(inv);
    if (t.balance <= 0) return { key: "paid", label: "Paid", tone: "em" };
    if (daysFrom(inv.due) < 0) return { key: "overdue", label: "Overdue", tone: "rose" };
    return { key: "sent", label: "Due " + fmtShort(inv.due), tone: "sky" };
  }
  function trustBalance() { return myTrust().reduce((s, t) => s + (t.type === "Receipt" ? t.amount : -t.amount), 0); }

  /* ---------- ledger ---------- */
  function postJournal(date, memo, ref, source, lines) {
    const clean = lines.map(l => ({ account: l[0], debit: Math.round(l[1] || 0), credit: Math.round(l[2] || 0) })).filter(l => l.debit || l.credit);
    const dr = clean.reduce((s, l) => s + l.debit, 0);
    const cr = clean.reduce((s, l) => s + l.credit, 0);
    if (!clean.length || Math.abs(dr - cr) > 0.5) return null;
    if (!Array.isArray(state.journals)) state.journals = [];
    const j = { id: "J-" + String(state.seq.journal).padStart(3, "0"), date, memo, ref, source, lines: clean };
    state.seq.journal++;
    state.journals.push(j);
    return j;
  }
  function recordPayment(inv, amount, method, ref, date) {
    const t0 = invTotals(inv);
    const amt = Math.min(Math.round(amount), t0.balance);
    if (amt <= 0) return null;
    const rid = "QK" + rand(10).replace(/[^A-Z0-9]/g, "7").slice(0, 8);
    const p = { id: rid, method, amount: amt, ref: ref || "", date: date || TODAY_ISO, at: fmtD(date || TODAY_ISO) + " · " + nowTime() };
    inv.payments = inv.payments || [];
    inv.payments.push(p);
    postJournal(p.date, "Receipt — " + inv.id + " " + method, inv.id, "Receipt", [["1010", amt], ["1200", 0, amt]]);
    const c = client();
    ZS.notify((c && c.email) || session.email || ZS.profileEmail(), "Payment received — " + inv.id, "We received " + KES(amt) + " via " + method + " (ref " + rid + ").", "receipt");
    return p;
  }

  /* ---------- small view helpers ---------- */
  function dlBadge(date) {
    const n = daysFrom(date);
    if (n < 0) return badge("Overdue " + (-n) + "d", "rose");
    if (n === 0) return badge("Today", "rose");
    if (n === 1) return badge("Tomorrow", "amber");
    if (n <= 7) return badge("In " + n + " days", "amber");
    return badge("In " + n + " days", "sky");
  }
  function kpi(icon, label, value, sub, cls) {
    return '<div class="lp-kpi' + (cls ? " " + cls : "") + '"><span class="k">' + ic(icon, 12) + " " + h(label) + "</span><b>" + h(value) + "</b><small>" + h(sub) + "</small></div>";
  }
  function dateRow(d) {
    const m = matter(d.matterId);
    return '<div class="lp-row"><span class="lp-row-ic">' + ic("calendar", 14) + '</span><div class="lp-row-main"><b>' + h(d.title) + " · " + h(d.kind) + "</b><span>" +
      h(m ? m.id + " · " + m.title : "Firm-wide") + (d.court ? " · " + h(d.court) : "") + " · " + fmtD(d.date) + "</span></div>" + dlBadge(d.date) + "</div>";
  }
  function openLpModal(title, body, foot, wide) {
    const t = $("#lpMTitle"), b = $("#lpMBody"), f = $("#lpMFoot"), m = $("#lpModal");
    if (!t || !b || !f || !m) return;
    t.textContent = title;
    b.innerHTML = body;
    f.innerHTML = foot || "";
    m.classList.toggle("modal-wide", !!wide);
    ZS.openOverlay(m);
  }
  function closeLpModal() { ZS.closeOverlay("#lpModal"); }

  /* ---------- gate + sign in ---------- */
  function gateHTML() {
    return '<section class="lp-signin">' +
      '<div class="lp-signin-head"><span class="lp-chip">' + ic("shield", 13) + " Bora Law ERP · Client portal</span>" +
      '<h1 class="serif">The portal is <em>not linked yet.</em></h1>' +
      "<p>This browser has no firm workspace yet. Open the firm workspace once to seed the demo firm and its one-time links, then come back here.</p></div>" +
      '<div class="lp-gate-actions"><a class="btn btn-solid btn-lg btn-block" href="lawerp.html">' + ic("briefcase", 15) + " Open the firm workspace</a></div>" +
      '<p class="lp-fine">Interactive demo — demo data only, stored in this browser.</p>' +
      "</section>";
  }
  function signinHTML() {
    const list = activeInvites();
    const demo = list.length
      ? '<div class="lp-demo"><span class="lp-demo-k">Demo helper</span><div class="lp-demo-list">' + list.map(i => {
          const c = state.clients.find(x => x.id === i.client);
          return '<button type="button" class="lp-demo-item" data-act="lp-fill-code" data-code="' + h(fmtCode(i.code)) + '"><span>' + h(c ? c.name : "Client") + "</span><code>" + h(fmtCode(i.code)) + "</code>" + badge("Use", "em") + "</button>";
        }).join("") + '</div><p class="lp-demo-note">One-time links issued in the firm workspace appear here while they are active. Each link works once and expires after 7 days.</p></div>'
      : '<div class="lp-demo"><span class="lp-demo-k">Demo helper</span><p class="lp-demo-note">No active one-time links right now. Open the <a href="lawerp.html?view=portal">firm workspace → Client portal</a>, issue a link for a client, then come back here. Links expire after 7 days and stop working once used.</p></div>';
    return '<section class="lp-signin">' +
      '<div class="lp-signin-head"><span class="lp-chip">' + ic("shield", 13) + " " + h(firm().name) + " · Client portal</span>" +
      '<h1 class="serif">Your matter, <em>in your hands.</em></h1>' +
      "<p>Enter the one-time sign-in link the firm sent you. No password to remember — the link signs you in once, then stops working.</p></div>" +
      '<form class="lp-signin-form" id="lpSigninForm" novalidate>' +
        '<div class="field"><label class="label" for="lpCode">One-time link code</label>' +
          '<input class="input lp-code-input" id="lpCode" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="XXXX-XXXX-XXXX" aria-describedby="lpCodeErr">' +
          '<div class="field-err" id="lpCodeErr"></div></div>' +
        '<button type="submit" class="btn btn-solid btn-lg btn-block" id="lpSigninSubmit">' + ic("log-in", 15) + ' <span id="lpSigninLabel">Continue to portal</span></button>' +
      "</form>" +
      '<ul class="lp-signin-points">' +
        "<li>" + ic("briefcase", 13) + " Matters and key dates on your file</li>" +
        "<li>" + ic("file", 13) + " Documents the firm has chosen to share with you</li>" +
        "<li>" + ic("receipt", 13) + " Invoices, eTIMS receipts and M-PESA payment</li>" +
        "<li>" + ic("message", 13) + " A message thread straight to the firm</li>" +
      "</ul>" +
      demo +
      '<p class="lp-fine">Interactive demo — no real money moves. Links are issued from the firm workspace and stored only in this browser.</p>' +
      "</section>";
  }
  async function redeem(rawCode) {
    sync();
    if (!state || state.version !== DEMO_VERSION) { render(); return; }
    const code = normCode(rawCode);
    const errEl = $("#lpCodeErr"), input = $("#lpCode"), btn = $("#lpSigninSubmit"), lbl = $("#lpSigninLabel");
    function fail(msg) {
      if (input) input.classList.add("bad");
      if (errEl) { errEl.textContent = msg; errEl.classList.add("show"); }
      if (btn) { btn.disabled = false; btn.classList.remove("loading"); }
      if (lbl) lbl.textContent = "Continue to portal";
      if (input) input.focus();
    }
    if (!code) { fail("Enter the one-time link code from the firm's email, or paste the whole link."); return; }
    if (btn) { btn.disabled = true; btn.classList.add("loading"); }
    if (lbl) lbl.textContent = "Checking link";
    const list = invites();
    const inv = list.find(i => normCode(i.code) === code);
    await new Promise(r => setTimeout(r, 320));
    if (!inv) { fail("That code is not recognised. Check the code or ask the firm to send a new one-time link."); return; }
    if (inv.revoked) { fail("This link was revoked by the firm. Ask the firm for a new one-time link."); return; }
    if (inv.used || inv.usedAt) { fail("This link has already been used. One-time links stop working after the first sign-in — ask the firm for a new one."); return; }
    if (daysFrom(inv.expires) < 0) { fail("This link expired on " + fmtD(inv.expires) + ". Ask the firm for a new one-time link."); return; }
    const c = state.clients.find(x => x.id === inv.client);
    if (!c) { fail("The client record for this link could not be found."); return; }
    inv.used = true;
    inv.usedAt = stamp(TODAY_ISO);
    const email = inv.email || c.email || "";
    const sess = { code: fmtCode(inv.code), invite: inv.id, client: c.id, email, since: Date.now(), signedInAt: inv.usedAt };
    save();
    SESSION.write(sess);
    session = sess;
    await appendAudit("Portal sign-in", "One-time link used · " + c.name + " · " + email + " · expires " + fmtD(inv.expires), email + " · Client portal");
    tab = "overview";
    render();
    toast("Signed in", c.name + " · one-time link used " + inv.usedAt);
  }
  function signOut() {
    SESSION.write(null);
    session = null;
    tab = "overview";
    try {
      const url = new URL(location.href);
      url.searchParams.delete("code");
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) { /* history is optional */ }
    render();
    toast("Signed out", "The one-time link cannot be reused — ask the firm for a new link to sign in again.", "info");
  }

  /* ---------- shell ---------- */
  function shellHTML() {
    const c = client();
    const tabs = [
      ["overview", "Overview", "grid"],
      ["matters", "Matters", "briefcase"],
      ["documents", "Documents", "file"],
      ["invoices", "Invoices", "receipt"],
      ["trust", "Trust account", "bank"],
      ["messages", "Messages", "message"]
    ];
    const body = tab === "matters" ? tabMatters()
      : tab === "documents" ? tabDocuments()
      : tab === "invoices" ? tabInvoices()
      : tab === "trust" ? tabTrust()
      : tab === "messages" ? tabMessages()
      : tabOverview();
    return '<div class="lp-shell">' +
      '<div class="lp-head">' +
        '<div class="lp-head-main">' +
          '<span class="lp-chip">' + ic("shield", 13) + " Client portal · " + h(firm().name) + "</span>" +
          '<h1 class="serif">Welcome, ' + h(c.contact || c.name) + ".</h1>" +
          '<p class="lp-head-sub">' + h(c.name) + " · signed in with a one-time link" + (session.signedInAt ? " on " + h(session.signedInAt) : "") + ". You only see matters, documents, invoices and messages that belong to " + h(c.name) + ".</p>" +
        "</div>" +
        '<div class="lp-head-actions">' +
          '<span class="lp-session">' + ic("user", 13) + " " + h(session.email || c.email || "") + "</span>" +
          '<button type="button" class="btn btn-line btn-sm" data-act="lp-signout">' + ic("log-out", 13) + " Sign out</button>" +
        "</div>" +
      "</div>" +
      '<div class="lp-tabs" role="tablist" aria-label="Portal sections">' +
        tabs.map(t => '<button type="button" class="lp-tab' + (tab === t[0] ? " on" : "") + '" role="tab" aria-selected="' + (tab === t[0] ? "true" : "false") + '" data-act="lp-tab" data-tab="' + t[0] + '">' + ic(t[2], 14) + " " + t[1] + "</button>").join("") +
      "</div>" +
      '<div class="lp-body">' + body + "</div>" +
      '<p class="lp-fine">Demo: payments are simulated in this browser — no real money moves. A receipt, a double-entry journal and an audit entry are written to the firm workspace exactly as they would be in production.</p>' +
      "</div>";
  }

  /* ---------- overview ---------- */
  function tabOverview() {
    const ms = myMatters(), openMs = ms.filter(m => m.stage !== "Closed");
    const invs = myInvoices(), due = invs.filter(i => invTotals(i).balance > 0);
    const outstanding = due.reduce((s, i) => s + invTotals(i).balance, 0);
    const docs = myDocs(), tb = trustBalance();
    const kpis = '<div class="lp-kpis">' +
      kpi("briefcase", "Open matters", String(openMs.length), ms.length + " on file") +
      kpi("receipt", "Outstanding invoices", KES(outstanding), due.length ? due.length + " awaiting payment" : "Nothing outstanding", outstanding > 0 ? "warn" : "") +
      kpi("file", "Shared documents", String(docs.length), "Chosen by the firm for you") +
      kpi("bank", "Trust balance", KES(tb), "Held in the firm's client account") +
      "</div>";

    const dls = myDeadlines().filter(d => daysFrom(d.date) >= 0).slice(0, 5);
    const datesPanel = '<div class="lp-panel"><div class="lp-panel-head"><div><b>Next key dates</b><span>Hearings and filing deadlines on your matters</span></div>' + badge(dls.length ? dls.length + " upcoming" : "None", dls.length ? "sky" : "mute") + "</div>" +
      (dls.length ? '<div class="lp-list lp-list-flat">' + dls.map(dateRow).join("") + "</div>" : '<div class="lp-empty">No upcoming dates on your matters.</div>') + "</div>";

    const duePanel = '<div class="lp-panel"><div class="lp-panel-head"><div><b>Invoices awaiting payment</b><span>Pay by M-PESA STK Push or bank transfer</span></div>' + badge(due.length ? due.length + " open" : "Clear", due.length ? "amber" : "em") + "</div>" +
      (due.length ? '<div class="lp-list lp-list-flat">' + due.map(inv => {
        const st = invState(inv), t = invTotals(inv);
        return '<div class="lp-row"><span class="lp-row-ic">' + ic("receipt", 14) + '</span><div class="lp-row-main"><b>' + h(inv.id) + " · " + KES(t.balance) + " due</b><span>" +
          h(matter(inv.matterId) ? matter(inv.matterId).id + " · " + matter(inv.matterId).title : "—") + " · due " + fmtD(inv.due) + "</span></div>" +
          badge(st.label, st.tone) +
          '<button type="button" class="btn btn-solid btn-xs" data-act="lp-open-invoices" data-id="' + h(inv.id) + '">View &amp; pay</button></div>';
      }).join("") + "</div>" : '<div class="lp-empty">No invoices are awaiting payment. Thank you.</div>') + "</div>";

    const msgs = myMessages().slice(-2).reverse();
    const msgRows = msgs.length
      ? '<div class="lp-list lp-list-flat">' + msgs.map(m =>
          '<div class="lp-row"><span class="lp-row-ic">' + ic(m.from === "firm" ? "send" : "message", 14) + '</span><div class="lp-row-main"><b>' + h(m.author || (m.from === "firm" ? "Firm" : "You")) + " " + (m.from === "firm" ? badge("Firm", "em") : badge("You", "mute")) + "</b><span>" + h(m.text) + "</span></div></div>").join("") + "</div>"
      : '<div class="lp-empty">No messages yet — start a thread from the Messages tab.</div>';

    const f = firm();
    const contactPanel = '<div class="lp-panel"><div class="lp-panel-head"><div><b>Your firm</b><span>How to reach the team</span></div></div>' +
      '<div class="lp-panel-body"><div class="lp-contact">' +
        "<div><span>Firm</span><b>" + h(f.name) + "</b></div>" +
        "<div><span>Email</span><b>" + h(f.email || "—") + "</b></div>" +
        "<div><span>Phone</span><b>" + h(f.phone || "—") + "</b></div>" +
        "<div><span>Address</span><b>" + h(f.address || "—") + "</b></div>" +
      "</div>" +
      '<button type="button" class="btn btn-line btn-sm" style="margin-top:12px" data-act="lp-tab" data-tab="messages">' + ic("message", 13) + " Message the firm</button>" +
      "</div></div>";

    return kpis +
      '<div class="lp-grid-2">' +
        '<div class="lp-stack">' + datesPanel + '<div class="lp-panel"><div class="lp-panel-head"><div><b>Recent messages</b><span>Your thread with the firm</span></div><button type="button" class="btn btn-ghost btn-xs" data-act="lp-tab" data-tab="messages">Open thread</button></div>' + msgRows + "</div></div>" +
        '<div class="lp-stack">' + duePanel + contactPanel + "</div>" +
      "</div>";
  }

  /* ---------- matters ---------- */
  function matterCard(m) {
    const docs = myDocs().filter(d => d.matterId === m.id);
    const dls = ((state.deadlines) || []).filter(d => d.matterId === m.id).sort((a, b) => a.date.localeCompare(b.date));
    const tl = [{ date: m.opened, text: "Matter opened", kind: "open" }];
    (m.filings || []).forEach(f => tl.push({ date: f.date, text: f.title + (f.ref ? " · " + f.ref : ""), kind: "filing" }));
    docs.forEach(d => tl.push({ date: d.sharedAt || d.date, text: "Document shared: " + d.name, kind: "doc" }));
    tl.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const meta = [
      ic("user", 12) + " " + h(staffName(m.advocate)),
      ic("layers", 12) + " " + h(m.practice),
      m.court ? ic("bank", 12) + " " + h(m.court.name + " · " + m.court.caseNo) : ""
    ].filter(Boolean).join("");
    const datesHTML = dls.length
      ? '<div class="lp-list lp-list-flat">' + dls.map(d => '<div class="lp-row"><span class="lp-row-ic">' + ic(d.kind === "Hearing" ? "clock" : "calendar", 13) + '</span><div class="lp-row-main"><b>' + h(d.title) + " · " + h(d.kind) + "</b><span>" + fmtD(d.date) + (d.court ? " · " + h(d.court) : "") + "</span></div>" + dlBadge(d.date) + "</div>").join("") + "</div>"
      : '<div class="lp-empty">No dates scheduled.</div>';
    const tlHTML = '<div class="lp-tl">' + tl.map(e => '<div class="lp-tl-item ' + e.kind + '"><b>' + h(e.text) + "</b><span>" + fmtD(e.date) + "</span></div>").join("") + "</div>";
    return '<article class="lp-matter">' +
      '<div class="lp-matter-head"><div><span class="lp-matter-id">' + h(m.id) + " · " + h(m.practice) + "</span><h3>" + h(m.title) + '</h3><div class="lp-matter-meta">' + meta + "</div></div>" +
        '<div class="lp-matter-side">' + badge(m.stage, STAGE_TONE[m.stage] || "mute") + "</div></div>" +
      '<div class="lp-matter-body">' +
        "<div>" + (m.description ? '<p class="lp-desc">' + h(m.description) + "</p>" : "") +
          '<div class="lp-sec-title">' + ic("calendar", 12) + "Key dates (" + dls.length + ")</div>" + datesHTML + "</div>" +
        "<div>" + (docs.length ? '<div class="lp-sec-title">' + ic("file", 12) + "Documents shared (" + docs.length + ")</div>" +
          '<div class="lp-list lp-list-flat">' + docs.map(d => '<div class="lp-row"><span class="lp-row-ic">' + ic("file", 13) + '</span><div class="lp-row-main"><b>' + h(d.name) + "</b><span>v" + d.version + " · " + h(d.type) + " · " + fmtD(d.sharedAt || d.date) + "</span></div>" +
            '<button type="button" class="btn btn-line btn-xs" data-act="lp-doc-view" data-id="' + d.id + '">View</button></div>').join("") + "</div>" : "") +
          '<div class="lp-sec-title">' + ic("activity", 12) + "Matter timeline</div>" + tlHTML + "</div>" +
      "</div></article>";
  }
  function tabMatters() {
    const ms = myMatters().slice().sort((a, b) => String(b.opened).localeCompare(String(a.opened)));
    if (!ms.length) return '<div class="lp-panel"><div class="lp-empty">No matters have been opened for ' + h(client().name) + " yet.</div></div>";
    return '<div class="lp-sec-title" style="margin-top:2px">' + ic("briefcase", 12) + "Matters on your file (" + ms.length + ")</div>" + ms.map(matterCard).join("");
  }

  /* ---------- documents ---------- */
  function tabDocuments() {
    const docs = myDocs().slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const ms = myMatters();
    const list = docs.length
      ? docs.map(d => '<div class="lp-doc"><span class="lp-row-ic">' + ic("file", 14) + '</span><div class="lp-doc-main"><b>' + h(d.name) + "</b><span>v" + d.version + " · " + h(d.type) + " · " +
          h(matter(d.matterId) ? matter(d.matterId).id + " · " + matter(d.matterId).title : "—") + " · " + fmtD(d.sharedAt || d.date) + " · " + h(d.size) + (d.owner === "portal" ? " · uploaded by you" : "") + "</span></div>" +
          '<div class="lp-doc-actions"><button type="button" class="btn btn-line btn-xs" data-act="lp-doc-view" data-id="' + d.id + '">' + ic("eye", 12) + " View</button>" +
          '<button type="button" class="btn btn-line btn-xs" data-act="lp-doc-download" data-id="' + d.id + '">' + ic("download", 12) + " Download</button></div></div>").join("")
      : '<div class="lp-empty">No documents have been shared with your portal yet. Anything the firm shares will appear here.</div>';
    const upload = '<form class="lp-upload" id="lpUploadForm" novalidate>' +
      '<div class="lp-panel-head" style="padding:0 0 10px;border-bottom:0"><div><b>Send a document to the firm</b><span>It is filed against your matter and appears in the firm workspace immediately</span></div>' + badge("Demo — stored in this browser", "sand") + "</div>" +
      '<div class="lp-form-grid">' +
        '<div class="field span2"><label class="label" for="lpUpFile">File <small>optional — metadata only, nothing leaves this device</small></label><input class="input" id="lpUpFile" type="file" style="padding:8px 10px;height:auto"></div>' +
        '<div class="field"><label class="label" for="lpUpName">Document name</label><input class="input" id="lpUpName" placeholder="e.g. Signed_witness_statement.pdf"></div>' +
        '<div class="field"><label class="label" for="lpUpMatter">Matter</label><select class="select" id="lpUpMatter"><option value="">— Pick a matter —</option>' +
          ms.map(m => '<option value="' + h(m.id) + '">' + h(m.id + " · " + m.title) + "</option>").join("") + "</select></div>" +
        '<div class="field span2"><label class="label" for="lpUpNote">Note for the firm <small>optional</small></label><input class="input" id="lpUpNote" placeholder="e.g. Signed copy as discussed"></div>' +
      "</div>" +
      '<div class="lp-form-actions"><button type="submit" class="btn btn-solid btn-sm" id="lpUploadBtn">' + ic("upload", 13) + " Upload to " + h(firm().name) + "</button></div>" +
      "</form>";
    return '<div class="lp-panel"><div class="lp-panel-head"><div><b>Shared documents</b><span>Only documents the firm has released to your portal</span></div>' + badge(docs.length + " shared", docs.length ? "em" : "mute") + "</div>" +
      (docs.length ? list : '<div class="lp-empty">No documents have been shared with your portal yet. Anything the firm shares will appear here.</div>') + "</div>" +
      upload;
  }
  function downloadDoc(docId) {
    sync();
    const d = myDocs().find(x => x.id === docId);
    if (!d) return;
    const m = matter(d.matterId);
    const text = "Bora Law ERP — client portal document (demo copy)\n" +
      d.name + "\nMatter: " + (m ? m.id + " · " + m.title : "—") + "\nVersion: v" + d.version + " · Shared " + fmtD(d.sharedAt || d.date) + "\n\n" +
      (d.text || "The file content is not stored in this demo.");
    ZS.downloadFile(d.name.replace(/\.[^.]+$/, "") + ".txt", text, "text/plain");
  }
  function openDocView(docId) {
    sync();
    const d = myDocs().find(x => x.id === docId);
    if (!d) { toast("Not available", "That document is not shared with your portal.", "warn"); return; }
    const m = matter(d.matterId);
    const body = '<div class="lp-dl">' +
      "<div><span>Matter</span><b>" + h(m ? m.id + " · " + m.title : "—") + "</b></div>" +
      "<div><span>Type</span><b>" + h(d.type) + "</b></div>" +
      "<div><span>Version</span><b>v" + d.version + "</b></div>" +
      "<div><span>Shared</span><b>" + fmtD(d.sharedAt || d.date) + "</b></div>" +
      "<div><span>Size</span><b>" + h(d.size) + "</b></div>" +
      "<div><span>Uploaded by</span><b>" + h(d.owner === "portal" ? "You (client portal)" : staffName(d.owner)) + "</b></div>" +
      "</div>" +
      '<div class="lp-sec-title">' + ic("file", 12) + "Document preview</div>" +
      (d.text ? '<div class="lp-doc-text">' + h(d.text) + "</div>" : '<div class="lp-empty lp-empty-box">' + (d.owner === "portal" ? "Uploaded from the client portal — the file itself stays on your device in this demo." : "No text preview is stored for this document.") + "</div>") +
      '<div class="lp-sec-title">' + ic("layers", 12) + "Version history</div>" +
      '<div class="lp-list">' + (d.versions || []).slice().reverse().map(v =>
        '<div class="lp-row"><span class="lp-row-ic">' + ic("file", 13) + '</span><div class="lp-row-main"><b>v' + v.v + " · " + h(v.by === "portal" ? "You (client portal)" : staffName(v.by)) + "</b><span>" + h(v.note || "Uploaded") + '</span></div><em class="lp-row-end">' + fmtShort(v.at) + "</em></div>").join("") + "</div>";
    const foot = '<button type="button" class="btn btn-line btn-sm" data-act="lp-doc-download" data-id="' + d.id + '">' + ic("download", 13) + " Download</button>" +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="lp-close-modal">Close</button>';
    openLpModal(d.name, body, foot, true);
  }
  async function uploadDoc() {
    sync();
    if (!validSession()) { render(); return; }
    const nameEl = $("#lpUpName"), fileEl = $("#lpUpFile"), matterEl = $("#lpUpMatter"), noteEl = $("#lpUpNote");
    const file = fileEl && fileEl.files && fileEl.files[0];
    const name = ((nameEl ? nameEl.value : "") || "").trim() || (file ? file.name : "");
    const matterId = matterEl ? matterEl.value : "";
    const note = ((noteEl ? noteEl.value : "") || "").trim();
    const fail = msg => { toast("Document not uploaded", msg, "warn"); };
    if (!name) { fail("Pick a file or type a document name."); if (nameEl) nameEl.focus(); return; }
    if (!matterId) { fail("Pick the matter this document belongs to."); if (matterEl) matterEl.focus(); return; }
    const m = matter(matterId);
    if (!m || m.client !== session.client) { fail("That matter is not on your file."); return; }
    const c = client();
    const byName = c ? (c.contact || c.name) : "Client";
    const size = file ? (file.size > 1048576 ? (file.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(file.size / 1024)) + " KB") : "120 KB";
    const d = {
      id: "doc" + state.seq.doc++, name, matterId, type: "Correspondence", version: 1, owner: "portal", date: TODAY_ISO, size, shared: true, sharedAt: TODAY_ISO, text: "",
      versions: [{ v: 1, at: TODAY_ISO, by: "portal", note: note || "Uploaded from the client portal" }],
      activity: [{ at: TODAY_ISO, by: "portal", text: "Uploaded version 1 from the client portal" }]
    };
    state.docs.unshift(d);
    save();
    await appendAudit("Portal document uploaded", d.id + " · " + name + " · " + m.id + " · " + m.title + " · by " + byName, portalActor());
    ZS.notify(firm().email || state.firm.email, "Document uploaded to portal — " + name, byName + " (" + (c ? c.name : "") + ") uploaded " + name + " to " + m.id + " · " + m.title + ".", "portal");
    render();
    toast("Document sent to the firm", name + " · " + m.id + " · filed in Documents");
  }

  /* ---------- invoices ---------- */
  function invoiceCard(inv) {
    const st = invState(inv), t = invTotals(inv), m = matter(inv.matterId);
    const lines = (inv.lines || []).map(l => "<tr><td>" + h(l.desc) + '</td><td class="num">' + l.qty + '</td><td class="num">' + KES(l.rate) + '</td><td class="num">' + KES(l.qty * l.rate) + "</td></tr>").join("");
    const pays = (inv.payments || []).slice().reverse();
    const etims = inv.etims
      ? '<div class="lp-etims"><span class="qr">' + ZS.qrSvg(inv.etims.payload, 92) + "</span><div><b>" + h(inv.etims.control) + "</b><span>eTIMS control number · stamped " + h(inv.etims.at) + ". The QR carries the KRA invoice verification payload (simulated in this demo).</span></div></div>"
      : '<div class="lp-etims"><div><b>eTIMS control number pending</b><span>The firm is stamping this invoice with KRA eTIMS. It will appear here as soon as it is issued.</span></div></div>';
    const pay = t.balance > 0
      ? '<div class="lp-pay"><b>' + ic("smartphone", 13) + " Pay " + KES(t.balance) + " from this portal</b>" +
          '<div class="lp-pay-grid"><div class="field"><label class="label" for="lpPhone-' + h(inv.id) + '">M-PESA phone</label>' +
          '<input class="input lp-phone" id="lpPhone-' + h(inv.id) + '" inputmode="tel" value="' + h((client() && client().phone) || "") + '" placeholder="+254 7xx xxx xxx"></div>' +
          '<button type="button" class="btn btn-solid btn-sm" data-act="lp-pay-stk" data-id="' + h(inv.id) + '">' + ic("smartphone", 13) + " Pay with M-PESA</button></div>" +
          '<div class="lp-pay-alt"><button type="button" class="btn btn-line btn-xs" data-act="lp-pay-bank" data-id="' + h(inv.id) + '">' + ic("bank", 12) + " Pay by bank transfer</button>" +
          '<span class="lp-pay-note">Demo — STK Push and bank transfer are simulated in this browser; no real money moves.</span></div></div>'
      : '<div class="lp-paid-note">' + ic("check-circle", 14) + " Paid in full — thank you. A receipt was issued for every payment below.</div>";
    const payList = pays.length
      ? '<div class="lp-sec-title">' + ic("wallet", 12) + "Payments (" + pays.length + ")</div>" +
        '<div class="lp-list lp-list-flat">' + pays.map(p =>
          '<div class="lp-row"><span class="lp-row-ic">' + ic(String(p.method || "").indexOf("M-PESA") !== -1 ? "smartphone" : "bank", 13) + '</span><div class="lp-row-main"><b>' + KES(p.amount) + " · " + h(p.method) + "</b><span>Ref " + h(p.id) + " · " + fmtD(p.date) + (p.ref ? " · " + h(p.ref) : "") + "</span></div>" + badge("Received", "em") + "</div>").join("") + "</div>"
      : "";
    return '<section class="lp-inv" id="lp-inv-' + h(inv.id) + '">' +
      '<div class="lp-inv-head"><div><span class="lp-matter-id">' + h(inv.id) + "</span><b>" + h(m ? m.id + " · " + m.title : "—") + "</b><span>Issued " + fmtD(inv.date) + " · due " + fmtD(inv.due) + "</span></div>" +
        '<div class="lp-inv-side">' + badge(st.label, st.tone) + '<button type="button" class="btn btn-line btn-xs" data-act="lp-inv-download" data-id="' + h(inv.id) + '">' + ic("download", 12) + " Download</button></div></div>" +
      '<div class="lp-inv-body">' +
        "<div>" +
          '<div class="table-wrap"><table class="lp-table"><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>' + lines + "</tbody></table></div>" +
          '<div class="lp-totals">' +
            '<div class="lp-total-row"><span>Subtotal</span><b>' + KES(t.sub) + "</b></div>" +
            (inv.vat ? '<div class="lp-total-row"><span>VAT @ 16%</span><b>' + KES(t.vat) + "</b></div>" : '<div class="lp-total-row"><span>VAT</span><b>Not charged</b></div>') +
            '<div class="lp-total-row grand"><span>Total</span><b>' + KES(t.total) + "</b></div>" +
            (t.credited ? '<div class="lp-total-row"><span>Credit notes</span><b>−' + KES(t.credited) + "</b></div>" : "") +
            '<div class="lp-total-row"><span>Paid</span><b>' + KES(t.paid) + "</b></div>" +
            '<div class="lp-total-row grand"><span>Balance due</span><b>' + KES(t.balance) + "</b></div>" +
          "</div>" +
        "</div>" +
        "<div>" + etims + pay + payList + "</div>" +
      "</div></section>";
  }
  function tabInvoices() {
    const invs = myInvoices().slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    if (!invs.length) return '<div class="lp-panel"><div class="lp-empty">No issued invoices for ' + h(client().name) + " yet.</div></div>";
    const due = invs.filter(i => invTotals(i).balance > 0).reduce((s, i) => s + invTotals(i).balance, 0);
    return '<div class="lp-inv-summary"><div><span>Invoices issued</span><b>' + invs.length + '</b></div><div><span>Outstanding balance</span><b>' + KES(due) + "</b></div><div><span>Awaiting payment</span><b>" + invs.filter(i => invTotals(i).balance > 0).length + "</b></div></div>" +
      invs.map(invoiceCard).join("");
  }
  function downloadInvoice(invId) {
    sync();
    const inv = myInvoices().find(i => i.id === invId);
    if (!inv) return;
    const t = invTotals(inv), c = client(), m = matter(inv.matterId), f = firm();
    const lines = [
      "Bora Law ERP — tax invoice (demo copy)",
      f.name || "", "KRA PIN " + (f.kraPin || "—"), "",
      "Invoice: " + inv.id,
      "Issued: " + fmtD(inv.date) + " · Due: " + fmtD(inv.due),
      "Bill to: " + (c ? c.name : ""),
      "Matter: " + (m ? m.id + " · " + m.title : "—"), "",
      "Description | Qty | Rate | Amount"
    ];
    (inv.lines || []).forEach(l => lines.push(l.desc + " | " + l.qty + " | " + KES(l.rate) + " | " + KES(l.qty * l.rate)));
    lines.push("", "Subtotal: " + KES(t.sub));
    if (inv.vat) lines.push("VAT @ 16%: " + KES(t.vat));
    lines.push("Total: " + KES(t.total), "Paid: " + KES(t.paid), "Balance due: " + KES(t.balance));
    if (inv.etims) lines.push("", "eTIMS control number: " + inv.etims.control + " (stamped " + inv.etims.at + ")");
    lines.push("", "Demo copy — no real money moves.");
    ZS.downloadFile(inv.id + ".txt", lines.join("\n"), "text/plain");
  }
  function stkPay(invId) {
    sync();
    if (!validSession()) { render(); return; }
    if (stkBusy) { toast("Payment already in flight", "Wait for the open M-PESA prompt to finish.", "info"); return; }
    const inv = state.invoices.find(i => i.id === invId && i.client === session.client && i.status === "issued");
    if (!inv) { render(); return; }
    const phoneEl = $("#lpPhone-" + invId);
    const phone = (phoneEl ? phoneEl.value : "").trim();
    if (!/^\+?\d[\d\s-]{8,14}$/.test(phone)) { toast("Phone needed", "Enter a valid M-PESA number, e.g. 0722 301 440.", "warn"); if (phoneEl) phoneEl.focus(); return; }
    const bal = invTotals(inv).balance;
    if (bal <= 0) { render(); return; }
    stkBusy = invId;
    const btn = document.querySelector('[data-act="lp-pay-stk"][data-id="' + invId + '"]');
    if (btn) { btn.disabled = true; btn.innerHTML = ic("smartphone", 13) + " STK Push sent — waiting for PIN…"; }
    toast("STK Push sent", "Prompt delivered to " + phone + " for " + KES(bal) + ".", "info");
    setTimeout(async () => {
      stkBusy = null;
      sync();
      if (!state || !validSession()) { render(); return; }
      const cur = state.invoices.find(i => i.id === invId);
      if (!cur || cur.status !== "issued") { render(); return; }
      const b = invTotals(cur).balance;
      if (b <= 0) { render(); return; }
      const p = recordPayment(cur, b, "M-PESA STK Push", "");
      save();
      if (p) await appendAudit("Portal payment", cur.id + " · " + KES(p.amount) + " via M-PESA STK Push · ref " + p.id + " · journal posted", portalActor());
      render();
      if (p) toast("Payment received", cur.id + " · " + KES(p.amount) + " · receipt " + p.id + (cur.etims ? " · eTIMS " + cur.etims.control : ""));
    }, 1600);
  }
  async function bankPay(invId) {
    sync();
    if (!validSession()) { render(); return; }
    const inv = state.invoices.find(i => i.id === invId && i.client === session.client && i.status === "issued");
    if (!inv) { render(); return; }
    const b = invTotals(inv).balance;
    if (b <= 0) { render(); return; }
    const p = recordPayment(inv, b, "Bank transfer", "Portal transfer " + rand(4));
    save();
    if (p) await appendAudit("Portal payment", inv.id + " · " + KES(p.amount) + " via Bank transfer · ref " + p.id + " · journal posted", portalActor());
    render();
    if (p) toast("Bank transfer recorded", inv.id + " · " + KES(p.amount) + " · receipt " + p.id);
  }

  /* ---------- trust ---------- */
  function tabTrust() {
    const txs = myTrust().slice().sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
    const receipts = txs.filter(t => t.type === "Receipt").reduce((s, t) => s + t.amount, 0);
    const payments = txs.filter(t => t.type !== "Receipt").reduce((s, t) => s + t.amount, 0);
    const rows = txs.length
      ? '<div class="table-wrap"><table class="lp-table"><thead><tr><th>Date</th><th>Ref</th><th>Type</th><th>Description</th><th class="num">In (KES)</th><th class="num">Out (KES)</th><th>Status</th></tr></thead><tbody>' +
        txs.map(t => "<tr><td>" + fmtD(t.date) + '</td><td><span class="lp-mono">' + h(t.id) + "</span></td><td>" + badge(t.type, t.type === "Receipt" ? "sky" : "amber") + "</td><td>" + h(t.desc) + "</td>" +
          '<td class="num">' + (t.type === "Receipt" ? KES(t.amount) : "—") + '</td><td class="num">' + (t.type !== "Receipt" ? KES(t.amount) : "—") + "</td>" +
          "<td>" + (t.cleared ? badge("Cleared", "em") : badge("Pending", "amber")) + "</td></tr>").join("") +
        "</tbody></table></div>"
      : '<div class="lp-empty">No trust transactions have been recorded for you.</div>';
    return '<div class="lp-kpis lp-kpis-3">' +
        kpi("bank", "Trust balance", KES(trustBalance()), "Client money held by the firm") +
        kpi("log-in", "Received into trust", KES(receipts), "Deposits on your matters") +
        kpi("log-out", "Paid out of trust", KES(payments), "Disbursements and fee transfers") +
      "</div>" +
      '<div class="note" style="margin-top:14px">' + ic("shield", 13) + "<span>Client money is held in the firm's trust account, separate from the firm's own money, and is applied only to your matters. Every receipt and payment is posted to the client ledger and the double-entry journal.</span></div>" +
      '<div class="lp-panel" style="margin-top:14px"><div class="lp-panel-head"><div><b>Your trust ledger</b><span>' + h(client().name) + " · " + txs.length + " transaction" + (txs.length === 1 ? "" : "s") + '</span></div><span class="lp-mono">Statement of account</span></div>' + rows + "</div>";
  }

  /* ---------- messages ---------- */
  function tabMessages() {
    const list = myMessages();
    const c = client();
    const thread = list.length
      ? '<div class="lp-thread">' + list.map(m => {
          const mine = m.from === "client";
          return '<div class="lp-msg' + (mine ? " mine" : "") + '"><div class="lp-msg-head"><b>' + h(m.author || (mine ? (c ? c.contact : "You") : "Firm")) + "</b><span>" + (mine ? badge("You", "mute") : badge("Firm", "em")) + " · " + h(m.at) + "</span></div><p>" + h(m.text) + "</p></div>";
        }).join("") + "</div>"
      : '<div class="lp-empty">No messages yet. Write to the firm below — replies appear in this thread and in the firm workspace.</div>';
    return '<div class="lp-panel"><div class="lp-panel-head"><div><b>Messages with ' + h(firm().name) + '</b><span>Only you and firm staff can see this thread</span></div>' + badge(list.length + " message" + (list.length === 1 ? "" : "s"), "mute") + "</div>" +
      '<div class="lp-panel-body">' + thread +
        '<div class="lp-composer"><div class="field"><label class="label" for="lpMsgText">New message</label>' +
        '<textarea class="textarea" id="lpMsgText" rows="3" placeholder="Ask about your matter, a document or an invoice…"></textarea></div>' +
        '<div class="lp-composer-actions"><span class="lp-meta">The firm is notified in its workspace inbox and demo email.</span>' +
        '<button type="button" class="btn btn-solid btn-sm" data-act="lp-send-msg">' + ic("send", 13) + " Send message</button></div></div>" +
      "</div></div>";
  }
  async function sendMessage() {
    sync();
    if (!validSession()) { render(); return; }
    const el = $("#lpMsgText");
    const text = (el ? el.value : "").trim();
    if (!text) { toast("Write a message", "Type a message before sending.", "warn"); if (el) el.focus(); return; }
    const c = client();
    const author = c ? (c.contact || c.name) : "Client";
    if (!state.portal) state.portal = { invites: [], messages: [] };
    if (!Array.isArray(state.portal.messages)) state.portal.messages = [];
    const msg = { id: "pm" + state.seq.portal++, client: session.client, from: "client", author, at: stamp(TODAY_ISO), date: TODAY_ISO, text, read: false };
    state.portal.messages.push(msg);
    save();
    await appendAudit("Portal message", "From " + author + " (" + (c ? c.name : "") + ") · " + text.slice(0, 90) + (text.length > 90 ? "…" : ""), portalActor());
    ZS.notify(firm().email || "desk@firm.demo", "New portal message from " + (c ? c.name : "client"), text.slice(0, 140), "message");
    render();
    toast("Message sent", "The firm sees it in the Client portal inbox.");
  }

  /* ---------- render + events ---------- */
  function render() {
    sync();
    if (session && state && state.version === DEMO_VERSION && !validSession()) { session = null; SESSION.write(null); }
    const root = $("#lpRoot");
    if (!root) return;
    if (!state || state.version !== DEMO_VERSION) { root.innerHTML = gateHTML(); return; }
    if (!validSession()) { root.innerHTML = signinHTML(); return; }
    root.innerHTML = shellHTML();
  }

  const handlers = {
    "lp-close-modal": () => closeLpModal(),
    "lp-tab": t => {
      tab = t.getAttribute("data-tab") || "overview";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    "lp-signout": () => signOut(),
    "lp-fill-code": t => {
      const code = t.getAttribute("data-code") || "";
      const el = $("#lpCode");
      if (el) { el.value = code; el.classList.remove("bad"); const err = $("#lpCodeErr"); if (err) err.classList.remove("show"); }
      redeem(code);
    },
    "lp-doc-view": t => openDocView(t.getAttribute("data-id")),
    "lp-doc-download": t => downloadDoc(t.getAttribute("data-id")),
    "lp-pay-stk": t => stkPay(t.getAttribute("data-id")),
    "lp-pay-bank": t => bankPay(t.getAttribute("data-id")),
    "lp-inv-download": t => downloadInvoice(t.getAttribute("data-id")),
    "lp-send-msg": () => sendMessage(),
    "lp-open-invoices": t => {
      tab = "invoices";
      render();
      const el = $("#lp-inv-" + t.getAttribute("data-id"));
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  document.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target.closest("[data-act]") : null;
    if (!t) return;
    const fn = handlers[t.getAttribute("data-act")];
    if (fn) fn(t, e);
  });

  document.addEventListener("input", e => {
    const el = e.target;
    if (!el || !el.id) return;
    if (el.id === "lpCode") {
      const pos = el.selectionStart;
      const raw = normCode(el.value).slice(0, 12);
      el.value = fmtCode(raw);
      if (pos != null && el.setSelectionRange) { try { el.setSelectionRange(el.value.length, el.value.length); } catch (err) { /* input type may not support selection */ } }
      el.classList.remove("bad");
      const err = $("#lpCodeErr");
      if (err) err.classList.remove("show");
    }
  });

  document.addEventListener("change", e => {
    const el = e.target;
    if (!el || !el.id) return;
    if (el.id === "lpUpFile") {
      const f = el.files && el.files[0];
      const n = $("#lpUpName");
      if (f && n && !n.value.trim()) n.value = f.name;
    }
  });

  document.addEventListener("submit", e => {
    const form = e.target;
    if (!form || !form.id) return;
    if (form.id === "lpSigninForm") {
      e.preventDefault();
      const el = $("#lpCode");
      redeem(el ? el.value : "");
    } else if (form.id === "lpUploadForm") {
      e.preventDefault();
      uploadDoc();
    }
  });

  window.addEventListener("storage", e => {
    if (e.key === "bora.lawerp") render();
    else if (e.key === "bora.lawerpPortal") { session = SESSION.read(); render(); }
  });

  async function init() {
    render();
    let preset = "";
    try { preset = new URLSearchParams(location.search).get("code") || ""; } catch (e) { /* URLSearchParams is available in every supported browser */ }
    if (!preset) return;
    try {
      const url = new URL(location.href);
      url.searchParams.delete("code");
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) { /* history is optional */ }
    if (!state || state.version !== DEMO_VERSION) return;
    if (validSession()) {
      toast("Already signed in", "You are signed in to " + (client() ? client().name : "the portal") + ". Sign out first to use another one-time link.", "info");
      return;
    }
    const el = $("#lpCode");
    if (el) el.value = fmtCode(preset);
    await redeem(preset);
  }
  init();
})();
