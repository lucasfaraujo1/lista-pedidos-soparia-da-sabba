import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Loader2,
  Minus,
  Search,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import {
  buildMonthKey,
  buildMonthlyTrend,
  compareMonthsByProduct,
  filterRequestsByMonths,
  formatAnalyticsSummaryText,
  formatMonthLabel,
  getLastMonthsKeys,
  getMonthKey,
  summarizePeriod,
} from '@/domain/analytics';
import {
  formatItemDisplayName,
  formatQuantity,
  normalizeText,
} from '@/lib/formatters';
import { useShare } from '@/hooks/useShare';
import { fetchCatalog } from '@/services/catalogService';
import { fetchAllRequests } from '@/services/requestService';
import type { CatalogSnapshot, Solicitacao } from '@/types/domain';

type AnalyticsTab = 'mensal' | 'acumulado' | 'comparar';

function BarList({
  items,
  valueLabel,
}: {
  items: Array<{ id: string; label: string; value: number; sub?: string }>;
  valueLabel: (v: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const pct = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={item.id} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-stone-800">
                {item.label}
              </span>
              <span className="shrink-0 text-stone-600">
                <strong className="text-stone-900">
                  {valueLabel(item.value)}
                </strong>
                {item.sub ? ` • ${item.sub}` : ''}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AnalyticsPage() {
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [requests, setRequests] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<AnalyticsTab>('mensal');

  const now = useMemo(() => new Date(), []);
  const currentMonthKey = buildMonthKey(now.getFullYear(), now.getMonth() + 1);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthKey = buildMonthKey(
    prevMonthDate.getFullYear(),
    prevMonthDate.getMonth() + 1
  );

  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [windowMonths, setWindowMonths] = useState<3 | 6 | 12>(6);
  const [monthA, setMonthA] = useState(prevMonthKey);
  const [monthB, setMonthB] = useState(currentMonthKey);
  const [metric, setMetric] = useState<'itens' | 'solicitacoes'>('itens');
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const { copied, copyText } = useShare();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catData, reqData] = await Promise.all([
        fetchCatalog({ includeInactive: true }),
        fetchAllRequests(),
      ]);
      setCatalog(catData);
      setRequests(reqData);
    } catch (err) {
      setToast({
        id: Date.now(),
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar relatório.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Lista de meses disponíveis (últimos 12 meses + quaisquer meses antigos no banco)
  const availableMonths = useMemo(() => {
    const keys = new Set<string>(getLastMonthsKeys(12, now));
    for (const r of requests) {
      const mk = getMonthKey(r.criadoEm);
      if (mk) keys.add(mk.key);
    }
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [requests, now]);

  const monthSummary = useMemo(() => {
    if (!catalog) return null;
    const filtered = filterRequestsByMonths(requests, [selectedMonth]);
    return summarizePeriod(
      filtered,
      catalog.responsaveis,
      catalog.categorias,
      catalog.unidades
    );
  }, [catalog, requests, selectedMonth]);

  const accumulatedKeys = useMemo(
    () => getLastMonthsKeys(windowMonths, now),
    [windowMonths, now]
  );

  const accumulatedSummary = useMemo(() => {
    if (!catalog) return null;
    const filtered = filterRequestsByMonths(requests, accumulatedKeys);
    return summarizePeriod(
      filtered,
      catalog.responsaveis,
      catalog.categorias,
      catalog.unidades
    );
  }, [catalog, requests, accumulatedKeys]);

  const monthlyTrend = useMemo(
    () => buildMonthlyTrend(requests, accumulatedKeys),
    [requests, accumulatedKeys]
  );

  const comparison = useMemo(() => {
    if (!catalog) return null;
    return compareMonthsByProduct(
      requests,
      monthA,
      monthB,
      catalog.responsaveis,
      catalog.categorias,
      catalog.unidades
    );
  }, [catalog, requests, monthA, monthB]);

  const filterProducts = <
    T extends { nomeItem: string; apresentacaoItem: string | null; categoriaNome: string }
  >(
    list: T[]
  ) => {
    const q = normalizeText(productSearch);
    const catNorm = normalizeText(categoryFilter);
    return list.filter((p) => {
      if (catNorm && normalizeText(p.categoriaNome) !== catNorm) return false;
      if (!q) return true;
      return (
        normalizeText(p.nomeItem).includes(q) ||
        normalizeText(p.apresentacaoItem ?? '').includes(q) ||
        normalizeText(p.categoriaNome).includes(q)
      );
    });
  };

  const handleCopySummary = async () => {
    const activeSummary =
      tab === 'mensal' ? monthSummary : accumulatedSummary;
    if (!activeSummary) return;
    const titulo =
      tab === 'mensal'
        ? `Levantamento — ${formatMonthLabel(selectedMonth)}`
        : `Acumulado — últimos ${windowMonths} meses`;
    const ok = await copyText(formatAnalyticsSummaryText(titulo, activeSummary));
    setToast({
      id: Date.now(),
      type: ok ? 'success' : 'error',
      text: ok ? 'Resumo copiado!' : 'Não foi possível copiar o resumo.',
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        <p className="mt-3 text-sm">Calculando levantamento de dados...</p>
      </div>
    );
  }

  const maxTrend = Math.max(
    1,
    ...monthlyTrend.map((pt) =>
      metric === 'itens' ? pt.itensCount : pt.solicitacoesCount
    )
  );

  const deltaReq =
    comparison ? comparison.summaryB.totalSolicitacoes - comparison.summaryA.totalSolicitacoes : 0;
  const deltaItens =
    comparison ? comparison.summaryB.totalItensRegistrados - comparison.summaryA.totalItensRegistrados : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Levantamento de dados
          </h1>
          <p className="text-sm text-stone-500">
            Acompanhe o volume mensal, compare meses diferentes e veja o acumulado de 3, 6 ou 12 meses.
          </p>
        </div>

        {tab !== 'comparar' && (
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copiado!' : 'Copiar resumo'}
          </button>
        )}
      </div>

      {/* Abas */}
      <div className="inline-flex rounded-xl bg-stone-200/70 p-1">
        {(
          [
            ['mensal', 'Mês'],
            ['acumulado', 'Acumulado'],
            ['comparar', 'Comparar meses'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              tab === id
                ? 'bg-white text-brand-800 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ================= ABA MENSAL ================= */}
      {tab === 'mensal' && monthSummary && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <label className="text-sm font-semibold text-stone-700">
              Selecionar mês:
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium focus:border-brand-600 focus:outline-none"
            >
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-500">Solicitações</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {monthSummary.totalSolicitacoes}
              </p>
            </div>
            <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
              <p className="text-xs font-medium text-brand-800">Itens pedidos</p>
              <p className="mt-1 text-2xl font-bold text-brand-900">
                {monthSummary.totalItensRegistrados}
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-500">Produtos distintos</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {monthSummary.produtos.length}
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-500">Média por pedido</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {monthSummary.totalSolicitacoes > 0
                  ? formatQuantity(
                      monthSummary.totalItensRegistrados /
                        monthSummary.totalSolicitacoes
                    )
                  : '0'}
              </p>
            </div>
          </div>

          {monthSummary.totalSolicitacoes === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Sem pedidos neste mês"
              description="Escolha outro mês acima para visualizar os dados."
            />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-stone-200 bg-white p-4">
                  <h2 className="mb-3 text-sm font-bold text-stone-900">
                    Por categoria (itens pedidos)
                  </h2>
                  <BarList
                    items={monthSummary.categorias.map((c) => ({
                      id: c.categoriaId,
                      label: c.categoriaNome,
                      value: c.itensCount,
                      sub: `${c.solicitacoesCount} ped.`,
                    }))}
                    valueLabel={(v) => `${v} item(ns)`}
                  />
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-4">
                  <h2 className="mb-3 text-sm font-bold text-stone-900">
                    Por responsável (solicitações)
                  </h2>
                  <BarList
                    items={monthSummary.responsaveis.map((r) => ({
                      id: r.responsavelId,
                      label: r.responsavelNome,
                      value: r.solicitacoesCount,
                      sub: `${r.itensCount} itens`,
                    }))}
                    valueLabel={(v) => `${v} ped.`}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 p-4">
                  <h2 className="text-sm font-bold text-stone-900">
                    Produtos pedidos em {formatMonthLabel(selectedMonth)}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                      <input
                        type="search"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Filtrar produto..."
                        className="rounded-lg border border-stone-300 py-1.5 pr-3 pl-8 text-xs focus:border-brand-600 focus:outline-none"
                      />
                    </div>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-600 focus:outline-none"
                    >
                      <option value="">Todas categorias</option>
                      {catalog?.categorias.map((c) => (
                        <option key={c.id} value={c.nome}>
                          {c.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-500 uppercase">
                      <tr>
                        <th className="px-4 py-2.5">Produto</th>
                        <th className="px-4 py-2.5">Categoria</th>
                        <th className="px-4 py-2.5 text-right">Frequência</th>
                        <th className="px-4 py-2.5 text-right">Total pedido</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filterProducts(monthSummary.produtos).map((p) => (
                        <tr key={p.chave}>
                          <td className="px-4 py-2.5 font-medium text-stone-900">
                            {formatItemDisplayName(p.nomeItem, p.apresentacaoItem)}
                            {p.ehTemporario && (
                              <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                Novo
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-stone-600">
                            {p.categoriaNome}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs text-stone-600">
                            {p.ocorrencias}x
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold text-brand-800">
                            {formatQuantity(p.quantidadeTotal)} {p.unidadeSigla}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================= ABA ACUMULADO ================= */}
      {tab === 'acumulado' && accumulatedSummary && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-stone-700">
                Período acumulado:
              </span>
              {([3, 6, 12] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setWindowMonths(n)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    windowMonths === n
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-stone-300 bg-white text-stone-700 hover:border-brand-400'
                  }`}
                >
                  Últimos {n} meses
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMetric('itens')}
                className={`rounded-md px-2.5 py-1 transition ${
                  metric === 'itens'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-500'
                }`}
              >
                Itens
              </button>
              <button
                type="button"
                onClick={() => setMetric('solicitacoes')}
                className={`rounded-md px-2.5 py-1 transition ${
                  metric === 'solicitacoes'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-500'
                }`}
              >
                Solicitações
              </button>
            </div>
          </div>

          {/* Gráfico de evolução mensal */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <h2 className="mb-4 text-sm font-bold text-stone-900">
              Evolução mensal ({metric === 'itens' ? 'itens pedidos' : 'solicitações'})
            </h2>
            <div className="flex h-48 items-end gap-2 overflow-x-auto pt-4 pb-1">
              {monthlyTrend.map((pt) => {
                const val =
                  metric === 'itens' ? pt.itensCount : pt.solicitacoesCount;
                const heightPct = val > 0 ? Math.max(8, Math.round((val / maxTrend) * 100)) : 2;
                return (
                  <div
                    key={pt.monthKey}
                    className="flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
                    title={`${pt.labelLong}: ${pt.solicitacoesCount} solicitação(ões), ${pt.itensCount} item(ns)`}
                  >
                    <span className="text-[11px] font-bold text-stone-700">
                      {val}
                    </span>
                    <div className="flex h-32 w-full max-w-12 items-end rounded-lg bg-stone-100 p-0.5">
                      <div
                        className={`w-full rounded-md transition-all duration-300 ${
                          val > 0 ? 'bg-brand-600' : 'bg-stone-200'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium whitespace-nowrap text-stone-500">
                      {pt.labelShort}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-500">
                Total solicitações
              </p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {accumulatedSummary.totalSolicitacoes}
              </p>
            </div>
            <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
              <p className="text-xs font-medium text-brand-800">
                Total itens pedidos
              </p>
              <p className="mt-1 text-2xl font-bold text-brand-900">
                {accumulatedSummary.totalItensRegistrados}
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-500">
                Média por mês
              </p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {formatQuantity(accumulatedSummary.totalSolicitacoes / windowMonths)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-xs font-medium text-emerald-800">
                Produtos distintos
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-950">
                {accumulatedSummary.produtos.length}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 p-4">
              <h2 className="text-sm font-bold text-stone-900">
                Acumulado por produto (últimos {windowMonths} meses)
              </h2>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filtrar produto..."
                  className="rounded-lg border border-stone-300 py-1.5 pr-3 pl-8 text-xs focus:border-brand-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Produto</th>
                    <th className="px-4 py-2.5">Categoria</th>
                    <th className="px-4 py-2.5 text-right">Pedidos</th>
                    <th className="px-4 py-2.5 text-right">Total acumulado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filterProducts(accumulatedSummary.produtos).map((p) => (
                    <tr key={p.chave}>
                      <td className="px-4 py-2.5 font-medium text-stone-900">
                        {formatItemDisplayName(p.nomeItem, p.apresentacaoItem)}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-stone-600">
                        {p.categoriaNome}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-stone-600">
                        {p.ocorrencias}x
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-brand-800">
                        {formatQuantity(p.quantidadeTotal)} {p.unidadeSigla}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= ABA COMPARAR MESES ================= */}
      {tab === 'comparar' && comparison && (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-500 uppercase">
                Mês A (base)
              </label>
              <select
                value={monthA}
                onChange={(e) => setMonthA(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium focus:border-brand-600 focus:outline-none"
              >
                {availableMonths.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthLabel(mk)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-500 uppercase">
                Mês B (comparar)
              </label>
              <select
                value={monthB}
                onChange={(e) => setMonthB(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium focus:border-brand-600 focus:outline-none"
              >
                {availableMonths.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthLabel(mk)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-500">
                Solicitações ({formatMonthLabel(monthA, true)} →{' '}
                {formatMonthLabel(monthB, true)})
              </p>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <p className="text-xl font-bold text-stone-900">
                  {comparison.summaryA.totalSolicitacoes}{' '}
                  <span className="text-stone-400">→</span>{' '}
                  {comparison.summaryB.totalSolicitacoes}
                </p>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${
                    deltaReq > 0
                      ? 'bg-amber-100 text-amber-900'
                      : deltaReq < 0
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {deltaReq > 0 && <ArrowUpRight className="h-3.5 w-3.5" />}
                  {deltaReq < 0 && <ArrowDownRight className="h-3.5 w-3.5" />}
                  {deltaReq === 0 && <Minus className="h-3.5 w-3.5" />}
                  {deltaReq > 0 ? `+${deltaReq}` : deltaReq}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-500">
                Itens registrados ({formatMonthLabel(monthA, true)} →{' '}
                {formatMonthLabel(monthB, true)})
              </p>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <p className="text-xl font-bold text-stone-900">
                  {comparison.summaryA.totalItensRegistrados}{' '}
                  <span className="text-stone-400">→</span>{' '}
                  {comparison.summaryB.totalItensRegistrados}
                </p>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${
                    deltaItens > 0
                      ? 'bg-amber-100 text-amber-900'
                      : deltaItens < 0
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {deltaItens > 0 && <ArrowUpRight className="h-3.5 w-3.5" />}
                  {deltaItens < 0 && <ArrowDownRight className="h-3.5 w-3.5" />}
                  {deltaItens === 0 && <Minus className="h-3.5 w-3.5" />}
                  {deltaItens > 0 ? `+${deltaItens}` : deltaItens}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 p-4">
              <h2 className="text-sm font-bold text-stone-900">
                Comparação por produto (mesma unidade)
              </h2>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filtrar produto..."
                  className="rounded-lg border border-stone-300 py-1.5 pr-3 pl-8 text-xs focus:border-brand-600 focus:outline-none"
                />
              </div>
            </div>

            {comparison.rows.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-stone-500">
                Nenhum pedido encontrado nos dois meses selecionados.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Produto</th>
                      <th className="px-4 py-2.5 text-right">
                        {formatMonthLabel(monthA, true)}
                      </th>
                      <th className="px-4 py-2.5 text-right">
                        {formatMonthLabel(monthB, true)}
                      </th>
                      <th className="px-4 py-2.5 text-right">Diferença</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filterProducts(comparison.rows).map((row) => (
                      <tr key={row.chave}>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-stone-900">
                            {formatItemDisplayName(
                              row.nomeItem,
                              row.apresentacaoItem
                            )}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {row.categoriaNome}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-right text-stone-600">
                          {formatQuantity(row.qtdMesA)} {row.unidadeSigla}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-stone-900">
                          {formatQuantity(row.qtdMesB)} {row.unidadeSigla}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span
                            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${
                              row.diferenca > 0
                                ? 'bg-amber-100 text-amber-900'
                                : row.diferenca < 0
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {row.diferenca > 0 ? '+' : ''}
                            {formatQuantity(row.diferenca)} {row.unidadeSigla}
                            {row.variacaoPercentual !== null && (
                              <span className="ml-0.5 font-normal opacity-80">
                                ({row.variacaoPercentual > 0 ? '+' : ''}
                                {row.variacaoPercentual}%)
                              </span>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
