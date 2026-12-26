# Fala Aê — Visão, Ideia do Projeto e Arquitetura Ponta a Ponta

## 1. Manifesto e Motivação

Nos últimos anos, aplicativos de mensagens populares deixaram de ser apenas canais de comunicação e passaram a incorporar assistentes de Inteligência Artificial cada vez mais integrados ao sistema operacional do celular.

Esse movimento cria dois problemas graves:
1. **Perda de autonomia:** O usuário é pressionado a aceitar recursos de IA e permissões amplas dentro do seu espaço mais íntimo de comunicação.
2. **Risco para usuários leigos:** Pessoas comuns, que não dominam configurações técnicas, acabam expondo rotinas, conversas pessoais e até fluxos sensíveis (como uso de aplicativos bancários) sem compreender o alcance real dessas permissões.

**Nossa posição é simples:**
> Existe uma diferença enorme entre **usar IA conscientemente em tarefas que você escolhe** e **ter uma IA imposta dentro da sua área privada coletando contexto ou controlando o aparelho**.

O **Fala Aê** nasce para ser uma alternativa brasileira, segura, transparente e focada exclusivamente em comunicação privada.

---

## 2. Princípios Inegociáveis do Fala Aê

| Princípio | O que significa na prática |
| :--- | :--- |
| **Zero IA Invasiva** | O app não possui agentes de IA, não envia mensagens para modelos externos e não analisa conversas em segundo plano. |
| **Isolamento Total do Sistema** | O Fala Aê **nunca** pede permissão de Acessibilidade (`AccessibilityService`), leitura de notificações de outros apps ou sobreposição de tela. |
| **Criptografia Ponta a Ponta (E2EE)** | Apenas remetente e destinatário possuem as chaves para ler as mensagens. O servidor só trafega dados cifrados. |
| **Dados Locais no Aparelho** | O histórico de conversas fica salvo localmente no celular do usuário, não em nuvem aberta. |
| **Transparência para Todos** | As configurações de segurança usam linguagem humana e direta ("Escudo Fala Aê"), permitindo que qualquer pessoa entenda o que está protegido. |

---

## 3. Arquitetura Ponta a Ponta (Visão Técnica)

### 3.1. Componentes do Sistema

1. **App Mobile (`apps/mobile`) — React Native + Expo (TypeScript)**
   - Roda em Android e iOS com uma única base de código.
   - Armazena chaves privadas no cofre de hardware do sistema (**Android Keystore** / **iOS Keychain**) via `expo-secure-store`.
   - Armazena conversas localmente em **SQLite**.
2. **Núcleo Criptográfico (`packages/crypto`)**
   - Módulo isolado e auditável responsável por toda a matemática de segurança antes de qualquer dado tocar a rede.
   - **Identidade e Troca de Chaves:** `Ed25519` (assinatura) + `X25519` (acordo de chaves).
   - **Cifra Autenticada das Mensagens:** `XChaCha20-Poly1305` (rápido em celulares, seguro contra reutilização de nonce).
3. **Servidor Relay Zero-Knowledge (`apps/server`) — Node.js + Fastify + WebSockets**
   - Mantém apenas metadados mínimos de roteamento (identificador do usuário e chave pública).
   - Entrega mensagens cifradas em tempo real via WebSocket.
   - Utiliza **PostgreSQL** apenas para cadastro de chaves públicas e fila temporária de mensagens cifradas (que são apagadas imediatamente após confirmação de recebimento pelo destinatário) e **Redis** para status de conexão em tempo real.

---

### 3.2. Fluxo de uma Mensagem (Ponta a Ponta)

```mermaid
sequenceDiagram
    participant A as Celular da Ana
    participant S as Servidor Fala Aê (Relay)
    participant B as Celular do Bruno

    Note over A: 1. Gera par de chaves no aparelho<br/>(Chave privada fica no Keystore/Keychain)
    Note over B: 1. Gera par de chaves no aparelho<br/>(Chave privada fica no Keystore/Keychain)

    A->>S: 2. Publica apenas Chave Pública
    B->>S: 2. Publica apenas Chave Pública

    A->>S: 3. Busca Chave Pública do Bruno
    S-->>A: Retorna Chave Pública do Bruno

    Note over A: 4. Cifra a mensagem localmente<br/>(XChaCha20-Poly1305)
    A->>S: 5. Envia pacote cifrado (ciphertext + nonce)

    Note over S: Servidor não consegue ler.<br/>Guarda temporariamente só se Bruno estiver offline.

    S->>B: 6. Entrega pacote cifrado via WebSocket
    B-->>S: 7. Confirma recebimento (ACK)
    S-->>S: 8. Apaga pacote cifrado do servidor

    Note over B: 9. Decifra localmente e salva no SQLite
```

---

## 4. Proteções Adicionais no Celular ("Escudo Fala Aê")

Para proteger especialmente usuários leigos contra golpes e vazamentos:

1. **Verificação de Contato (QR Code / Código Numérico):** Dois usuários podem comparar um código visual para confirmar que não há ninguém interceptando a conversa.
2. **Notificações Push Sem Vazamento:** O push enviado via Google/Apple diz apenas *"Nova mensagem recebida"*, sem incluir o texto da conversa ou dados sensíveis no tráfego de terceiros.
3. **Bloqueio por Biometria ou PIN:** Exige digital/FaceID/PIN local para abrir o app.
4. **Proteção contra Captura de Tela:** Opção ativável de `FLAG_SECURE` no Android para impedir prints ou gravação de tela das conversas.
5. **Painel de Permissões Claras:** Tela dentro do app explicando exatamente quais permissões estão ativas (ex: câmera só quando você toca para enviar foto) e garantindo que nenhuma permissão invasiva existe.

---

## 5. Plano de Evolução

- **Fase 1:** Implementar `packages/crypto` com geração de identidade, derivação de chave compartilhada, cifra/decifra e suíte de testes automatizados.
- **Fase 2:** Construir `apps/server` com API de registro de chaves públicas, WebSocket autenticado e fila temporária com autoexclusão.
- **Fase 3:** Construir `apps/mobile` com onboarding seguro, lista de conversas, chat 1-a-1 em tempo real e o painel **Escudo Fala Aê**.
- **Fase 4:** Suporte a áudios e imagens cifrados no dispositivo antes do upload, conversas em grupo e refinamento de UX brasileira.
