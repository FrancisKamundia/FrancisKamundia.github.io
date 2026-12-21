/* Bora — Bora Pay virtual cards.
   Personal Visa/Mastercard cards funded from the wallet, plus a corporate
   account that funds staff wallets, issues cards and approves expenses.
   Demo only: no card is issued, no card number is real, no money moves. */
(function () {
  "use strict";

  const ZS = window.ZS;
  const KEY = "virtualcards";
  const RATES = { KES: 1, USD: 129, EUR: 139.5, GBP: 163 };
  const TX_FEE = 0.015;
  const FX_FEE = 0.035;
  const DUES = 5000;
  const CORPORATE_EMAIL = "finance@kijanicoop.org";

  const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const clone = v => JSON.parse(JSON.stringify(v));

  const seed = {
    version: 2,
    personal: {
      wallet: 96480.75,
      cards: [
        {
          id: "VC-4821", network: "Visa", type: "Debit", currency: "KES", label: "Everyday",
          masked: "4821", expiry: "09/29", balance: 24000, limit: 50000,
          status: "Active", frozen: false, spent: 18640, issued: "12 Aug 2026"
        },
        {
          id: "VC-7714", network: "Mastercard", type: "Credit", currency: "USD", label: "Travel",
          masked: "7714", expiry: "11/28", balance: 0, limit: 2000, available: 1800,
          status: "Active", frozen: false, spent: 200, issued: "3 Sep 2026"
        },
        {
          id: "VC-9033", network: "Mastercard", type: "Debit", currency: "EUR", label: "Online",
          masked: "9033", expiry: "03/29", balance: 0, limit: 1000,
          status: "Frozen", frozen: true, spent: 0, issued: "21 Oct 2026"
        }
      ],
      tx: [
        {
          id: "VT-8812", cardId: "VC-4821", title: "Naivas Supermarket", sub: "Nakuru · card purchase",
          amount: -840, currency: "KES", fee: 12.6, fx: 0, kind: "purchase",
          at: "2026-11-17T10:24:00+03:00"
        },
        {
          id: "VT-8809", cardId: "VC-4821", title: "Cafe Ubuntu", sub: "Card purchase",
          amount: -1840, currency: "KES", fee: 27.6, fx: 0, kind: "purchase",
          at: "2026-11-16T18:05:00+03:00"
        },
        {
          id: "VT-8804", cardId: "VC-7714", title: "Booking.com", sub: "Dublin · foreign currency",
          amount: -200, currency: "USD", fee: 387, fx: 903, kind: "purchase",
          at: "2026-11-15T09:12:00+03:00"
        },
        {
          id: "VT-8801", cardId: "VC-4821", title: "Kenya Power", sub: "Token · paybill 888880",
          amount: -1500, currency: "KES", fee: 22.5, fx: 0, kind: "purchase",
          at: "2026-11-14T16:42:00+03:00"
        },
        {
          id: "VT-8796", cardId: "VC-4821", title: "Dues — Q4 2026", sub: "Kijani Cooperative · credit card",
          amount: -5000, currency: "KES", fee: 75, fx: 0, kind: "dues",
          at: "2026-11-12T08:30:00+03:00"
        },
        {
          id: "VT-8790", cardId: "VC-4821", title: "Wallet → card", sub: "Funding · KES 10,000",
          amount: 10000, currency: "KES", fee: 150, fx: 0, kind: "funding",
          at: "2026-11-10T07:18:00+03:00"
        }
      ]
    },
    corporate: {
      name: "Kijani Cooperative",
      plan: "Bora Corporate · Bora Pay",
      wallet: 1860000,
      email: CORPORATE_EMAIL,
      employees: [
        {
          id: "EMP-01", name: "Amina Wanjiru", role: "Finance Steward", dept: "Finance",
          email: "amina@kijanicoop.org", phone: "+254 722 480 916", wallet: 18420
        },
        {
          id: "EMP-02", name: "Peter Kariuki", role: "Field Operations Lead", dept: "Operations",
          email: "peter.kariuki@kijanicoop.org", phone: "+254 733 118 204", wallet: 6500
        },
        {
          id: "EMP-03", name: "Wanjiru Maina", role: "Retail Customer", dept: "Retail",
          email: "wanjiru.maina@example.co.ke", phone: "+254 710 884 512", wallet: 2400
        },
        {
          id: "EMP-04", name: "Halima Noor", role: "Procurement Officer", dept: "Finance",
          email: "halima.noor@kijanicoop.org", phone: "+254 722 118 903", wallet: 12800
        }
      ],
      cards: [
        {
          id: "CC-1001", employeeId: "EMP-01", network: "Visa", type: "Credit", currency: "KES",
          masked: "1001", expiry: "07/29", limit: 150000, balance: 0, spent: 48200, settled: 42000,
          status: "Active", frozen: false, issued: "2 May 2026"
        },
        {
          id: "CC-1002", employeeId: "EMP-02", network: "Mastercard", type: "Debit", currency: "KES",
          masked: "1002", expiry: "07/29", limit: 30000, balance: 12000, spent: 8200,
          status: "Active", frozen: false, issued: "2 May 2026"
        },
        {
          id: "CC-1003", employeeId: "EMP-03", network: "Visa", type: "Debit", currency: "USD",
          masked: "1003", expiry: "09/29", limit: 1200, balance: 300, spent: 140,
          status: "Active", frozen: false, issued: "18 Jun 2026"
        },
        {
          id: "CC-1004", employeeId: "EMP-04", network: "Mastercard", type: "Credit", currency: "KES",
          masked: "1004", expiry: "01/29", limit: 80000, balance: 0, spent: 21300, settled: 19000,
          status: "Active", frozen: false, issued: "9 Apr 2026"
        }
      ],
      claims: [
        {
          id: "CLM-2041", employeeId: "EMP-02", cardId: "CC-1002", merchant: "County permits",
          narration: "Vehicle permit renewal for the field visit to Bahati.",
          amount: 3200, currency: "KES", quote: { kes: 3200, amount: 3200, fee: 48, fx: 0, total: 3248, rate: 1 },
          file: { name: "county-permit-receipt.pdf", size: "182 KB" },
          at: "2026-11-17T09:42:00+03:00", status: "pending"
        },
        {
          id: "CLM-2040", employeeId: "EMP-04", cardId: "CC-1004", merchant: "Jumia Business",
          narration: "Printer toner and A4 reams for the finance desk.",
          amount: 8700, currency: "KES", quote: { kes: 8700, amount: 8700, fee: 130.5, fx: 0, total: 8830.5, rate: 1 },
          file: { name: "jumia-invoice-8841.pdf", size: "241 KB" },
          at: "2026-11-16T15:20:00+03:00", status: "pending"
        },
        {
          id: "CLM-2039", employeeId: "EMP-03", cardId: "CC-1003", merchant: "AWS Ireland",
          narration: "Monthly hosting for the retail catalogue demo.",
          amount: 42, currency: "USD", quote: { kes: 5418, amount: 42, fee: 81.27, fx: 189.63, total: 5688.9, rate: 129 },
          file: { name: "aws-invoice-nov.pdf", size: "96 KB" },
          at: "2026-11-15T11:08:00+03:00", status: "pending"
        },
        {
          id: "CLM-2038", employeeId: "EMP-01", cardId: "CC-1001", merchant: "Kenya Power",
          narration: "Office token top-up for November.",
          amount: 1500, currency: "KES", quote: { kes: 1500, amount: 1500, fee: 22.5, fx: 0, total: 1522.5, rate: 1 },
          file: { name: "kplc-token-7741.pdf", size: "74 KB" },
          at: "2026-11-13T08:55:00+03:00", status: "approved", allocated: 1522.5, approvedAt: "2026-11-13T10:04:00+03:00"
        }
      ],
      tx: [
        { id: "CT-5012", title: "Wallet funding · Peter Kariuki", sub: "Corporate wallet → staff wallet", amount: -15000, at: "2026-11-17T08:10:00+03:00" },
        { id: "CT-5011", title: "Expense settled · Kenya Power", sub: "CLM-2038 · Visa ••1001", amount: -1522.5, at: "2026-11-13T10:04:00+03:00" },
        { id: "CT-5010", title: "Debit card top-up · CC-1002", sub: "Peter Kariuki · fee KES 180", amount: -12180, at: "2026-11-12T13:26:00+03:00" },
        { id: "CT-5009", title: "Corporate deposit", sub: "Stanbic settlement", amount: 500000, at: "2026-11-10T07:40:00+03:00" }
      ]
    }
  };

  const store = ZS.store(KEY, seed);

  function fresh() { return clone(seed); }

  function load() {
    const raw = store.read();
    if (!raw || raw.version !== 2 || !raw.personal || !raw.corporate) return fresh();
    return raw;
  }

  let db = load();

  function save() {
    store.write(db);
    try { document.dispatchEvent(new CustomEvent("zs:cards", { detail: { at: Date.now() } })); } catch (e) {}
  }

  function rate(currency) { return RATES[currency] || 1; }

  function quote(kesAmount, currency) {
    const kes = round2(kesAmount);
    const fee = round2(kes * TX_FEE);
    const fx = currency === "KES" ? 0 : round2(kes * FX_FEE);
    return {
      kes: kes,
      currency: currency,
      amount: round2(kes / rate(currency)),
      fee: fee,
      fx: fx,
      total: round2(kes + fee + fx),
      rate: rate(currency)
    };
  }

  function spendQuote(amount, currency) {
    return quote(round2((Number(amount) || 0) * rate(currency)), currency);
  }

  function duesQuote(card) {
    return quote(DUES, card ? card.currency : "KES");
  }

  const currencyLabel = c => c === "KES" ? "KES" : c;

  function money(amount, currency) {
    const dec = currency === "KES" ? 2 : 2;
    return currencyLabel(currency) + " " + ZS.num(Math.abs(round2(amount)), dec);
  }

  function when(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "");
    return d.toLocaleString("en-KE", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  function notify(to, subject, detail, tag) {
    return ZS.notify(to, subject, detail, tag || "cards");
  }

  function emailFor(person) { return (person && person.email) || ZS.profileEmail(); }

  function walletBalance() { return round2(db.personal.wallet); }

  function setWallet(v) {
    db.personal.wallet = round2(v);
    save();
    return db.personal.wallet;
  }

  function personalCards() { return db.personal.cards.map(c => Object.assign({}, c)); }
  function personalCard(id) { return db.personal.cards.find(c => c.id === id) || null; }
  function personalTx(cardId) {
    const list = db.personal.tx.filter(t => !cardId || t.cardId === cardId);
    return list.map(t => Object.assign({}, t));
  }

  function cardMask(network, masked) { return "•••• •••• •••• " + masked; }

  function addPersonalTx(tx) {
    db.personal.tx.unshift(Object.assign({ id: "VT-" + (9900 + db.personal.tx.length), at: new Date().toISOString() }, tx));
    if (db.personal.tx.length > 120) db.personal.tx.length = 120;
  }

  function fundDebit(cardId, amount, opts) {
    opts = opts || {};
    const card = personalCard(cardId);
    if (!card) return { ok: false, error: "Card not found." };
    if (card.type !== "Debit") return { ok: false, error: "Only debit cards are funded from the wallet." };
    if (card.frozen) return { ok: false, error: "This card is frozen. Unfreeze it first." };
    const q = spendQuote(amount, card.currency);
    if (!(q.amount > 0)) return { ok: false, error: "Enter an amount above zero." };
    if (opts.debitWallet !== false && q.total > db.personal.wallet) {
      return { ok: false, error: "That is more than your wallet balance including fees." };
    }
    if (opts.debitWallet !== false) db.personal.wallet = round2(db.personal.wallet - q.total);
    card.balance = round2((card.balance || 0) + q.amount);
    card.spent = round2((card.spent || 0) + q.amount);
    addPersonalTx({
      cardId: card.id, title: "Wallet → card", sub: "Funding · " + money(q.amount, card.currency),
      amount: q.amount, currency: card.currency, fee: q.fee, fx: q.fx, kind: "funding"
    });
    save();
    notify(emailFor(ZS.profile()), "Debit card funded",
      "Your " + card.network + " " + card.type.toLowerCase() + " card ending " + card.masked +
      " was funded with " + money(q.amount, card.currency) + ". Transaction fee " + money(q.fee, "KES") +
      (q.fx ? " · forex markup " + money(q.fx, "KES") : "") + ". Total charged to the wallet " +
      money(q.total, "KES") + ".", "cards");
    return { ok: true, card: Object.assign({}, card), quote: q };
  }

  function payDues(cardId, opts) {
    opts = opts || {};
    const card = personalCard(cardId);
    if (!card) return { ok: false, error: "Card not found." };
    if (card.type !== "Credit") return { ok: false, error: "Dues are paid with a credit card." };
    if (card.frozen) return { ok: false, error: "This card is frozen. Unfreeze it first." };
    const q = duesQuote(card);
    if (opts.debitWallet !== false && q.total > db.personal.wallet) {
      return { ok: false, error: "That is more than your wallet balance including fees." };
    }
    if (opts.debitWallet !== false) db.personal.wallet = round2(db.personal.wallet - q.total);
    card.spent = round2((card.spent || 0) + q.amount);
    addPersonalTx({
      cardId: card.id, title: "Dues — Q4 2026", sub: "Kijani Cooperative · credit card",
      amount: -q.amount, currency: card.currency, fee: q.fee, fx: q.fx, kind: "dues"
    });
    save();
    notify(emailFor(ZS.profile()), "Dues paid with " + card.network + " card",
      "KES 5,000 club dues were funded from your wallet and paid with your " + card.currency +
      " credit card ending " + card.masked + ". Card charge " + money(q.amount, card.currency) +
      " · transaction fee " + money(q.fee, "KES") + (q.fx ? " · forex markup " + money(q.fx, "KES") : "") +
      ". Receipt ZR-" + (9200 + db.personal.tx.length) + ".", "cards");
    return { ok: true, card: Object.assign({}, card), quote: q };
  }

  function issuePersonal(opts) {
    const network = opts.network === "Mastercard" ? "Mastercard" : "Visa";
    const type = opts.type === "Credit" ? "Credit" : "Debit";
    const currency = RATES[opts.currency] ? opts.currency : "KES";
    const masked = String(7000 + Math.floor(Math.random() * 2999));
    const card = {
      id: "VC-" + masked, network: network, type: type, currency: currency,
      label: String(opts.label || "Virtual card").slice(0, 22),
      masked: masked, expiry: "12/29",
      balance: 0, limit: round2(Number(opts.limit) || (type === "Credit" ? 100000 : 50000)),
      status: "Active", frozen: false, spent: 0, issued: ZS.dateShort(new Date())
    };
    if (type === "Credit") card.available = card.limit;
    db.personal.cards.unshift(card);
    save();
    notify(emailFor(ZS.profile()), "Virtual card issued",
      "A " + network + " " + type.toLowerCase() + " card in " + currency + " ending " + masked +
      " was issued under Bora Pay. Expiry " + card.expiry + ". Demo card — no real card number exists.", "cards");
    return { ok: true, card: Object.assign({}, card) };
  }

  function togglePersonalFreeze(cardId) {
    const card = personalCard(cardId);
    if (!card) return { ok: false, error: "Card not found." };
    card.frozen = !card.frozen;
    card.status = card.frozen ? "Frozen" : "Active";
    save();
    notify(emailFor(ZS.profile()), card.frozen ? "Card frozen" : "Card unfrozen",
      "Your " + card.network + " card ending " + card.masked + " is now " +
      (card.frozen ? "frozen — new spend is blocked." : "active again."), "cards");
    return { ok: true, card: Object.assign({}, card) };
  }

  /* ---------------- corporate ---------------- */

  function corporate() { return db.corporate; }

  function corporateWallet() { return round2(db.corporate.wallet); }

  function employees() { return db.corporate.employees.map(e => Object.assign({}, e)); }

  function employee(id) { return db.corporate.employees.find(e => e.id === id) || null; }

  function corporateCards() {
    return db.corporate.cards.map(c => {
      const e = employee(c.employeeId);
      return Object.assign({}, c, { employeeName: e ? e.name : "Unassigned", employeeRole: e ? e.role : "" });
    });
  }

  function corporateCard(id) { return db.corporate.cards.find(c => c.id === id) || null; }

  function claims() {
    return db.corporate.claims.map(c => {
      const e = employee(c.employeeId);
      const card = corporateCard(c.cardId);
      return Object.assign({}, c, {
        employeeName: e ? e.name : "Unassigned",
        employeeEmail: e ? e.email : "",
        cardLabel: card ? card.network + " " + card.type + " " + card.currency + " ••" + card.masked : "—"
      });
    });
  }

  function corporateTx() { return db.corporate.tx.map(t => Object.assign({}, t)); }

  function addCorpTx(tx) {
    db.corporate.tx.unshift(Object.assign({ id: "CT-" + (5100 + db.corporate.tx.length), at: new Date().toISOString() }, tx));
    if (db.corporate.tx.length > 120) db.corporate.tx.length = 120;
  }

  function fundEmployeeWallet(empId, amount) {
    const e = employee(empId);
    const amt = round2(amount);
    if (!e) return { ok: false, error: "Choose an employee or retail customer." };
    if (!(amt > 0)) return { ok: false, error: "Enter an amount above zero." };
    if (amt > db.corporate.wallet) return { ok: false, error: "The corporate wallet does not have that much." };
    db.corporate.wallet = round2(db.corporate.wallet - amt);
    e.wallet = round2(e.wallet + amt);
    addCorpTx({ title: "Wallet funding · " + e.name, sub: "Corporate wallet → staff wallet", amount: -amt });
    save();
    notify(e.email, "Your Bora wallet was funded",
      "KES " + ZS.num(amt, 2) + " was moved from the " + db.corporate.name +
      " corporate wallet into your Bora Pay wallet. Internal transfer · no fee.", "corporate");
    notify(CORPORATE_EMAIL, "Staff wallet funded",
      "KES " + ZS.num(amt, 2) + " was moved to " + e.name + " (" + e.role + "). Corporate wallet balance KES " +
      ZS.num(db.corporate.wallet, 2) + ".", "corporate");
    return { ok: true, employee: Object.assign({}, e), amount: amt };
  }

  function issueCorporateCard(empId, opts) {
    const e = employee(empId);
    if (!e) return { ok: false, error: "Choose an employee or retail customer." };
    const network = opts.network === "Mastercard" ? "Mastercard" : "Visa";
    const type = opts.type === "Credit" ? "Credit" : "Debit";
    const currency = RATES[opts.currency] ? opts.currency : "KES";
    const masked = String(1100 + db.corporate.cards.length + 1);
    const card = {
      id: "CC-" + masked, employeeId: empId, network: network, type: type, currency: currency,
      masked: masked, expiry: "12/29", limit: round2(Number(opts.limit) || (type === "Credit" ? 100000 : 30000)),
      balance: 0, spent: 0, status: "Active", frozen: false, issued: ZS.dateShort(new Date())
    };
    if (type === "Credit") card.settled = 0;
    db.corporate.cards.unshift(card);
    save();
    notify(e.email, "Your corporate virtual card is ready",
      e.name + ", a " + network + " " + type.toLowerCase() + " card in " + currency +
      " ending " + masked + " was issued to you by " + db.corporate.name +
      ". Credit card expenses must be claimed with a receipt and narration for approval.", "corporate");
    notify(CORPORATE_EMAIL, "Corporate card issued",
      network + " " + type + " " + currency + " ••" + masked + " issued to " + e.name + " (" + e.role + ").", "corporate");
    return { ok: true, card: Object.assign({}, card, { employeeName: e.name }) };
  }

  function fundEmployeeDebit(cardId, amount) {
    const card = corporateCard(cardId);
    if (!card) return { ok: false, error: "Card not found." };
    if (card.type !== "Debit") return { ok: false, error: "Only debit cards are topped up by the corporate account." };
    const e = employee(card.employeeId);
    const q = spendQuote(amount, card.currency);
    if (!(q.amount > 0)) return { ok: false, error: "Enter an amount above zero." };
    if (q.total > db.corporate.wallet) return { ok: false, error: "The corporate wallet does not have that much." };
    db.corporate.wallet = round2(db.corporate.wallet - q.total);
    card.balance = round2((card.balance || 0) + q.amount);
    card.spent = round2((card.spent || 0) + q.amount);
    addCorpTx({
      title: "Debit card top-up · " + card.id,
      sub: (e ? e.name : "Staff") + " · fee KES " + ZS.num(q.fee, 2),
      amount: -q.total
    });
    save();
    notify(emailFor(e), "Corporate debit card funded",
      (e ? e.name + ", your " : "Your ") + card.network + " debit card ending " + card.masked +
      " was funded with " + money(q.amount, card.currency) + " from the corporate wallet. Fee KES " +
      ZS.num(q.fee, 2) + (q.fx ? " · forex KES " + ZS.num(q.fx, 2) : "") + ".", "corporate");
    notify(CORPORATE_EMAIL, "Debit card funded",
      money(q.amount, card.currency) + " allocated to " + card.id + (e ? " · " + e.name : "") +
      " · total KES " + ZS.num(q.total, 2) + ".", "corporate");
    return { ok: true, card: Object.assign({}, card), quote: q };
  }

  function submitClaim(opts) {
    const e = employee(opts.employeeId);
    const card = corporateCard(opts.cardId);
    if (!e) return { ok: false, error: "Choose the employee or retail customer." };
    if (!card) return { ok: false, error: "Choose the card that ran the expense." };
    if (card.employeeId !== e.id) return { ok: false, error: "That card belongs to a different profile." };
    if (card.type !== "Credit") return { ok: false, error: "Expense claims are for credit card spend." };
    if (!String(opts.narration || "").trim()) return { ok: false, error: "Add a narration for the approver." };
    if (!opts.file || !opts.file.name) return { ok: false, error: "Attach the receipt or proof of payment." };
    const amount = round2(opts.amount);
    if (!(amount > 0)) return { ok: false, error: "Enter the expense amount." };
    const q = spendQuote(amount, card.currency);
    const claim = {
      id: "CLM-" + (2042 + db.corporate.claims.length),
      employeeId: e.id, cardId: card.id, merchant: String(opts.merchant || "Card expense").slice(0, 40),
      narration: String(opts.narration).slice(0, 180),
      amount: amount, currency: card.currency, quote: q,
      file: { name: String(opts.file.name).slice(0, 80), size: String(opts.file.size || "—") },
      at: new Date().toISOString(), status: "pending"
    };
    db.corporate.claims.unshift(claim);
    card.spent = round2((card.spent || 0) + amount);
    addCorpTx({
      title: "Expense claim · " + claim.merchant, sub: claim.id + " · " + e.name + " · awaiting approval",
      amount: -q.kes
    });
    save();
    notify(e.email, "Expense claim submitted",
      claim.id + " for " + money(amount, card.currency) + " at " + claim.merchant +
      " was sent to the corporate Bora Pay queue with your receipt and narration.", "corporate");
    notify(CORPORATE_EMAIL, "Expense claim awaiting approval",
      e.name + " submitted " + claim.id + " · " + money(amount, card.currency) + " · " + claim.merchant +
      ". Fee KES " + ZS.num(q.fee, 2) + (q.fx ? " · forex KES " + ZS.num(q.fx, 2) : "") +
      ". Allocation on approval KES " + ZS.num(q.total, 2) + ".", "corporate");
    return { ok: true, claim: Object.assign({}, claim, { employeeName: e.name }) };
  }

  function approveClaim(claimId) {
    const claim = db.corporate.claims.find(c => c.id === claimId);
    if (!claim) return { ok: false, error: "Claim not found." };
    if (claim.status !== "pending") return { ok: false, error: "This claim is already " + claim.status + "." };
    const q = claim.quote;
    if (q.total > db.corporate.wallet) return { ok: false, error: "The corporate wallet cannot cover this allocation." };
    const e = employee(claim.employeeId);
    const card = corporateCard(claim.cardId);
    db.corporate.wallet = round2(db.corporate.wallet - q.total);
    if (card) {
      if (card.type === "Credit") card.settled = round2((card.settled || 0) + q.amount);
      else card.balance = round2((card.balance || 0) + q.amount);
    }
    claim.status = "approved";
    claim.allocated = q.total;
    claim.approvedAt = new Date().toISOString();
    addCorpTx({
      title: "Expense settled · " + claim.merchant,
      sub: claim.id + " · " + (card ? card.network + " ••" + card.masked : "card"),
      amount: -q.total
    });
    save();
    notify(emailFor(e), "Expense approved and funded",
      claim.id + " · " + money(claim.amount, claim.currency) + " at " + claim.merchant +
      " was approved. KES " + ZS.num(q.total, 2) + " was allocated from the corporate wallet" +
      (card && card.type === "Credit" ? " to settle the credit card." : " to the debit card."), "corporate");
    notify(CORPORATE_EMAIL, "Expense approved",
      claim.id + " approved · KES " + ZS.num(q.total, 2) + " allocated. Corporate wallet balance KES " +
      ZS.num(db.corporate.wallet, 2) + ".", "corporate");
    return { ok: true, claim: Object.assign({}, claim), quote: q };
  }

  function rejectClaim(claimId, reason) {
    const claim = db.corporate.claims.find(c => c.id === claimId);
    if (!claim) return { ok: false, error: "Claim not found." };
    if (claim.status !== "pending") return { ok: false, error: "This claim is already " + claim.status + "." };
    const e = employee(claim.employeeId);
    claim.status = "rejected";
    claim.reason = String(reason || "Not approved by the corporate desk.").slice(0, 140);
    claim.rejectedAt = new Date().toISOString();
    save();
    notify(emailFor(e), "Expense claim needs attention",
      claim.id + " for " + money(claim.amount, claim.currency) + " was not approved. Reason: " + claim.reason +
      ". You can correct the narration or receipt and submit again.", "corporate");
    return { ok: true, claim: Object.assign({}, claim) };
  }

  function resetAll() {
    db = fresh();
    save();
    return db;
  }

  window.ZSCards = {
    RATES: RATES, TX_FEE: TX_FEE, FX_FEE: FX_FEE, DUES: DUES,
    CORPORATE_EMAIL: CORPORATE_EMAIL,
    money: money, when: when, cardMask: cardMask,
    quote: spendQuote, duesQuote: duesQuote,
    walletBalance: walletBalance, setWallet: setWallet,
    personalCards: personalCards, personalCard: personalCard, personalTx: personalTx,
    fundDebit: fundDebit, payDues: payDues, issuePersonal: issuePersonal,
    togglePersonalFreeze: togglePersonalFreeze,
    corporate: corporate, corporateWallet: corporateWallet,
    employees: employees, employee: employee,
    corporateCards: corporateCards, corporateCard: corporateCard,
    corporateTx: corporateTx, claims: claims,
    fundEmployeeWallet: fundEmployeeWallet, issueCorporateCard: issueCorporateCard,
    fundEmployeeDebit: fundEmployeeDebit,
    submitClaim: submitClaim, approveClaim: approveClaim, rejectClaim: rejectClaim,
    resetAll: resetAll
  };
})();
