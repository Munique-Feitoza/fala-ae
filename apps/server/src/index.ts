import { createRelayServer } from './app.ts';

const PORT = Number(process.env.PORT ?? 3333);
const HOST = process.env.HOST ?? '0.0.0.0';
const DB_PATH = process.env.DB_PATH ?? './fala-ae-relay.db';

const { app } = createRelayServer(DB_PATH);

app.listen({ port: PORT, host: HOST }).then(() => {
  console.log(`🇧🇷 Fala Aê Relay Zero-Knowledge rodando em http://${HOST}:${PORT}`);
});
