/* Rotary APP — Powered by Bora · demo logic (rotary.js) */
(function () {
  "use strict";
  var $ = ZS.$, $$ = ZS.$$, money = ZS.money, num = ZS.num, esc = ZS.esc, toast = ZS.toast;

  function el(id) { return document.getElementById(id); }
  function setText(node, v) { if (node) node.textContent = v; }

  /* ---------- data ---------- */
  var CLUB = {
    name: "Rotary Club of Nairobi-Lang'ata",
    district: "9212", country: "Kenya", founded: "14 May 2002", rotaryId: "58425",
    website: "rotarycluboflangata.org", email: "info@rotarycluboflangata.org",
    venue: "Royal Nairobi Golf Club", day: "Every Thursday", time: "7:00 – 8:30 PM", saa: 100
  };

  var MEMBER = {
    name: "Francis Mwangi", first: "Francis", crew: "Kili Crew", captain: "Grace Wanjiku",
    committee: "Community Service", director: "Peter Otieno", roles: "Member · Crew lead",
    email: "f.mwangi@example.ke"
  };

  // Past meetings this Rotary year (newest first). state: present | makeup | missed | leave
  var MEETINGS = [
    ["2026-11-19", "Weekly fellowship", "Fellowship", "present"],
    ["2026-11-13", "Joint assembly", "Assembly", "makeup"],
    ["2026-11-06", "Weekly fellowship", "Fellowship", "missed"],
    ["2026-10-30", "Cancer awareness talk", "Fellowship", "present"],
    ["2026-10-23", "Club assembly", "Assembly", "present"],
    ["2026-10-16", "Weekly fellowship", "Fellowship", "makeup"],
    ["2026-10-09", "Vocational visit", "Fellowship", "leave"],
    ["2026-10-02", "Weekly fellowship", "Fellowship", "present"],
    ["2026-09-25", "Membership drive", "Fellowship", "missed"],
    ["2026-09-18", "Weekly fellowship", "Fellowship", "present"],
    ["2026-09-11", "RI convention briefing", "Fellowship", "present"],
    ["2026-09-04", "Club assembly", "Assembly", "present"],
    ["2026-08-28", "Weekly fellowship", "Fellowship", "makeup"],
    ["2026-08-21", "Water project update", "Fellowship", "present"],
    ["2026-08-14", "Weekly fellowship", "Fellowship", "missed"],
    ["2026-08-07", "Weekly fellowship", "Fellowship", "present"],
    ["2026-07-31", "President's address", "Fellowship", "present"],
    ["2026-07-24", "Weekly fellowship", "Fellowship", "missed"]
  ].map(function (m) { return { date: m[0], title: m[1], type: m[2], state: m[3] }; });

  var OPEN_MEETING = { date: "2026-11-26", title: "Weekly fellowship", type: "Fellowship", state: "present", time: "7:00 PM" };

  var STATE_LABEL = { present: "Attended", makeup: "Makeup", missed: "Missed", leave: "On leave" };
  var STATE_TAG = { present: "green", makeup: "blue", missed: "red", leave: "gray" };

  var POLLS = [
    { id: "poty", title: "Project of the year", closes: "Sat, 22 Nov · 6:00 PM",
      options: [
        { id: "borehole", label: "Lang'ata borehole & water kiosks", votes: 14 },
        { id: "library", label: "School library refurbishment", votes: 11 },
        { id: "clinic", label: "Maternal health clinic outreach", votes: 8 }
      ] },
    { id: "venue", title: "Fellowship venue for December", closes: "Sun, 23 Nov · 6:00 PM",
      options: [
        { id: "royal", label: "Royal Nairobi Golf Club", votes: 19 },
        { id: "serena", label: "Serena Hotel, Nairobi", votes: 9 }
      ] }
  ];

  var CREWS = [
    { name: "Aberdare Crew", points: 4380, att: 92 },
    { name: "Kili Crew", points: 4120, att: 81, us: true },
    { name: "Meru Crew", points: 3980, att: 74 },
    { name: "Longonot Crew", points: 3610, att: 69 },
    { name: "Tsavo Crew", points: 3305, att: 63 }
  ];

  var CREW_MEMBERS = [
    { name: "Grace Wanjiku", role: "Captain", points: 612, att: 88 },
    { name: "Francis Mwangi", role: "Member · Crew lead", points: 115, att: 74, me: true },
    { name: "Amina Hassan", role: "Member", points: 142, att: 92 },
    { name: "David Kariuki", role: "Member", points: 128, att: 79 },
    { name: "Njeri Kamau", role: "Member", points: 120, att: 74 },
    { name: "Brian Otieno", role: "Member", points: 96, att: 68 },
    { name: "Faith Achieng", role: "Member", points: 90, att: 65 },
    { name: "Joseph Mwaura", role: "Member", points: 78, att: 60 },
    { name: "Wanjiru Njoroge", role: "Member", points: 74, att: 58 },
    { name: "Peter Ochieng", role: "Member", points: 66, att: 55 },
    { name: "Susan Nyambura", role: "Member", points: 52, att: 49 }
  ];

  var OFFICIALS = [
    ["President", "Rtn. Alice Wambui", "president@example.ke"],
    ["Immediate Past President", "Rtn. Daniel Kimani", "ipp@example.ke"],
    ["President-elect", "Rtn. Grace Wanjiku", "pe@example.ke"],
    ["Secretary", "Rtn. Peter Otieno", "secretary@example.ke"],
    ["Treasurer", "Rtn. Mary Njoki", "treasurer@example.ke"],
    ["Sergeant-at-Arms", "Rtn. Samuel Kiptoo", "saa@example.ke"],
    ["Attendance Officer", "Rtn. Halima Ahmed", "attendance@example.ke"],
    ["Membership Director", "Rtn. John Mbugua", "membership@example.ke"]
  ];

  var COMMITTEE_ACTIVITY = [
    ["Borehole project", "Site survey completed at Lang'ata primary school", "2 days ago"],
    ["Committee meeting", "Held 12 Nov · 6 people · earned a makeup", "1 week ago"],
    ["School library", "Books delivered; shelving quotes requested", "2 weeks ago"],
    ["Clinic outreach", "Partner hospital confirmed for 6 Dec screening", "3 weeks ago"]
  ];

  var MEMBERS = [
    ["Alice Wambui", "Aberdare Crew", "Banking", "Active", 168],
    ["Grace Wanjiku", "Kili Crew", "Education", "Active", 612],
    ["Francis Mwangi", "Kili Crew", "Technology", "Active", 115],
    ["Peter Otieno", "Kili Crew", "Law", "Active", 158],
    ["Amina Hassan", "Aberdare Crew", "Medicine", "Active", 142],
    ["David Kariuki", "Meru Crew", "Engineering", "Active", 128],
    ["Mary Njoki", "Meru Crew", "Accounting", "Active", 205],
    ["Samuel Kiptoo", "Longonot Crew", "Agriculture", "Active", 134],
    ["Halima Ahmed", "Tsavo Crew", "Journalism", "Active", 121],
    ["John Mbugua", "Aberdare Crew", "Real estate", "Active", 99],
    ["Wanjiru Njoroge", "Longonot Crew", "Hospitality", "On leave", 74],
    ["Brian Otieno", "Kili Crew", "Logistics", "Active", 96],
    ["Faith Achieng", "Kili Crew", "Pharmacist", "Active", 90],
    ["Daniel Kimani", "Tsavo Crew", "Insurance", "Active", 187],
    ["Susan Nyambura", "Meru Crew", "Media", "New", 52]
  ];

  var TREASURY_ROWS = [
    ["21 Nov", "Grace Wanjiku", "Dues — 1st half", "M-Pesa", 13000],
    ["21 Nov", "David Kariuki", "SAA", "M-Pesa", 200],
    ["20 Nov", "Amina Hassan", "Dues — 1st half", "Bank", 13000],
    ["20 Nov", "Peter Otieno", "Foundation giving", "M-Pesa", 5000],
    ["19 Nov", "Mary Njoki", "Dues — 1st half", "M-Pesa", 13000],
    ["19 Nov", "Samuel Kiptoo", "SAA", "Airtel", 100],
    ["18 Nov", "John Mbugua", "Foundation giving", "Card", 4000]
  ];

  /* ---------- state ---------- */
  var db = ZS.store("rotary", {
    checkedIn: false, duesPaid: false, saaPaid: 0, foundationPaid: 0,
    makeupCount: 0,
    makeups: [{ type: "Club visit", club: "Rotary Club of Karen", date: "2026-11-13", notes: "Covered the 6 Nov fellowship", when: "13 Nov" }],
    payments: [
      { purpose: "saa", label: "SAA — fellowship", amt: 100, method: "M-Pesa", receipt: "SFH7K2L9Q", when: "Today · 6:58 PM" },
      { purpose: "foundation", label: "Foundation / Happy giving", amt: 1000, method: "M-Pesa", receipt: "SFH6P3T8M", when: "Last week" }
    ],
    votes: {}
  });
  var state = db.read();
  function save() { db.write(state); }

  /* ---------- helpers ---------- */
  function nowLabel() {
    try { return new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
    catch (e) { return "just now"; }
  }
  function fullDate() {
    try { return new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", weekday: "short", day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return nowLabel(); }
  }
  function ref() { return "RCL-" + Math.floor(100000 + Math.random() * 900000); }
  function shortDate(iso) {
    var d = new Date(iso + "T12:00:00");
    try { return d.toLocaleDateString("en-KE", { day: "numeric", month: "short" }); } catch (e) { return iso; }
  }
  function monthName() { try { return new Date().toLocaleDateString("en-KE", { month: "short" }); } catch (e) { return "Nov"; } }

  /* ---------- derived figures ---------- */
  function allMeetings() { return state.checkedIn ? [OPEN_MEETING].concat(MEETINGS) : MEETINGS.slice(); }
  function attendance() {
    var ms = allMeetings();
    var present = 0, makeup = 0;
    ms.forEach(function (m) { if (m.state === "present") present++; else if (m.state === "makeup") makeup++; });
    var eligible = ms.length;
    return {
      list: ms, present: present, makeup: makeup, eligible: eligible,
      pctWithout: eligible ? Math.round(present / eligible * 100) : 0,
      pctWith: eligible ? Math.round(Math.min(eligible, present + makeup) / eligible * 100) : 0
    };
  }
  function points() {
    var a = attendance();
    var cats = [
      { code: "fellowship", name: "Fellowship attendance", units: a.present, each: 5 },
      { code: "makeups", name: "Makeups used", units: a.makeup, each: 5 },
      { code: "foundation", name: "Foundation giving (per US$100)", units: 1, each: 5 },
      { code: "speaking", name: "Speaking at a meeting", units: 1, each: 10 },
      { code: "recruitment", name: "Inductee sponsored", units: 1, each: 20 },
      { code: "family_socials", name: "Family socials attended", units: 2, each: 5 }
    ];
    var lines = cats.map(function (c) { return { code: c.code, name: c.name, units: c.units, points: c.units * c.each }; })
      .filter(function (l) { return l.units > 0; });
    var total = lines.reduce(function (s, l) { return s + l.points; }, 0);
    return { lines: lines, total: total, target: 144, pct: Math.min(100, Math.round(total / 144 * 100)) };
  }
  function money_figures() {
    return {
      saa: Math.max(0, 200 - (state.saaPaid || 0)),
      dues: state.duesPaid ? 0 : 13000,
      foundation: 3900 + (state.foundationPaid || 0)
    };
  }

  /* ---------- view switching ---------- */
  var NAV_TITLES = {
    dashboard: "My dashboard", checkin: "Meeting check-in", polls: "Polls", attendance: "My attendance",
    makeups: "My makeups", dues: "Dues & payments", points: "My points", crew: "My crew",
    committee: "My committee", officials: "Club officials", leadcrew: "My crew's performance",
    leadcommittee: "My committee's activity", admin: "Admin overview", members: "Members", treasury: "Treasury"
  };
  function openDrawer() { var s = el("rotSide"), sc = el("rotScrim"); if (s) s.classList.add("open"); if (sc) sc.classList.add("show"); }
  function closeDrawer() { var s = el("rotSide"), sc = el("rotScrim"); if (s) s.classList.remove("open"); if (sc) sc.classList.remove("show"); }
  function showView(name, title) {
    $$(".rot-view").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== name; });
    $$(".rot-nav-item").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-view") === name); });
    setText(el("rotTitle"), title || NAV_TITLES[name] || "My dashboard");
    closeDrawer();
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
  }

  /* ---------- dashboard ---------- */
  function renderDashboard() {
    var money_ = money_figures();
    setText(el("rotMoneySaa"), money(money_.saa));
    setText(el("rotMoneyDues"), money(money_.dues));
    setText(el("rotMoneyFoundation"), money(money_.foundation));
    el("rotMoneySaa").className = "m-val " + (money_.saa > 0 ? "due" : "ok");
    el("rotMoneyDues").className = "m-val " + (money_.dues > 0 ? "due" : "ok");

    // check-in banner
    var banner = el("rotCheckinBanner"), title = el("rotCheckinTitle"), sub = el("rotCheckinSub"), btn = el("rotCheckinBtn");
    if (banner) {
      if (state.checkedIn) {
        banner.classList.remove("blue"); banner.classList.add("green");
        setText(title, "You're checked in. Enjoy the fellowship!");
        setText(sub, OPEN_MEETING.title + " · Thu 26 Nov at 7:00 PM. It counts towards your attendance below.");
        if (btn) { btn.innerHTML = '<span class="ic" style="width:15px;height:15px"></span> Checked in'; ZS.hydrateIcons && ZS.hydrateIcons(btn); btn.disabled = true; btn.style.opacity = ".75"; }
        setText(el("rotQuickCheckin"), "You're checked in to " + OPEN_MEETING.title + ". See you at the next fellowship.");
      } else {
        banner.classList.remove("green"); banner.classList.add("blue");
        setText(title, "Check-in is open: " + OPEN_MEETING.title);
        setText(sub, "Thursday, 26 Nov at 7:00 PM · " + CLUB.venue + ". At the meeting? Tap to check in.");
        if (btn) { btn.disabled = false; btn.style.opacity = "1"; btn.innerHTML = '<span data-icon="check" data-size="15"></span> Check in now'; ZS.hydrateIcons && ZS.hydrateIcons(btn); }
        setText(el("rotQuickCheckin"), "Check-in is open for " + OPEN_MEETING.title + ", Thu 26 Nov at 7:00 PM.");
      }
    }

    // poll banner
    var pb = el("rotPollBanner");
    if (pb) {
      var openPolls = POLLS.filter(function (p) { return !state.votes[p.id]; });
      pb.hidden = openPolls.length === 0;
      if (openPolls.length) {
        setText(pb.querySelector(".rot-alert-title"), "Poll open: " + openPolls[0].title);
        setText(pb.querySelector(".rot-alert-sub"), "Your vote is waiting. Closes " + openPolls[0].closes + ".");
      }
    }

    // points
    var pts = points();
    setText(el("rotPtsTotal"), pts.total + " ");
    el("rotPtsTotal").innerHTML = pts.total + ' <small>/ ' + pts.target + ' target</small>';
    setText(el("rotPtsPct"), pts.pct + "%");
    var bar = el("rotPtsBar"); if (bar) bar.style.width = pts.pct + "%";
    var linesBox = el("rotPtsLines");
    if (linesBox) {
      linesBox.innerHTML = pts.lines.slice(0, 5).map(function (l) {
        return '<li><span class="ln-name">' + esc(l.name) + ' <em>× ' + l.units + '</em></span><span class="ln-pts">' + l.points + '</span></li>';
      }).join("");
    }

    // attendance
    var a = attendance();
    setText(el("rotAttPctWith"), a.pctWith + "%");
    setText(el("rotAttPctWithout"), a.pctWithout + "%");
    setText(el("rotAttMonth"), monthName());
    var sum = el("rotAttSummary");
    if (sum) sum.innerHTML = "Attended <b>" + a.present + "</b> of " + a.eligible + " meetings, plus <b>" + a.makeup + "</b> makeups used. Target 60%.";
    renderDots(a.list);
  }

  function renderDots(list) {
    var box = el("rotDots"); if (!box) return;
    box.innerHTML = list.slice(0, 13).map(function (m) {
      return '<span class="rot-dot ' + m.state + '" title="' + esc(m.title + " · " + shortDate(m.date) + " · " + (STATE_LABEL[m.state] || m.state)) + '"></span>';
    }).join("");
  }

  /* ---------- check-in ---------- */
  function doCheckIn() {
    if (state.checkedIn) { toast("Already checked in", "See you at the fellowship.", "info"); return; }
    state.checkedIn = true; save();
    renderDashboard(); renderCheckin(); renderAttendanceView(); renderPointsView();
    toast("Checked in", OPEN_MEETING.title + " · counts towards attendance and +5 points.", "success");
  }
  function renderCheckin() {
    var act = el("rotCheckinAction"), status = el("rotCheckinStatus");
    if (act) {
      if (state.checkedIn) {
        act.disabled = true; act.style.opacity = ".7";
        act.innerHTML = '<span data-icon="check-circle" data-size="15"></span> Checked in'; ZS.hydrateIcons && ZS.hydrateIcons(act);
      } else {
        act.disabled = false; act.style.opacity = "1";
        act.innerHTML = '<span data-icon="check" data-size="15"></span> Check in now'; ZS.hydrateIcons && ZS.hydrateIcons(act);
      }
    }
    if (status) status.textContent = state.checkedIn
      ? "Checked in to " + OPEN_MEETING.title + " on Thu 26 Nov. Counts as attended."
      : "No check-in recorded yet for the open meeting (" + OPEN_MEETING.title + ").";
    setText(el("rotCheckinMeeting"), OPEN_MEETING.title);
    setText(el("rotCheckinDetails"), "Thursday, 26 Nov · 7:00 PM – 8:30 PM · " + CLUB.venue);
  }
  function buildCheckinQr() {
    var box = el("rotCheckinQr");
    if (!box || !ZS.qrSvg) return;
    try {
      box.innerHTML = ZS.qrSvg("https://membership.rotarycluboflangata.org/checkin?m=2611", 168);
    } catch (e) {
      box.innerHTML = '<div style="width:168px;height:168px;display:flex;align-items:center;justify-content:center;border:1px dashed #cdd7e6;border-radius:10px;color:#657f99;font-size:12px">Club QR</div>';
    }
  }

  /* ---------- polls ---------- */
  function renderPolls() {
    var box = el("rotPollList"); if (!box) return;
    var html = POLLS.map(function (p) {
      var voted = state.votes[p.id];
      var body;
      if (voted) {
        var total = p.options.reduce(function (s, o) { return s + o.votes + (o.id === voted ? 1 : 0); }, 0);
        body = '<div class="rot-gap-12">' + p.options.map(function (o) {
          var v = o.votes + (o.id === voted ? 1 : 0);
          var pct = total ? Math.round(v / total * 100) : 0;
          return '<div><div class="row between" style="gap:10px;font-size:13px;margin-bottom:4px">' +
            '<span>' + esc(o.label) + (o.id === voted ? ' <span class="rot-tag blue" style="height:18px">Your vote</span>' : '') + '</span>' +
            '<b style="font-variant-numeric:tabular-nums">' + pct + '%</b></div>' +
            '<div class="rot-bar blue"><i style="width:' + pct + '%"></i></div></div>';
        }).join("") + '</div>';
      } else {
        body = '<div class="rot-gap-12">' + p.options.map(function (o) {
          return '<button class="btn btn-line" style="justify-content:flex-start;text-align:left;height:auto;padding:11px 14px" data-vote="' + p.id + '|' + o.id + '">' + esc(o.label) + '</button>';
        }).join("") + '</div>';
      }
      return '<div class="rot-card" style="box-shadow:none"><div class="rot-card-pad">' +
        '<div class="row between" style="gap:10px;margin-bottom:6px"><div style="font-weight:700">' + esc(p.title) + '</div>' +
        '<span class="rot-tag ' + (voted ? "green" : "gold") + '">' + (voted ? "Voted" : "Open") + '</span></div>' +
        '<div class="rot-mini" style="margin-bottom:10px">Closes ' + esc(p.closes) + ' · one member, one vote</div>' + body + '</div></div>';
    }).join("");
    box.innerHTML = html;
    updatePollBadge();
    ZS.hydrateIcons && ZS.hydrateIcons(box);
  }
  function vote(id, opt) {
    if (state.votes[id]) return;
    state.votes[id] = opt; save();
    renderPolls(); renderDashboard();
    toast("Vote recorded", "Thank you — your choice is saved (demo).", "success");
  }
  function updatePollBadge() {
    var open = POLLS.filter(function (p) { return !state.votes[p.id]; }).length;
    $$("[data-poll-badge]").forEach(function (b) {
      if (open > 0) { b.hidden = false; b.textContent = open; }
      else { b.hidden = true; }
    });
  }

  /* ---------- attendance ---------- */
  function renderAttendanceView() {
    var a = attendance();
    setText(el("rotAttHeadline"), a.pctWith + "% with makeups");
    setText(el("rotAttAttended"), a.present);
    setText(el("rotAttEligible"), a.eligible);
    setText(el("rotAttMakeups"), a.makeup);
    var tb = el("rotAttTable");
    if (tb) {
      tb.innerHTML = a.list.map(function (m) {
        return '<tr><td>' + esc(shortDate(m.date)) + '</td><td>' + esc(m.title) + '</td><td>' + esc(m.type) +
          '</td><td><span class="rot-tag ' + (STATE_TAG[m.state] || "gray") + '">' + (STATE_LABEL[m.state] || m.state) + '</span></td></tr>';
      }).join("");
    }
  }

  /* ---------- makeups ---------- */
  function renderMakeups() {
    var box = el("rotMakeupList"); if (!box) return;
    if (!state.makeups.length) { box.innerHTML = '<p class="rot-mini">No makeups recorded yet.</p>'; return; }
    box.innerHTML = state.makeups.map(function (m) {
      return '<div class="row between" style="gap:10px;padding:10px 0;border-bottom:1px solid #eef1f6">' +
        '<div><div style="font-weight:600;font-size:13px">' + esc(m.type) + ' · ' + esc(m.club) + '</div>' +
        '<div class="rot-mini">' + esc(m.when || shortDate(m.date)) + (m.notes ? " · " + esc(m.notes) : "") + '</div></div>' +
        '<span class="rot-tag green">Recorded</span></div>';
    }).join("");
  }
  function addMakeup() {
    var type = el("makeupType").value, club = el("makeupClub").value.trim(),
      date = el("makeupDate").value, notes = el("makeupNotes").value.trim();
    if (!club) { toast("Add a venue", "Where did you attend?", "warn"); return; }
    state.makeups.unshift({ type: type, club: club, date: date, notes: notes, when: shortDate(date) });
    state.makeupCount = (state.makeupCount || 0) + 1; save();
    renderMakeups(); renderDashboard(); renderAttendanceView(); renderPointsView();
    el("makeupNotes").value = "";
    toast("Makeup recorded", type + " · " + club, "success");
  }

  /* ---------- dues & payments ---------- */
  var PUSH = { "M-Pesa": "safaricom", "Airtel": "airtel" };
  var ALT = { "Card": "card", "Bank": "bank" };
  function purposeMeta(v) {
    var map = {
      dues: { label: "Dues — 1st half", amount: 13000 },
      saa: { label: "SAA — fellowship", amount: 100 },
      foundation: { label: "Foundation / Happy giving", amount: 5000 }
    };
    return map[v] || map.dues;
  }
  function amountValue() {
    return parseInt(String(el("payAmount").value).replace(/[^\d]/g, ""), 10) || 0;
  }
  function syncAmount() {
    var a = amountValue();
    setText(el("payTotal"), money(a));
    setText(el("payBtnAmt"), money(a));
  }
  function setPurpose(v) {
    var m = purposeMeta(v);
    el("payPurpose").value = v;
    el("payAmount").value = num(m.amount);
    syncAmount();
  }
  function methodValue() { var m = $(".rot-main .method.on"); return m ? m.getAttribute("data-method") : "M-Pesa"; }

  function pay() {
    var purpose = el("payPurpose").value;
    var meta = purposeMeta(purpose);
    var amt = amountValue();
    if (amt < 20) { toast("Enter an amount", "A payment needs at least KES 20.", "warn"); el("payAmount").focus(); return; }
    var method = methodValue();
    var name = el("payName").value.trim() || "Member";
    var rawPhone = el("payPhone").value.trim();
    var btn = el("rotPayBtn");
    btn.classList.add("loading"); btn.disabled = true;

    function finish(res) {
      btn.classList.remove("loading"); btn.disabled = false;
      var pm = ZS.payMeta ? ZS.payMeta(res) : {};
      completePayment({
        purpose: purpose, label: meta.label, amt: amt, method: method,
        provider: pm.provider || method, receipt: pm.receipt || "", reference: ref(),
        when: nowLabel(), date: fullDate()
      });
    }

    var provider = PUSH[method];
    if (provider && ZS.stkPush) {
      ZS.stkPush({ provider: provider, phone: rawPhone, amount: amt, accountRef: "RCL-" + purpose.toUpperCase(), description: meta.label }).then(function (res) {
        if (!res || !res.ok) {
          btn.classList.remove("loading"); btn.disabled = false;
          if (res && res.cancelled) toast("Payment cancelled", "The STK push was closed before approval — nothing was charged.", "warn");
          else toast("Payment not completed", (res && res.resultDesc) || "The STK request did not complete.", "error");
          return;
        }
        finish(res);
      });
      return;
    }
    var alt = ALT[method];
    if (alt && ZS.altPay) {
      ZS.altPay({ method: alt, amount: amt, description: meta.label, accountRef: "RCL-" + purpose.toUpperCase(), merchant: CLUB.name, name: name, phone: rawPhone }).then(function (res) {
        if (!res || !res.ok) {
          btn.classList.remove("loading"); btn.disabled = false;
          if (res && res.cancelled) toast("Payment cancelled", "The checkout was closed before you paid — nothing was charged.", "warn");
          else toast("Payment not completed", (res && res.reason) || "The payment did not complete.", "error");
          return;
        }
        finish(res);
      });
      return;
    }
    setTimeout(function () { finish(null); }, 650);
  }

  var lastPayment = null;
  function completePayment(p) {
    lastPayment = p;
    state.payments.unshift(p);
    if (p.purpose === "dues") state.duesPaid = true;
    else if (p.purpose === "saa") state.saaPaid = Math.min(200, (state.saaPaid || 0) + p.amt);
    else if (p.purpose === "foundation") state.foundationPaid = (state.foundationPaid || 0) + p.amt;
    save();
    renderReceipt(p);
    renderPayments();
    renderDashboard();
    toast("Payment received", money(p.amt) + " · " + p.label, "success");
    var rc = el("rotPayReceipt"); if (rc) rc.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function renderReceipt(p) {
    el("rotPayForm").hidden = true;
    var box = el("rotPayReceipt"); box.hidden = false;
    setText(el("rcAmt"), num(p.amt));
    var rows = [
      ["Purpose", p.label],
      ["Method", p.method + (p.receipt ? " · " + p.receipt : "")],
      ["Reference", p.reference],
      ["Date", p.date],
      ["Status", "Paid"]
    ];
    el("rcRows").innerHTML = rows.map(function (r) {
      return '<div class="r-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
    }).join("");
  }
  function resetPayForm() {
    el("rotPayReceipt").hidden = true;
    el("rotPayForm").hidden = false;
    setPurpose("dues");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderPayments() {
    var box = el("rotPayRecent"); if (!box) return;
    box.innerHTML = state.payments.slice(0, 5).map(function (p) {
      return '<div class="row between" style="gap:10px;padding:9px 0;border-bottom:1px solid #eef1f6">' +
        '<div><div style="font-weight:600;font-size:13px">' + esc(p.label) + '</div>' +
        '<div class="rot-mini">' + esc(p.method) + (p.receipt ? " · " + esc(p.receipt) : "") + ' · ' + esc(p.when) + '</div></div>' +
        '<b style="font-variant-numeric:tabular-nums">' + money(p.amt) + '</b></div>';
    }).join("");
  }
  function downloadReceipt() {
    if (!lastPayment) return;
    var p = lastPayment;
    var txt = "Rotary Club of Nairobi-Lang'ata — payment receipt (demo)\n" +
      "------------------------------------------------------------\n" +
      "Purpose:   " + p.label + "\n" +
      "Amount:    " + money(p.amt) + "\n" +
      "Method:    " + p.method + (p.receipt ? " (" + p.receipt + ")" : "") + "\n" +
      "Reference: " + p.reference + "\n" +
      "Date:      " + p.date + "\n" +
      "Status:    Paid (simulated)\n\n" +
      "This is a Bora demonstration receipt. No money moved.\n";
    if (ZS.downloadFile) ZS.downloadFile(p.reference + ".txt", txt, "text/plain;charset=utf-8");
  }

  /* ---------- points ---------- */
  var EARN = [
    ["Fellowship attendance", "5 points each — check in at a meeting"],
    ["Makeup", "5 points when it covers a missed meeting"],
    ["Speaking at a meeting", "10 points"],
    ["Foundation / Happy giving", "5 points per US$100 given"],
    ["Sponsor an inductee", "20 points per inductee"],
    ["Family social", "5 points per social attended"]
  ];
  function renderPointsView() {
    var pts = points();
    el("rotPointsBig").innerHTML = pts.total + ' <small>/ ' + pts.target + ' target</small>';
    setText(el("rotPointsTag"), pts.pct + "% of target");
    var bar = el("rotPointsBar"); if (bar) bar.style.width = pts.pct + "%";
    var tb = el("rotPointsTable");
    if (tb) tb.innerHTML = pts.lines.map(function (l) {
      return '<tr><td>' + esc(l.name) + '</td><td class="num">' + l.units + '</td><td class="num"><b>' + l.points + '</b></td></tr>';
    }).join("");
    var earn = el("rotEarn");
    if (earn) earn.innerHTML = EARN.map(function (e) {
      return '<li><span class="ln-name"><b style="color:#1f2a37">' + esc(e[0]) + '</b><br><em>' + esc(e[1]) + '</em></span></li>';
    }).join("");
  }

  /* ---------- crew ---------- */
  function renderCrew() {
    setText(el("rotCrewName"), MEMBER.crew);
    setText(el("rotCrewCaptain"), MEMBER.captain);
    var my = null;
    CREWS.forEach(function (c, i) { if (c.us) my = { rank: i + 1, total: CREWS.length, c: c }; });
    if (my) {
      var ord = ["1st", "2nd", "3rd", "4th", "5th"][my.rank - 1] || (my.rank + "th");
      setText(el("rotCrewRank"), ord + " of " + my.total + " crews");
      setText(el("rotCrewPoints"), num(my.c.points));
    }
    var tb = el("rotCrewRows");
    if (tb) tb.innerHTML = CREW_MEMBERS.slice().sort(function (a, b) { return b.points - a.points; }).map(function (m) {
      return '<tr><td><div class="rot-person"><span class="av">' + esc(initials(m.name)) + '</span><div>' +
        '<div class="pn">' + esc(m.name) + (m.me ? ' <span class="rot-tag blue" style="height:18px">You</span>' : '') + '</div>' +
        '<div class="ps">' + esc(m.role) + '</div></div></div></td><td>' + esc(m.role.replace(" · Crew lead", "")) +
        '</td><td class="num">' + m.points + '</td><td class="num">' + m.att + '%</td></tr>';
    }).join("");
  }
  function initials(name) {
    return String(name).split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join("");
  }

  /* ---------- committee ---------- */
  function renderCommittee() {
    setText(el("rotCommitteeName"), MEMBER.committee);
    setText(el("rotCommitteeDirector"), MEMBER.director);
    var feed = el("rotCommitteeActivity");
    if (feed) feed.innerHTML = COMMITTEE_ACTIVITY.map(function (a) {
      return '<li><span class="f-ic"><span data-icon="check-circle" data-size="15"></span></span>' +
        '<div class="f-main"><div class="f-t"><b>' + esc(a[0]) + '</b></div><div class="f-s">' + esc(a[1]) + ' · ' + esc(a[2]) + '</div></div></li>';
    }).join("");
    ZS.hydrateIcons && ZS.hydrateIcons(feed);
  }

  /* ---------- officials ---------- */
  function renderOfficials() {
    var tb = el("rotOfficials");
    if (tb) tb.innerHTML = OFFICIALS.map(function (o) {
      return '<tr><td><span class="rot-tag blue">' + esc(o[0]) + '</span></td><td>' + esc(o[1]) + '</td><td class="rot-mini">' + esc(o[2]) + '</td></tr>';
    }).join("");
  }

  /* ---------- admin overview ---------- */
  function renderAdmin() {
    var kpis = [
      { label: "Total members", val: "38", foot: "+2 new this month", footCls: "good", ic: "users" },
      { label: "Active members", val: "36", foot: "95% active", footCls: "good", ic: "user" },
      { label: "Dues collected", val: "486K", foot: "KES, 1st half", footCls: "", ic: "coins" },
      { label: "Dues outstanding", val: "41K", foot: "9 members pending", footCls: "warn", ic: "alert" },
      { label: "Meetings this month", val: "4", foot: "2 attended by quorum", footCls: "", ic: "calendar" }
    ];
    var box = el("rotAdminKpis");
    if (box) box.innerHTML = kpis.map(function (k) {
      return '<div class="rot-kpi"><span class="k-ic"><span data-icon="' + k.ic + '" data-size="16"></span></span>' +
        '<div class="k-label">' + esc(k.label) + '</div><div class="k-val">' + esc(k.val) + '</div>' +
        '<div class="k-foot ' + k.footCls + '">' + esc(k.foot) + '</div></div>';
    }).join("");

    var act = el("rotAdminActivity");
    if (act) act.innerHTML = [
      ["user", "New member inducted", "Susan Nyambura joined the Meru Crew", "2 hours ago"],
      ["wallet", "Dues payment matched", "Grace Wanjiku · KES 13,000 · M-Pesa", "3 hours ago"],
      ["check-circle", "Meeting checked in", "24 members checked in on 19 Nov", "Yesterday"],
      ["gift", "Foundation giving", "Peter Otieno · KES 5,000", "Yesterday"]
    ].map(function (a) {
      return '<li><span class="f-ic"><span data-icon="' + a[0] + '" data-size="15"></span></span>' +
        '<div class="f-main"><div class="f-t"><b>' + esc(a[1]) + '</b></div><div class="f-s">' + esc(a[2]) + ' · ' + esc(a[3]) + '</div></div></li>';
    }).join("");

    var up = el("rotAdminUpcoming");
    if (up) up.innerHTML = [
      ["Weekly fellowship", "Thu 26 Nov · 7:00 PM · Royal Nairobi Golf Club"],
      ["Club assembly", "Thu 3 Dec · 7:00 PM · Royal Nairobi Golf Club"],
      ["Christmas party", "Thu 10 Dec · 6:30 PM · Members & families"],
      ["Board meeting", "Tue 15 Dec · 5:30 PM · Club office"]
    ].map(function (a) {
      return '<li><span class="f-ic"><span data-icon="calendar" data-size="15"></span></span>' +
        '<div class="f-main"><div class="f-t"><b>' + esc(a[0]) + '</b></div><div class="f-s">' + esc(a[1]) + '</div></div></li>';
    }).join("");

    var tasks = el("rotAdminTasks");
    if (tasks) tasks.innerHTML = [
      ["Confirm makeups awaiting approval", 7, "high"],
      ["Reconcile Stanbic dues statement", 1, "high"],
      ["Inductee applications to review", 3, "medium"],
      ["Birthday messages to send", 4, "low"]
    ].map(function (t) {
      var cls = t[2] === "high" ? "red" : t[2] === "medium" ? "gold" : "gray";
      return '<tr><td>' + esc(t[0]) + '</td><td class="num">' + t[1] + '</td><td><span class="rot-tag ' + cls + '">' + t[2] + '</span></td></tr>';
    }).join("");

    ZS.hydrateIcons && ZS.hydrateIcons();
  }

  /* ---------- members ---------- */
  function renderMembers() {
    var kp = el("rotMembersKpis");
    if (kp) kp.innerHTML = [
      { label: "Active", val: "36", foot: "of 38 members", ic: "users" },
      { label: "New this month", val: "2", foot: "inducted", ic: "user" },
      { label: "Average points", val: "142", foot: "target 144", ic: "target" }
    ].map(function (k) {
      return '<div class="rot-kpi"><span class="k-ic"><span data-icon="' + k.ic + '" data-size="16"></span></span>' +
        '<div class="k-label">' + esc(k.label) + '</div><div class="k-val">' + esc(k.val) + '</div>' +
        '<div class="k-foot">' + esc(k.foot) + '</div></div>';
    }).join("");
    setText(el("rotMembersCount"), "38 active");
    var tb = el("rotMembersTable");
    if (tb) tb.innerHTML = MEMBERS.map(function (m) {
      var cls = m[3] === "Active" ? "green" : m[3] === "New" ? "gold" : "gray";
      return '<tr><td><div class="rot-person"><span class="av">' + esc(initials(m[0])) + '</span><div class="pn">' + esc(m[0]) + '</div></div></td>' +
        '<td>' + esc(m[1]) + '</td><td>' + esc(m[2]) + '</td><td><span class="rot-tag ' + cls + '">' + esc(m[3]) + '</span></td>' +
        '<td class="num">' + m[4] + '</td></tr>';
    }).join("");
    ZS.hydrateIcons && ZS.hydrateIcons(kp);
  }

  /* ---------- treasury ---------- */
  function renderTreasury() {
    var kp = el("rotTreasuryKpis");
    if (kp) kp.innerHTML = [
      { label: "Dues collected", val: "KES 486,000", foot: "1st half", ic: "coins" },
      { label: "Outstanding dues", val: "KES 41,000", foot: "9 members", ic: "alert" },
      { label: "SAA this month", val: "KES 2,400", foot: "24 fellowships", ic: "wallet" },
      { label: "Foundation giving", val: "KES 96,000", foot: "this Rotary year", ic: "gift" }
    ].map(function (k) {
      return '<div class="rot-kpi"><span class="k-ic"><span data-icon="' + k.ic + '" data-size="16"></span></span>' +
        '<div class="k-label">' + esc(k.label) + '</div><div class="k-val" style="font-size:18px">' + esc(k.val) + '</div>' +
        '<div class="k-foot">' + esc(k.foot) + '</div></div>';
    }).join("");
    var tb = el("rotTreasuryTable");
    if (tb) tb.innerHTML = TREASURY_ROWS.map(function (r) {
      return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) +
        '</td><td class="num"><b>' + money(r[4]) + '</b></td></tr>';
    }).join("");
    ZS.hydrateIcons && ZS.hydrateIcons(kp);
  }

  /* ---------- leadership ---------- */
  function renderLead() {
    setText(el("rotLeadCrewName"), MEMBER.crew);
    setText(el("rotLeadCommitteeName"), MEMBER.committee);
    var box = el("rotLeadCrewRows");
    if (box) box.innerHTML = CREW_MEMBERS.slice().sort(function (a, b) { return b.att - a.att; }).map(function (m) {
      return '<div class="rot-crow"><span class="rot-rank">' + initials(m.name).slice(0, 1) + '</span>' +
        '<div style="min-width:120px"><div class="c-name">' + esc(m.name) + '</div><div class="c-sub">' + esc(m.role) + '</div></div>' +
        '<div class="c-bar"><div class="rot-bar"><i style="width:' + m.att + '%"></i></div></div>' +
        '<div class="c-val">' + m.att + '%</div></div>';
    }).join("");
    var feed = el("rotLeadCommitteeList");
    if (feed) feed.innerHTML = COMMITTEE_ACTIVITY.map(function (a) {
      return '<li><span class="f-ic"><span data-icon="check-circle" data-size="15"></span></span>' +
        '<div class="f-main"><div class="f-t"><b>' + esc(a[0]) + '</b> — ' + esc(a[1]) + '</div><div class="f-s">' + esc(a[2]) + '</div></div></li>';
    }).join("");
    ZS.hydrateIcons && ZS.hydrateIcons();
  }

  /* ---------- year switch ---------- */
  function setYear(y) {
    var label = y === "2025" ? "2025–26" : "2026–27";
    setText(el("rotPtsPeriod"), label);
    setText(el("rotAttPeriod"), label);
    var p = el("rotDashPeriod");
    if (p) p.textContent = label + " · " + MEMBER.crew + " · Service Above Self";
    toast("Viewing " + label, y === "2025" ? "Previous Rotary year summary (demo)." : "Current Rotary year.", "info");
  }

  /* ---------- wiring ---------- */
  function init() {
    renderDashboard();
    renderCheckin();
    buildCheckinQr();
    renderPolls();
    renderAttendanceView();
    renderMakeups();
    renderPayments();
    renderPointsView();
    renderCrew();
    renderCommittee();
    renderOfficials();
    renderAdmin();
    renderMembers();
    renderTreasury();
    renderLead();
    setPurpose("dues");
    updatePollBadge();

    // view switching (any element with data-view)
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-view]");
      if (t) { showView(t.getAttribute("data-view"), t.getAttribute("data-title")); }
      var v = e.target.closest("[data-vote]");
      if (v) { var parts = v.getAttribute("data-vote").split("|"); vote(parts[0], parts[1]); }
      var m = e.target.closest(".rot-main .method");
      if (m) { $$(".rot-main .method").forEach(function (x) { x.classList.remove("on"); }); m.classList.add("on"); }
    });

    if (el("rotBurger")) el("rotBurger").addEventListener("click", openDrawer);
    if (el("rotScrim")) el("rotScrim").addEventListener("click", closeDrawer);
    if (el("rotSignout")) el("rotSignout").addEventListener("click", function () { toast("Demo only", "Sign-out is disabled in this preview.", "info"); });

    if (el("rotCheckinBtn")) el("rotCheckinBtn").addEventListener("click", doCheckIn);
    if (el("rotCheckinAction")) el("rotCheckinAction").addEventListener("click", doCheckIn);
    if (el("rotSaaPay")) el("rotSaaPay").addEventListener("click", function () { showView("dues", "Dues & payments"); setPurpose("saa"); });
    if (el("rotGivingBtn")) el("rotGivingBtn").addEventListener("click", function () { showView("dues", "Dues & payments"); setPurpose("foundation"); });

    if (el("makeupAdd")) el("makeupAdd").addEventListener("click", addMakeup);

    if (el("payPurpose")) el("payPurpose").addEventListener("change", function () { setPurpose(this.value); });
    if (el("payAmount")) el("payAmount").addEventListener("input", syncAmount);
    if (el("payAmount")) el("payAmount").addEventListener("blur", function () { this.value = num(amountValue()); syncAmount(); });
    if (el("rotPayBtn")) el("rotPayBtn").addEventListener("click", pay);
    if (el("rcAgain")) el("rcAgain").addEventListener("click", resetPayForm);
    if (el("rcDownload")) el("rcDownload").addEventListener("click", downloadReceipt);

    if (el("rotYear")) el("rotYear").addEventListener("change", function () { setYear(this.value); });

    // tidy the address bar if a ?view= was used (e.g. from the suite)
    try {
      var q = new URLSearchParams(window.location.search);
      var want = q.get("view");
      if (want && NAV_TITLES[want]) showView(want);
    } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
