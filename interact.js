const anchor = require("@coral-xyz/anchor");
const fs = require("fs");
const path = require("path");

async function main() {
  process.env.ANCHOR_PROVIDER_URL = "https://api.devnet.solana.com";
  process.env.ANCHOR_WALLET = path.join(require("os").homedir(), ".config/solana/id.json");

  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const idl = JSON.parse(fs.readFileSync("./target/idl/counter_program.json", "utf8"));
  const programId = new anchor.web3.PublicKey("7Biu9srvQKWnRG6P8D2bUHJ4LF72dC5DRgoEsrqsEa2");
  const program = new anchor.Program(idl, provider);

  const seeds = [Buffer.from("counter")];
  const [counterPda] = anchor.web3.PublicKey.findProgramAddressSync(seeds, programId);

  console.log("Counter PDA:", counterPda.toString());

  let counterAccount;
  try {
    counterAccount = await program.account.counter.fetch(counterPda);
    console.log("Counter ja existe! Count atual:", counterAccount.count.toString());
  } catch (e) {
    console.log("Counter nao existe ainda, inicializando...");
    const txInit = await program.methods
      .initialize()
      .accounts({
        payer: provider.wallet.publicKey,
        counter: counterPda,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    console.log("Initialize TX:", txInit);
    console.log("Link:", "https://explorer.solana.com/tx/" + txInit + "?cluster=devnet");
  }

  const txInc = await program.methods
    .increment()
    .accounts({
      counter: counterPda,
      authority: provider.wallet.publicKey,
    })
    .rpc();
  console.log("Increment TX:", txInc);
  console.log("Link:", "https://explorer.solana.com/tx/" + txInc + "?cluster=devnet");

  counterAccount = await program.account.counter.fetch(counterPda);
  console.log("Count agora:", counterAccount.count.toString());
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
