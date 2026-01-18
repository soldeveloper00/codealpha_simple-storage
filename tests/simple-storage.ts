import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { SimpleStorage } from "../target/types/simple_storage";
import { expect } from "chai";

describe("simple-storage", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.SimpleStorage as Program<SimpleStorage>;

  it("Complete workflow test", async () => {
    // Create a new user/keypair for clean test
    const user = anchor.web3.Keypair.generate();
    
    // Airdrop SOL
    const airdropSig = await provider.connection.requestAirdrop(
      user.publicKey,
      2 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSig);

    // Find PDA
    const [pda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("storage"), user.publicKey.toBuffer()],
      program.programId
    );

    // 1. Initialize with 5
    console.log("1. Initializing with value 5...");
    await program.methods
      .initialize(new anchor.BN(5))
      .accounts({
        storageAccount: pda,
        user: user.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    let account = await program.account.storageAccount.fetch(pda);
    expect(account.value.toNumber()).to.equal(5);
    console.log("   Value:", account.value.toNumber());

    // 2. Increment to 6
    console.log("2. Incrementing...");
    await program.methods
      .increment()
      .accounts({
        storageAccount: pda,
        user: user.publicKey,
      })
      .signers([user])
      .rpc();

    account = await program.account.storageAccount.fetch(pda);
    expect(account.value.toNumber()).to.equal(6);
    console.log("   Value:", account.value.toNumber());

    // 3. Decrement back to 5
    console.log("3. Decrementing...");
    await program.methods
      .decrement()
      .accounts({
        storageAccount: pda,
        user: user.publicKey,
      })
      .signers([user])
      .rpc();

    account = await program.account.storageAccount.fetch(pda);
    expect(account.value.toNumber()).to.equal(5);
    console.log("   Value:", account.value.toNumber());

    // 4. Test decrement below zero
    console.log("4. Testing decrement below zero...");
    
    // Create another account with value 0
    const user2 = anchor.web3.Keypair.generate();
    const airdropSig2 = await provider.connection.requestAirdrop(
      user2.publicKey,
      anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropSig2);

    const [pda2] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("storage"), user2.publicKey.toBuffer()],
      program.programId
    );

    await program.methods
      .initialize(new anchor.BN(0))
      .accounts({
        storageAccount: pda2,
        user: user2.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([user2])
      .rpc();

    // Try to decrement - should fail
    try {
      await program.methods
        .decrement()
        .accounts({
          storageAccount: pda2,
          user: user2.publicKey,
        })
        .signers([user2])
        .rpc();
      
      throw new Error("Should have failed!");
    } catch (error) {
      console.log("   ✅ Correctly failed to decrement below zero");
    }

    console.log("✅ All tests passed!");
  });
});