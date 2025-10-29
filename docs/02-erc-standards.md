# 🎨 ERC标准与代币开发

> 掌握以太坊改进提案(ERC)标准,开发标准化代币

## 目录
1. [ERC标准简介](#1-erc标准简介)
2. [ERC20 - 同质化代币](#2-erc20---同质化代币)
3. [ERC721 - 非同质化代币(NFT)](#3-erc721---非同质化代币nft)
4. [ERC1155 - 多代币标准](#4-erc1155---多代币标准)
5. [OpenZeppelin合约库](#5-openzeppelin合约库)
6. [常用设计模式](#6-常用设计模式)

---

## 1. ERC标准简介

### 什么是ERC?
ERC (Ethereum Request for Comments) 是以太坊改进提案标准,定义了智能合约的接口规范,确保不同合约之间的互操作性。

### 主要ERC标准
| 标准 | 用途 | 示例 |
|------|------|------|
| ERC20 | 同质化代币 | USDT, LINK, UNI |
| ERC721 | 非同质化代币(NFT) | CryptoPunks, BAYC |
| ERC1155 | 多代币标准 | 游戏道具, 混合资产 |
| ERC777 | 高级代币标准 | 带hook的代币 |
| ERC4626 | 代币化金库 | Yearn Vaults |

---

## 2. ERC20 - 同质化代币

### 2.1 ERC20标准接口
```solidity
interface IERC20 {
    // 返回代币总供应量
    function totalSupply() external view returns (uint256);

    // 返回账户余额
    function balanceOf(address account) external view returns (uint256);

    // 转账
    function transfer(address to, uint256 amount) external returns (bool);

    // 返回授权额度
    function allowance(address owner, address spender) external view returns (uint256);

    // 授权
    function approve(address spender, uint256 amount) external returns (bool);

    // 从授权额度中转账
    function transferFrom(address from, address to, uint256 amount) external returns (bool);

    // 事件
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
}
```

### 2.2 完整ERC20实现
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ERC20Token {
    string public name;
    string public symbol;
    uint8 public decimals;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor(string memory _name, string memory _symbol, uint8 _decimals, uint256 _totalSupply) {
        name = _name;
        symbol = _symbol;
        decimals = _decimals;
        totalSupply = _totalSupply * 10**decimals;
        balanceOf[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }

    function transfer(address to, uint256 amount) public returns (bool) {
        require(to != address(0), "ERC20: transfer to zero address");
        require(balanceOf[msg.sender] >= amount, "ERC20: insufficient balance");

        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;

        emit Transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) public returns (bool) {
        require(spender != address(0), "ERC20: approve to zero address");

        allowance[msg.sender][spender] = amount;

        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) public returns (bool) {
        require(from != address(0), "ERC20: transfer from zero address");
        require(to != address(0), "ERC20: transfer to zero address");
        require(balanceOf[from] >= amount, "ERC20: insufficient balance");
        require(allowance[from][msg.sender] >= amount, "ERC20: insufficient allowance");

        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        allowance[from][msg.sender] -= amount;

        emit Transfer(from, to, amount);
        return true;
    }
}
```

### 2.3 使用OpenZeppelin的ERC20
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MyToken is ERC20, Ownable {
    constructor(uint256 initialSupply) ERC20("MyToken", "MTK") Ownable(msg.sender) {
        _mint(msg.sender, initialSupply * 10**decimals());
    }

    // 铸造新代币(仅owner)
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }

    // 销毁代币
    function burn(uint256 amount) public {
        _burn(msg.sender, amount);
    }
}
```

### 2.4 ERC20高级功能
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract AdvancedToken is ERC20, ERC20Burnable, ERC20Pausable, Ownable {
    uint256 public maxSupply;

    constructor(uint256 _maxSupply) ERC20("AdvancedToken", "ADV") Ownable(msg.sender) {
        maxSupply = _maxSupply * 10**decimals();
    }

    // 铸造(有上限检查)
    function mint(address to, uint256 amount) public onlyOwner {
        require(totalSupply() + amount <= maxSupply, "Exceeds max supply");
        _mint(to, amount);
    }

    // 暂停/恢复转账
    function pause() public onlyOwner {
        _pause();
    }

    function unpause() public onlyOwner {
        _unpause();
    }

    // 重写:合并Pausable功能
    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Pausable)
    {
        super._update(from, to, value);
    }
}
```

---

## 3. ERC721 - 非同质化代币(NFT)

### 3.1 ERC721标准接口
```solidity
interface IERC721 {
    // 返回拥有的NFT数量
    function balanceOf(address owner) external view returns (uint256);

    // 返回NFT的所有者
    function ownerOf(uint256 tokenId) external view returns (address);

    // 转移NFT
    function transferFrom(address from, address to, uint256 tokenId) external;

    // 安全转移(检查接收者)
    function safeTransferFrom(address from, address to, uint256 tokenId) external;

    // 授权特定NFT
    function approve(address to, uint256 tokenId) external;

    // 授权所有NFT
    function setApprovalForAll(address operator, bool approved) external;

    // 查询授权
    function getApproved(uint256 tokenId) external view returns (address);
    function isApprovedForAll(address owner, address operator) external view returns (bool);

    // 事件
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);
}
```

### 3.2 基础NFT实现
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MyNFT is ERC721, Ownable {
    uint256 private _tokenIdCounter;

    constructor() ERC721("MyNFT", "MNFT") Ownable(msg.sender) {}

    // 铸造NFT
    function mint(address to) public onlyOwner returns (uint256) {
        uint256 tokenId = _tokenIdCounter++;
        _safeMint(to, tokenId);
        return tokenId;
    }

    // 批量铸造
    function batchMint(address to, uint256 quantity) public onlyOwner {
        for (uint256 i = 0; i < quantity; i++) {
            mint(to);
        }
    }
}
```

### 3.3 带元数据的NFT
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract MetadataNFT is ERC721URIStorage, Ownable {
    using Strings for uint256;

    uint256 private _tokenIdCounter;
    string public baseURI;

    constructor(string memory _baseURI) ERC721("MetadataNFT", "META") Ownable(msg.sender) {
        baseURI = _baseURI;
    }

    // 铸造带URI的NFT
    function mint(address to, string memory uri) public onlyOwner returns (uint256) {
        uint256 tokenId = _tokenIdCounter++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        return tokenId;
    }

    // 设置基础URI
    function setBaseURI(string memory _baseURI) public onlyOwner {
        baseURI = _baseURI;
    }

    // 重写baseURI
    function _baseURI() internal view override returns (string memory) {
        return baseURI;
    }

    // 返回完整的tokenURI
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(ownerOf(tokenId) != address(0), "Token does not exist");

        string memory _tokenURI = super.tokenURI(tokenId);
        if (bytes(_tokenURI).length > 0) {
            return _tokenURI;
        }

        return string(abi.encodePacked(baseURI, tokenId.toString(), ".json"));
    }
}
```

### 3.4 可枚举的NFT
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract EnumerableNFT is ERC721Enumerable, Ownable {
    uint256 private _tokenIdCounter;
    uint256 public maxSupply = 10000;

    constructor() ERC721("EnumerableNFT", "ENFT") Ownable(msg.sender) {}

    function mint() public {
        require(_tokenIdCounter < maxSupply, "Max supply reached");
        uint256 tokenId = _tokenIdCounter++;
        _safeMint(msg.sender, tokenId);
    }

    // 查询用户拥有的所有tokenId
    function tokensOfOwner(address owner) public view returns (uint256[] memory) {
        uint256 balance = balanceOf(owner);
        uint256[] memory tokens = new uint256[](balance);

        for (uint256 i = 0; i < balance; i++) {
            tokens[i] = tokenOfOwnerByIndex(owner, i);
        }

        return tokens;
    }
}
```

---

## 4. ERC1155 - 多代币标准

### 4.1 ERC1155特点
- 同时支持同质化和非同质化代币
- 批量转账,节省gas
- 适合游戏道具、多资产管理

### 4.2 ERC1155实现
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract GameItems is ERC1155, Ownable {
    // 代币ID定义
    uint256 public constant GOLD = 0;
    uint256 public constant SILVER = 1;
    uint256 public constant SWORD = 2;
    uint256 public constant SHIELD = 3;

    constructor() ERC1155("https://game.example/api/item/{id}.json") Ownable(msg.sender) {
        // 铸造初始游戏币
        _mint(msg.sender, GOLD, 1000000, "");
        _mint(msg.sender, SILVER, 5000000, "");
    }

    // 铸造
    function mint(address to, uint256 id, uint256 amount) public onlyOwner {
        _mint(to, id, amount, "");
    }

    // 批量铸造
    function mintBatch(
        address to,
        uint256[] memory ids,
        uint256[] memory amounts
    ) public onlyOwner {
        _mintBatch(to, ids, amounts, "");
    }

    // 设置URI
    function setURI(string memory newuri) public onlyOwner {
        _setURI(newuri);
    }
}
```

### 4.3 ERC1155高级用法
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract AdvancedGameItems is ERC1155, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    mapping(uint256 => string) private _tokenURIs;
    mapping(uint256 => uint256) public maxSupply;

    constructor() ERC1155("") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
    }

    // 设置单个代币的URI
    function setTokenURI(uint256 tokenId, string memory tokenURI) public onlyRole(DEFAULT_ADMIN_ROLE) {
        _tokenURIs[tokenId] = tokenURI;
    }

    // 返回代币URI
    function uri(uint256 tokenId) public view override returns (string memory) {
        string memory tokenURI = _tokenURIs[tokenId];
        return bytes(tokenURI).length > 0 ? tokenURI : super.uri(tokenId);
    }

    // 设置最大供应量
    function setMaxSupply(uint256 tokenId, uint256 _maxSupply) public onlyRole(DEFAULT_ADMIN_ROLE) {
        maxSupply[tokenId] = _maxSupply;
    }

    // 铸造(检查上限)
    function mint(address to, uint256 id, uint256 amount) public onlyRole(MINTER_ROLE) {
        if (maxSupply[id] > 0) {
            require(totalSupply(id) + amount <= maxSupply[id], "Exceeds max supply");
        }
        _mint(to, id, amount, "");
    }

    // 跟踪总供应量
    mapping(uint256 => uint256) private _totalSupply;

    function totalSupply(uint256 id) public view returns (uint256) {
        return _totalSupply[id];
    }

    function _update(address from, address to, uint256[] memory ids, uint256[] memory values)
        internal
        override
    {
        super._update(from, to, ids, values);

        for (uint256 i = 0; i < ids.length; i++) {
            if (from == address(0)) {
                _totalSupply[ids[i]] += values[i];
            }
            if (to == address(0)) {
                _totalSupply[ids[i]] -= values[i];
            }
        }
    }

    // 必需的接口支持
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
```

---

## 5. OpenZeppelin合约库

### 5.1 安装OpenZeppelin
```bash
npm install @openzeppelin/contracts
```

### 5.2 常用OpenZeppelin模块

#### Ownable - 所有权管理
```solidity
import "@openzeppelin/contracts/access/Ownable.sol";

contract MyContract is Ownable {
    constructor() Ownable(msg.sender) {}

    function restrictedFunction() public onlyOwner {
        // 只有owner可调用
    }

    function transferOwnership(address newOwner) public override onlyOwner {
        super.transferOwnership(newOwner);
    }
}
```

#### AccessControl - 角色管理
```solidity
import "@openzeppelin/contracts/access/AccessControl.sol";

contract MyContract is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    function mint() public onlyRole(MINTER_ROLE) {
        // 只有MINTER_ROLE可调用
    }

    function grantMinterRole(address account) public onlyRole(ADMIN_ROLE) {
        grantRole(MINTER_ROLE, account);
    }
}
```

#### Pausable - 暂停机制
```solidity
import "@openzeppelin/contracts/utils/Pausable.sol";

contract MyContract is Pausable {
    function normalOperation() public whenNotPaused {
        // 未暂停时可执行
    }

    function emergencyOperation() public whenPaused {
        // 暂停时可执行
    }

    function pause() public {
        _pause();
    }

    function unpause() public {
        _unpause();
    }
}
```

#### ReentrancyGuard - 防重入
```solidity
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract MyContract is ReentrancyGuard {
    mapping(address => uint) public balances;

    function withdraw() public nonReentrant {
        uint balance = balances[msg.sender];
        require(balance > 0, "No balance");

        (bool success, ) = msg.sender.call{value: balance}("");
        require(success, "Transfer failed");

        balances[msg.sender] = 0;  // 防重入
    }
}
```

---

## 6. 常用设计模式

### 6.1 拉取支付模式
```solidity
// ❌ 推送支付(不安全)
function badWithdraw(address payable recipient) public {
    recipient.transfer(1 ether);  // 可能失败导致整个交易回滚
}

// ✅ 拉取支付(安全)
mapping(address => uint) public pendingWithdrawals;

function withdraw() public {
    uint amount = pendingWithdrawals[msg.sender];
    require(amount > 0, "No funds");

    pendingWithdrawals[msg.sender] = 0;  // 先清零

    (bool success, ) = msg.sender.call{value: amount}("");
    require(success, "Transfer failed");
}
```

### 6.2 检查-生效-交互模式
```solidity
function safeFunctio() public {
    // 1. 检查条件
    require(condition, "Condition not met");

    // 2. 更新状态
    balances[msg.sender] = 0;

    // 3. 外部交互(最后执行)
    (bool success, ) = msg.sender.call{value: amount}("");
    require(success);
}
```

### 6.3 工厂模式
```solidity
contract TokenFactory {
    address[] public deployedTokens;

    event TokenCreated(address tokenAddress);

    function createToken(string memory name, string memory symbol) public returns (address) {
        MyToken newToken = new MyToken(name, symbol);
        deployedTokens.push(address(newToken));
        emit TokenCreated(address(newToken));
        return address(newToken);
    }

    function getDeployedTokens() public view returns (address[] memory) {
        return deployedTokens;
    }
}
```

---

## 📝 实战练习

### 练习1: 创建代币发行合约
创建一个ERC20代币,包含:
- 初始供应量1,000,000
- 可铸造(仅owner)
- 可销毁
- 可暂停转账

### 练习2: NFT市场
创建一个简单的NFT市场:
- 用户可以铸造NFT
- 用户可以挂单出售NFT
- 其他用户可以购买

### 练习3: 游戏道具系统
使用ERC1155创建游戏道具:
- 多种道具类型
- 可交易
- 可合成(销毁多个道具创建新道具)

---

## 🔗 参考资源

- [EIP-20规范](https://eips.ethereum.org/EIPS/eip-20)
- [EIP-721规范](https://eips.ethereum.org/EIPS/eip-721)
- [EIP-1155规范](https://eips.ethereum.org/EIPS/eip-1155)
- [OpenZeppelin文档](https://docs.openzeppelin.com/)

---

**上一步**: [📄 01-基础知识](./01-basics.md)
**下一步**: [📄 03-DeFi开发](./03-defi-development.md)
