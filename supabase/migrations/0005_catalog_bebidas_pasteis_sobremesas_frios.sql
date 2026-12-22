-- =============================================================================
-- 0005_catalog_bebidas_pasteis_sobremesas_frios.sql
-- Reorganiza categorias (Opção B), adiciona catálogo real inicial
-- (Bebidas, Pastéis, Sobremesas e Frios de Chapa e Sanduíches),
-- padroniza unidade padrão para 'unidade' e remove itens fictícios do seed.
-- Pode ser executado com segurança mais de uma vez (idempotente).
-- =============================================================================

BEGIN;

-- 1. Garantir que a unidade 'unidade' exista
INSERT INTO public.unidades_medida (codigo, nome, sigla, ordem, ativo)
VALUES ('unidade', 'Unidade', 'un', 5, true)
ON CONFLICT (codigo) DO UPDATE SET ativo = true;

-- 2. Criar novas categorias (Bebidas, Pastéis, Sobremesas) e ajustar ordem/descrição
INSERT INTO public.categorias (nome, descricao, ordem, ativo) VALUES
  ('Estivas', 'Arroz, feijão, óleos, farinhas, enlatados e secos.', 1, true),
  ('Salão', 'Descartáveis, guardanapos, copos e materiais de atendimento.', 2, true),
  ('Bebidas', 'Águas, refrigerantes e cervejas.', 3, true),
  ('Pastéis', 'Pastéis para reposição.', 4, true),
  ('Sobremesas', 'Sobremesas para reposição.', 5, true),
  ('Depósito', 'Produtos de limpeza e reposição geral do depósito.', 6, true),
  ('Chapa e Sanduíches', 'Frios, pães e massa de pizza.', 7, true),
  ('Feira', 'Hortifruti frescos (verduras, legumes, temperos e frutas).', 8, true),
  ('Carnes', 'Carnes bovinas, aves e proteínas.', 9, true),
  ('Cozinha', 'Materiais e produtos de preparo geral na cozinha.', 10, true)
ON CONFLICT ((public.normalizar_texto(nome))) DO UPDATE SET
  descricao = EXCLUDED.descricao,
  ordem = EXCLUDED.ordem,
  ativo = true;

-- 3. Vincular Bebidas, Pastéis e Sobremesas à área "Estivas • Salão • Depósito"
INSERT INTO public.responsavel_categorias (responsavel_id, categoria_id)
SELECT r.id, c.id
FROM public.responsaveis r
JOIN public.categorias c ON (
  (public.normalizar_texto(r.nome) = public.normalizar_texto('Estivas • Salão • Depósito')
    AND c.nome IN ('Estivas', 'Salão', 'Bebidas', 'Pastéis', 'Sobremesas', 'Depósito'))
  OR (public.normalizar_texto(r.nome) = public.normalizar_texto('Chapa e Sanduíches')
    AND c.nome = 'Chapa e Sanduíches')
  OR (public.normalizar_texto(r.nome) = public.normalizar_texto('Feira • Carnes • Cozinha')
    AND c.nome IN ('Feira', 'Carnes', 'Cozinha'))
)
ON CONFLICT DO NOTHING;

-- 4. Remover os itens fictícios iniciais do seed que não têm histórico.
--    Os que já apareceram em solicitações antigas (ex.: teste com Molho de tomate)
--    são apenas desativados (ativo = false) para não violar a constraint
--    chk_item_temporario_consistente e preservar o histórico intacto.
WITH ficticios AS (
  SELECT id
  FROM public.produtos
  WHERE (nome_normalizado, apresentacao_normalizada) IN (
    (public.normalizar_texto('Tomate'), ''),
    (public.normalizar_texto('Cebola'), ''),
    (public.normalizar_texto('Batata inglesa'), ''),
    (public.normalizar_texto('Alface americana'), ''),
    (public.normalizar_texto('Cheiro-verde'), ''),
    (public.normalizar_texto('Carne bovina'), public.normalizar_texto('Acém')),
    (public.normalizar_texto('Peito de frango'), ''),
    (public.normalizar_texto('Pão de hambúrguer'), public.normalizar_texto('Brioche')),
    (public.normalizar_texto('Queijo mussarela'), public.normalizar_texto('Fatiado 1kg')),
    (public.normalizar_texto('Queijo cheddar'), public.normalizar_texto('Fatiado 1kg')),
    (public.normalizar_texto('Presunto'), public.normalizar_texto('Fatiado 1kg')),
    (public.normalizar_texto('Carne de hambúrguer'), public.normalizar_texto('Blend 150g')),
    (public.normalizar_texto('Bacon fatiado'), public.normalizar_texto('Pacote 1kg')),
    (public.normalizar_texto('Maionese'), public.normalizar_texto('Balde 3kg')),
    (public.normalizar_texto('Arroz branco'), public.normalizar_texto('Pacote 5kg')),
    (public.normalizar_texto('Feijão carioca'), public.normalizar_texto('Pacote 1kg')),
    (public.normalizar_texto('Óleo de soja'), public.normalizar_texto('Garrafa 900ml')),
    (public.normalizar_texto('Molho de tomate'), public.normalizar_texto('Lata 340g')),
    (public.normalizar_texto('Molho de tomate'), public.normalizar_texto('Sachê 2kg')),
    (public.normalizar_texto('Sal refinado'), public.normalizar_texto('Pacote 1kg')),
    (public.normalizar_texto('Papel toalha'), public.normalizar_texto('Fardo c/ 12')),
    (public.normalizar_texto('Guardanapo de papel'), public.normalizar_texto('Caixa c/ 30 pct')),
    (public.normalizar_texto('Copo descartável 300ml'), public.normalizar_texto('Pacote c/ 100')),
    (public.normalizar_texto('Detergente neutro'), public.normalizar_texto('Frasco 500ml')),
    (public.normalizar_texto('Saco de lixo 100L'), public.normalizar_texto('Pacote c/ 25'))
  )
)
DELETE FROM public.produtos p
USING ficticios f
WHERE p.id = f.id
  AND NOT EXISTS (
    SELECT 1
    FROM public.solicitacao_itens si
    WHERE si.produto_id = p.id
  );

UPDATE public.produtos
SET ativo = false
WHERE (nome_normalizado, apresentacao_normalizada) IN (
  (public.normalizar_texto('Tomate'), ''),
  (public.normalizar_texto('Cebola'), ''),
  (public.normalizar_texto('Batata inglesa'), ''),
  (public.normalizar_texto('Alface americana'), ''),
  (public.normalizar_texto('Cheiro-verde'), ''),
  (public.normalizar_texto('Carne bovina'), public.normalizar_texto('Acém')),
  (public.normalizar_texto('Peito de frango'), ''),
  (public.normalizar_texto('Pão de hambúrguer'), public.normalizar_texto('Brioche')),
  (public.normalizar_texto('Queijo mussarela'), public.normalizar_texto('Fatiado 1kg')),
  (public.normalizar_texto('Queijo cheddar'), public.normalizar_texto('Fatiado 1kg')),
  (public.normalizar_texto('Presunto'), public.normalizar_texto('Fatiado 1kg')),
  (public.normalizar_texto('Carne de hambúrguer'), public.normalizar_texto('Blend 150g')),
  (public.normalizar_texto('Bacon fatiado'), public.normalizar_texto('Pacote 1kg')),
  (public.normalizar_texto('Maionese'), public.normalizar_texto('Balde 3kg')),
  (public.normalizar_texto('Arroz branco'), public.normalizar_texto('Pacote 5kg')),
  (public.normalizar_texto('Feijão carioca'), public.normalizar_texto('Pacote 1kg')),
  (public.normalizar_texto('Óleo de soja'), public.normalizar_texto('Garrafa 900ml')),
  (public.normalizar_texto('Molho de tomate'), public.normalizar_texto('Lata 340g')),
  (public.normalizar_texto('Molho de tomate'), public.normalizar_texto('Sachê 2kg')),
  (public.normalizar_texto('Sal refinado'), public.normalizar_texto('Pacote 1kg')),
  (public.normalizar_texto('Papel toalha'), public.normalizar_texto('Fardo c/ 12')),
  (public.normalizar_texto('Guardanapo de papel'), public.normalizar_texto('Caixa c/ 30 pct')),
  (public.normalizar_texto('Copo descartável 300ml'), public.normalizar_texto('Pacote c/ 100')),
  (public.normalizar_texto('Detergente neutro'), public.normalizar_texto('Frasco 500ml')),
  (public.normalizar_texto('Saco de lixo 100L'), public.normalizar_texto('Pacote c/ 25'))
);

-- 5. Inserir/atualizar catálogo real inicial (50 itens)
WITH prod_real (nome, categoria, subgrupo, ordem) AS (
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
INSERT INTO public.produtos (
  nome,
  apresentacao,
  categoria_id,
  unidade_padrao_id,
  descricao,
  subgrupo,
  ordem,
  ativo
)
SELECT
  pr.nome,
  NULL,
  c.id,
  u.id,
  NULL,
  pr.subgrupo,
  pr.ordem,
  true
FROM prod_real pr
JOIN public.categorias c ON c.nome = pr.categoria
JOIN public.unidades_medida u ON u.codigo = 'unidade'
ON CONFLICT (nome_normalizado, apresentacao_normalizada) DO UPDATE SET
  nome = EXCLUDED.nome,
  categoria_id = EXCLUDED.categoria_id,
  unidade_padrao_id = EXCLUDED.unidade_padrao_id,
  descricao = NULL,
  subgrupo = EXCLUDED.subgrupo,
  ordem = EXCLUDED.ordem,
  ativo = true;

COMMIT;
