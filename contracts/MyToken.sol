
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MyToken
 * @dev 一个简单的ERC20代币合约,包含铸造和销毁功能
 */
contract MyToken is ERC20, Ownable {
    // 代币总供应量上限
    uint256 public maxSupply;

    /**
     * @dev 构造函数
     * @param name 代币名称
     * @param symbol 代币符号
     * @param initialSupply 初始供应量
     * @param _maxSupply 最大供应量
     */
    constructor(
        string memory name,
        string memory symbol,
        uint256 initialSupply,
        uint256 _maxSupply
    ) ERC20(name, symbol) Ownable(msg.sender) {
        require(_maxSupply >= initialSupply, "Max supply must be greater than or equal to initial supply");
        maxSupply = _maxSupply;
        _mint(msg.sender, initialSupply);
    }

    /**
     * @dev 铸造新代币(只有所有者可以调用)
     * @param to 接收地址
     * @param amount 铸造数量
     */
    function mint(address to, uint256 amount) public onlyOwner {
        require(totalSupply() + amount <= maxSupply, "Exceeds max supply");
        _mint(to, amount);
    }

    /**
     * @dev 销毁代币
     * @param amount 销毁数量
     */
    function burn(uint256 amount) public {
        _burn(msg.sender, amount);
    }

    /**
     * @dev 查询代币余额
     * @param account 查询地址
     * @return 余额
     */
    function getBalance(address account) public view returns (uint256) {
        return balanceOf(account);
    }
}
