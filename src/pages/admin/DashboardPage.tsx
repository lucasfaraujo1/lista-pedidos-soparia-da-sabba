import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  FilterX,
  Loader2,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { RequestDetailModal } from '@/components/admin/RequestDetailModal';
import {
  formatDateTime,
  formatItemDisplayName,
  formatQuantity,
  toLocalDateInputValue,
} from '@/lib/formatters';
import { fetchCatalog } from '@/services/catalogService';
import { fetchAllRequests } from '@/services/requestService';
import type { CatalogSnapshot, Solicitacao } from '@/types/domain';

export function DashboardPage() {
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [requests, setRequests] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [responsavelId, setResponsavelId] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [selected, setSelected] = useState<Solicitacao | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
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
        text: err instanceof Error ? err.message : 'Erro ao carregar solicitações.',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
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

  const kpis = useMemo(() => {
    const today = toLocalDateInputValue(new Date().toISOString());
    let enviadasHoje = 0;
    let totalItens = 0;
    let temporarios = 0;
    for (const r of requests) {
      if (toLocalDateInputValue(r.criadoEm) === today) {
        enviadasHoje += 1;
      }
      totalItens += r.itens.length;
      temporarios += r.itens.filter((i) => i.ehTemporario).length;
    }
    return {
      total: requests.length,
      enviadasHoje,
      totalItens,
      temporarios,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (responsavelId && r.responsavelId !== responsavelId) return false;
      if (categoriaId && r.categoriaId !== categoriaId) return false;
      if (dateFilter && toLocalDateInputValue(r.criadoEm) !== dateFilter) {
        return false;
      }
      return true;
    });
  }, [requests, responsavelId, categoriaId, dateFilter]);

  const hasFilters = Boolean(responsavelId || categoriaId || dateFilter);

  const clearFilters = () => {
    setResponsavelId('');
    setCategoriaId('');
    setDateFilter('');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        <p className="mt-3 text-sm">Carregando painel...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Solicitações</h1>
          <p className="text-sm text-stone-500">
            Relação das listas enviadas pelos responsáveis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>

          <Link
            to="/admin/consolidacao"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-800"
          >
            <ShoppingCart className="h-4 w-4" />
            Gerar lista de compras
          </Link>
        </div>
      </div>

      {/* Indicadores simples */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Total emitidas</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{kpis.total}</p>
        </div>
        <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
          <p className="text-xs font-medium text-brand-800">Enviadas hoje</p>
          <p className="mt-1 text-2xl font-bold text-brand-900">
            {kpis.enviadasHoje}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Itens pedidos</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {kpis.totalItens}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs font-medium text-amber-800">Itens novos</p>
          <p className="mt-1 text-2xl font-bold text-amber-950">
            {kpis.temporarios}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-3">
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
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
            <span>{filteredRequests.length} solicitação(ões) encontrada(s)</span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
            >
              <FilterX className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* Lista de solicitações */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Nenhuma solicitação encontrada"
          description={
            hasFilters
              ? 'Ajuste os filtros acima para visualizar outros registros.'
              : 'Quando um responsável enviar um pedido pelo link público, ele aparecerá aqui.'
          }
        />
      ) : (
        <div className="grid gap-3">
          {filteredRequests.map((sol) => {
            const resp = respMap.get(sol.responsavelId);
            const cat = catMap.get(sol.categoriaId);
            const tempCount = sol.itens.filter((i) => i.ehTemporario).length;

            return (
              <button
                key={sol.id}
                type="button"
                onClick={() => setSelected(sol)}
                className="w-full rounded-2xl border border-stone-200 bg-white p-4 text-left transition hover:border-brand-400 hover:shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-stone-500">
                        {sol.codigo}
                      </span>
                      <span className="text-sm font-bold text-stone-900">
                        {resp?.nome ?? 'Responsável'}
                      </span>
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
                        {cat?.nome ?? 'Categoria'}
                      </span>
                      {tempCount > 0 && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          {tempCount} item(ns) novo(s)
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {formatDateTime(sol.criadoEm)}
                    </p>
                  </div>
                  <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">
                    {sol.itens.length} item(ns)
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {sol.itens.slice(0, 6).map((item) => (
                    <span
                      key={item.id}
                      className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs text-stone-700"
                    >
                      <span className="font-semibold">
                        {formatItemDisplayName(
                          item.nomeItem,
                          item.apresentacaoItem
                        )}
                      </span>{' '}
                      • {formatQuantity(item.quantidade)}{' '}
                      {unitMap.get(item.unidadeId)?.sigla ?? 'un'}
                    </span>
                  ))}
                  {sol.itens.length > 6 && (
                    <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
                      +{sol.itens.length - 6} item(ns)
                    </span>
                  )}
                </div>

                {sol.observacoes && (
                  <p className="mt-2.5 truncate text-xs text-stone-500">
                    Obs.: {sol.observacoes}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}

      {catalog && (
        <RequestDetailModal
          solicitacao={selected}
          catalog={catalog}
          onClose={() => setSelected(null)}
          onChanged={(message) => {
            setToast({ id: Date.now(), type: 'success', text: message });
            loadData(true);
          }}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
