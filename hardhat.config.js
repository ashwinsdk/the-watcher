require('@nomicfoundation/hardhat-toolbox')
require('dotenv').config({ path: '.env.local' })

module.exports = {
  solidity: '0.8.19',
  paths: {
    sources: './contracts',
    tests: './contracts/test',
    cache: './cache',
    artifacts: './artifacts'
  },
  networks: {
    sepolia: {
      url: process.env.RPC_URL || '',
      accounts: process.env.DEPLOYER_PRIVATE_KEY ? [process.env.DEPLOYER_PRIVATE_KEY] : []
    }
  }
}
