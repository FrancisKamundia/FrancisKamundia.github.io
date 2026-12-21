/* Bora — Bora Give: church tithes and offerings (demo). */
(function () {
  "use strict";
  const { $, $$, money, num, esc, avatar, toast, celebrate, store, downloadFile, donut } = ZS;

  const FUNDS = { tithe: "Tithe", offering: "Offering", building: "Building fund", missions: "Missions" };
  const COLORS = { tithe: "#34d399", offering: "#a9e34b", building: "#e9dab6", missions: "#2dd4bf" };

  const CHURCHES = {
    catholic: {
      name: "Catholic Church of Kenya",
      short: "Catholic",
      branches: ["Mwangaza Parish · Nairobi", "Baraka Parish · Nakuru", "St. Clare Parish · Mombasa"],
      services: ["Sun 7:00 · First Mass", "Sun 9:30 · Main Mass", "Sun 5:00 · Evening Mass", "Sat 6:00 · Vigil"],
      base: { tithe: 186000, offering: 92000, building: 54000, missions: 31000 },
      seed: [
        { name: "Amina Wanjiru", fund: "tithe", amt: 2000, method: "M-Pesa", when: "Today · 11:04" },
        { name: "Peter Mwangi", fund: "offering", amt: 1000, method: "M-Pesa", when: "Today · 10:48" },
        { name: "Grace Njeri", fund: "building", amt: 5000, method: "Bora Wallet", when: "Today · 10:21" },
        { name: "Anonymous", fund: "missions", amt: 500, method: "M-Pesa", when: "Today · 09:52", anon: true },
        { name: "Joseph Otieno", fund: "tithe", amt: 3500, method: "Card", when: "Yesterday · 18:10" }
      ]
    },
    c3: {
      name: "C3 Church Kenya",
      short: "C3",
      branches: ["Nairobi Campus", "Mombasa Campus"],
      services: ["Sun 9:00 · First service", "Sun 11:00 · Second service", "Sun 6:00 · Evening service", "Wed 6:30 · Midweek"],
      base: { tithe: 96000, offering: 41000, building: 28000, missions: 12500 },
      seed: [
        { name: "Brian Kimani", fund: "tithe", amt: 4000, method: "M-Pesa", when: "Today · 09:12" },
        { name: "Faith Achieng", fund: "offering", amt: 800, method: "M-Pesa", when: "Today · 08:47" },
        { name: "Anonymous", fund: "missions", amt: 1500, method: "Card", when: "Yesterday · 19:02", anon: true },
        { name: "Wanjiku Mwaura", fund: "building", amt: 2500, method: "Bora Wallet", when: "Yesterday · 12:30" }
      ]
    }
  };

  const db = store("church", { church: "catholic", gifts: [] });
  const saved = db.read();
  const state = saved && typeof saved === "object" ? saved : { church: "catholic", gifts: [] };
  if (!CHURCHES[state.church]) state.church = "catholic";
  if (!Array.isArray(state.gifts)) state.gifts = [];

  let current = null;

  const card = $("#giveCard");
  const amtEl = $("#giveAmt");

  function amount() {
    return Number(String(amtEl.value).replace(/[^\d]/g, "")) || 0;
  }

  function fundsFor(id) {
    const totals = Object.assign({}, CHURCHES[id].base);
    CHURCHES[id].seed.forEach(g => { totals[g.fund] += g.amt; });
    state.gifts.filter(g => g.church === id).forEach(g => { totals[g.fund] += g.amt; });
    return totals;
  }

  function giftsFor(id) {
    return state.gifts.filter(g => g.church === id).concat(CHURCHES[id].seed).slice(0, 6);
  }

  function renderBooks() {
    const c = CHURCHES[state.church];
    const totals = fundsFor(state.church);
    const total = Object.keys(totals).reduce((a, k) => a + totals[k], 0);
    const count = CHURCHES[state.church].seed.length + state.gifts.filter(g => g.church === state.church).length;

    $("#booksSub").textContent = c.name + " · Sun to Sat";
    $("#booksTotal").textContent = money(total);
    $("#booksCount").textContent = count + (count === 1 ? " gift" : " gifts");

    donut("#fundDonut", {
      segments: Object.keys(FUNDS).map(k => ({ label: FUNDS[k], value: totals[k], color: COLORS[k] })),
      centerValue: money(total, { compact: true }).replace("KES ", ""),
      centerLabel: "this week",
      legend: false
    });

    $("#fundRows").innerHTML = Object.keys(FUNDS).map(k =>
      '<div class="op-row"><span><span class="legend-dot" style="display:inline-block;margin-right:7px;background:' + COLORS[k] + '"></span>' +
      FUNDS[k] + '</span><b>' + money(totals[k]) + '</b></div>'
    ).join("");
  }

  function renderGifts() {
    const rows = giftsFor(state.church);
    $("#giftSub").textContent = CHURCHES[state.church].name;
    $("#giftList").innerHTML = rows.map(g => {
      const shown = g.anon ? "Anonymous" : g.name;
      return '<div class="gift-row">' + avatar(shown, g.anon ? "sand" : "") +
        '<div class="gift-main"><b>' + esc(shown) + '</b><span>' + FUNDS[g.fund] + " · " + esc(g.method) + " · " + esc(g.when) + '</span></div>' +
        '<span class="gift-amt">' + money(g.amt) + '</span></div>';
    }).join("");
  }

  function renderChurch() {
    const c = CHURCHES[state.church];

    $$(".church-card").forEach(btn => {
      const on = btn.dataset.church === state.church;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    $("#churchBranch").innerHTML = c.branches.map(b => '<option value="' + esc(b) + '">' + esc(b) + "</option>").join("");
    $("#churchService").innerHTML = c.services.map(s => '<option value="' + esc(s) + '">' + esc(s) + "</option>").join("");

    renderBooks();
    renderGifts();
  }

  function syncAmount() {
    const v = amount();
    $("#giveTotal").textContent = money(v);
    $("#giveBtnAmt").textContent = money(v);
    $$(".preset", card).forEach(b => b.classList.toggle("on", Number(b.dataset.amt) === v));
  }

  function stamp() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return { when: "Today · " + hh + ":" + mm, full: ZS.dateTime(d) };
  }

  const PUSH = { "M-Pesa": "safaricom", "Airtel Money": "airtel" };
  const ALT = { Card: "card", PesaPal: "pesapal", PayPal: "paypal", Crypto: "crypto" };

  function methodLine(g) {
    if (PUSH[g.method] && g.phone !== "——") return g.method + " · " + g.phone;
    if (g.provider) {
      return g.provider.toLowerCase().indexOf(g.method.toLowerCase()) === 0 ? g.provider : g.method + " · " + g.provider;
    }
    return g.method;
  }

  function give() {
    const amt = amount();
    if (amt < 20) {
      toast("Enter an amount", "A gift needs to be at least KES 20.", "warn");
      amtEl.focus();
      return;
    }

    const mEl = $(".method.on");
    const method = mEl ? mEl.dataset.method : "M-Pesa";
    const anonSw = $("#anonSwitch");
    const repeatSw = $("#repeatSwitch");
    const branch = $("#churchBranch").value;
    const service = $("#churchService").value;
    const fund = $("#giveFund").value;
    const name = ($("#giveName").value || "").trim() || "Anonymous";
    const rawPhone = ($("#givePhone").value || "").trim();
    const phone = rawPhone.replace(/\D/g, "").slice(-4) || "——";
    const t = stamp();

    const gift = {
      church: state.church,
      ref: "ZG-" + Math.floor(100000 + Math.random() * 900000),
      name: name,
      fund: fund,
      amt: amt,
      method: method,
      phone: phone,
      branch: branch,
      service: service,
      anon: anonSw.getAttribute("aria-checked") === "true",
      repeat: repeatSw.getAttribute("aria-checked") === "true",
      when: t.when,
      date: t.full,
      at: new Date().toISOString()
    };

    const btn = $("#giveBtn");
    btn.classList.add("loading");
    btn.disabled = true;

    const provider = PUSH[method];
    if (provider && ZS.stkPush) {
      ZS.stkPush({
        provider: provider,
        phone: rawPhone,
        amount: amt,
        accountRef: branch.split(" · ")[0].toUpperCase().replace(/\s+/g, "").slice(0, 16),
        description: FUNDS[fund] + " · " + CHURCHES[state.church].short
      }).then(res => {
        btn.classList.remove("loading");
        btn.disabled = false;
        if (!res || !res.ok) {
          if (res && res.cancelled) toast("Gift not sent", "The push was closed before approval — nothing was charged.", "warn");
          else toast("Gift not completed", (res && res.resultDesc) || "The STK request did not complete.", "error");
          return;
        }
        completeGift(gift, res);
      });
      return;
    }

    const alt = ALT[method];
    if (alt && ZS.altPay) {
      ZS.altPay({
        method: alt,
        amount: amt,
        description: FUNDS[fund] + " · " + CHURCHES[state.church].short,
        accountRef: branch.split(" · ")[0].toUpperCase().replace(/\s+/g, "").slice(0, 16),
        merchant: CHURCHES[state.church].name,
        name: gift.name,
        phone: rawPhone
      }).then(res => {
        btn.classList.remove("loading");
        btn.disabled = false;
        if (!res || !res.ok) {
          if (res && res.cancelled) toast("Gift not sent", "The checkout was closed before you paid — nothing was charged.", "warn");
          else toast("Gift not completed", (res && res.reason) || "The payment did not complete.", "error");
          return;
        }
        completeGift(gift, res);
      });
      return;
    }

    setTimeout(() => completeGift(gift, null), 720);
  }

  function completeGift(gift, res) {
    const meta = ZS.payMeta ? ZS.payMeta(res) : {};
    if (meta.receipt) {
      gift.provider = meta.provider;
      gift.providerReceipt = meta.receipt;
      gift.ref2Label = meta.ref2Label;
      gift.ref2 = meta.ref2;
    }

    state.gifts.unshift(gift);
    db.write(state);
    current = gift;

    renderBooks();
    renderGifts();

    $("#rcChurch").textContent = CHURCHES[gift.church].name;
    $("#rcFund").textContent = gift.branch + " · " + FUNDS[gift.fund];
    $("#rcAmt").textContent = num(gift.amt);
    const rows = [
      ["Reference", gift.ref],
      ["Fund", FUNDS[gift.fund]],
      ["Method", methodLine(gift)],
      ["Service", gift.service],
      ["Giver", gift.name + (gift.anon ? " (anonymous on list)" : "")],
      ["Recurring", gift.repeat ? "Weekly" : "One-off"],
      ["Date", gift.date]
    ];
    if (gift.providerReceipt) {
      const extra = [];
      if (gift.provider) extra.push(["Provider", gift.provider]);
      extra.push(["Provider receipt", gift.providerReceipt]);
      if (gift.ref2) extra.push([gift.ref2Label || "Reference", gift.ref2]);
      const at = rows.findIndex(r => r[0] === "Method") + 1;
      rows.splice(at, 0, ...extra);
    }
    $("#rcRows").innerHTML = rows.map(r =>
      '<div class="rcpt-row"><span>' + r[0] + '</span><b>' + esc(r[1]) + "</b></div>").join("");

    $("#giveForm").hidden = true;
    $("#giveReceipt").hidden = false;

    const btn = $("#giveBtn");
    btn.classList.remove("loading");
    btn.disabled = false;

    toast("Gift received", money(gift.amt) + " · " + FUNDS[gift.fund], "success");
    celebrate("#giveCard");
  }

  function retry() {
    $("#giveReceipt").hidden = true;
    $("#giveForm").hidden = false;
    $("#give").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function receiptText() {
    if (!current) return "";
    const c = CHURCHES[current.church];
    const lines = [
      "Bora · giving receipt",
      "========================================",
      c.name,
      current.branch,
      current.service,
      "",
      "Amount:      " + money(current.amt),
      "Reference:   " + current.ref,
      "Fund:        " + FUNDS[current.fund],
      "Method:      " + methodLine(current)
    ];
    if (current.providerReceipt) {
      if (current.provider) lines.push("Provider:    " + current.provider);
      lines.push("Provider receipt: " + current.providerReceipt);
      if (current.ref2) lines.push((current.ref2Label || "Reference") + ": " + current.ref2);
    }
    lines.push(
      "Giver:       " + current.name + (current.anon ? " (anonymous on church list)" : ""),
      "Recurring:   " + (current.repeat ? "Weekly" : "One-off"),
      "Date:        " + current.date,
      "",
      "Demo receipt — no payment was requested and no money moved.",
      "Funds are posted separately per purpose."
    );
    return lines.join("\n");
  }

  /* ---------- wiring ---------- */
  $$(".church-card").forEach(btn => btn.addEventListener("click", () => {
    if (btn.dataset.church === state.church) return;
    state.church = btn.dataset.church;
    db.write(state);
    renderChurch();
  }));

  amtEl.addEventListener("input", () => {
    amtEl.value = amtEl.value.replace(/[^\d,]/g, "");
    syncAmount();
  });
  amtEl.addEventListener("blur", () => {
    const v = amount();
    amtEl.value = v ? num(v) : "";
    syncAmount();
  });

  $$(".preset", card).forEach(b => b.addEventListener("click", () => {
    amtEl.value = num(Number(b.dataset.amt));
    syncAmount();
  }));

  $$(".method", card).forEach(b => b.addEventListener("click", () => {
    $$(".method", card).forEach(x => x.classList.remove("on"));
    b.classList.add("on");
  }));

  $$(".check-line", card).forEach(line => {
    const sw = line.querySelector(".switch");
    if (!sw) return;
    const flip = () => {
      const on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", on ? "true" : "false");
      sw.classList.toggle("on", on);
    };
    line.addEventListener("click", flip);
    sw.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); flip(); }
    });
  });

  $("#giveBtn").addEventListener("click", give);
  $("#againBtn").addEventListener("click", retry);
  $("#downloadRcpt").addEventListener("click", () => {
    if (!current) return;
    downloadFile(current.ref + ".txt", receiptText(), "text/plain;charset=utf-8");
  });
  $("#remitBtn").addEventListener("click", () => {
    const totals = fundsFor(state.church);
    const total = Object.keys(totals).reduce((a, k) => a + totals[k], 0);
    toast("Remittance scheduled", money(total) + " moves to the church account T+1 (demo).", "info");
  });

  renderChurch();
  syncAmount();
})();
