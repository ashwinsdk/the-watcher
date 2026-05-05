# The Watcher

Academic peer review integrity verification for Taylor & Francis. Observe.
Analyze. Flag.

The Watcher protects journal editors against two documented, expensive failure
modes in academic publishing:

1. **Fake reviewer fraud.** Authors create fraudulent reviewer identities,
   suggest them to editors, then approve their own manuscripts. Taylor &
   Francis retracted 35+ papers from a single such ring in 2014.
2. **Invisible reviewer reputation.** Reviewers who complete hundreds of
   reviews accumulate no portable, verifiable record. Good reviewers burn out;
   bad ones fill the gap.

The Watcher answers two questions for every reviewer suggestion:

- *Is this person who they claim to be?*
- *What is their relationship to the submitting author?*

It does so deterministically (the algorithm decides; the LLM only explains),
and it issues cryptographically signed, blockchain-anchored credentials for
verified completed reviews so reputation becomes portable across publishers.

---

## How it works

There are two independent flows: **verification** (called by an editor when
inviting a reviewer) and **issuance** (called by the publisher when a review
is completed).

### Verification flow — `/verify`

```
                  Editor submits reviewer + author + field
                                  |
                                  v
                  POST /api/verify  (Next.js route handler)
                                  |
                                  v
              ----- parallel I/O fan-out -----
              |                |              |
       OpenAlex search    Postgres lookup   Sepolia read
       Semantic Scholar   credentials       contract.verifyCredential
       (free, no keys)    fraud_flags
              |                |              |
              ---------- merge signals --------
                                  |
                                  v
                  lib/risk-scorer.ts  (deterministic, 6-factor weighted)
                  produces { score 0-100, level, factors }
                                  |
                                  v
                       Groq llama-3.1-8b prescreen
              (returns CLEAR if score < 30 with no flags)
                                  |
                                  v
                   Groq llama-3.3-70b-versatile
                   (consumes all signals + factors,
                    returns structured RiskReport JSON)
                                  |
                                  v
                  INSERT verifications (audit trail)
                                  |
                                  v
              Return RiskReport to UI; render flags, graph,
              recommendation, evidence
```

The deterministic score is canonical. The LLM cannot lower a HIGH score; it
can only refine wording and explain the evidence. Every flag must cite a
specific data point.

### Issuance flow — `/credentials`

```
              Publisher fills form (reviewer, journal, quality, ...)
                                  |
                                  v
                       POST /api/credentials
                                  |
                                  v
                ---- in lib/crypto.ts ----
                  signCredential   (RSA-2048 PEM, off-chain)
                  hashCredential   (SHA-256, 32 bytes)
                  generateId       (sha256 of metadata, 32 chars)
                                  |
                                  v
                  INSERT into credentials (Postgres)
                                  |
                                  v
                ---- in lib/blockchain.ts ----
                  broadcastCredentialAnchor()
                  -> ethers.Wallet(DEPLOYER_PRIVATE_KEY)
                  -> contract.anchorCredential(id, hash, addr, publisher)
                  -> returns txHash IMMEDIATELY (no wait for receipt)
                                  |
                                  v
                  UPDATE credentials SET tx_hash = $1
                                  |
                                  v
              Return { credentialId, signature, contentHash, txHash }
                                  |
                                  v
              Client polls GET /api/blockchain/tx/:hash every 3s
              UI shows BROADCAST -> MEMPOOL -> PROPOSER ->
                       INCLUDED -> CONFIRMED -> FINALIZED
```

The credential lives in two places simultaneously and provides two distinct
proofs:

| Layer  | Storage         | Proves                                      |
|--------|-----------------|---------------------------------------------|
| RSA    | Postgres + PEM  | "The publisher attested to this fact"       |
| Sepolia| Smart contract  | "This hash existed at block N, not revoked" |

If Postgres is later tampered with, the on-chain hash detects it. If the
deployer wallet is compromised, the RSA signature still attests to the
publisher's authorship.

---

## Two cryptographic keys (do not confuse them)

| Variable                | Algorithm        | Format        | Purpose                                  |
|-------------------------|------------------|---------------|------------------------------------------|
| `PUBLISHER_PRIVATE_KEY` | RSA-2048         | PKCS#8 PEM    | Off-chain. Signs each credential's JSON. |
| `PUBLISHER_PUBLIC_KEY`  | RSA-2048         | SPKI PEM      | Verifies the signature.                  |
| `DEPLOYER_PRIVATE_KEY`  | secp256k1        | 32-byte hex   | On-chain. Signs Sepolia transactions.    |

Generate the RSA keypair with:

```bash
npm run keys:generate >> .env.local
```

The deployer key must hold a small balance of Sepolia ETH and is set up once
when the smart contract is deployed.

---

## Tech stack

| Layer        | Choice                                                        |
|--------------|---------------------------------------------------------------|
| Framework    | Next.js 14 App Router, TypeScript strict                      |
| UI           | Tailwind CSS, brutalist mono palette (no rounded corners)     |
| Validation   | Zod on every POST                                             |
| LLM          | Groq llama-3.3-70b-versatile (analysis), llama-3.1-8b (gate)  |
| Academic data| OpenAlex (primary, free, no key) + Semantic Scholar (fallback)|
| Database     | Local Postgres + `pg` client, no ORM                          |
| Blockchain   | Ethereum Sepolia, Solidity 0.8.19, ethers.js v6, Hardhat      |
| Crypto       | Node `crypto` (RSA-2048 sign, SHA-256 hash)                   |
| Visualization| D3.js force-directed citation graph                           |

Anthropic Claude is supported but optional. If `ANTHROPIC_API_KEY` is set,
deep analysis routes through Claude `claude-opus-4-7`; otherwise it routes
through Groq.

---

## Project structure

```
the-watcher/
  app/                       Next.js App Router
    layout.tsx               Header, nav, footer, fonts
    page.tsx                 Landing
    verify/                  Reviewer verification UI
    credentials/             Issue + history
      history/page.tsx       Sign + anchor log
    profile/[id]/            Public reviewer profile
    dashboard/               Editor verification dashboard
    api/
      verify/                Orchestrator
      analyze/               LLM deep analysis (proxy)
      prescreen/             Groq fast gate
      graph/                 Citation network data for D3
      credentials/           Issue + verify
      blockchain/tx/[hash]/  Tx status proxy (mempool -> finalized)
      openalex/              Author + relation lookups
    icon.png                 Favicon
  components/
    ui/                      Button, Input, Card, RiskBadge, Logo, ...
    verification/            Form, ScoreDisplay, FlagList, RiskReport, ...
    credentials/             CredentialCard, AnchorProgress, ...
    graph/                   CitationGraph (D3)
  lib/
    db.ts                    pg client + queries
    openalex.ts              Primary academic data + Scholar fallback
    scholar.ts               Semantic Scholar adapter (OpenAlex shape)
    crossref.ts              DOI metadata
    risk-scorer.ts           Deterministic 6-factor weighting
    graph-analysis.ts        Reciprocity + cluster detection
    crypto.ts                signCredential / verifySignature / hash
    blockchain.ts            ethers.js wrapper, broadcast + tx status
    groq.ts                  Prescreen + deep analysis
    anthropic.ts             Optional Claude path
    llm.ts                   Picks Anthropic vs Groq automatically
    hooks/useTxStatus.ts     Client polling for tx state
  contracts/
    ReviewerCredential.sol   Hash anchor contract
    scripts/deploy.js        Hardhat deploy script
  db/
    schema.sql               Local Postgres schema
  scripts/
    generate-keypair.js      RSA keygen for .env.local
  docs/                      CLAUDE.md, PROMPT.md, SKILL.md (reference)
  public/                    Logo, favicon
  assets/                    Source assets (originals)
```

---

## Local setup

### Prerequisites

- Node.js 20+
- Local Postgres (the OS user must be a superuser; on macOS Homebrew this
  is automatic)
- A Groq API key from `console.groq.com` (free)
- An Alchemy or Infura Sepolia RPC URL (free tier)
- A funded Sepolia wallet (use `sepoliafaucet.com`)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Create database and load schema
createuser -s postgres                  # macOS Homebrew often needs this
createdb the_watcher
npm run db:migrate

# 3. Generate the publisher keypair and append to .env.local
npm run keys:generate >> .env.local

# 4. Fill in remaining .env.local values (see .env.example)

# 5. (One-time) deploy the smart contract to Sepolia
npx hardhat compile
npm run deploy:contract
# copy the output address into NEXT_PUBLIC_CONTRACT_ADDRESS

# 6. Run the dev server
npm run dev
```

Open `http://localhost:3000`.

---

## Environment variables

See `.env.example` for the canonical list. Highlights:

| Variable                       | Required | Notes                                         |
|--------------------------------|----------|-----------------------------------------------|
| `GROQ_API_KEY`                 | yes      | Free at `console.groq.com`                    |
| `ANTHROPIC_API_KEY`            | no       | If set, Claude is used for deep analysis      |
| `DATABASE_URL`                 | yes      | Postgres connection string                    |
| `PUBLISHER_PRIVATE_KEY`        | yes      | RSA PEM, off-chain credential signing         |
| `PUBLISHER_PUBLIC_KEY`         | yes      | RSA PEM, signature verification               |
| `PUBLISHER_ID`                 | yes      | String identifier, e.g. `taylor_francis`      |
| `DEPLOYER_PRIVATE_KEY`         | yes      | Ethereum hex key, owns + anchors on Sepolia   |
| `RPC_URL`                      | yes      | Sepolia RPC, server-side                      |
| `NEXT_PUBLIC_RPC_URL`          | yes      | Sepolia RPC, client-side (often same as RPC_URL)|
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | yes      | Deployed `ReviewerCredential` address         |
| `SEMANTIC_SCHOLAR_API_KEY`     | no       | Raises rate limits on the Scholar fallback    |

---

## Risk scoring algorithm

`lib/risk-scorer.ts` produces a deterministic 0-100 score from six weighted
factors:

| Factor                    | Weight | Triggers when                               |
|---------------------------|--------|---------------------------------------------|
| Identity unverifiable     | 25%    | No OpenAlex profile or < 5 publications     |
| Citation conflict         | 20%    | Mutual citation count above thresholds      |
| Prior co-authorship       | 20%    | Reviewer has co-authored with the author    |
| No credential history     | 15%    | < 3 verified reviews on file                |
| Suspicious email          | 10%    | Personal-domain or new-domain email         |
| Field mismatch            | 10%    | Claimed field not in publication concepts   |

Hard overrides:

- Confirmed prior fraud flag: floor at 75
- Multiple confirmed flags: floor at 85
- Reviews only papers by this author: floor at 80
- Same-institution + co-authored: floor at 60

The level is derived from the score:

```
80-100  CRITICAL
60- 79  HIGH
40- 59  MEDIUM
20- 39  LOW
 0- 19  CLEAR
```

The LLM receives the factor breakdown and is constrained to align its
narrative with the deterministic score.

---

## API reference

| Method | Path                            | Purpose                                  |
|--------|---------------------------------|------------------------------------------|
| POST   | `/api/verify`                   | End-to-end reviewer verification         |
| POST   | `/api/prescreen`                | Groq fast classifier (used internally)   |
| POST   | `/api/analyze`                  | LLM deep analysis (used internally)      |
| GET    | `/api/graph?author=NAME`        | Citation network for D3                  |
| POST   | `/api/credentials`              | Issue a credential (sign + anchor)       |
| GET    | `/api/credentials`              | List recent credentials                  |
| POST   | `/api/credentials/verify`       | Verify a credential's RSA + on-chain proof |
| GET    | `/api/blockchain/tx/:hash`      | Tx status proxy (mempool -> finalized)   |
| GET    | `/api/openalex/author?name=...` | Author lookup proxy                      |
| GET    | `/api/openalex/relations?...`   | Mutual citations + co-author count       |

---

## Smart contract

`contracts/ReviewerCredential.sol` is intentionally minimal:

```solidity
function anchorCredential(
    bytes32 credentialId,
    bytes32 contentHash,
    address reviewerAddr,
    string  publisherId
) external onlyPublisher;

function verifyCredential(
    bytes32 credentialId,
    bytes32 contentHash
) external view returns (bool isValid, bool isRevoked, uint256 timestamp);

function revokeCredential(bytes32 credentialId, string reason) external onlyPublisher;
```

Only hashes are stored. No personal data, no manuscript content. The deployer
is auto-authorised as a publisher in the constructor.

---

## Testing the demo scenarios

Three pre-baked stories from `docs/CLAUDE.md`:

1. **CRITICAL.** Submit a name with zero OpenAlex publications. Expect
   identity flags, no citation graph, REJECT recommendation.
2. **CONFLICT.** Submit a real researcher with a high mutual citation count
   to the author. Expect MEDIUM/HIGH, DISCLOSE_REQUIRED.
3. **CLEAR.** Submit a well-published researcher with credentials on file.
   Expect CLEAR, on-chain proof shown via Etherscan link.

---

## Cost

| Component  | Cost                                                          |
|------------|---------------------------------------------------------------|
| Hosting    | Vercel hobby tier (free)                                      |
| Database   | Local Postgres (free) — or Supabase free tier in production   |
| LLM        | Groq free tier — Anthropic paid only if you opt in            |
| Academic   | OpenAlex + Semantic Scholar both free, no key required        |
| Blockchain | Sepolia testnet (free), seed wallet from `sepoliafaucet.com`  |

Per-verification expected cost is approximately zero on free tiers and
under $0.05 if Anthropic is enabled.

---

## License

MIT.
