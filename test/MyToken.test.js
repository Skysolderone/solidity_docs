const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MyToken合约测试", function () {
  let myToken;
  let owner;
  let addr1;
  let addr2;

  const TOKEN_NAME = "My Token";
  const TOKEN_SYMBOL = "MTK";
  const INITIAL_SUPPLY = ethers.parseEther("1000000");
  const MAX_SUPPLY = ethers.parseEther("10000000");

  beforeEach(async function () {
    // 获取测试账户
    [owner, addr1, addr2] = await ethers.getSigners();

    // 部署合约
    const MyToken = await ethers.getContractFactory("MyToken");
    myToken = await MyToken.deploy(TOKEN_NAME, TOKEN_SYMBOL, INITIAL_SUPPLY, MAX_SUPPLY);
    await myToken.waitForDeployment();
  });

  describe("部署", function () {
    it("应该正确设置代币名称和符号", async function () {
      expect(await myToken.name()).to.equal(TOKEN_NAME);
      expect(await myToken.symbol()).to.equal(TOKEN_SYMBOL);
    });

    it("应该将初始供应量分配给owner", async function () {
      const ownerBalance = await myToken.balanceOf(owner.address);
      expect(ownerBalance).to.equal(INITIAL_SUPPLY);
    });

    it("应该正确设置最大供应量", async function () {
      expect(await myToken.maxSupply()).to.equal(MAX_SUPPLY);
    });

    it("应该设置正确的所有者", async function () {
      expect(await myToken.owner()).to.equal(owner.address);
    });
  });

  describe("转账", function () {
    it("应该成功转账代币", async function () {
      const amount = ethers.parseEther("100");

      await myToken.transfer(addr1.address, amount);

      expect(await myToken.balanceOf(addr1.address)).to.equal(amount);
      expect(await myToken.balanceOf(owner.address)).to.equal(INITIAL_SUPPLY - amount);
    });

    it("应该在转账时触发Transfer事件", async function () {
      const amount = ethers.parseEther("100");

      await expect(myToken.transfer(addr1.address, amount))
        .to.emit(myToken, "Transfer")
        .withArgs(owner.address, addr1.address, amount);
    });

    it("余额不足时应该失败", async function () {
      const amount = ethers.parseEther("1000000000");  // 超过余额

      await expect(
        myToken.connect(addr1).transfer(addr2.address, amount)
      ).to.be.reverted;
    });

    it("不能转账到零地址", async function () {
      const amount = ethers.parseEther("100");

      await expect(
        myToken.transfer(ethers.ZeroAddress, amount)
      ).to.be.revertedWithCustomError(myToken, "ERC20InvalidReceiver");
    });
  });

  describe("授权", function () {
    it("应该成功授权", async function () {
      const amount = ethers.parseEther("100");

      await myToken.approve(addr1.address, amount);

      expect(await myToken.allowance(owner.address, addr1.address)).to.equal(amount);
    });

    it("应该在授权时触发Approval事件", async function () {
      const amount = ethers.parseEther("100");

      await expect(myToken.approve(addr1.address, amount))
        .to.emit(myToken, "Approval")
        .withArgs(owner.address, addr1.address, amount);
    });

    it("应该成功执行授权转账", async function () {
      const amount = ethers.parseEther("100");

      await myToken.approve(addr1.address, amount);
      await myToken.connect(addr1).transferFrom(owner.address, addr2.address, amount);

      expect(await myToken.balanceOf(addr2.address)).to.equal(amount);
      expect(await myToken.allowance(owner.address, addr1.address)).to.equal(0);
    });

    it("授权额度不足时应该失败", async function () {
      const amount = ethers.parseEther("100");
      const transferAmount = ethers.parseEther("200");

      await myToken.approve(addr1.address, amount);

      await expect(
        myToken.connect(addr1).transferFrom(owner.address, addr2.address, transferAmount)
      ).to.be.reverted;
    });
  });

  describe("铸造", function () {
    it("Owner应该能够铸造新代币", async function () {
      const amount = ethers.parseEther("1000");

      await myToken.mint(addr1.address, amount);

      expect(await myToken.balanceOf(addr1.address)).to.equal(amount);
      expect(await myToken.totalSupply()).to.equal(INITIAL_SUPPLY + amount);
    });

    it("非Owner不能铸造", async function () {
      const amount = ethers.parseEther("1000");

      await expect(
        myToken.connect(addr1).mint(addr2.address, amount)
      ).to.be.revertedWithCustomError(myToken, "OwnableUnauthorizedAccount");
    });

    it("超过最大供应量时应该失败", async function () {
      const amount = MAX_SUPPLY;  // 超过最大供应量

      await expect(
        myToken.mint(addr1.address, amount)
      ).to.be.revertedWith("Exceeds max supply");
    });
  });

  describe("销毁", function () {
    it("应该成功销毁自己的代币", async function () {
      const amount = ethers.parseEther("100");

      await myToken.transfer(addr1.address, amount);
      await myToken.connect(addr1).burn(amount);

      expect(await myToken.balanceOf(addr1.address)).to.equal(0);
      expect(await myToken.totalSupply()).to.equal(INITIAL_SUPPLY - amount);
    });

    it("余额不足时销毁应该失败", async function () {
      const amount = ethers.parseEther("100");

      await expect(
        myToken.connect(addr1).burn(amount)
      ).to.be.reverted;
    });
  });

  describe("查询功能", function () {
    it("应该正确查询余额", async function () {
      const amount = ethers.parseEther("100");
      await myToken.transfer(addr1.address, amount);

      expect(await myToken.getBalance(addr1.address)).to.equal(amount);
    });
  });

  describe("边界条件测试", function () {
    it("转账0个代币应该成功", async function () {
      await expect(myToken.transfer(addr1.address, 0)).to.not.be.reverted;
    });

    it("授权0额度应该成功", async function () {
      await expect(myToken.approve(addr1.address, 0)).to.not.be.reverted;
    });

    it("铸造0个代币应该成功", async function () {
      await expect(myToken.mint(addr1.address, 0)).to.not.be.reverted;
    });
  });
});
