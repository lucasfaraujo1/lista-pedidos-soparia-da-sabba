import { normalizeText } from '@/lib/formatters';
import type {
  Categoria,
  GrupoConsolidadoCategoria,
  ItemConsolidado,
  Responsavel,
  ResultadoConsolidacao,
  Solicitacao,
  UnidadeMedida,
} from '@/types/domain';

interface ConsolidationContext {
  solicitacoes: Solicitacao[];
  responsaveis: Responsavel[];
  categorias: Categoria[];
  unidades: UnidadeMedida[];
}

function toMilli(value: number): number {
  return Math.round(value * 1000);
}

function fromMilli(value: number): number {
  return value / 1000;
}

/**
 * Gera a chave determinística de agrupamento respeitando rigorosamente:
 * - Produtos cadastrados: agrupa somente mesmo `produtoId` + mesma `unidadeId`.
 * - Produtos temporários: agrupa somente se nome normalizado, apresentação normalizada,
 *   unidade e observação normalizada coincidirem exatamente.
 */
function buildConsolidationKey(
  item: Solicitacao['itens'][number]
): string {
  if (!item.ehTemporario && item.produtoId) {
    return `prod:${item.produtoId}|un:${item.unidadeId}`;
  }

  const nomeNorm = normalizeText(item.nomeItem);
  const aprNorm = normalizeText(item.apresentacaoItem ?? '');
  const obsNorm = normalizeText(item.observacao ?? '');
  return `temp:${nomeNorm}|apr:${aprNorm}|un:${item.unidadeId}|obs:${obsNorm}`;
}

/**
 * Identificador do produto "lógico" (independente de unidade), usado apenas
 * para detectar conflitos de unidade (ex.: Tomate em `kg` e em `cx`).
 */
function buildProductIdentity(item: Solicitacao['itens'][number]): string {
  if (!item.ehTemporario && item.produtoId) {
    return `prod:${item.produtoId}`;
  }
  const nomeNorm = normalizeText(item.nomeItem);
  const aprNorm = normalizeText(item.apresentacaoItem ?? '');
  return `temp:${nomeNorm}|apr:${aprNorm}`;
}

/**
 * Consolida os itens das solicitações selecionadas sem alterar nenhum dado original.
 * - Soma quantidades com aritmética inteira (milésimos) para evitar erros de float.
 * - Nunca soma unidades diferentes automaticamente.
 * - Preserva rastreabilidade completa de origem.
 */
export function consolidateRequests({
  solicitacoes,
  responsaveis,
  categorias,
  unidades,
}: ConsolidationContext): ResultadoConsolidacao {
  const respMap = new Map(responsaveis.map((r) => [r.id, r]));
  const catMap = new Map(categorias.map((c) => [c.id, c]));
  const unitMap = new Map(unidades.map((u) => [u.id, u]));

  const itemsMap = new Map<
    string,
    {
      item: ItemConsolidado;
      totalMilli: number;
      identityKey: string;
    }
  >();

  // Rastreia quais unidades aparecem para cada identidade de produto
  const unitsByIdentity = new Map<string, Set<string>>();

  for (const sol of solicitacoes) {
    const resp = respMap.get(sol.responsavelId);
    const catSol = catMap.get(sol.categoriaId);

    for (const solItem of sol.itens) {
      const chave = buildConsolidationKey(solItem);
      const identityKey = buildProductIdentity(solItem);
      const catItem = catMap.get(solItem.categoriaId) ?? catSol;
      const unit = unitMap.get(solItem.unidadeId);

      const unitSet = unitsByIdentity.get(identityKey) ?? new Set<string>();
      unitSet.add(solItem.unidadeId);
      unitsByIdentity.set(identityKey, unitSet);

      const origem = {
        solicitacaoId: sol.id,
        codigo: sol.codigo,
        responsavelId: sol.responsavelId,
        responsavelNome: resp?.nome ?? 'Responsável removido',
        categoriaSolicitacaoNome: catSol?.nome ?? 'Sem categoria',
        quantidade: solItem.quantidade,
        unidadeSigla: unit?.sigla ?? 'un',
        observacao: solItem.observacao,
        criadoEm: sol.criadoEm,
      };

      const existing = itemsMap.get(chave);
      if (existing) {
        existing.totalMilli += toMilli(solItem.quantidade);
        existing.item.quantidadeTotal = fromMilli(existing.totalMilli);
        existing.item.origens.push(origem);
      } else {
        itemsMap.set(chave, {
          identityKey,
          totalMilli: toMilli(solItem.quantidade),
          item: {
            chave,
            produtoId: solItem.produtoId,
            nomeItem: solItem.nomeItem,
            apresentacaoItem: solItem.apresentacaoItem,
            categoriaId: catItem?.id ?? solItem.categoriaId,
            categoriaNome: catItem?.nome ?? 'Outros',
            categoriaOrdem: catItem?.ordem ?? 999,
            unidadeId: solItem.unidadeId,
            unidadeSigla: unit?.sigla ?? 'un',
            unidadeNome: unit?.nome ?? 'Unidade',
            quantidadeTotal: fromMilli(toMilli(solItem.quantidade)),
            ehTemporario: solItem.ehTemporario,
            temConflitoUnidade: false,
            origens: [origem],
          },
        });
      }
    }
  }

  // Marcar conflitos de unidade (mesmo produto aparecendo em 2+ unidades diferentes)
  let totalConflitosUnidade = 0;
  let totalTemporarios = 0;
  const gruposMap = new Map<string, GrupoConsolidadoCategoria>();

  for (const entry of itemsMap.values()) {
    const unitCount = unitsByIdentity.get(entry.identityKey)?.size ?? 1;
    if (unitCount > 1) {
      entry.item.temConflitoUnidade = true;
      totalConflitosUnidade += 1;
    }
    if (entry.item.ehTemporario) {
      totalTemporarios += 1;
    }

    // Ordenar origens por data crescente (mais antigo primeiro)
    entry.item.origens.sort(
      (a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime()
    );

    const existingGroup = gruposMap.get(entry.item.categoriaId);
    if (existingGroup) {
      existingGroup.itens.push(entry.item);
    } else {
      gruposMap.set(entry.item.categoriaId, {
        categoriaId: entry.item.categoriaId,
        categoriaNome: entry.item.categoriaNome,
        categoriaOrdem: entry.item.categoriaOrdem,
        itens: [entry.item],
      });
    }
  }

  const grupos = Array.from(gruposMap.values())
    .sort((a, b) => {
      if (a.categoriaOrdem !== b.categoriaOrdem) {
        return a.categoriaOrdem - b.categoriaOrdem;
      }
      return a.categoriaNome.localeCompare(b.categoriaNome, 'pt-BR');
    })
    .map((grupo) => ({
      ...grupo,
      itens: [...grupo.itens].sort((a, b) => {
        const nameCmp = a.nomeItem.localeCompare(b.nomeItem, 'pt-BR');
        if (nameCmp !== 0) return nameCmp;
        const aprCmp = (a.apresentacaoItem ?? '').localeCompare(
          b.apresentacaoItem ?? '',
          'pt-BR'
        );
        if (aprCmp !== 0) return aprCmp;
        return a.unidadeSigla.localeCompare(b.unidadeSigla, 'pt-BR');
      }),
    }));

  return {
    grupos,
    totalItensConsolidados: itemsMap.size,
    totalSolicitacoes: solicitacoes.length,
    totalConflitosUnidade,
    totalTemporarios,
  };
}
