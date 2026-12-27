import { x25519, ed25519 } from '@noble/curves/ed25519';
import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { utf8ToBytes, bytesToUtf8 } from '@noble/ciphers/utils';
import { hkdf } from '@noble/hashes/hkdf';
import { sha256 } from '@noble/hashes/sha256';

const HKDF_INFO = utf8ToBytes('fala-ae-e2ee-v1');

export interface IdentityKeyBundle {
  /** Chave pública de assinatura (Ed25519) em base64 */
  identityPublicKey: string;
  /** Chave privada de assinatura (Ed25519) em base64 — nunca sai do aparelho */
  identityPrivateKey: string;
  /** Chave pública de troca de segredo (X25519) em base64 */
  ecdhPublicKey: string;
  /** Chave privada de troca de segredo (X25519) em base64 — nunca sai do aparelho */
  ecdhPrivateKey: string;
}

export interface EncryptedEnvelope {
  /** Conteúdo cifrado (ciphertext + tag Poly1305) em base64 */
  ciphertext: string;
  /** Nonce aleatório de 24 bytes em base64 */
  nonce: string;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64(bytes: Uint8Array): string {
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2]! : 0;
    const triple = (a << 16) | (b << 8) | c;
    result += BASE64_CHARS[(triple >> 18) & 0x3f];
    result += BASE64_CHARS[(triple >> 12) & 0x3f];
    result += i + 1 < bytes.length ? BASE64_CHARS[(triple >> 6) & 0x3f] : '=';
    result += i + 2 < bytes.length ? BASE64_CHARS[triple & 0x3f] : '=';
  }
  return result;
}

export function fromBase64(base64: string): Uint8Array {
  const clean = base64.replace(/=+$/, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const a = BASE64_CHARS.indexOf(clean[i]!);
    const b = BASE64_CHARS.indexOf(clean[i + 1]!);
    const c = i + 2 < clean.length ? BASE64_CHARS.indexOf(clean[i + 2]!) : 0;
    const d = i + 3 < clean.length ? BASE64_CHARS.indexOf(clean[i + 3]!) : 0;
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    bytes.push((triple >> 16) & 0xff);
    if (i + 2 < clean.length) bytes.push((triple >> 8) & 0xff);
    if (i + 3 < clean.length) bytes.push(triple & 0xff);
  }
  return new Uint8Array(bytes);
}

/**
 * Gera as chaves de identidade e troca de segredo localmente no dispositivo.
 */
export function generateIdentityKeys(): IdentityKeyBundle {
  const idPriv = ed25519.utils.randomPrivateKey();
  const idPub = ed25519.getPublicKey(idPriv);

  const ecdhPriv = x25519.utils.randomPrivateKey();
  const ecdhPub = x25519.getPublicKey(ecdhPriv);

  return {
    identityPublicKey: toBase64(idPub),
    identityPrivateKey: toBase64(idPriv),
    ecdhPublicKey: toBase64(ecdhPub),
    ecdhPrivateKey: toBase64(ecdhPriv),
  };
}

/**
 * Deriva uma chave simétrica de 256 bits compartilhada entre dois aparelhos via X25519 + HKDF-SHA256.
 */
export function deriveSharedKey(myEcdhPrivateKeyB64: string, theirEcdhPublicKeyB64: string): Uint8Array {
  const myPriv = fromBase64(myEcdhPrivateKeyB64);
  const theirPub = fromBase64(theirEcdhPublicKeyB64);
  const sharedSecret = x25519.getSharedSecret(myPriv, theirPub);
  return hkdf(sha256, sharedSecret, undefined, HKDF_INFO, 32);
}

/**
 * Cifra uma mensagem de texto usando XChaCha20-Poly1305 com nonce aleatório de 24 bytes.
 */
export function encryptMessage(sharedKey: Uint8Array, plaintext: string): EncryptedEnvelope {
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(24));
  const cipher = xchacha20poly1305(sharedKey, nonce);
  const encrypted = cipher.encrypt(utf8ToBytes(plaintext));
  return {
    ciphertext: toBase64(encrypted),
    nonce: toBase64(nonce),
  };
}

/**
 * Decifra uma mensagem recebida. Lança erro se o conteúdo foi adulterado ou a chave estiver errada.
 */
export function decryptMessage(sharedKey: Uint8Array, envelope: EncryptedEnvelope): string {
  const nonce = fromBase64(envelope.nonce);
  const ciphertext = fromBase64(envelope.ciphertext);
  const cipher = xchacha20poly1305(sharedKey, nonce);
  const decrypted = cipher.decrypt(ciphertext);
  return bytesToUtf8(decrypted);
}

/**
 * Assina um texto usando a chave privada Ed25519 do dispositivo (prova de identidade).
 */
export function signData(identityPrivateKeyB64: string, message: string): string {
  const priv = fromBase64(identityPrivateKeyB64);
  const sig = ed25519.sign(utf8ToBytes(message), priv);
  return toBase64(sig);
}

/**
 * Verifica uma assinatura Ed25519 usando a chave pública do remetente.
 */
export function verifySignature(identityPublicKeyB64: string, message: string, signatureB64: string): boolean {
  try {
    const pub = fromBase64(identityPublicKeyB64);
    const sig = fromBase64(signatureB64);
    return ed25519.verify(sig, utf8ToBytes(message), pub);
  } catch {
    return false;
  }
}

/**
 * Calcula um Código de Segurança numérico (12 blocos de 5 dígitos) simétrico entre dois contatos
 * para conferência presencial ou por voz contra ataques MITM.
 */
export function computeSafetyNumber(identityPubA: string, identityPubB: string): string {
  const [first, second] = [identityPubA, identityPubB].sort();
  const digest = sha256(utf8ToBytes(`${first}:${second}`));
  const digits: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = digest[i * 2] ?? 0;
    const b = digest[i * 2 + 1] ?? 0;
    const num = ((a << 8) | b) % 100000;
    digits.push(num.toString().padStart(5, '0'));
  }
  return digits.join(' ');
}
