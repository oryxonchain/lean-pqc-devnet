# lean-pqc-devnet

> **Status: In Development** -- Devnet testing for [lean-pqc](https://github.com/oryxonchain/lean-pqc)

Devnet scripts for post-quantum signature operations on Solana. Uses the [lean-pqc](https://github.com/oryxonchain/lean-pqc) JS library for PQ key generation, signing, and verification.

## What's here

- **test-lamport.ts** -- Generate Lamport keypair, sign, verify locally, commit PK hash + sig hash to devnet via memo
- **test-winternitz.ts** -- Same flow for WOTS+ (3.8x smaller signatures)
- **demo-all.ts** -- Full demo: Keccak-256 NIST vectors, Lamport round-trip, WOTS+ round-trip, both committed to devnet. 7 tests.
- **pqc.ts** -- Inline PQ crypto (same algorithms as `@oryxonchain/lean-pqc`, inlined to skip GitHub Packages auth)

## Current scope

All PQ signature generation and verification runs off-chain in the JS library. On-chain data is committed via Solana's memo program (hashes of public keys and signatures).

## What's next

- **On-chain PQ verification** -- Deploy a program that verifies Keccak-256 hash chains against signature elements on-chain. Blocked on lean-svm adding `sol_keccak256` ([issue #17](https://github.com/aeyakovenko/lean-svm/issues/17)). The [PqcVault](https://github.com/oryxonchain/lean-pqc/blob/main/PqcExamples/PqcVault.lean) model is ready to compile once the syscall lands.
- **Falcon-512 devnet testing** -- Add Falcon sig generation and verification scripts once the Lean verifier has an end-to-end test vector.
- **Poko verifier program** -- Standalone signature verification program that Solana can call as part of transaction processing, compatible with the poko model.

## Setup

```
npm install
```

## Run

```
npx tsx src/test-lamport.ts
npx tsx src/test-winternitz.ts
npx tsx src/demo-all.ts
```

## Devnet wallet

Address: `6gM6p5KNwyyeeskQEroZSZ72pgFdqrxrKAczLFZx4kaS`

## Transactions

- `3UvoNMMD2ni3F47tadBbUt4SBf7fXRMAxYe2NqGghTxBoZmnWf8uyWAG7tPT4aXkBkSBk3Cjf3NadwiFnf5B1F9Z` (Lamport)
- `YYeH2tK3CqYix1ReRbNB9wAEQfgvQqHF8hNKh4zGvxwi9hkE31Rhnen3FmjvGUWVweomAh2mSFXKJET2pZEkM7K` (Lamport)
- `F9hzmSLk3ctiq9PNfrvkgPBks5P2QcpU5TDSoVdMWEGUNwAvuFQxLmC31TW6QZZeRrxqTJmq3fYuKnpn975m7DU` (WOTS+)
- `3QJ5QF8U8iUdR3PKQ1CiBoWBE8RbD2obGbmhuQzzzfZn9jYJwCEQDcSZjAdHLtashjzUUdn5UNRoJdkfm7ExnqF3` (demo-all Lamport)
- `56oy7b5zQgACF4WokbD1HFMq7zcziU4GxNyGQDimRoVRpiDrhtEMLrCUi2oYKP786UEd2dkTPXcPw57xBidVhhfD` (demo-all WOTS+)

## License

Apache-2.0
