import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createRelayServer } from '../src/app.ts';
import {
  generateIdentityKeys,
  deriveSharedKey,
  encryptMessage,
  decryptMessage,
  signData,
} from '../../../packages/crypto/src/index.ts';

function connectSignedWs(wsBase: string, username: string, identityPrivateKey: string) {
  const ts = Date.now();
  const sig = signData(identityPrivateKey, `ws-auth:${username}:${ts}`);
  const params = new URLSearchParams({ username, ts: String(ts), sig });
  return new WebSocket(`${wsBase}/ws?${params.toString()}`);
}

test('cadastro rápido por @usuário, bloqueio de impostor, envio E2EE e confirmação de entrega', async () => {
  const server = createRelayServer(':memory:');
  const address = await server.app.listen({ port: 0, host: '127.0.0.1' });
  const wsBase = address.replace('http://', 'ws://');

  try {
    const anaKeys = generateIdentityKeys();
    const brunoKeys = generateIdentityKeys();
    const impostorKeys = generateIdentityKeys();

    const regAna = await fetch(`${address}/api/users/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'ana',
        displayName: 'Ana Silva',
        identityPublicKey: anaKeys.identityPublicKey,
        ecdhPublicKey: anaKeys.ecdhPublicKey,
      }),
    });
    assert.equal(regAna.status, 200);

    const regBruno = await fetch(`${address}/api/users/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'bruno',
        displayName: 'Bruno Costa',
        identityPublicKey: brunoKeys.identityPublicKey,
        ecdhPublicKey: brunoKeys.ecdhPublicKey,
      }),
    });
    assert.equal(regBruno.status, 200);

    // Impostor tenta conectar se passando pela Ana
    const wsImpostor = connectSignedWs(wsBase, 'ana', impostorKeys.identityPrivateKey);
    await new Promise<void>((resolve) => {
      wsImpostor.once('error', () => resolve());
      wsImpostor.once('close', () => resolve());
    });
    assert.notEqual(wsImpostor.readyState, WebSocket.OPEN);

    const wsAna = connectSignedWs(wsBase, 'ana', anaKeys.identityPrivateKey);
    const wsBruno = connectSignedWs(wsBase, 'bruno', brunoKeys.identityPrivateKey);

    await Promise.all([
      new Promise<void>((resolve) => wsAna.once('open', resolve)),
      new Promise<void>((resolve) => wsBruno.once('open', resolve)),
    ]);

    const brunoProfile = await (await fetch(`${address}/api/users/bruno`)).json();
    const keyAna = deriveSharedKey(anaKeys.ecdhPrivateKey, brunoProfile.ecdhPublicKey);
    const envelope = encryptMessage(keyAna, 'Fala aê, Bruno!');

    const deliveredPromise = new Promise<any>((resolve) => {
      wsBruno.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'message') resolve(msg);
      });
    });

    const senderAckPromise = new Promise<any>((resolve) => {
      wsAna.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'delivered') resolve(msg);
      });
    });

    wsAna.send(
      JSON.stringify({
        type: 'send_message',
        id: 'msg-1',
        to: 'bruno',
        ciphertext: envelope.ciphertext,
        nonce: envelope.nonce,
      })
    );

    const delivered = await deliveredPromise;
    assert.equal(delivered.from, 'ana');

    const keyBruno = deriveSharedKey(brunoKeys.ecdhPrivateKey, anaKeys.ecdhPublicKey);
    assert.equal(
      decryptMessage(keyBruno, { ciphertext: delivered.ciphertext, nonce: delivered.nonce }),
      'Fala aê, Bruno!'
    );

    wsBruno.send(JSON.stringify({ type: 'ack', id: 'msg-1' }));
    const senderDelivered = await senderAckPromise;
    assert.equal(senderDelivered.id, 'msg-1');

    const remaining = server.db.prepare('SELECT COUNT(*) as total FROM pending_messages').get() as { total: number };
    assert.equal(remaining.total, 0);

    wsAna.close();
    wsBruno.close();
  } finally {
    await server.close();
  }
});
