# Agenda Fácil

Sistema web **Mobile-First** de gestão de agenda, fila de espera, contatos comerciais e clientes voltado para profissionais autônomos (barbeiros, médicos, dentistas, personal trainers, consultores e empreendedores).

Cada profissional possui isolamento completo de dados (`usuario_id`), fuso horário configurável (padrão `America/Sao_Paulo`) e personalização do rótulo de atendimento (**Cliente**, **Paciente** ou **Aluno**) refletida em toda a interface.

---

## Stack Tecnológica

- **Backend:** Java 21, Spring Boot 3.4, Spring Data JPA, Spring Security (JWT Stateless), Bean Validation, Flyway, PostgreSQL 16
- **Frontend:** Angular 19 (100% Standalone Components + Signals) e Tailwind CSS
- **Infraestrutura local:** Docker Compose (`postgres:16-alpine`)
- **Testes:** JUnit 5 + Mockito + Spring Boot MockMvc (Backend) e Jasmine/Karma (Frontend)

---

## Como Rodar o Projeto Localmente

### Pré-requisitos
- **Docker** e **Docker Compose**
- **Java 21** e **Maven 3.9+**
- **Node.js 20+** e **npm**

### 1. Subir o Banco de Dados (PostgreSQL)

Na raiz do projeto:

```bash
docker compose up -d
```

> **Nota sobre a porta:** por padrão, o `docker-compose.yml` expõe o PostgreSQL na porta **`5438`** do host (`5438:5432`) para evitar conflito caso você já tenha outro PostgreSQL local rodando na porta `5432`. Você pode alterar via variável `DB_PORT` se preferir.

### 2. Rodar o Backend (Spring Boot)

Em um terminal:

```bash
cd backend
mvn spring-boot:run
```

A API subirá em `http://localhost:8080`. No perfil padrão (`dev`), o Flyway cria automaticamente as tabelas e índices (`V1__init_schema.sql`) e o `DemoDataSeeder` popula o banco com os dados de demonstração.

### 3. Rodar o Frontend (Angular)

Em outro terminal:

```bash
cd frontend
npm install
npm start
```

Acesse no navegador: **`http://localhost:4200`** (o proxy de desenvolvimento redireciona `/api` automaticamente para `http://localhost:8080`).

---

## Login do Usuário de Demonstração (Perfil `dev`)

| Campo | Valor |
| :--- | :--- |
| **Negócio** | Barbearia Navalha de Ouro |
| **E-mail** | `demo@agendafacil.com` |
| **Senha** | `demo123` |

Na tela de login, você também pode clicar diretamente no botão **"Usar conta de demonstração (demo@agendafacil.com)"** para entrar com um clique.

O seed inclui:
- **10 clientes** e **3 serviços** (*Corte Degradê*, *Barba Completa com Toalha Quente*, *Combo Corte + Barba*);
- Agendamentos distribuídos em **hoje** (incluindo horário já passado com selo *"aguardando baixa"* e próximos horários), nos demais dias **desta semana** e nas **3 semanas seguintes** (*Fila de espera*);
- Histórico de agendamentos **concluídos** e **desmarcados** (com motivo);
- **2 agendamentos sem baixa** de semanas passadas (acionando o alerta no Dashboard);
- **20 contatos** distribuídos entre o mês atual e o mês anterior nos três status (`PENDENTE`, `CONCLUIDO`, `MAL_SUCEDIDO`), incluindo pendentes antigos.

---

## Executando os Testes Automatizados

### Backend (JUnit 5 + Mockito + MockMvc)
```bash
cd backend
mvn test
```

Cobre:
1. Cálculo de semana vs. fila de espera respeitando o fuso horário do usuário (`domingo 23:59` permanece na semana atual; `segunda 00:00` entra na fila de espera);
2. Isolamento multi-tenant entre profissionais (acesso a recursos de outro usuário retorna `404 Not Found`);
3. Contagem mensal de contatos por status e cálculo da taxa de sucesso (`concluídos / (concluídos + mal-sucedidos)`);
4. Máquina de estados do agendamento (`concluir` e `desmarcar` exigem `AGENDADO`, e `reabrir` restaura `AGENDADO` para o botão *"Desfazer"*).

### Frontend (Build + Testes Unitários)
```bash
cd frontend
npm run build
npm test
```

---

## Lista de Endpoints da API REST

Todos os endpoints (exceto `/api/auth/**`) exigem cabeçalho `Authorization: Bearer <token_jwt>`.

### Autenticação
| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `POST` | `/api/auth/cadastro` | Cadastra novo profissional e retorna token JWT + dados do usuário |
| `POST` | `/api/auth/login` | Autentica por e-mail/senha e retorna token JWT + dados do usuário |

### Dashboard
| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard/resumo` | Resumo completo: agenda de hoje, restantes na semana, fila, balanço do mês, alertas e gráfico de 6 meses |

### Agendamentos
| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/agendamentos/semana` | Agendamentos `AGENDADO` de segunda `00:00` a domingo `23:59` (fuso do usuário), agrupados pelos 7 dias |
| `GET` | `/api/agendamentos/fila` | Agendamentos `AGENDADO` a partir da próxima segunda `00:00`, agrupados por semana |
| `GET` | `/api/agendamentos/historico` | Histórico paginado (`?status=CONCLUIDO\|DESMARCADO&de=&ate=&busca=&page=0&size=10`) |
| `GET` | `/api/agendamentos/sem-baixa` | Agendamentos de semanas anteriores que permaneceram `AGENDADO` |
| `GET` | `/api/agendamentos/conflitos` | Verifica conflitos de horário no intervalo (`?data=&horario=&duracaoMinutos=&ignorarId=`) |
| `POST` | `/api/agendamentos` | Cria agendamento (aceita `clienteId` ou `novoCliente { nome, telefone }` na mesma chamada) |
| `PUT` | `/api/agendamentos/{id}` | Atualiza dados de um agendamento |
| `PATCH` | `/api/agendamentos/{id}/concluir` | Marca um agendamento `AGENDADO` como `CONCLUIDO` |
| `PATCH` | `/api/agendamentos/{id}/desmarcar` | Marca um agendamento `AGENDADO` como `DESMARCADO` (com `motivoCancelamento` opcional) |
| `PATCH` | `/api/agendamentos/{id}/reagendar` | Reagenda para nova data/horário mantendo o mesmo registro e status `AGENDADO` |
| `PATCH` | `/api/agendamentos/{id}/reabrir` | Reabre agendamento `CONCLUIDO`/`DESMARCADO` de volta para `AGENDADO` (ação *"Desfazer"*) |

### Contatos do Mês
| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/contatos` | Lista contatos do mês (`?mes=AAAA-MM&status=PENDENTE\|CONCLUIDO\|MAL_SUCEDIDO`) |
| `GET` | `/api/contatos/resumo` | Contadores do mês, taxa de sucesso e total de pendentes antigos (`?mes=AAAA-MM`) |
| `GET` | `/api/contatos/pendentes-antigos` | Lista contatos `PENDENTE` de meses anteriores ao atual |
| `POST` | `/api/contatos` | Cria novo contato |
| `PUT` | `/api/contatos/{id}` | Edita contato existente |
| `PATCH` | `/api/contatos/{id}/status` | Altera rapidamente o status (`PENDENTE`, `CONCLUIDO`, `MAL_SUCEDIDO` + `motivoInsucesso`) |

### Clientes, Serviços e Configurações
| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/clientes` | Lista clientes ativos com filtro opcional (`?busca=`) |
| `GET` | `/api/clientes/{id}` | Detalhes do cliente + histórico completo de agendamentos |
| `POST` | `/api/clientes` | Cadastra novo cliente |
| `PUT` | `/api/clientes/{id}` | Atualiza cliente |
| `DELETE` | `/api/clientes/{id}` | Remove ou inativa cliente (preservando histórico caso possua agendamentos) |
| `GET` | `/api/servicos` | Lista serviços (`?apenasAtivos=true\|false`) |
| `POST` | `/api/servicos` | Cadastra novo serviço |
| `PUT` | `/api/servicos/{id}` | Atualiza serviço |
| `DELETE` | `/api/servicos/{id}` | Remove ou inativa serviço |
| `GET` | `/api/configuracoes` | Obtém configurações do profissional e do negócio |
| `PUT` | `/api/configuracoes` | Atualiza nome, nome do negócio, fuso horário e rótulo (`CLIENTE`, `PACIENTE`, `ALUNO`) |


---

## Deploy em Produção (Supabase + Render/Railway + Vercel)

### 1. Banco de Dados no Supabase (PostgreSQL)
1. Crie um projeto no [Supabase](https://supabase.com/dashboard) (recomendado: região **South America — São Paulo `sa-east-1`**).
2. Copie a string de conexão do **Session Pooler** (porta `5432`, compatível com IPv4 e com os *advisory locks* do Flyway):
   - `DB_URL`: `jdbc:postgresql://aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require`
   - `DB_USER`: `postgres.<SEU_PROJECT_REF>`
   - `DB_PASSWORD`: senha definida na criação do projeto
3. Ao subir o backend com `SPRING_PROFILES_ACTIVE=prod`, o Flyway executa automaticamente:
   - `V1__init_schema.sql` (tabelas, constraints e índices compostos);
   - `V2__enable_rls_security.sql` (ativa **Row-Level Security** e revoga acesso das roles `anon` e `authenticated`, blindando a Data API pública do Supabase).

### 2. Backend Java 21 (Render ou Railway)
O repositório já inclui [backend/Dockerfile](backend/Dockerfile) multi-stage e [application-prod.yml](backend/src/main/resources/application-prod.yml):
1. Crie um **Web Service** (Docker) apontando para a pasta raiz `backend`.
2. Configure as variáveis de ambiente (veja [.env.example](.env.example)):
   - `SPRING_PROFILES_ACTIVE=prod`
   - `DB_URL`, `DB_USER`, `DB_PASSWORD` (do Supabase)
   - `JWT_SECRET` (gere com `openssl rand -base64 48`)
   - `CORS_ALLOWED_ORIGINS` (URL pública do seu frontend, ex.: `https://agenda-facil.vercel.app`)

### 3. Frontend Angular (Vercel)
O repositório já inclui [frontend/vercel.json](frontend/vercel.json) para roteamento SPA:
1. Importe o repositório na [Vercel](https://vercel.com/new) definindo **Root Directory** como `frontend`.
2. Em `frontend/src/environments/environment.prod.ts`, defina `apiBaseUrl` com a URL pública do backend (ou adicione um rewrite de `/api/(.*)` em `frontend/vercel.json` apontando para o seu backend, eliminando preflight CORS).
