/* Bora — shared card, PayPal, PesaPal and crypto checkout simulator.
   Exposes ZS.altPay(opts) → Promise. Every network call is simulated locally. */
(function () {
  "use strict";
  const ZS = window.ZS;
  const { icon, esc, money, copy, openOverlay, closeOverlay } = ZS;

  const META = {
    card: { badge: "Card checkout", title: "Visa / Mastercard", api: "3-D Secure · demo" },
    paypal: { badge: "PayPal", title: "Pay with PayPal", api: "PayPal Checkout · demo" },
    pesapal: { badge: "PesaPal", title: "PesaPal secure gateway", api: "Cards · mobile money · demo" },
    crypto: { badge: "Crypto", title: "Pay with crypto", api: "USDT · BTC · demo" },
    bank: { badge: "Bank transfer", title: "Bank transfer", api: "Simulated bank rail" }
  };

  const BRAND = { visa: "Visa", mastercard: "Mastercard" };

  const COINS = {
    usdt: { name: "USDT", net: "TRC-20", rate: 129.5, dec: 2, addr: "DEMO-USDT-TRC20-ADDRESS" },
    btc: { name: "BTC", net: "Bitcoin", rate: 11240000, dec: 6, addr: "DEMO-BTC-ADDRESS" }
  };

  const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const BANK = { name: "Equity Bank Kenya", acct: "0123 456 789 0" };
  const digitsOf = n => Array.from({ length: n }, () => String(Math.floor(Math.random() * 10))).join("");
  const codeOf = n => Array.from({ length: n }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");
  const hexOf = n => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

  function brandOf(d) {
    if (/^4/.test(d)) return "visa";
    if (/^(5[1-5]|2[2-7])/.test(d)) return "mastercard";
    return "";
  }
  function fmtCard(d) {
    return d.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  }
  function last4(d) { return d.slice(-4) || "••••"; }

  function defaultEmail() {
    return (ZS.seed && ZS.seed.user && ZS.seed.user.email) || "amina@kijanicoop.org";
  }
  function defaultPhone() {
    return (ZS.seed && ZS.seed.user && ZS.seed.user.phone) || "+254 722 480 916";
  }
  function merchant() {
    return (ZS.seed && ZS.seed.org && ZS.seed.org.name) || "Kijani Cooperative";
  }

  let modal = null;
  let session = null;

  /* ---------------- shell ---------------- */

  function ensureModal() {
    const found = document.getElementById("zsAlt");
    if (found) { modal = found; return; }
    modal = document.createElement("div");
    modal.id = "zsAlt";
    modal.className = "modal alt-modal";
    modal.setAttribute("aria-hidden", "true");
    modal.addEventListener("click", onClick);
    modal.addEventListener("input", onInput);
    modal.addEventListener("keydown", onKey);
    document.body.appendChild(modal);
  }

  function open(opts) {
    ensureModal();
    return new Promise(resolve => {
      const amount = Math.round((Number(opts.amount) || 0) * 100) / 100;
      session = {
        method: opts.method,
        o: Object.assign({}, opts, { amount }),
        step: opts.method === "paypal" ? "login" : opts.method === "crypto" ? "coin" : opts.method === "pesapal" ? "gateway" : opts.method === "bank" ? "bank" : "card",
        card: { num: "", name: opts.name || "", exp: "", cvv: "", brand: "" },
        pp: { email: opts.email || defaultEmail(), pass: "" },
        otp: "",
        coin: "usdt",
        result: null,
        error: "",
        busy: false,
        timer: null,
        resolve
      };
      modal.setAttribute("data-method", opts.method);
      render();
      openOverlay(modal);
      setTimeout(() => {
        const f = modal.querySelector("input:not([type=hidden]), .alt-btn");
        if (f) f.focus();
      }, 130);
    });
  }

  function settle(result) {
    const s = session;
    if (!s) return;
    session = null;
    if (s.timer) clearTimeout(s.timer);
    closeOverlay("#zsAlt");
    s.resolve(result);
  }

  function cancel() {
    if (!session) return;
    if (session.step === "result" && session.result && session.result.ok) {
      settle(session.result);
      return;
    }
    settle({ ok: false, cancelled: true, method: session.method, reason: "Checkout closed before completion" });
  }

  document.addEventListener("click", e => {
    if (session && e.target.classList && e.target.classList.contains("scrim")) cancel();
  }, true);

  document.addEventListener("keydown", e => {
    if (session && e.key === "Escape") cancel();
  }, true);

  /* ---------------- render ---------------- */

  function head() {
    const m = META[session.method];
    return '<div class="alt-head"><div class="alt-head-main">' +
      '<span class="alt-badge"><i></i>' + esc(m.badge) + "</span>" +
      "<h3>" + esc(m.title) + " <small>" + esc(m.api) + "</small></h3></div>" +
      '<button class="x-btn" data-alt="close" aria-label="Close">' + icon("x", 14) + "</button></div>";
  }

  function summary() {
    const o = session.o;
    return '<div class="alt-sum"><div class="alt-sum-main">' +
      "<span>" + esc(o.description || "Payment") + "</span><b>" + money(o.amount) + "</b></div>" +
      '<div class="alt-sum-meta"><span>To <b>' + esc(o.merchant || merchant()) + "</b></span>" +
      "<span>Ref <b>" + esc(o.accountRef || "BORA") + "</b></span></div></div>";
  }

  function waitView(title, sub) {
    return '<div class="alt-wait"><span class="alt-spinner"></span><b>' + esc(title) + "</b><p>" + esc(sub) + "</p></div>";
  }

  function cardPreview() {
    const c = session.card;
    const brand = brandOf(c.num);
    return '<div class="alt-cc ' + (brand || "generic") + '">' +
      '<div class="alt-cc-top"><span>' + (brand ? BRAND[brand] : "CARD") + '</span><span class="alt-cc-chip"></span></div>' +
      '<div class="alt-cc-num">•••• •••• •••• ' + last4(c.num) + "</div>" +
      '<div class="alt-cc-bot"><span>' + esc((c.name || "CARDHOLDER").toUpperCase()) + "</span><span>" + esc(c.exp || "MM/YY") + "</span></div></div>";
  }

  function cardView() {
    const c = session.card;
    const via = session.method === "pesapal" ? '<span class="alt-via">via PesaPal</span>' : "";
    return summary() + via + cardPreview() +
      '<div class="alt-field"><label class="alt-label" for="altCardNum">Card number</label>' +
        '<div class="alt-input-wrap">' + icon("credit-card", 15) +
        '<input class="alt-input" id="altCardNum" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" value="' + esc(fmtCard(c.num)) + '"></div></div>' +
      '<div class="alt-field"><label class="alt-label" for="altCardName">Name on card</label>' +
        '<input class="alt-input" id="altCardName" autocomplete="cc-name" placeholder="As printed on the card" value="' + esc(c.name) + '"></div>' +
      '<div class="alt-grid2">' +
        '<div class="alt-field"><label class="alt-label" for="altCardExp">Expiry</label>' +
          '<input class="alt-input" id="altCardExp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" value="' + esc(c.exp) + '"></div>' +
        '<div class="alt-field"><label class="alt-label" for="altCardCvv">CVV</label>' +
          '<input class="alt-input" id="altCardCvv" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4" value="' + esc(c.cvv) + '"></div>' +
      "</div>" +
      '<div class="alt-hint"><b>Demo:</b> 4242 4242 4242 4242 approves. 4000 0000 0000 0002 shows a decline. Nothing is charged.</div>' +
      '<div class="alt-error" hidden></div>' +
      '<div class="alt-actions"><button class="alt-btn" data-alt="card-submit">' +
        (session.method === "pesapal" ? "Pay with PesaPal" : "Pay " + money(session.o.amount)) + "</button>" +
        '<button class="alt-link" data-alt="cancel">Cancel and return</button></div>';
  }

  function otpView() {
    const brand = BRAND[session.card.brand] || "Card";
    const lock = brand === "Visa" ? "Visa Secure" : "Mastercard ID Check";
    return '<div class="alt-3ds"><div class="alt-3ds-brand">' + esc(lock) + "</div>" +
      "<h4>Confirm your payment</h4>" +
      "<p>" + money(session.o.amount) + " to " + esc(session.o.merchant || merchant()) + "</p>" +
      '<div class="alt-card-line">' + esc(brand) + " •••• " + last4(session.card.num) + "</div>" +
      '<label class="alt-label" for="altOtp">One-time code</label>' +
      '<input class="alt-input alt-otp" id="altOtp" inputmode="numeric" maxlength="6" placeholder="6-digit code" value="' + esc(session.otp) + '">' +
      '<div class="alt-hint">Any six digits approve. <b>000000</b> simulates a failed authentication.</div>' +
      '<div class="alt-error" hidden></div>' +
      '<div class="alt-actions"><button class="alt-btn" data-alt="otp-submit">Authorise payment</button>' +
        '<button class="alt-link" data-alt="cancel">Cancel</button></div></div>';
  }

  function paypalView() {
    const p = session.pp;
    return '<div class="alt-pp"><div class="alt-pp-brand">Pay<span>Pal</span><small>Checkout</small></div>' +
      '<div class="alt-pp-merchant"><span>Paying</span><b>' + esc(session.o.merchant || merchant()) + "</b>" +
        '<div class="alt-pp-amt">' + money(session.o.amount) + "</div>" +
        "<small>" + esc(session.o.description || "Payment") + "</small></div>" +
      '<label class="alt-label" for="altPpEmail">Email or mobile number</label>' +
      '<input class="alt-input" id="altPpEmail" type="email" autocomplete="email" value="' + esc(p.email) + '">' +
      '<label class="alt-label" for="altPpPass">Password</label>' +
      '<input class="alt-input" id="altPpPass" type="password" autocomplete="current-password" placeholder="PayPal password" value="' + esc(p.pass) + '">' +
      '<div class="alt-hint"><b>Demo:</b> any email and a 4+ character password sign in. Use <b>fail@paypal.test</b> to simulate a decline.</div>' +
      '<div class="alt-error" hidden></div>' +
      '<div class="alt-actions"><button class="alt-btn" data-alt="pp-submit">Log in and pay</button>' +
        '<button class="alt-link" data-alt="cancel">Cancel and return to ' + esc(session.o.merchant || merchant()) + "</button></div></div>";
  }

  function cryptoView() {
    const coin = COINS[session.coin];
    const amt = session.o.amount / coin.rate;
    const shown = amt.toFixed(coin.dec);
    return '<div class="alt-coins">' + Object.keys(COINS).map(k =>
      '<button class="alt-coin' + (session.coin === k ? " on" : "") + '" data-coin="' + k + '">' +
        "<b>" + COINS[k].name + "</b><span>" + COINS[k].net + "</span></button>").join("") + "</div>" +
      summary() +
      '<div class="alt-addrbox"><span class="alt-label">Send exactly</span>' +
        '<div class="alt-send">' + shown + " " + coin.name + "</div>" +
        '<div class="alt-addr"><code>' + esc(coin.addr) + "</code>" +
          '<button class="alt-copy" data-alt="copy" aria-label="Copy demo address">' + icon("copy", 12) + "Copy</button></div>" +
        '<div class="alt-qr">' + icon("qr", 74) + "</div>" +
        '<small>Demo address only — never send real funds. The rate is fixed for this demo.</small></div>' +
      '<div class="alt-hint">Press <b>I\'ve sent it</b> to simulate the network confirmation.</div>' +
      '<div class="alt-actions"><button class="alt-btn" data-alt="sent">I\'ve sent the payment</button>' +
        '<button class="alt-link" data-alt="crypto-fail">Simulate a failed confirmation</button>' +
        '<button class="alt-link" data-alt="cancel">Cancel</button></div>';
  }

  function bankView() {
    return summary() +
      '<div class="alt-addrbox"><span class="alt-label">Transfer to</span>' +
        '<div class="alt-send">Equity Bank Kenya · ' + esc(session.o.merchant || merchant()) + " Collections</div>" +
        '<div class="alt-addr"><code>0123 456 789 0</code>' +
          '<button class="alt-copy" data-alt="copy-bank" aria-label="Copy demo account">' + icon("copy", 12) + "Copy</button></div>" +
        '<small>Demo account only — never send real funds. Reference the account code on your transfer.</small></div>' +
      '<div class="alt-hint">Press <b>I\'ve made the transfer</b> to simulate the bank confirmation.</div>' +
      '<div class="alt-actions"><button class="alt-btn" data-alt="bank-sent">I\'ve made the transfer</button>' +
        '<button class="alt-link" data-alt="bank-fail">Simulate an unmatched transfer</button>' +
        '<button class="alt-link" data-alt="cancel">Cancel</button></div>';
  }

  function gatewayView() {
    return summary() +
      '<div class="alt-label">Choose how to pay</div>' +
      '<div class="alt-gw-grid">' +
        '<button data-gw="visa"><span class="alt-gw-mark visa">VISA</span>Visa</button>' +
        '<button data-gw="mastercard"><span class="alt-gw-mark mc">MC</span>Mastercard</button>' +
        '<button data-gw="mpesa"><span class="alt-gw-mark mpesa">M</span>M-Pesa</button>' +
        '<button data-gw="airtel"><span class="alt-gw-mark airtel">A</span>Airtel Money</button>' +
      "</div>" +
      '<div class="alt-hint">PesaPal hosts the secure page. Mobile money choices open the same STK prompt as the direct rails. Demo only.</div>' +
      '<div class="alt-actions"><button class="alt-link" data-alt="cancel">Cancel</button></div>';
  }

  function resultView() {
    const r = session.result;
    const rows = r.rows || [];
    const list = rows.map(([k, v, mono]) =>
      '<div class="alt-row' + (mono ? " mono" : "") + '"><span>' + esc(k) + "</span><b>" + esc(v) + "</b></div>").join("");
    return '<div class="alt-result ' + (r.ok ? "ok" : "bad") + '">' +
      '<span class="alt-res-ic">' + icon(r.ok ? "check" : "x", 22) + "</span>" +
      "<h3>" + esc(r.title || (r.ok ? "Payment approved" : "Payment declined")) + "</h3>" +
      "<p>" + esc(r.desc || "") + "</p>" +
      '<div class="alt-res-amt">' + money(session.o.amount) + "</div>" +
      (list ? '<div class="alt-res-rows">' + list + "</div>" : "") +
      '<div class="alt-actions">' + (r.ok
        ? '<button class="alt-btn" data-alt="done">Done</button>'
        : '<button class="alt-btn" data-alt="retry">Try again</button>' +
          '<button class="alt-btn ghost" data-alt="close">Close</button>') +
      "</div></div>";
  }

  function bodyView() {
    switch (session.step) {
      case "card": return cardView();
      case "otp": return otpView();
      case "otp-wait": return waitView("Authorising with your bank", "The 3-D Secure check is finishing. This takes a moment.");
      case "login": return paypalView();
      case "pp-wait": return waitView("Contacting PayPal", "Signing in and confirming " + money(session.o.amount) + "…");
      case "coin": return cryptoView();
      case "crypto-wait": return waitView("Checking the network", "Waiting for the demo transfer to confirm…");
      case "bank": return bankView();
      case "bank-wait": return waitView("Confirming the transfer", "Matching your deposit to the demo account…");
      case "gateway": return gatewayView();
      case "result": return resultView();
      default: return "";
    }
  }

  function render() {
    if (!modal || !session) return;
    modal.setAttribute("data-method", session.method);
    modal.innerHTML = head() + '<div class="alt-body">' + bodyView() + "</div>";
    ZS.hydrateIcons(modal);
  }

  /* ---------------- validation helpers ---------------- */

  function showError(msg) {
    session.error = msg;
    const box = modal.querySelector(".alt-error");
    if (box) { box.hidden = false; box.textContent = msg; }
  }

  function clearError() {
    session.error = "";
    const box = modal.querySelector(".alt-error");
    if (box) { box.hidden = true; box.textContent = ""; }
  }

  /* ---------------- card ---------------- */

  function cardSubmit() {
    if (!session || session.busy) return;
    const c = session.card;
    const brand = brandOf(c.num);
    if (!brand) return showError("Use a Visa or Mastercard number for this demo.");
    if (c.num.length !== 16) return showError("Enter the full 16-digit card number.");
    if ((c.name || "").trim().length < 2) return showError("Add the name printed on the card.");
    const m = c.exp.match(/^(\d{2})\/?(\d{2})$/);
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return showError("Enter the expiry as MM/YY.");
    if (Number(m[2]) < 26) return showError("That card has expired. Use a future date.");
    if (!/^\d{3,4}$/.test(c.cvv)) return showError("Enter the 3-digit CVV from the back of the card.");
    c.brand = brand;

    if (c.num.slice(-4) === "0002") {
      session.result = { ok: false, title: "Card declined", desc: "The issuer returned 05 · Do not honour. Nothing was charged." };
      session.step = "result";
      render();
      return;
    }
    session.otp = "";
    session.step = "otp";
    clearError();
    render();
    setTimeout(() => { const o = modal.querySelector("#altOtp"); if (o) o.focus(); }, 90);
  }

  function otpSubmit() {
    if (!session || session.busy) return;
    if (!/^\d{6}$/.test(session.otp)) return showError("Enter the six-digit code from your bank.");
    session.busy = true;
    session.step = "otp-wait";
    render();
    session.timer = setTimeout(() => {
      if (!session) return;
      session.busy = false;
      if (session.otp === "000000") {
        session.result = { ok: false, title: "Authentication failed", desc: "The one-time code was not accepted. Try again with any other six digits." };
        session.step = "result";
        render();
        return;
      }
      const brand = BRAND[session.card.brand];
      const masked = brand + " •••• " + last4(session.card.num);
      const auth = "AUTH " + codeOf(6);
      const txn = "TXN-" + digitsOf(9);
      if (session.method === "pesapal") {
        const ref = "PP" + digitsOf(9);
        success({
          provider: "PesaPal · " + brand,
          receipt: ref,
          ref2: auth,
          ref2Label: "Card authorisation",
          rows: [["Gateway", "PesaPal"], ["Provider", masked], ["PesaPal reference", ref], ["Card authorisation", auth]],
          detail: { gateway: "PesaPal", brand: session.card.brand, last4: last4(session.card.num), auth, ref }
        });
      } else {
        success({
          provider: masked,
          receipt: auth,
          ref2: txn,
          ref2Label: "Transaction ID",
          rows: [["Provider", masked], ["Authorisation", auth], ["Transaction ID", txn]],
          detail: { brand: session.card.brand, last4: last4(session.card.num), auth, txn }
        });
      }
    }, 1000);
  }

  /* ---------------- PayPal ---------------- */

  function ppSubmit() {
    if (!session || session.busy) return;
    const p = session.pp;
    const email = (p.email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/^\+?\d{9,15}$/.test(email)) {
      return showError("Enter the email or mobile number on your PayPal account.");
    }
    if ((p.pass || "").length < 4) return showError("Enter your PayPal password (at least 4 characters for this demo).");
    session.busy = true;
    session.step = "pp-wait";
    render();
    session.timer = setTimeout(() => {
      if (!session) return;
      session.busy = false;
      if (/^fail@/i.test(email)) {
        session.result = { ok: false, title: "PayPal declined", desc: "PayPal could not complete the payment for this account. Nothing was charged." };
        session.step = "result";
        render();
        return;
      }
      const txn = "PAY-" + codeOf(17);
      success({
        provider: "PayPal",
        receipt: txn,
        ref2: email,
        ref2Label: "PayPal account",
        rows: [["Account", email], ["Transaction ID", txn]],
        detail: { email, txn }
      });
    }, 1500);
  }

  /* ---------------- crypto ---------------- */

  function cryptoConfirm(fail) {
    if (!session || session.busy) return;
    session.busy = true;
    session.step = "crypto-wait";
    render();
    session.timer = setTimeout(() => {
      if (!session) return;
      session.busy = false;
      const coin = COINS[session.coin];
      if (fail) {
        session.result = { ok: false, title: "Transfer not confirmed", desc: "No matching transfer reached the demo address. Nothing was credited." };
        session.step = "result";
        render();
        return;
      }
      const hash = session.coin === "usdt" ? "0x" + hexOf(40) : "bc1q" + hexOf(34);
      const got = (session.o.amount / coin.rate).toFixed(coin.dec) + " " + coin.name;
      success({
        provider: coin.name + " · " + coin.net,
        receipt: hash,
        ref2: got,
        ref2Label: "Amount received",
        rows: [["Asset", coin.name], ["Network", coin.net], ["Amount received", got], ["Transaction", hash, true]],
        detail: { coin: session.coin, network: coin.net, hash, received: got }
      });
    }, 1600);
  }

  /* ---------------- bank transfer ---------------- */

  function bankConfirm(fail) {
    if (!session || session.busy) return;
    session.busy = true;
    session.step = "bank-wait";
    render();
    session.timer = setTimeout(() => {
      if (!session) return;
      session.busy = false;
      if (fail) {
        session.result = { ok: false, title: "Transfer not matched", desc: "No deposit matching this reference reached the demo account. Nothing was credited." };
        session.step = "result";
        render();
        return;
      }
      const ref = "BNK" + digitsOf(9);
      success({
        provider: "Bank transfer",
        receipt: ref,
        ref2: BANK.acct,
        ref2Label: "Receiving account",
        rows: [["Bank", BANK.name], ["Account", BANK.acct], ["Bank reference", ref, true]],
        detail: { bank: BANK.name, account: BANK.acct, ref }
      });
    }, 1500);
  }

  /* ---------------- PesaPal mobile path ---------------- */

  function gatewayPush(kind) {
    if (!session) return;
    const s = session;
    const o = s.o;
    const resolve = s.resolve;
    session = null;
    if (s.timer) clearTimeout(s.timer);
    closeOverlay("#zsAlt");
    if (!ZS.stkPush) {
      resolve({ ok: false, method: "pesapal", reason: "Mobile money is unavailable in this build." });
      return;
    }
    ZS.stkPush({
      provider: kind === "airtel" ? "airtel" : "safaricom",
      phone: o.phone || defaultPhone(),
      amount: o.amount,
      accountRef: o.accountRef || "PESAPAL",
      description: o.description || "PesaPal payment"
    }).then(res => {
      if (!res || !res.ok) {
        resolve({
          ok: false, cancelled: !!(res && res.cancelled), method: "pesapal",
          reason: (res && res.resultDesc) || "The mobile money request did not complete."
        });
        return;
      }
      const label = res.provider === "airtel" ? "Airtel Money" : "M-Pesa";
      resolve({
        ok: true, method: "pesapal", provider: "PesaPal · " + label,
        providerLabel: "PesaPal · " + label, amount: o.amount,
        receipt: "PP" + digitsOf(9), ref2: res.receipt, ref2Label: label + " receipt",
        detail: { gateway: "PesaPal", mobile: label, stkReceipt: res.receipt },
        at: new Date().toISOString(), payload: { gateway: "PesaPal", stk: res }
      });
    });
  }

  function success(extra) {
    if (!session) return;
    session.result = Object.assign({
      ok: true, method: session.method, amount: session.o.amount,
      at: new Date().toISOString(),
      providerLabel: extra.provider
    }, extra);
    session.step = "result";
    session.busy = false;
    render();
  }

  /* ---------------- interactions ---------------- */

  function onClick(e) {
    if (!session) return;
    const coin = e.target.closest("[data-coin]");
    if (coin) {
      session.coin = coin.dataset.coin;
      render();
      return;
    }
    const gw = e.target.closest("[data-gw]");
    if (gw) {
      const pick = gw.dataset.gw;
      if (pick === "mpesa" || pick === "airtel") { gatewayPush(pick); return; }
      session.card.num = pick === "visa" ? "4242424242424242" : "5555555555554444";
      session.card.name = session.card.name || session.o.name || "";
      session.step = "card";
      clearError();
      render();
      return;
    }
    const btn = e.target.closest("[data-alt]");
    if (!btn) return;
    const action = btn.dataset.alt;
    if (action === "close" || action === "cancel") { cancel(); return; }
    if (action === "card-submit") { cardSubmit(); return; }
    if (action === "otp-submit") { otpSubmit(); return; }
    if (action === "pp-submit") { ppSubmit(); return; }
    if (action === "sent") { cryptoConfirm(false); return; }
    if (action === "crypto-fail") { cryptoConfirm(true); return; }
    if (action === "bank-sent") { bankConfirm(false); return; }
    if (action === "bank-fail") { bankConfirm(true); return; }
    if (action === "copy") { copy(COINS[session.coin].addr, "Demo address copied"); return; }
    if (action === "copy-bank") { copy(BANK.acct, "Demo account copied"); return; }
    if (action === "done") { settle(session.result); return; }
    if (action === "retry") {
      session.result = null;
      session.busy = false;
      clearError();
      session.step = session.method === "paypal" ? "login" : session.method === "crypto" ? "coin" : session.method === "bank" ? "bank" : "card";
      render();
    }
  }

  function onInput(e) {
    if (!session) return;
    const id = e.target.id;
    if (id === "altCardNum") {
      const d = e.target.value.replace(/\D/g, "").slice(0, 16);
      session.card.num = d;
      e.target.value = fmtCard(d);
      refreshPreview();
    } else if (id === "altCardName") {
      session.card.name = e.target.value;
      refreshPreview();
    } else if (id === "altCardExp") {
      let v = e.target.value.replace(/\D/g, "").slice(0, 4);
      if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2);
      session.card.exp = v;
      e.target.value = v;
      refreshPreview();
    } else if (id === "altCardCvv") {
      session.card.cvv = e.target.value.replace(/\D/g, "").slice(0, 4);
      e.target.value = session.card.cvv;
    } else if (id === "altOtp") {
      session.otp = e.target.value.replace(/\D/g, "").slice(0, 6);
      e.target.value = session.otp;
    } else if (id === "altPpEmail") {
      session.pp.email = e.target.value;
    } else if (id === "altPpPass") {
      session.pp.pass = e.target.value;
    }
    if (session.error) clearError();
  }

  function refreshPreview() {
    const node = modal.querySelector(".alt-cc");
    if (node) node.outerHTML = cardPreview();
  }

  function onKey(e) {
    if (!session || e.key !== "Enter") return;
    const id = e.target.id;
    e.preventDefault();
    if (id && id.indexOf("altCard") === 0) cardSubmit();
    else if (id === "altOtp") otpSubmit();
    else if (id === "altPpEmail" || id === "altPpPass") ppSubmit();
  }

  ZS.altPay = open;
  ZS.payMeta = function (res) {
    if (!res) return { ok: false, provider: "", receipt: "", ref2: "", ref2Label: "" };
    return {
      ok: !!res.ok,
      provider: res.providerLabel || res.provider || "",
      receipt: res.receipt || "",
      ref2: res.ref2 || "",
      ref2Label: res.ref2Label || ""
    };
  };
})();
