import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Loader2,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { IS_DEMO_MODE } from '@/lib/env';
import { formatItemDisplayName, normalizeText } from '@/lib/formatters';
import {
  fetchCatalog,
  saveCategoria,
  saveProduto,
  saveResponsavel,
} from '@/services/catalogService';
import { resetDemoDb } from '@/services/demoStore';
import type {
  CatalogSnapshot,
  Categoria,
  Produto,
  Responsavel,
} from '@/types/domain';

type Tab = 'produtos' | 'responsaveis' | 'categorias';

export function CatalogPage() {
  const [tab, setTab] = useState<Tab>('produtos');
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Produto modal state
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Produto | null>(null);
  const [prodNome, setProdNome] = useState('');
  const [prodApresentacao, setProdApresentacao] = useState('');
  const [prodCategoriaId, setProdCategoriaId] = useState('');
  const [prodUnidadeId, setProdUnidadeId] = useState('');
  const [prodDescricao, setProdDescricao] = useState('');
  const [prodSubgrupo, setProdSubgrupo] = useState('');
  const [prodOrdem, setProdOrdem] = useState('0');
  const [prodAtivo, setProdAtivo] = useState(true);

  // Responsável modal state
  const [respModalOpen, setRespModalOpen] = useState(false);
  const [editingResp, setEditingResp] = useState<Responsavel | null>(null);
  const [respNome, setRespNome] = useState('');
  const [respOrdem, setRespOrdem] = useState('1');
  const [respAtivo, setRespAtivo] = useState(true);
  const [respCatIds, setRespCatIds] = useState<string[]>([]);

  // Categoria modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Categoria | null>(null);
  const [catNome, setCatNome] = useState('');
  const [catDescricao, setCatDescricao] = useState('');
  const [catOrdem, setCatOrdem] = useState('1');
  const [catAtivo, setCatAtivo] = useState(true);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchCatalog({ includeInactive: true });
      setCatalog(data);
    } catch (err) {
      setToast({
        id: Date.now(),
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar cadastros.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const catMap = useMemo(
    () => new Map((catalog?.categorias ?? []).map((c) => [c.id, c])),
    [catalog]
  );
  const unitMap = useMemo(
    () => new Map((catalog?.unidades ?? []).map((u) => [u.id, u])),
    [catalog]
  );

  const filteredProducts = useMemo(() => {
    const q = normalizeText(search);
    return (catalog?.produtos ?? []).filter((p) => {
      if (!q) return true;
      const catName = catMap.get(p.categoriaId)?.nome ?? '';
      return (
        normalizeText(p.nome).includes(q) ||
        normalizeText(p.apresentacao ?? '').includes(q) ||
        normalizeText(catName).includes(q)
      );
    });
  }, [catalog, search, catMap]);

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  };

  // --- Produto handlers ---
  const openNewProduto = () => {
    setEditingProd(null);
    setProdNome('');
    setProdApresentacao('');
    setProdCategoriaId(catalog?.categorias[0]?.id ?? '');
    setProdUnidadeId(catalog?.unidades[0]?.id ?? '');
    setProdDescricao('');
    setProdSubgrupo('');
    setProdOrdem(String((catalog?.produtos.length ?? 0) * 10 + 10));
    setProdAtivo(true);
    setFormError(null);
    setProdModalOpen(true);
  };

  const openEditProduto = (p: Produto) => {
    setEditingProd(p);
    setProdNome(p.nome);
    setProdApresentacao(p.apresentacao ?? '');
    setProdCategoriaId(p.categoriaId);
    setProdUnidadeId(p.unidadePadraoId);
    setProdDescricao(p.descricao ?? '');
    setProdSubgrupo(p.subgrupo ?? '');
    setProdOrdem(String(p.ordem ?? 0));
    setProdAtivo(p.ativo);
    setFormError(null);
    setProdModalOpen(true);
  };

  const handleSaveProduto = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (prodNome.trim().length < 2) {
      setFormError('Informe o nome do produto.');
      return;
    }
    setSaving(true);
    try {
      await saveProduto({
        id: editingProd?.id,
        nome: prodNome,
        apresentacao: prodApresentacao || null,
        categoriaId: prodCategoriaId,
        unidadePadraoId: prodUnidadeId,
        descricao: prodDescricao || null,
        subgrupo: prodSubgrupo || null,
        ordem: Number(prodOrdem) || 0,
        ativo: prodAtivo,
      });
      setProdModalOpen(false);
      notify('success', editingProd ? 'Produto atualizado.' : 'Produto cadastrado.');
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    } finally {
      setSaving(false);
    }
  };

  // --- Responsável handlers ---
  const openNewResp = () => {
    setEditingResp(null);
    setRespNome('');
    setRespOrdem(String((catalog?.responsaveis.length ?? 0) + 1));
    setRespAtivo(true);
    setRespCatIds([]);
    setFormError(null);
    setRespModalOpen(true);
  };

  const openEditResp = (r: Responsavel) => {
    setEditingResp(r);
    setRespNome(r.nome);
    setRespOrdem(String(r.ordem));
    setRespAtivo(r.ativo);
    setRespCatIds([...r.categoriaIds]);
    setFormError(null);
    setRespModalOpen(true);
  };

  const toggleRespCat = (catId: string) => {
    setRespCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleSaveResp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (respNome.trim().length < 2) {
      setFormError('Informe o nome do responsável.');
      return;
    }
    setSaving(true);
    try {
      await saveResponsavel({
        id: editingResp?.id,
        nome: respNome,
        ordem: Number(respOrdem) || 0,
        ativo: respAtivo,
        categoriaIds: respCatIds,
      });
      setRespModalOpen(false);
      notify('success', editingResp ? 'Responsável atualizado.' : 'Responsável cadastrado.');
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Erro ao salvar responsável.'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- Categoria handlers ---
  const openNewCat = () => {
    setEditingCat(null);
    setCatNome('');
    setCatDescricao('');
    setCatOrdem(String((catalog?.categorias.length ?? 0) + 1));
    setCatAtivo(true);
    setFormError(null);
    setCatModalOpen(true);
  };

  const openEditCat = (c: Categoria) => {
    setEditingCat(c);
    setCatNome(c.nome);
    setCatDescricao(c.descricao ?? '');
    setCatOrdem(String(c.ordem));
    setCatAtivo(c.ativo);
    setFormError(null);
    setCatModalOpen(true);
  };

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (catNome.trim().length < 2) {
      setFormError('Informe o nome da categoria.');
      return;
    }
    setSaving(true);
    try {
      await saveCategoria({
        id: editingCat?.id,
        nome: catNome,
        descricao: catDescricao || null,
        ordem: Number(catOrdem) || 0,
        ativo: catAtivo,
      });
      setCatModalOpen(false);
      notify('success', editingCat ? 'Categoria atualizada.' : 'Categoria cadastrada.');
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar categoria.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = () => {
    if (!window.confirm('Restaurar todos os dados fictícios iniciais do modo demonstração?')) {
      return;
    }
    resetDemoDb();
    notify('success', 'Dados de demonstração restaurados.');
    loadData();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        <p className="mt-3 text-sm">Carregando cadastros...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Cadastros</h1>
          <p className="text-sm text-stone-500">
            Catálogo experimental de produtos, responsáveis e categorias.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {IS_DEMO_MODE && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar demo
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (tab === 'produtos') openNewProduto();
              else if (tab === 'responsaveis') openNewResp();
              else openNewCat();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-800"
          >
            <Plus className="h-4 w-4" />
            {tab === 'produtos'
              ? 'Novo produto'
              : tab === 'responsaveis'
              ? 'Novo responsável'
              : 'Nova categoria'}
          </button>
        </div>
      </div>

      {/* Abas */}
      <div className="inline-flex rounded-xl bg-stone-200/70 p-1">
        {(
          [
            ['produtos', `Produtos (${catalog?.produtos.length ?? 0})`],
            ['responsaveis', `Responsáveis (${catalog?.responsaveis.length ?? 0})`],
            ['categorias', `Categorias (${catalog?.categorias.length ?? 0})`],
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

      {/* ABA PRODUTOS */}
      {tab === 'produtos' && (
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar produto ou categoria..."
              className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-4 pl-10 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="divide-y divide-stone-100">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          p.ativo ? 'text-stone-900' : 'text-stone-400 line-through'
                        }`}
                      >
                        {formatItemDisplayName(p.nome, p.apresentacao)}
                      </p>
                      {!p.ativo && (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">
                          Inativo
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {catMap.get(p.categoriaId)?.nome}
                      {p.subgrupo ? ` › ${p.subgrupo}` : ''} • Unidade padrão:{' '}
                      {unitMap.get(p.unidadePadraoId)?.sigla}
                      {p.ordem ? ` • ordem ${p.ordem}` : ''}
                      {p.descricao ? ` • ${p.descricao}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditProduto(p)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Editar
                  </button>
                </div>
              ))}
              {filteredProducts.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-stone-500">
                  Nenhum produto encontrado.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA RESPONSÁVEIS */}
      {tab === 'responsaveis' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalog?.responsaveis.map((r) => {
            const linkedCats = catalog.categorias.filter((c) =>
              r.categoriaIds.includes(c.id)
            );
            return (
              <div
                key={r.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`text-base font-bold ${
                        r.ativo ? 'text-stone-900' : 'text-stone-400 line-through'
                      }`}
                    >
                      {r.nome}
                    </h3>
                    {!r.ativo && (
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">
                        Inativo
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs font-medium text-stone-500">
                    Categorias vinculadas:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {linkedCats.length > 0 ? (
                      linkedCats.map((c) => (
                        <span
                          key={c.id}
                          className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800"
                        >
                          {c.nome}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-stone-400">Nenhuma</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEditResp(r)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar responsável e categorias
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ABA CATEGORIAS */}
      {tab === 'categorias' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalog?.categorias.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3
                    className={`text-base font-bold ${
                      c.ativo ? 'text-stone-900' : 'text-stone-400 line-through'
                    }`}
                  >
                    {c.nome}
                  </h3>
                  {!c.ativo && (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">
                      Inativa
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  {c.descricao || 'Sem descrição'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openEditCat(c)}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editar categoria
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal Produto */}
      <Modal
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProd ? 'Editar produto' : 'Novo produto'}
        subtitle="O sistema impede duplicidade por nome e apresentação."
      >
        <form onSubmit={handleSaveProduto} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">
              Nome do produto *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={prodNome}
              onChange={(e) => setProdNome(e.target.value)}
              placeholder="Ex.: Molho de tomate"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">
              Apresentação (opcional)
            </label>
            <input
              type="text"
              maxLength={80}
              value={prodApresentacao}
              onChange={(e) => setProdApresentacao(e.target.value)}
              placeholder="Ex.: Lata 340g, Sachê 2kg, Pacote 5kg..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Categoria *
              </label>
              <select
                required
                value={prodCategoriaId}
                onChange={(e) => setProdCategoriaId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              >
                {catalog?.categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Unidade padrão *
              </label>
              <select
                required
                value={prodUnidadeId}
                onChange={(e) => setProdUnidadeId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              >
                {catalog?.unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome} ({u.sigla})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_100px] gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Subgrupo / seção (opcional)
              </label>
              <input
                type="text"
                maxLength={60}
                value={prodSubgrupo}
                onChange={(e) => setProdSubgrupo(e.target.value)}
                placeholder="Ex.: Pães, Queijos e Frios..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Ordem
              </label>
              <input
                type="number"
                value={prodOrdem}
                onChange={(e) => setProdOrdem(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">
              Descrição opcional
            </label>
            <input
              type="text"
              maxLength={300}
              value={prodDescricao}
              onChange={(e) => setProdDescricao(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={prodAtivo}
              onChange={(e) => setProdAtivo(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
            />
            Produto ativo (visível na área pública)
          </label>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProdModalOpen(false)}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar produto'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Responsável */}
      <Modal
        open={respModalOpen}
        onClose={() => setRespModalOpen(false)}
        title={editingResp ? 'Editar responsável' : 'Novo responsável'}
        subtitle="Uma pessoa pode atender várias categorias ao mesmo tempo."
      >
        <form onSubmit={handleSaveResp} className="space-y-4">
          <div className="grid grid-cols-[1fr_90px] gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Nome / identificação *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={respNome}
                onChange={(e) => setRespNome(e.target.value)}
                placeholder="Ex.: Pessoa 4"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Ordem
              </label>
              <input
                type="number"
                value={respOrdem}
                onChange={(e) => setRespOrdem(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-stone-700">
              Categorias que este responsável pode solicitar:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {catalog?.categorias.map((c) => {
                const checked = respCatIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                      checked
                        ? 'border-brand-600 bg-brand-50 text-brand-900'
                        : 'border-stone-200 bg-white text-stone-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRespCat(c.id)}
                      className="h-4 w-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                    />
                    {c.nome}
                  </label>
                );
              })}
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={respAtivo}
              onChange={(e) => setRespAtivo(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
            />
            Responsável ativo
          </label>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRespModalOpen(false)}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar responsável'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Categoria */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Editar categoria' : 'Nova categoria'}
      >
        <form onSubmit={handleSaveCat} className="space-y-4">
          <div className="grid grid-cols-[1fr_90px] gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Nome da categoria *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={catNome}
                onChange={(e) => setCatNome(e.target.value)}
                placeholder="Ex.: Bebidas"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Ordem
              </label>
              <input
                type="number"
                value={catOrdem}
                onChange={(e) => setCatOrdem(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">
              Descrição opcional
            </label>
            <input
              type="text"
              maxLength={240}
              value={catDescricao}
              onChange={(e) => setCatDescricao(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={catAtivo}
              onChange={(e) => setCatAtivo(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
            />
            Categoria ativa
          </label>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar categoria'}
            </button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
