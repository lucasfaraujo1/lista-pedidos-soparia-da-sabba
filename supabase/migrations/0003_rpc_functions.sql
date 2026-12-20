-- =============================================================================
-- 0003_rpc_functions.sql
-- Funções RPC transacionais com validação server-side
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Criação pública de solicitação (acessível sem login via link único)
-- Força status = 'pendente', valida FKs ativas, vínculo responsável↔categoria,
-- limites de quantidade/texto e retorna apenas o comprovante do envio.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.criar_solicitacao_publica(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_responsavel_id uuid;
  v_categoria_id uuid;
  v_observacoes text;
  v_itens jsonb;
  v_item jsonb;
  v_resp_nome text;
  v_cat_nome text;
  v_solicitacao_id uuid;
  v_codigo text;
  v_criado_em timestamptz;
  v_total_itens integer := 0;

  v_produto_id uuid;
  v_unidade_id uuid;
  v_quantidade numeric(12, 3);
  v_eh_temporario boolean;
  v_nome_item text;
  v_apresentacao_item text;
  v_item_categoria_id uuid;
  v_item_obs text;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Dados da solicitação inválidos.' USING ERRCODE = '22023';
  END IF;

  -- Extrair campos principais
  v_responsavel_id := (p_payload ->> 'responsavel_id')::uuid;
  v_categoria_id := (p_payload ->> 'categoria_id')::uuid;
  v_observacoes := NULLIF(btrim(COALESCE(p_payload ->> 'observacoes', '')), '');
  v_itens := p_payload -> 'itens';

  IF v_observacoes IS NOT NULL AND char_length(v_observacoes) > 500 THEN
    RAISE EXCEPTION 'Observações devem ter no máximo 500 caracteres.' USING ERRCODE = '22023';
  END IF;

  IF v_itens IS NULL OR jsonb_typeof(v_itens) <> 'array' THEN
    RAISE EXCEPTION 'Informe ao menos um produto.' USING ERRCODE = '22023';
  END IF;

  IF jsonb_array_length(v_itens) = 0 THEN
    RAISE EXCEPTION 'Informe ao menos um produto.' USING ERRCODE = '22023';
  END IF;

  IF jsonb_array_length(v_itens) > 50 THEN
    RAISE EXCEPTION 'Limite máximo de 50 itens por solicitação.' USING ERRCODE = '22023';
  END IF;

  -- Validar responsável ativo
  SELECT r.nome INTO v_resp_nome
  FROM public.responsaveis r
  WHERE r.id = v_responsavel_id AND r.ativo = true;

  IF v_resp_nome IS NULL THEN
    RAISE EXCEPTION 'Responsável inválido ou inativo.' USING ERRCODE = '22023';
  END IF;

  -- Validar categoria ativa e vinculada ao responsável
  SELECT c.nome INTO v_cat_nome
  FROM public.categorias c
  INNER JOIN public.responsavel_categorias rc
    ON rc.categoria_id = c.id
  WHERE c.id = v_categoria_id
    AND c.ativo = true
    AND rc.responsavel_id = v_responsavel_id;

  IF v_cat_nome IS NULL THEN
    RAISE EXCEPTION 'Categoria inválida ou não vinculada a este responsável.' USING ERRCODE = '22023';
  END IF;

  -- Criar cabeçalho (status sempre forçado para 'pendente')
  INSERT INTO public.solicitacoes (responsavel_id, categoria_id, observacoes, status)
  VALUES (v_responsavel_id, v_categoria_id, v_observacoes, 'pendente')
  RETURNING id, codigo, criado_em
  INTO v_solicitacao_id, v_codigo, v_criado_em;

  -- Inserir e validar cada item
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_itens)
  LOOP
    v_total_itens := v_total_itens + 1;
    v_eh_temporario := COALESCE((v_item ->> 'eh_temporario')::boolean, false);
    v_unidade_id := (v_item ->> 'unidade_id')::uuid;
    v_quantidade := round(((v_item ->> 'quantidade')::numeric), 3);
    v_item_obs := NULLIF(btrim(COALESCE(v_item ->> 'observacao', '')), '');

    IF v_quantidade IS NULL OR v_quantidade <= 0 OR v_quantidade > 99999 THEN
      RAISE EXCEPTION 'Quantidade inválida no item %.', v_total_itens USING ERRCODE = '22023';
    END IF;

    IF v_item_obs IS NOT NULL AND char_length(v_item_obs) > 240 THEN
      RAISE EXCEPTION 'Observação muito longa no item %.', v_total_itens USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.unidades_medida u WHERE u.id = v_unidade_id AND u.ativo = true) THEN
      RAISE EXCEPTION 'Unidade de medida inválida no item %.', v_total_itens USING ERRCODE = '22023';
    END IF;

    IF v_eh_temporario THEN
      v_produto_id := NULL;
      v_nome_item := btrim(COALESCE(v_item ->> 'nome_item', ''));
      v_apresentacao_item := NULLIF(btrim(COALESCE(v_item ->> 'apresentacao_item', '')), '');
      v_item_categoria_id := v_categoria_id;

      IF char_length(v_nome_item) < 2 OR char_length(v_nome_item) > 120 THEN
        RAISE EXCEPTION 'Nome do produto temporário inválido no item %.', v_total_itens USING ERRCODE = '22023';
      END IF;

      IF v_apresentacao_item IS NOT NULL AND char_length(v_apresentacao_item) > 80 THEN
        RAISE EXCEPTION 'Apresentação muito longa no item %.', v_total_itens USING ERRCODE = '22023';
      END IF;
    ELSE
      v_produto_id := (v_item ->> 'produto_id')::uuid;

      SELECT p.nome, p.apresentacao, p.categoria_id
      INTO v_nome_item, v_apresentacao_item, v_item_categoria_id
      FROM public.produtos p
      WHERE p.id = v_produto_id AND p.ativo = true;

      IF v_nome_item IS NULL THEN
        RAISE EXCEPTION 'Produto inválido ou inativo no item %.', v_total_itens USING ERRCODE = '22023';
      END IF;
    END IF;

    INSERT INTO public.solicitacao_itens (
      solicitacao_id,
      produto_id,
      nome_item,
      apresentacao_item,
      categoria_id,
      unidade_id,
      quantidade,
      eh_temporario,
      observacao
    ) VALUES (
      v_solicitacao_id,
      v_produto_id,
      v_nome_item,
      v_apresentacao_item,
      v_item_categoria_id,
      v_unidade_id,
      v_quantidade,
      v_eh_temporario,
      v_item_obs
    );
  END LOOP;

  -- Registro inicial na auditoria de status
  INSERT INTO public.solicitacao_status_historico (
    solicitacao_id,
    status_anterior,
    status_novo,
    alterado_por,
    nota
  ) VALUES (
    v_solicitacao_id,
    NULL,
    'pendente',
    NULL,
    'Solicitação registrada pela área pública.'
  );

  RETURN jsonb_build_object(
    'id', v_solicitacao_id,
    'codigo', v_codigo,
    'responsavel_nome', v_resp_nome,
    'categoria_nome', v_cat_nome,
    'total_itens', v_total_itens,
    'criado_em', v_criado_em
  );
END;
$$;

REVOKE ALL ON FUNCTION public.criar_solicitacao_publica(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.criar_solicitacao_publica(jsonb) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. Atualização administrativa de status com registro automático em auditoria
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.atualizar_status_solicitacao(
  p_solicitacao_id uuid,
  p_novo_status text,
  p_nota text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status_atual text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acesso negado.' USING ERRCODE = '42501';
  END IF;

  IF p_novo_status NOT IN ('pendente', 'em_analise', 'parcialmente_comprado', 'comprado', 'cancelado') THEN
    RAISE EXCEPTION 'Status inválido.' USING ERRCODE = '22023';
  END IF;

  SELECT status INTO v_status_atual
  FROM public.solicitacoes
  WHERE id = p_solicitacao_id;

  IF v_status_atual IS NULL THEN
    RAISE EXCEPTION 'Solicitação não encontrada.' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.solicitacoes
  SET status = p_novo_status
  WHERE id = p_solicitacao_id;

  IF v_status_atual <> p_novo_status THEN
    INSERT INTO public.solicitacao_status_historico (
      solicitacao_id,
      status_anterior,
      status_novo,
      alterado_por,
      nota
    ) VALUES (
      p_solicitacao_id,
      v_status_atual,
      p_novo_status,
      auth.uid(),
      NULLIF(btrim(COALESCE(p_nota, '')), '')
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.atualizar_status_solicitacao(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.atualizar_status_solicitacao(uuid, text, text) TO authenticated;
