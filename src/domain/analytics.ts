import {
  formatItemDisplayName,
  formatQuantity,
  normalizeText,
} from '@/lib/formatters';
import type {
  Categoria,
  Responsavel,
  Solicitacao,
  UnidadeMedida,
} from '@/types/domain';

export interface MonthKey {
  year: number;
  month: number; // 1..12
  key: string; // "YYYY-MM"
}

export function getMonthKey(iso: string): MonthKey | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  return {
    year,
    month,
    key: `${year}-${String(month).padStart(2, '0')}`,
  };
}

export function buildMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function formatMonthLabel(key: string, short = false): string {
  const [yStr, mStr] = key.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return key;
  const d = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('pt-BR', {
    month: short ? 'short' : 'long',
    year: short ? '2-digit' : 'numeric',
  })
    .format(d)
    .replace('.', '')
    .replace(/^./, (c) => c.toUpperCase());
}

/**
 * Gera a lista de chaves YYYY-MM dos últimos `count` meses até `referenceDate`.
 */
export function getLastMonthsKeys(
  count: number,
  referenceDate: Date = new Date()
): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    keys.push(buildMonthKey(d.getFullYear(), d.getMonth() + 1));
  }
  return keys;
}

export interface ProductAggregate {
  chave: string;
  nomeItem: string;
  apresentacaoItem: string | null;
  categoriaId: string;
  categoriaNome: string;
  unidadeId: string;
  unidadeSigla: string;
  quantidadeTotal: number;
  ocorrencias: number;
  ehTemporario: boolean;
}

export interface CategoryAggregate {
  categoriaId: string;
  categoriaNome: string;
  solicitacoesCount: number;
  itensCount: number;
}

export interface ResponsibleAggregate {
  responsavelId: string;
  responsavelNome: string;
  solicitacoesCount: number;
  itensCount: number;
}

export interface PeriodSummary {
  totalSolicitacoes: number;
  totalCanceladas: number;
  totalItensRegistrados: number;
  totalCompradas: number;
  totalPendentes: number;
  produtos: ProductAggregate[];
  categorias: CategoryAggregate[];
  responsaveis: ResponsibleAggregate[];
}

export interface MonthlyTrendPoint {
  monthKey: string;
  labelShort: string;
  labelLong: string;
  solicitacoesCount: number;
  itensCount: number;
}

export interface ProductComparisonRow {
  chave: string;
  nomeItem: string;
  apresentacaoItem: string | null;
  categoriaNome: string;
  unidadeSigla: string;
  qtdMesA: number;
  qtdMesB: number;
  diferenca: number;
  variacaoPercentual: number | null; // null quando mês A é 0
}

function toMilli(v: number): number {
  return Math.round(v * 1000);
}

function fromMilli(v: number): number {
  return v / 1000;
}

function itemAggregateKey(item: Solicitacao['itens'][number]): string {
  if (!item.ehTemporario && item.produtoId) {
    return `prod:${item.produtoId}|un:${item.unidadeId}`;
  }
  return `temp:${normalizeText(item.nomeItem)}|apr:${normalizeText(
    item.apresentacaoItem ?? ''
  )}|un:${item.unidadeId}`;
}

/**
 * Filtra solicitações pertencentes às chaves de mês informadas (ignorando canceladas por padrão).
 */
export function filterRequestsByMonths(
  solicitacoes: Solicitacao[],
  monthKeys: string[],
  includeCanceled = false
): Solicitacao[] {
  const keySet = new Set(monthKeys);
  return solicitacoes.filter((s) => {
    if (!includeCanceled && s.status === 'cancelado') return false;
    const mk = getMonthKey(s.criadoEm);
    return mk !== null && keySet.has(mk.key);
  });
}

/**
 * Calcula levantamento completo de um período (um mês ou acumulado de N meses).
 * Nunca soma unidades diferentes automaticamente.
 */
export function summarizePeriod(
  solicitacoes: Solicitacao[],
  responsaveis: Responsavel[],
  categorias: Categoria[],
  unidades: UnidadeMedida[],
  options?: { includeCanceled?: boolean }
): PeriodSummary {
  const includeCanceled = options?.includeCanceled ?? false;
  const respMap = new Map(responsaveis.map((r) => [r.id, r]));
  const catMap = new Map(categorias.map((c) => [c.id, c]));
  const unitMap = new Map(unidades.map((u) => [u.id, u]));

  let totalCanceladas = 0;
  let totalCompradas = 0;
  let totalPendentes = 0;
  let totalSolicitacoes = 0;
  let totalItensRegistrados = 0;

  const prodMap = new Map<string, { agg: ProductAggregate; totalMilli: number }>();
  const catAggMap = new Map<string, CategoryAggregate>();
  const respAggMap = new Map<string, ResponsibleAggregate>();

  for (const sol of solicitacoes) {
    if (sol.status === 'cancelado') {
      totalCanceladas += 1;
      if (!includeCanceled) continue;
    }

    totalSolicitacoes += 1;
    if (sol.status === 'comprado') totalCompradas += 1;
    if (sol.status === 'pendente') totalPendentes += 1;

    const solCat = catMap.get(sol.categoriaId);
    const catAgg = catAggMap.get(sol.categoriaId) ?? {
      categoriaId: sol.categoriaId,
      categoriaNome: solCat?.nome ?? 'Outros',
      solicitacoesCount: 0,
      itensCount: 0,
    };
    catAgg.solicitacoesCount += 1;
    catAgg.itensCount += sol.itens.length;
    catAggMap.set(sol.categoriaId, catAgg);

    const solResp = respMap.get(sol.responsavelId);
    const respAgg = respAggMap.get(sol.responsavelId) ?? {
      responsavelId: sol.responsavelId,
      responsavelNome: solResp?.nome ?? 'Responsável',
      solicitacoesCount: 0,
      itensCount: 0,
    };
    respAgg.solicitacoesCount += 1;
    respAgg.itensCount += sol.itens.length;
    respAggMap.set(sol.responsavelId, respAgg);

    for (const item of sol.itens) {
      totalItensRegistrados += 1;
      const chave = itemAggregateKey(item);
      const itemCat = catMap.get(item.categoriaId) ?? solCat;
      const unit = unitMap.get(item.unidadeId);

      const existing = prodMap.get(chave);
      if (existing) {
        existing.totalMilli += toMilli(item.quantidade);
        existing.agg.quantidadeTotal = fromMilli(existing.totalMilli);
        existing.agg.ocorrencias += 1;
      } else {
        const milli = toMilli(item.quantidade);
        prodMap.set(chave, {
          totalMilli: milli,
          agg: {
            chave,
            nomeItem: item.nomeItem,
            apresentacaoItem: item.apresentacaoItem,
            categoriaId: itemCat?.id ?? item.categoriaId,
            categoriaNome: itemCat?.nome ?? 'Outros',
            unidadeId: item.unidadeId,
            unidadeSigla: unit?.sigla ?? 'un',
            quantidadeTotal: fromMilli(milli),
            ocorrencias: 1,
            ehTemporario: item.ehTemporario,
          },
        });
      }
    }
  }

  const produtos = Array.from(prodMap.values())
    .map((e) => e.agg)
    .sort((a, b) => {
      if (b.ocorrencias !== a.ocorrencias) return b.ocorrencias - a.ocorrencias;
      if (b.quantidadeTotal !== a.quantidadeTotal) {
        return b.quantidadeTotal - a.quantidadeTotal;
      }
      return a.nomeItem.localeCompare(b.nomeItem, 'pt-BR');
    });

  const categoriasAgg = Array.from(catAggMap.values()).sort(
    (a, b) => b.itensCount - a.itensCount
  );

  const responsaveisAgg = Array.from(respAggMap.values()).sort(
    (a, b) => b.solicitacoesCount - a.solicitacoesCount
  );

  return {
    totalSolicitacoes,
    totalCanceladas,
    totalItensRegistrados,
    totalCompradas,
    totalPendentes,
    produtos,
    categorias: categoriasAgg,
    responsaveis: responsaveisAgg,
  };
}

/**
 * Série mensal para gráficos de barras (últimos 3, 6 ou 12 meses).
 */
export function buildMonthlyTrend(
  solicitacoes: Solicitacao[],
  monthKeys: string[],
  includeCanceled = false
): MonthlyTrendPoint[] {
  const buckets = new Map<string, { solicitacoesCount: number; itensCount: number }>();
  for (const key of monthKeys) {
    buckets.set(key, { solicitacoesCount: 0, itensCount: 0 });
  }

  for (const sol of solicitacoes) {
    if (!includeCanceled && sol.status === 'cancelado') continue;
    const mk = getMonthKey(sol.criadoEm);
    if (!mk) continue;
    const bucket = buckets.get(mk.key);
    if (!bucket) continue;
    bucket.solicitacoesCount += 1;
    bucket.itensCount += sol.itens.length;
  }

  return monthKeys.map((key) => ({
    monthKey: key,
    labelShort: formatMonthLabel(key, true),
    labelLong: formatMonthLabel(key, false),
    solicitacoesCount: buckets.get(key)?.solicitacoesCount ?? 0,
    itensCount: buckets.get(key)?.itensCount ?? 0,
  }));
}

/**
 * Compara o volume pedido por produto (mesma unidade) entre Mês A (base) e Mês B.
 */
export function compareMonthsByProduct(
  solicitacoes: Solicitacao[],
  monthA: string,
  monthB: string,
  responsaveis: Responsavel[],
  categorias: Categoria[],
  unidades: UnidadeMedida[]
): {
  summaryA: PeriodSummary;
  summaryB: PeriodSummary;
  rows: ProductComparisonRow[];
} {
  const listA = filterRequestsByMonths(solicitacoes, [monthA]);
  const listB = filterRequestsByMonths(solicitacoes, [monthB]);

  const summaryA = summarizePeriod(listA, responsaveis, categorias, unidades);
  const summaryB = summarizePeriod(listB, responsaveis, categorias, unidades);

  const mapA = new Map(summaryA.produtos.map((p) => [p.chave, p]));
  const mapB = new Map(summaryB.produtos.map((p) => [p.chave, p]));
  const allKeys = new Set([...mapA.keys(), ...mapB.keys()]);

  const rows: ProductComparisonRow[] = [];
  for (const chave of allKeys) {
    const a = mapA.get(chave);
    const b = mapB.get(chave);
    const ref = b ?? a;
    if (!ref) continue;

    const qtdA = a?.quantidadeTotal ?? 0;
    const qtdB = b?.quantidadeTotal ?? 0;
    const diferenca = fromMilli(toMilli(qtdB) - toMilli(qtdA));
    const variacaoPercentual =
      qtdA > 0 ? Math.round(((qtdB - qtdA) / qtdA) * 100) : null;

    rows.push({
      chave,
      nomeItem: ref.nomeItem,
      apresentacaoItem: ref.apresentacaoItem,
      categoriaNome: ref.categoriaNome,
      unidadeSigla: ref.unidadeSigla,
      qtdMesA: qtdA,
      qtdMesB: qtdB,
      diferenca,
      variacaoPercentual,
    });
  }

  rows.sort((x, y) => {
    const diffMag = Math.abs(y.diferenca) - Math.abs(x.diferenca);
    if (diffMag !== 0) return diffMag;
    return x.nomeItem.localeCompare(y.nomeItem, 'pt-BR');
  });

  return { summaryA, summaryB, rows };
}

/**
 * Formata resumo de um período para colar em relatórios / WhatsApp se desejado.
 */
export function formatAnalyticsSummaryText(
  titulo: string,
  summary: PeriodSummary
): string {
  const lines = [
    `📊 ${titulo.toUpperCase()}`,
    `Solicitações: ${summary.totalSolicitacoes} | Itens pedidos: ${summary.totalItensRegistrados}`,
    '',
    'PRODUTOS MAIS PEDIDOS',
  ];
  for (const p of summary.produtos.slice(0, 15)) {
    lines.push(
      `- ${formatItemDisplayName(p.nomeItem, p.apresentacaoItem)}: ${formatQuantity(
        p.quantidadeTotal
      )} ${p.unidadeSigla} (${p.ocorrencias}x)`
    );
  }
  return lines.join('\n').trim();
}
