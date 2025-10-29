# 🔒 智能合约安全审计

> 识别漏洞,编写安全的智能合约

## 目录
1. [安全审计简介](#1-安全审计简介)
2. [常见漏洞类型](#2-常见漏洞类型)
3. [安全最佳实践](#3-安全最佳实践)
4. [审计工具使用](#4-审计工具使用)
5. [CTF挑战实践](#5-ctf挑战实践)
6. [历史重大安全事件](#6-历史重大安全事件)

---

## 1. 安全审计简介

### 为什么需要安全审计?
- 智能合约不可篡改,漏洞无法修复
- 直接涉及资金安全
- 历史上发生过多起重大安全事件

### 审计流程
1. **需求分析**: 理解合约业务逻辑
2. **代码审查**: 人工审查代码
3. **自动化扫描**: 使用工具检测
4. **漏洞测试**: 模拟攻击场景
5. **报告编写**: 记录漏洞和建议
6. **修复验证**: 确认修复有效

---

## 2. 常见漏洞类型

### 2.1 重入攻击 (Reentrancy)

#### 漏洞代码
```solidity
// ❌ 不安全的提款函数
contract VulnerableBank {
    mapping(address => uint) public balances;

    function deposit() public payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() public {
        uint bal = balances[msg.sender];
        require(bal > 0);

        // 先转账再更新余额 - 危险!
        (bool success, ) = msg.sender.call{value: bal}("");
        require(success);

        balances[msg.sender] = 0;  // 余额更新在转账之后
    }
}

// 攻击合约
contract Attacker {
    VulnerableBank public bank;

    constructor(address _bank) {
        bank = VulnerableBank(_bank);
    }

    function attack() external payable {
        bank.deposit{value: 1 ether}();
        bank.withdraw();
    }

    receive() external payable {
        if (address(bank).balance >= 1 ether) {
            bank.withdraw();  // 重入攻击!
        }
    }
}
```

#### 防御方法
```solidity
// ✅ 方法1: 检查-生效-交互模式
contract SafeBank1 {
    mapping(address => uint) public balances;

    function withdraw() public {
        uint bal = balances[msg.sender];
        require(bal > 0);

        balances[msg.sender] = 0;  // 先更新状态

        (bool success, ) = msg.sender.call{value: bal}("");
        require(success);
    }
}

// ✅ 方法2: 使用ReentrancyGuard
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract SafeBank2 is ReentrancyGuard {
    mapping(address => uint) public balances;

    function withdraw() public nonReentrant {
        uint bal = balances[msg.sender];
        require(bal > 0);

        (bool success, ) = msg.sender.call{value: bal}("");
        require(success);

        balances[msg.sender] = 0;
    }
}
```

---

### 2.2 整数溢出/下溢

#### 漏洞代码 (Solidity < 0.8.0)
```solidity
// ❌ 在0.8.0之前没有自动溢出检查
contract VulnerableToken {
    mapping(address => uint8) public balances;

    function transfer(address to, uint8 amount) public {
        require(balances[msg.sender] >= amount);
        balances[msg.sender] -= amount;  // 可能下溢
        balances[to] += amount;          // 可能溢出
    }
}

// 如果balances[to] = 255, amount = 1
// 则 255 + 1 = 0 (溢出)
```

#### 防御方法
```solidity
// ✅ 方法1: 使用Solidity 0.8.0+自动检查
pragma solidity ^0.8.0;

contract SafeToken {
    mapping(address => uint) public balances;

    function transfer(address to, uint amount) public {
        balances[msg.sender] -= amount;  // 自动检查下溢
        balances[to] += amount;          // 自动检查溢出
    }
}

// ✅ 方法2: 使用SafeMath库(0.8.0之前)
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

contract SafeTokenOld {
    using SafeMath for uint;
    mapping(address => uint) public balances;

    function transfer(address to, uint amount) public {
        balances[msg.sender] = balances[msg.sender].sub(amount);
        balances[to] = balances[to].add(amount);
    }
}
```

---

### 2.3 访问控制缺陷

#### 漏洞代码
```solidity
// ❌ 缺少权限检查
contract VulnerableContract {
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    // 忘记添加onlyOwner修饰符!
    function withdraw() public {
        payable(owner).transfer(address(this).balance);
    }
}
```

#### 防御方法
```solidity
// ✅ 使用访问控制
import "@openzeppelin/contracts/access/Ownable.sol";

contract SafeContract is Ownable {
    constructor() Ownable(msg.sender) {}

    function withdraw() public onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
}

// ✅ 基于角色的访问控制
import "@openzeppelin/contracts/access/AccessControl.sol";

contract RoleBasedContract is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant WITHDRAWER_ROLE = keccak256("WITHDRAWER_ROLE");

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    function withdraw() public onlyRole(WITHDRAWER_ROLE) {
        // 提款逻辑
    }
}
```

---

### 2.4 前端运行攻击 (Front-running)

#### 问题描述
矿工或MEV机器人可以看到待处理交易,抢先执行。

#### 防御方法
```solidity
// ✅ 使用commit-reveal模式
contract SecureAuction {
    mapping(address => bytes32) public commits;
    mapping(address => uint) public bids;

    // 第一阶段:提交哈希
    function commitBid(bytes32 commitment) public payable {
        commits[msg.sender] = commitment;
    }

    // 第二阶段:揭示出价
    function revealBid(uint amount, bytes32 secret) public {
        require(commits[msg.sender] == keccak256(abi.encodePacked(amount, secret)));
        bids[msg.sender] = amount;
    }
}

// ✅ 设置滑点保护
contract DEX {
    function swap(
        uint amountIn,
        uint minAmountOut  // 最小输出数量
    ) public {
        uint amountOut = calculateSwap(amountIn);
        require(amountOut >= minAmountOut, "Slippage too high");
        // 执行交换
    }
}
```

---

### 2.5 闪电贷攻击

#### 攻击场景
```solidity
// 典型的闪电贷攻击流程:
// 1. 借入大量资金
// 2. 操纵价格预言机
// 3. 利用错误价格套利
// 4. 归还贷款 + 手续费
```

#### 防御方法
```solidity
// ✅ 使用可靠的价格预言机
import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

contract SecureDeFi {
    AggregatorV3Interface internal priceFeed;

    function getPrice() public view returns (uint) {
        (, int price,,,) = priceFeed.latestRoundData();
        return uint(price);
    }
}

// ✅ 使用TWAP而非即时价格
contract TWAPOracle {
    uint public constant PERIOD = 10 minutes;

    function getTWAP() public view returns (uint) {
        // 使用时间加权平均价格
        // 难以被单笔交易操纵
    }
}

// ✅ 限制单笔交易规模
contract SafePool {
    uint public constant MAX_SWAP_AMOUNT = 1000 ether;

    function swap(uint amount) public {
        require(amount <= MAX_SWAP_AMOUNT, "Amount too large");
        // 执行交换
    }
}
```

---

### 2.6 delegatecall漏洞

#### 漏洞代码
```solidity
// ❌ 危险的delegatecall使用
contract Vulnerable {
    address public owner;

    function callExternalLibrary(address lib, bytes memory data) public {
        // delegatecall会在当前合约的上下文执行
        lib.delegatecall(data);
    }
}

// 攻击合约
contract Attacker {
    address public owner;

    function attack(address target) public {
        // 修改目标合约的owner变量
        bytes memory payload = abi.encodeWithSignature("setOwner(address)", msg.sender);
        Vulnerable(target).callExternalLibrary(address(this), payload);
    }

    function setOwner(address _owner) public {
        owner = _owner;
    }
}
```

#### 防御方法
```solidity
// ✅ 限制delegatecall的使用
contract Safe {
    address public immutable trustedLibrary;

    constructor(address _lib) {
        trustedLibrary = _lib;
    }

    function callLibrary(bytes memory data) public {
        require(msg.sender == owner, "Not owner");
        trustedLibrary.delegatecall(data);  // 只调用可信库
    }
}
```

---

### 2.7 随机数漏洞

#### 漏洞代码
```solidity
// ❌ 不安全的随机数生成
contract VulnerableLottery {
    function random() private view returns (uint) {
        // 矿工可以操纵这些值!
        return uint(keccak256(abi.encodePacked(block.timestamp, block.difficulty, msg.sender)));
    }

    function pickWinner() public {
        uint index = random() % players.length;
        // 选出获胜者
    }
}
```

#### 防御方法
```solidity
// ✅ 使用Chainlink VRF
import "@chainlink/contracts/src/v0.8/VRFConsumerBase.sol";

contract SecureLottery is VRFConsumerBase {
    bytes32 internal keyHash;
    uint256 internal fee;

    constructor()
        VRFConsumerBase(
            0x..., // VRF Coordinator
            0x...  // LINK Token
        )
    {
        keyHash = 0x...;
        fee = 0.1 * 10 ** 18; // 0.1 LINK
    }

    function requestRandomness() public returns (bytes32 requestId) {
        return requestRandomness(keyHash, fee);
    }

    function fulfillRandomness(bytes32 requestId, uint256 randomness) internal override {
        // 使用安全的随机数
        uint index = randomness % players.length;
    }
}
```

---

### 2.8 拒绝服务 (DoS)

#### 漏洞代码
```solidity
// ❌ 容易被DoS攻击
contract VulnerableAuction {
    address public highestBidder;
    uint public highestBid;

    function bid() public payable {
        require(msg.value > highestBid);

        // 退还前一个最高出价
        payable(highestBidder).transfer(highestBid);  // 如果失败,整个函数回滚

        highestBidder = msg.sender;
        highestBid = msg.value;
    }
}

// 攻击:创建一个reject所有转账的合约
contract Attacker {
    VulnerableAuction auction;

    function attack() public payable {
        auction.bid{value: 1 ether}();
    }

    receive() external payable {
        revert();  // 拒绝接收,导致拍卖合约无法继续
    }
}
```

#### 防御方法
```solidity
// ✅ 使用拉取支付模式
contract SafeAuction {
    address public highestBidder;
    uint public highestBid;
    mapping(address => uint) public pendingReturns;

    function bid() public payable {
        require(msg.value > highestBid);

        if (highestBidder != address(0)) {
            // 不直接转账,而是记录待提取金额
            pendingReturns[highestBidder] += highestBid;
        }

        highestBidder = msg.sender;
        highestBid = msg.value;
    }

    // 用户自行提取
    function withdraw() public {
        uint amount = pendingReturns[msg.sender];
        pendingReturns[msg.sender] = 0;
        payable(msg.sender).transfer(amount);
    }
}
```

---

## 3. 安全最佳实践

### 3.1 代码编写规范

```solidity
// ✅ 好的实践
contract BestPractices {
    // 1. 使用最新的Solidity版本
    pragma solidity ^0.8.20;

    // 2. 明确状态变量可见性
    uint private balance;
    address public owner;

    // 3. 使用命名的导入
    import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

    // 4. 函数顺序:constructor, receive, external, public, internal, private
    constructor() {
        owner = msg.sender;
    }

    receive() external payable {}

    // 5. 使用自定义错误(节省gas)
    error Unauthorized();
    error InsufficientBalance(uint requested, uint available);

    function withdraw(uint amount) public {
        if (msg.sender != owner) revert Unauthorized();
        if (balance < amount) revert InsufficientBalance(amount, balance);
        // 执行提款
    }

    // 6. 使用NatSpec注释
    /// @notice 转账代币
    /// @param to 接收地址
    /// @param amount 转账数量
    /// @return success 是否成功
    function transfer(address to, uint amount) public returns (bool success) {
        // 实现
        return true;
    }

    // 7. 检查-生效-交互模式
    function safeWithdraw() public {
        // 检查
        require(msg.sender == owner);
        uint amount = balance;
        require(amount > 0);

        // 生效
        balance = 0;

        // 交互(最后执行)
        payable(owner).transfer(amount);
    }
}
```

### 3.2 安全检查清单

#### 部署前检查
- [ ] 代码经过专业审计
- [ ] 通过所有单元测试
- [ ] 使用静态分析工具扫描
- [ ] 在测试网充分测试
- [ ] 准备应急暂停机制
- [ ] 设置时间锁
- [ ] 准备升级方案
- [ ] 文档完善

#### 常见检查项
- [ ] 防止重入攻击
- [ ] 访问控制正确
- [ ] 整数溢出保护(0.8.0+自动)
- [ ] 外部调用安全
- [ ] 随机数安全
- [ ] Gas限制考虑
- [ ] 前端运行防护
- [ ] 价格预言机可靠

---

## 4. 审计工具使用

### 4.1 Slither (静态分析)

```bash
# 安装
pip3 install slither-analyzer

# 扫描合约
slither contracts/MyContract.sol

# 指定检测器
slither contracts/MyContract.sol --detect reentrancy-eth

# 生成报告
slither contracts/ --json output.json
```

**常见检测项**:
- 重入漏洞
- 未初始化的存储指针
- 访问控制问题
- 整数溢出(旧版本)
- 不安全的随机数

### 4.2 Mythril (符号执行)

```bash
# 安装
pip3 install mythril

# 分析合约
myth analyze contracts/MyContract.sol

# 指定检测深度
myth analyze contracts/MyContract.sol --max-depth 10

# 生成报告
myth analyze contracts/MyContract.sol -o json > report.json
```

### 4.3 Echidna (模糊测试)

```bash
# 安装
docker pull trailofbits/echidna

# 运行模糊测试
echidna-test contracts/MyContract.sol --contract MyContract
```

**编写测试属性**:
```solidity
contract TestMyContract is MyContract {
    // 不变量:余额不会变为负数
    function echidna_balance_never_negative() public view returns (bool) {
        return balance >= 0;
    }

    // 不变量:总供应量恒定
    function echidna_total_supply_constant() public view returns (bool) {
        return totalSupply == INITIAL_SUPPLY;
    }
}
```

### 4.4 Foundry (高级测试框架)

```bash
# 安装
curl -L https://foundry.paradigm.xyz | bash
foundryup

# 初始化项目
forge init

# 运行测试
forge test

# 模糊测试
forge test --fuzz-runs 10000
```

**编写测试**:
```solidity
// test/MyContract.t.sol
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/MyContract.sol";

contract MyContractTest is Test {
    MyContract public myContract;

    function setUp() public {
        myContract = new MyContract();
    }

    function testTransfer() public {
        myContract.transfer(address(1), 100);
        assertEq(myContract.balanceOf(address(1)), 100);
    }

    // 模糊测试
    function testFuzz_Transfer(address to, uint amount) public {
        vm.assume(to != address(0));
        vm.assume(amount <= myContract.balanceOf(address(this)));

        myContract.transfer(to, amount);
        assertEq(myContract.balanceOf(to), amount);
    }

    // 测试重入攻击
    function testReentrancy() public {
        Attacker attacker = new Attacker(address(myContract));
        vm.expectRevert();
        attacker.attack();
    }
}
```

---

## 5. CTF挑战实践

### 5.1 Ethernaut
[https://ethernaut.openzeppelin.com/](https://ethernaut.openzeppelin.com/)

**推荐挑战顺序**:
1. Fallback - 理解fallback函数
2. Fallout - 构造函数漏洞
3. Coin Flip - 随机数预测
4. Telephone - tx.origin vs msg.sender
5. Token - 整数溢出
6. Delegation - delegatecall
7. Force - 强制发送ETH
8. Vault - 读取私有变量
9. King - DoS攻击
10. Re-entrancy - 重入攻击

### 5.2 Damn Vulnerable DeFi
[https://www.damnvulnerabledefi.xyz/](https://www.damnvulnerabledefi.xyz/)

**DeFi专项挑战**:
- Unstoppable - 闪电贷DoS
- Naive receiver - 代付手续费漏洞
- Truster - 信任问题
- Side entrance - 会计错误
- The rewarder - 时间依赖
- Selfie - 治理攻击
- Compromised - 预言机操纵
- Puppet - 价格操纵

### 5.3 Capture the Ether
[https://capturetheether.com/](https://capturetheether.com/)

**基础漏洞挑战**:
- Guess the number
- Guess the secret number
- Guess the random number
- Token sale
- Token whale

---

## 6. 历史重大安全事件

### 6.1 The DAO事件 (2016)
- **损失**: 360万ETH (约5000万美元)
- **原因**: 重入攻击
- **影响**: 导致以太坊硬分叉

### 6.2 Parity钱包 (2017)
- **损失**: 15万ETH (约3000万美元)
- **原因**: delegatecall漏洞
- **影响**: 多签钱包永久冻结

### 6.3 Poly Network (2021)
- **损失**: 6.1亿美元
- **原因**: 跨链桥漏洞
- **结果**: 资金后来被归还

### 6.4 Ronin Bridge (2022)
- **损失**: 6.2亿美元
- **原因**: 私钥泄露
- **影响**: Axie Infinity生态重创

### 6.5 FTX/Alameda (2022)
- **损失**: 数十亿美元
- **原因**: 中心化风险,挪用客户资金
- **影响**: 行业信任危机

---

## 📝 学习建议

### 审计技能提升路径
1. **基础阶段**: 完成Ethernaut所有关卡
2. **进阶阶段**: 完成Damn Vulnerable DeFi
3. **实战阶段**: 参与Audit竞赛(Code4rena, Sherlock)
4. **专业阶段**: 成为专业审计师

### 持续学习资源
- [Consensys Smart Contract Best Practices](https://consensys.github.io/smart-contract-best-practices/)
- [SWC Registry](https://swcregistry.io/) - 漏洞分类
- [Rekt News](https://rekt.news/) - 安全事件分析
- [Immunefi](https://immunefi.com/) - 漏洞赏金平台

---

## 🔗 参考资源

- [Solidity Security Considerations](https://docs.soliditylang.org/en/latest/security-considerations.html)
- [OpenZeppelin Security](https://docs.openzeppelin.com/contracts/security)
- [Trail of Bits Blog](https://blog.trailofbits.com/)
- [Smart Contract Weakness Classification](https://swcregistry.io/)

---

**上一步**: [📄 03-DeFi开发](./03-defi-development.md)
**下一步**: [📄 05-实战项目](./05-practice-projects.md)
