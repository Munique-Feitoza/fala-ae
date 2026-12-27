# Como Colocar o Fala Aê na Internet com Segurança

Para que as pessoas possam baixar e conversar tranquilamente pela internet — sem depender de plataformas invasivas —, precisamos publicar duas peças principais: o **Servidor Relay** (com endereço HTTPS/WSS) e o **Aplicativo Mobile** (nas lojas).

---

## 1. Domínio e Servidor Relay na Internet

1. **Domínio Brasileiro (`registro.br`):**
   - Registrar o domínio oficial (ex.: `falaae.com.br`) e apontar o subdomínio `relay.falaae.com.br` para o servidor.
2. **Servidor (VPS no Brasil ou nuvem confiável):**
   - Subir o `apps/server` em um servidor Linux (com **PostgreSQL** e **Redis** para suportar milhares de conexões simultâneas).
3. **Criptografia de Transporte (HTTPS + WSS):**
   - Colocar **Caddy** ou **Nginx** na frente do servidor Node.js com certificado TLS automático (Let's Encrypt).
   - Assim, além da criptografia ponta a ponta (E2EE) dentro da mensagem, toda a conexão trafega protegida por **HTTPS** e **WSS** (`wss://relay.falaae.com.br/ws`).
4. **Higiene de Logs (Zero-Knowledge):**
   - Configurar o servidor para **não gravar** conteúdo de pacotes nem históricos de quem conversa com quem em arquivos de log.

---

## 2. Publicação do Aplicativo Mobile

1. **Endereço Fixo de Produção:**
   - No app (`apps/mobile`), trocar o padrão `http://localhost:3333` pelo endereço oficial `https://relay.falaae.com.br`.
2. **Verificação por Número (SMS) Ativada:**
   - Em produção (`NODE_ENV=production`), ativar o fluxo de verificação por número de celular com provedor de SMS brasileiro, garantindo que cada número pertença apenas ao seu dono real.
3. **Build Oficial Assinado (EAS Build / Expo):**
   - Gerar o pacote Android (`.aab` para Google Play) e iOS (`.ipa` para App Store) usando assinatura criptográfica exclusiva da equipe oficial do **Fala Aê**, impedindo que clones se passem pelo app original.

---

## 3. Roteiro Prático para Lançamento

1. **Teste fechado (atual):** testar localmente entre dois aparelhos/abas e validar todas as funções.
2. **Beta na internet:** subir o servidor em uma VPS com domínio e HTTPS/WSS e distribuir o APK/TestFlight para um grupo pequeno de confiança testar na rua (4G/5G/Wi-Fi).
3. **Abertura oficial e código público:** publicar nas lojas oficiais e liberar o repositório seguindo as regras de marca e licença em [GOVERNANCA_E_LICENCA.md](GOVERNANCA_E_LICENCA.md).
