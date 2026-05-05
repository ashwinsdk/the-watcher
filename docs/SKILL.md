# THE WATCHER — SKILL.md
# Technical Implementation Reference

---

## SKILL 1 — TAILWIND BRUTALIST CONFIGURATION

tailwind.config.ts:
---
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['Space Grotesk', 'sans-serif'],
        mono:  ['IBM Plex Mono', 'monospace'],
      },
      colors: {
        watcher: {
          bg:        '#000000',
          surface:   '#0a0a0a',
          raised:    '#111111',
          border:    '#333333',
          text:      '#ffffff',
          muted:     '#888888',
          dim:       '#444444',
          critical:  '#ff0000',
          high:      '#ff4400',
          medium:    '#ff8800',
          low:       '#22c55e',
          clear:     '#ffffff',
        },
      },
    },
  },
  plugins: [],
}

export default config
---

app/globals.css:
---
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=IBM+Plex+Mono:ital,wght@0,400;0,500;0,700;1,400&display=swap');

*,
*::before,
*::after {
  box-sizing: border-box;
  border-radius: 0 !important;
}

html,
body {
  background-color: #000000;
  color: #ffffff;
  font-family: 'Space Grotesk', sans-serif;
  margin: 0;
  padding: 0;
}

::selection {
  background-color: #ffffff;
  color: #000000;
}

/* Remove all default focus rings and replace with sharp border */
*:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 0;
}

/* Scan line loading animation */
@keyframes scan-down {
  0%   { transform: translateY(-4px); opacity: 0; }
  10%  { opacity: 1; }
  90%  { opacity: 1; }
  100% { transform: translateY(100vh); opacity: 0; }
}

.scan-line-active::after {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: rgba(255, 255, 255, 0.15);
  animation: scan-down 2s linear infinite;
  pointer-events: none;
  z-index: 9999;
}

/* Blinking cursor */
@keyframes cursor-blink {
  0%, 100% { opacity: 1; }
  50%       { opacity: 0; }
}

.cursor-blink {
  display: inline-block;
  width: 8px;
  height: 1em;
  background-color: #ffffff;
  animation: cursor-blink 1s step-end infinite;
  vertical-align: text-bottom;
  margin-left: 2px;
}

/* Monospace data display */
.data-mono {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 0.875rem;
  letter-spacing: 0.02em;
}

/* Risk color classes */
.risk-critical { color: #ff0000; border-color: #ff0000; }
.risk-high      { color: #ff4400; border-color: #ff4400; }
.risk-medium    { color: #ff8800; border-color: #ff8800; }
.risk-low       { color: #22c55e; border-color: #22c55e; }
.risk-clear     { color: #ffffff; border-color: #ffffff; }

/* Brutalist button base */
.btn-brutalist {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  border: 2px solid #ffffff;
  background: #000000;
  color: #ffffff;
  font-family: 'Space Grotesk', sans-serif;
  font-weight: 700;
  font-size: 0.875rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.1s, color 0.1s;
}

.btn-brutalist:hover {
  background: #ffffff;
  color: #000000;
}

.btn-brutalist:disabled {
  border-color: #333333;
  color: #333333;
  cursor: not-allowed;
}

/* Brutalist input */
.input-brutalist {
  display: block;
  width: 100%;
  padding: 12px 16px;
  background: #000000;
  border: 2px solid #333333;
  color: #ffffff;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 0.875rem;
  transition: border-color 0.1s;
}

.input-brutalist:focus {
  border-color: #ffffff;
  outline: none;
}

.input-brutalist::placeholder {
  color: #444444;
}
---

---

## SKILL 2 — TYPESCRIPT TYPES

types/index.ts:
---
// Risk levels — used throughout the application
export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'CLEAR'

// Recommendation from The Watcher
export type Recommendation = 'APPROVE' | 'DISCLOSE_REQUIRED' | 'MANUAL_REVIEW' | 'REJECT'

// Flag categories
export type FlagCategory = 'IDENTITY' | 'CONFLICT' | 'PATTERN' | 'CREDENTIAL' | 'EXPERTISE'

// A single risk flag
export interface RiskFlag {
  flag_id: string
  severity: RiskLevel
  category: FlagCategory
  finding: string
  evidence: string
}

// Claude's expertise assessment
export interface ExpertiseMatch {
  score: number
  matched_fields: string[]
  assessment: string
}

// Claude's relationship assessment
export interface RelationshipAssessment {
  conflict_level: 'NONE' | 'MINOR' | 'SIGNIFICANT' | 'DISQUALIFYING'
  description: string
}

// Full risk report returned to client
export interface RiskReport {
  risk_score: number
  risk_level: RiskLevel
  summary: string
  flags: RiskFlag[]
  expertise_match: ExpertiseMatch
  relationship_assessment: RelationshipAssessment
  recommendation: Recommendation
  recommendation_reason: string
  editor_note?: string
}

// Verification request body
export interface VerificationRequest {
  reviewer_email: string
  reviewer_name: string
  claimed_field: string
  claimed_institution?: string
  author_name: string
  author_institution?: string
  journal_name?: string
  paper_title?: string
}

// Verification result
export interface VerificationResult {
  request_id: string
  verified_at: string
  risk_score: number
  risk_level: RiskLevel
  recommendation: Recommendation
  report: RiskReport
  data_sources: {
    openalex_found: boolean
    credentials_found: number
    blockchain_verified: boolean
  }
  processing_time_ms: number
}

// OpenAlex author
export interface OpenAlexAuthor {
  id: string
  display_name: string
  works_count: number
  cited_by_count: number
  x_concepts: Array<{ display_name: string; score: number; level: number }>
  last_known_institution: { display_name: string; country_code: string } | null
  works_api_url: string
}

// Credential stored in Supabase
export interface ReviewerCredential {
  id: string
  credential_id: string
  reviewer_id: string
  publisher_id: string
  journal_id: string
  field: string
  quality: 'high' | 'acceptable' | 'poor'
  turnaround_days: number
  issued_at: string
  signature: string
  content_hash: string
  tx_hash: string | null
  is_revoked: boolean
}

// Graph node for D3 visualization
export interface GraphNode {
  id: string
  name: string
  openalex_id: string
  risk_score: number
  publication_count: number
  x?: number
  y?: number
  fx?: number | null
  fy?: number | null
}

// Graph link for D3 visualization
export interface GraphLink {
  source: string | GraphNode
  target: string | GraphNode
  citation_count: number
  is_reciprocal: boolean
}

// Graph data structure
export interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
  statistics: {
    reciprocity_rate: number
    internal_citation_rate: number
    total_reciprocal_pairs: number
  }
}
---

---

## SKILL 3 — OPENALEX API CLIENT

lib/openalex.ts:
---
import { OpenAlexAuthor } from '@/types'

const BASE_URL = 'https://api.openalex.org'

// Polite pool email (OpenAlex prefers this in headers for higher rate limits)
const HEADERS = {
  'User-Agent': 'TheWatcher/1.0 (mailto:admin@the-watcher.app)'
}

// Cache wrapper
async function fetchWithCache(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: HEADERS,
    next: { revalidate: 3600 } // Cache for 1 hour in Next.js
  })
  if (!res.ok) {
    if (res.status === 429) throw new Error('RATE_LIMITED')
    if (res.status === 404) return null
    throw new Error(`OpenAlex API error: ${res.status}`)
  }
  return res.json()
}

// Find an author by name — returns top 5 candidates
export async function searchAuthorByName(
  name: string
): Promise<OpenAlexAuthor[]> {
  const url = `${BASE_URL}/authors?search=${encodeURIComponent(name)}&per_page=5`
  const data = await fetchWithCache(url)
  return data?.results || []
}

// Get full author profile by OpenAlex ID
export async function getAuthorById(
  openalexId: string
): Promise<OpenAlexAuthor | null> {
  const id = openalexId.replace('https://openalex.org/', '')
  const url = `${BASE_URL}/authors/${id}`
  return fetchWithCache(url)
}

// Get author's recent publications
export async function getAuthorPublications(
  openalexId: string,
  limit = 20
): Promise<any[]> {
  const id = openalexId.replace('https://openalex.org/', '')
  const url = `${BASE_URL}/works?filter=author.id:${id}&per_page=${limit}&sort=publication_year:desc&select=id,title,publication_year,primary_topic,referenced_works,cited_by_count`
  const data = await fetchWithCache(url)
  return data?.results || []
}

// Count co-authored papers between two authors
export async function getCoauthorCount(
  reviewerOpenAlexId: string,
  authorOpenAlexId: string
): Promise<number> {
  const rid = reviewerOpenAlexId.replace('https://openalex.org/', '')
  const aid = authorOpenAlexId.replace('https://openalex.org/', '')
  const url = `${BASE_URL}/works?filter=author.id:${rid},author.id:${aid}&per_page=1`
  const data = await fetchWithCache(url)
  return data?.meta?.count || 0
}

// Calculate mutual citation count between two authors
// Strategy: Check if reviewer's papers reference the author's papers
export async function getMutualCitationCount(
  reviewerOpenAlexId: string,
  authorOpenAlexId: string
): Promise<{ reviewerCitedAuthor: number; authorCitedReviewer: number }> {
  const rid = reviewerOpenAlexId.replace('https://openalex.org/', '')
  const aid = authorOpenAlexId.replace('https://openalex.org/', '')

  const [reviewerPapers, authorPapers] = await Promise.all([
    fetchWithCache(
      `${BASE_URL}/works?filter=author.id:${rid}&per_page=50&select=id,referenced_works`
    ),
    fetchWithCache(
      `${BASE_URL}/works?filter=author.id:${aid}&per_page=100&select=id`
    )
  ])

  const authorPaperIds = new Set<string>(
    (authorPapers?.results || []).map((p: { id: string }) => p.id)
  )

  let reviewerCitedAuthor = 0
  for (const paper of reviewerPapers?.results || []) {
    for (const ref of paper.referenced_works || []) {
      if (authorPaperIds.has(ref)) reviewerCitedAuthor++
    }
  }

  // Reverse check (abbreviated for MVP — full implementation in V2)
  const reviewerPaperIds = new Set<string>(
    (reviewerPapers?.results || []).map((p: { id: string }) => p.id)
  )

  const authorPapersWithRefs = await fetchWithCache(
    `${BASE_URL}/works?filter=author.id:${aid}&per_page=50&select=id,referenced_works`
  )

  let authorCitedReviewer = 0
  for (const paper of authorPapersWithRefs?.results || []) {
    for (const ref of paper.referenced_works || []) {
      if (reviewerPaperIds.has(ref)) authorCitedReviewer++
    }
  }

  return { reviewerCitedAuthor, authorCitedReviewer }
}

// Get primary research field from OpenAlex author concepts
export function extractPrimaryField(author: OpenAlexAuthor): string {
  const topConcept = author.x_concepts
    ?.filter(c => c.level === 1)
    ?.sort((a, b) => b.score - a.score)[0]
  return topConcept?.display_name || 'Unknown'
}

// Check if reviewer's fields match the claimed submission field
export function checkFieldMatch(
  author: OpenAlexAuthor,
  claimedField: string
): boolean {
  const normalised = claimedField.toLowerCase()
  return author.x_concepts?.some(
    c => c.display_name.toLowerCase().includes(normalised) ||
         normalised.includes(c.display_name.toLowerCase())
  ) || false
}
---

---

## SKILL 4 — RISK SCORING ALGORITHM

lib/risk-scorer.ts:
---
import { RiskLevel } from '@/types'

export interface RiskInputs {
  // Identity signals
  hasOpenAlexProfile:     boolean
  publicationCount:       number
  yearsActive:            number

  // Email signals
  emailType:              'institutional' | 'personal' | 'suspicious'
  emailDomainAgeDays:     number

  // Field match
  fieldMatchScore:        number    // 0-100 from expertise check

  // Conflict signals
  mutualCitationCount:    number
  coauthorCount:          number
  sameInstitution:        boolean
  lastCollaborationYears: number    // years since last collaboration (0 = recent)

  // Credential signals
  credentialCount:        number
  priorFraudFlags:        number
  reviewsOnlyForThisAuthor: boolean
}

interface RiskFactor {
  name:      string
  weight:    number
  score:     number
  triggered: boolean
}

export interface ScoringResult {
  total:          number
  level:          RiskLevel
  factors:        RiskFactor[]
}

export function calculateRiskScore(inputs: RiskInputs): ScoringResult {

  const factors: RiskFactor[] = [

    // IDENTITY — weight 25%
    {
      name: 'IDENTITY_UNVERIFIABLE',
      weight: 25,
      score: !inputs.hasOpenAlexProfile ? 100
           : inputs.publicationCount < 2  ? 80
           : inputs.publicationCount < 5  ? 40
           : 0,
      triggered: !inputs.hasOpenAlexProfile || inputs.publicationCount < 5,
    },

    // CREDENTIAL — weight 15%
    {
      name: 'NO_CREDENTIAL_HISTORY',
      weight: 15,
      score: inputs.credentialCount === 0 ? 65
           : inputs.credentialCount <  3  ? 30
           : 0,
      triggered: inputs.credentialCount < 3,
    },

    // CONFLICT — CITATIONS — weight 20%
    {
      name: 'HIGH_MUTUAL_CITATIONS',
      weight: 20,
      score: inputs.mutualCitationCount > 10 ? 90
           : inputs.mutualCitationCount >  5  ? 65
           : inputs.mutualCitationCount >  2  ? 35
           : 0,
      triggered: inputs.mutualCitationCount > 2,
    },

    // CONFLICT — COAUTHORSHIP — weight 20%
    {
      name: 'PRIOR_COAUTHORSHIP',
      weight: 20,
      score: inputs.coauthorCount > 3  ? 90
           : inputs.coauthorCount > 0  ?
               inputs.lastCollaborationYears < 3 ? 70 : 45
           : 0,
      triggered: inputs.coauthorCount > 0,
    },

    // IDENTITY — EMAIL — weight 10%
    {
      name: 'SUSPICIOUS_EMAIL',
      weight: 10,
      score: inputs.emailType === 'suspicious'                             ? 95
           : inputs.emailType === 'personal' && inputs.emailDomainAgeDays < 90 ? 85
           : inputs.emailType === 'personal'                                   ? 40
           : 0,
      triggered: inputs.emailType !== 'institutional',
    },

    // EXPERTISE — weight 10%
    {
      name: 'FIELD_MISMATCH',
      weight: 10,
      score: inputs.fieldMatchScore < 20 ? 80
           : inputs.fieldMatchScore < 50 ? 40
           : 0,
      triggered: inputs.fieldMatchScore < 50,
    },
  ]

  // Weighted average
  let total = Math.round(
    factors.reduce((sum, f) => sum + (f.score * f.weight / 100), 0)
  )

  // Prior fraud flags override — always HIGH or CRITICAL
  if (inputs.priorFraudFlags > 0)    total = Math.max(total, 75)
  if (inputs.priorFraudFlags > 1)    total = Math.max(total, 85)

  // Only reviews papers by this author — CRITICAL flag
  if (inputs.reviewsOnlyForThisAuthor) total = Math.max(total, 80)

  // Cap at 100
  total = Math.min(100, total)

  const level: RiskLevel =
    total >= 80 ? 'CRITICAL' :
    total >= 60 ? 'HIGH' :
    total >= 40 ? 'MEDIUM' :
    total >= 20 ? 'LOW' : 'CLEAR'

  return { total, level, factors }
}
---

---

## SKILL 5 — CRYPTOGRAPHIC CREDENTIAL SYSTEM

lib/crypto.ts:
---
import { createSign, createVerify, createHash } from 'crypto'

export interface CredentialPayload {
  reviewerId:     string
  publisherId:    string
  journalId:      string
  field:          string
  quality:        'high' | 'acceptable' | 'poor'
  turnaroundDays: number
  issuedAt:       number  // Unix timestamp
}

// Sign a credential payload with publisher's private key
// Private key is PEM format (Ed25519 or RSA-2048)
export function signCredential(
  payload: CredentialPayload,
  privateKeyPem: string
): string {
  // Deterministic serialization — sort keys to avoid ordering issues
  const data = JSON.stringify(payload, Object.keys(payload).sort() as any)
  const sign = createSign('SHA256')
  sign.update(data)
  sign.end()
  return sign.sign(privateKeyPem, 'base64')
}

// Verify a credential signature using publisher's public key
export function verifySignature(
  payload: CredentialPayload,
  signature: string,
  publicKeyPem: string
): boolean {
  try {
    const data = JSON.stringify(payload, Object.keys(payload).sort() as any)
    const verify = createVerify('SHA256')
    verify.update(data)
    verify.end()
    return verify.verify(publicKeyPem, signature, 'base64')
  } catch {
    return false
  }
}

// Hash a credential for on-chain storage
// Returns 64-character hex string (32 bytes)
export function hashCredential(payload: CredentialPayload): string {
  const data = JSON.stringify(payload, Object.keys(payload).sort() as any)
  return createHash('sha256').update(data).digest('hex')
}

// Generate a unique credential ID
export function generateCredentialId(payload: CredentialPayload): string {
  const data = `${payload.reviewerId}-${payload.publisherId}-${payload.issuedAt}`
  return createHash('sha256').update(data).digest('hex').slice(0, 32)
}
---

---

## SKILL 6 — SOLIDITY SMART CONTRACT

contracts/ReviewerCredential.sol:
---
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ReviewerCredential
 * @notice Stores cryptographic hashes of peer review credentials on-chain.
 * @dev Only stores hashes — no personal data. Content stays off-chain.
 *      Deployed on Ethereum Sepolia testnet for MVP.
 */
contract ReviewerCredential {

    struct CredentialRecord {
        bytes32 contentHash;
        uint256 timestamp;
        string  publisherId;
        bool    isRevoked;
    }

    mapping(bytes32 => CredentialRecord) public credentials;
    mapping(address => bytes32[])        public reviewerCredentials;
    mapping(address => bool)             public authorizedPublishers;

    address public owner;

    event CredentialAnchored(
        bytes32 indexed credentialId,
        bytes32         contentHash,
        string          publisherId,
        uint256         timestamp
    );

    event CredentialRevoked(bytes32 indexed credentialId, string reason);

    modifier onlyOwner() {
        require(msg.sender == owner, "Caller is not owner");
        _;
    }

    modifier onlyPublisher() {
        require(authorizedPublishers[msg.sender], "Caller is not an authorized publisher");
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedPublishers[msg.sender] = true;
    }

    function addPublisher(address publisher) external onlyOwner {
        authorizedPublishers[publisher] = true;
    }

    function removePublisher(address publisher) external onlyOwner {
        authorizedPublishers[publisher] = false;
    }

    /**
     * @notice Anchor a credential hash on-chain.
     * @param credentialId  Unique ID (bytes32 hash of credential metadata)
     * @param contentHash   SHA-256 hash of the full credential payload
     * @param reviewerAddr  Ethereum address of the reviewer (optional — zero address if not applicable)
     * @param publisherId   String identifier of the issuing publisher
     */
    function anchorCredential(
        bytes32        credentialId,
        bytes32        contentHash,
        address        reviewerAddr,
        string calldata publisherId
    ) external onlyPublisher {
        require(credentials[credentialId].timestamp == 0, "Credential ID already exists");
        require(contentHash != bytes32(0), "Content hash cannot be zero");

        credentials[credentialId] = CredentialRecord({
            contentHash: contentHash,
            timestamp:   block.timestamp,
            publisherId: publisherId,
            isRevoked:   false
        });

        if (reviewerAddr != address(0)) {
            reviewerCredentials[reviewerAddr].push(credentialId);
        }

        emit CredentialAnchored(credentialId, contentHash, publisherId, block.timestamp);
    }

    function revokeCredential(
        bytes32 credentialId,
        string calldata reason
    ) external onlyPublisher {
        require(credentials[credentialId].timestamp != 0, "Credential does not exist");
        require(!credentials[credentialId].isRevoked,     "Already revoked");
        credentials[credentialId].isRevoked = true;
        emit CredentialRevoked(credentialId, reason);
    }

    /**
     * @notice Verify a credential by checking its hash against what was stored.
     * @return isValid    True if hash matches and credential exists
     * @return isRevoked  True if publisher revoked this credential
     * @return timestamp  Block timestamp when anchored (0 if not found)
     */
    function verifyCredential(
        bytes32 credentialId,
        bytes32 contentHash
    ) external view returns (
        bool    isValid,
        bool    isRevoked,
        uint256 timestamp
    ) {
        CredentialRecord memory r = credentials[credentialId];
        return (
            r.timestamp != 0 && r.contentHash == contentHash,
            r.isRevoked,
            r.timestamp
        );
    }

    function getReviewerCredentials(
        address reviewer
    ) external view returns (bytes32[] memory) {
        return reviewerCredentials[reviewer];
    }

    function getCredentialCount(
        address reviewer
    ) external view returns (uint256) {
        return reviewerCredentials[reviewer].length;
    }
}
---

hardhat.config.js:
---
require("@nomicfoundation/hardhat-toolbox")
require("dotenv").config({ path: ".env.local" })

module.exports = {
  solidity: "0.8.19",
  networks: {
    sepolia: {
      url:      process.env.RPC_URL,
      accounts: [process.env.DEPLOYER_PRIVATE_KEY],
    },
  },
}
---

contracts/scripts/deploy.js:
---
const hre = require("hardhat")

async function main() {
  console.log("Deploying ReviewerCredential to Sepolia...")

  const ReviewerCredential = await hre.ethers.getContractFactory("ReviewerCredential")
  const contract = await ReviewerCredential.deploy()
  await contract.waitForDeployment()

  const address = await contract.getAddress()
  console.log("ReviewerCredential deployed to:", address)
  console.log("Add to .env.local:")
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${address}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
---

Deploy command:
  npx hardhat run contracts/scripts/deploy.js --network sepolia

---

## SKILL 7 — BLOCKCHAIN INTERACTION

lib/blockchain.ts:
---
import { ethers } from 'ethers'

const CONTRACT_ABI = [
  "function anchorCredential(bytes32 credentialId, bytes32 contentHash, address reviewerAddr, string calldata publisherId) external",
  "function verifyCredential(bytes32 credentialId, bytes32 contentHash) external view returns (bool isValid, bool isRevoked, uint256 timestamp)",
  "function getReviewerCredentials(address reviewer) external view returns (bytes32[])",
  "function getCredentialCount(address reviewer) external view returns (uint256)"
]

// SERVER SIDE — uses private key for write operations
export async function anchorCredentialOnChain(
  credentialId: string,   // hex string (64 chars)
  contentHash:  string,   // hex string (64 chars)
  reviewerAddr: string    // ethereum address or '0x0000...0000'
): Promise<string> {
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL)
  const signer   = new ethers.Wallet(process.env.PUBLISHER_PRIVATE_KEY!, provider)
  const contract = new ethers.Contract(
    process.env.NEXT_PUBLIC_CONTRACT_ADDRESS!,
    CONTRACT_ABI,
    signer
  )

  const tx = await contract.anchorCredential(
    '0x' + credentialId,
    '0x' + contentHash,
    reviewerAddr || ethers.ZeroAddress,
    process.env.PUBLISHER_ID!
  )

  const receipt = await tx.wait()
  return receipt.hash
}

// CLIENT OR SERVER — read-only, uses public RPC
export async function verifyCredentialOnChain(
  credentialId: string,
  contentHash:  string
): Promise<{
  isValid:    boolean
  isRevoked:  boolean
  timestamp:  number
  anchoredAt: string
}> {
  const provider = new ethers.JsonRpcProvider(
    process.env.NEXT_PUBLIC_RPC_URL || process.env.RPC_URL
  )
  const contract = new ethers.Contract(
    process.env.NEXT_PUBLIC_CONTRACT_ADDRESS!,
    CONTRACT_ABI,
    provider
  )

  const [isValid, isRevoked, timestamp] = await contract.verifyCredential(
    '0x' + credentialId,
    '0x' + contentHash
  )

  const ts = Number(timestamp)
  return {
    isValid,
    isRevoked,
    timestamp: ts,
    anchoredAt: ts > 0
      ? new Date(ts * 1000).toISOString()
      : 'NOT FOUND'
  }
}

// Get all credential IDs on-chain for a reviewer address
export async function getOnChainCredentialCount(
  reviewerAddress: string
): Promise<number> {
  if (!ethers.isAddress(reviewerAddress)) return 0

  const provider = new ethers.JsonRpcProvider(
    process.env.NEXT_PUBLIC_RPC_URL || process.env.RPC_URL
  )
  const contract = new ethers.Contract(
    process.env.NEXT_PUBLIC_CONTRACT_ADDRESS!,
    CONTRACT_ABI,
    provider
  )

  const count = await contract.getCredentialCount(reviewerAddress)
  return Number(count)
}
---

---

## SKILL 8 — SUPABASE SCHEMA

Run this in Supabase SQL Editor (Dashboard > SQL Editor > New query):

---
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- REVIEWER PROFILES
-- =============================================
CREATE TABLE IF NOT EXISTS reviewers (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email            TEXT UNIQUE NOT NULL,
  name             TEXT NOT NULL,
  openalex_id      TEXT,
  orcid            TEXT,
  institution      TEXT,
  primary_field    TEXT,
  public_key       TEXT,
  wallet_address   TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ISSUED CREDENTIALS
-- =============================================
CREATE TABLE IF NOT EXISTS credentials (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  credential_id    TEXT UNIQUE NOT NULL,
  reviewer_id      UUID REFERENCES reviewers(id) ON DELETE CASCADE,
  publisher_id     TEXT NOT NULL,
  journal_id       TEXT NOT NULL,
  field            TEXT NOT NULL,
  quality          TEXT CHECK (quality IN ('high', 'acceptable', 'poor')) NOT NULL,
  turnaround_days  INTEGER,
  issued_at        TIMESTAMPTZ NOT NULL,
  signature        TEXT NOT NULL,
  content_hash     TEXT NOT NULL,
  tx_hash          TEXT,
  is_revoked       BOOLEAN DEFAULT FALSE,
  revocation_reason TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- VERIFICATION LOGS
-- =============================================
CREATE TABLE IF NOT EXISTS verifications (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reviewer_email   TEXT NOT NULL,
  reviewer_name    TEXT,
  author_name      TEXT,
  journal_id       TEXT,
  paper_title      TEXT,
  risk_score       INTEGER,
  risk_level       TEXT,
  recommendation   TEXT,
  flags            JSONB,
  claude_analysis  JSONB,
  data_sources     JSONB,
  processing_ms    INTEGER,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- FRAUD FLAGS
-- =============================================
CREATE TABLE IF NOT EXISTS fraud_flags (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reviewer_email   TEXT NOT NULL,
  flag_type        TEXT NOT NULL,
  description      TEXT,
  publisher_id     TEXT,
  is_confirmed     BOOLEAN DEFAULT FALSE,
  flagged_at       TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_credentials_reviewer     ON credentials(reviewer_id);
CREATE INDEX idx_credentials_publisher    ON credentials(publisher_id);
CREATE INDEX idx_credentials_hash         ON credentials(content_hash);
CREATE INDEX idx_verifications_email      ON verifications(reviewer_email);
CREATE INDEX idx_verifications_created    ON verifications(created_at DESC);
CREATE INDEX idx_fraud_flags_email        ON fraud_flags(reviewer_email);

-- =============================================
-- ROW LEVEL SECURITY (basic)
-- =============================================
ALTER TABLE reviewers     ENABLE ROW LEVEL SECURITY;
ALTER TABLE credentials   ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_flags   ENABLE ROW LEVEL SECURITY;

-- Allow service role full access (used server-side)
CREATE POLICY "service_role_all" ON reviewers     FOR ALL USING (true);
CREATE POLICY "service_role_all" ON credentials   FOR ALL USING (true);
CREATE POLICY "service_role_all" ON verifications FOR ALL USING (true);
CREATE POLICY "service_role_all" ON fraud_flags   FOR ALL USING (true);
---

---

## SKILL 9 — MAIN VERIFICATION ORCHESTRATOR

app/api/verify/route.ts:
---
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  searchAuthorByName,
  getCoauthorCount,
  getMutualCitationCount,
  extractPrimaryField,
  checkFieldMatch
} from '@/lib/openalex'
import { calculateRiskScore }        from '@/lib/risk-scorer'
import { getCredentialsByEmail }     from '@/lib/supabase'
import { verifyCredentialOnChain }   from '@/lib/blockchain'
import { callClaudeAnalysis }        from '@/lib/anthropic'
import { callGroqPrescreen }         from '@/lib/groq'
import type { VerificationResult }   from '@/types'

const RequestSchema = z.object({
  reviewer_email:       z.string().email(),
  reviewer_name:        z.string().min(2),
  claimed_field:        z.string().min(2),
  claimed_institution:  z.string().optional(),
  author_name:          z.string().min(2),
  author_institution:   z.string().optional(),
  journal_name:         z.string().optional(),
  paper_title:          z.string().optional(),
})

export async function POST(req: NextRequest) {
  const startTime = Date.now()

  try {
    const body = await req.json()
    const parsed = RequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_INPUT', details: parsed.error.issues },
        { status: 400 }
      )
    }

    const input = parsed.data

    // --- STEP 1: Fast Groq pre-screen ---
    const prescreen = await callGroqPrescreen({
      email:              input.reviewer_email,
      emailType:          detectEmailType(input.reviewer_email),
      publicationCount:   0,    // placeholder — filled after OpenAlex
      yearsActive:        0,
      mutualCitations:    0,
      coauthorCount:      0,
      credentialCount:    0,
    })

    // --- STEP 2: Parallel data fetch ---
    const [
      reviewerAuthors,
      authorAuthors,
      credentials,
    ] = await Promise.all([
      searchAuthorByName(input.reviewer_name),
      searchAuthorByName(input.author_name),
      getCredentialsByEmail(input.reviewer_email),
    ])

    const reviewer = reviewerAuthors[0] || null
    const author   = authorAuthors[0]   || null

    // --- STEP 3: Relationship analysis (if both found) ---
    let mutualCitations = { reviewerCitedAuthor: 0, authorCitedReviewer: 0 }
    let coauthorCount   = 0

    if (reviewer && author) {
      [mutualCitations, coauthorCount] = await Promise.all([
        getMutualCitationCount(reviewer.id, author.id),
        getCoauthorCount(reviewer.id, author.id),
      ])
    }

    // --- STEP 4: Blockchain credential check ---
    let blockchainVerified = false
    if (credentials.length > 0) {
      // Check latest credential on-chain
      const latest = credentials[0]
      const onChain = await verifyCredentialOnChain(
        latest.credential_id,
        latest.content_hash
      )
      blockchainVerified = onChain.isValid && !onChain.isRevoked
    }

    // --- STEP 5: Risk scoring ---
    const fieldMatch = reviewer
      ? checkFieldMatch(reviewer, input.claimed_field)
      : false

    const scoring = calculateRiskScore({
      hasOpenAlexProfile:       !!reviewer,
      publicationCount:         reviewer?.works_count || 0,
      yearsActive:              estimateYearsActive(reviewer),
      emailType:                detectEmailType(input.reviewer_email),
      emailDomainAgeDays:       estimateEmailDomainAge(input.reviewer_email),
      fieldMatchScore:          fieldMatch ? 80 : 10,
      mutualCitationCount:      mutualCitations.reviewerCitedAuthor +
                                mutualCitations.authorCitedReviewer,
      coauthorCount,
      sameInstitution:          false, // TODO: add institution comparison
      lastCollaborationYears:   5,     // TODO: derive from coauthor papers
      credentialCount:          credentials.length,
      priorFraudFlags:          0,     // TODO: query fraud_flags table
      reviewsOnlyForThisAuthor: false, // TODO: pattern analysis
    })

    // --- STEP 6: Skip Claude if CLEAR ---
    if (scoring.total < 30 && prescreen.preScore < 30) {
      const result: VerificationResult = {
        request_id:      generateRequestId(),
        verified_at:     new Date().toISOString(),
        risk_score:      scoring.total,
        risk_level:      scoring.level,
        recommendation:  'APPROVE',
        report: {
          risk_score:   scoring.total,
          risk_level:   scoring.level,
          summary:      'No significant concerns identified. Reviewer appears legitimate.',
          flags:        [],
          expertise_match: {
            score:          fieldMatch ? 80 : 50,
            matched_fields: [extractPrimaryField(reviewer!)].filter(Boolean),
            assessment:     'Field expertise appears consistent with claimed area.',
          },
          relationship_assessment: {
            conflict_level: 'NONE',
            description:    'No significant relationship detected with submitting author.',
          },
          recommendation:        'APPROVE',
          recommendation_reason: 'No red flags identified across all verification checks.',
        },
        data_sources: {
          openalex_found:     !!reviewer,
          credentials_found:  credentials.length,
          blockchain_verified: blockchainVerified,
        },
        processing_time_ms: Date.now() - startTime,
      }
      return NextResponse.json(result)
    }

    // --- STEP 7: Deep Claude analysis ---
    const claudeReport = await callClaudeAnalysis({
      reviewer:            input,
      reviewerOpenAlex:    reviewer,
      authorOpenAlex:      author,
      mutualCitations,
      coauthorCount,
      credentials,
      scoringFactors:      scoring.factors,
    })

    const result: VerificationResult = {
      request_id:      generateRequestId(),
      verified_at:     new Date().toISOString(),
      risk_score:      scoring.total,
      risk_level:      scoring.level,
      recommendation:  claudeReport.recommendation,
      report:          claudeReport,
      data_sources: {
        openalex_found:     !!reviewer,
        credentials_found:  credentials.length,
        blockchain_verified: blockchainVerified,
      },
      processing_time_ms: Date.now() - startTime,
    }

    return NextResponse.json(result)

  } catch (error) {
    console.error('[VERIFY] Error:', error)
    return NextResponse.json(
      { error: 'VERIFICATION_FAILED', message: 'Internal error during verification' },
      { status: 500 }
    )
  }
}

function detectEmailType(
  email: string
): 'institutional' | 'personal' | 'suspicious' {
  const personalDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'protonmail.com']
  const domain = email.split('@')[1]?.toLowerCase()
  if (!domain) return 'suspicious'
  if (personalDomains.includes(domain)) return 'personal'
  if (domain.endsWith('.edu') || domain.endsWith('.ac.uk') || domain.endsWith('.edu.au')) {
    return 'institutional'
  }
  // Heuristic: has a known TLD and more than 2 parts — assume institutional
  return domain.split('.').length >= 2 ? 'institutional' : 'suspicious'
}

function estimateYearsActive(author: any): number {
  if (!author) return 0
  // OpenAlex provides works — we estimate from earliest publication
  return author.works_count > 0 ? 5 : 0 // TODO: refine with actual year data
}

function estimateEmailDomainAge(email: string): number {
  // For MVP: return a conservative estimate
  // In V2: use WHOIS API
  const domain = email.split('@')[1]
  if (!domain) return 0
  if (domain.endsWith('.edu')) return 3650 // assume established
  return 365 // default assumption
}

function generateRequestId(): string {
  return `TW-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
}
---

---

## SKILL 10 — ENVIRONMENT SETUP CHECKLIST

Follow this order exactly:

STEP 1 — Anthropic API
  URL: platform.anthropic.com
  Action: Create account, get API key
  Add to .env.local: ANTHROPIC_API_KEY=...

STEP 2 — Groq API
  URL: console.groq.com
  Action: Create account (free), get API key
  Add to .env.local: GROQ_API_KEY=...

STEP 3 — Supabase
  URL: supabase.com
  Action: Create project (free tier)
  - Go to Project Settings > API
  - Copy URL, anon key, service role key
  - Run the schema SQL in SQL Editor
  Add to .env.local:
    NEXT_PUBLIC_SUPABASE_URL=...
    NEXT_PUBLIC_SUPABASE_ANON_KEY=...
    SUPABASE_SERVICE_KEY=...

STEP 4 — Alchemy (Sepolia RPC)
  URL: alchemy.com
  Action: Create account (free), create new app
  - Network: Ethereum Sepolia
  - Copy HTTPS URL
  Add to .env.local:
    RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
    NEXT_PUBLIC_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY

STEP 5 — Sepolia ETH
  URL: sepoliafaucet.com
  Action: Get free test ETH (need Alchemy account for this faucet)
  - Request 0.5 ETH to your wallet address
  - This covers thousands of contract transactions

STEP 6 — Generate Publisher Keypair
  Run in Node.js REPL:
    const { generateKeyPairSync } = require('crypto')
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    })
    console.log('PRIVATE:', privateKey)
    console.log('PUBLIC:', publicKey)
  Add to .env.local:
    PUBLISHER_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
    PUBLISHER_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n..."

STEP 7 — Deploy Smart Contract
  Run:
    npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
    npx hardhat compile
    npx hardhat run contracts/scripts/deploy.js --network sepolia
  Copy output address:
    Add to .env.local: NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
  Add to .env.local: DEPLOYER_PRIVATE_KEY=0x... (wallet that has Sepolia ETH)

STEP 8 — Verify Everything
  Run: npm run dev
  Test: Submit a verification with a real researcher name
  Check: Risk score appears, no API errors

STEP 9 — Deploy to Vercel
  Run: npx vercel
  - Set all .env.local values as Vercel environment variables
  - Or: use Vercel dashboard > Settings > Environment Variables
  URL: the-watcher.vercel.app (or custom subdomain)

TOTAL COST: $0