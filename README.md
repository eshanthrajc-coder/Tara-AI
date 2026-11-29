# TARA VOICE v2 — Multilingual Voice Business Assistant

> **Think • Assess • Respond • Act** — An offline-capable, voice-first business assistant built for small retail shops and local businesses in India (Tamil, English, Tanglish).

---

## 🌟 Highlights & Blueprint Invariants Implemented

1. **Integer Paise Money Domain**:
   - Zero floating point rounding drift (1 INR = 100 paise).
   - Strict Indian currency grouping formatting (e.g. `₹1,20,000.00`).
   - Line & invoice GST tax calculation.

2. **THINK → ASSESS → RESPOND → ACT State Machine**:
   - **THINK**: Voice capture & hybrid Tamil/Tanglish deterministic NLU parsing.
   - **ASSESS**: Quantity, stock limits, udhaar credit limit, risk checks.
   - **RESPOND**: Canonical preview card with payload hash and TTL timer (300s).
   - **ACT**: Explicit user confirmation commits the transaction into the append-only ledger.

3. **Deterministic Tamil & Tanglish NLU**:
   - Numbers & fractions: `ஒன்று (1)`, `ரெண்டு (2)`, `பத்து (10)`, `அரை (0.5)`, `கால் (0.25)`, `முக்கால் (0.75)`.
   - Price-based quantities: `"50 roobai ku sakkarai"`.
   - Units: `kg`, `கிலோ`, `litre`, `லிட்டர்`, `packet`, `பாக்கெட்`, `bag`, `மூட்டை`.
   - Payment modes: `Cash`, `UPI`, `Udhaar / Credit`.

4. **Append-Only Ledgers & Audit Hash Chaining**:
   - `ledger_events`, `stock_movements`, `credit_ledger`, `audit_logs`.
   - Corrections are recorded exclusively as reversal entries (never `DELETE` or silent `UPDATE`).
   - Tamper-evident cryptographic SHA-256 hash chaining (`entry_hash = SHA256(prev_hash | payload | ...)`).
   - Interactive verification tool to assert zero chain tampering.

5. **14 Canonical Business Metrics & Grounded Narration**:
   - `M_SALES_GROSS`, `M_SALES_NET_REVENUE`, `M_TAX_COLLECTED`, `M_SALES_COUNT`, `M_COGS`, `M_GROSS_PROFIT`, `M_EXPENSES`, `M_NET_PROFIT`, `M_OUTSTANDING_CREDIT`, `M_CREDIT_ISSUED`, `M_CREDIT_COLLECTED`, `M_COLLECTION_RATE_BPS`, `M_STOCK_VALUE`, `M_LOW_STOCK_COUNT`.
   - Grounded AI Narration with `MetricCitationValidator`.

6. **Retail POS & Customer Udhaar Tools**:
   - Dynamic UPI payment QR generation (Google Pay / PhonePe / Paytm).
   - Printable GST receipts.
   - Weighted Average Cost (WAC) restock calculation formula: `floor((existing_qty*existing_wac + added_qty*cost) / (existing_qty + added_qty) + 0.5)`.
   - 1-Click WhatsApp payment reminders drafting direct `wa.me` links in Tamil & English.

---

## 🚀 Quick Start (Running Locally)

### Option A: Using the built-in Python Server
```bash
python3 server.py
```
Open **[http://localhost:8000](http://localhost:8000)** in your browser.

### Option B: Direct Browser Opening
Simply double-click or open `index.html` in Google Chrome, Safari, or Microsoft Edge.

---

## 🗣️ Voice Commands to Try

| Command | Language | Intent |
|---|---|---|
| `"2 kg sakkarai, 1 packet milk cash"` | Tanglish | Direct Cash Sale |
| `"ரெண்டு கிலோ சர்க்கரை ஒரு பாக்கெட் பால் கேஷ்"` | Tamil | Direct Cash Sale |
| `"Murugan udhaar 500 rooba"` | Tanglish | Customer Credit Sale |
| `"Murugan 200 repayment"` | English | Customer Credit Repayment |
| `"sakkarai stock evalo"` | Tanglish | Stock Query |
| `"tea expense 30 rooba"` | Tanglish | Operating Expense |
| `"innikki sales evalo"` / `"today sales"` | Tanglish/English | BI Sales Briefing |

---

## 📁 Repository Structure
```
scalar2/
├── index.html        # Responsive Single Page Application (PWA)
├── app.js            # Money domain, NLU parsers, append-only ledgers, metrics
├── server.py         # Python server (HTTP + REST v1 endpoints)
├── manifest.json     # PWA manifest
├── sw.js             # Service Worker for offline-first caching
├── main.md           # Master Engineering Blueprint Specification
└── README.md         # Documentation & guide
```
