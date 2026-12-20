import { normalizeText } from '@/lib/formatters';
import type { Produto } from '@/types/domain';

export function parsePositiveQuantity(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0 || num > 99999) return null;
  return Math.round(num * 1000) / 1000;
}

/**
 * Busca produtos cadastrados com nome igual ou muito parecido para evitar duplicações.
 */
export function findSimilarCatalogProducts(
  nomeDigitado: string,
  produtos: Produto[]
): Produto[] {
  const target = normalizeText(nomeDigitado);
  if (target.length < 3) return [];

  return produtos.filter((p) => {
    if (!p.ativo) return false;
    const pNorm = normalizeText(p.nome);
    if (pNorm === target) return true;
    if (pNorm.includes(target) || target.includes(pNorm)) return true;
    return false;
  });
}

export function validateProductDuplicate(
  nome: string,
  apresentacao: string | null,
  produtos: Produto[],
  ignoreId?: string
): boolean {
  const nomeNorm = normalizeText(nome);
  const aprNorm = normalizeText(apresentacao ?? '');

  return produtos.some((p) => {
    if (ignoreId && p.id === ignoreId) return false;
    return (
      normalizeText(p.nome) === nomeNorm &&
      normalizeText(p.apresentacao ?? '') === aprNorm
    );
  });
}
