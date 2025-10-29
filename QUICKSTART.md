# 快速开始指南

## 🚀 5分钟入门

### 步骤1: 安装依赖

由于之前安装遇到了依赖冲突,我们需要先修复:

```bash
# 删除现有的node_modules和package-lock.json
rm -rf node_modules package-lock.json

# 重新安装(使用legacy-peer-deps解决依赖冲突)
npm install --legacy-peer-deps

# 安装OpenZeppelin合约库
npm install --save @openzeppelin/contracts --legacy-peer-deps
```

### 步骤2: 编译合约

```bash
npx hardhat compile
```

你应该看到类似输出:
```
Compiled 1 Solidity file successfully
```

### 步骤3: 运行测试

```bash
npx hardhat test
```

查看所有测试是否通过。

### 步骤4: 启动本地节点(可选)

在一个终端窗口运行:
```bash
npx hardhat node
```

这会启动一个本地以太坊节点,并提供10个测试账户。

### 步骤5: 部署到本地网络

在另一个终端窗口:
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### 步骤6: 与合约交互

```bash
# 打开Hardhat控制台
npx hardhat console --network localhost

# 在控制台中执行:
const MyToken = await ethers.getContractFactory("MyToken");
const token = await MyToken.attach("YOUR_CONTRACT_ADDRESS");
await token.name();
await token.symbol();
await token.totalSupply();
```

---

## 📝 使用Ganache本地测试

### 1. 安装Ganache

下载并安装 [Ganache](https://trufflesuite.com/ganache/)

### 2. 启动Ganache

- 启动Ganache GUI
- 创建新工作区或使用快速启动
- 确认RPC服务器运行在 `http://127.0.0.1:7545`

### 3. 配置Hardhat

已经在 `hardhat.config.js` 中配置好了Ganache网络:

```javascript
ganache: {
  url: "http://127.0.0.1:7545",
  chainId: 1337,
}
```

### 4. 部署到Ganache

```bash
npx hardhat run scripts/deploy.js --network ganache
```

---

## 🌐 部署到BSC测试网

### 1. 获取测试币

访问 [BSC测试网水龙头](https://testnet.binance.org/faucet-smart) 获取测试BNB

### 2. 配置环境变量

```bash
# 复制.env.example为.env
cp .env.example .env

# 编辑.env文件,填入你的私钥或助记词
# 注意:永远不要泄露主网私钥!
```

### 3. 部署合约

```bash
npx hardhat run scripts/deploy.js --network bscTestnet
```

### 4. 验证合约

部署脚本会输出验证命令,类似:
```bash
npx hardhat verify --network bscTestnet 0x... "My Token" "MTK" "1000000000000000000000000" "10000000000000000000000000"
```

---

## 🧪 运行测试

```bash
# 运行所有测试
npx hardhat test

# 运行特定测试文件
npx hardhat test test/MyToken.test.js

# 查看测试覆盖率
npx hardhat coverage

# 查看Gas报告
REPORT_GAS=true npx hardhat test
```

---

## 📚 学习路径

### 第1周: 基础入门
1. 阅读 [基础知识文档](./docs/01-basics.md)
2. 理解MyToken合约的每一行代码
3. 修改合约,添加新功能
4. 编写更多测试

### 第2周: ERC标准
1. 阅读 [ERC标准文档](./docs/02-erc-standards.md)
2. 创建ERC721 NFT合约
3. 实现NFT元数据
4. 部署到测试网

### 第3-4周: DeFi开发
1. 阅读 [DeFi开发文档](./docs/03-defi-development.md)
2. 实现简单的AMM
3. 创建借贷协议
4. 学习流动性挖矿

### 第5-6周: 安全审计
1. 阅读 [安全审计文档](./docs/04-security-audit.md)
2. 完成Ethernaut挑战
3. 学习使用审计工具
4. 审计你的合约

### 第7-8周: 实战项目
1. 阅读 [实战项目文档](./docs/05-practice-projects.md)
2. 选择一个项目实现
3. 前端集成
4. 部署到主网

---

## 🛠️ 常用命令

```bash
# 编译
npx hardhat compile

# 测试
npx hardhat test

# 部署
npx hardhat run scripts/deploy.js --network [网络名]

# 交互
npx hardhat run scripts/interact.js --network [网络名]

# 控制台
npx hardhat console --network [网络名]

# 验证
npx hardhat verify --network [网络名] [合约地址] [构造函数参数]

# 清理缓存
npx hardhat clean
```

---

## 📖 推荐阅读顺序

1. **README.md** - 项目概览和学习路线图
2. **QUICKSTART.md** (本文件) - 快速上手
3. **docs/01-basics.md** - Solidity基础
4. **docs/02-erc-standards.md** - 代币标准
5. **docs/03-defi-development.md** - DeFi开发
6. **docs/04-security-audit.md** - 安全审计
7. **docs/05-practice-projects.md** - 实战项目

---

## ❓ 常见问题

### Q: 编译时出现"File import callback not supported"

A: 确保正确安装了@openzeppelin/contracts:
```bash
npm install @openzeppelin/contracts --legacy-peer-deps
```

### Q: 测试失败

A: 确保:
1. 合约已编译: `npx hardhat compile`
2. 依赖已安装: `npm install --legacy-peer-deps`
3. Hardhat版本正确

### Q: 部署失败"insufficient funds"

A: 确保:
1. 账户有足够的ETH/BNB
2. Gas价格设置合理
3. 网络连接正常

### Q: 无法连接到Ganache

A: 检查:
1. Ganache是否运行
2. 端口是否正确(默认7545)
3. hardhat.config.js中的URL配置

---

## 🆘 获取帮助

- **Discord**: 加入Hardhat Discord
- **论坛**: Ethereum StackExchange
- **文档**: Hardhat官方文档
- **Github**: 提交Issue

---

## 🎉 下一步

恭喜完成快速入门!现在你可以:

1. ✅ 修改MyToken合约,添加更多功能
2. ✅ 阅读详细文档,深入学习
3. ✅ 完成实战项目
4. ✅ 参与CTF挑战
5. ✅ 构建你的DApp!

**Happy Coding!** 🚀
