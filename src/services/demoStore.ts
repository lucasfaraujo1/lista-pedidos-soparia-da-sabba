import type {
  CatalogSnapshot,
  Categoria,
  Produto,
  Responsavel,
  Solicitacao,
  SolicitacaoStatusLog,
  UnidadeMedida,
} from '@/types/domain';

const STORAGE_KEY = 'compras_restaurante_demo_v3';

export interface DemoDatabase extends CatalogSnapshot {
  solicitacoes: Solicitacao[];
  statusHistorico: SolicitacaoStatusLog[];
  nextCodigoSeq: number;
}

function isoHoursAgo(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

function isoMonthsAgo(monthsAgo: number, day = 12): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day, 10, 30, 0);
  return d.toISOString();
}

export function createInitialDemoDatabase(): DemoDatabase {
  const unidades: UnidadeMedida[] = [
    { id: 'u-kg', codigo: 'kg', nome: 'Quilograma', sigla: 'kg', ordem: 1, ativo: true },
    { id: 'u-g', codigo: 'g', nome: 'Grama', sigla: 'g', ordem: 2, ativo: true },
    { id: 'u-l', codigo: 'litro', nome: 'Litro', sigla: 'L', ordem: 3, ativo: true },
    { id: 'u-ml', codigo: 'ml', nome: 'Mililitro', sigla: 'ml', ordem: 4, ativo: true },
    { id: 'u-un', codigo: 'unidade', nome: 'Unidade', sigla: 'un', ordem: 5, ativo: true },
    { id: 'u-pct', codigo: 'pacote', nome: 'Pacote', sigla: 'pct', ordem: 6, ativo: true },
    { id: 'u-cx', codigo: 'caixa', nome: 'Caixa', sigla: 'cx', ordem: 7, ativo: true },
    { id: 'u-fd', codigo: 'fardo', nome: 'Fardo', sigla: 'fd', ordem: 8, ativo: true },
    { id: 'u-dz', codigo: 'duzia', nome: 'Dúzia', sigla: 'dz', ordem: 9, ativo: true },
  ];

  const categorias: Categoria[] = [
    { id: 'c-estivas', nome: 'Estivas', descricao: 'Arroz, feijão, óleos, enlatados e secos.', ativo: true, ordem: 1 },
    { id: 'c-salao', nome: 'Salão', descricao: 'Descartáveis, guardanapos e itens de salão.', ativo: true, ordem: 2 },
    { id: 'c-deposito', nome: 'Depósito', descricao: 'Produtos e materiais que faltam no depósito.', ativo: true, ordem: 3 },
    { id: 'c-chapa-sanduiches', nome: 'Chapa e Sanduíches', descricao: 'Pães, queijos, frios, carnes da chapa e molhos.', ativo: true, ordem: 4 },
    { id: 'c-feira', nome: 'Feira', descricao: 'Hortifruti frescos.', ativo: true, ordem: 5 },
    { id: 'c-carnes', nome: 'Carnes', descricao: 'Carnes bovinas, frango e proteínas.', ativo: true, ordem: 6 },
    { id: 'c-cozinha', nome: 'Cozinha', descricao: 'Materiais e produtos utilizados na cozinha.', ativo: true, ordem: 7 },
  ];

  const responsaveis: Responsavel[] = [
    {
      id: 'r-1',
      nome: 'Estivas • Salão • Depósito',
      ativo: true,
      ordem: 1,
      categoriaIds: ['c-estivas', 'c-salao', 'c-deposito'],
    },
    {
      id: 'r-2',
      nome: 'Chapa e Sanduíches',
      ativo: true,
      ordem: 2,
      categoriaIds: ['c-chapa-sanduiches'],
    },
    {
      id: 'r-3',
      nome: 'Feira • Carnes • Cozinha',
      ativo: true,
      ordem: 3,
      categoriaIds: ['c-feira', 'c-carnes', 'c-cozinha'],
    },
  ];

  const produtos: Produto[] = [
    { id: 'p-tomate', nome: 'Tomate', apresentacao: null, categoriaId: 'c-feira', unidadePadraoId: 'u-kg', descricao: 'Tomate salada fresco', subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-cebola', nome: 'Cebola', apresentacao: null, categoriaId: 'c-feira', unidadePadraoId: 'u-kg', descricao: 'Cebola branca', subgrupo: null, ordem: 20, ativo: true },
    { id: 'p-batata', nome: 'Batata inglesa', apresentacao: null, categoriaId: 'c-feira', unidadePadraoId: 'u-kg', descricao: 'Lavada', subgrupo: null, ordem: 30, ativo: true },
    { id: 'p-alface', nome: 'Alface americana', apresentacao: null, categoriaId: 'c-feira', unidadePadraoId: 'u-un', descricao: 'Cabeça', subgrupo: null, ordem: 40, ativo: true },
    { id: 'p-cheiro', nome: 'Cheiro-verde', apresentacao: null, categoriaId: 'c-feira', unidadePadraoId: 'u-un', descricao: 'Maço', subgrupo: null, ordem: 50, ativo: true },
    { id: 'p-carne-bov', nome: 'Carne bovina', apresentacao: 'Acém', categoriaId: 'c-carnes', unidadePadraoId: 'u-kg', descricao: 'Para sopas e cozidos', subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-frango', nome: 'Peito de frango', apresentacao: null, categoriaId: 'c-carnes', unidadePadraoId: 'u-kg', descricao: 'Sem osso', subgrupo: null, ordem: 20, ativo: true },

    // Chapa e Sanduíches — lista única, ordenada por itens relacionados
    { id: 'p-pao', nome: 'Pão de hambúrguer', apresentacao: 'Brioche', categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-pct', descricao: 'Pct c/ 12 un', subgrupo: 'Pães', ordem: 10, ativo: true },
    { id: 'p-pao-forma', nome: 'Pão de forma', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-pct', descricao: 'Tradicional', subgrupo: 'Pães', ordem: 20, ativo: true },
    { id: 'p-mussarela', nome: 'Queijo mussarela', apresentacao: 'Fatiado 1kg', categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-pct', descricao: null, subgrupo: 'Queijos e Frios', ordem: 30, ativo: true },
    { id: 'p-cheddar', nome: 'Queijo cheddar', apresentacao: 'Fatiado 1kg', categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-pct', descricao: null, subgrupo: 'Queijos e Frios', ordem: 40, ativo: true },
    { id: 'p-presunto', nome: 'Presunto', apresentacao: 'Fatiado 1kg', categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-pct', descricao: null, subgrupo: 'Queijos e Frios', ordem: 50, ativo: true },
    { id: 'p-hamb', nome: 'Carne de hambúrguer', apresentacao: 'Blend 150g', categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: 'Porcionada', subgrupo: 'Carnes e Chapa', ordem: 60, ativo: true },
    { id: 'p-bacon', nome: 'Bacon fatiado', apresentacao: 'Pacote 1kg', categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-pct', descricao: null, subgrupo: 'Carnes e Chapa', ordem: 70, ativo: true },
    { id: 'p-maionese', nome: 'Maionese', apresentacao: 'Balde 3kg', categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Molhos', ordem: 80, ativo: true },

    { id: 'p-arroz', nome: 'Arroz branco', apresentacao: 'Pacote 5kg', categoriaId: 'c-estivas', unidadePadraoId: 'u-pct', descricao: 'Tipo 1', subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-feijao', nome: 'Feijão carioca', apresentacao: 'Pacote 1kg', categoriaId: 'c-estivas', unidadePadraoId: 'u-pct', descricao: null, subgrupo: null, ordem: 20, ativo: true },
    { id: 'p-oleo', nome: 'Óleo de soja', apresentacao: null, categoriaId: 'c-estivas', unidadePadraoId: 'u-l', descricao: null, subgrupo: null, ordem: 30, ativo: true },
    { id: 'p-molho-lata', nome: 'Molho de tomate', apresentacao: 'Lata 340g', categoriaId: 'c-estivas', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 40, ativo: true },
    { id: 'p-molho-sache', nome: 'Molho de tomate', apresentacao: 'Sachê 2kg', categoriaId: 'c-estivas', unidadePadraoId: 'u-pct', descricao: null, subgrupo: null, ordem: 50, ativo: true },
    { id: 'p-sal', nome: 'Sal refinado', apresentacao: 'Pacote 1kg', categoriaId: 'c-cozinha', unidadePadraoId: 'u-pct', descricao: null, subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-papel-toalha', nome: 'Papel toalha', apresentacao: 'Fardo c/ 12', categoriaId: 'c-cozinha', unidadePadraoId: 'u-fd', descricao: null, subgrupo: null, ordem: 20, ativo: true },
    { id: 'p-guardanapo', nome: 'Guardanapo de papel', apresentacao: 'Caixa c/ 30 pct', categoriaId: 'c-salao', unidadePadraoId: 'u-cx', descricao: null, subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-copo', nome: 'Copo descartável 300ml', apresentacao: 'Pacote c/ 100', categoriaId: 'c-salao', unidadePadraoId: 'u-pct', descricao: null, subgrupo: null, ordem: 20, ativo: true },
    { id: 'p-detergente', nome: 'Detergente neutro', apresentacao: 'Frasco 500ml', categoriaId: 'c-deposito', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-saco-lixo', nome: 'Saco de lixo 100L', apresentacao: 'Pacote c/ 25', categoriaId: 'c-deposito', unidadePadraoId: 'u-pct', descricao: 'Reforçado', subgrupo: null, ordem: 20, ativo: true },
  ];

  const solicitacoes: Solicitacao[] = [
    {
      id: 'sol-1',
      codigo: 'SOL-0001',
      responsavelId: 'r-1',
      categoriaId: 'c-estivas',
      observacoes: 'Reposição para o fim de semana.',
      status: 'pendente',
      criadoEm: isoHoursAgo(5),
      atualizadoEm: isoHoursAgo(5),
      itens: [
        {
          id: 'si-1',
          solicitacaoId: 'sol-1',
          produtoId: 'p-arroz',
          nomeItem: 'Arroz branco',
          apresentacaoItem: 'Pacote 5kg',
          categoriaId: 'c-estivas',
          unidadeId: 'u-pct',
          quantidade: 2,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-2',
          solicitacaoId: 'sol-1',
          produtoId: 'p-oleo',
          nomeItem: 'Óleo de soja',
          apresentacaoItem: null,
          categoriaId: 'c-estivas',
          unidadeId: 'u-l',
          quantidade: 5,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-3',
          solicitacaoId: 'sol-1',
          produtoId: 'p-tomate',
          nomeItem: 'Tomate',
          apresentacaoItem: null,
          categoriaId: 'c-feira',
          unidadeId: 'u-kg',
          quantidade: 5,
          ehTemporario: false,
          observacao: 'Acabou no depósito',
        },
      ],
    },
    {
      id: 'sol-2',
      codigo: 'SOL-0002',
      responsavelId: 'r-2',
      categoriaId: 'c-chapa-sanduiches',
      observacoes: 'Movimento alto previsto na sexta.',
      status: 'pendente',
      criadoEm: isoHoursAgo(3),
      atualizadoEm: isoHoursAgo(3),
      itens: [
        {
          id: 'si-4',
          solicitacaoId: 'sol-2',
          produtoId: 'p-tomate',
          nomeItem: 'Tomate',
          apresentacaoItem: null,
          categoriaId: 'c-feira',
          unidadeId: 'u-kg',
          quantidade: 3,
          ehTemporario: false,
          observacao: 'Bem firme para fatiar',
        },
        {
          id: 'si-5',
          solicitacaoId: 'sol-2',
          produtoId: 'p-pao',
          nomeItem: 'Pão de hambúrguer',
          apresentacaoItem: 'Brioche',
          categoriaId: 'c-chapa-sanduiches',
          unidadeId: 'u-pct',
          quantidade: 4,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-6',
          solicitacaoId: 'sol-2',
          produtoId: 'p-cheddar',
          nomeItem: 'Queijo cheddar',
          apresentacaoItem: 'Fatiado 1kg',
          categoriaId: 'c-chapa-sanduiches',
          unidadeId: 'u-pct',
          quantidade: 2,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-7',
          solicitacaoId: 'sol-2',
          produtoId: null,
          nomeItem: 'Pimenta biquinho em conserva',
          apresentacaoItem: null,
          categoriaId: 'c-chapa-sanduiches',
          unidadeId: 'u-un',
          quantidade: 2,
          ehTemporario: true,
          observacao: 'Pote pequeno para teste',
        },
      ],
    },
    {
      id: 'sol-3',
      codigo: 'SOL-0003',
      responsavelId: 'r-3',
      categoriaId: 'c-feira',
      observacoes: null,
      status: 'pendente',
      criadoEm: isoHoursAgo(1.5),
      atualizadoEm: isoHoursAgo(1.5),
      itens: [
        {
          id: 'si-8',
          solicitacaoId: 'sol-3',
          produtoId: 'p-tomate',
          nomeItem: 'Tomate',
          apresentacaoItem: null,
          categoriaId: 'c-feira',
          unidadeId: 'u-kg',
          quantidade: 7,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-9',
          solicitacaoId: 'sol-3',
          produtoId: 'p-cebola',
          nomeItem: 'Cebola',
          apresentacaoItem: null,
          categoriaId: 'c-feira',
          unidadeId: 'u-kg',
          quantidade: 5,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-10',
          solicitacaoId: 'sol-3',
          produtoId: 'p-batata',
          nomeItem: 'Batata inglesa',
          apresentacaoItem: null,
          categoriaId: 'c-feira',
          unidadeId: 'u-kg',
          quantidade: 8,
          ehTemporario: false,
          observacao: null,
        },
      ],
    },
    {
      id: 'sol-4',
      codigo: 'SOL-0004',
      responsavelId: 'r-3',
      categoriaId: 'c-carnes',
      observacoes: 'Prioridade para a produção de sopas.',
      status: 'em_analise',
      criadoEm: isoHoursAgo(8),
      atualizadoEm: isoHoursAgo(6),
      itens: [
        {
          id: 'si-11',
          solicitacaoId: 'sol-4',
          produtoId: 'p-carne-bov',
          nomeItem: 'Carne bovina',
          apresentacaoItem: 'Acém',
          categoriaId: 'c-carnes',
          unidadeId: 'u-kg',
          quantidade: 10,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-12',
          solicitacaoId: 'sol-4',
          produtoId: 'p-frango',
          nomeItem: 'Peito de frango',
          apresentacaoItem: null,
          categoriaId: 'c-carnes',
          unidadeId: 'u-kg',
          quantidade: 5,
          ehTemporario: false,
          observacao: null,
        },
      ],
    },
    {
      id: 'sol-5',
      codigo: 'SOL-0005',
      responsavelId: 'r-1',
      categoriaId: 'c-deposito',
      observacoes: 'Compra realizada no começo da semana.',
      status: 'comprado',
      criadoEm: isoHoursAgo(52),
      atualizadoEm: isoHoursAgo(44),
      itens: [
        {
          id: 'si-13',
          solicitacaoId: 'sol-5',
          produtoId: 'p-detergente',
          nomeItem: 'Detergente neutro',
          apresentacaoItem: 'Frasco 500ml',
          categoriaId: 'c-deposito',
          unidadeId: 'u-un',
          quantidade: 12,
          ehTemporario: false,
          observacao: null,
        },
        {
          id: 'si-14',
          solicitacaoId: 'sol-5',
          produtoId: 'p-saco-lixo',
          nomeItem: 'Saco de lixo 100L',
          apresentacaoItem: 'Pacote c/ 25',
          categoriaId: 'c-deposito',
          unidadeId: 'u-pct',
          quantidade: 4,
          ehTemporario: false,
          observacao: null,
        },
      ],
    },
    // Histórico fictício dos últimos 5 meses para testar gráficos e comparação mensal
    {
      id: 'sol-h1',
      codigo: 'SOL-0006',
      responsavelId: 'r-3',
      categoriaId: 'c-feira',
      observacoes: 'Registro fictício mês anterior.',
      status: 'comprado',
      criadoEm: isoMonthsAgo(1, 14),
      atualizadoEm: isoMonthsAgo(1, 15),
      itens: [
        { id: 'sih-1', solicitacaoId: 'sol-h1', produtoId: 'p-tomate', nomeItem: 'Tomate', apresentacaoItem: null, categoriaId: 'c-feira', unidadeId: 'u-kg', quantidade: 18, ehTemporario: false, observacao: null },
        { id: 'sih-2', solicitacaoId: 'sol-h1', produtoId: 'p-cebola', nomeItem: 'Cebola', apresentacaoItem: null, categoriaId: 'c-feira', unidadeId: 'u-kg', quantidade: 9, ehTemporario: false, observacao: null },
        { id: 'sih-3', solicitacaoId: 'sol-h1', produtoId: 'p-batata', nomeItem: 'Batata inglesa', apresentacaoItem: null, categoriaId: 'c-feira', unidadeId: 'u-kg', quantidade: 14, ehTemporario: false, observacao: null },
      ],
    },
    {
      id: 'sol-h2',
      codigo: 'SOL-0007',
      responsavelId: 'r-1',
      categoriaId: 'c-estivas',
      observacoes: null,
      status: 'comprado',
      criadoEm: isoMonthsAgo(1, 8),
      atualizadoEm: isoMonthsAgo(1, 9),
      itens: [
        { id: 'sih-4', solicitacaoId: 'sol-h2', produtoId: 'p-arroz', nomeItem: 'Arroz branco', apresentacaoItem: 'Pacote 5kg', categoriaId: 'c-estivas', unidadeId: 'u-pct', quantidade: 5, ehTemporario: false, observacao: null },
        { id: 'sih-5', solicitacaoId: 'sol-h2', produtoId: 'p-oleo', nomeItem: 'Óleo de soja', apresentacaoItem: null, categoriaId: 'c-estivas', unidadeId: 'u-l', quantidade: 8, ehTemporario: false, observacao: null },
      ],
    },
    {
      id: 'sol-h3',
      codigo: 'SOL-0008',
      responsavelId: 'r-2',
      categoriaId: 'c-chapa-sanduiches',
      observacoes: null,
      status: 'comprado',
      criadoEm: isoMonthsAgo(2, 18),
      atualizadoEm: isoMonthsAgo(2, 19),
      itens: [
        { id: 'sih-6', solicitacaoId: 'sol-h3', produtoId: 'p-pao', nomeItem: 'Pão de hambúrguer', apresentacaoItem: 'Brioche', categoriaId: 'c-chapa-sanduiches', unidadeId: 'u-pct', quantidade: 10, ehTemporario: false, observacao: null },
        { id: 'sih-7', solicitacaoId: 'sol-h3', produtoId: 'p-cheddar', nomeItem: 'Queijo cheddar', apresentacaoItem: 'Fatiado 1kg', categoriaId: 'c-chapa-sanduiches', unidadeId: 'u-pct', quantidade: 6, ehTemporario: false, observacao: null },
        { id: 'sih-8', solicitacaoId: 'sol-h3', produtoId: 'p-tomate', nomeItem: 'Tomate', apresentacaoItem: null, categoriaId: 'c-feira', unidadeId: 'u-kg', quantidade: 12, ehTemporario: false, observacao: null },
      ],
    },
    {
      id: 'sol-h4',
      codigo: 'SOL-0009',
      responsavelId: 'r-3',
      categoriaId: 'c-carnes',
      observacoes: null,
      status: 'comprado',
      criadoEm: isoMonthsAgo(3, 11),
      atualizadoEm: isoMonthsAgo(3, 12),
      itens: [
        { id: 'sih-9', solicitacaoId: 'sol-h4', produtoId: 'p-carne-bov', nomeItem: 'Carne bovina', apresentacaoItem: 'Acém', categoriaId: 'c-carnes', unidadeId: 'u-kg', quantidade: 22, ehTemporario: false, observacao: null },
        { id: 'sih-10', solicitacaoId: 'sol-h4', produtoId: 'p-frango', nomeItem: 'Peito de frango', apresentacaoItem: null, categoriaId: 'c-carnes', unidadeId: 'u-kg', quantidade: 14, ehTemporario: false, observacao: null },
      ],
    },
    {
      id: 'sol-h5',
      codigo: 'SOL-0010',
      responsavelId: 'r-1',
      categoriaId: 'c-estivas',
      observacoes: null,
      status: 'comprado',
      criadoEm: isoMonthsAgo(4, 15),
      atualizadoEm: isoMonthsAgo(4, 16),
      itens: [
        { id: 'sih-11', solicitacaoId: 'sol-h5', produtoId: 'p-arroz', nomeItem: 'Arroz branco', apresentacaoItem: 'Pacote 5kg', categoriaId: 'c-estivas', unidadeId: 'u-pct', quantidade: 4, ehTemporario: false, observacao: null },
        { id: 'sih-12', solicitacaoId: 'sol-h5', produtoId: 'p-feijao', nomeItem: 'Feijão carioca', apresentacaoItem: 'Pacote 1kg', categoriaId: 'c-estivas', unidadeId: 'u-pct', quantidade: 12, ehTemporario: false, observacao: null },
        { id: 'sih-13', solicitacaoId: 'sol-h5', produtoId: 'p-tomate', nomeItem: 'Tomate', apresentacaoItem: null, categoriaId: 'c-feira', unidadeId: 'u-kg', quantidade: 10, ehTemporario: false, observacao: null },
      ],
    },
    {
      id: 'sol-h6',
      codigo: 'SOL-0011',
      responsavelId: 'r-3',
      categoriaId: 'c-feira',
      observacoes: null,
      status: 'comprado',
      criadoEm: isoMonthsAgo(5, 9),
      atualizadoEm: isoMonthsAgo(5, 10),
      itens: [
        { id: 'sih-14', solicitacaoId: 'sol-h6', produtoId: 'p-tomate', nomeItem: 'Tomate', apresentacaoItem: null, categoriaId: 'c-feira', unidadeId: 'u-kg', quantidade: 14, ehTemporario: false, observacao: null },
        { id: 'sih-15', solicitacaoId: 'sol-h6', produtoId: 'p-batata', nomeItem: 'Batata inglesa', apresentacaoItem: null, categoriaId: 'c-feira', unidadeId: 'u-kg', quantidade: 10, ehTemporario: false, observacao: null },
      ],
    },
  ];

  const statusHistorico: SolicitacaoStatusLog[] = [
    {
      id: 'sh-1',
      solicitacaoId: 'sol-4',
      statusAnterior: 'pendente',
      statusNovo: 'em_analise',
      alteradoPorNome: 'Administrador (Demo)',
      nota: 'Conferindo freezer antes de fechar pedido.',
      criadoEm: isoHoursAgo(6),
    },
    {
      id: 'sh-2',
      solicitacaoId: 'sol-5',
      statusAnterior: 'pendente',
      statusNovo: 'comprado',
      alteradoPorNome: 'Administrador (Demo)',
      nota: 'Entregue no depósito.',
      criadoEm: isoHoursAgo(44),
    },
  ];

  return {
    responsaveis,
    categorias,
    unidades,
    produtos,
    solicitacoes,
    statusHistorico,
    nextCodigoSeq: 12,
  };
}

export function loadDemoDb(): DemoDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoDatabase();
      saveDemoDb(initial);
      return initial;
    }
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    return createInitialDemoDatabase();
  }
}

export function saveDemoDb(db: DemoDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function resetDemoDb(): DemoDatabase {
  const initial = createInitialDemoDatabase();
  saveDemoDb(initial);
  return initial;
}
