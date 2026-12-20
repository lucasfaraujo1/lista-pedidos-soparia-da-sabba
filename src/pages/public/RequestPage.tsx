import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CopyCheck,
  Loader2,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingBasket,
  Sparkles,
  Tag,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { APP_NAME } from '@/lib/env';
import {
  formatItemDisplayName,
  formatQuantity,
  normalizeText,
} from '@/lib/formatters';
import {
  findSimilarCatalogProducts,
  parsePositiveQuantity,
} from '@/domain/validation';
import { formatSingleRequestForWhatsApp } from '@/domain/whatsappFormatter';
import { fetchCatalog } from '@/services/catalogService';
import { submitPublicRequest } from '@/services/requestService';
import { useRequestDraft } from '@/hooks/useRequestDraft';
import { useShare } from '@/hooks/useShare';
import type { CatalogSnapshot, DraftItem, UnidadeMedida } from '@/types/domain';

type Step = 'responsavel' | 'categoria' | 'itens';

// 4 unidades principais exibidas como botões rápidos de um toque
const PRIMARY_UNIT_CODES = ['kg', 'pacote', 'caixa', 'unidade'];

function UnitQuickSelector({
  unidades,
  selectedId,
  onChange,
}: {
  unidades: UnidadeMedida[];
  selectedId: string;
  onChange: (id: string) => void;
}) {
  const primaryUnits = PRIMARY_UNIT_CODES.map((code) =>
    unidades.find((u) => u.codigo === code)
  ).filter((u): u is UnidadeMedida => Boolean(u));

  const extraUnits = unidades.filter(
    (u) => !PRIMARY_UNIT_CODES.includes(u.codigo)
  );
  const selectedIsExtra = extraUnits.some((u) => u.id === selectedId);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {primaryUnits.map((u) => {
        const active = u.id === selectedId;
        const label =
          u.codigo === 'unidade'
            ? 'un'
            : u.codigo === 'pacote'
            ? 'pct'
            : u.codigo === 'caixa'
            ? 'cx'
            : u.sigla;
        return (
          <button
            key={u.id}
            type="button"
            onClick={() => onChange(u.id)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              active
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-stone-300 bg-white text-stone-700 hover:border-brand-400'
            }`}
            title={u.nome}
          >
            {label}
          </button>
        );
      })}

      {extraUnits.length > 0 && (
        <select
          value={selectedIsExtra ? selectedId : ''}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          aria-label="Outras unidades"
          className={`rounded-lg border px-2 py-1.5 text-xs font-semibold focus:border-brand-600 focus:outline-none ${
            selectedIsExtra
              ? 'border-brand-700 bg-brand-700 text-white'
              : 'border-stone-300 bg-white text-stone-600'
          }`}
        >
          <option value="" className="bg-white text-stone-700">
            Mais...
          </option>
          {extraUnits.map((u) => (
            <option
              key={u.id}
              value={u.id}
              className="bg-white text-stone-900"
            >
              {u.nome} ({u.sigla})
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export function RequestPage() {
  const navigate = useNavigate();
  const {
    draft,
    setResponsavelId,
    setCategoriaId,
    setObservacoes,
    toggleCatalogItem,
    addItem,
    updateItem,
    removeItem,
    clearDraft,
  } = useRequestDraft();
  const { copyText } = useShare();

  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [step, setStep] = useState<Step>(() => {
    if (draft.responsavelId && draft.categoriaId) return 'itens';
    if (draft.responsavelId) return 'categoria';
    return 'responsavel';
  });

  const [search, setSearch] = useState('');
  const [showOtherCategories, setShowOtherCategories] = useState(false);

  // Novo item temporário inline
  const [tempOpen, setTempOpen] = useState(false);
  const [tempNome, setTempNome] = useState('');
  const [tempQtdRaw, setTempQtdRaw] = useState('1');
  const [tempUnidadeId, setTempUnidadeId] = useState('');
  const [tempObs, setTempObs] = useState('');
  const [tempError, setTempError] = useState<string | null>(null);

  // Controle visual de envio + cópia automática
  const [sendState, setSendState] = useState<
    'idle' | 'sending' | 'sent_copied' | 'sent_only'
  >('idle');
  const [honeypot, setHoneypot] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    fetchCatalog()
      .then((data) => {
        setCatalog(data);
        setTempUnidadeId(data.unidades[0]?.id ?? '');
        setLoadError(null);
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os dados iniciais.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const selectedResponsavel = useMemo(
    () =>
      catalog?.responsaveis.find((r) => r.id === draft.responsavelId) ?? null,
    [catalog, draft.responsavelId]
  );

  const availableCategorias = useMemo(() => {
    if (!catalog || !selectedResponsavel) return [];
    return catalog.categorias.filter((c) =>
      selectedResponsavel.categoriaIds.includes(c.id)
    );
  }, [catalog, selectedResponsavel]);

  const selectedCategoria = useMemo(
    () => availableCategorias.find((c) => c.id === draft.categoriaId) ?? null,
    [availableCategorias, draft.categoriaId]
  );

  const unitMap = useMemo(
    () => new Map((catalog?.unidades ?? []).map((u) => [u.id, u])),
    [catalog]
  );

  const catMap = useMemo(
    () => new Map((catalog?.categorias ?? []).map((c) => [c.id, c])),
    [catalog]
  );

  const selectedByProdutoId = useMemo(() => {
    const map = new Map<string, DraftItem>();
    for (const item of draft.itens) {
      if (!item.ehTemporario && item.produtoId) {
        map.set(item.produtoId, item);
      }
    }
    return map;
  }, [draft.itens]);

  const temporaryItems = useMemo(
    () => draft.itens.filter((i) => i.ehTemporario),
    [draft.itens]
  );

  const visibleCatalogProducts = useMemo(() => {
    if (!catalog) return [];
    const q = normalizeText(search);
    const filtered = catalog.produtos.filter((p) => {
      if (!p.ativo) return false;
      if (!showOtherCategories && p.categoriaId !== draft.categoriaId) {
        return false;
      }
      if (!q) return true;
      const catName = catMap.get(p.categoriaId)?.nome ?? '';
      return (
        normalizeText(p.nome).includes(q) ||
        normalizeText(p.apresentacao ?? '').includes(q) ||
        normalizeText(p.subgrupo ?? '').includes(q) ||
        normalizeText(catName).includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      const ordA = a.ordem ?? 0;
      const ordB = b.ordem ?? 0;
      if (ordA !== ordB) return ordA - ordB;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
  }, [catalog, draft.categoriaId, search, showOtherCategories, catMap]);

  const similarProducts = useMemo(() => {
    if (!catalog || !tempOpen) return [];
    return findSimilarCatalogProducts(tempNome, catalog.produtos).slice(0, 3);
  }, [catalog, tempOpen, tempNome]);

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  };

  const handleChooseResponsavel = (id: string) => {
    setResponsavelId(id);
    setSearch('');
    setShowOtherCategories(false);

    const resp = catalog?.responsaveis.find((r) => r.id === id);
    const linkedCats = (catalog?.categorias ?? []).filter(
      (c) => c.ativo && resp?.categoriaIds.includes(c.id)
    );
    // Se a área tem apenas 1 categoria (ex.: Chapa e Sanduíches), pula direto para a lista!
    if (linkedCats.length === 1) {
      setCategoriaId(linkedCats[0].id);
      setStep('itens');
    } else {
      setStep('categoria');
    }
  };

  const handleChooseCategoria = (id: string) => {
    setCategoriaId(id);
    setStep('itens');
    setSearch('');
    setShowOtherCategories(false);
  };

  const handleAddTemporary = (e: React.FormEvent) => {
    e.preventDefault();
    setTempError(null);
    const nome = tempNome.trim();
    if (nome.length < 2) {
      setTempError('Digite o nome do produto (mínimo 2 letras).');
      return;
    }
    const qtd = parsePositiveQuantity(tempQtdRaw);
    if (!qtd) {
      setTempError('Informe uma quantidade válida maior que zero.');
      return;
    }
    const unitId = tempUnidadeId || catalog?.unidades[0]?.id || '';
    if (!unitId) {
      setTempError('Selecione uma unidade.');
      return;
    }

    addItem({
      localId: crypto.randomUUID(),
      produtoId: null,
      nomeItem: nome,
      apresentacaoItem: null,
      categoriaId: draft.categoriaId,
      unidadeId: unitId,
      quantidade: qtd,
      ehTemporario: true,
      observacao: tempObs.trim() || null,
    });

    setTempNome('');
    setTempQtdRaw('1');
    setTempObs('');
    setTempOpen(false);
    notify('success', `"${nome}" incluído na lista.`);
  };

  const handleSendAndCopy = async () => {
    if (honeypot.trim().length > 0) return;
    if (!selectedResponsavel || !selectedCategoria) {
      notify('error', 'Selecione o responsável e a categoria.');
      return;
    }
    if (draft.itens.length === 0) {
      notify('error', 'Marque ao menos um produto.');
      return;
    }

    // Validar quantidades > 0
    for (const item of draft.itens) {
      if (!Number.isFinite(item.quantidade) || item.quantidade <= 0) {
        notify('error', `Quantidade inválida para "${item.nomeItem}".`);
        return;
      }
    }

    setSendState('sending');
    try {
      const receipt = await submitPublicRequest({
        responsavelId: selectedResponsavel.id,
        categoriaId: selectedCategoria.id,
        observacoes: draft.observacoes.trim() || null,
        itens: draft.itens.map((i) => ({
          produtoId: i.produtoId,
          nomeItem: i.nomeItem,
          apresentacaoItem: i.apresentacaoItem,
          categoriaId: i.categoriaId,
          unidadeId: i.unidadeId,
          quantidade: i.quantidade,
          ehTemporario: i.ehTemporario,
          observacao: i.observacao,
        })),
      });

      const itemsSummary = draft.itens.map((i) => ({
        nomeItem: i.nomeItem,
        apresentacaoItem: i.apresentacaoItem,
        quantidade: i.quantidade,
        unidadeSigla: unitMap.get(i.unidadeId)?.sigla ?? 'un',
        ehTemporario: i.ehTemporario,
        observacao: i.observacao,
      }));

      const whatsappText = formatSingleRequestForWhatsApp({
        codigo: receipt.codigo,
        responsavelNome: receipt.responsavelNome,
        categoriaNome: receipt.categoriaNome,
        criadoEm: receipt.criadoEm,
        observacoes: draft.observacoes.trim() || null,
        itens: itemsSummary,
      });

      const copiedOk = await copyText(whatsappText);
      setSendState(copiedOk ? 'sent_copied' : 'sent_only');

      // Breve pausa para a pessoa ver o botão mudar de cor para "Enviado e copiado!"
      await new Promise((resolve) => setTimeout(resolve, 650));

      clearDraft();
      navigate('/enviado', {
        replace: true,
        state: {
          receipt,
          whatsappText,
          copiedAutomatically: copiedOk,
        },
      });
    } catch (err) {
      setSendState('idle');
      notify(
        'error',
        err instanceof Error
          ? err.message
          : 'Erro ao enviar solicitação. Tente novamente.'
      );
    }
  };

  const hasSingleCategory = availableCategorias.length === 1;
  const totalSteps = selectedResponsavel && hasSingleCategory ? 2 : 3;
  const stepIndex =
    step === 'responsavel'
      ? 1
      : step === 'categoria'
      ? 2
      : hasSingleCategory
      ? 2
      : 3;

  return (
    <div className="min-h-screen bg-[#fafaf7] pb-28">
      <DemoBanner />

      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base leading-tight font-bold text-stone-900">
                {APP_NAME}
              </h1>
              <p className="text-xs text-stone-500">Solicitação de compras</p>
            </div>
          </div>

          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
            Passo {stepIndex} de {totalSteps}
          </span>
        </div>

        <div className="h-1 w-full bg-stone-100">
          <div
            className="h-full bg-brand-600 transition-all duration-300"
            style={{ width: `${Math.round((stepIndex / totalSteps) * 100)}%` }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-5">
        {loading && (
          <div className="flex flex-col items-center justify-center py-16 text-stone-500">
            <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
            <p className="mt-3 text-sm">Carregando opções...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
            <p className="text-sm font-semibold text-red-800">{loadError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {!loading && !loadError && catalog && (
          <>
            {(selectedResponsavel || selectedCategoria) && step !== 'responsavel' && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {selectedResponsavel && (
                  <button
                    type="button"
                    onClick={() => setStep('responsavel')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-700 transition hover:border-brand-400"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-brand-600" />
                    {selectedResponsavel.nome}
                  </button>
                )}
                {selectedCategoria && step !== 'categoria' && !hasSingleCategory && (
                  <button
                    type="button"
                    onClick={() => setStep('categoria')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-700 transition hover:border-brand-400"
                  >
                    <Tag className="h-3.5 w-3.5 text-brand-600" />
                    {selectedCategoria.nome}
                  </button>
                )}
              </div>
            )}

            {/* PASSO 1: Área (sem nome de pessoa) */}
            {step === 'responsavel' && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">
                    Qual área precisa de compras?
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Toque no setor correspondente para abrir a lista.
                  </p>
                </div>

                <div className="grid gap-3">
                  {catalog.responsaveis.map((resp) => {
                    const linkedCats = catalog.categorias.filter((c) =>
                      resp.categoriaIds.includes(c.id)
                    );
                    const totalItems = catalog.produtos.filter(
                      (p) =>
                        p.ativo && linkedCats.some((c) => c.id === p.categoriaId)
                    ).length;
                    const active = draft.responsavelId === resp.id;
                    return (
                      <button
                        key={resp.id}
                        type="button"
                        onClick={() => handleChooseResponsavel(resp.id)}
                        className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-5 text-left transition active:scale-[0.99] ${
                          active
                            ? 'border-brand-600 bg-brand-50'
                            : 'border-stone-200 bg-white hover:border-brand-400'
                        }`}
                      >
                        <div>
                          <p className="text-lg font-bold text-stone-900">
                            {resp.nome}
                          </p>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {linkedCats.length === 1
                              ? `Lista única • ${totalItems} opções`
                              : `${linkedCats.length} categorias • ${totalItems} opções`}
                          </p>
                        </div>
                        <ArrowRight className="h-5 w-5 shrink-0 text-brand-700" />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* PASSO 2: Categoria */}
            {step === 'categoria' && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">
                    Qual categoria precisa de compras?
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Categorias de{' '}
                    <span className="font-semibold text-stone-800">
                      {selectedResponsavel?.nome}
                    </span>
                    .
                  </p>
                </div>

                <div className="grid gap-3">
                  {availableCategorias.map((cat) => {
                    const count = catalog.produtos.filter(
                      (p) => p.ativo && p.categoriaId === cat.id
                    ).length;
                    const active = draft.categoriaId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleChooseCategoria(cat.id)}
                        className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition active:scale-[0.99] ${
                          active
                            ? 'border-brand-600 bg-brand-50'
                            : 'border-stone-200 bg-white hover:border-brand-400'
                        }`}
                      >
                        <div>
                          <p className="text-base font-bold text-stone-900">
                            {cat.nome}
                          </p>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {count} opção(ões) pronta(s) para marcar
                            {cat.descricao ? ` • ${cat.descricao}` : ''}
                          </p>
                        </div>
                        <ArrowRight className="h-5 w-5 shrink-0 text-brand-700" />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setStep('responsavel')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Trocar área
                </button>
              </section>
            )}

            {/* PASSO 3: Checklist direto na categoria + Enviar & Copiar */}
            {step === 'itens' && (
              <section className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-stone-900">
                      Marque o que está faltando
                    </h2>
                    <p className="mt-0.5 text-sm text-stone-500">
                      Toque no produto, escolha a quantidade e a unidade.
                    </p>
                  </div>
                  {draft.itens.length > 0 && (
                    <span className="shrink-0 rounded-full bg-brand-700 px-2.5 py-1 text-xs font-bold text-white">
                      {draft.itens.length} marcado(s)
                    </span>
                  )}
                </div>

                {/* Busca rápida */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filtrar produto..."
                      className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-4 pl-10 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-600">
                    <input
                      type="checkbox"
                      checked={showOtherCategories}
                      onChange={(e) => setShowOtherCategories(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                    />
                    Mostrar também produtos de outras categorias
                  </label>
                </div>

                {/* Lista de opções diretas para marcar (agrupadas visualmente por subgrupo/ordem) */}
                <div className="space-y-2.5">
                  {visibleCatalogProducts.map((prod, idx) => {
                    const selected = selectedByProdutoId.get(prod.id);
                    const isChecked = Boolean(selected);
                    const unit = unitMap.get(
                      selected?.unidadeId ?? prod.unidadePadraoId
                    );
                    const isOtherCat = prod.categoriaId !== draft.categoriaId;
                    const currentGroup = prod.subgrupo?.trim() || null;
                    const prevGroup =
                      idx > 0
                        ? visibleCatalogProducts[idx - 1].subgrupo?.trim() || null
                        : null;
                    const showGroupHeader =
                      Boolean(currentGroup) && currentGroup !== prevGroup;

                    return (
                      <div key={prod.id} className="space-y-2">
                        {showGroupHeader && (
                          <p
                            className={`px-1 text-[11px] font-bold tracking-wider text-stone-500 uppercase ${
                              idx > 0 ? 'pt-2' : ''
                            }`}
                          >
                            {currentGroup}
                          </p>
                        )}
                        <div
                          className={`rounded-2xl border-2 transition ${
                            isChecked
                              ? 'border-brand-600 bg-brand-50/40 shadow-xs'
                              : 'border-stone-200 bg-white hover:border-stone-300'
                          }`}
                        >
                        <button
                          type="button"
                          onClick={() =>
                            toggleCatalogItem({
                              produtoId: prod.id,
                              nomeItem: prod.nome,
                              apresentacaoItem: prod.apresentacao,
                              categoriaId: prod.categoriaId,
                              unidadeId:
                                prod.unidadePadraoId ||
                                catalog.unidades[0]?.id ||
                                '',
                              quantidade: 1,
                              ehTemporario: false,
                              observacao: null,
                            })
                          }
                          className="flex w-full items-center justify-between gap-3 p-3.5 text-left"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                                isChecked
                                  ? 'border-brand-700 bg-brand-700 text-white'
                                  : 'border-stone-300 bg-white'
                              }`}
                            >
                              {isChecked && <Check className="h-4 w-4 stroke-[3]" />}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-stone-900">
                                {formatItemDisplayName(
                                  prod.nome,
                                  prod.apresentacao
                                )}
                              </p>
                              <p className="truncate text-xs text-stone-500">
                                {isOtherCat &&
                                  `${catMap.get(prod.categoriaId)?.nome} • `}
                                {prod.descricao ?? `Padrão: ${unit?.sigla ?? 'un'}`}
                              </p>
                            </div>
                          </div>

                          {isChecked && selected && (
                            <span className="shrink-0 rounded-lg bg-brand-700 px-2 py-0.5 text-xs font-bold text-white">
                              {formatQuantity(selected.quantidade)}{' '}
                              {unit?.sigla ?? 'un'}
                            </span>
                          )}
                        </button>

                        {/* Controles inline de quantidade + botões de unidade */}
                        {isChecked && selected && (
                          <div className="space-y-3 border-t border-brand-200/70 px-3.5 pt-3 pb-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                              <div className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white p-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = Math.round(
                                      (selected.quantidade - 1) * 1000
                                    ) / 1000;
                                    if (next > 0) {
                                      updateItem(selected.localId, {
                                        quantidade: next,
                                      });
                                    }
                                  }}
                                  disabled={selected.quantidade <= 1}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-800 transition hover:bg-stone-200 disabled:opacity-40"
                                  aria-label="Diminuir"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={String(selected.quantidade).replace('.', ',')}
                                  onChange={(e) => {
                                    const parsed = parsePositiveQuantity(
                                      e.target.value
                                    );
                                    if (parsed !== null) {
                                      updateItem(selected.localId, {
                                        quantidade: parsed,
                                      });
                                    }
                                  }}
                                  aria-label="Quantidade"
                                  className="w-14 bg-transparent text-center text-base font-bold text-stone-900 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateItem(selected.localId, {
                                      quantidade:
                                        Math.round(
                                          (selected.quantidade + 1) * 1000
                                        ) / 1000,
                                    })
                                  }
                                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-800 transition hover:bg-stone-200"
                                  aria-label="Aumentar"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>

                              <UnitQuickSelector
                                unidades={catalog.unidades}
                                selectedId={selected.unidadeId}
                                onChange={(unidadeId) =>
                                  updateItem(selected.localId, { unidadeId })
                                }
                              />
                            </div>

                            <input
                              type="text"
                              value={selected.observacao ?? ''}
                              onChange={(e) =>
                                updateItem(selected.localId, {
                                  observacao: e.target.value || null,
                                })
                              }
                              maxLength={240}
                              placeholder="Observação opcional (ex.: marca, maduro...)"
                              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-800 focus:border-brand-600 focus:outline-none"
                            />
                          </div>
                        )}
                        </div>
                      </div>
                    );
                  })}

                  {visibleCatalogProducts.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-5 text-center text-sm text-stone-500">
                      Nenhum item encontrado nessa busca. Você pode adicionar um produto novo abaixo.
                    </div>
                  )}
                </div>

                {/* Itens temporários já adicionados */}
                {temporaryItems.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-bold tracking-wide text-stone-500 uppercase">
                      Produtos não cadastrados adicionados
                    </p>
                    {temporaryItems.map((item) => (
                      <div
                        key={item.localId}
                        className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-stone-900">
                              {item.nomeItem}{' '}
                              <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                Novo
                              </span>
                            </p>
                            {item.observacao && (
                              <p className="text-xs text-stone-600">
                                Obs.: {item.observacao}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.localId)}
                            className="rounded-lg p-1 text-stone-500 hover:bg-red-50 hover:text-red-600"
                            aria-label="Remover item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white p-1">
                            <button
                              type="button"
                              onClick={() => {
                                const next = Math.round(
                                  (item.quantidade - 1) * 1000
                                ) / 1000;
                                if (next > 0) {
                                  updateItem(item.localId, { quantidade: next });
                                }
                              }}
                              disabled={item.quantidade <= 1}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 disabled:opacity-40"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-10 text-center text-sm font-bold">
                              {formatQuantity(item.quantidade)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.localId, {
                                  quantidade:
                                    Math.round((item.quantidade + 1) * 1000) /
                                    1000,
                                })
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <UnitQuickSelector
                            unidades={catalog.unidades}
                            selectedId={item.unidadeId}
                            onChange={(unidadeId) =>
                              updateItem(item.localId, { unidadeId })
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Adicionar outro produto não cadastrado */}
                {!tempOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTempOpen(true);
                      if (search.trim() && !tempNome) {
                        setTempNome(search.trim());
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 bg-white px-4 py-3.5 text-sm font-semibold text-stone-700 transition hover:border-brand-500 hover:text-brand-800"
                  >
                    <Sparkles className="h-4 w-4 text-brand-600" />
                    Outro produto não cadastrado
                  </button>
                ) : (
                  <form
                    onSubmit={handleAddTemporary}
                    className="space-y-3 rounded-2xl border-2 border-amber-300 bg-white p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-stone-900">
                        Adicionar produto temporário
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTempOpen(false);
                          setTempError(null);
                        }}
                        className="text-xs font-medium text-stone-500 hover:text-stone-800"
                      >
                        Cancelar
                      </button>
                    </div>

                    <input
                      type="text"
                      value={tempNome}
                      onChange={(e) => setTempNome(e.target.value)}
                      placeholder="Nome do produto (ex.: Pimenta biquinho)"
                      maxLength={120}
                      autoFocus
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                    />

                    {similarProducts.length > 0 && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                        <p className="flex items-center gap-1 text-[11px] font-semibold text-amber-900">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Já existe parecido no catálogo:
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {similarProducts.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                toggleCatalogItem({
                                  produtoId: p.id,
                                  nomeItem: p.nome,
                                  apresentacaoItem: p.apresentacao,
                                  categoriaId: p.categoriaId,
                                  unidadeId: p.unidadePadraoId,
                                  quantidade: 1,
                                  ehTemporario: false,
                                  observacao: null,
                                });
                                setTempOpen(false);
                                setTempNome('');
                                notify('success', `"${p.nome}" marcado na lista.`);
                              }}
                              className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-950"
                            >
                              Marcar {formatItemDisplayName(p.nome, p.apresentacao)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={tempQtdRaw}
                        onChange={(e) => setTempQtdRaw(e.target.value)}
                        placeholder="Qtd"
                        className="w-20 rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold focus:border-brand-600 focus:outline-none"
                      />
                      <UnitQuickSelector
                        unidades={catalog.unidades}
                        selectedId={tempUnidadeId}
                        onChange={setTempUnidadeId}
                      />
                    </div>

                    <input
                      type="text"
                      value={tempObs}
                      onChange={(e) => setTempObs(e.target.value)}
                      placeholder="Observação opcional..."
                      maxLength={240}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:border-brand-600 focus:outline-none"
                    />

                    {tempError && (
                      <p className="text-xs font-medium text-red-600">
                        {tempError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-stone-800"
                    >
                      Incluir na lista
                    </button>
                  </form>
                )}

                {/* Observações gerais */}
                <div className="pt-1">
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Observações gerais (opcional)
                  </label>
                  <textarea
                    value={draft.observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="Ex.: Precisamos até amanhã cedo..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  />
                </div>

                {/* Honeypot anti-spam invisível */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />
              </section>
            )}
          </>
        )}
      </main>

      {/* Barra fixa inferior: Enviar + Copiar automaticamente */}
      {!loading && !loadError && catalog && step === 'itens' && (
        <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-lg items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setStep(hasSingleCategory ? 'responsavel' : 'categoria')
              }
              disabled={sendState === 'sending'}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-stone-300 text-stone-700 transition hover:bg-stone-50"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleSendAndCopy}
              disabled={
                draft.itens.length === 0 ||
                sendState === 'sending' ||
                sendState === 'sent_copied' ||
                sendState === 'sent_only'
              }
              className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white transition active:scale-[0.99] sm:text-base ${
                sendState === 'sent_copied'
                  ? 'bg-emerald-600'
                  : sendState === 'sent_only'
                  ? 'bg-sky-600'
                  : 'bg-brand-700 hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-stone-300'
              }`}
            >
              {sendState === 'sending' && (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Enviando e copiando...
                </>
              )}
              {sendState === 'sent_copied' && (
                <>
                  <CopyCheck className="h-5 w-5" />
                  Enviado e copiado!
                </>
              )}
              {sendState === 'sent_only' && (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Enviado!
                </>
              )}
              {sendState === 'idle' && (
                <>
                  <Send className="h-4 w-4" />
                  {draft.itens.length > 0
                    ? `Enviar e copiar (${draft.itens.length})`
                    : 'Marque ao menos 1 item'}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
