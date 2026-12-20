import { describe, expect, it } from 'vitest';
import {
  buildMonthlyTrend,
  compareMonthsByProduct,
  filterRequestsByMonths,
  summarizePeriod,
} from './analytics';
import { formatSingleRequestForWhatsApp } from './whatsappFormatter';
import type { Categoria, Responsavel, Solicitacao, UnidadeMedida } from '@/types/domain';

const responsaveis: Responsavel[] = [
  { id: 'r1', nome: 'Pessoa 1', ativo: true, ordem: 1, categoriaIds: ['c1'] },
  { id: 'r2', nome: 'Pessoa 2', ativo: true, ordem: 2, categoriaIds: ['c1'] },
];

const categorias: Categoria[] = [
  { id: 'c1', nome: 'Feira', descricao: null, ativo: true, ordem: 1 },
];

const unidades: UnidadeMedida[] = [
  { id: 'u-kg', codigo: 'kg', nome: 'Quilograma', sigla: 'kg', ordem: 1, ativo: true },
  { id: 'u-cx', codigo: 'caixa', nome: 'Caixa', sigla: 'cx', ordem: 2, ativo: true },
];

const sampleRequests: Solicitacao[] = [
  {
    id: 's1',
    codigo: 'SOL-0001',
    responsavelId: 'r1',
    categoriaId: 'c1',
    observacoes: null,
    status: 'comprado',
    criadoEm: '2026-10-10T10:00:00Z',
    atualizadoEm: '2026-10-10T10:00:00Z',
    itens: [
      {
        id: 'i1',
        solicitacaoId: 's1',
        produtoId: 'p-tomate',
        nomeItem: 'Tomate',
        apresentacaoItem: null,
        categoriaId: 'c1',
        unidadeId: 'u-kg',
        quantidade: 10,
        ehTemporario: false,
        observacao: null,
      },
    ],
  },
  {
    id: 's2',
    codigo: 'SOL-0002',
    responsavelId: 'r2',
    categoriaId: 'c1',
    observacoes: null,
    status: 'comprado',
    criadoEm: '2026-11-12T10:00:00Z',
    atualizadoEm: '2026-11-12T10:00:00Z',
    itens: [
      {
        id: 'i2',
        solicitacaoId: 's2',
        produtoId: 'p-tomate',
        nomeItem: 'Tomate',
        apresentacaoItem: null,
        categoriaId: 'c1',
        unidadeId: 'u-kg',
        quantidade: 15,
        ehTemporario: false,
        observacao: null,
      },
      {
        id: 'i3',
        solicitacaoId: 's2',
        produtoId: 'p-tomate',
        nomeItem: 'Tomate',
        apresentacaoItem: null,
        categoriaId: 'c1',
        unidadeId: 'u-cx',
        quantidade: 2,
        ehTemporario: false,
        observacao: null,
      },
    ],
  },
  {
    id: 's3',
    codigo: 'SOL-0003',
    responsavelId: 'r1',
    categoriaId: 'c1',
    observacoes: null,
    status: 'cancelado',
    criadoEm: '2026-11-15T10:00:00Z',
    atualizadoEm: '2026-11-15T10:00:00Z',
    itens: [
      {
        id: 'i4',
        solicitacaoId: 's3',
        produtoId: 'p-tomate',
        nomeItem: 'Tomate',
        apresentacaoItem: null,
        categoriaId: 'c1',
        unidadeId: 'u-kg',
        quantidade: 50,
        ehTemporario: false,
        observacao: null,
      },
    ],
  },
];

describe('analytics', () => {
  it('ignora solicitações canceladas por padrão e não soma unidades diferentes', () => {
    const nov = filterRequestsByMonths(sampleRequests, ['2026-11']);
    expect(nov).toHaveLength(1);

    const summary = summarizePeriod(nov, responsaveis, categorias, unidades);
    expect(summary.totalSolicitacoes).toBe(1);
    expect(summary.produtos).toHaveLength(2);
    expect(summary.produtos.find((p) => p.unidadeSigla === 'kg')?.quantidadeTotal).toBe(15);
    expect(summary.produtos.find((p) => p.unidadeSigla === 'cx')?.quantidadeTotal).toBe(2);
  });

  it('compara dois meses corretamente com diferença e variação percentual', () => {
    const cmp = compareMonthsByProduct(
      sampleRequests,
      '2026-10',
      '2026-11',
      responsaveis,
      categorias,
      unidades
    );

    const tomateKg = cmp.rows.find((r) => r.unidadeSigla === 'kg');
    expect(tomateKg?.qtdMesA).toBe(10);
    expect(tomateKg?.qtdMesB).toBe(15);
    expect(tomateKg?.diferenca).toBe(5);
    expect(tomateKg?.variacaoPercentual).toBe(50);

    const tomateCx = cmp.rows.find((r) => r.unidadeSigla === 'cx');
    expect(tomateCx?.qtdMesA).toBe(0);
    expect(tomateCx?.qtdMesB).toBe(2);
    expect(tomateCx?.variacaoPercentual).toBeNull();
  });

  it('gera série mensal corretamente para gráficos acumulados', () => {
    const trend = buildMonthlyTrend(sampleRequests, ['2026-09', '2026-10', '2026-11']);
    expect(trend.map((t) => t.solicitacoesCount)).toEqual([0, 1, 1]);
    expect(trend.map((t) => t.itensCount)).toEqual([0, 1, 2]);
  });
});

describe('formatSingleRequestForWhatsApp', () => {
  it('gera texto no molde pronto para colar no WhatsApp privado', () => {
    const text = formatSingleRequestForWhatsApp({
      codigo: 'SOL-0010',
      responsavelNome: 'Pessoa 1',
      categoriaNome: 'Estivas',
      itens: [
        {
          nomeItem: 'Arroz branco',
          apresentacaoItem: 'Pacote 5kg',
          quantidade: 2,
          unidadeSigla: 'pct',
        },
        {
          nomeItem: 'Pimenta biquinho',
          quantidade: 1,
          unidadeSigla: 'un',
          ehTemporario: true,
          observacao: 'pote pequeno',
        },
      ],
      observacoes: 'Urgente',
    });

    expect(text).toContain('🛒 SOLICITAÇÃO DE COMPRAS (SOL-0010)');
    expect(text).toContain('Responsável: Pessoa 1');
    expect(text).toContain('Categoria: Estivas');
    expect(text).toContain('ESTIVAS');
    expect(text).toContain('- Arroz branco (Pacote 5kg): 2 pct');
    expect(text).toContain('- Pimenta biquinho: 1 un (novo) — pote pequeno');
    expect(text).toContain('Obs.: Urgente');
  });
});
