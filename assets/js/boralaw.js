/* Bora — BoraLaw: Kenyan legal marketplace (demo). */
(function () {
  "use strict";

  const {
    $, $$, money, num, esc, initials, icon, toast,
    openOverlay, closeOverlay, celebrate, store
  } = ZS;

  /* ---------------- catalogue ---------------- */

  const SPECIALITIES = [
    { id: "family", name: "Family Law", icon: "heart", from: 2500, blurb: "Divorce, custody, maintenance and matrimonial property." },
    { id: "criminal", name: "Criminal Defence", icon: "shield", from: 3000, blurb: "Arrest, bail, trial defence, appeals and revisions." },
    { id: "conveyancing", name: "Conveyancing & Real Estate", icon: "home", from: 4000, blurb: "Title searches, transfers, leases, charges and easements." },
    { id: "corporate", name: "Corporate & Commercial", icon: "briefcase", from: 5000, blurb: "Company formation, contracts, M&A and governance." },
    { id: "employment", name: "Employment & Labour", icon: "users", from: 2500, blurb: "Contracts, dismissal, redundancy and CBA disputes." },
    { id: "litigation", name: "Civil Litigation", icon: "stamp", from: 3500, blurb: "Pleadings, hearings, execution and appeals." },
    { id: "land", name: "Land & Environment", icon: "map-pin", from: 3500, blurb: "Boundaries, adverse possession, EIA and planning." },
    { id: "succession", name: "Succession & Probate", icon: "file", from: 3000, blurb: "Wills, grants, estate administration and disputes." },
    { id: "ip", name: "Intellectual Property", icon: "sparkles", from: 4500, blurb: "Trademarks, copyright, patents and licensing." },
    { id: "tax", name: "Tax Law", icon: "percent", from: 5000, blurb: "KRA assessments, objections, appeals and planning." },
    { id: "immigration", name: "Immigration & Citizenship", icon: "globe", from: 3000, blurb: "Work permits, residency, passports and citizenship." },
    { id: "banking", name: "Banking & Finance", icon: "bank", from: 5500, blurb: "Facilities, securities, fintech and lending." },
    { id: "insurance", name: "Insurance & Personal Injury", icon: "activity", from: 3000, blurb: "Claims, liability and accident compensation." },
    { id: "constitutional", name: "Constitutional & Human Rights", icon: "book", from: 3500, blurb: "Petitions, judicial review and rights claims." },
    { id: "adr", name: "Arbitration & Mediation", icon: "split", from: 4000, blurb: "Commercial arbitration, mediation and negotiation." },
    { id: "energy", name: "Energy, Oil & Gas", icon: "sun", from: 6000, blurb: "Licensing, PPAs, mining and petroleum agreements." },
    { id: "ict", name: "ICT & Data Protection", icon: "cpu", from: 4500, blurb: "Privacy, ODPC compliance, SaaS and cyber incidents." },
    { id: "competition", name: "Competition & Consumer", icon: "target", from: 5000, blurb: "Mergers, abuse of dominance and consumer claims." },
    { id: "insolvency", name: "Insolvency & Restructuring", icon: "refresh", from: 4500, blurb: "Liquidation, administration, receivership and workouts." },
    { id: "maritime", name: "Maritime & Shipping", icon: "box", from: 5500, blurb: "Charterparties, cargo claims and admiralty." },
    { id: "sports", name: "Sports, Media & Entertainment", icon: "play", from: 3000, blurb: "Athlete contracts, image rights and defamation." },
    { id: "health", name: "Health & Medical Law", icon: "heart", from: 3500, blurb: "Medical negligence, regulation and health facilities." },
    { id: "education", name: "Education Law", icon: "graduation", from: 2500, blurb: "School governance, discipline, bursaries and boards." },
    { id: "notary", name: "Notary & Authentication", icon: "copy", from: 1500, blurb: "Document authentication, affidavits and notarial acts." }
  ];

  const SEED_LAWYERS = [
    {
      id: "w1", name: "Adv. Wanjiru Kamau", firm: "Kamau & Njoroge Advocates", position: "Partner",
      spec: ["family", "succession", "adr"], city: "Nairobi", exp: 14, rating: 4.9, reviews: 128,
      consult: 3500, rep: 25000, docs: 8000, methods: ["mpesa", "card", "bank"],
      reg: "KSL/ADV/••••/2011", verified: true, langs: "English, Kiswahili",
      bio: "Family and succession practitioner who appears in the High Court and in mediation. Known for settlement-first advice on matrimonial property and estates."
    },
    {
      id: "w2", name: "Brian Ochieng", firm: "Ochieng Legal LLP", position: "Senior Associate",
      spec: ["criminal", "litigation", "constitutional"], city: "Nairobi", exp: 9, rating: 4.7, reviews: 96,
      consult: 3000, rep: 20000, docs: 6000, methods: ["mpesa", "airtel", "card"],
      reg: "KSL/ADV/••••/2016", verified: true, langs: "English, Kiswahili, Dholuo",
      bio: "Criminal defence and public law litigator handling bail, trial advocacy and constitutional petitions, including police conduct and fair-trial claims."
    },
    {
      id: "w3", name: "Fatuma Ali", firm: "Ali & Wanjala Advocates", position: "Partner",
      spec: ["conveyancing", "land", "succession", "notary"], city: "Mombasa", exp: 16, rating: 4.8, reviews: 141,
      consult: 4000, rep: 30000, docs: 12000, methods: ["mpesa", "bank", "card"],
      reg: "KSL/ADV/••••/2009", verified: true, langs: "English, Kiswahili, Somali",
      bio: "Property and succession partner focused on coastal land, title rectification and family estates. Also commissioned as a notary public for document authentication."
    },
    {
      id: "w4", name: "Peter Mwangi", firm: "Mwangi Corporate Law", position: "Managing Partner",
      spec: ["corporate", "banking", "tax", "competition"], city: "Nairobi", exp: 18, rating: 4.9, reviews: 203,
      consult: 6000, rep: 45000, docs: 15000, methods: ["mpesa", "bank", "card", "crypto"],
      reg: "KSL/ADV/••••/2007", verified: true, langs: "English, Kiswahili",
      bio: "Corporate and finance counsel for SMEs and lenders: shareholder agreements, secured facilities, tax structuring and competition filings before the CAK."
    },
    {
      id: "w5", name: "Grace Njeri", firm: "Njeri IP Chambers", position: "Founder",
      spec: ["ip", "ict", "sports"], city: "Nairobi", exp: 11, rating: 4.8, reviews: 87,
      consult: 4500, rep: 30000, docs: 10000, methods: ["mpesa", "card", "crypto"],
      reg: "KSL/ADV/••••/2014", verified: true, langs: "English, Kiswahili",
      bio: "Brand, technology and media lawyer registering trademarks, drafting SaaS and content licences, and advising on data-protection compliance."
    },
    {
      id: "w6", name: "Daniel Kiprop", firm: "Kiprop & Associates", position: "Partner",
      spec: ["employment", "litigation", "adr"], city: "Eldoret", exp: 12, rating: 4.6, reviews: 74,
      consult: 2500, rep: 18000, docs: 5000, methods: ["mpesa", "airtel"],
      reg: "KSL/ADV/••••/2013", verified: true, langs: "English, Kiswahili, Kalenjin",
      bio: "Labour and civil litigation partner advising employers and employees on disciplinary process, redundancy, unfair dismissal and negotiated settlements."
    },
    {
      id: "w7", name: "Achieng Odhiambo", firm: "Odhiambo Tax Advocates", position: "Tax Partner",
      spec: ["tax", "insolvency", "corporate"], city: "Nairobi", exp: 13, rating: 4.7, reviews: 63,
      consult: 5500, rep: 40000, docs: 14000, methods: ["mpesa", "bank", "card"],
      reg: "KSL/ADV/••••/2012", verified: true, langs: "English, Kiswahili, Dholuo",
      bio: "Tax disputes and restructuring specialist: KRA audits, objections and appeals, voluntary disclosure and insolvency workouts for distressed companies."
    },
    {
      id: "w8", name: "Halima Noor", firm: "Noor Immigration Law", position: "Principal",
      spec: ["immigration", "constitutional", "adr"], city: "Nairobi", exp: 8, rating: 4.5, reviews: 52,
      consult: 3000, rep: 22000, docs: 7000, methods: ["mpesa", "card"],
      reg: "KSL/ADV/••••/2017", verified: true, langs: "English, Kiswahili, Somali",
      bio: "Immigration and refugee law practitioner handling work permits, dependant passes, residency and citizenship matters, plus judicial review of refusals."
    },
    {
      id: "w9", name: "Joseph Mutua", firm: "Mutua & Kilonzo Advocates", position: "Partner",
      spec: ["insurance", "litigation", "health"], city: "Nakuru", exp: 15, rating: 4.6, reviews: 89,
      consult: 3000, rep: 24000, docs: 6500, methods: ["mpesa", "airtel", "card"],
      reg: "KSL/ADV/••••/2010", verified: true, langs: "English, Kiswahili, Kikuyu",
      bio: "Personal injury and insurance litigation partner acting on road-accident claims, medical negligence and policy disputes, with a strong mediation record."
    },
    {
      id: "w10", name: "Sarah Wambui", firm: "Wambui Green Law", position: "Founder",
      spec: ["land", "energy"], city: "Nanyuki", exp: 10, rating: 4.7, reviews: 58,
      consult: 4000, rep: 28000, docs: 9000, methods: ["mpesa", "bank"],
      reg: "KSL/ADV/••••/2015", verified: true, langs: "English, Kiswahili",
      bio: "Land, environment and energy lawyer advising farmers, conservancies and renewable projects on leases, wayleaves, EIA conditions and community agreements."
    },
    {
      id: "w11", name: "Kevin Omondi", firm: "Omondi Maritime Chambers", position: "Partner",
      spec: ["maritime", "banking", "adr"], city: "Mombasa", exp: 17, rating: 4.8, reviews: 77,
      consult: 6000, rep: 42000, docs: 13000, methods: ["mpesa", "bank", "crypto"],
      reg: "KSL/ADV/••••/2008", verified: true, langs: "English, Kiswahili, Dholuo",
      bio: "Shipping and trade finance counsel: charterparty and cargo disputes, ship arrests, marine insurance and arbitration seated in Nairobi and London."
    },
    {
      id: "w12", name: "Lydia Chebet", firm: "Chebet Family Chambers", position: "Principal",
      spec: ["family", "education", "succession"], city: "Kisumu", exp: 7, rating: 4.4, reviews: 41,
      consult: 2000, rep: 15000, docs: 4500, methods: ["mpesa", "airtel"],
      reg: "KSL/ADV/••••/2018", verified: false, langs: "English, Kiswahili, Kalenjin",
      bio: "Family and education law practitioner handling custody, maintenance, school disciplinary hearings and small estates, with fixed fees for document work."
    }
  ];

  const BOOK_TYPES = {
    video: { label: "30-min video consultation", price: l => l.consult },
    office: { label: "45-min office consultation", price: l => l.consult + 1000 },
    docs: { label: "Document drafted", price: l => l.docs },
    rep: { label: "Representation deposit", price: l => l.rep }
  };

  const METHOD_LABEL = { mpesa: "M-Pesa", airtel: "Airtel Money", card: "Card", bank: "Bank", crypto: "Crypto" };
  const METHOD_ICON = { mpesa: "smartphone", airtel: "phone", card: "credit-card", bank: "bank", crypto: "coins" };
  const PAYABLE = ["mpesa", "card", "bank", "crypto"];
  const PLATFORM_FEE = 0.2;

  function splitFee(amount) {
    const fee = Math.round(amount * PLATFORM_FEE);
    return { gross: amount, fee: fee, net: amount - fee };
  }

  /* ---------------- state ---------------- */

  const db = store("boralaw", { lawyers: [], clients: [], subscriptions: [], bookings: [] });
  const state = normalize(db.read());
  const filters = { q: "", spec: "all", sort: "recommended", price: "any" };
  let booking = null;

  function normalize(v) {
    const out = v && typeof v === "object" ? v : {};
    ["lawyers", "clients", "subscriptions", "bookings"].forEach(k => {
      if (!Array.isArray(out[k])) out[k] = [];
    });
    return out;
  }

  function persist() { db.write(state); }
  function allLawyers() { return SEED_LAWYERS.concat(state.lawyers); }
  function findLawyer(id) { return allLawyers().filter(l => l.id === id)[0] || null; }
  function specName(id) { const s = SPECIALITIES.filter(x => x.id === id)[0]; return s ? s.name : id; }
  function specIcon(id) { const s = SPECIALITIES.filter(x => x.id === id)[0]; return s ? s.icon : "file"; }

  function dateFmt(d) {
    d = d instanceof Date ? d : new Date(d);
    return d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
  }
  function monthAhead(d) {
    const x = new Date(d);
    x.setMonth(x.getMonth() + 1);
    return x;
  }
  function digits(v) { return String(v || "").replace(/\D/g, ""); }
  function maskCard(v) {
    const d = digits(v);
    return d.length >= 12 ? "•••• " + d.slice(-4) : "";
  }
  function validPhone(v) {
    const d = digits(v);
    return /^(254(7|1)\d{8}|0(7|1)\d{8}|(7|1)\d{8})$/.test(d);
  }
  function providerForPhone(v) {
    const d = digits(v).replace(/^254/, "0");
    return /^0(73|78)/.test(d) ? "airtel" : "safaricom";
  }
  function cityFrom(addr) {
    const parts = String(addr || "").split(",").map(s => s.trim()).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : "Kenya";
  }
  function uid(prefix) { return prefix + Date.now().toString(36) + Math.floor(Math.random() * 90 + 10); }

  function rankBadge(l) {
    if (l.reviews < 5) return '<span class="badge badge-sand">New profile</span>';
    if (l.rating >= 4.8 && l.reviews >= 75) return '<span class="badge badge-em">Top rated</span>';
    if (l.verified) return '<span class="badge badge-sky">Verified</span>';
    return '<span class="badge badge-mute">Listed</span>';
  }

  function stars(n) {
    const full = Math.max(0, Math.min(5, Math.round(n)));
    return "★".repeat(full) + "☆".repeat(5 - full);
  }

  function payIcons(methods) {
    return methods.slice(0, 4).map(m => '<span title="' + esc(METHOD_LABEL[m] || m) + '">' + icon(METHOD_ICON[m] || "wallet", 12) + "</span>").join("");
  }

  /* ---------------- speciality products ---------------- */

  function renderSpecialities() {
    const lawyers = allLawyers();
    $("#specGrid").innerHTML = SPECIALITIES.map(s => {
      const list = lawyers.filter(l => l.spec.indexOf(s.id) !== -1);
      const from = list.length ? Math.min.apply(null, list.map(l => l.consult)) : s.from;
      const meta = list.length
        ? list.length + (list.length === 1 ? " advocate" : " advocates") + " · from <b>" + money(from) + "</b>"
        : "Be the first · <b>" + money(from) + "</b>";
      return '<button class="spec-card" type="button" data-spec="' + s.id + '">' +
        '<span class="spec-ic">' + icon(s.icon, 15) + "</span>" +
        '<span class="spec-name">' + esc(s.name) + "</span>" +
        '<span class="spec-blurb">' + esc(s.blurb) + "</span>" +
        '<span class="spec-meta"><span>' + meta + "</span>" + icon("arrow-right", 12) + "</span>" +
        "</button>";
    }).join("");
    $("#specCount").textContent = SPECIALITIES.length;
    fillSpecSelects();
  }

  function fillSpecSelects() {
    const opts = SPECIALITIES.map(s => '<option value="' + s.id + '">' + esc(s.name) + "</option>").join("");
    $("#lawSpec").innerHTML = '<option value="all">All specialities</option>' + opts;
    $("#lawSpec").value = filters.spec;
    $("#clSpec").innerHTML = '<option value="">Select a speciality</option>' + opts;
  }

  /* ---------------- directory ---------------- */

  function matches(l) {
    if (filters.spec !== "all" && l.spec.indexOf(filters.spec) === -1) return false;
    const q = filters.q.toLowerCase();
    if (q) {
      const hay = [l.name, l.firm, l.city, l.position].concat(l.spec.map(specName)).join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    if (filters.price !== "any") {
      const cap = Number(filters.price);
      if (cap === 6001 ? l.consult <= 6000 : l.consult > cap) return false;
    }
    return true;
  }

  function score(l) {
    return l.rating * 20 + Math.min(l.reviews, 200) * 0.15 + l.exp * 0.6 + (l.verified ? 3 : 0);
  }

  function sortList(list) {
    return list.slice().sort((a, b) => {
      switch (filters.sort) {
        case "rating": return b.rating - a.rating || b.reviews - a.reviews;
        case "reviews": return b.reviews - a.reviews;
        case "experience": return b.exp - a.exp;
        case "price-asc": return a.consult - b.consult;
        case "price-desc": return b.consult - a.consult;
        default: return score(b) - score(a);
      }
    });
  }

  function lawyerCard(l) {
    const chips = l.spec.slice(0, 3).map(id => '<span class="chip">' + esc(specName(id)) + "</span>").join("");
    const more = l.spec.length > 3 ? '<span class="chip">+' + (l.spec.length - 3) + "</span>" : "";
    return '<article class="lawyer-card" data-id="' + esc(l.id) + '">' +
      '<div class="lc-head">' +
        '<span class="avatar avatar-lg' + (l.verified ? "" : " sand") + '">' + esc(initials(l.name)) + "</span>" +
        '<div class="lc-id"><b>' + esc(l.name) + "</b><span>" + esc(l.position) + " · " + esc(l.firm) + "</span></div>" +
        rankBadge(l) +
      "</div>" +
      '<div class="lc-rating"><span class="stars">' + stars(l.rating) + "</span> " + l.rating.toFixed(1) +
        " <span>· " + num(l.reviews) + " reviews · " + esc(l.city) + "</span></div>" +
      '<div class="lc-specs">' + chips + more + "</div>" +
      '<div class="lc-prices">' +
        "<div><span>Consultation</span><b>" + money(l.consult) + "</b></div>" +
        "<div><span>Representation from</span><b>" + money(l.rep) + "</b></div>" +
        "<div><span>Documents from</span><b>" + money(l.docs) + "</b></div>" +
      "</div>" +
      '<div class="lc-foot">' +
        '<span class="lc-pay" aria-label="Accepted payments">' + payIcons(l.methods) + "</span>" +
        '<button class="btn btn-ghost btn-sm" type="button" data-profile="' + esc(l.id) + '">Profile</button>' +
        '<button class="btn btn-solid btn-sm" type="button" data-book="' + esc(l.id) + '">Book</button>' +
      "</div></article>";
  }

  function renderDirectory() {
    const list = sortList(allLawyers().filter(matches));
    $("#lawCount").textContent = list.length;
    $("#lawGrid").innerHTML = list.length
      ? list.map(lawyerCard).join("")
      : '<div class="law-empty"><b>No advocate matches those filters.</b>' +
        "Try another speciality or widen the price range. New advocates join every month." +
        '<div style="margin-top:14px"><button class="btn btn-line btn-sm" type="button" data-law-tab-link="lawyer">Join as a lawyer</button></div></div>';
  }

  /* ---------------- profile ---------------- */

  function openProfile(id) {
    const l = findLawyer(id);
    if (!l) return;
    $("#profileName").textContent = l.name;
    $("#profileBody").innerHTML =
      '<div class="prof-head">' +
        '<span class="avatar' + (l.verified ? "" : " sand") + '">' + esc(initials(l.name)) + "</span>" +
        '<div class="prof-head-id"><b>' + esc(l.name) + "</b>" +
          "<span>" + esc(l.position) + " · " + esc(l.firm) + "</span>" +
          '<div class="prof-rating"><span class="stars">' + stars(l.rating) + "</span>" + l.rating.toFixed(1) +
            " <span>· " + num(l.reviews) + " reviews</span></div></div>" +
        rankBadge(l) +
      "</div>" +
      '<p class="prof-bio">' + esc(l.bio) + "</p>" +
      '<div class="prof-specs">' + l.spec.map(s => '<span class="chip">' + esc(specName(s)) + "</span>").join("") + "</div>" +
      '<div class="prof-prices">' +
        "<div><span>Consultation</span><b>" + money(l.consult) + "</b></div>" +
        "<div><span>Representation from</span><b>" + money(l.rep) + "</b></div>" +
        "<div><span>Documents from</span><b>" + money(l.docs) + "</b></div>" +
      "</div>" +
      '<div class="prof-fee">' + icon("percent", 12) +
        "<span>BoraLaw deducts a 20% service fee from every payment and remits the balance to the advocate.</span></div>" +
      '<div class="prof-facts">' +
        '<div class="prof-fact"><span>' + icon("stamp", 12) + "KSL / legal registration</span><b>" + esc(l.reg) + "</b></div>" +
        '<div class="prof-fact"><span>' + icon("map-pin", 12) + "Based in</span><b>" + esc(l.city) + "</b></div>" +
        '<div class="prof-fact"><span>' + icon("briefcase", 12) + "Experience</span><b>" + l.exp + " years</b></div>" +
        '<div class="prof-fact"><span>' + icon("globe", 12) + "Languages</span><b>" + esc(l.langs) + "</b></div>" +
        '<div class="prof-fact"><span>' + icon("wallet", 12) + "Accepts</span><b>" + l.methods.map(m => esc(METHOD_LABEL[m] || m)).join(", ") + "</b></div>" +
      "</div>";
    $("#profileFoot").innerHTML =
      '<button class="btn btn-ghost" type="button" data-close>Close</button>' +
      '<button class="btn btn-solid" type="button" data-book="' + esc(l.id) + '">Book consultation · ' + money(l.consult) + "</button>";
    openOverlay("#lawProfileModal");
  }

  /* ---------------- booking ---------------- */

  function openBooking(id) {
    const l = findLawyer(id);
    if (!l) return;
    const client = state.clients[0] || null;
    booking = { lawyer: l, type: "video" };
    const methods = l.methods.filter(m => PAYABLE.indexOf(m) !== -1);
    if (!methods.length) methods.push("mpesa");
    $("#bookTitle").textContent = "Book " + l.name;
    $("#bookBody").innerHTML =
      '<div class="book-lawyer">' +
        '<span class="avatar">' + esc(initials(l.name)) + "</span>" +
        "<div><b>" + esc(l.name) + "</b><span>" + esc(l.firm) + " · " + esc(l.city) + "</span></div>" +
      "</div>" +
      '<div class="book-field"><div class="label">What do you need?</div><div class="book-opts">' +
        Object.keys(BOOK_TYPES).map((k, i) =>
          '<label class="book-opt"><input type="radio" name="bookType" value="' + k + '"' + (i === 0 ? " checked" : "") + ">" +
          "<span>" + esc(BOOK_TYPES[k].label) + "<b>" + money(BOOK_TYPES[k].price(l)) + "</b></span></label>"
        ).join("") +
      "</div></div>" +
      '<div class="form-grid book-field">' +
        '<div class="field"><label class="label" for="bookName">Your name</label>' +
          '<input class="input" id="bookName" value="' + esc(client ? client.name : "") + '" placeholder="Full names"></div>' +
        '<div class="field"><label class="label" for="bookDate">Preferred date</label>' +
          '<input class="input" id="bookDate" type="date"></div>' +
      "</div>" +
      '<div class="form-grid book-field">' +
        '<div class="field"><label class="label" for="bookPay">Payment method</label>' +
          '<select class="select" id="bookPay">' + methods.map(m =>
            '<option value="' + m + '">' + esc(METHOD_LABEL[m]) + "</option>").join("") + "</select></div>" +
        '<div class="field" id="bookPhoneField"><label class="label" for="bookPhone">M-Pesa / Airtel number</label>' +
          '<input class="input" id="bookPhone" inputmode="tel" value="' + esc(client ? client.mpesa : "") + '" placeholder="07XX XXX XXX"></div>' +
      "</div>" +
      '<div class="book-sum"><span>Total due now</span><b id="bookTotal">' + money(l.consult) + "</b></div>" +
      '<div class="book-split">' +
        '<div><span>Legal fee</span><b id="bookGross">' + money(l.consult) + "</b></div>" +
        '<div><span>BoraLaw service fee · 20%</span><b id="bookFee">− ' + money(splitFee(l.consult).fee) + "</b></div>" +
        '<div><span>Advocate receives</span><b id="bookNet">' + money(splitFee(l.consult).net) + "</b></div>" +
      "</div>" +
      '<div class="note book-note">' + icon("info", 12) +
        "<span>Demo booking: the payment prompt is simulated. BoraLaw keeps a 20% service fee and remits the rest to the advocate; no money moves.</span></div>";
    $("#bookFoot").innerHTML =
      '<button class="btn btn-ghost" type="button" data-close>Cancel</button>' +
      '<button class="btn btn-solid" type="button" id="bookConfirm"><span data-icon="lock" data-size="13"></span> Pay &amp; book</button>';
    ZS.hydrateIcons($("#lawBookModal"));
    openOverlay("#lawBookModal");
    updateBookPay();
    updateBookSplit();
  }

  function bookAmount() {
    const el = document.querySelector('input[name="bookType"]:checked');
    const key = el ? el.value : "video";
    return Math.round(BOOK_TYPES[key].price(booking.lawyer));
  }

  function updateBookSplit() {
    const s = splitFee(bookAmount());
    const gross = $("#bookGross"), fee = $("#bookFee"), net = $("#bookNet"), total = $("#bookTotal");
    if (!gross) return;
    gross.textContent = money(s.gross);
    fee.textContent = "− " + money(s.fee);
    net.textContent = money(s.net);
    total.textContent = money(s.gross);
  }

  function updateBookPay() {
    const sel = $("#bookPay");
    if (!sel) return;
    $("#bookPhoneField").style.display = sel.value === "mpesa" ? "" : "none";
  }

  function confirmBooking() {
    if (!booking) return;
    const btn = $("#bookConfirm");
    const typeEl = document.querySelector('input[name="bookType"]:checked');
    const typeKey = typeEl ? typeEl.value : "video";
    const nameEl = $("#bookName");
    const phoneEl = $("#bookPhone");
    const method = $("#bookPay").value;
    const name = nameEl.value.trim();
    const phone = phoneEl.value.trim();
    const amount = bookAmount();

    if (!name) {
      nameEl.classList.add("bad"); nameEl.focus();
      toast("Check the form", "Enter the client name for the booking.", "warn");
      return;
    }
    if (method === "mpesa" && !validPhone(phone)) {
      phoneEl.classList.add("bad"); phoneEl.focus();
      toast("Check the number", "Enter a valid Kenyan M-Pesa or Airtel number.", "warn");
      return;
    }

    btn.classList.add("loading");
    btn.disabled = true;
    payNow({
      method: method,
      amount: amount,
      description: BOOK_TYPES[typeKey].label + " · " + booking.lawyer.name,
      name: name,
      phone: phone,
      email: "client@boralaw.demo"
    }).then(res => {
      btn.classList.remove("loading");
      btn.disabled = false;
      if (!res || !res.ok) {
        if (res && res.cancelled) toast("Booking not paid", "The payment prompt was closed — nothing was charged.", "warn");
        else toast("Payment failed", (res && (res.resultDesc || res.reason)) || "The payment did not complete.", "warn");
        return;
      }
      finishBooking(typeKey, name, amount, method, res);
    });
  }

  function finishBooking(typeKey, name, amount, method, res) {
    const meta = ZS.payMeta ? ZS.payMeta(res) : {};
    const split = splitFee(amount);
    const ref = "ZL-" + String(1000 + state.bookings.length + 1) + "-" + new Date().getFullYear();
    state.bookings.unshift({
      ref: ref, lawyerId: booking.lawyer.id, lawyer: booking.lawyer.name,
      type: BOOK_TYPES[typeKey].label, name: name, amount: amount,
      fee: split.fee, net: split.net,
      method: method, provider: meta.provider || METHOD_LABEL[method],
      receipt: meta.receipt || "", when: new Date().toISOString(), status: "confirmed"
    });
    persist();
    $("#bookTitle").textContent = "Booking confirmed";
    $("#bookBody").innerHTML =
      '<div class="book-done"><div class="book-done-ic">' + icon("check", 20) + "</div>" +
        '<div class="eyebrow plain" style="justify-content:center">Receipt saved to this browser</div>' +
        '<div class="book-ref">' + esc(ref) + "</div>" +
        '<div class="small">' + esc(booking.lawyer.name) + " · " + esc(BOOK_TYPES[typeKey].label) + "</div></div>" +
      '<div class="book-rows">' +
        '<div class="book-row"><span>Legal fee</span><b class="mono">' + money(split.gross) + "</b></div>" +
        '<div class="book-row"><span>BoraLaw service fee · 20%</span><b class="mono">− ' + money(split.fee) + "</b></div>" +
        '<div class="book-row"><span>Remitted to advocate</span><b class="mono">' + money(split.net) + "</b></div>" +
        '<div class="book-row"><span>Method</span><b>' + esc(meta.provider || METHOD_LABEL[method]) + "</b></div>" +
        '<div class="book-row"><span>Provider receipt</span><b class="mono">' + esc(meta.receipt || "Demo · no provider receipt") + "</b></div>" +
        '<div class="book-row"><span>Date</span><b>' + dateFmt(new Date()) + "</b></div>" +
        '<div class="book-row"><span>Status</span><b><span class="status ok">Confirmed · demo</span></b></div>' +
      "</div>" +
      '<div class="note book-note">' + icon("info", 12) +
        "<span>The advocate would confirm the appointment by email. Nothing was sent in this demo.</span></div>";
    $("#bookFoot").innerHTML = '<button class="btn btn-solid" type="button" data-close>Done</button>';
    toast("Booking confirmed", ref + " · " + money(amount), "success");
    celebrate("#lawBookModal");
  }

  function payNow(o) {
    if (o.method === "mpesa" && ZS.stkPush) {
      return ZS.stkPush({
        provider: providerForPhone(o.phone),
        phone: o.phone,
        amount: o.amount,
        accountRef: "BORALAW",
        description: o.description
      });
    }
    if (ZS.altPay) {
      return ZS.altPay({
        method: o.method,
        amount: o.amount,
        description: o.description,
        accountRef: "BORALAW",
        merchant: "BoraLaw",
        name: o.name,
        email: o.email,
        phone: o.phone
      });
    }
    return Promise.resolve({ ok: true, provider: "Demo", receipt: "ZL" + Date.now().toString().slice(-6) });
  }

  /* ---------------- lawyer sign-up ---------------- */

  function renderSpecPicker() {
    $("#lawSpecPicker").innerHTML = SPECIALITIES.map(s =>
      '<label class="spec-opt"><input type="checkbox" name="lwSpec" value="' + s.id + '">' +
      "<span>" + esc(s.name) + "</span></label>").join("");
  }

  function checkedSpecs() {
    return $$('input[name="lwSpec"]:checked').map(el => el.value);
  }

  function submitLawyer(e) {
    e.preventDefault();
    const name = $("#lwName");
    const email = $("#lwEmail");
    const firm = $("#lwFirm");
    const position = $("#lwPosition");
    const reg = $("#lwReg");
    const postal = $("#lwPostal");
    const physical = $("#lwPhysical");
    const consult = $("#lwConsult");
    const rep = $("#lwRep");
    const docs = $("#lwDocs");
    const mpesa = $("#lwMpesa");
    const till = $("#lwTill");
    const paybill = $("#lwPaybill");
    const bankName = $("#lwBankName");
    const bankAcct = $("#lwBankAcct");
    const card = $("#lwCard");
    const crypto = $("#lwCrypto");
    const authorise = $("#lawAuthorise");
    const debit = document.querySelector('input[name="lawDebit"]:checked').value;

    const spec = checkedSpecs();
    const cardMask = maskCard(card.value);
    const hasPayment = validPhone(mpesa.value) || digits(till.value) || digits(paybill.value) ||
      (bankName.value.trim() && bankAcct.value.trim()) || cardMask || crypto.value.trim();

    const bad = firstBad([
      { ok: !!name.value.trim(), el: name, msg: "Enter the lawyer's full names." },
      { ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), el: email, msg: "Enter a valid email address." },
      { ok: !!firm.value.trim(), el: firm, msg: "Enter the legal firm." },
      { ok: !!position.value, el: position, msg: "Select a position." },
      { ok: !!reg.value.trim(), el: reg, msg: "Enter the KSL or legal registration number." },
      { ok: !!physical.value.trim(), el: physical, msg: "Enter the physical address." },
      { ok: !!postal.value.trim(), el: postal, msg: "Enter the postal address." },
      { ok: spec.length > 0 && spec.length <= 4, el: null, msg: "Choose between one and four areas of law." },
      { ok: Number(digits(consult.value)) > 0, el: consult, msg: "Set a consultation fee." },
      { ok: Number(digits(rep.value)) > 0, el: rep, msg: "Set a representation fee." },
      { ok: Number(digits(docs.value)) > 0, el: docs, msg: "Set a documents fee." },
      { ok: !!hasPayment, el: mpesa, msg: "Add at least one payment detail (M-Pesa, card, bank, till or crypto)." },
      { ok: debit !== "mpesa" || validPhone(mpesa.value), el: mpesa, msg: "An M-Pesa number is required for M-Pesa auto-debit." },
      { ok: debit !== "card" || !!cardMask, el: card, msg: "A card number is required for card auto-debit." },
      { ok: authorise.checked, el: authorise, msg: "Authorise the KES 2,000 monthly subscription." }
    ]);
    if (bad) {
      if (!spec.length) $("#lawSpecPicker").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const btn = $("#lawyerSubmit");
    btn.classList.add("loading");
    btn.disabled = true;
    payNow({
      method: debit,
      amount: 2000,
      description: "BoraLaw Practice · first month",
      name: name.value.trim(),
      phone: mpesa.value.trim(),
      email: email.value.trim()
    }).then(res => {
      btn.classList.remove("loading");
      btn.disabled = false;
      if (!res || !res.ok) {
        if (res && res.cancelled) toast("Subscription not started", "The payment prompt was closed — no profile was published.", "warn");
        else toast("Subscription failed", (res && (res.resultDesc || res.reason)) || "The debit did not complete.", "warn");
        return;
      }
      const meta = ZS.payMeta ? ZS.payMeta(res) : {};
      const now = new Date();
      const lawyer = {
        id: uid("u"),
        name: name.value.trim(),
        firm: firm.value.trim(),
        position: position.value,
        spec: spec,
        city: cityFrom(physical.value),
        exp: 0,
        rating: 4.5,
        reviews: 0,
        consult: Number(digits(consult.value)),
        rep: Number(digits(rep.value)),
        docs: Number(digits(docs.value)),
        methods: buildMethods(mpesa.value, till.value, paybill.value, cardMask, bankName.value, crypto.value),
        reg: reg.value.trim(),
        verified: true,
        langs: "English, Kiswahili",
        bio: "New on BoraLaw: practises " + spec.map(specName).join(", ") + " from " + cityFrom(physical.value) + ".",
        postal: postal.value.trim(),
        physical: physical.value.trim(),
        email: email.value.trim(),
        createdAt: now.toISOString()
      };
      const sub = {
        id: uid("s"), lawyerId: lawyer.id, plan: "BoraLaw Practice", amount: 2000,
        method: debit, detail: debit === "mpesa" ? mpesa.value.trim() : cardMask,
        provider: meta.provider || METHOD_LABEL[debit], receipt: meta.receipt || "",
        status: "active", started: now.toISOString(), next: monthAhead(now).toISOString()
      };
      state.lawyers.unshift(lawyer);
      state.subscriptions.unshift(sub);
      persist();
      renderSpecialities();
      renderDirectory();
      showLawyerSuccess(lawyer, sub);
      toast("Welcome to BoraLaw", "Profile live · KES 2,000 debited for month one.", "success");
      celebrate("#lawyerResult");
    });
  }

  function buildMethods(mpesa, till, paybill, cardMask, bankName, crypto) {
    const out = [];
    if (validPhone(mpesa) || digits(till) || digits(paybill)) out.push("mpesa");
    if (cardMask) out.push("card");
    if (bankName.trim()) out.push("bank");
    if (crypto.trim()) out.push("crypto");
    return out.length ? out : ["mpesa"];
  }

  function showLawyerSuccess(l, sub) {
    $("#lawyerForm").hidden = true;
    const panel = $("#lawyerResult");
    panel.hidden = false;
    panel.innerHTML =
      '<div class="ls-top"><span class="ls-icon">' + icon("check", 18) + "</span>" +
        "<div><h3>Your profile is live on BoraLaw</h3>" +
        "<p>" + esc(l.name) + " · " + esc(l.firm) + ". Clients can now find you by speciality, ranking and price.</p></div></div>" +
      '<div class="ls-grid">' +
        "<div><span>Listing</span><b>" + esc(l.name) + "</b></div>" +
        "<div><span>Specialities</span><b>" + esc(l.spec.map(specName).join(", ")) + "</b></div>" +
        "<div><span>Consultation</span><b>" + money(l.consult) + "</b></div>" +
        "<div><span>Subscription</span><b>" + money(sub.amount) + " / month</b></div>" +
        "<div><span>Service fee on payments</span><b>20% · deducted</b></div>" +
        "<div><span>First debit</span><b>" + dateFmt(sub.started) + "</b></div>" +
        "<div><span>Next debit</span><b>" + dateFmt(sub.next) + "</b></div>" +
        "<div><span>Auto-debit</span><b>" + esc(sub.detail) + "</b></div>" +
        "<div><span>Reference</span><b>" + esc(sub.receipt || sub.id.slice(-6).toUpperCase()) + "</b></div>" +
      "</div>" +
      '<div class="ls-actions">' +
        '<button class="btn btn-solid" type="button" data-profile="' + esc(l.id) + '">View my listing</button>' +
        '<button class="btn btn-line" type="button" data-scroll="marketplace">Open marketplace</button>' +
        '<button class="btn btn-ghost" type="button" id="lawyerAgain">Register another lawyer</button>' +
      "</div>";
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------------- client sign-up ---------------- */

  function submitClient(e) {
    e.preventDefault();
    const name = $("#clName");
    const postal = $("#clPostal");
    const physical = $("#clPhysical");
    const spec = $("#clSpec");
    const mpesa = $("#clMpesa");
    const card = $("#clCard");
    const crypto = $("#clCrypto");
    const cardMask = maskCard(card.value);
    const hasPayment = validPhone(mpesa.value) || cardMask || crypto.value.trim();

    const bad = firstBad([
      { ok: !!name.value.trim(), el: name, msg: "Enter your full names." },
      { ok: !!postal.value.trim(), el: postal, msg: "Enter your postal address." },
      { ok: !!physical.value.trim(), el: physical, msg: "Enter your physical address." },
      { ok: !!spec.value, el: spec, msg: "Choose the legal speciality you need." },
      { ok: !!hasPayment, el: mpesa, msg: "Add at least one payment detail: M-Pesa, card or crypto." },
      { ok: !mpesa.value.trim() || validPhone(mpesa.value), el: mpesa, msg: "That M-Pesa number does not look right." }
    ]);
    if (bad) return;

    const client = {
      id: uid("c"),
      name: name.value.trim(),
      postal: postal.value.trim(),
      physical: physical.value.trim(),
      spec: spec.value,
      mpesa: mpesa.value.trim(),
      card: cardMask,
      crypto: crypto.value.trim(),
      when: new Date().toISOString()
    };
    state.clients.unshift(client);
    persist();
    showClientSuccess(client);
    toast("Client account created", "You can now book a consultation on BoraLaw.", "success");
    celebrate("#clientResult");
  }

  function showClientSuccess(c) {
    $("#clientForm").hidden = true;
    const panel = $("#clientResult");
    panel.hidden = false;
    const pays = [c.mpesa && "M-Pesa", c.card && "Card", c.crypto.trim() && "Crypto"].filter(Boolean).join(", ") || "Not added";
    panel.innerHTML =
      '<div class="ls-top"><span class="ls-icon">' + icon("user", 18) + "</span>" +
        "<div><h3>Client account created</h3>" +
        "<p>" + esc(c.name) + ", your account is ready. Book a consultation in the speciality you selected.</p></div></div>" +
      '<div class="ls-grid">' +
        "<div><span>Full names</span><b>" + esc(c.name) + "</b></div>" +
        "<div><span>Legal speciality</span><b>" + esc(specName(c.spec)) + "</b></div>" +
        "<div><span>Physical address</span><b>" + esc(c.physical) + "</b></div>" +
        "<div><span>Payments on file</span><b>" + esc(pays) + "</b></div>" +
      "</div>" +
      '<div class="ls-actions">' +
        '<button class="btn btn-solid" type="button" data-scroll="marketplace">Browse ' + esc(specName(c.spec)) + " lawyers</button>" +
        '<button class="btn btn-ghost" type="button" id="clientAgain">Register another client</button>' +
      "</div>";
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------------- validation helpers ---------------- */

  function firstBad(list) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c.ok) {
        if (c.el && c.el.classList) {
          c.el.classList.add("bad");
          if (c.el.focus) c.el.focus();
          if (c.el.scrollIntoView) c.el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        toast("Check the form", c.msg, "warn");
        return true;
      }
    }
    return false;
  }

  /* ---------------- wiring ---------------- */

  function switchTab(key) {
    $$(".law-tab").forEach(t => {
      const on = t.dataset.tab === key;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("#clientPanel").hidden = key !== "client";
    $("#lawyerPanel").hidden = key !== "lawyer";
  }

  function scrollTo(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetClient() {
    $("#clientForm").reset();
    $("#clientResult").hidden = true;
    $("#clientForm").hidden = false;
    $("#clSpec").value = "";
  }

  function resetLawyer() {
    $("#lawyerForm").reset();
    $$('input[name="lwSpec"]').forEach(el => { el.checked = false; });
    $("#lawyerResult").hidden = true;
    $("#lawyerForm").hidden = false;
  }

  function bind() {
    renderSpecPicker();
    renderSpecialities();
    renderDirectory();

    $("#lawSearch").addEventListener("input", e => { filters.q = e.target.value; renderDirectory(); });
    $("#lawSpec").addEventListener("change", e => { filters.spec = e.target.value; renderDirectory(); });
    $("#lawSort").addEventListener("change", e => { filters.sort = e.target.value; renderDirectory(); });
    $("#lawPrice").addEventListener("change", e => { filters.price = e.target.value; renderDirectory(); });
    $("#lawReset").addEventListener("click", () => {
      filters.q = ""; filters.spec = "all"; filters.sort = "recommended"; filters.price = "any";
      $("#lawSearch").value = ""; $("#lawSpec").value = "all"; $("#lawSort").value = "recommended"; $("#lawPrice").value = "any";
      renderDirectory();
    });

    $("#specGrid").addEventListener("click", e => {
      const card = e.target.closest("[data-spec]");
      if (!card) return;
      filters.spec = card.dataset.spec;
      $("#lawSpec").value = filters.spec;
      renderDirectory();
      scrollTo("marketplace");
    });

    $("#lawGrid").addEventListener("click", e => {
      const join = e.target.closest("[data-law-tab-link]");
      if (join) { switchTab("lawyer"); scrollTo("join"); }
    });

    $("#lawBookModal").addEventListener("change", e => {
      if (e.target.name === "bookType") updateBookSplit();
      if (e.target.id === "bookPay") updateBookPay();
    });
    $("#lawBookModal").addEventListener("click", e => {
      if (e.target.closest("#bookConfirm")) confirmBooking();
    });

    $("#clientForm").addEventListener("submit", submitClient);
    $("#lawyerForm").addEventListener("submit", submitLawyer);
    ["#clientForm", "#lawyerForm"].forEach(sel => {
      $(sel).addEventListener("input", e => { if (e.target.classList) e.target.classList.remove("bad"); });
    });

    $$(".law-tab").forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));
    $("#planJoinBtn").addEventListener("click", () => { switchTab("lawyer"); scrollTo("join"); });
    $$("[data-law-tab]").forEach(a => a.addEventListener("click", () => switchTab(a.dataset.lawTab)));

    document.addEventListener("click", e => {
      const profile = e.target.closest("[data-profile]");
      if (profile) { openProfile(profile.dataset.profile); return; }
      const book = e.target.closest("[data-book]");
      if (book) {
        const open = $(".modal.open");
        if (open) closeOverlay(open);
        openBooking(book.dataset.book);
        return;
      }
      const scroller = e.target.closest("[data-scroll]");
      if (scroller) { scrollTo(scroller.dataset.scroll); return; }
      if (e.target.closest("#clientAgain")) { resetClient(); return; }
      if (e.target.closest("#lawyerAgain")) { resetLawyer(); return; }
      const closer = e.target.closest("[data-close]");
      if (closer && closer.closest(".modal")) closeOverlay(closer.closest(".modal"));
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
