-- =============================================================================
-- seed.sql
-- Estrutura inicial de áreas, categorias e catálogo da Soparia da Sabbá.
-- =============================================================================

-- Unidades de medida (mantidas no banco para compatibilidade; UI usa 'unidade')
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

-- Áreas / grupos de solicitação
INSERT INTO public.responsaveis (nome, ordem) VALUES
  ('Estivas • Salão • Depósito', 1),
  ('Chapa e Sanduíches', 2),
  ('Feira • Carnes • Cozinha', 3)
ON CONFLICT DO NOTHING;

-- Categorias (Opção B: Bebidas, Pastéis e Sobremesas como categorias próprias)
INSERT INTO public.categorias (nome, descricao, ordem) VALUES
  ('Estivas', 'Arroz, feijão, óleos, farinhas, enlatados e secos.', 1),
  ('Salão', 'Descartáveis, guardanapos, copos e materiais de atendimento.', 2),
  ('Bebidas', 'Águas, refrigerantes e cervejas.', 3),
  ('Pastéis', 'Pastéis para reposição.', 4),
  ('Sobremesas', 'Sobremesas para reposição.', 5),
  ('Depósito', 'Produtos de limpeza e reposição geral do depósito.', 6),
  ('Chapa e Sanduíches', 'Frios, pães e massa de pizza.', 7),
  ('Feira', 'Hortifruti frescos (verduras, legumes, temperos e frutas).', 8),
  ('Carnes', 'Carnes bovinas, aves e proteínas.', 9),
  ('Cozinha', 'Materiais e produtos de preparo geral na cozinha.', 10)
ON CONFLICT DO NOTHING;

-- Vínculo área <-> categoria
INSERT INTO public.responsavel_categorias (responsavel_id, categoria_id)
SELECT r.id, c.id
FROM public.responsaveis r
JOIN public.categorias c ON (
  (r.nome = 'Estivas • Salão • Depósito' AND c.nome IN ('Estivas', 'Salão', 'Bebidas', 'Pastéis', 'Sobremesas', 'Depósito')) OR
  (r.nome = 'Chapa e Sanduíches' AND c.nome = 'Chapa e Sanduíches') OR
  (r.nome = 'Feira • Carnes • Cozinha' AND c.nome IN ('Feira', 'Carnes', 'Cozinha'))
)
ON CONFLICT DO NOTHING;

-- Catálogo inicial (Bebidas, Pastéis, Sobremesas e Frios de Chapa e Sanduíches)
WITH prod_seed (nome, categoria, subgrupo, ordem) AS (
  VALUES
    -- Bebidas — Águas
    ('Água Mineral 350ml', 'Bebidas', 'Águas', 10),
    ('Água Mineral 500ml', 'Bebidas', 'Águas', 20),
    ('Água Mineral 600ml', 'Bebidas', 'Águas', 30),
    ('Água com Gás 350ml', 'Bebidas', 'Águas', 40),
    ('Água com Gás 500ml', 'Bebidas', 'Águas', 50),
    ('Água com Gás 600ml', 'Bebidas', 'Águas', 60),
    ('Água Tônica 350ml', 'Bebidas', 'Águas', 70),
    ('Água Saborizada', 'Bebidas', 'Águas', 80),

    -- Bebidas — Refrigerantes 350ml
    ('Coca-Cola 350ml', 'Bebidas', 'Refrigerantes 350ml', 90),
    ('Coca-Cola Zero 350ml', 'Bebidas', 'Refrigerantes 350ml', 100),
    ('Guaraná Antarctica 350ml', 'Bebidas', 'Refrigerantes 350ml', 110),
    ('Guaraná Antarctica Zero 350ml', 'Bebidas', 'Refrigerantes 350ml', 120),
    ('Baré 350ml', 'Bebidas', 'Refrigerantes 350ml', 130),
    ('Tuchaua 350ml', 'Bebidas', 'Refrigerantes 350ml', 140),
    ('Fanta Laranja 350ml', 'Bebidas', 'Refrigerantes 350ml', 150),
    ('Fanta Uva 350ml', 'Bebidas', 'Refrigerantes 350ml', 160),
    ('Pepsi 350ml', 'Bebidas', 'Refrigerantes 350ml', 170),
    ('Soda 350ml', 'Bebidas', 'Refrigerantes 350ml', 180),
    ('Sprite 350ml', 'Bebidas', 'Refrigerantes 350ml', 190),
    ('Sprite Zero 350ml', 'Bebidas', 'Refrigerantes 350ml', 200),
    ('Schweppes Citrus', 'Bebidas', 'Refrigerantes 350ml', 210),

    -- Bebidas — KS e Combo
    ('Coca-Cola KS', 'Bebidas', 'KS e Combo', 220),
    ('Coca-Cola Combo', 'Bebidas', 'KS e Combo', 230),
    ('Guaraná Antarctica Combo', 'Bebidas', 'KS e Combo', 240),

    -- Bebidas — Garrafas 1L a 2L
    ('Coca-Cola 1L', 'Bebidas', 'Garrafas 1L a 2L', 250),
    ('Coca-Cola 1,5L', 'Bebidas', 'Garrafas 1L a 2L', 260),
    ('Coca-Cola Zero 1,5L', 'Bebidas', 'Garrafas 1L a 2L', 270),
    ('Baré 1L', 'Bebidas', 'Garrafas 1L a 2L', 280),
    ('Baré 2L', 'Bebidas', 'Garrafas 1L a 2L', 290),
    ('Guaraná Antarctica 1L', 'Bebidas', 'Garrafas 1L a 2L', 300),
    ('Guaraná Antarctica 2L', 'Bebidas', 'Garrafas 1L a 2L', 310),
    ('Pepsi 1L', 'Bebidas', 'Garrafas 1L a 2L', 320),
    ('Pepsi 2L', 'Bebidas', 'Garrafas 1L a 2L', 330),

    -- Bebidas — Cervejas
    ('Cerveja', 'Bebidas', 'Cervejas', 340),

    -- Pastéis
    ('Pastel de Camarão', 'Pastéis', NULL, 10),
    ('Pastel de Banana e Queijo', 'Pastéis', NULL, 20),
    ('Pastel Famoso', 'Pastéis', NULL, 30),
    ('Pastel de Queijo', 'Pastéis', NULL, 40),
    ('Pastel Baby', 'Pastéis', NULL, 50),

    -- Sobremesas
    ('Cupuaçu com Ovomaltine', 'Sobremesas', NULL, 10),
    ('Pudim', 'Sobremesas', NULL, 20),
    ('Torta de Banana', 'Sobremesas', NULL, 30),

    -- Chapa e Sanduíches — Frios
    ('Queijo Fatiado', 'Chapa e Sanduíches', 'Frios', 10),
    ('Queijo Pedaço', 'Chapa e Sanduíches', 'Frios', 20),
    ('Presunto Fatiado', 'Chapa e Sanduíches', 'Frios', 30),
    ('Presunto Pedaço', 'Chapa e Sanduíches', 'Frios', 40),
    ('Catupiry', 'Chapa e Sanduíches', 'Frios', 50),
    ('Pão Brioche', 'Chapa e Sanduíches', 'Frios', 60),
    ('Pão de Forma', 'Chapa e Sanduíches', 'Frios', 70),
    ('Massa de Pizza', 'Chapa e Sanduíches', 'Frios', 80)
)
INSERT INTO public.produtos (nome, apresentacao, categoria_id, unidade_padrao_id, descricao, subgrupo, ordem)
SELECT
  ps.nome,
  NULL,
  c.id,
  u.id,
  NULL,
  ps.subgrupo,
  ps.ordem
FROM prod_seed ps
JOIN public.categorias c ON c.nome = ps.categoria
JOIN public.unidades_medida u ON u.codigo = 'unidade'
ON CONFLICT DO NOTHING;

-- Exemplo de como cadastrar seu primeiro administrador após criar o usuário no Supabase Auth:
-- INSERT INTO public.administradores (user_id, nome, email)
-- VALUES ('COLE-AQUI-O-UUID-DO-AUTH-USERS', 'Administrador', 'admin@exemplo.com');
