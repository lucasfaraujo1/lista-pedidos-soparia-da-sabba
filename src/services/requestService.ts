import { IS_DEMO_MODE } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import type {
  CriarSolicitacaoInput,
  CriarSolicitacaoRecibo,
  RequestStatus,
  Solicitacao,
  SolicitacaoItem,
  SolicitacaoStatusLog,
} from '@/types/domain';
import { loadDemoDb, saveDemoDb } from './demoStore';

/**
 * Criação pública de solicitação.
 * Em produção (Supabase), chama exclusivamente a RPC `criar_solicitacao_publica`
 * com validação server-side e transação atômica.
 */
export async function submitPublicRequest(
  input: CriarSolicitacaoInput
): Promise<CriarSolicitacaoRecibo> {
  if (input.itens.length === 0) {
    throw new Error('Adicione pelo menos um produto antes de enviar.');
  }

  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    const resp = db.responsaveis.find((r) => r.id === input.responsavelId && r.ativo);
    if (!resp) throw new Error('Responsável inválido ou inativo.');

    const cat = db.categorias.find(
      (c) => c.id === input.categoriaId && c.ativo && resp.categoriaIds.includes(c.id)
    );
    if (!cat) throw new Error('Categoria inválida para este responsável.');

    const solId = `sol-${crypto.randomUUID()}`;
    const codigo = `SOL-${String(db.nextCodigoSeq).padStart(4, '0')}`;
    db.nextCodigoSeq += 1;
    const now = new Date().toISOString();

    const itens: SolicitacaoItem[] = input.itens.map((item) => {
      if (item.quantidade <= 0 || !Number.isFinite(item.quantidade)) {
        throw new Error('Todas as quantidades precisam ser maiores que zero.');
      }
      if (!item.ehTemporario && item.produtoId) {
        const prod = db.produtos.find((p) => p.id === item.produtoId && p.ativo);
        if (!prod) throw new Error('Produto inválido ou inativo.');
        return {
          id: `si-${crypto.randomUUID()}`,
          solicitacaoId: solId,
          produtoId: prod.id,
          nomeItem: prod.nome,
          apresentacaoItem: prod.apresentacao,
          categoriaId: prod.categoriaId,
          unidadeId: item.unidadeId,
          quantidade: Math.round(item.quantidade * 1000) / 1000,
          ehTemporario: false,
          observacao: item.observacao?.trim() || null,
        };
      }
      return {
        id: `si-${crypto.randomUUID()}`,
        solicitacaoId: solId,
        produtoId: null,
        nomeItem: item.nomeItem.trim(),
        apresentacaoItem: item.apresentacaoItem?.trim() || null,
        categoriaId: cat.id,
        unidadeId: item.unidadeId,
        quantidade: Math.round(item.quantidade * 1000) / 1000,
        ehTemporario: true,
        observacao: item.observacao?.trim() || null,
      };
    });

    const nova: Solicitacao = {
      id: solId,
      codigo,
      responsavelId: resp.id,
      categoriaId: cat.id,
      observacoes: input.observacoes?.trim() || null,
      status: 'pendente',
      criadoEm: now,
      atualizadoEm: now,
      itens,
    };

    db.solicitacoes.unshift(nova);
    db.statusHistorico.unshift({
      id: `sh-${crypto.randomUUID()}`,
      solicitacaoId: solId,
      statusAnterior: null,
      statusNovo: 'pendente',
      alteradoPorNome: null,
      nota: 'Solicitação registrada pela área pública.',
      criadoEm: now,
    });
    saveDemoDb(db);

    return {
      id: solId,
      codigo,
      responsavelNome: resp.nome,
      categoriaNome: cat.nome,
      totalItens: itens.length,
      criadoEm: now,
    };
  }

  const rpcPayload = {
    responsavel_id: input.responsavelId,
    categoria_id: input.categoriaId,
    observacoes: input.observacoes?.trim() || null,
    itens: input.itens.map((item) => ({
      produto_id: item.ehTemporario ? null : item.produtoId,
      eh_temporario: item.ehTemporario,
      nome_item: item.nomeItem.trim(),
      apresentacao_item: item.apresentacaoItem?.trim() || null,
      unidade_id: item.unidadeId,
      quantidade: item.quantidade,
      observacao: item.observacao?.trim() || null,
    })),
  };

  const { data, error } = await supabase.rpc('criar_solicitacao_publica', {
    p_payload: rpcPayload,
  });

  if (error) {
    throw new Error(error.message || 'Não foi possível enviar a solicitação.');
  }

  return {
    id: data.id,
    codigo: data.codigo,
    responsavelNome: data.responsavel_nome,
    categoriaNome: data.categoria_nome,
    totalItens: data.total_itens,
    criadoEm: data.criado_em,
  };
}

/**
 * Listagem administrativa de solicitações com todos os itens.
 */
export async function fetchAllRequests(): Promise<Solicitacao[]> {
  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    return [...db.solicitacoes].sort(
      (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime()
    );
  }

  const { data, error } = await supabase
    .from('solicitacoes')
    .select(
      `
      id,
      codigo,
      responsavel_id,
      categoria_id,
      observacoes,
      status,
      criado_em,
      atualizado_em,
      solicitacao_itens (
        id,
        solicitacao_id,
        produto_id,
        nome_item,
        apresentacao_item,
        categoria_id,
        unidade_id,
        quantidade,
        eh_temporario,
        observacao
      )
    `
    )
    .order('criado_em', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    codigo: row.codigo,
    responsavelId: row.responsavel_id,
    categoriaId: row.categoria_id,
    observacoes: row.observacoes,
    status: row.status as RequestStatus,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
    itens: (row.solicitacao_itens ?? []).map((i) => ({
      id: i.id,
      solicitacaoId: i.solicitacao_id,
      produtoId: i.produto_id,
      nomeItem: i.nome_item,
      apresentacaoItem: i.apresentacao_item,
      categoriaId: i.categoria_id,
      unidadeId: i.unidade_id,
      quantidade: Number(i.quantidade),
      ehTemporario: i.eh_temporario,
      observacao: i.observacao,
    })),
  }));
}

export async function updateRequestStatus(
  solicitacaoId: string,
  novoStatus: RequestStatus,
  nota?: string
): Promise<void> {
  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    const sol = db.solicitacoes.find((s) => s.id === solicitacaoId);
    if (!sol) throw new Error('Solicitação não encontrada.');
    const anterior = sol.status;
    sol.status = novoStatus;
    sol.atualizadoEm = new Date().toISOString();

    if (anterior !== novoStatus) {
      db.statusHistorico.unshift({
        id: `sh-${crypto.randomUUID()}`,
        solicitacaoId,
        statusAnterior: anterior,
        statusNovo: novoStatus,
        alteradoPorNome: 'Administrador (Demo)',
        nota: nota?.trim() || null,
        criadoEm: sol.atualizadoEm,
      });
    }
    saveDemoDb(db);
    return;
  }

  const { error } = await supabase.rpc('atualizar_status_solicitacao', {
    p_solicitacao_id: solicitacaoId,
    p_novo_status: novoStatus,
    p_nota: nota?.trim() || null,
  });

  if (error) throw error;
}

export async function updateRequestDetails(
  solicitacaoId: string,
  observacoes: string | null,
  itens: Array<{
    id?: string;
    produtoId: string | null;
    nomeItem: string;
    apresentacaoItem: string | null;
    categoriaId: string;
    unidadeId: string;
    quantidade: number;
    ehTemporario: boolean;
    observacao: string | null;
  }>
): Promise<void> {
  if (itens.length === 0) {
    throw new Error('A solicitação precisa ter ao menos um item.');
  }

  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    const sol = db.solicitacoes.find((s) => s.id === solicitacaoId);
    if (!sol) throw new Error('Solicitação não encontrada.');
    sol.observacoes = observacoes?.trim() || null;
    sol.atualizadoEm = new Date().toISOString();
    sol.itens = itens.map((item) => ({
      id: item.id ?? `si-${crypto.randomUUID()}`,
      solicitacaoId,
      produtoId: item.ehTemporario ? null : item.produtoId,
      nomeItem: item.nomeItem.trim(),
      apresentacaoItem: item.apresentacaoItem?.trim() || null,
      categoriaId: item.categoriaId,
      unidadeId: item.unidadeId,
      quantidade: Math.round(item.quantidade * 1000) / 1000,
      ehTemporario: item.ehTemporario,
      observacao: item.observacao?.trim() || null,
    }));
    saveDemoDb(db);
    return;
  }

  const { error: updErr } = await supabase
    .from('solicitacoes')
    .update({ observacoes: observacoes?.trim() || null })
    .eq('id', solicitacaoId);
  if (updErr) throw updErr;

  const { error: delErr } = await supabase
    .from('solicitacao_itens')
    .delete()
    .eq('solicitacao_id', solicitacaoId);
  if (delErr) throw delErr;

  const { error: insErr } = await supabase.from('solicitacao_itens').insert(
    itens.map((item) => ({
      solicitacao_id: solicitacaoId,
      produto_id: item.ehTemporario ? null : item.produtoId,
      nome_item: item.nomeItem.trim(),
      apresentacao_item: item.apresentacaoItem?.trim() || null,
      categoria_id: item.categoriaId,
      unidade_id: item.unidadeId,
      quantidade: Math.round(item.quantidade * 1000) / 1000,
      eh_temporario: item.ehTemporario,
      observacao: item.observacao?.trim() || null,
    }))
  );
  if (insErr) throw insErr;
}

export async function fetchStatusHistory(
  solicitacaoId?: string
): Promise<SolicitacaoStatusLog[]> {
  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    const list = solicitacaoId
      ? db.statusHistorico.filter((h) => h.solicitacaoId === solicitacaoId)
      : db.statusHistorico;
    return [...list].sort(
      (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime()
    );
  }

  let query = supabase
    .from('solicitacao_status_historico')
    .select(
      'id, solicitacao_id, status_anterior, status_novo, nota, criado_em, administradores(nome)'
    )
    .order('criado_em', { ascending: false });

  if (solicitacaoId) {
    query = query.eq('solicitacao_id', solicitacaoId);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((row) => {
    const adminRel = row.administradores as { nome?: string } | { nome?: string }[] | null;
    const adminName = Array.isArray(adminRel) ? adminRel[0]?.nome : adminRel?.nome;
    return {
      id: row.id,
      solicitacaoId: row.solicitacao_id,
      statusAnterior: row.status_anterior as RequestStatus | null,
      statusNovo: row.status_novo as RequestStatus,
      alteradoPorNome: adminName ?? null,
      nota: row.nota,
      criadoEm: row.criado_em,
    };
  });
}

/**
 * Promove um item temporário para o catálogo experimental e vincula o item da solicitação.
 */
export async function linkTemporaryItemsToProduct(
  solicitacaoItemId: string,
  produtoId: string,
  nomeItem: string,
  apresentacaoItem: string | null,
  categoriaId: string
): Promise<void> {
  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    for (const sol of db.solicitacoes) {
      const target = sol.itens.find((i) => i.id === solicitacaoItemId);
      if (target) {
        target.produtoId = produtoId;
        target.nomeItem = nomeItem;
        target.apresentacaoItem = apresentacaoItem;
        target.categoriaId = categoriaId;
        target.ehTemporario = false;
        break;
      }
    }
    saveDemoDb(db);
    return;
  }

  const { error } = await supabase
    .from('solicitacao_itens')
    .update({
      produto_id: produtoId,
      nome_item: nomeItem,
      apresentacao_item: apresentacaoItem,
      categoria_id: categoriaId,
      eh_temporario: false,
    })
    .eq('id', solicitacaoItemId);
  if (error) throw error;
}
