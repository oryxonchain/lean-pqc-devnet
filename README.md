# lean-pqc-devnet

> **Status: In Development** -- Devnet testing for [lean-pqc](https://github.com/oryxonchain/lean-pqc)

Devnet testing scripts for post-quantum signature verification on Solana. Uses the `@oryxonchain/lean-pqc` JS library for off-chain key generation and signing.

## What this does

1. Generate a Lamport keypair (off-chain)
2. Sign a message with the Lamport private key
3. Store the signature + public key hash on-chain via a memo transaction
4. Verify the signature off-chain against the on-chain data

This proves the full flow works end-to-end on Solana devnet: generate PQ keys, sign, submit to chain, verify.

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
