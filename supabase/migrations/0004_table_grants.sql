-- =============================================================================
-- 0004_table_grants.sql
-- Concessão explícita de privilégios PostgreSQL (exigida em projetos Supabase
-- com default privileges restritivos) mantendo menor privilégio + RLS ativo.
-- =============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Catálogo público: somente leitura para anon (RLS filtra ativo = true)
GRANT SELECT ON TABLE
  public.responsaveis,
  public.categorias,
  public.responsavel_categorias,
  public.unidades_medida,
  public.produtos
TO anon;

-- Painel administrativo (RLS exige public.is_admin() para gerenciar e ler pedidos)
GRANT SELECT ON TABLE public.administradores TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.responsaveis,
  public.categorias,
  public.responsavel_categorias,
  public.unidades_medida,
  public.produtos,
  public.solicitacoes,
  public.solicitacao_itens,
  public.solicitacao_status_historico
TO authenticated;

GRANT USAGE, SELECT ON SEQUENCE public.solicitacoes_codigo_seq TO authenticated;

-- Garantir que anon NUNCA tenha acesso direto às tabelas sensíveis
REVOKE ALL ON TABLE
  public.solicitacoes,
  public.solicitacao_itens,
  public.solicitacao_status_historico,
  public.administradores
FROM anon;

-- Garantir execução das RPCs necessárias
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.criar_solicitacao_publica(jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.atualizar_status_solicitacao(uuid, text, text) TO authenticated;
