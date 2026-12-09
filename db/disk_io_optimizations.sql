-- ============================================================================
-- KF Imóveis — Redução de Disk IO no Supabase
-- ============================================================================
-- Execute no SQL Editor do Supabase (https://supabase.com/dashboard).
-- É idempotente: pode rodar mais de uma vez sem erro.
--
-- O que este script faz:
--   1. Normaliza o campo `status` (hoje há 6 variações de "disponível").
--   2. Cria índices para catálogo, home, bairros, feeds, admin e CRM.
--   3. Cria colunas geradas para as listagens não precisarem ler o array
--      inteiro de imagens e a descrição completa (opcional, bloco 2).
--
-- NÃO apaga dados. Rode o bloco 1 primeiro e confira o resultado.
-- ============================================================================


-- ============================================================================
-- BLOCO 1 — Status + índices (seguro, aplica na hora)
-- ============================================================================
BEGIN;

-- 1) Normaliza as variações de "disponível" para um único valor.
--    Sem isso, todo filtro público usa IN com 6 valores e o índice fica
--    menos eficiente.
UPDATE public.properties
SET status = 'disponivel'
WHERE status IN (
    'disponível', 'Disponivel', 'Disponível', 'DISPONIVEL', 'DISPONÍVEL'
);

-- 2) Índices das consultas mais repetidas.
--    Listagem pública: status + ordenação por data.
CREATE INDEX IF NOT EXISTS idx_properties_status_created_at
    ON public.properties (status, created_at DESC);

-- Filtro por bairro (catálogo, página de bairro, busca global).
CREATE INDEX IF NOT EXISTS idx_properties_status_neighborhood
    ON public.properties (status, neighborhood);

-- Filtro por preço (catálogo).
CREATE INDEX IF NOT EXISTS idx_properties_status_price
    ON public.properties (status, price);

-- Join com o corretor e política RLS de leads.
CREATE INDEX IF NOT EXISTS idx_properties_corretor_id
    ON public.properties (corretor_id);

-- CRM / painel do cliente.
CREATE INDEX IF NOT EXISTS idx_leads_property_id ON public.leads (property_id);
CREATE INDEX IF NOT EXISTS idx_leads_cliente_id ON public.leads (cliente_id);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads (created_at DESC);

-- Sino de notificações e visitas.
CREATE INDEX IF NOT EXISTS idx_notifications_created_at
    ON public.notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_visit_date
    ON public.visits (visit_date);

-- Histórico do WhatsApp (cresce com o tempo).
CREATE INDEX IF NOT EXISTS idx_chat_history_created_at
    ON public.chat_history (created_at);

-- 3) Busca por características (arrays) e por título (texto).
CREATE INDEX IF NOT EXISTS idx_properties_features_gin
    ON public.properties USING gin (features);

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_properties_title_trgm
    ON public.properties USING gin (title gin_trgm_ops);

-- Filtros de "vista mar", "mobiliado" etc. usam ILIKE em `description`.
-- Em 540 imóveis o índice é pequeno e evita varredura completa.
CREATE INDEX IF NOT EXISTS idx_properties_description_trgm
    ON public.properties USING gin (description gin_trgm_ops);

-- 4) Estatísticas para o planejador usar os índices imediatamente.
ANALYZE public.properties;
ANALYZE public.leads;
ANALYZE public.notifications;
ANALYZE public.chat_history;

COMMIT;


-- ============================================================================
-- BLOCO 2 — Colunas geradas para aliviar as listagens (opcional)
-- ============================================================================
-- `images` tem ~23 URLs por imóvel (~2,3 KB por linha). `description` também
-- é grande. As listagens (home, catálogo, admin) não precisam do array
-- completo; com estas colunas elas leem apenas a capa e um resumo.
--
-- Só rode este bloco quando o código novo que usa `cover_image` e
-- `description_preview` for publicado. Se algo falhar aqui, o Bloco 1 já
-- foi aplicado e continua valendo.
-- ============================================================================
BEGIN;

ALTER TABLE public.properties
    ADD COLUMN IF NOT EXISTS cover_image text
    GENERATED ALWAYS AS (images[1]) STORED;

ALTER TABLE public.properties
    ADD COLUMN IF NOT EXISTS description_preview text
    GENERATED ALWAYS AS (left(description, 180)) STORED;

COMMIT;


-- ============================================================================
-- DIAGNÓSTICO (opcional) — descubra o que mais consome Disk IO
-- ============================================================================
-- Rode separadamente e compare com o tempo. As consultas que mais leem
-- páginas do disco aparecem primeiro em `shared_blks_read`.
--
-- SELECT
--     calls,
--     rows,
--     round(mean_exec_time::numeric, 1) AS media_ms,
--     shared_blks_read,
--     shared_blks_hit,
--     left(query, 120) AS query
-- FROM pg_stat_statements
-- WHERE query ILIKE '%properties%'
--    OR query ILIKE '%storage%'
-- ORDER BY shared_blks_read DESC
-- LIMIT 20;
--
-- -- Cache hit rate (quanto mais baixo, mais o banco vai ao disco)
-- SELECT
--     sum(heap_blks_read) AS lidos,
--     sum(heap_blks_hit)  AS em_cache,
--     round(100.0 * sum(heap_blks_hit) / nullif(sum(heap_blks_hit) + sum(heap_blks_read), 0), 2) AS hit_rate
-- FROM pg_statio_user_tables;
--
-- -- Tabelas maiores e com mais linhas mortas (autovacuum)
-- SELECT relname,
--        n_live_tup,
--        n_dead_tup,
--        pg_size_pretty(pg_total_relation_size(relid)) AS tamanho
-- FROM pg_stat_user_tables
-- ORDER BY pg_total_relation_size(relid) DESC
-- LIMIT 15;


-- ============================================================================
-- LIMPEZA / RETENÇÃO (opcional — avalie antes de rodar)
-- ============================================================================
-- Histórico de WhatsApp e tentativas de login crescem para sempre. Mantenha
-- apenas os últimos 90 dias:
--
-- DELETE FROM public.chat_history WHERE created_at < now() - interval '90 days';
-- DELETE FROM public.login_attempts WHERE created_at < now() - interval '90 days';
-- DELETE FROM public.notifications WHERE created_at < now() - interval '90 days';
