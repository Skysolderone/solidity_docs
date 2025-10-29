# 💰 DeFi协议开发

> 深入理解去中心化金融(DeFi)核心机制

## 目录
1. [DeFi简介](#1-defi简介)
2. [AMM自动做市商](#2-amm自动做市商)
3. [借贷协议](#3-借贷协议)
4. [流动性挖矿](#4-流动性挖矿)
5. [价格预言机](#5-价格预言机)
6. [闪电贷](#6-闪电贷)
7. [质押Staking](#7-质押staking)

---

## 1. DeFi简介

### 什么是DeFi?
DeFi (Decentralized Finance) 去中心化金融,是基于区块链的金融应用,无需中介机构即可提供金融服务。

### DeFi核心协议
| 协议类型 | 代表项目 | 功能 |
|---------|---------|------|
| DEX | Uniswap, PancakeSwap | 去中心化交易所 |
| 借贷 | Aave, Compound | 借贷协议 |
| 稳定币 | DAI, USDC | 价格稳定的代币 |
| 衍生品 | dYdX, GMX | 期货、期权 |
| 收益聚合 | Yearn | 自动化收益优化 |

### DeFi关键概念
- **流动性池 (Liquidity Pool)**: 存储代币的智能合约
- **LP代币 (LP Token)**: 流动性提供者的凭证
- **滑点 (Slippage)**: 交易价格与预期的偏差
- **无常损失 (Impermanent Loss)**: 提供流动性的机会成本

---

## 2. AMM自动做市商

### 2.1 恒定乘积做市商(Uniswap V2模型)

#### 核心公式
```
x * y = k (恒定)

x: 代币A的数量
y: 代币B的数量
k: 常数
```

#### 价格计算
```
价格 = y / x
当前价格 = tokenB余额 / tokenA余额
```

### 2.2 简单AMM实现
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract SimpleAMM is ERC20 {
    IERC20 public immutable token0;
    IERC20 public immutable token1;

    uint public reserve0;  // tokenA储备量
    uint public reserve1;  // tokenB储备量

    event Mint(address indexed sender, uint amount0, uint amount1);
    event Burn(address indexed sender, uint amount0, uint amount1);
    event Swap(address indexed sender, uint amountIn, uint amountOut, address tokenIn);

    constructor(address _token0, address _token1) ERC20("AMM-LP", "LP") {
        token0 = IERC20(_token0);
        token1 = IERC20(_token1);
    }

    // 添加流动性
    function addLiquidity(uint amount0, uint amount1) external returns (uint shares) {
        token0.transferFrom(msg.sender, address(this), amount0);
        token1.transferFrom(msg.sender, address(this), amount1);

        // 首次添加流动性
        if (totalSupply() == 0) {
            shares = _sqrt(amount0 * amount1);
        } else {
            // 计算LP代币数量(取较小值)
            shares = _min(
                (amount0 * totalSupply()) / reserve0,
                (amount1 * totalSupply()) / reserve1
            );
        }

        require(shares > 0, "Shares = 0");
        _mint(msg.sender, shares);

        _update(
            token0.balanceOf(address(this)),
            token1.balanceOf(address(this))
        );

        emit Mint(msg.sender, amount0, amount1);
    }

    // 移除流动性
    function removeLiquidity(uint shares) external returns (uint amount0, uint amount1) {
        uint bal0 = token0.balanceOf(address(this));
        uint bal1 = token1.balanceOf(address(this));

        amount0 = (shares * bal0) / totalSupply();
        amount1 = (shares * bal1) / totalSupply();

        require(amount0 > 0 && amount1 > 0, "Amount = 0");

        _burn(msg.sender, shares);

        _update(bal0 - amount0, bal1 - amount1);

        token0.transfer(msg.sender, amount0);
        token1.transfer(msg.sender, amount1);

        emit Burn(msg.sender, amount0, amount1);
    }

    // 交换token0 -> token1
    function swap(address tokenIn, uint amountIn) external returns (uint amountOut) {
        require(
            tokenIn == address(token0) || tokenIn == address(token1),
            "Invalid token"
        );

        bool isToken0 = tokenIn == address(token0);
        (IERC20 tokenIn_, IERC20 tokenOut, uint resIn, uint resOut) = isToken0
            ? (token0, token1, reserve0, reserve1)
            : (token1, token0, reserve1, reserve0);

        tokenIn_.transferFrom(msg.sender, address(this), amountIn);

        // 计算输出数量(0.3%手续费)
        uint amountInWithFee = (amountIn * 997) / 1000;
        amountOut = (resOut * amountInWithFee) / (resIn + amountInWithFee);

        tokenOut.transfer(msg.sender, amountOut);

        _update(
            token0.balanceOf(address(this)),
            token1.balanceOf(address(this))
        );

        emit Swap(msg.sender, amountIn, amountOut, tokenIn);
    }

    // 更新储备量
    function _update(uint bal0, uint bal1) private {
        reserve0 = bal0;
        reserve1 = bal1;
    }

    // 计算平方根
    function _sqrt(uint y) private pure returns (uint z) {
        if (y > 3) {
            z = y;
            uint x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }

    // 取最小值
    function _min(uint x, uint y) private pure returns (uint) {
        return x <= y ? x : y;
    }
}
```

### 2.3 价格计算和滑点
```solidity
contract AMMCalculations {
    // 计算输出数量
    function getAmountOut(
        uint amountIn,
        uint reserveIn,
        uint reserveOut
    ) public pure returns (uint amountOut) {
        require(amountIn > 0, "Amount in = 0");
        require(reserveIn > 0 && reserveOut > 0, "Invalid reserves");

        // 扣除0.3%手续费
        uint amountInWithFee = amountIn * 997;
        uint numerator = amountInWithFee * reserveOut;
        uint denominator = reserveIn * 1000 + amountInWithFee;
        amountOut = numerator / denominator;
    }

    // 计算需要的输入数量
    function getAmountIn(
        uint amountOut,
        uint reserveIn,
        uint reserveOut
    ) public pure returns (uint amountIn) {
        require(amountOut > 0, "Amount out = 0");
        require(reserveIn > 0 && reserveOut > 0, "Invalid reserves");

        uint numerator = reserveIn * amountOut * 1000;
        uint denominator = (reserveOut - amountOut) * 997;
        amountIn = numerator / denominator + 1;
    }

    // 计算价格影响
    function calculatePriceImpact(
        uint amountIn,
        uint reserveIn,
        uint reserveOut
    ) public pure returns (uint priceImpact) {
        uint priceBeore = (reserveOut * 1e18) / reserveIn;
        uint amountOut = getAmountOut(amountIn, reserveIn, reserveOut);
        uint priceAfter = ((reserveOut - amountOut) * 1e18) / (reserveIn + amountIn);

        priceImpact = ((priceBeore - priceAfter) * 10000) / priceBeore;  // 基点
    }
}
```

---

## 3. 借贷协议

### 3.1 借贷协议原理
- **抵押率 (Collateral Ratio)**: 抵押品价值 / 借款金额
- **清算阈值 (Liquidation Threshold)**: 触发清算的抵押率
- **利率模型 (Interest Rate Model)**: 根据资金利用率计算利率

### 3.2 简单借贷协议
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract SimpleLending {
    using SafeERC20 for IERC20;

    IERC20 public immutable collateralToken;  // 抵押品代币
    IERC20 public immutable borrowToken;      // 借款代币

    uint public constant COLLATERAL_RATIO = 150;  // 150%抵押率
    uint public constant LIQUIDATION_THRESHOLD = 120;  // 120%清算阈值
    uint public constant LIQUIDATION_BONUS = 10;  // 10%清算奖励

    struct UserInfo {
        uint collateralAmount;  // 抵押品数量
        uint borrowedAmount;    // 借款数量
        uint borrowTimestamp;   // 借款时间
    }

    mapping(address => UserInfo) public users;

    uint public totalCollateral;
    uint public totalBorrowed;
    uint public annualInterestRate = 500;  // 5% (基点)

    event Deposit(address indexed user, uint amount);
    event Withdraw(address indexed user, uint amount);
    event Borrow(address indexed user, uint amount);
    event Repay(address indexed user, uint amount);
    event Liquidate(address indexed liquidator, address indexed borrower, uint amount);

    constructor(address _collateralToken, address _borrowToken) {
        collateralToken = IERC20(_collateralToken);
        borrowToken = IERC20(_borrowToken);
    }

    // 存入抵押品
    function deposit(uint amount) external {
        require(amount > 0, "Amount = 0");

        collateralToken.safeTransferFrom(msg.sender, address(this), amount);

        users[msg.sender].collateralAmount += amount;
        totalCollateral += amount;

        emit Deposit(msg.sender, amount);
    }

    // 借款
    function borrow(uint amount) external {
        require(amount > 0, "Amount = 0");

        UserInfo storage user = users[msg.sender];

        // 计算可借款金额(考虑抵押率)
        uint maxBorrow = (user.collateralAmount * 100) / COLLATERAL_RATIO;
        require(user.borrowedAmount + amount <= maxBorrow, "Exceeds borrow limit");

        user.borrowedAmount += amount;
        user.borrowTimestamp = block.timestamp;
        totalBorrowed += amount;

        borrowToken.safeTransfer(msg.sender, amount);

        emit Borrow(msg.sender, amount);
    }

    // 还款
    function repay(uint amount) external {
        UserInfo storage user = users[msg.sender];
        require(user.borrowedAmount > 0, "No debt");

        uint debt = calculateDebt(msg.sender);
        uint repayAmount = amount > debt ? debt : amount;

        borrowToken.safeTransferFrom(msg.sender, address(this), repayAmount);

        user.borrowedAmount = debt - repayAmount;
        user.borrowTimestamp = block.timestamp;
        totalBorrowed -= repayAmount;

        emit Repay(msg.sender, repayAmount);
    }

    // 提取抵押品
    function withdraw(uint amount) external {
        UserInfo storage user = users[msg.sender];
        require(user.collateralAmount >= amount, "Insufficient collateral");

        // 检查健康因子
        if (user.borrowedAmount > 0) {
            uint remainingCollateral = user.collateralAmount - amount;
            uint maxBorrow = (remainingCollateral * 100) / COLLATERAL_RATIO;
            require(user.borrowedAmount <= maxBorrow, "Would exceed borrow limit");
        }

        user.collateralAmount -= amount;
        totalCollateral -= amount;

        collateralToken.safeTransfer(msg.sender, amount);

        emit Withdraw(msg.sender, amount);
    }

    // 清算
    function liquidate(address borrower) external {
        UserInfo storage user = users[borrower];
        require(user.borrowedAmount > 0, "No debt");

        uint debt = calculateDebt(borrower);
        uint collateralRatio = (user.collateralAmount * 100) / debt;

        require(collateralRatio < LIQUIDATION_THRESHOLD, "Position is healthy");

        // 清算奖励
        uint liquidationReward = (debt * LIQUIDATION_BONUS) / 100;
        uint totalRepay = debt + liquidationReward;

        require(user.collateralAmount >= totalRepay, "Insufficient collateral");

        borrowToken.safeTransferFrom(msg.sender, address(this), debt);

        collateralToken.safeTransfer(msg.sender, totalRepay);

        user.collateralAmount -= totalRepay;
        user.borrowedAmount = 0;
        totalBorrowed -= debt;
        totalCollateral -= totalRepay;

        emit Liquidate(msg.sender, borrower, debt);
    }

    // 计算债务(含利息)
    function calculateDebt(address user) public view returns (uint) {
        UserInfo memory userInfo = users[user];
        if (userInfo.borrowedAmount == 0) return 0;

        uint timeElapsed = block.timestamp - userInfo.borrowTimestamp;
        uint interest = (userInfo.borrowedAmount * annualInterestRate * timeElapsed) / (365 days * 10000);

        return userInfo.borrowedAmount + interest;
    }

    // 查询健康因子
    function healthFactor(address user) external view returns (uint) {
        UserInfo memory userInfo = users[user];
        if (userInfo.borrowedAmount == 0) return type(uint).max;

        uint debt = calculateDebt(user);
        return (userInfo.collateralAmount * 100) / debt;
    }
}
```

### 3.3 利率模型
```solidity
contract InterestRateModel {
    uint public constant OPTIMAL_UTILIZATION = 80;  // 80%
    uint public constant BASE_RATE = 200;          // 2%
    uint public constant SLOPE1 = 400;             // 4%
    uint public constant SLOPE2 = 10000;           // 100%

    // 计算利用率
    function utilizationRate(uint totalBorrowed, uint totalSupply) public pure returns (uint) {
        if (totalSupply == 0) return 0;
        return (totalBorrowed * 100) / totalSupply;
    }

    // 计算借款利率
    function getBorrowRate(uint totalBorrowed, uint totalSupply) public pure returns (uint) {
        uint utilization = utilizationRate(totalBorrowed, totalSupply);

        if (utilization <= OPTIMAL_UTILIZATION) {
            // 在最优利用率以下:线性增长
            return BASE_RATE + (utilization * SLOPE1) / OPTIMAL_UTILIZATION;
        } else {
            // 超过最优利用率:陡增
            uint excessUtilization = utilization - OPTIMAL_UTILIZATION;
            return BASE_RATE + SLOPE1 + (excessUtilization * SLOPE2) / (100 - OPTIMAL_UTILIZATION);
        }
    }

    // 计算存款利率
    function getSupplyRate(uint totalBorrowed, uint totalSupply) public pure returns (uint) {
        uint utilization = utilizationRate(totalBorrowed, totalSupply);
        uint borrowRate = getBorrowRate(totalBorrowed, totalSupply);

        // 存款利率 = 借款利率 * 利用率 * (1 - 协议收费)
        return (borrowRate * utilization * 90) / 10000;  // 10%协议收费
    }
}
```

---

## 4. 流动性挖矿

### 4.1 流动性挖矿原理
用户提供流动性,获得LP代币,质押LP代币可以挖矿获得奖励代币。

### 4.2 MasterChef实现(参考PancakeSwap)
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MasterChef is Ownable {
    using SafeERC20 for IERC20;

    // 用户信息
    struct UserInfo {
        uint amount;           // 质押的LP代币数量
        uint rewardDebt;       // 已经领取的奖励
    }

    // 矿池信息
    struct PoolInfo {
        IERC20 lpToken;        // LP代币合约
        uint allocPoint;       // 分配点数(权重)
        uint lastRewardBlock;  // 最后发放奖励的区块
        uint accRewardPerShare;  // 每股累计奖励
    }

    IERC20 public immutable rewardToken;  // 奖励代币
    uint public rewardPerBlock;           // 每区块奖励数量

    PoolInfo[] public poolInfo;
    mapping(uint => mapping(address => UserInfo)) public userInfo;
    uint public totalAllocPoint = 0;

    uint public startBlock;

    event Deposit(address indexed user, uint indexed pid, uint amount);
    event Withdraw(address indexed user, uint indexed pid, uint amount);
    event EmergencyWithdraw(address indexed user, uint indexed pid, uint amount);

    constructor(
        IERC20 _rewardToken,
        uint _rewardPerBlock,
        uint _startBlock
    ) Ownable(msg.sender) {
        rewardToken = _rewardToken;
        rewardPerBlock = _rewardPerBlock;
        startBlock = _startBlock;
    }

    // 添加矿池
    function addPool(uint _allocPoint, IERC20 _lpToken) external onlyOwner {
        uint lastRewardBlock = block.number > startBlock ? block.number : startBlock;
        totalAllocPoint += _allocPoint;

        poolInfo.push(
            PoolInfo({
                lpToken: _lpToken,
                allocPoint: _allocPoint,
                lastRewardBlock: lastRewardBlock,
                accRewardPerShare: 0
            })
        );
    }

    // 更新矿池权重
    function setPoolAllocPoint(uint _pid, uint _allocPoint) external onlyOwner {
        totalAllocPoint = totalAllocPoint - poolInfo[_pid].allocPoint + _allocPoint;
        poolInfo[_pid].allocPoint = _allocPoint;
    }

    // 查询待领取奖励
    function pendingReward(uint _pid, address _user) external view returns (uint) {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][_user];
        uint accRewardPerShare = pool.accRewardPerShare;
        uint lpSupply = pool.lpToken.balanceOf(address(this));

        if (block.number > pool.lastRewardBlock && lpSupply != 0) {
            uint blocks = block.number - pool.lastRewardBlock;
            uint reward = (blocks * rewardPerBlock * pool.allocPoint) / totalAllocPoint;
            accRewardPerShare += (reward * 1e12) / lpSupply;
        }

        return (user.amount * accRewardPerShare) / 1e12 - user.rewardDebt;
    }

    // 更新矿池
    function updatePool(uint _pid) public {
        PoolInfo storage pool = poolInfo[_pid];
        if (block.number <= pool.lastRewardBlock) {
            return;
        }

        uint lpSupply = pool.lpToken.balanceOf(address(this));
        if (lpSupply == 0) {
            pool.lastRewardBlock = block.number;
            return;
        }

        uint blocks = block.number - pool.lastRewardBlock;
        uint reward = (blocks * rewardPerBlock * pool.allocPoint) / totalAllocPoint;

        pool.accRewardPerShare += (reward * 1e12) / lpSupply;
        pool.lastRewardBlock = block.number;
    }

    // 质押
    function deposit(uint _pid, uint _amount) external {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][msg.sender];

        updatePool(_pid);

        // 领取之前的奖励
        if (user.amount > 0) {
            uint pending = (user.amount * pool.accRewardPerShare) / 1e12 - user.rewardDebt;
            if (pending > 0) {
                safeRewardTransfer(msg.sender, pending);
            }
        }

        if (_amount > 0) {
            pool.lpToken.safeTransferFrom(msg.sender, address(this), _amount);
            user.amount += _amount;
        }

        user.rewardDebt = (user.amount * pool.accRewardPerShare) / 1e12;

        emit Deposit(msg.sender, _pid, _amount);
    }

    // 取出
    function withdraw(uint _pid, uint _amount) external {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][msg.sender];
        require(user.amount >= _amount, "Withdraw: insufficient balance");

        updatePool(_pid);

        uint pending = (user.amount * pool.accRewardPerShare) / 1e12 - user.rewardDebt;
        if (pending > 0) {
            safeRewardTransfer(msg.sender, pending);
        }

        if (_amount > 0) {
            user.amount -= _amount;
            pool.lpToken.safeTransfer(msg.sender, _amount);
        }

        user.rewardDebt = (user.amount * pool.accRewardPerShare) / 1e12;

        emit Withdraw(msg.sender, _pid, _amount);
    }

    // 紧急取出(放弃奖励)
    function emergencyWithdraw(uint _pid) external {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][msg.sender];
        uint amount = user.amount;

        user.amount = 0;
        user.rewardDebt = 0;

        pool.lpToken.safeTransfer(msg.sender, amount);

        emit EmergencyWithdraw(msg.sender, _pid, amount);
    }

    // 安全转账(防止奖励代币不足)
    function safeRewardTransfer(address _to, uint _amount) internal {
        uint rewardBal = rewardToken.balanceOf(address(this));
        if (_amount > rewardBal) {
            rewardToken.safeTransfer(_to, rewardBal);
        } else {
            rewardToken.safeTransfer(_to, _amount);
        }
    }
}
```

---

## 5. 价格预言机

### 5.1 Chainlink价格喂价
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

contract PriceConsumer {
    AggregatorV3Interface internal priceFeed;

    constructor(address _priceFeed) {
        priceFeed = AggregatorV3Interface(_priceFeed);
    }

    // 获取最新价格
    function getLatestPrice() public view returns (int) {
        (
            /* uint80 roundID */,
            int price,
            /* uint startedAt */,
            /* uint timeStamp */,
            /* uint80 answeredInRound */
        ) = priceFeed.latestRoundData();
        return price;
    }

    // 获取价格和时间戳
    function getPriceAndTimestamp() public view returns (int, uint) {
        (
            /* uint80 roundID */,
            int price,
            /* uint startedAt */,
            uint timeStamp,
            /* uint80 answeredInRound */
        ) = priceFeed.latestRoundData();
        return (price, timeStamp);
    }

    // 获取小数位数
    function getDecimals() public view returns (uint8) {
        return priceFeed.decimals();
    }
}
```

### 5.2 Uniswap TWAP预言机
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract UniswapTWAP {
    address public immutable pair;
    address public immutable token0;
    address public immutable token1;

    uint public price0CumulativeLast;
    uint public price1CumulativeLast;
    uint32 public blockTimestampLast;

    // 计算TWAP价格
    function update() external {
        (uint price0Cumulative, uint price1Cumulative, uint32 blockTimestamp) =
            currentCumulativePrices();

        uint32 timeElapsed = blockTimestamp - blockTimestampLast;
        require(timeElapsed >= 3600, "Too soon");  // 至少1小时

        // TWAP = (当前累计价格 - 上次累计价格) / 时间间隔
        price0CumulativeLast = price0Cumulative;
        price1CumulativeLast = price1Cumulative;
        blockTimestampLast = blockTimestamp;
    }

    function currentCumulativePrices()
        internal
        view
        returns (uint price0Cumulative, uint price1Cumulative, uint32 blockTimestamp)
    {
        // 实际实现需要调用Uniswap pair合约
        // 这里仅为示意
    }
}
```

---

## 6. 闪电贷

### 6.1 闪电贷原理
在同一笔交易中借款和还款,无需抵押。

### 6.2 闪电贷实现
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface IFlashLoanReceiver {
    function executeOperation(
        address token,
        uint amount,
        uint fee,
        bytes calldata params
    ) external returns (bool);
}

contract FlashLoan {
    using SafeERC20 for IERC20;

    uint public constant FLASH_LOAN_FEE = 9;  // 0.09%

    event FlashLoan(address indexed receiver, address indexed token, uint amount, uint fee);

    function flashLoan(
        address receiverAddress,
        address token,
        uint amount,
        bytes calldata params
    ) external {
        IERC20 tokenContract = IERC20(token);
        uint balanceBefore = tokenContract.balanceOf(address(this));
        require(balanceBefore >= amount, "Insufficient liquidity");

        uint fee = (amount * FLASH_LOAN_FEE) / 10000;

        // 转账给借款人
        tokenContract.safeTransfer(receiverAddress, amount);

        // 调用借款人的回调函数
        require(
            IFlashLoanReceiver(receiverAddress).executeOperation(token, amount, fee, params),
            "Flash loan failed"
        );

        // 检查还款
        uint balanceAfter = tokenContract.balanceOf(address(this));
        require(
            balanceAfter >= balanceBefore + fee,
            "Flash loan not repaid"
        );

        emit FlashLoan(receiverAddress, token, amount, fee);
    }
}

// 闪电贷接收合约示例
contract FlashLoanReceiver is IFlashLoanReceiver {
    using SafeERC20 for IERC20;

    function executeOperation(
        address token,
        uint amount,
        uint fee,
        bytes calldata params
    ) external override returns (bool) {
        // 1. 使用借来的资金进行套利等操作
        // ... 你的套利逻辑 ...

        // 2. 确保有足够的资金还款
        uint totalDebt = amount + fee;
        IERC20(token).safeTransfer(msg.sender, totalDebt);

        return true;
    }
}
```

---

## 7. 质押Staking

### 7.1 简单质押合约
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract Staking {
    using SafeERC20 for IERC20;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardToken;

    uint public rewardRate = 100;  // 每秒奖励数量
    uint public lastUpdateTime;
    uint public rewardPerTokenStored;

    mapping(address => uint) public userRewardPerTokenPaid;
    mapping(address => uint) public rewards;

    uint private _totalSupply;
    mapping(address => uint) private _balances;

    constructor(address _stakingToken, address _rewardToken) {
        stakingToken = IERC20(_stakingToken);
        rewardToken = IERC20(_rewardToken);
    }

    function rewardPerToken() public view returns (uint) {
        if (_totalSupply == 0) {
            return rewardPerTokenStored;
        }
        return rewardPerTokenStored +
            (((block.timestamp - lastUpdateTime) * rewardRate * 1e18) / _totalSupply);
    }

    function earned(address account) public view returns (uint) {
        return ((_balances[account] *
            (rewardPerToken() - userRewardPerTokenPaid[account])) / 1e18) +
            rewards[account];
    }

    modifier updateReward(address account) {
        rewardPerTokenStored = rewardPerToken();
        lastUpdateTime = block.timestamp;

        rewards[account] = earned(account);
        userRewardPerTokenPaid[account] = rewardPerTokenStored;
        _;
    }

    function stake(uint amount) external updateReward(msg.sender) {
        _totalSupply += amount;
        _balances[msg.sender] += amount;
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
    }

    function withdraw(uint amount) external updateReward(msg.sender) {
        _totalSupply -= amount;
        _balances[msg.sender] -= amount;
        stakingToken.safeTransfer(msg.sender, amount);
    }

    function getReward() external updateReward(msg.sender) {
        uint reward = rewards[msg.sender];
        rewards[msg.sender] = 0;
        rewardToken.safeTransfer(msg.sender, reward);
    }
}
```

---

## 📝 实战练习

### 练习1: 简化版Uniswap
实现一个双代币流动性池:
- 添加/移除流动性
- 代币交换
- 计算价格和滑点

### 练习2: 抵押借贷平台
创建一个借贷协议:
- ETH作为抵押品
- 借入稳定币
- 利息计算
- 清算机制

### 练习3: 收益农场
实现一个yield farming合约:
- 质押LP代币
- 按区块发放奖励
- 多矿池支持

---

## 🔗 参考资源

- [Uniswap V2白皮书](https://uniswap.org/whitepaper.pdf)
- [Aave文档](https://docs.aave.com/)
- [Compound文档](https://docs.compound.finance/)
- [DeFi Developer Roadmap](https://github.com/OffcierCia/DeFi-Developer-Road-Map)

---

**上一步**: [📄 02-ERC标准](./02-erc-standards.md)
**下一步**: [📄 04-安全审计](./04-security-audit.md)
