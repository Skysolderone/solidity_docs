require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    // 本地Ganache网络配置
    ganache: {
      url: "http://127.0.0.1:7545",
      chainId: 1337,
      accounts: {
        mnemonic: "your ganache mnemonic here", // 替换为你的Ganache助记词
        count: 10
      }
    },
    // BSC测试网配置
    bscTestnet: {
      url: "https://data-seed-prebsc-1-s1.binance.org:8545",
      chainId: 97,
      gasPrice: 20000000000,
      accounts: {
        mnemonic: "your bsc testnet mnemonic here" // 替换为你的BSC测试网助记词
      }
    },
    // BSC主网配置(正式部署用)
    bscMainnet: {
      url: "https://bsc-dataseed1.binance.org",
      chainId: 56,
      gasPrice: 20000000000,
      accounts: {
        mnemonic: "your bsc mainnet mnemonic here" // 替换为你的BSC主网助记词
      }
    }
  },
  // Etherscan验证配置(用于BSC)
  etherscan: {
    apiKey: {
      bscTestnet: "your bscscan api key here", // 从 https://bscscan.com/ 获取
      bsc: "your bscscan api key here"
    }
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};
