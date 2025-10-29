# 🛠️ 实战项目练习

> 从简单到复杂,逐步提升开发能力

## 目录
1. [初级项目](#1-初级项目)
2. [中级项目](#2-中级项目)
3. [高级项目](#3-高级项目)
4. [全栈DApp开发](#4-全栈dapp开发)
5. [项目部署指南](#5-项目部署指南)
6. [优秀项目参考](#6-优秀项目参考)

---

## 1. 初级项目

### 项目1: 简单代币 (ERC20)

**学习目标**:
- 理解ERC20标准
- 掌握基本的转账逻辑
- 学习OpenZeppelin使用

**功能需求**:
- [ ] 固定总供应量
- [ ] 转账功能
- [ ] 授权转账
- [ ] 查询余额

**实现提示**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract SimpleToken is ERC20 {
    constructor(uint256 initialSupply) ERC20("SimpleToken", "STK") {
        _mint(msg.sender, initialSupply * 10**decimals());
    }
}
```

**测试要点**:
- 测试总供应量正确
- 测试转账功能
- 测试授权额度
- 测试边界条件

---

### 项目2: 待办事项列表

**学习目标**:
- 数组操作
- 结构体使用
- 事件记录

**功能需求**:
- [ ] 添加任务
- [ ] 标记完成
- [ ] 删除任务
- [ ] 查询任务列表

**实现框架**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract TodoList {
    struct Task {
        uint id;
        string content;
        bool completed;
        uint createdAt;
    }

    Task[] public tasks;
    uint public nextId = 0;

    event TaskCreated(uint id, string content);
    event TaskCompleted(uint id);
    event TaskDeleted(uint id);

    function createTask(string memory content) public {
        // 实现
    }

    function completeTask(uint id) public {
        // 实现
    }

    function deleteTask(uint id) public {
        // 实现
    }

    function getTasks() public view returns (Task[] memory) {
        // 实现
    }
}
```

---

### 项目3: 简单投票系统

**学习目标**:
- 映射使用
- 权限控制
- 防止重复投票

**功能需求**:
- [ ] 创建提案
- [ ] 投票
- [ ] 查看结果
- [ ] 防止重复投票

**实现框架**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SimpleVoting {
    struct Proposal {
        string description;
        uint voteCount;
        uint deadline;
    }

    Proposal[] public proposals;
    mapping(uint => mapping(address => bool)) public hasVoted;

    function createProposal(string memory description, uint duration) public {
        // 实现
    }

    function vote(uint proposalId) public {
        require(!hasVoted[proposalId][msg.sender], "Already voted");
        require(block.timestamp < proposals[proposalId].deadline, "Voting ended");
        // 实现
    }

    function getWinner() public view returns (uint winningProposal) {
        // 实现
    }
}
```

---

## 2. 中级项目

### 项目4: NFT市场

**学习目标**:
- ERC721标准
- 市场交易逻辑
- 版税分配

**功能需求**:
- [ ] 铸造NFT
- [ ] 挂单出售
- [ ] 购买NFT
- [ ] 取消挂单
- [ ] 版税支付

**核心合约**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract NFT is ERC721URIStorage, Ownable {
    uint private _tokenIds;

    constructor() ERC721("MyNFT", "MNFT") Ownable(msg.sender) {}

    function mint(string memory tokenURI) public returns (uint) {
        _tokenIds++;
        _safeMint(msg.sender, _tokenIds);
        _setTokenURI(_tokenIds, tokenURI);
        return _tokenIds;
    }
}

contract NFTMarketplace {
    struct Listing {
        address seller;
        uint price;
        bool active;
    }

    NFT public nftContract;
    mapping(uint => Listing) public listings;
    uint public feePercentage = 250;  // 2.5%

    event Listed(uint tokenId, address seller, uint price);
    event Sold(uint tokenId, address buyer, uint price);
    event Cancelled(uint tokenId);

    function listNFT(uint tokenId, uint price) public {
        // 实现挂单逻辑
    }

    function buyNFT(uint tokenId) public payable {
        // 实现购买逻辑
    }

    function cancelListing(uint tokenId) public {
        // 实现取消逻辑
    }
}
```

---

### 项目5: 代币众筹(ICO)

**学习目标**:
- 时间锁定
- 阶段管理
- 退款机制

**功能需求**:
- [ ] 多阶段众筹
- [ ] 最低/最高目标
- [ ] 软顶/硬顶
- [ ] 失败退款
- [ ] 代币释放

**实现框架**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract TokenSale {
    IERC20 public token;
    address public owner;

    uint public rate;  // 每ETH兑换的代币数量
    uint public softCap;
    uint public hardCap;
    uint public startTime;
    uint public endTime;

    uint public totalRaised;
    mapping(address => uint) public contributions;

    enum Stage { PreSale, PublicSale, Ended }
    Stage public currentStage;

    modifier onlyOwner() {
        require(msg.sender == owner);
        _;
    }

    modifier onlyDuringSale() {
        require(block.timestamp >= startTime && block.timestamp <= endTime);
        require(totalRaised < hardCap);
        _;
    }

    function buyTokens() public payable onlyDuringSale {
        // 实现购买逻辑
    }

    function claimRefund() public {
        // 失败时退款
    }

    function withdrawFunds() public onlyOwner {
        // 成功时提取资金
    }

    function distributeTokens() public onlyOwner {
        // 分发代币
    }
}
```

---

### 项目6: DAO治理

**学习目标**:
- 治理机制
- 提案投票
- 时间锁

**功能需求**:
- [ ] 创建提案
- [ ] 投票(按代币权重)
- [ ] 执行提案
- [ ] 时间锁保护

**实现框架**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract DAO {
    IERC20 public governanceToken;

    struct Proposal {
        string description;
        address target;  // 要调用的合约地址
        bytes data;      // 要执行的数据
        uint forVotes;
        uint againstVotes;
        uint deadline;
        bool executed;
        mapping(address => bool) hasVoted;
    }

    Proposal[] public proposals;
    uint public constant VOTING_PERIOD = 3 days;
    uint public constant QUORUM = 10;  // 10% 参与率

    event ProposalCreated(uint proposalId, string description);
    event Voted(uint proposalId, address voter, bool support, uint weight);
    event ProposalExecuted(uint proposalId);

    function createProposal(
        string memory description,
        address target,
        bytes memory data
    ) public returns (uint) {
        // 实现创建提案
    }

    function vote(uint proposalId, bool support) public {
        // 实现投票(根据代币余额加权)
    }

    function executeProposal(uint proposalId) public {
        // 实现执行提案
    }

    function getProposalResult(uint proposalId) public view returns (bool passed) {
        // 计算提案是否通过
    }
}
```

---

## 3. 高级项目

### 项目7: DEX自动做市商

**学习目标**:
- AMM机制
- 流动性管理
- LP代币

**功能需求**:
- [ ] 添加/移除流动性
- [ ] 代币交换
- [ ] 价格计算
- [ ] 手续费分配

**完整实现**: 参考 [03-DeFi开发文档](./03-defi-development.md#22-简单amm实现)

**扩展功能**:
- [ ] 路由功能(多池交换)
- [ ] 价格预言机
- [ ] 闪电兑换
- [ ] 限价单

---

### 项目8: 借贷协议

**学习目标**:
- 抵押借贷逻辑
- 利率模型
- 清算机制

**功能需求**:
- [ ] 存入抵押品
- [ ] 借款
- [ ] 还款
- [ ] 清算
- [ ] 动态利率

**完整实现**: 参考 [03-DeFi开发文档](./03-defi-development.md#32-简单借贷协议)

**扩展功能**:
- [ ] 多币种抵押
- [ ] 闪电贷
- [ ] 信用贷
- [ ] 保险基金

---

### 项目9: 流动性挖矿

**学习目标**:
- 质押机制
- 奖励分配
- 多池管理

**功能需求**:
- [ ] 质押LP代币
- [ ] 按区块分配奖励
- [ ] 复利计算
- [ ] 多矿池

**完整实现**: 参考 [03-DeFi开发文档](./03-defi-development.md#42-masterchef实现)

**扩展功能**:
- [ ] 锁仓加成
- [ ] 推荐奖励
- [ ] NFT加速
- [ ] 减半机制

---

### 项目10: 期权协议

**学习目标**:
- 金融衍生品
- 期权定价
- 风险管理

**功能需求**:
- [ ] 创建期权
- [ ] 购买期权
- [ ] 行权
- [ ] 到期处理

**实现框架**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Options {
    enum OptionType { Call, Put }

    struct Option {
        address creator;
        OptionType optionType;
        address underlying;  // 标的资产
        uint strikePrice;    // 行权价
        uint premium;        // 权利金
        uint expiry;         // 到期时间
        uint amount;         // 数量
        bool exercised;
        bool cancelled;
    }

    Option[] public options;

    function createOption(
        OptionType optionType,
        address underlying,
        uint strikePrice,
        uint premium,
        uint duration,
        uint amount
    ) public returns (uint) {
        // 实现创建期权
    }

    function buyOption(uint optionId) public payable {
        // 实现购买期权
    }

    function exerciseOption(uint optionId) public {
        // 实现行权
    }

    function calculatePayout(uint optionId) public view returns (uint) {
        // 计算收益
    }
}
```

---

## 4. 全栈DApp开发

### 4.1 技术栈

**前端**:
- React / Next.js
- TypeScript
- Tailwind CSS

**Web3库**:
- ethers.js / viem
- wagmi
- RainbowKit (钱包连接)

**后端/索引**:
- The Graph (数据索引)
- Node.js
- PostgreSQL

### 4.2 项目结构
```
my-dapp/
├── contracts/          # 智能合约
│   ├── MyToken.sol
│   └── MyNFT.sol
├── frontend/           # 前端应用
│   ├── components/
│   ├── hooks/
│   ├── pages/
│   └── utils/
├── scripts/            # 部署脚本
│   ├── deploy.js
│   └── verify.js
├── test/               # 测试
│   ├── MyToken.test.js
│   └── MyNFT.test.js
├── subgraph/          # The Graph配置
│   ├── schema.graphql
│   └── mappings/
└── hardhat.config.js
```

### 4.3 前端集成示例

**连接钱包**:
```typescript
// app/layout.tsx
'use client';

import '@rainbow-me/rainbowkit/styles.css';
import { getDefaultWallets, RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { configureChains, createConfig, WagmiConfig } from 'wagmi';
import { mainnet, polygon, optimism, bscTestnet } from 'wagmi/chains';
import { publicProvider } from 'wagmi/providers/public';

const { chains, publicClient } = configureChains(
  [mainnet, polygon, optimism, bscTestnet],
  [publicProvider()]
);

const { connectors } = getDefaultWallets({
  appName: 'My DApp',
  projectId: 'YOUR_PROJECT_ID',
  chains
});

const wagmiConfig = createConfig({
  autoConnect: true,
  connectors,
  publicClient
});

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <WagmiConfig config={wagmiConfig}>
          <RainbowKitProvider chains={chains}>
            {children}
          </RainbowKitProvider>
        </WagmiConfig>
      </body>
    </html>
  );
}
```

**调用合约**:
```typescript
// hooks/useMyToken.ts
import { useContractRead, useContractWrite, usePrepareContractWrite } from 'wagmi';
import MyTokenABI from '../abis/MyToken.json';

const CONTRACT_ADDRESS = '0x...';

export function useTokenBalance(address: string) {
  return useContractRead({
    address: CONTRACT_ADDRESS,
    abi: MyTokenABI,
    functionName: 'balanceOf',
    args: [address],
  });
}

export function useTokenTransfer() {
  const { config } = usePrepareContractWrite({
    address: CONTRACT_ADDRESS,
    abi: MyTokenABI,
    functionName: 'transfer',
  });

  return useContractWrite(config);
}

// components/TransferForm.tsx
export function TransferForm() {
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');

  const { write, isLoading } = useTokenTransfer();

  const handleTransfer = () => {
    write({
      args: [to, parseEther(amount)]
    });
  };

  return (
    <form onSubmit={handleTransfer}>
      <input
        placeholder="接收地址"
        value={to}
        onChange={(e) => setTo(e.target.value)}
      />
      <input
        placeholder="数量"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <button disabled={isLoading}>
        {isLoading ? '发送中...' : '转账'}
      </button>
    </form>
  );
}
```

---

## 5. 项目部署指南

### 5.1 部署到测试网

**BSC测试网部署**:
```bash
# 1. 配置网络(hardhat.config.js已配置)

# 2. 获取测试币
# 访问 https://testnet.binance.org/faucet-smart

# 3. 设置环境变量
echo "PRIVATE_KEY=your_private_key" > .env
echo "BSCSCAN_API_KEY=your_api_key" >> .env

# 4. 部署合约
npx hardhat run scripts/deploy.js --network bscTestnet

# 5. 验证合约
npx hardhat verify --network bscTestnet DEPLOYED_CONTRACT_ADDRESS "Constructor Arg 1"
```

**部署脚本示例**:
```javascript
// scripts/deploy.js
const hre = require("hardhat");

async function main() {
  console.log("开始部署...");

  // 部署MyToken
  const MyToken = await hre.ethers.getContractFactory("MyToken");
  const myToken = await MyToken.deploy(
    "MyToken",
    "MTK",
    ethers.parseEther("1000000")
  );
  await myToken.waitForDeployment();

  console.log("MyToken部署到:", await myToken.getAddress());

  // 等待几个区块确认
  await myToken.deploymentTransaction().wait(5);

  // 验证合约
  await hre.run("verify:verify", {
    address: await myToken.getAddress(),
    constructorArguments: [
      "MyToken",
      "MTK",
      ethers.parseEther("1000000")
    ],
  });

  console.log("合约验证完成");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

### 5.2 多签钱包管理

使用Gnosis Safe管理合约:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract MultiSigManaged is Ownable {
    address public multiSigWallet;

    constructor(address _multiSig) Ownable(_multiSig) {
        multiSigWallet = _multiSig;
    }

    modifier onlyMultiSig() {
        require(msg.sender == multiSigWallet, "Not multisig");
        _;
    }

    function criticalOperation() public onlyMultiSig {
        // 关键操作必须通过多签
    }
}
```

### 5.3 升级策略

**使用透明代理模式**:
```bash
npm install @openzeppelin/hardhat-upgrades

# 部署可升级合约
npx hardhat run scripts/deploy-upgradeable.js --network bscTestnet

# 升级合约
npx hardhat run scripts/upgrade.js --network bscTestnet
```

```javascript
// scripts/deploy-upgradeable.js
const { ethers, upgrades } = require("hardhat");

async function main() {
  const MyToken = await ethers.getContractFactory("MyToken");
  const proxy = await upgrades.deployProxy(MyToken, [1000000], {
    initializer: 'initialize'
  });
  await proxy.waitForDeployment();

  console.log("Proxy deployed to:", await proxy.getAddress());
}
```

---

## 6. 优秀项目参考

### 开源DeFi项目
| 项目 | 代码仓库 | 学习重点 |
|------|----------|----------|
| Uniswap V2 | [github.com/Uniswap/v2-core](https://github.com/Uniswap/v2-core) | AMM机制 |
| Aave V3 | [github.com/aave/aave-v3-core](https://github.com/aave/aave-v3-core) | 借贷协议 |
| Compound | [github.com/compound-finance/compound-protocol](https://github.com/compound-finance/compound-protocol) | 利率模型 |
| SushiSwap | [github.com/sushiswap/sushiswap](https://github.com/sushiswap/sushiswap) | 流动性挖矿 |
| Yearn | [github.com/yearn/yearn-protocol](https://github.com/yearn/yearn-protocol) | 收益聚合 |

### NFT项目
| 项目 | 代码仓库 | 学习重点 |
|------|----------|----------|
| OpenSea Seaport | [github.com/ProjectOpenSea/seaport](https://github.com/ProjectOpenSea/seaport) | NFT市场 |
| Azuki | [github.com/chiru-labs/ERC721A](https://github.com/chiru-labs/ERC721A) | Gas优化 |
| Art Blocks | 链上生成艺术 | NFT应用 |

### 学习路径建议
1. **Week 1-2**: 完成初级项目1-3
2. **Week 3-5**: 完成中级项目4-6
3. **Week 6-10**: 完成高级项目7-9
4. **Week 11-12**: 全栈DApp集成
5. **持续**: 阅读优秀项目源码

---

## 📝 项目提交检查表

部署前确认:
- [ ] 所有功能测试通过
- [ ] Gas优化完成
- [ ] 安全审计完成
- [ ] 文档完善
- [ ] 前端集成测试
- [ ] 测试网充分测试
- [ ] 应急方案准备
- [ ] 监控告警配置

---

## 🔗 相关资源

- [Hardhat文档](https://hardhat.org/docs)
- [OpenZeppelin向导](https://wizard.openzeppelin.com/)
- [Scaffold-ETH](https://scaffoldeth.io/)
- [Foundry Book](https://book.getfoundry.sh/)
- [DApp University](https://www.dappuniversity.com/)

---

**上一步**: [📄 04-安全审计](./04-security-audit.md)
**返回**: [📄 主页](../README.md)
