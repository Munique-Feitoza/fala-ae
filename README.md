# Fala Aê 🇧🇷

> **Mensageiro brasileiro focado em privacidade real, segurança ponta a ponta e zero IA invasiva.**

O **Fala Aê** nasce de uma necessidade clara: **devolver às pessoas o controle sobre suas conversas e sobre o próprio celular**.

Enquanto grandes plataformas passam a empurrar assistentes de Inteligência Artificial com permissões amplas sobre o aparelho — colocando em risco dados pessoais, conversas íntimas e até informações financeiras de usuários leigos —, o Fala Aê segue o caminho oposto: **sua área privada pertence somente a você**.

---

## Por que o Fala Aê existe?

- **IA não deve ser imposta na sua vida privada:** Uma coisa é escolher usar uma ferramenta de IA quando você quer; outra bem diferente é ter uma IA embutida no mensageiro ou controlando ações no celular sem transparência real.
- **Proteção contra coleta silenciosa de dados:** Usuários leigos muitas vezes aceitam termos complexos sem saber o que está sendo lido. O Fala Aê é projetado com permissões mínimas e linguagem clara.
- **Soberania digital brasileira:** Assim como outros países constroem soluções próprias de comunicação, o Brasil também merece um mensageiro moderno, leve, seguro e auditável.

---

## Pilares do Projeto

1. **Zero IA Forçada:** Nenhuma IA rodando em segundo plano, sem leitura de contexto das conversas e sem acesso a outros aplicativos (como bancos).
2. **Criptografia Ponta a Ponta (E2EE) no Dispositivo:** As chaves privadas são geradas e guardadas exclusivamente no aparelho do usuário (Android Keystore / iOS Keychain). O servidor não consegue ler nenhuma mensagem.
3. **Servidor Zero-Knowledge (Relay):** O servidor apenas encaminha pacotes cifrados. Se o destinatário estiver offline, a mensagem cifrada aguarda temporariamente e é apagada assim que a entrega é confirmada.
4. **Permissões Mínimas e Transparentes:** O app nunca solicita acesso de Acessibilidade (`AccessibilityService`), leitura de notificações de outros apps ou controle de tela.
5. **Leveza e Identidade Brasileira:** Pensado para funcionar bem em redes móveis (3G/4G) e aparelhos intermediários.

---

## Documentação Completa

A visão de ponta a ponta do produto, o modelo de ameaças, a arquitetura E2EE e as decisões técnicas estão detalhados em:

📄 **[Visão, Ideia do Projeto e Arquitetura Ponta a Ponta](docs/VISAO_E_ARQUITETURA.md)**

---

## Estrutura Planejada

```text
fala-ae/
├── apps/
│   ├── mobile/          # App Mobile (React Native + Expo + TypeScript)
│   └── server/          # Servidor Relay REST + WebSocket (Node.js + Fastify)
├── packages/
│   └── crypto/          # Núcleo compartilhado de criptografia E2EE e testes
└── docs/
    └── VISAO_E_ARQUITETURA.md
```

---

## Roadmap

- [x] **Fase 0 — Fundação e Documentação:** Definição da visão, arquitetura de segurança e governança.
- [x] **Fase 1 — Núcleo Criptográfico (`packages/crypto`):** Geração de chaves (Ed25519/X25519), cifra autenticada (XChaCha20-Poly1305) e assinaturas anti-falsificação.
- [x] **Fase 2 — Servidor Relay Zero-Knowledge (`apps/server`):** WebSocket autenticado por assinatura e autoexclusão após entrega.
- [x] **Fase 3 — App Mobile MVP (`apps/mobile`):** Chat 1-a-1 cifrado em tempo real, bolinhas de status (enviado / visto), painel **Escudo Fala Aê** e temas **Arara Azul** e **Cachorro Caramelo** (claro e escuro).
- [ ] **Fase 4 — Expressão e Mídia Cifrada:** Emojis, figurinhas e **figurinhas com som** (com busca integrada), além de áudios e fotos cifrados no aparelho antes do envio.
- [ ] **Fase 5 — Publicação na Internet e Escala:** Cadastro por número em produção, grupos cifrados e infraestrutura HTTPS/WSS em servidor próprio.

📋 Veja a lista detalhada em **[Tarefas do Projeto](docs/TAREFAS.md)** e o guia de **[Publicação na Internet](docs/PUBLICACAO_NA_INTERNET.md)**.
