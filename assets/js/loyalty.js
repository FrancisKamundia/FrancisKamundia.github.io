/* Bora — Bora Rewards: mall + Jaza loyalty pass (demo). */
(function () {
  "use strict";

  const {
    $, $$, num, money, esc, toast, openOverlay, closeOverlay,
    qrSvg, celebrate, hydrateIcons, store
  } = ZS;

  const TIERS = [
    { name: "Mwanzo", min: 0 },
    { name: "Kijani", min: 2500 },
    { name: "Dhahabu", min: 7500 }
  ];

  const REWARDS = [
    { id: "mall500", name: "KES 500 mall voucher", sub: "Any participating store · 90 days", cost: 500, icon: "ticket" },
    { id: "jaza1000", name: "KES 1,000 Jaza basket", sub: "Groceries, fresh and household", cost: 1000, icon: "store" },
    { id: "airtime", name: "Airtime · KES 250", sub: "Safaricom or Airtel, instantly", cost: 800, icon: "smartphone" },
    { id: "bursary", name: "School kit donation", sub: "Sent to the Kijani bursary", cost: 1200, icon: "graduation" }
  ];

  const SEED = {
    points: 3480,
    history: [
      { title: "Mavuno Books", sub: "Mwangaza Mall · Karen", pts: 240, when: "Today · 11:04" },
      { title: "Jaza Supermarkets", sub: "Kilimani · launch 2×", pts: 380, when: "Today · 08:12" },
      { title: "KES 500 mall voucher", sub: "Zawadi Gifts · redeemed", pts: -500, when: "Yesterday · 16:40" },
      { title: "Tende Coffee", sub: "Mwangaza Mall · Westlands", pts: 120, when: "Sat · 09:22" }
    ]
  };

  const db = store("loyalty", SEED);
  let state = db.read();
  let pending = null;

  /* ---------------- tiers ---------------- */

  function tierInfo(points) {
    let i = 0;
    while (i + 1 < TIERS.length && points >= TIERS[i + 1].min) i++;
    const cur = TIERS[i], next = TIERS[i + 1];
    if (!next) return { name: cur.name, pct: 100, note: "Top tier · early access" };
    const pct = Math.max(0, Math.min(100, ((points - cur.min) / (next.min - cur.min)) * 100));
    return { name: cur.name, pct, note: num(next.min - points) + " points to " + next.name };
  }

  /* ---------------- render ---------------- */

  function renderPass() {
    $("#passPoints").textContent = num(state.points);
    const t = tierInfo(state.points);
    $("#passTier").textContent = t.name;
    $("#tierNote").textContent = t.note;
    $("#tierPct").textContent = Math.round(t.pct) + "%";
    $("#tierBar").style.width = t.pct + "%";
  }

  function renderHistory() {
    const rows = state.history.slice(0, 6).map(h => {
      const minus = h.pts < 0;
      return '<div class="rew-row' + (minus ? " minus" : "") + '">' +
        '<span class="rew-ic">' + ZS.icon(minus ? "ticket" : "store", 13) + "</span>" +
        '<div class="rew-main"><b>' + esc(h.title) + "</b><span>" + esc(h.sub) + " · " + esc(h.when) + "</span></div>" +
        '<span class="rew-amt">' + (minus ? "−" : "+") + num(Math.abs(h.pts)) + "</span></div>";
    }).join("");
    $("#rewList").innerHTML = rows || '<div class="rew-row"><span class="rew-main">No activity yet.</span></div>';
    $("#rewCount").textContent = state.history.length + " entries · last 30 days";
  }

  function renderRewards() {
    $("#rewardGrid").innerHTML = REWARDS.map(r => {
      const ok = state.points >= r.cost;
      return '<article class="reward' + (ok ? "" : " locked") + '">' +
        '<span class="reward-ic">' + ZS.icon(r.icon, 16) + "</span>" +
        '<div><div class="reward-name">' + esc(r.name) + '</div><div class="reward-sub">' + esc(r.sub) + "</div></div>" +
        '<div class="reward-foot"><span class="reward-cost">' + num(r.cost) + " pts</span>" +
        '<button class="btn btn-line btn-sm" data-redeem="' + r.id + '"' + (ok ? "" : " disabled") + ">Redeem</button></div></article>";
    }).join("");
  }

  function render() {
    renderPass();
    renderHistory();
    renderRewards();
    db.write(state);
  }

  /* ---------------- earn ---------------- */

  function openScan(prefillJaza) {
    $("#scanStore").selectedIndex = prefillJaza ? 0 : 4;
    $("#scanAmount").value = "";
    $("#scanDate").value = new Date().toISOString().slice(0, 10);
    openOverlay("#scanModal");
    setTimeout(() => $("#scanAmount").focus(), 120);
  }

  function addPoints() {
    const sel = $("#scanStore");
    const label = sel.options[sel.selectedIndex].text;
    const mult = Number(sel.options[sel.selectedIndex].dataset.mult || 1) || 1;
    const raw = $("#scanAmount").value.replace(/[,\s]/g, "");
    const amount = Number(raw);

    if (!raw || !isFinite(amount) || amount < 100) {
      $("#scanAmount").classList.add("bad");
      $("#scanAmount").focus();
      toast("Amount too small", "Enter a receipt of at least KES 100.", "warn");
      return;
    }
    $("#scanAmount").classList.remove("bad");

    const pts = Math.floor(amount / 100) * mult;
    state.points += pts;
    state.history.unshift({
      title: label.split(" · ")[0],
      sub: mult > 1 ? "Jaza · launch 2× on " + money(amount) : label,
      pts,
      when: "Just now"
    });
    render();
    closeOverlay("#scanModal");
    toast("+" + num(pts) + " points", label + " · balance " + num(state.points) + " pts", "success");
    celebrate("#passCard");
  }

  /* ---------------- redeem ---------------- */

  function openRedeem(id) {
    const r = REWARDS.find(x => x.id === id);
    if (!r) return;
    if (state.points < r.cost) {
      toast("Not enough points", num(r.cost - state.points) + " more needed for " + r.name + ".", "warn");
      return;
    }
    pending = r;
    $("#redeemTitle").textContent = "Claim reward";
    $("#redeemBody").innerHTML =
      '<div class="row between gap-12" style="align-items:flex-start">' +
        '<div><div class="reward-name">' + esc(r.name) + "</div>" +
        '<div class="reward-sub">' + esc(r.sub) + "</div></div>" +
        '<span class="reward-ic">' + ZS.icon(r.icon, 16) + "</span></div>" +
      '<div class="op-list" style="margin-top:18px">' +
        '<div class="op-row"><span>Cost</span><b>' + num(r.cost) + " pts</b></div>" +
        '<div class="op-row"><span>Your balance</span><b>' + num(state.points) + " pts</b></div>" +
        '<div class="op-row"><span>Balance after</span><b>' + num(state.points - r.cost) + " pts</b></div>" +
      "</div>" +
      '<div class="note" style="margin-top:16px"><span data-icon="info" data-size="12"></span>' +
      "<span>Demo redemption: a voucher code is generated on this device. Nothing is sent to a store or redeemed for goods.</span></div>";
    $("#redeemFoot").innerHTML =
      '<button class="btn btn-ghost" data-close>Not yet</button>' +
      '<button class="btn btn-solid" id="redeemConfirm">Redeem ' + num(r.cost) + " points</button>";
    hydrateIcons($("#redeemModal"));
    openOverlay("#redeemModal");
  }

  function voucherCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return "ZR-" + out;
  }

  function confirmRedeem() {
    if (!pending) return;
    const r = pending;
    state.points -= r.cost;
    const code = voucherCode();
    state.history.unshift({ title: r.name, sub: "Voucher " + code, pts: -r.cost, when: "Just now" });
    pending = null;

    $("#redeemTitle").textContent = "Voucher issued";
    $("#redeemBody").innerHTML =
      '<div style="text-align:center;padding:6px 0 2px">' +
        '<div class="eyebrow plain" style="justify-content:center">Show this at the till</div>' +
        '<div class="mono" style="font-size:26px;letter-spacing:.12em;margin:14px 0 6px;color:var(--em-bright)">' + code + "</div>" +
        '<div class="small dim">' + esc(r.name) + " · valid 90 days</div>" +
      "</div>" +
      '<div class="op-list" style="margin-top:18px">' +
        '<div class="op-row"><span>Points left</span><b>' + num(state.points) + "</b></div>" +
        '<div class="op-row"><span>Next tier</span><b>' + esc(tierInfo(state.points).note) + "</b></div>" +
      "</div>";
    $("#redeemFoot").innerHTML =
      '<button class="btn btn-line" id="copyVoucher"><span data-icon="copy" data-size="13"></span> Copy code</button>' +
      '<button class="btn btn-solid" data-close>Done</button>';
    hydrateIcons($("#redeemModal"));
    $("#copyVoucher").addEventListener("click", () => ZS.copy(code, "Voucher code copied"));
    render();
    toast("Reward redeemed", r.name + " · " + code, "success");
    celebrate("#passCard");
  }

  /* ---------------- wiring ---------------- */

  function switchProgramme(key) {
    $$(".ptab").forEach(t => {
      const on = t.dataset.prog === key;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("#mallPanel").hidden = key !== "mall";
    $("#jazaPanel").hidden = key !== "jaza";
  }

  function init() {
    $("#passQr").innerHTML = qrSvg("bora://rewards/AW-2041", 104);
    render();

    $$(".ptab").forEach(t => t.addEventListener("click", () => switchProgramme(t.dataset.prog)));
    $("#scanBtn").addEventListener("click", () => openScan(false));
    $("#jazaScan").addEventListener("click", () => openScan(true));
    $("#scanAdd").addEventListener("click", addPoints);
    $("#scanAmount").addEventListener("input", e => e.target.classList.remove("bad"));
    $("#scanAmount").addEventListener("keydown", e => { if (e.key === "Enter") addPoints(); });

    $("#rewardGrid").addEventListener("click", e => {
      const b = e.target.closest("[data-redeem]");
      if (b && !b.disabled) openRedeem(b.dataset.redeem);
    });

    document.addEventListener("click", e => {
      if (e.target.closest("#redeemConfirm")) { confirmRedeem(); return; }
      const closer = e.target.closest("[data-close]");
      if (closer) {
        const modal = closer.closest(".modal");
        if (modal) closeOverlay(modal);
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
