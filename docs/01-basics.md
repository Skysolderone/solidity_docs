# 📘 Solidity基础知识

> 掌握Solidity核心语法和基本概念

## 目录
1. [Solidity简介](#1-solidity简介)
2. [数据类型](#2-数据类型)
3. [函数](#3-函数)
4. [存储模型](#4-存储模型)
5. [继承和接口](#5-继承和接口)
6. [事件和日志](#6-事件和日志)
7. [Gas优化基础](#7-gas优化基础)

---

## 1. Solidity简介

### 什么是Solidity?
Solidity是一种面向智能合约的高级编程语言,运行在以太坊虚拟机(EVM)上。它是静态类型语言,支持继承、库和复杂的用户定义类型。

### 合约基本结构
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MyFirstContract {
    // 状态变量
    uint256 public myNumber;
    address public owner;

    // 构造函数
    constructor() {
        owner = msg.sender;
        myNumber = 0;
    }

    // 函数
    function setNumber(uint256 _number) public {
        myNumber = _number;
    }

    // 查询函数
    function getNumber() public view returns (uint256) {
        return myNumber;
    }
}
```

### 编译指令
- `SPDX-License-Identifier`: 指定开源许可证
- `pragma solidity`: 指定编译器版本
- `^0.8.20`: 表示兼容0.8.20及以上版本,但不包括0.9.0

---

## 2. 数据类型

### 2.1 值类型

#### 布尔类型 (bool)
```solidity
bool public isActive = true;
bool public isCompleted = false;

// 逻辑运算
bool result = isActive && !isCompleted;  // true
```

#### 整数类型
```solidity
// 无符号整数 (0到正数)
uint8 public smallNumber;   // 0 到 255
uint256 public bigNumber;   // 0 到 2^256-1
uint public number;         // 等同于 uint256

// 有符号整数 (负数到正数)
int8 public temperature;    // -128 到 127
int256 public balance;      // -2^255 到 2^255-1

// 常见操作
function mathOperations() public pure returns (uint) {
    uint a = 10;
    uint b = 3;

    uint sum = a + b;        // 13
    uint diff = a - b;       // 7
    uint product = a * b;    // 30
    uint quotient = a / b;   // 3 (整数除法)
    uint remainder = a % b;  // 1

    return sum;
}
```

#### 地址类型 (address)
```solidity
address public userAddress;
address payable public recipientAddress;

function addressExamples() public {
    // 获取合约余额
    uint balance = address(this).balance;

    // 转账 (只能用payable地址)
    recipientAddress.transfer(1 ether);

    // 发送 (返回bool)
    bool success = recipientAddress.send(1 ether);

    // call (低级调用,推荐)
    (bool sent, ) = recipientAddress.call{value: 1 ether}("");
    require(sent, "Transfer failed");
}
```

#### 字节类型
```solidity
bytes1 public singleByte;      // 1字节
bytes32 public hash;           // 32字节,常用于存储哈希
bytes public dynamicBytes;     // 动态字节数组

function bytesExample() public pure returns (bytes32) {
    bytes32 data = keccak256(abi.encodePacked("Hello"));
    return data;
}
```

### 2.2 引用类型

#### 数组 (Arrays)
```solidity
// 固定长度数组
uint[5] public fixedArray;

// 动态数组
uint[] public dynamicArray;
address[] public users;

function arrayOperations() public {
    // 添加元素
    dynamicArray.push(100);
    dynamicArray.push(200);

    // 访问元素
    uint first = dynamicArray[0];  // 100

    // 获取长度
    uint length = dynamicArray.length;  // 2

    // 删除最后一个元素
    dynamicArray.pop();

    // 删除指定位置元素(不改变长度,设为默认值)
    delete dynamicArray[0];
}

// 数组作为参数
function sum(uint[] memory numbers) public pure returns (uint) {
    uint total = 0;
    for (uint i = 0; i < numbers.length; i++) {
        total += numbers[i];
    }
    return total;
}
```

#### 映射 (Mapping)
```solidity
// 映射:键 => 值
mapping(address => uint) public balances;
mapping(address => bool) public isWhitelisted;
mapping(uint => string) public idToName;

// 嵌套映射
mapping(address => mapping(address => uint)) public allowances;

function mappingOperations() public {
    // 设置值
    balances[msg.sender] = 100;

    // 读取值(不存在返回默认值0)
    uint balance = balances[msg.sender];

    // 删除(恢复为默认值)
    delete balances[msg.sender];

    // 嵌套映射
    allowances[msg.sender][address(0x123)] = 50;
}
```

#### 结构体 (Struct)
```solidity
struct User {
    string name;
    uint age;
    address wallet;
    bool isActive;
}

// 存储用户
mapping(address => User) public users;
User[] public userList;

function structOperations() public {
    // 创建结构体 - 方式1
    User memory newUser = User({
        name: "Alice",
        age: 25,
        wallet: msg.sender,
        isActive: true
    });

    // 创建结构体 - 方式2
    User memory newUser2 = User("Bob", 30, msg.sender, true);

    // 存储到状态变量
    users[msg.sender] = newUser;
    userList.push(newUser);

    // 访问成员
    string memory userName = users[msg.sender].name;

    // 修改成员
    users[msg.sender].age = 26;
}
```

#### 枚举 (Enum)
```solidity
enum Status {
    Pending,     // 0
    Active,      // 1
    Completed,   // 2
    Cancelled    // 3
}

Status public currentStatus;

function enumOperations() public {
    // 设置值
    currentStatus = Status.Active;

    // 比较
    if (currentStatus == Status.Active) {
        // 执行逻辑
    }

    // 获取整数值
    uint statusValue = uint(currentStatus);  // 1
}
```

---

## 3. 函数

### 3.1 函数定义
```solidity
// 基本语法
function functionName(参数类型 参数名) 可见性 状态可变性 修饰符 returns (返回类型) {
    // 函数体
}
```

### 3.2 可见性修饰符
```solidity
contract VisibilityExample {
    uint private privateVar;      // 仅本合约可访问
    uint internal internalVar;    // 本合约和子合约可访问
    uint public publicVar;        // 任何人可访问(自动生成getter)
    uint external externalVar;    // 不常用

    // public: 内部外部都可调用
    function publicFunc() public returns (uint) {
        return 1;
    }

    // external: 只能外部调用(gas更省)
    function externalFunc() external returns (uint) {
        return 2;
    }

    // internal: 只能内部和子合约调用
    function internalFunc() internal returns (uint) {
        return 3;
    }

    // private: 只能本合约内部调用
    function privateFunc() private returns (uint) {
        return 4;
    }
}
```

### 3.3 状态可变性
```solidity
contract StateMutability {
    uint public count = 0;

    // view: 只读,不修改状态
    function getCount() public view returns (uint) {
        return count;
    }

    // pure: 不读不写状态
    function add(uint a, uint b) public pure returns (uint) {
        return a + b;
    }

    // payable: 可以接收以太币
    function deposit() public payable {
        // msg.value是发送的以太币数量
    }

    // 默认: 可以修改状态
    function increment() public {
        count++;
    }
}
```

### 3.4 函数修饰符 (Modifier)
```solidity
contract ModifierExample {
    address public owner;
    bool public locked;

    constructor() {
        owner = msg.sender;
    }

    // 定义修饰符
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;  // 继续执行函数
    }

    modifier nonReentrant() {
        require(!locked, "Reentrant call");
        locked = true;
        _;
        locked = false;
    }

    // 使用修饰符
    function restrictedFunction() public onlyOwner {
        // 只有owner可以调用
    }

    // 多个修饰符
    function withdraw() public onlyOwner nonReentrant {
        // 既要是owner,又要防重入
    }
}
```

### 3.5 构造函数和接收函数
```solidity
contract SpecialFunctions {
    address public owner;

    // 构造函数:部署时执行一次
    constructor() {
        owner = msg.sender;
    }

    // receive: 接收纯以太币转账
    receive() external payable {
        // 当有人发送ETH到合约时触发
    }

    // fallback: 调用不存在的函数时触发
    fallback() external payable {
        // 备用函数
    }
}
```

---

## 4. 存储模型

### 4.1 Storage vs Memory vs Calldata
```solidity
contract StorageExample {
    // storage: 存储在区块链上,持久化,昂贵
    uint[] public storageArray;

    function storageMemoryCalldata(
        uint[] calldata inputArray  // calldata: 只读,用于外部函数参数
    ) external {
        // storage引用: 修改会影响状态变量
        uint[] storage refArray = storageArray;
        refArray.push(100);  // storageArray也会改变

        // memory: 临时存储,函数结束后销毁
        uint[] memory tempArray = new uint[](5);
        tempArray[0] = 1;  // 只在内存中,不影响区块链

        // calldata: 只读,最省gas
        uint first = inputArray[0];  // 可读
        // inputArray[0] = 1;  // 错误!不可修改
    }

    function stringExample(string memory name) public pure returns (string memory) {
        // string, bytes, array等引用类型需要指定memory
        string memory greeting = string(abi.encodePacked("Hello, ", name));
        return greeting;
    }
}
```

### 4.2 何时使用哪种存储类型?
| 类型 | 使用场景 | Gas成本 |
|------|---------|---------|
| storage | 状态变量,需要持久化 | 非常高 |
| memory | 函数内临时变量,可修改 | 中等 |
| calldata | external函数参数,只读 | 最低 |

---

## 5. 继承和接口

### 5.1 继承
```solidity
// 父合约
contract Animal {
    string public name;

    constructor(string memory _name) {
        name = _name;
    }

    function speak() public virtual returns (string memory) {
        return "Some sound";
    }
}

// 子合约继承父合约
contract Dog is Animal {
    constructor(string memory _name) Animal(_name) {
        // 调用父合约构造函数
    }

    // 重写父合约函数
    function speak() public override returns (string memory) {
        return "Woof!";
    }
}

// 多重继承
contract SmartDog is Animal, Ownable {
    constructor(string memory _name) Animal(_name) Ownable(msg.sender) {}
}
```

### 5.2 抽象合约
```solidity
// 抽象合约:包含未实现的函数
abstract contract AbstractToken {
    function transfer(address to, uint amount) public virtual returns (bool);

    // 可以有已实现的函数
    function decimals() public pure returns (uint8) {
        return 18;
    }
}

contract MyToken is AbstractToken {
    // 必须实现抽象函数
    function transfer(address to, uint amount) public override returns (bool) {
        // 实现转账逻辑
        return true;
    }
}
```

### 5.3 接口
```solidity
// 接口:定义合约规范
interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);

    event Transfer(address indexed from, address indexed to, uint256 value);
}

// 实现接口
contract MyToken is IERC20 {
    mapping(address => uint) private balances;
    uint private _totalSupply;

    function totalSupply() external view override returns (uint256) {
        return _totalSupply;
    }

    function balanceOf(address account) external view override returns (uint256) {
        return balances[account];
    }

    function transfer(address to, uint256 amount) external override returns (bool) {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        balances[to] += amount;
        emit Transfer(msg.sender, to, amount);
        return true;
    }
}
```

---

## 6. 事件和日志

### 6.1 定义和触发事件
```solidity
contract EventExample {
    // 定义事件
    event Transfer(address indexed from, address indexed to, uint256 amount);
    event Deposit(address indexed user, uint256 amount, uint256 timestamp);

    mapping(address => uint) public balances;

    function transfer(address to, uint amount) public {
        require(balances[msg.sender] >= amount, "Insufficient balance");

        balances[msg.sender] -= amount;
        balances[to] += amount;

        // 触发事件
        emit Transfer(msg.sender, to, amount);
    }

    function deposit() public payable {
        balances[msg.sender] += msg.value;

        // 触发带时间戳的事件
        emit Deposit(msg.sender, msg.value, block.timestamp);
    }
}
```

### 6.2 indexed参数
- 最多3个indexed参数
- indexed参数可以被高效检索
- 非indexed参数存储在事件的data部分

```solidity
// 在前端监听事件
// 可以按from或to地址过滤
event Transfer(
    address indexed from,  // 可过滤
    address indexed to,    // 可过滤
    uint256 amount         // 不可过滤
);
```

---

## 7. Gas优化基础

### 7.1 使用正确的数据类型
```solidity
// ❌ 浪费gas
uint8 public smallNumber;  // 打包在一起时才省gas
uint8 public anotherSmall;

// ✅ 单独使用时用uint256
uint256 public number;  // 最节省gas

// ✅ 打包状态变量
contract Packed {
    uint128 public a;  // 16字节
    uint128 public b;  // 16字节 (一起存储在一个slot)
}
```

### 7.2 使用memory vs storage
```solidity
contract GasOptimization {
    uint[] public data;

    // ❌ 每次循环都从storage读取,昂贵
    function sumBad() public view returns (uint) {
        uint total = 0;
        for (uint i = 0; i < data.length; i++) {
            total += data[i];  // 每次都从storage读取
        }
        return total;
    }

    // ✅ 先加载到memory,只读一次storage
    function sumGood() public view returns (uint) {
        uint[] memory temp = data;  // 一次性加载
        uint total = 0;
        for (uint i = 0; i < temp.length; i++) {
            total += temp[i];  // 从memory读取,便宜
        }
        return total;
    }
}
```

### 7.3 其他优化技巧
```solidity
// ✅ 使用calldata而非memory(external函数)
function processData(uint[] calldata data) external {
    // calldata比memory省gas
}

// ✅ 使用++i而非i++
for (uint i = 0; i < 10; ++i) {  // 更省gas
    // ...
}

// ✅ 缓存数组长度
uint length = array.length;
for (uint i = 0; i < length; i++) {
    // 避免每次都读取length
}

// ✅ 短路运算
require(cheapCheck() && expensiveCheck(), "Failed");
// 如果cheapCheck失败,不会执行expensiveCheck

// ✅ 使用自定义错误(Solidity 0.8.4+)
error InsufficientBalance(uint requested, uint available);

function withdraw(uint amount) public {
    if (balance < amount) {
        revert InsufficientBalance(amount, balance);  // 比require省gas
    }
}
```

---

## 📝 练习题

### 初级练习
1. 创建一个简单的计数器合约,包含增加、减少和重置功能
2. 实现一个用户注册合约,存储用户名和年龄
3. 创建一个投票合约,允许用户对提案投票

### 中级练习
1. 实现一个简单的银行合约,支持存款、取款和查询余额
2. 创建一个待办事项列表合约
3. 实现一个简单的拍卖合约

### 示例代码
```solidity
// 练习1:计数器合约
contract Counter {
    uint public count;

    function increment() public {
        count++;
    }

    function decrement() public {
        require(count > 0, "Counter cannot be negative");
        count--;
    }

    function reset() public {
        count = 0;
    }
}
```

---

## 🔗 相关资源

- [Solidity官方文档](https://docs.soliditylang.org/)
- [Solidity by Example](https://solidity-by-example.org/)
- [CryptoZombies](https://cryptozombies.io/)
- [Ethernaut挑战](https://ethernaut.openzeppelin.com/)

---

**下一步**: [📄 02-ERC标准](./02-erc-standards.md)
