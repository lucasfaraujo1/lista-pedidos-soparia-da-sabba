import { useEffect, useState } from 'react';
import type { DraftItem } from '@/types/domain';

const DRAFT_KEY = 'compras_restaurante_draft_v2';

export interface RequestDraft {
  responsavelId: string;
  categoriaId: string;
  observacoes: string;
  itens: DraftItem[];
}

const EMPTY_DRAFT: RequestDraft = {
  responsavelId: '',
  categoriaId: '',
  observacoes: '',
  itens: [],
};

function loadDraft(): RequestDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw) as Partial<RequestDraft>;
    return {
      responsavelId: parsed.responsavelId ?? '',
      categoriaId: parsed.categoriaId ?? '',
      observacoes: parsed.observacoes ?? '',
      itens: Array.isArray(parsed.itens) ? parsed.itens : [],
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function useRequestDraft() {
  const [draft, setDraft] = useState<RequestDraft>(loadDraft);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }
  }, [draft]);

  const setResponsavelId = (responsavelId: string) => {
    setDraft((prev) => ({
      ...prev,
      responsavelId,
      categoriaId: prev.responsavelId === responsavelId ? prev.categoriaId : '',
      itens: prev.responsavelId === responsavelId ? prev.itens : [],
    }));
  };

  const setCategoriaId = (categoriaId: string) => {
    setDraft((prev) => ({
      ...prev,
      categoriaId,
      itens: prev.categoriaId === categoriaId ? prev.itens : [],
    }));
  };

  const setObservacoes = (observacoes: string) => {
    setDraft((prev) => ({ ...prev, observacoes }));
  };

  const toggleCatalogItem = (item: Omit<DraftItem, 'localId'>) => {
    setDraft((prev) => {
      const exists = prev.itens.some(
        (i) => !i.ehTemporario && i.produtoId === item.produtoId
      );
      if (exists) {
        return {
          ...prev,
          itens: prev.itens.filter(
            (i) => i.ehTemporario || i.produtoId !== item.produtoId
          ),
        };
      }
      return {
        ...prev,
        itens: [...prev.itens, { ...item, localId: crypto.randomUUID() }],
      };
    });
  };

  const addItem = (item: DraftItem) => {
    setDraft((prev) => ({ ...prev, itens: [...prev.itens, item] }));
  };

  const updateItem = (
    localId: string,
    patch: Partial<Pick<DraftItem, 'quantidade' | 'unidadeId' | 'observacao'>>
  ) => {
    setDraft((prev) => ({
      ...prev,
      itens: prev.itens.map((i) =>
        i.localId === localId ? { ...i, ...patch } : i
      ),
    }));
  };

  const removeItem = (localId: string) => {
    setDraft((prev) => ({
      ...prev,
      itens: prev.itens.filter((i) => i.localId !== localId),
    }));
  };

  const clearDraft = () => {
    setDraft(EMPTY_DRAFT);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  };

  return {
    draft,
    setResponsavelId,
    setCategoriaId,
    setObservacoes,
    toggleCatalogItem,
    addItem,
    updateItem,
    removeItem,
    clearDraft,
  };
}
