import Fastify from 'fastify';
import cors from '@fastify/cors';
import { WebSocketServer, WebSocket } from 'ws';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { verifySignature } from '../../../packages/crypto/src/index.ts';

export interface RelayUser {
  username: string;
  displayName: string;
  identityPublicKey: string;
  ecdhPublicKey: string;
}

interface PendingRow {
  id: string;
  from_user: string;
  to_user: string;
  ciphertext: string;
  nonce: string;
  created_at: number;
}

const USERNAME_RE = /^[a-z0-9._-]{3,24}$/;

export function createRelayServer(dbPath = ':memory:') {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      identity_public_key TEXT NOT NULL,
      ecdh_public_key TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pending_messages (
      id TEXT PRIMARY KEY,
      from_user TEXT NOT NULL,
      to_user TEXT NOT NULL,
      ciphertext TEXT NOT NULL,
      nonce TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  const app = Fastify({ logger: false });
  app.register(cors, { origin: true });

  const clients = new Map<string, WebSocket>();

  app.get('/health', async () => ({
    ok: true,
    service: 'fala-ae-relay',
    zeroKnowledge: true,
    auth: 'username-ed25519',
  }));

  app.post<{ Body: RelayUser }>('/api/users/register', async (req, reply) => {
    const body = req.body;
    const username = body?.username?.trim().toLowerCase().replace(/^@/, '');
    if (!username || !USERNAME_RE.test(username)) {
      return reply.code(400).send({ error: 'Use 3 a 24 caracteres (a-z, 0-9, ., _, -) no @usuário.' });
    }
    if (!body.displayName?.trim() || !body.identityPublicKey || !body.ecdhPublicKey) {
      return reply.code(400).send({ error: 'Campos obrigatórios ausentes.' });
    }

    const existing = db
      .prepare('SELECT username, identity_public_key FROM users WHERE username = ?')
      .get(username) as { username: string; identity_public_key: string } | undefined;

    if (existing && existing.identity_public_key !== body.identityPublicKey) {
      return reply.code(409).send({ error: 'Este @usuário já está em uso por outro aparelho.' });
    }

    if (!existing) {
      db.prepare(
        'INSERT INTO users (username, display_name, identity_public_key, ecdh_public_key, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(username, body.displayName.trim(), body.identityPublicKey, body.ecdhPublicKey, Date.now());
    }

    return {
      username,
      displayName: body.displayName.trim(),
      identityPublicKey: body.identityPublicKey,
      ecdhPublicKey: body.ecdhPublicKey,
    };
  });

  app.get<{ Params: { username: string } }>('/api/users/:username', async (req, reply) => {
    const username = req.params.username.trim().toLowerCase().replace(/^@/, '');
    const row = db
      .prepare('SELECT username, display_name, identity_public_key, ecdh_public_key FROM users WHERE username = ?')
      .get(username) as
      | { username: string; display_name: string; identity_public_key: string; ecdh_public_key: string }
      | undefined;

    if (!row) {
      return reply.code(404).send({ error: 'Usuário não encontrado.' });
    }

    return {
      username: row.username,
      displayName: row.display_name,
      identityPublicKey: row.identity_public_key,
      ecdhPublicKey: row.ecdh_public_key,
    };
  });

  app.get<{ Querystring: { q?: string } }>('/api/users', async (req) => {
    const q = (req.query.q ?? '').trim().toLowerCase();
    const rows = (
      q
        ? db
          .prepare(
            'SELECT username, display_name, identity_public_key, ecdh_public_key FROM users WHERE username LIKE ? OR LOWER(display_name) LIKE ? LIMIT 20'
          )
          .all(`%${q}%`, `%${q}%`)
        : db
          .prepare('SELECT username, display_name, identity_public_key, ecdh_public_key FROM users LIMIT 20')
          .all()
    ) as Array<{ username: string; display_name: string; identity_public_key: string; ecdh_public_key: string }>;

    return rows.map((r) => ({
      username: r.username,
      displayName: r.display_name,
      identityPublicKey: r.identity_public_key,
      ecdhPublicKey: r.ecdh_public_key,
    }));
  });

  const wss = new WebSocketServer({ noServer: true });

  app.server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    if (url.pathname !== '/ws') {
      socket.destroy();
      return;
    }

    const username = url.searchParams.get('username')?.trim().toLowerCase().replace(/^@/, '');
    const ts = Number(url.searchParams.get('ts') ?? '0');
    const sig = url.searchParams.get('sig') ?? '';

    if (!username || !USERNAME_RE.test(username) || !ts || !sig || Math.abs(Date.now() - ts) > 5 * 60 * 1000) {
      socket.destroy();
      return;
    }

    const user = db
      .prepare('SELECT identity_public_key FROM users WHERE username = ?')
      .get(username) as { identity_public_key: string } | undefined;

    if (!user || !verifySignature(user.identity_public_key, `ws-auth:${username}:${ts}`, sig)) {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, username);
    });
  });

  wss.on('connection', (ws: WebSocket, username: string) => {
    clients.set(username, ws);

    const pending = db
      .prepare(
        'SELECT id, from_user, to_user, ciphertext, nonce, created_at FROM pending_messages WHERE to_user = ? ORDER BY created_at ASC'
      )
      .all(username) as unknown as PendingRow[];

    for (const msg of pending) {
      ws.send(
        JSON.stringify({
          type: 'message',
          id: msg.id,
          from: msg.from_user,
          to: msg.to_user,
          ciphertext: msg.ciphertext,
          nonce: msg.nonce,
          createdAt: msg.created_at,
        })
      );
    }

    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        if (data.type === 'send_message') {
          const to = String(data.to ?? '').trim().toLowerCase().replace(/^@/, '');
          if (!to || !data.ciphertext || !data.nonce) return;

          const id = typeof data.id === 'string' && data.id ? data.id : randomUUID();
          const createdAt = typeof data.createdAt === 'number' ? data.createdAt : Date.now();

          db.prepare(
            'INSERT OR REPLACE INTO pending_messages (id, from_user, to_user, ciphertext, nonce, created_at) VALUES (?, ?, ?, ?, ?, ?)'
          ).run(id, username, to, String(data.ciphertext), String(data.nonce), createdAt);

          ws.send(JSON.stringify({ type: 'sent', id, to, createdAt }));

          const recipientWs = clients.get(to);
          if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
            recipientWs.send(
              JSON.stringify({
                type: 'message',
                id,
                from: username,
                to,
                ciphertext: data.ciphertext,
                nonce: data.nonce,
                createdAt,
              })
            );
          }
        } else if (data.type === 'ack' && typeof data.id === 'string') {
          const msgRow = db
            .prepare('SELECT from_user FROM pending_messages WHERE id = ? AND to_user = ?')
            .get(data.id, username) as { from_user: string } | undefined;

          db.prepare('DELETE FROM pending_messages WHERE id = ? AND to_user = ?').run(data.id, username);

          if (msgRow) {
            const senderWs = clients.get(msgRow.from_user);
            if (senderWs && senderWs.readyState === WebSocket.OPEN) {
              senderWs.send(JSON.stringify({ type: 'delivered', id: data.id, to: username }));
            }
          }
        } else if (data.type === 'seen' && Array.isArray(data.ids) && typeof data.to === 'string') {
          const to = data.to.trim().toLowerCase().replace(/^@/, '');
          const senderWs = clients.get(to);
          if (senderWs && senderWs.readyState === WebSocket.OPEN) {
            senderWs.send(JSON.stringify({ type: 'seen', ids: data.ids, by: username }));
          }
        }
      } catch {
        // Ignora payloads malformados sem derrubar o socket
      }
    });

    ws.on('close', () => {
      if (clients.get(username) === ws) {
        clients.delete(username);
      }
    });
  });

  return {
    app,
    db,
    close: async () => {
      wss.close();
      await app.close();
      db.close();
    },
  };
}
