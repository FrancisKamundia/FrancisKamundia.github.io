/* Bora — demo seed for Kijani Cooperative. */
(function () {
  "use strict";
  window.ZS = window.ZS || {};

  const org = {
    name: "Kijani Cooperative",
    short: "Kijani",
    type: "Savings & community cooperative",
    paybill: "510600",
    account: "Harvest Gala",
    email: "stewards@kijanicoop.org",
    phone: "+254 720 118 340",
    settlement: "Stanbic Bank • 4471",
    city: "Nakuru",
    plan: "Grow",
    since: "2023"
  };

  const user = {
    name: "Amina Wanjiru",
    first: "Amina",
    role: "Finance Steward",
    email: "amina@kijanicoop.org",
    phone: "+254 722 480 916"
  };

  const kpis = {
    collected: 2146800,
    collectedDelta: 18.4,
    settled: 2078400,
    settledDelta: 11.9,
    outstanding: 68400,
    outstandingDelta: -7.2,
    conversion: 74.2,
    conversionDelta: 5.1,
    fees: 26180,
    refunds: 12500
  };

  const revenue7 = {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    data: [58600, 72400, 64800, 81200, 96400, 118600, 141200]
  };
  const revenue30 = {
    labels: ["18 Oct", "21 Oct", "24 Oct", "27 Oct", "30 Oct", "2 Nov", "5 Nov", "8 Nov", "11 Nov", "14 Nov", "17 Nov"],
    data: [268400, 294200, 271800, 326400, 348600, 331200, 402800, 421600, 452400, 468200, 486200],
    full: ["18 Oct", "21 Oct", "24 Oct", "27 Oct", "30 Oct", "2 Nov", "5 Nov", "8 Nov", "11 Nov", "14 Nov", "17 Nov"]
  };
  const revenue90 = {
    labels: ["Aug", "Sep", "Oct", "Nov"],
    data: [1186000, 1524000, 1868000, 2146800],
    full: ["August", "September", "October", "November to date"]
  };

  const channelSplit = [
    { label: "M-Pesa", value: 1612400, color: "#34d399", display: "75%" },
    { label: "Bank transfer", value: 402600, color: "#e9dab6", display: "19%" },
    { label: "Card", value: 131800, color: "#86d9f2", display: "6%" }
  ];

  const recentPayments = [
    { name: "Zawadi Achieng", amount: 2500, channel: "M-Pesa", paylink: "Harvest Gala", min: 3, status: "Succeeded" },
    { name: "Koome Mutuma", amount: 10000, channel: "Bank", paylink: "Member Dues 2027", min: 18, status: "Succeeded" },
    { name: "Halima Noor", amount: 500, channel: "M-Pesa", paylink: "Kudos Kitty", min: 26, status: "Succeeded" },
    { name: "Baraka Wekesa", amount: 12000, channel: "M-Pesa", paylink: "Solar for Schools", min: 41, status: "Succeeded" },
    { name: "Nia Wambui", amount: 3500, channel: "M-Pesa", paylink: "Harvest Gala", min: 58, status: "Succeeded" },
    { name: "Tende Mwangi", amount: 2500, channel: "Card", paylink: "Harvest Gala", min: 74, status: "Pending" }
  ];

  const channelMeta = {
    "M-Pesa": { cls: "em", label: "M-Pesa" },
    "Bank": { cls: "sand", label: "Bank" },
    "Card": { cls: "sky", label: "Card" },
    "Paybill": { cls: "em", label: "Paybill" },
    "Wallet": { cls: "teal", label: "Wallet" }
  };

  const payments = [
    { id: "ZP-31042", name: "Zawadi Achieng", phone: "+254 712 884 102", amount: 2500, channel: "M-Pesa", paylink: "Harvest Gala", status: "Succeeded", ref: "TLK7XK2P9Q", min: 3, fee: 63 },
    { id: "ZP-31041", name: "Koome Mutuma", phone: "+254 733 210 884", amount: 10000, channel: "Bank", paylink: "Member Dues 2027", status: "Succeeded", ref: "STB8829145", min: 18, fee: 0 },
    { id: "ZP-31040", name: "Halima Noor", phone: "+254 722 118 903", amount: 500, channel: "M-Pesa", paylink: "Kudos Kitty", status: "Succeeded", ref: "TLK4PL9M2B", min: 26, fee: 10 },
    { id: "ZP-31039", name: "Baraka Wekesa", phone: "+254 710 442 677", amount: 12000, channel: "M-Pesa", paylink: "Solar for Schools", status: "Succeeded", ref: "TLK9TT4K1W", min: 41, fee: 174 },
    { id: "ZP-31038", name: "Nia Wambui", phone: "+254 745 901 236", amount: 3500, channel: "M-Pesa", paylink: "Harvest Gala", status: "Succeeded", ref: "TLK2MM7C5R", min: 58, fee: 84 },
    { id: "ZP-31037", name: "Tende Mwangi", phone: "+254 701 556 220", amount: 2500, channel: "Card", paylink: "Harvest Gala", status: "Pending", ref: "CRD-8841", min: 74, fee: 75 },
    { id: "ZP-31036", name: "Sifa Otieno", phone: "+254 721 660 318", amount: 2000, channel: "M-Pesa", paylink: "Green Fund", status: "Succeeded", ref: "TLK8QW3N6Y", min: 96, fee: 30 },
    { id: "ZP-31035", name: "Jabali Kimani", phone: "+254 714 287 590", amount: 10000, channel: "M-Pesa", paylink: "Member Dues 2027", status: "Succeeded", ref: "TLK1ZR8V4L", min: 124, fee: 144 },
    { id: "ZP-31034", name: "Rehema Njoroge", phone: "+254 728 330 145", amount: 500, channel: "M-Pesa", paylink: "Kudos Kitty", status: "Succeeded", ref: "TLK6BN2D9F", min: 164, fee: 10 },
    { id: "ZP-31033", name: "Amani Kiptoo", phone: "+254 799 640 812", amount: 15000, channel: "M-Pesa", paylink: "Solar for Schools", status: "Refunded", ref: "TLK3UK5H7S", min: 208, fee: 0 },
    { id: "ZP-31032", name: "Bora Chebet", phone: "+254 706 118 442", amount: 6000, channel: "Bank", paylink: "Kijani Run", status: "Succeeded", ref: "STB8828801", min: 246, fee: 0 },
    { id: "ZP-31031", name: "Omari Hassan", phone: "+254 713 909 660", amount: 2500, channel: "M-Pesa", paylink: "Harvest Gala", status: "Succeeded", ref: "TLK7KD4J2P", min: 302, fee: 63 },
    { id: "ZP-31030", name: "Malaika Wairimu", phone: "+254 722 561 309", amount: 2500, channel: "M-Pesa", paylink: "Harvest Gala", status: "Succeeded", ref: "TLK5FW9Q1N", min: 366, fee: 63 },
    { id: "ZP-31029", name: "Kito Barasa", phone: "+254 733 875 205", amount: 10000, channel: "M-Pesa", paylink: "Member Dues 2027", status: "Succeeded", ref: "TLK1YX6T3B", min: 428, fee: 144 },
    { id: "ZP-31028", name: "Safi Muthoni", phone: "+254 701 223 018", amount: 25000, channel: "Card", paylink: "Green Fund", status: "Failed", ref: "CRD-8829", min: 512, fee: 0 },
    { id: "ZP-31027", name: "Imani Ochieng", phone: "+254 728 774 330", amount: 12000, channel: "M-Pesa", paylink: "Member Dues 2027", status: "Succeeded", ref: "TLK0PL8G5M", min: 622, fee: 174 },
    { id: "ZP-31026", name: "Tumaini Nyambura", phone: "+254 711 390 772", amount: 5000, channel: "Bank", paylink: "Mobile Clinic Drive", status: "Succeeded", ref: "STB8828644", min: 708, fee: 0 },
    { id: "ZP-31025", name: "Sanaa Kariuki", phone: "+254 746 002 118", amount: 500, channel: "M-Pesa", paylink: "Kudos Kitty", status: "Succeeded", ref: "TLK4RV2H8Z", min: 826, fee: 10 },
    { id: "ZP-31024", name: "Faraja Mutiso", phone: "+254 715 448 921", amount: 4000, channel: "M-Pesa", paylink: "Member Dues 2027", status: "Succeeded", ref: "TLK9DC6S4K", min: 948, fee: 68 },
    { id: "ZP-31023", name: "Neema Kerubo", phone: "+254 722 001 568", amount: 3500, channel: "Card", paylink: "Harvest Gala", status: "Succeeded", ref: "CRD-8818", min: 1104, fee: 101 }
  ];

  const paylinks = [
    { name: "Harvest Gala", type: "Event", slug: "harvest-gala", raised: 486000, target: 700000, count: 162, countLabel: "162 / 240 seats", status: "Active", updated: "Live", accent: "sand" },
    { name: "Member Dues 2027", type: "Dues", slug: "dues-2027", raised: 892000, target: 1248000, count: 892, countLabel: "892 / 1,248 members", status: "Active", updated: "Live", accent: "em" },
    { name: "Kudos Kitty", type: "Fines", slug: "kudos-kitty", raised: 68400, target: 90000, count: 214, countLabel: "214 contributions", status: "Active", updated: "Live", accent: "amber" },
    { name: "Solar for Schools", type: "Campaign", slug: "solar-schools", raised: 386000, target: 600000, count: 89, countLabel: "89 donors", status: "Active", updated: "Live", accent: "lime" },
    { name: "Green Fund", type: "Contribution", slug: "green-fund", raised: 214000, target: 0, count: 143, countLabel: "143 contributions", status: "Active", updated: "Live", accent: "teal" },
    { name: "Mobile Clinic Drive", type: "Campaign", slug: "mobile-clinic", raised: 168000, target: 400000, count: 57, countLabel: "57 donors", status: "Active", updated: "Live", accent: "sky" },
    { name: "Kijani Run", type: "Event", slug: "kijani-run", raised: 120000, target: 300000, count: 24, countLabel: "24 / 60 teams", status: "Draft", updated: "Draft", accent: "sand" }
  ];

  const paylinkFeed = [
    { name: "Zawadi Achieng", amount: 2500, min: 3, link: "Harvest Gala" },
    { name: "Halima Noor", amount: 500, min: 26, link: "Kudos Kitty" },
    { name: "Baraka Wekesa", amount: 12000, min: 41, link: "Solar for Schools" },
    { name: "Jabali Kimani", amount: 10000, min: 124, link: "Member Dues" },
    { name: "Sanaa Kariuki", amount: 500, min: 826, link: "Kudos Kitty" }
  ];

  const members = [
    { name: "Zawadi Achieng", role: "Founding member", paid: 64800, due: 0, last: "3 min ago", status: "Paid up" },
    { name: "Koome Mutuma", role: "Member", paid: 52000, due: 4000, last: "18 min ago", status: "Balance due" },
    { name: "Halima Noor", role: "Associate", paid: 14200, due: 0, last: "26 min ago", status: "Paid up" },
    { name: "Baraka Wekesa", role: "Member", paid: 71500, due: 0, last: "41 min ago", status: "Paid up" },
    { name: "Nia Wambui", role: "Youth member", paid: 9800, due: 0, last: "58 min ago", status: "Paid up" },
    { name: "Jabali Kimani", role: "Member", paid: 56000, due: 0, last: "2 hrs ago", status: "Paid up" },
    { name: "Rehema Njoroge", role: "Member", paid: 38400, due: 8000, last: "Yesterday", status: "Balance due" },
    { name: "Amani Kiptoo", role: "Associate", paid: 12000, due: 4000, last: "2 days ago", status: "Balance due" },
    { name: "Tumaini Nyambura", role: "Member", paid: 44800, due: 0, last: "3 days ago", status: "Paid up" },
    { name: "Tende Mwangi", role: "Youth member", paid: 6500, due: 0, last: "3 days ago", status: "Paid up" }
  ];

  const payouts = [
    { id: "PO-3182", amount: 486200, account: "Stanbic • 4471", status: "Settled", date: "17 Nov 2026, 09:04", ref: "STB9031288" },
    { id: "PO-3181", amount: 412800, account: "Stanbic • 4471", status: "Settled", date: "15 Nov 2026, 09:01", ref: "STB9031184" },
    { id: "PO-3180", amount: 368400, account: "Stanbic • 4471", status: "Settled", date: "12 Nov 2026, 09:02", ref: "STB9031042" },
    { id: "PO-3179", amount: 421600, account: "Stanbic • 4471", status: "Settled", date: "10 Nov 2026, 09:00", ref: "STB9030931" },
    { id: "PO-3178", amount: 284500, account: "Equity • 8891", status: "Settled", date: "7 Nov 2026, 09:01", ref: "EQT771204" },
    { id: "PO-3183", amount: 96480.75, account: "Stanbic • 4471", status: "In transit", date: "17 Nov 2026, 14:30", ref: "STB9031311" }
  ];

  const bankAccounts = [
    { name: "Bora Wallet", subtitle: "Available balance", balance: 96480.75, kind: "wallet", number: "•••• 0612" },
    { name: "M-Pesa", subtitle: "0722 480 916", balance: 18420, kind: "mpesa", number: "+254 722 480 916" },
    { name: "Stanbic Bank", subtitle: "Settlement account", balance: 312640.5, kind: "bank", number: "•••• 4471" }
  ];

  const bankTx = [
    { title: "Harvest Gala", subtitle: "Seat payment • Kijani Cooperative", amount: -2500, channel: "M-Pesa", min: 9, icon: "ticket", cat: "Events" },
    { title: "Received from Zawadi", subtitle: "M-Pesa • Ref TLK7XK2P9Q", amount: 12000, channel: "M-Pesa", min: 52, icon: "arrow-down-left", cat: "Income" },
    { title: "Kenya Power", subtitle: "Paybill 888880 • Token sent", amount: -1500, channel: "Paybill", min: 136, icon: "zap", cat: "Utilities" },
    { title: "Cafe Ubuntu", subtitle: "Card payment", amount: -1840, channel: "Card", min: 318, icon: "store", cat: "Food" },
    { title: "School fees — Wambui", subtitle: "Paybill 222333 • Nakuru Girls", amount: -18500, channel: "Paybill", min: 1420, icon: "graduation", cat: "Family" },
    { title: "Stanbic → Bora Wallet", subtitle: "Instant transfer", amount: 50000, channel: "Bank", min: 1560, icon: "bank", cat: "Transfer" },
    { title: "Airtime top-up", subtitle: "Safaricom • 0722 480 916", amount: -200, channel: "M-Pesa", min: 1620, icon: "smartphone", cat: "Utilities" },
    { title: "Nakuru Water", subtitle: "Bill 6612-08 • November", amount: -1260, channel: "Paybill", min: 2240, icon: "wallet", cat: "Utilities" },
    { title: "Bolt ride", subtitle: "Card payment • 4.1 km", amount: -540, channel: "Card", min: 2620, icon: "send", cat: "Transport" },
    { title: "Refund — Naivas", subtitle: "Card reversal", amount: 1450, channel: "Card", min: 3120, icon: "repeat", cat: "Shopping" }
  ];

  const recipients = [
    { name: "Zawadi Achieng", tag: "M-Pesa • 0712 884 102", phone: "+254712884102" },
    { name: "Koome Mutuma", tag: "M-Pesa • 0733 210 884", phone: "+254733210884" },
    { name: "Halima Noor", tag: "M-Pesa • 0722 118 903", phone: "+254722118903" },
    { name: "Baraka Wekesa", tag: "Bank • Stanbic 4471", phone: "+254710442677" },
    { name: "Nia Wambui", tag: "M-Pesa • 0745 901 236", phone: "+254745901236" }
  ];

  const bills = [
    { name: "Kenya Power", tag: "Paybill 888880 • Electricity", icon: "zap", color: "amber" },
    { name: "Nakuru Water", tag: "Paybill 661208 • Water", icon: "wallet", color: "sky" },
    { name: "Safaricom Airtime", tag: "Buy airtime or data", icon: "smartphone", color: "em" },
    { name: "Nakuru Girls High", tag: "Paybill 222333 • School fees", icon: "graduation", color: "sand" },
    { name: "Kijani Health Clinic", tag: "Paybill 445566 • Medical", icon: "heart", color: "rose" },
    { name: "Showmax", tag: "Paybill 123456 • Subscription", icon: "play", color: "teal" }
  ];

  /* ---------------- sync ---------------- */
  const recon = {
    statementLines: 186,
    autoMatched: 164,
    needsReview: 13,
    unmatched: 9,
    valueMatched: 2041300,
    valueTotal: 2146800,
    timeSaved: 8.2,
    fileName: "mpesa_c2b_kijani_2026-11-17.csv",
    fileMeta: "186 lines • M-Pesa C2B • 26 Oct – 17 Nov 2026",
    lines: [
      {
        id: "R-2081", receipt: "TLK7XK2P9Q", payer: "ZAWADI ACHIENG", phone: "+254712 884 102", amount: 2500, date: "17 Nov, 14:32",
        narrative: "Paybill 510600 - HARVEST GALA", status: "auto", confidence: 99,
        match: { ref: "ZP-31042", name: "Zawadi Achieng", invoice: "Harvest Gala — Seat #162", amount: 2500, date: "17 Nov, 14:32", ledger: "Events / Gala" },
        reasons: ["Exact amount match (KES 2,500)", "Phone ending 4102 on the member roll", "Seat reference found in paylink metadata", "Timestamp within 12 seconds"]
      },
      {
        id: "R-2080", receipt: "STB8829145", payer: "KOOME MUTUMA", phone: "+254733 210 884", amount: 10000, date: "17 Nov, 14:19",
        narrative: "Bank transfer - dues 2027", status: "auto", confidence: 97,
        match: { ref: "ZP-31041", name: "Koome Mutuma", invoice: "Member Dues 2027 — Q1", amount: 10000, date: "17 Nov, 14:15", ledger: "Membership / Dues" },
        reasons: ["Amount matches two quarters of dues", "Payer name 98% similar to member record", "Narration contains 'dues 2027'", "Bank reference linked to a dues invoice"]
      },
      {
        id: "R-2079", receipt: "TLK4PL9M2B", payer: "HALIMA NOOR", phone: "+254722 118 903", amount: 500, date: "17 Nov, 14:12",
        narrative: "Paybill 510600 - KUDOS KITTY", status: "auto", confidence: 98,
        match: { ref: "ZP-31040", name: "Halima Noor", invoice: "Kudos Kitty — 2 notes", amount: 500, date: "17 Nov, 14:12", ledger: "Gratitude / Kitty" },
        reasons: ["Exact amount match", "Known member phone", "Paylink keyword 'KUDOS' detected"]
      },
      {
        id: "R-2078", receipt: "TLK9TT4K1W", payer: "BARAKA WEKESA", phone: "+254710 442 677", amount: 12000, date: "17 Nov, 13:56",
        narrative: "Paybill 510600 - SOLAR", status: "review", confidence: 82,
        match: { ref: "ZP-31039", name: "Baraka Wekesa", invoice: "Solar for Schools — pledge", amount: 12000, date: "17 Nov, 13:55", ledger: "Campaigns / Solar" },
        reasons: ["Amount is 2× the KES 6,000 pledge on file", "Could be a split gift for two classrooms", "Phone matches member record", "Campaign keyword match"]
      },
      {
        id: "R-2077", receipt: "TLK2MM7C5R", payer: "NIA WAMBUI", phone: "+254745 901 236", amount: 3500, date: "17 Nov, 13:42",
        narrative: "Paybill 510600 - HARVEST", status: "auto", confidence: 96,
        match: { ref: "ZP-31038", name: "Nia Wambui", invoice: "Harvest Gala — Table seat", amount: 3500, date: "17 Nov, 13:41", ledger: "Events / Gala" },
        reasons: ["Exact table-seat price", "Paylink reference matched", "Payer identity verified via OTP"]
      },
      {
        id: "R-2076", receipt: "TLK7KQ2M8T", payer: "TENDE MWANGI", phone: "+254701 556 220", amount: 2500, date: "17 Nov, 13:26",
        narrative: "Paybill 510600 - HARVEST GALA", status: "review", confidence: 74,
        match: { ref: "ZP-31037", name: "Tende Mwangi", invoice: "Harvest Gala — Standard seat", amount: 2500, date: "17 Nov, 13:24", ledger: "Events / Gala" },
        reasons: ["Amount matches standard seat", "Payment still marked pending on the card channel", "Possible duplicate charge — card also authorised"]
      },
      {
        id: "R-2075", receipt: "TLK8QW3N6Y", payer: "SIFA OTIENO", phone: "+254721 660 318", amount: 2000, date: "17 Nov, 12:58",
        narrative: "Paybill 510600 - GREEN FUND", status: "auto", confidence: 95,
        match: { ref: "ZP-31036", name: "Sifa Otieno", invoice: "Green Fund — open gift", amount: 2000, date: "17 Nov, 12:57", ledger: "Giving / Green Fund" },
        reasons: ["Exact amount match", "Phone matches", "Keyword 'GREEN FUND' mapped to the giving link"]
      },
      {
        id: "R-2074", receipt: "TLK1ZR8V4L", payer: "JABALI KIMANI", phone: "+254714 287 590", amount: 10000, date: "17 Nov, 12:41",
        narrative: "Paybill 510600 - DUES Q1", status: "auto", confidence: 99,
        match: { ref: "ZP-31035", name: "Jabali Kimani", invoice: "Member Dues 2027 — Q1", amount: 10000, date: "17 Nov, 12:40", ledger: "Membership / Dues" },
        reasons: ["Exact dues amount", "Known member phone", "Narration 'DUES Q1'"]
      },
      {
        id: "R-2073", receipt: "TLK3UK5H7S", payer: "REHEMA NJOROGE", phone: "+254799 640 812", amount: 500, date: "17 Nov, 12:22",
        narrative: "Paybill 510600 - KUDOS", status: "unmatched", confidence: 41,
        match: null,
        reasons: ["An earlier KES 500 was refunded at 11:44", "No matching open note in the kitty", "Same phone has two other successful payments today"],
        candidates: [
          { name: "Kudos Kitty — re-send", ref: "KIT-2031", amount: 500, score: 61, why: "Suspected duplicate of a refunded note" },
          { name: "Green Fund", ref: "DON-2044", amount: 500, score: 38, why: "Open gift with no payer identity" }
        ]
      },
      {
        id: "R-2072", receipt: "STB8828801", payer: "BORA CHEBET", phone: "+254706 118 442", amount: 6000, date: "17 Nov, 11:54",
        narrative: "Bank transfer - run team", status: "review", confidence: 86,
        match: { ref: "ZP-31032", name: "Bora Chebet", invoice: "Kijani Run — team entry", amount: 6000, date: "17 Nov, 11:50", ledger: "Events / Run" },
        reasons: ["Exact team fee", "Narration matched 'run team'", "Team name not provided — confirm assignment"]
      },
      {
        id: "R-2071", receipt: "TLK0PL8G5M", payer: "IMANI OCHIENG", phone: "+254728 774 330", amount: 12000, date: "17 Nov, 11:38",
        narrative: "Paybill 510600 - DUES", status: "review", confidence: 84,
        match: { ref: "INV-2044", name: "Imani Ochieng", invoice: "Member Dues 2027 — outstanding", amount: 12000, date: "17 Nov, 11:35", ledger: "Membership / Dues" },
        reasons: ["Amount matches outstanding balance exactly", "Member marked 'balance due'", "Partial payment detected — two instalments expected"]
      },
      {
        id: "R-2070", receipt: "TLK7KD4J2P", payer: "OMARI HASSAN", phone: "+254713 909 660", amount: 2500, date: "17 Nov, 11:02",
        narrative: "Paybill 510600 - HARVEST", status: "auto", confidence: 96,
        match: { ref: "ZP-31031", name: "Omari Hassan", invoice: "Harvest Gala — Seat #158", amount: 2500, date: "17 Nov, 11:00", ledger: "Events / Gala" },
        reasons: ["Exact amount match", "Phone matches", "Paylink reference"]
      },
      {
        id: "R-2069", receipt: "TLK5FW9Q1N", payer: "MALAIKA WAIRIMU", phone: "+254722 561 309", amount: 2500, date: "17 Nov, 10:46",
        narrative: "Paybill 510600 - HARVEST", status: "auto", confidence: 98,
        match: { ref: "ZP-31030", name: "Malaika Wairimu", invoice: "Harvest Gala — Seat #157", amount: 2500, date: "17 Nov, 10:44", ledger: "Events / Gala" },
        reasons: ["Exact amount match", "Phone matches", "Time proximity"]
      },
      {
        id: "R-2068", receipt: "TLK1YX6T3B", payer: "KITO BARASA", phone: "+254733 875 205", amount: 10000, date: "17 Nov, 10:12",
        narrative: "Paybill 510600 - DUES 2027", status: "auto", confidence: 99,
        match: { ref: "ZP-31029", name: "Kito Barasa", invoice: "Member Dues 2027 — Q1", amount: 10000, date: "17 Nov, 10:10", ledger: "Membership / Dues" },
        reasons: ["Exact dues amount", "Known phone", "Narration keyword"]
      },
      {
        id: "R-2067", receipt: "TLK6QW2L9Z", payer: "UNKNOWN PAYER", phone: "+254700 112 884", amount: 25000, date: "17 Nov, 09:48",
        narrative: "Paybill 510600 - OFFERING", status: "unmatched", confidence: 22,
        match: null,
        reasons: ["Phone not in the member registry", "Narration 'OFFERING' is not mapped to a link", "No open invoice of KES 25,000"],
        candidates: [
          { name: "Green Fund", ref: "DON-2041", amount: 25000, score: 44, why: "Closest open giving window" },
          { name: "Mobile Clinic Drive", ref: "CAM-2007", amount: 25000, score: 35, why: "Active campaign accepting gifts" }
        ]
      },
      {
        id: "R-2066", receipt: "TLK2KL9P4X", payer: "TUMAINI NYAMBURA", phone: "+254711 390 772", amount: 5000, date: "17 Nov, 08:54",
        narrative: "Bank transfer - clinic", status: "auto", confidence: 97,
        match: { ref: "ZP-31026", name: "Tumaini Nyambura", invoice: "Mobile Clinic Drive", amount: 5000, date: "17 Nov, 08:50", ledger: "Campaigns / Clinic" },
        reasons: ["Exact amount", "Name + phone match", "Narration matched campaign"]
      },
      {
        id: "R-2065", receipt: "TLK9DC6S4K", payer: "SANAA KARIUKI", phone: "+254715 448 921", amount: 500, date: "17 Nov, 08:31",
        narrative: "Paybill 510600 - KUDOS", status: "auto", confidence: 95,
        match: { ref: "ZP-31025", name: "Sanaa Kariuki", invoice: "Kudos Kitty — 1 note", amount: 500, date: "17 Nov, 08:30", ledger: "Gratitude / Kitty" },
        reasons: ["Amount matches one open note", "Known phone", "Paylink keyword"]
      },
      {
        id: "R-2064", receipt: "TLK4RT7Y2K", payer: "FARAJA MUTISO", phone: "+254720 448 901", amount: 4000, date: "17 Nov, 08:22",
        narrative: "Paybill 510600 - DUES", status: "unmatched", confidence: 33,
        match: null,
        reasons: ["Amount is below the KES 10,000 quarterly dues", "Could be a partial payment or a kitty note", "No partial-payment policy configured for this member"],
        candidates: [
          { name: "Member Dues 2027 — partial", ref: "INV-2051", amount: 10000, score: 52, why: "Member has an outstanding balance" },
          { name: "Kudos Kitty", ref: "KIT-2055", amount: 500, score: 28, why: "Closest open kitty item" }
        ]
      }
    ]
  };

  const insights = [
    { id: "i1", kind: "duplicate", tone: "amber", title: "Likely duplicate payment", desc: "Rehema Njoroge's KES 500 was refunded at 11:44, then re-sent 38 minutes later. Suggest refund or apply it to the kitty.", action: "Review" },
    { id: "i2", kind: "split", tone: "sky", title: "Split gift detected", desc: "A KES 12,000 payment from Baraka Wekesa likely covers two KES 6,000 classroom gifts. Bora suggests splitting across two pledges.", action: "Split" },
    { id: "i3", kind: "unmapped", tone: "sand", title: "New narration pattern", desc: "“OFFERING” has appeared five times this week. Teach a rule so future lines land in the Green Fund automatically.", action: "Create rule" }
  ];

  const reconRunSteps = [
    { label: "Ingest statement", desc: "Parsing 186 M-Pesa C2B lines", ms: 850 },
    { label: "Normalise narrations", desc: "Names, phones, receipts and keywords", ms: 950 },
    { label: "Match the ledger", desc: "Exact, fuzzy and probabilistic passes", ms: 1250 },
    { label: "Score confidence", desc: "Writing a reason for every suggestion", ms: 850 },
    { label: "Stage postings", desc: "164 auto-matches ready to post", ms: 650 }
  ];

  ZS.seed = {
    org, user, kpis, revenue7, revenue30, revenue90, channelSplit, recentPayments, channelMeta,
    payments, paylinks, paylinkFeed, members, payouts, bankAccounts, bankTx, recipients, bills,
    recon, insights, reconRunSteps
  };
})();
