-- =============================================================================
-- seed.sql
-- Dados 100% FICTÍCIOS para testes iniciais do MVP (sem dados reais).
-- =============================================================================

-- Unidades de medida
INSERT INTO public.unidades_medida (codigo, nome, sigla, ordem) VALUES
  ('kg', 'Quilograma', 'kg', 1),
  ('g', 'Grama', 'g', 2),
  ('litro', 'Litro', 'L', 3),
  ('ml', 'Mililitro', 'ml', 4),
  ('unidade', 'Unidade', 'un', 5),
  ('pacote', 'Pacote', 'pct', 6),
  ('caixa', 'Caixa', 'cx', 7),
  ('fardo', 'Fardo', 'fd', 8),
  ('duzia', 'Dúzia', 'dz', 9)
ON CONFLICT (codigo) DO NOTHING;

-- Áreas / grupos de solicitação (sem nome de pessoa na tela inicial)
INSERT INTO public.responsaveis (nome, ordem) VALUES
  ('Estivas • Salão • Depósito', 1),
  ('Chapa e Sanduíches', 2),
  ('Feira • Carnes • Cozinha', 3)
ON CONFLICT DO NOTHING;

-- Categorias
INSERT INTO public.categorias (nome, descricao, ordem) VALUES
  ('Estivas', 'Arroz, feijão, óleos, farinhas, enlatados e secos.', 1),
  ('Salão', 'Descartáveis, guardanapos, copos e materiais de atendimento.', 2),
  ('Depósito', 'Produtos de limpeza e reposição geral do depósito.', 3),
  ('Chapa e Sanduíches', 'Pães, queijos, frios, carnes da chapa e molhos.', 4),
  ('Feira', 'Hortifruti frescos (verduras, legumes, temperos e frutas).', 5),
  ('Carnes', 'Carnes bovinas, aves e proteínas.', 6),
  ('Cozinha', 'Materiais e produtos de preparo geral na cozinha.', 7)
ON CONFLICT DO NOTHING;

-- Vínculo área <-> categoria
INSERT INTO public.responsavel_categorias (responsavel_id, categoria_id)
SELECT r.id, c.id
FROM public.responsaveis r
JOIN public.categorias c ON (
  (r.nome = 'Estivas • Salão • Depósito' AND c.nome IN ('Estivas', 'Salão', 'Depósito')) OR
  (r.nome = 'Chapa e Sanduíches' AND c.nome = 'Chapa e Sanduíches') OR
  (r.nome = 'Feira • Carnes • Cozinha' AND c.nome IN ('Feira', 'Carnes', 'Cozinha'))
)
ON CONFLICT DO NOTHING;

-- Catálogo experimental fictício de produtos (com subgrupo e ordem para manter itens relacionados juntos)
WITH prod_seed (nome, apresentacao, categoria, unidade, descricao, subgrupo, ordem) AS (
  VALUES
    ('Tomate', NULL, 'Feira', 'kg', 'Tomate salada fresco', NULL, 10),
    ('Cebola', NULL, 'Feira', 'kg', 'Cebola branca', NULL, 20),
    ('Batata inglesa', NULL, 'Feira', 'kg', 'Lavada', NULL, 30),
    ('Alface americana', NULL, 'Feira', 'unidade', 'Maço/cabeça', NULL, 40),
    ('Cheiro-verde', NULL, 'Feira', 'unidade', 'Maço', NULL, 50),
    ('Carne bovina', 'Acém', 'Carnes', 'kg', 'Para cozidos e sopas', NULL, 10),
    ('Peito de frango', NULL, 'Carnes', 'kg', 'Sem osso', NULL, 20),
    ('Pão de hambúrguer', 'Brioche', 'Chapa e Sanduíches', 'pacote', 'Pacote com 12 unidades', 'Pães', 10),
    ('Pão de forma', NULL, 'Chapa e Sanduíches', 'pacote', 'Tradicional', 'Pães', 20),
    ('Queijo mussarela', 'Fatiado 1kg', 'Chapa e Sanduíches', 'pacote', NULL, 'Queijos e Frios', 30),
    ('Queijo cheddar', 'Fatiado 1kg', 'Chapa e Sanduíches', 'pacote', NULL, 'Queijos e Frios', 40),
    ('Presunto', 'Fatiado 1kg', 'Chapa e Sanduíches', 'pacote', NULL, 'Queijos e Frios', 50),
    ('Carne de hambúrguer', 'Blend 150g', 'Chapa e Sanduíches', 'unidade', 'Porcionada para chapa', 'Carnes e Chapa', 60),
    ('Bacon fatiado', 'Pacote 1kg', 'Chapa e Sanduíches', 'pacote', NULL, 'Carnes e Chapa', 70),
    ('Maionese', 'Balde 3kg', 'Chapa e Sanduíches', 'unidade', NULL, 'Molhos', 80),
    ('Arroz branco', 'Pacote 5kg', 'Estivas', 'pacote', 'Tipo 1', NULL, 10),
    ('Feijão carioca', 'Pacote 1kg', 'Estivas', 'pacote', NULL, NULL, 20),
    ('Óleo de soja', 'Garrafa 900ml', 'Estivas', 'litro', NULL, NULL, 30),
    ('Molho de tomate', 'Lata 340g', 'Estivas', 'unidade', 'Apresentação lata', NULL, 40),
    ('Molho de tomate', 'Sachê 2kg', 'Estivas', 'pacote', 'Apresentação profissional', NULL, 50),
    ('Sal refinado', 'Pacote 1kg', 'Cozinha', 'pacote', NULL, NULL, 10),
    ('Papel toalha', 'Fardo c/ 12', 'Cozinha', 'fardo', NULL, NULL, 20),
    ('Guardanapo de papel', 'Caixa c/ 30 pct', 'Salão', 'caixa', 'Para mesas', NULL, 10),
    ('Copo descartável 300ml', 'Pacote c/ 100', 'Salão', 'pacote', NULL, NULL, 20),
    ('Detergente neutro', 'Frasco 500ml', 'Depósito', 'unidade', NULL, NULL, 10),
    ('Saco de lixo 100L', 'Pacote c/ 25', 'Depósito', 'pacote', 'Reforçado', NULL, 20)
)
INSERT INTO public.produtos (nome, apresentacao, categoria_id, unidade_padrao_id, descricao, subgrupo, ordem)
SELECT
  ps.nome,
  ps.apresentacao,
  c.id,
  u.id,
  ps.descricao,
  ps.subgrupo,
  ps.ordem
FROM prod_seed ps
JOIN public.categorias c ON c.nome = ps.categoria
JOIN public.unidades_medida u ON u.codigo = ps.unidade
ON CONFLICT DO NOTHING;

-- Exemplo de como cadastrar seu primeiro administrador após criar o usuário no Supabase Auth:
-- INSERT INTO public.administradores (user_id, nome, email)
-- VALUES ('COLE-AQUI-O-UUID-DO-AUTH-USERS', 'Administrador', 'admin@exemplo.com');
