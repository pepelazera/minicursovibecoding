# [SUBSTITUÍDO] Plano de Implementação: Agente IA (Claude) + Agendamento Seguro + Notificações WhatsApp/E-mail

> ⚠️ **PLANO SUBSTITUÍDO POR [`docs/saas-agenda-facil.md`](saas-agenda-facil.md).**
>
> Este documento é mantido apenas como registro histórico dos **Blocos 1 e 2** já executados nesta branch (`feature/ia-agendamento-notificacoes`).
>
> **Para onde foi cada bloco antigo no novo plano:**
> - **Passo 0, Bloco 1 e Bloco 2:** Concluídos nesta branch → sobem para a `main` na **Etapa A** de [`docs/saas-agenda-facil.md`](saas-agenda-facil.md) (após checagem manual de duplicados no Supabase).
> - **Bloco 3** (Conflito, concorrência, horários livres e telas manuais) → absorvido pelo **SaaS-2 (Agenda por profissional)**.
> - **Bloco 4** (Notificações Outbox `AFTER_COMMIT`, WhatsApp e E-mail) → movido para o **SaaS-5 (Notificações e "Esqueci minha senha")**.
> - **Bloco 5 e Bloco 6** (Agente Claude backend + Tela de chat do prestador) → unificados no **SaaS-4 (Copiloto IA do prestador com créditos)**.
> - **Bloco 7** (Portal do cliente final) → movido para o **SaaS-6 (Portal público `/p/:slug`)**.
> - **Bloco 8** (Testes ponta a ponta, `.env.example` e checklist de produção) → incorporado e expandido no **SaaS-8 (Landing, LGPD/OWASP e guia de produção)**.
>
> **Ambiente de teste (temporário):** enquanto a máquina só tiver Java 26, rodar `mvn -f backend/pom.xml test -DargLine="-Dnet.bytebuddy.experimental=true"` (o ByteBuddy do Spring Boot 3.4.3 não suporta Java 26). Não alterar testes nem `pom.xml` por isso; o alvo é Java 21. No frontend, `npm test` usa Karma + Chrome; sem Google Chrome instalado, rodar com `CHROME_BIN="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" npx ng test --watch=false --browsers=ChromeHeadless`.

---

## Regras de Segurança da Execução
- **Ambiente:** Tudo roda apenas no ambiente local (Docker). Nunca ler `.env.supabase.local` e nunca executar comandos contra o banco de produção.
- **Git:** Branch `feature/ia-agendamento-notificacoes`. Sem `push`, `merge` ou deploy sem pedido explícito (`main` publica em produção e roda Flyway no banco real).
- **Commits:** Somente após o `"ok"` do usuário em cada bloco, adicionando apenas os arquivos daquele bloco (proibido `git add -A`; `.agents/` nunca entra em commits).
- **Plano vivo:** Manter este arquivo (`docs/ia-agendamento-notificacoes.md`) atualizado ao final de cada bloco.

---

## Decisões de Arquitetura Consolidadas

1. **IA (Anthropic SDK Oficial Java):**
   - Dependência oficial `com.anthropic:anthropic-java:3.16.0` (`AnthropicClient`, `AnthropicOkHttpClient`, `MessageCreateParams`, `Message`) encapsulada atrás da interface `ClaudeAgenteGateway` para que `mvn test` rode 100% offline e sem `ANTHROPIC_API_KEY`.
   - Modelo padrão `claude-haiku-5-5` (configurável por variável de ambiente `ANTHROPIC_MODEL`, aceitando `claude-sonnet-5-5`).
   - **Raciocínio e `max_tokens`:** No `claude-haiku-5-5` o raciocínio consome `max_tokens` se ativo. Desligaremos o raciocínio estendido (ou configuraremos `effort` baixo conforme assinatura exata das classes de `MessageCreateParams.Builder` no JAR `3.16.0` — não detalhada no `README.md` do repositório) **e** usaremos `maxTokens = 1024` (prestador) / `800` (portal), controlando concisão pelo *system prompt*.
   - **Motivos de parada (`StopReason`):** Checagem obrigatória antes de ler o conteúdo. Quando `MAX_TOKENS` ou `REFUSAL`, devolver mensagem amigável sem executar ação truncada (coberto por teste automatizado).

2. **Regra Única de Telefone e Migração de Dados:**
   - **Diagnóstico antes da migração:** Consultas `SELECT` somente leitura entregues para execução manual pelo usuário no SQL Editor do Supabase. Se houver duplicados por conta, aguardar decisão humana (zero exclusão ou unificação silenciosa).
   - **Normalização única (`TelefoneUtils` + `BaseJavaMigration`):** Sem SQL duplicado entre Postgres e H2. A migração de dados `db.migration.V3__normalizar_telefones_clientes` (`BaseJavaMigration` do Flyway) chama diretamente `TelefoneUtils` para normalizar telefones válidos (`10–11` dígitos com DDD `[1-9][1-9]` → `+55...`; `12–13` iniciando em `55` → `+55...`, tratando zero inicial de operadora `0XX`). Telefones impossíveis de normalizar (sem DDD/curtos) são mantidos com `TRIM` sem quebrar a migração nem descartar dados.
   - **Unicidade compatível com H2:** Migração SQL `V4__uk_cliente_usuario_telefone.sql` aplica apenas o DDL `CONSTRAINT uk_cliente_usuario_telefone UNIQUE (usuario_id, telefone)`. Se um telefone já existir na conta com `ativo = false`, `ClienteService` reativa (`ativo = true`) mantendo o mesmo `id` e histórico; `resolverOuCriarCliente` delega para o mesmo método sem duplicar.

3. **E-mail de Clientes:**
   - Coluna `cliente.email` permanece `NULL`-able no banco (sem inventar e-mails para clientes antigos; legados sem e-mail não recebem e-mail nem acessam o portal até atualização).
   - API exige `@NotBlank @Email` para todos os cadastros novos e edições (`ClienteRequest` e `NovoClienteRapidoRequest`), com ajuste simultâneo nas telas de Clientes e Cadastro Rápido do modal.

4. **Conflito de Horário, Concorrência e Encaixe Manual:**
   - Lock pessimista por prestador (`@Lock(LockModeType.PESSIMISTIC_WRITE)` em `UsuarioRepository.findByIdForUpdate(usuarioId)`) serializa gravações simultâneas no mesmo prestador (Postgres e H2).
   - Bloqueio `409 Conflict` (com lista de conflitos + sugestões de horários livres na janela `hora_abertura`–`hora_fechamento`, padrão `08:00–19:00`) é o padrão em **`criar`, `atualizar`, `reagendar` e `reabrir`**.
   - O campo `permitirConflito` existe **exclusivamente** nos endpoints/DTOs manuais do prestador (`/api/agendamentos/**`). Modal de agendamento, `AgendaComponent` (`reabrirManual`/Desfazer) e `DashboardComponent` (Desfazer) tratam o `409` exibindo o conflito e oferecendo **"Confirmar mesmo com conflito"**. DTOs do portal e tools da IA **não possuem** esse campo.

5. **Fila de Avisos (Outbox), Evolution API e E-mail:**
   - **Transação e envio:** Os registros `PENDENTE` em `notificacao_envio` são gravados **na mesma transação** do agendamento, com chave única `(agendamento_id, sequencia_evento, canal, destinatario_tipo)` (onde `sequencia_evento` incrementa a cada criação/alteração/reagendamento/cancelamento, garantindo novos avisos quando reagendado múltiplas vezes). O disparo ocorre **somente após o commit** (`@TransactionalEventListener(phase = AFTER_COMMIT)`).
   - **Limite conhecido (*at-least-once*):** Se a Evolution API/SMTP entregar a mensagem mas a resposta HTTP sofrer *timeout* antes de gravarmos `ENVIADO`, uma nova tentativa poderá duplicar o envio. Mitigamos limitando a no máximo `3` tentativas com *backoff* exponencial e exibindo o status de envio para o prestador.
   - **Evolution API:** No MVP, 1 número/instância única do sistema envia para cliente e prestador, atrás de `WhatsAppGateway` já preparado para receber instância por prestador no futuro. Docker Compose com tags fixadas (`evolution-api`, `evolution-postgres` próprio, `evolution-redis` e `mailpit`). Se o número desconectar/for banido, o agendamento salva normalmente, os e-mails seguem sendo enviados e o status `FALHA` fica visível ao prestador. Endpoint de teste isolado restrito a `@Profile("dev")`.

6. **Segurança do Token JWT, OTP e Anti-Abuso no Portal Público:**
   - **JWT segregado por papel e audiência:** Token do portal carrega claim `tipo = "CLIENTE"` (com `clienteId` + `usuarioId`) e audiência própria (`aud = "agenda-facil-portal"`). Tokens sem esse claim (e sem audiência do portal) continuam valendo como `USUARIO` (`ROLE_USUARIO`) sem deslogar sessões atuais. `JwtAuthenticationFilter` atribui `ROLE_CLIENTE` ou `ROLE_USUARIO` conforme o claim. `SecurityConfig` exige `ROLE_CLIENTE` em `/api/portal/**` e `ROLE_USUARIO` nas demais rotas autenticadas `/api/**`.
   - **OTP seguro e anti-enumeração:** Código de 6 dígitos por e-mail salvo com **HMAC-SHA256 (segredo do servidor)** ou **BCrypt** (nunca SHA-256 puro), validade `10 min`, máx. `5` tentativas, reenvio `60 s`, limites `3`/15 min por e-mail e `10`/15 min por IP, resposta idêntica exista ou não o e-mail, criação do `Cliente` **somente após** validar o código e **mensagem genérica** em conflitos de telefone no portal (nunca exibir `"Este telefone já pertence a <nome>"` para visitantes).
   - **Controle de custo:** Limite por cliente (`12` msgs/15 min, `30` msgs/dia), **teto diário por prestador no portal** (`100` msgs/dia somando todos os clientes da conta), histórico máx. de `8` msgs, `500` chars por mensagem, conjunto restrito de tools para `ROLE_CLIENTE` (sem busca/cadastro de outros clientes) e aviso curto de privacidade sobre processamento por IA na tela pública.

---

## Checklist dos 8 Blocos

- [x] **Passo 0:** Branch `feature/ia-agendamento-notificacoes` criada e plano movido para `docs/ia-agendamento-notificacoes.md`.
- [x] **Bloco 1 — Telefone (diagnóstico Supabase, `BaseJavaMigration` `V3`, `UNIQUE` `V4` e reativação)**
  - *Status:* Implementado e validado em 2026-12-02 (`mvn test`: 30/30). `TelefoneUtils` (E.164 `+55`), migração Java `V3__normalizar_telefones_clientes`, `V4__uk_cliente_usuario_telefone.sql`, reativação de cliente inativo em `ClienteService.criar`, `buscarOuCriarOuReativarRapido` no agendamento rápido, busca por telefone com máscara e `409` para `DataIntegrityViolationException`. Commit aprovado pelo usuário.
  - *Pendência antes do merge na `main`:* confirmar no Supabase que nenhuma conta tem 2+ clientes cujo telefone vira o mesmo valor **após a normalização** (senão a `V4` falha no deploy). Consulta somente leitura que reproduz a regra do `TelefoneUtils` (rodar manualmente no SQL Editor; resultado vazio = seguro):
    ```sql
    WITH d AS (
      SELECT id, usuario_id, telefone, regexp_replace(telefone, '[^0-9]', '', 'g') AS dig
      FROM cliente
    ), n AS (
      SELECT id, usuario_id, telefone,
             CASE WHEN dig ~ '^0[1-9][1-9][0-9]{8,9}$' THEN substr(dig, 2) ELSE dig END AS dig2
      FROM d
    ), norm AS (
      SELECT id, usuario_id,
             CASE
               WHEN dig2 ~ '^[1-9][1-9](9[0-9]{8}|[2-9][0-9]{7})$'   THEN '+55' || dig2
               WHEN dig2 ~ '^55[1-9][1-9](9[0-9]{8}|[2-9][0-9]{7})$' THEN '+' || dig2
               ELSE trim(telefone)
             END AS tel_norm
      FROM n
    )
    SELECT usuario_id, tel_norm, count(*) AS qtd, array_agg(id ORDER BY id) AS ids_cliente
    FROM norm
    GROUP BY usuario_id, tel_norm
    HAVING count(*) > 1
    ORDER BY qtd DESC;
    ```
  - *Teste:* `cd backend && mvn test` (cobrindo `TelefoneUtils`, migração Java `V3` + `V4` no H2, unicidade, reativação de inativo e `resolverOuCriarCliente`).
- [x] **Bloco 2 — E-mail obrigatório nos cadastros novos (API + Frontend)**
  - *Escopo:* `@NotBlank @Email` em `ClienteRequest` e `NovoClienteRapidoRequest` (`cliente.email` segue nullable no banco para legados); ajuste em `clientes.component.ts`, `agendamento-modal.component.ts`, seed e testes.
  - *Status:* Implementado e validado em 2026-12-02 (backend `mvn test`: 32/32; frontend `npm run build` OK e `ng test`: 9/9). E-mail obrigatório e gravado em minúsculas; no cadastro rápido, se o telefone já pertencer a um cliente ativo com nome diferente, retorna `409 Conflict` sem alterar o cadastro existente; quando o nome coincide (sem diferenciar maiúsculas, acentos e espaços extras), reaproveita o cliente e só preenche o e-mail se estiver vazio (cliente que já tem e-mail não é sobrescrito). Frontend: campo e-mail obrigatório em Clientes e no Cadastro Rápido do modal, telefone exibido como `(11) 99812-3401`, e o modal reconhece cliente existente quando telefone normalizado e nome coincidem. Sem migração nova. Commit aprovado pelo usuário.
  - *Teste:* `cd backend && mvn test` + `cd frontend && npm run build && npm test`.
- [ ] **Bloco 3 — Bloqueio de conflito, concorrência, horários livres e telas manuais (`Modal`, `Agenda`, `Dashboard`)** *(Substituído → absorvido pelo **SaaS-2** em `docs/saas-agenda-facil.md`)*
  - *Escopo:* `V5__usuario_horario_atendimento.sql` (`08:00–19:00` editável); lock `PESSIMISTIC_WRITE` por prestador + `409 Conflict` padrão com sugestões de horários livres em `criar`, `atualizar`, `reagendar` e `reabrir`; `permitirConflito` explícito apenas nas rotas do prestador, tratado no Modal, Agenda (`reabrir`) e Dashboard (`reabrir`).
  - *Teste:* `cd backend && mvn test` (incluindo teste concorrente multi-thread) + `cd frontend && npm run build && npm test`.
- [ ] **Bloco 4 — Notificações: fila Outbox transacional (`AFTER_COMMIT`), WhatsApp e E-mail** *(Substituído → movido para o **SaaS-5** em `docs/saas-agenda-facil.md`)*
  - *Escopo:* `V6__notificacoes_outbox.sql` + `V7__rls_notificacoes_outbox.sql` (`telefone_whatsapp` em `usuario`, `sequencia_notificacao` em `agendamento`, tabela `notificacao_envio`); `docker-compose.yml` com tags fixadas (`evolution-api`, `evolution-postgres`, `evolution-redis`, `mailpit`); `WhatsAppGateway` + `EmailGateway` + retry limitado (`3x`) + status visível ao prestador + endpoint `@Profile("dev")`.
  - *Teste:* `cd backend && mvn test` + teste isolado real em `dev` nos 2 WhatsApps e nos 2 e-mails (`http://localhost:8025`).
- [ ] **Bloco 5 — Agente Claude só para o prestador logado (Backend)** *(Substituído → unificado no **SaaS-4** em `docs/saas-agenda-facil.md`)*
  - *Escopo:* `V8__ia_prestador_propostas_idempotencia.sql` + `V9__rls_ia_prestador.sql`; SDK `com.anthropic:anthropic-java:3.16.0` atrás de `ClaudeAgenteGateway` (thinking desligado/effort baixo, `maxTokens = 1024`, histórico `10` msgs, tratamento e teste de `MAX_TOKENS`/`REFUSAL`); `Idempotency-Key`, propostas com confirmação única e tools tipadas de `ROLE_USUARIO`.
  - *Teste:* `cd backend && mvn test` (100% offline sem chave de API).
- [ ] **Bloco 6 — Tela de chat do prestador (Frontend)** *(Substituído → unificado no **SaaS-4** em `docs/saas-agenda-facil.md`)*
  - *Escopo:* Gaveta de Chat IA no `shell.component.ts` com `Idempotency-Key`, cartões de confirmação anti-clique duplo e atualização reativa da agenda/clientes.
  - *Teste:* `cd frontend && npm run build && npm test` + validação manual em `http://localhost:4200`.
- [ ] **Bloco 7 — Portal do cliente final: JWT segregado, login OTP por e-mail, limites e tela pública** *(Substituído → movido para o **SaaS-6** em `docs/saas-agenda-facil.md`)*
  - *Escopo:* `V10__portal_cliente_otp_limites.sql` + `V11__rls_portal_cliente.sql`; `JwtService`/`JwtAuthenticationFilter`/`SecurityConfig` segregando `ROLE_CLIENTE` (`aud` própria, teste obrigatório `403` em `/api/clientes`, `/api/agendamentos` e `/api/configuracoes`); OTP com HMAC-SHA256/BCrypt criando `Cliente` só após validar; teto diário por prestador (`100`) e por cliente (`30`); tools exclusivas de `ROLE_CLIENTE` e rota `/portal/:slug` com aviso de privacidade.
  - *Privacidade / Mensagem genérica:* o portal do cliente **não pode** usar a mensagem `"Este telefone já pertence a <nome>"`, porque revelaria o nome de outro cliente a um visitante; lá a mensagem de conflito de telefone precisa ser genérica, sem expor dados de terceiros (fluxo próprio do portal, nunca reutilizando a mensagem interna do prestador).
  - *Teste:* `cd backend && mvn test` + `cd frontend && npm run build && npm test` + teste manual em `/portal/...`.
- [ ] **Bloco 8 — Testes ponta a ponta, `.env.example` e checklist de produção** *(Substituído → incorporado e expandido no **SaaS-8** em `docs/saas-agenda-facil.md`)*
  - *Escopo:* E2E completo (duplicidade, tentativa de acesso cruzado entre contas/clientes, limites do portal, queda do WhatsApp), revisão `.env.example` e guia de produção.
  - *Teste:* `cd backend && mvn test` + `cd frontend && npm run build && npm test` + conferência de `git status`.
