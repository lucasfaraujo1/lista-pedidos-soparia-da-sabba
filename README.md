# Sistema de Solicitação e Consolidação de Compras

Aplicação web responsiva (PWA) para centralizar solicitações de compras de um restaurante, consolidar automaticamente os produtos repetidos e gerar uma lista formatada pronta para envio pelo WhatsApp.

## Ambientes

- **Área pública (`/`)**: link único sem login, pensado para uso rápido no celular. Permite escolher responsável, categoria, adicionar produtos (catálogo ou temporários), revisar e confirmar envio.
- **Painel administrativo (`/admin`)**: protegido por autenticação. Permite visualizar, filtrar, editar e alterar status das solicitações, gerar a lista consolidada de compras, copiar/compartilhar para WhatsApp, consultar histórico e gerenciar cadastros experimentais.

## Modo Demonstração x Produção (Supabase)

- **Sem `.env.local` configurado**: a aplicação inicia automaticamente em **Modo Demonstração local** com dados 100% fictícios salvos no `localStorage` do navegador.
  - Login admin demo: `admin@exemplo.com` / `admin123`
- **Com `.env.local` configurado**: a aplicação conecta diretamente ao **Supabase (PostgreSQL + Auth + RLS + RPC)**.

## 1. Instalação local

```bash
npm install
npm run dev
```

Outros comandos úteis:

```bash
npm run test       # Executa os testes unitários (consolidação, formatação e validação)
npm run typecheck  # Valida os tipos TypeScript
npm run build      # Compila para produção com manifesto e service worker PWA
```

## 2. Configuração do Supabase (produção)

1. Crie um projeto no [Supabase](https://supabase.com/).
2. No **SQL Editor**, execute na ordem:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_rpc_functions.sql`
   4. `supabase/seed.sql` *(dados fictícios para testes iniciais)*
3. Em **Authentication → Providers → Email**, mantenha o login por e-mail ativo e **desative signups públicos** (*Allow new users to sign up* = OFF).
4. Em **Authentication → Users**, crie o usuário do administrador (e-mail e senha).
5. Copie o **UUID** do usuário criado e cadastre-o na allowlist administrativa:

```sql
INSERT INTO public.administradores (user_id, nome, email)
VALUES ('UUID-DO-USUARIO-AUTH', 'Administrador', 'seu-email@exemplo.com');
```

6. Copie `.env.example` para `.env.local` e preencha:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key-publica
VITE_APP_NAME=Soparia da Sabba
```

> **Segurança:** nunca coloque a chave `service_role` no frontend ou em variáveis `VITE_*`.

## 3. Deploy na Vercel

1. Suba o projeto para um repositório Git (GitHub/GitLab/Bitbucket).
2. Importe o projeto na [Vercel](https://vercel.com/) (framework detectado automaticamente: **Vite**).
3. Configure as variáveis de ambiente (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_NAME`).
4. Faça o deploy. O arquivo `vercel.json` já inclui o rewrite necessário para as rotas SPA (`/admin`, `/enviado`, etc.).

## 4. Segurança da área pública

- Usuários anônimos (`anon`) **não possuem** permissão de `SELECT`, `INSERT`, `UPDATE` ou `DELETE` direto em `solicitacoes`, `solicitacao_itens`, `solicitacao_status_historico` ou `administradores`.
- Toda criação pública passa pela função `public.criar_solicitacao_publica()` (`SECURITY DEFINER`), que valida responsável/categoria ativos e vinculados, quantidades > 0, limites de tamanho e força `status = 'pendente'`.
- Todas as políticas administrativas exigem `public.is_admin()` (usuário autenticado **e** ativo na tabela `administradores`).
- O catálogo público expõe apenas registros ativos e sem dados pessoais sensíveis.

## 5. Estrutura de pastas

```text
src/
├── auth/          # Autenticação admin (contexto, guarda de rota, serviço)
├── components/    # UI reutilizável, componentes públicos e administrativos
├── domain/        # Motor puro de consolidação, WhatsApp, validação e testes
├── hooks/         # Rascunho local e compartilhamento nativo / clipboard
├── lib/           # Cliente Supabase, variáveis de ambiente e formatadores pt-BR
├── pages/         # Páginas públicas e administrativas
├── services/      # Acesso a dados (Supabase em produção / demoStore local)
└── types/         # Tipos TypeScript de domínio
supabase/
├── migrations/    # Schema SQL, políticas RLS e funções RPC
└── seed.sql       # Dados fictícios para testes iniciais
```
