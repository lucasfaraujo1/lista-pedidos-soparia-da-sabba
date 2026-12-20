import { describe, expect, it } from 'vitest';
import { consolidateRequests } from './consolidation';
import { formatShoppingListForWhatsApp } from './whatsappFormatter';
import { parsePositiveQuantity, validateProductDuplicate } from './validation';
import type { Categoria, Responsavel, Solicitacao, UnidadeMedida } from '@/types/domain';

const responsaveis: Responsavel[] = [
  { id: 'r1', nome: 'Pessoa 1', ativo: true, ordem: 1, categoriaIds: ['c1', 'c2'] },
  { id: 'r2', nome: 'Pessoa 2', ativo: true, ordem: 2, categoriaIds: ['c2'] },
  { id: 'r3', nome: 'Pessoa 3', ativo: true, ordem: 3, categoriaIds: ['c1'] },
];

const categorias: Categoria[] = [
  { id: 'c1', nome: 'Hortifruti', descricao: null, ativo: true, ordem: 1 },
  { id: 'c2', nome: 'Estivas', descricao: null, ativo: true, ordem: 2 },
];

const unidades: UnidadeMedida[] = [
  { id: 'u-kg', codigo: 'kg', nome: 'Quilograma', sigla: 'kg', ordem: 1, ativo: true },
  { id: 'u-cx', codigo: 'caixa', nome: 'Caixa', sigla: 'cx', ordem: 2, ativo: true },
  { id: 'u-un', codigo: 'unidade', nome: 'Unidade', sigla: 'un', ordem: 3, ativo: true },
  { id: 'u-pct', codigo: 'pacote', nome: 'Pacote', sigla: 'pct', ordem: 4, ativo: true },
];

describe('consolidateRequests', () => {
  it('soma quantidades do mesmo produto cadastrado e mesma unidade (exemplo Tomate 5+3+7 = 15 kg)', () => {
    const solicitacoes: Solicitacao[] = [
      {
        id: 's1',
        codigo: 'SOL-0001',
        responsavelId: 'r1',
        categoriaId: 'c1',
        observacoes: null,
        status: 'pendente',
        criadoEm: '2026-01-01T08:00:00Z',
        atualizadoEm: '2026-01-01T08:00:00Z',
        itens: [
          {
            id: 'i1',
            solicitacaoId: 's1',
            produtoId: 'p-tomate',
            nomeItem: 'Tomate',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-kg',
            quantidade: 5,
            ehTemporario: false,
            observacao: null,
          },
        ],
      },
      {
        id: 's2',
        codigo: 'SOL-0002',
        responsavelId: 'r2',
        categoriaId: 'c2',
        observacoes: null,
        status: 'pendente',
        criadoEm: '2026-01-01T09:00:00Z',
        atualizadoEm: '2026-01-01T09:00:00Z',
        itens: [
          {
            id: 'i2',
            solicitacaoId: 's2',
            produtoId: 'p-tomate',
            nomeItem: 'Tomate',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-kg',
            quantidade: 3,
            ehTemporario: false,
            observacao: null,
          },
        ],
      },
      {
        id: 's3',
        codigo: 'SOL-0003',
        responsavelId: 'r3',
        categoriaId: 'c1',
        observacoes: null,
        status: 'pendente',
        criadoEm: '2026-01-01T10:00:00Z',
        atualizadoEm: '2026-01-01T10:00:00Z',
        itens: [
          {
            id: 'i3',
            solicitacaoId: 's3',
            produtoId: 'p-tomate',
            nomeItem: 'Tomate',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-kg',
            quantidade: 7,
            ehTemporario: false,
            observacao: null,
          },
        ],
      },
    ];

    const res = consolidateRequests({ solicitacoes, responsaveis, categorias, unidades });

    expect(res.totalItensConsolidados).toBe(1);
    expect(res.totalConflitosUnidade).toBe(0);
    const tomate = res.grupos[0].itens[0];
    expect(tomate.quantidadeTotal).toBe(15);
    expect(tomate.unidadeSigla).toBe('kg');
    expect(tomate.origens).toHaveLength(3);
    expect(tomate.origens.map((o) => o.responsavelNome)).toEqual([
      'Pessoa 1',
      'Pessoa 2',
      'Pessoa 3',
    ]);
  });

  it('NÃO soma unidades diferentes automaticamente e sinaliza conflito', () => {
    const solicitacoes: Solicitacao[] = [
      {
        id: 's1',
        codigo: 'SOL-0001',
        responsavelId: 'r1',
        categoriaId: 'c1',
        observacoes: null,
        status: 'pendente',
        criadoEm: '2026-01-01T08:00:00Z',
        atualizadoEm: '2026-01-01T08:00:00Z',
        itens: [
          {
            id: 'i1',
            solicitacaoId: 's1',
            produtoId: 'p-tomate',
            nomeItem: 'Tomate',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-kg',
            quantidade: 5,
            ehTemporario: false,
            observacao: null,
          },
          {
            id: 'i2',
            solicitacaoId: 's1',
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
    ];

    const res = consolidateRequests({ solicitacoes, responsaveis, categorias, unidades });

    expect(res.totalItensConsolidados).toBe(2);
    expect(res.totalConflitosUnidade).toBe(2);
    expect(res.grupos[0].itens.every((i) => i.temConflitoUnidade)).toBe(true);
  });

  it('NÃO agrupa produtos com apresentações diferentes', () => {
    const solicitacoes: Solicitacao[] = [
      {
        id: 's1',
        codigo: 'SOL-0001',
        responsavelId: 'r1',
        categoriaId: 'c2',
        observacoes: null,
        status: 'pendente',
        criadoEm: '2026-01-01T08:00:00Z',
        atualizadoEm: '2026-01-01T08:00:00Z',
        itens: [
          {
            id: 'i1',
            solicitacaoId: 's1',
            produtoId: 'p-molho-lata',
            nomeItem: 'Molho de tomate',
            apresentacaoItem: 'Lata 340g',
            categoriaId: 'c2',
            unidadeId: 'u-un',
            quantidade: 10,
            ehTemporario: false,
            observacao: null,
          },
          {
            id: 'i2',
            solicitacaoId: 's1',
            produtoId: 'p-molho-sache',
            nomeItem: 'Molho de tomate',
            apresentacaoItem: 'Sachê 2kg',
            categoriaId: 'c2',
            unidadeId: 'u-un',
            quantidade: 3,
            ehTemporario: false,
            observacao: null,
          },
        ],
      },
    ];

    const res = consolidateRequests({ solicitacoes, responsaveis, categorias, unidades });
    expect(res.totalItensConsolidados).toBe(2);
    expect(res.totalConflitosUnidade).toBe(0);
  });

  it('soma decimais com precisão exata (0.1 + 0.2 = 0.3)', () => {
    const solicitacoes: Solicitacao[] = [
      {
        id: 's1',
        codigo: 'SOL-0001',
        responsavelId: 'r1',
        categoriaId: 'c1',
        observacoes: null,
        status: 'pendente',
        criadoEm: '2026-01-01T08:00:00Z',
        atualizadoEm: '2026-01-01T08:00:00Z',
        itens: [
          {
            id: 'i1',
            solicitacaoId: 's1',
            produtoId: 'p-tempero',
            nomeItem: 'Páprica',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-kg',
            quantidade: 0.1,
            ehTemporario: false,
            observacao: null,
          },
          {
            id: 'i2',
            solicitacaoId: 's1',
            produtoId: 'p-tempero',
            nomeItem: 'Páprica',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-kg',
            quantidade: 0.2,
            ehTemporario: false,
            observacao: null,
          },
        ],
      },
    ];

    const res = consolidateRequests({ solicitacoes, responsaveis, categorias, unidades });
    expect(res.grupos[0].itens[0].quantidadeTotal).toBe(0.3);
  });

  it('separa itens temporários com observações diferentes e soma quando iguais', () => {
    const solicitacoes: Solicitacao[] = [
      {
        id: 's1',
        codigo: 'SOL-0001',
        responsavelId: 'r1',
        categoriaId: 'c1',
        observacoes: null,
        status: 'pendente',
        criadoEm: '2026-01-01T08:00:00Z',
        atualizadoEm: '2026-01-01T08:00:00Z',
        itens: [
          {
            id: 'i1',
            solicitacaoId: 's1',
            produtoId: null,
            nomeItem: 'Pimenta',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-pct',
            quantidade: 1,
            ehTemporario: true,
            observacao: 'dedo-de-moça',
          },
          {
            id: 'i2',
            solicitacaoId: 's1',
            produtoId: null,
            nomeItem: 'pimenta ',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-pct',
            quantidade: 2,
            ehTemporario: true,
            observacao: 'dedo-de-moca',
          },
          {
            id: 'i3',
            solicitacaoId: 's1',
            produtoId: null,
            nomeItem: 'Pimenta',
            apresentacaoItem: null,
            categoriaId: 'c1',
            unidadeId: 'u-pct',
            quantidade: 1,
            ehTemporario: true,
            observacao: 'biquinho',
          },
        ],
      },
    ];

    const res = consolidateRequests({ solicitacoes, responsaveis, categorias, unidades });
    expect(res.totalItensConsolidados).toBe(2);
    expect(res.totalTemporarios).toBe(2);
    const quantities = res.grupos[0].itens.map((i) => i.quantidadeTotal).sort();
    expect(quantities).toEqual([1, 3]);
  });
});

describe('formatShoppingListForWhatsApp', () => {
  it('formata texto limpo por categoria no padrão esperado', () => {
    const res = consolidateRequests({
      solicitacoes: [
        {
          id: 's1',
          codigo: 'SOL-0001',
          responsavelId: 'r1',
          categoriaId: 'c1',
          observacoes: null,
          status: 'pendente',
          criadoEm: '2026-01-01T08:00:00Z',
          atualizadoEm: '2026-01-01T08:00:00Z',
          itens: [
            {
              id: 'i1',
              solicitacaoId: 's1',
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
              id: 'i2',
              solicitacaoId: 's1',
              produtoId: 'p-arroz',
              nomeItem: 'Arroz',
              apresentacaoItem: null,
              categoriaId: 'c2',
              unidadeId: 'u-kg',
              quantidade: 2.5,
              ehTemporario: false,
              observacao: null,
            },
          ],
        },
      ],
      responsaveis,
      categorias,
      unidades,
    });

    const text = formatShoppingListForWhatsApp(res);
    expect(text).toContain('🛒 LISTA DE COMPRAS');
    expect(text).toContain('HORTIFRUTI');
    expect(text).toContain('- Tomate: 15 kg');
    expect(text).toContain('ESTIVAS');
    expect(text).toContain('- Arroz: 2,5 kg');
  });
});

describe('validation helpers', () => {
  it('faz parse seguro de quantidades decimais com vírgula ou ponto', () => {
    expect(parsePositiveQuantity('2,5')).toBe(2.5);
    expect(parsePositiveQuantity('0.75')).toBe(0.75);
    expect(parsePositiveQuantity('0')).toBeNull();
    expect(parsePositiveQuantity('-3')).toBeNull();
    expect(parsePositiveQuantity('abc')).toBeNull();
  });

  it('detecta duplicidade de produto ignorando acentos e caixa', () => {
    const produtos = [
      {
        id: '1',
        nome: 'Óleo de Soja',
        apresentacao: 'Garrafa 900ml',
        categoriaId: 'c2',
        unidadePadraoId: 'u-un',
        descricao: null,
        ativo: true,
      },
    ];
    expect(validateProductDuplicate('oleo de soja', 'garrafa 900ml', produtos)).toBe(true);
    expect(validateProductDuplicate('oleo de soja', 'lata 5L', produtos)).toBe(false);
    expect(validateProductDuplicate('oleo de soja', 'garrafa 900ml', produtos, '1')).toBe(false);
  });
});
