# Como Contribuir com o Fala Aê 🇧🇷

Obrigado pelo interesse em ajudar a construir um mensageiro brasileiro focado em **privacidade real** e **zero IA invasiva**!

---

## Regras Inegociáveis do Projeto

Antes de abrir um *Pull Request*, tenha em mente nossos princípios:
1. **Zero IA Invasiva e Zero Telemetria:** Não aceitamos dependências de rastreamento, SDKs de anúncios, analytics de terceiros ou agentes de IA em segundo plano.
2. **Permissões Mínimas:** Nunca adicione permissões de Acessibilidade, leitura de notificações do sistema ou sobreposição de tela.
3. **Privacidade Ponta a Ponta:** Toda alteração no fluxo de mensagens deve preservar a criptografia no dispositivo (`packages/crypto`).
4. **Marca e Uso Comercial:** Veja as regras de licenciamento e proteção da marca **Fala Aê** em [docs/GOVERNANCA_E_LICENCA.md](docs/GOVERNANCA_E_LICENCA.md).

---

## Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Rodar testes de criptografia e do servidor
npm run test:crypto
npm --workspace=@fala-ae/server test

# 3. Subir o servidor Relay local
npm run dev:server

# 4. Subir o app Expo em outro terminal
npm run dev:mobile
```

---

## Fluxo de Contribuição

1. Faça um *fork* deste repositório e crie uma *branch* descritiva (ex.: `feat/figurinhas-imagem` ou `fix/reconciliacao-ws`).
2. Escreva código limpo e adicione testes para novas funcionalidades.
3. Rode `npm run test:crypto`, `npm --workspace=@fala-ae/server test` e `npx --workspace=@fala-ae/mobile tsc --noEmit` antes de enviar.
4. Abra um *Pull Request* com descrição clara em português do que foi alterado e por quê.
