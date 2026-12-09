-- ============================================================================
-- KF Imóveis — Índices de performance (NÃO executado automaticamente)
-- ============================================================================
-- Execute manualmente no SQL Editor do Supabase APÓS aprovação.
-- Todos os comandos são idempotentes (IF NOT EXISTS) e não alteram dados,
-- permissões ou políticas RLS.
--
-- Justificativa de cada índice está no comentário acima do comando.
-- ============================================================================

BEGIN;

-- 1) Listagem pública: filtro por status + ordenação por created_at.
--    Usado por /imoveis, home, feeds (Google Ads/ZAP) e sitemap.
--    O índice composto permite ao Postgres filtrar e já entregar ordenado,
--    evitando sort em memória/temp files a cada carregamento.
CREATE INDEX IF NOT EXISTS idx_properties_status_created_at
    ON public.properties (status, created_at DESC);

-- 2) Filtro por bairro (catálogo, páginas de bairro, busca global).
--    Complementa o índice acima para consultas com `neighborhood = ...`
--    combinadas com status.
CREATE INDEX IF NOT EXISTS idx_properties_status_neighborhood
    ON public.properties (status, neighborhood);

-- 3) Relacionamento imóvel -> corretor (embed `profiles!corretor_id`)
--    e política RLS de leads que consulta `properties.corretor_id`.
CREATE INDEX IF NOT EXISTS idx_properties_corretor_id
    ON public.properties (corretor_id);

-- 4) Página /lancamentos: filtra is_launch = true e status.
--    Índice parcial é pequeno e não penaliza inserts de imóveis comuns.
CREATE INDEX IF NOT EXISTS idx_properties_launch_status
    ON public.properties (status, created_at DESC)
    WHERE is_launch = true;

-- 5) Painel do cliente/corretor e política RLS de leads.
CREATE INDEX IF NOT EXISTS idx_leads_property_id
    ON public.leads (property_id);

CREATE INDEX IF NOT EXISTS idx_leads_cliente_id
    ON public.leads (cliente_id);

-- 6) Painel administrativo: leads recentes ordenados por data.
CREATE INDEX IF NOT EXISTS idx_leads_created_at
    ON public.leads (created_at DESC);

COMMIT;

-- ============================================================================
-- OBSERVAÇÃO — índice duplicado já existente
-- ============================================================================
-- O schema cria `reference_id text UNIQUE` (que já gera um índice único) e
-- também `CREATE INDEX idx_properties_reference` (não único) sobre a mesma
-- coluna. O segundo é redundante. Recomenda-se revisar e, se confirmado,
-- remover apenas o índice não único em janela de manutenção:
--
-- DROP INDEX IF EXISTS public.idx_properties_reference;
--
-- (Não incluído acima para não executar alteração destrutiva sem aprovação.)
