# HelpDesk

Portal interno da empresa com **notícias** e **pedidos de ajuda (tickets) em tempo real**, com três tipos de acesso: funcionários, suporte e administração.

- **Frontend** estático (HTML, CSS e JavaScript sem frameworks) alojado na **Vercel**
- **Base de dados, autenticação e tempo real** no **Supabase** (Postgres com **Row Level Security**)
- **2 funções de servidor** na Vercel para as operações que precisam da chave secreta (criar contas, redefinir e alterar palavras-passe)

---

## Funcionalidades

| Cargo | O que vê / pode fazer |
|---|---|
| **Funcionário** | Portal com as notícias + botão de ajuda para abrir pedidos e conversar com o suporte em tempo real |
| **Suporte** | Painel próprio: "Por atender", "Atribuídos a mim", "Todos em aberto", "Fechados"; atender, responder, transferir, fechar (com motivo) e reabrir pedidos |
| **Administrador** | Criar contas, definir o cargo de cada conta, criar/editar cargos e permissões, publicar notícias com imagem |

Em cada pedido aparece:
- **quem o abriu e a que horas**;
- **quem o está a atender e desde quando** (ou "A aguardar atendimento");
- **o autor, a data e a hora de cada mensagem**;
- ao fechar, **o motivo** (escolhido numa lista), a observação e quem fechou.

Outros detalhes: mensagens não lidas assinaladas, tema claro/escuro, funciona em telemóvel, palavra-passe obrigatória no primeiro acesso.

## Arquitetura

```
Browser (public/)  ──supabase-js──►  Supabase
   │                                   ├─ Auth (contas e sessões)
   │                                   ├─ Postgres + RLS (dados e regras)
   │                                   └─ Realtime (atualizações ao vivo)
   │
   └──fetch──►  Vercel /api/*  ──service role──►  Supabase Auth Admin
                 ├─ admin-users.js      criar / editar / desativar contas
                 └─ change-password.js  alterar a própria palavra-passe
```

### Segurança (RLS)

O ficheiro [`supabase/migrations/20261118000000_helpdesk.sql`](supabase/migrations/20261118000000_helpdesk.sql) cria todo o esquema. Os pontos principais:

- **Todas as tabelas têm RLS ativo.** As permissões vêm do cargo da conta (`roles.permissions`).
- Uma conta **desativada** ou que **ainda não mudou a palavra-passe inicial** não tem acesso a nenhum dado.
- **Pedidos e mensagens** não podem ser escritos diretamente: só através de funções (`create_ticket`, `send_message`, `assign_ticket`, `close_ticket`, `reopen_ticket`, `mark_read`) que validam as regras.
- Um funcionário só vê **os seus** pedidos; o suporte vê todos.
- **Notícias** só podem ser escritas por quem tem `news.manage`; o autor e as datas são definidos pela base de dados.
- **Cargos**: só quem tem `roles.manage` os altera. Os cargos base não podem ser apagados; um cargo com contas também não.
- Um _trigger_ garante que existe **sempre pelo menos um administrador ativo**.
- **Contas** só são criadas/alteradas pelas funções da Vercel (com a _service role_, que nunca chega ao browser). Ninguém pode alterar o próprio cargo nem desativar-se. Desativar uma conta ou redefinir a palavra-passe termina as sessões dessa conta.

### Permissões

| Permissão | Efeito |
|---|---|
| `news.view` — Ver notícias | Separador **Portal** |
| `tickets.create` — Abrir pedidos de ajuda | Botão de ajuda |
| `tickets.handle` — Atender pedidos | Separador **Suporte** |
| `news.manage` — Criar e editar notícias | Administração → Notícias |
| `users.manage` — Criar contas e definir cargos | Administração → Contas |
| `roles.manage` — Criar e editar cargos | Administração → Cargos |

Cargos base: **Funcionário** (`news.view`, `tickets.create`), **Suporte** (`tickets.handle`), **Administrador** (`news.view`, `news.manage`, `users.manage`, `roles.manage`).

---

## Instalação

### 1. Supabase

1. Crie um projeto em <https://supabase.com>.
2. Aplique a migração da base de dados:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-do-projeto>
   npx supabase db push
   ```
   (ou copie o conteúdo do ficheiro SQL para o **SQL Editor** do Supabase e execute.)
3. Em **Authentication → Sign In / Providers**, desative "Allow new users to sign up" (as contas são criadas apenas pelos administradores).

### 2. Variáveis de ambiente

Copie `.env.example` para `.env` e preencha (Supabase → **Project Settings → API Keys**):

| Variável | Onde é usada |
|---|---|
| `SUPABASE_URL` | browser e servidor |
| `SUPABASE_ANON_KEY` | browser e servidor (chave pública; o RLS protege os dados) |
| `SUPABASE_SERVICE_ROLE_KEY` | **só no servidor** (Vercel e `.env` local). Nunca a coloque no código. |

### 3. Primeiro administrador

```bash
npm install
npm run create-admin -- admin "Administrador"
```

Mostra a palavra-passe inicial **uma única vez**. No primeiro acesso é pedida uma nova.

### 4. Desenvolvimento local

```bash
npm run dev
```

Abre em <http://localhost:8282> (usa o projeto Supabase configurado no `.env`).

### 5. Publicar na Vercel

1. Importe o repositório na Vercel (ou `npx vercel`).
2. Defina as três variáveis de ambiente do passo 2 no projeto da Vercel.
3. A Vercel corre `npm ci` e `node scripts/build.mjs`, que gera `public/config.js` e copia o cliente do Supabase para `public/vendor/`.

---

## Estrutura

```
public/                 frontend (servido pela Vercel)
  index.html
  app.js                aplicação: portal, widget de ajuda, painel de suporte, administração
  styles.css            estilos (tema claro e escuro)
api/                    funções de servidor da Vercel
  _lib/server.js        utilitários partilhados
  admin-users.js        criar/editar contas
  change-password.js    alterar a própria palavra-passe
supabase/migrations/    esquema da base de dados, RLS e funções
scripts/
  build.mjs             gera config.js e copia o supabase-js
  dev-server.mjs        servidor local de desenvolvimento
  create-admin.mjs      cria o primeiro administrador
vercel.json             configuração da Vercel (build, cabeçalhos de segurança)
video/                  vídeo explicativo 3D (ver abaixo)
```

## Vídeo explicativo

A pasta `video/` gera um vídeo de ~1:47 min, em português de Portugal, com animações 3D (Three.js), narração e legendas, que explica a aplicação.

```bash
cd video
npm install
node capture.mjs   # (opcional) novas capturas da app publicada, com dados fictícios que são apagados no fim
node render.mjs    # gera out/HelpDesk-explicacao.mp4
```

Requisitos: Windows com a voz **Microsoft Helia (pt-PT)** e o Google Chrome instalados.

## Como funcionam os pedidos

1. O funcionário abre um pedido (assunto + mensagem) pelo botão de ajuda.
2. O pedido aparece logo em **Por atender** no painel de suporte.
3. Um elemento do suporte clica em **Atender pedido** (ou simplesmente responde). A partir daí o pedido mostra "Atendido por *nome* · desde *data hora*".
4. A conversa atualiza-se em tempo real dos dois lados.
5. O suporte pode **transferir**, **fechar** e **reabrir**. O funcionário também pode fechar os seus pedidos. Ao fechar é sempre pedido o **motivo**.
