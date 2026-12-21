/* Bora — console controller (Kijani Cooperative workspace). */
(function () {
  "use strict";

  const D = window.ZS.seed;
  const ZS = window.ZS;
  const { $, $$, money, num, relTime, esc, initials, toast, openOverlay, closeOverlay, copy, downloadFile, celebrate } = ZS;

  /* ---------------- collections ---------------- */
  const TYPE_ICON = { Event: "ticket", Dues: "users", Fines: "gift", Campaign: "sun", Contribution: "globe", Merch: "box" };
  const TYPE_ACCENT = { Event: "sand", Dues: "em", Fines: "amber", Campaign: "lime", Contribution: "teal", Merch: "sky" };
  const STATUS_CLS = { Succeeded: "ok", Pending: "pending", Refunded: "neutral", Failed: "failed", Settled: "ok", "In transit": "pending", Active: "ok", Draft: "neutral", "Paid up": "ok", "Balance due": "pending" };

  const linksStore = ZS.store("links", []);

  function normaliseLink(raw) {
    const target = Number(raw.target) || 0;
    const tier = Number(raw.tier) || 0;
    return {
      name: raw.name,
      type: raw.type || "Contribution",
      slug: raw.slug,
      raised: 0,
      target,
      tier,
      count: 0,
      countLabel: "No payments yet",
      status: "Active",
      updated: "Just published",
      accent: raw.accent || TYPE_ACCENT[raw.type] || "em",
      desc: raw.desc || "",
      custom: true
    };
  }

  linksStore.read().forEach(raw => {
    if (!raw || !raw.slug || D.paylinks.some(p => p.slug === raw.slug)) return;
    D.paylinks.push(normaliseLink(raw));
  });

  /* ---------------- state ---------------- */
  const VALID = ["overview", "payments", "paylinks", "transactions", "members", "payouts", "settings"];
  let view = "overview";
  let period = "30";
  let payFilter = "all";
  let memberFilter = "all";
  let query = "";
  let selectedType = "Event";
  let receiptOn = true;
  let lastView = null;

  /* ---------------- helpers ---------------- */
  function linkFor(slug) {
    return location.href.replace(/[^/]*$/, "") + "pay.html?link=" + slug;
  }
  function statusChip(status) {
    return '<span class="status ' + (STATUS_CLS[status] || "neutral") + '">' + esc(status) + "</span>";
  }
  function typeIcon(type) { return TYPE_ICON[type] || "link"; }
  function avatarOf(name) { return ZS.avatar(name, ""); }
  function delta(v, text) {
    const up = v >= 0;
    return '<span class="delta ' + (up ? "up" : "down") + '">' + ZS.icon(up ? "trending-up" : "arrow-down", 11) + " " + (up ? "+" : "") + v + "%" + (text ? " " + text : "") + "</span>";
  }
  function sum(list, key) { return list.reduce((a, i) => a + (Number(i[key]) || 0), 0); }

  /* ---------------- overview ---------------- */
  function series() {
    if (period === "7") return { data: D.revenue7.data, labels: D.revenue7.labels, total: D.revenue7.data.reduce((a, b) => a + b, 0), delta: 9.6 };
    if (period === "90") return { data: D.revenue90.data, labels: D.revenue90.labels, full: D.revenue90.full, total: 6728400, delta: 24.1 };
    return { data: D.revenue30.data, labels: D.revenue30.labels, full: D.revenue30.full, total: 2146800, delta: 18.4 };
  }

  function viewOverview() {
    const k = D.kpis, s = series();
    const top = D.paylinks.slice().filter(p => p.status !== "Draft").sort((a, b) => b.raised - a.raised).slice(0, 3);
    const ladder = [
      { name: "Collected", tone: "var(--em)", val: k.collected, pct: 100, note: "all channels" },
      { name: "Settled to Stanbic", tone: "var(--sand)", val: k.settled, pct: 96.8, note: "T+1" },
      { name: "Still outstanding", tone: "var(--amber)", val: k.outstanding, pct: 3.2, note: "44 members" }
    ];

    return '' +
      '<div class="pg-head">' +
        '<div class="pg-title">' +
          '<div class="eyebrow">Tuesday · 17 November 2026</div>' +
          '<h1 class="serif">Good afternoon, Amina.</h1>' +
          '<p>Four collections are live and last night&rsquo;s statement is already 92% reconciled. Two exceptions need a steward.</p>' +
        "</div>" +
        '<div class="pg-tools">' +
          '<div class="seg" role="group" aria-label="Period">' +
            ["7", "30", "90"].map(p => '<button data-period="' + p + '" class="' + (period === p ? "on" : "") + '">' + (p === "7" ? "7 days" : p === "30" ? "30 days" : "90 days") + "</button>").join("") +
          "</div>" +
          '<button class="btn btn-line btn-sm" data-act="export"><span data-icon="download" data-size="14"></span> Export</button>' +
        "</div>" +
      "</div>" +

      '<div class="pulse-grid">' +
        '<section class="panel pulse-main">' +
          '<div class="pulse-top">' +
            '<div>' +
              '<div class="pulse-label"><span class="live-dot"></span> Collected this period</div>' +
              '<div class="pulse-amount">' + money(s.total) + "</div>" +
              '<div class="pulse-meta">' + delta(s.delta) + "<span>against the previous period</span><span class=\"dotsep\"></span><span>" + (period === "7" ? "7 days" : period === "30" ? "30 days" : "90 days") + " to 17 Nov</span></div>" +
            "</div>" +
            '<span class="chip"><span data-icon="refresh" data-size="11"></span> Synced 06:42</span>' +
          "</div>" +
          '<div class="pulse-chart" id="revChart"></div>' +
        "</section>" +

        '<section class="panel ladder">' +
          '<div class="ladder-head"><div class="panel-title">Settlement ladder</div><span class="ladder-sub">T+1 to Stanbic</span></div>' +
          '<div class="ladder-list">' +
            ladder.map(l =>
              '<div class="ladder-row">' +
                '<span class="lr-name"><i style="background:' + l.tone + '"></i>' + l.name + "</span>" +
                "<b>" + money(l.val) + "</b>" +
                '<div class="progress"><i style="width:' + l.pct + "%;background:" + l.tone + '"></i></div>' +
              "</div>"
            ).join("") +
          "</div>" +
          '<div class="ladder-foot"><span data-icon="clock" data-size="12"></span> Next payout 18 Nov, 09:00 · KES 96,480.75 in transit</div>' +
        "</section>" +
      "</div>" +

      '<div class="mini-grid">' +
        '<div class="panel mini"><span class="mini-label">Payer conversion</span><span class="mini-val">' + k.conversion + '%</span><span class="mini-foot">' + ZS.icon("trending-up", 10) + "+" + k.conversionDelta + "% vs last month</span></div>" +
        '<div class="panel mini"><span class="mini-label">Processing fees</span><span class="mini-val">' + money(k.fees) + '</span><span class="mini-foot">1.2% blended rate</span></div>' +
        '<div class="panel mini"><span class="mini-label">Refunded</span><span class="mini-val">' + money(k.refunds) + '</span><span class="mini-foot">2 receipts this month</span></div>' +
        '<div class="panel mini"><span class="mini-label">Average receipt</span><span class="mini-val">' + money(Math.round(k.collected / 672)) + '</span><span class="mini-foot">672 receipts</span></div>' +
      "</div>" +

      '<div class="split-grid">' +
        '<section class="panel">' +
          '<div class="tbl-head"><div><h3>Latest receipts</h3><span class="panel-sub">Straight from the paylinks</span></div><div class="spacer"></div><button class="btn btn-quiet btn-sm" data-act="go-payments">View all ' + ZS.icon("arrow-right", 12) + "</button></div>" +
          '<div class="feed">' + D.recentPayments.map((p, i) =>
            '<button class="feed-row" data-payment="' + D.payments[i].id + '">' +
              avatarOf(p.name) +
              '<span class="feed-main"><b>' + esc(p.name) + "</b><span>" + esc(p.paylink) + " · " + esc(p.channel) + "</span></span>" +
              '<span class="feed-amt">+' + money(p.amount) + "</span>" +
              '<span class="feed-time">' + relTime(p.min) + "</span>" +
            "</button>"
          ).join("") + "</div>" +
        "</section>" +

        '<section class="panel channel-panel">' +
          '<div class="tbl-head" style="padding:0 0 12px;border-bottom:0"><div><h3>Channel mix</h3><span class="panel-sub">Share of settled value</span></div></div>' +
          '<div id="channelDonut"></div>' +
          '<div class="top-links">' +
            '<h5>Top collections</h5>' +
            top.map(p => '<button class="tl-row" data-paylink="' + p.slug + '"><span style="background:var(--' + (p.accent === "em" ? "em" : p.accent) + ')"></span>' + esc(p.name) + "<b>" + money(p.raised, { compact: true }) + "</b></button>").join("") +
          "</div>" +
        "</section>" +
      "</div>";
  }

  function mountOverview() {
    const s = series();
    ZS.areaChart($("#revChart"), {
      data: s.data,
      labels: s.labels,
      fullLabels: s.full,
      height: 196,
      tipFmt: v => money(v)
    });
    ZS.donut($("#channelDonut"), {
      segments: D.channelSplit.map(c => ({ label: c.label, value: c.value, color: c.color, display: c.display })),
      centerValue: "2.15M",
      centerLabel: "collected"
    });
  }

  /* ---------------- payments ---------------- */
  function filteredPayments() {
    const q = query.trim().toLowerCase();
    return D.payments.filter(p => {
      if (payFilter !== "all" && p.status !== payFilter) return false;
      if (!q) return true;
      return (p.name + " " + p.id + " " + p.ref + " " + p.paylink + " " + p.channel).toLowerCase().includes(q);
    });
  }

  function paymentRows(list) {
    if (!list.length) {
      return '<tr><td colspan="7"><div class="empty"><h4>Nothing matches that view</h4><p>Try a different filter or clear the search.</p></div></td></tr>';
    }
    return list.map(p =>
      '<tr class="clickable" data-payment="' + p.id + '">' +
        '<td><div class="cell-main">' + avatarOf(p.name) + '<div><div class="cell-title">' + esc(p.name) + '</div><div class="cell-sub">' + esc(p.phone) + "</div></div></div></td>" +
        "<td>" + esc(p.paylink) + "</td>" +
        '<td><span class="badge badge-' + (D.channelMeta[p.channel] ? D.channelMeta[p.channel].cls : "mute") + '">' + esc(p.channel) + "</span></td>" +
        '<td class="num">' + esc(p.ref) + "</td>" +
        '<td class="num">' + relTime(p.min) + "</td>" +
        '<td class="num strong t-right">' + money(p.amount) + "</td>" +
        "<td>" + statusChip(p.status) + "</td>" +
      "</tr>"
    ).join("");
  }

  function viewPayments() {
    const list = filteredPayments();
    const total = sum(list, "amount");
    return '' +
      '<div class="pg-head">' +
        '<div class="pg-title"><div class="eyebrow">Collections</div><h1 class="serif">Payments</h1>' +
        '<p>Every receipt from a paylink, paybill or bank transfer — with the payer identity attached.</p></div>' +
        '<div class="pg-tools"><div class="chip"><span data-icon="receipt" data-size="11"></span> ' + list.length + " receipts</div><button class=\"btn btn-line btn-sm\" data-act=\"export\"><span data-icon=\"download\" data-size=\"14\"></span> Export</button></div>" +
      "</div>" +
      '<div class="stat-chips">' +
        '<div class="stat-chip"><span>Filtered value</span><b>' + money(total) + "</b></div>" +
        '<div class="stat-chip"><span>Succeeded</span><b>' + D.payments.filter(p => p.status === "Succeeded").length + "</b></div>" +
        '<div class="stat-chip"><span>In flight</span><b>' + D.payments.filter(p => p.status === "Pending").length + "</b></div>" +
        '<div class="stat-chip"><span>Needs attention</span><b>' + D.payments.filter(p => p.status === "Refunded" || p.status === "Failed").length + "</b></div>" +
      "</div>" +
      '<section class="panel">' +
        '<div class="tbl-head"><h3>All receipts</h3><div class="spacer"></div><span class="panel-sub">Most recent first</span></div>' +
        '<div class="filter-row">' + ["all", "Succeeded", "Pending", "Refunded", "Failed"].map(f =>
          '<button class="fchip ' + (payFilter === f ? "on" : "") + '" data-pfilter="' + f + '">' + (f === "all" ? "All" : f) + "</button>"
        ).join("") + "</div>" +
        '<div class="table-wrap"><table class="table">' +
          "<thead><tr><th>Payer</th><th>Paylink</th><th>Channel</th><th>Reference</th><th>Time</th><th class=\"t-right\">Amount</th><th>Status</th></tr></thead>" +
          "<tbody>" + paymentRows(list) + "</tbody></table></div>" +
      "</section>";
  }

  /* ---------------- paylinks ---------------- */
  function viewPaylinks() {
    const q = query.trim().toLowerCase();
    const list = D.paylinks.filter(p => !q || (p.name + " " + p.type).toLowerCase().includes(q));
    const active = D.paylinks.filter(p => p.status === "Active").length;
    const raised = sum(D.paylinks, "raised");
    const targeted = D.paylinks.filter(p => p.target > 0);
    const completion = targeted.length ? Math.round((sum(targeted, "raised") / sum(targeted, "target")) * 100) : 0;

    return '' +
      '<div class="pg-head">' +
        '<div class="pg-title"><div class="eyebrow">Collections</div><h1 class="serif">Paylinks</h1>' +
        '<p>One hosted link per cause. Open-ended, tiered or tied to a member balance.</p></div>' +
        '<div class="pg-tools"><button class="btn btn-solid btn-sm" data-act="new-link"><span data-icon="plus" data-size="14"></span> New paylink</button></div>' +
      "</div>" +
      '<div class="stat-chips">' +
        '<div class="stat-chip"><span>Live links</span><b>' + active + "</b></div>" +
        '<div class="stat-chip"><span>Raised overall</span><b>' + money(raised) + "</b></div>" +
        '<div class="stat-chip"><span>Goal completion</span><b>' + completion + "%</b></div>" +
      "</div>" +
      '<div class="pl-grid">' + list.map(p => {
        const pct = p.target ? Math.min(100, Math.round((p.raised / p.target) * 100)) : 100;
        return '<article class="pl-card" data-tone="' + (p.accent === "em" ? "" : p.accent) + '">' +
          '<div class="pl-top">' +
            '<span class="pl-ic">' + ZS.icon(typeIcon(p.type), 16) + "</span>" +
            (p.status === "Draft" ? '<span class="badge badge-mute">Draft</span>' : '<span class="badge badge-em">Live</span>') +
          "</div>" +
          '<h3 class="pl-name">' + esc(p.name) + '</h3>' +
          '<div class="pl-type">' + esc(p.type) + "</div>" +
          '<div class="pl-raised">' + money(p.raised) + (p.target ? "<small>of " + money(p.target) + "</small>" : "<small>no target</small>") + "</div>" +
          '<div class="progress ' + (p.custom ? "sand" : "") + '"><i style="width:' + pct + '%"></i></div>' +
          '<div class="pl-meta"><span>' + esc(p.countLabel) + "</span><b>" + (p.target ? pct + "%" : "Open") + "</b></div>" +
          '<div class="pl-actions">' +
            '<button class="btn btn-ghost btn-xs" data-paylink="' + p.slug + '">Detail</button>' +
            '<button class="btn btn-line btn-xs" data-copy-link="' + p.slug + '"><span data-icon="copy" data-size="12"></span> Copy</button>' +
            '<a class="btn btn-ghost btn-xs" href="pay.html?link=' + p.slug + '">Open</a>' +
          "</div>" +
        "</article>";
      }).join("") + "</div>";
  }

  /* ---------------- transactions ---------------- */
  function viewTransactions() {
    const q = query.trim().toLowerCase();
    const list = D.payments.filter(p => !q || (p.name + " " + p.ref + " " + p.paylink).toLowerCase().includes(q));
    const fees = sum(list, "fee");
    return '' +
      '<div class="pg-head">' +
        '<div class="pg-title"><div class="eyebrow">Ledger</div><h1 class="serif">Transactions</h1>' +
        '<p>Gross, fee and net for every receipt — the same numbers that land in the statement.</p></div>' +
        '<div class="pg-tools"><button class="btn btn-line btn-sm" data-act="export"><span data-icon="download" data-size="14"></span> Export</button></div>' +
      "</div>" +
      '<div class="stat-chips">' +
        '<div class="stat-chip"><span>Gross</span><b>' + money(sum(list, "amount")) + "</b></div>" +
        '<div class="stat-chip"><span>Fees</span><b>' + money(fees) + "</b></div>" +
        '<div class="stat-chip"><span>Net</span><b>' + money(sum(list, "amount") - fees) + "</b></div>" +
      "</div>" +
      '<section class="panel">' +
        '<div class="tbl-head"><h3>Ledger entries</h3><div class="spacer"></div><span class="panel-sub">' + list.length + " of " + D.payments.length + " entries</span></div>" +
        '<div class="table-wrap"><table class="table">' +
          "<thead><tr><th>Reference</th><th>Payer</th><th>Channel</th><th class=\"t-right\">Gross</th><th class=\"t-right\">Fee</th><th class=\"t-right\">Net</th><th>Status</th></tr></thead>" +
          "<tbody>" + (list.length ? list.map(p =>
            '<tr class="clickable" data-payment="' + p.id + '">' +
              '<td class="num">' + esc(p.ref) + "</td>" +
              '<td><div class="cell-title">' + esc(p.name) + '</div><div class="cell-sub">' + esc(p.paylink) + "</div></td>" +
              '<td><span class="badge badge-' + (D.channelMeta[p.channel] ? D.channelMeta[p.channel].cls : "mute") + '">' + esc(p.channel) + "</span></td>" +
              '<td class="num t-right">' + money(p.amount) + "</td>" +
              '<td class="num t-right" style="color:var(--dim)">' + money(p.fee) + "</td>" +
              '<td class="num strong t-right">' + money(p.amount - p.fee) + "</td>" +
              "<td>" + statusChip(p.status) + "</td>" +
            "</tr>"
          ).join("") : '<tr><td colspan="7"><div class="empty"><h4>No entries match</h4><p>Clear the search to see the full ledger.</p></div></td></tr>') + "</tbody></table></div>" +
      "</section>";
  }

  /* ---------------- members ---------------- */
  function viewMembers() {
    const q = query.trim().toLowerCase();
    const list = D.members.filter(m => (!q || (m.name + " " + m.role).toLowerCase().includes(q)) &&
      (memberFilter === "all" || (memberFilter === "paid" ? m.status === "Paid up" : m.status === "Balance due")));
    const due = sum(D.members, "due");
    return '' +
      '<div class="pg-head">' +
        '<div class="pg-title"><div class="eyebrow">The roll</div><h1 class="serif">Members</h1>' +
        '<p>1,248 households and businesses. Dues, balances and the last time each member paid.</p></div>' +
        '<div class="pg-tools"><div class="chip"><span data-icon="users" data-size="11"></span> 1,248 on the roll</div></div>' +
      "</div>" +
      '<div class="stat-chips">' +
        '<div class="stat-chip"><span>Paid up</span><b>892</b></div>' +
        '<div class="stat-chip"><span>Balance due</span><b>356</b></div>' +
        '<div class="stat-chip"><span>Outstanding</span><b>' + money(due) + "</b></div>" +
        '<div class="stat-chip"><span>Collection rate</span><b>71.5%</b></div>' +
      "</div>" +
      '<section class="panel">' +
        '<div class="tbl-head"><h3>Member register</h3><div class="spacer"></div><div class="filter-row" style="padding:0">' +
          ["all", "paid", "due"].map(f => '<button class="fchip ' + (memberFilter === f ? "on" : "") + '" data-mfilter="' + f + '">' + (f === "all" ? "All" : f === "paid" ? "Paid up" : "Balance due") + "</button>").join("") +
        "</div></div>" +
        '<div class="table-wrap"><table class="table">' +
          "<thead><tr><th>Member</th><th>Role</th><th class=\"t-right\">Lifetime paid</th><th class=\"t-right\">Balance</th><th>Last payment</th><th>Status</th></tr></thead>" +
          "<tbody>" + (list.length ? list.map(m =>
            '<tr class="clickable" data-member="' + esc(m.name) + '">' +
              '<td><div class="cell-main">' + avatarOf(m.name) + '<div class="cell-title">' + esc(m.name) + "</div></div></td>" +
              "<td>" + esc(m.role) + "</td>" +
              '<td class="num t-right">' + money(m.paid) + "</td>" +
              '<td class="num t-right" style="' + (m.due ? "color:var(--amber)" : "color:var(--dim)") + '">' + (m.due ? money(m.due) : "—") + "</td>" +
              '<td class="num">' + esc(m.last) + "</td>" +
              "<td>" + statusChip(m.status) + "</td>" +
            "</tr>"
          ).join("") : '<tr><td colspan="6"><div class="empty"><h4>No members match</h4><p>Try another filter.</p></div></td></tr>') + "</tbody></table></div>" +
      "</section>";
  }

  /* ---------------- payouts ---------------- */
  function viewPayouts() {
    return '' +
      '<div class="pg-head">' +
        '<div class="pg-title"><div class="eyebrow">Settlement</div><h1 class="serif">Payouts</h1>' +
        '<p>Collected funds settle T+1 into Stanbic Bank before the doors open.</p></div>' +
        '<div class="pg-tools"><button class="btn btn-line btn-sm" data-act="toast" data-title="Settlement schedule" data-desc="Daily at 09:00 EAT, excluding weekends and bank holidays."><span data-icon="clock" data-size="14"></span> Schedule</button></div>' +
      "</div>" +
      '<div class="settle-banner">' +
        '<span class="sb-ic">' + ZS.icon("send", 19) + "</span>" +
        '<div class="sb-main"><b>Next payout is in transit</b><span>Stanbic Bank • 4471 · initiated 17 Nov at 14:30</span></div>' +
        '<div class="sb-amt"><b>KES 96,480.75</b><span>Arrives 18 Nov, 09:00</span></div>' +
      "</div>" +
      '<section class="panel">' +
        '<div class="tbl-head"><h3>Settlement history</h3><div class="spacer"></div><span class="panel-sub">Last 6 payouts</span></div>' +
        '<div class="table-wrap"><table class="table">' +
          "<thead><tr><th>Payout</th><th>Destination</th><th>Reference</th><th>Date</th><th class=\"t-right\">Amount</th><th>Status</th></tr></thead>" +
          "<tbody>" + D.payouts.map(p =>
            '<tr class="clickable" data-payout="' + p.id + '">' +
              '<td class="num">' + esc(p.id) + "</td>" +
              "<td>" + esc(p.account) + "</td>" +
              '<td class="num">' + esc(p.ref) + "</td>" +
              '<td class="num">' + esc(p.date) + "</td>" +
              '<td class="num strong t-right">' + money(p.amount, { dec: p.amount % 1 ? 2 : 0 }) + "</td>" +
              "<td>" + statusChip(p.status) + "</td>" +
            "</tr>"
          ).join("") + "</tbody></table></div>" +
      "</section>";
  }

  /* ---------------- settings ---------------- */
  function viewSettings() {
    const rows = [
      ["Legal name", D.org.name],
      ["Organisation type", D.org.type],
      ["Paybill", D.org.paybill],
      ["Default account", D.org.account],
      ["Country", "Kenya"],
      ["Registered", D.org.since]
    ];
    return '' +
      '<div class="pg-head">' +
        '<div class="pg-title"><div class="eyebrow">Workspace</div><h1 class="serif">Settings</h1>' +
        '<p>The details that appear on receipts, paylinks and settlement advice.</p></div>' +
      "</div>" +
      '<div class="set-grid">' +
        '<div>' +
          '<section class="panel set-panel">' +
            '<div class="set-identity">' +
              '<span class="org-mark">KC</span>' +
              "<div><b>" + D.org.name + "</b><span>" + D.org.type + " · " + D.org.city + "</span></div>" +
              '<button class="btn btn-ghost btn-xs" data-act="toast" data-title="Profile editing" data-desc="Organisation details are locked in the demo workspace.">Edit</button>' +
            "</div>" +
            '<div class="set-list">' + rows.map(r => '<div class="set-row"><span class="sr-name">' + r[0] + '</span><span class="sr-val">' + esc(r[1]) + "</span></div>").join("") + "</div>" +
          "</section>" +
          '<section class="panel set-panel" style="margin-top:14px">' +
            "<h3>Settlement account</h3><p class=\"set-sub\">Where collections land each morning.</p>" +
            '<div class="set-list">' +
              '<div class="set-row"><span class="sr-name">Bank</span><span class="sr-val">Stanbic Bank Kenya</span></div>' +
              '<div class="set-row"><span class="sr-name">Account</span><span class="sr-val">•••• 4471 · Kijani Cooperative</span></div>' +
              '<div class="set-row"><span class="sr-name">Schedule</span><span class="sr-val">Daily · 09:00 EAT</span></div>' +
              '<div class="set-row"><span class="sr-name">Statement feed</span><span class="sr-val" style="color:var(--em-bright)">Connected</span></div>' +
            "</div>" +
            '<button class="btn btn-line btn-sm btn-block" style="margin-top:14px" data-act="toast" data-title="Bank re-verification" data-desc="A verification token was sent to ' + D.user.phone + '.">Re-verify account</button>' +
          "</section>" +
        "</div>" +
        '<div>' +
          '<section class="panel set-panel">' +
            "<h3>Notifications</h3><p class=\"set-sub\">Who hears about a payment, and when.</p>" +
            '<div class="set-list">' +
              '<div class="set-row"><span class="sr-name">Receipt to payer</span><span class="switch on" data-setting="Payer receipts" role="switch" aria-checked="true"></span></div>' +
              '<div class="set-row"><span class="sr-name">Daily settlement digest</span><span class="switch on" data-setting="Settlement digest" role="switch" aria-checked="true"></span></div>' +
              '<div class="set-row"><span class="sr-name">Exception alerts</span><span class="switch on" data-setting="Exception alerts" role="switch" aria-checked="true"></span></div>' +
              '<div class="set-row"><span class="sr-name">Weekly board summary</span><span class="switch" data-setting="Board summary" role="switch" aria-checked="false"></span></div>' +
            "</div>" +
          "</section>" +
          '<section class="panel set-panel" style="margin-top:14px">' +
            "<h3>Stewards</h3><p class=\"set-sub\">People who can publish and reconcile.</p>" +
            '<div class="member-mini">' + avatarOf(D.user.name) + '<div><div class="mm-name">' + D.user.name + '</div><div class="mm-role">' + D.user.role + "</div></div><span class=\"badge badge-em\">Owner</span></div>" +
            '<div class="member-mini">' + avatarOf("Joseph Kimani") + '<div><div class="mm-name">Joseph Kimani</div><div class="mm-role">Treasurer</div></div><span class="badge badge-mute">Editor</span></div>' +
            '<div class="member-mini">' + avatarOf("Wanjiku Mbugua") + '<div><div class="mm-name">Wanjiku Mbugua</div><div class="mm-role">Auditor</div></div><span class="badge badge-mute">Read only</span></div>' +
            '<button class="btn btn-line btn-sm btn-block" style="margin-top:14px" data-act="toast" data-title="Invite a steward" data-desc="Invites are sent by email and expire after 48 hours.">Invite a steward</button>' +
          "</section>" +
          '<section class="panel set-panel" style="margin-top:14px">' +
            "<h3>Plan</h3><p class=\"set-sub\">" + D.org.plan + " · billed annually</p>" +
            '<div class="set-list">' +
              '<div class="set-row"><span class="sr-name">Members</span><span class="sr-val">1,248 / 2,000</span></div>' +
              '<div class="set-row"><span class="sr-name">Paylinks</span><span class="sr-val">' + D.paylinks.length + " / unlimited</span></div>" +
              '<div class="set-row"><span class="sr-name">Renews</span><span class="sr-val">1 Mar 2027</span></div>' +
            "</div>" +
          "</section>" +
        "</div>" +
      "</div>";
  }

  /* ---------------- render ---------------- */
  const VIEWS = { overview: viewOverview, payments: viewPayments, paylinks: viewPaylinks, transactions: viewTransactions, members: viewMembers, payouts: viewPayouts, settings: viewSettings };

  function render() {
    const root = $("#viewRoot");
    root.innerHTML = (VIEWS[view] || viewOverview)();
    ZS.hydrateIcons(root);
    $$(".rail-btn[data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === view));
    if (view === "overview") mountOverview();
    if (lastView !== view) { window.scrollTo({ top: 0, behavior: "instant" }); }
    lastView = view;
    const search = $("#globalSearch");
    if (search && search.value !== query) search.value = query;
  }

  function go(next) {
    if (!VALID.includes(next)) next = "overview";
    if (view === next && lastView === next) { render(); return; }
    view = next;
    if (location.hash !== "#" + next) location.hash = next;
    render();
  }

  /* ---------------- drawer ---------------- */
  function fillDrawer(eyebrow, title, body, foot) {
    $("#drawerEyebrow").textContent = eyebrow;
    $("#drawerTitle").textContent = title;
    $("#drawerBody").innerHTML = body;
    $("#drawerFoot").innerHTML = foot;
    ZS.hydrateIcons($("#detailDrawer"));
    openOverlay("#detailDrawer");
  }

  function openPayment(id) {
    const p = D.payments.find(x => x.id === id);
    if (!p) return;
    const body = '' +
      '<div class="dv-head-amount">' + money(p.amount) + "</div>" +
      '<div class="dv-sub"><span>' + esc(p.id) + "</span><span class=\"dotsep\"></span><span>" + relTime(p.min) + "</span></div>" +
      '<div class="dv-chips">' + statusChip(p.status) + '<span class="badge badge-' + (D.channelMeta[p.channel] ? D.channelMeta[p.channel].cls : "mute") + '">' + esc(p.channel) + "</span></div>" +
      '<div class="dv-block"><h5>' + ZS.icon("user", 11) + " Payer</h5><div class=\"dv-rows\">" +
        '<div class="dv-row"><span>Name</span><b>' + esc(p.name) + "</b></div>" +
        '<div class="dv-row"><span>Phone</span><b class="mono">' + esc(p.phone) + "</b></div>" +
        '<div class="dv-row"><span>Paylink</span><b>' + esc(p.paylink) + "</b></div>" +
        '<div class="dv-row"><span>Reference</span><b class="mono">' + esc(p.ref) + "</b></div>" +
      "</div></div>" +
      '<div class="dv-block"><h5>' + ZS.icon("coins", 11) + " Money</h5><div class=\"dv-rows\">" +
        '<div class="dv-row"><span>Gross</span><b>' + money(p.amount) + "</b></div>" +
        '<div class="dv-row"><span>Fee</span><b>' + money(p.fee) + "</b></div>" +
        '<div class="dv-row"><span>Net to settle</span><b>' + money(p.amount - p.fee) + "</b></div>" +
      "</div></div>" +
      '<div class="dv-block"><h5>' + ZS.icon("clock", 11) + " Timeline</h5><div class=\"dv-timeline\">" +
        '<div class="dv-tl-row"><b>Payment received</b><span>' + relTime(p.min) + " · " + esc(p.channel) + "</span></div>" +
        '<div class="dv-tl-row"><b>Identity matched</b><span>Phone and reference resolved to a member</span></div>' +
        (p.status === "Succeeded" ? '<div class="dv-tl-row"><b>Queued for settlement</b><span>Next payout window 18 Nov, 09:00</span></div>' : "") +
      "</div></div>";

    const foot = '<button class="btn btn-ghost btn-sm" data-close>Close</button>' +
      '<button class="btn btn-line btn-sm" data-copy-ref="' + esc(p.ref) + '">' + ZS.icon("copy", 13) + " Copy ref</button>" +
      '<a class="btn btn-solid btn-sm" href="sync.html">' + ZS.icon("sparkles", 13) + " Trace in sync</a>";

    fillDrawer("Receipt · " + p.id, p.name, body, foot);
  }

  function openPaylinkDetail(slug) {
    const p = D.paylinks.find(x => x.slug === slug);
    if (!p) return;
    const pct = p.target ? Math.min(100, Math.round((p.raised / p.target) * 100)) : 100;
    const body = '' +
      '<div class="dv-head-amount">' + money(p.raised) + "</div>" +
      '<div class="dv-sub"><span>' + esc(p.type) + " paylink</span><span class=\"dotsep\"></span><span>" + (p.status === "Draft" ? "Draft" : "Live") + "</span></div>" +
      '<div class="dv-chips">' + (p.status === "Draft" ? '<span class="badge badge-mute">Draft</span>' : '<span class="badge badge-em">Live</span>') + '<span class="badge badge-sand">' + esc(p.countLabel) + "</span></div>" +
      '<div class="dv-block"><div class="progress ' + (p.custom ? "sand" : "") + '"><i style="width:' + pct + '%"></i></div>' +
      '<div class="dv-sub" style="margin-top:8px"><span>' + (p.target ? pct + "% of " + money(p.target) : "No fixed target") + "</span><span class=\"dotsep\"></span><span>" + esc(p.updated) + "</span></div></div>" +
      '<div class="dv-block"><h5>' + ZS.icon("link", 11) + " Share</h5><div class=\"dv-rows\">" +
        '<div class="dv-row"><span>Slug</span><b class="mono">' + esc(p.slug) + "</b></div>" +
        '<div class="dv-row"><span>Public link</span><b class="mono" style="font-size:9.5px">pay.html?link=' + esc(p.slug) + "</b></div>" +
        (p.desc ? '<div class="dv-row"><span>Blurb</span><b style="max-width:230px">' + esc(p.desc) + "</b></div>" : "") +
      "</div></div>";

    const foot = '<button class="btn btn-ghost btn-sm" data-close>Close</button>' +
      '<button class="btn btn-line btn-sm" data-copy-link="' + p.slug + '">' + ZS.icon("copy", 13) + " Copy link</button>" +
      '<a class="btn btn-solid btn-sm" href="pay.html?link=' + p.slug + '">Open checkout</a>';
    fillDrawer("Paylink · " + p.slug, p.name, body, foot);
  }

  function openPayout(id) {
    const p = D.payouts.find(x => x.id === id);
    if (!p) return;
    const body = '' +
      '<div class="dv-head-amount">' + money(p.amount, { dec: p.amount % 1 ? 2 : 0 }) + "</div>" +
      '<div class="dv-chips">' + statusChip(p.status) + "</div>" +
      '<div class="dv-block"><div class="dv-rows">' +
        '<div class="dv-row"><span>Payout</span><b class="mono">' + esc(p.id) + "</b></div>" +
        '<div class="dv-row"><span>Destination</span><b>' + esc(p.account) + "</b></div>" +
        '<div class="dv-row"><span>Bank reference</span><b class="mono">' + esc(p.ref) + "</b></div>" +
        '<div class="dv-row"><span>Initiated</span><b>' + esc(p.date) + "</b></div>" +
      "</div></div>";
    fillDrawer("Settlement · " + p.id, "Payout to " + p.account, body, '<button class="btn btn-ghost btn-sm" data-close>Close</button><button class="btn btn-line btn-sm" data-act="toast" data-title="Advice downloaded" data-desc="' + esc(p.id) + " settlement advice is ready." + '">' + ZS.icon("download", 13) + " Advice</button>");
  }

  function openMember(name) {
    const m = D.members.find(x => x.name === name);
    if (!m) return;
    const body = '' +
      '<div class="dv-head-amount">' + money(m.paid) + "</div>" +
      '<div class="dv-sub"><span>Lifetime contributions</span><span class="dotsep"></span><span>' + esc(m.role) + "</span></div>" +
      '<div class="dv-chips">' + statusChip(m.status) + "</div>" +
      '<div class="dv-block"><div class="dv-rows">' +
        '<div class="dv-row"><span>Balance</span><b>' + (m.due ? money(m.due) : "Settled") + "</b></div>" +
        '<div class="dv-row"><span>Last payment</span><b>' + esc(m.last) + "</b></div>" +
        '<div class="dv-row"><span>Lifetime paid</span><b>' + money(m.paid) + "</b></div>" +
      "</div></div>";
    fillDrawer("Member · " + m.role, m.name, body, '<button class="btn btn-ghost btn-sm" data-close>Close</button><button class="btn btn-line btn-sm" data-act="toast" data-title="Reminder queued" data-desc="' + esc(m.name) + ' will get a gentle SMS nudge.">' + ZS.icon("bell", 13) + " Send reminder</button>");
  }

  /* ---------------- create paylink ---------------- */
  function resetCreate() {
    selectedType = "Event";
    receiptOn = true;
    $$("#typeGrid .type-opt").forEach(b => b.classList.toggle("on", b.dataset.type === "Event"));
    $("#receiptToggle").classList.add("on");
    $("#receiptToggle").setAttribute("aria-checked", "true");
    ["#plName", "#plTarget", "#plTier", "#plDesc"].forEach(sel => { $(sel).value = ""; $(sel).classList.remove("bad"); });
  }

  function slugify(name) {
    let base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "collection";
    let slug = base, n = 2;
    while (D.paylinks.some(p => p.slug === slug)) { slug = base + "-" + n; n++; }
    return slug;
  }

  function publish() {
    const name = $("#plName").value.trim();
    if (name.length < 3) {
      $("#plName").classList.add("bad");
      $("#plName").focus();
      toast("Name needed", "Give the paylink a name of at least three characters.", "warn");
      return;
    }
    const target = Number(String($("#plTarget").value).replace(/[^\d]/g, "")) || 0;
    const tier = Number(String($("#plTier").value).replace(/[^\d]/g, "")) || 0;
    const desc = $("#plDesc").value.trim();
    const slug = slugify(name);

    const raw = { name, type: selectedType, slug, target, tier, desc, receipt: receiptOn, accent: TYPE_ACCENT[selectedType] || "em", created: new Date().toISOString() };
    const saved = linksStore.read();
    saved.push(raw);
    linksStore.write(saved);

    D.paylinks.unshift(normaliseLink(raw));
    closeOverlay("#createModal");
    toast("Paylink published", name + " is live at pay.html?link=" + slug, "success");
    celebrate("#newLinkBtn");
    resetCreate();
    view = "paylinks";
    location.hash = "paylinks";
    render();
  }

  /* ---------------- actions ---------------- */
  function exportCsv(kind) {
    const rows = [["id", "payer", "phone", "amount", "channel", "paylink", "status", "reference", "fee"]];
    D.payments.forEach(p => rows.push([p.id, p.name, p.phone, p.amount, p.channel, p.paylink, p.status, p.ref, p.fee]));
    const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    downloadFile((kind || "payments") + "_kijani_2026-11-17.csv", csv);
  }

  function toggleSetting(el) {
    const on = el.classList.toggle("on");
    el.setAttribute("aria-checked", String(on));
    toast(el.dataset.setting, on ? "Switch is on for this workspace." : "Switch is off for this workspace.", "info");
  }

  /* ---------------- events ---------------- */
  document.addEventListener("click", event => {
    const target = event.target.closest("[data-view],[data-payment],[data-paylink],[data-payout],[data-member],[data-act],[data-close],[data-type],[data-period],[data-pfilter],[data-mfilter],[data-copy-link],[data-copy-ref],[data-setting]");
    if (!target) return;

    if (target.dataset.close !== undefined && target.hasAttribute("data-close")) { closeOverlay("#detailDrawer"); closeOverlay("#createModal"); return; }
    if (target.dataset.view) { go(target.dataset.view); return; }
    if (target.dataset.payment) { openPayment(target.dataset.payment); return; }
    if (target.dataset.paylink) { openPaylinkDetail(target.dataset.paylink); return; }
    if (target.dataset.payout) { openPayout(target.dataset.payout); return; }
    if (target.dataset.member) { openMember(target.dataset.member); return; }
    if (target.dataset.copyLink) { copy(linkFor(target.dataset.copyLink), "Paylink copied"); return; }
    if (target.dataset.copyRef) { copy(target.dataset.copyRef, "Reference copied"); return; }

    if (target.dataset.period) { period = target.dataset.period; render(); return; }
    if (target.dataset.pfilter) { payFilter = target.dataset.pfilter; render(); return; }
    if (target.dataset.mfilter) { memberFilter = target.dataset.mfilter; render(); return; }
    if (target.dataset.type) {
      selectedType = target.dataset.type;
      $$("#typeGrid .type-opt").forEach(b => b.classList.toggle("on", b === target));
      return;
    }
    if (target.dataset.setting) { toggleSetting(target); return; }

    if (target.dataset.act) {
      const act = target.dataset.act;
      if (act === "export") exportCsv(view === "transactions" ? "transactions" : "payments");
      else if (act === "new-link") { resetCreate(); openOverlay("#createModal"); setTimeout(() => $("#plName").focus(), 120); }
      else if (act === "go-payments") go("payments");
      else if (act === "toast") toast(target.dataset.title || "Done", target.dataset.desc || "", "info");
    }
  });

  $("#newLinkBtn").addEventListener("click", () => { resetCreate(); openOverlay("#createModal"); setTimeout(() => $("#plName").focus(), 120); });
  $("#publishBtn").addEventListener("click", publish);
  $("#notifyBtn").addEventListener("click", () => toast("Three new receipts", "Zawadi Achieng, Halima Noor and Sifa Otieno paid in the last hour.", "info"));
  $("#orgPill").addEventListener("click", () => toast("Kijani Cooperative", "Paybill 510600 · Grow plan · Nakuru", "info"));
  $("#railUser").addEventListener("click", () => toast("Amina Wanjiru", "Finance Steward · amina@kijanicoop.org", "info"));
  $("#railHelp").addEventListener("click", () => toast("Support", "stewards@kijanicoop.org · replies within a business day.", "info"));

  const receiptToggle = $("#receiptToggle");
  receiptToggle.addEventListener("click", () => {
    receiptOn = receiptToggle.classList.toggle("on");
    receiptToggle.setAttribute("aria-checked", String(receiptOn));
  });

  $("#plName").addEventListener("input", e => e.target.classList.remove("bad"));

  $("#globalSearch").addEventListener("input", e => {
    query = e.target.value;
    if (!["payments", "transactions", "members", "paylinks"].includes(view)) {
      view = "payments";
      location.hash = "payments";
    }
    render();
  });

  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      $("#globalSearch").focus();
    }
  });

  window.addEventListener("hashchange", () => {
    const next = location.hash.replace("#", "") || "overview";
    if (VALID.includes(next) && next !== view) { view = next; render(); }
  });

  /* ---------------- boot ---------------- */
  const initial = location.hash.replace("#", "");
  view = VALID.includes(initial) ? initial : "overview";
  if (!location.hash) history.replaceState(null, "", "#overview");
  render();
})();
