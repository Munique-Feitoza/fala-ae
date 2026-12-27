# Governança, Licença e Proteção de Marca — Fala Aê

Este documento define como o **Fala Aê** pode ser aberto para auditoria e colaboração da comunidade **sem permitir comercialização indevida por terceiros**, **sem permitir que clones se passem pelo app oficial**, e **mantendo espaço para licenciamento ou parcerias com o setor público/governo**.

---

## 1. Modelo de Licença: Código Aberto + Proteção contra Uso Comercial Fechado

Para equilibrar **transparência** (qualquer pessoa pode auditar que não há IA oculta ou espionagem) com **proteção do projeto**:

- **Licença Pública Copyleft Forte (ex.: AGPL-3.0) ou Source-Available Não-Comercial (ex.: PolyForm Noncommercial / BUSL):**
  - **Com AGPL-3.0:** Qualquer pessoa pode ler, auditar e contribuir, mas **ninguém pode pegar o código, fechar e vender** — inclusive se rodar em servidor próprio, é obrigado a manter o código aberto.
  - **Com Licença Não-Comercial (ex.: PolyForm Noncommercial 1.0.0):** Proíbe explicitamente que terceiros comercializem o software.
- **Licenciamento Duplo (Dual Licensing) para Governo e Instituições:**
  - Como detentora dos direitos autorais do projeto (e usando um *CLA — Contributor License Agreement* nas contribuições da comunidade), a equipe fundadora mantém o direito de **licenciar oficialmente o Fala Aê para órgãos públicos, prefeituras, estados ou governo federal**, oferecendo versão institucional, infraestrutura soberana em nuvem nacional e suporte dedicado.

---

## 2. Como Impedir que Clones Finjam Ser o Fala Aê Original

Código aberto não significa que terceiros possam enganar usuários se passando pelo aplicativo oficial:

1. **Marca Registrada (INPI) separada do Código:**
   - A licença de software cobre apenas o código-fonte. O nome **"Fala Aê"**, o logotipo e a identidade visual permanecem protegidos por marca registrada. Clones não podem usar o nome nem o visual oficial.
2. **Assinatura Digital Oficial nas Lojas:**
   - O app oficial na Google Play e App Store é assinado com chaves criptográficas exclusivas da equipe Fala Aê. Um clone modificado nunca terá a mesma assinatura digital nem o mesmo ID de pacote (`br.com.falaae.app`).
3. **Builds Reproduzíveis (Verificáveis):**
   - Qualquer pesquisador ou usuário técnico pode compilar o código público e comparar o hash do binário oficial com o do código-fonte, provando que o app publicado é exatamente o que está no repositório, sem modificações ocultas.
4. **Selo e Domínio Oficial:**
   - Apenas servidores oficiais (`*.falaae.com.br` ou domínio governamental autorizado) carregam o certificado oficial do ecossistema.

---

## 3. Como Colaborar com Segurança (Quando Abrirmos o Repositório)

- Todo código enviado pela comunidade passa por revisão obrigatória (*Pull Request* + testes automatizados) antes de entrar na branch principal.
- Contribuidores assinam um termo simples de contribuição (*CLA*) garantindo que o código enviado é original e pode integrar o projeto oficial (inclusive em versões institucionais/governamentais).
- Nenhuma dependência com telemetria, SDK de anúncios ou agente de IA é aceita.
