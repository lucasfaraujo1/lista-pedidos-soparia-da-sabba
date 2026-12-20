-- =============================================================================
-- 0001_initial_schema.sql
-- Esquema relacional do Sistema de Solicitação e Consolidação de Compras
-- =============================================================================

-- Extensão para remover acentos na normalização (já disponível no Supabase)
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Função auxiliar imutável para normalizar texto (evita duplicatas por acento/caixa)
CREATE OR REPLACE FUNCTION public.normalizar_texto(p_texto text)
RETURNS text
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT lower(
    regexp_replace(
      btrim(public.unaccent(p_texto)),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

-- Trigger genérico para atualizar atualizado_em
CREATE OR REPLACE FUNCTION public.definir_atualizado_em()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.atualizado_em = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Administradores (allowlist explícita vinculada ao Supabase Auth)
-- -----------------------------------------------------------------------------
CREATE TABLE public.administradores (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 100),
  email text NOT NULL UNIQUE CHECK (char_length(btrim(email)) BETWEEN 5 AND 160),
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. Responsáveis (ex.: Pessoa 1, Pessoa 2, Pessoa 3)
-- Não armazenar dados pessoais sensíveis (CPF, telefone, e-mail) aqui,
-- pois esta tabela é lida pela área pública.
-- -----------------------------------------------------------------------------
CREATE TABLE public.responsaveis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 80),
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_responsaveis_nome_norm
  ON public.responsaveis (public.normalizar_texto(nome));

CREATE TRIGGER trg_responsaveis_atualizado_em
  BEFORE UPDATE ON public.responsaveis
  FOR EACH ROW EXECUTE FUNCTION public.definir_atualizado_em();

-- -----------------------------------------------------------------------------
-- 3. Categorias (Estivas, Salão, Depósito, Chapa, Sanduíches, Feira, Carnes, Cozinha...)
-- -----------------------------------------------------------------------------
CREATE TABLE public.categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 80),
  descricao text CHECK (descricao IS NULL OR char_length(descricao) <= 240),
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_categorias_nome_norm
  ON public.categorias (public.normalizar_texto(nome));

CREATE TRIGGER trg_categorias_atualizado_em
  BEFORE UPDATE ON public.categorias
  FOR EACH ROW EXECUTE FUNCTION public.definir_atualizado_em();

-- -----------------------------------------------------------------------------
-- 4. Vínculo N:N entre Responsáveis e Categorias
-- Uma pessoa pode ser responsável por várias categorias.
-- -----------------------------------------------------------------------------
CREATE TABLE public.responsavel_categorias (
  responsavel_id uuid NOT NULL REFERENCES public.responsaveis(id) ON DELETE CASCADE,
  categoria_id uuid NOT NULL REFERENCES public.categorias(id) ON DELETE CASCADE,
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (responsavel_id, categoria_id)
);

CREATE INDEX idx_resp_cat_categoria ON public.responsavel_categorias (categoria_id);

-- -----------------------------------------------------------------------------
-- 5. Unidades de medida controladas
-- -----------------------------------------------------------------------------
CREATE TABLE public.unidades_medida (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE CHECK (codigo ~ '^[a-z0-9_]+$'),
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 1 AND 40),
  sigla text NOT NULL CHECK (char_length(btrim(sigla)) BETWEEN 1 AND 12),
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true
);

-- -----------------------------------------------------------------------------
-- 6. Produtos (cadastro experimental, expansível futuramente)
-- Previne duplicação com índice único por nome_normalizado + apresentacao_normalizada
-- -----------------------------------------------------------------------------
CREATE TABLE public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 120),
  nome_normalizado text GENERATED ALWAYS AS (public.normalizar_texto(nome)) STORED,
  apresentacao text CHECK (apresentacao IS NULL OR char_length(apresentacao) <= 80),
  apresentacao_normalizada text GENERATED ALWAYS AS (public.normalizar_texto(COALESCE(apresentacao, ''))) STORED,
  categoria_id uuid NOT NULL REFERENCES public.categorias(id) ON DELETE RESTRICT,
  unidade_padrao_id uuid NOT NULL REFERENCES public.unidades_medida(id) ON DELETE RESTRICT,
  descricao text CHECK (descricao IS NULL OR char_length(descricao) <= 300),
  subgrupo text CHECK (subgrupo IS NULL OR char_length(subgrupo) <= 60),
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_produtos_unico_nome_apresentacao
  ON public.produtos (nome_normalizado, apresentacao_normalizada);

CREATE INDEX idx_produtos_categoria ON public.produtos (categoria_id);
CREATE INDEX idx_produtos_ativo ON public.produtos (ativo);

CREATE TRIGGER trg_produtos_atualizado_em
  BEFORE UPDATE ON public.produtos
  FOR EACH ROW EXECUTE FUNCTION public.definir_atualizado_em();

-- -----------------------------------------------------------------------------
-- 7. Solicitações de compra
-- -----------------------------------------------------------------------------
CREATE SEQUENCE public.solicitacoes_codigo_seq START 1;

CREATE TABLE public.solicitacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE DEFAULT (
    'SOL-' || lpad(nextval('public.solicitacoes_codigo_seq')::text, 4, '0')
  ),
  responsavel_id uuid NOT NULL REFERENCES public.responsaveis(id) ON DELETE RESTRICT,
  categoria_id uuid NOT NULL REFERENCES public.categorias(id) ON DELETE RESTRICT,
  observacoes text CHECK (observacoes IS NULL OR char_length(observacoes) <= 500),
  status text NOT NULL DEFAULT 'pendente' CHECK (
    status IN (
      'pendente',
      'em_analise',
      'parcialmente_comprado',
      'comprado',
      'cancelado'
    )
  ),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_solicitacoes_status_data ON public.solicitacoes (status, criado_em DESC);
CREATE INDEX idx_solicitacoes_responsavel ON public.solicitacoes (responsavel_id);
CREATE INDEX idx_solicitacoes_categoria ON public.solicitacoes (categoria_id);

CREATE TRIGGER trg_solicitacoes_atualizado_em
  BEFORE UPDATE ON public.solicitacoes
  FOR EACH ROW EXECUTE FUNCTION public.definir_atualizado_em();

-- -----------------------------------------------------------------------------
-- 8. Itens de cada solicitação (suporta produtos cadastrados e temporários)
-- Mantém snapshot de nome_item e categoria_id para preservar histórico
-- -----------------------------------------------------------------------------
CREATE TABLE public.solicitacao_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id uuid NOT NULL REFERENCES public.solicitacoes(id) ON DELETE CASCADE,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE SET NULL,
  nome_item text NOT NULL CHECK (char_length(btrim(nome_item)) BETWEEN 2 AND 120),
  apresentacao_item text CHECK (apresentacao_item IS NULL OR char_length(apresentacao_item) <= 80),
  categoria_id uuid NOT NULL REFERENCES public.categorias(id) ON DELETE RESTRICT,
  unidade_id uuid NOT NULL REFERENCES public.unidades_medida(id) ON DELETE RESTRICT,
  quantidade numeric(12, 3) NOT NULL CHECK (quantidade > 0 AND quantidade <= 99999),
  eh_temporario boolean NOT NULL DEFAULT false,
  observacao text CHECK (observacao IS NULL OR char_length(observacao) <= 240),
  criado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_item_temporario_consistente CHECK (
    (eh_temporario = true AND produto_id IS NULL) OR
    (eh_temporario = false AND produto_id IS NOT NULL)
  )
);

CREATE INDEX idx_solicitacao_itens_solicitacao ON public.solicitacao_itens (solicitacao_id);
CREATE INDEX idx_solicitacao_itens_produto ON public.solicitacao_itens (produto_id);
CREATE INDEX idx_solicitacao_itens_categoria ON public.solicitacao_itens (categoria_id);

-- -----------------------------------------------------------------------------
-- 9. Auditoria leve de alterações de status
-- -----------------------------------------------------------------------------
CREATE TABLE public.solicitacao_status_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id uuid NOT NULL REFERENCES public.solicitacoes(id) ON DELETE CASCADE,
  status_anterior text,
  status_novo text NOT NULL CHECK (
    status_novo IN (
      'pendente',
      'em_analise',
      'parcialmente_comprado',
      'comprado',
      'cancelado'
    )
  ),
  alterado_por uuid REFERENCES public.administradores(user_id) ON DELETE SET NULL,
  nota text CHECK (nota IS NULL OR char_length(nota) <= 300),
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_status_hist_solicitacao ON public.solicitacao_status_historico (solicitacao_id, criado_em DESC);
