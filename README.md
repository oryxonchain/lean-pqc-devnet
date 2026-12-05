# lean-pqc-devnet

> **Status: In Development** -- Devnet testing for [lean-pqc](https://github.com/oryxonchain/lean-pqc)

Off-chain post-quantum signature generation and on-chain commitment scripts for Solana devnet. Uses the `@oryxonchain/lean-pqc` JS library for key generation, signing, and local verification.

## What this does

1. Generate a Lamport or WOTS+ keypair (off-chain)
2. Sign a message with the PQ private key (off-chain)
3. Verify the signature locally (off-chain)
4. Commit signature and public key hashes to Solana devnet via memo transaction
5. Read back from chain and confirm the commitment matches

## What this doesn't do

This does **not** perform on-chain PQ signature verification. The chain stores a memo string containing hashes. The actual cryptographic verification happens off-chain in the JS library.

Full on-chain verification (where a Solana program checks Keccak-256 hash chains against signature elements) requires a deployed program like [PqcVault](https://github.com/oryxonchain/lean-pqc/blob/main/PqcExamples/PqcVault.lean). PqcVault is currently a verified Lean model that builds against the lean-svm API but cannot compile to sBPF until lean-svm adds `sol_keccak256` ([issue #17](https://github.com/aeyakovenko/lean-svm/issues/17)).

## Setup

```
npm install
```

## Run

```
npx tsx src/test-lamport.ts
npx tsx src/test-winternitz.ts
```

## Devnet wallet

Address: `6gM6p5KNwyyeeskQEroZSZ72pgFdqrxrKAczLFZx4kaS`

## License

Apache-2.0
