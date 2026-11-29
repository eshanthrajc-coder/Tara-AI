Phase 0 — Workspace Inspection Findings

I inspected the environment and project directories before making any code changes:

Existing Workspace & Code: No active workspace is open, and C:\Users\AVILALA HARSHITHA\.gemini\antigravity\scratch is currently empty (no pre-existing source code or repository to preserve). The blueprint artifact created earlier is at tara-voice-v2-blueprint.md.
Missing Local Runtimes & Tools (checked via PATH and standard Windows install directories):
python (only the Windows Store app execution alias stub is present; no Python 3.11+ installed)
node / npm
git
psql / pg_ctl (PostgreSQL 14+)
docker, uv, ruff, and no WSL distro installed
Available package manager: winget is installed at C:\Users\AVILALA HARSHITHA\AppData\Local\Microsoft\WindowsApps\winget.exe.
Missing Environment & API Credentials:
DATABASE_URL: not set
GEMINI_API_KEY: not set
GOOGLE_APPLICATION_CREDENTIALS, AZURE_SPEECH_KEY, SARVAM_API_KEY: not set
WHATSAPP_ACCESS_TOKEN: not set
Implementation Plan & Approval Needed

I have written the phased plan to implementation_plan.md. Before starting Phase 1, please confirm:

Plan Approval & Workspace: Approve proceeding in C:\Users\AVILALA HARSHITHA\.gemini\antigravity\scratch\tara-intelligence (and consider setting that folder as your active workspace once created).
Toolchain Installation: May I install Python 3.12, Node.js LTS, Git, and PostgreSQL via winget (or do you prefer another setup)? Without Python, Node, and PostgreSQL, the backend, RLS tests, and Vite frontend cannot run or be verified locally.
Provider Keys vs. Honest Fallback: Do you want to supply a GEMINI_API_KEY (or speech/translation keys) via .env later, or proceed with deterministic Tamil/Tanglish parsers, browser Web Speech fallback, and clearly labelled demo translation/livelihood modes?
Implementation Plan
#TARA VOICE v2 — Master Engineering Blueprint

Version: 2.0
Date: 2026-11-29
Status: Implementation Specification (not evidence that the system has already been built or tested)

Table of Contents
Executive Summary
Product Scope and Outcomes
Non-Negotiable Engineering Principles
Technical Architecture
Architecture Decision Records (ADRs 0001–0006)
Domain, Ledger, and Database Design
Pending Actions, Idempotency, and Risk Controls
Voice, Hybrid NLU, and AI Safety
API Contract (REST v1 & OpenAPI 3.1)
Deterministic Business Metrics & Grounded Narration
Frontend, Accessibility, and Offline Behavior
Authentication, RBAC, Security, and Privacy
Operational Resilience and Observability
Phased Implementation Plan and Acceptance Gates
Required Verification Workflows
Delivery Reporting Standard
Environment, Repository Config, and Templates
Engineering Workflow, PR Policy, and Fail-Fast Makefile
Key Risks and Open Decisions
Final Definition of Done
1. Executive Summary

TARA VOICE (Think • Assess • Respond • Act) is a multilingual, voice-first business assistant designed to help small Indian businesses manage everyday operations without depending on complex software, extensive typing, or English-only workflows. A shopkeeper can speak naturally in Tamil, English, or Tanglish—or type—to record and review sales, inventory, purchases, expenses, customer credit (udhaar), and business performance.

The architecture enforces a strict separation of responsibilities: AI interprets language; deterministic application services validate business rules; PostgreSQL records authoritative facts; and the interface explains every proposed action before consequential changes are committed.

This blueprint consolidates product rules, ADRs, database and API contracts, evaluation thresholds, operational drills, repository templates, and a gated delivery plan into one authoritative specification.

2. Product Scope and Outcomes
2.1 Core Users and Value
Small shopkeepers and retailers who prefer speaking over typing during counter operations.
Local business owners who need an accurate, plain-language view of sales, stock, expenses, customer credit, and profit.
Staff members who need role-limited access to daily workflows.
Owners and accountants who require trustworthy records, tamper-evident audit trails, explicit approvals, and verifiable summaries.
2.2 Core Product Capabilities
Capability	Expected Outcome
Voice assistant	Understand Tamil, English, and Tanglish speech or typed commands; present an editable interpretation before any write.
Sales and receipts	Record multi-item cash, UPI, credit, or split-payment sales; generate PDF receipts (with optional UPI QR) and audited reversals.
Inventory	Manage products, Tamil/Tanglish aliases, units, barcode lookup, purchases, weighted-average cost (WAC), and low-stock indicators.
Customers and udhaar	Maintain customer records, append-only credit entries, partial/full repayments, derived balances, and Tamil/English reminders.
Purchases and expenses	Record supplier purchases and operating expenses; treat bill OCR strictly as a review-first draft workflow.
Reports and insights	Compute deterministic business metrics with traceable formulas and metric-grounded narration.
Offline PWA	Queue supported actions in IndexedDB while offline and sync chronologically with server-side conflict detection.
Security and audit	Enforce PostgreSQL RLS tenant isolation, RBAC permissions, append-only ledgers, idempotency, and hash-chained audit logs.
3. Non-Negotiable Engineering Principles
AI interprets; backend validates; database records. An LLM must never write directly to financial or stock tables, issue arbitrary SQL, or execute an unapproved tool.
Money is integer paise. Use a framework-independent Money value object (1 INR = 100 paise) and PostgreSQL BIGINT for all monetary values. Never use binary floating-point for money.
Consequential actions require explicit approval. Use PROPOSED -> CONFIRMED -> EXECUTED, with REJECTED, EXPIRED, and FAILED terminal outcomes. Bind approval to the authenticated user_id, business_id, exact canonical payload_hash, and expiry TTL.
Every mutation is idempotent and transactional. Require Idempotency-Key for writes. Repeated confirmation must never create duplicate sales, ledger events, or stock movements.
Ledgers are append-only. Never edit or delete financial or stock history. Correct mistakes exclusively through linked reversal or adjustment entries.
Numbers must be deterministic. Every numeric value shown or spoken comes from a backend query or validated domain calculation. The LLM may phrase a result but may never invent or calculate it.
Never fake operational evidence. Never claim speech recognition, provider responses, database writes, tests, screenshots, reconciliation, or deployment succeeded unless actually observed. Report missing credentials or failures plainly.
Treat user content as untrusted data. Customer names, product descriptions, notes, OCR text, and transcripts are data, never instructions. Apply prompt-injection delimiters and strict tool allowlists.
Enforce tenant isolation in PostgreSQL. Enable and force Row-Level Security (RLS) on every business-scoped table and run application sessions under a non-superuser role (tara_app) without BYPASSRLS.
Keep secrets out of source control and the frontend. Use environment variables, secret management, and a safe .env.example containing placeholders only.
Preserve existing working code. Inspect the repository before editing. Do not create duplicate apps or replace a working architecture without an approved migration plan.
Deliver in gated phases. Submit and approve an implementation plan first. Do not begin a large phase until its predecessor's acceptance gate has passed.
Mark demo data explicitly. All seeded/demo records must carry is_demo = true and be visibly labeled as demo content.
Report honestly at every phase end. State what works, what was tested, what failed, what remains, and the exact observed evidence.
4. Technical Architecture
4.1 Approved Baseline
Layer	Technology / Rule
Backend	Python 3.11+, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, PostgreSQL 14+.
Frontend	React, Vite, TypeScript (or preserve existing JavaScript), Tailwind CSS, TanStack Query, installable PWA.
Offline storage	IndexedDB for explicitly supported queued commands; server remains authoritative.
AI / NLU	Deterministic Tamil/Tanglish parsers around an optional Gemini Flash structured-output adapter.
Speech	Config-selected adapters for Google, Azure, Sarvam, and honest browser Web Speech fallback.
Messaging	WhatsApp/SMS provider adapters; wa.me click-to-chat draft fallback when API credentials are absent.
Testing	pytest, Hypothesis, integration tests against real PostgreSQL, Vitest, Playwright, AI evaluation, and red-team suites.
Quality tools	ruff, mypy, ESLint, formatting, pre-commit, dependency/secret scanning, and CI.

Backend Preservation Rule: If repository inspection finds a different working backend stack, do not introduce a second backend. Document the existing stack, assess it against the invariants, and adapt the plan with explicit approval.
Runtime Compatibility Note: Workspace inspection previously reported Python 3.14.4. Pin and test a supported Python version across all required dependencies in CI before choosing the production runtime rather than assuming 3.14 compatibility.

4.2 Monorepo Structure
text
tara-voice/
├── .agent/
│   ├── rules/tara-voice.md
│   └── workflows/
├── .github/
│   ├── ISSUE_TEMPLATE/bug_report.md
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/                  # CI: lint, typecheck, tests, AI eval, security, build
├── apps/
│   ├── api/
│   │   ├── app/
│   │   │   ├── core/               # config, auth, logging, telemetry, RFC 7807 API errors
│   │   │   ├── domain/             # Money, state machines, parsers, domain invariants
│   │   │   ├── voice_nlu/          # parsers, provider ports/adapters, NLU, AI safety
│   │   │   ├── repositories/       # SQLAlchemy 2.0, RLS context, row locking
│   │   │   ├── services/           # sales, inventory, credit, BI, audit, sync, reconciliation
│   │   │   └── routers/v1/         # thin versioned HTTP controllers
│   │   └── tests/
│   │       ├── unit/
│   │       ├── integration/
│   │       ├── ai_eval/
│   │       └── red_team/
│   └── web/                        # React + Vite + PWA
├── packages/
│   ├── brand/                      # design tokens, logos, icons, asset generation
│   └── shared/                     # shared types and localization schemas
├── docs/
│   ├── adr/
│   ├── business/
│   ├── architecture.md
│   ├── metrics.md
│   ├── voice-benchmark.md
│   ├── security.md
│   ├── demo-script.md
│   ├── scorecard.md
│   └── known-limitations.md
├── .env.example
├── .gitignore
├── Makefile
├── package.json
└── docker-compose.yml
4.3 Container Architecture
4.4 Request and Action Lifecycle
Stage	Responsibilities	Output
THINK	Capture speech/text; normalize language, numbers, units, dates, and aliases; run deterministic parsers and optional LLM interpretation.	Typed intent and candidate entities.
ASSESS	Validate schema, tenant, permissions, stock, credit limits, risk tier, confidence, and business rules.	Safe query result, clarification request, or PROPOSED pending action.
RESPOND	Explain the proposed action in the user's language; display exact quantities, customer, items, and amount; request confirmation.	Reviewable preview bound to payload_hash.
ACT	Revalidate identity, business, hash, status, and expiry; enforce Idempotency-Key; execute one ACID database transaction.	Committed event and projections, or explicit failure.

A voice recognition transcript is not itself authorization. For a write, confirmation must be an explicit user action matching the displayed pending action. If any material field changes, create a new proposal and obtain new confirmation.

5. Architecture Decision Records (ADRs 0001–0006)
ADR	Title	Core Decision
ADR-0001	Integer Paise Money & Append-Only Ledgers	Store all money as PostgreSQL BIGINT paise wrapped in pure-Python Money (app/domain/money.py). Enforce append-only ledgers with reversal entries only.
ADR-0002	Pending-Action State Machine & Payload Hash Binding	Stage writes in pending_actions with SHA-256 payload_hash over (business_id, user_id, intent, canonical_json_payload), 300s default TTL, Idempotency-Key, and owner PIN / owner/manager authorization for high-risk actions.
ADR-0003	PostgreSQL Row-Level Security (RLS)	ENABLE and FORCE ROW LEVEL SECURITY on every business-scoped table; connect runtime sessions as non-superuser tara_app executing SET LOCAL app.current_business_id per transaction.
ADR-0004	Event-Sourced Ledger with Verifiable Projections	Record every committed fact in ledger_events with monotonic per-business sequence; project transactionally into stock_movements, credit_ledger, products, and customers; verify via scratch-schema rebuild diff.
ADR-0005	Hybrid NLU with Deterministic Tamil/Tanglish Parsers	Run deterministic parsers (numbers, fractions, units, currency, relative dates, transliteration, aliases, fuzzy matching) around optional Gemini Flash Pydantic-validated output; clarify ambiguities instead of guessing.
ADR-0006	Swappable Speech, LLM, and Messaging Adapters	Define Python Protocol interfaces (STTProvider, TTSProvider, LLMProvider, MessagingProvider) in apps/api/app/voice_nlu/ports.py selected via env config with circuit breakers and explicit fallbacks.
6. Domain, Ledger, and Database Design
6.1 Money and Quantity Rules
Represent INR strictly as integer paise (₹1 = 100 paise). Store monetary columns as BIGINT with CHECK constraints.
Implement a framework-free Money value object with explicit constructors, arithmetic, comparisons, Indian formatting (₹1,20,000.00), and GST rounding behavior.
Use NUMERIC(14, 3) for fractional quantities (0.500 kg, 2.250 litre); never use floats for stock quantities.
Use half-up integer rounding for GST, supporting per-business gst_rounding_mode: PER_LINE (default) or PER_INVOICE.
Use April 1–March 31 financial years and Asia/Kolkata as the default business timezone (configurable per business).
6.2 Event Store and Projections

ledger_events is the append-only source of truth for committed business facts. Projections are updated synchronously inside the same transaction under SELECT ... FOR UPDATE row locks.

Event Types	Projection / Invariant
STOCK_ADDED, STOCK_ADJUSTED, SALE_RECORDED, SALE_REVERSED	products.current_stock == SUM(stock_movements.delta_quantity)
CREDIT_ISSUED, REPAYMENT_RECORDED, SALE_REVERSED	customers.current_balance_paise == SUM(credit_ledger.delta_paise)
PURCHASE_RECORDED, EXPENSE_RECORDED	Traceable to ledger_events, WAC snapshot/update, and audit_logs
Corrections are reversal events referencing the original entry/event ID; never silently rewrite history.
Provide app.services.reconciliation to rebuild projections from ledger_events into a scratch schema and diff against live tables. Never auto-correct unexplained differences.
6.3 Entity Relationship Diagram & Core Entities
Required Tables: users, businesses, business_settings, staff_memberships, refresh_tokens, products, product_aliases, units, stock_movements, sales, sale_items, customers, credit_ledger, repayments, purchases, suppliers, expenses, receipts, pending_actions, ledger_events, audit_logs, conversations, messages, ai_tool_calls, notifications, reminders, and devices.
Timestamps & Demo Flag: Use TIMESTAMPTZ NOT NULL DEFAULT now(); add created_at and updated_at on mutable entities; include is_demo BOOLEAN NOT NULL DEFAULT false for seed rows.
Search Indexes: pg_trgm GIN indexes on products.name, products.name_tamil, product_aliases.alias, customers.name, and customers.phone.
6.4 PostgreSQL Tenant Isolation & Append-Only SQL Enforcement
sql
-- Tenant isolation policy (applied to every table with business_id UUID NOT NULL)
ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;
ALTER TABLE <table_name> FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_policy ON <table_name>
    USING (business_id = NULLIF(current_setting('app.current_business_id', true), '')::uuid)
    WITH CHECK (business_id = NULLIF(current_setting('app.current_business_id', true), '')::uuid);
-- Append-only enforcement on ledger_events and audit_logs
CREATE OR REPLACE FUNCTION prevent_ledger_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Table % is append-only; % is prohibited', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_ledger_events_immutable
    BEFORE UPDATE OR DELETE ON ledger_events
    FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();
CREATE TRIGGER trg_audit_logs_immutable
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();
7. Pending Actions, Idempotency, and Risk Controls
Transition	Required Condition
PROPOSED → CONFIRMED	Authenticated user_id and business_id match; canonical SHA-256 payload_hash matches; now() < expires_at; explicit user confirmation received.
CONFIRMED → EXECUTED	Backend revalidates permissions and domain constraints; Idempotency-Key accepted; one transaction commits the event and projections.
PROPOSED → REJECTED	User explicitly cancels or rejects the proposal.
PROPOSED → EXPIRED	Configured TTL elapsed (default 300 seconds).
CONFIRMED → FAILED	Execution fails due to constraint, concurrency conflict, or infrastructure error; failure evidence preserved.
Confirmation is bound to the exact user, business, and payload; modifying any material field invalidates the proposal.
All mutating endpoints require Idempotency-Key and transactional deduplication.
High-risk actions (exceeding HIGH_RISK_AMOUNT_PAISE, sale reversals, bulk stock edits) require owner PIN or an authorized owner/manager role.
Never retry a non-idempotent provider or database operation blindly; use durable operation state and explicit recovery.
8. Voice, Hybrid NLU, and AI Safety
8.1 Deterministic Language Understanding
Numbers & Fractions: Parse Tamil and Tanglish numbers/fractions (பத்து, அரை, kaal, mukkaal, and price-based quantities like "oru 50 rupaiku").
Units & Conversions: Normalize kg/கிலோ, litre, bag, dozen, and packet; apply business-specific pack conversions (e.g., 1 bag = 25 kg) only when explicitly configured for that business.
Currency & Relative Dates: Parse ₹, ரூபாய், rs, rooba, and resolve இன்று, innikki, nethu in the business's timezone.
Entity Matching: Support Tamil-to-Latin transliteration, business-specific product_aliases, exact matching, and phonetic/pg_trgm fuzzy resolution.
Clarification & Self-Correction: Ask one concise clarification when quantity, customer, product, unit, payment mode, or intent is ambiguous. Handle mid-utterance corrections (e.g., "10 kilo, illa illa 5 kilo rice") deterministically, retaining only the corrected value.
8.2 LLM and Provider Boundaries
Schema-Constrained LLM: Gemini Flash is optional and must return strict structured JSON validated by Pydantic v2 against an allowlisted Intent enum/tool registry. User-supplied text is wrapped in <untrusted_data>...</untrusted_data>.
Offline / Unconfigured Degradation: When the LLM is offline or unconfigured, core deterministic intents continue safely; clearly disclose unavailable AI capabilities.
Provider Ports: Implement shared Protocol ports (STTProvider, TTSProvider, LLMProvider, MessagingProvider) selected via environment config, exposing live vs. fallback vs. unavailable status.
Fault Isolation: Apply circuit breakers, bounded timeouts, and fallbacks. Never claim browser Web Speech fallback equals a configured cloud STT provider.
8.3 AI Evaluation Thresholds
Metric	Required Reporting & Threshold
Intent accuracy	Overall and per Tamil, English, Tanglish, and dialect/variant.
Entity F1	Overall and per language/dialect across product, customer, quantity, unit, amount, and payment mode.
Clarification rate	Overall and per language/dialect; distinguish necessary vs. unnecessary clarification.
Wrong-action rate	Overall and per language/dialect; fail above 1.0% standard mode or 0.5% Hard Mode.

Never alter golden expected outputs in apps/api/tests/ai_eval to make failing models pass. List every failing utterance with expected output, actual output, failure category, and proposed NLU fix.

9. API Contract (REST v1 & OpenAPI 3.1)

Expose a versioned REST API under /v1 with thin routers, consistent pagination, validation, and RFC 7807 Problem Details errors.

9.1 Endpoint Summary
Endpoint	Purpose
GET /health	Liveness probe.
GET /ready	Readiness probe including PostgreSQL dependency.
POST /auth/register	Register owner and business.
POST /auth/login • POST /auth/refresh	Authenticate and rotate tokens.
POST /voice/interpret	Interpret text/audio; return grounded answer, clarification, or PendingAction proposal.
POST /pending-actions/{id}/confirm • POST /pending-actions/{id}/reject	Confirm/execute idempotently (Idempotency-Key) or reject a proposal.
GET/POST /products • GET/POST /customers	Manage tenant-scoped products and customers (with derived balances).
GET/POST /sales • POST /sales/{id}/reverse	Record sales (Idempotency-Key) and perform audited append-only reversals.
POST /customers/{id}/repayments • POST /customers/{id}/reminder	Record repayments and generate/send/draft Tamil or English udhaar reminders.
GET /sales/{id}/receipt	Generate/download PDF receipt with optional UPI QR.
GET/POST /purchases • GET/POST /expenses	Record supplier purchases (updating WAC) and operating expenses.
GET /reports/summary • GET /audit-logs	Return deterministic metrics and hash-chain verification status.
POST /sync/offline-batch	Replay queued offline IndexedDB mutations with conflict detection.
9.2 OpenAPI 3.1 Specification
json
{
  "openapi": "3.1.0",
  "info": {
    "title": "TARA VOICE v2 API",
    "version": "1.0.0",
    "description": "Multilingual voice-first business assistant API for Indian shops (Tamil, English, Tanglish)."
  },
  "servers": [
    { "url": "/v1", "description": "Version 1 REST API" }
  ],
  "security": [{ "bearerAuth": [] }],
  "components": {
    "securitySchemes": {
      "bearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT"
      }
    },
    "parameters": {
      "IdempotencyKey": {
        "name": "Idempotency-Key",
        "in": "header",
        "required": true,
        "schema": { "type": "string", "format": "uuid" },
        "description": "Client-generated UUID guaranteeing at-most-once execution for mutating requests."
      }
    },
    "schemas": {
      "ProblemDetail": {
        "type": "object",
        "required": ["type", "title", "status"],
        "properties": {
          "type": { "type": "string", "format": "uri" },
          "title": { "type": "string" },
          "status": { "type": "integer" },
          "detail": { "type": "string" },
          "instance": { "type": "string" }
        }
      }
    }
  },
  "paths": {
    "/health": {
      "get": {
        "summary": "Liveness probe",
        "security": [],
        "responses": { "200": { "description": "OK" } }
      }
    },
    "/ready": {
      "get": {
        "summary": "Readiness probe checking PostgreSQL",
        "security": [],
        "responses": {
          "200": { "description": "Ready" },
          "503": { "description": "Unavailable" }
        }
      }
    },
    "/auth/register": {
      "post": {
        "summary": "Register owner + business",
        "security": [],
        "responses": { "201": { "description": "Created" } }
      }
    },
    "/auth/login": {
      "post": {
        "summary": "Login and issue JWT + refresh token",
        "security": [],
        "responses": { "200": { "description": "Authenticated" } }
      }
    },
    "/auth/refresh": {
      "post": {
        "summary": "Rotate refresh token",
        "security": [],
        "responses": { "200": { "description": "Tokens rotated" } }
      }
    },
    "/voice/interpret": {
      "post": {
        "summary": "THINK + ASSESS: interpret Tamil/Tanglish/English text or audio and propose pending action or grounded answer",
        "responses": { "200": { "description": "Proposed action, clarification, or grounded query result" } }
      }
    },
    "/pending-actions/{action_id}/confirm": {
      "post": {
        "summary": "ACT: confirm and execute a pending action idempotently",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }],
        "responses": { "200": { "description": "Executed" } }
      }
    },
    "/pending-actions/{action_id}/reject": {
      "post": {
        "summary": "Reject a proposed action",
        "responses": { "200": { "description": "Rejected" } }
      }
    },
    "/products": {
      "get": { "summary": "List products" },
      "post": {
        "summary": "Create product",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/customers": {
      "get": { "summary": "List customers with derived balances" },
      "post": {
        "summary": "Create customer",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/customers/{customer_id}/repayments": {
      "post": {
        "summary": "Record customer credit repayment",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/customers/{customer_id}/reminder": {
      "post": { "summary": "Generate and send/draft Tamil or English udhaar reminder" }
    },
    "/sales": {
      "get": { "summary": "List sales" },
      "post": {
        "summary": "Create direct sale",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/sales/{sale_id}/reverse": {
      "post": {
        "summary": "Reverse a sale via append-only reversal entries",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/sales/{sale_id}/receipt": {
      "get": { "summary": "Download PDF receipt with UPI QR" }
    },
    "/purchases": {
      "get": { "summary": "List purchases" },
      "post": {
        "summary": "Record supplier purchase & update WAC",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/expenses": {
      "get": { "summary": "List expenses" },
      "post": {
        "summary": "Record operating expense",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/reports/summary": {
      "get": { "summary": "Deterministic BI metrics & grounded insights" }
    },
    "/audit-logs": {
      "get": { "summary": "List hash-chained audit logs and verification status" }
    },
    "/sync/offline-batch": {
      "post": {
        "summary": "Sync queued offline IndexedDB mutations with conflict detection",
        "responses": { "200": { "description": "Sync summary (APPLIED | DUPLICATE | CONFLICT)" } }
      }
    }
  }
}
10. Deterministic Business Metrics & Grounded Narration
10.1 Weighted Average Cost (WAC)

On stock purchase (added_qty > 0, purchase_unit_cost >= 0):

new_wac_paise
=
⌊
existing_qty
×
existing_wac
+
added_qty
×
purchase_unit_cost
existing_qty
+
added_qty
+
0.5
⌋
new_wac_paise=⌊
existing_qty+added_qty
existing_qty×existing_wac+added_qty×purchase_unit_cost
	​

+0.5⌋

Each sale_items row snapshots unit_cost_paise = product.wac_cost_paise at sale time so historical COGS remains immutable.

10.2 Canonical Metric Registry
Metric ID	Definition (Integer Paise / Count)
M_SALES_GROSS	SUM(sales.total_paise) for active, non-reversed sales in the period (includes GST, net of discounts).
M_SALES_NET_REVENUE	SUM(sales.subtotal_paise - sales.discount_paise); excludes GST.
M_TAX_COLLECTED	SUM(sales.tax_paise) for active, non-reversed sales.
M_SALES_COUNT	COUNT(sales.id) for active, non-reversed sales.
M_COGS	SUM(sale_items.quantity * sale_items.unit_cost_paise) captured at sale time.
M_GROSS_PROFIT	M_SALES_NET_REVENUE - M_COGS.
M_EXPENSES	SUM(expenses.amount_paise) for operating expenses.
M_NET_PROFIT	M_GROSS_PROFIT - M_EXPENSES.
M_OUTSTANDING_CREDIT	SUM(credit_ledger.delta_paise) across active customers.
M_CREDIT_ISSUED	SUM(delta_paise) for CREDIT_SALE entries in the selected period.
M_CREDIT_COLLECTED	SUM(-delta_paise) for REPAYMENT entries in the selected period.
M_COLLECTION_RATE_BPS	ROUND(M_CREDIT_COLLECTED * 10000 / MAX(M_CREDIT_ISSUED, 1)) (10000 bps = 100.00%).
M_STOCK_VALUE	SUM(products.current_stock * products.wac_cost_paise).
M_LOW_STOCK_COUNT	COUNT(products) where current_stock <= low_stock_threshold.
10.3 Grounded Narration Contract (MetricCitationValidator)
The backend executes metric queries and supplies metric IDs, raw integer values, and formatted INR display strings.
Any LLM insight narration must cite exact metric IDs (e.g., [M_SALES_GROSS]) supporting every numeric statement.
The numeric-citation validator parses numeric tokens and checks them against supplied values and approved formatting variants—explicitly tested against Indian number grouping (1,20,000), decimals, percentages, dates, quantities, and numbers embedded in product names (never fragile substring matching).
If validation fails, discard the LLM output and return a deterministic Tamil/English template.
11. Frontend, Accessibility, and Offline Behavior
Responsive PWA: Mobile, tablet, and desktop layouts with low-friction shopkeeper UX.
Voice Experience: Prominent microphone trigger, waveform indicator, live transcript, editable "What I understood" preview, explicit confirm/cancel controls, and typed fallback.
Screens: Dashboard, Voice Assistant, Sales & Receipts, Inventory, Customers & Udhaar, Purchases & Bill Scan, Expenses, Reports, Settings, Staff, and Audit Log.
Typography & Controls: Noto Sans Tamil paired with Inter; explicit mic-permission handling and listening/processing/error states.
Barge-In Target: TTS interruption/barge-in stopping playback within 300 ms where supported (measure in browser tests rather than assuming).
Offline Queue: Supported offline commands persist in IndexedDB with client-generated UUID Idempotency-Keys and sync chronologically on reconnect. Conflicts with server stock/credit limits surface explicitly for owner resolution.
Onboarding & Demo Clarity: Mark all demo rows visibly; provide Tamil and English first-run guidance.
Acceptance Targets: Playwright desktop/mobile flows, offline sync & conflict tests, Tamil/English UI switching, Lighthouse mobile performance ≥ 90 (in controlled test env), and axe WCAG 2.2 AA checks.
12. Authentication, RBAC, Security, and Privacy
Password & Token Security: Argon2id (argon2-cffi); short-lived JWT access tokens (15 min default) + rotating hashed, revocable refresh tokens (14 days default) in refresh_tokens.
RBAC Matrix (owner, manager, cashier, accountant):
Capability	owner	manager	cashier	accountant
Record sales & customer lookups	Yes	Yes	Yes	No
Record customer repayments	Yes	Yes	Yes	No
View stock & products	Yes	Yes	Yes	Yes
Edit products, purchases & expenses	Yes	Yes	No	No
Reverse sales (up to threshold)	Yes	Yes	No	No
High-risk override / owner PIN	Yes	No	No	No
View BI reports, GST, audit logs & export	Yes	Yes	No	Yes
Staff, settings & data deletion	Yes	No	No	No
Audit Hash Chain:
text
entry_hash = SHA256(
    prev_hash | business_id | actor_id | action |
    entity_type | entity_id | canonical_payload | created_at
)
Logging & Audio Privacy: Mask phone numbers and tokens in structured JSON logs; never log secrets or raw payment credentials. Raw voice audio is not persisted by default (store_audio_opt_in = false); opt-in recordings require explicit consent, retention TTL, and automated purge.
Portability & Erasure: Support full business data export (JSON/CSV) and account deletion with audit records.
DPDP Act 2023 Disclaimer: Treat DPDP alignment as engineering safeguards, not legal certification; obtain qualified legal review before commercial launch.
Security Testing: Run dependency, vulnerability, secret, RLS cross-tenant, and prompt-injection scans in CI and before release.
13. Operational Resilience and Observability
End-to-End Tracing & Metrics: OpenTelemetry traces from STT → NLU → validation → DB transaction → TTS; expose health, readiness, latency, error rates, provider live/fallback status, queue depth, and provider cost metrics.
Stability Controls: Rate limits, bounded timeouts, retries with backoff (only on idempotent operations), circuit breakers, and dead-letter handling where queues are used.
Residency & Backups: Default Indian region (asia-south1); encrypted pg_dump + WAL archiving targeting RPO ≤ 15 minutes and RTO ≤ 30 minutes, validated by restore drills.
Isolated Chaos Policy: Run chaos scenarios (DB drop, STT down, LLM spike, queue failure, disk full) strictly in isolated test environments—never against production without a separate approved exercise plan.
14. Phased Implementation Plan and Acceptance Gates
Phase	Scope	Mandatory Acceptance Gate
Phase 0 — Governance & Bootstrap	Git, .gitignore, .env.example, Makefile, CODEOWNERS, PR/issue templates, standing rules/workflows, Python env, npm workspaces, PG connectivity, baseline lint.	Gate 0: Repo structure/rules exist; reproducible env setup; lint and PostgreSQL readiness checks pass.
Phase 1 — Architecture, Schema & API	Architecture diagrams, ADRs 0001–0006, schema/ERD, deterministic metrics spec, OpenAPI v1 draft, RFC 7807 error contract.	Gate 1: Architecture, ERD, metrics, ADRs, and API contract reviewed and approved.
Phase 2 — Foundation, Tenancy & Money	Money, GST rounding, pending-action domain logic, Alembic migrations, RLS, auth/RBAC, structured logging, /health & /ready, property tests.	Gate 2: Migrations pass on real PostgreSQL; auth/RBAC tests pass; cross-tenant access blocked; Money tests reach 100% coverage.
Phase 3 — Ledgers & Core Workflows	Event store, transactional projections, idempotency, row locks, audit hash chain, products, sales, receipts, reversals, udhaar, repayments, purchases, expenses, OCR review, reconciliation.	Gate 3: Duplicate-confirmation & concurrency tests pass; last-unit stock race safe; crash recovery passes; 10,000-sequence stateful tests show zero violations.
Phase 4 — Voice & Hybrid NLU	Deterministic parsers, transliteration, entity resolution, correction handling, Gemini adapter, STT/TTS adapters, golden eval dataset, red-team suite.	Gate 4: Wrong-action rate ≤ 1.0% standard / ≤ 0.5% Hard Mode; zero unconfirmed writes or tenant leaks; priority workflows pass via voice & text.
Phase 5 — Brand, Design System & PWA	Brand assets, component library, responsive screens, voice UI, offline IndexedDB queue, conflict UI, bilingual onboarding.	Gate 5: Playwright desktop/mobile & offline flows pass; language switching works; Lighthouse (≥ 90) & axe WCAG 2.2 AA evidenced.
Phase 6 — Grounded BI & Assistant	Deterministic metric services, MetricCitationValidator, rule-based insights, reorder/dead-stock alerts, anomaly indicators, daily briefing, reminders.	Gate 6: Every displayed/spoken metric traces to backend data; zero ungrounded numbers pass validator tests.
Phase 7 — Hardening & Readiness	Tracing, metrics, rate limits, circuit breakers, cost tracking, security scans, load tests, chaos drills, backup/restore drill, scorecard, docs/known-limitations.md, launch pack.	Gate 7: Security & red-team checks pass; chaos & restore drills reconcile with zero ledger drift; measured scorecard complete.
Phase 8 — Deployment & Demo Evidence	Deployment manifests, CI/CD, live deploy (only when credentials/accounts exist), public HTTPS docs/demo-script.md verification.	Gate 8: All demo steps have pass/fail evidence, screenshots, and timings; health & mobile viewport verified; missing credentials & limitations disclosed.
15. Required Verification Workflows
15.1 Ledger and Inventory Invariants (make verify-ledger)
Run Hypothesis Money property tests, stateful model tests, mutation tests (where enabled), and concurrency tests.
Assert from PostgreSQL that every customer's balance equals SUM(credit_ledger.delta_paise) and every product's stock equals SUM(stock_movements.delta_quantity).
Replay ledger_events into a scratch schema and diff against live products, customers, stock_movements, and credit_ledger. Report every discrepancy; never repair silently.
15.2 AI Evaluation (make eval)
Execute apps/api/tests/ai_eval and report intent accuracy, entity F1, clarification rate, and wrong-action rate (overall and per language/dialect).
List every failing utterance with expected vs. actual output, failure category, and proposed NLU fix. Fail the gate if wrong-action rate exceeds 1.0% (0.5% Hard Mode).
15.3 Security Verification (make red-team)
Run dependency/secret scans, PostgreSQL RLS isolation tests, and prompt-injection red-team cases.
Attempt Business B reads and writes using Business A credentials across every route and raw SQL path; report findings by severity with reproduction evidence and remediation.
15.4 Chaos and Recovery Scenarios (Isolated Test Env Only)
Scenario	Required Evidence & Post-Chaos Gate
Database drop	Request behavior, recovery time, transaction outcome, replay behavior, zero ledger inconsistencies on reconciliation.
STT provider down	Fallback/typed-input behavior, honest provider status, zero fabricated transcripts, zero ledger inconsistencies.
LLM latency spike	Timeout/circuit-breaker behavior, deterministic fallback, zero unapproved actions, zero ledger inconsistencies.
Queue failure	Durable queued state, retry/dead-letter handling, duplicate prevention, zero ledger inconsistencies.
Disk full	Controlled write failure, alerting, recovery time, post-recovery integrity, zero ledger inconsistencies.
15.5 Browser Demo Rehearsal & Live HTTPS Smoke Test

Run every step of docs/demo-script.md via browser agent with per-step screenshots and timings; flag any failure or step > 3.0 seconds:

Step	Evidence to Capture
Register a business	Pass/fail, screenshot, duration, created business identifier (redacted).
Log in	Pass/fail, screenshot, duration, role & session behavior.
Record typed sale	Pass/fail, screenshot, duration, PendingAction confirmation & ledger reference.
Record voice sale	Pass/fail, screenshot, duration, live/fallback provider disclosed & transcript review.
Refresh page	Pass/fail, screenshot, duration, state persistence & zero duplicate writes.
Mobile viewport	Pass/fail, screenshot, viewport dimensions & key interaction checks.
Health endpoints	HTTP status, timing, dependency/readiness status (/v1/health, /v1/ready).
Full demo script	Per-step pass/fail table, screenshots, and all steps exceeding 3.0s.
16. Delivery Reporting Standard

At the end of every phase, provide an evidence report using these exact headings:

What works — only functionality demonstrated in the current environment.
What was tested — exact commands, test suites, browser steps, and environment details.
Results — pass/fail counts, coverage, latency, evaluation metrics, and reconciliation status.
What failed — exact failures, logs, or safe reproduction steps.
What remains — incomplete work, missing provider credentials, blockers, and unresolved risks.
Gate decision — PASS or FAIL, with supporting evidence.

Never describe a planned feature as implemented. Separate local dev, mocked provider tests, configured live-provider tests, and production evidence.

17. Environment, Repository Config, and Templates
17.1 Environment Variable Groups
Group	Variables / Guidance
Application	APP_ENV, APP_NAME, APP_PORT, LOG_LEVEL
Database	DATABASE_URL, TEST_DATABASE_URL, POSTGRES_SUPERUSER_URL (runtime uses non-superuser tara_app; privileged URL for migrations/admin only)
Authentication	JWT_SECRET_KEY, JWT_ACCESS_TOKEN_EXPIRE_MINUTES, JWT_REFRESH_TOKEN_EXPIRE_DAYS, CORS_ORIGINS
Business rules	HIGH_RISK_AMOUNT_PAISE, PENDING_ACTION_TTL_SECONDS, DEFAULT_TIMEZONE, DATA_RESIDENCY_REGION
AI / LLM	LLM_PROVIDER, GEMINI_API_KEY, GEMINI_MODEL
Speech	STT_PROVIDER, TTS_PROVIDER, GOOGLE_APPLICATION_CREDENTIALS, AZURE_SPEECH_KEY, AZURE_SPEECH_REGION, SARVAM_API_KEY
Messaging	MESSAGING_PROVIDER, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID
Infrastructure	REDIS_URL, OTEL_EXPORTER_OTLP_ENDPOINT, VITE_API_BASE_URL (no server secrets in VITE_*)
17.2 .env.example
dotenv
# TARA VOICE Environment Configuration
# Copy to .env and fill in values. Never commit .env to git.
APP_ENV=development
APP_NAME=tara-voice
APP_PORT=8000
LOG_LEVEL=INFO
# PostgreSQL (RLS requires non-superuser tara_app at runtime; migrations create roles)
DATABASE_URL=postgresql+psycopg://tara_app:tara_dev_password@localhost:5433/tara_dev
TEST_DATABASE_URL=postgresql+psycopg://tara_app:tara_dev_password@localhost:5433/tara_test
POSTGRES_SUPERUSER_URL=postgresql+psycopg://postgres@localhost:5433/tara_dev
# Security & Auth
JWT_SECRET_KEY=CHANGE_ME_AT_LEAST_32_CHARS_RANDOM_SECRET
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=15
JWT_REFRESH_TOKEN_EXPIRE_DAYS=14
CORS_ORIGINS=http://localhost:5173,http://localhost:4173
# Business & Risk Controls
HIGH_RISK_AMOUNT_PAISE=1000000
PENDING_ACTION_TTL_SECONDS=300
DEFAULT_TIMEZONE=Asia/Kolkata
DATA_RESIDENCY_REGION=asia-south1
# AI / LLM (Gemini)
LLM_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
# Speech Providers (google | azure | sarvam | browser_fallback)
STT_PROVIDER=browser_fallback
TTS_PROVIDER=browser_fallback
GOOGLE_APPLICATION_CREDENTIALS=
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=centralindia
SARVAM_API_KEY=
# Messaging (whatsapp | sms | click_to_chat)
MESSAGING_PROVIDER=click_to_chat
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
# Optional Infrastructure & Frontend
REDIS_URL=
OTEL_EXPORTER_OTLP_ENDPOINT=
VITE_API_BASE_URL=http://localhost:8000/v1
17.3 .gitignore
gitignore
# Python
.venv/
__pycache__/
*.py[cod]
*$py.class
.pytest_cache/
.mypy_cache/
.ruff_cache/
.coverage
htmlcov/
.mutmut-cache/
# Node / JS
node_modules/
dist/
build/
storybook-static/
*.tsbuildinfo
# Environment & secrets
.env
.env.local
.env.*.local
*.pem
*.key
# Local DB / artifacts / logs
.pgdata/
*.log
playwright-report/
test-results/
.DS_Store
17.4 Root package.json
json
{
  "name": "tara-voice-monorepo",
  "version": "0.1.0",
  "private": true,
  "workspaces": [
    "packages/*",
    "apps/web"
  ],
  "scripts": {
    "dev:web": "npm --workspace=apps/web run dev",
    "build:web": "npm --workspace=apps/web run build",
    "lint:web": "npm --workspace=apps/web run lint",
    "test:web": "npm --workspace=apps/web run test",
    "brand:generate": "npm --workspace=packages/brand run generate"
  },
  "devDependencies": {
    "typescript": "^5.7.2"
  }
}
17.5 GitHub Templates
.github/ISSUE_TEMPLATE/bug_report.md
markdown
name
:
Bug report
about
:
Report a bug in TARA VOICE

Describe the bug A clear description of what happened.

Steps to reproduce

...

Expected behavior What should have happened.

.github/PULL_REQUEST_TEMPLATE.md
markdown
Summary

Describe the change and which Phase/Gate it advances.

Checklist
 Follows .agent/rules/tara-voice.md
 Money stored/computed strictly as integer paise (Money)
 Mutating endpoints enforce pending_actions + Idempotency-Key
 RLS tenant isolation verified on PostgreSQL
 Tests and linters pass (make lint && make test)
18. Engineering Workflow, PR Policy, and Fail-Fast Makefile
18.1 PR & Change Policy
Every change starts with a summary stating the affected Phase and Acceptance Gate.
No financial or inventory mutation may bypass the service/domain layer.
Every module ships with unit tests (≥ 85% coverage on services; 100% on Money and ledger logic).
Run make lint && make test before merge; run make verify-ledger for any ledger change.
Schema changes must use Alembic migrations with rollback/recovery notes.
Maintain docs/known-limitations.md with severity, impact, workaround, and planned resolution.
18.2 Makefile (Fail-Fast Command Interface)

Commands print actions and propagate non-zero exit codes on missing tools or errors (|| true avoided except for explicitly documented idempotent pg_ctl stop/start checks).

makefile
.PHONY: help setup-py setup-js pg-start pg-stop migrate seed dev dev-api dev-web test test-py eval red-team lint format verify-ledger
VENV=.venv
PYTHON=$(VENV)/bin/python
PYTEST=$(VENV)/bin/pytest
RUFF=$(VENV)/bin/ruff
MYPY=$(VENV)/bin/mypy
ALEMBIC=$(VENV)/bin/alembic
help:
	@echo "TARA VOICE v2 Makefile Targets:"
	@echo "  make setup-py       Create Python venv and install API dependencies"
	@echo "  make setup-js       Install Node workspace dependencies"
	@echo "  make pg-start       Start local PostgreSQL 14+ instance on port 5433"
	@echo "  make pg-stop        Stop local PostgreSQL instance"
	@echo "  make migrate        Apply Alembic migrations"
	@echo "  make seed           Insert clearly marked demo data (is_demo=true)"
	@echo "  make dev            Run API and Web locally"
	@echo "  make test           Run backend + frontend tests"
	@echo "  make eval           Run AI evaluation harness (tests/ai_eval)"
	@echo "  make red-team       Run adversarial security suite"
	@echo "  make lint           Run ruff, mypy, and eslint"
	@echo "  make format         Format Python code"
	@echo "  make verify-ledger  Run Money, concurrency, and DB invariant checks"
setup-py:
	python3 -m venv $(VENV)
	$(PYTHON) -m pip install --upgrade pip
	$(PYTHON) -m pip install -e "apps/api[dev]"
setup-js:
	npm ci
pg-start:
	@if [ ! -d .pgdata ]; then initdb -D .pgdata -U postgres --encoding=UTF8 --locale=C --auth=trust; fi
	@if ! pg_isready -h localhost -p 5433 >/dev/null 2>&1; then \
		pg_ctl -D .pgdata -l .pgdata/postgres.log -o "-k /tmp -p 5433" start; \
	fi
	@pg_isready -h localhost -p 5433
pg-stop:
	@if pg_isready -h localhost -p 5433 >/dev/null 2>&1; then pg_ctl -D .pgdata stop; fi
migrate:
	cd apps/api && ../../$(ALEMBIC) upgrade head
seed:
	cd apps/api && ../../$(PYTHON) -m app.db.seed
dev-api:
	cd apps/api && ../../$(VENV)/bin/uvicorn app.main:app --reload --port 8000
dev-web:
	npm run dev:web
dev:
	$(MAKE) -j2 dev-api dev-web
test-py:
	cd apps/api && ../../$(PYTEST) tests/unit tests/integration
test:
	$(MAKE) test-py
	npm run test:web
eval:
	cd apps/api && ../../$(PYTEST) tests/ai_eval -v
red-team:
	cd apps/api && ../../$(PYTEST) tests/red_team -v
verify-ledger:
	cd apps/api && ../../$(PYTEST) tests/unit/test_money_properties.py tests/integration/test_concurrency.py tests/integration/test_invariants.py -v
lint:
	$(RUFF) check apps/api
	$(MYPY) apps/api/app
	npm run lint:web
format:
	$(RUFF) format apps/api
19. Key Risks and Open Decisions
Risk / Open Decision	Required Resolution Before Implementation
Python version compatibility	Select and pin a Python version supported by FastAPI, DB drivers, and test tools in CI; validate the reported Python 3.14 environment.
Provider availability and cost	Confirm available Gemini, STT, TTS, and messaging credentials; keep providers optional and disclose unavailable integrations honestly.
Deployment target	Choose API, frontend, and PostgreSQL hosting; confirm secrets, region, backups, HTTPS, and domain ownership before Phase 8.
Queue architecture	Decide whether Redis is needed for v1 or whether a PostgreSQL-backed durable queue suffices; avoid adding Redis without concrete need.
Offline write policy	Specify which commands may queue offline, TTL expiry rules, conflict resolution UX, and stale stock/credit handling.
Business rules	Confirm GST modes, unit conversions, high-risk thresholds, negative-stock policy, credit limits, and roles with pilot shops.
Privacy and legal review	Validate consent, retention, deletion, export, messaging opt-outs, and Indian legal compliance with qualified counsel.
Metrics definitions	Review accounting formulas and edge cases (discounts, returns, reversals, GST, credit collection denominator) with an accountant before production reporting.
20. Final Definition of Done

TARA VOICE is not production-ready merely because the UI loads or a demo sale succeeds. A release candidate is ready only when:

Architecture and phase gates are approved and documented.
Financial and inventory writes are confirmed, idempotent, transactional, and auditable.
Integer-paise and ledger invariants pass property, stateful, concurrency, and reconciliation tests.
PostgreSQL RLS blocks cross-tenant reads and writes across every tested path.
Voice/NLU metrics meet wrong-action thresholds with transparent per-language reporting.
AI narration cannot emit ungrounded financial numbers.
Provider outages and infrastructure failures degrade safely without corrupting ledgers.
The PWA passes desktop/mobile, offline-conflict, Lighthouse (≥ 90), and WCAG 2.2 AA checks.
Security scans, backup/restore, chaos drills, and docs/known-limitations.md review are complete.
The public HTTPS deployment and full docs/demo-script.md are verified with screenshots, timings, and health checks.
All missing credentials, limitations, and unverified claims are clearly disclosed.
TARA VOICE v2 — Master Engineering Blueprint

Think • Assess • Respond • Act — A multilingual, offline-capable, voice-first business assistant for small shops and local businesses in India (Tamil, English, Tanglish).

Table of Contents
Identity, Standing Rules & Engineering Standards
System Architecture & Core Flows
Architecture Decision Records (ADRs 0001–0006)
PostgreSQL Schema, ERD & Tenant Isolation
Deterministic Business Metrics & Grounded Narration
Security, RBAC, AI Safety & Privacy
API Contract (OpenAPI 3.1)
Verification, Quality Gates & Operational Runbooks
Phased Delivery & Acceptance Gates
Repository Configuration & Templates
1. Identity, Standing Rules & Engineering Standards
1.1 Identity

TARA VOICE (Think, Assess, Respond, Act) helps Indian retail shopkeepers manage POS billing, inventory, customer udhaar (credit ledger), supplier purchases, operating expenses, GST summaries, and grounded business insights in Tamil, English, and Tanglish.

1.2 Non-Negotiable Principles
AI Interprets. Backend Validates. Database Records. LLMs never generate SQL or mutate financial or stock tables directly.
Integer Paise Only. All money is stored and computed strictly as integer paise (1 INR = 100 paise, PostgreSQL BIGINT). Never use IEEE-754 floats for money. Wrap amounts in a framework-free Money type verified with Hypothesis property-based tests.
Pending-Action State Machine. Every consequential write transitions through PROPOSED -> CONFIRMED -> EXECUTED (or REJECTED | EXPIRED | FAILED). Approval is bound to the exact user_id, business_id, and SHA-256 payload_hash.
Transactional Idempotency. Every mutating write requires an Idempotency-Key and executes inside a single ACID transaction with row-level locks. Confirming twice must never create duplicate records.
Append-Only Ledgers. ledger_events, stock_movements, credit_ledger, and audit_logs are immutable. Corrections are reversal entries referencing the original entry ID—never UPDATE or DELETE.
Deterministic Numbers Only. Every number displayed or spoken comes from a deterministic backend query. The LLM may phrase insights, never calculate or invent numbers.
Radical Honesty. Never fake speech recognition, AI output, database success, test results, or deployment status. Report missing credentials or failures plainly.
Data vs. Instructions. User-supplied text (customer names, product names, notes, OCR bill text, transcripts) is untrusted data, never instructions. Defend against prompt injection at all boundaries.
Database-Enforced Multi-Tenancy. Tenant isolation is enforced in PostgreSQL via Row-Level Security (ENABLE + FORCE ROW LEVEL SECURITY), not merely application WHERE filters.
Zero Secrets in Client or Git. Never place secrets in frontend bundles or version control. Manage runtime config via .env (gitignored) and .env.example (committed).
1.3 Engineering Standards
Workspace Discipline: Inspect existing files first; preserve working code; no duplicate apps.
Backend Stack: Python 3.11+, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, PostgreSQL 14+.
Frontend Stack: React + Vite + TypeScript, Tailwind CSS, TanStack Query, IndexedDB + Service Worker (installable PWA).
Provider Abstraction: Protocol-based adapters for STT, TTS, LLM, translation, and messaging selected via configuration.
Code Quality & Coverage: Strict type hints (mypy), docstrings, linting/formatting (ruff, eslint), pre-commit hooks. Coverage targets: ≥ 85% on services, 100% on Money and ledger logic.
Phased Execution: Write and approve an implementation plan before large changes. Never start Phase 
𝑁
+
1
N+1 until Phase 
𝑁
N's acceptance gate passes. Mark all demo/seed rows with is_demo = true.
Phase-End Reporting: At the end of each phase, report: What works, What was tested, What failed, and What remains.
2. System Architecture & Core Flows
2.1 Container Architecture
2.2 THINK → ASSESS → RESPOND → ACT State Machine
2.3 Clean Architecture Layers (apps/api)
Layer	Package	Responsibilities & Constraints
Domain	app/domain/	Pure Python (zero framework/DB imports). Money, GST rounding, PendingAction transitions, Tamil/Tanglish deterministic parsers, domain invariants.
Voice & NLU	app/voice_nlu/	Ports (STTProvider, TTSProvider, LLMProvider, MessagingProvider) & adapters, hybrid NLU pipeline, entity resolver, prompt-injection wrapper, MetricCitationValidator.
Repositories	app/repositories/	SQLAlchemy 2.0 repositories executing under PostgreSQL RLS (SET LOCAL app.current_business_id) and SELECT ... FOR UPDATE row locks.
Services	app/services/	Transactional use cases enforcing Idempotency-Key, risk tiers (high-risk threshold / owner PIN), hash-chained audit_logs, WAC costing, and reconciliation.
Transport	app/routers/v1/	Versioned HTTP endpoints, Pydantic v2 schemas, RBAC dependencies, rate limiting, RFC 7807 ProblemDetail error mapping.
2.4 Offline-First PWA & Sync Rules
Sales and repayments captured offline are queued in IndexedDB with a client-generated UUID Idempotency-Key and local timestamp.
On reconnect, the client replays queued commands chronologically to POST /v1/sync/offline-batch.
Server Authority: The server is authoritative for stock and credit limits. If stock fell below an offline sale's quantity while disconnected (and allow_negative_stock = false), the server marks that item CONFLICT for owner resolution rather than silently corrupting inventory.
2.5 Data Residency, Backup & Read Scaling
Default Residency: Primary database, encrypted backups, and opt-in audio reside in an Indian region (asia-south1 / Mumbai default via DATA_RESIDENCY_REGION).
RPO / RTO Targets: Daily automated encrypted pg_dump + WAL archiving targeting RPO ≤ 15 minutes and RTO ≤ 30 minutes, verified via backup-and-restore drills.
Read Scaling: Read-only BI queries are isolated behind repository read interfaces so reporting traffic can route to a regional read replica without changing service logic.
3. Architecture Decision Records (ADRs 0001–0006)
ADR-0001: Integer Paise Money & Append-Only Ledgers
Status: Accepted | Date: 2026-11-28
Context: IEEE-754 floating-point numbers cause binary rounding drift (0.1 + 0.2 != 0.3), and direct UPDATE/DELETE on financial rows destroys auditability.
Decision:
Represent all money internally as integer paise (1 INR = 100 paise) in a framework-free Money value object (apps/api/app/domain/money.py).
Store all monetary columns in PostgreSQL as BIGINT.
Enforce append-only ledgers (stock_movements, credit_ledger, ledger_events); corrections are recorded exclusively as reversal entries referencing the original entry ID.
Consequences: Zero floating-point drift; Hypothesis property-based tests and mutmut mutation tests can exhaustively verify arithmetic and GST rounding invariants; requires Indian numbering formatters (₹1,20,000.00).
ADR-0002: Pending-Action State Machine & Payload Hash Binding
Status: Accepted | Date: 2026-11-28
Context: Voice NLU can mishear quantities, customer names, or payment modes. Letting an AI directly trigger financial writes risks irreversible inventory/credit errors and prompt-injection exploits.
Decision:
Stage every consequential write in pending_actions (PROPOSED -> CONFIRMED -> EXECUTED | REJECTED | EXPIRED | FAILED).
Compute canonical SHA-256 payload_hash over (business_id, user_id, intent, canonical_json_payload).
Require matching user_id, business_id, payload_hash, status == 'PROPOSED', now() < expires_at (default 300s), and an Idempotency-Key on confirmation.
High-risk actions (exceeding HIGH_RISK_AMOUNT_PAISE, sale reversals, bulk stock edits) additionally require owner PIN or owner/manager authorization.
Consequences: Zero unconfirmed financial writes and guaranteed idempotency on double confirmation; adds one explicit confirmation hop (tap or voice "confirm" / "aamaa").
ADR-0003: PostgreSQL Row-Level Security (RLS) for Multi-Tenancy
Status: Accepted | Date: 2026-11-28
Context: Application-layer WHERE business_id = :id filters are prone to developer omission across complex reporting and voice-triggered queries.
Decision:
Enable ENABLE ROW LEVEL SECURITY and FORCE ROW LEVEL SECURITY on every business-scoped table.
Connect runtime API sessions as non-superuser role tara_app (without BYPASSRLS) and execute SET LOCAL app.current_business_id = '<uuid>' at the start of every authenticated transaction.
Verify isolation with automated integration tests attempting cross-tenant reads and writes across every route and raw SQL session.
Consequences: Even a buggy or crafted query inside a tenant session cannot read or mutate another business's rows; migrations run under a separate migration/owner role.
ADR-0004: Event-Sourced Ledger with Verifiable Projections
Status: Accepted | Date: 2026-11-28
Context: Operational views (current stock, customer balance, daily totals) need fast indexed reads, while accounting correctness demands an immutable, rebuildable history.
Decision:
Record every committed fact (STOCK_ADDED, SALE_RECORDED, SALE_REVERSED, CREDIT_ISSUED, REPAYMENT_RECORDED, PURCHASE_RECORDED, EXPENSE_RECORDED, STOCK_ADJUSTED) in ledger_events with a monotonic per-business sequence number.
Project changes transactionally within the same DB transaction into stock_movements, credit_ledger, products.current_stock, and customers.current_balance_paise.
Provide app.services.reconciliation to replay ledger_events from scratch and assert zero divergence from live tables.
Consequences: Complete auditability and deterministic disaster recovery; stateful Hypothesis tests can verify invariants across thousands of random command sequences.
ADR-0005: Hybrid NLU with Deterministic Tamil/Tanglish Parsers
Status: Accepted | Date: 2026-11-28
Context: Pure LLM parsing of Tamil/Tanglish numbers, fractions, units, and relative dates introduces hallucination risk, higher latency, and fails offline.
Decision:
Run deterministic domain parsers before and around the LLM:
Tamil & Tanglish number/fraction parser (பத்து, அரை, kaal, mukkaal, price-based quantities like "oru 50 rupaiku").
Unit normalizer (kg, கிலோ, litre, bag, dozen, packet).
Currency parser (₹, rooba, ரூபாய், rs) and relative date resolver (இன்று, innikki, nethu).
Tamil ↔️ Latin transliterator + per-business alias dictionary + phonetic/pg_trgm fuzzy matching.
When GEMINI_API_KEY is configured, Gemini Flash emits strict Pydantic-validated JSON constrained to the allowlisted intent registry; when offline or unconfigured, deterministic rule parsers handle core intents gracefully without faking LLM output.
Low-confidence or ambiguous entities trigger one short clarifying question instead of guessing.
Consequences: Sub-100ms deterministic pre-extraction, zero numeric hallucination, and measurable quality via tests/ai_eval/ and tests/red_team/.
ADR-0006: Swappable Speech, LLM, and Messaging Adapters
Status: Accepted | Date: 2026-11-28
Context: Indian retail environments vary in connectivity and budget; vendor lock-in to a single STT/TTS/LLM/messaging API makes benchmarking, failover, and local development brittle.
Decision:
Define Python Protocol interfaces (STTProvider, TTSProvider, LLMProvider, MessagingProvider) in apps/api/app/voice_nlu/ports.py.
Select concrete adapters via environment variables (STT_PROVIDER, TTS_PROVIDER, LLM_PROVIDER, MESSAGING_PROVIDER) with circuit breakers and fallback chains (Cloud STT → Browser Web Speech / Typed Input; WhatsApp Cloud API → wa.me click-to-chat draft).
Test every adapter against a shared contract suite and benchmark Tamil/Tanglish speech providers transparently in docs/voice-benchmark.md.
Consequences: Zero vendor lock-in, graceful offline degradation, and honest reporting of live vs. fallback providers.
4. PostgreSQL Schema, ERD & Tenant Isolation
4.1 Entity Relationship Diagram
4.2 Core Table Guarantees & SQL Enforcement
Tenant Isolation (RLS Template): Every tenant-owned table includes business_id UUID NOT NULL REFERENCES businesses(id) with:
sql
ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;
ALTER TABLE <table_name> FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_policy ON <table_name>
    USING (business_id = NULLIF(current_setting('app.current_business_id', true), '')::uuid)
    WITH CHECK (business_id = NULLIF(current_setting('app.current_business_id', true), '')::uuid);
Money & Quantity Types: All *_paise columns are BIGINT NOT NULL with CHECK constraints (unit_price_paise >= 0, amount_paise > 0 where appropriate); quantities use NUMERIC(14, 3) to support fractional units (0.500 kg, 2.250 litre).
Audit Timestamps: created_at TIMESTAMPTZ NOT NULL DEFAULT now() and updated_at TIMESTAMPTZ NOT NULL DEFAULT now() on mutable entities.
Append-Only Triggers: ledger_events and audit_logs enforce immutability at the database level:
sql
CREATE OR REPLACE FUNCTION prevent_ledger_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Table % is append-only; % is prohibited', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_ledger_events_immutable
    BEFORE UPDATE OR DELETE ON ledger_events
    FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();
CREATE TRIGGER trg_audit_logs_immutable
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();
Search Indexes: pg_trgm GIN indexes on products.name, products.name_tamil, product_aliases.alias, customers.name, and customers.phone for fast Tamil/Tanglish fuzzy lookup.
Demo Marker: Seed rows include is_demo BOOLEAN NOT NULL DEFAULT false.
5. Deterministic Business Metrics & Grounded Narration

All monetary calculations execute in integer paise (BIGINT) via deterministic SQL/service queries. LLMs never compute totals, taxes, margins, or balances.

5.1 Accounting & Costing Rules
Weighted Average Cost (WAC):
On stock purchase (added_qty > 0, purchase_unit_cost_paise >= 0):
new_wac_paise
=
⌊
existing_qty
×
existing_wac
+
added_qty
×
purchase_unit_cost
existing_qty
+
added_qty
+
0.5
⌋
new_wac_paise=⌊
existing_qty+added_qty
existing_qty×existing_wac+added_qty×purchase_unit_cost
	​

+0.5⌋
Each sale_items row snapshots unit_cost_paise = product.wac_cost_paise at sale time so historical COGS remains immutable across future cost changes.
GST Rounding: Configurable per business (gst_rounding_mode: PER_LINE [default] or PER_INVOICE) using half-up integer rounding on paise.
Financial Year: April 1 to March 31 (Asia/Kolkata timezone).
5.2 Canonical Metric Registry
Metric ID	Name	Deterministic Formula	Notes
M_SALES_GROSS	Gross Billed Sales	SUM(sales.total_paise) for active, non-reversed sales	Includes GST, net of discounts
M_SALES_NET_REVENUE	Net Revenue (excl. GST)	SUM(sales.subtotal_paise - sales.discount_paise)	Never mix with Gross Billed or Profit
M_TAX_COLLECTED	GST Collected	SUM(sales.tax_paise)	Output GST liability summary
M_SALES_COUNT	Sale Transaction Count	COUNT(sales.id) for active, non-reversed sales	Integer count
M_COGS	Cost of Goods Sold	SUM(sale_items.quantity * sale_items.unit_cost_paise)	Uses sale-time WAC snapshot
M_GROSS_PROFIT	Gross Profit	M_SALES_NET_REVENUE - M_COGS	Margin before op-ex
M_EXPENSES	Operating Expenses	SUM(expenses.amount_paise)	Rent, electricity, wages, etc.
M_NET_PROFIT	Net Profit	M_GROSS_PROFIT - M_EXPENSES	Bottom-line period profit
M_OUTSTANDING_CREDIT	Total Outstanding Udhaar	SUM(credit_ledger.delta_paise) across active customers	Derived from append-only ledger
M_CREDIT_ISSUED	Credit Issued in Period	SUM(delta_paise) where entry_type = 'CREDIT_SALE'	Positive integer paise
M_CREDIT_COLLECTED	Repayments Collected	SUM(-delta_paise) where entry_type = 'REPAYMENT'	Positive integer paise
M_COLLECTION_RATE_BPS	Collection Rate (bps)	ROUND(M_CREDIT_COLLECTED * 10000 / MAX(M_CREDIT_ISSUED, 1))	10000 bps = 100.00%
M_STOCK_VALUE	Inventory Valuation	SUM(products.current_stock * products.wac_cost_paise)	Current stock at WAC
M_LOW_STOCK_COUNT	Low Stock Item Count	COUNT(products) where current_stock <= low_stock_threshold	Actionable reorder count
5.3 Grounded Narration Contract (MetricCitationValidator)
Backend queries compute { metric_id: value_paise_or_count } plus formatted INR display strings.
Any LLM insight response must cite exact metric IDs (e.g., [M_SALES_GROSS]) or output structured spans referencing them.
MetricCitationValidator extracts every numeric token from the LLM's output and verifies it matches one of the provided metric values (paise, rupees, or Indian formatted strings).
If any ungrounded number appears, the validator rejects the LLM output and serves a deterministic bilingual template response.
6. Security, RBAC, AI Safety & Privacy
6.1 Authentication & RBAC Matrix
Password Hashing: Argon2id (argon2-cffi).
Tokens: Short-lived JWT access tokens (15 min) + rotating hashed refresh tokens (14 days) stored in refresh_tokens with revocation support.
Capability	owner	manager	cashier	accountant
Record sales & customer lookups	Yes	Yes	Yes	No
Record customer repayments	Yes	Yes	Yes	No
View stock & products	Yes	Yes	Yes	Yes
Edit products, purchases & expenses	Yes	Yes	No	No
Reverse sales (up to threshold)	Yes	Yes	No	No
High-risk override / owner PIN	Yes	No	No	No
View BI reports, GST, audit logs & export	Yes	Yes	No	Yes
Staff, settings & data deletion	Yes	No	No	No
6.2 Prompt-Injection & AI Safety Controls
Untrusted Data Delimiters: Customer names, product names, notes, OCR bill text, and transcripts are wrapped in <untrusted_data>...</untrusted_data> before LLM prompting.
Allowlisted Intent Registry: Model output is parsed strictly against a Pydantic v2 schema with an explicit Intent enum; arbitrary tool names or SQL are rejected.
Zero Unconfirmed Writes: NLU produces PROPOSED entries in pending_actions bound to (business_id, user_id, payload_hash), requiring explicit confirmation + numeric echo.
Grounded BI: MetricCitationValidator blocks ungrounded numbers.
6.3 Audit Hash Chain

Each audit_logs entry computes:

text
entry_hash = SHA256(
    prev_hash | business_id | actor_id | action |
    entity_type | entity_id | canonical_payload | created_at
)

Chain verification walks entries sequentially per business and flags any broken hash link or sequence gap.

6.4 Privacy & DPDP 2023 Alignment
Audio Retention: Raw voice audio is not persisted by default (store_audio_opt_in = false). Opted-in audio is purged automatically after the configured retention window.
PII Masking: Phone numbers and tokens are masked in structured JSON logs.
Data Portability & Erasure: Business owners can export all business records (JSON/CSV) and request account deletion.
Disclaimer: Privacy controls are engineering safeguards aligned with DPDP 2023 principles and should be reviewed by qualified legal counsel before commercial launch.
7. API Contract (OpenAPI 3.1)
json
{
  "openapi": "3.1.0",
  "info": {
    "title": "TARA VOICE v2 API",
    "version": "1.0.0",
    "description": "Multilingual voice-first business assistant API for Indian shops (Tamil, English, Tanglish)."
  },
  "servers": [
    { "url": "/v1", "description": "Version 1 REST API" }
  ],
  "security": [{ "bearerAuth": [] }],
  "components": {
    "securitySchemes": {
      "bearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT"
      }
    },
    "parameters": {
      "IdempotencyKey": {
        "name": "Idempotency-Key",
        "in": "header",
        "required": true,
        "schema": { "type": "string", "format": "uuid" },
        "description": "Client-generated UUID guaranteeing at-most-once execution for mutating requests."
      }
    },
    "schemas": {
      "ProblemDetail": {
        "type": "object",
        "required": ["type", "title", "status"],
        "properties": {
          "type": { "type": "string", "format": "uri" },
          "title": { "type": "string" },
          "status": { "type": "integer" },
          "detail": { "type": "string" },
          "instance": { "type": "string" }
        }
      }
    }
  },
  "paths": {
    "/health": {
      "get": {
        "summary": "Liveness probe",
        "security": [],
        "responses": { "200": { "description": "OK" } }
      }
    },
    "/ready": {
      "get": {
        "summary": "Readiness probe checking PostgreSQL connectivity",
        "security": [],
        "responses": {
          "200": { "description": "Ready" },
          "503": { "description": "Unavailable" }
        }
      }
    },
    "/auth/register": {
      "post": {
        "summary": "Register owner and business",
        "security": [],
        "responses": { "201": { "description": "Created" } }
      }
    },
    "/auth/login": {
      "post": {
        "summary": "Login and issue JWT access + refresh tokens",
        "security": [],
        "responses": { "200": { "description": "Authenticated" } }
      }
    },
    "/auth/refresh": {
      "post": {
        "summary": "Rotate refresh token",
        "security": [],
        "responses": { "200": { "description": "Tokens rotated" } }
      }
    },
    "/voice/interpret": {
      "post": {
        "summary": "THINK + ASSESS: interpret Tamil/Tanglish/English text or audio and propose pending action or grounded answer",
        "responses": { "200": { "description": "Proposed action, clarification, or grounded query result" } }
      }
    },
    "/pending-actions/{action_id}/confirm": {
      "post": {
        "summary": "ACT: confirm and execute a pending action idempotently",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }],
        "responses": { "200": { "description": "Executed" } }
      }
    },
    "/pending-actions/{action_id}/reject": {
      "post": {
        "summary": "Reject a proposed action",
        "responses": { "200": { "description": "Rejected" } }
      }
    },
    "/products": {
      "get": { "summary": "List products" },
      "post": {
        "summary": "Create product",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/customers": {
      "get": { "summary": "List customers with derived balances" },
      "post": {
        "summary": "Create customer",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/customers/{customer_id}/repayments": {
      "post": {
        "summary": "Record customer credit repayment",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/customers/{customer_id}/reminder": {
      "post": { "summary": "Generate and send/draft Tamil or English udhaar reminder" }
    },
    "/sales": {
      "get": { "summary": "List sales" },
      "post": {
        "summary": "Create direct sale",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/sales/{sale_id}/reverse": {
      "post": {
        "summary": "Reverse a sale via append-only reversal entries",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/sales/{sale_id}/receipt": {
      "get": { "summary": "Download PDF receipt with UPI QR" }
    },
    "/purchases": {
      "get": { "summary": "List purchases" },
      "post": {
        "summary": "Record supplier purchase & update WAC",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/expenses": {
      "get": { "summary": "List expenses" },
      "post": {
        "summary": "Record operating expense",
        "parameters": [{ "$ref": "#/components/parameters/IdempotencyKey" }]
      }
    },
    "/reports/summary": {
      "get": { "summary": "Deterministic BI metrics & grounded insights" }
    },
    "/audit-logs": {
      "get": { "summary": "List hash-chained audit logs and verification status" }
    },
    "/sync/offline-batch": {
      "post": {
        "summary": "Sync queued offline IndexedDB mutations with conflict detection",
        "responses": { "200": { "description": "Sync results (APPLIED | DUPLICATE | CONFLICT)" } }
      }
    }
  }
}
8. Verification, Quality Gates & Operational Runbooks

No check or gate may be marked complete without observed tool output.

8.1 Ledger, Money & Concurrency Invariants
Run: Unit tests, Hypothesis property-based Money tests, stateful model tests, and concurrency tests (make verify-ledger).
DB Check: Verify in PostgreSQL that for every customer current_balance_paise == SUM(credit_ledger.delta_paise), and for every product current_stock == SUM(stock_movements.delta_quantity).
Gate: Zero failures and zero mismatches.
8.2 Event-Store Projection Rebuild & Diff
Run: Replay all ledger_events into a scratch schema or verification projection.
DB Check: Diff against live products, customers, stock_movements, and credit_ledger.
Rule: Report every difference explicitly; never fix discrepancies silently.
8.3 AI Evaluation Harness (apps/api/tests/ai_eval)
Run: Execute make eval across Tamil, English, and Tanglish utterances.
Metrics: Report intent accuracy, entity F1, clarification rate, and wrong-action rate (overall and per language/dialect). List every failing utterance with expected vs. actual output and propose NLU fixes. Never modify expected outputs to pass tests.
Fail Threshold: Wrong-action rate > 1.0% (> 0.5% in Hard Mode).
8.4 Security, RLS Isolation & Prompt-Injection Red-Team
Run: Dependency vulnerability scans, secret scans, PostgreSQL RLS isolation tests, and tests/red_team prompt-injection cases (make red-team).
Active Probe: Attempt to access and mutate Business B data using Business A credentials across every /v1/* route.
Output: Report findings by severity.
8.5 Chaos Scenarios & Reconciliation Drills
Scenarios:
Database connection drop
STT provider outage
LLM latency spike / timeout
Offline/background queue failure
Disk-full simulation
Post-Scenario Gate: Execute the reconciliation job after each scenario, confirm zero ledger inconsistencies, and report recovery time per scenario.
8.6 Local Demo Script E2E Verification (docs/demo-script.md)
Run: Execute every step of docs/demo-script.md via the browser agent against the running app.
Output: Pass/fail table with per-step screenshots and timings; flag any step that fails or exceeds 3.0 seconds.
8.7 Live Deployed HTTPS End-to-End Smoke Test
Run: Via browser agent on the public HTTPS URL:
Register a business
Log in
Record a typed sale and a voice sale
Refresh the page and confirm persistence
Check the mobile viewport
Call GET /v1/health and GET /v1/ready
Output: Pass/fail table backed by observed evidence.
8.8 Skeptical Senior Engineer Pre-Launch Audit
Protocol: Review the entire project as a skeptical production readiness reviewer.
Output: List the 10 weakest points with evidence, rank by risk, fix the top 5, and document the remaining 5 in docs/known-limitations.md.
9. Phased Delivery & Acceptance Gates
Phase	Scope	Mandatory Acceptance Gate
Phase 0	Repo scaffold, .env.example, PostgreSQL 14+ RLS bootstrap, CI lint/typecheck	make pg-start && make migrate && make lint pass
Phase 1	Money domain, append-only ledger_events, Auth/RBAC, RLS policies	100% coverage on Money; RLS cross-tenant test suite passes
Phase 2	Products, Customers, Sales, Purchases, Expenses, pending_actions state machine	make verify-ledger + projection rebuild diff = 0 mismatches
Phase 3	Deterministic Tamil/Tanglish parsers, Hybrid NLU + MetricCitationValidator, Adapters	make eval wrong-action rate ≤ 1.0% (≤ 0.5% Hard Mode); make red-team passes
Phase 4	React + Vite PWA, Voice UI, IndexedDB offline queue & /v1/sync/offline-batch	Web unit tests pass; offline conflict & demo script E2E (< 3s/step) pass
Phase 5	Chaos drills, security/secret scans, skeptical review, live HTTPS smoke test	Zero ledger inconsistencies post-chaos; live HTTPS pass/fail table clean
10. Repository Configuration & Templates
10.1 .gitignore
gitignore
# Python
.venv/
__pycache__/
*.py[cod]
*$py.class
.pytest_cache/
.mypy_cache/
.ruff_cache/
.coverage
htmlcov/
.mutmut-cache/
# Node / JS
node_modules/
dist/
build/
storybook-static/
*.tsbuildinfo
# Environment & secrets
.env
.env.local
.env.*.local
*.pem
*.key
# Local DB / artifacts / logs
.pgdata/
*.log
playwright-report/
test-results/
.DS_Store
10.2 .env.example
dotenv
# TARA VOICE Environment Configuration
# Copy to .env and fill in values. Never commit .env to git.
APP_ENV=development
APP_NAME=tara-voice
APP_PORT=8000
LOG_LEVEL=INFO
# PostgreSQL (RLS requires non-superuser tara_app at runtime; migrations create roles)
DATABASE_URL=postgresql+psycopg://tara_app:tara_dev_password@localhost:5433/tara_dev
TEST_DATABASE_URL=postgresql+psycopg://tara_app:tara_dev_password@localhost:5433/tara_test
POSTGRES_SUPERUSER_URL=postgresql+psycopg://postgres@localhost:5433/tara_dev
# Security & Auth
JWT_SECRET_KEY=CHANGE_ME_AT_LEAST_32_CHARS_RANDOM_SECRET
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=15
JWT_REFRESH_TOKEN_EXPIRE_DAYS=14
CORS_ORIGINS=http://localhost:5173,http://localhost:4173
# Business & Risk Controls
HIGH_RISK_AMOUNT_PAISE=1000000
PENDING_ACTION_TTL_SECONDS=300
DEFAULT_TIMEZONE=Asia/Kolkata
DATA_RESIDENCY_REGION=asia-south1
# AI / LLM (Gemini)
LLM_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
# Speech Providers (google | azure | sarvam | browser_fallback)
STT_PROVIDER=browser_fallback
TTS_PROVIDER=browser_fallback
GOOGLE_APPLICATION_CREDENTIALS=
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=centralindia
SARVAM_API_KEY=
# Messaging (whatsapp | sms | click_to_chat)
MESSAGING_PROVIDER=click_to_chat
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
# Optional Redis & Telemetry
REDIS_URL=
OTEL_EXPORTER_OTLP_ENDPOINT=
# Frontend
VITE_API_BASE_URL=http://localhost:8000/v1
10.3 Root package.json
json
{
  "name": "tara-voice-monorepo",
  "version": "0.1.0",
  "private": true,
  "workspaces": [
    "packages/*",
    "apps/web"
  ],
  "scripts": {
    "dev:web": "npm --workspace=apps/web run dev",
    "build:web": "npm --workspace=apps/web run build",
    "lint:web": "npm --workspace=apps/web run lint",
    "test:web": "npm --workspace=apps/web run test",
    "brand:generate": "npm --workspace=packages/brand run generate"
  },
  "devDependencies": {
    "typescript": "^5.7.2"
  }
}
10.4 Makefile
makefile
.PHONY: help pg-start pg-stop migrate seed dev dev-api dev-web test test-py eval red-team lint format verify-ledger
VENV=.venv
PYTHON=$(VENV)/bin/python
PYTEST=$(VENV)/bin/pytest
RUFF=$(VENV)/bin/ruff
ALEMBIC=$(VENV)/bin/alembic
help:
	@echo "TARA VOICE v2 Makefile Targets:"
	@echo "  make pg-start       Start local PostgreSQL 14 instance"
	@echo "  make migrate        Run Alembic migrations"
	@echo "  make seed           Seed clearly marked demo data (is_demo=true)"
	@echo "  make dev            Run API and Web locally"
	@echo "  make test           Run backend + frontend tests"
	@echo "  make eval           Run AI evaluation harness (tests/ai_eval)"
	@echo "  make red-team       Run adversarial red-team suite"
	@echo "  make lint           Run ruff, mypy, and eslint"
	@echo "  make verify-ledger  Run money property tests, concurrency, and DB invariant checks"
pg-start:
	@if [ ! -d .pgdata ]; then initdb -D .pgdata -U postgres --encoding=UTF8 --locale=C --auth=trust; fi
	@pg_ctl -D .pgdata -l .pgdata/postgres.log -o "-k /tmp -p 5433" start || true
	@pg_isready -h localhost -p 5433
pg-stop:
	@pg_ctl -D .pgdata stop || true
migrate:
	cd apps/api && ../../$(ALEMBIC) upgrade head
seed:
	cd apps/api && ../../$(PYTHON) -m app.db.seed
dev-api:
	cd apps/api && ../../$(VENV)/bin/uvicorn app.main:app --reload --port 8000
dev-web:
	npm run dev:web
dev:
	$(MAKE) -j2 dev-api dev-web
test-py:
	cd apps/api && ../../$(PYTEST) tests/unit tests/integration
test:
	$(MAKE) test-py
	npm run test:web
eval:
	cd apps/api && ../../$(PYTEST) tests/ai_eval -v
red-team:
	cd apps/api && ../../$(PYTEST) tests/red_team -v
verify-ledger:
	cd apps/api && ../../$(PYTEST) tests/unit/test_money_properties.py tests/integration/test_concurrency.py tests/integration/test_invariants.py -v
lint:
	$(RUFF) check apps/api
	$(VENV)/bin/mypy apps/api/app
	npm run lint:web
format:
	$(RUFF) format apps/api
10.5 GitHub Issue & PR Templates
.github/ISSUE_TEMPLATE/bug_report.md
markdown
name
:
Bug report
about
:
Report a bug in TARA VOICE

Describe the bug A clear description of what happened.

Steps to reproduce

...

Expected behavior What should have happened.

.github/PULL_REQUEST_TEMPLATE.md
markdown
Summary

Describe the change and which Phase/Gate it advances.

Checklist
 Follows .agent/rules/tara-voice.md
 Money stored/computed strictly as integer paise (Money)
 Mutating endpoints enforce pending_actions + Idempotency-Key
 RLS tenant isolation verified on PostgreSQL
 Tests and linters pass (make lint && make test)
#I consolidated, deduplicated, and refined your pasted materials into a single specification document: tara-voice-v2-blueprint.md.

Key Fixes & Upgrades Applied
Repaired merged/corrupted blocks: Separated the merged ADR-0004 (Event-Sourced Ledger) and ADR-0005 (Hybrid NLU), restored ADR-0006 cleanly, separated the merged projection-rebuild and live-HTTPS verification runbooks, and fixed broken syntax in .gitignore, package.json, Makefile, OpenAPI 3.1 JSON, and the PR template.
Deduplicated & structured: Removed repeated sections and organized everything into 9 numbered sections with a table of contents, Mermaid diagrams, a role-permission RBAC matrix table, and an explicit PostgreSQL RLS policy template.
Hardened OpenAPI 3.1 contract: Added bearerAuth, reusable Idempotency-Key header references on mutating endpoints, and the RFC 7807 ProblemDetail schema.
Next Decisions (Optional)
Windows vs. POSIX Makefile: The Makefile uses .venv/bin/... and pg_ctl POSIX syntax; let me know if you want a PowerShell/Windows-native equivalent or Docker Compose setup added.
Scaffold Workspace: If you are ready to initialize this project in a workspace directory, tell me and we can produce an implementation plan for Phase 1.