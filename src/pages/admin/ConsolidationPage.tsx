import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Share2,
  ShoppingCart,
  Square,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { consolidateRequests } from '@/domain/consolidation';
import { formatShoppingListForWhatsApp } from '@/domain/whatsappFormatter';
import {
  formatDateTime,
  formatItemDisplayName,
  formatQuantity,
  toLocalDateInputValue,
} from '@/lib/formatters';
import { useShare } from '@/hooks/useShare';
import { fetchCatalog } from '@/services/catalogService';
import { fetchAllRequests } from '@/services/requestService';
import type { CatalogSnapshot, Solicitacao } from '@/types/domain';

type PeriodPreset = 'hoje' | '7dias' | 'mes' | 'todas';

function matchesPeriod(iso: string, preset: PeriodPreset): boolean {
  if (preset === 'todas') return true;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();

  if (preset === 'hoje') {
    return toLocalDateInputValue(iso) === toLocalDateInputValue(now.toISOString());
  }
  if (preset === '7dias') {
    return now.getTime() - d.getTime() <= 7 * 24 * 60 * 60 * 1000;
  }
  return (
    d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  );
}

export function ConsolidationPage() {
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [requests, setRequests] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodPreset>('7dias');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [includeDate, setIncludeDate] = useState(false);
  const [includeOriginsInText, setIncludeOriginsInText] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const { copied, canNativeShare, copyText, shareText } = useShare();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catData, reqData] = await Promise.all([
        fetchCatalog({ includeInactive: true }),
        fetchAllRequests(),
      ]);
      const active = reqData.filter((r) => r.status !== 'cancelado');
      setCatalog(catData);
      setRequests(active);
      setSelectedIds(
        new Set(active.filter((r) => matchesPeriod(r.criadoEm, '7dias')).map((r) => r.id))
      );
    } catch (err) {
      setToast({
        id: Date.now(),
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar dados.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const visibleRequests = useMemo(
    () => requests.filter((r) => matchesPeriod(r.criadoEm, period)),
    [requests, period]
  );

  const handleChangePeriod = (next: PeriodPreset) => {
    setPeriod(next);
    setSelectedIds(
      new Set(
        requests
          .filter((r) => matchesPeriod(r.criadoEm, next))
          .map((r) => r.id)
      )
    );
  };

  const selectedRequests = useMemo(
    () => visibleRequests.filter((r) => selectedIds.has(r.id)),
    [visibleRequests, selectedIds]
  );

  const consolidacao = useMemo(() => {
    if (!catalog) return null;
    return consolidateRequests({
      solicitacoes: selectedRequests,
      responsaveis: catalog.responsaveis,
      categorias: catalog.categorias,
      unidades: catalog.unidades,
    });
  }, [catalog, selectedRequests]);

  const whatsappText = useMemo(() => {
    if (!consolidacao || consolidacao.totalItensConsolidados === 0) return '';
    return formatShoppingListForWhatsApp(consolidacao, {
      incluirData: includeDate,
      incluirOrigens: includeOriginsInText,
    });
  }, [consolidacao, includeDate, includeOriginsInText]);

  const respMap = useMemo(
    () => new Map((catalog?.responsaveis ?? []).map((r) => [r.id, r])),
    [catalog]
  );
  const catMap = useMemo(
    () => new Map((catalog?.categorias ?? []).map((c) => [c.id, c])),
    [catalog]
  );

  const toggleRequest = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedIds(new Set(visibleRequests.map((r) => r.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleCopy = async () => {
    if (!whatsappText) return;
    const ok = await copyText(whatsappText);
    setToast({
      id: Date.now(),
      type: ok ? 'success' : 'error',
      text: ok
        ? 'Lista copiada! Pronto para colar no WhatsApp.'
        : 'Não foi possível copiar o texto.',
    });
  };

  const handleShare = async () => {
    if (!whatsappText) return;
    const res = await shareText('Lista de compras', whatsappText);
    if (res === 'copied') {
      setToast({
        id: Date.now(),
        type: 'success',
        text: 'Lista copiada para a área de transferência.',
      });
    } else if (res === 'error') {
      setToast({
        id: Date.now(),
        type: 'error',
        text: 'Não foi possível compartilhar agora.',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        <p className="mt-3 text-sm">Carregando solicitações para consolidação...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Gerar lista de compras
        </h1>
        <p className="text-sm text-stone-500">
          Escolha o período e marque as solicitações emitidas para somar os produtos automaticamente.
        </p>
      </div>

      {/* Seleção de solicitações */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-bold text-stone-900">
              1. Solicitações incluídas ({selectedRequests.length}/
              {visibleRequests.length})
            </h2>

            <div className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-semibold">
              {(
                [
                  ['hoje', 'Hoje'],
                  ['7dias', '7 dias'],
                  ['mes', 'Este mês'],
                  ['todas', 'Todas'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleChangePeriod(id)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    period === id
                      ? 'bg-white text-brand-800 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={selectAllVisible}
              className="text-brand-700 hover:underline"
            >
              Selecionar todas
            </button>
            <span className="text-stone-300">|</span>
            <button
              type="button"
              onClick={clearSelection}
              className="text-stone-500 hover:underline"
            >
              Limpar
            </button>
          </div>
        </div>

        {visibleRequests.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-200 bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
            Nenhuma solicitação encontrada neste período.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRequests.map((sol) => {
              const checked = selectedIds.has(sol.id);
              const resp = respMap.get(sol.responsavelId);
              const cat = catMap.get(sol.categoriaId);

              return (
                <button
                  key={sol.id}
                  type="button"
                  onClick={() => toggleRequest(sol.id)}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    checked
                      ? 'border-brand-600 bg-brand-50/70'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                  ) : (
                    <Square className="mt-0.5 h-5 w-5 shrink-0 text-stone-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-stone-600">
                        {sol.codigo}
                      </span>
                      <span className="text-[11px] font-medium text-stone-500">
                        {sol.itens.length} item(ns)
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-semibold text-stone-900">
                      {resp?.nome} • {cat?.nome}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {formatDateTime(sol.criadoEm)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Resultado consolidado + WhatsApp */}
      {!consolidacao || consolidacao.totalItensConsolidados === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Nenhuma solicitação selecionada"
          description="Marque uma ou mais solicitações acima para gerar a lista consolidada automaticamente."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-stone-900">
                2. Resultado consolidado ({consolidacao.totalItensConsolidados}{' '}
                item(ns))
              </h2>

              <div className="flex flex-wrap gap-2">
                {consolidacao.totalConflitosUnidade > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Unidades diferentes detectadas
                  </span>
                )}
                {consolidacao.totalTemporarios > 0 && (
                  <span className="rounded-full bg-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-700">
                    {consolidacao.totalTemporarios} novo(s)
                  </span>
                )}
              </div>
            </div>

            {consolidacao.grupos.map((grupo) => (
              <div
                key={grupo.categoriaId}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white"
              >
                <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-4 py-2.5">
                  <h3 className="text-xs font-bold tracking-wider text-stone-700 uppercase">
                    {grupo.categoriaNome}
                  </h3>
                  <span className="text-xs text-stone-500">
                    {grupo.itens.length} item(ns)
                  </span>
                </div>

                <ul className="divide-y divide-stone-100">
                  {grupo.itens.map((item) => {
                    const expanded = expandedKeys.has(item.chave);
                    return (
                      <li key={item.chave} className="bg-white">
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.chave)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-stone-50"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-semibold text-stone-900">
                                {formatItemDisplayName(
                                  item.nomeItem,
                                  item.apresentacaoItem
                                )}
                              </span>
                              {item.ehTemporario && (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Novo
                                </span>
                              )}
                              {item.temConflitoUnidade && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                  <AlertTriangle className="h-3 w-3" />
                                  Unidade diferente
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-stone-500">
                              {item.origens.length} origem(ns) — toque para ver detalhes
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-sm font-bold text-brand-800">
                              {formatQuantity(item.quantidadeTotal)}{' '}
                              {item.unidadeSigla}
                            </span>
                            {expanded ? (
                              <ChevronUp className="h-4 w-4 text-stone-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-stone-400" />
                            )}
                          </div>
                        </button>

                        {expanded && (
                          <div className="border-t border-stone-100 bg-stone-50/70 px-4 py-2.5">
                            <ul className="space-y-1.5 text-xs text-stone-700">
                              {item.origens.map((orig, idx) => (
                                <li
                                  key={`${orig.solicitacaoId}-${idx}`}
                                  className="flex flex-wrap items-center justify-between gap-2"
                                >
                                  <div>
                                    <span className="font-mono font-semibold text-stone-500">
                                      {orig.codigo}
                                    </span>{' '}
                                    •{' '}
                                    <span className="font-semibold text-stone-900">
                                      {orig.responsavelNome}
                                    </span>{' '}
                                    ({orig.categoriaSolicitacaoNome})
                                    {orig.observacao && (
                                      <span className="ml-1 text-stone-500">
                                        — "{orig.observacao}"
                                      </span>
                                    )}
                                  </div>
                                  <span className="font-bold text-stone-900">
                                    {formatQuantity(orig.quantidade)}{' '}
                                    {orig.unidadeSigla}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>

          {/* Painel WhatsApp */}
          <aside>
            <div className="sticky top-20 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
              <h2 className="text-sm font-bold text-stone-900">
                3. Enviar pelo WhatsApp
              </h2>

              <div className="mt-3 space-y-2 text-xs text-stone-700">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeDate}
                    onChange={(e) => setIncludeDate(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                  />
                  Incluir data de hoje no topo
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeOriginsInText}
                    onChange={(e) => setIncludeOriginsInText(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                  />
                  Incluir origem de cada quantidade
                </label>
              </div>

              <pre className="mt-3 max-h-80 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-stone-800">
                {whatsappText}
              </pre>

              <div className="mt-3 grid gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-800 active:scale-[0.99]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Texto copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copiar para WhatsApp
                    </>
                  )}
                </button>

                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-600 bg-brand-50 px-4 py-2.5 text-sm font-bold text-brand-800 transition hover:bg-brand-100"
                  >
                    <Share2 className="h-4 w-4" />
                    Compartilhar pelo celular
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
