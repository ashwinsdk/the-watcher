const hre = require('hardhat')

async function main() {
  console.log('Deploying ReviewerCredential to Sepolia...')

  const ReviewerCredential = await hre.ethers.getContractFactory('ReviewerCredential')
  const contract = await ReviewerCredential.deploy()
  await contract.waitForDeployment()

  const address = await contract.getAddress()
  console.log('ReviewerCredential deployed to:', address)
  console.log('Add to .env.local:')
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${address}`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
