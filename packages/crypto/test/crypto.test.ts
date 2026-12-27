import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateIdentityKeys,
  deriveSharedKey,
  encryptMessage,
  decryptMessage,
  computeSafetyNumber,
  signData,
  verifySignature,
} from '../src/index.ts';

test('gera chaves distintas e deriva o mesmo segredo compartilhado entre Ana e Bruno', () => {
  const ana = generateIdentityKeys();
  const bruno = generateIdentityKeys();

  assert.notEqual(ana.ecdhPublicKey, bruno.ecdhPublicKey);

  const keyAna = deriveSharedKey(ana.ecdhPrivateKey, bruno.ecdhPublicKey);
  const keyBruno = deriveSharedKey(bruno.ecdhPrivateKey, ana.ecdhPublicKey);

  assert.deepEqual(keyAna, keyBruno);
});

test('cifra no celular da Ana e decifra no celular do Bruno', () => {
  const ana = generateIdentityKeys();
  const bruno = generateIdentityKeys();

  const keyAna = deriveSharedKey(ana.ecdhPrivateKey, bruno.ecdhPublicKey);
  const keyBruno = deriveSharedKey(bruno.ecdhPrivateKey, ana.ecdhPublicKey);

  const textoOriginal = 'Fala aê, Bruno! Tudo certo sem IA bisbilhotando?';
  const envelope = encryptMessage(keyAna, textoOriginal);

  assert.notEqual(envelope.ciphertext, textoOriginal);

  const decifrado = decryptMessage(keyBruno, envelope);
  assert.equal(decifrado, textoOriginal);
});

test('rejeita mensagem adulterada ou chave incorreta', () => {
  const ana = generateIdentityKeys();
  const bruno = generateIdentityKeys();
  const invasor = generateIdentityKeys();

  const keyAna = deriveSharedKey(ana.ecdhPrivateKey, bruno.ecdhPublicKey);
  const keyInvasor = deriveSharedKey(invasor.ecdhPrivateKey, bruno.ecdhPublicKey);

  const envelope = encryptMessage(keyAna, 'Segredo bancário nunca entra aqui');

  assert.throws(() => {
    decryptMessage(keyInvasor, envelope);
  });
});

test('código de segurança é idêntico independente da ordem dos contatos', () => {
  const ana = generateIdentityKeys();
  const bruno = generateIdentityKeys();

  const code1 = computeSafetyNumber(ana.identityPublicKey, bruno.identityPublicKey);
  const code2 = computeSafetyNumber(bruno.identityPublicKey, ana.identityPublicKey);

  assert.equal(code1, code2);
  assert.equal(code1.split(' ').length, 12);
});

test('assinatura Ed25519 prova identidade e rejeita falsificação', () => {
  const ana = generateIdentityKeys();
  const impostor = generateIdentityKeys();
  const desafio = 'fala-ae-auth:+5511999998888:1700000000';

  const sig = signData(ana.identityPrivateKey, desafio);
  assert.equal(verifySignature(ana.identityPublicKey, desafio, sig), true);
  assert.equal(verifySignature(impostor.identityPublicKey, desafio, sig), false);
  assert.equal(verifySignature(ana.identityPublicKey, 'outro-desafio', sig), false);
});
