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
