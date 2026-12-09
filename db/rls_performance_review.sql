-- ============================================================================
-- KF Imóveis — Revisão de RLS para performance (NÃO executado automaticamente)
-- ============================================================================
-- IMPORTANTE:
--   * Nenhuma permissão é ampliada ou reduzida por este script.
--   * RLS permanece habilitado em todas as tabelas.
--   * As políticas abaixo são equivalentes às atuais, apenas com `auth.uid()`
--     envolvido em `(SELECT ...)` para permitir "initplan caching" no Postgres:
--     o valor é calculado uma vez por consulta, em vez de uma vez por linha.
--
-- Aplique apenas com aprovação e após backup lógico.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- properties — escrita (hoje reavalia auth.uid() e a subconsulta de role
-- por linha em INSERT/UPDATE). SELECT público continua USING (true).
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Corretores can insert own properties" ON public.properties;
CREATE POLICY "Corretores can insert own properties" ON public.properties
FOR INSERT WITH CHECK (
    (SELECT auth.uid()) = corretor_id
    AND (SELECT role FROM public.profiles WHERE id = (SELECT auth.uid())) IN ('corretor', 'admin')
);

DROP POLICY IF EXISTS "Corretores can update/delete own properties" ON public.properties;
CREATE POLICY "Corretores can update/delete own properties" ON public.properties
FOR ALL USING (
    (SELECT auth.uid()) = corretor_id
    OR (SELECT role FROM public.profiles WHERE id = (SELECT auth.uid())) = 'admin'
);

-- ---------------------------------------------------------------------------
-- leads — leitura. A subconsulta em properties é necessária para a regra de
-- negócio; envolver auth.uid() evita reavaliação por linha.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Leads viewable by owning corretor or client" ON public.leads;
CREATE POLICY "Leads viewable by owning corretor or client" ON public.leads
FOR SELECT USING (
    (SELECT auth.uid()) = cliente_id
    OR (SELECT auth.uid()) IN (
        SELECT corretor_id FROM public.properties WHERE id = property_id
    )
    OR (SELECT role FROM public.profiles WHERE id = (SELECT auth.uid())) = 'admin'
);

DROP POLICY IF EXISTS "Clients can insert leads" ON public.leads;
CREATE POLICY "Clients can insert leads" ON public.leads
FOR INSERT WITH CHECK (
    (SELECT auth.uid()) = cliente_id
);

-- ---------------------------------------------------------------------------
-- profiles — mantém exatamente o comportamento atual.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
FOR UPDATE USING (
    (SELECT auth.uid()) = id
);

COMMIT;

-- ============================================================================
-- Notas de diagnóstico
-- ============================================================================
-- 1. `properties` e `profiles` usam SELECT USING (true): não há custo de RLS
--    por linha nessas leituras públicas. O custo observado vem de:
--      - volume de consultas repetidas (settings/bairros);
--      - joins desnecessários com profiles na listagem;
--      - ausência de índices para status/created_at/neighborhood.
-- 2. As políticas de escrita e de leads foram ajustadas apenas na forma,
--    preservando a mesma regra de autorização.
-- 3. Não desabilite RLS. Não torne tabelas públicas além do que já são.
