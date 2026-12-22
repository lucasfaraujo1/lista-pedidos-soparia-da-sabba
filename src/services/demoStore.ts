import type {
  CatalogSnapshot,
  Categoria,
  Produto,
  Responsavel,
  Solicitacao,
  SolicitacaoStatusLog,
  UnidadeMedida,
} from '@/types/domain';

const STORAGE_KEY = 'compras_restaurante_demo_v4';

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
    { id: 'c-estivas', nome: 'Estivas', descricao: 'Arroz, feijão, óleos, farinhas, enlatados e secos.', ativo: true, ordem: 1 },
    { id: 'c-salao', nome: 'Salão', descricao: 'Descartáveis, guardanapos, copos e materiais de atendimento.', ativo: true, ordem: 2 },
    { id: 'c-bebidas', nome: 'Bebidas', descricao: 'Águas, refrigerantes e cervejas.', ativo: true, ordem: 3 },
    { id: 'c-pasteis', nome: 'Pastéis', descricao: 'Pastéis para reposição.', ativo: true, ordem: 4 },
    { id: 'c-sobremesas', nome: 'Sobremesas', descricao: 'Sobremesas para reposição.', ativo: true, ordem: 5 },
    { id: 'c-deposito', nome: 'Depósito', descricao: 'Produtos de limpeza e reposição geral do depósito.', ativo: true, ordem: 6 },
    { id: 'c-chapa-sanduiches', nome: 'Chapa e Sanduíches', descricao: 'Frios, pães e massa de pizza.', ativo: true, ordem: 7 },
    { id: 'c-feira', nome: 'Feira', descricao: 'Hortifruti frescos.', ativo: true, ordem: 8 },
    { id: 'c-carnes', nome: 'Carnes', descricao: 'Carnes bovinas, frango e proteínas.', ativo: true, ordem: 9 },
    { id: 'c-cozinha', nome: 'Cozinha', descricao: 'Materiais e produtos utilizados na cozinha.', ativo: true, ordem: 10 },
  ];

  const responsaveis: Responsavel[] = [
    {
      id: 'r-1',
      nome: 'Estivas • Salão • Depósito',
      ativo: true,
      ordem: 1,
      categoriaIds: ['c-estivas', 'c-salao', 'c-bebidas', 'c-pasteis', 'c-sobremesas', 'c-deposito'],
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
    // Bebidas — Águas
    { id: 'p-agua-min-350', nome: 'Água Mineral 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 10, ativo: true },
    { id: 'p-agua-min-500', nome: 'Água Mineral 500ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 20, ativo: true },
    { id: 'p-agua-min-600', nome: 'Água Mineral 600ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 30, ativo: true },
    { id: 'p-agua-gas-350', nome: 'Água com Gás 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 40, ativo: true },
    { id: 'p-agua-gas-500', nome: 'Água com Gás 500ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 50, ativo: true },
    { id: 'p-agua-gas-600', nome: 'Água com Gás 600ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 60, ativo: true },
    { id: 'p-agua-tonica-350', nome: 'Água Tônica 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 70, ativo: true },
    { id: 'p-agua-saborizada', nome: 'Água Saborizada', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Águas', ordem: 80, ativo: true },

    // Bebidas — Refrigerantes 350ml
    { id: 'p-coca-350', nome: 'Coca-Cola 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 90, ativo: true },
    { id: 'p-coca-zero-350', nome: 'Coca-Cola Zero 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 100, ativo: true },
    { id: 'p-guarana-350', nome: 'Guaraná Antarctica 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 110, ativo: true },
    { id: 'p-guarana-zero-350', nome: 'Guaraná Antarctica Zero 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 120, ativo: true },
    { id: 'p-bare-350', nome: 'Baré 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 130, ativo: true },
    { id: 'p-tuchaua-350', nome: 'Tuchaua 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 140, ativo: true },
    { id: 'p-fanta-laranja-350', nome: 'Fanta Laranja 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 150, ativo: true },
    { id: 'p-fanta-uva-350', nome: 'Fanta Uva 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 160, ativo: true },
    { id: 'p-pepsi-350', nome: 'Pepsi 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 170, ativo: true },
    { id: 'p-soda-350', nome: 'Soda 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 180, ativo: true },
    { id: 'p-sprite-350', nome: 'Sprite 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 190, ativo: true },
    { id: 'p-sprite-zero-350', nome: 'Sprite Zero 350ml', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 200, ativo: true },
    { id: 'p-schweppes-citrus', nome: 'Schweppes Citrus', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Refrigerantes 350ml', ordem: 210, ativo: true },

    // Bebidas — KS e Combo
    { id: 'p-coca-ks', nome: 'Coca-Cola KS', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'KS e Combo', ordem: 220, ativo: true },
    { id: 'p-coca-combo', nome: 'Coca-Cola Combo', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'KS e Combo', ordem: 230, ativo: true },
    { id: 'p-guarana-combo', nome: 'Guaraná Antarctica Combo', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'KS e Combo', ordem: 240, ativo: true },

    // Bebidas — Garrafas 1L a 2L
    { id: 'p-coca-1l', nome: 'Coca-Cola 1L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 250, ativo: true },
    { id: 'p-coca-15l', nome: 'Coca-Cola 1,5L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 260, ativo: true },
    { id: 'p-coca-zero-15l', nome: 'Coca-Cola Zero 1,5L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 270, ativo: true },
    { id: 'p-bare-1l', nome: 'Baré 1L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 280, ativo: true },
    { id: 'p-bare-2l', nome: 'Baré 2L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 290, ativo: true },
    { id: 'p-guarana-1l', nome: 'Guaraná Antarctica 1L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 300, ativo: true },
    { id: 'p-guarana-2l', nome: 'Guaraná Antarctica 2L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 310, ativo: true },
    { id: 'p-pepsi-1l', nome: 'Pepsi 1L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 320, ativo: true },
    { id: 'p-pepsi-2l', nome: 'Pepsi 2L', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Garrafas 1L a 2L', ordem: 330, ativo: true },

    // Bebidas — Cervejas
    { id: 'p-cerveja', nome: 'Cerveja', apresentacao: null, categoriaId: 'c-bebidas', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Cervejas', ordem: 340, ativo: true },

    // Pastéis
    { id: 'p-pastel-camarao', nome: 'Pastel de Camarão', apresentacao: null, categoriaId: 'c-pasteis', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-pastel-banana-queijo', nome: 'Pastel de Banana e Queijo', apresentacao: null, categoriaId: 'c-pasteis', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 20, ativo: true },
    { id: 'p-pastel-famoso', nome: 'Pastel Famoso', apresentacao: null, categoriaId: 'c-pasteis', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 30, ativo: true },
    { id: 'p-pastel-queijo', nome: 'Pastel de Queijo', apresentacao: null, categoriaId: 'c-pasteis', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 40, ativo: true },
    { id: 'p-pastel-baby', nome: 'Pastel Baby', apresentacao: null, categoriaId: 'c-pasteis', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 50, ativo: true },

    // Sobremesas
    { id: 'p-cupuacu-ovomaltine', nome: 'Cupuaçu com Ovomaltine', apresentacao: null, categoriaId: 'c-sobremesas', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 10, ativo: true },
    { id: 'p-pudim', nome: 'Pudim', apresentacao: null, categoriaId: 'c-sobremesas', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 20, ativo: true },
    { id: 'p-torta-banana', nome: 'Torta de Banana', apresentacao: null, categoriaId: 'c-sobremesas', unidadePadraoId: 'u-un', descricao: null, subgrupo: null, ordem: 30, ativo: true },

    // Chapa e Sanduíches — Frios
    { id: 'p-queijo-fatiado', nome: 'Queijo Fatiado', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 10, ativo: true },
    { id: 'p-queijo-pedaco', nome: 'Queijo Pedaço', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 20, ativo: true },
    { id: 'p-presunto-fatiado', nome: 'Presunto Fatiado', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 30, ativo: true },
    { id: 'p-presunto-pedaco', nome: 'Presunto Pedaço', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 40, ativo: true },
    { id: 'p-catupiry', nome: 'Catupiry', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 50, ativo: true },
    { id: 'p-pao-brioche', nome: 'Pão Brioche', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 60, ativo: true },
    { id: 'p-pao-forma', nome: 'Pão de Forma', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 70, ativo: true },
    { id: 'p-massa-pizza', nome: 'Massa de Pizza', apresentacao: null, categoriaId: 'c-chapa-sanduiches', unidadePadraoId: 'u-un', descricao: null, subgrupo: 'Frios', ordem: 80, ativo: true },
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
