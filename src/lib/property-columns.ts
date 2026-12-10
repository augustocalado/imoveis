/**
 * Colunas mínimas para renderizar um card de imóvel (home, catálogo, admin,
 * feed do Google Ads).
 *
 * `images` (text[]) guarda ~23 URLs por imóvel e `description` é um texto
 * longo. Juntas, elas respondem por mais da metade dos bytes lidos a cada
 * listagem. As colunas `cover_image` e `description_preview` são geradas no
 * banco por `db/disk_io_optimizations.sql` e trazem apenas o necessário.
 *
 * Se o SQL ainda não foi aplicado, o código detecta o erro de coluna
 * inexistente e refaz a consulta com `*` (compatível com o banco atual).
 */
export const PROPERTY_CARD_COLUMNS = [
    'id',
    'slug',
    'title',
    'description_preview',
    'cover_image',
    'price',
    'type',
    'category',
    'subtype',
    'neighborhood',
    'city',
    'rooms',
    'suites',
    'bathrooms',
    'parking_spaces',
    'area',
    'features',
    'video_url',
    'reference_id',
    'status',
    'created_at',
].join(',');

/**
 * Colunas públicas de um imóvel (sem dados do proprietário).
 *
 * O site usa a chave `anon`, que é pública. Por isso as consultas anônimas
 * NUNCA devem usar `select('*')`: o banco concede leitura apenas destas
 * colunas para o papel `anon` (ver `db/security_hardening.sql`).
 *
 * Fora da lista: owner_name, owner_address, owner_contact, owner_document,
 * observations, keys_location, capturer, marketing_source, last_edited_by,
 * last_edited_at e os campos internos de negociação.
 */
export const PROPERTY_PUBLIC_COLUMNS = [
    'id',
    'title',
    'description',
    'price',
    'type',
    'images',
    'address',
    'city',
    'rooms',
    'bathrooms',
    'status',
    'corretor_id',
    'created_at',
    'slug',
    'reference_id',
    'is_featured',
    'address_number',
    'neighborhood',
    'video_url',
    'features',
    'area',
    'suites',
    'parking_spaces',
    'area_total',
    'cep',
    'complement',
    'state',
    'condo_name',
    'block',
    'unit',
    'year_built',
    'region',
    'floor',
    'subtype',
    'down_payment',
    'condo_fee',
    'iptu',
    'is_launch',
    'category',
    'cover_image',
    'description_preview',
].join(',');

/**
 * Mesma lista acima, mas sem as colunas geradas (`cover_image` e
 * `description_preview`). Usada como fallback enquanto o SQL do Bloco 2 não
 * foi aplicado — e, principalmente, para nunca precisar de `select('*')`.
 */
export const PROPERTY_PUBLIC_COLUMNS_LEGACY = PROPERTY_PUBLIC_COLUMNS
    .split(',')
    .filter((column) => column !== 'cover_image' && column !== 'description_preview')
    .join(',');

/**
 * Perfil público (corretor exibido na página do imóvel).
 * Não inclui e-mail, telefone, role nem is_approved.
 */
export const PROFILE_PUBLIC_COLUMNS = 'id, full_name, avatar_url, creci, bio';

export function isMissingColumnError(error: any): boolean {
    if (!error) return false;
    return (
        error.code === '42703' ||
        /column .* does not exist/i.test(String(error.message || ''))
    );
}

/**
 * Mantém o mesmo formato que os componentes esperam: `images` (array) e
 * `description` (texto). Funciona tanto com as colunas novas quanto com `*`.
 */
export function normalizeCardProperty<T extends Record<string, any>>(property: T): T {
    if (!property) return property;

    const images = Array.isArray((property as any).images) && (property as any).images.length > 0
        ? (property as any).images
        : (property as any).cover_image
            ? [(property as any).cover_image]
            : [];

    return {
        ...property,
        images,
        description: (property as any).description ?? (property as any).description_preview ?? null,
    } as T;
}
