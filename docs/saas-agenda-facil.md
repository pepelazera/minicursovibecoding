# Plano Mestre: Transformação SaaS do Agenda Fácil

> **Substitui oficialmente:** [`docs/ia-agendamento-notificacoes.md`](ia-agendamento-notificacoes.md)
>
> **Status atual:** **Bloco 0** mergeado na `main` (`7a586ce`, PR #1) e conferido em produção. **Etapa A em andamento:** consulta de telefones duplicados no Supabase retornou **0 linhas** (`8 clientes em 2 contas`, `flyway_schema_history` com `V1` e `V2`); `main` (`7a586ce`) convergida na `feature/ia-agendamento-notificacoes` com conflitos resolvidos e suíte verde (`mvn test`: 32/32; `npm run build` OK; `ng test`: 12/12). Aguardando `"ok"` para commitar o merge na `feature/ia-agendamento-notificacoes` e subir os Blocos 1–2 para a `main`.
>
> **Ambiente de teste local (temporário):** enquanto a máquina só tiver Java 26, rodar `mvn -f backend/pom.xml test -DargLine="-Dnet.bytebuddy.experimental=true"` (o ByteBuddy do Spring Boot 3.4.3 não suporta Java 26). Não alterar testes nem `pom.xml` por isso; o alvo de produção permanece Java 21. No frontend, `npm test` usa Karma + Chrome; sem Google Chrome instalado, rodar `cd frontend && npm run build && CHROME_BIN="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" npx ng test --watch=false --browsers=ChromeHeadless`.

---

## 1. Regras Inegociáveis de Execução

- **Ambiente exclusivamente local:** Tudo roda apenas no ambiente local (Docker). Nunca ler `.env.supabase.local` e nunca executar comandos contra o banco de produção.
- **Controle de Git e Produção:** Sem `git push`, `git merge` ou deploy sem pedido explícito do usuário (`main` publica em produção e executa Flyway no banco real).
- **Commits sob aprovação:** Commit somente após o `"ok"` explícito do usuário em cada bloco, adicionando **apenas os arquivos daquele bloco** (proibido `git add -A` ou `git add .`; `.agents/` jamais entra em commit).
- **Idioma:** Commits, código, comentários e documentação sempre em **português**.
- **Critério de aceite por bloco:** Ao final de cada bloco, `mvn test`, `npm run build` e `ng test` devem passar verdes, e este arquivo (`docs/saas-agenda-facil.md`) deve ser atualizado com o progresso e resultados. **Exceção do Bloco 0:** como a branch `fix/bugs-producao` nasce da `main` (que ainda não possui `docs/saas-agenda-facil.md`), **não criar nem editar este plano dentro dela**; o progresso do Bloco 0 será registrado aqui na `feature/ia-agendamento-notificacoes` depois que o Bloco 0 terminar.

---

## 2. Mapa de Migração do Plano Antigo (`ia-agendamento-notificacoes.md`)

| Item no plano antigo | Situação / Destino no novo plano |
| --- | --- |
| **Passo 0, Bloco 1 e Bloco 2** (Telefone E.164 `V3`/`V4` e E-mail obrigatório) | Concluídos na branch `feature/ia-agendamento-notificacoes` → sobem para a `main` na **Etapa A** (após checagem manual no Supabase). |
| **Bloco 3** (Bloqueio de conflito, concorrência, horários livres e telas manuais) | Absorvido pelo **SaaS-2 — Agenda por profissional**. |
| **Bloco 4** (Notificações Outbox `AFTER_COMMIT`, WhatsApp e E-mail) | Movido para o **SaaS-5 — Notificações e "Esqueci minha senha"**. |
| **Bloco 5 + Bloco 6** (Agente Claude backend + Tela de chat do prestador) | Unificados no **SaaS-4 — Copiloto IA do prestador com créditos**. |
| **Bloco 7** (Portal do cliente final: JWT segregado, OTP, limites e tela pública) | Movido para o **SaaS-6 — Portal público `/p/:slug`**. |
| **Bloco 8** (Testes E2E, `.env.example` e checklist de produção) | Incorporado e expandido no **SaaS-8 — Landing, LGPD/OWASP e guia de produção**. |

---

## 3. Diretrizes de Arquitetura Consolidadas

1. **Isolamento Multi-Tenant Automático (`@TenantId` Hibernate 6 + Papel real do RLS):**
   - Utilizar `@TenantId` nativo do Hibernate 6 (Spring Boot 3.4) com `CurrentTenantIdentifierResolver`, alimentado pelo `organizacaoId` extraído exclusivamente do token JWT autenticado. Nenhum endpoint aceita `organizacaoId` vindo do cliente.
   - **JWTs legados (anteriores ao SaaS-1, sem `organizacaoId`):** rejeitar obrigatoriamente com **`401 Unauthorized`** forçando novo login (coberto por teste automatizado) — **nunca cair em um tenant padrão nem inferir organização**.
   - **Rotinas sem JWT (`@Scheduled` de Outbox/lembretes e webhook do Asaas):** como não possuem contexto de usuário logado, o tenant deve ser resolvido explicitamente: (i) no webhook do Asaas e no processamento individual de eventos, identificar a `organizacao_id` pelo vínculo validado (`asaas_subscription_id`/`asaas_payment_id` ou registro do item) e executar sob escopo explícito (`TenantContext.executarNoTenant(organizacaoId, ...)`); (ii) nas consultas varredoras sistêmicas de `@Scheduled`, usar SQL nativo explícito filtrado (sem depender do filtro automático da sessão) e processar cada item isoladamente no contexto da sua `organizacao_id`, tudo coberto por testes automatizados.
   - **Consultas nativas:** o `@TenantId` do Hibernate **não** filtra SQL nativo automaticamente; toda consulta nativa exige filtro explícito `organizacao_id = :organizacaoId` e teste dedicado comprovando isolamento.
   - **Papel real do RLS no Supabase:** todas as novas tabelas continuarão com `ENABLE ROW LEVEL SECURITY` e `REVOKE ALL FROM anon, authenticated`. Porém, fica documentado que **o RLS protege apenas a Data API pública do Supabase**: como o backend Java conecta como dono das tabelas, ele ignora o RLS. **Quem garante o isolamento entre empresas é a aplicação** (`@TenantId`, filtros explícitos em SQL nativo e suíte obrigatória de testes Anti-IDOR).

2. **Concorrência por Profissional e Preço Histórico:**
   - Trava pessimista (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) na linha da entidade **`Profissional`** (substituindo a trava na conta inteira). Garante zero *double-booking* no mesmo profissional e execução paralela sem bloqueio entre profissionais diferentes da mesma empresa.
   - A partir do **SaaS-2**, o agendamento passa a gravar `preco_cobrado` (snapshot do preço no momento da criação), preservando o histórico financeiro mesmo quando o preço do serviço for reajustado.

3. **Billing Enxuto via Asaas:**
   - Tabelas `plano_catalogo`, `assinatura`, `fatura_pagamento` e `evento_webhook_pagamento`, com webhook autenticado (`asaas-access-token`) e idempotente por `evento_externo_id`.
   - Pagamento via página/link de cobrança hospedado pelo próprio Asaas (`invoiceUrl`), sem desenhar QR Code PIX customizado na UI do Agenda Fácil por enquanto.
   - Inadimplência suave (`PAST_DUE`): período de tolerância com aviso; após o vencimento da carência, pausa apenas criação de novos agendamentos, IA e disparos automáticos, mantendo leitura da agenda e exportação de dados liberadas.

4. **Créditos IA (Saldo Único Extensível) + Telemetria Realista com Prompt Caching:**
   - No **SaaS-4**, trabalhar com **um único saldo ativo** (franquia mensal do plano; no Trial: **40 créditos com teto de 10/dia**), extrato append-only (`RESERVA → CONFIRMACAO → ESTORNO`) e chamada externa à API da Anthropic **fora** da transação do banco.
   - Modelar `lancamento_credito` e a carteira (ex.: campo `origem_saldo = 'FRANQUIA'`) de forma que o bucket `AVULSO` possa ser acoplado no **SaaS-7** sem refazer o modelo.
   - **Consumo real de tokens, Prompt Caching e LGPD Art. 11:** a estimativa anterior de ~1.200 tokens é baixa para fluxos reais com *tool use*. Uma interação completa soma *system prompt* + JSON Schema das *tools* + histórico + eventual imagem (visão do Claude para prints de conversa) + 2 ou mais chamadas encadeadas (`tool_use` → `tool_result`). É obrigatório ativar **Prompt Caching** nos blocos estáticos (`system` + `tools`), registrar `tokens_entrada`, `tokens_cache_criacao`, `tokens_cache_leitura`, `tokens_saida` e `custo_estimado` por chamada para recalibrar as franquias dos planos com dados reais, **e minimizar os dados enviados à Anthropic** (sem observações clínicas/prontuário e com mascaramento nos logs de telemetria).

5. **Jobs e Lembretes no Railway (Sem Scale-to-Zero):**
   - Enquanto houver jobs periódicos de lembretes e reprocessamento de Outbox, o backend no **Railway** **não** pode operar com *scale-to-zero* (dormência desligaria os agendadores).
   - **Solução proposta para o Railway:** manter o serviço Spring Boot sempre ativo (`sleepApplication = false`) executando `@Scheduled` coordenado diretamente no PostgreSQL via **`SELECT ... FOR UPDATE SKIP LOCKED`** (ou `ShedLock` via JDBC), garantindo execução única mesmo com múltiplas réplicas e sem exigir infraestrutura adicional (como Redis). Como alternativa futura de separação de custos, um *Railway Cron Service* pode acionar um endpoint interno autenticado por segredo compartilhado.

---

## 4. Ordem das Entregas e Checklist

- [x] **Bloco 0 — Bugs de produção** *(branch `fix/bugs-producao` a partir da `main`, PR pequeno, sem migração Flyway; não criar nem editar `docs/saas-agenda-facil.md` dentro dela — registrar a conclusão aqui na `feature/ia-agendamento-notificacoes` após o término)*
  - *Status:* Concluído, validado e commitado em `fix/bugs-producao` (`c11adc9`) em 2026-12-04 (`mvn test`: 7/7; `npm run build` OK; `ng test`: 6/6).
  - **`/login`:** botão *"Usar conta de demonstração"* restrito a `!environment.production` (`dev`), spinner SVG inline alinhado no botão *Entrar* e bolinha do cursor ocultada sobre controles interativos.
  - **Mobile (`390px`) e Tablet (`~768px`):** botão *"Sair da conta"* adicionado no header mobile, rótulos *Cliente / Paciente / Aluno* sem truncamento em `/configuracoes`, SVGs laterais de `/boas-vindas` ajustados para não sobrepor o conteúdo em `~768px` e indicador visual com fade + seta `›` nas abas horizontais de `/agenda`.
  - **Modo noturno:** contraste corrigido em `/configuracoes` (*+ Novo serviço*, seletor ativo, *Editar*, *Remover*, *Reativar*, *Sair da conta* mobile), `/dashboard` (cards pastel de *Contatos do mês* e banners/pílulas), `/agenda` e `styles.css`.
  - **Modal de novo agendamento e acessibilidade:** estados de *"Carregando..."* antes de abrir os selects de Cliente/Serviço (sem alterações conflituosas com a `feature/ia-agendamento-notificacoes`) e `aria-label` em todos os botões de ícone; novos testes adicionados em `app.spec.ts`.

- [ ] **Etapa A — Convergência e subida dos Blocos 0, 1 e 2 para a `main` (Decisão e comando do usuário)**
  - *Progresso atual (2026-12-04):*
    - **Passo 1 concluído:** PR #1 (`fix/bugs-producao`) mergeado na `main` (`7a586ce`) e validado em produção pelo usuário.
    - **Consulta Supabase concluída:** **0 linhas** duplicadas (`8 clientes em 2 contas`; `flyway_schema_history` em produção apenas com `V1` e `V2`).
    - **Passo 2 concluído (aguardando `"ok"` para commit):** `main` (`7a586ce`) convergida em `feature/ia-agendamento-notificacoes`, conflitos resolvidos em `agendamento-modal.component.ts` e `clientes.component.ts` preservando Bloco 0 + Blocos 1–2, e suíte completa validada (`mvn test`: 32/32; `npm run build` OK; `ng test`: 12/12).
    - **Pendente:** `"ok"` do usuário para commitar o merge na `feature/ia-agendamento-notificacoes` e posterior subida para a `main` (Passo 3).
  - O usuário executa manualmente no SQL Editor do Supabase a consulta somente leitura de telefones duplicados normalizados:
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
  - **Ordem obrigatória dos merges (sempre mediante pedido explícito do usuário — o agente nunca faz merge na `main` sozinho):**
    1. Primeiro, `fix/bugs-producao` entra na `main`;
    2. Depois, a `main` atualizada é mergeada na `feature/ia-agendamento-notificacoes`, os conflitos (ex.: `agendamento-modal.component.ts`, `clientes.component.ts`) são resolvidos lá e a suíte completa (`mvn test`, `npm run build`, `ng test`) roda verde;
    3. Só então (com a consulta de telefones duplicados acima retornando vazia no Supabase) a `feature/ia-agendamento-notificacoes` sobe para a `main`.
  - **Regra obrigatória:** a branch do SaaS (`feature/saas-multitenant`) nasce **sempre da `main`** após essa etapa, nunca de uma branch não mergeada.

- [ ] **SaaS-1 — Multiempresa, papéis e equipe** *(branch `feature/saas-multitenant` a partir da `main`)*
  - *Expand & backfill* via Flyway: cada `usuario` existente gera automaticamente 1 `organizacao`, 1 vínculo `OWNER` em `membro_organizacao` e 1 `profissional`; migrar unicidade de telefone de `usuario_id` para `(organizacao_id, telefone)`.
  - Isolamento automático com `@TenantId` do Hibernate 6 alimentado pelo JWT (`organizacaoId` nunca aceito do cliente); queries nativas com filtro explícito e teste dedicado.
  - **JWT legado (sem `organizacaoId`):** tokens emitidos antes do SaaS-1 são rejeitados com **`401 Unauthorized`**, forçando novo login (coberto por teste; nunca cair em tenant padrão).
  - **Rotinas sem JWT (`@Scheduled` e webhook do Asaas):** resolver tenant explicitamente por item processado (via vínculo validado do registro/webhook em escopo controlado) ou usar SQL nativo explícito filtrado nas varreduras sistêmicas, tudo coberto por testes.
  - RLS habilitado + `REVOKE ALL FROM anon, authenticated` nas novas tabelas (proteção da Data API do Supabase, ciente de que quem isola as empresas é a aplicação).
  - Papéis (`RBAC`): `OWNER`, `RECEPCAO` e `PROFISSIONAL` + tela de gestão de equipe/profissionais no frontend. *(Usuário em várias empresas com troca sem relogar fica fora de escopo por enquanto).*
  - *Testes obrigatórios:* com o token da Empresa A, tentar ler, editar e excluir IDs da Empresa B em **todos** os endpoints de `/api/**`, esperando `404 Not Found`; teste automatizado do backfill; rejeição `401` para JWT sem `organizacaoId`; todos os 32 testes legados verdes + build e testes frontend.

- [ ] **SaaS-2 — Agenda por profissional** *(absorve o antigo Bloco 3)*
  - Trava pessimista (`PESSIMISTIC_WRITE`) por `profissional`, retorno `409 Conflict` com sugestões de horários livres na janela de atendimento, e `permitirConflito` exclusivo nas rotas manuais do prestador (Modal, Agenda e Dashboard).
  - Gravar o preço cobrado (`preco_cobrado`) no agendamento no momento da criação e **criar no Dashboard o KPI de Faturamento previsto vs. concluído (R$)** utilizando `preco_cobrado` (com fallback limpo apenas para registros anteriores à migração).
  - *Testes obrigatórios:* teste multi-thread provando zero *double-booking* no mesmo profissional e paralelismo efetivo entre profissionais distintos + `mvn test` + `npm run build` + `ng test`.

- [ ] **SaaS-3 — Planos e assinatura (caminho mais curto até o primeiro pagante)**
  - Tabelas `plano_catalogo`, `assinatura`, `fatura_pagamento` e `evento_webhook_pagamento` + webhook idempotente do Asaas.
  - Pagamento redirecionando/abrindo a página/link de cobrança do próprio Asaas (sem QR Code PIX desenhado na tela do sistema por enquanto).
  - Trial de 14 dias sem cartão, limite de profissionais ativos por plano e inadimplência suave (`PAST_DUE` preservando leitura e exportação).
  - Página `/precos` simples e objetiva (landing completa com calculadora fica para o **SaaS-8**).
  - Hipótese inicial de preços: **Essencial R$ 49,90/mês | Pro R$ 97,90/mês | Business R$ 197,90/mês**, com desconto no plano anual (ex.: R$ 39,90 / R$ 79,90 / R$ 164,90 eq. mensal).
  - *Validação:* testes do ciclo `TRIALING → ACTIVE → PAST_DUE → CANCELED`, idempotência de webhook e limites de plano + build e testes frontend.

- [ ] **SaaS-4 — Copiloto IA do prestador com créditos** *(unifica os antigos Blocos 5 e 6)*
  - Claude Haiku atrás de `AgenteIaGateway` (testes 100% offline sem chave de API), `Idempotency-Key`, checagem de `StopReason` (`MAX_TOKENS`/`REFUSAL`) e cartões de confirmação única no chat do prestador.
  - Suporte a **texto e imagem** (envio de print de conversa usando a visão nativa do Claude). Áudio e Gemini ficam fora do escopo.
  - Créditos com **um saldo só** inicialmente (franquia mensal do plano), extrato append-only (`RESERVA → CONFIRMACAO → ESTORNO`) e chamada externa à IA fora da transação de banco, já modelado para aceitar saldo avulso no **SaaS-7** sem refazer o schema.
  - Trial: **40 créditos** com **teto de 10 por dia**. Saldo insuficiente retorna `402 Payment Required` e abre modal de upgrade.
  - Ativar **prompt caching** e gravar `tokens_entrada`, `tokens_cache_criacao`, `tokens_cache_leitura`, `tokens_saida` e custo real de cada chamada para recalibrar as franquias dos planos com base nos dados coletados.
  - **LGPD Art. 11 (Minimização de dados na IA):** enviar à Anthropic apenas os dados estritamente necessários para a ação de agenda/atendimento, **nunca enviando observações clínicas ou prontuário**, e mascarar dados pessoais/sensíveis nos logs e registros de telemetria.
  - *Validação:* testes offline (incluindo `402`, `MAX_TOKENS`, `REFUSAL`, estorno em falha, idempotência e minimização/mascaramento de dados sensíveis) + build e testes frontend.

- [ ] **SaaS-5 — Notificações e "Esqueci minha senha"** *(absorve o antigo Bloco 4)*
  - Fila Outbox `AFTER_COMMIT` iniciando por **E-mail** (notificações de agendamento + fluxo completo de **"Esqueci minha senha"** com token criptográfico de uso único, hash em banco e validade curta).
  - Estratégia de execução contínua no **Railway** (sem *scale-to-zero* enquanto houver jobs, usando `@Scheduled` + `SELECT ... FOR UPDATE SKIP LOCKED` no Postgres).
  - **Ponto de decisão obrigatório antes de codar WhatsApp:** apresentar ao usuário comparação detalhada entre **Meta WhatsApp Cloud API Oficial** (templates, janela de 24h, custo por mensagem de utilidade no Brasil, risco isolado) e **Evolution API via WhatsApp Web** (risco de banimento em massa quando um número é compartilhado entre várias empresas) e aguardar a decisão do usuário. Campanhas de reativação não entram agora.
  - *Validação:* testes transacionais de Outbox/e-mail/reset de senha + teste manual local no Mailpit (`http://localhost:8025`) + build e testes frontend.

- [ ] **SaaS-6 — Portal público `/p/:slug`** *(absorve o antigo Bloco 7)*
  - JWT segregado (`ROLE_CLIENTE` com `aud` própria), OTP por e-mail com `HMAC-SHA256`, rate limits por IP e por e-mail, mensagem genérica em conflito de telefone (nunca revelando nome de outro cliente), teto diário configurável de créditos por empresa e teste obrigatório de `403 Forbidden` para `ROLE_CLIENTE` em todas as rotas internas.
  - Entrega em 2 passos: **1º** agendamento visual em 3 toques (Serviço → Profissional → Horário); **2º** assistente IA do portal na sequência (no mesmo bloco ou em sub-etapa dedicada).
  - *Validação:* testes de segurança JWT/OTP/rate limit + build e testes frontend + validação manual em `/p/...`.

- [ ] **SaaS-7 — Monetização extra** *(condicional — só entra se o uso real no SaaS-4 justificar)*
  - Bucket de **saldo avulso** (sem expiração) + pacotes pré-pagos via PIX (ticket mínimo **R$ 29,90** para preservar margem frente à taxa fixa do PIX no Asaas) + programa de indicação com bônus de créditos. Decisão baseada nos dados reais de consumo e telemetria coletados a partir do **SaaS-4**.

- [ ] **SaaS-8 — Landing, LGPD/OWASP e guia de produção** *(absorve e expande o antigo Bloco 8)*
  - Landing page comercial com calculadora de retorno, rate limiting global/por rota, checklist OWASP, `.env.example` revisado e guia completo de produção (Railway + Supabase + Asaas + Vercel).
  - **LGPD e Dados Sensíveis de Saúde (Art. 11 da LGPD):** clínicas médicas, odontológicas e de psicologia (`rotulo_cliente = PACIENTE`) lidam com dados relativos à saúde (o próprio vínculo com especialidades/serviços configura dado sensível). Implementar avisos e termos adequados de controlador/operador, exportação de dados do titular e fluxo de anonimização/exclusão *(a minimização de envio à IA e o mascaramento em telemetria já entram no SaaS-4)*.
  - *Validação:* suíte completa (`mvn test` + `npm run build` + `ng test`), scripts de auditoria de segurança e revisão de `git status`.

---

## 5. Fora do Escopo por Enquanto

- **White-label** (remoção total de marca e domínio próprio do cliente);
- **Comissões** de profissionais e repasses financeiros internos;
- **Campanhas ativas de reativação** de clientes inativos (via WhatsApp ou e-mail);
- **Troca de organização sem relogar** para usuários vinculados a múltiplas empresas;
- **Transcrição de áudio e integração com Gemini / Multi-LLM**;
- **SSR** (Server-Side Rendering no Angular).
