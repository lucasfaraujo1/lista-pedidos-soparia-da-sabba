export type RequestStatus =
  | 'pendente'
  | 'em_analise'
  | 'parcialmente_comprado'
  | 'comprado'
  | 'cancelado';

export const REQUEST_STATUS_LIST: RequestStatus[] = [
  'pendente',
  'em_analise',
  'parcialmente_comprado',
  'comprado',
  'cancelado',
];

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pendente: 'Pendente',
  em_analise: 'Em análise',
  parcialmente_comprado: 'Parcialmente comprado',
  comprado: 'Comprado',
  cancelado: 'Cancelado',
};

export interface Responsavel {
  id: string;
  nome: string;
  ativo: boolean;
  ordem: number;
  categoriaIds: string[];
}

export interface Categoria {
  id: string;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  ordem: number;
}

export interface UnidadeMedida {
  id: string;
  codigo: string;
  nome: string;
  sigla: string;
  ordem: number;
  ativo: boolean;
}

export interface Produto {
  id: string;
  nome: string;
  apresentacao: string | null;
  categoriaId: string;
  unidadePadraoId: string;
  descricao: string | null;
  subgrupo?: string | null;
  ordem?: number;
  ativo: boolean;
  criadoEm?: string;
}

export interface SolicitacaoItem {
  id: string;
  solicitacaoId: string;
  produtoId: string | null;
  nomeItem: string;
  apresentacaoItem: string | null;
  categoriaId: string;
  unidadeId: string;
  quantidade: number;
  ehTemporario: boolean;
  observacao: string | null;
}

export interface Solicitacao {
  id: string;
  codigo: string;
  responsavelId: string;
  categoriaId: string;
  observacoes: string | null;
  status: RequestStatus;
  criadoEm: string;
  atualizadoEm: string;
  itens: SolicitacaoItem[];
}

export interface SolicitacaoStatusLog {
  id: string;
  solicitacaoId: string;
  statusAnterior: RequestStatus | null;
  statusNovo: RequestStatus;
  alteradoPorNome: string | null;
  nota: string | null;
  criadoEm: string;
}

export interface DraftItem {
  localId: string;
  produtoId: string | null;
  nomeItem: string;
  apresentacaoItem: string | null;
  categoriaId: string;
  unidadeId: string;
  quantidade: number;
  ehTemporario: boolean;
  observacao: string | null;
}

export interface CriarSolicitacaoInput {
  responsavelId: string;
  categoriaId: string;
  observacoes: string | null;
  itens: Array<{
    produtoId: string | null;
    nomeItem: string;
    apresentacaoItem: string | null;
    categoriaId: string;
    unidadeId: string;
    quantidade: number;
    ehTemporario: boolean;
    observacao: string | null;
  }>;
}

export interface CriarSolicitacaoRecibo {
  id: string;
  codigo: string;
  responsavelNome: string;
  categoriaNome: string;
  totalItens: number;
  criadoEm: string;
}

export interface CatalogSnapshot {
  responsaveis: Responsavel[];
  categorias: Categoria[];
  unidades: UnidadeMedida[];
  produtos: Produto[];
}

export interface ItemOrigem {
  solicitacaoId: string;
  codigo: string;
  responsavelId: string;
  responsavelNome: string;
  categoriaSolicitacaoNome: string;
  quantidade: number;
  unidadeSigla: string;
  observacao: string | null;
  criadoEm: string;
}

export interface ItemConsolidado {
  chave: string;
  produtoId: string | null;
  nomeItem: string;
  apresentacaoItem: string | null;
  categoriaId: string;
  categoriaNome: string;
  categoriaOrdem: number;
  unidadeId: string;
  unidadeSigla: string;
  unidadeNome: string;
  quantidadeTotal: number;
  ehTemporario: boolean;
  temConflitoUnidade: boolean;
  origens: ItemOrigem[];
}

export interface GrupoConsolidadoCategoria {
  categoriaId: string;
  categoriaNome: string;
  categoriaOrdem: number;
  itens: ItemConsolidado[];
}

export interface ResultadoConsolidacao {
  grupos: GrupoConsolidadoCategoria[];
  totalItensConsolidados: number;
  totalSolicitacoes: number;
  totalConflitosUnidade: number;
  totalTemporarios: number;
}

export interface AdminUser {
  id: string;
  nome: string;
  email: string;
}
