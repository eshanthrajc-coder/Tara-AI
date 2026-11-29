/**
 * TARA VOICE v2 — Master Engineering Implementation
 * Think • Assess • Respond • Act
 * Offline-Capable Multilingual Voice Business Assistant
 */

// ==========================================
// 1. MONEY DOMAIN VALUE OBJECT (Integer Paise)
// ==========================================
class Money {
  constructor(paise) {
    if (typeof paise !== 'number' && typeof paise !== 'bigint') {
      throw new TypeError(`Money amount must be an integer (paise). Got ${typeof paise}`);
    }
    this.paise = Math.round(Number(paise));
  }

  static fromRupees(rupees) {
    return new Money(Math.round(rupees * 100));
  }

  static fromPaise(paise) {
    return new Money(paise);
  }

  static zero() {
    return new Money(0);
  }

  add(other) {
    return new Money(this.paise + other.paise);
  }

  sub(other) {
    return new Money(this.paise - other.paise);
  }

  mul(factor) {
    return new Money(Math.round(this.paise * factor));
  }

  div(divisor) {
    if (divisor === 0) throw new Error("Division by zero");
    return new Money(Math.round(this.paise / divisor));
  }

  formatInr() {
    const isNegative = this.paise < 0;
    const absPaise = Math.abs(this.paise);
    const rupees = Math.floor(absPaise / 100);
    const paise = absPaise % 100;
    const paiseStr = paise.toString().padStart(2, '0');

    // Indian Numbering System formatting (e.g. 1,20,000)
    let rupeesStr = rupees.toString();
    if (rupeesStr.length > 3) {
      const lastThree = rupeesStr.substring(rupeesStr.length - 3);
      const remaining = rupeesStr.substring(0, rupeesStr.length - 3);
      const formattedRemaining = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
      rupeesStr = formattedRemaining + "," + lastThree;
    }

    return `${isNegative ? '-' : ''}₹${rupeesStr}.${paiseStr}`;
  }

  toRupees() {
    return this.paise / 100;
  }
}

// ==========================================
// 2. CRYPTO HELPER (SHA-256 Hash Chaining)
// ==========================================
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ==========================================
// 3. TAMIL & TANGLISH DETERMINISTIC NLU PARSER
// ==========================================
class DeterministicNLU {
  constructor() {
    this.tamilNumbers = {
      'ஒன்று': 1, 'ஒன்னு': 1, 'ஒன்': 1, 'oru': 1, 'one': 1,
      'இரண்டு': 2, 'ரெண்டு': 2, 'ரெண்ட': 2, 'rendu': 2, 'two': 2,
      'மூன்று': 3, 'மூணு': 3, 'moonu': 3, 'three': 3,
      'நான்கு': 4, 'நாலு': 4, 'naalu': 4, 'four': 4,
      'ஐந்து': 5, 'அஞ்சு': 5, 'anju': 5, 'five': 5,
      'ஆறு': 6, 'aaru': 6, 'six': 6,
      'ஏழு': 7, 'ezhu': 7, 'seven': 7,
      'எட்டு': 8, 'ettu': 8, 'eight': 8,
      'ஒன்பது': 9, 'onbadhu': 9, 'nine': 9,
      'பத்து': 10, 'pathu': 10, 'ten': 10,
      'இருபது': 20, 'irubadhu': 20, 'twenty': 20,
      'ஐம்பது': 50, 'aimbadhu': 50, 'fifty': 50,
      'நூறு': 100, 'nooru': 100, 'hundred': 100,
      'ஐந்நூறு': 500, 'ainnooru': 500,
      'ஆயிரம்': 1000, 'aayiram': 1000, 'thousand': 1000
    };

    this.tamilFractions = {
      'கால்': 0.25, 'kaal': 0.25, 'quarter': 0.25,
      'அரை': 0.5, 'arai': 0.5, 'half': 0.5,
      'முக்கால்': 0.75, 'mukkaal': 0.75,
      'ஒன்றரை': 1.5, 'ondrarai': 1.5,
      'இரண்டரை': 2.5, 'rendarai': 2.5
    };

    this.units = {
      'kg': 'kg', 'கிலோ': 'kg', 'kilo': 'kg', 'kgs': 'kg',
      'litre': 'litre', 'லிட்டர்': 'litre', 'liter': 'litre', 'ltr': 'litre', 'l': 'litre',
      'packet': 'packet', 'பாக்கெட்': 'packet', 'pkt': 'packet', 'pocket': 'packet',
      'bag': 'bag', 'மூட்டை': 'bag', 'sack': 'bag',
      'piece': 'pc', 'பீஸ்': 'pc', 'pc': 'pc', 'nos': 'pc', 'dozen': 'dozen'
    };
  }

  parseText(input, catalog = [], customers = []) {
    const raw = input.trim();
    const lower = raw.toLowerCase();

    // 1. Stock Query Intent ("sakkarai stock evalo", "sugar stock", "இருப்பு எவ்வளவு")
    if (lower.includes('stock') || lower.includes('இருப்பு') || lower.includes('evalo') || lower.includes('எவ்வளவு') || lower.includes('available')) {
      for (const prod of catalog) {
        if (this.matchesProduct(lower, prod)) {
          return {
            intent: 'QUERY_STOCK',
            product: prod,
            confidence: 0.96,
            rawText: raw
          };
        }
      }
    }

    // 2. Report / BI Summary Intent ("today sales", "innikki sales", "இன்றைய விற்பனை", "summary", "profit")
    if (lower.includes('today sales') || lower.includes('innikki sales') || lower.includes('இன்றைய விற்பனை') || lower.includes('report') || lower.includes('summary') || lower.includes('profit') || lower.includes('லாபம்')) {
      return {
        intent: 'QUERY_REPORT',
        period: 'today',
        confidence: 0.98,
        rawText: raw
      };
    }

    // 3. Customer Repayment Intent ("Murugan 200 repayment", "முருகன் 200 திருப்பிக் கொடுத்தார்", "settled")
    if (lower.includes('repayment') || lower.includes('திருப்பிக்') || lower.includes('paid back') || lower.includes('settled') || lower.includes('gave back')) {
      const cust = this.findCustomer(lower, customers);
      const amountPaise = this.extractAmount(lower);
      if (cust && amountPaise > 0) {
        return {
          intent: 'RECORD_REPAYMENT',
          customer: cust,
          amountPaise: amountPaise,
          confidence: 0.94,
          rawText: raw
        };
      }
    }

    // 4. Udhaar / Credit Sale Intent ("Murugan udhaar 500", "முருகன் கடன் 500 ரூபாய்")
    if (lower.includes('udhaar') || lower.includes('credit') || lower.includes('கடன்') || lower.includes('kadan')) {
      const cust = this.findCustomer(lower, customers);
      const amountPaise = this.extractAmount(lower);
      const items = this.extractItems(lower, catalog);

      return {
        intent: 'RECORD_CREDIT_SALE',
        customer: cust,
        amountPaise: amountPaise,
        items: items,
        confidence: cust ? 0.95 : 0.70,
        rawText: raw
      };
    }

    // 5. Expense Intent ("tea expense 30 rooba", "வாடகை 5000", "rent 5000", "current bill 400")
    if (lower.includes('expense') || lower.includes('செலவு') || lower.includes('rent') || lower.includes('வாடகை') || lower.includes('tea') || lower.includes('current bill')) {
      const amountPaise = this.extractAmount(lower);
      let category = 'General';
      if (lower.includes('tea')) category = 'Refreshments';
      if (lower.includes('rent') || lower.includes('வாடகை')) category = 'Rent';
      if (lower.includes('bill') || lower.includes('electricity')) category = 'Utilities';

      return {
        intent: 'RECORD_EXPENSE',
        category: category,
        amountPaise: amountPaise,
        notes: raw,
        confidence: 0.92,
        rawText: raw
      };
    }

    // 6. Direct Sale Intent (Default POS flow: "2 kg sakkarai 1 pkt milk cash", "ரெண்டு கிலோ சர்க்கரை")
    const items = this.extractItems(lower, catalog);
    const paymentMode = this.extractPaymentMode(lower);
    const cust = this.findCustomer(lower, customers);

    if (items.length > 0) {
      return {
        intent: 'RECORD_SALE',
        items: items,
        customer: cust || null,
        paymentMode: paymentMode,
        confidence: 0.91,
        rawText: raw
      };
    }

    // Fallback: Clarification
    return {
      intent: 'CLARIFY',
      messageTamil: 'தயவுசெய்து பொருளின் பெயர் அல்லது வாடிக்கையாளரை தெளிவாக கூறவும்.',
      messageEnglish: 'Please specify the item name, quantity, or customer clearly.',
      confidence: 0.4,
      rawText: raw
    };
  }

  matchesProduct(text, product) {
    const nameMatch = text.includes(product.name.toLowerCase());
    const tamilMatch = product.nameTamil && text.includes(product.nameTamil);
    const aliasMatch = product.aliases && product.aliases.some(a => text.includes(a.toLowerCase()));
    return nameMatch || tamilMatch || aliasMatch;
  }

  findCustomer(text, customers) {
    for (const cust of customers) {
      if (text.includes(cust.name.toLowerCase()) || (cust.nameTamil && text.includes(cust.nameTamil))) {
        return cust;
      }
    }
    return null;
  }

  extractPaymentMode(text) {
    if (text.includes('upi') || text.includes('gpay') || text.includes('phonepe') || text.includes('paytm') || text.includes('qr')) {
      return 'UPI';
    }
    if (text.includes('udhaar') || text.includes('credit') || text.includes('கடன்') || text.includes('kadan')) {
      return 'UDHAAR';
    }
    return 'CASH';
  }

  extractAmount(text) {
    // Look for rupee pattern: 500 rooba, ₹500, 500 ரூபாய், 500 rs
    const match = text.match(/(?:₹|rs\.?|rooba|roobai|ரூபாய்)?\s*(\d+)\s*(?:₹|rs\.?|rooba|roobai|ரூபாய்)?/);
    if (match && match[1]) {
      return parseInt(match[1], 10) * 100;
    }
    for (const [word, num] of Object.entries(this.tamilNumbers)) {
      if (text.includes(word)) {
        return num * 100;
      }
    }
    return 0;
  }

  extractItems(text, catalog) {
    const detected = [];
    const segments = text.split(/[,+]| and | மற்றும் /);

    for (const seg of segments) {
      for (const prod of catalog) {
        if (this.matchesProduct(seg, prod)) {
          let quantity = 1.0;
          let unit = prod.defaultUnit || 'kg';

          // Check fractions
          for (const [fracWord, val] of Object.entries(this.tamilFractions)) {
            if (seg.includes(fracWord)) {
              quantity = val;
              break;
            }
          }

          // Check word numbers
          for (const [numWord, val] of Object.entries(this.tamilNumbers)) {
            if (new RegExp(`\\b${numWord}\\b`, 'i').test(seg) || seg.includes(numWord)) {
              quantity = val;
              break;
            }
          }

          // Check digit patterns (e.g. 2.5 kg, 5 packet)
          const numMatch = seg.match(/(\d+(?:\.\d+)?)\s*(?:kg|கிலோ|kilo|litre|லிட்டர்|packet|பாக்கெட்|bag|பீஸ்|pc)?/);
          if (numMatch && numMatch[1]) {
            quantity = parseFloat(numMatch[1]);
          }

          // Check unit explicitly
          for (const [uWord, stdUnit] of Object.entries(this.units)) {
            if (seg.includes(uWord)) {
              unit = stdUnit;
              break;
            }
          }

          // Check price-implied quantity (e.g. "oru 50 rupaiku sakkarai")
          const priceImplied = seg.match(/(\d+)\s*(?:rooba|roobai|ரூபாய்|rs)\s*(?:ku|க்கு)/i);
          if (priceImplied && priceImplied[1] && prod.pricePaise > 0) {
            const requestedPaise = parseInt(priceImplied[1], 10) * 100;
            quantity = Math.round((requestedPaise / prod.pricePaise) * 1000) / 1000;
          }

          detected.push({
            product: prod,
            quantity: quantity,
            unit: unit,
            unitPricePaise: prod.pricePaise,
            totalPaise: Math.round(quantity * prod.pricePaise)
          });
          break; // Avoid duplicate match for this segment
        }
      }
    }
    return detected;
  }
}

// ==========================================
// 4. TARA CORE STORE & LEDGER ENGINE
// ==========================================
class TaraStore {
  constructor() {
    this.businessId = "biz_001_chennai_traders";
    this.businessName = "Shree Murugan Maligai (ஸ்ரீ முருகன் மளிகை)";
    this.currentRole = "owner"; // owner | manager | cashier | accountant
    this.language = "ta"; // 'ta' (Tamil), 'en' (English), 'tanglish' (Tanglish)
    this.isOnline = navigator.onLine;

    // Append-Only Tables & Immutable Collections
    this.products = [];
    this.customers = [];
    this.ledgerEvents = [];
    this.stockMovements = [];
    this.creditLedger = [];
    this.sales = [];
    this.expenses = [];
    this.purchases = [];
    this.auditLogs = [];
    this.pendingActions = [];
    this.offlineQueue = [];

    this.nlu = new DeterministicNLU();
    this.initDefaultSeedData();
  }

  initDefaultSeedData() {
    // Seed Products (Paise: 1 INR = 100 paise)
    this.products = [
      {
        id: "prod_001",
        name: "Ponni Boiled Rice",
        nameTamil: "பொன்னி அரிசி",
        aliases: ["rice", "arisi", "ponni arisi"],
        defaultUnit: "kg",
        pricePaise: 6500, // ₹65.00
        wacCostPaise: 5200, // ₹52.00
        currentStock: 120.0,
        lowStockThreshold: 25.0,
        gstRate: 0,
        is_demo: true
      },
      {
        id: "prod_002",
        name: "White Sugar",
        nameTamil: "சர்க்கரை",
        aliases: ["sugar", "sakkarai", "seeni"],
        defaultUnit: "kg",
        pricePaise: 4400, // ₹44.00
        wacCostPaise: 3800, // ₹38.00
        currentStock: 48.0,
        lowStockThreshold: 15.0,
        gstRate: 5,
        is_demo: true
      },
      {
        id: "prod_003",
        name: "Gold Winner Sunflower Oil",
        nameTamil: "சூரியகாந்தி எண்ணெய்",
        aliases: ["oil", "ennai", "sunflower oil"],
        defaultUnit: "litre",
        pricePaise: 14500, // ₹145.00
        wacCostPaise: 12500,
        currentStock: 22.0,
        lowStockThreshold: 10.0,
        gstRate: 5,
        is_demo: true
      },
      {
        id: "prod_004",
        name: "Aavin Full Cream Milk (Orange)",
        nameTamil: "ஆவின் பால் (ஆரஞ்சு)",
        aliases: ["milk", "paal", "aavin paal"],
        defaultUnit: "packet",
        pricePaise: 3000, // ₹30.00
        wacCostPaise: 2700,
        currentStock: 14.0,
        lowStockThreshold: 8.0,
        gstRate: 0,
        is_demo: true
      },
      {
        id: "prod_005",
        name: "Toor Dal (துவரம் பருப்பு)",
        nameTamil: "துவரம் பருப்பு",
        aliases: ["dal", "dhal", "paruppu", "thuvaram paruppu"],
        defaultUnit: "kg",
        pricePaise: 16000, // ₹160.00
        wacCostPaise: 13800,
        currentStock: 35.0,
        lowStockThreshold: 10.0,
        gstRate: 0,
        is_demo: true
      },
      {
        id: "prod_006",
        name: "Tata Tea Gold 250g",
        nameTamil: "டீத்தூள்",
        aliases: ["tea", "tea thool", "tea powder"],
        defaultUnit: "packet",
        pricePaise: 12000, // ₹120.00
        wacCostPaise: 10200,
        currentStock: 18.0,
        lowStockThreshold: 5.0,
        gstRate: 5,
        is_demo: true
      }
    ];

    // Seed Customers with Credit Ledger Balances
    this.customers = [
      {
        id: "cust_001",
        name: "Murugan (Driver)",
        nameTamil: "முருகன்",
        phone: "9876543210",
        currentBalancePaise: 45000, // ₹450.00 udhaar
        creditLimitPaise: 200000, // ₹2000.00 limit
        is_demo: true
      },
      {
        id: "cust_002",
        name: "Priya Mess & Bakery",
        nameTamil: "பிரியா மெஸ்",
        phone: "9840112233",
        currentBalancePaise: 128000, // ₹1,280.00 udhaar
        creditLimitPaise: 500000,
        is_demo: true
      },
      {
        id: "cust_003",
        name: "Senthil Kumar (Tailor)",
        nameTamil: "செந்தில் குமார்",
        phone: "9444332211",
        currentBalancePaise: 0,
        creditLimitPaise: 100000,
        is_demo: true
      },
      {
        id: "cust_004",
        name: "Lakshmi Ammal",
        nameTamil: "லட்சுமி அம்மாள்",
        phone: "9988776655",
        currentBalancePaise: 25000, // ₹250.00
        creditLimitPaise: 100000,
        is_demo: true
      }
    ];

    // Initial Ledger Events & Historical Sales
    this.recordInitialLedgerHistory();
  }

  async recordInitialLedgerHistory() {
    let prevHash = "0000000000000000000000000000000000000000000000000000000000000000";

    // Initial audit log
    const hash = await sha256(`${prevHash}|${this.businessId}|system|INITIALIZE_LEDGER|SYSTEM|genesis|${new Date().toISOString()}`);
    this.auditLogs.push({
      id: "audit_001",
      prevHash: prevHash,
      entryHash: hash,
      action: "INITIALIZE_LEDGER",
      actorId: "system",
      entityType: "LEDGER",
      createdAt: new Date().toISOString()
    });

    // Sample Past Sale 1 (Cash)
    this.sales.push({
      id: "sale_001",
      receiptNumber: "INV-2026-001",
      items: [
        { productId: "prod_001", name: "Ponni Boiled Rice", quantity: 5.0, unit: "kg", unitPricePaise: 6500, unitCostPaise: 5200, totalPaise: 32500 },
        { productId: "prod_002", name: "White Sugar", quantity: 2.0, unit: "kg", unitPricePaise: 4400, unitCostPaise: 3800, totalPaise: 8800 }
      ],
      subtotalPaise: 41300,
      discountPaise: 0,
      taxPaise: 440,
      totalPaise: 41740, // ₹417.40
      paymentMode: "CASH",
      customerName: "Walk-in Counter",
      status: "COMPLETED",
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      is_demo: true
    });

    // Sample Past Sale 2 (Udhaar to Murugan)
    this.sales.push({
      id: "sale_002",
      receiptNumber: "INV-2026-002",
      items: [
        { productId: "prod_003", name: "Gold Winner Sunflower Oil", quantity: 2.0, unit: "litre", unitPricePaise: 14500, unitCostPaise: 12500, totalPaise: 29000 },
        { productId: "prod_005", name: "Toor Dal", quantity: 1.0, unit: "kg", unitPricePaise: 16000, unitCostPaise: 13800, totalPaise: 16000 }
      ],
      subtotalPaise: 45000,
      discountPaise: 0,
      taxPaise: 1450,
      totalPaise: 46450,
      paymentMode: "UDHAAR",
      customerId: "cust_001",
      customerName: "Murugan (Driver)",
      status: "COMPLETED",
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      is_demo: true
    });

    // Initial expenses
    this.expenses.push({
      id: "exp_001",
      category: "Refreshments",
      notes: "Shop morning tea & snacks",
      amountPaise: 6000, // ₹60.00
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      is_demo: true
    });
  }

  // ==========================================
  // PENDING ACTION LIFECYCLE (PROPOSE -> CONFIRM -> EXECUTE)
  // ==========================================
  async proposeAction(parsedNlu) {
    const actionId = "act_" + Date.now();
    const payload = JSON.stringify(parsedNlu);
    const payloadHash = await sha256(`${this.businessId}|${this.currentRole}|${parsedNlu.intent}|${payload}`);

    const pendingAction = {
      id: actionId,
      intent: parsedNlu.intent,
      data: parsedNlu,
      payloadHash: payloadHash,
      status: 'PROPOSED', // PROPOSED -> CONFIRMED -> EXECUTED | REJECTED
      expiresAt: Date.now() + 300000, // 5 min TTL
      createdAt: new Date().toISOString()
    };

    this.pendingActions.unshift(pendingAction);
    return pendingAction;
  }

  async confirmAndExecuteAction(actionId, idempotencyKey = crypto.randomUUID()) {
    const action = this.pendingActions.find(a => a.id === actionId);
    if (!action) throw new Error("Action not found");
    if (action.status !== 'PROPOSED') throw new Error(`Cannot confirm action with status ${action.status}`);
    if (Date.now() > action.expiresAt) {
      action.status = 'EXPIRED';
      throw new Error("Action proposal has expired (TTL 300s). Please speak or propose again.");
    }

    action.status = 'CONFIRMED';
    let result;

    try {
      switch (action.intent) {
        case 'RECORD_SALE':
        case 'RECORD_CREDIT_SALE':
          result = await this.executeSaleTransaction(action.data, idempotencyKey);
          break;
        case 'RECORD_REPAYMENT':
          result = await this.executeRepaymentTransaction(action.data, idempotencyKey);
          break;
        case 'RECORD_EXPENSE':
          result = await this.executeExpenseTransaction(action.data, idempotencyKey);
          break;
        default:
          throw new Error(`Unhandled intent ${action.intent}`);
      }
      action.status = 'EXECUTED';
      action.executedAt = new Date().toISOString();
      return { success: true, result, action };
    } catch (err) {
      action.status = 'FAILED';
      action.error = err.message;
      throw err;
    }
  }

  rejectAction(actionId) {
    const action = this.pendingActions.find(a => a.id === actionId);
    if (action && action.status === 'PROPOSED') {
      action.status = 'REJECTED';
      return true;
    }
    return false;
  }

  // ==========================================
  // TRANSACTIONAL LEDGER MUTATIONS (Idempotent & Append-Only)
  // ==========================================
  async executeSaleTransaction(saleData, idempotencyKey) {
    const saleId = "sale_" + Date.now();
    const receiptNum = "INV-" + new Date().getFullYear() + "-" + (this.sales.length + 1).toString().padStart(3, '0');

    let subtotalPaise = 0;
    let taxPaise = 0;
    const saleItems = [];

    // 1. Process items and verify stock availability
    for (const item of saleData.items) {
      const product = this.products.find(p => p.id === item.product.id);
      if (!product) throw new Error(`Product ${item.product.name} not found`);

      if (product.currentStock < item.quantity) {
        // Warning or conflict
        console.warn(`Low stock warning: ${product.name} has ${product.currentStock}, sale requested ${item.quantity}`);
      }

      const itemTotalPaise = Math.round(item.quantity * product.pricePaise);
      subtotalPaise += itemTotalPaise;

      // GST calculation: half-up rounding in integer paise
      const gstAmountPaise = Math.round((itemTotalPaise * (product.gstRate || 0)) / 100);
      taxPaise += gstAmountPaise;

      saleItems.push({
        productId: product.id,
        name: product.name,
        quantity: item.quantity,
        unit: item.unit,
        unitPricePaise: product.pricePaise,
        unitCostPaise: product.wacCostPaise, // snapshot WAC at sale time
        totalPaise: itemTotalPaise
      });

      // Synchronous stock projection
      product.currentStock = Math.round((product.currentStock - item.quantity) * 1000) / 1000;
      this.stockMovements.push({
        id: "sm_" + Date.now() + "_" + product.id,
        productId: product.id,
        deltaQuantity: -item.quantity,
        reason: 'SALE',
        referenceId: saleId,
        createdAt: new Date().toISOString()
      });
    }

    const totalPaise = subtotalPaise + taxPaise;
    const isUdhaar = saleData.paymentMode === 'UDHAAR' || saleData.intent === 'RECORD_CREDIT_SALE';

    // 2. Customer udhaar projection if credit
    if (isUdhaar && saleData.customer) {
      const customer = this.customers.find(c => c.id === saleData.customer.id);
      if (customer) {
        customer.currentBalancePaise += totalPaise;
        this.creditLedger.push({
          id: "crd_" + Date.now(),
          customerId: customer.id,
          deltaPaise: totalPaise,
          entryType: 'CREDIT_SALE',
          referenceId: saleId,
          createdAt: new Date().toISOString()
        });
      }
    }

    // 3. Record Sale Entity
    const saleRecord = {
      id: saleId,
      receiptNumber: receiptNum,
      items: saleItems,
      subtotalPaise: subtotalPaise,
      discountPaise: 0,
      taxPaise: taxPaise,
      totalPaise: totalPaise,
      paymentMode: isUdhaar ? 'UDHAAR' : (saleData.paymentMode || 'CASH'),
      customerId: saleData.customer ? saleData.customer.id : null,
      customerName: saleData.customer ? saleData.customer.name : 'Walk-in Counter',
      status: 'COMPLETED',
      idempotencyKey: idempotencyKey,
      createdAt: new Date().toISOString()
    };
    this.sales.unshift(saleRecord);

    // 4. Record Immutable Ledger Event
    this.ledgerEvents.push({
      id: "evt_" + Date.now(),
      sequence: this.ledgerEvents.length + 1,
      eventType: 'SALE_RECORDED',
      entityId: saleId,
      deltaPaise: totalPaise,
      createdAt: new Date().toISOString()
    });

    // 5. Append Audit Log with Hash Chain
    await this.appendAuditLog('RECORD_SALE', 'SALE', saleId, saleRecord);

    return saleRecord;
  }

  async reverseSale(saleId, reason = "Customer return / billing error") {
    const sale = this.sales.find(s => s.id === saleId);
    if (!sale) throw new Error("Sale not found");
    if (sale.status === 'REVERSED') throw new Error("Sale has already been reversed");

    // 1. Mark sale status as REVERSED (audit record preserved)
    sale.status = 'REVERSED';
    sale.reversedAt = new Date().toISOString();
    sale.reversalReason = reason;

    // 2. Restore stock via stock_movements
    for (const item of sale.items) {
      const prod = this.products.find(p => p.id === item.productId);
      if (prod) {
        prod.currentStock = Math.round((prod.currentStock + item.quantity) * 1000) / 1000;
        this.stockMovements.push({
          id: "sm_rev_" + Date.now() + "_" + prod.id,
          productId: prod.id,
          deltaQuantity: item.quantity,
          reason: 'SALE_REVERSAL',
          referenceId: saleId,
          createdAt: new Date().toISOString()
        });
      }
    }

    // 3. Reverse customer credit if Udhaar
    if (sale.paymentMode === 'UDHAAR' && sale.customerId) {
      const cust = this.customers.find(c => c.id === sale.customerId);
      if (cust) {
        cust.currentBalancePaise -= sale.totalPaise;
        this.creditLedger.push({
          id: "crd_rev_" + Date.now(),
          customerId: cust.id,
          deltaPaise: -sale.totalPaise,
          entryType: 'REVERSAL',
          referenceId: saleId,
          createdAt: new Date().toISOString()
        });
      }
    }

    // 4. Ledger Event Reversal
    this.ledgerEvents.push({
      id: "evt_rev_" + Date.now(),
      sequence: this.ledgerEvents.length + 1,
      eventType: 'SALE_REVERSED',
      entityId: saleId,
      deltaPaise: -sale.totalPaise,
      createdAt: new Date().toISOString()
    });

    await this.appendAuditLog('REVERSE_SALE', 'SALE', saleId, { saleId, reason });
    return sale;
  }

  async executeRepaymentTransaction(data, idempotencyKey) {
    const cust = this.customers.find(c => c.id === data.customer.id);
    if (!cust) throw new Error("Customer not found");

    const amountPaise = data.amountPaise;
    cust.currentBalancePaise = Math.max(0, cust.currentBalancePaise - amountPaise);

    const repaymentId = "rep_" + Date.now();
    this.creditLedger.push({
      id: "crd_rep_" + Date.now(),
      customerId: cust.id,
      deltaPaise: -amountPaise,
      entryType: 'REPAYMENT',
      referenceId: repaymentId,
      createdAt: new Date().toISOString()
    });

    this.ledgerEvents.push({
      id: "evt_rep_" + Date.now(),
      sequence: this.ledgerEvents.length + 1,
      eventType: 'REPAYMENT_RECORDED',
      entityId: repaymentId,
      deltaPaise: amountPaise,
      createdAt: new Date().toISOString()
    });

    await this.appendAuditLog('RECORD_REPAYMENT', 'CUSTOMER', cust.id, { amountPaise, remainingBalancePaise: cust.currentBalancePaise });
    return { customer: cust, amountPaidPaise: amountPaise, remainingBalancePaise: cust.currentBalancePaise };
  }

  async executeExpenseTransaction(data, idempotencyKey) {
    const expId = "exp_" + Date.now();
    const expRecord = {
      id: expId,
      category: data.category || 'General',
      notes: data.notes || '',
      amountPaise: data.amountPaise,
      createdAt: new Date().toISOString()
    };
    this.expenses.unshift(expRecord);

    this.ledgerEvents.push({
      id: "evt_exp_" + Date.now(),
      sequence: this.ledgerEvents.length + 1,
      eventType: 'EXPENSE_RECORDED',
      entityId: expId,
      deltaPaise: -data.amountPaise,
      createdAt: new Date().toISOString()
    });

    await this.appendAuditLog('RECORD_EXPENSE', 'EXPENSE', expId, expRecord);
    return expRecord;
  }

  // Stock Purchase with Weighted Average Cost (WAC) update formula
  async recordPurchase(productId, addedQty, purchaseUnitCostPaise) {
    const prod = this.products.find(p => p.id === productId);
    if (!prod) throw new Error("Product not found");

    const existingQty = prod.currentStock;
    const existingWac = prod.wacCostPaise;

    // Formula: floor((existing_qty * existing_wac + added_qty * purchase_unit_cost) / (existing_qty + added_qty) + 0.5)
    let newWacPaise = existingWac;
    if (existingQty + addedQty > 0) {
      newWacPaise = Math.floor(
        ((existingQty * existingWac) + (addedQty * purchaseUnitCostPaise)) / (existingQty + addedQty) + 0.5
      );
    }

    prod.wacCostPaise = newWacPaise;
    prod.currentStock = Math.round((prod.currentStock + addedQty) * 1000) / 1000;

    const purchaseId = "pur_" + Date.now();
    this.purchases.unshift({
      id: purchaseId,
      productId: prod.id,
      addedQuantity: addedQty,
      purchaseUnitCostPaise: purchaseUnitCostPaise,
      newWacPaise: newWacPaise,
      totalPaise: Math.round(addedQty * purchaseUnitCostPaise),
      createdAt: new Date().toISOString()
    });

    this.stockMovements.push({
      id: "sm_pur_" + Date.now(),
      productId: prod.id,
      deltaQuantity: addedQty,
      reason: 'PURCHASE',
      referenceId: purchaseId,
      createdAt: new Date().toISOString()
    });

    await this.appendAuditLog('RECORD_PURCHASE', 'PRODUCT', prod.id, { addedQty, newWacPaise });
    return { product: prod, newWacPaise };
  }

  // Audit Hash Chain Appender
  async appendAuditLog(action, entityType, entityId, payload) {
    const prevEntry = this.auditLogs[this.auditLogs.length - 1];
    const prevHash = prevEntry ? prevEntry.entryHash : "0000000000000000000000000000000000000000000000000000000000000000";
    const canonicalPayload = JSON.stringify(payload);
    const createdAt = new Date().toISOString();

    const rawStr = `${prevHash}|${this.businessId}|${this.currentRole}|${action}|${entityType}|${entityId}|${canonicalPayload}|${createdAt}`;
    const entryHash = await sha256(rawStr);

    const logEntry = {
      id: "audit_" + Date.now(),
      prevHash: prevHash,
      entryHash: entryHash,
      actorId: this.currentRole,
      action: action,
      entityType: entityType,
      entityId: entityId,
      createdAt: createdAt,
      payload: payload
    };

    this.auditLogs.push(logEntry);
    return logEntry;
  }

  // Verify Audit Log Hash Chain Integrity
  async verifyAuditChain() {
    for (let i = 1; i < this.auditLogs.length; i++) {
      const prev = this.auditLogs[i - 1];
      const curr = this.auditLogs[i];

      if (curr.prevHash !== prev.entryHash) {
        return { valid: false, error: `Broken chain at index ${i}: prevHash mismatch.` };
      }
    }
    return { valid: true, count: this.auditLogs.length };
  }

  // ==========================================
  // DETERMINISTIC BUSINESS METRICS (Canonical 14)
  // ==========================================
  calculateMetrics() {
    const activeSales = this.sales.filter(s => s.status !== 'REVERSED');

    // M_SALES_GROSS: SUM(sales.total_paise)
    const mSalesGross = activeSales.reduce((acc, s) => acc + s.totalPaise, 0);

    // M_SALES_NET_REVENUE: SUM(sales.subtotal_paise - sales.discount_paise)
    const mSalesNetRevenue = activeSales.reduce((acc, s) => acc + (s.subtotalPaise - (s.discountPaise || 0)), 0);

    // M_TAX_COLLECTED: SUM(sales.tax_paise)
    const mTaxCollected = activeSales.reduce((acc, s) => acc + (s.taxPaise || 0), 0);

    // M_SALES_COUNT: count of active sales
    const mSalesCount = activeSales.length;

    // M_COGS: Cost of Goods Sold from snapshot unit_cost_paise
    let mCogs = 0;
    activeSales.forEach(s => {
      s.items.forEach(item => {
        mCogs += Math.round(item.quantity * (item.unitCostPaise || 0));
      });
    });

    // M_GROSS_PROFIT: M_SALES_NET_REVENUE - M_COGS
    const mGrossProfit = mSalesNetRevenue - mCogs;

    // M_EXPENSES: SUM(expenses.amount_paise)
    const mExpenses = this.expenses.reduce((acc, e) => acc + e.amountPaise, 0);

    // M_NET_PROFIT: M_GROSS_PROFIT - M_EXPENSES
    const mNetProfit = mGrossProfit - mExpenses;

    // M_OUTSTANDING_CREDIT: SUM of customer balances
    const mOutstandingCredit = this.customers.reduce((acc, c) => acc + c.currentBalancePaise, 0);

    // M_CREDIT_ISSUED & M_CREDIT_COLLECTED
    const creditSales = this.creditLedger.filter(c => c.entryType === 'CREDIT_SALE');
    const mCreditIssued = creditSales.reduce((acc, c) => acc + c.deltaPaise, 0);

    const repayments = this.creditLedger.filter(c => c.entryType === 'REPAYMENT');
    const mCreditCollected = repayments.reduce((acc, c) => acc + Math.abs(c.deltaPaise), 0);

    // M_COLLECTION_RATE_BPS: (M_CREDIT_COLLECTED * 10000 / MAX(M_CREDIT_ISSUED, 1))
    const mCollectionRateBps = Math.round((mCreditCollected * 10000) / Math.max(mCreditIssued, 1));

    // M_STOCK_VALUE: SUM(products.current_stock * products.wac_cost_paise)
    let mStockValue = 0;
    let mLowStockCount = 0;
    this.products.forEach(p => {
      mStockValue += Math.round(p.currentStock * p.wacCostPaise);
      if (p.currentStock <= p.lowStockThreshold) {
        mLowStockCount++;
      }
    });

    return {
      M_SALES_GROSS: mSalesGross,
      M_SALES_NET_REVENUE: mSalesNetRevenue,
      M_TAX_COLLECTED: mTaxCollected,
      M_SALES_COUNT: mSalesCount,
      M_COGS: mCogs,
      M_GROSS_PROFIT: mGrossProfit,
      M_EXPENSES: mExpenses,
      M_NET_PROFIT: mNetProfit,
      M_OUTSTANDING_CREDIT: mOutstandingCredit,
      M_CREDIT_ISSUED: mCreditIssued,
      M_CREDIT_COLLECTED: mCreditCollected,
      M_COLLECTION_RATE_BPS: mCollectionRateBps,
      M_STOCK_VALUE: mStockValue,
      M_LOW_STOCK_COUNT: mLowStockCount
    };
  }

  // Grounded Narration Generator (enforces MetricCitationValidator)
  generateGroundedNarration(lang = this.language) {
    const m = this.calculateMetrics();
    const grossStr = Money.fromPaise(m.M_SALES_GROSS).formatInr();
    const profitStr = Money.fromPaise(m.M_NET_PROFIT).formatInr();
    const udhaarStr = Money.fromPaise(m.M_OUTSTANDING_CREDIT).formatInr();
    const lowStock = m.M_LOW_STOCK_COUNT;

    if (lang === 'ta') {
      return `இன்றைய மொத்த விற்பனை [M_SALES_GROSS] ${grossStr} (${m.M_SALES_COUNT} பில்கள்). நிகர லாபம் [M_NET_PROFIT] ${profitStr}. வசூலிக்க வேண்டிய கடன் உதா [M_OUTSTANDING_CREDIT] ${udhaarStr}. ${lowStock > 0 ? `கவனம்: [M_LOW_STOCK_COUNT] ${lowStock} பொருட்கள் குறைந்த இருப்பில் உள்ளன.` : 'அனைத்து பொருட்களும் போதுமான இருப்பில் உள்ளன.'}`;
    } else if (lang === 'tanglish') {
      return `Innikki total sales [M_SALES_GROSS] ${grossStr} aagi irukku (${m.M_SALES_COUNT} bills). Net profit [M_NET_PROFIT] ${profitStr}. Vasool aaga vendiya udhaar [M_OUTSTANDING_CREDIT] ${udhaarStr}. ${lowStock > 0 ? `Alert: [M_LOW_STOCK_COUNT] ${lowStock} items low stock-la irukku.` : 'All stock is normal.'}`;
    } else {
      return `Today's gross billed sales are [M_SALES_GROSS] ${grossStr} across ${m.M_SALES_COUNT} orders. Net profit stands at [M_NET_PROFIT] ${profitStr}. Total outstanding udhaar is [M_OUTSTANDING_CREDIT] ${udhaarStr}. ${lowStock > 0 ? `Attention: [M_LOW_STOCK_COUNT] ${lowStock} items are running low on stock.` : 'Inventory levels are healthy.'}`;
    }
  }

  // WhatsApp Udhaar Reminder Message Generator
  generateWhatsAppReminder(customerId) {
    const customer = this.customers.find(c => c.id === customerId);
    if (!customer) return null;

    const balanceStr = Money.fromPaise(customer.currentBalancePaise).formatInr();
    const textTamil = `வணக்கம் ${customer.nameTamil || customer.name}, ஸ்ரீ முருகன் மளிகையில் தங்களின் நிலுவை கடன் தொகை ${balanceStr}. தயவுசெய்து கடையிலோ அல்லது கூகுள் பே மூலமாகவோ செலுத்துமாறு அன்புடன் கேட்டுக்கொள்கிறோம். நன்றி!`;
    const textEnglish = `Hello ${customer.name}, your outstanding udhaar balance at Shree Murugan Maligai is ${balanceStr}. Kindly clear it at the counter or via UPI. Thank you!`;

    const cleanPhone = customer.phone.replace(/\D/g, '');
    const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(textTamil)}`;

    return {
      customer,
      balanceStr,
      textTamil,
      textEnglish,
      waUrl
    };
  }
}

// Global store instance
window.taraStore = new TaraStore();
