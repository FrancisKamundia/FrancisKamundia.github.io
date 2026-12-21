/* Bora — sync workbench controller. */
(function () {
  "use strict";

  const ZS = window.ZS;
  const D = ZS.seed, R = D.recon;
  const { $, $$, money, esc, icon, toast, openOverlay, closeOverlay, downloadFile, celebrate } = ZS;

  /* ---------------- state ---------------- */
  let lines = R.lines.map(l => Object.assign({}, l));
  const S = {
    statementLines: R.statementLines,
    autoMatched: R.autoMatched,
    needsReview: R.needsReview,
    unmatched: R.unmatched,
    valueMatched: R.valueMatched,
    valueTotal: R.valueTotal
  };
  let selectedId = lines[0].id;
  let filter = "all";
  let query = "";
  let pendingUpload = false;
  let runToken = 0;
  let timers = [];

  let uploadResult = null;
  let uploadLines = [];
  let uploadCounts = null;
  let uploadValueAll = 0;
  let uploadValueAuto = 0;
  let idSeq = 2082;

  const rules = [
    { pattern: "KUDOS", to: "Kudos Kitty", ledger: "Gratitude / Kitty", count: 44, on: true },
    { pattern: "DUES", to: "Member Dues 2027", ledger: "Membership / Dues", count: 61, on: true },
    { pattern: "HARVEST", to: "Harvest Gala", ledger: "Events / Gala", count: 37, on: true }
  ];

  const STATUS = {
    auto: { label: "Auto-matched", cls: "auto", icon: "check-circle" },
    review: { label: "Needs review", cls: "review", icon: "eye" },
    unmatched: { label: "Unmatched", cls: "unmatched", icon: "alert" }
  };

  const LEDGER = {
    "Green Fund": "Giving / Green Fund",
    "Harvest Gala": "Events / Gala",
    "Member Dues 2027": "Membership / Dues",
    "Kudos Kitty": "Gratitude / Kitty",
    "Solar for Schools": "Campaigns / Solar",
    "Mobile Clinic Drive": "Campaigns / Clinic"
  };

  const INSIGHT_LINE = { i1: "R-2073", i2: "R-2078", i3: "R-2067" };

  const CATEGORIES = [
    { re: /dues/i, to: "Member Dues 2027", ledger: "Membership / Dues", invoice: "Member Dues 2027 — Q1", price: 10000 },
    { re: /harvest|gala/i, to: "Harvest Gala", ledger: "Events / Gala", invoice: "Harvest Gala — seat", price: 2500 },
    { re: /kudos|kitty/i, to: "Kudos Kitty", ledger: "Gratitude / Kitty", invoice: "Kudos Kitty — note", price: 500 },
    { re: /solar/i, to: "Solar for Schools", ledger: "Campaigns / Solar", invoice: "Solar for Schools — pledge", price: 6000 },
    { re: /clinic|medical|health/i, to: "Mobile Clinic Drive", ledger: "Campaigns / Clinic", invoice: "Mobile Clinic Drive", price: 5000 },
    { re: /green|offering|tithe|donat/i, to: "Green Fund", ledger: "Giving / Green Fund", invoice: "Green Fund — open gift", price: 0 }
  ];

  const statementDate = ZS.statementDate || (d => (d ? new Date(d).toISOString().slice(0, 10) : "—"));

  function nextId() { return "R-" + (idSeq++); }
  function nameCase(n) {
    return String(n || "").toLowerCase().replace(/\b([a-z])/g, (m, c) => c.toUpperCase());
  }
  function hash36(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(36).toUpperCase();
  }
  function mkReceipt(source, seed) {
    const pre = { csv: "CSV", tsv: "TSV", ofx: "OFX", xlsx: "XLS", pdf: "PDF" }[source] || "STMT";
    return pre + "-" + hash36(seed).slice(0, 5).padEnd(5, "0");
  }

  /* ---------------- upload → recon lines ---------------- */
  function matchOne(raw, source, idx, seen) {
    const narr = (raw.narrative || "").toUpperCase();
    const payerRaw = (raw.payer || "").trim();
    const payer = payerRaw ? payerRaw.replace(/\s+/g, " ").toUpperCase() : "UNKNOWN PAYER";
    const phone = raw.phone || "";
    const dateStr = statementDate(raw.date);
    const amount = Math.round(raw.amount);
    const seed = (payerRaw || narr || "row") + "|" + amount + "|" + (raw.date ? raw.date.getTime() : "") + "|" + idx;
    const receipt = raw.receipt || mkReceipt(source, seed);
    const dup = !!seen[receipt];
    seen[receipt] = (seen[receipt] || 0) + 1;

    const line = {
      id: nextId(), receipt, payer, phone: phone || "+254 700 000 000",
      amount, date: dateStr, narrative: raw.narrative || "",
      status: "unmatched", confidence: 0, match: null, reasons: []
    };

    if (dup) {
      line.status = "review";
      line.confidence = 72;
      line.reasons = ["This receipt number appears more than once in the file", "Could be a duplicate post", "Confirm against the bank before approving"];
      return line;
    }

    let cat = null;
    for (const r of rules) {
      if (r.on && narr.includes(r.pattern)) { cat = CATEGORIES.find(c => c.to === r.to) || null; if (cat) break; }
    }
    if (!cat) cat = CATEGORIES.find(c => c.re.test(narr) || c.re.test(payer)) || null;

    if (cat) {
      const name = payerRaw && payer !== "UNKNOWN PAYER" ? nameCase(payerRaw) : cat.to;
      const exact = cat.price > 0 && amount === cat.price;
      const multiple = cat.price > 0 && amount > cat.price && amount % cat.price === 0;
      const invoice = multiple ? cat.invoice + " × " + (amount / cat.price) : cat.invoice;
      line.match = { ref: "ZP-" + (31100 + idx), name, invoice, amount, date: dateStr, ledger: cat.ledger };

      if (exact) {
        line.status = "auto"; line.confidence = phone ? 98 : 95;
        line.reasons = ["Narration matched the “" + cat.to + "” rule", "Amount equals the " + money(cat.price) + " price", phone ? "Payer phone captured from the statement" : "Payer name captured from the statement"];
      } else if (multiple) {
        line.status = "auto"; line.confidence = 93;
        line.reasons = ["Narration matched the “" + cat.to + "” rule", "Amount covers " + (amount / cat.price) + " × " + money(cat.price), "Posts as one gift — no split needed"];
      } else if (cat.price === 0) {
        line.status = "auto"; line.confidence = phone ? 92 : 88;
        line.reasons = ["Open giving window on “" + cat.to + "”", "Narration keyword matched", phone ? "Payer phone captured from the statement" : "Payer name captured from the statement"];
      } else {
        line.status = "review"; line.confidence = 81;
        line.reasons = ["Narration matched “" + cat.to + "”", "Amount is " + money(Math.abs(amount - cat.price)) + (amount > cat.price ? " above" : " below") + " the " + money(cat.price) + " price", "Confirm the intended line item before posting"];
      }
      return line;
    }

    line.status = "unmatched";
    line.confidence = phone ? 41 : 33;
    line.reasons = ["No mapping rule matched this narration", "No open invoice equals " + money(amount), phone ? "Phone not matched to an open line item" : "Payer not in the member roll"];
    line.candidates = [
      { name: "Green Fund — open gift", ref: "DON-" + (2050 + idx), amount, score: 44, why: "Closest open giving window" },
      { name: "Mobile Clinic Drive", ref: "CAM-" + (2000 + idx), amount, score: 35, why: "Active campaign accepting gifts" }
    ];
    return line;
  }

  function buildUploadLines(result) {
    const seen = {};
    const built = result.rows.map((raw, i) => matchOne(raw, result.kind, i, seen));
    const counts = { auto: 0, review: 0, unmatched: 0 };
    let valueAll = 0, valueAuto = 0;
    built.forEach(l => {
      valueAll += l.amount;
      counts[l.status]++;
      if (l.status === "auto") valueAuto += l.amount;
    });
    return { lines: built, counts, valueAll, valueAuto, result };
  }

  const pct = (a, b) => (b ? (a / b) * 100 : 0);

  /* ---------------- summary ---------------- */
  function ringSvg() {
    const p = pct(S.autoMatched, S.statementLines);
    const r = 50, c = 2 * Math.PI * r;
    return '<svg width="118" height="118" viewBox="0 0 118 118">' +
      '<defs><linearGradient id="zgRing" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#34d399"/><stop offset="60%" stop-color="#a9e34b"/><stop offset="100%" stop-color="#e9dab6"/></linearGradient></defs>' +
      '<circle cx="59" cy="59" r="' + r + '" fill="none" stroke="rgba(163,230,197,.12)" stroke-width="8"/>' +
      '<circle cx="59" cy="59" r="' + r + '" fill="none" stroke="url(#zgRing)" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + ((p / 100) * c).toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 59 59)" style="transition:stroke-dasharray .8s var(--ease)"/>' +
      '<text x="59" y="57" text-anchor="middle" font-size="21" font-weight="600" fill="#f1f7f3" letter-spacing="-0.5">' + p.toFixed(1) + "%</text>" +
      '<text x="59" y="72" text-anchor="middle" font-size="6" font-weight="600" fill="#5d7f70" letter-spacing="1.4">MATCHED</text>' +
      "</svg>";
  }

  function renderSummary() {
    const p = pct(S.autoMatched, S.statementLines);
    const vp = pct(S.valueMatched, S.valueTotal);
    $("#healthRing").innerHTML = ringSvg();
    $("#matchPct").textContent = p.toFixed(1) + "%";
    $("#autoCount").textContent = S.autoMatched;
    $("#lineCount").textContent = S.statementLines;
    $("#valueMatched").textContent = money(S.valueMatched);
    $("#valuePct").textContent = vp.toFixed(1) + "%";
    $("#valueBar").style.width = Math.min(100, vp).toFixed(1) + "%";
    $("#tileLines").textContent = S.statementLines;
    $("#tileAuto").textContent = S.autoMatched;
    $("#tileReview").textContent = S.needsReview;
    $("#tileUnmatched").textContent = S.unmatched;
    $("#tabAll").textContent = S.statementLines;
    $("#tabAuto").textContent = S.autoMatched;
    $("#tabReview").textContent = S.needsReview;
    $("#tabUnmatched").textContent = S.unmatched;
    $("#ruleCount").textContent = rules.length;
  }

  /* ---------------- insights ---------------- */
  function renderInsights() {
    const cls = { duplicate: "warn", split: "info", unmapped: "sand" };
    const ic = { duplicate: "copy", split: "split", unmapped: "wand" };
    $("#insightList").innerHTML = D.insights.map(ins =>
      '<div class="insight-card ' + (cls[ins.kind] || "") + '">' +
        '<div class="insight-t">' + icon(ic[ins.kind] || "sparkles", 12) + esc(ins.title) + "</div>" +
        '<div class="insight-d">' + esc(ins.desc) + "</div>" +
        '<button data-insight="' + ins.id + '">' + esc(ins.action) + " " + icon("arrow-right", 10) + "</button>" +
      "</div>"
    ).join("");
  }

  /* ---------------- list ---------------- */
  function filtered() {
    const q = query.trim().toLowerCase();
    return lines.filter(l => {
      if (filter !== "all" && l.status !== filter) return false;
      if (!q) return true;
      return (l.payer + " " + l.receipt + " " + l.narrative + " " + (l.match ? l.match.name : "")).toLowerCase().includes(q);
    });
  }

  function lineRow(l) {
    const meta = STATUS[l.status] || STATUS.review;
    const resolvedCls = l.resolved === "approved" || l.resolved === "matched" ? "auto" : l.status;
    const label = l.resolved === "approved" ? "Approved" : l.resolved === "matched" ? "Matched" : l.resolved === "rejected" ? "Rejected" : meta.label;
    return '<button class="line-row' + (l.id === selectedId ? " on" : "") + '" data-line="' + l.id + '">' +
      '<span class="lr-ic ' + resolvedCls + '">' + icon(meta.icon, 14) + "</span>" +
      '<span class="lr-main">' +
        '<span class="lr-top"><span class="lr-name">' + esc(l.payer) + '</span><span class="lr-amt">' + money(l.amount) + "</span></span>" +
        '<span class="lr-sub">' + esc(l.receipt) + '<span class="dotsep"></span>' + esc(l.date) + "</span>" +
        '<span class="lr-narr">' + esc(l.narrative) + "</span>" +
        '<span class="lr-conf"><span class="mini-bar ' + resolvedCls + '"><i style="width:' + (l.confidence || 0) + '%"></i></span>' + (l.confidence || 0) + "% confidence</span>" +
      "</span>" +
      '<span class="lr-flag ' + resolvedCls + '">' + label + "</span>" +
    "</button>";
  }

  function renderList() {
    const list = filtered();
    $("#lineList").innerHTML = list.length
      ? list.map(lineRow).join("")
      : '<div class="line-empty">' + icon("search", 18) + "<div style=\"margin-top:6px\">No lines match this view.</div></div>";
    $("#listCount").textContent = list.length + (list.length === 1 ? " line" : " lines");
    const totals = { all: S.statementLines, auto: S.autoMatched, review: S.needsReview, unmatched: S.unmatched };
    const word = { auto: "matched", review: "for review", unmatched: "unmatched" }[filter];
    $("#listSub").textContent = filter === "all"
      ? lines.length + " most recent of " + S.statementLines + " lines"
      : list.length + " of " + totals[filter] + " " + word + " · most recent sample";
    $$("#lineTabs .tab").forEach(t => t.classList.toggle("active", t.dataset.filter === filter));
  }

  function selected() { return lines.find(l => l.id === selectedId) || lines[0]; }

  /* ---------------- detail ---------------- */
  function renderDetail() {
    const l = selected();
    if (!l) { $("#detailPanel").innerHTML = ""; return; }
    const meta = STATUS[l.status] || STATUS.review;
    const ok = l.resolved === "approved" || l.resolved === "matched";
    const statusLabel = l.resolved === "approved" ? "Approved" : l.resolved === "matched" ? "Matched" : l.resolved === "rejected" ? "Rejected" : meta.label;
    const statusTone = l.resolved === "rejected" ? "bad" : ok ? "ok" : l.status === "unmatched" ? "bad" : "review";

    const confCls = l.confidence >= 90 ? "high" : l.confidence >= 70 ? "mid" : "low";

    let matchBlock = "";
    if (l.match) {
      matchBlock = '<div class="dp-sec dp-match">' +
        '<div class="dp-label">' + icon("link", 11) + " Suggested match</div>" +
        '<div class="mc-top"><span class="mc-t">' + esc(l.match.invoice) + '</span><span class="mc-ref">' + esc(l.match.ref) + "</span></div>" +
        '<div class="mc-ledger">' + esc(l.match.ledger) + "</div>" +
        '<div class="dp-row"><span>Member</span><b>' + esc(l.match.name) + "</b></div>" +
        '<div class="dp-row"><span>Expected</span><b>' + money(l.match.amount) + "</b></div>" +
        '<div class="dp-row"><span>Ledger date</span><b>' + esc(l.match.date) + "</b></div>" +
      "</div>";
    }

    if (l.status === "unmatched" && !ok) {
      const cands = l.candidates || [];
      matchBlock += '<div class="dp-sec"><div class="dp-label">' + icon("search", 10) + " Closest open items</div>" +
        (cands.length
          ? '<div class="dp-cands">' + cands.map(c =>
              '<button class="cand" data-candidate="' + esc(c.ref) + '">' +
                '<span class="c-main"><span class="c-n">' + esc(c.name) + '</span><span class="c-w">' + esc(c.why) + " · " + esc(c.ref) + "</span></span>" +
                '<span class="c-score">' + c.score + '%</span><span class="c-go">' + icon("arrow-right", 11) + "</span>" +
              "</button>"
            ).join("") + "</div>"
          : '<div class="dp-empty">' + icon("alert", 14) + "<div>No open invoice fits this line. Create a mapping rule so similar narrations are filed automatically.</div></div>") +
      "</div>";
    }

    const reasons = (l.reasons || []).map(reason => {
      let tone = "";
      if (l.status === "unmatched") tone = "bad";
      else if (l.status === "review" && /possible|could|not provided|2×|pending|duplicate|split|partial/i.test(reason)) tone = "warn";
      return '<li class="' + tone + '"><span class="ri">' + icon(tone === "bad" ? "x" : tone === "warn" ? "info" : "check", 8) + "</span><span>" + esc(reason) + "</span></li>";
    }).join("");

    let banner = "";
    if (l.resolved === "approved") banner = '<div class="dp-banner">' + icon("check-circle", 14) + "<div><b>Match approved.</b> " + esc(l.match ? l.match.invoice : "The ledger entry") + " is posted and an audit entry recorded.</div></div>";
    else if (l.resolved === "matched") banner = '<div class="dp-banner">' + icon("check-circle", 14) + "<div><b>Manually matched.</b> The engine learned this payer pattern for next time.</div></div>";
    else if (l.resolved === "rejected") banner = '<div class="dp-banner bad">' + icon("x-circle", 14) + "<div><b>Suggestion rejected.</b> The line is back in the exception queue.</div></div>";
    else if (l.status === "unmatched") banner = '<div class="dp-banner bad">' + icon("alert", 14) + "<div><b>No confident match.</b> Nothing scored above 70%. Review the candidates or teach a rule.</div></div>";

    const amountNote = l.status === "review" && l.match && l.amount !== l.match.amount
      ? '<div class="dp-footnote">' + icon("info", 10) + " Statement amount differs from the ledger by " + money(Math.abs(l.amount - l.match.amount)) + "</div>"
      : "";

    let actions;
    if (l.resolved === "approved" || l.resolved === "matched") {
      actions = '<button class="btn btn-solid btn-sm" data-action="open-payment">' + icon("external", 13) + " View payment</button>" +
        '<button class="btn btn-ghost btn-sm" data-action="unmatch">Un-match</button>';
    } else if (l.resolved === "rejected" || l.status === "unmatched") {
      actions = '<button class="btn btn-solid btn-sm" data-action="create-rule">' + icon("zap", 13) + " Create rule</button>" +
        '<button class="btn btn-ghost btn-sm" data-action="rerun">' + icon("refresh", 13) + " Re-run</button>";
    } else if (l.status === "review") {
      actions = '<button class="btn btn-solid btn-sm" data-action="approve">' + icon("check", 13) + " Approve match</button>" +
        '<button class="btn btn-danger btn-sm" data-action="reject">Reject</button>' +
        '<button class="btn btn-ghost btn-icon" data-action="split" title="Split across two line items" aria-label="Split payment">' + icon("split", 14) + "</button>";
    } else {
      actions = '<button class="btn btn-solid btn-sm" data-action="open-payment">' + icon("external", 13) + " View payment</button>" +
        '<button class="btn btn-ghost btn-sm" data-action="unmatch">Un-match</button>';
    }

    const badgeCls = statusTone === "ok" ? "em" : statusTone === "review" ? "amber" : "rose";

    $("#detailPanel").innerHTML =
      '<div class="dp-eyebrow"><span class="eyebrow">Statement line · ' + esc(l.id) + '</span><span class="badge badge-' + badgeCls + '">' + statusLabel + "</span></div>" +
      '<h3 class="dp-title">' + esc(l.payer) + "</h3>" +
      '<div class="dp-amt">' + money(l.amount) + "</div>" +
      '<div class="dp-sub"><span class="chip-src">M-Pesa C2B</span><span>' + esc(l.receipt) + "</span><span>·</span><span>" + esc(l.date) + "</span></div>" +
      '<div class="dp-sec"><div class="dp-label">' + icon("file", 10) + ' Statement narrative</div>' +
        '<div class="dp-card">' +
          '<div class="dp-row"><span>Payer</span><b>' + esc(l.payer) + "</b></div>" +
          '<div class="dp-row"><span>Phone</span><b class="mono">' + esc(l.phone) + "</b></div>" +
          '<div class="dp-row"><span>Receipt</span><b class="mono">' + esc(l.receipt) + "</b></div>" +
          '<div class="dp-row"><span>Narration</span><b>' + esc(l.narrative) + "</b></div>" +
        "</div>" +
      "</div>" +
      matchBlock +
      '<div class="dp-sec"><div class="conf-top"><span>' + icon("brain", 11) + " Match confidence</span><b>" + (l.confidence || 0) + "%</b></div>" +
        '<div class="conf-bar ' + confCls + '"><i style="width:' + (l.confidence || 0) + '%"></i></div>' +
        (reasons ? '<ul class="reason-list">' + reasons + "</ul>" : "") +
      "</div>" +
      banner + amountNote +
      '<div class="dp-actions">' + actions + "</div>" +
      '<div class="dp-footnote">' + icon("shield", 10) + " Every action is written to the audit trail.</div>";
  }

  function render() {
    renderSummary();
    renderInsights();
    renderList();
    renderDetail();
  }

  function selectLine(id) {
    selectedId = id;
    renderList();
    renderDetail();
  }

  /* ---------------- actions ---------------- */
  function approveLine() {
    const l = selected();
    if (l.resolved || l.status !== "review") return;
    l.resolved = "approved";
    l.status = "auto";
    S.needsReview--; S.autoMatched++; S.valueMatched += l.amount;
    render();
    toast("Match approved", l.payer + " · " + money(l.amount) + " posted to the ledger.", "success");
  }

  function rejectLine() {
    const l = selected();
    if (l.resolved) return;
    l.resolved = "rejected";
    l.status = "unmatched";
    S.needsReview--; S.unmatched++;
    render();
    toast("Suggestion rejected", "Line " + l.id + " moved to unmatched exceptions.", "warn");
  }

  function splitLine() {
    const l = selected();
    if (l.resolved) return;
    l.resolved = "approved";
    l.split = true;
    l.status = "auto";
    S.needsReview--; S.autoMatched++; S.valueMatched += l.amount;
    render();
    toast("Payment split", "Split into 2 × " + money(Math.round(l.amount / 2)) + " across two pledges.", "success");
  }

  function useCandidate(ref) {
    const l = selected();
    const c = (l.candidates || []).find(x => x.ref === ref);
    if (!c) return;
    l.resolved = "matched";
    l.status = "auto";
    l.confidence = c.score;
    l.match = {
      ref: c.ref,
      name: c.name,
      invoice: c.name,
      amount: l.amount,
      date: l.date,
      ledger: LEDGER[c.name] || "Giving / Green Fund"
    };
    l.reasons = ["Manually matched to " + c.ref, "Amount confirmed by the steward", "Payer pattern queued for a rule"];
    S.unmatched--; S.autoMatched++; S.valueMatched += l.amount;
    render();
    toast("Line matched", c.name + " reconciled to " + money(l.amount) + ".", "success");
  }

  function unmatchLine() {
    const l = selected();
    const was = l.status === "auto" || l.resolved === "approved" || l.resolved === "matched";
    l.resolved = null;
    l.split = false;
    l.status = "review";
    if (was) { S.autoMatched--; S.needsReview++; S.valueMatched -= l.amount; }
    render();
    toast("Match removed", "Line " + l.id + " is back for review.", "info");
  }

  /* ---------------- rules ---------------- */
  function renderRules() {
    $("#ruleList").innerHTML = rules.map((r, i) =>
      '<div class="rule-item">' +
        '<span class="rule-code">' + esc(r.pattern) + "</span>" +
        '<span class="rule-main"><span class="rule-to">' + esc(r.to) + '</span><span class="rule-meta">' + esc(r.ledger) + " · " + r.count + " matches</span></span>" +
        '<span class="switch ' + (r.on ? "on" : "") + '" data-rule-toggle="' + i + '" role="switch" aria-checked="' + r.on + '"></span>' +
      "</div>"
    ).join("");
  }

  function openRuleModal(pattern) {
    closeOverlay("#rulesModal");
    $("#rulePattern").value = pattern || "";
    $("#ruleTarget").value = "Green Fund";
    $("#ruleLedger").value = "Giving / Green Fund";
    $("#ruleAuto").classList.add("on");
    $("#ruleAuto").setAttribute("aria-checked", "true");
    openOverlay("#ruleModal");
    setTimeout(() => $("#rulePattern").focus(), 120);
  }

  function saveRule() {
    const pattern = $("#rulePattern").value.trim().toUpperCase();
    const target = $("#ruleTarget").value;
    if (!pattern) {
      $("#rulePattern").classList.add("bad");
      toast("Pattern needed", "Tell the engine which narration text to look for.", "warn");
      return;
    }
    const ledger = $("#ruleLedger").value.trim() || "Uncategorised";
    rules.unshift({ pattern, to: target, ledger, count: 0, on: $("#ruleAuto").classList.contains("on") });

    let applied = 0;
    lines.forEach(l => {
      if (l.resolved || !l.narrative.toUpperCase().includes(pattern)) return;
      l.resolved = "matched";
      l.status = "auto";
      l.confidence = Math.max(l.confidence || 0, 96);
      l.match = {
        ref: "RULE-" + Math.floor(1000 + Math.random() * 9000),
        name: target,
        invoice: target + " — rule match",
        amount: l.amount,
        date: l.date,
        ledger
      };
      l.reasons = ["Matched by rule “" + pattern + "”", "Amount confirmed against the ledger", "Rule saved by " + D.user.name];
      if (S.unmatched > 0) S.unmatched--;
      S.autoMatched++; S.valueMatched += l.amount;
      applied++;
    });

    if (!applied) {
      lines.forEach(l => {
        if (l.resolved || l.status !== "review" || !l.narrative.toUpperCase().includes(pattern)) return;
        l.status = "auto";
        l.resolved = "approved";
        l.confidence = 97;
        S.needsReview--; S.autoMatched++; S.valueMatched += l.amount;
        applied++;
      });
    }

    closeOverlay("#ruleModal");
    render();
    renderRules();
    toast("Rule saved", pattern + " → " + target + (applied ? " · applied to " + applied + " line" + (applied > 1 ? "s" : "") : " · watching future lines"), "success");
  }

  /* ---------------- run modal ---------------- */
  function stepRows(steps) {
    return steps.map((s, i) =>
      '<div class="run-step" data-step="' + i + '">' +
        '<span class="rs-ic"><span class="rn">' + (i + 1) + "</span></span>" +
        '<span class="rs-main"><span class="rs-t">' + esc(s.label) + '</span><span class="rs-s">' + esc(s.desc) + "</span></span>" +
        '<span class="rs-check">' + icon("check", 13) + "</span>" +
      "</div>"
    ).join("");
  }

  function openRun(mode) {
    const upload = mode === "upload";
    pendingUpload = upload;
    uploadResult = null;
    uploadLines = [];
    uploadCounts = null;
    runToken++;
    timers.forEach(clearTimeout);
    timers = [];

    const drop = $("#runDrop"), fileRow = $("#runFileRow"), prep = $("#runPrep");
    const btn = $("#startRunBtn");
    if (upload) {
      $("#fileInput").value = "";
      hideUploadError();
      drop.hidden = false;
      fileRow.hidden = true;
      prep.hidden = true;
      $("#runFile").textContent = "—";
      $("#runMeta").textContent = "—";
      $("#runSize").textContent = "0 lines";
      $("#runSteps").innerHTML = "";
      $("#runBar").style.width = "0%";
      $("#runPct").textContent = "0%";
      $("#runStatus").textContent = "Awaiting file";
      btn.disabled = true;
      btn.innerHTML = icon("play", 13) + " Start run";
    } else {
      drop.hidden = true;
      fileRow.hidden = false;
      prep.hidden = false;
      $("#runFile").textContent = R.fileName;
      $("#runMeta").textContent = R.fileMeta;
      $("#runSize").textContent = S.statementLines + " lines";
      $("#runSteps").innerHTML = stepRows(D.reconRunSteps);
      $("#runBar").style.width = "0%";
      $("#runPct").textContent = "0%";
      $("#runStatus").textContent = "Ready to match";
      btn.disabled = false;
      btn.innerHTML = icon("play", 13) + " Start run";
    }
    openOverlay("#runModal");
  }

  function hideUploadError() {
    const box = $("#runError");
    if (box) { box.hidden = true; box.innerHTML = ""; }
  }
  function showUploadError(msg) {
    const box = $("#runError");
    box.innerHTML = icon("alert", 13) + "<span>" + esc(msg) + "</span>";
    box.hidden = false;
    $("#runFileRow").hidden = true;
    $("#runPrep").hidden = true;
    toast("Couldn’t read file", msg, "error");
  }

  async function handleUploadFile(file) {
    if (!file) return;
    const btn = $("#startRunBtn");
    btn.disabled = true;
    btn.innerHTML = icon("refresh", 13) + " Reading…";
    hideUploadError();
    $("#runStatus").textContent = "Reading " + file.name;
    $("#runFileRow").hidden = true;
    $("#runPrep").hidden = true;
    try {
      const result = await ZS.parseStatement(file);
      uploadResult = result;
      const build = buildUploadLines(result);
      uploadLines = build.lines;
      uploadCounts = build.counts;
      uploadValueAll = build.valueAll;
      uploadValueAuto = build.valueAuto;

      $("#runFileRow").hidden = false;
      $("#runPrep").hidden = false;
      $("#runFile").textContent = result.fileName;
      $("#runMeta").textContent = result.count + " lines · " + result.source + " · " + (result.range || "date range");
      $("#runSize").textContent = result.count + " lines";

      const steps = D.reconRunSteps.map(s => Object.assign({}, s));
      steps[0].desc = "Parsed " + result.count + " " + result.source + " lines";
      steps[4].desc = build.counts.auto + " auto-matches ready to post";
      $("#runSteps").innerHTML = stepRows(steps);
      $("#runBar").style.width = "0%";
      $("#runPct").textContent = "0%";
      $("#runStatus").textContent = "Ready to match";

      btn.disabled = false;
      btn.innerHTML = icon("play", 13) + " Start run";
      toast("Statement read", result.count + " lines from " + result.fileName, "info");
    } catch (err) {
      uploadResult = null;
      uploadLines = [];
      uploadCounts = null;
      showUploadError(err && err.message ? err.message : "Couldn’t read that file.");
      $("#runStatus").textContent = "Awaiting file";
      btn.disabled = true;
      btn.innerHTML = icon("play", 13) + " Start run";
    }
  }

  function startRun() {
    const btn = $("#startRunBtn");
    if (btn.disabled) return;
    btn.disabled = true;
    btn.innerHTML = icon("refresh", 13) + " Matching…";
    const token = runToken;
    const steps = D.reconRunSteps;
    let acc = 0;

    steps.forEach((step, index) => {
      timers.push(setTimeout(() => {
        if (token !== runToken) return;
        $$("#runSteps .run-step").forEach((el, i) => {
          el.classList.toggle("on", i === index);
          el.classList.toggle("done", i < index);
        });
        const pctDone = Math.round((index / steps.length) * 100);
        $("#runBar").style.width = pctDone + "%";
        $("#runPct").textContent = pctDone + "%";
        $("#runStatus").textContent = step.label;
      }, acc));
      acc += step.ms;
    });

    timers.push(setTimeout(() => {
      if (token !== runToken) return;
      $$("#runSteps .run-step").forEach(el => { el.classList.remove("on"); el.classList.add("done"); });
      $("#runBar").style.width = "100%";
      $("#runPct").textContent = "100%";
      $("#runStatus").textContent = "Posting staged matches";
      finishRun();
    }, acc + 200));
  }

  function updateTopBar(result) {
    if (!result) return;
    $("#sbFileName").textContent = result.fileName;
    $("#sbFileMeta").textContent = result.count + " lines · " + result.source + (result.range ? " · " + result.range : "");
    const badge = $("#sbFileBadge");
    badge.textContent = "New";
    badge.className = "badge badge-sand";
  }

  function finishRun() {
    if (pendingUpload) {
      if (!uploadLines.length) { closeOverlay("#runModal"); return; }
      const c = uploadCounts;
      const stamp = new Date();
      const newLines = uploadLines.map(l => Object.assign({}, l, { stamp }));
      S.statementLines += newLines.length;
      S.autoMatched += c.auto;
      S.needsReview += c.review;
      S.unmatched += c.unmatched;
      S.valueMatched += uploadValueAuto;
      S.valueTotal += uploadValueAll;
      lines = newLines.concat(lines);
      selectedId = newLines[0].id;
      filter = "all";
      updateTopBar(uploadResult);
      closeOverlay("#runModal");
      render();
      renderRules();
      toast(newLines.length + " lines reconciled", c.auto + " auto-matched, " + c.review + " need review, " + c.unmatched + " unmatched.", "success");
      celebrate("#runBtn");
      uploadResult = null;
      uploadLines = [];
      uploadCounts = null;
      return;
    }
    closeOverlay("#runModal");
    render();
    toast("Sync complete", S.autoMatched + " of " + S.statementLines + " lines matched · " + money(S.valueMatched) + " reconciled.", "success");
  }

  /* ---------------- export ---------------- */
  function exportCsv() {
    const rows = [["line", "receipt", "payer", "phone", "amount", "date", "narrative", "status", "confidence", "match_ref"]];
    lines.forEach(l => rows.push([l.id, l.receipt, l.payer, l.phone, l.amount, l.date, l.narrative, l.status, l.confidence || 0, l.match ? l.match.ref : ""]));
    const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    downloadFile("kijani_statement_matched_2026-11-17.csv", csv);
  }

  /* ---------------- events ---------------- */
  $("#runBtn").addEventListener("click", () => openRun("existing"));
  $("#uploadBtn").addEventListener("click", () => openRun("upload"));
  $("#exportBtn").addEventListener("click", exportCsv);
  $("#startRunBtn").addEventListener("click", startRun);

  const dropZone = $("#dropZone"), fileInput = $("#fileInput");
  dropZone.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) handleUploadFile(fileInput.files[0]);
  });
  ["dragenter", "dragover"].forEach(ev => dropZone.addEventListener(ev, e => {
    e.preventDefault();
    dropZone.classList.add("drag");
  }));
  ["dragleave", "dragend"].forEach(ev => dropZone.addEventListener(ev, e => {
    e.preventDefault();
    dropZone.classList.remove("drag");
  }));
  dropZone.addEventListener("drop", e => {
    e.preventDefault();
    dropZone.classList.remove("drag");
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handleUploadFile(f);
  });

  $("#rulesBtn").addEventListener("click", () => { renderRules(); openOverlay("#rulesModal"); });
  $("#newRuleBtn").addEventListener("click", () => openRuleModal(""));
  $("#saveRuleBtn").addEventListener("click", saveRule);
  $("#ruleAuto").addEventListener("click", () => {
    const el = $("#ruleAuto");
    const on = el.classList.toggle("on");
    el.setAttribute("aria-checked", String(on));
  });
  $("#rulePattern").addEventListener("input", e => e.target.classList.remove("bad"));

  $("#lineSearch").addEventListener("input", e => {
    query = e.target.value;
    renderList();
  });

  $("#lineTabs").addEventListener("click", e => {
    const tab = e.target.closest("[data-filter]");
    if (!tab) return;
    filter = tab.dataset.filter;
    renderList();
  });

  $("#lineList").addEventListener("click", e => {
    const row = e.target.closest("[data-line]");
    if (!row) return;
    selectLine(row.dataset.line);
  });

  $("#insightList").addEventListener("click", e => {
    const btn = e.target.closest("[data-insight]");
    if (!btn) return;
    const id = btn.dataset.insight;
    const lineId = INSIGHT_LINE[id];
    if (id === "i3") { openRuleModal("OFFERING"); return; }
    if (lineId) selectLine(lineId);
    if (id === "i2") splitLine();
    else if (id === "i1") toast("Duplicate flagged", "Review the refund at 11:44 before approving this line.", "warn");
  });

  $("#detailPanel").addEventListener("click", e => {
    const cand = e.target.closest("[data-candidate]");
    if (cand) { useCandidate(cand.dataset.candidate); return; }
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "approve") approveLine();
    else if (action === "reject") rejectLine();
    else if (action === "split") splitLine();
    else if (action === "unmatch") unmatchLine();
    else if (action === "create-rule") {
      const narration = selected().narrative.split("-").pop().trim().toUpperCase();
      openRuleModal(narration.length > 3 ? narration : "");
    } else if (action === "rerun") openRun("existing");
    else if (action === "open-payment") location.href = "console.html#payments";
  });

  $("#ruleList").addEventListener("click", e => {
    const sw = e.target.closest("[data-rule-toggle]");
    if (!sw) return;
    const rule = rules[Number(sw.dataset.ruleToggle)];
    rule.on = !rule.on;
    sw.classList.toggle("on", rule.on);
    sw.setAttribute("aria-checked", String(rule.on));
    toast(rule.pattern, rule.on ? "Rule is active." : "Rule paused.", "info");
  });

  document.addEventListener("click", e => {
    if (e.target.closest("[data-close]")) {
      closeOverlay("#runModal");
      closeOverlay("#rulesModal");
      closeOverlay("#ruleModal");
    }
  });

  /* ---------------- boot ---------------- */
  render();
  renderRules();
  if (new URLSearchParams(location.search).get("upload") === "1") openRun("upload");
})();
