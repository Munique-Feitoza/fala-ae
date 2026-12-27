# Tarefas do Projeto — Fala Aê 🇧🇷

## Concluído (MVP Local)
- [x] Núcleo criptográfico E2EE (`Ed25519`, `X25519`, `XChaCha20-Poly1305`, Código de Segurança)
- [x] Servidor Relay Zero-Knowledge com conexão WebSocket assinada (anti-falsificação)
- [x] Autoexclusão de mensagens no servidor após confirmação de recebimento
- [x] App Mobile (React Native / Expo) com chat 1-a-1 em tempo real
- [x] Indicadores de status por bolinhas (sem bolinha = não enviado, bolinha vazada = enviado, bolinha preenchida = visto)
- [x] Temas brasileiros **Arara Azul** e **Cachorro Caramelo** (modos Claro e Escuro)
- [x] Painel **Escudo Fala Aê** com transparência de privacidade

---

## Próximas Tarefas (Funcionalidades & Testes)
- [ ] **Emojis, Figurinhas e Figurinhas com Som:**
  - Seletor de emojis integrado ao campo de mensagem
  - Pacotes de figurinhas brasileiras (estáticas e animadas)
  - **Figurinhas com som** (áudio curto acoplado à figurinha, tocado ao abrir/tocar)
  - **Busca de figurinhas e figurinhas com som** por palavra-chave/categoria para as pessoas pesquisarem e acharem rapidamente
- [ ] **Mídia Cifrada e Grupos:**
  - Envio de áudios e fotos cifrados no aparelho antes de trafegar na rede
  - Conversas em grupo com troca de chaves entre participantes
- [ ] **Identidade em Produção:**
  - Ativar verificação por número de celular (OTP via SMS) para impedir falsificação em ambiente público
  - Bloqueio do app por biometria/PIN local e proteção contra captura de tela (`FLAG_SECURE`)
- [ ] **Polimento Visual e UX:**
  - Refinar animações, sons de notificação e acessibilidade para usuários leigos
