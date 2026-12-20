-- =============================================================================
-- 0002_rls_policies.sql
-- Políticas de Row Level Security (RLS) com menor privilégio
-- =============================================================================

-- Helper para verificar se o usuário autenticado está na allowlist de admins
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.administradores a
    WHERE a.user_id = auth.uid()
      AND a.ativo = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon;

-- Habilitar RLS em TODAS as tabelas
ALTER TABLE public.administradores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responsaveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responsavel_categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidades_medida ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitacao_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitacao_status_historico ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- administradores: somente o próprio admin autenticado vê seu registro
-- -----------------------------------------------------------------------------
CREATE POLICY "admin_select_self"
  ON public.administradores FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND ativo = true);

-- -----------------------------------------------------------------------------
-- Catálogo público (leitura APENAS de registros ativos)
-- Escrita apenas para administradores
-- -----------------------------------------------------------------------------
CREATE POLICY "public_select_responsaveis_ativos"
  ON public.responsaveis FOR SELECT
  TO anon, authenticated
  USING (ativo = true OR public.is_admin());

CREATE POLICY "admin_manage_responsaveis"
  ON public.responsaveis FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "public_select_categorias_ativas"
  ON public.categorias FOR SELECT
  TO anon, authenticated
  USING (ativo = true OR public.is_admin());

CREATE POLICY "admin_manage_categorias"
  ON public.categorias FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "public_select_resp_categorias"
  ON public.responsavel_categorias FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin() OR (
      EXISTS (SELECT 1 FROM public.responsaveis r WHERE r.id = responsavel_id AND r.ativo = true)
      AND EXISTS (SELECT 1 FROM public.categorias c WHERE c.id = categoria_id AND c.ativo = true)
    )
  );

CREATE POLICY "admin_manage_resp_categorias"
  ON public.responsavel_categorias FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "public_select_unidades_ativas"
  ON public.unidades_medida FOR SELECT
  TO anon, authenticated
  USING (ativo = true OR public.is_admin());

CREATE POLICY "admin_manage_unidades"
  ON public.unidades_medida FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "public_select_produtos_ativos"
  ON public.produtos FOR SELECT
  TO anon, authenticated
  USING (ativo = true OR public.is_admin());

CREATE POLICY "admin_manage_produtos"
  ON public.produtos FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- Solicitações, itens e histórico de status:
-- ZERO acesso direto para `anon` (nem SELECT, nem INSERT, nem UPDATE, nem DELETE).
-- Criação pública acontece exclusivamente pela RPC `criar_solicitacao_publica`.
-- -----------------------------------------------------------------------------
CREATE POLICY "admin_manage_solicitacoes"
  ON public.solicitacoes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_manage_solicitacao_itens"
  ON public.solicitacao_itens FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_manage_status_historico"
  ON public.solicitacao_status_historico FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Garantir revogação explícita de privilégios diretos para anon nas tabelas sensíveis
REVOKE ALL ON TABLE public.solicitacoes FROM anon;
REVOKE ALL ON TABLE public.solicitacao_itens FROM anon;
REVOKE ALL ON TABLE public.solicitacao_status_historico FROM anon;
REVOKE ALL ON TABLE public.administradores FROM anon;
