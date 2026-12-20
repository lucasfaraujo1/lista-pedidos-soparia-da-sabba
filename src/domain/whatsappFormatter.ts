import {
  formatDateTime,
  formatItemDisplayName,
  formatQuantity,
} from '@/lib/formatters';
import type { ResultadoConsolidacao } from '@/types/domain';

interface FormatWhatsAppOptions {
  titulo?: string;
  incluirData?: boolean;
  incluirOrigens?: boolean;
}

/**
 * Gera texto limpo, legível e organizado por categoria pronto para WhatsApp (lista consolidada).
 */
export function formatShoppingListForWhatsApp(
  resultado: ResultadoConsolidacao,
  options: FormatWhatsAppOptions = {}
): string {
  const {
    titulo = 'LISTA DE COMPRAS',
    incluirData = false,
    incluirOrigens = false,
  } = options;

  const lines: string[] = [];
  lines.push(`🛒 ${titulo.toUpperCase()}`);

  if (incluirData) {
    const hoje = new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date());
    lines.push(`Data: ${hoje}`);
  }

  for (const grupo of resultado.grupos) {
    lines.push('');
    lines.push(grupo.categoriaNome.toUpperCase());

    for (const item of grupo.itens) {
      const displayName = formatItemDisplayName(
        item.nomeItem,
        item.apresentacaoItem
      );
      const qtyText = `${formatQuantity(item.quantidadeTotal)} ${item.unidadeSigla}`;
      const suffix = item.ehTemporario ? ' (novo)' : '';
      lines.push(`- ${displayName}: ${qtyText}${suffix}`);

      if (incluirOrigens && item.origens.length > 0) {
        const resumo = item.origens
          .map(
            (o) =>
              `${o.responsavelNome}: ${formatQuantity(o.quantidade)} ${o.unidadeSigla}`
          )
          .join(' + ');
        lines.push(`  (${resumo})`);
      }
    }
  }

  return lines.join('\n').trim();
}

export interface SingleRequestWhatsAppInput {
  codigo?: string;
  responsavelNome: string;
  categoriaNome: string;
  criadoEm?: string;
  observacoes?: string | null;
  itens: Array<{
    nomeItem: string;
    apresentacaoItem?: string | null;
    quantidade: number;
    unidadeSigla: string;
    ehTemporario?: boolean;
    observacao?: string | null;
  }>;
}

/**
 * Formata uma solicitação individual no molde pronto para colar no WhatsApp privado.
 */
export function formatSingleRequestForWhatsApp(
  input: SingleRequestWhatsAppInput
): string {
  const lines: string[] = [];
  const header = input.codigo
    ? `🛒 SOLICITAÇÃO DE COMPRAS (${input.codigo})`
    : '🛒 SOLICITAÇÃO DE COMPRAS';
  lines.push(header);
  lines.push(`Responsável: ${input.responsavelNome}`);
  lines.push(`Categoria: ${input.categoriaNome}`);

  if (input.criadoEm) {
    lines.push(`Data: ${formatDateTime(input.criadoEm)}`);
  }

  lines.push('');
  lines.push(input.categoriaNome.toUpperCase());

  for (const item of input.itens) {
    const displayName = formatItemDisplayName(
      item.nomeItem,
      item.apresentacaoItem
    );
    const qty = `${formatQuantity(item.quantidade)} ${item.unidadeSigla}`;
    const novoTag = item.ehTemporario ? ' (novo)' : '';
    const obsTag = item.observacao?.trim() ? ` — ${item.observacao.trim()}` : '';
    lines.push(`- ${displayName}: ${qty}${novoTag}${obsTag}`);
  }

  if (input.observacoes?.trim()) {
    lines.push('');
    lines.push(`Obs.: ${input.observacoes.trim()}`);
  }

  return lines.join('\n').trim();
}
