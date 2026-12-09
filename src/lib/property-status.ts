/**
 * Status considerados "disponíveis" para o site público.
 *
 * O banco possui variações de acentuação/caixa no campo `status`.
 * Centralizar a lista evita divergências entre páginas e reduz a chance
 * de consultas duplicadas com filtros diferentes.
 */
export const AVAILABLE_PROPERTY_STATUSES = [
    'disponivel',
    'disponível',
    'Disponivel',
    'Disponível',
    'DISPONIVEL',
    'DISPONÍVEL',
] as const;
