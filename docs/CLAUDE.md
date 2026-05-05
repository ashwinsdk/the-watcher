# THE WATCHER — CLAUDE.md
# Project Context File for AI-Assisted Development

---

## PROJECT IDENTITY

Name: the-watcher
Inspired by: The Watcher (Marvel) — an ancient being that observes everything
             and intervenes only when the integrity of the universe demands it.
Purpose: Academic peer review integrity verification system for Taylor & Francis.
Tagline: OBSERVE. ANALYZE. FLAG.

---

## WHAT THIS PROJECT DOES

The Watcher is a security and verification tool that protects the peer review
process in academic publishing. It solves two documented, expensive problems:

PROBLEM 1 — FAKE REVIEWER FRAUD
Authors create fake email identities to pose as expert reviewers,
then review their own submitted papers. Taylor & Francis retracted 35+
papers from a single fraud ring discovered in 2014. No systematic
prevention exists today.

PROBLEM 2 — REVIEWER REPUTATION IS INVISIBLE
Reviewers who complete hundreds of reviews over their career have no
portable, verifiable record of this work. Good reviewers burn out from
overuse. Bad or fake reviewers fill the gap. There is no cross-publisher
reviewer reputation system in existence.

WHAT THE WATCHER DOES
When a journal editor receives a suggested reviewer, The Watcher:
1. Verifies the reviewer's academic identity exists in public databases
2. Checks citation and co-authorship relationships with the submitting author
3. Queries on-chain credentials (Ethereum Sepolia) for verified review history
4. Runs network analysis to detect citation rings and fraud patterns
5. Uses Claude to produce a plain English risk report for the editor
6. Returns a deterministic risk score (0–100) and recommendation

---

## TECH STACK (EXACT)

FRONTEND
  Framework:      Next.js 14.2.x — App Router
  Language:       TypeScript 5.x — strict mode ON
  Styling:        Tailwind CSS 3.x — custom brutalist config
  Graphs:         D3.js 7.x — citation network visualization
  Web3:           ethers.js 6.x — Ethereum Sepolia interaction
  HTTP client:    Native fetch (no axios)
  Forms:          React Hook Form + Zod validation

BACKEND (Next.js API Routes — serverless on Vercel)
  Runtime:        Node.js 20.x
  Validation:     Zod
  Crypto:         Node.js built-in crypto module (no external crypto libs)

DATABASE
  Provider:       Supabase (free tier — 500MB PostgreSQL)
  ORM:            Supabase JS client (not Prisma — keep it simple)
  Auth:           Supabase Auth (publisher login only)

AI MODELS
  Primary:        Claude claude-opus-4-7 via Anthropic API
                  Used for: deep risk analysis, plain English reports
                  Context window: 1M tokens (send all data at once)
  Secondary:      Groq — llama3-70b-8192
                  Used for: fast pre-screening (< 1 second)
                  Reason: Save Claude API costs on low-risk checks

BLOCKCHAIN
  Network:        Ethereum Sepolia testnet (free)
  Contract:       Solidity 0.8.19
  Dev tooling:    Hardhat
  Frontend lib:   ethers.js 6.x
  RPC:            Alchemy free tier (Sepolia endpoint)
  ETH source:     sepoliafaucet.com (free test ETH)

EXTERNAL DATA APIS (all free, no keys required)
  OpenAlex:       https://api.openalex.org — 250M+ academic papers
                  Author lookup, publication history, citation data
  CrossRef:       https://api.crossref.org — DOI metadata
  ORCID:          https://pub.orcid.org/v3.0 — researcher identity

DEPLOYMENT (all free)
  Frontend:       Vercel — hobby tier
  Database:       Supabase — free tier
  Blockchain:     Ethereum Sepolia — testnet (free)
  Domain:         Vercel subdomain (the-watcher.vercel.app)

---

## PROJECT FILE STRUCTURE

the-watcher/
├── app/
│   ├── layout.tsx                  # Root layout — dark theme, fonts, scan line
│   ├── page.tsx                    # Landing page — hero, what it does
│   ├── verify/
│   │   └── page.tsx                # MAIN FEATURE — reviewer verification UI
│   ├── profile/
│   │   └── [id]/
│   │       └── page.tsx            # Public reviewer profile + credentials
│   ├── credentials/
│   │   └── page.tsx                # Publisher credential issuance (gated)
│   ├── dashboard/
│   │   └── page.tsx                # Editor dashboard — recent verifications
│   └── api/
│       ├── verify/
│       │   └── route.ts            # POST — orchestrates full verification
│       ├── analyze/
│       │   └── route.ts            # POST — Claude risk analysis call
│       ├── prescreen/
│       │   └── route.ts            # POST — Groq fast pre-screen
│       ├── graph/
│       │   └── route.ts            # GET — citation network data for D3
│       ├── credentials/
│       │   ├── route.ts            # GET list / POST issue credential
│       │   └── verify/
│       │       └── route.ts        # POST — verify credential signature
│       └── openalex/
│           ├── author/
│           │   └── route.ts        # GET — author lookup proxy
│           └── relations/
│               └── route.ts        # GET — citation/coauthor analysis
├── components/
│   ├── ui/
│   │   ├── Button.tsx              # Brutalist sharp-cornered button
│   │   ├── Input.tsx               # Brutalist input field
│   │   ├── Card.tsx                # Sharp border card container
│   │   ├── RiskBadge.tsx           # CRITICAL / HIGH / MEDIUM / LOW / CLEAR
│   │   ├── StatusLine.tsx          # Horizontal scan-line status indicator
│   │   ├── DataTable.tsx           # Monospace data table
│   │   ├── SectionHeader.tsx       # Uppercase section label
│   │   └── Terminal.tsx            # Terminal-style scrolling output
│   ├── verification/
│   │   ├── VerifyForm.tsx          # Input form for verification request
│   │   ├── RiskReport.tsx          # Full verification result display
│   │   ├── FlagList.tsx            # List of detected red flags
│   │   ├── ScoreDisplay.tsx        # Large risk score number display
│   │   └── VerificationProgress.tsx # Live step-by-step scan progress
│   ├── graph/
│   │   └── CitationGraph.tsx       # D3.js force-directed citation network
│   └── credentials/
│       ├── CredentialCard.tsx      # Single credential display
│       └── CredentialList.tsx      # Reviewer's full credential history
├── lib/
│   ├── openalex.ts                 # OpenAlex API client + types
│   ├── crossref.ts                 # CrossRef API client
│   ├── anthropic.ts                # Claude API wrapper
│   ├── groq.ts                     # Groq API wrapper
│   ├── crypto.ts                   # Sign, verify, hash credentials
│   ├── blockchain.ts               # ethers.js — Sepolia interaction
│   ├── graph-analysis.ts           # Citation network algorithms
│   ├── risk-scorer.ts              # Deterministic risk scoring (no AI)
│   └── supabase.ts                 # Supabase client (server + browser)
├── contracts/
│   ├── ReviewerCredential.sol      # Main Solidity contract
│   ├── hardhat.config.js
│   └── scripts/
│       └── deploy.js
├── types/
│   └── index.ts                    # All TypeScript interfaces
├── constants/
│   └── index.ts                    # Risk thresholds, field lists, config
├── CLAUDE.md
├── PROMPT.md
├── SKILL.md
├── .env.local                      # Never commit — gitignored
├── .env.example                    # Commit this — template only
├── next.config.js
├── tailwind.config.js
└── tsconfig.json

---

## DESIGN RULES — NON-NEGOTIABLE

NEVER DO:
  - Use emojis anywhere in the UI (not even as icons)
  - Use rounded corners anywhere (border-radius: 0 on everything)
  - Use gradients on backgrounds
  - Use box shadows (except block shadows: 4px 4px 0px #color)
  - Use animation for decoration (only loading states)
  - Make it look like a friendly SaaS product
  - Use icon libraries that include cartoon-style icons

ALWAYS DO:
  - Pure black #000000 background
  - White #ffffff primary text
  - Monospace font for all data output, hashes, scores, codes
  - 2px solid borders on all interactive elements and cards
  - Uppercase labels for all field names and section headers
  - Sharp, clinical, terminal aesthetic

COLOR SYSTEM:
  Background:       #000000
  Surface:          #0a0a0a
  Surface raised:   #111111
  Border default:   #333333
  Border active:    #ffffff
  Text primary:     #ffffff
  Text secondary:   #888888
  Text dim:         #444444

  RISK CRITICAL:    #ff0000
  RISK HIGH:        #ff4400
  RISK MEDIUM:      #ff8800
  RISK LOW:         #22c55e
  RISK CLEAR:       #ffffff

TYPOGRAPHY:
  Headings:         Space Grotesk, bold, uppercase where appropriate
  Body:             Space Grotesk, regular
  Data / Code:      IBM Plex Mono — all scores, hashes, IDs, counts
  Labels:           Space Grotesk, uppercase, letter-spacing: 0.1em

BRUTALIST UI LANGUAGE:
  Cards:            bordered boxes, no radius, no shadow
  Buttons:          full width or fixed width, 2px border, no radius
                    hover: invert (black bg becomes white bg, white text becomes black)
  Inputs:           2px solid border, black bg, white text, no radius
                    focus: border-white (not a glow — just border color change)
  Loading:          horizontal scan line sweeping down, monospace "SCANNING..."
  Progress:         horizontal bar fill, 2px border, no radius, sharp fill
  Tables:           1px borders on all cells, monospace, uppercase headers

---

## CODING CONVENTIONS

TYPESCRIPT
  - Strict mode: true in tsconfig.json
  - No `any` type — define interfaces for everything
  - All API responses have typed interfaces in types/index.ts
  - Use `zod` for runtime validation on all POST routes
  - Enums for risk levels, recommendations, flag categories

COMPONENTS
  - All components: functional with typed props
  - Named exports only (no default exports on components)
  - One component per file
  - Filename: PascalCase.tsx
  - Props interface named: ComponentNameProps

API ROUTES
  - Always return { data, error } shape
  - Always catch errors and return appropriate HTTP status
  - Log errors server-side (console.error for now)
  - Validate input with zod before processing
  - External API calls wrapped in try/catch with timeouts

SERVER VS CLIENT COMPONENTS
  - Default: server components
  - Client components: only when using useState, useEffect, browser APIs
  - Mark client components with 'use client' at top
  - D3.js graph is always client component
  - Verification form is client component (real-time state)

IMPORTS ORDER
  1. React / Next.js
  2. External libraries
  3. Internal lib/ utilities
  4. Components
  5. Types
  6. Constants

---

## DATA FLOW ARCHITECTURE

VERIFICATION REQUEST FLOW:
  User submits: reviewer email + author name + field
  → POST /api/prescreen     (Groq — < 1 second)
  → If pre-score < 30: return CLEAR without Claude call
  → If pre-score >= 30:
      Parallel fetch (Promise.all):
        → GET OpenAlex: reviewer publication profile
        → GET OpenAlex: citation relationship analysis
        → GET OpenAlex: co-authorship history
        → GET Supabase: existing credentials on file
        → GET Blockchain: on-chain credential verification
      → lib/risk-scorer.ts: deterministic score calculation
      → POST /api/analyze   (Claude — deep analysis + explanation)
      → Return: complete RiskReport object
      → POST Supabase: log verification (for editor audit trail)

CREDENTIAL ISSUANCE FLOW:
  Publisher marks review complete in their system
  → POST /api/credentials
  → lib/crypto.ts: sign credential with publisher private key
  → Supabase: store credential + signature
  → lib/blockchain.ts: anchor content hash to Sepolia
  → Return: { credentialId, signature, txHash }

GRAPH ANALYSIS FLOW:
  Editor requests network view for flagged author
  → GET /api/graph?authorId=...
  → OpenAlex: fetch author's papers + their references
  → OpenAlex: fetch co-author networks
  → lib/graph-analysis.ts: build adjacency list, detect reciprocal pairs
  → Return: { nodes[], links[] } for D3.js CitationGraph component

---

## ENVIRONMENT VARIABLES

All required in .env.local (never commit this file):

ANTHROPIC_API_KEY=             # Get from platform.anthropic.com
GROQ_API_KEY=                  # Get from console.groq.com (free)
NEXT_PUBLIC_SUPABASE_URL=      # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY= # Supabase anon/public key
SUPABASE_SERVICE_KEY=          # Supabase service role key (server only)
PUBLISHER_PRIVATE_KEY=         # Generated keypair — server only, NEVER expose
PUBLISHER_PUBLIC_KEY=          # Can be public — used to verify credentials
NEXT_PUBLIC_CONTRACT_ADDRESS=  # Deployed Sepolia contract address
RPC_URL=                       # Alchemy Sepolia RPC URL (server — has API key)
NEXT_PUBLIC_RPC_URL=           # Alchemy Sepolia RPC URL (public — read-only)
DEPLOYER_PRIVATE_KEY=          # Only needed for contract deployment (Hardhat)
PUBLISHER_ID=taylor_francis    # Publisher identifier string

---

## CRITICAL SECURITY RULES

1. PUBLISHER_PRIVATE_KEY must NEVER appear in client-side code
2. SUPABASE_SERVICE_KEY must NEVER appear in client-side code
3. All signing happens in API routes — never in components
4. DEPLOYER_PRIVATE_KEY is only for Hardhat — remove from .env.local after deploy
5. Reviewer content (abstracts, manuscripts) is NEVER stored — only hashes
6. Verification logs store email and risk data, never manuscript content

---

## WHAT NOT TO BUILD IN THE MVP

- Do NOT build a real peer review management system
- Do NOT build manuscript submission handling
- Do NOT integrate with T&F's actual editorial system
- Do NOT build reviewer login with email verification
- Do NOT add payment or subscription logic
- Do NOT build mobile-first — desktop is fine for MVP
- Do NOT add real-time websockets — polling is fine
- Do NOT use mainnet Ethereum — Sepolia testnet only

---

## CONTEXT FOR AI CODING ASSISTANCE

When Claude helps write code for this project:

ALWAYS ASSUME:
  - Brutalist dark aesthetic for any UI code
  - Server components as default unless client state is needed
  - Free tier infrastructure constraints
  - TypeScript strict mode
  - Zod validation on all inputs
  - The risk score is DETERMINISTIC — Claude explains, never decides
  - OpenAlex is the primary data source — all academic data flows through it

ALWAYS PRODUCE:
  - Typed interfaces, not inline types
  - Error handling in every async function
  - Loading states for any operation > 500ms
  - Comments for non-obvious logic

NEVER PRODUCE:
  - Emoji characters
  - Rounded corners (border-radius)
  - any type
  - Unhandled promise rejections
  - Client-side private key usage

---

## HACKATHON MVP SCOPE

These are the features that MUST work for the demo:

MUST WORK:
  1. Verification form — takes reviewer email + author name + field
  2. OpenAlex API call — returns real academic data
  3. Risk score calculation — deterministic, visible logic
  4. Claude risk report — plain English explanation
  5. Citation graph — D3.js visualization of relationships
  6. Credential display — show reviewer's history if on file
  7. On-chain verification — show Sepolia tx hash proof

NICE TO HAVE:
  - Credential issuance flow (publisher side)
  - Reviewer public profile page
  - Export risk report as PDF
  - Historical verification log table

SKIP FOR MVP:
  - Real authentication system
  - Email notifications
  - Multiple publisher support
  - Batch verification

---

## DEMO NARRATIVE FOR JUDGES

Show these three scenarios in order:

SCENARIO 1 — CRITICAL RISK (most impressive)
  Input a name that maps to zero OpenAlex publications.
  System returns CRITICAL with red flagging.
  Claude explains why this is a fake identity pattern.
  Show the citation graph with no real connections.

SCENARIO 2 — CONFLICT OF INTEREST
  Input a real researcher name.
  Manually set high mutual citation count in demo data.
  System returns MEDIUM/HIGH with conflict flags.
  Claude explains the relationship and recommends disclosure.

SCENARIO 3 — CLEAR REVIEWER WITH CREDENTIALS
  Input a well-published researcher.
  Show their credentials stored in Supabase.
  Show the Sepolia transaction hash proving it on-chain.
  Claude returns CLEAR with endorsement.

Total demo time: 4-5 minutes. Keep it moving.