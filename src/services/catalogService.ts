import { IS_DEMO_MODE } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { normalizeText } from '@/lib/formatters';
import type {
  CatalogSnapshot,
  Categoria,
  Produto,
  Responsavel,
  UnidadeMedida,
} from '@/types/domain';
import { loadDemoDb, saveDemoDb } from './demoStore';

function sortByOrderAndName<T extends { ordem: number; nome: string }>(arr: T[]): T[] {
  return [...arr].sort((a, b) => {
    if (a.ordem !== b.ordem) return a.ordem - b.ordem;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}

function sortProducts(arr: Produto[]): Produto[] {
  return [...arr].sort((a, b) => {
    const ordA = a.ordem ?? 0;
    const ordB = b.ordem ?? 0;
    if (ordA !== ordB) return ordA - ordB;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}

export async function fetchCatalog(options?: { includeInactive?: boolean }): Promise<CatalogSnapshot> {
  const includeInactive = options?.includeInactive ?? false;

  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    return {
      responsaveis: sortByOrderAndName(
        includeInactive ? db.responsaveis : db.responsaveis.filter((r) => r.ativo)
      ),
      categorias: sortByOrderAndName(
        includeInactive ? db.categorias : db.categorias.filter((c) => c.ativo)
      ),
      unidades: sortByOrderAndName(
        includeInactive ? db.unidades : db.unidades.filter((u) => u.ativo)
      ),
      produtos: sortProducts(
        includeInactive ? db.produtos : db.produtos.filter((p) => p.ativo)
      ),
    };
  }

  const [respRes, catRes, linkRes, unitRes, prodRes] = await Promise.all([
    includeInactive
      ? supabase.from('responsaveis').select('id,nome,ativo,ordem').order('ordem').order('nome')
      : supabase.from('responsaveis').select('id,nome,ativo,ordem').eq('ativo', true).order('ordem').order('nome'),
    includeInactive
      ? supabase.from('categorias').select('id,nome,descricao,ativo,ordem').order('ordem').order('nome')
      : supabase.from('categorias').select('id,nome,descricao,ativo,ordem').eq('ativo', true).order('ordem').order('nome'),
    supabase.from('responsavel_categorias').select('responsavel_id,categoria_id'),
    includeInactive
      ? supabase.from('unidades_medida').select('id,codigo,nome,sigla,ordem,ativo').order('ordem')
      : supabase.from('unidades_medida').select('id,codigo,nome,sigla,ordem,ativo').eq('ativo', true).order('ordem'),
    includeInactive
      ? supabase.from('produtos').select('id,nome,apresentacao,categoria_id,unidade_padrao_id,descricao,subgrupo,ordem,ativo,criado_em').order('ordem').order('nome')
      : supabase.from('produtos').select('id,nome,apresentacao,categoria_id,unidade_padrao_id,descricao,subgrupo,ordem,ativo,criado_em').eq('ativo', true).order('ordem').order('nome'),
  ]);

  if (respRes.error) throw respRes.error;
  if (catRes.error) throw catRes.error;
  if (linkRes.error) throw linkRes.error;
  if (unitRes.error) throw unitRes.error;
  if (prodRes.error) throw prodRes.error;

  const linksByResp = new Map<string, string[]>();
  for (const row of linkRes.data ?? []) {
    const list = linksByResp.get(row.responsavel_id) ?? [];
    list.push(row.categoria_id);
    linksByResp.set(row.responsavel_id, list);
  }

  const responsaveis: Responsavel[] = (respRes.data ?? []).map((r) => ({
    id: r.id,
    nome: r.nome,
    ativo: r.ativo,
    ordem: r.ordem,
    categoriaIds: linksByResp.get(r.id) ?? [],
  }));

  const categorias: Categoria[] = (catRes.data ?? []).map((c) => ({
    id: c.id,
    nome: c.nome,
    descricao: c.descricao,
    ativo: c.ativo,
    ordem: c.ordem,
  }));

  const unidades: UnidadeMedida[] = (unitRes.data ?? []).map((u) => ({
    id: u.id,
    codigo: u.codigo,
    nome: u.nome,
    sigla: u.sigla,
    ordem: u.ordem,
    ativo: u.ativo,
  }));

  const produtos: Produto[] = (prodRes.data ?? []).map((p) => ({
    id: p.id,
    nome: p.nome,
    apresentacao: p.apresentacao,
    categoriaId: p.categoria_id,
    unidadePadraoId: p.unidade_padrao_id,
    descricao: p.descricao,
    subgrupo: p.subgrupo ?? null,
    ordem: p.ordem ?? 0,
    ativo: p.ativo,
    criadoEm: p.criado_em,
  }));

  return { responsaveis, categorias, unidades, produtos };
}

// ---------- CRUD Produtos ----------

export interface SaveProdutoInput {
  id?: string;
  nome: string;
  apresentacao: string | null;
  categoriaId: string;
  unidadePadraoId: string;
  descricao: string | null;
  subgrupo?: string | null;
  ordem?: number;
  ativo: boolean;
}

export async function saveProduto(input: SaveProdutoInput): Promise<Produto> {
  const nome = input.nome.trim();
  const apresentacao = input.apresentacao?.trim() || null;
  const descricao = input.descricao?.trim() || null;
  const subgrupo = input.subgrupo?.trim() || null;
  const ordem = Number.isFinite(input.ordem) ? Number(input.ordem) : 0;

  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    const dup = db.produtos.some((p) => {
      if (input.id && p.id === input.id) return false;
      return (
        normalizeText(p.nome) === normalizeText(nome) &&
        normalizeText(p.apresentacao ?? '') === normalizeText(apresentacao ?? '')
      );
    });
    if (dup) {
      throw new Error('Já existe um produto cadastrado com este nome e apresentação.');
    }

    if (input.id) {
      const idx = db.produtos.findIndex((p) => p.id === input.id);
      if (idx === -1) throw new Error('Produto não encontrado.');
      const updated: Produto = {
        ...db.produtos[idx],
        nome,
        apresentacao,
        categoriaId: input.categoriaId,
        unidadePadraoId: input.unidadePadraoId,
        descricao,
        subgrupo,
        ordem,
        ativo: input.ativo,
      };
      db.produtos[idx] = updated;
      saveDemoDb(db);
      return updated;
    }

    const created: Produto = {
      id: `p-${crypto.randomUUID()}`,
      nome,
      apresentacao,
      categoriaId: input.categoriaId,
      unidadePadraoId: input.unidadePadraoId,
      descricao,
      subgrupo,
      ordem,
      ativo: input.ativo,
      criadoEm: new Date().toISOString(),
    };
    db.produtos.push(created);
    saveDemoDb(db);
    return created;
  }

  const payload = {
    nome,
    apresentacao,
    categoria_id: input.categoriaId,
    unidade_padrao_id: input.unidadePadraoId,
    descricao,
    subgrupo,
    ordem,
    ativo: input.ativo,
  };

  const query = input.id
    ? supabase.from('produtos').update(payload).eq('id', input.id).select().single()
    : supabase.from('produtos').insert(payload).select().single();

  const { data, error } = await query;
  if (error) {
    if (error.code === '23505') {
      throw new Error('Já existe um produto cadastrado com este nome e apresentação.');
    }
    throw error;
  }

  return {
    id: data.id,
    nome: data.nome,
    apresentacao: data.apresentacao,
    categoriaId: data.categoria_id,
    unidadePadraoId: data.unidade_padrao_id,
    descricao: data.descricao,
    subgrupo: data.subgrupo ?? null,
    ordem: data.ordem ?? 0,
    ativo: data.ativo,
    criadoEm: data.criado_em,
  };
}

// ---------- CRUD Responsáveis ----------

export interface SaveResponsavelInput {
  id?: string;
  nome: string;
  ativo: boolean;
  ordem: number;
  categoriaIds: string[];
}

export async function saveResponsavel(input: SaveResponsavelInput): Promise<Responsavel> {
  const nome = input.nome.trim();

  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    const dup = db.responsaveis.some(
      (r) => r.id !== input.id && normalizeText(r.nome) === normalizeText(nome)
    );
    if (dup) throw new Error('Já existe um responsável com este nome.');

    if (input.id) {
      const idx = db.responsaveis.findIndex((r) => r.id === input.id);
      if (idx === -1) throw new Error('Responsável não encontrado.');
      const updated: Responsavel = {
        ...db.responsaveis[idx],
        nome,
        ativo: input.ativo,
        ordem: input.ordem,
        categoriaIds: [...new Set(input.categoriaIds)],
      };
      db.responsaveis[idx] = updated;
      saveDemoDb(db);
      return updated;
    }

    const created: Responsavel = {
      id: `r-${crypto.randomUUID()}`,
      nome,
      ativo: input.ativo,
      ordem: input.ordem,
      categoriaIds: [...new Set(input.categoriaIds)],
    };
    db.responsaveis.push(created);
    saveDemoDb(db);
    return created;
  }

  let respId = input.id;
  if (respId) {
    const { error } = await supabase
      .from('responsaveis')
      .update({ nome, ativo: input.ativo, ordem: input.ordem })
      .eq('id', respId);
    if (error) {
      if (error.code === '23505') throw new Error('Já existe um responsável com este nome.');
      throw error;
    }
  } else {
    const { data, error } = await supabase
      .from('responsaveis')
      .insert({ nome, ativo: input.ativo, ordem: input.ordem })
      .select()
      .single();
    if (error) {
      if (error.code === '23505') throw new Error('Já existe um responsável com este nome.');
      throw error;
    }
    respId = data.id;
  }

  const finalId = respId as string;

  // Atualizar vínculos N:N
  const delRes = await supabase
    .from('responsavel_categorias')
    .delete()
    .eq('responsavel_id', finalId);
  if (delRes.error) throw delRes.error;

  const uniqueCatIds = [...new Set(input.categoriaIds)];
  if (uniqueCatIds.length > 0) {
    const insRes = await supabase.from('responsavel_categorias').insert(
      uniqueCatIds.map((categoria_id) => ({
        responsavel_id: finalId,
        categoria_id,
      }))
    );
    if (insRes.error) throw insRes.error;
  }

  return {
    id: finalId,
    nome,
    ativo: input.ativo,
    ordem: input.ordem,
    categoriaIds: uniqueCatIds,
  };
}

// ---------- CRUD Categorias ----------

export interface SaveCategoriaInput {
  id?: string;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  ordem: number;
}

export async function saveCategoria(input: SaveCategoriaInput): Promise<Categoria> {
  const nome = input.nome.trim();
  const descricao = input.descricao?.trim() || null;

  if (IS_DEMO_MODE || !supabase) {
    const db = loadDemoDb();
    const dup = db.categorias.some(
      (c) => c.id !== input.id && normalizeText(c.nome) === normalizeText(nome)
    );
    if (dup) throw new Error('Já existe uma categoria com este nome.');

    if (input.id) {
      const idx = db.categorias.findIndex((c) => c.id === input.id);
      if (idx === -1) throw new Error('Categoria não encontrada.');
      const updated: Categoria = {
        ...db.categorias[idx],
        nome,
        descricao,
        ativo: input.ativo,
        ordem: input.ordem,
      };
      db.categorias[idx] = updated;
      saveDemoDb(db);
      return updated;
    }

    const created: Categoria = {
      id: `c-${crypto.randomUUID()}`,
      nome,
      descricao,
      ativo: input.ativo,
      ordem: input.ordem,
    };
    db.categorias.push(created);
    saveDemoDb(db);
    return created;
  }

  const payload = { nome, descricao, ativo: input.ativo, ordem: input.ordem };
  const query = input.id
    ? supabase.from('categorias').update(payload).eq('id', input.id).select().single()
    : supabase.from('categorias').insert(payload).select().single();

  const { data, error } = await query;
  if (error) {
    if (error.code === '23505') throw new Error('Já existe uma categoria com este nome.');
    throw error;
  }

  return {
    id: data.id,
    nome: data.nome,
    descricao: data.descricao,
    ativo: data.ativo,
    ordem: data.ordem,
  };
}
