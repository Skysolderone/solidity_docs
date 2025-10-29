const hre = require("hardhat");

async function main() {
  console.log("========================================");
  console.log("开始部署合约...");
  console.log("========================================");

  // 获取部署账户
  const [deployer] = await ethers.getSigners();
  console.log("部署账户:", deployer.address);
  console.log("账户余额:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");
  console.log();

  // 部署MyToken合约
  console.log("正在部署 MyToken...");
  const MyToken = await hre.ethers.getContractFactory("MyToken");
  const myToken = await MyToken.deploy(
    "My Token",           // 代币名称
    "MTK",                // 代币符号
    ethers.parseEther("1000000"),  // 初始供应量: 1,000,000
    ethers.parseEther("10000000")  // 最大供应量: 10,000,000
  );

  await myToken.waitForDeployment();
  const tokenAddress = await myToken.getAddress();

  console.log("✅ MyToken 部署成功!");
  console.log("合约地址:", tokenAddress);
  console.log("代币名称:", await myToken.name());
  console.log("代币符号:", await myToken.symbol());
  console.log("初始供应量:", ethers.formatEther(await myToken.totalSupply()));
  console.log("最大供应量:", ethers.formatEther(await myToken.maxSupply()));
  console.log();

  // 等待区块确认(用于后续验证)
  console.log("等待区块确认...");
  await myToken.deploymentTransaction().wait(5);
  console.log("✅ 已确认 5 个区块");
  console.log();

  console.log("========================================");
  console.log("部署完成!");
  console.log("========================================");
  console.log();
  console.log("下一步操作:");
  console.log("1. 在BSCScan上验证合约:");
  console.log(`   npx hardhat verify --network ${hre.network.name} ${tokenAddress} "My Token" "MTK" "1000000000000000000000000" "10000000000000000000000000"`);
  console.log();
  console.log("2. 测试合约功能:");
  console.log("   npx hardhat run scripts/interact.js --network", hre.network.name);
  console.log();
  console.log("3. 与合约交互:");
  console.log("   - 查看余额:", `npx hardhat console --network ${hre.network.name}`);
  console.log("   - 然后执行: const token = await ethers.getContractAt('MyToken', '${tokenAddress}')");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
