import { ethers } from 'ethers'

const CONTRACT_ABI = [
  'function anchorCredential(bytes32 credentialId, bytes32 contentHash, address reviewerAddr, string calldata publisherId) external',
  'function verifyCredential(bytes32 credentialId, bytes32 contentHash) external view returns (bool isValid, bool isRevoked, uint256 timestamp)',
  'function getReviewerCredentials(address reviewer) external view returns (bytes32[])',
  'function getCredentialCount(address reviewer) external view returns (uint256)'
]

function toBytes32(hex: string): string {
  const cleaned = hex.startsWith('0x') ? hex.slice(2) : hex
  return '0x' + cleaned.padStart(64, '0')
}

export interface OnChainVerification {
  isValid: boolean
  isRevoked: boolean
  timestamp: number
  anchoredAt: string
}

function getAnchorContract() {
  const walletKey = process.env.DEPLOYER_PRIVATE_KEY
  if (
    !process.env.RPC_URL ||
    !walletKey ||
    !process.env.NEXT_PUBLIC_CONTRACT_ADDRESS
  ) {
    throw new Error('BLOCKCHAIN_NOT_CONFIGURED')
  }
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL)
  const normalisedKey = walletKey.startsWith('0x') ? walletKey : '0x' + walletKey
  const signer = new ethers.Wallet(normalisedKey, provider)
  return new ethers.Contract(
    process.env.NEXT_PUBLIC_CONTRACT_ADDRESS,
    CONTRACT_ABI,
    signer
  )
}

// Broadcast the anchor tx and return immediately with the tx hash.
// The caller polls receipt status separately so the UI can show stages.
export async function broadcastCredentialAnchor(
  credentialId: string,
  contentHash: string,
  reviewerAddr: string
): Promise<{ txHash: string; from: string; nonce: number }> {
  const contract = getAnchorContract()
  const tx = await contract.anchorCredential(
    toBytes32(credentialId),
    toBytes32(contentHash),
    reviewerAddr && ethers.isAddress(reviewerAddr) ? reviewerAddr : ethers.ZeroAddress,
    process.env.PUBLISHER_ID || 'taylor_francis'
  )
  return { txHash: tx.hash, from: tx.from, nonce: tx.nonce }
}

// Compatibility wrapper: broadcast + wait. Used by older code paths.
export async function anchorCredentialOnChain(
  credentialId: string,
  contentHash: string,
  reviewerAddr: string
): Promise<string> {
  const contract = getAnchorContract()
  const tx = await contract.anchorCredential(
    toBytes32(credentialId),
    toBytes32(contentHash),
    reviewerAddr && ethers.isAddress(reviewerAddr) ? reviewerAddr : ethers.ZeroAddress,
    process.env.PUBLISHER_ID || 'taylor_francis'
  )
  const receipt = await tx.wait()
  return receipt.hash
}

export type TxStage =
  | 'BROADCASTING'
  | 'MEMPOOL'
  | 'PROPOSER_SELECTED'
  | 'INCLUDED'
  | 'CONFIRMED'
  | 'FINALIZED'
  | 'FAILED'

export interface TxStatus {
  txHash: string
  stage: TxStage
  blockNumber: number | null
  confirmations: number
  gasUsed: string | null
  status: 'pending' | 'success' | 'reverted'
  blockExplorerUrl: string
}

// Read-only tx status. Uses public RPC so no wallet key is touched.
export async function getTxStatus(txHash: string): Promise<TxStatus | null> {
  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) return null
  try {
    const rpc = process.env.NEXT_PUBLIC_RPC_URL || process.env.RPC_URL
    if (!rpc) return null
    const provider = new ethers.JsonRpcProvider(rpc)
    const [tx, receipt, currentBlock] = await Promise.all([
      provider.getTransaction(txHash),
      provider.getTransactionReceipt(txHash),
      provider.getBlockNumber()
    ])

    if (!tx && !receipt) {
      return {
        txHash,
        stage: 'BROADCASTING',
        blockNumber: null,
        confirmations: 0,
        gasUsed: null,
        status: 'pending',
        blockExplorerUrl: sepoliaTxUrl(txHash)
      }
    }

    if (!receipt) {
      return {
        txHash,
        stage: 'MEMPOOL',
        blockNumber: null,
        confirmations: 0,
        gasUsed: null,
        status: 'pending',
        blockExplorerUrl: sepoliaTxUrl(txHash)
      }
    }

    const confirmations = Math.max(0, currentBlock - receipt.blockNumber + 1)
    const success = receipt.status === 1
    // Sepolia confirms every ~12s. We treat 3 confirmations as finalized for
    // demo UX — beyond this depth re-orgs are negligibly rare. Tune via
    // FINALITY_CONFIRMATIONS env var for production / mainnet (12 is typical).
    const finalityThreshold = parseInt(
      process.env.FINALITY_CONFIRMATIONS || '3',
      10
    )
    let stage: TxStage
    if (!success) stage = 'FAILED'
    else if (confirmations >= finalityThreshold) stage = 'FINALIZED'
    else if (confirmations >= 1) stage = 'CONFIRMED'
    else stage = 'INCLUDED'

    return {
      txHash,
      stage,
      blockNumber: receipt.blockNumber,
      confirmations,
      gasUsed: receipt.gasUsed.toString(),
      status: success ? 'success' : 'reverted',
      blockExplorerUrl: sepoliaTxUrl(txHash)
    }
  } catch (err) {
    console.error('[BLOCKCHAIN getTxStatus]', err)
    return null
  }
}

export async function verifyCredentialOnChain(
  credentialId: string,
  contentHash: string
): Promise<OnChainVerification> {
  const fallback: OnChainVerification = {
    isValid: false,
    isRevoked: false,
    timestamp: 0,
    anchoredAt: 'NOT FOUND'
  }

  if (!process.env.NEXT_PUBLIC_CONTRACT_ADDRESS) return fallback

  try {
    const rpc = process.env.NEXT_PUBLIC_RPC_URL || process.env.RPC_URL
    if (!rpc) return fallback

    const provider = new ethers.JsonRpcProvider(rpc)
    const contract = new ethers.Contract(
      process.env.NEXT_PUBLIC_CONTRACT_ADDRESS,
      CONTRACT_ABI,
      provider
    )

    const [isValid, isRevoked, timestamp] = await contract.verifyCredential(
      toBytes32(credentialId),
      toBytes32(contentHash)
    )

    const ts = Number(timestamp)
    return {
      isValid,
      isRevoked,
      timestamp: ts,
      anchoredAt: ts > 0 ? new Date(ts * 1000).toISOString() : 'NOT FOUND'
    }
  } catch (err) {
    console.error('[BLOCKCHAIN]', err)
    return fallback
  }
}

export async function getOnChainCredentialCount(
  reviewerAddress: string
): Promise<number> {
  if (!ethers.isAddress(reviewerAddress)) return 0
  if (!process.env.NEXT_PUBLIC_CONTRACT_ADDRESS) return 0

  try {
    const rpc = process.env.NEXT_PUBLIC_RPC_URL || process.env.RPC_URL
    if (!rpc) return 0
    const provider = new ethers.JsonRpcProvider(rpc)
    const contract = new ethers.Contract(
      process.env.NEXT_PUBLIC_CONTRACT_ADDRESS,
      CONTRACT_ABI,
      provider
    )

    const count = await contract.getCredentialCount(reviewerAddress)
    return Number(count)
  } catch (err) {
    console.error('[BLOCKCHAIN]', err)
    return 0
  }
}

export function sepoliaTxUrl(txHash: string): string {
  return `https://sepolia.etherscan.io/tx/${txHash}`
}
