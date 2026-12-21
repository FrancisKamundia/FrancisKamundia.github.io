/* Bora — STK push simulator (Safaricom M-Pesa + Airtel Money). */
(function () {
  "use strict";
  const ZS = window.ZS;
  const { esc, money, num, icon, toast, openOverlay, closeOverlay } = ZS;

  const PROVIDERS = {
    safaricom: {
      key: "safaricom",
      label: "Safaricom M-Pesa",
      short: "M-PESA",
      api: "Daraja · Lipa na M-Pesa Online",
      carrier: "SAFARICOM",
      line: "Bora is requesting payment. Enter your M-PESA PIN to authorise this transaction."
    },
    airtel: {
      key: "airtel",
      label: "Airtel Money",
      short: "Airtel Money",
      api: "Airtel Money · Push to pay",
      carrier: "AIRTEL",
      line: "Approve the payment request from Bora. Enter your Airtel Money PIN to continue."
    }
  };

  const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = n => Math.floor(Math.random() * Math.pow(10, n));
  const pad = (n, l) => String(n).padStart(l || 2, "0");
  const chars = n => {
    let out = "";
    for (let i = 0; i < n; i++) out += CHARS[Math.floor(Math.random() * CHARS.length)];
    return out;
  };

  let modal = null;
  let session = null;

  function stamp(d) {
    d = d || new Date();
    return "" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  }

  function makeIds(p) {
    const s = stamp();
    if (p.key === "safaricom") {
      return { merchant: rand(5) + "-" + rand(8) + "-" + (rand(1) + 1), checkout: "ws_CO_" + s + rand(4), tx: null };
    }
    return { merchant: "AT" + rand(8), checkout: "TD" + s.slice(2) + rand(3), tx: null };
  }

  function phoneDigits(phone) {
    const d = String(phone || "").replace(/\D/g, "");
    return d.length > 9 ? d : "2547" + String(rand(8));
  }

  function receiptFor(p, d) {
    if (p.key === "safaricom") return chars(10);
    return "MP" + stamp(d).slice(2, 8) + "." + pad(d.getHours()) + pad(d.getMinutes()) + ".A" + rand(5);
  }

  function el() {
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "zsStk";
      modal.className = "modal stk-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-hidden", "true");
      document.body.appendChild(modal);
      modal.addEventListener("click", onClick);
      document.addEventListener("keydown", onKey);
      document.addEventListener("click", e => {
        if (session && e.target.classList.contains("scrim")) cancel();
      });
    }
    return modal;
  }

  /* ---------------- views ---------------- */

  function head() {
    const p = session.provider;
    return '<div class="stk-head">' +
      '<div class="stk-head-main">' +
        '<span class="stk-badge"><i></i>' + esc(p.label) + "</span>" +
        '<h3>STK push <small>' + esc(p.api) + "</small></h3>" +
      "</div>" +
      '<button class="x-btn" data-stk="close" aria-label="Close STK push">' + icon("x", 14) + "</button>" +
    "</div>";
  }

  function requestView() {
    const p = session.provider;
    return '<div class="stk-req">' +
      '<div class="stk-req-top">' +
        '<div><span class="stk-kicker">Amount requested</span><div class="stk-big">' + money(session.amount) + "</div></div>" +
        '<div class="stk-ref"><span>Account</span><b>' + esc(session.ref) + "</b></div>" +
      "</div>" +
      '<div class="stk-rows">' +
        '<div class="stk-row"><span>Phone</span><b>' + esc(session.phone) + "</b></div>" +
        '<div class="stk-row"><span>Channel</span><b>' + esc(p.label) + "</b></div>" +
        '<div class="stk-row"><span>Description</span><b>' + esc(session.desc) + "</b></div>" +
        '<div class="stk-row"><span>MerchantRequestID</span><b>' + esc(session.ids.merchant) + "</b></div>" +
        '<div class="stk-row"><span>CheckoutRequestID</span><b>' + esc(session.ids.checkout) + "</b></div>" +
      "</div>" +
      '<div class="stk-note"><span class="ic">' + icon("info", 13) + "</span><span>" +
        "Demo STK push — nothing is sent to " + esc(p.label) + ". The phone prompt and callback are simulated on this device." +
      "</span></div>" +
      '<div class="stk-actions"><button class="btn btn-solid btn-block btn-lg" data-stk="send">' +
        icon("smartphone", 15) + " Send STK push</button></div>" +
    "</div>";
  }

  function dots() {
    let out = "";
    for (let i = 0; i < 4; i++) out += "<i" + (i < session.pin.length ? ' class="on"' : "") + "></i>";
    return out;
  }

  function keys() {
    const k = n => '<button class="stk-key" data-stk-key="' + n + '">' + n + "</button>";
    return '<div class="stk-keys">' +
      k(1) + k(2) + k(3) + k(4) + k(5) + k(6) + k(7) + k(8) + k(9) +
      '<button class="stk-key ghost" data-stk-key="back" aria-label="Delete">DEL</button>' +
      k(0) +
      '<button class="stk-key ok" data-stk-key="ok">OK</button>' +
    "</div>";
  }

  function promptView() {
    const p = session.provider;
    const ready = session.ready;
    return '<div class="stk-stage' + (ready ? " ready" : "") + '">' +
      '<div class="stk-phone"><div class="stk-screen">' +
        '<div class="stk-carrier"><span>' + esc(p.carrier) + '</span><span class="bars">▮▮▮ 4G</span></div>' +
        (ready
          ? '<div class="stk-msg">' +
              '<div class="stk-op">' + esc(p.short) + " · payment request</div>" +
              '<div class="stk-amt"><small>KES</small>' + num(session.amount) + "</div>" +
              '<p class="stk-copy">' + esc(p.line) + "</p>" +
              '<div class="stk-acct">' + esc(session.ref) + "</div>" +
              '<div class="stk-pin-dots">' + dots() + "</div>" +
            "</div>" + keys()
          : '<div class="stk-sending"><span class="spin"></span><span>Delivering the request to ' + esc(session.phone) + "…</span></div>") +
      "</div></div>" +
      '<div class="stk-side">' +
        '<div class="stk-title">' + (ready ? "Prompt delivered" : "Sending the request") + "</div>" +
        '<p class="stk-sub">' + (ready
          ? "The customer sees this on their phone. Enter the demo PIN below or on the phone."
          : "A push is on its way to the customer's handset.") + "</p>" +
        '<div class="stk-timeline">' +
          '<div class="stk-tl done"><i>' + icon("check", 9) + '</i><div><b>Request created</b><span>' + esc(session.ids.checkout) + "</span></div></div>" +
          '<div class="stk-tl ' + (ready ? "on" : "") + '"><i></i><div><b>Prompt on phone</b><span>' + esc(session.phone) + "</span></div></div>" +
          '<div class="stk-tl"><i></i><div><b>Callback received</b><span>Result posts back to Bora</span></div></div>' +
        "</div>" +
        '<div class="stk-wait">Demo PIN: any four digits approves. <b>0000</b> simulates an insufficient balance.</div>' +
        '<div class="stk-demo-actions">' +
          '<button class="btn btn-line btn-sm" data-stk="cancel">Simulate cancel</button>' +
          '<button class="btn btn-ghost btn-sm" data-stk="timeout">Simulate timeout</button>' +
        "</div>" +
        '<div class="stk-ids"><b>MerchantRequestID</b> ' + esc(session.ids.merchant) + "<br><b>CheckoutRequestID</b> " + esc(session.ids.checkout) + "</div>" +
      "</div>" +
    "</div>";
  }

  function resultView() {
    const r = session.result;
    const p = session.provider;
    const rows = [
      ["Provider", p.label],
      ["Phone", session.phone],
      ["Amount", money(session.amount)],
      ["Reference", session.ref]
    ];
    if (r.ok) {
      rows.push(["Provider receipt", r.receipt]);
      rows.push([p.key === "safaricom" ? "CheckoutRequestID" : "Transaction ID", p.key === "safaricom" ? r.checkoutRequestId : r.transactionId]);
    } else {
      rows.push(["Result code", String(r.resultCode)]);
      rows.push(["CheckoutRequestID", r.checkoutRequestId]);
    }

    const title = r.ok ? "Payment received" : r.reason === "cancel" ? "Request cancelled" : r.reason === "timeout" ? "Request timed out" : "Payment failed";
    const msg = r.ok
      ? "Callback confirmed. Close this window to post the payment to the ledger."
      : r.resultDesc;

    return '<div class="stk-result">' +
      '<div class="stk-res-ic ' + (r.ok ? "ok" : "bad") + '">' + icon(r.ok ? "check" : "x", 24) + "</div>" +
      "<h3>" + title + "</h3>" +
      '<p class="stk-res-msg">' + esc(msg) + "</p>" +
      '<div class="stk-res-amt">' + money(session.amount) + "</div>" +
      '<div class="stk-res-rows">' + rows.map(x =>
        '<div class="stk-res-row"><span>' + x[0] + "</span><b>" + esc(x[1]) + "</b></div>").join("") + "</div>" +
      '<div class="stk-code">' +
        '<div class="stk-code-head"><span>Callback payload</span>' +
          '<button data-stk="copy">' + icon("copy", 11) + " Copy JSON</button></div>" +
        '<pre class="stk-json">' + esc(JSON.stringify(r.payload, null, 2)) + "</pre>" +
      "</div>" +
      '<div class="stk-res-actions">' +
        (r.ok
          ? '<button class="btn btn-solid" data-stk="done">Done</button>'
          : '<button class="btn btn-line" data-stk="close">Close</button><button class="btn btn-solid" data-stk="retry">Try again</button>') +
      "</div>" +
    "</div>";
  }

  function render() {
    if (!session) return;
    const m = el();
    m.classList.toggle("air", session.provider.key === "airtel");
    m.innerHTML = head() +
      '<div class="stk-body">' +
        (session.phase === "request" ? requestView() : session.phase === "prompt" ? promptView() : resultView()) +
      "</div>";
    ZS.hydrateIcons(m);
  }

  /* ---------------- flow ---------------- */

  function paintPin() {
    if (!session || !modal) return;
    modal.querySelectorAll(".stk-pin-dots i").forEach((d, i) => d.classList.toggle("on", i < session.pin.length));
  }

  function press(v) {
    if (!session || session.phase !== "prompt" || !session.ready) return;
    if (v === "back") session.pin = session.pin.slice(0, -1);
    else if (v === "ok") { approve(); return; }
    else if (/^\d$/.test(v) && session.pin.length < 4) session.pin += v;
    paintPin();
  }

  function sendPrompt() {
    session.phase = "prompt";
    session.ready = false;
    session.pin = "";
    render();
    setTimeout(() => {
      if (!session || session.phase !== "prompt" || session.ready) return;
      session.ready = true;
      render();
    }, 900);
  }

  function buildPayload(ok, failure, receipt, d) {
    const p = session.provider, ids = session.ids, phone = Number(phoneDigits(session.phone));
    if (p.key === "safaricom") {
      if (ok) {
        return { Body: { stkCallback: {
          MerchantRequestID: ids.merchant,
          CheckoutRequestID: ids.checkout,
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          CallbackMetadata: { Item: [
            { Name: "Amount", Value: session.amount },
            { Name: "MpesaReceiptNumber", Value: receipt },
            { Name: "Balance" },
            { Name: "TransactionDate", Value: Number(stamp(d)) },
            { Name: "PhoneNumber", Value: phone }
          ] }
        } } };
      }
      return { Body: { stkCallback: {
        MerchantRequestID: ids.merchant,
        CheckoutRequestID: ids.checkout,
        ResultCode: failure.code,
        ResultDesc: failure.desc
      } } };
    }
    return {
      transaction: {
        id: ids.checkout,
        status_code: ok ? "TS" : failure.code,
        status_message: ok ? "Success" : failure.desc,
        airtel_money_id: ok ? receipt : undefined
      },
      reference: session.ref
    };
  }

  function settle(ok, reason) {
    if (!session || session.phase === "result") return;
    const p = session.provider, d = new Date();
    let failure = null;
    if (!ok) {
      if (reason === "cancel") failure = { code: p.key === "safaricom" ? 1032 : "TC", desc: p.key === "safaricom" ? "Request cancelled by user" : "Transaction cancelled by user" };
      else if (reason === "timeout") failure = { code: p.key === "safaricom" ? 1037 : "TA", desc: p.key === "safaricom" ? "DS timeout user cannot be reached" : "Transaction timed out" };
      else failure = { code: p.key === "safaricom" ? 1 : "TF", desc: p.key === "safaricom" ? "The balance is insufficient for the transaction" : "Insufficient balance in the Airtel Money account" };
    }

    const receipt = ok ? receiptFor(p, d) : null;
    const payload = buildPayload(ok, failure, receipt, d);

    session.result = {
      ok: ok,
      reason: ok ? null : reason,
      provider: p.key,
      providerLabel: p.label,
      amount: session.amount,
      phone: session.phone,
      accountRef: session.ref,
      description: session.desc,
      receipt: receipt,
      ref2: session.ids.checkout,
      ref2Label: "STK reference",
      transactionId: session.ids.checkout,
      merchantRequestId: session.ids.merchant,
      checkoutRequestId: session.ids.checkout,
      resultCode: ok ? 0 : failure.code,
      resultDesc: ok ? "The service request is processed successfully." : failure.desc,
      at: d,
      payload: payload
    };
    session.phase = "result";
    render();
  }

  function approve() {
    if (!session || session.phase !== "prompt" || !session.ready) return;
    if (session.pin.length < 4) { toast("Enter the PIN", "Four digits are needed to authorise the demo push.", "warn"); return; }
    settle(session.pin !== "0000", session.pin === "0000" ? "funds" : null);
  }

  function retry() {
    if (!session) return;
    session.phase = "request";
    session.pin = "";
    session.ready = false;
    session.result = null;
    session.ids = makeIds(session.provider);
    render();
  }

  function finish() {
    if (!session) return;
    const res = session.result;
    const resolve = session.resolve;
    session = null;
    if (modal) closeOverlay(modal);
    resolve(res || { ok: false, cancelled: true, message: "STK push closed." });
  }

  function cancel() {
    if (!session) return;
    if (session.phase === "result") { finish(); return; }
    const p = session.provider;
    const res = {
      ok: false,
      cancelled: true,
      reason: "cancel",
      provider: p.key,
      providerLabel: p.label,
      amount: session.amount,
      phone: session.phone,
      message: "STK push cancelled before the customer approved it."
    };
    const resolve = session.resolve;
    session = null;
    if (modal) closeOverlay(modal);
    resolve(res);
  }

  function copyPayload() {
    if (!session || !session.result) return;
    ZS.copy(JSON.stringify(session.result.payload, null, 2), "Callback JSON copied");
  }

  function onClick(e) {
    const k = e.target.closest("[data-stk-key]");
    if (k) { press(k.dataset.stkKey); return; }
    const t = e.target.closest("[data-stk]");
    if (!t) return;
    const act = t.dataset.stk;
    if (act === "send") sendPrompt();
    else if (act === "cancel" || act === "close") cancel();
    else if (act === "timeout") settle(false, "timeout");
    else if (act === "done") finish();
    else if (act === "retry") retry();
    else if (act === "copy") copyPayload();
  }

  function onKey(e) {
    if (!session || !modal || !modal.classList.contains("open")) return;
    if (e.key === "Escape") { cancel(); return; }
    if (session.phase !== "prompt" || !session.ready) return;
    if (/^\d$/.test(e.key)) { e.preventDefault(); press(e.key); }
    else if (e.key === "Backspace") { e.preventDefault(); press("back"); }
    else if (e.key === "Enter") { e.preventDefault(); approve(); }
  }

  function stkPush(opts) {
    opts = opts || {};
    if (session) cancel();
    const provider = PROVIDERS[opts.provider] || PROVIDERS.safaricom;
    return new Promise(resolve => {
      session = {
        provider: provider,
        amount: Math.max(0, Math.round((Number(opts.amount) || 0) * 100) / 100),
        phone: opts.phone || "07XX XXX XXX",
        ref: String(opts.accountRef || "BORA").slice(0, 24),
        desc: String(opts.description || "Payment to Bora").slice(0, 60),
        phase: "request",
        pin: "",
        ready: false,
        result: null,
        ids: makeIds(provider),
        resolve: resolve
      };
      render();
      openOverlay(el());
    });
  }

  ZS.stkPush = stkPush;
  ZS.stkProviders = PROVIDERS;
})();
