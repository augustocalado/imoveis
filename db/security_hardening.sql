-- ============================================================================
-- Security hardening - leitura anônima restrita
-- ============================================================================
-- A chave `anon` do Supabase é pública: ela vai no JavaScript do site. Por isso
-- qualquer pessoa pode chamar a API REST do Supabase diretamente, sem passar
-- pelo site. O RLS controla QUAIS LINHAS podem ser lidas; estes GRANTs controlam
-- QUAIS COLUNAS o papel `anon` pode ler.
--
-- Este script NÃO altera políticas de RLS nem permissões de `authenticated`.
-- Ele apenas remove do `anon` o que ele não precisa:
--
--   * properties : somente colunas públicas (sem owner_*, chaves, observações)
--   * profiles   : somente dados públicos do corretor (sem e-mail/role)
--   * leads, notifications, visits, documents, chat_leads, chat_history,
--     login_attempts : sem leitura anônima (o site continua podendo INSERIR
--     leads/notificações, que é o necessário para os formulários públicos)
--
-- Rodar no SQL Editor do Supabase, de preferência DEPOIS que o deploy do site
-- com as consultas de colunas explícitas estiver no ar.
--
-- Reversível: para desfazer, basta conceder novamente
--   GRANT SELECT ON public.<tabela> TO anon;
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1) properties
-- ----------------------------------------------------------------------------
revoke select on table public.properties from anon;
revoke insert, update, delete on table public.properties from anon;

grant select (
    id,
    title,
    description,
    price,
    type,
    images,
    address,
    city,
    rooms,
    bathrooms,
    status,
    corretor_id,
    created_at,
    slug,
    reference_id,
    is_featured,
    address_number,
    neighborhood,
    video_url,
    features,
    area,
    suites,
    parking_spaces,
    area_total,
    cep,
    complement,
    state,
    condo_name,
    block,
    unit,
    year_built,
    region,
    floor,
    subtype,
    down_payment,
    condo_fee,
    iptu,
    is_launch,
    category,
    cover_image,
    description_preview
) on public.properties to anon;

-- Usuários logados (admin/corretor) continuam com acesso completo.
grant select, insert, update, delete on table public.properties to authenticated;
grant all on table public.properties to service_role;

-- ----------------------------------------------------------------------------
-- 2) profiles
-- ----------------------------------------------------------------------------
revoke select on table public.profiles from anon;
revoke insert, update, delete on table public.profiles from anon;

-- O site público só precisa exibir nome, foto e CRECI do corretor.
grant select (id, full_name, avatar_url, creci, bio)
    on public.profiles to anon;

grant select, insert, update, delete on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

-- ----------------------------------------------------------------------------
-- 3) Conversas e leads do WhatsApp
--    Contêm telefone e conteúdo de conversa. Somente o bot (service role)
--    e usuários logados podem ler.
-- ----------------------------------------------------------------------------
revoke all on table public.chat_history from anon;
revoke all on table public.chat_leads from anon;

grant all on table public.chat_history to service_role;
grant all on table public.chat_leads to service_role;

-- ----------------------------------------------------------------------------
-- 4) Leads e notificações
--    O formulário público INSERE, mas não pode LER nem ALTERAR.
-- ----------------------------------------------------------------------------
revoke select, update, delete on table public.leads from anon;
grant insert on table public.leads to anon;
grant all on table public.leads to service_role;

revoke select, update, delete on table public.notifications from anon;
grant insert on table public.notifications to anon;
grant all on table public.notifications to service_role;

-- ----------------------------------------------------------------------------
-- 5) Visitas, documentos e tentativas de login
--    Nada disso é lido pelo site público.
-- ----------------------------------------------------------------------------
revoke all on table public.visits from anon;
revoke all on table public.documents from anon;
revoke all on table public.login_attempts from anon;

grant all on table public.visits to service_role;
grant all on table public.documents to service_role;
grant all on table public.login_attempts to service_role;

commit;

-- Recarrega o cache de schema do PostgREST para as novas permissões valerem
-- imediatamente na API REST.
notify pgrst, 'reload schema';

-- ============================================================================
-- Verificação (deve retornar arrays vazios / erro de permissão)
-- ============================================================================
-- select owner_name, owner_contact, keys_location from properties limit 1;
-- select email, role from profiles limit 1;
-- select * from chat_history limit 1;
-- select * from leads limit 1;
-- select * from notifications limit 1;
