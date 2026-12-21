/* Bora — Bora Save: savings products with Tradium custody (demo). */
(function () {
  "use strict";

  const {
    $, $$, num, money, esc, toast, openOverlay, closeOverlay,
    areaChart, celebrate, store, downloadFile
  } = ZS;

  const PRODUCTS = {
    mmf: "Money Market Fund",
    fd: "6-month Fixed Deposit",
    goal: "Goal Saver"
  };

  const GOALS = {
    school: { name: "School fees 2027", target: 240000, note: "Two terms · due Jan 2027" },
    emergency: { name: "Emergency fund", target: 90000, note: "Three months of expenses" },
    solar: { name: "Solar for the home", target: 150000, note: "Install before the long rains" }
  };

  const SEED = {
    funds: { mmf: 96300, fd: 50000, goal: 38200 },
    month: 12000,
    growth: 9240,
    goals: { school: 118000, emergency: 64000, solar: 42500 },
    activity: [
      { title: "Monthly top-up", sub: "Bora Wallet → Money Market", amt: 5000, when: "12 Nov · 07:30", icon: "coins" },
      { title: "Interest posted", sub: "Tradium · October NAV", amt: 742, when: "01 Nov · 00:05", icon: "trending-up" },
      { title: "School fees goal", sub: "Earmarked from Money Market", amt: 3000, when: "28 Oct · 18:12", icon: "target" },
      { title: "Withdrawal", sub: "Goal Saver → Bora Wallet", amt: -2500, when: "21 Oct · 09:40", icon: "arrow-down" }
    ]
  };

  const db = store("savings", SEED);
  let state = db.read();
  let mode = "add";

  const total = () => state.funds.mmf + state.funds.fd + state.funds.goal;

  /* ---------------- render ---------------- */

  function renderTotals() {
    const t = total();
    $("#pfValue").textContent = num(t);
    $("#pfMmf").textContent = num(state.funds.mmf);
    $("#pfFd").textContent = num(state.funds.fd);
    $("#pfGoal").textContent = num(state.funds.goal);
    $("#pfGrowth").textContent = num(state.growth);
    $("#stTotal").textContent = num(t);
    $("#stMonth").textContent = "+" + num(state.month);
    $("#stGrowth").textContent = "+" + num(state.growth);
    $("#stAvail").textContent = num(state.funds.mmf);
    $$("[data-fund-amt]").forEach(el => { el.textContent = money(state.funds[el.dataset.fundAmt]); });
  }

  function renderGoals() {
    $("#goalList").innerHTML = Object.keys(GOALS).map(key => {
      const g = GOALS[key], saved = state.goals[key] || 0;
      const pct = Math.max(0, Math.min(100, (saved / g.target) * 100));
      return '<div class="goal">' +
        '<div class="goal-top"><div><div class="goal-name">' + esc(g.name) + '</div>' +
        '<div class="goal-note">' + esc(g.note) + '</div></div>' +
        '<button class="btn btn-xs btn-line" data-goal="' + key + '">Fund</button></div>' +
        '<div class="goal-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
        '<div class="goal-meta"><span>' + esc(money(saved)) + " of " + esc(money(g.target)) + "</span><span>" + Math.round(pct) + "%</span></div></div>";
    }).join("");
  }

  function renderActivity() {
    $("#saveActivity").innerHTML = state.activity.slice(0, 6).map(a => {
      const minus = a.amt < 0;
      return '<div class="rew-row' + (minus ? " minus" : "") + '">' +
        '<span class="rew-ic">' + ZS.icon(a.icon || "coins", 13) + "</span>" +
        '<div class="rew-main"><b>' + esc(a.title) + "</b><span>" + esc(a.sub) + " · " + esc(a.when) + "</span></div>" +
        '<span class="rew-amt">' + (minus ? "−" : "+") + num(Math.abs(a.amt)) + "</span></div>";
    }).join("");
  }

  /* ---------------- projection ---------------- */

  function projection() {
    const step = 5000, annual = 0.094;
    const data = [0], labels = ["Now"], full = ["Today"];
    let v = 0;
    for (let m = 1; m <= 12; m++) {
      v = (v + step) * (1 + annual / 12);
      data.push(Math.round(v));
      const d = new Date(2026, 10 + m, 1);
      labels.push(d.toLocaleDateString("en-KE", { month: "short" }));
      full.push(d.toLocaleDateString("en-KE", { month: "long", year: "numeric" }));
    }
    areaChart($("#projChart"), {
      data, labels, fullLabels: full, height: 180, min: 0,
      yFmt: x => Math.round(x / 1000) + "K",
      tipFmt: x => money(x)
    });
    $("#projTotal").textContent = money(data[12]);
    $("#projGain").textContent = "+" + num(data[12] - step * 12);
  }

  function render() {
    renderTotals();
    renderGoals();
    renderActivity();
    db.write(state);
  }

  /* ---------------- modal ---------------- */

  const PUSH_PHONE = { safaricom: "0712 884 102", airtel: "0733 210 902" };
  const SAVE_NAME = "Amina Wanjiru";

  function pushProvider() {
    const source = $("#saveSource").value;
    if (source.indexOf("M-Pesa") === 0) return "safaricom";
    if (source.indexOf("Airtel") === 0) return "airtel";
    return null;
  }

  function altMethod() {
    const source = $("#saveSource").value;
    if (source.indexOf("Visa") === 0 || source.indexOf("Mastercard") === 0) return "card";
    if (source.indexOf("PayPal") === 0) return "paypal";
    if (source.indexOf("PesaPal") === 0) return "pesapal";
    if (source.indexOf("Crypto") === 0) return "crypto";
    return null;
  }

  function sourceNote() {
    const provider = mode === "add" ? pushProvider() : null;
    if (provider) {
      $("#saveNote").innerHTML = ZS.icon("smartphone", 12) +
        "<span>An " + (provider === "airtel" ? "Airtel Money" : "M-Pesa") +
        " STK prompt lands on your phone. Approve it to fund the deposit — this is a demo prompt.</span>";
      return;
    }
    const alt = mode === "add" ? altMethod() : null;
    if (alt) {
      const copy = {
        card: "A secure card window opens for Visa and Mastercard. The deposit is credited after 3-D Secure — demo only.",
        paypal: "A PayPal window opens. Demo only — no PayPal account is contacted.",
        pesapal: "PesaPal hosts the secure page with card and mobile money options.",
        crypto: "A demo USDT or BTC address is shown. No real wallet is used."
      }[alt];
      $("#saveNote").innerHTML = ZS.icon(alt === "crypto" ? "coins" : "lock", 12) + "<span>" + copy + "</span>";
      return;
    }
    $("#saveNote").innerHTML = mode === "add"
      ? ZS.icon("lock", 12) + "<span>Demo entry: no debit is made. Funds would be placed with the fund manager the next business day.</span>"
      : ZS.icon("clock", 12) + "<span>Withdrawals from the money market fund are paid to your wallet on the next business day (T+1). Available now: <b>" + money(state.funds.mmf) + "</b>.</span>";
  }

  function openSave(kind, opts) {
    opts = opts || {};
    mode = kind;
    const isAdd = kind === "add";

    $("#saveEyebrow").textContent = isAdd ? "Add to savings" : "Withdraw";
    $("#saveTitle").textContent = isAdd ? "Add money" : "Withdraw to wallet";
    $("#saveConfirm").textContent = isAdd ? "Add money" : "Withdraw";

    const product = $("#saveProduct");
    product.disabled = !isAdd;
    product.value = opts.product || "mmf";
    $("#saveGoal").value = opts.goal || "";
    $("#saveAmt").value = "";
    $("#saveAmt").classList.remove("bad");

    $("#goalField").hidden = !isAdd;
    $("#sourceField").hidden = !isAdd;
    sourceNote();

    openOverlay("#saveModal");
    setTimeout(() => $("#saveAmt").focus(), 120);
  }

  function commit() {
    const raw = $("#saveAmt").value.replace(/[,\s]/g, "");
    const amt = Number(raw);
    const isAdd = mode === "add";

    if (!raw || !isFinite(amt) || amt < 100) {
      $("#saveAmt").classList.add("bad");
      $("#saveAmt").focus();
      toast("Check the amount", "Enter at least KES 100.", "warn");
      return;
    }
    if (!isAdd && amt > state.funds.mmf) {
      $("#saveAmt").classList.add("bad");
      $("#saveAmt").focus();
      toast("Not available", "The money market fund holds " + money(state.funds.mmf) + ".", "warn");
      return;
    }

    const product = $("#saveProduct").value;
    const goal = $("#saveGoal").value;
    const source = $("#saveSource").value;
    const provider = isAdd ? pushProvider() : null;
    const alt = isAdd ? altMethod() : null;
    const btn = $("#saveConfirm");

    if (provider && ZS.stkPush) {
      btn.classList.add("loading");
      btn.disabled = true;
      ZS.stkPush({
        provider: provider,
        phone: PUSH_PHONE[provider],
        amount: amt,
        accountRef: "BORASAVE",
        description: PRODUCTS[product]
      }).then(res => {
        btn.classList.remove("loading");
        btn.disabled = false;
        if (!res || !res.ok) {
          if (res && res.cancelled) toast("Deposit not sent", "The push was closed before approval — nothing was charged.", "warn");
          else toast("Deposit failed", (res && res.resultDesc) || "The STK request did not complete.", "warn");
          return;
        }
        settle(amt, product, goal, source, res);
      });
      return;
    }

    if (alt && ZS.altPay) {
      btn.classList.add("loading");
      btn.disabled = true;
      ZS.altPay({
        method: alt,
        amount: amt,
        description: PRODUCTS[product],
        accountRef: "BORASAVE",
        merchant: "Bora Savings",
        name: SAVE_NAME
      }).then(res => {
        btn.classList.remove("loading");
        btn.disabled = false;
        if (!res || !res.ok) {
          if (res && res.cancelled) toast("Deposit not sent", "The checkout was closed before you paid — nothing was charged.", "warn");
          else toast("Deposit failed", (res && res.reason) || "The payment did not complete.", "warn");
          return;
        }
        settle(amt, product, goal, source, res);
      });
      return;
    }

    btn.classList.add("loading");
    btn.disabled = true;
    setTimeout(() => {
      btn.classList.remove("loading");
      btn.disabled = false;
      settle(amt, product, goal, source, null);
    }, 650);
  }

  function settle(amt, product, goal, source, res) {
    const isAdd = mode === "add";
    const meta = ZS.payMeta ? ZS.payMeta(res) : {};
    const rail = source.split(" · ")[0];
    const extra = meta.provider && meta.provider !== rail ? " · " + meta.provider : "";
    const ref = (extra || "") + (meta.receipt ? " · " + meta.receipt : "");

    if (isAdd) {
      state.funds[product] += amt;
      state.month += amt;
      if (goal && state.goals[goal] !== undefined) state.goals[goal] += amt;
      state.activity.unshift({
        title: (source.split(" · ")[0]) + " top-up",
        sub: PRODUCTS[product] + (goal ? " · " + GOALS[goal].name : "") + ref,
        amt, when: "Just now", icon: "coins"
      });
      toast("Saved " + money(amt), PRODUCTS[product] + " · portfolio " + money(total()), "success");
      celebrate("#portfolioCard");
    } else {
      state.funds.mmf -= amt;
      state.activity.unshift({
        title: "Withdrawal to wallet",
        sub: "Money Market Fund · T+1",
        amt: -amt, when: "Just now", icon: "arrow-down"
      });
      toast("Withdrawal queued", money(amt) + " arrives tomorrow.", "info");
    }

    render();
    closeOverlay("#saveModal");
    $("#saveGoal").value = "";
  }

  /* ---------------- statement ---------------- */

  function statement() {
    const rows = [["date", "description", "detail", "amount_kes"]];
    state.activity.forEach(a => rows.push([a.when, a.title, a.sub, a.amt]));
    rows.push(["", "Money market", "closing balance", state.funds.mmf]);
    rows.push(["", "Fixed deposit", "closing balance", state.funds.fd]);
    rows.push(["", "Goal saver", "closing balance", state.funds.goal]);
    const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    downloadFile("bora_savings_2026-11-17.csv", csv);
  }

  /* ---------------- wiring ---------------- */

  function init() {
    render();
    projection();

    $("#addBtn").addEventListener("click", () => openSave("add"));
    $("#withdrawBtn").addEventListener("click", () => openSave("withdraw"));
    $("#saveConfirm").addEventListener("click", commit);
    $("#saveAmt").addEventListener("input", e => e.target.classList.remove("bad"));
    $("#saveSource").addEventListener("change", sourceNote);
    $("#saveAmt").addEventListener("keydown", e => { if (e.key === "Enter") commit(); });
    $("#statementBtn").addEventListener("click", statement);

    $$("[data-add]").forEach(b => b.addEventListener("click", () => openSave("add", { product: b.dataset.add })));
    $("#goalList").addEventListener("click", e => {
      const b = e.target.closest("[data-goal]");
      if (b) openSave("add", { product: "goal", goal: b.dataset.goal });
    });

    document.addEventListener("click", e => {
      const closer = e.target.closest("[data-close]");
      if (closer && closer.closest(".modal")) closeOverlay(closer.closest(".modal"));
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
