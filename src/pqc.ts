/**
 * Inline PQC library (same logic as @oryxonchain/lean-pqc JS lib).
 * Inlined here to avoid GitHub Packages auth complexity for testing.
 */
import { keccak256 as keccak256Hash } from "js-sha3";

export function keccak256(data: Uint8Array): Uint8Array {
  return new Uint8Array(keccak256Hash.arrayBuffer(data));
}

function getBit(hash: Uint8Array, i: number): boolean {
  const byteIdx = Math.floor(i / 8);
  const bitIdx = i % 8;
  return ((hash[byteIdx] >> bitIdx) & 1) === 1;
}

function randomBytes(n: number): Uint8Array {
  const buf = new Uint8Array(n);
  crypto.getRandomValues(buf);
  return buf;
}

export interface LamportKeyPair {
  sk: { zero: Uint8Array[]; one: Uint8Array[] };
  pk: { zero: Uint8Array[]; one: Uint8Array[] };
}

export function generateLamportKeypair(): LamportKeyPair {
  const zero: Uint8Array[] = [];
  const one: Uint8Array[] = [];
  for (let i = 0; i < 256; i++) {
    zero.push(randomBytes(32));
    one.push(randomBytes(32));
  }
  return {
    sk: { zero, one },
    pk: { zero: zero.map(e => keccak256(e)), one: one.map(e => keccak256(e)) },
  };
}

export function lamportSign(sk: { zero: Uint8Array[]; one: Uint8Array[] }, msg: Uint8Array): Uint8Array[] {
  const msgHash = keccak256(msg);
  const elements: Uint8Array[] = [];
  for (let i = 0; i < 256; i++) {
    elements.push(getBit(msgHash, i) ? sk.one[i] : sk.zero[i]);
  }
  return elements;
}

export function lamportVerify(
  pk: { zero: Uint8Array[]; one: Uint8Array[] },
  sig: Uint8Array[],
  msg: Uint8Array
): boolean {
  const msgHash = keccak256(msg);
  for (let i = 0; i < 256; i++) {
    const hash = keccak256(sig[i]);
    const pkElem = getBit(msgHash, i) ? pk.one[i] : pk.zero[i];
    if (!arrEq(hash, pkElem)) return false;
  }
  return true;
}

export function serializePkHash(pk: { zero: Uint8Array[]; one: Uint8Array[] }): Uint8Array {
  // Hash the entire public key to a single 32-byte value for on-chain storage
  const all = new Uint8Array(512 * 32);
  for (let i = 0; i < 256; i++) {
    all.set(pk.zero[i], i * 32);
    all.set(pk.one[i], (256 + i) * 32);
  }
  return keccak256(all);
}

export function serializeSignature(sig: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(256 * 32);
  for (let i = 0; i < 256; i++) {
    result.set(sig[i], i * 32);
  }
  return result;
}

function arrEq(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
