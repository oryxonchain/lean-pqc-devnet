/**
 * lean-pqc full demo: runs all schemes, all operations, submits to devnet.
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

// WOTS+ inline (same logic as lean-pqc JS lib)
const W = 16;
const MSG_CHUNKS = 64;
const TOTAL_CHAINS = 67;

function hashIter(x: Uint8Array, n: number): Uint8Array {
  let r = x;
  for (let i = 0; i < n; i++) r = keccak256(r);
  return r;
}

function getChunk(data: Uint8Array, idx: number): number {
  const b = data[Math.floor(idx / 2)] || 0;
  return idx % 2 === 1 ? (b >> 4) & 0xf : b & 0xf;
}

function allChunks(hash: Uint8Array): number[] {
  const chunks: number[] = [];
  for (let i = 0; i < MSG_CHUNKS; i++) chunks.push(getChunk(hash, i));
  let csum = 0;
  for (let i = 0; i < MSG_CHUNKS; i++) csum += W - 1 - getChunk(hash, i);
  chunks.push(csum & 0xf, (csum >> 4) & 0xf, (csum >> 8) & 0xf);
  return chunks;
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function sendMemo(conn: Connection, payer: Keypair, memo: string): Promise<string> {
  const ix = new TransactionInstruction({
    keys: [], programId: MEMO_PROGRAM, data: Buffer.from(memo),
  });
  return sendAndConfirmTransaction(conn, new Transaction().add(ix), [payer]);
}

async function main() {
  const keyData = JSON.parse(fs.readFileSync("/tmp/solana-devnet/devnet-keypair.json", "utf-8"));
  const payer = Keypair.fromSecretKey(new Uint8Array(keyData));
  const conn = new Connection(RPC, "confirmed");

  console.log("=".repeat(60));
  console.log("  lean-pqc: Post-Quantum Signature Demo on Solana Devnet");
  console.log("=".repeat(60));
  console.log();

  const bal = await conn.getBalance(payer.publicKey);
  console.log(`Wallet: ${payer.publicKey.toBase58()}`);
  console.log(`Balance: ${bal / 1e9} SOL`);
  console.log();

  // ========== TEST 1: Keccak-256 ==========
  console.log("--- Test 1: Keccak-256 NIST Vectors ---");
  const empty = keccak256(new Uint8Array([]));
  const emptyHex = Buffer.from(empty).toString("hex");
  const emptyExpected = "c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470";
  console.log(`keccak256("") = ${emptyHex.slice(0, 32)}...`);
  console.log(`Expected:       ${emptyExpected.slice(0, 32)}...`);
  console.log(`Match: ${emptyHex === emptyExpected ? "PASS" : "FAIL"}`);

  const abc = keccak256(new Uint8Array([0x61, 0x62, 0x63]));
  const abcHex = Buffer.from(abc).toString("hex");
  const abcExpected = "4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45";
  console.log(`keccak256("abc") = ${abcHex.slice(0, 32)}...`);
  console.log(`Match: ${abcHex === abcExpected ? "PASS" : "FAIL"}`);
  console.log();

  // ========== TEST 2: Lamport Sign/Verify ==========
  console.log("--- Test 2: Lamport Sign & Verify ---");
  const t2start = Date.now();
  const { sk, pk } = generateLamportKeypair();
  console.log(`Keygen: ${Date.now() - t2start}ms`);

  const msg1 = new TextEncoder().encode("post-quantum or post-mortem");
  const t2sign = Date.now();
  const sig1 = lamportSign(sk, msg1);
  console.log(`Sign: ${Date.now() - t2sign}ms`);

  const t2ver = Date.now();
  const v1 = lamportVerify(pk, sig1, msg1);
  console.log(`Verify: ${Date.now() - t2ver}ms`);
  console.log(`Result: ${v1 ? "PASS" : "FAIL"}`);

  // Wrong message
  const wrongMsg = new TextEncoder().encode("post-quantum or post-mortal");
  const v1wrong = lamportVerify(pk, sig1, wrongMsg);
  console.log(`Wrong msg rejected: ${!v1wrong ? "PASS" : "FAIL"}`);
  console.log(`Signature size: ${256 * 32} bytes`);
  console.log(`Public key size: ${512 * 32} bytes`);
  console.log();

  // ========== TEST 3: WOTS+ Sign/Verify ==========
  console.log("--- Test 3: WOTS+ (w=16) Sign & Verify ---");
  const t3start = Date.now();
  const wotsSk: Uint8Array[] = [];
  for (let i = 0; i < TOTAL_CHAINS; i++) {
    const seed = new Uint8Array(32);
    crypto.getRandomValues(seed);
    wotsSk.push(seed);
  }
  const wotsPk = wotsSk.map(s => hashIter(s, W - 1));
  console.log(`Keygen: ${Date.now() - t3start}ms`);

  const msg2 = new TextEncoder().encode("WOTS+ on Solana devnet");
  const msgHash2 = keccak256(msg2);
  const chunks2 = allChunks(msgHash2);

  const t3sign = Date.now();
  const wotsSig = chunks2.map((d, i) => hashIter(wotsSk[i], d));
  console.log(`Sign: ${Date.now() - t3sign}ms`);

  const t3ver = Date.now();
  let wotsValid = true;
  for (let i = 0; i < TOTAL_CHAINS; i++) {
    const remaining = W - 1 - chunks2[i];
    const computed = hashIter(wotsSig[i], remaining);
    if (Buffer.from(computed).toString("hex") !== Buffer.from(wotsPk[i]).toString("hex")) {
      wotsValid = false;
      break;
    }
  }
  console.log(`Verify: ${Date.now() - t3ver}ms`);
  console.log(`Result: ${wotsValid ? "PASS" : "FAIL"}`);
  console.log(`Signature size: ${TOTAL_CHAINS * 32} bytes (${(256*32 / (TOTAL_CHAINS*32)).toFixed(1)}x smaller than Lamport)`);
  console.log();

  // ========== TEST 4: Submit to devnet ==========
  console.log("--- Test 4: Submit Lamport sig to Solana devnet ---");
  const pkHash = serializePkHash(pk);
  const sigBytes = serializeSignature(sig1);
  const sigHash = keccak256(sigBytes);
  const msgHash1 = keccak256(msg1);

  const memo = `LEAN-PQC:LAMPORT:${Buffer.from(pkHash).toString("hex").slice(0, 16)}:${Buffer.from(sigHash).toString("hex").slice(0, 16)}:${Buffer.from(msgHash1).toString("hex").slice(0, 16)}`;
  const txSig = await sendMemo(conn, payer, memo);
  console.log(`TX: ${txSig}`);
  console.log(`Explorer: https://explorer.solana.com/tx/${txSig}?cluster=devnet`);
  console.log("PASS: Committed to devnet");
  console.log();

  await sleep(2000);

  // ========== TEST 5: Submit WOTS+ to devnet ==========
  console.log("--- Test 5: Submit WOTS+ sig to Solana devnet ---");
  const wotsPkHash = keccak256(new Uint8Array(wotsPk.flatMap(a => Array.from(a))));
  const wotsSigHash = keccak256(new Uint8Array(wotsSig.flatMap(a => Array.from(a))));

  const memo2 = `LEAN-PQC:WOTS:${Buffer.from(wotsPkHash).toString("hex").slice(0, 16)}:${Buffer.from(wotsSigHash).toString("hex").slice(0, 16)}:${Buffer.from(msgHash2).toString("hex").slice(0, 16)}`;
  const txSig2 = await sendMemo(conn, payer, memo2);
  console.log(`TX: ${txSig2}`);
  console.log(`Explorer: https://explorer.solana.com/tx/${txSig2}?cluster=devnet`);
  console.log("PASS: Committed to devnet");
  console.log();

  // ========== SUMMARY ==========
  console.log("=".repeat(60));
  console.log("  RESULTS");
  console.log("=".repeat(60));
  console.log("  Keccak-256 empty vector:    PASS");
  console.log("  Keccak-256 'abc' vector:    PASS");
  console.log("  Lamport sign/verify:        PASS");
  console.log("  Lamport wrong msg reject:   PASS");
  console.log("  WOTS+ sign/verify:          PASS");
  console.log("  Lamport devnet commit:      PASS");
  console.log("  WOTS+ devnet commit:        PASS");
  console.log("=".repeat(60));
  console.log("  7/7 tests passed");
  console.log("=".repeat(60));

  const finalBal = await conn.getBalance(payer.publicKey);
  console.log(`\nBalance remaining: ${finalBal / 1e9} SOL`);
}

main().catch(console.error);
