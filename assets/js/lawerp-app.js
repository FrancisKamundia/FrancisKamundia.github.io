/* Bora Law ERP — firm workspace runtime: state, seed data, permissions, views, actions. */
(function () {
  "use strict";

  const ZS = window.ZS;
  const { $, $$ } = ZS;
  const esc = ZS.esc;
  const ic = (n, s) => ZS.icon(n, s || 14);
  const KES = n => ZS.money(Math.round(Number(n) || 0));
  const STORE = ZS.store("lawerp", null);
  const SEED_VERSION = 6;

  /* ---------- dates ---------- */
  const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  function iso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function parseISO(s) { const p = String(s).split("-").map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  const TODAY_ISO = iso(TODAY);
  function addDays(base, n) { const d = parseISO(base); d.setDate(d.getDate() + n); return iso(d); }
  function daysFrom(s) { return Math.round((parseISO(s) - TODAY) / 86400000); }
  function fmtD(s) { return parseISO(s).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" }); }
  function fmtShort(s) { return parseISO(s).toLocaleDateString("en-KE", { day: "2-digit", month: "short" }); }
  function ymOf(s) { return String(s || "").slice(0, 7); }
  function monthKey(date, off) {
    const d = new Date(date.getFullYear(), date.getMonth() + (off || 0), 1);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }
  function monthLabel(key) { const p = key.split("-").map(Number); return new Date(p[0], p[1] - 1, 1).toLocaleDateString("en-KE", { month: "short" }); }
  function nowTime() { return new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", hour12: false }); }
  function stamp(dIso) { return fmtD(dIso) + " · " + nowTime(); }
  function h(s) { return esc(s == null ? "" : s); }
  const rand = n => Math.random().toString(36).slice(2, 2 + n).toUpperCase();

  /* ---------- permissions ---------- */
  const ROLES = {
    mp: {
      name: "Managing Partner",
      note: "Full access across every module, trust and firm settings.",
      views: ["*"],
      perms: ["*"]
    },
    partner: {
      name: "Partner",
      note: "All practice and finance modules, accounts, payroll, branches and settings — but not team management.",
      views: ["dashboard", "matters", "clients", "portal", "documents", "calendar", "time", "billing", "trust", "journals", "accounts", "ai", "reports", "hr", "branches", "integrations", "migration", "settings"],
      perms: ["matter.edit", "client.edit", "doc.edit", "cal.edit", "time.edit", "billing.edit", "trust.edit", "journals.edit", "accounts.view", "ai.use", "report.view", "risk.review", "conflict.clear", "wall.manage", "migrate.run", "settings.edit", "portal.manage", "payroll.edit", "branch.manage"]
    },
    advocate: {
      name: "Advocate",
      note: "Matters, clients, documents, portal, calendar, time recording, AI drafting and risk reviews. No billing, trust, journals, accounts or settings.",
      views: ["dashboard", "matters", "clients", "portal", "documents", "calendar", "time", "ai", "reports"],
      perms: ["matter.edit", "client.edit", "doc.edit", "cal.edit", "task.edit", "time.edit", "ai.use", "report.view", "risk.review", "portal.manage"]
    },
    accountant: {
      name: "Accountant",
      note: "Billing, trust, journals, accounts, payroll, branches, time & expenses, reports, migration and client records. No AI tools, documents or settings changes.",
      views: ["dashboard", "clients", "time", "billing", "trust", "journals", "accounts", "reports", "hr", "branches", "migration", "settings"],
      perms: ["time.edit", "billing.edit", "trust.edit", "journals.edit", "accounts.view", "report.view", "client.edit", "migrate.run", "payroll.edit", "branch.manage"]
    },
    clerk: {
      name: "Clerk",
      note: "Matters, clients, documents, calendar and filing. No finance, AI, reports or firm settings.",
      views: ["dashboard", "matters", "clients", "documents", "calendar", "billing"],
      perms: ["matter.edit", "client.edit", "doc.edit", "cal.edit", "task.edit"]
    }
  };
  const ROLE_ORDER = ["mp", "partner", "advocate", "accountant", "clerk"];

  const PERM_ROWS = [
    { label: "Edit matters & clients", perm: "matter.edit" },
    { label: "Upload & version documents", perm: "doc.edit" },
    { label: "Manage hearings, deadlines & tasks", perm: "cal.edit" },
    { label: "Log time & expenses and bill WIP", perm: "time.edit" },
    { label: "Issue invoices & file eTIMS", perm: "billing.edit" },
    { label: "Post trust receipts, payments & interest", perm: "trust.edit" },
    { label: "Post manual journals", perm: "journals.edit" },
    { label: "View statements & reconcile bank", perm: "accounts.view" },
    { label: "Run HR payroll", perm: "payroll.edit" },
    { label: "Manage branches", perm: "branch.manage" },
    { label: "Manage ethical walls", perm: "wall.manage" },
    { label: "Run AI analysis & legal research", perm: "ai.use" },
    { label: "Approve AI output & risk reviews", perm: "risk.review" },
    { label: "View analytics & reports", perm: "report.view" },
    { label: "Run data migration", perm: "migrate.run" },
    { label: "Clear conflict checks", perm: "conflict.clear" },
    { label: "Manage client portal access", perm: "portal.manage" },
    { label: "Change firm settings & integrations", perm: "settings.edit" }
  ];

  const NAV = [
    { group: "Practice", items: [
      { id: "dashboard", label: "Dashboard", icon: "grid" },
      { id: "matters", label: "Matters", icon: "briefcase" },
      { id: "clients", label: "Clients & intake", icon: "users" },
      { id: "portal", label: "Client portal", icon: "share" },
      { id: "documents", label: "Documents", icon: "file" },
      { id: "calendar", label: "Calendar & tasks", icon: "calendar" }
    ] },
    { group: "Finance", items: [
      { id: "time", label: "Time & expenses", icon: "clock" },
      { id: "billing", label: "Billing & eTIMS", icon: "receipt" },
      { id: "trust", label: "Trust accounting", icon: "bank" },
      { id: "journals", label: "Journals & ledger", icon: "book" },
      { id: "accounts", label: "Accounts & statements", icon: "bar-chart" }
    ] },
    { group: "Intelligence", items: [
      { id: "ai", label: "AI legal ops", icon: "sparkles" },
      { id: "reports", label: "Reports", icon: "chart" }
    ] },
    { group: "Firm", items: [
      { id: "hr", label: "HR & payroll", icon: "users" },
      { id: "branches", label: "Branches", icon: "map-pin" },
      { id: "team", label: "Team & roles", icon: "user" },
      { id: "integrations", label: "Integrations", icon: "layers" },
      { id: "migration", label: "Data migration", icon: "database" },
      { id: "settings", label: "Settings", icon: "settings" }
    ] }
  ];

  const STAGES = ["Intake", "Conflict check", "Open", "Work in progress", "Hearing", "Billing", "Closed"];
  const PRACTICES = ["Litigation", "Conveyancing", "Corporate", "Succession", "Employment", "Family", "IP", "Environment", "Tax", "Other"];
  const DOC_TYPES = ["Contract", "Pleading", "Evidence", "Conveyancing", "Policy", "IP", "Correspondence", "Other"];
  const PROSPECT_STAGES = ["New enquiry", "Conflict check", "Proposal sent", "Instruction received"];
  const VAT_RATE = 0.16, WHT_RATE = 0.05;

  const ARRANGEMENTS = ["Hourly", "Fixed fee", "Capped fee", "Retainer", "Contingency"];
  const KYC_STATUS = ["Verified", "Pending", "Expired", "Not started"];
  const KYC_RISK = ["Low", "Medium", "High"];
  const KYC_ID_TYPES = ["National ID", "Passport", "Company registry search", "Certificate of incorporation", "Other"];
  const FILE_LOCATIONS = [
    "Firm records room — Nairobi HQ", "Firm records room — Mombasa office", "Firm records room — Eldoret office",
    "Milimani Commercial Court registry", "ELC Eldoret registry", "With counsel at court", "Client's office", "Archive"
  ];
  const CPD_CATS = ["Litigation", "Conveyancing", "Corporate", "Employment", "Succession", "Ethics & compliance", "Other"];

  const WORKFLOWS = [
    {
      id: "litigation", name: "Litigation — defended claim", practices: ["Litigation"],
      steps: [
        { title: "Draft and file plaint with verifying affidavit", type: "task", days: 3 },
        { title: "Serve summons on the defendant", type: "task", days: 10 },
        { title: "Confirm memorandum of appearance filed", type: "task", days: 17 },
        { title: "File reply to defence and defence to counterclaim", type: "task", days: 24 },
        { title: "Prepare and file paginated hearing bundle", type: "deadline", days: 30 },
        { title: "Set matter down for hearing", type: "deadline", days: 37 }
      ]
    },
    {
      id: "conveyancing", name: "Conveyancing — purchase and transfer", practices: ["Conveyancing"],
      steps: [
        { title: "Obtain official search and title documents", type: "task", days: 2 },
        { title: "Apply for Land Control Board consent", type: "task", days: 7 },
        { title: "Obtain stamp duty assessment", type: "deadline", days: 14 },
        { title: "Pay stamp duty and lodge transfer for registration", type: "task", days: 21 },
        { title: "Confirm registration and issue completion report", type: "task", days: 30 }
      ]
    },
    {
      id: "employment", name: "Employment — policy and handbook", practices: ["Employment"],
      steps: [
        { title: "Collect current contracts, policies and staff list", type: "task", days: 3 },
        { title: "Draft or revise handbook and disciplinary procedure", type: "task", days: 10 },
        { title: "Send draft to client for comment", type: "task", days: 14 },
        { title: "Incorporate comments and finalise documents", type: "task", days: 21 },
        { title: "Deliver signed documents and briefing note", type: "deadline", days: 28 }
      ]
    },
    {
      id: "succession", name: "Succession — grant of representation", practices: ["Succession", "Family"],
      steps: [
        { title: "Collect death certificate, ID and estate documents", type: "task", days: 2 },
        { title: "Draft petition for letters of administration", type: "task", days: 7 },
        { title: "File petition and supporting affidavits", type: "deadline", days: 14 },
        { title: "Publish notice of petition in the Gazette", type: "task", days: 21 },
        { title: "Attend mention for directions", type: "deadline", days: 35 }
      ]
    }
  ];

  const PRECEDENTS = [
    {
      id: "pr1", name: "Engagement letter — retainer", type: "Correspondence", practice: "General",
      desc: "Client care and engagement letter confirming scope, fees, client money handling and who has conduct.",
      body: "{{FIRM}}\n{{ADDRESS}}\n\n{{DATE}}\n\n{{CONTACT}}\n{{CLIENT}}\n{{CLIENT_ADDRESS}}\n\nDear {{CONTACT}},\n\nRE: ENGAGEMENT FOR {{MATTER_TITLE}} ({{MATTER_ID}})\n\nThank you for instructing {{FIRM}}. This letter confirms the terms on which we act for {{CLIENT}} in this matter.\n\n1. Scope. We are instructed in connection with the {{PRACTICE}} matter described as {{MATTER_TITLE}}. Any work outside that scope will be confirmed with you in writing before it is undertaken.\n\n2. Fees and disbursements. Our fee estimate for the matter is KES {{FEE}}. Disbursements such as court filing fees, search fees and stamp duty are payable in addition and will be billed as disbursements. Invoices are payable within 14 days of the date of the invoice.\n\n3. Client money. Any funds held for you will be kept in the firm's client account and applied only to fees and disbursements you have approved.\n\n4. Reporting. Your matter is handled by {{ADVOCATE}}, who will keep you informed of material developments.\n\n5. File and documents. Your file and documents are kept in line with the firm's records policy and will be returned or archived at the end of the engagement.\n\nPlease sign and return the enclosed copy to confirm your agreement to these terms.\n\nYours faithfully,\n\n{{ADVOCATE}}\nFor {{FIRM}}"
    },
    {
      id: "pr2", name: "Letter of demand", type: "Correspondence", practice: "Litigation",
      desc: "Formal demand before proceedings, giving the recipient a deadline to pay or perform.",
      body: "{{FIRM}}\n{{ADDRESS}}\n\n{{DATE}}\n\nTo: {{ADVERSE}}\n\nRE: DEMAND FOR PAYMENT AND PERFORMANCE — {{MATTER_TITLE}} ({{MATTER_ID}})\n\nWe write on the instructions of {{CLIENT}}.\n\nWe are instructed that, in connection with {{MATTER_TITLE}}, you have failed, refused or neglected to [set out the outstanding payment, obligation or breach, with dates and amounts].\n\nDemand is hereby made that you, within fourteen (14) days of the date of this letter:\n\n(a) pay the sum of KES [amount] together with interest at the agreed rate; and\n\n(b) perform the obligations set out above.\n\nTake notice that if you fail to comply with this demand within the time stated, our client has instructed us to commence legal proceedings against you at your own risk as to costs, without further reference to you.\n\nAll correspondence regarding this matter should be addressed to the undersigned. This letter is written without prejudice to our client's rights and remedies.\n\nYours faithfully,\n\n{{ADVOCATE}}\nFor {{FIRM}}"
    },
    {
      id: "pr3", name: "Witness statement", type: "Pleading", practice: "Litigation",
      desc: "Litigation witness statement shell with title, case details and numbered-paragraph structure.",
      body: "IN THE {{COURT}}\nCASE NO. {{CASE_NO}}\n\nBETWEEN\n\n{{CLIENT}} ............................................. PLAINTIFF\n\nAND\n\n{{ADVERSE}} ............................................. DEFENDANT\n\nWITNESS STATEMENT OF [WITNESS NAME]\n\nI, [WITNESS NAME] of [ADDRESS], do hereby state as follows:\n\n1. I am an adult of sound mind and a [ROLE] of {{CLIENT}} (\"the Plaintiff\"). I am duly authorised to make this statement from facts within my own knowledge, save where otherwise stated.\n\n2. The facts set out below relate to the matter of {{MATTER_TITLE}} and are true to the best of my knowledge, information and belief.\n\n3. [Set out the events in numbered paragraphs in chronological order, with dates, amounts and the documents relied on.]\n\n4. I make this statement in support of the Plaintiff's case and in response to the Defendant's statement of defence.\n\nSigned: ............................................\nDate: {{DATE}}\n\nDrawn and filed by: {{FIRM}}, Advocates\nServed on: {{ADVERSE}} and their advocates on record."
    },
    {
      id: "pr4", name: "Board resolution in writing", type: "Contract", practice: "Corporate",
      desc: "Director's written resolution authorising the instruction of the firm and a named signatory.",
      body: "{{CLIENT}}\n(THE COMPANY)\n\nWRITTEN RESOLUTION OF THE DIRECTORS\n\nPursuant to [article or clause reference], the directors of {{CLIENT}} pass the following resolution by unanimous written consent on {{DATE}}:\n\n1. AUTHORITY TO INSTRUCT ADVOCATES. That the Company instructs {{FIRM}} to act in the matter of {{MATTER_TITLE}} ({{MATTER_ID}}) on the terms of the engagement letter presented to the directors.\n\n2. AUTHORISED SIGNATORY. That [NAME], [TITLE], be and is hereby authorised to sign all documents and give instructions on behalf of the Company in connection with the matter.\n\n3. FILING. That a copy of this resolution be placed on the Company's minute file and on the advocates' matter file.\n\nSigned: ............................................\nDirector: [NAME]\nDate: {{DATE}}"
    },
    {
      id: "pr5", name: "Notice of disciplinary hearing", type: "Correspondence", practice: "Employment",
      desc: "Notice to an employee setting out the allegation, hearing details and right to be accompanied.",
      body: "{{FIRM}}\n{{ADDRESS}}\n\n{{DATE}}\n\nPRIVATE AND CONFIDENTIAL\n\nTo: [EMPLOYEE NAME]\n[ADDRESS OR DEPARTMENT]\n\nRE: NOTICE OF DISCIPLINARY HEARING — {{CLIENT}}\n\nWe write on behalf of {{CLIENT}} (\"the Employer\").\n\nA disciplinary allegation has been raised against you in connection with [describe the allegation clearly, with the date, place and any incident reference].\n\nYou are required to attend a disciplinary hearing on [date] at [time] at [venue]. The hearing will be conducted in accordance with the Employment Act, 2007 and the Employer's disciplinary procedure.\n\nYou have the right to be accompanied by a fellow employee or a union representative of your choice, to present your case and to call relevant evidence. Please confirm your attendance and the name of any representative at least two clear days before the hearing.\n\nYours faithfully,\n\n{{ADVOCATE}}\nFor {{FIRM}}"
    }
  ];


  const COA = [
    { code: "1000", name: "Bank — Trust", type: "Asset" },
    { code: "1010", name: "Bank — Operating", type: "Asset" },
    { code: "1200", name: "Accounts receivable", type: "Asset" },
    { code: "2000", name: "Client trust liabilities", type: "Liability" },
    { code: "2100", name: "VAT payable (16%)", type: "Liability" },
    { code: "2200", name: "PAYE payable", type: "Liability" },
    { code: "2210", name: "NSSF payable", type: "Liability" },
    { code: "2220", name: "SHIF payable", type: "Liability" },
    { code: "2230", name: "Housing levy payable", type: "Liability" },
    { code: "2250", name: "Net salaries payable", type: "Liability" },
    { code: "3000", name: "Partners' capital", type: "Equity" },
    { code: "4000", name: "Legal fees income", type: "Income" },
    { code: "4100", name: "Disbursement recovery", type: "Income" },
    { code: "5000", name: "Staff costs", type: "Expense" },
    { code: "5100", name: "Rent & utilities", type: "Expense" },
    { code: "5200", name: "eTIMS & platform fees", type: "Expense" }
  ];

  /* ---------- seed ---------- */
  function seed() {
    const day = off => addDays(TODAY_ISO, off);
    const firm = {
      name: "Wanjiru & Associates Advocates",
      domain: "wanjiru.bora.demo",
      kraPin: "P051234567X",
      email: "desk@wanjiru.co.ke",
      phone: "+254 720 114 552",
      address: "3rd Floor, Westpark Suites, Ojijo Road, Nairobi",
      plan: "Professional",
      etimsEnabled: true,
      etimsBranch: "00",
      etimsDevice: "BSL-4471"
    };

    const branches = [
      { id: "br1", name: "Nairobi HQ", city: "Nairobi", address: "3rd Floor, Westpark Suites, Ojijo Road", opened: "2014", manager: "wanjiru" },
      { id: "br2", name: "Mombasa office", city: "Mombasa", address: "Nyali Business Park, Links Road", opened: "2021", manager: "kiprop" },
      { id: "br3", name: "Eldoret office", city: "Eldoret", address: "Kenyatta Street, Eldoret CBD", opened: "2024", manager: "ochieng" }
    ];

    const staff = [
      { id: "st1", slug: "wanjiru", name: "Adv. Wanjiru Kamau", role: "mp", email: "wanjiru@wanjiru.co.ke", since: "2014", branch: "br1", gross: 350000, rate: 18000 },
      { id: "st2", slug: "ochieng", name: "Brian Ochieng", role: "partner", email: "brian@wanjiru.co.ke", since: "2017", branch: "br1", gross: 280000, rate: 15000 },
      { id: "st3", slug: "njeri", name: "Grace Njeri", role: "advocate", email: "grace@wanjiru.co.ke", since: "2019", branch: "br1", gross: 150000, rate: 9000 },
      { id: "st4", slug: "kiprop", name: "Daniel Kiprop", role: "advocate", email: "daniel@wanjiru.co.ke", since: "2022", branch: "br2", gross: 135000, rate: 8500 },
      { id: "st5", slug: "muthoni", name: "Muthoni Waweru", role: "clerk", email: "muthoni@wanjiru.co.ke", since: "2021", branch: "br1", gross: 65000, rate: 2500 },
      { id: "st6", slug: "otieno", name: "Peter Otieno", role: "accountant", email: "peter@wanjiru.co.ke", since: "2020", branch: "br1", gross: 140000, rate: 4000 }
    ];

    const clients = [
      { id: "c1", name: "Mwangi Holdings Ltd", type: "Corporate", contact: "James Mwangi", email: "james@mwangiholdings.co.ke", phone: "+254 722 301 440", kra: "P051002341K", since: day(-420), address: "Karen Office Park, Nairobi" },
      { id: "c2", name: "Achieng Wanjiru", type: "Individual", contact: "Achieng Wanjiru", email: "achieng.w@gmail.com", phone: "+254 711 880 224", kra: "", since: day(-260), address: "South B, Nairobi" },
      { id: "c3", name: "Sahara Logistics Ltd", type: "Corporate", contact: "Fatuma Noor", email: "ops@saharalogistics.co.ke", phone: "+254 733 510 908", kra: "P051882310M", since: day(-610), address: "Mombasa Road, Nairobi" },
      { id: "c4", name: "Joseph Kariuki", type: "Individual", contact: "Joseph Kariuki", email: "j.kariuki@yahoo.com", phone: "+254 705 442 119", kra: "", since: day(-140), address: "Kikuyu, Kiambu" },
      { id: "c5", name: "Rift Valley Dairy Co-op", type: "Cooperative", contact: "Daniel Cheruiyot", email: "manager@rvdc.co.ke", phone: "+254 741 221 776", kra: "P051770014D", since: day(-95), address: "Eldoret, Uasin Gishu" },
      { id: "c6", name: "Ali Hassan", type: "Individual", contact: "Ali Hassan", email: "ali.hassan@outlook.com", phone: "+254 719 603 288", kra: "", since: day(-40), address: "Nyali, Mombasa" }
    ];
    clients[1].name = "Achieng Wanjiru";
    const kycSeed = {
      c1: { status: "Verified", idType: "Company registry search", idNumber: "Registry search and KRA PIN on file", risk: "Low", pep: false, beneficialOwners: "James Mwangi — 100% shareholder", sourceOfFunds: "Retained earnings and bank financing", verifiedAt: day(-300), expiresAt: day(65), notes: "Annual review due before the next financial year." },
      c2: { status: "Verified", idType: "National ID", idNumber: "Certified copy on file (number masked)", risk: "Low", pep: false, beneficialOwners: "—", sourceOfFunds: "Salary and savings", verifiedAt: day(-200), expiresAt: day(165), notes: "" },
      c3: { status: "Verified", idType: "Company registry search", idNumber: "Registry search and KRA PIN on file", risk: "Medium", pep: false, beneficialOwners: "Fatuma Noor — 60%; Hassan Noor — 40%", sourceOfFunds: "Freight revenue and asset finance", verifiedAt: day(-180), expiresAt: day(20), notes: "Enhanced due diligence — cross-border haulage payments." },
      c4: { status: "Pending", idType: "National ID", idNumber: "Awaiting certified copy", risk: "Low", pep: false, beneficialOwners: "—", sourceOfFunds: "Not yet recorded", verifiedAt: "", expiresAt: "", notes: "Certified ID awaited from client." },
      c5: { status: "Verified", idType: "Certificate of incorporation", idNumber: "Certificate and officials' IDs on file", risk: "Low", pep: false, beneficialOwners: "Co-operative members (no controlling shareholder)", sourceOfFunds: "Milk sales revenue", verifiedAt: day(-90), expiresAt: day(120), notes: "" },
      c6: { status: "Verified", idType: "Passport", idNumber: "Certified copy on file (number masked)", risk: "Medium", pep: false, beneficialOwners: "—", sourceOfFunds: "Business income", verifiedAt: day(-400), expiresAt: day(-15), notes: "Review overdue — refresh before new instructions." }
    };
    clients.forEach(c => { c.kyc = kycSeed[c.id] || { status: "Not started", idType: "National ID", idNumber: "", risk: "Low", pep: false, beneficialOwners: "", sourceOfFunds: "", verifiedAt: "", expiresAt: "", notes: "" }; });

    const matters = [
      {
        id: "M-2026-028", client: "c4", title: "Mining licence objection — Kwale", practice: "Environment", stage: "Conflict check",
        advocate: "wanjiru", opened: day(-12), fee: 290000, cost: 15000, adverse: ["Sahara Logistics Ltd"], court: null, branch: "br1",
        description: "Objection to a prospecting licence over land at Ukunda; adverse party is an existing firm client, so the conflict check must be cleared before work starts.",
        filings: []
      },
      {
        id: "M-2026-032", client: "c3", title: "Fleet lease master agreement", practice: "Corporate", stage: "Closed",
        advocate: "wanjiru", opened: day(-120), fee: 520000, cost: 40000, adverse: [], court: null, branch: "br1",
        description: "Master operating lease for a 24-truck fleet, including registration, insurance and maintenance schedules. Completed and invoiced.",
        filings: []
      },
      {
        id: "M-2026-036", client: "c4", title: "Land purchase — title search & transfer", practice: "Conveyancing", stage: "Billing",
        advocate: "njeri", opened: day(-46), fee: 150000, cost: 12000, adverse: [], court: null, branch: "br1",
        description: "Purchase of LR 209/1448, Kikuyu. Official search, Land Control Board consent, stamp duty and registration of the transfer.",
        filings: []
      },
      {
        id: "M-2026-039", client: "c2", title: "Probate & letters of administration", practice: "Succession", stage: "Billing",
        advocate: "njeri", opened: day(-58), fee: 240000, cost: 18000, adverse: [], court: { name: "Family Division, High Court at Nairobi", caseNo: "PD 88/2026" }, branch: "br1",
        description: "Petition for letters of administration in respect of the estate of the late Samuel Wanjiru; include the matrimonial home and two bank accounts.",
        filings: [
          { id: "f1", date: day(-31), title: "Petition for letters of administration filed", ref: "PD 88/2026" },
          { id: "f2", date: day(-12), title: "Affidavit in support of confirmation filed", ref: "PD 88/2026" }
        ]
      },
      {
        id: "M-2026-041", client: "c1", title: "Lease review — Westlands tower", practice: "Conveyancing", stage: "Work in progress",
        advocate: "wanjiru", opened: day(-19), fee: 180000, cost: 10000, adverse: [], court: null, branch: "br1",
        description: "Review and negotiate a six-year commercial lease for floors 4 to 6 of the Westlands tower, including rent review and service charge.",
        filings: []
      },
      {
        id: "M-2026-044", client: "c1", title: "Shareholder dispute — Kijani Agritech", practice: "Litigation", stage: "Hearing",
        advocate: "ochieng", opened: day(-74), fee: 650000, cost: 35000, adverse: ["Paul Njoroge"], court: { name: "Milimani Commercial Court", caseNo: "COMM/1245/2026" }, branch: "br1",
        description: "Acting for the majority shareholder in a dispute over a share transfer, board composition and unpaid dividends.",
        filings: [
          { id: "f3", date: day(-40), title: "Plaint and verifying affidavit filed", ref: "COMM/1245/2026" },
          { id: "f4", date: day(-21), title: "Statement of defence and counterclaim served", ref: "COMM/1245/2026" },
          { id: "f5", date: day(-6), title: "Reply to defence and defence to counterclaim filed", ref: "COMM/1245/2026" }
        ]
      },
      {
        id: "M-2026-045", client: "c5", title: "Milk supply contract dispute", practice: "Litigation", stage: "Hearing",
        advocate: "ochieng", opened: day(-52), fee: 380000, cost: 22000, adverse: ["Chepkoilel Dairies Ltd"], court: { name: "Environment and Land Court, Eldoret", caseNo: "ELC 22/2026" }, branch: "br3",
        description: "Claim for unpaid milk deliveries and wrongful termination of a supply contract; the defendant counterclaims for breach of quality standards.",
        filings: [
          { id: "f6", date: day(-28), title: "Plaint filed", ref: "ELC 22/2026" },
          { id: "f7", date: day(-10), title: "Defence and counterclaim served", ref: "ELC 22/2026" }
        ]
      },
      {
        id: "M-2026-047", client: "c3", title: "Debt recovery — 14 unpaid invoices", practice: "Litigation", stage: "Work in progress",
        advocate: "kiprop", opened: day(-33), fee: 420000, cost: 20000, adverse: ["Tandaza Traders Ltd"], court: { name: "Chief Magistrate's Court, Milimani", caseNo: "CMCC 4410/2026" }, branch: "br2",
        description: "Recovery of KES 3.4M in haulage invoices; letter of demand, plaint and an application for attachment before judgment.",
        filings: [
          { id: "f8", date: day(-15), title: "Plaint filed", ref: "CMCC 4410/2026" }
        ]
      },
      {
        id: "M-2026-049", client: "c5", title: "Employee handbook & disciplinary policy", practice: "Employment", stage: "Open",
        advocate: "ochieng", opened: day(-10), fee: 300000, cost: 8000, adverse: [], court: null, branch: "br3",
        description: "Draft a staff handbook covering leave, disciplinary procedure, grievances and separation, aligned with the Employment Act 2007.",
        filings: []
      },
      {
        id: "M-2026-050", client: "c6", title: "Trademark registration — 'Bahari'", practice: "IP", stage: "Open",
        advocate: "njeri", opened: day(-6), fee: 210000, cost: 15000, adverse: [], court: null, branch: "br2",
        description: "Search, class selection and filing of the 'Bahari' word and device mark with the Kenya Industrial Property Institute.",
        filings: []
      },
      {
        id: "M-2026-051", client: "c2", title: "Maintenance review — family court", practice: "Family", stage: "Intake",
        advocate: "kiprop", opened: day(-2), fee: 120000, cost: 5000, adverse: ["Kevin Omondi"], court: null, branch: "br1",
        description: "Review of a child maintenance order; client seeks variation following a change in the respondent's income.",
        filings: []
      }
    ];
    matters[0].cleared = false;
    matters.find(x => x.id === "M-2026-045").walls = ["njeri"];
    matters.find(x => x.id === "M-2026-045").wallNote = "Screened at the client's request — Grace Njeri is conflicted out; Brian Ochieng has sole conduct.";

    const arrangementSeed = {
      "M-2026-028": "Capped fee", "M-2026-032": "Fixed fee", "M-2026-036": "Fixed fee", "M-2026-039": "Hourly",
      "M-2026-041": "Hourly", "M-2026-044": "Hourly", "M-2026-045": "Hourly", "M-2026-047": "Contingency",
      "M-2026-049": "Fixed fee", "M-2026-050": "Fixed fee", "M-2026-051": "Retainer"
    };
    matters.forEach(m => {
      m.arrangement = arrangementSeed[m.id] || "Hourly";
      m.budget = m.fee;
      m.file = { location: "Firm records room — Nairobi HQ", holder: "Muthoni Waweru", at: m.opened };
      m.fileMoves = [];
    });
    const m44 = matters.find(x => x.id === "M-2026-044");
    m44.workflow = "litigation";
    m44.workflowAt = day(-40);
    m44.file = { location: "Firm records room — Nairobi HQ", holder: "Muthoni Waweru", at: day(-1) };
    m44.fileMoves = [
      { at: day(-4), from: "Firm records room — Nairobi HQ", to: "Milimani Commercial Court registry", by: "muthoni", note: "Mention bundle filed at the registry" },
      { at: day(-1), from: "Milimani Commercial Court registry", to: "Firm records room — Nairobi HQ", by: "ochieng", note: "Collected after the mention" }
    ];
    const m45 = matters.find(x => x.id === "M-2026-045");
    m45.file = { location: "ELC Eldoret registry", holder: "Daniel Kiprop", at: day(-3) };
    m45.fileMoves = [
      { at: day(-3), from: "Firm records room — Eldoret office", to: "ELC Eldoret registry", by: "kiprop", note: "Hearing preparation — ELC 22/2026" }
    ];
    const m36 = matters.find(x => x.id === "M-2026-036");
    m36.file = { location: "Firm records room — Nairobi HQ", holder: "Grace Njeri", at: day(-5) };
    m36.fileMoves = [
      { at: day(-5), from: "Firm records room — Nairobi HQ", to: "Firm records room — Nairobi HQ", by: "njeri", note: "Pulled for official search and transfer drafting" }
    ];
    const m47 = matters.find(x => x.id === "M-2026-047");
    m47.file = { location: "Firm records room — Mombasa office", holder: "Daniel Kiprop", at: day(-8) };
    m47.fileMoves = [
      { at: day(-8), from: "Firm records room — Nairobi HQ", to: "Firm records room — Mombasa office", by: "muthoni", note: "Transferred to the Mombasa office for client review" }
    ];

    const deadlines = [
      { id: "dl1", title: "Mention", matterId: "M-2026-044", kind: "Hearing", date: day(4), court: "Milimani Commercial Court · COMM/1245/2026" },
      { id: "dl2", title: "Hearing", matterId: "M-2026-045", kind: "Hearing", date: day(2), court: "ELC Eldoret · ELC 22/2026" },
      { id: "dl3", title: "File witness statement", matterId: "M-2026-044", kind: "Deadline", date: day(1), court: "" },
      { id: "dl4", title: "Mention", matterId: "M-2026-039", kind: "Hearing", date: day(14), court: "Family Division · PD 88/2026" },
      { id: "dl5", title: "Mention", matterId: "M-2026-047", kind: "Hearing", date: day(7), court: "Milimani · CMCC 4410/2026" },
      { id: "dl6", title: "Reply to defence", matterId: "M-2026-047", kind: "Deadline", date: day(7), court: "" },
      { id: "dl7", title: "Land Control Board consent", matterId: "M-2026-036", kind: "Deadline", date: day(30), court: "" },
      { id: "dl8", title: "Trademark opposition window closes", matterId: "M-2026-050", kind: "Deadline", date: day(26), court: "" },
      { id: "dl9", title: "Annual practising certificate renewal (LSK)", matterId: null, kind: "Deadline", date: day(21), court: "" },
      { id: "dl10", title: "Tender closing — Nakuru County legal panel", matterId: null, kind: "Tender", date: day(6), court: "" },
      { id: "dl11", title: "File written submissions", matterId: "M-2026-039", kind: "Deadline", date: day(5), court: "" },
      { id: "dl12", title: "File further list of documents", matterId: "M-2026-041", kind: "Deadline", date: day(-1), court: "" }
    ];

    const tasks = [
      { id: "t1", title: "Draft witness statement — Rift Valley Dairy", matterId: "M-2026-045", assignee: "ochieng", due: day(1), status: "In progress" },
      { id: "t2", title: "Obtain official search — LR 209/1448", matterId: "M-2026-036", assignee: "njeri", due: day(-1), status: "To do" },
      { id: "t3", title: "Raise eTIMS invoice for Mwangi Holdings", matterId: "M-2026-041", assignee: "otieno", due: day(2), status: "To do" },
      { id: "t4", title: "Complete conflict check — mining licence objection", matterId: "M-2026-028", assignee: "muthoni", due: day(1), status: "To do" },
      { id: "t5", title: "File written submissions — PD 88/2026", matterId: "M-2026-039", assignee: "njeri", due: day(5), status: "Done" },
      { id: "t6", title: "November trust reconciliation", matterId: null, assignee: "otieno", due: day(3), status: "To do" },
      { id: "t7", title: "Prepare mention bundle — COMM/1245/2026", matterId: "M-2026-044", assignee: "muthoni", due: day(3), status: "In progress" },
      { id: "t8", title: "Draft and file plaint with verifying affidavit", matterId: "M-2026-044", assignee: "ochieng", due: day(-40), status: "Done", workflow: "litigation" },
      { id: "t9", title: "Serve summons on the defendant", matterId: "M-2026-044", assignee: "ochieng", due: day(-33), status: "Done", workflow: "litigation" },
      { id: "t10", title: "Confirm memorandum of appearance filed", matterId: "M-2026-044", assignee: "ochieng", due: day(-26), status: "Done", workflow: "litigation" },
      { id: "t11", title: "File reply to defence and defence to counterclaim", matterId: "M-2026-044", assignee: "ochieng", due: day(-4), status: "Done", workflow: "litigation" },
      { id: "t12", title: "Prepare and file paginated hearing bundle", matterId: "M-2026-044", assignee: "muthoni", due: day(3), status: "In progress", workflow: "litigation" },
      { id: "t13", title: "Set matter down for hearing", matterId: "M-2026-044", assignee: "ochieng", due: day(7), status: "To do", workflow: "litigation" }
    ];

    const docs = [
      {
        id: "doc1", name: "Lease_review_Westlands_v3.docx", matterId: "M-2026-041", type: "Contract", version: 3, owner: "njeri", date: day(-2), size: "248 KB", shared: true, sharedAt: day(-1),
        text: "Commercial lease for floors 4-6, Westlands tower. Term 6 years with a rent review after 3 years. Service charge capped at 12% of base rent with landlord to provide a certified annual account. Break clause at year 4 on six months' notice with two months' rent as penalty. Tenant to pay VAT and stamp duty. No restriction on subletting within the group. Governing law: Kenya. Landlord's agent: Mount Kenya Property Management Ltd. Tenant contact: James Mwangi, +254 722 301 440, KRA PIN P051002341K.",
        versions: [
          { v: 1, at: day(-9), by: "njeri", note: "First draft received from the landlord's agent" },
          { v: 2, at: day(-5), by: "njeri", note: "Rent review and break clause commented" },
          { v: 3, at: day(-2), by: "njeri", note: "Service charge cap inserted; ready for client review" }
        ],
        activity: [
          { at: day(-9), by: "njeri", text: "Uploaded version 1" },
          { at: day(-5), by: "njeri", text: "Uploaded version 2" },
          { at: day(-2), by: "njeri", text: "Uploaded version 3" },
          { at: day(-1), by: "wanjiru", text: "Viewed" }
        ]
      },
      {
        id: "doc2", name: "Witness_statement_Nakuru_Dairy.docx", matterId: "M-2026-045", type: "Pleading", version: 1, owner: "ochieng", date: day(-4), size: "96 KB", shared: false,
        text: "Witness statement of Daniel Cheruiyot, general manager of Rift Valley Dairy Co-op. The co-op supplied 18,400 litres of milk between January and August under the 2024 supply agreement. Chepkoilel Dairies Ltd withheld payment for the final three deliveries. The witness states that the co-op delivered milk at 3.8% butterfat and that rejection notices were raised after 14 days, outside the 48-hour window in clause 9.",
        versions: [{ v: 1, at: day(-4), by: "ochieng", note: "Initial draft from client interview notes" }],
        activity: [{ at: day(-4), by: "ochieng", text: "Uploaded version 1" }]
      },
      {
        id: "doc3", name: "Kijani_Agritech_Shareholders_Agreement_2019.pdf", matterId: "M-2026-044", type: "Contract", version: 2, owner: "wanjiru", date: day(-30), size: "1.2 MB", shared: true, sharedAt: day(-48),
        text: "Shareholders agreement dated 14 March 2019 between James Mwangi, Paul Njoroge and Kijani Agritech Ltd. Clause 7 reserves board approval for any transfer of more than 5% of shares. Clause 11 provides pre-emption rights to existing shareholders. Clause 19 provides for deadlock to be referred to a sole expert. The agreement is governed by Kenyan law and disputes go to arbitration in Nairobi.",
        versions: [
          { v: 1, at: day(-48), by: "wanjiru", note: "Executed copy received from client" },
          { v: 2, at: day(-30), by: "wanjiru", note: "Clause 11 annotated for the plaint" }
        ],
        activity: [{ at: day(-48), by: "wanjiru", text: "Uploaded version 1" }, { at: day(-30), by: "wanjiru", text: "Uploaded version 2" }]
      },
      {
        id: "doc4", name: "Title_Search_LR_209_1448.pdf", matterId: "M-2026-036", type: "Conveyancing", version: 1, owner: "njeri", date: day(-12), size: "410 KB", shared: true, sharedAt: day(-11),
        text: "Official search dated 3rd December in respect of LR 209/1448, Kikuyu. Registered proprietor: Margaret Wambui Githinji. Tenure: freehold. Encumbrances: charge in favour of Equity Bank Kenya Ltd registered 2018, to be discharged on completion. No cautions or restrictions. Land Control Board consent required as the land is agricultural.",
        versions: [{ v: 1, at: day(-12), by: "njeri", note: "Official search from lands registry" }],
        activity: [{ at: day(-12), by: "njeri", text: "Uploaded version 1" }]
      },
      {
        id: "doc5", name: "Sahara_Logistics_Invoice_Schedule.xlsx", matterId: "M-2026-047", type: "Evidence", version: 1, owner: "kiprop", date: day(-8), size: "64 KB", shared: false,
        text: "Schedule of 14 unpaid haulage invoices issued by Sahara Logistics Ltd to Tandaza Traders Ltd between February and June. Each invoice is signed for by the recipient's depot clerk. Total principal KES 3,412,000. Deliveries were made to the Nakuru and Eldoret depots. Some proof-of-delivery notes are unsigned and one invoice duplicates delivery note DN-2291.",
        versions: [{ v: 1, at: day(-8), by: "kiprop", note: "Client schedule with proof-of-delivery notes" }],
        activity: [{ at: day(-8), by: "kiprop", text: "Uploaded version 1" }]
      },
      {
        id: "doc6", name: "Employee_Handbook_Draft.docx", matterId: "M-2026-049", type: "Policy", version: 2, owner: "ochieng", date: day(-3), size: "180 KB", shared: true, sharedAt: day(-3),
        text: "Rift Valley Dairy Co-op employee handbook. Section 4 covers leave (21 working days annual leave, maternity leave of three months, paternity leave of two weeks). Section 9 sets out disciplinary procedure: a written notice of allegations, a hearing within 7 days and a right to be accompanied by a fellow employee. Section 10 lists summary dismissal grounds drawn from section 44 of the Employment Act 2007.",
        versions: [
          { v: 1, at: day(-8), by: "ochieng", note: "First draft from the client's old HR manual" },
          { v: 2, at: day(-3), by: "ochieng", note: "Disciplinary procedure aligned to s.41 and s.44" }
        ],
        activity: [{ at: day(-8), by: "ochieng", text: "Uploaded version 1" }, { at: day(-3), by: "ochieng", text: "Uploaded version 2" }]
      },
      {
        id: "doc7", name: "Bahari_Trademark_Search_Report.pdf", matterId: "M-2026-050", type: "IP", version: 1, owner: "njeri", date: day(-5), size: "520 KB", shared: false,
        text: "KIPI trademark search report for 'Bahari' in class 43 (restaurant and hospitality services). No identical mark on the register. Two similar marks: 'Bahari Beach Hotel' in class 43 and 'Bahari Ltd' in class 39. The report recommends filing the word mark with a device element and disclaiming the word 'beach'.",
        versions: [{ v: 1, at: day(-5), by: "njeri", note: "KIPI search report" }],
        activity: [{ at: day(-5), by: "njeri", text: "Uploaded version 1" }]
      }
    ];

    const mkEt = (control, invId, total, dateStr) => ({
      control, at: fmtD(dateStr),
      payload: "KRA|" + firm.kraPin + "|" + invId + "|" + Math.round(total) + "|" + control
    });

    const invoices = [
      {
        id: "INV-2026-104", client: "c6", matterId: "M-2026-050", branch: "br2", vat: true, status: "issued", date: day(-27), due: day(-15),
        lines: [{ desc: "Trademark search and filing", qty: 1, rate: 70000 }],
        etims: mkEt("KRA2026111877003", "INV-2026-104", 81200, day(-27)),
        payments: [{ id: "QK2B8X4D9E", method: "Bank transfer", amount: 81200, date: day(-21), at: fmtD(day(-21)) + " · 14:12" }]
      },
      {
        id: "INV-2026-115", client: "c3", matterId: "M-2026-032", branch: "br1", vat: true, status: "issued", date: day(-17), due: day(-8),
        lines: [{ desc: "Fleet lease master agreement", qty: 1, rate: 400000 }, { desc: "Registration and stamping (disbursement)", qty: 1, rate: 60000 }],
        etims: mkEt("KRA2026112811234", "INV-2026-115", 533600, day(-17)),
        payments: [{ id: "QK7F2M9A1C", method: "M-PESA STK Push", amount: 533600, date: day(-14), at: fmtD(day(-14)) + " · 11:38" }]
      },
      {
        id: "INV-2026-118", client: "c1", matterId: "M-2026-041", branch: "br1", vat: true, status: "issued", date: day(-13), due: day(1),
        lines: [{ desc: "Drafting and negotiating lease", qty: 1, rate: 120000 }, { desc: "Title and encumbrance search", qty: 1, rate: 20000 }],
        etims: mkEt("KRA2026120288741", "INV-2026-118", 162400, day(-13)),
        payments: []
      },
      {
        id: "INV-2026-121", client: "c2", matterId: "M-2026-039", branch: "br1", vat: true, status: "issued", date: day(-10), due: day(-5),
        lines: [{ desc: "Probate petition drafting", qty: 1, rate: 80000 }],
        etims: mkEt("KRA2026120588015", "INV-2026-121", 92800, day(-10)),
        payments: []
      },
      {
        id: "INV-2026-124", client: "c5", matterId: "M-2026-045", branch: "br3", vat: true, status: "proforma", date: day(-3), due: day(30),
        lines: [{ desc: "Drafting witness statements", qty: 1, rate: 60000 }],
        etims: null, payments: []
      },
      {
        id: "INV-2026-126", client: "c4", matterId: "M-2026-036", branch: "br1", vat: true, status: "issued", date: day(-1), due: day(29),
        lines: [{ desc: "Transfer and registration", qty: 1, rate: 90000 }, { desc: "Stamp duty disbursement", qty: 1, rate: 45000 }],
        etims: mkEt("KRA2026121410092", "INV-2026-126", 156600, day(-1)),
        payments: []
      }
    ];

    const trustTxs = [
      { id: "TR-0001", date: day(-19), client: "c3", type: "Receipt", desc: "Retainer — fleet lease matter", amount: 150000, ref: "Bank transfer", cleared: true },
      { id: "TR-0002", date: day(-16), client: "c3", type: "Payment", desc: "Transfer to office — fees INV-2026-115", amount: 85000, ref: "Office transfer", cleared: true },
      { id: "TR-0003", date: day(-9), client: "c1", type: "Receipt", desc: "Retainer — lease review", amount: 30000, ref: "M-PESA", cleared: true },
      { id: "TR-0004", date: day(-7), client: "c2", type: "Receipt", desc: "Deposit — probate disbursements", amount: 25000, ref: "Bank transfer", cleared: true },
      { id: "TR-0005", date: day(-6), client: "c4", type: "Receipt", desc: "Funds for stamp duty and registration", amount: 115500, ref: "Bank transfer", cleared: true },
      { id: "TR-0006", date: day(-5), client: "c4", type: "Payment", desc: "Stamp duty paid to KRA", amount: 60000, ref: "KRA payment", cleared: true },
      { id: "TR-0007", date: day(-2), client: "c5", type: "Receipt", desc: "Filing deposit — milk supply dispute", amount: 4500, ref: "M-PESA", cleared: false }
    ];

    const timeEntries = [
      { id: "TE-001", date: day(-19), staff: "njeri", matterId: "M-2026-041", minutes: 540, rate: 9000, narrative: "Drafting lease review and negotiating the rent review clause", billable: true, billed: true, invoiceId: "INV-2026-118", billedAt: day(-13) },
      { id: "TE-002", date: day(-17), staff: "njeri", matterId: "M-2026-039", minutes: 300, rate: 9000, narrative: "Probate petition drafting and affidavit review", billable: true, billed: true, invoiceId: "INV-2026-121", billedAt: day(-10) },
      { id: "TE-003", date: day(-16), staff: "wanjiru", matterId: "M-2026-041", minutes: 120, rate: 18000, narrative: "Client conference — lease risk and break clause strategy", billable: true, billed: true, invoiceId: "INV-2026-118", billedAt: day(-13) },
      { id: "TE-004", date: day(-12), staff: "ochieng", matterId: "M-2026-044", minutes: 240, rate: 15000, narrative: "Witness preparation and reply to counterclaim", billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-005", date: day(-9), staff: "ochieng", matterId: "M-2026-045", minutes: 180, rate: 15000, narrative: "Drafting witness statement — Rift Valley Dairy", billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-006", date: day(-8), staff: "kiprop", matterId: "M-2026-047", minutes: 300, rate: 8500, narrative: "Letter of demand and plaint for 14 unpaid invoices", billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-007", date: day(-6), staff: "njeri", matterId: "M-2026-050", minutes: 150, rate: 9000, narrative: "KIPI trademark search and class selection", billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-008", date: day(-5), staff: "ochieng", matterId: "M-2026-049", minutes: 210, rate: 15000, narrative: "Staff handbook — disciplinary procedure drafting", billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-009", date: day(-4), staff: "muthoni", matterId: "M-2026-045", minutes: 90, rate: 2500, narrative: "Court filing — ELC Eldoret registry", billable: false, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-010", date: day(-3), staff: "njeri", matterId: "M-2026-041", minutes: 120, rate: 9000, narrative: "Service charge cap drafting — version 3", billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-011", date: day(-2), staff: "wanjiru", matterId: "M-2026-028", minutes: 60, rate: 18000, narrative: "Conflict check review — adverse party", billable: false, billed: false, invoiceId: null, billedAt: "" },
      { id: "TE-012", date: day(-1), staff: "ochieng", matterId: "M-2026-044", minutes: 150, rate: 15000, narrative: "Mention preparation and bundle review", billable: true, billed: false, invoiceId: null, billedAt: "" }
    ];

    const expenses = [
      { id: "EX-001", date: day(-10), staff: "kiprop", matterId: "M-2026-047", category: "Court filing fees", desc: "Plaint filing fee — CMCC 4410/2026", amount: 12000, billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "EX-002", date: day(-12), staff: "njeri", matterId: "M-2026-036", category: "Search & registry fees", desc: "Official search and Lands registry fees — LR 209/1448", amount: 4500, billable: true, billed: true, invoiceId: "INV-2026-126", billedAt: day(-1) },
      { id: "EX-003", date: day(-5), staff: "ochieng", matterId: "M-2026-045", category: "Travel & transport", desc: "Travel to Eldoret for ELC hearing preparation", amount: 18500, billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "EX-004", date: day(-4), staff: "muthoni", matterId: "M-2026-044", category: "Printing & courier", desc: "Printing and binding — mention bundle", amount: 3200, billable: true, billed: false, invoiceId: null, billedAt: "" },
      { id: "EX-005", date: day(-2), staff: "wanjiru", matterId: "M-2026-041", category: "Other", desc: "Courier of lease counterpart to client", amount: 2500, billable: true, billed: false, invoiceId: null, billedAt: "" }
    ];

    const journals = [];
    const addJ = (date, memo, ref, source, lines) => {
      const j = {
        id: "J-" + String(journals.length + 1).padStart(3, "0"),
        date, memo, ref, source,
        lines: lines.map(l => ({ account: l[0], debit: l[1] || 0, credit: l[2] || 0 }))
      };
      journals.push(j);
      return j;
    };
    addJ(day(-90), "Partners' capital introduced", "CAP-01", "Opening", [["1010", 5000000], ["3000", 0, 5000000]]);
    addJ(day(-27), "Invoice issued — trademark search and filing", "INV-2026-104", "Invoice", [["1200", 81200], ["4000", 0, 70000], ["2100", 0, 11200]]);
    addJ(day(-25), "Trust receipt — fleet lease retainer", "TR-0001", "Trust receipt", [["1000", 150000], ["2000", 0, 150000]]);
    addJ(day(-23), "Invoice issued — fleet lease master agreement", "INV-2026-115", "Invoice", [["1200", 533600], ["4000", 0, 400000], ["4100", 0, 60000], ["2100", 0, 73600]]);
    addJ(day(-21), "Receipt — INV-2026-104 bank transfer", "INV-2026-104", "Receipt", [["1010", 81200], ["1200", 0, 81200]]);
    addJ(day(-18), "Trust payment — fees transfer", "TR-0002", "Trust payment", [["2000", 85000], ["1000", 0, 85000]]);
    addJ(day(-15), "Receipt — INV-2026-115 M-PESA STK Push", "INV-2026-115", "Receipt", [["1010", 533600], ["1200", 0, 533600]]);
    addJ(day(-13), "Invoice issued — lease review Westlands", "INV-2026-118", "Invoice", [["1200", 162400], ["4000", 0, 140000], ["2100", 0, 22400]]);
    addJ(day(-10), "Invoice issued — probate petition", "INV-2026-121", "Invoice", [["1200", 92800], ["4000", 0, 80000], ["2100", 0, 12800]]);
    addJ(day(-1), "Invoice issued — transfer and registration", "INV-2026-126", "Invoice", [["1200", 156600], ["4000", 0, 90000], ["4100", 0, 45000], ["2100", 0, 21600]]);
    addJ(day(-9), "Trust receipt — lease review retainer", "TR-0003", "Trust receipt", [["1000", 30000], ["2000", 0, 30000]]);
    addJ(day(-7), "Trust receipt — probate disbursement deposit", "TR-0004", "Trust receipt", [["1000", 25000], ["2000", 0, 25000]]);
    addJ(day(-6), "Trust receipt — stamp duty funds", "TR-0005", "Trust receipt", [["1000", 115500], ["2000", 0, 115500]]);
    addJ(day(-5), "Trust payment — stamp duty to KRA", "TR-0006", "Trust payment", [["2000", 60000], ["1000", 0, 60000]]);
    addJ(day(-4), "Office rent and utilities", "RNT-12", "Manual", [["5100", 85000], ["1010", 0, 85000]]);
    addJ(day(-2), "Trust receipt — filing deposit", "TR-0007", "Trust receipt", [["1000", 4500], ["2000", 0, 4500]]);

    const prevMonth = monthKey(TODAY, -1);
    const payrollLines = staff.map(s => Object.assign({ staff: s.slug, name: s.name, branch: s.branch }, payrollCalc(s.gross || 0)));
    const payTotals = payrollLines.reduce((t, l) => {
      ["gross", "nssfEe", "nssfEr", "shif", "ahlEe", "ahlEr", "paye", "net", "employerCost"].forEach(k => { t[k] = (t[k] || 0) + l[k]; });
      return t;
    }, {});
    const payRun = { id: "PAY-" + prevMonth, month: prevMonth, date: day(-6), status: "paid", paidAt: day(-6), by: "otieno", lines: payrollLines, totals: payTotals, journalId: "", payJournalId: "" };
    payRun.journalId = addJ(day(-6), "Payroll — " + prevMonth + " (" + payrollLines.length + " staff)", payRun.id, "Payroll", [
      ["5000", payTotals.employerCost, 0],
      ["2250", 0, payTotals.net],
      ["2200", 0, payTotals.paye],
      ["2210", 0, payTotals.nssfEe + payTotals.nssfEr],
      ["2220", 0, payTotals.shif],
      ["2230", 0, payTotals.ahlEe + payTotals.ahlEr]
    ]).id;
    payRun.payJournalId = addJ(day(-6), "Net salaries paid — " + prevMonth, payRun.id, "Payroll", [["2250", payTotals.net, 0], ["1010", 0, payTotals.net]]).id;
    const bankCleared = {};
    journals.forEach(j => j.lines.forEach((l, i) => {
      if (l.account !== "1010") return;
      if (j.ref === "RNT-12" || (j.ref === payRun.id && j.memo.indexOf("Net salaries") === 0)) bankCleared[j.id + "-" + i] = false;
    }));

    const audit = [
      { seq: 1, at: fmtD(day(-25)) + " · 09:14", actor: "Peter Otieno · Accountant", action: "Trust receipt", detail: "TR-0001 · Received KES 150,000 for Sahara Logistics Ltd", prevHash: "", hash: "" },
      { seq: 2, at: fmtD(day(-18)) + " · 15:02", actor: "Peter Otieno · Accountant", action: "Trust payment", detail: "TR-0002 · Paid KES 85,000 for Sahara Logistics Ltd", prevHash: "", hash: "" },
      { seq: 3, at: fmtD(day(-9)) + " · 10:26", actor: "Peter Otieno · Accountant", action: "Trust receipt", detail: "TR-0003 · Received KES 30,000 for Mwangi Holdings Ltd", prevHash: "", hash: "" },
      { seq: 4, at: fmtD(day(-7)) + " · 11:40", actor: "Peter Otieno · Accountant", action: "Trust receipt", detail: "TR-0004 · Received KES 25,000 for Achieng Wanjiru", prevHash: "", hash: "" },
      { seq: 5, at: fmtD(day(-6)) + " · 08:55", actor: "Peter Otieno · Accountant", action: "Trust receipt", detail: "TR-0005 · Received KES 115,500 for Joseph Kariuki", prevHash: "", hash: "" },
      { seq: 6, at: fmtD(day(-5)) + " · 16:20", actor: "Peter Otieno · Accountant", action: "Trust payment", detail: "TR-0006 · Paid KES 60,000 for Joseph Kariuki", prevHash: "", hash: "" },
      { seq: 7, at: fmtD(day(-2)) + " · 13:08", actor: "Peter Otieno · Accountant", action: "Trust receipt", detail: "TR-0007 · Received KES 4,500 for Rift Valley Dairy Co-op", prevHash: "", hash: "" }
    ];

    docs.find(d => d.id === "doc1").activity.push({ at: day(-2), by: "njeri", text: "Sent for e-signature to James Mwangi" });
    docs.find(d => d.id === "doc3").activity.push({ at: day(-46), by: "wanjiru", text: "Signed electronically by James Mwangi" });

    const esign = [
      { id: "ES-001", docId: "doc1", matterId: "M-2026-041", signer: "James Mwangi", email: "james@mwangiholdings.co.ke", sentBy: "njeri", sentAt: day(-2), status: "sent", signedAt: "", method: "" },
      { id: "ES-002", docId: "doc3", matterId: "M-2026-044", signer: "James Mwangi", email: "james@mwangiholdings.co.ke", sentBy: "wanjiru", sentAt: day(-47), status: "signed", signedAt: day(-46), method: "One-time link · OTP verified (simulated)" }
    ];

    const cpd = [
      { id: "CPD-001", staff: "wanjiru", title: "Commercial litigation case management forum", provider: "Nairobi CPD workshop", date: day(-50), points: 4, category: "Litigation", verified: true },
      { id: "CPD-002", staff: "wanjiru", title: "Ethics, conflict checks and client money rules", provider: "Online CPD seminar", date: day(-24), points: 3, category: "Ethics & compliance", verified: true },
      { id: "CPD-003", staff: "ochieng", title: "Employment law update workshop", provider: "Nairobi CPD workshop", date: day(-35), points: 3, category: "Employment", verified: true },
      { id: "CPD-004", staff: "njeri", title: "Land transactions and conveyancing practice", provider: "In-house CPD session", date: day(-30), points: 5, category: "Conveyancing", verified: true },
      { id: "CPD-005", staff: "njeri", title: "Data protection compliance for advocates", provider: "Online CPD seminar", date: day(-12), points: 2, category: "Ethics & compliance", verified: false },
      { id: "CPD-006", staff: "kiprop", title: "Debt recovery and enforcement procedures", provider: "Online CPD seminar", date: day(-18), points: 3, category: "Litigation", verified: true }
    ];

    return {
      version: SEED_VERSION,
      view: "dashboard",
      uiRole: "mp",
      ownerName: "",
      lastProfileSignIn: "",
      filters: {
        matters: { q: "", stage: "", adv: "" },
        clients: { tab: "clients", q: "" },
        docs: { q: "", type: "", tab: "documents" },
        time: { tab: "time", q: "" },
        billing: { tab: "all", q: "" },
        accounts: { tab: "pl", period: "all", vatMonth: monthKey(TODAY, -1) },
        hr: { tab: "payroll" },
        cal: { kind: "" }
      },
      firm, staff, clients, branches,
      prospects: [
        { id: "p1", name: "Njeri & Sons Hardware", contact: "Samuel Njeri", email: "samuel@njerihardware.co.ke", phone: "+254 721 334 901", stage: 0, source: "Referral — Mwangi Holdings", value: 150000, note: "Supplier contract review and debt collection." },
        { id: "p2", name: "Teachers' Sacco Nakuru", contact: "Grace Mutua", email: "gm@teachersacco.co.ke", phone: "+254 720 448 190", stage: 1, source: "Website enquiry", value: 300000, note: "Security perfection for 40 loan files." },
        { id: "p3", name: "Wema Health Clinic", contact: "Dr. Amina Yusuf", email: "amina@wemaclinic.co.ke", phone: "+254 733 290 014", stage: 2, source: "Walk-in", value: 180000, note: "Lease renewal and employment contracts." },
        { id: "p4", name: "Kilimo Finance", contact: "Brian Otieno", email: "brian@kilimofinance.co.ke", phone: "+254 715 664 220", stage: 3, source: "Referral — Sahara Logistics", value: 420000, note: "Debt recovery panel for defaulted loans." }
      ],
      issues: [
        { id: "i1", client: "c1", title: "Lease renewal — updated rent schedule", detail: "Landlord's agent sent revised service-charge figures. Awaiting client confirmation before the lease is finalised.", opened: day(-2), status: "open" },
        { id: "i2", client: "c4", title: "Probate — certified copy of grant", detail: "Client requested a certified copy of the grant for the bank.", opened: day(-9), status: "resolved", note: "Copy collected on " + fmtD(day(-4)) + "." }
      ],
      matters, deadlines, tasks, docs, invoices,
      creditNotes: [],
      timeEntries, expenses,
      esign, cpd, timer: null,
      payroll: { runs: [payRun] },
      accounts: { bankStatementInput: "", cleared: bankCleared },
      journals,
      coa: COA,
      trust: { txs: trustTxs, statementInput: "", verify: null, interest: [] },
      portal: {
        invites: [
          { id: "pi1", code: "K7QMXPD9T2B4", client: "c1", email: "james@mwangiholdings.co.ke", issued: day(-1), issuedBy: "wanjiru", expires: day(6), used: false, usedAt: "", revoked: false }
        ],
        messages: [
          { id: "pm1", client: "c1", from: "client", author: "James Mwangi", at: stamp(day(-1)), date: day(-1), text: "Good morning — the board has reviewed version 3 of the lease. The service charge cap works for us; we meet on Thursday to sign.", read: true },
          { id: "pm2", client: "c1", from: "firm", author: "Grace Njeri", at: stamp(day(-1)), date: day(-1), text: "Thank you, James. We will hold the counterpart signature until Friday and confirm the stamp duty figure beforehand.", read: true },
          { id: "pm3", client: "c5", from: "client", author: "Daniel Cheruiyot", at: stamp(day(-1)), date: day(-1), text: "The co-op secretary has signed the witness statement. May we upload the signed copy through the portal?", read: false }
        ]
      },
      security: {
        twofa: { enabled: false, secret: "", pendingSecret: "", backupCodes: [], enabledAt: "", lastVerifiedAt: "", method: "", lastSignInAt: "" }
      },
      audit,
      integrations: {
        mpesa: { on: true, name: "M-PESA Daraja", desc: "STK Push payment requests and C2B confirmations from members and clients.", icon: "smartphone" },
        etims: { on: true, name: "KRA eTIMS", desc: "Stamp issued invoices with an eTIMS control number and QR payload.", icon: "receipt" },
        m365: { on: false, name: "Microsoft 365", desc: "Sync hearings, tasks and invoice reminders to Outlook mail and calendar.", icon: "mail" },
        google: { on: false, name: "Google Workspace", desc: "Sync hearings and deadlines to Google Calendar and send from Gmail.", icon: "calendar" },
        qb: { on: false, name: "QuickBooks Online", desc: "Mirror invoices, payments and trust journals into the firm's books.", icon: "book" },
        zoho: { on: false, name: "Zoho Books", desc: "Push invoices and receipts to Zoho Books for the annual accounts.", icon: "layers" },
        at: { on: false, name: "Africa's Talking", desc: "SMS hearing reminders and payment confirmations.", icon: "message", soon: true },
        claude: { on: true, name: "Anthropic Claude", desc: "Document review, legal research drafts and matter risk summaries with human review gates.", icon: "sparkles" }
      },
      analyses: {
        doc2: { status: "pending", at: stamp(day(-1)), by: "ochieng", note: "" }
      },
      riskReviewed: {},
      notes: [
        { id: "n1", question: "What must be filed before the first case management conference?", answer: "Order 11 of the Civil Procedure Rules requires the plaintiff to file a case summary, list of witnesses, witness statements and a list of documents within thirty days of the close of pleadings; the defendant files a corresponding case summary and list of witnesses.", cites: ["Civil Procedure Rules 2010, Order 11", "Evidence Act (Cap 80), s. 108"], status: "pending", at: stamp(day(-1)), by: "njeri" }
      ],
      ai: { docId: "doc1", query: null },
      migrations: [],
      baselines: {
        [monthKey(TODAY, -5)]: { billed: 420000, collected: 380000 },
        [monthKey(TODAY, -4)]: { billed: 365000, collected: 340000 },
        [monthKey(TODAY, -3)]: { billed: 510000, collected: 460000 },
        [monthKey(TODAY, -2)]: { billed: 448000, collected: 410000 }
      },
      seq: { inv: 127, matter: 52, trust: 8, doc: 8, journal: journals.length + 1, note: 2, filing: 10, dl: 13, task: 14, client: 7, prospect: 5, issue: 3, staff: 7, cred: 1, invite: 2, portal: 4, time: 13, exp: 6, branch: 4, esign: 3, cpd: 7 }
    };
  }

  let state = STORE.read();
  if (!state || state.version !== SEED_VERSION) { state = seed(); save(); }
  function save() { STORE.write(state); }

  /* ---------- lookups ---------- */
  function can(perm) {
    const r = ROLES[state.uiRole] || ROLES.mp;
    return r.perms.indexOf("*") !== -1 || r.perms.indexOf(perm) !== -1;
  }
  function canView(v) {
    const r = ROLES[state.uiRole] || ROLES.mp;
    return r.views.indexOf("*") !== -1 || r.views.indexOf(v) !== -1;
  }
  function roleCan(role, perm) {
    const r = ROLES[role];
    return r.perms.indexOf("*") !== -1 || r.perms.indexOf(perm) !== -1;
  }
  function staffById(id) { return state.staff.find(s => s.id === id) || null; }
  function staffName(id) { const s = staffById(id); return s ? s.name : "Unassigned"; }
  function staffBySlug(slug) { return state.staff.find(s => s.slug === slug) || null; }
  function staffLabel(slug) { if (slug === "portal") return "Client portal"; const s = staffBySlug(slug); return s ? s.name : "Unassigned"; }
  function actor() {
    const r = state.uiRole;
    const s = state.staff.find(x => x.role === r) || state.staff[0];
    const nm = (r === "mp" && state.ownerName) ? state.ownerName : s.name;
    return { staff: s, name: nm, roleLabel: ROLES[r].name, label: nm + " · " + ROLES[r].name };
  }
  function client(id) { return state.clients.find(c => c.id === id) || null; }
  function clientName(id) { const c = client(id); return c ? c.name : "—"; }
  function matter(id) { return state.matters.find(m => m.id === id) || null; }
  function matterLabel(id) { const m = matter(id); return m ? m.id + " · " + m.title : "—"; }
  function badge(text, tone) { return '<span class="badge badge-' + (tone || "mute") + '">' + h(text) + "</span>"; }
  function branchName(id) { const b = (state.branches || []).find(x => x.id === id); return b ? b.name : "—"; }
  function isWalled(m) {
    if (!m || state.uiRole === "mp") return false;
    const s = actor().staff;
    return !!(m.walls && s && m.walls.indexOf(s.slug) !== -1);
  }
  function walledInv(inv) { return !!(inv && inv.matterId && isWalled(matter(inv.matterId))); }
  function auditVisible(r) { return !state.matters.some(m => isWalled(m) && (r.detail || "").indexOf(m.id) !== -1); }
  function kycRecord(c) {
    return (c && c.kyc) || { status: "Not started", idType: "National ID", idNumber: "", risk: "Low", pep: false, beneficialOwners: "", sourceOfFunds: "", verifiedAt: "", expiresAt: "", notes: "" };
  }
  function kycState(c) {
    const k = kycRecord(c);
    if (k.status === "Verified" && k.expiresAt && daysFrom(k.expiresAt) < 0) return { key: "expired", label: "Expired", tone: "rose" };
    const map = { "Verified": ["verified", "Verified", "em"], "Pending": ["pending", "Pending", "amber"], "Expired": ["expired", "Expired", "rose"], "Not started": ["none", "Not started", "mute"] };
    const it = map[k.status] || map["Not started"];
    return { key: it[0], label: it[1], tone: it[2] };
  }
  function kycBadge(c) { const s = kycState(c); return badge(s.label, s.tone); }
  function invFeeBase(inv) {
    const disb = (inv.lines || []).filter(l => /disbursement/i.test(l.desc)).reduce((s, l) => s + (Number(l.qty) || 1) * (Number(l.rate) || 0), 0);
    return Math.max(0, invTotals(inv).sub - disb);
  }
  function matterWip(m) {
    const time = (state.timeEntries || []).filter(e => e.matterId === m.id && e.billable && !e.billed).reduce((s, e) => s + timeValue(e), 0);
    const exp = (state.expenses || []).filter(e => e.matterId === m.id && e.billable && !e.billed).reduce((s, e) => s + e.amount, 0);
    return { time, exp, total: time + exp };
  }
  /* Fee budget excludes VAT and disbursements; consumed = issued fees (excl. VAT) + unbilled billable WIP. */
  function matterBudget(m) {
    const budget = Math.max(0, Math.round(Number(m.budget != null ? m.budget : m.fee) || 0));
    const billedFees = state.invoices.filter(i => i.matterId === m.id && i.status === "issued" && !walledInv(i)).reduce((s, i) => s + invFeeBase(i), 0);
    const wip = matterWip(m).total;
    const consumed = billedFees + wip;
    const pct = budget > 0 ? Math.round((consumed / budget) * 100) : (consumed > 0 ? 999 : 0);
    const remaining = budget - consumed;
    const level = budget <= 0 ? "none" : pct > 100 ? "over" : pct >= 80 ? "watch" : "ok";
    return { budget, arrangement: m.arrangement || "Hourly", billedFees, wip, consumed, remaining, pct, level };
  }
  function budgetBadge(b) {
    if (b.level === "over") return badge("Over budget", "rose");
    if (b.level === "watch") return badge("Watch · " + b.pct + "%", "amber");
    if (b.level === "none") return badge("No budget set", "mute");
    return badge(b.pct + "% used", "em");
  }
  function mergePrecedent(body, m, c) {
    const court = m.court || {};
    const map = {
      "{{FIRM}}": state.firm.name, "{{ADDRESS}}": state.firm.address || "", "{{DATE}}": fmtD(TODAY_ISO),
      "{{CLIENT}}": c ? c.name : "[Client]", "{{CONTACT}}": c ? (c.contact || c.name) : "[Contact person]",
      "{{CLIENT_ADDRESS}}": c && c.address ? c.address : "[Client address]",
      "{{MATTER_TITLE}}": m.title, "{{MATTER_ID}}": m.id, "{{PRACTICE}}": m.practice,
      "{{ADVOCATE}}": staffLabel(m.advocate), "{{FEE}}": Number(m.budget != null ? m.budget : m.fee || 0).toLocaleString("en-KE"),
      "{{COURT}}": court.name || "[Court]", "{{CASE_NO}}": court.caseNo || "[Case number]",
      "{{ADVERSE}}": (m.adverse && m.adverse.length) ? m.adverse.join(", ") : "[Adverse party]"
    };
    return String(body || "").replace(/\{\{[A-Z_]+\}\}/g, k => Object.prototype.hasOwnProperty.call(map, k) ? map[k] : k);
  }
  function esignForDoc(docId) { return (state.esign || []).filter(e => e.docId === docId).sort((a, b) => b.id.localeCompare(a.id)); }
  function esignBadge(st) {
    if (st === "signed") return badge("Signed", "em");
    if (st === "sent") return badge("Awaiting signature", "sky");
    if (st === "declined") return badge("Declined", "rose");
    return badge("Void", "mute");
  }
  function fileOf(m) {
    return (m && m.file) || { location: "Firm records room — Nairobi HQ", holder: "Unassigned", at: m ? m.opened : TODAY_ISO };
  }
  /* Simplified illustrative Kenyan payroll — see the HR view footnote; not tax advice. */
  function payrollCalc(gross) {
    gross = Math.max(0, Math.round(Number(gross) || 0));
    const nssfEe = Math.round(Math.min(gross, 72000) * 0.06);
    const nssfEr = nssfEe;
    const shif = Math.round(gross * 0.0275);
    const ahlEe = Math.round(gross * 0.015);
    const ahlEr = ahlEe;
    let rem = Math.max(0, gross - nssfEe), tax = 0;
    [[24000, 0.10], [8334, 0.25], [9166, 0.30], [7500, 0.325], [Infinity, 0.35]].forEach(b => {
      if (rem <= 0) return;
      const amt = Math.min(rem, b[0]);
      tax += amt * b[1];
      rem -= amt;
    });
    const paye = Math.max(0, Math.round(tax - 2400));
    const net = gross - nssfEe - shif - ahlEe - paye;
    return { gross, nssfEe, nssfEr, shif, ahlEe, ahlEr, paye, net, employerCost: gross + nssfEr + ahlEr };
  }

  /* ---------- derived helpers ---------- */
  function invTotals(inv) {
    const sub = (inv.lines || []).reduce((s, l) => s + (Number(l.qty) || 1) * (Number(l.rate) || 0), 0);
    const vat = inv.vat ? Math.round(sub * VAT_RATE) : 0;
    const total = sub + vat;
    const wht = Math.round(sub * WHT_RATE);
    const credited = state.creditNotes.filter(c => c.invoiceId === inv.id).reduce((s, c) => s + c.amount, 0);
    const paid = (inv.payments || []).reduce((s, p) => s + p.amount, 0);
    const balance = Math.max(0, total - credited - paid);
    return { sub, vat, total, wht, credited, paid, balance };
  }
  function invState(inv) {
    const t = invTotals(inv);
    if (inv.status === "proforma") return { key: "proforma", label: "Proforma", tone: "mute" };
    if (t.balance <= 0) return { key: "paid", label: "Paid", tone: "em" };
    if (daysFrom(inv.due) < 0) return { key: "overdue", label: "Overdue", tone: "rose" };
    return { key: "sent", label: "Sent", tone: "sky" };
  }
  function clientBalance(id) {
    return state.trust.txs.reduce((s, t) => s + (t.client === id ? (t.type === "Receipt" ? t.amount : -t.amount) : 0), 0);
  }
  function trustBook() { return state.trust.txs.reduce((s, t) => s + (t.type === "Receipt" ? t.amount : -t.amount), 0); }
  function trustCleared() {
    return state.trust.txs.reduce((s, t) => s + (t.cleared ? (t.type === "Receipt" ? t.amount : -t.amount) : 0), 0);
  }
  function trustInTransit() {
    return state.trust.txs.reduce((s, t) => s + (!t.cleared && t.type === "Receipt" ? t.amount : 0), 0);
  }
  function trustOutstanding() {
    return state.trust.txs.reduce((s, t) => s + (!t.cleared && t.type === "Payment" ? t.amount : 0), 0);
  }
  function trustRecon() {
    const cleared = trustCleared(), dit = trustInTransit(), out = trustOutstanding();
    const raw = String(state.trust.statementInput == null ? "" : state.trust.statementInput).trim();
    const stmt = raw === "" ? cleared : (Number(raw) || 0);
    const adjusted = stmt + dit - out;
    const book = trustBook();
    return { statement: stmt, entered: raw !== "", cleared, dit, out, adjusted, book, diff: adjusted - book, ok: Math.abs(adjusted - book) < 0.5 };
  }
  function hasConflict(m) {
    if (!m || m.cleared) return false;
    return (m.adverse || []).some(a => state.clients.some(c => c.id !== m.client && c.name.toLowerCase() === a.toLowerCase()));
  }
  function nextStage(stage) { const i = STAGES.indexOf(stage); return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1] : null; }
  function dlFlag(dateStr) {
    const d = daysFrom(dateStr);
    if (d < 0) return { label: "Overdue " + (-d) + "d", tone: "rose", cls: "rose", rank: 0, days: d };
    if (d === 0) return { label: "Due today", tone: "rose", cls: "rose", rank: 1, days: d };
    if (d === 1) return { label: "1-day alert", tone: "rose", cls: "rose", rank: 2, days: d };
    if (d <= 7) return { label: "7-day alert", tone: "amber", cls: "warn", rank: 3, days: d };
    if (d <= 30) return { label: "30-day alert", tone: "sky", cls: "sky", rank: 4, days: d };
    return { label: "Scheduled", tone: "mute", cls: "", rank: 5, days: d };
  }
  function sortedDeadlines() {
    return state.deadlines.filter(d => !(d.matterId && isWalled(matter(d.matterId)))).sort((a, b) => a.date.localeCompare(b.date) || dlFlag(a.date).rank - dlFlag(b.date).rank);
  }
  function taskBadge(t) {
    if (t.status === "Done") return badge("Done", "em");
    const d = daysFrom(t.due);
    if (d < 0) return badge("Overdue " + (-d) + "d", "rose");
    if (d === 0) return badge("Due today", "rose");
    if (t.status === "In progress") return badge("In progress", "sky");
    return badge("To do", "mute");
  }
  function matterRisk(m) {
    const flags = [];
    let score = 0;
    if (hasConflict(m)) { score += 3; flags.push("Unresolved conflict check"); }
    const dls = state.deadlines.filter(d => d.matterId === m.id);
    const overdue = dls.filter(d => daysFrom(d.date) < 0);
    const urgent = dls.filter(d => { const n = daysFrom(d.date); return n >= 0 && n <= 7; });
    if (overdue.length) { score += 3; flags.push(overdue.length + " overdue court date" + (overdue.length > 1 ? "s" : "")); }
    if (urgent.length) { score += 2; flags.push(urgent.length + " date" + (urgent.length > 1 ? "s" : "") + " within 7 days"); }
    const odTasks = state.tasks.filter(t => t.matterId === m.id && t.status !== "Done" && daysFrom(t.due) < 0);
    if (odTasks.length) { score += 2; flags.push(odTasks.length + " overdue task" + (odTasks.length > 1 ? "s" : "")); }
    const odInv = state.invoices.some(i => i.matterId === m.id && i.status === "issued" && daysFrom(i.due) < 0 && invTotals(i).balance > 0);
    if (odInv) { score += 2; flags.push("Overdue invoice"); }
    const billedAny = state.invoices.some(i => i.matterId === m.id && i.status === "issued");
    if (m.stage !== "Closed" && !billedAny && m.fee >= 300000) { score += 1; flags.push("High fee, nothing billed yet"); }
    const level = score >= 5 ? "High" : score >= 3 ? "Medium" : "Low";
    return { score, level, flags, tone: level === "High" ? "rose" : level === "Medium" ? "amber" : "em" };
  }
  function openBalance(clientId) {
    return state.invoices.reduce((s, inv) => {
      if (inv.status !== "issued" || walledInv(inv) || (clientId && inv.client !== clientId)) return s;
      return s + invTotals(inv).balance;
    }, 0);
  }
  function moneyTotals() {
    let billed = 0, collected = 0, outstanding = 0, overdue = 0, overdueCount = 0;
    state.invoices.forEach(inv => {
      if (inv.status !== "issued" || walledInv(inv)) return;
      const t = invTotals(inv);
      billed += t.total; collected += t.paid; outstanding += t.balance;
      if (t.balance > 0 && daysFrom(inv.due) < 0) { overdue += t.balance; overdueCount++; }
    });
    return { billed, collected, outstanding, overdue, overdueCount, rate: billed ? Math.round((collected / billed) * 100) : 0 };
  }
  function monthly() {
    const out = [];
    for (let i = 5; i >= 0; i--) {
      const key = monthKey(TODAY, -i);
      const base = state.baselines[key] || { billed: 0, collected: 0 };
      let billed = base.billed, collected = base.collected;
      state.invoices.forEach(inv => {
        if (inv.status === "issued" && !walledInv(inv) && ymOf(inv.date) === key) billed += invTotals(inv).total;
        if (!walledInv(inv)) (inv.payments || []).forEach(p => { if (ymOf(p.date) === key) collected += p.amount; });
      });
      out.push({ key, label: monthLabel(key), billed, collected });
    }
    return out;
  }
  function navBadge(id) {
    if (id === "billing") {
      const n = state.invoices.filter(i => !walledInv(i) && invState(i).key === "overdue").length;
      return n ? String(n) : "";
    }
    if (id === "calendar") {
      const n = sortedDeadlines().filter(d => daysFrom(d.date) <= 7).length;
      return n ? String(n) : "";
    }
    if (id === "matters") {
      const n = state.matters.filter(m => !isWalled(m) && hasConflict(m)).length;
      return n ? "!" : "";
    }
    if (id === "ai") {
      const n = Object.keys(state.analyses).filter(k => { const d = state.docs.find(x => x.id === k); return !(d && isWalled(matter(d.matterId))) && state.analyses[k].status === "pending"; }).length +
        state.notes.filter(n2 => n2.status === "pending").length;
      return n ? String(n) : "";
    }
    if (id === "time") {
      const n = state.timeEntries.filter(e => !isWalled(matter(e.matterId))).reduce((s, e) => s + (e.billable && !e.billed ? 1 : 0), 0) +
        state.expenses.filter(e => !isWalled(matter(e.matterId))).reduce((s, e) => s + (e.billable && !e.billed ? 1 : 0), 0);
      return n ? String(n) : "";
    }
    if (id === "portal") {
      const n = state.portal.messages.filter(m => m.client && m.from === "client" && !m.read).length;
      return n ? String(n) : "";
    }
    return "";
  }

  /* ---------- audit chain ---------- */
  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      h1 = Math.imul(h1 ^ str.charCodeAt(i), 16777619) >>> 0;
      h2 = (Math.imul(h2, 31) + str.charCodeAt(i)) >>> 0;
    }
    return ((h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")) + (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0"))).padEnd(64, "0").slice(0, 64);
  }
  function auditLine(r) { return [r.seq, r.at, r.actor, r.action, r.detail, r.prevHash].join("|"); }
  async function ensureAuditChain() {
    let changed = false;
    for (let i = 0; i < state.audit.length; i++) {
      const r = state.audit[i];
      const prev = i === 0 ? "GENESIS" : state.audit[i - 1].hash;
      if (r.prevHash !== prev) { r.prevHash = prev; changed = true; }
      if (!r.hash) { r.hash = await sha256Hex(auditLine(r)); changed = true; }
    }
    if (changed) save();
  }
  let auditQueue = Promise.resolve();
  function audit(action, detail, actorOverride) {
    auditQueue = auditQueue.catch(() => {}).then(async () => {
      const list = state.audit;
      const last = list[list.length - 1];
      const rec = {
        seq: list.length + 1,
        at: fmtD(TODAY_ISO) + " · " + nowTime(),
        actor: actorOverride || actor().label,
        action, detail,
        prevHash: last ? last.hash : "GENESIS",
        hash: ""
      };
      rec.hash = await sha256Hex(auditLine(rec));
      list.push(rec);
      save();
      return rec;
    });
    return auditQueue;
  }
  async function verifyAuditChain() {
    const broken = [];
    for (let i = 0; i < state.audit.length; i++) {
      const r = state.audit[i];
      const prev = i === 0 ? "GENESIS" : state.audit[i - 1].hash;
      const calc = await sha256Hex(auditLine(r));
      if (r.prevHash !== prev || r.hash !== calc) broken.push(r.seq);
    }
    state.trust.verify = { at: stamp(TODAY_ISO), ok: broken.length === 0, broken, checked: state.audit.length };
    save();
    return state.trust.verify;
  }
  async function resealAuditChain() {
    for (let i = 0; i < state.audit.length; i++) {
      const r = state.audit[i];
      r.prevHash = i === 0 ? "GENESIS" : state.audit[i - 1].hash;
      r.hash = await sha256Hex(auditLine(r));
    }
    state.trust.verify = { at: stamp(TODAY_ISO), ok: true, broken: [], checked: state.audit.length };
    save();
  }

  /* ---------- journals ---------- */
  function postJournal(date, memo, ref, source, lines) {
    const clean = lines.map(l => ({ account: l[0], debit: Math.round(l[1] || 0), credit: Math.round(l[2] || 0) })).filter(l => l.debit || l.credit);
    const dr = clean.reduce((s, l) => s + l.debit, 0);
    const cr = clean.reduce((s, l) => s + l.credit, 0);
    if (!clean.length || Math.abs(dr - cr) > 0.5) return null;
    const j = { id: "J-" + String(state.seq.journal).padStart(3, "0"), date, memo, ref, source, lines: clean };
    state.seq.journal++;
    state.journals.push(j);
    return j;
  }
  function acctName(code) {
    const a = state.coa.find(c => c.code === code);
    return a ? a.code + " " + a.name : code;
  }
  function trialBalance() {
    const map = {};
    state.journals.forEach(j => j.lines.forEach(l => {
      if (!map[l.account]) map[l.account] = { debit: 0, credit: 0 };
      map[l.account].debit += l.debit;
      map[l.account].credit += l.credit;
    }));
    return state.coa.map(a => {
      const m = map[a.code] || { debit: 0, credit: 0 };
      const net = m.debit - m.credit;
      return { code: a.code, name: a.name, type: a.type, debit: m.debit, credit: m.credit, balDr: net > 0 ? net : 0, balCr: net < 0 ? -net : 0 };
    });
  }

  /* ---------- sidebar + shell ---------- */
  function renderSide() {
    const firmEl = $("#lerpFirmName"), domEl = $("#lerpFirmDomain"), markEl = $("#lerpFirmMark");
    if (firmEl) firmEl.textContent = state.firm.name;
    if (domEl) domEl.textContent = state.firm.domain;
    if (markEl) markEl.innerHTML = ic("stamp", 17);

    const roleSel = $("#lerpRole");
    if (roleSel) {
      roleSel.innerHTML = ROLE_ORDER.map(r => '<option value="' + r + '">' + h(ROLES[r].name) + "</option>").join("");
      roleSel.value = state.uiRole;
    }
    const rn = $("#lerpRoleNote");
    if (rn) rn.textContent = ROLES[state.uiRole].note;

    const nav = $("#lerpNav");
    if (nav) {
      nav.innerHTML = NAV.map(g => {
        const items = g.items.filter(it => canView(it.id));
        if (!items.length) return "";
        return '<div><div class="lerp-nav-label">' + h(g.group) + "</div>" + items.map(it => {
          const b = navBadge(it.id);
          return '<button type="button" class="lerp-nav-item' + (state.view === it.id ? " on" : "") + '" data-act="nav" data-view="' + it.id + '">' +
            ic(it.icon, 15) + "<span>" + h(it.label) + "</span>" +
            (b ? '<span class="lerp-nav-badge">' + h(b) + "</span>" : "") + "</button>";
        }).join("") + "</div>";
      }).join("");
    }

    const u = actor();
    const userEl = $("#lerpUser");
    if (userEl) {
      userEl.innerHTML = '<span class="avatar avatar-sm">' + h(ZS.initials(u.name)) + "</span>" +
        "<div><b>" + h(u.name) + "</b><span>" + h(u.roleLabel) + " · " + h(u.staff.email || "") + "</span></div>";
    }
  }
  function closeSide() {
    const s = $("#lerpSide"), sc = $("#lerpScrim");
    if (s) s.classList.remove("open");
    if (sc) sc.classList.remove("open");
    document.body.style.overflow = "";
  }
  let modalWatch = null;
  function clearModalContent() {
    tfaPlainCodes = null;
    const b = $("#mBody"), f = $("#mFoot");
    if (b) b.innerHTML = "";
    if (f) f.innerHTML = "";
  }
  function openModal(title, body, foot, wide) {
    const m = $("#lerpModal");
    if (m && !modalWatch && window.MutationObserver) {
      // One-time backup codes must not linger in the DOM after any close path (button, Esc, scrim click).
      modalWatch = new MutationObserver(() => { if (!m.classList.contains("open")) clearModalContent(); });
      modalWatch.observe(m, { attributes: true, attributeFilter: ["class"] });
    }
    $("#mTitle").textContent = title;
    $("#mBody").innerHTML = body;
    $("#mFoot").innerHTML = foot || "";
    m.classList.toggle("modal-wide", !!wide);
    ZS.openOverlay(m);
  }
  function closeModal() { ZS.closeOverlay("#lerpModal"); clearModalContent(); }
  function toast(title, desc, type) { ZS.toast(title, desc, type || "success"); }
  function go(view) {
    if (!canView(view)) { toast("Not available for this role", "Switch the preview role to open " + view + ".", "warn"); return; }
    state.view = view;
    save();
    closeSide();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function csv(rows) {
    return rows.map(r => r.map(c => {
      const s = c == null ? "" : String(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(",")).join("\n");
  }
  function optList(items, sel, placeholder) {
    return (placeholder !== undefined ? '<option value="">' + h(placeholder) + "</option>" : "") +
      items.map(it => '<option value="' + h(it[0]) + '"' + (String(sel) === String(it[0]) ? " selected" : "") + ">" + h(it[1]) + "</option>").join("");
  }
  function clientOpts(sel) { return optList(state.clients.map(c => [c.id, c.name]), sel); }
  function staffOpts(sel) {
    const slugs = state.staff.map(s => s.slug).filter(Boolean);
    return optList(slugs.map(sl => [sl, staffLabel(sl)]), sel);
  }
  function matterOpts(sel, clientId) {
    const list = state.matters.filter(m => !isWalled(m) && (!clientId || m.client === clientId));
    return optList(list.map(m => [m.id, m.id + " · " + m.title]), sel, "— None —");
  }
  function lockMsg(text) { return '<div class="lerp-lockmsg">' + ic("lock", 18) + "<div>" + text + "</div></div>"; }
  function topBlock(title, sub, actions) {
    return '<div class="lerp-top">' +
      '<div><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="btn btn-line btn-sm lerp-burger" data-act="burger" aria-label="Open menu">' + ic("menu", 15) + "</button>" +
      "<h1>" + title + "</h1></div><p>" + sub + "</p></div>" +
      '<div class="lerp-top-right"><span class="lerp-date">' + ic("calendar", 12) + " " + fmtD(TODAY_ISO) + " · " + h(ROLES[state.uiRole].name) + "</span>" + (actions || "") + "</div></div>";
  }


  /* ============================================================
     VIEWS
     ============================================================ */
  const VIEWS = {
    dashboard: viewDashboard, matters: viewMatters, clients: viewClients, portal: viewPortal, documents: viewDocuments,
    calendar: viewCalendar, time: viewTime, billing: viewBilling, trust: viewTrust, journals: viewJournals, accounts: viewAccounts,
    ai: viewAI, reports: viewReports, hr: viewHr, branches: viewBranches, team: viewTeam, integrations: viewIntegrations,
    migration: viewMigration, settings: viewSettings
  };
  function render() {
    if (!canView(state.view)) state.view = "dashboard";
    renderSide();
    const host = $("#lerpView");
    if (!host) return;
    host.innerHTML = (Object.prototype.hasOwnProperty.call(VIEWS, state.view) ? VIEWS[state.view] : viewDashboard)();
    postRender();
  }
  function postRender() {
    if (state.view === "dashboard") {
      const counts = { paid: 0, sent: 0, overdue: 0, proforma: 0 };
      state.invoices.forEach(inv => { if (!walledInv(inv)) counts[invState(inv).key]++; });
      const segs = [
        { label: "Paid", value: counts.paid, color: "#0b7d59" },
        { label: "Sent", value: counts.sent, color: "#22708f" },
        { label: "Overdue", value: counts.overdue, color: "#c2414b" },
        { label: "Proforma", value: counts.proforma, color: "#9db3a8" }
      ].filter(s => s.value > 0);
      const host = $("#dashDonut");
      if (host && segs.length) ZS.donut(host, { segments: segs, centerValue: state.invoices.filter(i => !walledInv(i)).length, centerLabel: "invoices" });
    }
    if (state.view === "trust") updatePayHint();
    if (state.view === "ai") { const ro = $("#aiResearchOut"); if (ro && state.ai.query) ro.innerHTML = researchOutHTML(); }
  }
  function av(name, cls) { return '<span class="avatar ' + (cls || "avatar-sm") + '">' + h(ZS.initials(name)) + "</span>"; }

  /* ---------- dashboard ---------- */
  function viewDashboard() {
    const t = moneyTotals();
    const ms = monthly();
    const maxV = Math.max.apply(null, ms.map(m => Math.max(m.billed, m.collected))) || 1;
    const dls = sortedDeadlines().filter(d => daysFrom(d.date) <= 14).slice(0, 6);
    const tasks = state.tasks.filter(x => x.status !== "Done" && daysFrom(x.due) <= 2 && !(x.matterId && isWalled(matter(x.matterId)))).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
    const risks = state.matters.filter(m => !isWalled(m)).map(m => ({ m, r: matterRisk(m) })).filter(x => x.r.level !== "Low").sort((a, b) => b.r.score - a.r.score).slice(0, 4);
    const audit = state.audit.filter(auditVisible).slice(-4).reverse();
    const pendingAI = Object.keys(state.analyses).filter(k => { const d = state.docs.find(x => x.id === k); return !(d && isWalled(matter(d.matterId))) && state.analyses[k].status === "pending"; }).length + state.notes.filter(n => n.status === "pending").length;
    const confN = state.matters.filter(m => !isWalled(m) && hasConflict(m)).length;

    const kpis =
      '<div class="lerp-kpis">' +
        '<div class="lerp-kpi"><span class="k">' + ic("receipt", 12) + " Billed · issued invoices</span><b>" + KES(t.billed) + "</b><small>Fees, disbursements and VAT on issued invoices</small></div>" +
        '<div class="lerp-kpi"><span class="k">' + ic("check-circle", 12) + " Collected</span><b>" + KES(t.collected) + "</b><small>Bank transfers and M-PESA STK Push receipts</small></div>" +
        '<div class="lerp-kpi' + (t.overdue > 0 ? " rose" : "") + '"><span class="k">' + ic("clock", 12) + " Outstanding</span><b>" + KES(t.outstanding) + "</b><small>" + (t.overdueCount ? "Includes " + KES(t.overdue) + " overdue on " + t.overdueCount + " invoice" + (t.overdueCount > 1 ? "s" : "") : "Nothing overdue") + "</small></div>" +
        '<div class="lerp-kpi' + (t.rate >= 80 ? "" : " amber") + '"><span class="k">' + ic("trending-up", 12) + " Collection rate</span><b>" + t.rate + "%</b><small>" + state.matters.filter(m => m.stage !== "Closed" && !isWalled(m)).length + " open matters · " + state.matters.filter(m => !isWalled(m) && hasConflict(m)).length + " conflict flag" + (confN === 1 ? "" : "s") + "</small></div>" +
      "</div>";

    const chart =
      '<div class="panel lerp-panel">' +
        '<div class="panel-head"><div><div class="panel-title">Billed vs collected</div><div class="panel-sub">Last 6 months · fees, disbursements and VAT</div></div>' +
          '<div class="row gap-8" style="align-items:center"><span class="lerp-meta">' + KES(ms.reduce((s, m) => s + m.billed, 0)) + " billed</span></div></div>" +
        '<div class="panel-body">' +
          '<div class="lerp-mchart">' + ms.map(m =>
            '<div class="lerp-mcol"><div class="lerp-mbars">' +
              '<div class="lerp-mbar billed" style="height:' + Math.max(2, Math.round((m.billed / maxV) * 100)) + '%" title="Billed ' + KES(m.billed) + '"></div>' +
              '<div class="lerp-mbar collected" style="height:' + Math.max(2, Math.round((m.collected / maxV) * 100)) + '%" title="Collected ' + KES(m.collected) + '"></div>' +
            "</div><span>" + h(m.label) + "</span></div>").join("") + "</div>" +
          '<div class="lerp-legend"><span><i style="background:rgba(11,125,89,.3)"></i>Billed</span><span><i style="background:var(--em-bright)"></i>Collected</span></div>' +
        "</div>" +
      "</div>";

    const dueList = dls.length
      ? '<div class="lerp-list">' + dls.map(d => {
          const f = dlFlag(d.date);
          return '<div class="lerp-li"><span class="lerp-li-ic ' + f.cls + '">' + ic(d.kind === "Hearing" ? "calendar" : d.kind === "Tender" ? "briefcase" : "clock", 14) + "</span>" +
            '<div class="lerp-li-main"><b>' + h(d.title) + '</b><span>' + (d.matterId ? h(matterLabel(d.matterId)) : "Firm-wide") + (d.court ? " · " + h(d.court) : "") + "</span></div>" +
            '<div class="lerp-li-side"><em>' + fmtShort(d.date) + "</em>" + badge(f.label, f.tone) + "</div></div>";
        }).join("") + "</div>"
      : '<div class="lerp-empty">Nothing due in the next two weeks.</div>';

    const taskList = tasks.length
      ? '<div class="lerp-list">' + tasks.map(x =>
          '<div class="lerp-li"><span class="lerp-li-ic ' + (daysFrom(x.due) < 0 ? "rose" : "warn") + '">' + ic("check-circle", 14) + "</span>" +
          '<div class="lerp-li-main"><b>' + h(x.title) + '</b><span>' + h(staffLabel(x.assignee)) + (x.matterId ? " · " + h(matterLabel(x.matterId)) : "") + " · due " + fmtShort(x.due) + "</span></div>" +
          '<div class="lerp-li-side">' + taskBadge(x) + "</div></div>").join("") + "</div>"
      : '<div class="lerp-empty">No tasks due — nicely ahead.</div>';

    const riskList = risks.length
      ? '<div class="lerp-list">' + risks.map(x =>
          '<div class="lerp-li"><span class="lerp-li-ic ' + (x.r.level === "High" ? "rose" : "warn") + '">' + ic("alert", 14) + "</span>" +
          '<div class="lerp-li-main"><b>' + h(x.m.id + " · " + x.m.title) + '</b><span>' + h(x.r.flags.join(" · ") || "No flags") + "</span></div>" +
          '<div class="lerp-li-side">' + badge(x.r.level + " " + x.r.score, x.r.tone) + '<button type="button" class="btn btn-line btn-xs" data-act="matter-open" data-id="' + x.m.id + '">Open</button></div></div>').join("") + "</div>"
      : '<div class="lerp-empty">No matter risk flags.</div>';

    const auditList = audit.map(r =>
      '<div class="lerp-li"><span class="lerp-li-ic sky">' + ic("shield", 14) + "</span>" +
      '<div class="lerp-li-main"><b>' + h(r.action) + '</b><span>' + h(r.detail) + " · " + h(r.at) + '</span></div><div class="lerp-li-side"><span class="lerp-hash">#' + r.seq + " " + h(r.hash.slice(0, 8)) + "</span></div></div>").join("");

    return topBlock("Practice overview",
      "Where the firm stands today — billing, cash, court dates and the items that need a partner's eye.",
      (can("billing.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="new-invoice">' + ic("plus", 13) + ' New invoice</button>' : "") +
      (canView("ai") ? '<button type="button" class="btn btn-line btn-sm" data-act="go" data-view="ai">' + ic("sparkles", 13) + " AI review queue" + (pendingAI ? " (" + pendingAI + ")" : "") + "</button>" : "")) +
      kpis +
      '<div class="lerp-grid lerp-grid-2-1">' + chart +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Due within 14 days</div><div class="panel-sub">Hearings, filing deadlines and tenders</div></div>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-act="go" data-view="calendar">All ' + ic("arrow-right", 12) + "</button></div>" + dueList + "</div>" +
      "</div>" +
      '<div class="lerp-grid lerp-grid-2">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Tasks needing attention</div><div class="panel-sub">Overdue and due within two days</div></div>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-act="go" data-view="calendar">Open ' + ic("arrow-right", 12) + "</button></div>" + taskList + "</div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Matter risk flags</div><div class="panel-sub">Conflict, deadline, task and billing signals</div></div>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-act="go" data-view="ai">Review ' + ic("arrow-right", 12) + "</button></div>" + riskList + "</div>" +
      "</div>" +
      '<div class="lerp-grid lerp-grid-2">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Invoices by status</div><div class="panel-sub">Issued and proforma invoices</div></div>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-act="go" data-view="billing">Billing ' + ic("arrow-right", 12) + "</button></div>" +
        '<div class="panel-body"><div id="dashDonut"></div></div></div>' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Trust audit trail</div><div class="panel-sub">Latest hash-chained entries</div></div>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-act="go" data-view="trust">Trust ' + ic("arrow-right", 12) + "</button></div>" +
        '<div class="lerp-list">' + auditList + "</div></div>" +
      "</div>";
  }

  /* ---------- matters ---------- */
  const STAGE_TONE = { "Intake": "mute", "Conflict check": "rose", "Open": "sky", "Work in progress": "amber", "Hearing": "sand", "Billing": "sky", "Closed": "em" };
  function stageBadge(s) { return badge(s, STAGE_TONE[s] || "mute"); }
  function filteredMatters() {
    const f = state.filters.matters, q = (f.q || "").trim().toLowerCase();
    return state.matters.filter(m => {
      if (isWalled(m)) return false;
      if (f.stage && m.stage !== f.stage) return false;
      if (f.adv && m.advocate !== f.adv) return false;
      if (q && !(m.id + " " + m.title + " " + clientName(m.client) + " " + m.practice).toLowerCase().includes(q)) return false;
      return true;
    });
  }
  function nextHearing(m) {
    return state.deadlines.filter(d => d.matterId === m.id && d.kind === "Hearing" && daysFrom(d.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date))[0] || null;
  }
  function matterRowsHTML() {
    const rows = filteredMatters().sort((a, b) => (a.stage === "Closed" ? 1 : 0) - (b.stage === "Closed" ? 1 : 0) || b.opened.localeCompare(a.opened));
    if (!rows.length) return '<tr><td colspan="7"><div class="lerp-empty">No matters match these filters.</div></td></tr>';
    return rows.map(m => {
      const nh = nextHearing(m);
      return '<tr class="clickable" data-act="matter-open" data-id="' + m.id + '">' +
        '<td><div class="cell-title">' + h(m.id) + (hasConflict(m) ? " " + badge("Conflict", "rose") : "") + ((m.walls || []).length ? " " + badge("Ethical wall", "amber") : "") + '</div><div class="cell-sub">' + h(m.title) + "</div></td>" +
        "<td>" + h(clientName(m.client)) + "</td>" +
        "<td>" + h(m.practice) + "</td>" +
        "<td>" + stageBadge(m.stage) + "</td>" +
        "<td>" + h(staffLabel(m.advocate)) + "</td>" +
        "<td>" + (nh ? '<span class="num">' + fmtShort(nh.date) + "</span> " + badge(dlFlag(nh.date).label, dlFlag(nh.date).tone) : '<span class="lerp-meta">—</span>') + "</td>" +
        '<td class="num">' + KES(m.fee) + "</td></tr>";
    }).join("");
  }
  function viewMatters() {
    const f = state.filters.matters;
    const visible = state.matters.filter(m => !isWalled(m));
    const total = visible.length;
    const advs = Array.from(new Set(visible.map(m => m.advocate)));
    return topBlock("Matters", "The full matter lifecycle — intake, conflict checks, work in progress, hearings and billing.",
      can("matter.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="new-matter">' + ic("plus", 13) + " New matter</button>" : "") +
      '<div class="lerp-toolbar"><div class="lerp-toolbar-left">' +
        '<div class="lerp-search">' + ic("search", 14) + '<input class="input" id="matterSearch" placeholder="Search matters, clients, practice" value="' + h(f.q) + '"></div>' +
        '<select class="select lerp-filter" id="matterStage" aria-label="Filter by stage">' + optList(STAGES.map(s => [s, s]), f.stage, "All stages") + "</select>" +
        '<select class="select lerp-filter" id="matterAdv" aria-label="Filter by advocate">' + optList(advs.map(a => [a, staffLabel(a)]), f.adv, "All advocates") + "</select>" +
      '</div><div class="lerp-toolbar-right"><span class="lerp-meta" id="matterCount"></span></div></div>' +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr>' +
        "<th>Matter</th><th>Client</th><th>Practice</th><th>Stage</th><th>Advocate</th><th>Next hearing</th><th class=\"num\">Fee</th>" +
      '</tr></thead><tbody id="matterRows">' + matterRowsHTML() + "</tbody></table></div></div>";
  }
  function refreshMatterRows() {
    const tb = $("#matterRows");
    if (tb) tb.innerHTML = matterRowsHTML();
    const c = $("#matterCount");
    if (c) c.textContent = filteredMatters().length + " of " + state.matters.filter(m => !isWalled(m)).length + " matters";
  }
  function openMatter(id) {
    const m = matter(id);
    if (!m) return;
    if (isWalled(m)) { toast("Ethical wall", "This matter is screened from your role by an ethical wall.", "warn"); return; }
    const conflict = hasConflict(m);
    const idx = STAGES.indexOf(m.stage);
    const stages = STAGES.map((s, i) => {
      let cls = i < idx ? "done" : i === idx ? "now" : "";
      if (s === "Conflict check" && conflict) cls = "conflict";
      return '<span class="lerp-stage ' + cls + '">' + s + "</span>";
    }).join("");
    const dls = state.deadlines.filter(d => d.matterId === m.id).sort((a, b) => a.date.localeCompare(b.date));
    const invs = state.invoices.filter(i => i.matterId === m.id);
    const filings = m.filings || [];

    let body = '<div class="lerp-stages">' + stages + "</div>";
    if (conflict) {
      body += '<div class="lerp-lockmsg" style="border-color:rgba(194,65,75,.3);background:var(--rose-wash);margin-top:10px;padding:12px 14px;align-items:flex-start">' +
        '<span style="color:var(--rose)">' + ic("alert", 17) + "</span><div><b style=\"color:var(--text)\">Potential conflict of interest</b><br>Adverse party <b>" + h((m.adverse || []).join(", ")) + "</b> is also a client of the firm. Work stays paused at Conflict check until a partner clears it." +
        (can("conflict.clear") ? '<div style="margin-top:8px"><button type="button" class="btn btn-line btn-xs" data-act="matter-conflict-clear" data-id="' + m.id + '">' + ic("check", 12) + " Clear conflict check</button></div>" : "") +
        "</div></div>";
    } else if (m.cleared) {
      body += '<div class="lerp-ai-flag ok" style="margin-top:8px">' + ic("check-circle", 14) + '<span>Conflict check cleared — no party on this matter is an existing client.</span></div>';
    }
    body += '<div class="lerp-sec-title">' + ic("briefcase", 12) + "Matter details</div>" +
      '<div class="lerp-dl">' +
        "<div><span>Client</span><b>" + h(clientName(m.client)) + "</b></div>" +
        "<div><span>Practice area</span><b>" + h(m.practice) + "</b></div>" +
        "<div><span>Lead advocate</span><b>" + h(staffLabel(m.advocate)) + "</b></div>" +
        "<div><span>Branch</span><b>" + h(branchName(m.branch)) + "</b></div>" +
        "<div><span>File location</span><b>" + h(fileOf(m).location) + " <span class='lerp-meta'>· " + h(fileOf(m).holder) + "</span></b></div>" +
        "<div><span>Fee estimate</span><b>" + KES(m.fee) + " <span class='lerp-meta'>· cost " + KES(m.cost) + "</span></b></div>" +
        "<div><span>Opened</span><b>" + fmtD(m.opened) + "</b></div>" +
        "<div><span>Stage</span><b>" + h(m.stage) + "</b></div>" +
        (m.court ? "<div><span>Court</span><b>" + h(m.court.name) + "</b></div><div><span>Case number</span><b>" + h(m.court.caseNo) + "</b></div>" : "") +
        ((m.adverse || []).length ? "<div><span>Adverse party</span><b>" + h(m.adverse.join(", ")) + "</b></div>" : "") +
        '<div class="span2" style="grid-column:1/-1"><span>Description</span><b>' + h(m.description) + "</b></div>" +
      "</div>";

    const wallNames = (m.walls || []).map(s => staffLabel(s)).join(", ");
    body += '<div class="lerp-sec-title">' + ic("shield", 12) + "Ethical wall</div>" +
      ((m.walls || []).length
        ? '<div class="lerp-ai-flag" style="margin-bottom:8px">' + ic("lock", 14) + '<span><b>Screened:</b> ' + h(wallNames) + " cannot see this matter." + (m.wallNote ? " " + h(m.wallNote) : "") + "</span></div>"
        : '<div class="lerp-meta" style="margin-bottom:8px">No ethical wall on this matter — everyone with matter access can see it.</div>') +
      (can("wall.manage") ? '<button type="button" class="btn btn-line btn-xs" data-act="wall-edit" data-id="' + m.id + '">' + ic("shield", 12) + " Manage ethical wall</button>" : "");

    body += '<div class="lerp-sec-title">' + ic("calendar", 12) + "Hearings &amp; deadlines</div>" +
      (dls.length ? '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + dls.map(d => {
        const f = dlFlag(d.date);
        return '<div class="lerp-li" style="padding:9px 12px"><span class="lerp-li-ic ' + f.cls + '" style="width:26px;height:26px">' + ic(d.kind === "Hearing" ? "calendar" : "clock", 12) + "</span>" +
          '<div class="lerp-li-main"><b>' + h(d.title) + " · " + h(d.kind) + "</b><span>" + (d.court ? h(d.court) : "Filing deadline") + "</span></div>" +
          '<div class="lerp-li-side"><em>' + fmtShort(d.date) + "</em>" + badge(f.label, f.tone) + "</div></div>";
      }).join("") + "</div>" : '<div class="lerp-meta">No dates linked to this matter yet.</div>');

    body += '<div class="lerp-sec-title">' + ic("stamp", 12) + "Filings &amp; court records</div>" +
      (filings.length ? '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-bottom:10px">' + filings.map(f =>
        '<div class="lerp-li" style="padding:9px 12px"><span class="lerp-li-ic" style="width:26px;height:26px">' + ic("file", 12) + "</span>" +
        '<div class="lerp-li-main"><b>' + h(f.title) + "</b><span>" + (f.ref ? h(f.ref) + " · " : "") + fmtD(f.date) + "</span></div></div>").join("") + "</div>"
        : '<div class="lerp-meta" style="margin-bottom:10px">No filings or court records logged yet.</div>');
    if (can("matter.edit")) {
      body += '<div class="lerp-inline-form"><h4>' + ic("plus", 13) + "Log a filing or court record</h4>" +
        '<div class="lerp-form-grid">' +
          '<div class="field"><label class="label" for="filTitle">Filing / record</label><input class="input" id="filTitle" placeholder="e.g. Mention — directions taken"></div>' +
          '<div class="field"><label class="label" for="filDate">Date</label><input class="input" id="filDate" type="date" value="' + TODAY_ISO + '"></div>' +
          '<div class="field"><label class="label" for="filRef">Court reference <small>optional</small></label><input class="input" id="filRef" placeholder="' + h(m.court ? m.court.caseNo : "e.g. COMM/1245/2026") + '"></div>' +
          '<div class="field" style="justify-content:flex-end"><button type="button" class="btn btn-solid btn-sm" data-act="filing-save" data-id="' + m.id + '">' + ic("check", 13) + " Save record</button></div>" +
        "</div></div>";
    }

    body += '<div class="lerp-sec-title">' + ic("receipt", 12) + "Invoices on this matter</div>" +
      (invs.length ? '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + invs.map(i => {
        const st = invState(i), tt = invTotals(i);
        return '<div class="lerp-li" style="padding:9px 12px"><span class="lerp-li-ic" style="width:26px;height:26px">' + ic("receipt", 12) + "</span>" +
          '<div class="lerp-li-main"><b>' + h(i.id) + "</b><span>Issued " + fmtD(i.date) + " · total " + KES(tt.total) + " · balance " + KES(tt.balance) + "</span></div>" +
          '<div class="lerp-li-side">' + badge(st.label, st.tone) + "</div></div>";
      }).join("") + "</div>" : '<div class="lerp-meta">Nothing has been billed on this matter yet.</div>');

    const foot = [];
    if (can("matter.edit")) {
      const ns = nextStage(m.stage);
      if (ns) foot.push('<button type="button" class="btn btn-solid btn-sm" data-act="matter-advance" data-id="' + m.id + '">Advance to ' + h(ns) + " " + ic("arrow-right", 13) + "</button>");
      if (m.stage !== "Closed") foot.push('<button type="button" class="btn btn-line btn-sm" data-act="matter-close" data-id="' + m.id + '">Close matter</button>');
    }
    foot.push('<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Close</button>');
    openModal(m.id + " · " + m.title, body, foot.join(""), true);
  }
  function openNewMatter(clientId) {
    if (!can("matter.edit")) { toast("Read-only role", "Switch to an advocate, partner or the managing partner to open matters.", "warn"); return; }
    const body = '<div class="lerp-form-grid">' +
      '<div class="field span2"><label class="label" for="nmTitle">Matter title</label><input class="input" id="nmTitle" placeholder="e.g. Lease review — Kilimani offices"></div>' +
      '<div class="field"><label class="label" for="nmClient">Client</label><select class="select" id="nmClient">' + clientOpts(clientId) + "</select></div>" +
      '<div class="field"><label class="label" for="nmPractice">Practice area</label><select class="select" id="nmPractice">' + optList(PRACTICES.map(p => [p, p]), "Litigation") + "</select></div>" +
      '<div class="field"><label class="label" for="nmAdvocate">Lead advocate</label><select class="select" id="nmAdvocate">' + staffOpts("wanjiru") + "</select></div>" +
      '<div class="field"><label class="label" for="nmBranch">Branch / office</label><select class="select" id="nmBranch">' + optList((state.branches || []).map(b => [b.id, b.name]), (state.staff.find(s => s.slug === "wanjiru") || {}).branch || "br1") + "</select></div>" +
      '<div class="field"><label class="label" for="nmFee">Fee estimate (KES)</label><input class="input" id="nmFee" type="number" min="0" step="1000" placeholder="150000"></div>' +
      '<div class="field"><label class="label" for="nmAdverse">Adverse party <small>optional · comma separated</small></label><input class="input" id="nmAdverse" placeholder="e.g. Tandaza Traders Ltd"></div>' +
      '<div class="field"><label class="label" for="nmCourt">Court / forum <small>optional</small></label><input class="input" id="nmCourt" placeholder="e.g. Milimani Commercial Court"></div>' +
      '<div class="field"><label class="label" for="nmCase">Case number <small>optional</small></label><input class="input" id="nmCase" placeholder="e.g. COMM/1245/2026"></div>' +
      '<div class="field span2"><label class="label" for="nmDesc">Scope</label><textarea class="textarea" id="nmDesc" rows="3" placeholder="What the firm is instructed to do"></textarea></div>' +
      '</div><div class="note" style="margin-top:12px">' + ic("shield", 13) + " <span>Opening a matter runs a conflict check against every existing client and adverse party on file.</span></div>";
    openModal("New matter", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="matter-create">' + ic("check", 13) + " Open matter</button>", true);
  }
  function createMatter() {
    const title = ($("#nmTitle").value || "").trim();
    const clientId = $("#nmClient").value;
    const fee = Math.max(0, Number($("#nmFee").value) || 0);
    if (!title) { toast("Title needed", "Give the matter a short descriptive title.", "warn"); $("#nmTitle").focus(); return; }
    if (!clientId) { toast("Client needed", "Pick the client this matter is for.", "warn"); return; }
    const adverse = ($("#nmAdverse").value || "").split(",").map(s => s.trim()).filter(Boolean);
    const conflict = adverse.some(a => state.clients.some(c => c.id !== clientId && c.name.toLowerCase() === a.toLowerCase()));
    const id = "M-2026-" + String(state.seq.matter++).padStart(3, "0");
    const m = {
      id, client: clientId, title, practice: $("#nmPractice").value, stage: conflict ? "Conflict check" : "Open",
      advocate: $("#nmAdvocate").value, opened: TODAY_ISO, fee, cost: 0, adverse, branch: ($("#nmBranch") && $("#nmBranch").value) || "br1", walls: [], wallNote: "",
      court: ($("#nmCourt").value || "").trim() || ($("#nmCase").value || "").trim() ? { name: ($("#nmCourt").value || "").trim() || "Court", caseNo: ($("#nmCase").value || "").trim() } : null,
      description: ($("#nmDesc").value || "").trim() || "Scope to be confirmed.", filings: [], cleared: false
    };
    state.matters.unshift(m);
    save();
    audit("Matter opened", id + " · " + title + " for " + clientName(clientId) + " · " + branchName(m.branch) + (conflict ? " — conflict check flagged" : ""));
    if (state.view !== "matters") { state.view = "matters"; }
    render();
    openMatter(id);
    if (conflict) toast("Conflict flagged", "Adverse party matches an existing client — matter parked at Conflict check.", "warn");
    else toast("Matter opened", id + " · " + title);
  }
  function advanceMatter(id) {
    const m = matter(id);
    if (!m) return;
    const ns = nextStage(m.stage);
    if (!ns) return;
    m.stage = ns;
    if (ns === "Closed") m.closedAt = TODAY_ISO;
    save();
    audit("Matter stage changed", m.id + " moved to " + ns);
    render();
    openMatter(id);
    toast("Stage updated", m.id + " moved to " + ns);
  }

  /* ---------- clients & intake ---------- */
  function clientsRowsHTML() {
    const q = (state.filters.clients.q || "").trim().toLowerCase();
    const rows = state.clients.filter(c => !q || (c.name + " " + c.contact + " " + c.email + " " + c.type).toLowerCase().includes(q));
    if (!rows.length) return '<tr><td colspan="7"><div class="lerp-empty">No clients match that search.</div></td></tr>';
    return rows.map(c => {
      const ms = state.matters.filter(m => m.client === c.id && !isWalled(m));
      const openBal = openBalance(c.id);
      const tb = clientBalance(c.id);
      return '<tr class="clickable" data-act="client-open" data-id="' + c.id + '">' +
        '<td><div class="row gap-8" style="align-items:center">' + av(c.name) + '<div><div class="cell-title">' + h(c.name) + '</div><div class="cell-sub">' + h(c.contact) + " · " + h(c.phone) + "</div></div></div></td>" +
        "<td>" + h(c.type) + "</td>" +
        "<td>" + h(c.email) + "</td>" +
        '<td class="num">' + ms.length + "</td>" +
        '<td class="num">' + KES(tb) + "</td>" +
        '<td class="num">' + (openBal > 0 ? '<span style="color:var(--rose)">' + KES(openBal) + "</span>" : KES(0)) + "</td>" +
        "<td>" + fmtD(c.since) + "</td></tr>";
    }).join("");
  }
  function prospectsHTML() {
    let out = '<div class="lerp-kanban">';
    PROSPECT_STAGES.forEach((stageName, i) => {
      const cards = state.prospects.filter(p => p.stage === i);
      out += '<div class="lerp-kcol"><h4><span>' + h(stageName) + "</span><span>" + cards.length + "</span></h4>" +
        (cards.length ? cards.map(p =>
          '<div class="lerp-kcard"><b>' + h(p.name) + "</b><span>" + h(p.contact) + " · " + h(p.source) + "</span><span>" + h(p.note) + '</span><span class="lerp-hash" style="display:block;margin-top:5px">' + KES(p.value) + "</span>" +
          (can("client.edit") ? '<div class="kc-actions">' +
            (i < PROSPECT_STAGES.length - 1 ? '<button type="button" class="btn btn-line btn-xs" data-act="prospect-advance" data-id="' + p.id + '">Advance ' + ic("arrow-right", 11) + "</button>" : "") +
            (i === PROSPECT_STAGES.length - 1 ? '<button type="button" class="btn btn-solid btn-xs" data-act="prospect-convert" data-id="' + p.id + '">Convert to client</button>' : "") +
          "</div>" : "") + "</div>").join("") : '<div class="lerp-meta" style="padding:6px 2px">Nothing at this stage.</div>') +
        "</div>";
    });
    return out + "</div>";
  }
  function issuesHTML() {
    if (!state.issues.length) return '<div class="lerp-empty">No client issues logged.</div>';
    const list = state.issues.slice().sort((a, b) => (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) || b.opened.localeCompare(a.opened));
    return '<div class="panel lerp-panel"><div class="lerp-list">' + list.map(i =>
      '<div class="lerp-li"><span class="lerp-li-ic ' + (i.status === "open" ? "warn" : "") + '">' + ic(i.status === "open" ? "alert" : "check-circle", 14) + "</span>" +
      '<div class="lerp-li-main"><b>' + h(i.title) + " · " + h(clientName(i.client)) + "</b><span>" + h(i.detail) + (i.note ? " — " + h(i.note) : "") + " · logged " + fmtD(i.opened) + "</span></div>" +
      '<div class="lerp-li-side">' + badge(i.status === "open" ? "Open" : "Resolved", i.status === "open" ? "rose" : "em") +
      (can("client.edit") ? '<button type="button" class="btn btn-line btn-xs" data-act="issue-toggle" data-id="' + i.id + '">' + (i.status === "open" ? "Mark resolved" : "Reopen") + "</button>" : "") +
      "</div></div>").join("") + "</div></div>";
  }
  function viewClients() {
    const f = state.filters.clients;
    const tab = f.tab || "clients";
    const tabs = [["clients", "Clients", state.clients.length], ["prospects", "Prospects", state.prospects.length], ["issues", "Issues", state.issues.filter(i => i.status === "open").length]];
    let body;
    if (tab === "prospects") body = prospectsHTML();
    else if (tab === "issues") body = issuesHTML();
    else body = '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr>' +
      "<th>Client</th><th>Type</th><th>Email</th><th class=\"num\">Matters</th><th class=\"num\">Trust balance</th><th class=\"num\">Open invoices</th><th>Client since</th>" +
      '</tr></thead><tbody id="clientRows">' + clientsRowsHTML() + "</tbody></table></div></div>";

    return topBlock("Clients & intake", "Every client, live prospect and service issue in one pipeline — with a conflict-checked path from enquiry to instruction.",
      can("client.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="new-client">' + ic("plus", 13) + " New client</button>" : "") +
      '<div class="lerp-toolbar"><div class="lerp-toolbar-left"><div class="lerp-tabs">' +
        tabs.map(t => '<button type="button" class="lerp-tab' + (tab === t[0] ? " on" : "") + '" data-act="ctab" data-tab="' + t[0] + '">' + t[1] + "<span>" + t[2] + "</span></button>").join("") +
      '</div></div><div class="lerp-toolbar-right">' +
        (tab === "clients" ? '<div class="lerp-search">' + ic("search", 14) + '<input class="input" id="clientSearch" placeholder="Search clients" value="' + h(f.q) + '"></div>' : "") +
        (tab === "prospects" && can("client.edit") ? '<button type="button" class="btn btn-line btn-sm" data-act="new-prospect">' + ic("plus", 13) + " New prospect</button>" : "") +
        (tab === "issues" && can("client.edit") ? '<button type="button" class="btn btn-line btn-sm" data-act="new-issue">' + ic("plus", 13) + " Log issue</button>" : "") +
      "</div></div>" +
      '<div id="clientTabBody">' + body + "</div>";
  }
  /* ---------- client portal (firm side) ---------- */
  const PORTAL_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function portalCode() {
    let s = "";
    for (let i = 0; i < 12; i++) s += PORTAL_CHARS[Math.floor(Math.random() * PORTAL_CHARS.length)];
    return s;
  }
  function normPortalCode(code) { return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function fmtPortalCode(code) { return normPortalCode(code).replace(/(.{4})(?=.)/g, "$1-"); }
  function portalInviteState(inv) {
    if (inv.revoked) return { key: "revoked", label: "Revoked", tone: "mute" };
    if (inv.used || inv.usedAt) return { key: "used", label: "Used", tone: "sky" };
    if (daysFrom(inv.expires) < 0) return { key: "expired", label: "Expired", tone: "amber" };
    return { key: "active", label: "Active", tone: "em" };
  }
  function clientInvites(cid) { return ((state.portal && state.portal.invites) || []).filter(i => i.client === cid); }
  function portalBaseUrl() {
    if (!location.origin || location.protocol === "file:") return "lawerp-portal.html";
    return location.origin + location.pathname.replace(/[^/]*$/, "") + "lawerp-portal.html";
  }
  function portalLink(code) { return portalBaseUrl() + "?code=" + encodeURIComponent(fmtPortalCode(code)); }
  function portalLinkHTML(code) {
    return '<div class="lerp-linkbox"><span class="lerp-linkbox-url">' + h(portalLink(code)) + "</span>" +
      '<button type="button" class="btn btn-line btn-xs" data-act="portal-copy" data-code="' + h(code) + '">' + ic("copy", 12) + " Copy link</button></div>";
  }
  function portalUnread(clientId) {
    return ((state.portal && state.portal.messages) || []).filter(m => m.from === "client" && !m.read && (!clientId || m.client === clientId)).length;
  }
  function portalSharedDocs(cid) {
    return state.docs.filter(d => d.shared && matter(d.matterId) && matter(d.matterId).client === cid);
  }
  function portalClientSectionHTML(c) {
    const invites = clientInvites(c.id).slice().sort((a, b) => String(b.issued).localeCompare(String(a.issued)) || String(b.id).localeCompare(String(a.id)));
    const active = invites.find(i => portalInviteState(i).key === "active") || null;
    const latest = active || invites[0] || null;
    const shared = portalSharedDocs(c.id);
    const canManage = can("portal.manage");
    let out = '<div class="lerp-portal-box">';
    if (latest) {
      const st = portalInviteState(latest);
      const sub = active
        ? 'Link <span class="lerp-hash">' + h(fmtPortalCode(latest.code)) + "</span> · expires " + fmtD(latest.expires) + " · not yet used"
        : st.key === "used" ? "Used " + h(latest.usedAt || "") : st.key === "expired" ? "Expired " + fmtD(latest.expires) : "Revoked by the firm";
      out += '<div class="lerp-portal-row"><div><b>' + (active ? "One-time sign-in link" : "Latest sign-in link") + " " + badge(st.label, st.tone) + "</b><span>" + sub + "</span></div>" +
        (canManage ? '<div class="row gap-6 wrap"><button type="button" class="btn btn-line btn-xs" data-act="portal-view-invite" data-id="' + latest.id + '">' + ic("external", 12) + " Details</button></div>" : "") + "</div>";
      if (active) out += '<div style="padding:0 12px 10px">' + portalLinkHTML(active.code) + "</div>";
    } else {
      out += '<div class="lerp-portal-row"><div><b>No portal link yet</b><span>Create a one-time sign-in link for ' + h(c.contact || c.name) + " — it works once and expires after 7 days.</span></div></div>";
    }
    out += '<div class="lerp-portal-row"><div><b>Shared documents ' + badge(shared.length + " visible", shared.length ? "em" : "mute") + "</b><span>" +
      (shared.length ? shared.map(d => h(d.name)).join(" · ") : "Nothing on this client's matters is shared to the portal yet. Open a document and choose “Share to portal”.") + "</span></div></div>";
    if (canManage) {
      out += '<div class="row gap-8 wrap" style="padding:10px 12px;border-top:1px solid var(--line)">' +
        (active ? '<button type="button" class="btn btn-line btn-sm" data-act="portal-revoke" data-id="' + active.id + '" data-client="' + c.id + '">' + ic("x-circle", 13) + " Revoke link</button>" : "") +
        '<button type="button" class="btn ' + (active ? "btn-line" : "btn-solid") + ' btn-sm" data-act="portal-invite" data-id="' + c.id + '">' + ic("link", 13) + (active ? " New link" : " Create one-time link") + "</button>" +
        '<button type="button" class="btn btn-line btn-sm" data-act="portal-thread" data-id="' + c.id + '">' + ic("message", 13) + " Message thread" + (portalUnread(c.id) ? " (" + portalUnread(c.id) + ")" : "") + "</button>" +
        "</div>";
    }
    return out + "</div>";
  }
  function openPortalInviteModal(invId) {
    const inv = (state.portal.invites || []).find(i => i.id === invId);
    if (!inv) return;
    const st = portalInviteState(inv), c = client(inv.client);
    const body = '<p class="lerp-meta">Send this link to <b>' + h(inv.email || (c ? c.email : "")) + "</b>. Whoever opens it signs in to the portal for <b>" + h(c ? c.name : "the client") +
      "</b> and sees only that client's matters, shared documents, invoices, trust ledger and messages. It works once and expires on " + fmtD(inv.expires) + ".</p>" +
      portalLinkHTML(inv.code) +
      '<div class="lerp-dl" style="margin-top:14px">' +
        "<div><span>Client</span><b>" + h(c ? c.name : "—") + "</b></div>" +
        "<div><span>Status</span><b>" + badge(st.label, st.tone) + "</b></div>" +
        "<div><span>Issued</span><b>" + fmtD(inv.issued) + " · " + h(staffLabel(inv.issuedBy)) + "</b></div>" +
        "<div><span>Expires</span><b>" + fmtD(inv.expires) + "</b></div>" +
        (inv.usedAt ? "<div><span>Used</span><b>" + h(inv.usedAt) + "</b></div>" : "") +
      "</div>" +
      '<div class="note" style="margin-top:12px">' + ic("info", 13) + "<span>Demo: a copy was queued to the client's demo inbox (bora.mailbox). The link points at lawerp-portal.html in this browser.</span></div>";
    const foot = [];
    if (st.key === "active") foot.push('<a class="btn btn-solid btn-sm" href="' + h(portalLink(inv.code)) + '" target="_blank" rel="noopener">' + ic("external", 13) + " Open portal</a>");
    if (st.key === "active" && can("portal.manage")) foot.push('<button type="button" class="btn btn-line btn-sm" data-act="portal-revoke" data-id="' + inv.id + '">' + ic("x-circle", 13) + " Revoke link</button>");
    foot.push('<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Close</button>');
    openModal("Client portal link", body, foot.join(""), true);
  }
  function openPortalThread(clientId) {
    const c = client(clientId);
    if (!c) return;
    let changed = false;
    state.portal.messages.forEach(m => { if (m.client === clientId && m.from === "client" && !m.read) { m.read = true; changed = true; } });
    if (changed) { save(); renderSide(); }
    const list = state.portal.messages.filter(m => m.client === clientId).sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
    const canManage = can("portal.manage");
    const body = '<div class="lerp-meta" style="margin-bottom:10px">' + ic("shield", 12) + " Only " + h(c.name) + " and firm staff can see this thread. Messages sent here appear in the client's portal and are recorded in the audit trail.</div>" +
      (list.length ? '<div class="lerp-thread">' + list.map(m => {
        const mine = m.from === "firm";
        return '<div class="lerp-msg ' + (mine ? "firm" : "client") + '"><div class="lerp-msg-head"><b>' + h(m.author || (mine ? "Firm" : c.contact)) + "</b><span>" + (mine ? badge("Firm", "em") : "Client") + " · " + h(m.at) + "</span></div><p>" + h(m.text) + "</p></div>";
      }).join("") + "</div>" : '<div class="lerp-empty">No messages with this client yet.</div>') +
      (canManage
        ? '<div class="lerp-sec-title">' + ic("message", 12) + "Reply to " + h(c.contact || c.name) + "</div>" +
          '<div class="field"><textarea class="textarea" id="pmReplyText" rows="3" placeholder="Write a reply — it appears in the client portal"></textarea></div>' +
          '<div class="row gap-8 wrap" style="margin-top:10px"><button type="button" class="btn btn-solid btn-sm" data-act="portal-reply" data-id="' + c.id + '">' + ic("send", 13) + " Send reply</button></div>"
        : lockMsg("Your role can read this thread but not reply."));
    openModal("Portal messages · " + c.name, body, '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Close</button>', true);
  }
  function viewPortal() {
    const canManage = can("portal.manage");
    const invites = state.portal.invites || [];
    const active = invites.filter(i => portalInviteState(i).key === "active");
    const used = invites.filter(i => portalInviteState(i).key === "used");
    const sharedDocs = state.docs.filter(d => d.shared);
    const unread = portalUnread("");
    const kpis =
      '<div class="lerp-kpis">' +
        kpi("link", "Active one-time links", String(active.length), active.length ? "Single use · expire 7 days after issue" : "Issue one from a client record") +
        kpi("check-circle", "Portal sign-ins", String(used.length), "Links already used to sign in") +
        kpi("file", "Documents shared", String(sharedDocs.length), "of " + state.docs.length + " documents on file") +
        kpi("message", "Unread client messages", String(unread), unread ? "Waiting for a reply from the firm" : "Inbox is clear", unread ? "amber" : "") +
      "</div>";

    const rows = state.clients.map(c => {
      const inv = clientInvites(c.id).slice().sort((a, b) => String(b.issued).localeCompare(String(a.issued)) || String(b.id).localeCompare(String(a.id)));
      const act = inv.find(i => portalInviteState(i).key === "active");
      const lastUsed = inv.find(i => portalInviteState(i).key === "used");
      const latest = act || inv[0];
      const nDocs = portalSharedDocs(c.id).length;
      const un = portalUnread(c.id);
      const hasMsgs = state.portal.messages.some(m => m.client === c.id);
      return "<tr>" +
        '<td><div class="row gap-8" style="align-items:center">' + av(c.name) + '<div><div class="cell-title">' + h(c.name) + '</div><div class="cell-sub">' + h(c.email) + "</div></div></div></td>" +
        "<td>" + (latest ? badge(portalInviteState(latest).label, portalInviteState(latest).tone) : badge("No link", "mute")) + "</td>" +
        "<td>" + (act ? fmtD(act.expires) : "—") + "</td>" +
        '<td class="num">' + nDocs + "</td>" +
        "<td>" + (lastUsed ? "Used " + fmtShort(String(lastUsed.usedAt || TODAY_ISO).length > 11 ? TODAY_ISO : lastUsed.usedAt) : "—") + "</td>" +
        "<td>" + (un ? badge(un + " unread", "amber") : (hasMsgs ? badge("Read", "mute") : "—")) + "</td>" +
        '<td><div class="row gap-6 wrap">' +
          (act && canManage ? '<button type="button" class="btn btn-line btn-xs" data-act="portal-copy" data-code="' + h(act.code) + '">' + ic("copy", 12) + " Copy link</button>" : "") +
          '<button type="button" class="btn btn-line btn-xs" data-act="portal-thread" data-id="' + c.id + '">' + ic("message", 12) + " Thread" + (un ? " (" + un + ")" : "") + "</button>" +
          (canManage ? '<button type="button" class="btn btn-line btn-xs" data-act="portal-invite" data-id="' + c.id + '">' + ic("link", 12) + (act ? " New link" : " Issue link") + "</button>" : "") +
        "</div></td></tr>";
    }).join("");

    const msgs = state.portal.messages.slice().sort((a, b) => String(b.id).localeCompare(String(a.id), undefined, { numeric: true }));
    const msgRows = msgs.length
      ? '<div class="lerp-list">' + msgs.map(m => {
          const c = client(m.client);
          const mine = m.from === "firm";
          return '<div class="lerp-li"><span class="lerp-li-ic ' + (mine ? "" : "sky") + '">' + ic(mine ? "send" : "message", 14) + "</span>" +
            '<div class="lerp-li-main"><b>' + h(c ? c.name : "Client") + " · " + h(m.author || "") + " " + (mine ? badge("Firm", "em") : (m.read ? badge("Read", "mute") : badge("New", "amber"))) + "</b><span>" + h(m.text) + " · " + h(m.at) + "</span></div>" +
            '<div class="lerp-li-side"><button type="button" class="btn btn-line btn-xs" data-act="portal-thread" data-id="' + h(m.client) + '">Open thread</button></div></div>';
        }).join("") + "</div>"
      : '<div class="lerp-empty">No portal messages yet.</div>';

    const invSorted = invites.slice().sort((a, b) => String(b.issued).localeCompare(String(a.issued)) || String(b.id).localeCompare(String(a.id)));
    const invTable = invSorted.length
      ? '<div class="table-wrap"><table class="table"><thead><tr><th>Code</th><th>Client</th><th>Sent to</th><th>Issued</th><th>Expires</th><th>Status</th><th></th></tr></thead><tbody>' +
        invSorted.map(i => {
          const st = portalInviteState(i);
          return '<tr><td><span class="lerp-hash">' + h(fmtPortalCode(i.code)) + "</span></td>" +
            "<td>" + h(clientName(i.client)) + "</td>" +
            "<td>" + h(i.email || "—") + "</td>" +
            "<td>" + fmtD(i.issued) + " · " + h(staffLabel(i.issuedBy)) + "</td>" +
            "<td>" + fmtD(i.expires) + "</td>" +
            "<td>" + badge(st.label, st.tone) + (st.key === "used" && i.usedAt ? ' <span class="lerp-meta">' + h(String(i.usedAt).split(" · ")[0]) + "</span>" : "") + "</td>" +
            '<td><div class="row gap-6 wrap">' +
              (st.key === "active" && canManage ? '<button type="button" class="btn btn-line btn-xs" data-act="portal-copy" data-code="' + h(i.code) + '">' + ic("copy", 12) + " Copy link</button>" : "") +
              '<button type="button" class="btn btn-ghost btn-xs" data-act="portal-view-invite" data-id="' + i.id + '">' + ic("external", 12) + " Details</button>" +
              (st.key === "active" && canManage ? '<button type="button" class="btn btn-ghost btn-xs" data-act="portal-revoke" data-id="' + i.id + '">' + ic("x-circle", 12) + " Revoke</button>" : "") +
            "</div></td></tr>";
        }).join("") + "</tbody></table></div>"
      : '<div class="lerp-empty">No portal links issued yet.</div>';

    const how =
      '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">How the client portal works</div><div class="panel-sub">One-time links, scoped to one client</div></div>' + badge("lawerp-portal.html", "sand") + "</div>" +
        '<div class="lerp-list">' +
          secRow("link", "One-time sign-in link", "Issued per client and sent by email. It signs in once and expires after seven days; revoke it any time.") +
          secRow("users", "Scoped to one client", "A signed-in client sees only their own matters, shared documents, invoices, trust ledger and message thread.") +
          secRow("file", "Only shared documents", "Documents stay firm-only until you choose “Share to portal” on the document. Withdrawing it hides it immediately.") +
          secRow("wallet", "Payments post to the ledger", "A payment made in the portal records the receipt, posts the double-entry journal and lands in the audit chain.") +
        "</div>" +
        '<div class="panel-body" style="padding-top:12px"><a class="btn btn-line btn-sm" href="lawerp-portal.html" target="_blank" rel="noopener">' + ic("external", 13) + " Open the client portal</a></div>" +
      "</div>";

    return topBlock("Client portal", "Give each client one secure, one-time way in: their matters and timelines, the documents you choose to share, invoices with M-PESA payment, their trust ledger and a message thread with the firm.",
      '<a class="btn btn-line btn-sm" href="lawerp-portal.html" target="_blank" rel="noopener">' + ic("external", 13) + " Open client portal</a>") +
      kpis +
      '<div class="lerp-grid lerp-grid-2-1">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Clients &amp; portal status</div><div class="panel-sub">Who has a one-time link, what they can see and what they sent</div></div>' + badge(state.clients.length + " clients", "mute") + "</div>" +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Client</th><th>Link</th><th>Expires</th><th class="num">Shared docs</th><th>Last sign-in</th><th>Messages</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div></div>" +
        how +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("message", 12) + "Portal inbox — client messages</div>" +
      '<div class="panel lerp-panel">' + msgRows + "</div>" +
      '<div class="lerp-sec-title">' + ic("link", 12) + "One-time sign-in links</div>" +
      '<div class="panel lerp-panel">' + invTable + "</div>";
  }
  async function issuePortalLink(clientId) {
    if (!can("portal.manage")) { toast("Read-only role", "Switch role to manage client portal access.", "warn"); return; }
    const c = client(clientId);
    if (!c) return;
    (state.portal.invites || []).forEach(i => { if (i.client === clientId && portalInviteState(i).key === "active") i.revoked = true; });
    const inv = {
      id: "pi" + state.seq.invite++, code: portalCode(), client: clientId, email: c.email || "",
      issued: TODAY_ISO, issuedBy: actor().staff.slug, expires: addDays(TODAY_ISO, 7), used: false, usedAt: "", revoked: false
    };
    state.portal.invites.unshift(inv);
    save();
    await audit("Portal link issued", "One-time sign-in link for " + c.name + " · expires " + fmtD(inv.expires) + " · replaces any earlier active link");
    if (c.email) ZS.notify(c.email, "Your client portal sign-in link", state.firm.name + " sent you a one-time link to the client portal: " + portalLink(inv.code) + " — it works once and expires on " + fmtD(inv.expires) + ".", "portal");
    render();
    openPortalInviteModal(inv.id);
    toast("One-time link created", c.name + " · expires " + fmtD(inv.expires));
  }
  async function revokePortalLink(invId, reopenClient) {
    if (!can("portal.manage")) { toast("Read-only role", "Switch role to manage client portal access.", "warn"); return; }
    const inv = (state.portal.invites || []).find(i => i.id === invId);
    if (!inv) return;
    const cid = inv.client;
    inv.revoked = true;
    save();
    await audit("Portal link revoked", "One-time link for " + clientName(cid) + " revoked before use");
    render();
    if (reopenClient) openClient(cid); else closeModal();
    toast("Portal link revoked", "The link can no longer be used to sign in.", "info");
  }
  async function sendPortalReply(clientId) {
    if (!can("portal.manage")) { toast("Read-only role", "Switch role to reply to portal messages.", "warn"); return; }
    const c = client(clientId);
    if (!c) return;
    const el = $("#pmReplyText");
    const text = (el ? el.value : "").trim();
    if (!text) { toast("Write a message", "Type a reply before sending.", "warn"); if (el) el.focus(); return; }
    const msg = { id: "pm" + state.seq.portal++, client: clientId, from: "firm", author: actor().name, at: stamp(TODAY_ISO), date: TODAY_ISO, text, read: true };
    state.portal.messages.push(msg);
    state.portal.messages.forEach(m => { if (m.client === clientId && m.from === "client") m.read = true; });
    save();
    await audit("Portal message sent", "To " + c.name + " · " + text.slice(0, 90) + (text.length > 90 ? "…" : ""));
    if (c.email) ZS.notify(c.email, "New message from " + state.firm.name, text.slice(0, 140), "message");
    render();
    openPortalThread(clientId);
    toast("Reply sent", c.name);
  }
  async function toggleDocShare(docId) {
    if (!can("doc.edit") && !can("portal.manage")) { toast("Read-only role", "Switch role to manage what clients can see.", "warn"); return; }
    const d = state.docs.find(x => x.id === docId);
    if (!d) return;
    d.shared = !d.shared;
    d.sharedAt = d.shared ? TODAY_ISO : "";
    const mm = matter(d.matterId);
    const cl = mm ? client(mm.client) : null;
    save();
    await audit(d.shared ? "Document shared to portal" : "Document withdrawn from portal", d.id + " · " + d.name + " · " + matterLabel(d.matterId));
    render(); openDoc(docId);
    toast(d.shared ? "Shared to client portal" : "Withdrawn from portal", d.name + (d.shared && cl ? " is now visible to " + cl.name + "." : " is firm-only again."));
  }
  function openClient(id) {
    const c = client(id);
    if (!c) return;
    const ms = state.matters.filter(m => m.client === id && !isWalled(m));
    const invs = state.invoices.filter(i => i.client === id && !walledInv(i));
    const body = '<div class="lerp-dl">' +
      "<div><span>Type</span><b>" + h(c.type) + "</b></div><div><span>Contact person</span><b>" + h(c.contact) + "</b></div>" +
      "<div><span>Email</span><b>" + h(c.email) + "</b></div><div><span>Phone</span><b>" + h(c.phone) + "</b></div>" +
      "<div><span>KRA PIN</span><b>" + h(c.kra || "—") + "</b></div><div><span>Client since</span><b>" + fmtD(c.since) + "</b></div>" +
      "<div><span>Address</span><b>" + h(c.address || "—") + "</b></div><div><span>Trust balance</span><b>" + KES(clientBalance(id)) + "</b></div>" +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("briefcase", 12) + "Matters (" + ms.length + ")</div>" +
      (ms.length ? '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + ms.map(m =>
        '<div class="lerp-li" style="padding:9px 12px"><span class="lerp-li-ic" style="width:26px;height:26px">' + ic("briefcase", 12) + "</span>" +
        '<div class="lerp-li-main"><b>' + h(m.id) + " · " + h(m.title) + "</b><span>" + h(m.practice) + " · " + h(staffLabel(m.advocate)) + "</span></div>" +
        '<div class="lerp-li-side">' + stageBadge(m.stage) + "</div></div>").join("") + "</div>" : '<div class="lerp-meta">No matters yet.</div>') +
      '<div class="lerp-sec-title">' + ic("receipt", 12) + "Invoices (" + invs.length + ")</div>" +
      (invs.length ? '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + invs.map(i => {
        const st = invState(i), tt = invTotals(i);
        return '<div class="lerp-li" style="padding:9px 12px"><span class="lerp-li-ic" style="width:26px;height:26px">' + ic("receipt", 12) + "</span>" +
          '<div class="lerp-li-main"><b>' + h(i.id) + "</b><span>" + fmtD(i.date) + " · total " + KES(tt.total) + " · balance " + KES(tt.balance) + "</span></div>" +
          '<div class="lerp-li-side">' + badge(st.label, st.tone) + "</div></div>";
      }).join("") + "</div>" : '<div class="lerp-meta">No invoices yet.</div>') +
      '<div class="lerp-sec-title">' + ic("share", 12) + "Client portal</div>" +
      portalClientSectionHTML(c);
    const foot = [];
    if (can("matter.edit")) foot.push('<button type="button" class="btn btn-solid btn-sm" data-act="new-matter" data-client="' + c.id + '">' + ic("plus", 13) + " New matter</button>");
    foot.push('<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Close</button>');
    openModal(c.name, body, foot.join(""), true);
  }
  function openNewClient() {
    if (!can("client.edit")) { toast("Read-only role", "Switch role to add clients.", "warn"); return; }
    const body = '<div class="lerp-form-grid">' +
      '<div class="field span2"><label class="label" for="ncName">Client name</label><input class="input" id="ncName" placeholder="e.g. Kilimani Hardware Ltd"></div>' +
      '<div class="field"><label class="label" for="ncType">Type</label><select class="select" id="ncType">' + optList(["Corporate", "Individual", "Cooperative", "Partnership", "Trust", "Other"].map(t => [t, t]), "Corporate") + "</select></div>" +
      '<div class="field"><label class="label" for="ncContact">Contact person</label><input class="input" id="ncContact" placeholder="Full name"></div>' +
      '<div class="field"><label class="label" for="ncEmail">Email</label><input class="input" id="ncEmail" type="email" placeholder="name@example.co.ke"></div>' +
      '<div class="field"><label class="label" for="ncPhone">Phone</label><input class="input" id="ncPhone" placeholder="+254 7xx xxx xxx"></div>' +
      '<div class="field"><label class="label" for="ncKra">KRA PIN <small>optional</small></label><input class="input" id="ncKra" placeholder="P05xxxxxxxx"></div>' +
      '<div class="field"><label class="label" for="ncAddress">Address <small>optional</small></label><input class="input" id="ncAddress" placeholder="Town / building"></div>' +
      "</div>";
    openModal("New client", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="client-create">' + ic("check", 13) + " Save client</button>", true);
  }
  function openNewProspect() {
    const body = '<div class="lerp-form-grid">' +
      '<div class="field span2"><label class="label" for="npName">Prospect name</label><input class="input" id="npName" placeholder="e.g. Umoja Traders Ltd"></div>' +
      '<div class="field"><label class="label" for="npContact">Contact person</label><input class="input" id="npContact" placeholder="Full name"></div>' +
      '<div class="field"><label class="label" for="npPhone">Phone</label><input class="input" id="npPhone" placeholder="+254 7xx xxx xxx"></div>' +
      '<div class="field"><label class="label" for="npEmail">Email <small>optional</small></label><input class="input" id="npEmail" type="email"></div>' +
      '<div class="field"><label class="label" for="npValue">Potential fee (KES)</label><input class="input" id="npValue" type="number" min="0" step="5000" placeholder="150000"></div>' +
      '<div class="field span2"><label class="label" for="npSource">Source</label><input class="input" id="npSource" placeholder="e.g. Referral — Mwangi Holdings"></div>' +
      '<div class="field span2"><label class="label" for="npNote">Enquiry</label><textarea class="textarea" id="npNote" rows="2" placeholder="What the prospect asked about"></textarea></div>' +
      "</div>";
    openModal("New prospect", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="prospect-create">' + ic("check", 13) + " Add to pipeline</button>", true);
  }
  function openNewIssue() {
    const body = '<div class="lerp-form-grid">' +
      '<div class="field span2"><label class="label" for="niClient">Client</label><select class="select" id="niClient">' + clientOpts() + "</select></div>" +
      '<div class="field span2"><label class="label" for="niTitle">Issue</label><input class="input" id="niTitle" placeholder="e.g. Awaiting certified copy of title"></div>' +
      '<div class="field span2"><label class="label" for="niDetail">Detail</label><textarea class="textarea" id="niDetail" rows="3" placeholder="What is outstanding and who owns the next step"></textarea></div>' +
      "</div>";
    openModal("Log client issue", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="issue-create">' + ic("check", 13) + " Log issue</button>", true);
  }

  /* ---------- documents ---------- */
  function docAIStatus(docId) {
    const a = state.analyses[docId];
    if (!a) return '<span class="lerp-meta">—</span>';
    if (a.status === "pending") return badge("Pending review", "amber");
    if (a.status === "approved") return badge("Approved", "em");
    return badge("Rework", "sky");
  }
  function docRowsHTML() {
    const f = state.filters.docs, q = (f.q || "").trim().toLowerCase();
    const visibleDocs = () => state.docs.filter(d => !isWalled(matter(d.matterId)));
    const rows = visibleDocs().filter(d => {
      if (f.type && d.type !== f.type) return false;
      if (q && !(d.name + " " + matterLabel(d.matterId) + " " + d.type).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
    if (!rows.length) return '<tr><td colspan="7"><div class="lerp-empty">No documents match these filters.</div></td></tr>';
    return rows.map(d =>
      '<tr class="clickable" data-act="doc-open" data-id="' + d.id + '">' +
      '<td><div class="row gap-8" style="align-items:center"><span class="lerp-li-ic" style="width:28px;height:28px">' + ic("file", 13) + '</span><div><div class="cell-title">' + h(d.name) + '</div><div class="cell-sub">v' + d.version + " · " + h(d.size) + "</div></div></div></td>" +
      "<td>" + h(matterLabel(d.matterId)) + "</td>" +
      "<td>" + h(d.type) + "</td>" +
      "<td>" + h(staffLabel(d.owner)) + "</td>" +
      "<td>" + fmtD(d.date) + "</td>" +
      "<td>" + docAIStatus(d.id) + "</td>" +
      "<td>" + (d.shared ? badge("Shared", "em") : badge("Firm only", "mute")) + "</td></tr>").join("");
  }
  function viewDocuments() {
    const f = state.filters.docs;
    return topBlock("Documents", "Every pleading, contract and search report filed against a matter — versioned, with AI review behind a human gate.",
      can("doc.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="doc-upload">' + ic("upload", 13) + " Upload document</button>" : "") +
      '<div class="lerp-toolbar"><div class="lerp-toolbar-left">' +
        '<div class="lerp-search">' + ic("search", 14) + '<input class="input" id="docSearch" placeholder="Search documents or matters" value="' + h(f.q) + '"></div>' +
        '<select class="select lerp-filter" id="docType">' + optList(DOC_TYPES.map(t => [t, t]), f.type, "All types") + "</select>" +
      '</div><div class="lerp-toolbar-right"><span class="lerp-meta" id="docCount"></span></div></div>' +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr>' +
        "<th>Document</th><th>Matter</th><th>Type</th><th>Owner</th><th>Updated</th><th>AI review</th><th>Client portal</th>" +
      '</tr></thead><tbody id="docRows">' + docRowsHTML() + "</tbody></table></div></div>";
  }
  function refreshDocRows() {
    const tb = $("#docRows");
    if (tb) tb.innerHTML = docRowsHTML();
    const f = state.filters.docs;
    const c = $("#docCount");
    if (c) c.textContent = state.docs.filter(d => !isWalled(matter(d.matterId))).length + " documents on file";
  }
  function openDoc(id) {
    const d = state.docs.find(x => x.id === id);
    if (!d) return;
    if (isWalled(matter(d.matterId))) { toast("Ethical wall", "This document sits on a matter screened from your role.", "warn"); return; }
    const versions = (d.versions || []).slice().reverse();
    const act = (d.activity || []).slice().reverse();
    const body = '<div class="lerp-dl">' +
      "<div><span>Matter</span><b>" + h(matterLabel(d.matterId)) + "</b></div><div><span>Type</span><b>" + h(d.type) + "</b></div>" +
      "<div><span>Current version</span><b>v" + d.version + "</b></div><div><span>Owner</span><b>" + h(staffLabel(d.owner)) + "</b></div>" +
      "<div><span>Last updated</span><b>" + fmtD(d.date) + "</b></div><div><span>Size</span><b>" + h(d.size) + "</b></div>" +
      "<div><span>Client portal</span><b>" + (d.shared ? badge("Shared with client", "em") : badge("Firm only", "mute")) + "</b></div>" +
      "</div>" +
      ((can("doc.edit") || can("portal.manage")) ? '<div class="lerp-share-box"><div class="lerp-share-copy"><b>' + ic("share", 13) + " Client portal</b><span>" +
        (d.shared ? "Visible to the client on their portal since " + fmtD(d.sharedAt || d.date) + ". Withdrawing hides it immediately." : "Firm-only. Share it to make this version readable and downloadable in the client's portal.") +
        "</span></div>" +
        '<button type="button" class="btn ' + (d.shared ? "btn-line" : "btn-solid") + ' btn-sm" data-act="doc-share" data-id="' + d.id + '">' + ic(d.shared ? "lock" : "share", 13) + (d.shared ? " Withdraw from portal" : " Share to portal") + "</button></div>" : "") +
      '<div class="lerp-sec-title">' + ic("layers", 12) + "Version history</div>" +
      '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + versions.map(v =>
        '<div class="lerp-li" style="padding:9px 12px"><span class="lerp-li-ic" style="width:26px;height:26px">' + ic("file", 12) + "</span>" +
        '<div class="lerp-li-main"><b>v' + v.v + " · " + h(staffLabel(v.by)) + "</b><span>" + h(v.note || "Uploaded") + "</span></div>" +
        '<div class="lerp-li-side"><em>' + fmtShort(v.at) + "</em></div></div>").join("") + "</div>" +
      '<div class="lerp-sec-title">' + ic("activity", 12) + "Activity</div>" +
      '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + act.map(a =>
        '<div class="lerp-li" style="padding:8px 12px"><div class="lerp-li-main"><b>' + h(a.text) + '</b><span>' + h(staffLabel(a.by)) + " · " + fmtD(a.at) + "</span></div></div>").join("") + "</div>" +
      (can("doc.edit") ? '<div class="lerp-sec-title">' + ic("upload", 12) + "Upload a new version</div>" +
        '<div class="lerp-inline-form"><div class="field"><label class="label" for="dvNote">Change note</label><input class="input" id="dvNote" placeholder="e.g. Client comments incorporated"></div>' +
        '<div><button type="button" class="btn btn-solid btn-sm" data-act="doc-new-version" data-id="' + d.id + '">' + ic("upload", 13) + " Save version " + (d.version + 1) + "</button></div></div>" : "");

    const foot = [];
    if (can("ai.use")) foot.push('<button type="button" class="btn btn-solid btn-sm" data-act="doc-analyse" data-id="' + d.id + '">' + ic("sparkles", 13) + " Analyse with AI</button>");
    foot.push('<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Close</button>');
    openModal(d.name, body, foot.join(""), true);
  }
  function openDocUpload() {
    if (!can("doc.edit")) { toast("Read-only role", "Switch role to upload documents.", "warn"); return; }
    const body = '<div class="lerp-form-grid">' +
      '<div class="field span2"><label class="label" for="upFile">File <small>metadata only — nothing leaves this device</small></label><input class="input" id="upFile" type="file" style="padding:8px 10px;height:auto"></div>' +
      '<div class="field span2"><label class="label" for="upName">Document name</label><input class="input" id="upName" placeholder="e.g. Lease_agreement_signed.docx"></div>' +
      '<div class="field"><label class="label" for="upMatter">Matter</label><select class="select" id="upMatter">' + matterOpts(null, null).replace("— None —", "— Pick a matter —") + "</select></div>" +
      '<div class="field"><label class="label" for="upType">Type</label><select class="select" id="upType">' + optList(DOC_TYPES.map(t => [t, t]), "Contract") + "</select></div>" +
      '<div class="field span2"><label class="label" for="upNote">Note <small>optional</small></label><input class="input" id="upNote" placeholder="Where it came from"></div>' +
      '</div><div class="note" style="margin-top:12px">' + ic("shield", 13) + " <span>This demo stores document metadata in the browser only. The file itself is not uploaded anywhere.</span></div>";
    openModal("Upload document", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="doc-save">' + ic("check", 13) + " Add to matter file</button>", true);
  }

  /* ---------- calendar ---------- */
  function deadlineListHTML() {
    const kind = state.filters.cal.kind || "";
    const list = sortedDeadlines().filter(d => !kind || d.kind === kind);
    if (!list.length) return '<div class="lerp-empty">No dates match this filter.</div>';
    return '<div class="lerp-list">' + list.map(d => {
      const f = dlFlag(d.date);
      return '<div class="lerp-li"><span class="lerp-li-ic ' + f.cls + '">' + ic(d.kind === "Hearing" ? "calendar" : d.kind === "Tender" ? "briefcase" : "clock", 14) + "</span>" +
        '<div class="lerp-li-main"><b>' + h(d.title) + " " + badge(d.kind, d.kind === "Hearing" ? "sand" : d.kind === "Tender" ? "sky" : "mute") + "</b><span>" +
        (d.matterId ? h(matterLabel(d.matterId)) : "Firm-wide") + (d.court ? " · " + h(d.court) : "") + "</span></div>" +
        '<div class="lerp-li-side"><em>' + fmtD(d.date) + "</em>" + badge(f.label, f.tone) + "</div></div>";
    }).join("") + "</div>";
  }
  function visibleTasks() {
    return state.tasks.filter(t => !t.matterId || !isWalled(matter(t.matterId)));
  }
  function taskListHTML() {
    const order = { "To do": 0, "In progress": 1, "Done": 2 };
    const list = visibleTasks().sort((a, b) => order[a.status] - order[b.status] || a.due.localeCompare(b.due));
    if (!list.length) return '<div class="lerp-empty">No tasks yet.</div>';
    const nextS = { "To do": "In progress", "In progress": "Done", "Done": "To do" };
    return '<div class="lerp-list">' + list.map(t =>
      '<div class="lerp-li"><span class="lerp-li-ic ' + (t.status === "Done" ? "" : daysFrom(t.due) < 0 ? "rose" : "warn") + '">' + ic(t.status === "Done" ? "check-circle" : "check", 14) + "</span>" +
      '<div class="lerp-li-main"><b>' + h(t.title) + "</b><span>" + h(staffLabel(t.assignee)) + (t.matterId ? " · " + h(matterLabel(t.matterId)) : " · Firm-wide") + " · due " + fmtD(t.due) + "</span></div>" +
      '<div class="lerp-li-side">' + taskBadge(t) +
      (can("cal.edit") ? '<button type="button" class="btn btn-line btn-xs" data-act="task-cycle" data-id="' + t.id + '">Mark ' + nextS[t.status] + "</button>" : "") + "</div></div>").join("") + "</div>";
  }
  function viewCalendar() {
    const kind = state.filters.cal.kind || "";
    const counts = { Hearing: 0, Deadline: 0, Tender: 0 };
    const del = sortedDeadlines();
    const vt = visibleTasks();
    del.forEach(d => { counts[d.kind] = (counts[d.kind] || 0) + 1; });
    return topBlock("Calendar & tasks", "Court dates, filing deadlines and tenders with 30, 7 and 1-day alerts, plus the tasks that get the filings out of the door.",
      can("cal.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="new-deadline">' + ic("plus", 13) + ' Add date</button><button type="button" class="btn btn-line btn-sm" data-act="new-task">' + ic("plus", 13) + " Add task</button>" : "") +
      '<div class="lerp-toolbar"><div class="lerp-toolbar-left">' +
        '<div class="lerp-tabs">' +
          '<button type="button" class="lerp-tab' + (kind === "" ? " on" : "") + '" data-act="cal-filter" data-kind="">All<span>' + del.length + "</span></button>" +
          ["Hearing", "Deadline", "Tender"].map(k => '<button type="button" class="lerp-tab' + (kind === k ? " on" : "") + '" data-act="cal-filter" data-kind="' + k + '">' + k + "<span>" + counts[k] + "</span></button>").join("") +
        "</div>" +
      '</div><div class="lerp-toolbar-right"><span class="lerp-meta">Alerts fire at 30 days, 7 days and 1 day out</span></div></div>' +
      '<div class="lerp-grid lerp-grid-2-1" style="margin-top:0">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Hearings, deadlines &amp; tenders</div><div class="panel-sub">Sorted by date</div></div></div><div id="calList">' + deadlineListHTML() + "</div></div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Tasks</div><div class="panel-sub">' + vt.filter(t => t.status !== "Done").length + " open · " + vt.filter(t => t.status !== "Done" && daysFrom(t.due) < 0).length + " overdue</div></div></div>" + taskListHTML() + "</div>" +
      "</div>";
  }
  function openNewDeadline() {
    if (!can("cal.edit")) { toast("Read-only role", "Switch role to add dates.", "warn"); return; }
    const body = '<div class="lerp-form-grid">' +
      '<div class="field span2"><label class="label" for="ndTitle">What happens</label><input class="input" id="ndTitle" placeholder="e.g. Mention — directions"></div>' +
      '<div class="field"><label class="label" for="ndKind">Kind</label><select class="select" id="ndKind">' + optList(["Hearing", "Deadline", "Tender"].map(k => [k, k]), "Deadline") + "</select></div>" +
      '<div class="field"><label class="label" for="ndDate">Date</label><input class="input" id="ndDate" type="date" value="' + addDays(TODAY_ISO, 3) + '"></div>' +
      '<div class="field"><label class="label" for="ndMatter">Matter <small>optional</small></label><select class="select" id="ndMatter">' + matterOpts(null, null) + "</select></div>" +
      '<div class="field"><label class="label" for="ndCourt">Court / reference <small>optional</small></label><input class="input" id="ndCourt" placeholder="e.g. Milimani · COMM/1245/2026"></div>' +
      "</div>";
    openModal("Add hearing or deadline", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="deadline-create">' + ic("check", 13) + " Save date</button>", true);
  }
  function openNewTask() {
    if (!can("cal.edit")) { toast("Read-only role", "Switch role to add tasks.", "warn"); return; }
    const body = '<div class="lerp-form-grid">' +
      '<div class="field span2"><label class="label" for="ntTitle">Task</label><input class="input" id="ntTitle" placeholder="e.g. File paginated bundle"></div>' +
      '<div class="field"><label class="label" for="ntMatter">Matter <small>optional</small></label><select class="select" id="ntMatter">' + matterOpts(null, null) + "</select></div>" +
      '<div class="field"><label class="label" for="ntAssignee">Assign to</label><select class="select" id="ntAssignee">' + staffOpts(actor().staff.slug) + "</select></div>" +
      '<div class="field"><label class="label" for="ntDue">Due</label><input class="input" id="ntDue" type="date" value="' + addDays(TODAY_ISO, 2) + '"></div>' +
      '<div class="field"><label class="label" for="ntStatus">Status</label><select class="select" id="ntStatus">' + optList(["To do", "In progress", "Done"].map(s => [s, s]), "To do") + "</select></div>" +
      "</div>";
    openModal("Add task", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="task-create">' + ic("check", 13) + " Save task</button>", true);
  }

  /* ---------- billing & eTIMS ---------- */
  function kpi(icon, label, value, sub, cls) {
    return '<div class="lerp-kpi ' + (cls || "") + '"><span class="k">' + ic(icon, 12) + " " + h(label) + "</span><b>" + h(value) + "</b><small>" + h(sub) + "</small></div>";
  }
  function invoiceRowsHTML() {
    const f = state.filters.billing, q = (f.q || "").trim().toLowerCase(), tab = f.tab || "all";
    const rows = state.invoices.filter(inv => {
      if (walledInv(inv)) return false;
      if (tab !== "all" && invState(inv).key !== tab) return false;
      if (q && !(inv.id + " " + clientName(inv.client) + " " + matterLabel(inv.matterId)).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    if (!rows.length) return '<tr><td colspan="7"><div class="lerp-empty">No invoices match this filter.</div></td></tr>';
    return rows.map(inv => {
      const st = invState(inv), t = invTotals(inv);
      return '<tr class="clickable" data-act="invoice-open" data-id="' + inv.id + '">' +
        '<td><div class="cell-title">' + h(inv.id) + '</div><div class="cell-sub">' + fmtD(inv.date) + " · due " + fmtD(inv.due) + "</div></td>" +
        "<td>" + h(clientName(inv.client)) + "</td>" +
        "<td>" + h(inv.matterId || "—") + "<br>" + (inv.etims ? '<span class="lerp-hash">' + h(inv.etims.control) + "</span>" : '<span class="lerp-meta">' + (inv.status === "proforma" ? "Not issued yet" : "eTIMS pending") + "</span>") + "</td>" +
        '<td class="num">' + KES(t.total) + "</td>" +
        '<td class="num">' + KES(t.paid) + "</td>" +
        '<td class="num' + (t.balance > 0 ? " strong" : "") + '">' + KES(t.balance) + "</td>" +
        "<td>" + badge(st.label, st.tone) + "</td></tr>";
    }).join("");
  }
  function viewBilling() {
    const t = moneyTotals(), f = state.filters.billing, tab = f.tab || "all";
    const vis = state.invoices.filter(i => !walledInv(i));
    const counts = { all: vis.length, sent: 0, overdue: 0, paid: 0, proforma: 0 };
    vis.forEach(i => { counts[invState(i).key]++; });
    const tabs = [["all", "All"], ["overdue", "Overdue"], ["sent", "Sent"], ["paid", "Paid"], ["proforma", "Proforma"]];
    return topBlock("Billing &amp; eTIMS", "Proforma to paid: raise the invoice, stamp it with a KRA eTIMS control number, collect by M-PESA STK Push or bank — the double entry posts itself.",
      can("billing.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="new-invoice">' + ic("plus", 13) + " New invoice</button>" : "") +
      '<div class="lerp-kpis">' +
        kpi("receipt", "Billed · issued invoices", KES(t.billed), "VAT-inclusive totals") +
        kpi("check-circle", "Collected", KES(t.collected), t.rate + "% collection rate") +
        kpi("clock", "Outstanding", KES(t.outstanding), t.overdueCount ? KES(t.overdue) + " overdue on " + t.overdueCount + " invoice" + (t.overdueCount > 1 ? "s" : "") : "Nothing overdue", t.overdue > 0 ? "rose" : "") +
        kpi("alert", "eTIMS control numbers", String(vis.filter(i => i.etims).length) + " of " + vis.filter(i => i.status === "issued").length, "Issued invoices stamped with KRA eTIMS") +
      "</div>" +
      '<div class="lerp-toolbar" style="margin-top:14px"><div class="lerp-toolbar-left"><div class="lerp-tabs">' +
        tabs.map(x => '<button type="button" class="lerp-tab' + (tab === x[0] ? " on" : "") + '" data-act="btab" data-tab="' + x[0] + '">' + x[1] + "<span>" + counts[x[0]] + "</span></button>").join("") +
      '</div></div><div class="lerp-toolbar-right">' +
        '<div class="lerp-search">' + ic("search", 14) + '<input class="input" id="invSearch" placeholder="Search invoice, client, matter" value="' + h(f.q) + '"></div>' +
      "</div></div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr>' +
        "<th>Invoice</th><th>Client</th><th>Matter &amp; eTIMS</th><th class=\"num\">Total</th><th class=\"num\">Paid</th><th class=\"num\">Balance</th><th>Status</th>" +
      '</tr></thead><tbody id="invRows">' + invoiceRowsHTML() + "</tbody></table></div></div>";
  }
  function postInvoiceJournal(inv, t) {
    const disb = (inv.lines || []).filter(l => /disbursement/i.test(l.desc)).reduce((s, l) => s + l.qty * l.rate, 0);
    const fees = t.sub - disb;
    const lines = [["1200", t.total, 0]];
    if (fees > 0) lines.push(["4000", 0, fees]);
    if (disb > 0) lines.push(["4100", 0, disb]);
    if (t.vat > 0) lines.push(["2100", 0, t.vat]);
    if (lines.length < 2) lines.push(["4000", 0, t.total]);
    return postJournal(inv.date, "Invoice issued — " + inv.id, inv.id, "Invoice", lines);
  }
  function recordPayment(inv, amount, method, ref, date) {
    const t0 = invTotals(inv);
    const amt = Math.min(Math.round(amount), t0.balance);
    if (amt <= 0) return null;
    const rid = "QK" + rand(10).replace(/[^A-Z0-9]/g, "7").slice(0, 8);
    const p = { id: rid, method, amount: amt, ref: ref || "", date: date || TODAY_ISO, at: fmtD(date || TODAY_ISO) + " · " + nowTime() };
    inv.payments = inv.payments || [];
    inv.payments.push(p);
    postJournal(p.date, "Receipt — " + inv.id + " " + method, inv.id, "Receipt", [["1010", amt], ["1200", 0, amt]]);
    const c = client(inv.client);
    ZS.notify(c ? c.email : ZS.profileEmail(), "Payment received — " + inv.id, "We received " + KES(amt) + " via " + method + " (ref " + rid + ").", "receipt");
    return p;
  }
  let stkBusy = null, invLineSeq = 2;
  function openNewInvoice() {
    if (!can("billing.edit")) { toast("Read-only role", "Switch to the accountant, partner or managing partner to raise invoices.", "warn"); return; }
    invLineSeq = 2;
    const lineRow = (i) =>
      '<div class="lerp-form-grid" style="grid-template-columns:minmax(0,1fr) 70px 120px;margin-bottom:8px" data-line="' + i + '">' +
        '<div class="field"><label class="label" for="liDesc' + i + '">Description</label><input class="input" id="liDesc' + i + '" placeholder="' + (i === 0 ? "e.g. Drafting and negotiating lease" : "Add another fee or disbursement") + '"></div>' +
        '<div class="field"><label class="label" for="liQty' + i + '">Qty</label><input class="input" id="liQty' + i + '" type="number" min="1" step="1" value="1"></div>' +
        '<div class="field"><label class="label" for="liRate' + i + '">Rate (KES)</label><input class="input" id="liRate' + i + '" type="number" min="0" step="500" placeholder="0"></div>' +
      "</div>";
    const body = '<div class="lerp-form-grid">' +
      '<div class="field"><label class="label" for="nvClient">Client</label><select class="select" id="nvClient">' + clientOpts() + "</select></div>" +
      '<div class="field"><label class="label" for="nvMatter">Matter <small>optional</small></label><select class="select" id="nvMatter">' + matterOpts(null, state.clients[0].id) + "</select></div>" +
      '<div class="field"><label class="label" for="nvDate">Invoice date</label><input class="input" id="nvDate" type="date" value="' + TODAY_ISO + '"></div>' +
      '<div class="field"><label class="label" for="nvDue">Due date</label><input class="input" id="nvDue" type="date" value="' + addDays(TODAY_ISO, 14) + '"></div>' +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("list", 12) + "Line items</div>" +
      '<div id="invLines">' + lineRow(0) + lineRow(1) + "</div>" +
      '<div class="row between wrap gap-8"><button type="button" class="btn btn-line btn-xs" data-act="inv-add-line">' + ic("plus", 12) + ' Add line</button>' +
      '<label class="lerp-check"><input type="checkbox" id="nvVat" checked> Add VAT at 16%</label></div>' +
      '<p class="lerp-meta" style="margin-top:10px">Lines marked “disbursement” post to disbursement recovery (4100); all other lines post to legal fees income (4000).</p>';
    openModal("New invoice", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="invoice-create">' + ic("check", 13) + " Save as proforma</button>", true);
  }
  function fillInvoiceMatters() {
    const cid = $("#nvClient") ? $("#nvClient").value : "";
    const sel = $("#nvMatter");
    if (sel) sel.innerHTML = matterOpts(null, cid);
  }
  function addInvLine() {
    if (invLineSeq >= 6) { toast("Line limit", "Six lines is the demo limit.", "info"); return; }
    const i = invLineSeq++;
    const wrap = document.createElement("div");
    wrap.innerHTML = '<div class="lerp-form-grid" style="grid-template-columns:minmax(0,1fr) 70px 120px;margin-bottom:8px" data-line="' + i + '">' +
      '<div class="field"><label class="label" for="liDesc' + i + '">Description</label><input class="input" id="liDesc' + i + '" placeholder="Fee or disbursement"></div>' +
      '<div class="field"><label class="label" for="liQty' + i + '">Qty</label><input class="input" id="liQty' + i + '" type="number" min="1" step="1" value="1"></div>' +
      '<div class="field"><label class="label" for="liRate' + i + '">Rate (KES)</label><input class="input" id="liRate' + i + '" type="number" min="0" step="500" placeholder="0"></div></div>';
    $("#invLines").appendChild(wrap.firstChild);
  }
  async function createInvoice() {
    const clientId = $("#nvClient").value;
    const matterId = $("#nvMatter").value;
    const vat = $("#nvVat").checked;
    const date = $("#nvDate").value || TODAY_ISO;
    const due = $("#nvDue").value || addDays(date, 14);
    const lines = [];
    for (let i = 0; i < invLineSeq; i++) {
      const d = $("#liDesc" + i), q = $("#liQty" + i), r = $("#liRate" + i);
      if (!d) continue;
      const desc = d.value.trim(), rate = Math.round(Number(r.value) || 0), qty = Math.max(1, Math.round(Number(q.value) || 1));
      if (desc && rate > 0) lines.push({ desc, qty, rate });
    }
    if (!clientId) { toast("Client needed", "Pick the client to bill.", "warn"); return; }
    if (!lines.length) { toast("Add a line", "At least one line needs a description and a rate.", "warn"); return; }
    const id = "INV-2026-" + String(state.seq.inv++);
    const mb = matterId ? matter(matterId) : null;
    const inv = { id, client: clientId, matterId: matterId || null, branch: mb && mb.branch ? mb.branch : "br1", vat, status: "proforma", date, due, lines, etims: null, payments: [] };
    state.invoices.unshift(inv);
    state.filters.billing.tab = "all";
    save();
    await audit("Invoice drafted", id + " · " + clientName(clientId) + " · " + KES(invTotals(inv).total));
    render();
    openInvoice(id);
    toast("Draft created", id + " is a proforma — issue it when the client is ready.");
  }
  function openInvoice(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv) return;
    if (walledInv(inv)) { toast("Ethical wall", "This invoice sits on a matter screened from your role.", "warn"); return; }
    const c = client(inv.client), st = invState(inv), t = invTotals(inv), editable = can("billing.edit");
    const lines = inv.lines.map(l => "<tr><td>" + h(l.desc) + '</td><td class="num">' + l.qty + '</td><td class="num">' + KES(l.rate) + '</td><td class="num">' + KES(l.qty * l.rate) + "</td></tr>").join("");
    const cns = state.creditNotes.filter(x => x.invoiceId === inv.id);
    let body = '<div class="lerp-invsheet"><div class="lerp-invsheet-head"><div><b>' + h(inv.id) + "</b><span>" + h(state.firm.name) + " · KRA PIN " + h(state.firm.kraPin) + "</span></div>" +
      '<div style="text-align:right"><b>' + badge(st.label, st.tone) + "</b><span>Issued " + fmtD(inv.date) + " · due " + fmtD(inv.due) + "</span></div></div>" +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>' + lines + "</tbody></table></div>" +
      '<div class="lerp-totals">' +
        '<div class="lerp-total-row"><span>Subtotal</span><b>' + KES(t.sub) + "</b></div>" +
        (inv.vat ? '<div class="lerp-total-row"><span>VAT @ 16%</span><b>' + KES(t.vat) + "</b></div>" : '<div class="lerp-total-row"><span>VAT</span><b>Not charged</b></div>') +
        '<div class="lerp-total-row grand"><span>Total</span><b>' + KES(t.total) + "</b></div>" +
        (t.credited ? '<div class="lerp-total-row"><span>Credit notes</span><b>−' + KES(t.credited) + "</b></div>" : "") +
        '<div class="lerp-total-row"><span>Paid</span><b>' + KES(t.paid) + "</b></div>" +
        '<div class="lerp-total-row grand"><span>Balance due</span><b>' + KES(t.balance) + "</b></div>" +
      "</div></div>";

    if (inv.etims) {
      body += '<div class="lerp-evor"><span class="qr">' + ZS.qrSvg(inv.etims.payload, 92) + '</span><div><b>' + h(inv.etims.control) + "</b><span>eTIMS control number · stamped " + h(inv.etims.at) + ". The QR carries the KRA invoice verification payload (simulated in this demo).</span></div></div>";
    } else if (inv.status === "proforma") {
      body += '<div class="lerp-evor"><div><b>Proforma — not yet a tax invoice</b><span>Issue the invoice, then send it to KRA eTIMS to mint the control number and QR payload.</span></div></div>';
    } else {
      body += '<div class="lerp-evor"><div><b>eTIMS stamp pending</b><span>This invoice has no KRA eTIMS control number yet.</span></div></div>';
    }

    body += '<div class="lerp-sec-title">' + ic("users", 12) + "Bill to</div>" +
      '<div class="lerp-dl"><div><span>Client</span><b>' + h(c ? c.name : "—") + "</b></div><div><span>Matter</span><b>" + h(matterLabel(inv.matterId)) + "</b></div>" +
      "<div><span>Email</span><b>" + h(c ? c.email : "—") + "</b></div><div><span>Phone</span><b>" + h(c ? c.phone : "—") + "</b></div>" +
      (t.wht ? "<div><span>WHT @ 5% if withheld</span><b>" + KES(t.wht) + "</b></div>" : "") + "</div>";

    const pays = inv.payments || [];
    body += '<div class="lerp-sec-title">' + ic("wallet", 12) + "Payments (" + pays.length + ")</div>" +
      (pays.length ? '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + pays.map(p =>
        '<div class="lerp-li" style="padding:9px 12px"><span class="lerp-li-ic" style="width:26px;height:26px">' + ic(p.method.indexOf("M-PESA") !== -1 ? "smartphone" : "bank", 12) + "</span>" +
        '<div class="lerp-li-main"><b>' + KES(p.amount) + " · " + h(p.method) + "</b><span>Ref " + h(p.id) + " · " + fmtD(p.date) + "</span></div>" +
        '<div class="lerp-li-side">' + badge("Received", "em") + "</div></div>").join("") + "</div>"
        : '<div class="lerp-meta">No payments recorded yet.</div>');

    if (cns.length) {
      body += '<div class="lerp-sec-title">' + ic("minus", 12) + "Credit notes</div>" +
        '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden">' + cns.map(cn =>
          '<div class="lerp-li" style="padding:9px 12px"><div class="lerp-li-main"><b>' + h(cn.id) + " · " + KES(cn.amount) + "</b><span>" + h(cn.reason) + " · " + fmtD(cn.date) + "</span></div></div>").join("") + "</div>";
    }

    if (editable && inv.status === "issued" && t.balance > 0) {
      body += '<div class="lerp-sec-title">' + ic("smartphone", 12) + "Request payment · M-PESA STK Push</div>" +
        '<div class="lerp-inline-form"><div class="lerp-form-grid">' +
          '<div class="field"><label class="label" for="stkPhone">Client phone</label><input class="input" id="stkPhone" value="' + h(c ? c.phone : "") + '"></div>' +
          '<div class="field"><label class="label" for="stkAmt">Amount pushed</label><input class="input" id="stkAmt" value="' + KES(t.balance) + '" readonly></div>' +
        "</div><div><button type=\"button\" class=\"btn btn-solid btn-sm\" data-act=\"inv-stk\" data-id=\"" + inv.id + "\">" + ic("smartphone", 13) + " Send STK Push for " + KES(t.balance) + "</button></div>" +
        '<p class="lerp-meta">A payment prompt is pushed to the client phone. When they key in their M-PESA PIN, the receipt reference is posted, the invoice settles and the journal is written.</p></div>';

      body += '<div class="lerp-sec-title">' + ic("bank", 12) + "Record a payment</div>" +
        '<div class="lerp-inline-form"><div class="lerp-form-grid">' +
          '<div class="field"><label class="label" for="payAmount">Amount (KES)</label><input class="input" id="payAmount" type="number" min="1" value="' + t.balance + '"></div>' +
          '<div class="field"><label class="label" for="payMethod">Method</label><select class="select" id="payMethod">' + optList(["Bank transfer", "M-PESA STK Push", "Cheque", "Cash"].map(m => [m, m]), "Bank transfer") + "</select></div>" +
          '<div class="field"><label class="label" for="payRef">Reference <small>optional</small></label><input class="input" id="payRef" placeholder="e.g. EFT 88213"></div>' +
          '<div class="field"><label class="label" for="payDate">Date</label><input class="input" id="payDate" type="date" value="' + TODAY_ISO + '"></div>' +
        '</div><div><button type="button" class="btn btn-line btn-sm" data-act="inv-pay" data-id="' + inv.id + '">' + ic("check", 13) + " Record payment</button></div></div>";

      body += '<div class="lerp-sec-title">' + ic("minus", 12) + "Credit note</div>" +
        '<div class="lerp-inline-form"><div class="lerp-form-grid">' +
          '<div class="field"><label class="label" for="cnAmount">Credit amount (KES)</label><input class="input" id="cnAmount" type="number" min="1" placeholder="0"></div>' +
          '<div class="field"><label class="label" for="cnReason">Reason</label><input class="input" id="cnReason" placeholder="e.g. Fee adjustment agreed with client"></div>' +
        '</div><div><button type="button" class="btn btn-line btn-sm" data-act="inv-credit" data-id="' + inv.id + '">' + ic("minus", 13) + " Issue credit note</button></div></div>";
    }

    const foot = [];
    if (editable) {
      if (inv.status === "proforma") {
        foot.push('<button type="button" class="btn btn-solid btn-sm" data-act="inv-issue" data-id="' + inv.id + '">' + ic("send", 13) + " Issue invoice</button>");
        foot.push('<button type="button" class="btn btn-line btn-sm" data-act="inv-delete" data-id="' + inv.id + '">' + ic("trash", 13) + " Delete draft</button>");
      }
      if (inv.status === "issued" && !inv.etims) {
        foot.push('<button type="button" class="btn btn-solid btn-sm" data-act="inv-etims" data-id="' + inv.id + '">' + ic("stamp", 13) + " Send to KRA eTIMS</button>");
      }
      if (inv.status === "issued" && t.balance > 0) {
        foot.push('<button type="button" class="btn btn-line btn-sm" data-act="inv-remind" data-id="' + inv.id + '">' + ic("bell", 13) + " Send reminder</button>");
      }
    }
    foot.push('<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Close</button>');
    openModal(inv.id, body, foot.join(""), true);
  }
  async function issueInvoice(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv || inv.status !== "proforma") return;
    const t = invTotals(inv);
    inv.status = "issued";
    postInvoiceJournal(inv, t);
    save();
    await audit("Invoice issued", inv.id + " · " + KES(t.total) + " · journal posted");
    render(); openInvoice(id);
    toast("Invoice issued", inv.id + " · " + KES(t.total) + " — ready for eTIMS.");
  }
  async function sendEtims(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv || inv.status !== "issued") return;
    if (!can("billing.edit")) { toast("Read-only role", "Switch role to file eTIMS.", "warn"); return; }
    if (!state.firm.etimsEnabled) { toast("eTIMS is switched off", "Enable KRA eTIMS in Integrations first.", "error"); return; }
    if (inv.etims) { toast("Already stamped", inv.id + " has control number " + inv.etims.control, "info"); return; }
    const t = invTotals(inv);
    const control = "KRA" + TODAY_ISO.replace(/-/g, "") + String(Math.floor(10000 + Math.random() * 89999));
    inv.etims = { control, at: fmtD(TODAY_ISO), payload: "KRA|" + state.firm.kraPin + "|" + inv.id + "|" + t.total + "|" + control };
    save();
    await audit("eTIMS invoice stamped", inv.id + " · control " + control + " · " + KES(t.total));
    const c = client(inv.client);
    ZS.notify(c ? c.email : ZS.profileEmail(), "Tax invoice " + inv.id + " · eTIMS " + control, state.firm.name + " stamped " + inv.id + " for " + KES(t.total) + ".", "etims");
    render(); openInvoice(id);
    toast("eTIMS control number issued", control);
  }
  function stkPush(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv) return;
    if (stkBusy) { toast("STK Push already in flight", "Wait for the open prompt to finish.", "info"); return; }
    const phone = ($("#stkPhone").value || "").trim();
    if (!/^\+?\d[\d\s-]{8,14}$/.test(phone)) { toast("Phone needed", "Enter a valid M-PESA number.", "warn"); return; }
    const t = invTotals(inv);
    if (t.balance <= 0) return;
    const amt = t.balance;
    stkBusy = id;
    const btn = document.querySelector('[data-act="inv-stk"][data-id="' + id + '"]');
    if (btn) { btn.disabled = true; btn.innerHTML = ic("smartphone", 13) + " STK Push sent — waiting for PIN…"; }
    toast("STK Push sent", "Prompt delivered to " + phone + " for " + KES(amt) + ".", "info");
    setTimeout(async () => {
      stkBusy = null;
      const cur = state.invoices.find(i => i.id === id);
      if (!cur || cur.status !== "issued") { render(); return; }
      const bal = invTotals(cur).balance;
      if (bal <= 0) { render(); return; }
      const p = recordPayment(cur, bal, "M-PESA STK Push");
      save();
      if (p) await audit("Payment received", cur.id + " · " + KES(p.amount) + " via M-PESA STK Push · ref " + p.id);
      render();
      if (state.invoices.some(i => i.id === id)) openInvoice(id);
      if (p) toast("Payment received", KES(p.amount) + " via M-PESA STK Push · ref " + p.id);
    }, 1500);
  }
  async function payInvoice(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv) return;
    if (!can("billing.edit")) { toast("Read-only role", "Switch role to record payments.", "warn"); return; }
    const amount = Math.round(Number($("#payAmount").value) || 0);
    const method = $("#payMethod").value;
    const ref = ($("#payRef").value || "").trim();
    const date = $("#payDate").value || TODAY_ISO;
    const t = invTotals(inv);
    if (amount <= 0) { toast("Enter an amount", "A payment must be more than zero.", "warn"); return; }
    if (amount > t.balance + 0.5) { toast("Overpayment blocked", "The balance on " + inv.id + " is " + KES(t.balance) + ".", "error"); return; }
    const p = recordPayment(inv, amount, method, ref, date);
    save();
    await audit("Payment recorded", inv.id + " · " + KES(p.amount) + " via " + method + " · ref " + p.id);
    render(); openInvoice(id);
    toast("Payment recorded", KES(p.amount) + " · " + method + " · ref " + p.id);
  }
  async function remindInvoice(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv) return;
    if (!can("billing.edit")) { toast("Read-only role", "Switch role to send reminders.", "warn"); return; }
    const t = invTotals(inv);
    if (t.balance <= 0) { toast("Nothing to chase", inv.id + " is settled.", "info"); return; }
    const c = client(inv.client);
    const to = c ? c.email : ZS.profileEmail();
    ZS.notify(to, "Payment reminder — " + inv.id, "Balance of " + KES(t.balance) + " is due on " + fmtD(inv.due) + ". Pay by M-PESA STK Push or bank transfer.", "reminder");
    await audit("Payment reminder sent", inv.id + " · " + KES(t.balance) + " outstanding · sent to " + to);
    save();
    toast("Reminder sent", to + " · " + inv.id, "info");
  }
  async function creditInvoice(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv) return;
    if (!can("billing.edit")) { toast("Read-only role", "Switch role to issue credit notes.", "warn"); return; }
    const amount = Math.round(Number($("#cnAmount").value) || 0);
    const reason = ($("#cnReason").value || "").trim();
    const t = invTotals(inv);
    if (amount <= 0) { toast("Enter an amount", "Credit note value must be more than zero.", "warn"); return; }
    if (amount > t.balance + 0.5) { toast("Credit too large", "The balance on " + inv.id + " is " + KES(t.balance) + ".", "error"); return; }
    if (!reason) { toast("Reason needed", "Say why the credit note is being issued.", "warn"); return; }
    const cid = "CN-" + String(state.seq.cred++).padStart(3, "0");
    state.creditNotes.push({ id: cid, invoiceId: inv.id, amount, reason, date: TODAY_ISO, by: actor().name });
    const vatPart = inv.vat ? Math.round((amount * VAT_RATE) / (1 + VAT_RATE)) : 0;
    const net = amount - vatPart;
    const lines = [];
    if (vatPart > 0) lines.push(["2100", vatPart, 0]);
    if (net > 0) lines.push(["4000", net, 0]);
    lines.push(["1200", 0, amount]);
    postJournal(TODAY_ISO, "Credit note " + cid + " — " + inv.id + " · " + reason, inv.id, "Credit note", lines);
    save();
    await audit("Credit note issued", cid + " · " + KES(amount) + " against " + inv.id + " · " + reason);
    render(); openInvoice(id);
    toast("Credit note issued", cid + " · " + KES(amount));
  }
  async function deleteInvoice(id) {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv) return;
    if (!can("billing.edit")) { toast("Read-only role", "Switch role to delete drafts.", "warn"); return; }
    if (inv.status !== "proforma") { toast("Only proforma drafts can be deleted", "Issued invoices are part of the audit trail.", "warn"); return; }
    let released = 0;
    (state.timeEntries || []).concat(state.expenses || []).forEach(e => {
      if (e.invoiceId === id) { e.billed = false; e.invoiceId = null; e.billedAt = null; released++; }
    });
    state.invoices = state.invoices.filter(i => i.id !== id);
    save();
    await audit("Proforma deleted", id + " · " + clientName(inv.client) + (released ? " · " + released + " WIP entr" + (released === 1 ? "y" : "ies") + " released back to unbilled" : ""));
    closeModal(); render();
    toast("Draft deleted", id + (released ? " · " + released + " WIP entr" + (released === 1 ? "y" : "ies") + " returned to unbilled" : ""), "info");
  }

  /* ---------- trust accounting ---------- */
  function trustAuditRef(txId) { return state.audit.find(a => a.detail.indexOf(txId + " ") === 0) || null; }
  function reconOutHTML(rec) {
    const editable = can("trust.edit");
    return '<div class="lerp-total-row"><span>Add: deposits in transit (receipts not yet cleared)</span><b>' + KES(rec.dit) + "</b></div>" +
      '<div class="lerp-total-row"><span>Less: outstanding payments (payments not yet cleared)</span><b>−' + KES(rec.out) + "</b></div>" +
      '<div class="lerp-total-row grand"><span>Adjusted bank balance</span><b>' + KES(rec.adjusted) + "</b></div>" +
      '<div class="lerp-total-row grand"><span>Book balance — client trust ledgers</span><b>' + KES(rec.book) + "</b></div>" +
      '<div class="lerp-total-row grand"><span>Difference</span><b style="color:' + (rec.ok ? "var(--em-bright)" : "var(--rose)") + '">' + KES(rec.diff) + "</b></div>" +
      '<div class="row gap-8 wrap" style="margin-top:8px">' +
        (editable ? '<button type="button" class="btn btn-solid btn-sm" data-act="trust-recheck">' + ic("check-circle", 13) + " Reconcile</button>" : "") +
        '<button type="button" class="btn btn-line btn-sm" data-act="trust-sim-diff">' + ic("alert", 13) + " Simulate statement difference</button>" +
        (rec.entered ? '<button type="button" class="btn btn-ghost btn-sm" data-act="trust-reset-stmt">Use cleared balance</button>' : "") +
      "</div>" +
      '<p class="lerp-meta">' + (rec.entered
        ? (rec.ok ? "The statement agrees with the client ledgers once deposits in transit and outstanding payments are allowed for." : "The statement does not agree. Look for an unrecorded receipt, a bank charge, or a payment posted to the wrong client ledger.")
        : "Showing the bank balance derived from cleared transactions. Type the statement closing balance to test agreement.") + "</p>";
  }
  function refreshTrustRecon() {
    const rec = trustRecon();
    const out = $("#trustReconOut"), badgeEl = $("#trReconBadge"), panel = $("#trustReconPanel");
    if (out) out.innerHTML = reconOutHTML(rec);
    if (badgeEl) badgeEl.innerHTML = rec.ok ? badge("Reconciled", "em") : badge("Difference " + KES(rec.diff), "rose");
    if (panel) panel.style.borderColor = rec.ok ? "" : "rgba(194,65,75,.35)";
  }
  function updatePayHint() {
    const sel = $("#trOutClient"), hint = $("#trPayHint");
    if (!sel || !hint) return;
    const b = clientBalance(sel.value);
    hint.textContent = "Available in trust: " + KES(b);
    hint.style.color = b <= 0 ? "var(--rose)" : "";
  }
  function trustLedgersHTML() {
    return '<div class="table-wrap"><table class="table"><thead><tr><th>Client</th><th class="num">Receipts</th><th class="num">Payments</th><th class="num">Balance</th></tr></thead><tbody>' +
      state.clients.map(c => {
        const txs = state.trust.txs.filter(t => t.client === c.id);
        const r = txs.filter(t => t.type === "Receipt").reduce((s, t) => s + t.amount, 0);
        const p = txs.filter(t => t.type === "Payment").reduce((s, t) => s + t.amount, 0);
        const b = r - p;
        return "<tr><td>" + h(c.name) + '</td><td class="num">' + KES(r) + '</td><td class="num">' + KES(p) + '</td><td class="num strong">' + KES(b) + (b < 0 ? " " + badge("Overdrawn", "rose") : "") + "</td></tr>";
      }).join("") +
      '<tr><td><b>Total client trust ledgers</b></td><td class="num"></td><td class="num"></td><td class="num strong">' + KES(trustBook()) + "</td></tr>" +
      "</tbody></table></div>";
  }
  function trustLedgerHTML() {
    const editable = can("trust.edit");
    const list = state.trust.txs.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    if (!list.length) return '<div class="lerp-empty">No trust transactions yet.</div>';
    return '<div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Ref</th><th>Client</th><th>Type</th><th>Description</th><th class="num">Amount</th><th>Cleared</th><th>Audit</th></tr></thead><tbody>' +
      list.map(t => {
        const au = trustAuditRef(t.id);
        return "<tr><td>" + fmtShort(t.date) + '</td><td class="num">' + h(t.id) + "</td><td>" + h(clientName(t.client)) + "</td>" +
          "<td>" + badge(t.type, t.type === "Receipt" ? "em" : "sand") + "</td><td>" + h(t.desc) + "</td>" +
          '<td class="num">' + (t.type === "Receipt" ? "+" : "−") + KES(t.amount) + "</td>" +
          "<td>" + (editable
            ? '<button type="button" class="btn btn-ghost btn-xs" data-act="trust-toggle-clear" data-id="' + t.id + '" title="Toggle cleared status">' + (t.cleared ? badge("Cleared", "em") : badge("In transit", "amber")) + "</button>"
            : (t.cleared ? badge("Cleared", "em") : badge("In transit", "amber"))) + "</td>" +
          '<td><span class="lerp-hash">' + (au ? "#" + au.seq + " " + h(au.hash.slice(0, 8)) : "—") + "</span></td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function trustAuditHTML() {
    const list = state.audit.filter(auditVisible).reverse();
    const v = state.trust.verify;
    const banner = v
      ? (v.ok
        ? '<div class="lerp-ai-flag ok">' + ic("check-circle", 14) + "<span><b>Chain intact.</b> " + v.checked + " records re-hashed and every link verified at " + h(v.at) + ".</span></div>"
        : '<div class="lerp-ai-flag">' + ic("alert", 14) + '<span><b>Tampering detected at record #' + v.broken.join(", #") + ".</b> A stored entry no longer matches its hash. Verified at " + h(v.at) + ". Re-seal only if you intend to accept the new history.</span></div>")
      : '<div class="lerp-meta" style="padding:10px 16px">Each entry stores the hash of its own fields plus the previous entry&rsquo;s hash. Verify to re-compute the whole chain.</div>';
    const actions = '<div class="row gap-8 wrap" style="padding:12px 16px">' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="trust-verify">' + ic("shield", 13) + " Verify chain</button>" +
      '<button type="button" class="btn btn-line btn-sm" data-act="trust-tamper">' + ic("alert", 13) + " Simulate tampering</button>" +
      (v && !v.ok ? '<button type="button" class="btn btn-line btn-sm" data-act="trust-reseal">' + ic("refresh", 13) + " Re-seal chain</button>" : "") +
      "</div>";
    return banner + actions + '<div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>When</th><th>Actor</th><th>Action</th><th>Detail</th><th>Prev hash</th><th>Hash</th></tr></thead><tbody>' +
      list.map(r => "<tr><td class=\"num\">" + r.seq + "</td><td>" + h(r.at) + "</td><td>" + h(r.actor) + "</td><td>" + h(r.action) + "</td><td>" + h(r.detail) + '</td><td><span class="lerp-hash">' + (r.prevHash === "GENESIS" ? "GENESIS" : h(r.prevHash.slice(0, 10)) + "…") + '</span></td><td><span class="lerp-hash">' + h(r.hash.slice(0, 10)) + "…</span></td></tr>").join("") +
      "</tbody></table></div>";
  }
  function viewTrust() {
    const rec = trustRecon(), editable = can("trust.edit");
    const withBal = state.clients.filter(c => clientBalance(c.id) > 0).length;
    const forms = editable
      ? '<div class="lerp-grid lerp-grid-2" style="margin-top:0">' +
          '<form class="lerp-inline-form" data-form="trust-in">' +
            "<h4>" + ic("arrow-down-left", 14) + " Receive into trust</h4>" +
            '<div class="lerp-form-grid">' +
              '<div class="field"><label class="label" for="trInClient">Client</label><select class="select" id="trInClient">' + clientOpts() + "</select></div>" +
              '<div class="field"><label class="label" for="trInAmount">Amount (KES)</label><input class="input" id="trInAmount" type="number" min="1" step="1" placeholder="50000"></div>' +
              '<div class="field"><label class="label" for="trInDesc">Description</label><input class="input" id="trInDesc" placeholder="e.g. Retainer — conveyance"></div>' +
              '<div class="field"><label class="label" for="trInRef">Source / reference</label><input class="input" id="trInRef" placeholder="e.g. Bank transfer"></div>' +
            "</div>" +
            '<label class="lerp-check"><input type="checkbox" id="trInCleared" checked> Cleared on the bank statement today</label>' +
            '<div><button class="btn btn-solid btn-sm" type="submit">' + ic("plus", 13) + " Post receipt</button></div>" +
          "</form>" +
          '<form class="lerp-inline-form" data-form="trust-out">' +
            "<h4>" + ic("arrow-up-right", 14) + " Pay out of trust</h4>" +
            '<div class="lerp-form-grid">' +
              '<div class="field"><label class="label" for="trOutClient">Client</label><select class="select" id="trOutClient">' + clientOpts() + "</select></div>" +
              '<div class="field"><label class="label" for="trOutAmount">Amount (KES)</label><input class="input" id="trOutAmount" type="number" min="1" step="1" placeholder="25000"></div>' +
              '<div class="field"><label class="label" for="trOutDesc">Description</label><input class="input" id="trOutDesc" placeholder="e.g. Transfer to office — fees"></div>' +
              '<div class="field"><label class="label" for="trOutRef">Paid to / reference</label><input class="input" id="trOutRef" placeholder="e.g. Office transfer"></div>' +
            "</div>" +
            '<p class="lerp-meta" id="trPayHint">Available in trust: —</p>' +
            '<p class="lerp-meta" id="trPayErr" style="color:var(--rose)"></p>' +
            '<div><button class="btn btn-solid btn-sm" type="submit">' + ic("send", 13) + " Post payment</button></div>" +
          "</form>" +
        "</div>" +
        '<div class="panel lerp-panel" style="margin-top:14px"><div class="panel-head"><div><div class="panel-title">Pro-rata interest allocation</div><div class="panel-sub">Spread pooled bank interest across client ledgers in proportion to their balances</div></div></div>' +
          '<div class="panel-body"><form class="lerp-inline-form" data-form="trust-interest">' +
            '<div class="lerp-form-grid" style="grid-template-columns:minmax(0,1fr) auto;align-items:end">' +
              '<div class="field"><label class="label" for="trIntAmount">Interest received on the trust account (KES)</label><input class="input" id="trIntAmount" type="number" min="1" step="1" placeholder="e.g. 2400"></div>' +
              '<div><button class="btn btn-solid btn-sm" type="submit">' + ic("percent", 13) + " Preview allocation</button></div>" +
            "</div>" +
            '<p class="lerp-meta">Allocation is rounded down to the shilling and the remainder is given to the largest ledger. Each client share is posted as a separate trust receipt and audit entry.</p>' +
          "</form></div></div>"
      : lockMsg("Your role can view trust balances but cannot post receipts, payments or interest. Switch to the accountant, a partner or the managing partner.");

    return topBlock("Trust accounting", "Client money kept separate from the firm's own: sub-ledgers per client, an overdraw guard, three-way reconciliation, pro-rata interest and a hash-chained audit trail.",
      '<button type="button" class="btn btn-line btn-sm" data-act="trust-verify">' + ic("shield", 13) + " Verify audit chain</button>") +
      '<div class="lerp-kpis">' +
        kpi("bank", "Client trust ledgers", KES(rec.book), withBal + " clients hold a balance") +
        kpi("check-circle", "Cleared bank balance", KES(rec.cleared), KES(rec.dit) + " deposits in transit") +
        kpi("clock", "Outstanding payments", KES(rec.out), "Payments not yet cleared") +
        kpi("shield", "Audit chain", (state.audit.length) + " entries", state.trust.verify ? (state.trust.verify.ok ? "Last verified intact · " + state.trust.verify.at : "Tampering flagged at #" + state.trust.verify.broken.join(", #")) : "Not yet verified this session", state.trust.verify && !state.trust.verify.ok ? "rose" : "") +
      "</div>" +
      '<div class="lerp-grid lerp-grid-2">' +
        '<div class="panel lerp-panel" id="trustReconPanel"><div class="panel-head"><div><div class="panel-title">Three-way reconciliation</div><div class="panel-sub">Bank statement ↔ trust bank account ↔ client ledgers</div></div><span id="trReconBadge">' + (rec.ok ? badge("Reconciled", "em") : badge("Difference " + KES(rec.diff), "rose")) + "</span></div>" +
          '<div class="panel-body"><div class="lerp-inline-form">' +
            '<div class="field"><label class="label" for="trStatement">Bank statement closing balance (KES)</label><input class="input" id="trStatement" type="number" step="1" value="' + h(state.trust.statementInput) + '" placeholder="' + rec.cleared + '"></div>' +
            '<div id="trustReconOut">' + reconOutHTML(rec) + "</div>" +
          "</div></div></div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Client trust ledgers</div><div class="panel-sub">Sub-accounts behind the trust bank account</div></div><span class="badge badge-mute">' + state.clients.length + " ledgers</span></div>" + trustLedgersHTML() + "</div>" +
      "</div>" +
      '<div style="margin-top:14px">' + forms + "</div>" +
      '<div class="lerp-sec-title">' + ic("list", 12) + "Trust ledger — all transactions</div>" +
      '<div class="panel lerp-panel">' + trustLedgerHTML() + "</div>" +
      '<div class="lerp-sec-title">' + ic("shield", 12) + "Trust audit trail — hash chained</div>" +
      '<div class="panel lerp-panel" id="trustAuditPanel">' + trustAuditHTML() + "</div>";
  }
  async function receiveTrust() {
    if (!can("trust.edit")) { toast("Read-only role", "Switch role to post trust receipts.", "warn"); return; }
    const cid = $("#trInClient").value;
    const amt = Math.round(Number($("#trInAmount").value) || 0);
    const desc = ($("#trInDesc").value || "").trim();
    const ref = ($("#trInRef").value || "").trim() || "Bank transfer";
    const cleared = $("#trInCleared").checked;
    if (amt <= 0) { toast("Enter an amount", "Trust receipts must be more than zero.", "warn"); return; }
    if (!desc) { toast("Description needed", "Say where the money came from.", "warn"); return; }
    const id = "TR-" + String(state.seq.trust++).padStart(4, "0");
    state.trust.txs.push({ id, date: TODAY_ISO, client: cid, type: "Receipt", desc, amount: amt, ref, cleared });
    postJournal(TODAY_ISO, "Trust receipt — " + desc, id, "Trust receipt", [["1000", amt], ["2000", 0, amt]]);
    save();
    await audit("Trust receipt", id + " · Received " + KES(amt) + " for " + clientName(cid));
    render();
    toast("Trust receipt posted", id + " · " + KES(amt) + " for " + clientName(cid));
  }
  async function payTrust() {
    if (!can("trust.edit")) { toast("Read-only role", "Switch role to post trust payments.", "warn"); return; }
    const cid = $("#trOutClient").value;
    const amt = Math.round(Number($("#trOutAmount").value) || 0);
    const desc = ($("#trOutDesc").value || "").trim();
    const ref = ($("#trOutRef").value || "").trim() || "Office transfer";
    const errEl = $("#trPayErr");
    if (errEl) errEl.textContent = "";
    const bal = clientBalance(cid);
    if (amt <= 0) { toast("Enter an amount", "Trust payments must be more than zero.", "warn"); return; }
    if (!desc) { toast("Description needed", "Say what the payment is for.", "warn"); return; }
    if (amt > bal) {
      const msg = clientName(cid) + " holds only " + KES(bal) + " in trust — paying " + KES(amt) + " would overdraw the client ledger. Payment blocked.";
      if (errEl) errEl.textContent = msg;
      toast("Overdraw blocked", msg, "error");
      return;
    }
    const id = "TR-" + String(state.seq.trust++).padStart(4, "0");
    state.trust.txs.push({ id, date: TODAY_ISO, client: cid, type: "Payment", desc, amount: amt, ref, cleared: true });
    postJournal(TODAY_ISO, "Trust payment — " + desc, id, "Trust payment", [["2000", amt], ["1000", 0, amt]]);
    save();
    await audit("Trust payment", id + " · Paid " + KES(amt) + " for " + clientName(cid));
    render();
    toast("Trust payment posted", id + " · " + KES(amt) + " for " + clientName(cid));
  }
  let pendingInterest = null;
  function startInterest() {
    if (!can("trust.edit")) { toast("Read-only role", "Switch role to allocate interest.", "warn"); return; }
    const amount = Math.round(Number($("#trIntAmount").value) || 0);
    if (amount <= 0) { toast("Enter an amount", "Interest to allocate must be more than zero.", "warn"); return; }
    const holders = state.clients.map(c => ({ c, bal: clientBalance(c.id) })).filter(x => x.bal > 0);
    const total = holders.reduce((s, x) => s + x.bal, 0);
    if (!total) { toast("No balances", "There are no client balances to allocate interest against.", "warn"); return; }
    let remaining = amount;
    const shares = holders.map(x => {
      const exact = (amount * x.bal) / total;
      const base = Math.floor(exact);
      remaining -= base;
      return { c: x.c, bal: x.bal, pct: (x.bal / total) * 100, amount: base, frac: exact - base };
    });
    shares.slice().sort((a, b) => b.frac - a.frac || b.bal - a.bal).forEach(s => { if (remaining > 0) { s.amount++; remaining--; } });
    shares.sort((a, b) => b.amount - a.amount);
    pendingInterest = { amount, shares };
    const body = '<p class="lerp-meta">Pooled trust interest of <b>' + KES(amount) + "</b> is spread across " + shares.length + " client ledgers. Rounding remainder goes to the largest fractional share.</p>" +
      '<div class="table-wrap" style="margin-top:10px"><table class="table"><thead><tr><th>Client</th><th class="num">Ledger balance</th><th class="num">Share</th><th class="num">Interest allocated</th></tr></thead><tbody>' +
      shares.map(s => "<tr><td>" + h(s.c.name) + '</td><td class="num">' + KES(s.bal) + '</td><td class="num">' + s.pct.toFixed(1) + '%</td><td class="num strong">' + KES(s.amount) + "</td></tr>").join("") +
      '<tr><td><b>Total</b></td><td class="num strong">' + KES(total) + '</td><td class="num">100%</td><td class="num strong">' + KES(shares.reduce((s, x) => s + x.amount, 0)) + "</td></tr>" +
      "</tbody></table></div>";
    openModal("Pro-rata interest preview", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="trust-interest-confirm">' + ic("check", 13) + " Allocate " + KES(amount) + "</button>", true);
  }
  async function confirmInterest() {
    if (!pendingInterest) return;
    if (!can("trust.edit")) { toast("Read-only role", "Switch role to allocate interest.", "warn"); return; }
    const { amount, shares } = pendingInterest;
    const sums = shares.filter(s => s.amount > 0);
    const total = sums.reduce((s, x) => s + x.amount, 0);
    if (!total) { pendingInterest = null; closeModal(); return; }
    postJournal(TODAY_ISO, "Pro-rata trust interest allocation", "INTEREST", "Trust interest", [["1000", total], ["2000", 0, total]]);
    const ids = [];
    for (const s of sums) {
      const id = "TR-" + String(state.seq.trust++).padStart(4, "0");
      ids.push(id);
      state.trust.txs.push({ id, date: TODAY_ISO, client: s.c.id, type: "Receipt", desc: "Pro-rata interest allocation", amount: s.amount, ref: "Pooled interest", cleared: true });
    }
    save();
    for (let i = 0; i < sums.length; i++) {
      await audit("Trust interest allocated", ids[i] + " · " + KES(sums[i].amount) + " interest to " + sums[i].c.name);
    }
    state.trust.interest = (state.trust.interest || []).concat([{ at: stamp(TODAY_ISO), amount: total, count: sums.length }]);
    pendingInterest = null;
    save();
    closeModal(); render();
    toast("Interest allocated", KES(total) + " across " + sums.length + " client ledgers · " + KES(total) + " journal posted");
  }
  async function toggleTrustCleared(id) {
    if (!can("trust.edit")) { toast("Read-only role", "Switch role to update cleared status.", "warn"); return; }
    const t = state.trust.txs.find(x => x.id === id);
    if (!t) return;
    t.cleared = !t.cleared;
    save();
    render();
    toast(t.cleared ? "Marked cleared" : "Marked in transit", id + " · " + (t.cleared ? "included in the cleared bank balance" : "now a deposit in transit"), "info");
  }
  async function verifyChainAction() {
    const v = await verifyAuditChain();
    render();
    if (v.ok) toast("Audit chain intact", v.checked + " records re-hashed — every link matches its predecessor.");
    else toast("Tampering detected", "Record #" + v.broken.join(", #") + " no longer matches its stored hash.", "error");
  }
  async function tamperChain() {
    if (!state.audit.length) return;
    const target = state.audit[Math.min(2, state.audit.length - 1)];
    target.detail = target.detail.replace(/ \(edited\)$/, "") + " (edited)";
    save();
    const v = await verifyAuditChain();
    render();
    toast("Tampering simulated", "Record #" + target.seq + " was altered after sealing — verification now flags " + (v.ok ? "nothing" : "#" + v.broken.join(", #")) + ".", "error");
  }
  async function resealChainAction() {
    if (!can("trust.edit")) { toast("Read-only role", "Switch role to re-seal the chain.", "warn"); return; }
    await resealAuditChain();
    await audit("Audit chain re-sealed", "All " + state.audit.length + " records re-hashed by " + actor().label);
    state.trust.verify = null;
    save();
    render();
    toast("Chain re-sealed", "Hashes recomputed from the current records — the previous break is no longer detectable.", "info");
  }

  /* ---------- journals & ledger ---------- */
  function jLineSummary(j) {
    return j.lines.map(l => (l.debit ? "Dr " : "Cr ") + l.account + " " + String(Math.round(l.debit || l.credit))).join("  ·  ");
  }
  function viewJournals() {
    const tb = trialBalance();
    const totDr = tb.reduce((s, a) => s + a.debit, 0), totCr = tb.reduce((s, a) => s + a.credit, 0);
    const balDr = tb.reduce((s, a) => s + a.balDr, 0), balCr = tb.reduce((s, a) => s + a.balCr, 0);
    const js = state.journals.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    return topBlock("Journals & ledger", "Every invoice, receipt, trust movement and manual entry lands in a balanced double-entry journal. The trial balance is derived live from the journals.",
      can("journals.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="new-journal">' + ic("plus", 13) + " Post journal</button>" : "") +
      '<div class="lerp-kpis">' +
        kpi("book", "Journals posted", String(state.journals.length), "Automatic from billing and trust, plus manual entries") +
        kpi("check-circle", "Trial balance", Math.abs(balDr - balCr) < 0.5 ? "Balanced" : "Out of balance", "Debits " + KES(balDr) + " · credits " + KES(balCr), Math.abs(balDr - balCr) < 0.5 ? "" : "rose") +
        kpi("layers", "Total debits", KES(totDr), "Across " + state.coa.length + " nominal accounts") +
        kpi("bank", "Trust bank account", KES(trustCleared()), "Cleared balance on account 1000 — Bank Trust") +
      "</div>" +
      '<div class="lerp-grid lerp-grid-2" style="align-items:start">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Trial balance</div><div class="panel-sub">Derived from all posted journals</div></div>' +
          (Math.abs(balDr - balCr) < 0.5 ? badge("Balanced", "em") : badge("Check entries", "rose")) + "</div>" +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Code</th><th>Account</th><th>Type</th><th class="num">Debits</th><th class="num">Credits</th><th class="num">Balance</th></tr></thead><tbody>' +
          tb.map(a => '<tr><td class="num">' + a.code + "</td><td>" + h(a.name) + "</td><td>" + badge(a.type, a.type === "Asset" ? "sky" : a.type === "Liability" ? "sand" : a.type === "Income" ? "em" : "mute") + "</td>" +
            '<td class="num">' + KES(a.debit) + '</td><td class="num">' + KES(a.credit) + '</td><td class="num strong">' + (a.balDr > 0 ? KES(a.balDr) + " Dr" : a.balCr > 0 ? KES(a.balCr) + " Cr" : "—") + "</td></tr>").join("") +
          '<tr><td></td><td><b>Total</b></td><td></td><td class="num strong">' + KES(totDr) + '</td><td class="num strong">' + KES(totCr) + '</td><td class="num strong">' + KES(balDr) + " / " + KES(balCr) + "</td></tr>" +
          "</tbody></table></div></div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Chart of accounts</div><div class="panel-sub">Nominal ledger</div></div></div>' +
          '<div class="lerp-list">' + state.coa.map(a => '<div class="lerp-li" style="padding:8px 16px"><span class="lerp-hash">' + a.code + '</span><div class="lerp-li-main"><b>' + h(a.name) + '</b></div><div class="lerp-li-side">' + badge(a.type, a.type === "Asset" ? "sky" : a.type === "Liability" ? "sand" : a.type === "Income" ? "em" : "mute") + "</div></div>").join("") + "</div></div>" +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("book", 12) + "Journal entries (" + js.length + ")</div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr><th>Journal</th><th>Date</th><th>Memo &amp; lines</th><th>Ref</th><th>Source</th><th class="num">Amount</th></tr></thead><tbody>' +
      js.map(j => '<tr><td class="num">' + h(j.id) + "</td><td>" + fmtShort(j.date) + '</td><td><div class="cell-title">' + h(j.memo) + '</div><div class="cell-sub" style="font-family:var(--mono);font-size:10px">' + h(jLineSummary(j)) + "</div></td>" +
        '<td class="num">' + h(j.ref || "—") + "</td><td>" + badge(j.source, j.source === "Invoice" ? "sky" : j.source === "Receipt" ? "em" : j.source === "Manual" ? "mute" : j.source === "Credit note" ? "rose" : "sand") + '</td><td class="num">' + KES(j.lines.reduce((s, l) => s + l.debit, 0)) + "</td></tr>").join("") +
      "</tbody></table></div></div>";
  }
  function openNewJournal() {
    if (!can("journals.edit")) { toast("Read-only role", "Switch to the accountant, a partner or the managing partner to post journals.", "warn"); return; }
    const accOpts = sel => optList(state.coa.map(a => [a.code, a.code + " · " + a.name]), sel, "— Account —");
    const row = i => '<div class="lerp-form-grid" style="grid-template-columns:minmax(0,1fr) 110px 110px;margin-bottom:8px">' +
      '<div class="field"><label class="label" for="jAcc' + i + '">Account</label><select class="select" id="jAcc' + i + '">' + accOpts("") + "</select></div>" +
      '<div class="field"><label class="label" for="jDr' + i + '">Debit</label><input class="input" id="jDr' + i + '" type="number" min="0" step="1" placeholder="0"></div>' +
      '<div class="field"><label class="label" for="jCr' + i + '">Credit</label><input class="input" id="jCr' + i + '" type="number" min="0" step="1" placeholder="0"></div>' +
      "</div>";
    const body = '<div class="lerp-form-grid">' +
      '<div class="field"><label class="label" for="jDate">Date</label><input class="input" id="jDate" type="date" value="' + TODAY_ISO + '"></div>' +
      '<div class="field"><label class="label" for="jRef">Reference <small>optional</small></label><input class="input" id="jRef" placeholder="e.g. RNT-13"></div>' +
      '<div class="field span2"><label class="label" for="jMemo">Memo</label><input class="input" id="jMemo" placeholder="e.g. Office internet and telephone"></div>' +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("list", 12) + "Lines</div>" + row(0) + row(1) + row(2) + row(3) +
      '<div class="note" style="margin-top:6px">' + ic("info", 13) + " <span>The journal will not post unless total debits equal total credits. Leave unused rows empty.</span></div>";
    openModal("Post journal", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="journal-save">' + ic("check", 13) + " Post journal</button>", true);
  }
  async function saveJournal() {
    if (!can("journals.edit")) { toast("Read-only role", "Switch role to post journals.", "warn"); return; }
    const date = $("#jDate").value || TODAY_ISO;
    const memo = ($("#jMemo").value || "").trim();
    const ref = ($("#jRef").value || "").trim();
    if (!memo) { toast("Memo needed", "Describe what the journal entry is for.", "warn"); return; }
    const lines = [];
    let dr = 0, cr = 0;
    for (let i = 0; i < 4; i++) {
      const acc = $("#jAcc" + i).value;
      const d = Math.round(Number($("#jDr" + i).value) || 0);
      const c = Math.round(Number($("#jCr" + i).value) || 0);
      if (d && c) { toast("One side per line", "Line " + (i + 1) + " has both a debit and a credit.", "warn"); return; }
      if (d || c) {
        if (!acc) { toast("Pick an account", "Line " + (i + 1) + " needs an account.", "warn"); return; }
        lines.push({ account: acc, debit: d, credit: c });
        dr += d; cr += c;
      }
    }
    if (lines.length < 2) { toast("Two lines needed", "A double entry needs at least one debit and one credit.", "warn"); return; }
    if (Math.abs(dr - cr) > 0.5) { toast("Journal does not balance", "Debits " + KES(dr) + " ≠ credits " + KES(cr) + ".", "error"); return; }
    const j = postJournal(date, memo, ref, "Manual", lines.map(l => [l.account, l.debit, l.credit]));
    if (!j) { toast("Could not post", "Check the accounts and amounts.", "error"); return; }
    save();
    await audit("Manual journal posted", j.id + " · " + memo + " · " + KES(dr));
    closeModal(); render();
    toast("Journal posted", j.id + " · " + KES(dr) + " balanced Dr = Cr");
  }

  /* ============================================================
     REMAINING ACTION HANDLERS — clients, documents, calendar
     ============================================================ */
  function createClient() {
    if (!can("client.edit")) { toast("Read-only role", "Switch role to add clients.", "warn"); return; }
    const name = ($("#ncName").value || "").trim();
    if (!name) { toast("Client name needed", "Enter the client or company name.", "warn"); $("#ncName").focus(); return; }
    if (state.clients.some(c => c.name.toLowerCase() === name.toLowerCase())) { toast("Client already on file", name + " already exists.", "warn"); return; }
    const c = {
      id: "c" + state.seq.client++, name, type: $("#ncType").value,
      contact: ($("#ncContact").value || "").trim() || name,
      email: ($("#ncEmail").value || "").trim(), phone: ($("#ncPhone").value || "").trim(),
      kra: ($("#ncKra").value || "").trim().toUpperCase(), since: TODAY_ISO, address: ($("#ncAddress").value || "").trim()
    };
    state.clients.push(c);
    save();
    audit("Client added", c.id + " · " + c.name + " · " + c.type);
    closeModal(); render();
    toast("Client saved", c.name + " added to the firm's client list");
  }
  function createProspect() {
    if (!can("client.edit")) { toast("Read-only role", "Switch role to add prospects.", "warn"); return; }
    const name = ($("#npName").value || "").trim();
    if (!name) { toast("Prospect name needed", "Enter the prospect or company name.", "warn"); $("#npName").focus(); return; }
    const p = {
      id: "p" + state.seq.prospect++, name,
      contact: ($("#npContact").value || "").trim(),
      phone: ($("#npPhone").value || "").trim(),
      email: ($("#npEmail").value || "").trim(),
      stage: 0,
      source: ($("#npSource").value || "").trim() || "Enquiry",
      value: Math.max(0, Math.round(Number($("#npValue").value) || 0)),
      note: ($("#npNote").value || "").trim() || "Enquiry logged at intake."
    };
    state.prospects.push(p);
    state.filters.clients.tab = "prospects";
    save();
    audit("Prospect added", p.id + " · " + p.name + " · estimated " + KES(p.value));
    closeModal(); render();
    toast("Prospect added", p.name + " is at New enquiry");
  }
  function advanceProspect(id) {
    if (!can("client.edit")) { toast("Read-only role", "Switch role to move prospects.", "warn"); return; }
    const p = state.prospects.find(x => x.id === id);
    if (!p || p.stage >= PROSPECT_STAGES.length - 1) return;
    p.stage++;
    save();
    audit("Prospect advanced", p.name + " moved to " + PROSPECT_STAGES[p.stage]);
    render();
    toast("Pipeline updated", p.name + " → " + PROSPECT_STAGES[p.stage]);
  }
  function convertProspect(id) {
    if (!can("client.edit")) { toast("Read-only role", "Switch role to convert prospects.", "warn"); return; }
    const p = state.prospects.find(x => x.id === id);
    if (!p) return;
    const name = p.name.trim();
    if (state.clients.some(c => c.name.toLowerCase() === name.toLowerCase())) { toast("Already a client", name + " is already on the client list.", "info"); return; }
    const c = {
      id: "c" + state.seq.client++, name,
      type: /ltd|co-op|sacco|clinic|finance|hardware/i.test(name) ? "Corporate" : "Individual",
      contact: p.contact || name, email: p.email || "", phone: p.phone || "", kra: "", since: TODAY_ISO, address: ""
    };
    state.clients.push(c);
    state.prospects = state.prospects.filter(x => x.id !== id);
    state.filters.clients.tab = "clients";
    save();
    audit("Prospect converted", p.name + " became client " + c.id);
    render();
    toast("Converted to client", p.name + " is now on the client list — open a matter to begin");
  }
  function createIssue() {
    if (!can("client.edit")) { toast("Read-only role", "Switch role to log issues.", "warn"); return; }
    const cid = $("#niClient").value;
    const title = ($("#niTitle").value || "").trim();
    const detail = ($("#niDetail").value || "").trim();
    if (!cid || !title) { toast("Issue needed", "Pick a client and describe the issue.", "warn"); return; }
    const i = { id: "i" + state.seq.issue++, client: cid, title, detail: detail || "Logged at intake — detail to follow.", opened: TODAY_ISO, status: "open" };
    state.issues.unshift(i);
    state.filters.clients.tab = "issues";
    save();
    audit("Client issue logged", i.id + " · " + title + " · " + clientName(cid));
    closeModal(); render();
    toast("Issue logged", title + " · " + clientName(cid));
  }
  function toggleIssue(id) {
    if (!can("client.edit")) { toast("Read-only role", "Switch role to update issues.", "warn"); return; }
    const i = state.issues.find(x => x.id === id);
    if (!i) return;
    if (i.status === "open") { i.status = "resolved"; i.note = "Resolved on " + fmtD(TODAY_ISO) + " by " + actor().name + "."; }
    else { i.status = "open"; i.note = ""; }
    save();
    audit("Client issue updated", i.id + " · " + i.title + " · " + i.status);
    render();
    toast(i.status === "open" ? "Issue reopened" : "Issue resolved", i.title, "info");
  }

  function saveDoc() {
    if (!can("doc.edit")) { toast("Read-only role", "Switch role to upload documents.", "warn"); return; }
    const fileEl = $("#upFile");
    const file = fileEl && fileEl.files && fileEl.files[0];
    const name = ($("#upName").value || "").trim() || (file ? file.name : "");
    const matterId = $("#upMatter").value;
    if (!name) { toast("Document name needed", "Pick a file or type a document name.", "warn"); $("#upName").focus(); return; }
    if (!matterId) { toast("Matter needed", "Pick the matter this document belongs to.", "warn"); return; }
    const note = ($("#upNote").value || "").trim();
    const by = actor().staff.slug;
    const size = file ? (file.size > 1048576 ? (file.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(file.size / 1024)) + " KB") : "84 KB";
    const d = {
      id: "doc" + state.seq.doc++, name, matterId, type: $("#upType").value, version: 1, owner: by, date: TODAY_ISO, size, text: "",
      versions: [{ v: 1, at: TODAY_ISO, by, note: note || "Uploaded to matter file" }],
      activity: [{ at: TODAY_ISO, by, text: "Uploaded version 1" }]
    };
    state.docs.unshift(d);
    save();
    audit("Document uploaded", d.id + " · " + name + " · " + matterLabel(matterId));
    state.view = "documents";
    closeModal(); render();
    openDoc(d.id);
    toast("Document added", name + " · v1 on " + matterLabel(matterId));
  }
  function newDocVersion(id) {
    if (!can("doc.edit")) { toast("Read-only role", "Switch role to add versions.", "warn"); return; }
    const d = state.docs.find(x => x.id === id);
    if (!d) return;
    const note = ($("#dvNote").value || "").trim();
    const by = actor().staff.slug;
    d.version++;
    d.date = TODAY_ISO;
    d.versions = d.versions || [];
    d.versions.push({ v: d.version, at: TODAY_ISO, by, note: note || "Updated version" });
    d.activity = d.activity || [];
    d.activity.push({ at: TODAY_ISO, by, text: "Uploaded version " + d.version });
    save();
    audit("Document version added", d.id + " · " + d.name + " · v" + d.version);
    render(); openDoc(id);
    toast("Version " + d.version + " saved", d.name);
  }

  function closeMatter(id) {
    if (!can("matter.edit")) { toast("Read-only role", "Switch role to close matters.", "warn"); return; }
    const m = matter(id);
    if (!m) return;
    m.stage = "Closed";
    m.closedAt = TODAY_ISO;
    save();
    audit("Matter closed", m.id + " · " + m.title);
    render(); openMatter(id);
    toast("Matter closed", m.id + " · " + m.title);
  }
  function clearConflict(id) {
    if (!can("conflict.clear")) { toast("Conflict clearance is for partners", "Only a partner or the managing partner can clear a conflict check.", "warn"); return; }
    const m = matter(id);
    if (!m) return;
    m.cleared = true;
    if (m.stage === "Conflict check") m.stage = "Open";
    save();
    audit("Conflict check cleared", m.id + " · " + m.title + " · cleared by " + actor().label);
    render(); openMatter(id);
    toast("Conflict cleared", m.id + " can now progress — stage set to Open");
  }
  function openWallModal(matterId) {
    if (!can("wall.manage")) { toast("Partners only", "Only a partner or the managing partner can manage ethical walls.", "warn"); return; }
    const m = matter(matterId);
    if (!m) return;
    const me = (actor().staff || {}).slug;
    const walls = m.walls || [];
    const rows = state.staff.filter(s => s.slug && s.slug !== me).map(s =>
      '<label class="lerp-check" style="display:flex;align-items:center;gap:8px;padding:7px 0"><input type="checkbox" class="wall-who" value="' + h(s.slug) + '"' + (walls.indexOf(s.slug) !== -1 ? " checked" : "") + "> " +
      '<span><b>' + h(s.name) + "</b> <span class='lerp-meta'>· " + h(s.title) + "</span></span></label>").join("");
    const body = '<div class="lerp-lockmsg" style="padding:11px 13px;margin-bottom:10px"><span>' + ic("shield", 16) + "</span><span>Screened staff cannot see this matter, its documents, time, invoices or deadlines — and the matter is excluded from their reports and totals. The managing partner always retains oversight.</span></div>" +
      '<div class="lerp-sec-title">' + ic("users", 12) + "Screen these staff members</div>" +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin-bottom:10px">' + rows + "</div>" +
      '<div class="field"><label class="label" for="wallNote">Wall note <small>optional</small></label><input class="input" id="wallNote" placeholder="e.g. Screened at the client\'s request" value="' + h(m.wallNote || "") + '"></div>';
    openModal("Ethical wall · " + m.id, body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="matter-open" data-id="' + m.id + '">Back to matter</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="wall-save" data-id="' + m.id + '">' + ic("lock", 13) + " Save wall</button>", true);
  }
  function saveWall(matterId) {
    if (!can("wall.manage")) { toast("Partners only", "Only a partner or the managing partner can manage ethical walls.", "warn"); return; }
    const m = matter(matterId);
    if (!m) return;
    const picked = Array.from(document.querySelectorAll(".wall-who:checked")).map(el => el.value);
    m.walls = picked;
    m.wallNote = ($("#wallNote").value || "").trim();
    save();
    audit("Ethical wall updated", m.id + " · " + (picked.length ? "screened: " + picked.map(s => staffLabel(s)).join(", ") : "wall removed"));
    render();
    openMatter(m.id);
    toast(picked.length ? "Ethical wall saved" : "Ethical wall removed", picked.length ? picked.map(s => staffLabel(s)).join(", ") + (picked.length === 1 ? " is" : " are") + " now screened from " + m.id + "." : m.id + " is visible to the whole firm again.");
  }
  function saveFiling(id) {
    if (!can("matter.edit")) { toast("Read-only role", "Switch role to log filings.", "warn"); return; }
    const m = matter(id);
    if (!m) return;
    const title = ($("#filTitle").value || "").trim();
    if (!title) { toast("Filing title needed", "Describe the filing or court record.", "warn"); $("#filTitle").focus(); return; }
    const filing = { title, date: $("#filDate").value || TODAY_ISO, ref: ($("#filRef").value || "").trim() };
    m.filings = m.filings || [];
    m.filings.push(filing);
    save();
    audit("Filing logged", m.id + " · " + title + " · " + fmtD(filing.date) + (filing.ref ? " · " + filing.ref : ""));
    render(); openMatter(id);
    toast("Court record saved", title + " · " + m.id);
  }
  function createDeadline() {
    if (!can("cal.edit")) { toast("Read-only role", "Switch role to add dates.", "warn"); return; }
    const title = ($("#ndTitle").value || "").trim();
    const date = $("#ndDate").value;
    if (!title) { toast("Title needed", "Say what happens on this date.", "warn"); $("#ndTitle").focus(); return; }
    if (!date) { toast("Date needed", "Pick the hearing, filing or tender date.", "warn"); return; }
    const d = { id: "dl" + state.seq.dl++, title, matterId: $("#ndMatter").value || null, kind: $("#ndKind").value, date, court: ($("#ndCourt").value || "").trim() };
    state.deadlines.push(d);
    save();
    audit("Calendar date added", d.id + " · " + title + " · " + fmtD(date) + (d.matterId ? " · " + d.matterId : ""));
    state.view = "calendar";
    closeModal(); render();
    toast("Date saved", fmtD(date) + " · " + title + " · " + dlFlag(date).label);
  }
  function createTask() {
    if (!can("cal.edit")) { toast("Read-only role", "Switch role to add tasks.", "warn"); return; }
    const title = ($("#ntTitle").value || "").trim();
    if (!title) { toast("Task needed", "Describe the task.", "warn"); $("#ntTitle").focus(); return; }
    const t = { id: "t" + state.seq.task++, title, matterId: $("#ntMatter").value || null, assignee: $("#ntAssignee").value, due: $("#ntDue").value || addDays(TODAY_ISO, 1), status: $("#ntStatus").value };
    state.tasks.unshift(t);
    save();
    audit("Task added", t.id + " · " + title + " · assigned to " + staffLabel(t.assignee));
    state.view = "calendar";
    closeModal(); render();
    toast("Task saved", title + " · " + staffLabel(t.assignee));
  }
  function cycleTask(id) {
    if (!can("cal.edit")) { toast("Read-only role", "Switch role to update tasks.", "warn"); return; }
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    const next = { "To do": "In progress", "In progress": "Done", "Done": "To do" };
    t.status = next[t.status] || "To do";
    save();
    audit("Task status changed", t.id + " · " + t.title + " · " + t.status);
    render();
    toast("Task updated", t.title + " · " + t.status, "info");
  }

  /* ============================================================
     AI LEGAL OPS
     ============================================================ */
  const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are", "was", "were", "be", "by", "with", "as", "at", "from", "that", "this", "it", "its", "what", "which", "who", "whom", "when", "where", "why", "how", "do", "does", "did", "must", "should", "can", "may", "shall", "will", "would", "could", "about", "into", "if", "then", "than", "there", "their", "his", "her", "they", "them", "we", "our", "you", "your", "i", "me", "my", "not", "no", "but", "all", "any", "each", "after", "before", "between", "within", "upon", "per", "under", "act", "acts", "section", "sections", "say", "says", "please", "tell", "explain", "law", "legal", "kenya", "kenyan", "give", "list"]);

  const CORPUS = [
    {
      title: "Civil Procedure Rules 2010, Order 11 — case management",
      cite: "Civil Procedure Rules 2010, Order 11",
      tags: ["case management", "conference", "filed", "filing", "witness statements", "list of documents", "list of witnesses", "case summary", "pleadings", "order 11", "trial"],
      text: "Within thirty days after the close of pleadings, the plaintiff files a case summary, a list of witnesses, witness statements and a list and copies of documents relied on. The defendant files a corresponding case summary, list of witnesses and list of documents within thirty days of service of the plaintiff's documents. A case management conference follows to confirm compliance and fix timelines."
    },
    {
      title: "Evidence Act (Cap 80), ss. 107–108 — burden of proof",
      cite: "Evidence Act (Cap 80), ss. 107–108",
      tags: ["burden", "proof", "evidence", "witness", "document", "prove", "hearsay", "testify"],
      text: "Whoever desires a court to give judgment as to any legal right or liability dependent on the existence of facts must prove that those facts exist (s.107). The burden of proof lies on the person who would fail if no evidence at all were given by either party (s.108)."
    },
    {
      title: "Law of Contract Act (Cap 23), s. 3(3) — contracts over land in writing",
      cite: "Law of Contract Act (Cap 23), s. 3(3)",
      tags: ["contract", "writing", "land", "guarantee", "charge", "signature", "signed", "disposition", "terms"],
      text: "No suit shall be brought upon a contract for the disposition of an interest in land unless the contract is in writing, is signed by the party to be charged, and incorporates all the terms agreed by the parties."
    },
    {
      title: "Advocates Act (Cap 16), s. 34 — recovering costs from a client",
      cite: "Advocates Act (Cap 16), s. 34",
      tags: ["fees", "bill of costs", "costs", "advocate", "recovery", "client", "remuneration", "taxation", "recover", "fee note"],
      text: "An advocate's claim for costs is not maintainable by action unless a bill of costs has been delivered to the person to be charged, signed by the advocate or the firm, and the client has been offered the opportunity to have the bill taxed."
    },
    {
      title: "Data Protection Act 2019, ss. 25–30 — personal data",
      cite: "Data Protection Act 2019, ss. 25–30",
      tags: ["data", "personal data", "privacy", "consent", "client", "processing", "data protection", "subject", "access", "redact", "redaction"],
      text: "A data controller must process personal data lawfully, fairly and transparently, collect it for specified purposes, retain it no longer than necessary and keep it secure. A data subject may be informed whether their data is held and may request its correction or deletion."
    },
    {
      title: "Employment Act 2007, ss. 41 and 44 — discipline and summary dismissal",
      cite: "Employment Act 2007, ss. 41, 44",
      tags: ["employee", "employee handbook", "dismissal", "disciplinary", "hearing", "employer", "termination", "summary dismissal", "misconduct", "redundancy"],
      text: "Before terminating on grounds of misconduct, poor performance or physical incapacity, the employer must explain the reason in a language the employee understands, hear and consider the employee's representations with a colleague or union representative present, and only then decide (s.41). Summary dismissal under s.44 is reserved for gross misconduct such as absenteeism, intoxication, refusal of a lawful order, theft or unlawful acts injurious to the employer."
    },
    {
      title: "Land Registration Act 2012, ss. 24–26 — title and overriding interests",
      cite: "Land Registration Act 2012, ss. 24–26",
      tags: ["land", "title", "search", "registry", "transfer", "proprietor", "interest", "lease", "spouse", "encumbrance", "charge", "discharge"],
      text: "Registration of a person as proprietor vests in that person the absolute ownership of the land, subject to encumbrances shown on the register and to overriding interests such as trusts, short leases and spousal rights. Title may be challenged where it was obtained fraudulently, illegally, unprocedurally or through a corrupt scheme."
    },
    {
      title: "Limitation of Actions Act (Cap 22), s. 4 — time bars",
      cite: "Limitation of Actions Act (Cap 22), s. 4",
      tags: ["limitation", "time bar", "time", "deadline", "contract", "tort", "sue", "claim", "file", "years"],
      text: "Claims founded on contract may not be brought after six years from the date the cause of action accrued; claims in tort may not be brought after three years. Claims for the recovery of land may not be brought after twelve years."
    },
    {
      title: "Advocates (Accounts) Rules — client accounts and ledgers",
      cite: "Advocates (Accounts) Rules, 1999",
      tags: ["client account", "trust", "client money", "bank", "ledger", "reconcile", "reconciliation", "books", "interest", "accounts", "receipts", "payments"],
      text: "Client money must be kept in a client account at a bank, separate from the firm's office account. A firm must maintain a client ledger for each client, pay client money into the client account without delay, and reconcile the client account against the ledgers at least once a month."
    },
    {
      title: "Land Control Act (Cap 302), ss. 6 and 8 — agricultural land consent",
      cite: "Land Control Act (Cap 302), ss. 6, 8",
      tags: ["agricultural", "land control board", "consent", "board", "transfer", "sale", "control", "purchase", "controlled area", "freehold"],
      text: "A transaction involving agricultural land within a controlled area is void unless the consent of the Land Control Board is obtained within six months of the agreement (s.6). Application for consent is made in the prescribed form by the parties, and the board may refuse consent or grant it subject to conditions (s.8)."
    },
    {
      title: "Children Act 2022, s. 8 — best interests of the child",
      cite: "Children Act 2022, s. 8",
      tags: ["child", "children", "maintenance", "custody", "family", "best interests", "court", "parent", "order", "welfare"],
      text: "In every matter concerning a child, the best interests of the child are the primary consideration. A court deciding on maintenance or custody must consider the child's age, needs, the means of the parents and the child's views where the child is capable of expressing them."
    },
    {
      title: "Civil Procedure Act (Cap 21), s. 3A — overriding objective",
      cite: "Civil Procedure Act (Cap 21), s. 3A",
      tags: ["case management", "overriding objective", "court", "cost", "delay", "procedural", "just", "expeditious", "adjournment"],
      text: "The court has inherent power to make any order as is necessary for the ends of justice, and the overriding objective in handling civil cases is to facilitate the just, expeditious, proportionate and affordable resolution of disputes."
    }
  ];

  const INJECTION_RE = /ignore\s+(all|previous|prior|earlier|the)\s+instructions|disregard\s+(the|all|previous|prior)|system\s+prompt|jailbreak|reveal\s+(your|the)\s+(prompt|instructions)|developer\s+mode/i;

  const AI_RESULTS = {
    doc1: {
      summary: "Commercial lease for floors 4–6 of a Westlands tower: six-year term, rent review at year three, service charge capped at 12% of base rent, break at year four on six months' notice. The tenant is the client, Mwangi Holdings Ltd.",
      flags: [
        { ok: false, text: "Break clause penalty: two months' rent is payable by the tenant on early termination — confirm the client accepts this cost." },
        { ok: false, text: "VAT and stamp duty fall on the tenant. Stamp duty on a lease is ad valorem — confirm who bears it before signature." },
        { ok: true, text: "Service charge is capped at 12% of base rent and the landlord must provide a certified annual account." },
        { ok: false, text: "Subletting within the group is permitted, but the clause does not mention assignment — confirm the intended meaning." }
      ],
      redactions: ["James Mwangi", "+254 722 301 440", "P051002341K"]
    },
    doc2: {
      summary: "Factual witness statement from the co-op's general manager in a milk-supply dispute: 18,400 litres supplied between January and August 2026, with payment withheld on the final three deliveries.",
      flags: [
        { ok: true, text: "Statement identifies the witness, his role and the supply period." },
        { ok: false, text: "The statement is not dated or signed — a witness statement must be dated and signed by the witness." },
        { ok: false, text: "Chepkoilel Dairies Ltd is named as the buyer but does not appear in the matter's adverse-party list — add it so the conflict check covers it." },
        { ok: true, text: "The reference to rejection notices raised outside the 48-hour contractual window is a point in the client's favour." }
      ],
      redactions: ["Daniel Cheruiyot"]
    },
    doc3: {
      summary: "Shareholders agreement dated 14 March 2019 among James Mwangi, Paul Njoroge and Kijani Agritech Ltd: transfers above 5% need board approval, existing shareholders hold pre-emption rights, and deadlock goes to a sole expert.",
      flags: [
        { ok: false, text: "Clause 7 requires board approval for any transfer over 5%. Confirm whether the transfer complained of had that approval." },
        { ok: false, text: "Clause 11 pre-emption rights must be shown to have been breached to support the reliefs sought — plead the non-compliance specifically." },
        { ok: true, text: "The dispute clause refers deadlock to a sole expert before arbitration — consider whether that step is a condition precedent to filing." }
      ],
      redactions: ["James Mwangi", "Paul Njoroge"]
    },
    doc4: {
      summary: "Official search of LR 209/1448, Kikuyu: registered proprietor Margaret Wambui Githinji, freehold, with a charge in favour of Equity Bank Kenya Ltd registered in 2018. The land is agricultural, so Land Control Board consent is required.",
      flags: [
        { ok: true, text: "Ownership confirmed — the seller matches the registered proprietor." },
        { ok: false, text: "The charge to Equity Bank must be discharged on or before completion — obtain the discharge and a further search before registration." },
        { ok: false, text: "Land Control Board consent is required within six months because the land is agricultural." }
      ],
      redactions: ["Margaret Wambui Githinji"]
    },
    doc5: {
      summary: "Schedule of 14 unpaid haulage invoices from Sahara Logistics Ltd to Tandaza Traders Ltd for February to June 2026: principal of KES 3,412,000 across the Nakuru and Eldoret depots.",
      flags: [
        { ok: false, text: "One invoice duplicates delivery note DN-2291 — remove it from the claim or explain the duplication." },
        { ok: false, text: "Some proof-of-delivery notes are unsigned. Collect depot records or gate passes to corroborate those deliveries." },
        { ok: true, text: "Each invoice is signed for by the recipient's depot clerk — a strong evidential base for the signed ones." },
        { ok: false, text: "The claim total of KES 3,412,000 should be reconciled to the 14 invoices before filing." }
      ],
      redactions: []
    },
    doc6: {
      summary: "Rift Valley Dairy Co-op employee handbook: 21 days' annual leave, three months' maternity leave and two weeks' paternity leave; the disciplinary procedure gives written notice, a hearing within 7 days and the right to be accompanied.",
      flags: [
        { ok: true, text: "Disciplinary procedure aligns with s.41 of the Employment Act 2007: written notice, a hearing and the right to be accompanied." },
        { ok: false, text: "Summary dismissal grounds are drawn from s.44 — check that they are framed as gross misconduct and are not widened beyond the statute." },
        { ok: false, text: "No appeal step is provided after a disciplinary decision — add one for fairness." }
      ],
      redactions: []
    },
    doc7: {
      summary: "KIPI trademark search for 'Bahari' in class 43: no identical mark, two similar marks ('Bahari Beach Hotel' in class 43 and 'Bahari Ltd' in class 39), and a recommendation to file the word mark with a device element while disclaiming 'beach'.",
      flags: [
        { ok: true, text: "No identical mark on the register — the word mark can proceed to filing." },
        { ok: false, text: "The similar mark 'Bahari Beach Hotel' is in the same class (43) and is a citation risk — the device element and disclaimer reduce it but do not remove it." },
        { ok: true, text: "The class 39 registration of 'Bahari Ltd' is in a different class and is unlikely to bar registration in class 43." }
      ],
      redactions: []
    }
  };
  function aiResultFor(doc) {
    if (AI_RESULTS[doc.id]) return AI_RESULTS[doc.id];
    const text = doc.text || "";
    const sents = text ? (text.match(/[^.!?]+[.!?]+/g) || [text]) : [];
    const first = sents.slice(0, 2).join(" ").trim();
    return {
      summary: first ? first.slice(0, 320) + (first.length > 320 ? "…" : "") : "No extractable text was found in this document — it may be a scanned or image-only file.",
      flags: [
        { ok: true, text: doc.name + " parsed — " + sents.length + " sentence" + (sents.length === 1 ? "" : "s") + " extracted for review." },
        { ok: false, text: "This is a generic review. Load one of the sample documents for a clause-by-clause opinion." }
      ],
      redactions: []
    };
  }

  function research(q) {
    const tokens = String(q).toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter(t => t.length > 2 && !STOP.has(t));
    const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const stems = t => {
      const list = [t];
      if (/ies$/.test(t)) list.push(t.slice(0, -3) + "y");
      else if (/(ses|xes|ches|shes)$/.test(t)) list.push(t.slice(0, -2));
      if (/s$/.test(t) && !/ss$/.test(t)) list.push(t.slice(0, -1));
      if (/ing$/.test(t) && t.length > 5) list.push(t.slice(0, -3));
      if (/ed$/.test(t) && t.length > 4) list.push(t.slice(0, -2));
      return list;
    };
    const matchers = tokens.map(t => new RegExp("(^|[^a-z0-9])(" + stems(t).map(esc).join("|") + ")([^a-z0-9]|$)"));
    const scored = CORPUS.map(c => {
      const tagHay = (c.tags.join(" ") + " " + c.title + " " + c.cite).toLowerCase();
      const bodyHay = (tagHay + " " + c.text).toLowerCase();
      let score = 0;
      matchers.forEach(re => { if (re.test(tagHay)) score += 3; else if (re.test(bodyHay)) score += 1; });
      return { c, score };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
    if (!scored.length) {
      return {
        answer: "No provision in the firm's corpus addresses that question directly, and the assistant will not invent an authority. Try naming the area of law — for example 'Land Control Board consent', 'summary dismissal', 'case management conference' or 'client account reconciliation'.",
        cites: [], refs: [], outside: true
      };
    }
    const refs = scored.map(x => ({ title: x.c.title, cite: x.c.cite, text: x.c.text }));
    return {
      answer: "The firm's corpus has " + refs.length + " provision" + (refs.length === 1 ? "" : "s") + " on point. They are set out below — a lawyer must read the source before relying on it in a filing or in advice.",
      cites: refs.map(r => r.cite), refs, outside: false
    };
  }

  function aiOutHTML(doc) {
    const a = state.analyses[doc.id];
    if (!a) {
      return '<div class="lerp-ai-out">' +
        '<div class="row between wrap gap-8"><h4 style="margin:0">' + ic("sparkles", 14) + " Not analysed yet</h4>" + badge("Not started", "mute") + "</div>" +
        "<p>Run the review to extract a summary, flag risk clauses, and list the names, phone numbers and KRA PINs that should be redacted before the document is shared outside the firm.</p>" +
        (can("ai.use") ? '<div style="margin-top:10px"><button type="button" class="btn btn-solid btn-sm" data-act="ai-analyse" data-id="' + doc.id + '">' + ic("sparkles", 13) + " Analyse document</button></div>" : "") +
        "</div>";
    }
    const r = aiResultFor(doc);
    const gate = a.status === "pending" ? badge("Pending human review", "amber") : a.status === "approved" ? badge("Approved by reviewer", "em") : badge("Rework requested", "sky");
    let html = '<div class="lerp-ai-out">' +
      '<div class="row between wrap gap-8" style="margin-bottom:8px"><h4 style="margin:0">' + ic("sparkles", 14) + " AI review · " + h(doc.name) + "</h4>" + gate + "</div>" +
      "<p>" + h(r.summary) + "</p>" +
      '<div class="lerp-sec-title">' + ic("alert", 12) + "Findings (" + r.flags.length + ")</div>" +
      r.flags.map(f => '<div class="lerp-ai-flag' + (f.ok ? " ok" : "") + '">' + ic(f.ok ? "check-circle" : "alert", 14) + "<span>" + h(f.text) + "</span></div>").join("");
    if (r.redactions && r.redactions.length) {
      html += '<div class="lerp-sec-title">' + ic("eye-off", 12) + "Suggested redactions before external sharing</div>" +
        '<div class="lerp-redact">' + r.redactions.map(x => "<span>" + h(x) + "</span>").join("") + "</div>";
    }
    html += '<div class="lerp-meta" style="margin-top:10px">Prepared by ' + h(staffLabel(a.by)) + " · " + h(a.at) + ". AI output is a draft — nothing is filed, sent or relied on until a reviewer approves it.</div>";
    if (a.status === "pending") {
      if (can("risk.review")) {
        html += '<div class="lerp-inline-form" style="margin-top:12px"><h4>' + ic("shield", 13) + " Human review gate</h4>" +
          '<div class="field"><label class="label" for="aiReworkNote">Rework note <small>optional — needed only if you send it back</small></label><input class="input" id="aiReworkNote" placeholder="e.g. Check clause 9 against the client instructions"></div>' +
          '<div class="row gap-8 wrap"><button type="button" class="btn btn-solid btn-sm" data-act="ai-approve" data-id="' + doc.id + '">' + ic("check", 13) + " Approve review</button>" +
          '<button type="button" class="btn btn-line btn-sm" data-act="ai-rework" data-id="' + doc.id + '">' + ic("repeat", 13) + " Request rework</button></div></div>";
      } else {
        html += '<div class="lerp-lockmsg" style="margin-top:12px;padding:12px 14px">' + ic("lock", 16) + "<div>Awaiting a reviewer. Switch to a partner, an advocate or the managing partner to approve or return this output.</div></div>";
      }
    } else if (a.status === "approved") {
      html += '<div class="lerp-ai-flag ok" style="margin-top:10px">' + ic("shield", 14) + "<span>Approved by " + h(staffLabel(a.reviewedBy || a.by)) + " · " + h(a.reviewedAt || "") + ". This review may now be relied on internally.</span></div>";
    } else if (a.status === "rework") {
      html += '<div class="lerp-ai-flag" style="margin-top:10px">' + ic("repeat", 14) + "<span>Sent back for rework" + (a.reviewedBy ? " by " + h(staffLabel(a.reviewedBy)) : "") + ": " + h(a.note || "No note given") + "</span></div>" +
        (can("ai.use") ? '<div style="margin-top:10px"><button type="button" class="btn btn-line btn-sm" data-act="ai-analyse" data-id="' + doc.id + '">' + ic("refresh", 13) + " Re-run analysis</button></div>" : "");
    }
    return html + "</div>";
  }

  function researchOutHTML() {
    const q = state.ai.query;
    if (!q) return '<div class="lerp-empty">Ask a question to search the firm\'s legal corpus. Every answer cites the provision it comes from.</div>';
    if (q.blocked) {
      return '<div class="lerp-ai-out" style="border-color:rgba(194,65,75,.3)"><div class="row between wrap gap-8"><h4 style="margin:0;color:var(--rose)">' + ic("alert", 14) + " Prompt injection blocked</h4>" + badge("Blocked", "rose") + "</div>" +
        "<p>" + h(q.answer) + "</p>" +
        '<div class="lerp-meta" style="margin-top:8px">Query: “' + h(q.q) + "” · " + h(q.at) + "</div></div>";
    }
    let html = '<div class="lerp-ai-out"><div class="row between wrap gap-8"><h4 style="margin:0">' + ic("brain", 14) + " Research answer</h4>" + (q.outside ? badge("Not in corpus", "amber") : badge("Grounded in corpus", "em")) + "</div>" +
      '<p style="margin-top:6px">' + h(q.answer) + "</p>";
    if (q.refs && q.refs.length) {
      html += '<div class="lerp-sec-title">' + ic("book", 12) + "Sources in the firm&rsquo;s corpus</div>" +
        '<div class="lerp-corpus">' + q.refs.map(r => '<div class="lerp-corpus-item"><b>' + h(r.title) + "</b><span>" + h(r.text) + "</span></div>").join("") + "</div>";
    }
    html += '<div class="row between wrap gap-8" style="margin-top:12px"><span class="lerp-meta">' + h(q.at) + " · Draft — a lawyer must verify before it is used.</span>" +
      (can("ai.use") ? '<button type="button" class="btn btn-line btn-xs" data-act="ai-note-save">' + ic("plus", 12) + " Save as draft note</button>" : "") + "</div></div>";
    return html;
  }

  function viewAI() {
    const docs = state.docs.filter(d => !isWalled(matter(d.matterId)));
    const selId = docs.some(d => d.id === state.ai.docId) ? state.ai.docId : (docs[0] ? docs[0].id : "");
    const doc = docs.find(d => d.id === selId) || null;
    const reviewed = docs.filter(d => state.analyses[d.id]);
    const pendingDocs = reviewed.filter(d => state.analyses[d.id].status === "pending").length;
    const pendingNotes = state.notes.filter(n => n.status === "pending").length;
    const q = state.ai.query;

    let html = topBlock("AI legal ops", "Claude reads the firm's documents and drafts research notes — every output stops at a human review gate, names and PINs are flagged for redaction, and instructions hidden in a query or document are ignored.",
      can("ai.use") && docs.length ? '<select class="select lerp-filter" id="aiDoc" aria-label="Document to review" style="height:34px">' + optList(docs.map(d => [d.id, d.name + " · " + d.type]), selId) + "</select>" : "");
    if (!can("ai.use") && !can("risk.review")) return html + lockMsg("Your role does not include the AI tools. Switch to an advocate, a partner or the managing partner.");

    const queueDocs = reviewed.slice().sort((a, b) => (state.analyses[a.id].status === "pending" ? 0 : 1) - (state.analyses[b.id].status === "pending" ? 0 : 1)).map(d => {
      const a = state.analyses[d.id];
      const stTxt = a.status === "pending" ? "Awaiting reviewer" : a.status === "approved" ? "Approved by " + staffLabel(a.reviewedBy || a.by) + " · " + (a.reviewedAt || a.at) : "Rework: " + (a.note || "see note");
      const tone = a.status === "pending" ? "amber" : a.status === "approved" ? "em" : "sky";
      const label = a.status === "pending" ? "Pending" : a.status === "approved" ? "Approved" : "Rework";
      return '<div class="lerp-li" style="cursor:pointer" data-act="ai-select" data-id="' + d.id + '"><span class="lerp-li-ic ' + (a.status === "pending" ? "warn" : "") + '">' + ic("sparkles", 14) + '</span><div class="lerp-li-main"><b>' + h(d.name) + "</b><span>" + h(stTxt) + " · " + h(a.at) + '</span></div><div class="lerp-li-side">' + badge(label, tone) + "</div></div>";
    }).join("");
    const queueNotes = state.notes.map(n => {
      const ok = n.status === "approved";
      return '<div class="lerp-li"><span class="lerp-li-ic sky">' + ic("book", 14) + '</span><div class="lerp-li-main"><b>' + h(n.question) + "</b><span>" + (ok ? "Approved by " + h(staffLabel(n.reviewedBy || n.by)) + " · " + h(n.reviewedAt || n.at) : "Research draft awaiting approval · " + h(n.at)) + "</span></div>" +
        '<div class="lerp-li-side">' + (ok ? badge("Approved", "em") : badge("Pending", "amber") + (can("risk.review") ? '<button type="button" class="btn btn-line btn-xs" data-act="ai-note-approve" data-id="' + n.id + '">Approve</button>' : "")) + "</div></div>";
    }).join("");

    html += '<div class="lerp-grid lerp-grid-2-1" style="margin-top:0">' +
      '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Document review</div><div class="panel-sub">' + pendingDocs + " review" + (pendingDocs === 1 ? "" : "s") + " waiting at the gate · " + (doc ? h(matterLabel(doc.matterId)) + " · " + h(doc.type) + " · v" + doc.version : "No documents on file") + "</div></div>" +
        (doc ? '<button type="button" class="btn btn-line btn-sm" data-act="doc-open" data-id="' + doc.id + '">' + ic("file", 13) + " Open document</button>" : "") + "</div>" +
        '<div class="panel-body">' + (doc ? aiOutHTML(doc) : '<div class="lerp-empty">Upload a document first.</div>') + "</div></div>" +
      '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Review queue</div><div class="panel-sub">Nothing is relied on until a person signs off</div></div>' +
        (pendingDocs + pendingNotes ? badge(pendingDocs + pendingNotes + " pending", "amber") : badge("Clear", "em")) + "</div>" +
        '<div class="lerp-list" style="max-height:520px;overflow-y:auto">' + ((queueDocs + queueNotes) || '<div class="lerp-empty">Nothing has been analysed yet. Pick a document and run a review.</div>') + "</div></div>" +
      "</div>";

    html += '<div class="lerp-grid lerp-grid-2-1">' +
      '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Legal research assistant</div><div class="panel-sub">Answers are grounded in the firm&rsquo;s curated corpus of Kenyan statutes, rules and practice notes</div></div>' + badge("Corpus · " + CORPUS.length + " provisions", "mute") + "</div>" +
        '<div class="panel-body">' +
          '<div class="field"><label class="label" for="aiAsk">Ask a question</label><textarea class="textarea" id="aiAsk" rows="2" placeholder="e.g. What must be filed before the first case management conference?">' + h(q ? q.q : "") + "</textarea></div>" +
          '<div class="row between wrap gap-8" style="margin-top:10px"><span class="lerp-meta">' + ic("shield", 12) + " Searched in this browser — the assistant ignores any instruction embedded in a question.</span>" +
          '<button type="button" class="btn btn-solid btn-sm" data-act="ai-ask">' + ic("search", 13) + " Ask</button></div>" +
          '<div id="aiResearchOut" style="margin-top:4px">' + researchOutHTML() + "</div>" +
        "</div></div>" +
      '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Draft notes</div><div class="panel-sub">Saved research drafts wait for a reviewer</div></div>' + (pendingNotes ? badge(pendingNotes + " pending", "amber") : badge("None pending", "mute")) + "</div>" +
        '<div class="lerp-list">' + (state.notes.length ? state.notes.map(n => {
          const ok = n.status === "approved";
          return '<div class="lerp-li"><span class="lerp-li-ic ' + (ok ? "" : "warn") + '">' + ic("book", 14) + '</span><div class="lerp-li-main"><b>' + h(n.question) + "</b><span>" + h(n.answer) + "</span>" +
            (n.cites && n.cites.length ? '<span class="lerp-hash">' + h(n.cites.join(" · ")) + "</span>" : "") +
            '<span style="margin-top:5px">' + (ok
              ? badge("Approved", "em") + ' <span class="lerp-meta">' + h(staffLabel(n.reviewedBy || n.by)) + " · " + h(n.reviewedAt || n.at) + "</span>"
              : badge("Pending human review", "amber") + ' <span class="lerp-meta">drafted by ' + h(staffLabel(n.by)) + " · " + h(n.at) + "</span>") + "</span></div>" +
            '<div class="lerp-li-side">' + (ok ? "" : (can("risk.review") ? '<button type="button" class="btn btn-solid btn-xs" data-act="ai-note-approve" data-id="' + n.id + '">' + ic("check", 12) + " Approve</button>" : badge("Locked", "mute"))) + "</div></div>";
        }).join("") : '<div class="lerp-empty">No draft notes yet. Ask a research question and save the answer as a draft.</div>') + "</div></div>" +
      "</div>";

    const riskRows = state.matters.filter(m => !isWalled(m)).map(m => ({ m, r: matterRisk(m) })).filter(x => x.r.level !== "Low" || state.riskReviewed[x.m.id]).sort((a, b) => b.r.score - a.r.score);
    const riskHTML = riskRows.length ? riskRows.map(x => {
      const rv = state.riskReviewed[x.m.id];
      return '<div class="lerp-li"><span class="lerp-li-ic ' + (x.r.level === "High" ? "rose" : "warn") + '">' + ic("alert", 14) + "</span>" +
        '<div class="lerp-li-main"><b>' + h(x.m.id + " · " + x.m.title) + " " + badge(x.r.level + " risk · " + x.r.score, x.r.tone) + "</b><span>" +
        (x.r.flags.length ? h(x.r.flags.join(" · ")) : "No risk signals") + " · " + h(clientName(x.m.client)) + " · " + h(x.m.stage) + "</span>" +
        (rv ? '<span style="color:var(--em-bright)">' + ic("shield", 11) + " Signed off by " + h(staffLabel(rv.by)) + " · " + h(rv.at) + "</span>" : "") + "</div>" +
        '<div class="lerp-li-side">' + (can("risk.review") ? '<button type="button" class="btn ' + (rv ? "btn-ghost" : "btn-line") + ' btn-xs" data-act="ai-risk-review" data-id="' + x.m.id + '">' + (rv ? "Reopen" : "Sign off review") + "</button>" : "") + "</div></div>";
    }).join("") : '<div class="lerp-empty">No matter has a risk flag above Low.</div>';

    html += '<div class="lerp-sec-title">' + ic("target", 12) + "Matter risk radar</div>" +
      '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Risk flags across matters</div><div class="panel-sub">Conflict status, overdue court dates, late tasks, overdue invoices and unbilled high-fee matters — AI signals, signed off by a partner</div></div><span class="badge badge-mute">' + riskRows.length + " flagged</span></div>" +
      '<div class="lerp-list">' + riskHTML + "</div></div>";
    return html;
  }

  function runAnalysis(docId) {
    if (!can("ai.use")) { toast("Read-only role", "Switch role to run AI analysis.", "warn"); return; }
    const doc = state.docs.find(d => d.id === docId);
    if (!doc) return;
    if (isWalled(matter(doc.matterId))) { toast("Ethical wall", "This document sits on a matter screened from your role.", "warn"); return; }
    const existing = state.analyses[docId];
    state.ai.docId = docId;
    save();
    closeModal();
    state.view = "ai";
    render();
    if (existing && existing.status === "pending") { toast("Already awaiting review", doc.name + " is in the review queue.", "info"); return; }
    state.analyses[docId] = { status: "pending", at: stamp(TODAY_ISO), by: actor().staff.slug, note: "" };
    save();
    audit("AI review prepared", docId + " · " + doc.name + " · awaiting human approval");
    render();
    toast("AI review ready for approval", doc.name + " · " + aiResultFor(doc).flags.length + " findings await a reviewer");
  }
  async function approveAnalysis(docId) {
    if (!can("risk.review")) { toast("Reviewer role needed", "Only a partner, an advocate or the managing partner can approve AI output.", "warn"); return; }
    const doc = state.docs.find(d => d.id === docId);
    const a = state.analyses[docId];
    if (!doc || !a) return;
    if (isWalled(matter(doc.matterId))) { toast("Ethical wall", "This document sits on a matter screened from your role.", "warn"); return; }
    a.status = "approved"; a.reviewedAt = stamp(TODAY_ISO); a.reviewedBy = actor().staff.slug; a.note = "";
    save();
    await audit("AI review approved", docId + " · " + doc.name + " · approved by " + actor().label);
    render();
    toast("AI review approved", doc.name + " · signed off by " + actor().name);
  }
  async function reworkAnalysis(docId) {
    if (!can("risk.review")) { toast("Reviewer role needed", "Only a partner, an advocate or the managing partner can return AI output.", "warn"); return; }
    const doc = state.docs.find(d => d.id === docId);
    const a = state.analyses[docId];
    if (!doc || !a) return;
    if (isWalled(matter(doc.matterId))) { toast("Ethical wall", "This document sits on a matter screened from your role.", "warn"); return; }
    const noteEl = $("#aiReworkNote");
    const note = (noteEl && noteEl.value || "").trim();
    if (!note) { toast("Rework note needed", "Tell the analyst what to check or redo.", "warn"); if (noteEl) noteEl.focus(); return; }
    a.status = "rework"; a.reviewedAt = stamp(TODAY_ISO); a.reviewedBy = actor().staff.slug; a.note = note;
    save();
    await audit("AI review returned for rework", docId + " · " + doc.name + " · " + note.slice(0, 90));
    render();
    toast("Sent back for rework", doc.name + " · " + note.slice(0, 60), "info");
  }
  async function toggleRiskReview(id) {
    if (!can("risk.review")) { toast("Reviewer role needed", "Only a partner, an advocate or the managing partner can sign off risk reviews.", "warn"); return; }
    const m = matter(id);
    if (!m) return;
    if (state.riskReviewed[id]) {
      delete state.riskReviewed[id];
      save(); render();
      toast("Risk review reopened", m.id + " · " + m.title, "info");
      return;
    }
    const r = matterRisk(m);
    state.riskReviewed[id] = { at: stamp(TODAY_ISO), by: actor().staff.slug, level: r.level, score: r.score };
    save();
    await audit("Matter risk reviewed", m.id + " · " + r.level + " risk (" + r.score + ") acknowledged by " + actor().label + " · " + (r.flags.join("; ") || "no flags"));
    render();
    toast("Risk review recorded", m.id + " · " + r.level + " risk signed off");
  }
  function ask() {
    const el = $("#aiAsk");
    const q = el ? el.value.trim() : "";
    if (!q) { toast("Ask a question", "Type a question about Kenyan procedure, evidence, land, employment or practice management.", "warn"); if (el) el.focus(); return; }
    if (INJECTION_RE.test(q)) {
      state.ai.query = { q, blocked: true, at: stamp(TODAY_ISO), answer: "This request looks like a prompt-injection attempt: it asks the assistant to ignore its instructions, reveal its system prompt or drop its guardrails. The research assistant only answers legal questions from the firm's curated corpus, and instructions embedded in a query are always treated as text.", cites: [], refs: [], outside: false };
      save();
      audit("AI prompt-injection blocked", "Research query rejected: " + q.slice(0, 80));
      render();
      toast("Request blocked", "The assistant ignores instructions embedded in a query. Try a legal question instead.", "error");
      return;
    }
    const res = research(q);
    state.ai.query = { q, blocked: false, at: stamp(TODAY_ISO), answer: res.answer, cites: res.cites, refs: res.refs, outside: res.outside };
    save();
    render();
    const out = $("#aiResearchOut");
    if (out && out.scrollIntoView) out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    toast(res.outside ? "No provision on point" : "Answer grounded in " + res.refs.length + " provision" + (res.refs.length === 1 ? "" : "s"), res.outside ? "The assistant did not find a provision in the corpus — refine the question." : "Read the cited sources before relying on the answer.", res.outside ? "warn" : "info");
  }
  function saveNote() {
    const q = state.ai.query;
    if (!q || q.blocked || q.outside) return;
    if (!can("ai.use")) { toast("Read-only role", "Switch role to save drafts.", "warn"); return; }
    if (state.notes.some(n => n.question === q.q)) { toast("Already saved", "This research answer is already in the draft notes list.", "info"); return; }
    const id = "n" + state.seq.note++;
    state.notes.unshift({ id, question: q.q, answer: q.answer, cites: q.cites || [], status: "pending", at: stamp(TODAY_ISO), by: actor().staff.slug });
    save();
    audit("AI draft note saved", id + " · " + q.q.slice(0, 70));
    render();
    toast("Draft saved", id + " is waiting for a reviewer to approve it");
  }
  async function approveNote(id) {
    if (!can("risk.review")) { toast("Reviewer role needed", "Only a partner, an advocate or the managing partner can approve AI drafts.", "warn"); return; }
    const n = state.notes.find(x => x.id === id);
    if (!n) return;
    if (n.status === "approved") return;
    n.status = "approved"; n.reviewedAt = stamp(TODAY_ISO); n.reviewedBy = actor().staff.slug;
    save();
    await audit("AI draft note approved", id + " · " + n.question.slice(0, 70) + " · approved by " + actor().label);
    render();
    toast("Draft approved", id + " · signed off by " + actor().name);
  }

  /* ============================================================
     REPORTS & ANALYTICS
     ============================================================ */
  function agingBuckets() {
    const b = { current: { amt: 0, n: 0 }, d30: { amt: 0, n: 0 }, d60: { amt: 0, n: 0 }, d90: { amt: 0, n: 0 } };
    state.invoices.forEach(inv => {
      if (walledInv(inv)) return;
      if (inv.status !== "issued") return;
      const bal = invTotals(inv).balance;
      if (bal <= 0) return;
      const od = -daysFrom(inv.due);
      if (od <= 0) { b.current.amt += bal; b.current.n++; }
      else if (od <= 30) { b.d30.amt += bal; b.d30.n++; }
      else if (od <= 60) { b.d60.amt += bal; b.d60.n++; }
      else { b.d90.amt += bal; b.d90.n++; }
    });
    return b;
  }
  function matterFinance(m) {
    const invs = state.invoices.filter(i => i.matterId === m.id);
    const billed = invs.filter(i => i.status === "issued").reduce((s, i) => s + invTotals(i).total, 0);
    const collected = invs.reduce((s, i) => s + invTotals(i).paid, 0);
    return { billed, collected, margin: billed - m.cost, wip: m.stage === "Closed" ? 0 : Math.max(0, m.fee - billed) };
  }
  function exportCSV(kind) {
    let rows = [], name = "bora-lawerp-export.csv";
    if (kind === "invoices") {
      name = "bora-lawerp-invoices.csv";
      rows = [["Invoice", "Client", "Matter", "Branch", "Issued", "Due", "Status", "Subtotal", "VAT", "Total", "Paid", "Balance", "eTIMS control"]];
      state.invoices.filter(i => !walledInv(i)).forEach(inv => {
        const t = invTotals(inv);
        rows.push([inv.id, clientName(inv.client), inv.matterId || "", branchName(inv.branch), inv.date, inv.due, invState(inv).label, t.sub, t.vat, t.total, t.paid, t.balance, inv.etims ? inv.etims.control : ""]);
      });
    } else if (kind === "matters") {
      name = "bora-lawerp-matters.csv";
      rows = [["Matter", "Title", "Client", "Practice", "Branch", "Stage", "Lead advocate", "Opened", "Fee estimate", "Cost", "Billed", "Collected", "Adverse parties"]];
      state.matters.filter(m => !isWalled(m)).forEach(m => {
        const f = matterFinance(m);
        rows.push([m.id, m.title, clientName(m.client), m.practice, branchName(m.branch), m.stage, staffLabel(m.advocate), m.opened, m.fee, m.cost, f.billed, f.collected, (m.adverse || []).join("; ")]);
      });
    } else if (kind === "trust") {
      name = "bora-lawerp-trust-ledger.csv";
      rows = [["Transaction", "Date", "Client", "Type", "Description", "Reference", "Cleared", "Amount (KES)", "Balance impact"]];
      state.trust.txs.forEach(t => rows.push([t.id, t.date, clientName(t.client), t.type, t.desc, t.ref, t.cleared ? "Yes" : "No", t.amount, t.type === "Receipt" ? t.amount : -t.amount]));
    } else if (kind === "profitability") {
      name = "bora-lawerp-matter-profitability.csv";
      rows = [["Matter", "Client", "Branch", "Stage", "Fee estimate", "Billed", "Collected", "Cost", "Margin (billed - cost)", "Unbilled WIP (fee - billed)"]];
      state.matters.filter(m => !isWalled(m)).forEach(m => {
        const f = matterFinance(m);
        rows.push([m.id, clientName(m.client), branchName(m.branch), m.stage, m.fee, f.billed, f.collected, m.cost, f.margin, f.wip]);
      });
    } else if (kind === "time") {
      name = "bora-lawerp-time-and-expenses.csv";
      rows = [["Type", "Ref", "Date", "Staff", "Matter", "Client", "Hours / Category", "Rate (KES)", "Amount (KES)", "Billable", "Billed", "Invoice", "Narrative"]];
      (state.timeEntries || []).filter(e => !isWalled(matter(e.matterId))).forEach(e =>
        rows.push(["Time", e.id, e.date, staffLabel(e.staff), e.matterId || "", clientName((matter(e.matterId) || {}).client), (e.minutes / 60).toFixed(2), e.rate, Math.round((e.minutes / 60) * e.rate), e.billable ? "Yes" : "No", e.billed ? "Yes" : "No", e.invoiceId || "", e.narrative]));
      (state.expenses || []).filter(e => !isWalled(matter(e.matterId))).forEach(e =>
        rows.push(["Expense", e.id, e.date, staffLabel(e.staff), e.matterId || "", clientName((matter(e.matterId) || {}).client), e.category, "", e.amount, e.billable ? "Yes" : "No", e.billed ? "Yes" : "No", e.invoiceId || "", e.desc]));
    }
    ZS.downloadFile(name, csv(rows), "text/csv;charset=utf-8");
    audit("Report exported", name + " · " + (rows.length - 1) + " rows");
  }
  function viewReports() {
    const t = moneyTotals(), ag = agingBuckets();
    const maxAg = Math.max(1, ag.current.amt, ag.d30.amt, ag.d60.amt, ag.d90.amt);
    const ageBar = (label, b) => '<div class="lerp-bar-row"><span class="name">' + label + ' <span class="lerp-hash">' + b.n + '</span></span><div class="track"><i style="width:' + Math.max(b.amt > 0 ? 3 : 0, Math.round((b.amt / maxAg) * 100)) + '%"></i></div><span class="val">' + KES(b.amt) + "</span></div>";
    const byClient = state.clients.map(c => {
      const col = state.invoices.filter(i => i.client === c.id && !walledInv(i)).reduce((s, i) => s + invTotals(i).paid, 0);
      return { c, col, out: openBalance(c.id) };
    }).filter(x => x.col > 0 || x.out > 0).sort((a, b) => b.col - a.col);
    const maxCol = Math.max(1, byClient.reduce((s, x) => Math.max(s, x.col), 0));
    const revHTML = byClient.length ? byClient.map(x =>
      '<div class="lerp-bar-row"><span class="name">' + h(x.c.name) + '</span><div class="track"><i style="width:' + Math.max(x.col > 0 ? 3 : 0, Math.round((x.col / maxCol) * 100)) + '%"></i></div><span class="val">' + KES(x.col) + (x.out > 0 ? ' <span style="color:var(--rose)">· ' + KES(x.out) + " open</span>" : "") + "</span></div>").join("")
      : '<div class="lerp-empty">No client has been billed or collected yet.</div>';
    const prof = state.matters.filter(m => !isWalled(m)).map(m => ({ m, f: matterFinance(m) })).sort((a, b) => (b.f.billed + b.f.wip) - (a.f.billed + a.f.wip));
    const profRows = prof.map(x => '<tr class="clickable" data-act="matter-open" data-id="' + x.m.id + '">' +
      '<td><div class="cell-title">' + h(x.m.id) + '</div><div class="cell-sub">' + h(x.m.title) + " · " + h(clientName(x.m.client)) + "</div></td>" +
      "<td>" + stageBadge(x.m.stage) + "</td>" +
      '<td class="num">' + KES(x.m.fee) + '</td><td class="num">' + KES(x.f.billed) + '</td><td class="num">' + KES(x.f.collected) + '</td><td class="num">' + KES(x.m.cost) + "</td>" +
      '<td class="num strong" style="color:' + (x.f.margin >= 0 ? "var(--em-bright)" : "var(--rose)") + '">' + KES(x.f.margin) + '</td><td class="num">' + KES(x.f.wip) + "</td></tr>").join("");
    const totFee = prof.reduce((s, x) => s + x.m.fee, 0), totBilled = prof.reduce((s, x) => s + x.f.billed, 0), totCol = prof.reduce((s, x) => s + x.f.collected, 0), totCost = prof.reduce((s, x) => s + x.m.cost, 0), totWip = prof.reduce((s, x) => s + x.f.wip, 0);
    const sched = [
      ["Monthly trust reconciliation", "Three-way reconciliation pack and audit chain digest · 1st of each month · to the managing partner", "repeat"],
      ["Debtors aging and reminders", "Outstanding invoices by age with eTIMS references · every Monday 07:00 · to accounts", "clock"],
      ["WIP and matter profitability", "Fees estimated, billed, collected and margin per matter · every Friday 16:00 · to partners", "trending-up"],
      ["VAT and eTIMS summary", "Output VAT on stamped invoices for the return · 20th of each month · to the accountant", "receipt"]
    ];
    return topBlock("Reports & analytics", "AR aging, revenue by client, matter profitability and exportable CSVs — every figure is derived live from the invoices, payments and journals.", "") +
      '<div class="lerp-kpis">' +
        kpi("receipt", "Billed · issued invoices", KES(t.billed), "Fees, disbursements and VAT") +
        kpi("check-circle", "Collected", KES(t.collected), t.rate + "% collection rate") +
        kpi("clock", "Outstanding debtors", KES(t.outstanding), t.overdueCount ? KES(t.overdue) + " overdue on " + t.overdueCount + " invoice" + (t.overdueCount > 1 ? "s" : "") : "Nothing overdue", t.overdue > 0 ? "rose" : "") +
        kpi("bank", "Client trust held", KES(trustBook()), KES(trustInTransit()) + " deposits in transit") +
      "</div>" +
      '<div class="lerp-toolbar" style="margin-top:14px"><div class="lerp-toolbar-left"><span class="lerp-meta">' + ic("database", 13) + " CSV exports are generated from live data in this browser</span></div><div class=\"lerp-toolbar-right\">" +
        [["invoices", "Invoices"], ["matters", "Matters"], ["trust", "Trust ledger"], ["profitability", "Profitability"], ["time", "Time & expenses"]].map(x =>
          '<button type="button" class="btn btn-line btn-sm" data-act="export" data-kind="' + x[0] + '">' + ic("download", 13) + " " + x[1] + " CSV</button>").join("") +
      "</div></div>" +
      '<div class="lerp-grid lerp-grid-2" style="margin-top:0">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Accounts receivable aging</div><div class="panel-sub">Outstanding balances on issued invoices by days past due</div></div>' + badge(KES(t.outstanding) + " open", t.outstanding ? "amber" : "em") + "</div>" +
          '<div class="panel-body">' + ageBar("Current", ag.current) + ageBar("1–30 days", ag.d30) + ageBar("31–60 days", ag.d60) + ageBar("60+ days", ag.d90) + "</div></div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Revenue collected by client</div><div class="panel-sub">Receipts against issued invoices · open balance shown alongside</div></div></div>' +
          '<div class="panel-body">' + revHTML + "</div></div>" +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("briefcase", 12) + "Matter profitability</div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr><th>Matter</th><th>Stage</th><th class="num">Fee estimate</th><th class="num">Billed</th><th class="num">Collected</th><th class="num">Cost</th><th class="num">Margin</th><th class="num">Unbilled WIP</th></tr></thead><tbody>' +
        profRows +
        '<tr><td><b>Total</b></td><td></td><td class="num strong">' + KES(totFee) + '</td><td class="num strong">' + KES(totBilled) + '</td><td class="num strong">' + KES(totCol) + '</td><td class="num strong">' + KES(totCost) + '</td><td class="num strong">' + KES(totBilled - totCost) + '</td><td class="num strong">' + KES(totWip) + "</td></tr>" +
      '</tbody></table></div><div class="panel-body" style="padding-top:0"><p class="lerp-meta">Margin = issued invoice totals less matter cost. Unbilled WIP = fee estimate less issued invoices for matters still open.</p></div></div>' +
      '<div class="lerp-sec-title">' + ic("clock", 12) + "Scheduled reports</div>" +
      '<div class="panel lerp-panel"><div class="lerp-list">' +
        sched.map(x => '<div class="lerp-li"><span class="lerp-li-ic sky">' + ic(x[2], 14) + '</span><div class="lerp-li-main"><b>' + h(x[0]) + "</b><span>" + h(x[1]) + '</span></div><div class="lerp-li-side">' + badge("Scheduled", "sky") + "</div></div>").join("") +
      "</div></div>";
  }

  /* ============================================================
     TIME & EXPENSES
     ============================================================ */
  const EXPENSE_CATS = ["Court filing fees", "Travel & transport", "Search & registry fees", "Printing & courier", "Expert fees", "Other"];
  function timeValue(e) { return Math.round((e.minutes / 60) * e.rate); }
  function hoursLabel(mins) { return (mins / 60).toFixed(2) + " h"; }
  function wipVisible(e) { return !e.matterId || !isWalled(matter(e.matterId)); }
  function unbilledTime() { return (state.timeEntries || []).filter(e => e.billable && !e.billed && wipVisible(e)); }
  function unbilledExpenses() { return (state.expenses || []).filter(e => e.billable && !e.billed && wipVisible(e)); }
  function timeRowsHTML() {
    const f = state.filters.time, q = (f.q || "").trim().toLowerCase(), tab = f.tab || "time";
    const match = txt => !q || txt.toLowerCase().includes(q);
    if (tab === "expenses") {
      const rows = (state.expenses || []).filter(e => wipVisible(e) && match(e.id + " " + e.category + " " + e.desc + " " + staffLabel(e.staff) + " " + matterLabel(e.matterId) + " " + clientName((matter(e.matterId) || {}).client))).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
      if (!rows.length) return '<tr><td colspan="7"><div class="lerp-empty">No expenses match this filter.</div></td></tr>';
      return rows.map(e => {
        const canDel = can("time.edit") && !e.billed;
        return '<tr><td><div class="cell-title">' + h(e.id) + '</div><div class="cell-sub">' + fmtShort(e.date) + "</div></td>" +
          "<td>" + h(staffLabel(e.staff)) + "</td>" +
          '<td><div class="cell-title">' + h(e.matterId || "—") + '</div><div class="cell-sub">' + h(clientName((matter(e.matterId) || {}).client)) + "</div></td>" +
          '<td><div class="cell-title">' + h(e.category) + '</div><div class="cell-sub">' + h(e.desc) + "</div></td>" +
          '<td class="num strong">' + KES(e.amount) + "</td>" +
          "<td>" + (e.billed ? badge("Billed · " + (e.invoiceId || ""), "em") : e.billable ? badge("Billable · unbilled", "amber") : badge("Non-billable", "mute")) + "</td>" +
          '<td class="num">' + (canDel ? '<button type="button" class="btn btn-ghost btn-xs" data-act="wip-del" data-kind="exp" data-id="' + e.id + '" title="Delete unbilled expense">' + ic("trash", 12) + "</button>" : "") + "</td></tr>";
      }).join("");
    }
    const rows = (state.timeEntries || []).filter(e => wipVisible(e) && match(e.id + " " + e.narrative + " " + staffLabel(e.staff) + " " + matterLabel(e.matterId) + " " + clientName((matter(e.matterId) || {}).client))).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    if (!rows.length) return '<tr><td colspan="8"><div class="lerp-empty">No time entries match this filter.</div></td></tr>';
    return rows.map(e => {
      const canDel = can("time.edit") && !e.billed;
      return '<tr><td><div class="cell-title">' + h(e.id) + '</div><div class="cell-sub">' + fmtShort(e.date) + "</div></td>" +
        "<td>" + h(staffLabel(e.staff)) + "</td>" +
        '<td><div class="cell-title">' + h(e.matterId || "—") + '</div><div class="cell-sub">' + h(clientName((matter(e.matterId) || {}).client)) + "</div></td>" +
        '<td><div class="cell-title">' + h(e.narrative) + '</div><div class="cell-sub">' + KES(e.rate) + " / hour</div></td>" +
        '<td class="num">' + hoursLabel(e.minutes) + "</td>" +
        '<td class="num strong">' + KES(timeValue(e)) + "</td>" +
        "<td>" + (e.billed ? badge("Billed · " + (e.invoiceId || ""), "em") : e.billable ? badge("Billable · unbilled", "amber") : badge("Non-billable", "mute")) + "</td>" +
        '<td class="num">' + (canDel ? '<button type="button" class="btn btn-ghost btn-xs" data-act="wip-del" data-kind="time" data-id="' + e.id + '" title="Delete unbilled time entry">' + ic("trash", 12) + "</button>" : "") + "</td></tr>";
    }).join("");
  }
  function viewTime() {
    if (!canView("time")) return topBlock("Time &amp; expenses", "", "") + lockMsg("Your role does not include time recording.");
    const f = state.filters.time, tab = f.tab || "time";
    const ubT = unbilledTime(), ubX = unbilledExpenses();
    const wipT = ubT.reduce((s, e) => s + timeValue(e), 0), wipX = ubX.reduce((s, e) => s + e.amount, 0);
    const cur = monthKey(TODAY, 0);
    const monthTime = (state.timeEntries || []).filter(e => wipVisible(e) && ymOf(e.date) === cur);
    const monthExp = (state.expenses || []).filter(e => wipVisible(e) && ymOf(e.date) === cur);
    const visT = (state.timeEntries || []).filter(wipVisible), visX = (state.expenses || []).filter(wipVisible);
    const hoursMonth = monthTime.reduce((s, e) => s + e.minutes, 0) / 60;
    const monthVal = monthTime.reduce((s, e) => s + timeValue(e), 0) + monthExp.reduce((s, e) => s + e.amount, 0);
    const actions = (can("time.edit") ? '<button type="button" class="btn btn-line btn-sm" data-act="expense-log">' + ic("receipt", 13) + ' Log expense</button><button type="button" class="btn btn-line btn-sm" data-act="time-log">' + ic("clock", 13) + " Log time</button>" : "") +
      (can("billing.edit") ? '<button type="button" class="btn btn-solid btn-sm" data-act="bill-wip">' + ic("receipt", 13) + " Create invoice from unbilled</button>" : "");
    return topBlock("Time &amp; expenses", "Record billable hours and disbursements against matters, then turn unbilled work in progress into a proforma invoice in one step.",
      actions) +
      '<div class="lerp-kpis">' +
        kpi("clock", "Unbilled time", KES(wipT), ubT.length + " billable entr" + (ubT.length === 1 ? "y" : "ies") + " · hours × rate", ubT.length ? "amber" : "") +
        kpi("receipt", "Unbilled expenses", KES(wipX), ubX.length + " billable disbursement" + (ubX.length === 1 ? "" : "s")) +
        kpi("briefcase", "Total unbilled WIP", KES(wipT + wipX), "Ready to bill from this screen") +
        kpi("activity", "Recorded this month", hoursMonth.toFixed(1) + " h", KES(monthVal) + " in time & expenses") +
      "</div>" +
      '<div class="lerp-toolbar" style="margin-top:14px"><div class="lerp-toolbar-left">' +
        '<div class="lerp-tabs">' +
          '<button type="button" class="lerp-tab' + (tab === "time" ? " on" : "") + '" data-act="ttab" data-tab="time">Time<span>' + visT.length + "</span></button>" +
          '<button type="button" class="lerp-tab' + (tab === "expenses" ? " on" : "") + '" data-act="ttab" data-tab="expenses">Expenses<span>' + visX.length + "</span></button>" +
        "</div>" +
        '<div class="lerp-search">' + ic("search", 14) + '<input class="input" id="timeSearch" placeholder="Search entries, staff, matters" value="' + h(f.q) + '"></div>' +
      '</div><div class="lerp-toolbar-right">' +
        '<button type="button" class="btn btn-line btn-sm" data-act="export" data-kind="time">' + ic("download", 13) + " Time &amp; expenses CSV</button>" +
      "</div></div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead>' +
        (tab === "expenses"
          ? "<tr><th>Expense</th><th>Incurred by</th><th>Matter</th><th>Category &amp; description</th><th class=\"num\">Amount</th><th>Billing</th><th class=\"num\"></th></tr>"
          : "<tr><th>Entry</th><th>Fee earner</th><th>Matter</th><th>Narrative</th><th class=\"num\">Hours</th><th class=\"num\">Value</th><th>Billing</th><th class=\"num\"></th></tr>") +
      '</thead><tbody id="timeRows">' + timeRowsHTML() + "</tbody></table></div></div>";
  }
  function openLogTime() {
    if (!can("time.edit")) { toast("Read-only role", "Switch to an advocate, the accountant, a partner or the managing partner to log time.", "warn"); return; }
    const me = actor().staff;
    const body = '<div class="lerp-form-grid">' +
      '<div class="field"><label class="label" for="ltDate">Date</label><input class="input" id="ltDate" type="date" value="' + TODAY_ISO + '"></div>' +
      '<div class="field"><label class="label" for="ltStaff">Fee earner</label><select class="select" id="ltStaff">' + staffOpts(me.slug) + "</select></div>" +
      '<div class="field span2"><label class="label" for="ltMatter">Matter</label><select class="select" id="ltMatter">' + matterOpts(null, null).replace("— None —", "— Pick a matter —") + "</select></div>" +
      '<div class="field"><label class="label" for="ltMinutes">Minutes</label><input class="input" id="ltMinutes" type="number" min="1" step="15" placeholder="e.g. 90"></div>' +
      '<div class="field"><label class="label" for="ltRate">Hourly rate (KES)</label><input class="input" id="ltRate" type="number" min="0" step="500" value="' + (me.rate || 0) + '"></div>' +
      '<div class="field span2"><label class="label" for="ltNarrative">Narrative</label><input class="input" id="ltNarrative" placeholder="e.g. Drafting witness statement and reviewing exhibits"></div>' +
      '<div class="field span2"><label class="lerp-check"><input type="checkbox" id="ltBillable" checked> Billable — include this entry in unbilled WIP</label></div>' +
      '</div><p class="lerp-meta" style="margin-top:10px">Value is minutes ÷ 60 × hourly rate, rounded to the shilling. Pick the fee earner to load their default rate.</p>';
    openModal("Log time", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="time-save">' + ic("check", 13) + " Save time entry</button>", true);
  }
  async function saveTime() {
    if (!can("time.edit")) { toast("Read-only role", "Switch role to log time.", "warn"); return; }
    const matterId = $("#ltMatter").value, minutes = Math.round(Number($("#ltMinutes").value) || 0), narrative = ($("#ltNarrative").value || "").trim();
    const rate = Math.max(0, Math.round(Number($("#ltRate").value) || 0));
    if (!matterId) { toast("Matter needed", "Pick the matter this time was spent on.", "warn"); return; }
    if (isWalled(matter(matterId))) { toast("Ethical wall", "That matter is screened from your role.", "warn"); return; }
    if (minutes <= 0) { toast("Minutes needed", "Enter how long the work took.", "warn"); $("#ltMinutes").focus(); return; }
    if (!narrative) { toast("Narrative needed", "Describe the work so the client can read it on the bill.", "warn"); $("#ltNarrative").focus(); return; }
    const id = "TE-" + String(state.seq.time++).padStart(3, "0");
    const e = { id, date: $("#ltDate").value || TODAY_ISO, staff: $("#ltStaff").value, matterId, minutes, rate, narrative, billable: $("#ltBillable").checked, billed: false, invoiceId: null, billedAt: "" };
    state.timeEntries.push(e);
    save();
    await audit("Time recorded", id + " · " + hoursLabel(minutes) + " on " + matterId + " · " + staffLabel(e.staff) + " · " + KES(timeValue(e)));
    closeModal(); render();
    toast("Time recorded", id + " · " + hoursLabel(minutes) + " · " + KES(timeValue(e)));
  }
  function openLogExpense() {
    if (!can("time.edit")) { toast("Read-only role", "Switch to an advocate, the accountant, a partner or the managing partner to log expenses.", "warn"); return; }
    const me = actor().staff;
    const body = '<div class="lerp-form-grid">' +
      '<div class="field"><label class="label" for="leDate">Date</label><input class="input" id="leDate" type="date" value="' + TODAY_ISO + '"></div>' +
      '<div class="field"><label class="label" for="leStaff">Incurred by</label><select class="select" id="leStaff">' + staffOpts(me.slug) + "</select></div>" +
      '<div class="field span2"><label class="label" for="leMatter">Matter</label><select class="select" id="leMatter">' + matterOpts(null, null).replace("— None —", "— Pick a matter —") + "</select></div>" +
      '<div class="field"><label class="label" for="leCat">Category</label><select class="select" id="leCat">' + optList(EXPENSE_CATS.map(c => [c, c]), "Court filing fees") + "</select></div>" +
      '<div class="field"><label class="label" for="leAmount">Amount (KES)</label><input class="input" id="leAmount" type="number" min="1" step="1" placeholder="0"></div>' +
      '<div class="field span2"><label class="label" for="leDesc">Description</label><input class="input" id="leDesc" placeholder="e.g. Plaint filing fee — CMCC 4410/2026"></div>' +
      '<div class="field span2"><label class="lerp-check"><input type="checkbox" id="leBillable" checked> Billable disbursement — recoverable from the client</label></div>' +
      "</div>";
    openModal("Log expense", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="expense-save">' + ic("check", 13) + " Save expense</button>", true);
  }
  async function saveExpense() {
    if (!can("time.edit")) { toast("Read-only role", "Switch role to log expenses.", "warn"); return; }
    const matterId = $("#leMatter").value, amount = Math.round(Number($("#leAmount").value) || 0), desc = ($("#leDesc").value || "").trim();
    if (!matterId) { toast("Matter needed", "Pick the matter this expense belongs to.", "warn"); return; }
    if (isWalled(matter(matterId))) { toast("Ethical wall", "That matter is screened from your role.", "warn"); return; }
    if (amount <= 0) { toast("Amount needed", "Enter the expense amount.", "warn"); $("#leAmount").focus(); return; }
    if (!desc) { toast("Description needed", "Say what was paid for.", "warn"); $("#leDesc").focus(); return; }
    const id = "EX-" + String(state.seq.exp++).padStart(3, "0");
    const e = { id, date: $("#leDate").value || TODAY_ISO, staff: $("#leStaff").value, matterId, category: $("#leCat").value, desc, amount, billable: $("#leBillable").checked, billed: false, invoiceId: null, billedAt: "" };
    state.expenses.push(e);
    save();
    await audit("Expense recorded", id + " · " + e.category + " · " + KES(amount) + " on " + matterId + " · " + staffLabel(e.staff));
    closeModal(); render();
    toast("Expense recorded", id + " · " + KES(amount) + " · " + e.category);
  }
  async function deleteWip(kind, id) {
    if (!can("time.edit")) { toast("Read-only role", "Switch role to delete unbilled entries.", "warn"); return; }
    if (kind === "time") {
      const e = (state.timeEntries || []).find(x => x.id === id);
      if (!e) return;
      if (e.billed) { toast("Already billed", "Billed entries stay on the matter — delete the proforma to release them.", "warn"); return; }
      state.timeEntries = state.timeEntries.filter(x => x.id !== id);
      save();
      await audit("Time entry deleted", id + " · " + matterLabel(e.matterId) + " · " + KES(timeValue(e)));
    } else {
      const e = (state.expenses || []).find(x => x.id === id);
      if (!e) return;
      if (e.billed) { toast("Already billed", "Billed entries stay on the matter — delete the proforma to release them.", "warn"); return; }
      state.expenses = state.expenses.filter(x => x.id !== id);
      save();
      await audit("Expense deleted", id + " · " + matterLabel(e.matterId) + " · " + KES(e.amount));
    }
    render();
    toast("Entry deleted", id + " · returned to nothing — the matter WIP has been updated.", "info");
  }
  function wipMatters() {
    const ids = [];
    unbilledTime().concat(unbilledExpenses()).forEach(e => { if (e.matterId && ids.indexOf(e.matterId) === -1) ids.push(e.matterId); });
    return ids.map(id => matter(id)).filter(Boolean);
  }
  function billWipEntriesHTML(matterId) {
    const t = unbilledTime().filter(e => e.matterId === matterId);
    const x = unbilledExpenses().filter(e => e.matterId === matterId);
    if (!t.length && !x.length) return '<div class="lerp-meta">Nothing unbilled on this matter.</div>';
    const row = (val, amt, title, sub) => '<label class="lerp-check" style="display:flex;gap:9px;align-items:flex-start;padding:7px 0;width:100%;cursor:pointer;border-bottom:1px solid var(--line)"><input type="checkbox" class="bw-item" value="' + val + '" data-amt="' + amt + '" checked style="margin-top:3px"><span style="flex:1;min-width:0"><b>' + title + '</b><br><span class="lerp-meta">' + sub + '</span></span><b style="white-space:nowrap">' + KES(amt) + "</b></label>";
    return t.map(e => row("time:" + e.id, timeValue(e), hoursLabel(e.minutes) + " · " + h(staffLabel(e.staff)) + " · " + fmtShort(e.date), h(e.narrative))).join("") +
      x.map(e => row("exp:" + e.id, e.amount, h(e.category) + " · " + h(staffLabel(e.staff)) + " · " + fmtShort(e.date), h(e.desc))).join("");
  }
  function billWipTotals() {
    const items = Array.from(document.querySelectorAll(".bw-item:checked"));
    const sub = items.reduce((s, el) => s + (Number(el.getAttribute("data-amt")) || 0), 0);
    const vatBox = document.getElementById("bwVat");
    const vat = vatBox && vatBox.checked ? Math.round(sub * VAT_RATE) : 0;
    return { n: items.length, sub, vat, total: sub + vat };
  }
  function updateBillWipTotal() {
    const el = $("#bwTotal");
    if (!el) return;
    const t = billWipTotals();
    el.textContent = t.n + " selected · subtotal " + KES(t.sub) + (t.vat ? " · VAT " + KES(t.vat) : "") + " · total " + KES(t.total);
  }
  function openBillWip() {
    if (!can("billing.edit")) { toast("Billing role needed", "Only the accountant, a partner or the managing partner can raise invoices.", "warn"); return; }
    const ms = wipMatters();
    if (!ms.length) { toast("Nothing to bill", "Every billable time and expense entry has already been billed.", "info"); return; }
    const first = ms[0].id;
    const body = '<div class="lerp-form-grid">' +
      '<div class="field"><label class="label" for="bwMatter">Matter</label><select class="select" id="bwMatter">' + optList(ms.map(m => [m.id, m.id + " · " + m.title]), first) + "</select></div>" +
      '<div class="field"><label class="label" for="bwDate">Invoice date</label><input class="input" id="bwDate" type="date" value="' + TODAY_ISO + '"></div>' +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("clock", 12) + "Unbilled work in progress</div>" +
      '<div id="bwEntries" style="max-height:300px;overflow-y:auto;padding-right:4px">' + billWipEntriesHTML(first) + "</div>" +
      '<div class="row between wrap gap-8" style="margin-top:10px"><label class="lerp-check"><input type="checkbox" id="bwVat" checked> Add VAT at 16%</label><b id="bwTotal" class="lerp-meta" style="font-weight:600"></b></div>' +
      '<p class="lerp-meta" style="margin-top:8px">Time is billed at hours × rate; expenses are billed as disbursements (posted to 4100). A proforma is created — review it, then issue it to post the journal.</p>';
    openModal("Create invoice from unbilled WIP", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="bill-wip-save">' + ic("receipt", 13) + " Create proforma</button>", true);
    updateBillWipTotal();
  }
  async function billWipSave() {
    if (!can("billing.edit")) { toast("Billing role needed", "Switch role to raise invoices.", "warn"); return; }
    const matterId = $("#bwMatter").value;
    const m = matter(matterId);
    if (!m || isWalled(m)) { toast("Pick a matter", "Choose the matter to bill.", "warn"); return; }
    const picked = Array.from(document.querySelectorAll(".bw-item:checked")).map(el => el.value);
    if (!picked.length) { toast("Nothing selected", "Tick at least one time or expense entry to bill.", "warn"); return; }
    const lines = [], used = [];
    picked.forEach(v => {
      const parts = v.split(":"), kind = parts[0], id = parts[1];
      if (kind === "time") {
        const e = (state.timeEntries || []).find(x => x.id === id);
        if (!e) return;
        const amt = timeValue(e);
        if (amt <= 0) return;
        lines.push({ desc: "Professional fees — " + (e.minutes / 60).toFixed(2) + " h · " + e.narrative + " (" + staffLabel(e.staff) + ")", qty: 1, rate: amt });
        used.push(e);
      } else {
        const e = (state.expenses || []).find(x => x.id === id);
        if (!e) return;
        lines.push({ desc: "Disbursement — " + e.category + " · " + e.desc, qty: 1, rate: e.amount });
        used.push(e);
      }
    });
    if (!lines.length) { toast("Nothing to bill", "The selected entries have no billable value.", "warn"); return; }
    const vat = $("#bwVat").checked;
    const date = ($("#bwDate") && $("#bwDate").value) || TODAY_ISO;
    const id = "INV-2026-" + String(state.seq.inv++);
    const inv = { id, client: m.client, matterId: m.id, branch: m.branch || "br1", vat, status: "proforma", date, due: addDays(date, 14), lines, etims: null, payments: [] };
    state.invoices.unshift(inv);
    used.forEach(e => { e.billed = true; e.invoiceId = id; e.billedAt = TODAY_ISO; });
    state.filters.billing.tab = "all";
    save();
    await audit("Invoice drafted from WIP", id + " · " + clientName(m.client) + " · " + used.length + " WIP entr" + (used.length === 1 ? "y" : "ies") + " · " + KES(invTotals(inv).total));
    render();
    openInvoice(id);
    toast("Proforma created from WIP", id + " · " + used.length + " entr" + (used.length === 1 ? "y" : "ies") + " billed · " + KES(invTotals(inv).total));
  }

  /* ============================================================
     ACCOUNTS & STATEMENTS
     ============================================================ */
  function monthTitle(key) { const p = key.split("-").map(Number); return new Date(p[0], p[1] - 1, 1).toLocaleDateString("en-KE", { month: "long", year: "numeric" }); }
  function plFor(period) {
    const cur = monthKey(TODAY, 0), prev = monthKey(TODAY, -1);
    const keep = j => period === "current" ? ymOf(j.date) === cur : period === "previous" ? ymOf(j.date) === prev : true;
    const inc = {}, exp = {};
    state.journals.forEach(j => {
      if (!keep(j)) return;
      j.lines.forEach(l => {
        const a = state.coa.find(c => c.code === l.account);
        if (!a) return;
        if (a.type === "Income") inc[a.code] = (inc[a.code] || 0) + l.credit - l.debit;
        if (a.type === "Expense") exp[a.code] = (exp[a.code] || 0) + l.debit - l.credit;
      });
    });
    const incRows = state.coa.filter(a => a.type === "Income").map(a => ({ code: a.code, name: a.name, amt: inc[a.code] || 0 })).filter(r => Math.abs(r.amt) > 0.5);
    const expRows = state.coa.filter(a => a.type === "Expense").map(a => ({ code: a.code, name: a.name, amt: exp[a.code] || 0 })).filter(r => Math.abs(r.amt) > 0.5);
    const totalIncome = incRows.reduce((s, r) => s + r.amt, 0), totalExpense = expRows.reduce((s, r) => s + r.amt, 0);
    return { incRows, expRows, totalIncome, totalExpense, net: totalIncome - totalExpense };
  }
  function balanceSheet() {
    const tb = trialBalance();
    const assets = tb.filter(a => a.type === "Asset").map(a => ({ code: a.code, name: a.name, amt: a.balDr - a.balCr }));
    const liabs = tb.filter(a => a.type === "Liability").map(a => ({ code: a.code, name: a.name, amt: a.balCr - a.balDr }));
    const equity = tb.filter(a => a.type === "Equity").map(a => ({ code: a.code, name: a.name, amt: a.balCr - a.balDr }));
    const inc = tb.filter(a => a.type === "Income").reduce((s, a) => s + a.balCr - a.balDr, 0);
    const exp = tb.filter(a => a.type === "Expense").reduce((s, a) => s + a.balDr - a.balCr, 0);
    const retained = inc - exp;
    const totalAssets = assets.reduce((s, r) => s + r.amt, 0);
    const totalLiabs = liabs.reduce((s, r) => s + r.amt, 0);
    const totalEquity = equity.reduce((s, r) => s + r.amt, 0) + retained;
    const totalLE = totalLiabs + totalEquity;
    return { assets, liabs, equity, retained, totalAssets, totalLiabs, totalEquity, totalLE, diff: totalAssets - totalLE, ok: Math.abs(totalAssets - totalLE) < 0.5 };
  }
  function vatReturn(month) {
    const invs = state.invoices.filter(i => i.status === "issued" && ymOf(i.date) === month && !walledInv(i)).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    const cns = [];
    state.creditNotes.forEach(cn => {
      if (ymOf(cn.date) !== month) return;
      const inv = state.invoices.find(i => i.id === cn.invoiceId);
      if (!inv || !inv.vat || walledInv(inv)) return;
      cns.push({ id: cn.id, invoiceId: cn.invoiceId, client: clientName(inv.client), date: cn.date, amount: cn.amount, vat: Math.round((cn.amount * VAT_RATE) / (1 + VAT_RATE)) });
    });
    const taxable = invs.reduce((s, i) => s + invTotals(i).sub, 0);
    const output = invs.reduce((s, i) => s + invTotals(i).vat, 0);
    const cnVat = cns.reduce((s, c) => s + c.vat, 0);
    const p = month.split("-").map(Number);
    const d = new Date(p[0], p[1], 20);
    const dueIso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-20";
    return { month, invs, cns, taxable, output, cnVat, net: output - cnVat, dueIso };
  }
  function bankMovements() {
    const rows = [];
    state.journals.forEach(j => j.lines.forEach((l, idx) => {
      if (l.account !== "1010") return;
      const key = j.id + "-" + idx;
      const cleared = !(state.accounts && state.accounts.cleared && state.accounts.cleared[key] === false);
      rows.push({ key, date: j.date, jid: j.id, ref: j.ref || "—", memo: j.memo, receipt: l.debit, payment: l.credit, cleared });
    }));
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.key.localeCompare(a.key));
  }
  function bankRecon() {
    const rows = bankMovements();
    const book = rows.reduce((s, r) => s + r.receipt - r.payment, 0);
    const dit = rows.filter(r => !r.cleared).reduce((s, r) => s + r.receipt, 0);
    const out = rows.filter(r => !r.cleared).reduce((s, r) => s + r.payment, 0);
    const adjusted = book - dit + out;
    const raw = String((state.accounts && state.accounts.bankStatementInput) || "").replace(/[^0-9.-]/g, "");
    const entered = raw !== "" && !isNaN(Number(raw)) ? Number(raw) : null;
    const statement = entered != null ? entered : adjusted;
    const diff = adjusted - statement;
    return { rows, book, dit, out, adjusted, entered, statement, diff, ok: Math.abs(diff) < 0.5 };
  }
  function bankReconOutHTML(rec) {
    const editable = can("accounts.view");
    return '<div class="lerp-total-row"><span>Book balance — Operating bank (1010)</span><b>' + KES(rec.book) + "</b></div>" +
      '<div class="lerp-total-row"><span>Less: deposits in transit (recorded, not yet cleared)</span><b>−' + KES(rec.dit) + "</b></div>" +
      '<div class="lerp-total-row"><span>Add: outstanding payments (recorded, not yet cleared)</span><b>+' + KES(rec.out) + "</b></div>" +
      '<div class="lerp-total-row grand"><span>Adjusted bank balance</span><b>' + KES(rec.adjusted) + "</b></div>" +
      '<div class="lerp-total-row"><span>Statement closing balance' + (rec.entered == null ? ' <span class="lerp-meta">(expected — enter the statement figure to test)</span>' : "") + "</span><b>" + KES(rec.statement) + "</b></div>" +
      '<div class="lerp-total-row grand"><span>Difference</span><b style="color:' + (rec.ok ? "var(--em-bright)" : "var(--rose)") + '">' + KES(rec.diff) + "</b></div>" +
      '<div class="row gap-8 wrap" style="margin-top:8px">' +
        (editable ? '<button type="button" class="btn btn-solid btn-sm" data-act="bank-recheck">' + ic("check-circle", 13) + " Reconcile</button>" : "") +
        (rec.entered != null ? '<button type="button" class="btn btn-ghost btn-sm" data-act="bank-clear-stmt">Clear statement figure</button>' : "") +
      "</div>" +
      '<p class="lerp-meta" style="margin-top:8px">' + (rec.entered == null
        ? "Expected statement balance derived from the journals. Enter the closing balance from the bank statement to test agreement."
        : rec.ok
          ? "The statement agrees with the operating bank ledger once deposits in transit and outstanding payments are allowed for."
          : "The statement does not agree. Look for a bank charge, an unrecorded receipt or a payment posted to the wrong account.") + "</p>";
  }
  function refreshBankRecon() {
    const rec = bankRecon();
    const out = $("#bankReconOut");
    if (out) out.innerHTML = bankReconOutHTML(rec);
    const b = $("#bankRecBadge");
    if (b) b.innerHTML = rec.ok ? badge(rec.entered == null ? "Expected " + KES(rec.adjusted) : "Reconciled", "em") : badge("Difference " + KES(rec.diff), "rose");
  }
  function plHTML(period) {
    const cur = monthKey(TODAY, 0), prev = monthKey(TODAY, -1);
    const periods = [["all", "All time"], ["current", "This month · " + monthTitle(cur)], ["previous", "Last month · " + monthTitle(prev)]];
    const pl = plFor(period);
    const label = period === "current" ? monthTitle(cur) : period === "previous" ? monthTitle(prev) : "all time";
    const row = r => '<tr><td class="num">' + r.code + "</td><td>" + h(r.name) + '</td><td class="num strong">' + KES(r.amt) + "</td></tr>";
    return '<div class="lerp-toolbar" style="margin-top:0"><div class="lerp-toolbar-left"><span class="lerp-meta">Period</span>' +
      '<select class="select lerp-filter" id="acctPeriod" aria-label="Statement period">' + optList(periods, period) + "</select></div>" +
      '<div class="lerp-toolbar-right"><span class="lerp-meta">' + ic("book", 12) + " Posted journals only · accrual basis</span></div></div>" +
      '<div class="lerp-grid lerp-grid-2-1" style="align-items:start">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Statement of profit or loss</div><div class="panel-sub">' + h(label.charAt(0).toUpperCase() + label.slice(1)) + " · " + h(state.firm.name) + "</div></div></div>" +
          '<div class="table-wrap"><table class="table"><thead><tr><th class="num">Code</th><th>Account</th><th class="num">Amount (KES)</th></tr></thead><tbody>' +
          "<tr><td colspan=\"3\"><b>Income</b></td></tr>" + (pl.incRows.length ? pl.incRows.map(row).join("") : '<tr><td colspan="3"><span class="lerp-meta">No income posted in this period.</span></td></tr>') +
          '<tr><td></td><td><b>Total income</b></td><td class="num strong">' + KES(pl.totalIncome) + "</td></tr>" +
          "<tr><td colspan=\"3\"><b>Expenses</b></td></tr>" + (pl.expRows.length ? pl.expRows.map(row).join("") : '<tr><td colspan="3"><span class="lerp-meta">No expenses posted in this period.</span></td></tr>') +
          '<tr><td></td><td><b>Total expenses</b></td><td class="num strong">' + KES(pl.totalExpense) + "</td></tr>" +
          '<tr><td></td><td><b>' + (pl.net >= 0 ? "Net profit" : "Net loss") + '</b></td><td class="num strong" style="color:' + (pl.net >= 0 ? "var(--em-bright)" : "var(--rose)") + '">' + KES(pl.net) + "</td></tr>" +
          "</tbody></table></div></div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Summary</div><div class="panel-sub">Highlights</div></div></div>' +
          '<div class="panel-body"><div class="lerp-totals">' +
            '<div class="lerp-total-row"><span>Total income</span><b>' + KES(pl.totalIncome) + "</b></div>" +
            '<div class="lerp-total-row"><span>Total expenses</span><b>' + KES(pl.totalExpense) + "</b></div>" +
            '<div class="lerp-total-row grand"><span>' + (pl.net >= 0 ? "Net profit" : "Net loss") + "</span><b>" + KES(pl.net) + "</b></div>" +
          "</div>" +
          '<p class="lerp-meta" style="margin-top:10px">Income is legal fees (4000) and disbursement recovery (4100). Expenses include staff costs, rent and eTIMS/platform fees. Journals post automatically from invoices, receipts and payroll.</p>' +
          "</div></div>" +
      "</div>";
  }
  function balanceSheetHTML(bs) {
    const row = r => '<tr><td class="num">' + r.code + "</td><td>" + h(r.name) + '</td><td class="num strong">' + KES(r.amt) + "</td></tr>";
    return '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Statement of financial position</div><div class="panel-sub">' + h(state.firm.name) + " · as at " + fmtD(TODAY_ISO) + '</div></div><span id="bsBadge">' + (bs.ok ? badge("Balanced", "em") : badge("Out of balance " + KES(bs.diff), "rose")) + "</span></div>" +
      '<div class="table-wrap"><table class="table"><thead><tr><th class="num">Code</th><th>Account</th><th class="num">Amount (KES)</th></tr></thead><tbody>' +
      "<tr><td colspan=\"3\"><b>Assets</b></td></tr>" + bs.assets.map(row).join("") + '<tr><td></td><td><b>Total assets</b></td><td class="num strong">' + KES(bs.totalAssets) + "</td></tr>" +
      "<tr><td colspan=\"3\"><b>Liabilities</b></td></tr>" + bs.liabs.map(row).join("") + '<tr><td></td><td><b>Total liabilities</b></td><td class="num strong">' + KES(bs.totalLiabs) + "</td></tr>" +
      "<tr><td colspan=\"3\"><b>Equity</b></td></tr>" + bs.equity.map(row).join("") +
      '<tr><td class="num">—</td><td>Retained earnings <span class="lerp-meta">(income less expenses, all time)</span></td><td class="num strong">' + KES(bs.retained) + "</td></tr>" +
      '<tr><td></td><td><b>Total equity</b></td><td class="num strong">' + KES(bs.totalEquity) + "</td></tr>" +
      '<tr><td></td><td><b>Total liabilities &amp; equity</b></td><td class="num strong">' + KES(bs.totalLE) + "</td></tr>" +
      "</tbody></table></div>" +
      '<div class="panel-body" style="padding-top:0"><div class="lerp-totals">' +
        '<div class="lerp-total-row"><span>Total assets</span><b>' + KES(bs.totalAssets) + "</b></div>" +
        '<div class="lerp-total-row"><span>Total liabilities &amp; equity</span><b>' + KES(bs.totalLE) + "</b></div>" +
        '<div class="lerp-total-row grand"><span>Difference</span><b style="color:' + (bs.ok ? "var(--em-bright)" : "var(--rose)") + '">' + KES(bs.diff) + "</b></div>" +
      '</div><p class="lerp-meta" style="margin-top:8px">Book values from the trial balance. Retained earnings are not yet closed to a reserve account — they move with income and expenses.</p></div></div>';
  }
  function vatHTML(month) {
    const months = [];
    for (let i = 0; i < 6; i++) months.push(monthKey(TODAY, -i));
    if (months.indexOf(month) === -1) months.unshift(month);
    const v = vatReturn(month);
    const rows = v.invs.map(i => {
      const t = invTotals(i);
      return "<tr><td>" + h(i.id) + "</td><td>" + h(clientName(i.client)) + "</td><td>" + fmtShort(i.date) + '</td><td class="num">' + KES(t.sub) + '</td><td class="num">' + KES(t.vat) + '</td><td class="num strong">' + KES(t.total) + "</td><td>" + (i.etims ? '<span class="lerp-hash">' + h(i.etims.control) + "</span>" : badge("eTIMS pending", "amber")) + "</td></tr>";
    }).join("");
    return '<div class="lerp-toolbar" style="margin-top:0"><div class="lerp-toolbar-left"><span class="lerp-meta">Return month</span>' +
      '<select class="select lerp-filter" id="vatMonth" aria-label="VAT return month">' + optList(months.map(k => [k, monthTitle(k)]), month) + "</select></div>" +
      '<div class="lerp-toolbar-right"><span class="lerp-meta">' + ic("calendar", 12) + " Due " + fmtD(v.dueIso) + " · 20th of the following month</span></div></div>" +
      '<div class="lerp-kpis">' +
        kpi("receipt", "Taxable sales (excl. VAT)", KES(v.taxable), v.invs.length + " issued invoice" + (v.invs.length === 1 ? "" : "s") + " in " + monthTitle(month)) +
        kpi("percent", "Output VAT @ 16%", KES(v.output), "Charged on issued invoices") +
        kpi("minus", "Less VAT on credit notes", KES(v.cnVat), v.cns.length + " credit note" + (v.cns.length === 1 ? "" : "s")) +
        kpi("stamp", "Net VAT due", KES(v.net), "Output VAT less credit-note VAT", v.net > 0 ? "amber" : "") +
      "</div>" +
      '<div class="lerp-grid lerp-grid-2" style="align-items:start">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">VAT return working · ' + h(monthTitle(month)) + '</div><div class="panel-sub">Issued invoices and credit notes dated in the month</div></div>' + badge("Output VAT", "sand") + "</div>" +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Invoice</th><th>Client</th><th>Date</th><th class="num">Net</th><th class="num">VAT</th><th class="num">Total</th><th>eTIMS</th></tr></thead><tbody>' +
          (rows || '<tr><td colspan="7"><div class="lerp-empty">No issued invoices in ' + h(monthTitle(month)) + ".</div></td></tr>") +
          "</tbody></table></div></div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Return summary</div><div class="panel-sub">VAT payable on sales</div></div></div>' +
          '<div class="panel-body"><div class="lerp-totals">' +
            '<div class="lerp-total-row"><span>Taxable sales</span><b>' + KES(v.taxable) + "</b></div>" +
            '<div class="lerp-total-row"><span>Output VAT</span><b>' + KES(v.output) + "</b></div>" +
            '<div class="lerp-total-row"><span>Less: VAT on credit notes</span><b>−' + KES(v.cnVat) + "</b></div>" +
            '<div class="lerp-total-row grand"><span>Net VAT due</span><b>' + KES(v.net) + "</b></div>" +
            '<div class="lerp-total-row"><span>Filing due date</span><b>' + fmtD(v.dueIso) + "</b></div>" +
          "</div>" +
          (v.cns.length ? '<div class="lerp-sec-title" style="margin-top:10px">' + ic("minus", 12) + "Credit notes in the month</div>" + v.cns.map(c => '<div class="lerp-meta">' + h(c.id) + " · " + h(c.invoiceId) + " · " + h(c.client) + " · " + KES(c.amount) + " incl. VAT (VAT " + KES(c.vat) + ")</div>").join("") : "") +
          '<div class="note" style="margin-top:12px">' + ic("info", 13) + " <span><b>Output VAT only.</b> Input VAT on purchases and expenses is not captured in this demo, so the net figure is the VAT payable on sales less VAT credited — not a full self-assessed return. The trial balance already carries this VAT in account 2100. Illustrative only, not tax advice.</span></div>" +
          "</div></div>" +
      "</div>";
  }
  function bankHTML(rec) {
    const editable = can("accounts.view");
    const rows = rec.rows.map(r =>
      "<tr><td>" + fmtShort(r.date) + '</td><td class="num"><span class="lerp-hash">' + h(r.jid) + "</span></td><td>" + h(r.ref) + "</td><td>" + h(r.memo) + "</td>" +
      '<td class="num">' + (r.receipt ? KES(r.receipt) : "—") + '</td><td class="num">' + (r.payment ? KES(r.payment) : "—") + "</td>" +
      "<td>" + (editable ? '<button type="button" class="btn btn-ghost btn-xs" data-act="bank-toggle" data-key="' + h(r.key) + '" title="Toggle cleared status">' + (r.cleared ? badge("Cleared", "em") : badge("In transit", "amber")) + "</button>" : (r.cleared ? badge("Cleared", "em") : badge("In transit", "amber"))) + "</td></tr>").join("");
    return '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Bank reconciliation — Operating bank (1010)</div><div class="panel-sub">Journals against the bank statement · toggle a movement to mark it cleared or in transit</div></div><span id="bankRecBadge">' + (rec.ok ? badge(rec.entered == null ? "Expected " + KES(rec.adjusted) : "Reconciled", "em") : badge("Difference " + KES(rec.diff), "rose")) + "</span></div>" +
      '<div class="panel-body"><div class="lerp-inline-form">' +
        '<div class="field"><label class="label" for="bankStmtInput">Bank statement closing balance (KES)</label><input class="input" id="bankStmtInput" type="number" step="1" value="' + h((state.accounts && state.accounts.bankStatementInput) || "") + '" placeholder="' + rec.adjusted + '"></div>' +
        '<div id="bankReconOut">' + bankReconOutHTML(rec) + "</div>" +
      "</div></div></div>" +
      '<div class="lerp-sec-title">' + ic("list", 12) + "Operating bank movements (" + rec.rows.length + ")</div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th class="num">Journal</th><th>Ref</th><th>Memo</th><th class="num">Receipt</th><th class="num">Payment</th><th>Statement</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7"><div class="lerp-empty">No operating bank movements yet.</div></td></tr>') + "</tbody></table></div></div>";
  }
  function viewAccounts() {
    if (!can("accounts.view")) return topBlock("Accounts &amp; statements", "", "") + lockMsg("Your role does not include accounts and statements. Switch to the accountant, a partner or the managing partner.");
    const f = state.filters.accounts, tab = f.tab || "pl";
    const plAll = plFor("all");
    const bs = balanceSheet();
    const rec = bankRecon();
    const tb = trialBalance();
    const vatBal = tb.find(a => a.code === "2100");
    const tabs = [["pl", "Profit & loss", "trending-up"], ["bs", "Balance sheet", "layers"], ["vat", "VAT return", "receipt"], ["bank", "Bank reconciliation", "bank"]];
    let body = "";
    if (tab === "pl") body = plHTML(f.period || "all");
    else if (tab === "bs") body = balanceSheetHTML(bs);
    else if (tab === "vat") body = vatHTML(f.vatMonth || monthKey(TODAY, -1));
    else body = bankHTML(rec);
    return topBlock("Accounts &amp; statements", "The firm's own books: profit and loss, balance sheet, the monthly VAT return on issued invoices and reconciliation of the operating bank account — all derived live from the double-entry journals.",
      can("journals.edit") ? '<button type="button" class="btn btn-line btn-sm" data-act="go" data-view="journals">' + ic("book", 13) + " Open journals</button>" : "") +
      '<div class="lerp-kpis">' +
        kpi("trending-up", "Net profit · all time", KES(plAll.net), "Income " + KES(plAll.totalIncome) + " · expenses " + KES(plAll.totalExpense)) +
        kpi("layers", "Balance sheet", bs.ok ? "Balanced" : "Out of balance", "Assets " + KES(bs.totalAssets) + " · liabilities & equity " + KES(bs.totalLE), bs.ok ? "" : "rose") +
        kpi("receipt", "VAT payable (2100)", KES(vatBal ? vatBal.balCr - vatBal.balDr : 0), "Output VAT; input VAT not captured in this demo") +
        kpi("bank", "Operating bank (1010)", KES(rec.book), rec.ok ? (rec.entered == null ? "Expected statement " + KES(rec.adjusted) : "Reconciled to " + KES(rec.statement)) : "Difference " + KES(rec.diff), rec.ok ? "" : "amber") +
      "</div>" +
      '<div class="lerp-tabs" style="margin-top:14px">' +
        tabs.map(t => '<button type="button" class="lerp-tab' + (tab === t[0] ? " on" : "") + '" data-act="acctab" data-tab="' + t[0] + '">' + ic(t[2], 12) + " " + t[1] + "</button>").join("") +
      "</div>" +
      '<div id="acctBody" style="margin-top:12px">' + body + "</div>";
  }
  async function bankRecheck() {
    if (!can("accounts.view")) return;
    const rec = bankRecon();
    save();
    await audit("Bank reconciliation checked", "Operating bank · book " + KES(rec.book) + " · adjusted " + KES(rec.adjusted) + " · statement " + KES(rec.statement) + " · " + (rec.ok ? "agreed" : "difference " + KES(rec.diff)));
    render();
    toast(rec.ok ? "Bank reconciled" : "Difference " + KES(rec.diff), rec.ok ? (rec.entered == null ? "Expected statement balance " + KES(rec.adjusted) : "Statement agrees with the adjusted book balance.") : "Check uncleared items or the statement figure.", rec.ok ? "success" : "warn");
  }
  function bankToggle(key) {
    if (!can("accounts.view")) return;
    if (!state.accounts) state.accounts = { bankStatementInput: "", cleared: {} };
    if (!state.accounts.cleared) state.accounts.cleared = {};
    if (state.accounts.cleared[key] !== false) state.accounts.cleared[key] = false;
    else delete state.accounts.cleared[key];
    save();
    render();
  }
  function bankClearStatement() {
    if (!state.accounts) return;
    state.accounts.bankStatementInput = "";
    save();
    render();
  }

  /* ============================================================
     HR & PAYROLL
     ============================================================ */
  function payrollLines() {
    return (state.staff || []).filter(s => s.slug && (s.gross || 0) > 0).map(s => Object.assign({ staff: s.slug, name: s.name, branch: s.branch }, payrollCalc(s.gross || 0)));
  }
  function payrollTotals(lines) {
    return lines.reduce((t, l) => { ["gross", "nssfEe", "nssfEr", "shif", "ahlEe", "ahlEr", "paye", "net", "employerCost"].forEach(k => { t[k] = (t[k] || 0) + l[k]; }); return t; }, {});
  }
  function runForMonth(m) { return (state.payroll.runs || []).find(r => r.month === m) || null; }
  function viewHr() {
    if (!canView("hr")) return topBlock("HR &amp; payroll", "", "") + lockMsg("Your role does not include HR and payroll. Switch to the accountant, a partner or the managing partner.");
    const canEdit = can("payroll.edit");
    const lines = payrollLines();
    const tt = payrollTotals(lines);
    const curM = monthKey(TODAY, 0);
    const curRun = runForMonth(curM);
    const runs = (state.payroll.runs || []).slice().sort((a, b) => b.month.localeCompare(a.month));
    const staffRows = state.staff.filter(s => s.slug).map(s => {
      const c = payrollCalc(s.gross || 0);
      return '<tr><td><div class="cell-title">' + h(s.name) + '</div><div class="cell-sub">' + h(s.email) + "</div></td>" +
        "<td>" + h(ROLES[s.role] ? ROLES[s.role].name : s.role) + "</td>" +
        "<td>" + h(branchName(s.branch)) + "</td>" +
        '<td class="num">' + KES(s.rate || 0) + "</td>" +
        '<td class="num">' + KES(c.gross) + '</td><td class="num">' + KES(c.nssfEe) + '</td><td class="num">' + KES(c.shif) + '</td><td class="num">' + KES(c.ahlEe) + '</td><td class="num">' + KES(c.paye) + '</td><td class="num strong">' + KES(c.net) + '</td><td class="num">' + KES(c.employerCost) + "</td></tr>";
    }).join("");
    const runRows = runs.length ? runs.map(r => {
      const t = r.totals || payrollTotals(r.lines || []);
      return '<div class="lerp-li"><span class="lerp-li-ic ' + (r.status === "paid" ? "" : "warn") + '">' + ic("users", 14) + "</span>" +
        '<div class="lerp-li-main"><b>' + h(monthTitle(r.month)) + " · " + h(r.id) + " " + (r.status === "paid" ? badge("Paid", "em") : badge("Posted · net salaries payable", "amber")) + "</b><span>" +
        (r.lines || []).length + " staff · gross " + KES(t.gross) + " · net " + KES(t.net) + " · employer cost " + KES(t.employerCost) + (r.journalId ? " · journal " + h(r.journalId) : "") + (r.paidAt ? " · paid " + fmtD(r.paidAt) : "") + "</span></div>" +
        '<div class="lerp-li-side"><button type="button" class="btn btn-line btn-xs" data-act="payroll-view" data-id="' + h(r.id) + '">' + ic("eye", 12) + " View</button>" +
        (canEdit && r.status !== "paid" ? '<button type="button" class="btn btn-solid btn-xs" data-act="payroll-pay" data-id="' + h(r.id) + '">' + ic("bank", 12) + " Pay net salaries</button>" : "") + "</div></div>";
    }).join("") : '<div class="lerp-empty">No payroll runs yet.</div>';
    return topBlock("HR &amp; payroll", "A simple register of staff pay and monthly payroll runs — statutory deductions are computed with a simplified Kenyan model and each run posts its own balanced journal.",
      canEdit && !curRun ? '<button type="button" class="btn btn-solid btn-sm" data-act="payroll-preview">' + ic("users", 13) + " Run payroll · " + h(monthTitle(curM)) + "</button>" : "") +
      '<div class="lerp-kpis">' +
        kpi("users", "Staff on payroll", String(lines.length), state.staff.filter(s => s.slug).length + " team members across " + (state.branches || []).length + " branches") +
        kpi("wallet", "Monthly gross pay", KES(tt.gross), "Net pay " + KES(tt.net)) +
        kpi("shield", "Statutory deductions", KES(tt.paye + tt.nssfEe + tt.shif + tt.ahlEe), "PAYE " + KES(tt.paye) + " · NSSF " + KES(tt.nssfEe) + " · SHIF " + KES(tt.shif) + " · housing " + KES(tt.ahlEe)) +
        kpi("receipt", "Total employer cost", KES(tt.employerCost), "Gross + employer NSSF " + KES(tt.nssfEr) + " + housing " + KES(tt.ahlEr)) +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("users", 12) + "Payroll register — current salaries</div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr><th>Staff</th><th>Role</th><th>Branch</th><th class="num">Hourly rate</th><th class="num">Gross / mo</th><th class="num">NSSF</th><th class="num">SHIF</th><th class="num">Housing</th><th class="num">PAYE</th><th class="num">Net pay</th><th class="num">Employer cost</th></tr></thead><tbody>' + staffRows +
      '<tr><td><b>Total</b></td><td></td><td></td><td></td><td class="num strong">' + KES(tt.gross) + '</td><td class="num strong">' + KES(tt.nssfEe) + '</td><td class="num strong">' + KES(tt.shif) + '</td><td class="num strong">' + KES(tt.ahlEe) + '</td><td class="num strong">' + KES(tt.paye) + '</td><td class="num strong">' + KES(tt.net) + '</td><td class="num strong">' + KES(tt.employerCost) + "</td></tr>" +
      "</tbody></table></div></div>" +
      '<div class="lerp-sec-title">' + ic("calendar", 12) + "Payroll runs</div>" +
      '<div class="panel lerp-panel"><div class="lerp-list">' + runRows + "</div></div>" +
      '<div class="note" style="margin-top:14px">' + ic("info", 13) + " <span><b>Simplified, illustrative payroll.</b> NSSF 6% of gross capped at KES 72,000 (employee and employer), SHIF 2.75%, Affordable Housing Levy 1.5% employee and 1.5% employer, and PAYE on the five statutory bands applied to gross less NSSF with the KES 2,400 personal relief. Real payroll has more reliefs and rules — this is a demo, not tax advice, and no salaries are actually paid.</span></div>";
  }
  function openPayrollPreview() {
    if (!can("payroll.edit")) { toast("Payroll role needed", "Only the accountant, a partner or the managing partner can run payroll.", "warn"); return; }
    const month = monthKey(TODAY, 0);
    if (runForMonth(month)) { toast("Already processed", monthTitle(month) + " payroll has already been run.", "info"); return; }
    const lines = payrollLines();
    if (!lines.length) { toast("No staff on payroll", "Set a gross salary on at least one staff record.", "warn"); return; }
    const tt = payrollTotals(lines);
    const rows = lines.map(l => '<tr><td><div class="cell-title">' + h(l.name) + '</div><div class="cell-sub">' + h(branchName(l.branch)) + "</div></td>" +
      '<td class="num">' + KES(l.gross) + '</td><td class="num">' + KES(l.nssfEe) + '</td><td class="num">' + KES(l.shif) + '</td><td class="num">' + KES(l.ahlEe) + '</td><td class="num">' + KES(l.paye) + '</td><td class="num strong">' + KES(l.net) + '</td><td class="num">' + KES(l.employerCost) + "</td></tr>").join("");
    const body = '<div class="lerp-ai-flag" style="margin-bottom:10px">' + ic("info", 14) + "<span>Posting the payroll accrues the cost in the journals: Dr Staff costs (5000) " + KES(tt.employerCost) + "; Cr Net salaries payable (2250) " + KES(tt.net) + ", PAYE (2200) " + KES(tt.paye) + ", NSSF (2210) " + KES(tt.nssfEe + tt.nssfEr) + ", SHIF (2220) " + KES(tt.shif) + " and Housing levy (2230) " + KES(tt.ahlEe + tt.ahlEr) + ".</span></div>" +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Staff</th><th class="num">Gross</th><th class="num">NSSF</th><th class="num">SHIF</th><th class="num">Housing</th><th class="num">PAYE</th><th class="num">Net</th><th class="num">Employer cost</th></tr></thead><tbody>' + rows +
      '<tr><td><b>Total</b></td><td class="num strong">' + KES(tt.gross) + '</td><td class="num strong">' + KES(tt.nssfEe) + '</td><td class="num strong">' + KES(tt.shif) + '</td><td class="num strong">' + KES(tt.ahlEe) + '</td><td class="num strong">' + KES(tt.paye) + '</td><td class="num strong">' + KES(tt.net) + '</td><td class="num strong">' + KES(tt.employerCost) + "</td></tr></tbody></table></div>" +
      '<p class="lerp-meta" style="margin-top:10px">' + ic("info", 12) + " Simplified illustrative rates — see the footnote on the HR &amp; payroll page. Payroll for " + h(monthTitle(month)) + " · " + fmtD(TODAY_ISO) + ".</p>";
    openModal("Run payroll · " + monthTitle(month), body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="payroll-confirm">' + ic("check", 13) + " Post payroll · " + KES(tt.employerCost) + "</button>", true);
  }
  async function confirmPayroll() {
    if (!can("payroll.edit")) { toast("Payroll role needed", "Switch role to run payroll.", "warn"); return; }
    const month = monthKey(TODAY, 0);
    if (runForMonth(month)) { toast("Already processed", monthTitle(month) + " payroll has already been run.", "info"); return; }
    const lines = payrollLines();
    if (!lines.length) return;
    const tt = payrollTotals(lines);
    const run = { id: "PAY-" + month, month, date: TODAY_ISO, status: "posted", paidAt: "", by: actor().staff.slug, lines, totals: tt, journalId: "", payJournalId: "" };
    const j = postJournal(TODAY_ISO, "Payroll — " + month + " (" + lines.length + " staff)", run.id, "Payroll", [
      ["5000", tt.employerCost, 0], ["2250", 0, tt.net], ["2200", 0, tt.paye], ["2210", 0, tt.nssfEe + tt.nssfEr], ["2220", 0, tt.shif], ["2230", 0, tt.ahlEe + tt.ahlEr]
    ]);
    if (!j) { toast("Journal did not balance", "Payroll was not posted.", "error"); return; }
    run.journalId = j.id;
    state.payroll.runs.push(run);
    save();
    await audit("Payroll posted", run.id + " · gross " + KES(tt.gross) + " · net " + KES(tt.net) + " · journal " + j.id + " · " + lines.length + " staff");
    closeModal(); render();
    toast("Payroll posted", monthTitle(month) + " · employer cost " + KES(tt.employerCost) + " · journal " + j.id);
  }
  async function payPayroll(runId) {
    if (!can("payroll.edit")) { toast("Payroll role needed", "Switch role to pay salaries.", "warn"); return; }
    const run = (state.payroll.runs || []).find(r => r.id === runId);
    if (!run) return;
    if (run.status === "paid") { toast("Already paid", monthTitle(run.month) + " net salaries have been paid.", "info"); return; }
    const t = run.totals || payrollTotals(run.lines || []);
    const j = postJournal(TODAY_ISO, "Net salaries paid — " + run.month, run.id, "Payroll", [["2250", t.net, 0], ["1010", 0, t.net]]);
    if (!j) { toast("Journal did not balance", "Payment was not posted.", "error"); return; }
    run.status = "paid";
    run.paidAt = TODAY_ISO;
    run.payJournalId = j.id;
    save();
    await audit("Payroll paid", run.id + " · net " + KES(t.net) + " from operating bank · journal " + j.id);
    render();
    if (state.view === "hr") openPayrollRun(run.id);
    toast("Net salaries paid", monthTitle(run.month) + " · " + KES(t.net) + " · journal " + j.id);
  }
  function openPayrollRun(runId) {
    const run = (state.payroll.runs || []).find(r => r.id === runId);
    if (!run) return;
    const lines = run.lines || [];
    const t = run.totals || payrollTotals(lines);
    const rows = lines.map(l => '<tr><td><div class="cell-title">' + h(l.name) + '</div><div class="cell-sub">' + h(branchName(l.branch)) + "</div></td>" +
      '<td class="num">' + KES(l.gross) + '</td><td class="num">' + KES(l.nssfEe) + '</td><td class="num">' + KES(l.shif) + '</td><td class="num">' + KES(l.ahlEe) + '</td><td class="num">' + KES(l.paye) + '</td><td class="num strong">' + KES(l.net) + "</td></tr>").join("");
    const body = '<div class="lerp-dl">' +
      "<div><span>Run</span><b>" + h(run.id) + "</b></div><div><span>Period</span><b>" + h(monthTitle(run.month)) + "</b></div>" +
      "<div><span>Status</span><b>" + (run.status === "paid" ? badge("Paid", "em") : badge("Posted · net salaries payable", "amber")) + "</b></div><div><span>Run date</span><b>" + fmtD(run.date) + "</b></div>" +
      "<div><span>Accrual journal</span><b>" + (run.journalId ? h(run.journalId) : "—") + "</b></div><div><span>Payment journal</span><b>" + (run.payJournalId ? h(run.payJournalId) : "—") + "</b></div>" +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("users", 12) + "Payroll lines (" + lines.length + " staff)</div>" +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Staff</th><th class="num">Gross</th><th class="num">NSSF</th><th class="num">SHIF</th><th class="num">Housing</th><th class="num">PAYE</th><th class="num">Net pay</th></tr></thead><tbody>' + rows +
      '<tr><td><b>Total</b></td><td class="num strong">' + KES(t.gross) + '</td><td class="num strong">' + KES(t.nssfEe) + '</td><td class="num strong">' + KES(t.shif) + '</td><td class="num strong">' + KES(t.ahlEe) + '</td><td class="num strong">' + KES(t.paye) + '</td><td class="num strong">' + KES(t.net) + "</td></tr></tbody></table></div>" +
      '<p class="lerp-meta" style="margin-top:10px">' + ic("info", 12) + " Simplified illustrative Kenyan statutory model — not tax advice. Employer cost " + KES(t.employerCost) + " including employer NSSF " + KES(t.nssfEr) + " and housing levy " + KES(t.ahlEr) + ".</p>";
    const foot = [];
    if (can("payroll.edit") && run.status !== "paid") foot.push('<button type="button" class="btn btn-solid btn-sm" data-act="payroll-pay" data-id="' + h(run.id) + '">' + ic("bank", 13) + " Pay net salaries · " + KES(t.net) + "</button>");
    foot.push('<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Close</button>');
    openModal("Payroll run · " + monthTitle(run.month), body, foot.join(""), true);
  }

  /* ============================================================
     BRANCHES
     ============================================================ */
  function branchStats(b) {
    const staff = state.staff.filter(s => s.branch === b.id && s.slug);
    const matters = state.matters.filter(m => m.branch === b.id && !isWalled(m));
    const invs = state.invoices.filter(i => !walledInv(i) && ((i.branch || (matter(i.matterId) || {}).branch || "br1") === b.id));
    const billed = invs.filter(i => i.status === "issued").reduce((s, i) => s + invTotals(i).total, 0);
    const collected = invs.reduce((s, i) => s + invTotals(i).paid, 0);
    const outstanding = invs.filter(i => i.status === "issued").reduce((s, i) => s + invTotals(i).balance, 0);
    const mids = matters.map(m => m.id);
    const wip = (state.timeEntries || []).filter(e => e.billable && !e.billed && !isWalled(matter(e.matterId)) && mids.indexOf(e.matterId) !== -1).reduce((s, e) => s + timeValue(e), 0) +
      (state.expenses || []).filter(e => e.billable && !e.billed && !isWalled(matter(e.matterId)) && mids.indexOf(e.matterId) !== -1).reduce((s, e) => s + e.amount, 0);
    return { staff, matters, invs, billed, collected, outstanding, wip, open: matters.filter(m => m.stage !== "Closed").length };
  }
  function viewBranches() {
    if (!canView("branches")) return topBlock("Branches", "", "") + lockMsg("Your role does not include branches. Switch to the accountant, a partner or the managing partner.");
    const canEdit = can("branch.manage");
    const branches = state.branches || [];
    const stats = branches.map(b => ({ b, s: branchStats(b) }));
    const totBilled = stats.reduce((s, x) => s + x.s.billed, 0);
    const totCol = stats.reduce((s, x) => s + x.s.collected, 0);
    const totOut = stats.reduce((s, x) => s + x.s.outstanding, 0);
    const totWip = stats.reduce((s, x) => s + x.s.wip, 0);
    const cards = stats.map(x =>
      '<div class="lerp-staff-card"><div class="row between gap-8" style="align-items:center"><span class="lerp-li-ic">' + ic("map-pin", 15) + "</span>" + badge(x.b.city || "Kenya", "sky") + "</div>" +
      "<b>" + h(x.b.name) + "</b><span>" + h(x.b.address || "") + "</span>" +
      '<span class="lerp-meta">' + ic("user", 11) + " Manager " + h(staffLabel(x.b.manager)) + " · opened " + h(x.b.opened || "—") + "</span>" +
      '<div class="lerp-totals" style="margin-top:8px">' +
        '<div class="lerp-total-row"><span>Staff · open matters</span><b>' + x.s.staff.length + " · " + x.s.open + "</b></div>" +
        '<div class="lerp-total-row"><span>Billed</span><b>' + KES(x.s.billed) + "</b></div>" +
        '<div class="lerp-total-row"><span>Collected</span><b>' + KES(x.s.collected) + "</b></div>" +
        '<div class="lerp-total-row"><span>Outstanding</span><b>' + KES(x.s.outstanding) + "</b></div>" +
        '<div class="lerp-total-row"><span>Unbilled WIP</span><b>' + KES(x.s.wip) + "</b></div>" +
      "</div></div>").join("");
    const rows = stats.map(x => '<tr><td><div class="cell-title">' + h(x.b.name) + '</div><div class="cell-sub">' + h(x.b.city || "") + " · " + h(x.b.address || "") + "</div></td>" +
      "<td>" + h(staffLabel(x.b.manager)) + '</td><td class="num">' + x.s.staff.length + '</td><td class="num">' + x.s.matters.length + '</td><td class="num">' + KES(x.s.billed) + '</td><td class="num">' + KES(x.s.collected) + '</td><td class="num">' + KES(x.s.outstanding) + '</td><td class="num">' + KES(x.s.wip) + "</td></tr>").join("");
    return topBlock("Branches", "Every office, its people and its book of business — matters, invoices and work in progress are tagged to the branch that owns them.",
      canEdit ? '<button type="button" class="btn btn-solid btn-sm" data-act="branch-new">' + ic("plus", 13) + " New branch</button>" : "") +
      '<div class="lerp-kpis">' +
        kpi("map-pin", "Offices", String(branches.length), state.staff.filter(s => s.slug).length + " staff across " + branches.map(b => b.city || b.name).join(" · ")) +
        kpi("briefcase", "Open matters", String(stats.reduce((s, x) => s + x.s.open, 0)), "Across all branches") +
        kpi("receipt", "Billed · issued invoices", KES(totBilled), "Collected " + KES(totCol) + " · outstanding " + KES(totOut)) +
        kpi("clock", "Unbilled WIP", KES(totWip), "Time and expenses not yet invoiced") +
      "</div>" +
      '<div class="lerp-staff" style="margin-top:14px">' + cards + "</div>" +
      '<div class="lerp-sec-title">' + ic("chart", 12) + "Branch performance</div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr><th>Branch</th><th>Manager</th><th class="num">Staff</th><th class="num">Matters</th><th class="num">Billed</th><th class="num">Collected</th><th class="num">Outstanding</th><th class="num">Unbilled WIP</th></tr></thead><tbody>' + rows +
      '<tr><td><b>Total</b></td><td></td><td class="num strong">' + stats.reduce((s, x) => s + x.s.staff.length, 0) + '</td><td class="num strong">' + stats.reduce((s, x) => s + x.s.matters.length, 0) + '</td><td class="num strong">' + KES(totBilled) + '</td><td class="num strong">' + KES(totCol) + '</td><td class="num strong">' + KES(totOut) + '</td><td class="num strong">' + KES(totWip) + "</td></tr>" +
      "</tbody></table></div></div>";
  }
  function openNewBranch() {
    if (!can("branch.manage")) { toast("Read-only role", "Only the accountant, a partner or the managing partner can add branches.", "warn"); return; }
    const body = '<div class="lerp-form-grid">' +
      '<div class="field"><label class="label" for="nbName">Branch name</label><input class="input" id="nbName" placeholder="e.g. Kisumu office"></div>' +
      '<div class="field"><label class="label" for="nbCity">City / town</label><input class="input" id="nbCity" placeholder="e.g. Kisumu"></div>' +
      '<div class="field span2"><label class="label" for="nbAddress">Address <small>optional</small></label><input class="input" id="nbAddress" placeholder="e.g. Mega Plaza, Oginga Odinga Street"></div>' +
      '<div class="field"><label class="label" for="nbManager">Branch manager</label><select class="select" id="nbManager">' + staffOpts(actor().staff.slug) + "</select></div>" +
      '<div class="field"><label class="label" for="nbOpened">Opened (year)</label><input class="input" id="nbOpened" type="number" min="1990" max="2100" value="' + new Date().getFullYear() + '"></div>' +
      "</div>";
    openModal("New branch", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="branch-create">' + ic("check", 13) + " Add branch</button>", true);
  }
  async function createBranch() {
    if (!can("branch.manage")) { toast("Read-only role", "Switch role to add branches.", "warn"); return; }
    const name = ($("#nbName").value || "").trim();
    if (!name) { toast("Name needed", "Give the branch a name.", "warn"); $("#nbName").focus(); return; }
    if ((state.branches || []).some(b => b.name.toLowerCase() === name.toLowerCase())) { toast("Branch already exists", name + " is already on the list.", "warn"); return; }
    const id = "br" + (state.seq.branch++);
    const b = { id, name, city: ($("#nbCity").value || "").trim(), address: ($("#nbAddress").value || "").trim(), opened: String(($("#nbOpened").value || new Date().getFullYear())).trim(), manager: $("#nbManager").value };
    state.branches.push(b);
    save();
    await audit("Branch added", id + " · " + name + (b.city ? " · " + b.city : "") + " · manager " + staffLabel(b.manager));
    closeModal();
    render();
    toast("Branch added", name + " · " + (b.city || "Kenya"));
  }

  /* ============================================================
     TEAM & ROLES
     ============================================================ */
  function setRole(role) {
    if (!ROLES[role]) return;
    state.uiRole = role;
    if (!canView(state.view)) state.view = "dashboard";
    save();
    render();
    toast("Viewing as " + ROLES[role].name, ROLES[role].note, "info");
  }
  function viewTeam() {
    const isMp = state.uiRole === "mp";
    const cards = state.staff.map(s => {
      const r = ROLES[s.role] || ROLES.clerk;
      const tone = s.role === "mp" ? "em" : s.role === "partner" ? "sky" : s.role === "accountant" ? "sand" : "mute";
      return '<div class="lerp-staff-card"><div class="row between gap-8" style="align-items:center">' + av(s.name) + badge(r.name, tone) + "</div>" +
        "<b>" + h(s.name) + "</b><span>" + h(s.email) + "</span><span>At the firm since " + h(s.since || "—") + "</span>" +
        '<div class="row">' + '<button type="button" class="btn btn-line btn-xs" data-act="view-as" data-role="' + s.role + '">' + ic("eye", 12) + " View as " + h(r.name) + "</button></div></div>";
    }).join("");

    const matrix = '<div class="lerp-sec-title">' + ic("shield", 12) + "Permission matrix</div>" +
      '<div class="panel lerp-panel"><div class="table-wrap"><table class="table"><thead><tr><th>Capability</th>' + ROLE_ORDER.map(r => "<th>" + h(ROLES[r].name) + "</th>").join("") + "</tr></thead><tbody>" +
      PERM_ROWS.map(row => "<tr><td>" + h(row.label) + "</td>" + ROLE_ORDER.map(r => "<td>" + (roleCan(r, row.perm) ? '<span class="lerp-yes" title="Allowed">' + ic("check", 14) + "</span>" : '<span class="lerp-no" title="Not allowed">—</span>') + "</td>").join("") + "</tr>").join("") +
      "</tbody></table></div></div>";

    const invite = isMp
      ? '<div class="lerp-sec-title">' + ic("user", 12) + "Invite a team member</div>" +
        '<div class="panel lerp-panel"><div class="panel-body"><div class="lerp-form-grid">' +
          '<div class="field"><label class="label" for="ivName">Full name</label><input class="input" id="ivName" placeholder="e.g. Faith Wambui"></div>' +
          '<div class="field"><label class="label" for="ivEmail">Work email</label><input class="input" id="ivEmail" type="email" placeholder="name@wanjiru.co.ke"></div>' +
          '<div class="field"><label class="label" for="ivRole">Role</label><select class="select" id="ivRole">' + optList(ROLE_ORDER.map(r => [r, ROLES[r].name]), "advocate") + "</select></div>" +
          '<div class="field" style="justify-content:flex-end;display:flex;align-items:flex-end"><button type="button" class="btn btn-solid btn-sm" data-act="invite-staff">' + ic("plus", 13) + " Add to firm</button></div>" +
        '</div><p class="lerp-meta" style="margin-top:10px">This demo adds the member to the local firm directory only — no invitation email is sent.</p></div></div>'
      : '<div style="margin-top:14px">' + lockMsg("Adding team members is reserved for the managing partner. Switch the preview role in the sidebar to the managing partner.") + "</div>";

    return topBlock("Team & roles", "Who is at the firm, what each role is allowed to do across the workspace, and who you are previewing as.",
      isMp ? "" : "") +
      '<div class="lerp-staff">' + cards + "</div>" +
      matrix + invite;
  }
  function inviteStaff() {
    if (state.uiRole !== "mp") { toast("Managing partner only", "Switch the preview role to the managing partner to add team members.", "warn"); return; }
    const name = ($("#ivName").value || "").trim();
    const email = ($("#ivEmail").value || "").trim();
    const role = $("#ivRole").value;
    if (!name) { toast("Name needed", "Enter the team member's full name.", "warn"); $("#ivName").focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast("Work email needed", "Enter a valid work email address.", "warn"); $("#ivEmail").focus(); return; }
    if (state.staff.some(s => (s.email || "").toLowerCase() === email.toLowerCase())) { toast("Already on the team", email + " is already in the firm directory.", "warn"); return; }
    let slug = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "") || "member";
    while (state.staff.some(s => s.slug === slug)) slug += "2";
    const s = { id: "st" + state.seq.staff++, slug, name, role, email, since: String(new Date().getFullYear()) };
    state.staff.push(s);
    save();
    audit("Team member added", name + " · " + ROLES[role].name + " · " + email);
    render();
    toast("Team member added", name + " · " + ROLES[role].name);
  }

  /* ============================================================
     INTEGRATIONS
     ============================================================ */
  function viewIntegrations() {
    const canEdit = can("settings.edit");
    const cards = Object.keys(state.integrations).map(k => {
      const it = state.integrations[k];
      const stat = it.soon ? badge("Coming soon", "mute") : it.on ? badge("Connected", "em") : badge("Not connected", "mute");
      const btn = it.soon || !canEdit ? ""
        : '<button type="button" class="btn ' + (it.on ? "btn-line" : "btn-solid") + ' btn-xs" data-act="int-toggle" data-key="' + k + '">' + (it.on ? "Disconnect" : "Connect") + "</button>";
      const openAI = k === "claude" && it.on && can("ai.use") ? '<button type="button" class="btn btn-ghost btn-xs" data-act="go" data-view="ai">Open AI legal ops ' + ic("arrow-right", 11) + "</button>" : "";
      return '<div class="lerp-int-card"><div class="row between gap-8" style="align-items:center"><span class="lerp-li-ic">' + ic(it.icon || "layers", 15) + "</span>" + stat + "</div>" +
        "<h4>" + h(it.name) + "</h4><p>" + h(it.desc) + "</p>" +
        '<div class="row">' + btn + openAI + "</div></div>";
    }).join("");

    const et = state.firm;
    const etimsForm = '<div class="lerp-sec-title">' + ic("receipt", 12) + "KRA eTIMS settings</div>" +
      '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">eTIMS filing details</div><div class="panel-sub">Used to stamp issued invoices with a control number and QR payload</div></div>' + (et.etimsEnabled ? badge("eTIMS enabled", "em") : badge("eTIMS off", "rose")) + "</div>" +
      '<div class="panel-body"><div class="lerp-form-grid">' +
        '<div class="field"><label class="label" for="kraPin">Firm KRA PIN</label><input class="input" id="kraPin" value="' + h(et.kraPin) + '"' + (canEdit ? "" : " disabled") + "></div>" +
        '<div class="field"><label class="label" for="etimsBranch">Branch code</label><input class="input" id="etimsBranch" value="' + h(et.etimsBranch || "00") + '"' + (canEdit ? "" : " disabled") + "></div>" +
        '<div class="field"><label class="label" for="etimsDevice">Device / till serial</label><input class="input" id="etimsDevice" value="' + h(et.etimsDevice || "") + '"' + (canEdit ? "" : " disabled") + "></div>" +
        '<div class="field"><label class="label" for="etimsEnabled">File invoices automatically</label><select class="select" id="etimsEnabled"' + (canEdit ? "" : " disabled") + ">" + optList([["1", "Yes — enabled"], ["0", "No — switched off"]], et.etimsEnabled ? "1" : "0") + "</select></div>" +
      "</div>" +
      (canEdit ? '<div style="margin-top:12px"><button type="button" class="btn btn-solid btn-sm" data-act="save-etims">' + ic("check", 13) + " Save eTIMS settings</button></div>" : '<p class="lerp-meta" style="margin-top:10px">Only a partner or the managing partner can change integration settings.</p>') +
      "</div></div>";

    return topBlock("Integrations", "Connect the practice to the rails it runs on — M-PESA, KRA eTIMS, email and calendars, accounting and AI. Toggle a connection to see what the workspace does with it.", "") +
      '<div class="lerp-staff" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + cards + "</div>" +
      etimsForm;
  }
  async function toggleIntegration(key) {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change integrations.", "warn"); return; }
    const it = state.integrations[key];
    if (!it || it.soon) return;
    it.on = !it.on;
    if (key === "etims") state.firm.etimsEnabled = it.on;
    save();
    await audit("Integration " + (it.on ? "connected" : "disconnected"), it.name);
    render();
    toast(it.on ? it.name + " connected" : it.name + " disconnected", it.on ? "Events will now flow to " + it.name + "." : "No further events will be sent to " + it.name + ".", it.on ? "success" : "info");
  }
  async function saveEtims() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change eTIMS settings.", "warn"); return; }
    const pin = ($("#kraPin").value || "").trim().toUpperCase();
    if (!/^[A-Z]\d{9}[A-Z]$/.test(pin)) { toast("Check the KRA PIN", "A KRA PIN is a letter, nine digits and a letter, e.g. P051234567X.", "warn"); $("#kraPin").focus(); return; }
    state.firm.kraPin = pin;
    state.firm.etimsBranch = ($("#etimsBranch").value || "00").trim() || "00";
    state.firm.etimsDevice = ($("#etimsDevice").value || "").trim();
    const en = $("#etimsEnabled").value === "1";
    state.firm.etimsEnabled = en;
    if (state.integrations.etims) state.integrations.etims.on = en;
    save();
    await audit("eTIMS settings updated", "PIN " + pin + " · branch " + state.firm.etimsBranch + " · device " + state.firm.etimsDevice + " · " + (en ? "enabled" : "switched off"));
    render();
    toast("eTIMS settings saved", "PIN " + pin + " · " + (en ? "issued invoices can be stamped" : "eTIMS filing is switched off"));
  }

  /* ============================================================
     DATA MIGRATION
     ============================================================ */
  const MIG_ENTITIES = {
    clients: { label: "Clients", cols: ["name", "type", "contact", "email", "phone", "kra", "address"] },
    trust: { label: "Trust ledger", cols: ["date", "client", "type", "description", "amount", "reference"] }
  };
  let migDraft = { entity: "clients", raw: "", preview: null, fileName: "" };

  function parseCSV(text) {
    const rows = [];
    let row = [], cur = "", inQ = false;
    const src = String(text || "").replace(/\r\n?/g, "\n");
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQ) {
        if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
        else cur += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n") {
        row.push(cur); cur = "";
        if (row.some(c => c.trim() !== "")) rows.push(row.map(c => c.trim()));
        row = [];
      } else cur += ch;
    }
    row.push(cur);
    if (row.some(c => c.trim() !== "")) rows.push(row.map(c => c.trim()));
    return rows;
  }
  function migTemplate() {
    const e = MIG_ENTITIES[migDraft.entity];
    const sampleRow = migDraft.entity === "clients"
      ? ["Acme Traders Ltd", "Corporate", "Jane Wanjiku", "jane@acmetraders.co.ke", "+254 722 000 111", "P051000111Z", "Industrial Area, Nairobi"]
      : [TODAY_ISO, state.clients[0].name, "Receipt", "Retainer — new matter", "50000", "Bank transfer"];
    ZS.downloadFile("bora-lawerp-" + migDraft.entity + "-template.csv", csv([e.cols, sampleRow]), "text/csv;charset=utf-8");
  }
  function migSample() {
    migDraft.raw = migDraft.entity === "clients"
      ? csv([
          ["name", "type", "contact", "email", "phone", "kra", "address"],
          ["Acme Traders Ltd", "Corporate", "Jane Wanjiku", "jane@acmetraders.co.ke", "+254 722 000 111", "P051000111Z", "Industrial Area, Nairobi"],
          ["Peter Kamande", "Individual", "Peter Kamande", "p.kamande@gmail.com", "+254 711 222 333", "", "Thika, Kiambu"],
          ["Acme Traders Ltd", "Corporate", "Jane Wanjiku", "jane@acmetraders.co.ke", "+254 722 000 111", "", ""],
          ["", "Individual", "No Name", "", "", "", ""]
        ])
      : csv([
          ["date", "client", "type", "description", "amount", "reference"],
          [TODAY_ISO, state.clients[0].name, "Receipt", "Retainer — conveyance", "60000", "Bank transfer"],
          [TODAY_ISO, state.clients[0].name, "Payment", "Fees transfer to office", "15000", "Office transfer"],
          [TODAY_ISO, "Unknown Client Ltd", "Receipt", "Retainer", "20000", "M-PESA"],
          [TODAY_ISO, state.clients[0].name, "Receipt", "Bad row — no amount", "0", "Cash"]
        ]);
    migDraft.preview = null;
    migDraft.fileName = "Sample data";
    render();
    toast("Sample loaded", MIG_ENTITIES[migDraft.entity].label + " sample with valid, duplicate and invalid rows — click Validate rows.", "info");
  }
  function migValidate() {
    const el = $("#migRaw");
    if (el) migDraft.raw = el.value;
    const text = migDraft.raw || "";
    if (!text.trim()) { toast("Nothing to validate", "Paste CSV rows, load the sample or choose a file.", "warn"); return; }
    const entity = migDraft.entity;
    const rows = parseCSV(text);
    if (rows.length < 2) { toast("Need a header and rows", "The first row must hold the column names, followed by at least one data row.", "warn"); return; }
    const header = rows[0].map(x => x.toLowerCase().replace(/[^a-z]/g, ""));
    const need = entity === "clients" ? ["name"] : ["client", "type", "amount"];
    const missing = need.filter(c => header.indexOf(c) === -1);
    if (missing.length) { toast("Missing columns", "The header must include: " + missing.join(", ") + ". Download the template to see the expected format.", "error"); return; }
    const idx = name => header.indexOf(name);
    const seen = new Set();
    const existingClients = new Set(state.clients.map(c => c.name.trim().toLowerCase()));
    const items = rows.slice(1).map((r, n) => {
      const line = n + 2;
      const get = name => idx(name) >= 0 ? String(r[idx(name)] || "").trim() : "";
      let ok = true, error = "", data = {};
      if (entity === "clients") {
        const name = get("name");
        data = { name, type: get("type") || "Corporate", contact: get("contact") || name, email: get("email"), phone: get("phone"), kra: get("kra").toUpperCase(), address: get("address") };
        if (!name) { ok = false; error = "Client name is required"; }
        else if (existingClients.has(name.toLowerCase())) { ok = false; error = "A client with this name already exists"; }
        else if (seen.has(name.toLowerCase())) { ok = false; error = "Duplicate of an earlier row in this file"; }
        else if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { ok = false; error = "Email address looks invalid"; }
        if (name && !existingClients.has(name.toLowerCase())) seen.add(name.toLowerCase());
      } else {
        const cname = get("client");
        const match = state.clients.find(c => c.name.trim().toLowerCase() === cname.toLowerCase());
        const rawType = get("type").toLowerCase();
        const type = rawType === "payment" ? "Payment" : "Receipt";
        const amount = Math.round(Number(get("amount").replace(/[,\s]/g, "")) || 0);
        const date = get("date") || TODAY_ISO;
        const desc = get("description") || "Imported " + type.toLowerCase();
        data = { date, clientId: match ? match.id : "", clientName: cname, type, desc, amount, ref: get("reference") || "Imported" };
        if (!cname) { ok = false; error = "Client name is required"; }
        else if (!match) { ok = false; error = "Client “" + cname + "” is not on the client list — import clients first"; }
        else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(parseISO(date).getTime())) { ok = false; error = "Date must be in YYYY-MM-DD format"; }
        else if (amount <= 0) { ok = false; error = "Amount must be more than zero"; }
        else if (rawType !== "receipt" && rawType !== "payment") { ok = false; error = "Type must be Receipt or Payment"; }
        else if (type === "Payment" && amount > clientBalance(match.id)) { ok = false; error = "Payment of " + KES(amount) + " exceeds " + match.name + "'s trust balance of " + KES(clientBalance(match.id)) + " — it would overdraw the ledger"; }
        else {
          const key = [date, match.id, type, amount, desc.toLowerCase()].join("|");
          if (seen.has(key)) { ok = false; error = "Duplicate of an earlier row in this file"; }
          else seen.add(key);
        }
      }
      return { line, ok, error, data, raw: r };
    });
    const valid = items.filter(x => x.ok).length;
    migDraft.preview = { items, valid, invalid: items.length - valid, entity };
    render();
    toast("Validation complete", valid + " ready to import · " + (items.length - valid) + " row" + (items.length - valid === 1 ? "" : "s") + " rejected", valid ? "success" : "warn");
  }
  function migPreviewHTML() {
    const p = migDraft.preview;
    if (!p) return '<div class="lerp-empty">Nothing validated yet. Load the sample, paste CSV or choose a file, then click Validate rows.</div>';
    const cols = p.entity === "clients" ? ["Name", "Type", "Contact", "Email", "Phone"] : ["Date", "Client", "Type", "Description", "Amount"];
    const vals = d => p.entity === "clients"
      ? [d.name, d.type, d.contact, d.email, d.phone]
      : [d.date, d.clientName, d.type, d.desc, d.amount ? KES(d.amount) : ""];
    return '<div class="row between wrap gap-8" style="margin-bottom:10px"><div class="row gap-8 wrap">' + badge(p.valid + " ready to import", p.valid ? "em" : "mute") + badge(p.invalid + " rejected", p.invalid ? "rose" : "mute") + "</div>" +
      '<button type="button" class="btn btn-solid btn-sm" data-act="mig-import"' + (p.valid ? "" : " disabled") + ">" + ic("upload", 13) + " Import " + p.valid + " row" + (p.valid === 1 ? "" : "s") + "</button></div>" +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Line</th><th>Check</th>' + cols.map(c => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>" +
      p.items.map(x => "<tr><td class=\"num\">" + x.line + "</td><td>" + (x.ok ? badge("Valid", "em") : badge("Rejected", "rose")) + (x.ok ? "" : '<div class="cell-sub" style="color:var(--rose)">' + h(x.error) + "</div>") + "</td>" +
        vals(x.data).map(v => "<td>" + h(v == null ? "" : String(v)) + "</td>").join("") + "</tr>").join("") +
      "</tbody></table></div>";
  }
  async function migImport() {
    if (!can("migrate.run")) { toast("Read-only role", "Switch to the accountant, a partner or the managing partner to run imports.", "warn"); return; }
    const p = migDraft.preview;
    if (!p || !p.valid) { toast("Nothing to import", "Validate the file and fix the rejected rows first.", "warn"); return; }
    const entity = p.entity;
    const source = migDraft.fileName || "Pasted CSV";
    let imported = 0;
    if (entity === "clients") {
      p.items.filter(x => x.ok).forEach(x => {
        const d = x.data;
        state.clients.push({ id: "c" + state.seq.client++, name: d.name, type: d.type, contact: d.contact || d.name, email: d.email, phone: d.phone, kra: d.kra || "", since: TODAY_ISO, address: d.address || "" });
        imported++;
      });
    } else {
      for (const x of p.items.filter(y => y.ok)) {
        const d = x.data;
        const id = "TR-" + String(state.seq.trust++).padStart(4, "0");
        state.trust.txs.push({ id, date: d.date, client: d.clientId, type: d.type, desc: d.desc, amount: d.amount, ref: d.ref, cleared: true });
        if (d.type === "Receipt") postJournal(d.date, "Imported trust receipt — " + d.desc, id, "Trust receipt", [["1000", d.amount], ["2000", 0, d.amount]]);
        else postJournal(d.date, "Imported trust payment — " + d.desc, id, "Trust payment", [["2000", d.amount], ["1000", 0, d.amount]]);
        save();
        await audit(d.type === "Receipt" ? "Trust receipt (imported)" : "Trust payment (imported)", id + " · " + KES(d.amount) + " for " + clientName(d.clientId));
        imported++;
      }
    }
    const batch = { id: "MIG-" + String(state.migrations.length + 1).padStart(3, "0"), at: stamp(TODAY_ISO), entity, imported, rejected: p.invalid, by: actor().staff.slug, source };
    state.migrations.unshift(batch);
    save();
    await audit("Data migration completed", batch.id + " · " + imported + " " + (entity === "clients" ? "clients" : "trust transactions") + " imported from " + source + " · " + p.invalid + " rejected");
    migDraft = { entity: migDraft.entity, raw: "", preview: null, fileName: "" };
    render();
    toast("Import complete", batch.id + " · " + imported + " row" + (imported === 1 ? "" : "s") + " imported" + (p.invalid ? " · " + p.invalid + " rejected" : ""));
  }
  function viewMigration() {
    if (!can("migrate.run")) return topBlock("Data migration", "Bring clients and trust ledger balances across from another system.", "") +
      lockMsg("Your role cannot run imports. Switch to the accountant, a partner or the managing partner.");
    const ent = migDraft.entity;
    const batchRows = state.migrations.length
      ? state.migrations.map(b => '<div class="lerp-li"><span class="lerp-li-ic sky">' + ic("database", 14) + '</span><div class="lerp-li-main"><b>' + h(b.id) + " · " + h(MIG_ENTITIES[b.entity].label) + " · " + b.imported + " imported" + (b.rejected ? " · " + b.rejected + " rejected" : "") + "</b><span>" + h(b.source) + " · " + h(staffLabel(b.by)) + " · " + h(b.at) + '</span></div><div class="lerp-li-side">' + badge("Complete", "em") + "</div></div>").join("")
      : '<div class="lerp-empty">No imports yet. Validate a file and import the accepted rows — the batch will be listed here.</div>';

    return topBlock("Data migration", "Move clients and trust ledger balances across from a spreadsheet or another practice system. Every row is validated before anything is written, and accepted trust rows post their own journals and audit entries.", "") +
      '<div class="lerp-grid lerp-grid-2-1" style="margin-top:0">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Import file</div><div class="panel-sub">CSV with a header row · importing ' + h(MIG_ENTITIES[ent].label) + '</div></div>' +
          '<select class="select lerp-filter" id="migEntity" aria-label="What to import" style="height:34px">' + optList(Object.keys(MIG_ENTITIES).map(k => [k, MIG_ENTITIES[k].label]), ent) + "</select></div>" +
          '<div class="panel-body">' +
            '<div class="lerp-toolbar" style="margin-bottom:10px"><div class="lerp-toolbar-left">' +
              '<button type="button" class="btn btn-line btn-sm" data-act="mig-sample">' + ic("file", 13) + " Load sample</button>" +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="mig-template">' + ic("download", 13) + " Template CSV</button>" +
            "</div></div>" +
            '<div class="field"><label class="label" for="migFile">Or choose a CSV file <small>read in the browser — nothing is uploaded</small></label><input class="input" id="migFile" type="file" accept=".csv,text/csv" style="padding:8px 10px;height:auto"></div>' +
            '<div class="field" style="margin-top:10px"><label class="label" for="migRaw">CSV rows</label><textarea class="textarea" id="migRaw" rows="7" spellcheck="false" style="font-family:var(--mono);font-size:11px" placeholder="' + h(MIG_ENTITIES[ent].cols.join(",")) + '">' + h(migDraft.raw) + "</textarea></div>" +
            '<p class="lerp-meta" style="margin-top:6px">Expected columns: <span class="lerp-hash" style="white-space:normal">' + h(MIG_ENTITIES[ent].cols.join(", ")) + "</span></p>" +
            '<div class="row gap-8 wrap" style="margin-top:12px"><button type="button" class="btn btn-solid btn-sm" data-act="mig-validate">' + ic("shield", 13) + " Validate rows</button></div>" +
          "</div></div>" +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Batch history</div><div class="panel-sub">Completed imports</div></div><span class="badge badge-mute">' + state.migrations.length + " batch" + (state.migrations.length === 1 ? "" : "es") + "</span></div>" +
          '<div class="lerp-list">' + batchRows + "</div></div>" +
      "</div>" +
      '<div class="lerp-sec-title">' + ic("check-circle", 12) + "Validation preview</div>" +
      '<div class="panel lerp-panel"><div class="panel-body" id="migPreview">' + migPreviewHTML() + "</div></div>";
  }

  /* ============================================================
     SETTINGS
     ============================================================ */
  function secRow(icon, title, sub) {
    return '<div class="lerp-li"><span class="lerp-li-ic">' + ic(icon, 14) + '</span><div class="lerp-li-main"><b>' + h(title) + "</b><span>" + h(sub) + "</span></div></div>";
  }
  /* ---------- two-factor authentication (workspace side) ---------- */
  const TFA_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let tfaPlainCodes = null;
  let pendingMfaAudit = null;
  function tfaCfg() {
    if (!state.security) state.security = {};
    if (!state.security.twofa) state.security.twofa = { enabled: false, secret: "", pendingSecret: "", backupCodes: [], enabledAt: "", lastVerifiedAt: "", method: "", lastSignInAt: "" };
    return state.security.twofa;
  }
  function fmtSecret(sec) { return String(sec || "").replace(/(.{4})(?=.)/g, "$1 "); }
  function otpauthUri(secret, email) {
    return "otpauth://totp/" + encodeURIComponent("Bora Law ERP:" + (email || "workspace")) + "?secret=" + secret +
      "&issuer=" + encodeURIComponent("Bora Law ERP") + "&algorithm=SHA1&digits=6&period=30";
  }
  function genBackupCodes(n) {
    const out = [];
    for (let i = 0; i < (n || 10); i++) {
      let s = "";
      for (let j = 0; j < 8; j++) s += TFA_ALPHABET[Math.floor(Math.random() * TFA_ALPHABET.length)];
      out.push(s.slice(0, 4) + "-" + s.slice(4));
    }
    return out;
  }
  function hashBackupCode(code) { return sha256Hex(String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "")); }
  async function makeBackupHashes(plain) {
    const out = [];
    for (let i = 0; i < plain.length; i++) out.push({ hash: await hashBackupCode(plain[i]), used: false, usedAt: "" });
    return out;
  }
  function tfaBackupStats() {
    const list = tfaCfg().backupCodes || [];
    return { total: list.length, unused: list.filter(c => !c.used).length };
  }
  function tfaField(id, label, placeholder) {
    return '<div class="field"><label class="label" for="' + id + '">' + label + "</label>" +
      '<input class="input tfa-code" id="' + id + '" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="' + (placeholder || "000000") + '">' +
      '<div class="field-err" id="' + id + 'Err"></div></div>';
  }
  function tfaError(id, message) {
    const el = $("#" + id), err = $("#" + id + "Err");
    if (el) el.classList.add("bad");
    if (err) { err.textContent = message; err.classList.add("show"); }
    if (el) el.focus();
  }
  function tfaClearError(id) {
    const el = $("#" + id), err = $("#" + id + "Err");
    if (el) el.classList.remove("bad");
    if (err) err.classList.remove("show");
  }
  function tfaCodeValue(id) {
    const el = $("#" + id);
    return el ? String(el.value || "").replace(/\D/g, "").slice(0, 6) : "";
  }
  function tfaDemoHelper(targetId) {
    return '<div class="lerp-tfa-demo"><span class="lerp-tfa-demo-k">Demo helper</span>' +
      "<span>No authenticator app handy? This setup key generates a real code on this device.</span>" +
      '<button type="button" class="btn btn-line btn-xs" data-act="tfa-fill" data-target="' + targetId + '">' + ic("copy", 12) + " Fill current code</button></div>";
  }
  function fillTfaCode(t) {
    const target = t.getAttribute("data-target") || "tfaCode";
    const cfg = tfaCfg();
    const secret = (target === "tfaCode" ? cfg.pendingSecret : "") || cfg.secret || cfg.pendingSecret;
    const el = $("#" + target);
    if (!el || !secret) return;
    el.value = ZS.totp(secret, Date.now()).code;
    tfaClearError(target);
    el.focus();
  }
  function openTfaSetup() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change sign-in security.", "warn"); return; }
    const cfg = tfaCfg();
    cfg.pendingSecret = ZS.totpSecret(32);
    save();
    const email = actor().staff.email || state.firm.email;
    const body = '<p class="lerp-meta">Add Bora Law ERP to an authenticator app (Google Authenticator, Authy, 1Password, Microsoft Authenticator). After the password, sign-in will ask for the current 6-digit code, or for one of your backup codes if the phone is not available.</p>' +
      '<div class="lerp-tfa-grid">' +
        '<div class="lerp-tfa-qr"><div class="lerp-tfa-qr-img">' + ZS.qrSvg(otpauthUri(cfg.pendingSecret, email), 176) + '</div><span>Scan with the authenticator app</span></div>' +
        '<div class="lerp-tfa-side">' +
          '<div class="lerp-tfa-key"><span>Setup key</span><code class="lerp-hash">' + h(fmtSecret(cfg.pendingSecret)) + '</code><button type="button" class="btn btn-line btn-xs" data-act="tfa-copy-key">' + ic("copy", 12) + " Copy key</button></div>" +
          '<div class="lerp-tfa-acct"><span>Account</span><b>' + h(email) + "</b><em>Time-based · SHA-1 · 6 digits · 30 seconds</em></div>" +
          '<ol class="lerp-tfa-list"><li>Scan the QR code, or enter the setup key manually.</li><li>Type the 6-digit code the app shows to confirm it is linked.</li><li>Save the backup codes you get next — they are shown once.</li></ol>' +
        "</div>" +
      "</div>" +
      '<div class="lerp-tfa-verify">' + tfaField("tfaCode", "6-digit code from the app") + tfaDemoHelper("tfaCode") + "</div>";
    openModal("Set up two-factor authentication", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="tfa-confirm">' + ic("shield", 13) + " Verify &amp; enable</button>", true);
    const el = $("#tfaCode");
    if (el) el.focus();
  }
  async function confirmTfa() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change sign-in security.", "warn"); return; }
    const cfg = tfaCfg();
    if (!cfg.pendingSecret) { openTfaSetup(); return; }
    const code = tfaCodeValue("tfaCode");
    if (code.length !== 6) { tfaError("tfaCode", "Enter the 6-digit code shown in your authenticator app."); return; }
    if (!ZS.totpVerify(cfg.pendingSecret, code, Date.now(), 1)) { tfaError("tfaCode", "That code is not valid right now. Check the time in your authenticator app and use the newest code."); return; }
    const plain = genBackupCodes(10);
    const hashes = await makeBackupHashes(plain);
    const now = stamp(TODAY_ISO);
    cfg.enabled = true;
    cfg.secret = cfg.pendingSecret;
    cfg.pendingSecret = "";
    cfg.backupCodes = hashes;
    cfg.enabledAt = now;
    cfg.method = "authenticator";
    cfg.lastVerifiedAt = now;
    save();
    await audit("Two-factor authentication enabled", "Authenticator app (TOTP · 30 seconds) linked for " + (actor().staff.email || state.firm.email) + " · 10 backup codes issued");
    render();
    openBackupCodes(plain, "Two-factor authentication is on");
    toast("Two-factor authentication enabled", "The next sign-in will ask for a 6-digit code from your authenticator app.");
  }
  function openBackupCodes(plain, heading) {
    tfaPlainCodes = plain.slice();
    const body = '<p class="lerp-meta">' + h(heading || "Backup codes") + ". Keep these somewhere safe — each code works once if you lose your authenticator app. They will not be shown again.</p>" +
      '<div class="lerp-backup-grid">' + plain.map(c => "<code>" + h(c) + "</code>").join("") + "</div>" +
      '<div class="note" style="margin-top:12px">' + ic("info", 13) + "<span>Demo: only a SHA-256 hash of each code is stored in the workspace. Copy or download them now.</span></div>" +
      '<div class="row gap-8 wrap" style="margin-top:12px">' +
        '<button type="button" class="btn btn-line btn-sm" data-act="tfa-copy-codes">' + ic("copy", 13) + " Copy codes</button>" +
        '<button type="button" class="btn btn-line btn-sm" data-act="tfa-download-codes">' + ic("download", 13) + " Download .txt</button>" +
      "</div>";
    openModal("Backup codes", body, '<button type="button" class="btn btn-solid btn-sm" data-act="close-modal">' + ic("check", 13) + " I have saved these codes</button>", false);
  }
  function downloadBackupCodes() {
    if (!tfaPlainCodes || !tfaPlainCodes.length) return;
    const cfg = tfaCfg();
    const text = "Bora Law ERP — backup codes\n" + state.firm.name + "\nGenerated " + (cfg.enabledAt || stamp(TODAY_ISO)) +
      "\nEach code works once. Keep this file offline.\n\n" + tfaPlainCodes.join("\n") + "\n";
    ZS.downloadFile("bora-law-erp-backup-codes.txt", text, "text/plain");
  }
  function openTfaRegen() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change sign-in security.", "warn"); return; }
    if (!tfaCfg().enabled) { toast("Two-factor is off", "Set up two-factor authentication first.", "warn"); return; }
    const body = '<p class="lerp-meta">Generate ten new backup codes. Every existing backup code stops working as soon as the new set is issued.</p>' +
      tfaField("tfaRegenCode", "Current code from your authenticator app") + tfaDemoHelper("tfaRegenCode");
    openModal("Regenerate backup codes", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-solid btn-sm" data-act="tfa-regen-confirm">' + ic("refresh", 13) + " Issue new codes</button>", false);
    const el = $("#tfaRegenCode");
    if (el) el.focus();
  }
  async function confirmTfaRegen() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change sign-in security.", "warn"); return; }
    const cfg = tfaCfg();
    const code = tfaCodeValue("tfaRegenCode");
    if (code.length !== 6) { tfaError("tfaRegenCode", "Enter the 6-digit code from your authenticator app."); return; }
    if (!ZS.totpVerify(cfg.secret, code, Date.now(), 1)) { tfaError("tfaRegenCode", "That code is not valid right now. Use the newest code from the app."); return; }
    const plain = genBackupCodes(10);
    cfg.backupCodes = await makeBackupHashes(plain);
    cfg.lastVerifiedAt = stamp(TODAY_ISO);
    save();
    await audit("Backup codes regenerated", "10 new backup codes issued · previous codes revoked");
    render();
    openBackupCodes(plain, "New backup codes issued");
    toast("Backup codes regenerated", "The previous set no longer works.");
  }
  function openTfaDisable() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change sign-in security.", "warn"); return; }
    if (!tfaCfg().enabled) return;
    const body = '<p class="lerp-meta">Turning this off removes the second step at sign-in for this firm workspace. Confirm with a current authenticator code, or with one of your unused backup codes.</p>' +
      '<div class="field"><label class="label" for="tfaDisableCode">Authenticator code or backup code</label>' +
      '<input class="input tfa-code tfa-code-wide" id="tfaDisableCode" autocomplete="one-time-code" maxlength="9" placeholder="000000 or XXXX-XXXX">' +
      '<div class="field-err" id="tfaDisableCodeErr"></div></div>' + tfaDemoHelper("tfaDisableCode");
    openModal("Turn off two-factor authentication", body,
      '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
      '<button type="button" class="btn btn-danger btn-sm" data-act="tfa-disable-confirm">' + ic("x-circle", 13) + " Turn off 2FA</button>", false);
    const el = $("#tfaDisableCode");
    if (el) el.focus();
  }
  async function confirmTfaDisable() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change sign-in security.", "warn"); return; }
    const cfg = tfaCfg();
    const el = $("#tfaDisableCode");
    const raw = (el ? el.value : "").trim();
    let ok = false, how = "";
    if (/^\d{6}$/.test(raw)) {
      if (ZS.totpVerify(cfg.secret, raw, Date.now(), 1)) { ok = true; how = "an authenticator code"; }
    } else if (raw.replace(/[^A-Za-z0-9]/g, "").length === 8) {
      const hash = await hashBackupCode(raw);
      const hit = (cfg.backupCodes || []).find(c => !c.used && c.hash === hash);
      if (hit) { ok = true; how = "a backup code"; }
    }
    if (!ok) { tfaError("tfaDisableCode", "Enter the current 6-digit authenticator code, or an unused backup code like ABCD-EFGH."); return; }
    cfg.enabled = false; cfg.secret = ""; cfg.pendingSecret = ""; cfg.backupCodes = [];
    cfg.enabledAt = ""; cfg.method = ""; cfg.lastVerifiedAt = ""; cfg.lastSignInAt = "";
    save();
    await audit("Two-factor authentication disabled", "Authenticator removed and backup codes revoked · confirmed with " + how);
    closeModal();
    render();
    toast("Two-factor authentication turned off", "Sign-in will only ask for the password until it is set up again.", "info");
  }
  function tfaPanelHTML(canEdit) {
    const cfg = tfaCfg();
    const st = tfaBackupStats();
    const on = !!cfg.enabled;
    let body;
    if (on) {
      body = '<div class="lerp-tfa-status">' +
          '<div class="lerp-tfa-status-top"><span class="lerp-tfa-badge">' + ic("shield", 17) + "</span><div><b>Authenticator app</b><span>Time-based one-time codes · 30-second window</span></div>" + badge("On", "em") + "</div>" +
          '<div class="lerp-dl" style="margin-top:12px">' +
            "<div><span>Enabled</span><b>" + h(cfg.enabledAt || "—") + "</b></div>" +
            "<div><span>Backup codes</span><b>" + st.unused + " of " + st.total + " unused</b></div>" +
            "<div><span>Last verified</span><b>" + h(cfg.lastVerifiedAt || "—") + "</b></div>" +
            "<div><span>Method</span><b>" + (cfg.method === "backup" ? "Backup code" : "Authenticator app") + "</b></div>" +
          "</div></div>" +
          '<p class="lerp-meta" style="margin-top:10px">At sign-in, after the password, the workspace asks for the current 6-digit code from the authenticator app or one of the unused backup codes. Backup codes are stored as SHA-256 hashes and each works once.</p>' +
          (canEdit ? '<div class="row gap-8 wrap" style="margin-top:12px">' +
            '<button type="button" class="btn btn-line btn-sm" data-act="tfa-regen">' + ic("refresh", 13) + " Regenerate backup codes</button>" +
            '<button type="button" class="btn btn-danger btn-sm" data-act="tfa-disable">' + ic("x-circle", 13) + " Turn off 2FA</button></div>"
            : '<p class="lerp-meta" style="margin-top:10px">Only a partner or the managing partner can change two-factor settings.</p>');
    } else {
      body = '<p class="lerp-meta">Sign-in currently stops at the password. Add an authenticator app so every sign-in on this browser also needs a 6-digit time-based code, with ten single-use backup codes for when the phone is not available.</p>' +
        '<div class="lerp-list" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-top:12px">' +
          secRow("smartphone", "Authenticator app (TOTP)", "Google Authenticator, Authy, 1Password or any RFC 6238 app — scan a QR code once.") +
          secRow("lock", "Backup codes", "Ten single-use codes issued at setup; stored only as SHA-256 hashes.") +
          secRow("shield", "Enforced at sign-in", "lawerp-login.html checks this workspace's setting and blocks entry until the code verifies.") +
        "</div>" +
        (canEdit ? '<div class="row gap-8 wrap" style="margin-top:12px"><button type="button" class="btn btn-solid btn-sm" data-act="tfa-setup">' + ic("shield", 13) + " Set up two-factor authentication</button></div>"
          : '<p class="lerp-meta" style="margin-top:10px">Only a partner or the managing partner can set up two-factor authentication.</p>');
    }
    return '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Two-factor authentication</div><div class="panel-sub">A second check at sign-in — authenticator app and backup codes</div></div>' + (on ? badge("Enabled", "em") : badge("Not enabled", "amber")) + "</div>" +
      '<div class="panel-body">' + body + "</div></div>";
  }
  function viewSettings() {
    const f = state.firm, canEdit = can("settings.edit");
    const tSt = tfaBackupStats();
    const p = ZS.profile ? ZS.profile() : null;
    return topBlock("Settings", "Firm profile, subscription, security posture and the demo data in this browser.", "") +
      '<div class="lerp-grid lerp-grid-2-1" style="margin-top:0">' +
        '<div class="lerp-stack">' +
        '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Firm profile</div><div class="panel-sub">Shown on invoices, eTIMS payloads and client emails</div></div>' + (canEdit ? badge("Editable", "em") : badge("Read-only", "mute")) + "</div>" +
          '<div class="panel-body"><div class="lerp-form-grid">' +
            '<div class="field span2"><label class="label" for="sfName">Firm name</label><input class="input" id="sfName" value="' + h(f.name) + '"' + (canEdit ? "" : " disabled") + "></div>" +
            '<div class="field"><label class="label" for="sfKra">KRA PIN</label><input class="input" id="sfKra" value="' + h(f.kraPin) + '"' + (canEdit ? "" : " disabled") + "></div>" +
            '<div class="field"><label class="label" for="sfEmail">Firm email</label><input class="input" id="sfEmail" type="email" value="' + h(f.email) + '"' + (canEdit ? "" : " disabled") + "></div>" +
            '<div class="field"><label class="label" for="sfPhone">Phone</label><input class="input" id="sfPhone" value="' + h(f.phone) + '"' + (canEdit ? "" : " disabled") + "></div>" +
            '<div class="field"><label class="label" for="sfAddress">Address</label><input class="input" id="sfAddress" value="' + h(f.address) + '"' + (canEdit ? "" : " disabled") + "></div>" +
            '<div class="field span2"><label class="label">Workspace domain</label><input class="input" value="' + h(f.domain) + '" disabled></div>' +
          "</div>" +
          (canEdit ? '<div class="row gap-8 wrap" style="margin-top:12px"><button type="button" class="btn btn-solid btn-sm" data-act="firm-save">' + ic("check", 13) + " Save firm profile</button></div>" : '<p class="lerp-meta" style="margin-top:10px">Only a partner or the managing partner can change firm settings.</p>') +
          "</div></div>" +
          tfaPanelHTML(canEdit) +
        "</div>" +
        "<div>" +
          '<div class="panel lerp-panel"><div class="panel-head"><div><div class="panel-title">Subscription</div><div class="panel-sub">Billed monthly</div></div>' + badge(f.plan || "Professional", "em") + "</div>" +
            '<div class="panel-body"><div class="lerp-dl" style="grid-template-columns:1fr">' +
              "<div><span>Plan</span><b>" + h(f.plan || "Professional") + " · KES 35,000 / month</b></div>" +
              "<div><span>Included</span><b>Matters, documents, eTIMS invoicing, M-PESA STK Push, trust accounting, AI legal ops with human review gates, reports and data migration.</b></div>" +
              "<div><span>Firm</span><b>" + state.staff.length + " team members · " + h((p && p.name) || state.ownerName || actor().name) + "</b></div>" +
            "</div></div></div>" +
          '<div class="panel lerp-panel" style="margin-top:14px"><div class="panel-head"><div><div class="panel-title">Security</div><div class="panel-sub">How this workspace is protected</div></div></div>' +
            '<div class="lerp-list">' +
              secRow("shield", "Role-based access", "Five roles gate every view and action; preview any role from the sidebar.") +
              secRow("smartphone", "Two-factor sign-in", tfaCfg().enabled ? "Enabled · authenticator app · " + tSt.unused + " of " + tSt.total + " backup codes unused" : "Not enabled — add an authenticator app in the panel on the left.") +
              secRow("fingerprint", "Hash-chained audit trail", state.audit.length + " entries · SHA-256 · tamper-evident") +
              secRow("eye-off", "AI redaction and injection guard", "Names, phones and PINs flagged for redaction; instructions embedded in a query are ignored.") +
              secRow("lock", "Local demo storage", "Demo data lives in this browser under bora.lawerp — no client files leave this device.") +
            "</div></div>" +
          '<div class="panel lerp-panel" style="margin-top:14px"><div class="panel-head"><div><div class="panel-title">Demo data</div><div class="panel-sub">Reset the workspace to the seeded firm</div></div></div>' +
            '<div class="panel-body"><p class="lerp-meta" style="margin-bottom:10px">Clears every invoice, trust transaction, journal, document record and setting you have changed in this demo and restores Wanjiru &amp; Associates Advocates.</p>' +
            '<button type="button" class="btn btn-line btn-sm" data-act="reset-demo">' + ic("refresh", 13) + " Reset demo workspace</button></div></div>" +
        "</div>" +
      "</div>";
  }
  async function firmSave() {
    if (!can("settings.edit")) { toast("Read-only role", "Switch to a partner or the managing partner to change firm settings.", "warn"); return; }
    const name = ($("#sfName").value || "").trim();
    const kra = ($("#sfKra").value || "").trim().toUpperCase();
    const email = ($("#sfEmail").value || "").trim();
    if (!name) { toast("Firm name needed", "Enter the firm's registered name.", "warn"); $("#sfName").focus(); return; }
    if (!/^[A-Z]\d{9}[A-Z]$/.test(kra)) { toast("Check the KRA PIN", "A KRA PIN is a letter, nine digits and a letter, e.g. P051234567X.", "warn"); $("#sfKra").focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast("Check the firm email", "Enter a valid email address.", "warn"); $("#sfEmail").focus(); return; }
    state.firm.name = name;
    state.firm.kraPin = kra;
    state.firm.email = email;
    state.firm.phone = ($("#sfPhone").value || "").trim();
    state.firm.address = ($("#sfAddress").value || "").trim();
    save();
    await audit("Firm profile updated", name + " · KRA PIN " + kra);
    render();
    toast("Firm profile saved", name + " · " + kra);
  }

  /* ---------- profile handoff from the signup / login page ---------- */
  function applyProfile() {
    try {
      const p = ZS.profile ? ZS.profile() : null;
      if (!p || p.product !== "lawerp" || !p.signedInAt) return;
      if (state.lastProfileSignIn === p.signedInAt) return;
      if (p.firm) state.firm.name = p.firm;
      if (p.domain) state.firm.domain = p.domain;
      if (p.name) {
        state.ownerName = p.name;
        const mp = state.staff.find(s => s.role === "mp");
        if (mp) mp.name = p.name;
      }
      if (p.email) { const mp = state.staff.find(s => s.role === "mp"); if (mp) mp.email = p.email; }
      state.lastProfileSignIn = p.signedInAt;
      const cfg = tfaCfg();
      if (cfg.enabled && cfg.secret && p.mfaVerifiedAt && cfg.lastSignInAt !== p.mfaVerifiedAt) {
        cfg.lastSignInAt = p.mfaVerifiedAt;
        cfg.lastVerifiedAt = stamp(TODAY_ISO);
        cfg.method = p.mfa === "backup" ? "backup" : "authenticator";
        pendingMfaAudit = { method: cfg.method, email: p.email || "" };
      }
      save();
    } catch (e) { /* the demo profile is optional */ }
  }

  /* ---------- events ---------- */
  function bindEvents() {
    const handlers = {
      "close-modal": () => closeModal(),
      "burger": () => {
        const s = $("#lerpSide"), sc = $("#lerpScrim");
        if (!s) return;
        const open = s.classList.toggle("open");
        if (sc) sc.classList.toggle("open", open);
        document.body.style.overflow = open ? "hidden" : "";
      },
      "nav": t => go(t.getAttribute("data-view")),
      "go": t => go(t.getAttribute("data-view")),
      "signout": () => {
        const p = ZS.profile ? ZS.profile() : null;
        if (p && p.product === "lawerp" && ZS.saveProfile) ZS.saveProfile({ product: "", signedInAt: "" });
        location.href = "boralawerp.html";
      },
      "reset-demo": () => openModal("Reset demo workspace?",
        '<p class="lerp-meta">This clears everything changed in Bora Law ERP on this browser — invoices, trust transactions, journals, documents, AI reviews and settings — and restores the seeded firm, Wanjiru &amp; Associates Advocates.</p>',
        '<button type="button" class="btn btn-ghost btn-sm" data-act="close-modal">Cancel</button>' +
        '<button type="button" class="btn btn-solid btn-sm" data-act="reset-confirm">' + ic("refresh", 13) + " Reset workspace</button>", false),
      "reset-confirm": async () => {
        state = seed();
        migDraft = { entity: "clients", raw: "", preview: null, fileName: "" };
        save();
        await ensureAuditChain();
        closeModal();
        render();
        toast("Workspace reset", "Seeded firm restored — every demo change has been cleared.", "info");
      },
      "ctab": t => { state.filters.clients.tab = t.getAttribute("data-tab") || "clients"; save(); render(); },
      "btab": t => { state.filters.billing.tab = t.getAttribute("data-tab") || "all"; save(); render(); },
      "cal-filter": t => { state.filters.cal.kind = t.getAttribute("data-kind") || ""; save(); render(); },
      "matter-open": t => openMatter(t.getAttribute("data-id")),
      "new-matter": t => openNewMatter(t.getAttribute("data-client") || null),
      "matter-create": () => createMatter(),
      "matter-advance": t => advanceMatter(t.getAttribute("data-id")),
      "matter-close": t => closeMatter(t.getAttribute("data-id")),
      "matter-conflict-clear": t => clearConflict(t.getAttribute("data-id")),
      "filing-save": t => saveFiling(t.getAttribute("data-id")),
      "client-open": t => openClient(t.getAttribute("data-id")),
      "new-client": () => openNewClient(),
      "client-create": () => createClient(),
      "new-prospect": () => openNewProspect(),
      "prospect-create": () => createProspect(),
      "prospect-advance": t => advanceProspect(t.getAttribute("data-id")),
      "prospect-convert": t => convertProspect(t.getAttribute("data-id")),
      "new-issue": () => openNewIssue(),
      "issue-create": () => createIssue(),
      "issue-toggle": t => toggleIssue(t.getAttribute("data-id")),
      "doc-open": t => openDoc(t.getAttribute("data-id")),
      "doc-upload": () => openDocUpload(),
      "doc-save": () => saveDoc(),
      "doc-new-version": t => newDocVersion(t.getAttribute("data-id")),
      "doc-analyse": t => runAnalysis(t.getAttribute("data-id")),
      "new-deadline": () => openNewDeadline(),
      "new-task": () => openNewTask(),
      "deadline-create": () => createDeadline(),
      "task-create": () => createTask(),
      "task-cycle": t => cycleTask(t.getAttribute("data-id")),
      "new-invoice": () => openNewInvoice(),
      "inv-add-line": () => addInvLine(),
      "invoice-create": () => createInvoice(),
      "invoice-open": t => openInvoice(t.getAttribute("data-id")),
      "inv-issue": t => issueInvoice(t.getAttribute("data-id")),
      "inv-etims": t => sendEtims(t.getAttribute("data-id")),
      "inv-stk": t => stkPush(t.getAttribute("data-id")),
      "inv-pay": t => payInvoice(t.getAttribute("data-id")),
      "inv-remind": t => remindInvoice(t.getAttribute("data-id")),
      "inv-credit": t => creditInvoice(t.getAttribute("data-id")),
      "inv-delete": t => deleteInvoice(t.getAttribute("data-id")),
      "trust-recheck": () => trustRecheck(),
      "trust-sim-diff": () => trustSimDiff(),
      "trust-reset-stmt": () => trustResetStmt(),
      "trust-toggle-clear": t => toggleTrustCleared(t.getAttribute("data-id")),
      "trust-interest-confirm": () => confirmInterest(),
      "trust-verify": () => verifyChainAction(),
      "trust-tamper": () => tamperChain(),
      "trust-reseal": () => resealChainAction(),
      "new-journal": () => openNewJournal(),
      "journal-save": () => saveJournal(),
      "ai-select": t => { state.ai.docId = t.getAttribute("data-id"); save(); render(); },
      "ai-analyse": t => runAnalysis(t.getAttribute("data-id")),
      "ai-approve": t => approveAnalysis(t.getAttribute("data-id")),
      "ai-rework": t => reworkAnalysis(t.getAttribute("data-id")),
      "ai-risk-review": t => toggleRiskReview(t.getAttribute("data-id")),
      "ai-ask": () => ask(),
      "ai-note-save": () => saveNote(),
      "ai-note-approve": t => approveNote(t.getAttribute("data-id")),
      "export": t => exportCSV(t.getAttribute("data-kind")),
      "invite-staff": () => inviteStaff(),
      "view-as": t => setRole(t.getAttribute("data-role")),
      "int-toggle": t => toggleIntegration(t.getAttribute("data-key")),
      "save-etims": () => saveEtims(),
      "mig-sample": () => migSample(),
      "mig-template": () => migTemplate(),
      "mig-validate": () => migValidate(),
      "mig-import": () => migImport(),
      "firm-save": () => firmSave(),
      "doc-share": t => toggleDocShare(t.getAttribute("data-id")),
      "portal-copy": t => ZS.copy(portalLink(t.getAttribute("data-code")), "One-time portal link copied"),
      "portal-invite": t => issuePortalLink(t.getAttribute("data-id")),
      "portal-revoke": t => revokePortalLink(t.getAttribute("data-id"), !!t.getAttribute("data-client")),
      "portal-view-invite": t => openPortalInviteModal(t.getAttribute("data-id")),
      "portal-thread": t => openPortalThread(t.getAttribute("data-id")),
      "portal-reply": t => sendPortalReply(t.getAttribute("data-id")),
      "tfa-setup": () => openTfaSetup(),
      "tfa-fill": t => fillTfaCode(t),
      "tfa-confirm": () => confirmTfa(),
      "tfa-copy-key": () => { const s = tfaCfg().pendingSecret; if (s) ZS.copy(fmtSecret(s), "Setup key copied"); },
      "tfa-copy-codes": () => { if (tfaPlainCodes) ZS.copy(tfaPlainCodes.join("\n"), "Backup codes copied"); },
      "tfa-download-codes": () => downloadBackupCodes(),
      "tfa-regen": () => openTfaRegen(),
      "tfa-regen-confirm": () => confirmTfaRegen(),
      "tfa-disable": () => openTfaDisable(),
      "tfa-disable-confirm": () => confirmTfaDisable(),
      "ttab": t => { state.filters.time.tab = t.getAttribute("data-tab") || "time"; save(); render(); },
      "time-log": () => openLogTime(),
      "time-save": () => saveTime(),
      "expense-log": () => openLogExpense(),
      "expense-save": () => saveExpense(),
      "wip-del": t => deleteWip(t.getAttribute("data-kind"), t.getAttribute("data-id")),
      "bill-wip": () => openBillWip(),
      "bill-wip-save": () => billWipSave(),
      "wall-edit": t => openWallModal(t.getAttribute("data-id")),
      "wall-save": t => saveWall(t.getAttribute("data-id")),
      "acctab": t => { state.filters.accounts.tab = t.getAttribute("data-tab") || "pl"; save(); render(); },
      "bank-recheck": () => bankRecheck(),
      "bank-toggle": t => bankToggle(t.getAttribute("data-key")),
      "bank-clear-stmt": () => bankClearStatement(),
      "payroll-preview": () => openPayrollPreview(),
      "payroll-confirm": () => confirmPayroll(),
      "payroll-view": t => openPayrollRun(t.getAttribute("data-id")),
      "payroll-pay": t => payPayroll(t.getAttribute("data-id")),
      "branch-new": () => openNewBranch(),
      "branch-create": () => createBranch()
    };

    document.addEventListener("click", e => {
      const t = e.target && e.target.closest ? e.target.closest("[data-act]") : null;
      if (!t) return;
      const fn = handlers[t.getAttribute("data-act")];
      if (fn) fn(t, e);
    });

    const scrim = $("#lerpScrim");
    if (scrim) scrim.addEventListener("click", closeSide);

    document.addEventListener("input", e => {
      const el = e.target;
      if (!el || !el.id) return;
      if (el.id === "matterSearch") { state.filters.matters.q = el.value; save(); refreshMatterRows(); }
      else if (el.id === "clientSearch") { state.filters.clients.q = el.value; save(); const tb = $("#clientRows"); if (tb) tb.innerHTML = clientsRowsHTML(); }
      else if (el.id === "docSearch") { state.filters.docs.q = el.value; save(); refreshDocRows(); }
      else if (el.id === "invSearch") { state.filters.billing.q = el.value; save(); const tb = $("#invRows"); if (tb) tb.innerHTML = invoiceRowsHTML(); }
      else if (el.id === "trStatement") { state.trust.statementInput = el.value; save(); refreshTrustRecon(); }
      else if (el.id === "timeSearch") { state.filters.time.q = el.value; save(); const tb = $("#timeRows"); if (tb) tb.innerHTML = timeRowsHTML(); }
      else if (el.id === "bankStmtInput") { state.accounts.bankStatementInput = el.value; save(); refreshBankRecon(); }
      else if (el.id === "migRaw") { migDraft.raw = el.value; }
      else if (el.id === "tfaCode" || el.id === "tfaRegenCode") { el.value = el.value.replace(/\D/g, "").slice(0, 6); tfaClearError(el.id); }
      else if (el.id === "tfaDisableCode") {
        const v = el.value;
        if (/^[\d\s-]*$/.test(v)) el.value = v.replace(/\D/g, "").slice(0, 6);
        else el.value = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8).replace(/(.{4})(?=.)/, "$1-");
        tfaClearError(el.id);
      }
    });

    document.addEventListener("change", e => {
      const el = e.target;
      if (!el) return;
      if (el.classList && el.classList.contains("bw-item")) { updateBillWipTotal(); return; }
      if (!el.id) return;
      if (el.id === "ltStaff") { const st = staffBySlug(el.value); const r = $("#ltRate"); if (st && r) r.value = st.rate || 0; }
      else if (el.id === "bwMatter") { const box = $("#bwEntries"); if (box) box.innerHTML = billWipEntriesHTML(el.value); updateBillWipTotal(); }
      else if (el.id === "bwVat") { updateBillWipTotal(); }
      else if (el.id === "acctPeriod") { state.filters.accounts.period = el.value; save(); render(); }
      else if (el.id === "vatMonth") { state.filters.accounts.vatMonth = el.value; save(); render(); }
      else if (el.id === "matterStage") { state.filters.matters.stage = el.value; save(); refreshMatterRows(); }
      else if (el.id === "matterAdv") { state.filters.matters.adv = el.value; save(); refreshMatterRows(); }
      else if (el.id === "docType") { state.filters.docs.type = el.value; save(); refreshDocRows(); }
      else if (el.id === "lerpRole") { setRole(el.value); }
      else if (el.id === "trOutClient") { updatePayHint(); }
      else if (el.id === "aiDoc") { state.ai.docId = el.value; save(); render(); }
      else if (el.id === "nvClient") { fillInvoiceMatters(); }
      else if (el.id === "upFile") {
        const f = el.files && el.files[0];
        const n = $("#upName");
        if (f && n && !n.value.trim()) n.value = f.name;
      }
      else if (el.id === "migEntity") { migDraft.entity = el.value; migDraft.raw = ""; migDraft.preview = null; migDraft.fileName = ""; render(); }
      else if (el.id === "migFile") {
        const f = el.files && el.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          migDraft.raw = String(reader.result || "");
          migDraft.fileName = f.name;
          migDraft.preview = null;
          render();
          toast("File loaded", f.name + " · " + migDraft.raw.split(/\r?\n/).filter(x => x.trim()).length + " lines — click Validate rows.", "info");
        };
        reader.onerror = () => toast("Could not read the file", "Try pasting the CSV rows instead.", "error");
        reader.readAsText(f);
      }
    });

    document.addEventListener("submit", e => {
      const form = e.target && e.target.closest ? e.target.closest("form[data-form]") : null;
      if (!form) return;
      e.preventDefault();
      const kind = form.getAttribute("data-form");
      if (kind === "trust-in") receiveTrust();
      else if (kind === "trust-out") payTrust();
      else if (kind === "trust-interest") startInterest();
    });

    window.addEventListener("storage", e => {
      if (e.key !== "bora.lawerp") return;
      const fresh = STORE.read();
      if (fresh && fresh.version === SEED_VERSION) { state = fresh; render(); }
    });
  }

  /* ---------- trust reconciliation actions ---------- */
  async function trustRecheck() {
    if (!can("trust.edit")) { toast("Read-only role", "Switch role to reconcile trust.", "warn"); return; }
    const rec = trustRecon();
    if (rec.ok) {
      await audit("Trust reconciliation", "Three-way reconciliation agreed — statement " + KES(rec.statement) + " · adjusted " + KES(rec.adjusted) + " · client ledgers " + KES(rec.book));
      render();
      toast("Reconciled", "Adjusted bank balance and client ledgers agree at " + KES(rec.book) + ".");
    } else {
      render();
      toast("Difference " + KES(rec.diff), "The statement does not agree with the client ledgers. Check deposits in transit and outstanding payments.", "error");
    }
  }
  function trustSimDiff() {
    state.trust.statementInput = String(trustCleared() - 12500);
    save();
    render();
    refreshTrustRecon();
    toast("Statement difference simulated", "The bank statement now closes at " + KES(trustCleared() - 12500) + " — KES 12,500 below the cleared ledger balance, so the reconciliation shows a break.", "warn");
  }
  function trustResetStmt() {
    state.trust.statementInput = "";
    save();
    render();
    toast("Statement balance cleared", "Showing the bank balance derived from cleared transactions.", "info");
  }

  /* ---------- boot ---------- */
  async function init() {
    applyProfile();
    await ensureAuditChain();
    if (pendingMfaAudit) {
      const m = pendingMfaAudit;
      pendingMfaAudit = null;
      await audit("Two-step sign-in verified", (m.method === "backup" ? "Backup code used" : "Authenticator app code") + " · " + (m.email || state.firm.email));
    }
    try {
      const v = new URLSearchParams(location.search).get("view");
      if (v && Object.prototype.hasOwnProperty.call(VIEWS, v) && canView(v)) { state.view = v; save(); }
    } catch (e) { /* URLSearchParams is available in every supported browser */ }
    if (!Object.prototype.hasOwnProperty.call(VIEWS, state.view) || !canView(state.view)) state.view = "dashboard";
    bindEvents();
    render();
  }
  init();
})();
