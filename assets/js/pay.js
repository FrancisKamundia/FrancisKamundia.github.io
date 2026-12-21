/* Bora — hosted paylink checkout: amount → details → processing → receipt. */
(function () {
  "use strict";

  const ZS = window.ZS;
  const D = ZS.seed;
  const { $, $$, icon, esc, num } = ZS;

  /* ---------------- link resolution ---------------- */

  const DESC = {
    "harvest-gala": "An evening of harvest, music and giving at Nakuru Social Hall. Your seat funds the cooperative's youth bursary.",
    "dues-2027": "Your 2027 membership dues keep the cooperative running — the meeting hall, bookkeeping and the member support fund.",
    "kudos-kitty": "A light-hearted kitty for small fines and kudos. Settle your note and keep the ledger honest.",
    "solar-schools": "Light for two classrooms in Kuresoi. Each kit arrives with a battery, two lamps and an installation visit.",
    "green-fund": "An open fund for the cooperative's tree nursery, water pans and climate training across Nakuru county.",
    "mobile-clinic": "A monthly mobile clinic for members in the rural wards — consultation, medication and maternal care.",
    "kijani-run": "A 10 km run through Nakuru town. Team entries fund sports gear for the cooperative's youth teams."
  };

  const HINT = {
    "harvest-gala": "Seats are KES 3,000. Pay for more than one and we'll keep them together.",
    "dues-2027": "Dues are KES 1,000 per member for the year. Part payments are welcome.",
    "kudos-kitty": "Notes are usually between KES 100 and KES 1,000.",
    "solar-schools": "Every KES 6,000 installs one solar kit with a battery and two lamps.",
    "green-fund": "An open fund — give any amount, any time.",
    "mobile-clinic": "KES 500 covers one consultation at the monthly clinic.",
    "kijani-run": "Team entries are KES 5,000 and include four runners."
  };

  const TYPE_HINT = {
    Event: "Choose a seat amount, or pay for a friend's seat too.",
    Dues: "Part payments are welcome — the ledger keeps the balance.",
    Fines: "Settle one note or clear the whole kitty.",
    Campaign: "Give once, or cover a full item on the wish list.",
    Contribution: "An open collection — any amount helps.",
    Merch: "Pay now and collect at the cooperative office."
  };

  const PRESETS = {
    Event: [1500, 3000, 6000],
    Dues: [1000, 2000, 4000],
    Fines: [100, 500, 1000],
    Campaign: [500, 1000, 5000],
    Contribution: [500, 1000, 2500],
    Merch: [1000, 2500, 5000]
  };

  function storedLinks() {
    const raw = ZS.store("links", []).read();
    return Array.isArray(raw) ? raw.map(l => ({
      name: l.name,
      type: l.type || "Contribution",
      slug: l.slug,
      raised: Number(l.raised) || 0,
      target: Number(l.target) || 0,
      count: Number(l.count) || 0,
      countLabel: l.countLabel || "No payments yet",
      status: "Active",
      accent: l.accent || "em",
      desc: l.desc || "A new Bora collection from Kijani Cooperative.",
      custom: true
    })) : [];
  }

  const mine = storedLinks();
  const links = mine.concat(
    D.paylinks.map(p => Object.assign({}, p)).filter(p => !mine.some(m => m.slug === p.slug))
  );

  const wanted = new URLSearchParams(location.search).get("link");
  let link = links.find(l => l.slug === wanted) || links[0];
  if (!link) link = D.paylinks[0];

  /* ---------------- state ---------------- */

  const state = {
    step: 1,
    amount: "",
    method: "M-Pesa",
    name: "Amina Wanjiru",
    phone: "+254 722 480 916",
    email: "amina@kijanicoop.org",
    msg: "",
    processing: false
  };

  let receipt = null;
  const feed = D.paylinkFeed.slice(0, 4).map(f => ({ name: f.name, note: ZS.relTime(f.min), amount: f.amount }));

  const amount = () => Math.round((Number(String(state.amount).replace(/[^\d.]/g, "")) || 0) * 100) / 100;
  const cash = v => num(v, Number.isInteger(v) ? 0 : 2);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const paidOn = d => {
    d = d || new Date();
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear() + " · " +
      String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  };

  /* ---------------- aside ---------------- */

  function renderAside() {
    $("#linkType").textContent = link.type;
    $("#linkTitle").textContent = link.name;
    $("#linkDesc").textContent = link.desc || DESC[link.slug] || "A Bora collection from Kijani Cooperative.";
    $("#asideRaised").textContent = "KES " + cash(link.raised);
    $("#asideTarget").textContent = link.target ? "of KES " + cash(link.target) : "open fund · no target";

    const pct = link.target ? Math.min(100, Math.round((link.raised / link.target) * 100)) : 100;
    $("#asideBar").style.width = pct + "%";
    $("#asidePct").textContent = link.target ? pct + "% funded" : "Open fund · every gift counts";
    $("#asideCount").textContent = link.countLabel || link.count + " supporters";

    $("#stubType").textContent = link.type;
    $("#stubSlug").textContent = "pay.bora.app/" + link.slug;
    $("#stubName").textContent = link.name;

    $("#asideFeed").innerHTML = feed.slice(0, 4).map(f =>
      '<div class="pa-frow"><span class="pa-fav">' + esc(ZS.initials(f.name)) + "</span>" +
        "<div><b>" + esc(f.name) + "</b><span>" + esc(f.note) + "</span></div>" +
        '<span class="pa-famt">' + num(f.amount) + "</span></div>"
    ).join("");
  }

  function renderPayLinks() {
    const others = links.filter(l => l.slug !== link.slug).slice(0, 5);
    $("#payLinks").innerHTML = others.map(l =>
      '<a class="pay-link" href="pay.html?link=' + encodeURIComponent(l.slug) + '">' +
        "<i></i><b>" + esc(l.name) + "</b>" + icon("arrow-up-right", 12) + "</a>"
    ).join("");
    ZS.hydrateIcons($("#payLinks"));
  }

  /* ---------------- steps ---------------- */

  function stepHead() {
    const presets = PRESETS[link.type] || [500, 1000, 2500];
    return '<div class="pc-step">' +
      "<h2>Choose an amount</h2>" +
      '<p class="pc-sub">Every shilling is receipted and posted to the cooperative ledger.</p>' +
      '<div class="pc-chips">' + presets.map(v =>
        '<button class="pc-chip" data-amt="' + v + '">KES ' + num(v) + "</button>").join("") + "</div>" +
      '<label class="pc-label" for="payAmount">Or enter your own</label>' +
      '<div class="pc-amount" id="amtBox"><span>KES</span>' +
        '<input id="payAmount" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(state.amount) + '"></div>' +
      '<div class="pc-hint">' + icon("info", 12) + "<span>" +
        esc(HINT[link.slug] || TYPE_HINT[link.type] || "Give once, or cover a friend's seat too.") + "</span></div>" +
      '<button class="btn btn-solid btn-lg btn-block" data-next>Continue ' + icon("arrow-right", 14) + "</button></div>";
  }

  const PUSH = { "M-Pesa": "safaricom", "Airtel Money": "airtel" };
  const ALT = { "Visa / Mastercard": "card", "PayPal": "paypal", "PesaPal": "pesapal", "Crypto": "crypto" };

  function railNote() {
    if (state.method === "Bank") return "Paybill 510600 · Account " + String(link.slug).toUpperCase() + " · Use your name as the reference.";
    if (state.method === "Visa / Mastercard") return "A secure card window opens for Visa and Mastercard with 3-D Secure. Nothing is stored on this page.";
    if (state.method === "PayPal") return "A secure PayPal window opens. Demo only — no PayPal account is contacted.";
    if (state.method === "PesaPal") return "PesaPal opens its host page with card and mobile money options.";
    if (state.method === "Crypto") return "A demo USDT or BTC address is shown. No real wallet is used.";
    if (state.method === "Airtel Money") return "An Airtel Money request lands on " + state.phone + " the moment you press pay.";
    return "A Safaricom STK prompt lands on " + state.phone + " the moment you press pay.";
  }

  function stepDetails() {
    const amt = amount();
    const rails = [
      ["M-Pesa", "smartphone", "Safaricom · STK push"],
      ["Airtel Money", "smartphone", "Airtel · push to pay"],
      ["Visa / Mastercard", "credit-card", "3-D Secure checkout"],
      ["PayPal", "globe", "PayPal balance · card"],
      ["PesaPal", "layers", "Hosted gateway"],
      ["Crypto", "coins", "USDT · BTC"],
      ["Bank", "bank", "Paybill transfer"]
    ];
    return '<div class="pc-step">' +
      "<h2>Your details</h2>" +
      '<p class="pc-sub">We text a receipt and email a copy you can forward to the treasurer.</p>' +
      '<div class="pc-grid2">' +
        '<div class="field"><label class="label" for="payName">Full name</label>' +
          '<input class="input" id="payName" autocomplete="name" value="' + esc(state.name) + '"></div>' +
        '<div class="field"><label class="label" for="payPhone">Phone</label>' +
          '<input class="input" id="payPhone" inputmode="tel" value="' + esc(state.phone) + '"></div>' +
      "</div>" +
      '<div class="field"><label class="label" for="payEmail">Email for the receipt</label>' +
        '<input class="input" id="payEmail" type="email" value="' + esc(state.email) + '"></div>' +
      '<div class="field"><label class="label" for="payMsg">Message (optional)</label>' +
        '<input class="input" id="payMsg" maxlength="70" placeholder="Say something to the cooperative" value="' + esc(state.msg) + '"></div>' +
      '<label class="pc-label">Pay with</label>' +
      '<div class="pc-rails">' + rails.map(([m, g, s]) =>
        '<button class="pc-rail' + (state.method === m ? " on" : "") + (m === "Bank" ? " pc-wide" : "") + '" data-method="' + m + '">' +
          icon(g, 16) + "<b>" + m + "</b><small>" + s + "</small></button>").join("") + "</div>" +
      '<div class="pc-banknote show" id="railNote">' + esc(railNote()) + "</div>" +
      '<div class="pc-summary"><span>Paying now</span><b>KES ' + cash(amt) + "</b></div>" +
      '<button class="btn btn-solid btn-lg btn-block" data-pay>Pay KES ' + cash(amt) + "</button>" +
      '<button class="btn btn-quiet btn-block" data-back>Back to amount</button></div>';
  }

  function stepSuccess() {
    const rows = [
      ["Reference", receipt.ref],
      ["Paid to", link.name]
    ];
    if (receipt.providerReceipt) {
      if (receipt.provider) rows.push(["Provider", receipt.provider]);
      rows.push(["Provider receipt", receipt.providerReceipt]);
      if (receipt.ref2) rows.push([receipt.ref2Label || "Reference", receipt.ref2]);
    }
    rows.push(["Payer", receipt.name], ["Channel", receipt.method], ["Date", receipt.date]);
    return '<div class="pc-step pc-done">' +
      '<div class="pd-check">' + icon("check", 26) + "</div>" +
      "<h2>Payment received</h2>" +
      '<p class="pc-sub">A receipt is on its way to ' + esc(state.email) + ".</p>" +
      '<div class="pd-amt">KES ' + cash(receipt.amount) + "</div>" +
      '<div class="pd-receipt">' + rows.map(([k, v]) =>
        '<div class="pd-rrow"><span>' + k + "</span><b>" + esc(v) + "</b></div>").join("") + "</div>" +
      '<button class="btn btn-solid btn-block" data-download>' + icon("download", 14) + " Download receipt</button>" +
      '<button class="btn btn-line btn-block" data-another>Make another payment</button></div>';
  }

  function render() {
    const body = $("#payBody");
    body.innerHTML = state.step === 1 ? stepHead() : state.step === 2 ? stepDetails() : stepSuccess();
    ZS.hydrateIcons(body);
    $$("#paySteps .pstep").forEach(el => {
      const n = Number(el.dataset.step);
      el.classList.toggle("on", n === state.step);
      el.classList.toggle("done", n < state.step);
    });
  }

  /* ---------------- validation ---------------- */

  function fail(el, msg) {
    if (el) { el.classList.add("bad"); el.focus(); }
    ZS.toast("Check the details", msg, "warn");
  }

  function continueToDetails() {
    const input = $("#payAmount");
    if (input) state.amount = input.value;
    if (amount() < 10) {
      const box = $("#amtBox");
      if (box) box.classList.add("bad");
      ZS.toast("Enter an amount", "A minimum of KES 10 keeps the ledger clean.", "warn");
      return;
    }
    state.step = 2;
    render();
  }

  function validateDetails() {
    const name = $("#payName"), phone = $("#payPhone"), email = $("#payEmail");
    state.name = name.value.trim();
    state.phone = phone.value.trim();
    state.email = email.value.trim();
    state.msg = ($("#payMsg") || { value: "" }).value.trim();

    if (state.name.length < 2) { fail(name, "Add the name that should appear on the receipt."); return false; }
    if ((state.phone.match(/\d/g) || []).length < 9) { fail(phone, "Add a phone number we can send the prompt to."); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) { fail(email, "Add an email address for the receipt."); return false; }
    return true;
  }

  /* ---------------- processing ---------------- */

  const WAIT = [
    ["Sending the request", () => "A prompt is on its way to " + state.phone + "."],
    ["Waiting for approval", () => state.method === "Bank" ? "Complete the transfer in your bank app." : "Approve the " + state.method + " request on your phone."],
    ["Writing the receipt", () => "Posting the line to the cooperative ledger."]
  ];

  function paintVeil(i, done) {
    const row = $$("#veilSteps .pv-step")[i];
    if (!row) return;
    row.classList.remove("on");
    row.classList.toggle("done", !!done);
    if (done) row.querySelector("i").innerHTML = icon("check", 9);
  }

  function runPayment() {
    if (state.processing || !validateDetails()) return;
    state.processing = true;

    const provider = PUSH[state.method];
    if (provider && ZS.stkPush) {
      ZS.stkPush({
        provider: provider,
        phone: state.phone,
        amount: amount(),
        accountRef: String(link.slug).toUpperCase(),
        description: link.name
      }).then(res => {
        state.processing = false;
        if (!res || !res.ok) {
          if (res && res.cancelled) ZS.toast("Payment not sent", "The push was closed before approval — nothing was charged.", "warn");
          else ZS.toast("Payment failed", (res && res.resultDesc) || "The STK request did not complete.", "error");
          return;
        }
        finishPayment(res);
      });
      return;
    }

    const alt = ALT[state.method];
    if (alt && ZS.altPay) {
      ZS.altPay({
        method: alt,
        amount: amount(),
        description: link.name,
        accountRef: String(link.slug).toUpperCase(),
        name: state.name,
        email: state.email,
        phone: state.phone
      }).then(res => {
        state.processing = false;
        if (!res || !res.ok) {
          if (res && res.cancelled) ZS.toast("Payment not completed", "The checkout was closed before you paid — nothing was charged.", "warn");
          else ZS.toast("Payment failed", (res && res.reason) || "The payment did not complete.", "error");
          return;
        }
        finishPayment(res);
      });
      return;
    }

    $("#veilSteps").innerHTML = WAIT.map(([t, d]) =>
      '<div class="pv-step"><i></i><div><b>' + esc(t) + "</b><span>" + esc(d()) + "</span></div></div>").join("");
    $("#veilTitle").textContent = WAIT[0][0];
    $("#veilSub").textContent = WAIT[0][1]();
    $("#payVeil").classList.add("open");

    paintVeil(0, false);
    setTimeout(() => {
      $("#veilTitle").textContent = WAIT[1][0];
      $("#veilSub").textContent = WAIT[1][1]();
      paintVeil(0, true);
      paintVeil(1, false);
    }, 1200);
    setTimeout(() => {
      $("#veilTitle").textContent = WAIT[2][0];
      $("#veilSub").textContent = WAIT[2][1]();
      paintVeil(1, true);
      paintVeil(2, false);
    }, 2300);
    setTimeout(() => {
      paintVeil(2, true);
      setTimeout(() => finishPayment(null), 260);
    }, 3200);
  }

  function finishPayment(res) {
    const amt = amount();
    const meta = ZS.payMeta ? ZS.payMeta(res) : {};
    link.raised = Math.round((link.raised + amt) * 100) / 100;
    link.count += 1;
    if (/^\d/.test(link.countLabel)) link.countLabel = link.countLabel.replace(/^[\d,]+/, num(link.count));
    else link.countLabel = link.count + " contribution" + (link.count === 1 ? "" : "s");

    feed.unshift({ name: state.name, note: "Just now", amount: amt });

    // A collection: record it against the merchant's organisation when the
    // ledger API is connected. Offline, this is a no-op and the demo checks out.
    if (window.ZSApi) {
      ZSApi.record({
        amountMinor: amt * 100,
        rail: state.method,
        direction: "in",
        description: "Paylink " + link.slug + (link.title ? " · " + link.title : ""),
        payerPhone: state.phone
      });
    }

    receipt = {
      ref: "ZS-" + Math.floor(170000 + Math.random() * 800000),
      amount: amt,
      method: meta.provider || state.method,
      name: state.name,
      date: paidOn(),
      provider: meta.provider || "",
      providerReceipt: meta.receipt || "",
      ref2: meta.ref2 || "",
      ref2Label: meta.ref2Label || ""
    };

    state.processing = false;
    state.step = 3;
    $("#payVeil").classList.remove("open");
    renderAside();
    render();
    if (ZS.celebrate) ZS.celebrate(document.querySelector(".pay-card"));
    ZS.toast("Payment received", "KES " + cash(amt) + " · " + (receipt.providerReceipt || receipt.ref), "success");
  }

  /* ---------------- receipt file ---------------- */

  function downloadReceipt() {
    if (!receipt) return;
    const r = receipt;
    const lines = [
      "Bora receipt",
      "----------------------------------------",
      "Reference   " + r.ref,
      "Paid to     " + link.name,
      "Organisation Kijani Cooperative",
      "Payer       " + r.name,
      "Channel     " + r.method,
      "Amount      KES " + cash(r.amount),
      "Date        " + r.date
    ];
    if (r.providerReceipt) {
      if (r.provider) lines.push("Provider        " + r.provider);
      lines.push("Provider receipt " + r.providerReceipt);
      if (r.ref2) lines.push((r.ref2Label || "Reference") + " " + r.ref2);
    }
    lines.push(
      "Status      Succeeded",
      "----------------------------------------",
      "Paybill 510600 · settles to Stanbic Bank • 4471",
      "This is a demo receipt — no real money moved."
    );
    ZS.downloadFile("bora-receipt-" + r.ref + ".txt", lines.join("\n") + "\n", "text/plain");
  }

  /* ---------------- wiring ---------------- */

  document.addEventListener("click", e => {
    const chip = e.target.closest("[data-amt]");
    if (chip) {
      state.amount = chip.dataset.amt;
      const input = $("#payAmount");
      if (input) { input.value = chip.dataset.amt; input.focus(); }
      $$(".pc-chip").forEach(c => c.classList.toggle("on", c === chip));
      const box = $("#amtBox");
      if (box) box.classList.remove("bad");
      return;
    }

    const method = e.target.closest(".pc-rail[data-method]");
    if (method) {
      state.method = method.dataset.method;
      $$(".pc-rail").forEach(r => r.classList.toggle("on", r === method));
      const note = $("#railNote");
      if (note) note.textContent = railNote();
      return;
    }

    if (e.target.closest("[data-next]")) { continueToDetails(); return; }
    if (e.target.closest("[data-back]")) { state.step = 1; render(); return; }
    if (e.target.closest("[data-pay]")) { runPayment(); return; }
    if (e.target.closest("[data-download]")) { downloadReceipt(); return; }
    if (e.target.closest("[data-another]")) {
      state.step = 1;
      state.amount = "";
      receipt = null;
      render();
      return;
    }
  });

  document.addEventListener("input", e => {
    if (e.target.id === "payAmount") {
      state.amount = e.target.value;
      $$(".pc-chip").forEach(c => c.classList.remove("on"));
      const box = $("#amtBox");
      if (box) box.classList.remove("bad");
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.id === "payAmount") { e.preventDefault(); continueToDetails(); }
  });

  renderAside();
  renderPayLinks();
  render();
})();
