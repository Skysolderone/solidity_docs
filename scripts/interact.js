const hre = require("hardhat");

async function main() {
  // 替换为你部署的合约地址
  const TOKEN_ADDRESS = "YOUR_TOKEN_ADDRESS_HERE";

  console.log("========================================");
  console.log("与合约交互示例");
  console.log("========================================");
  console.log();

  // 获取签名者
  const [owner, addr1, addr2] = await ethers.getSigners();
  console.log("Owner地址:", owner.address);
  console.log("测试地址1:", addr1.address);
  console.log("测试地址2:", addr2.address);
  console.log();

  // 连接到已部署的合约
  const MyToken = await hre.ethers.getContractFactory("MyToken");
  const token = MyToken.attach(TOKEN_ADDRESS);

  console.log("连接到合约:", await token.getAddress());
  console.log();

  // 1. 查询基本信息
  console.log("📊 合约基本信息:");
  console.log("代币名称:", await token.name());
  console.log("代币符号:", await token.symbol());
  console.log("小数位数:", await token.decimals());
  console.log("总供应量:", ethers.formatEther(await token.totalSupply()));
  console.log("最大供应量:", ethers.formatEther(await token.maxSupply()));
  console.log();

  // 2. 查询余额
  console.log("💰 账户余额:");
  const ownerBalance = await token.balanceOf(owner.address);
  console.log("Owner余额:", ethers.formatEther(ownerBalance));
  console.log();

  // 3. 转账示例
  console.log("📤 执行转账:");
  const transferAmount = ethers.parseEther("100");
  console.log(`转账 100 代币到 ${addr1.address}`);

  const tx1 = await token.transfer(addr1.address, transferAmount);
  await tx1.wait();
  console.log("✅ 转账成功! 交易哈希:", tx1.hash);

  // 查询新余额
  const addr1Balance = await token.balanceOf(addr1.address);
  console.log("接收者新余额:", ethers.formatEther(addr1Balance));
  console.log();

  // 4. 授权示例
  console.log("🔐 执行授权:");
  const approveAmount = ethers.parseEther("50");
  console.log(`授权 ${addr2.address} 可以花费 50 代币`);

  const tx2 = await token.approve(addr2.address, approveAmount);
  await tx2.wait();
  console.log("✅ 授权成功! 交易哈希:", tx2.hash);

  // 查询授权额度
  const allowance = await token.allowance(owner.address, addr2.address);
  console.log("授权额度:", ethers.formatEther(allowance));
  console.log();

  // 5. 铸造新代币(仅owner)
  console.log("🏭 铸造新代币:");
  const mintAmount = ethers.parseEther("1000");
  console.log(`铸造 1000 代币到 ${addr1.address}`);

  try {
    const tx3 = await token.mint(addr1.address, mintAmount);
    await tx3.wait();
    console.log("✅ 铸造成功! 交易哈希:", tx3.hash);

    const newTotalSupply = await token.totalSupply();
    console.log("新的总供应量:", ethers.formatEther(newTotalSupply));
  } catch (error) {
    console.log("❌ 铸造失败:", error.message);
  }
  console.log();

  // 6. 销毁代币
  console.log("🔥 销毁代币:");
  const burnAmount = ethers.parseEther("50");
  console.log(`销毁 50 代币`);

  try {
    const tx4 = await token.connect(addr1).burn(burnAmount);
    await tx4.wait();
    console.log("✅ 销毁成功! 交易哈希:", tx4.hash);

    const newBalance = await token.balanceOf(addr1.address);
    console.log("销毁后余额:", ethers.formatEther(newBalance));
  } catch (error) {
    console.log("❌ 销毁失败:", error.message);
  }
  console.log();

  // 7. 监听事件
  console.log("📡 最近的Transfer事件:");
  const filter = token.filters.Transfer();
  const events = await token.queryFilter(filter, -10);  // 最近10个区块

  events.slice(0, 5).forEach((event, index) => {
    console.log(`事件 ${index + 1}:`);
    console.log("  从:", event.args.from);
    console.log("  到:", event.args.to);
    console.log("  数量:", ethers.formatEther(event.args.value));
  });

  console.log();
  console.log("========================================");
  console.log("交互完成!");
  console.log("========================================");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
