import { useCallback, useEffect, useMemo, useState } from 'react';
import { History, Loader2, Search, FilterX } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { RequestDetailModal } from '@/components/admin/RequestDetailModal';
import {
  formatDateTime,
  formatItemDisplayName,
  formatQuantity,
  normalizeText,
  toLocalDateInputValue,
} from '@/lib/formatters';
import { fetchCatalog } from '@/services/catalogService';
import { fetchAllRequests } from '@/services/requestService';
import type { CatalogSnapshot, Solicitacao } from '@/types/domain';

export function HistoryPage() {
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [requests, setRequests] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [responsavelId, setResponsavelId] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selected, setSelected] = useState<Solicitacao | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catData, reqData] = await Promise.all([
        fetchCatalog({ includeInactive: true }),
        fetchAllRequests(),
      ]);
      setCatalog(catData);
      setRequests(reqData.filter((r) => r.status !== 'cancelado'));
    } catch (err) {
      setToast({
        id: Date.now(),
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar histórico.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const respMap = useMemo(
    () => new Map((catalog?.responsaveis ?? []).map((r) => [r.id, r])),
    [catalog]
  );
  const catMap = useMemo(
    () => new Map((catalog?.categorias ?? []).map((c) => [c.id, c])),
    [catalog]
  );
  const unitMap = useMemo(
    () => new Map((catalog?.unidades ?? []).map((u) => [u.id, u])),
    [catalog]
  );

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    return requests.filter((r) => {
      if (responsavelId && r.responsavelId !== responsavelId) return false;
      if (categoriaId && r.categoriaId !== categoriaId) return false;
      const day = toLocalDateInputValue(r.criadoEm);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;

      if (q) {
        const respName = respMap.get(r.responsavelId)?.nome ?? '';
        const catName = catMap.get(r.categoriaId)?.nome ?? '';
        const matchHeader =
          normalizeText(r.codigo).includes(q) ||
          normalizeText(respName).includes(q) ||
          normalizeText(catName).includes(q) ||
          normalizeText(r.observacoes ?? '').includes(q);
        const matchItem = r.itens.some(
          (i) =>
            normalizeText(i.nomeItem).includes(q) ||
            normalizeText(i.apresentacaoItem ?? '').includes(q) ||
            normalizeText(i.observacao ?? '').includes(q)
        );
        if (!matchHeader && !matchItem) return false;
      }
      return true;
    });
  }, [
    requests,
    search,
    responsavelId,
    categoriaId,
    dateFrom,
    dateTo,
    respMap,
    catMap,
  ]);

  const hasFilters = Boolean(
    search || responsavelId || categoriaId || dateFrom || dateTo
  );

  const clearFilters = () => {
    setSearch('');
    setResponsavelId('');
    setCategoriaId('');
    setDateFrom('');
    setDateTo('');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        <p className="mt-3 text-sm">Carregando histórico...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Histórico</h1>
        <p className="text-sm text-stone-500">
          Consulte todas as solicitações emitidas e pesquise por produto, responsável ou período.
        </p>
      </div>

      {/* Filtros e busca */}
      <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por produto, código (SOL-0001), responsável ou observação..."
            className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 pr-4 pl-10 text-sm focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={responsavelId}
            onChange={(e) => setResponsavelId(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          >
            <option value="">Todos os responsáveis</option>
            {catalog?.responsaveis.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome}
              </option>
            ))}
          </select>

          <select
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          >
            <option value="">Todas as categorias</option>
            {catalog?.categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="Data inicial"
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            title="Data final"
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>{filtered.length} registro(s)</span>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
            >
              <FilterX className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabela responsiva / cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="Nenhum registro encontrado"
          description="Tente ajustar a pesquisa ou os filtros aplicados."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Data / Hora</th>
                  <th className="px-4 py-3">Responsável</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3">Produtos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((sol) => (
                  <tr
                    key={sol.id}
                    onClick={() => setSelected(sol)}
                    className="cursor-pointer transition hover:bg-stone-50"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-stone-600">
                      {sol.codigo}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-stone-600">
                      {formatDateTime(sol.criadoEm)}
                    </td>
                    <td className="px-4 py-3 font-medium text-stone-900">
                      {respMap.get(sol.responsavelId)?.nome}
                    </td>
                    <td className="px-4 py-3 text-stone-700">
                      {catMap.get(sol.categoriaId)?.nome}
                    </td>
                    <td className="max-w-md px-4 py-3 text-xs text-stone-600">
                      {sol.itens
                        .map(
                          (i) =>
                            `${formatItemDisplayName(i.nomeItem, i.apresentacaoItem)} (${formatQuantity(i.quantidade)} ${unitMap.get(i.unidadeId)?.sigla ?? 'un'})`
                        )
                        .join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-stone-100 md:hidden">
            {filtered.map((sol) => (
              <button
                key={sol.id}
                type="button"
                onClick={() => setSelected(sol)}
                className="w-full p-4 text-left transition hover:bg-stone-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-stone-500">
                    {sol.codigo}
                  </span>
                  <span className="text-xs text-stone-500">
                    {formatDateTime(sol.criadoEm)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-stone-900">
                  {respMap.get(sol.responsavelId)?.nome} •{' '}
                  {catMap.get(sol.categoriaId)?.nome}
                </p>
                <p className="mt-1.5 text-xs text-stone-700">
                  {sol.itens
                    .map(
                      (i) =>
                        `${formatItemDisplayName(i.nomeItem, i.apresentacaoItem)} (${formatQuantity(i.quantidade)} ${unitMap.get(i.unidadeId)?.sigla ?? 'un'})`
                    )
                    .join(', ')}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {catalog && (
        <RequestDetailModal
          solicitacao={selected}
          catalog={catalog}
          onClose={() => setSelected(null)}
          onChanged={(msg) => {
            setToast({ id: Date.now(), type: 'success', text: msg });
            loadData();
          }}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
