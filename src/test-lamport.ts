/**
 * Devnet end-to-end test: Lamport PQ signature on Solana
 * 
 * 1. Generate Lamport keypair
 * 2. Sign a message
 * 3. Verify locally
 * 4. Submit PK hash + signature hash to devnet via memo
 * 5. Read back from chain and verify
 */
import {
  Connection,
  Keypair,
  Transaction,
  TransactionInstruction,
  PublicKey,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  generateLamportKeypair,
  lamportSign,
  lamportVerify,
  serializePkHash,
  serializeSignature,
  keccak256,
} from "./pqc";
import * as fs from "fs";

const MEMO_PROGRAM = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const RPC = "https://api.devnet.solana.com";

async function main() {
  // Load devnet wallet
  const keyData = JSON.parse(fs.readFileSync("/tmp/solana-devnet/devnet-keypair.json", "utf-8"));
  const payer = Keypair.fromSecretKey(new Uint8Array(keyData));
  console.log("Payer:", payer.publicKey.toBase58());

  const conn = new Connection(RPC, "confirmed");
  const bal = await conn.getBalance(payer.publicKey);
  console.log("Balance:", bal / 1e9, "SOL");

  // 1. Generate Lamport keypair
  console.log("\n--- Generating Lamport keypair ---");
  const { sk, pk } = generateLamportKeypair();
  const pkHash = serializePkHash(pk);
  console.log("PK hash:", Buffer.from(pkHash).toString("hex").slice(0, 32) + "...");

  // 2. Sign a message
  const message = new TextEncoder().encode("lean-pqc devnet test");
  console.log("Message:", new TextDecoder().decode(message));
  const sig = lamportSign(sk, message);
  console.log("Signature: 256 elements, 8192 bytes");

  // 3. Verify locally
  const valid = lamportVerify(pk, sig, message);
  console.log("Local verification:", valid ? "PASS" : "FAIL");
  if (!valid) {
    console.error("Local verification failed, aborting");
    process.exit(1);
  }

  // 4. Submit to devnet: memo with PK hash + signature hash
  console.log("\n--- Submitting to devnet ---");
  const sigBytes = serializeSignature(sig);
  const sigHash = keccak256(sigBytes);

  // Memo format: "LEAN-PQC:LAMPORT:<pk_hash_hex>:<sig_hash_hex>:<msg_hash_hex>"
  const msgHash = keccak256(message);
  const memoData = `LEAN-PQC:LAMPORT:${Buffer.from(pkHash).toString("hex")}:${Buffer.from(sigHash).toString("hex")}:${Buffer.from(msgHash).toString("hex")}`;

  const memoIx = new TransactionInstruction({
    keys: [],
    programId: MEMO_PROGRAM,
    data: Buffer.from(memoData),
  });

  const tx = new Transaction().add(memoIx);
  const txSig = await sendAndConfirmTransaction(conn, tx, [payer]);
  console.log("TX:", txSig);
  console.log("Explorer: https://explorer.solana.com/tx/" + txSig + "?cluster=devnet");

  // 5. Read back and verify
  console.log("\n--- Verifying on-chain data ---");
  const txInfo = await conn.getTransaction(txSig, { commitment: "confirmed" });
  if (txInfo?.meta?.logMessages) {
    const memoLog = txInfo.meta.logMessages.find(l => l.includes("LEAN-PQC"));
    if (memoLog) {
      console.log("On-chain memo found:", memoLog.slice(0, 80) + "...");
      console.log("PASS: PQ signature data committed to Solana devnet");
    }
  }

  console.log("\n--- Summary ---");
  console.log("Scheme: Lamport one-time signature");
  console.log("Hash: Keccak-256");
  console.log("Security: 256-bit classical, 128-bit quantum");
  console.log("Signature size: 8,192 bytes");
  console.log("Status: Verified locally + committed to devnet");
}

main().catch(console.error);
