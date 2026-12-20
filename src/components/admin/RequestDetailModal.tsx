import { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, Sparkles, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { formatDateTime, formatItemDisplayName } from '@/lib/formatters';
import { parsePositiveQuantity } from '@/domain/validation';
import type { CatalogSnapshot, Solicitacao } from '@/types/domain';
import {
  linkTemporaryItemsToProduct,
  updateRequestDetails,
  updateRequestStatus,
} from '@/services/requestService';
import { saveProduto } from '@/services/catalogService';

interface EditableItem {
  id: string;
  produtoId: string | null;
  nomeItem: string;
  apresentacaoItem: string | null;
  categoriaId: string;
  unidadeId: string;
  quantidadeRaw: string;
  ehTemporario: boolean;
  observacao: string;
}

interface RequestDetailModalProps {
  solicitacao: Solicitacao | null;
  catalog: CatalogSnapshot;
  onClose: () => void;
  onChanged: (message: string) => void;
}

export function RequestDetailModal({
  solicitacao,
  catalog,
  onClose,
  onChanged,
}: RequestDetailModalProps) {
  const [observacoes, setObservacoes] = useState('');
  const [items, setItems] = useState<EditableItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const respMap = useMemo(
    () => new Map(catalog.responsaveis.map((r) => [r.id, r])),
    [catalog.responsaveis]
  );
  const catMap = useMemo(
    () => new Map(catalog.categorias.map((c) => [c.id, c])),
    [catalog.categorias]
  );

  useEffect(() => {
    if (!solicitacao) return;
    setObservacoes(solicitacao.observacoes ?? '');
    setItems(
      solicitacao.itens.map((i) => ({
        id: i.id,
        produtoId: i.produtoId,
        nomeItem: i.nomeItem,
        apresentacaoItem: i.apresentacaoItem,
        categoriaId: i.categoriaId,
        unidadeId: i.unidadeId,
        quantidadeRaw: String(i.quantidade).replace('.', ','),
        ehTemporario: i.ehTemporario,
        observacao: i.observacao ?? '',
      }))
    );
    setError(null);
  }, [solicitacao]);

  if (!solicitacao) return null;

  const responsavel = respMap.get(solicitacao.responsavelId);
  const categoria = catMap.get(solicitacao.categoriaId);

  const handleSaveDetails = async () => {
    setError(null);
    if (items.length === 0) {
      setError('A solicitação precisa manter ao menos um item.');
      return;
    }

    const parsedItems = [];
    for (const item of items) {
      const qtd = parsePositiveQuantity(item.quantidadeRaw);
      if (!qtd) {
        setError(`Quantidade inválida para "${item.nomeItem}".`);
        return;
      }
      if (item.nomeItem.trim().length < 2) {
        setError('Nome de item inválido.');
        return;
      }
      parsedItems.push({
        id: item.id,
        produtoId: item.produtoId,
        nomeItem: item.nomeItem.trim(),
        apresentacaoItem: item.apresentacaoItem?.trim() || null,
        categoriaId: item.categoriaId,
        unidadeId: item.unidadeId,
        quantidade: qtd,
        ehTemporario: item.ehTemporario,
        observacao: item.observacao.trim() || null,
      });
    }

    setSaving(true);
    try {
      await updateRequestDetails(
        solicitacao.id,
        observacoes.trim() || null,
        parsedItems
      );
      onChanged(`Solicitação ${solicitacao.codigo} atualizada.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRequest = async () => {
    const ok = window.confirm(
      `Deseja remover a solicitação ${solicitacao.codigo} da relação?`
    );
    if (!ok) return;

    setRemoving(true);
    setError(null);
    try {
      await updateRequestStatus(
        solicitacao.id,
        'cancelado',
        'Removida pelo administrador.'
      );
      onChanged(`Solicitação ${solicitacao.codigo} removida da relação.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover solicitação.');
    } finally {
      setRemoving(false);
    }
  };

  const handlePromoteTemp = async (item: EditableItem) => {
    setPromotingId(item.id);
    setError(null);
    try {
      const created = await saveProduto({
        nome: item.nomeItem,
        apresentacao: item.apresentacaoItem,
        categoriaId: item.categoriaId,
        unidadePadraoId: item.unidadeId,
        descricao: null,
        ativo: true,
      });
      await linkTemporaryItemsToProduct(
        item.id,
        created.id,
        created.nome,
        created.apresentacao,
        created.categoriaId
      );
      setItems((prev) =>
        prev.map((curr) =>
          curr.id === item.id
            ? { ...curr, produtoId: created.id, ehTemporario: false }
            : curr
        )
      );
      onChanged(`"${created.nome}" adicionado ao catálogo.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível adicionar o item ao catálogo.'
      );
    } finally {
      setPromotingId(null);
    }
  };

  return (
    <Modal
      open={Boolean(solicitacao)}
      onClose={onClose}
      title={`${solicitacao.codigo} — ${categoria?.nome ?? 'Categoria'}`}
      subtitle={`${responsavel?.nome ?? 'Responsável'} • ${formatDateTime(solicitacao.criadoEm)}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Itens editáveis */}
        <div>
          <h3 className="mb-2 text-sm font-bold text-stone-900">
            Itens emitidos ({items.length})
          </h3>

          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-stone-200 bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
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
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {item.ehTemporario && (
                      <button
                        type="button"
                        onClick={() => handlePromoteTemp(item)}
                        disabled={promotingId === item.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100"
                        title="Cadastrar no catálogo"
                      >
                        <Sparkles className="h-3 w-3" />
                        {promotingId === item.id ? 'Salvando...' : 'Catalogar'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((i) => i.id !== item.id))
                      }
                      className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label="Remover item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 grid gap-2 sm:grid-cols-[110px_130px_1fr]">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={item.quantidadeRaw}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((i) =>
                          i.id === item.id
                            ? { ...i, quantidadeRaw: e.target.value }
                            : i
                        )
                      )
                    }
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm font-semibold focus:border-brand-600 focus:outline-none"
                  />
                  <select
                    value={item.unidadeId}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((i) =>
                          i.id === item.id
                            ? { ...i, unidadeId: e.target.value }
                            : i
                        )
                      )
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm focus:border-brand-600 focus:outline-none"
                  >
                    {catalog.unidades.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.sigla} ({u.nome})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={item.observacao}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((i) =>
                          i.id === item.id
                            ? { ...i, observacao: e.target.value }
                            : i
                        )
                      )
                    }
                    placeholder="Observação do item..."
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs focus:border-brand-600 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Observações gerais */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-stone-600 uppercase">
            Observações gerais
          </label>
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            maxLength={500}
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-4">
          <button
            type="button"
            onClick={handleRemoveRequest}
            disabled={removing || saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {removing ? 'Removendo...' : 'Remover solicitação'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleSaveDetails}
              disabled={saving || removing}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Salvar alterações
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
