import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { supabaseServer } from './supabase-server';
import { AVAILABLE_PROPERTY_STATUSES } from './property-status';

export interface NeighborhoodRow {
    neighborhood: string;
    city: string | null;
}

/**
 * Lista de bairros disponíveis com cache de 5 minutos.
 *
 * A consulta original (`select('neighborhood')` de todos os imóveis) era
 * executada em toda home, em cada instância do GlobalSearch e na página de
 * bairros. Com cache, o banco é consultado uma vez por janela de cache.
 */
const loadNeighborhoods = unstable_cache(
    async (): Promise<NeighborhoodRow[]> => {
        const { data, error } = await supabaseServer
            .from('properties')
            .select('neighborhood, city')
            .in('status', AVAILABLE_PROPERTY_STATUSES)
            .not('neighborhood', 'is', null);

        if (error) {
            console.error('[public-data] erro ao carregar bairros:', error.message);
            return [];
        }

        const map = new Map<string, NeighborhoodRow>();
        for (const row of data || []) {
            const neighborhood = String((row as any).neighborhood || '').trim();
            if (!neighborhood) continue;
            const key = `${(row as any).city || ''}|${neighborhood}`.toLowerCase();
            if (!map.has(key)) {
                map.set(key, {
                    neighborhood,
                    city: (row as any).city || null,
                });
            }
        }

        return Array.from(map.values()).sort((a, b) =>
            a.neighborhood.localeCompare(b.neighborhood, 'pt-BR')
        );
    },
    ['public-neighborhoods-v2'],
    { revalidate: 900, tags: ['properties'] }
);

export const getPublicNeighborhoods = cache(async (): Promise<NeighborhoodRow[]> => {
    return loadNeighborhoods();
});

/**
 * Imóveis relacionados para a página de detalhe.
 *
 * Retorna apenas as colunas usadas no card (evita trazer `owner_*`,
 * observações internas e arrays completos de imagens sem necessidade).
 * `cache` do React deduplica a chamada dentro da mesma renderização.
 */
export const getRelatedProperties = cache(async (property: {
    id: string;
    neighborhood?: string | null;
    city?: string | null;
}) => {
    const buildBase = () =>
        supabaseServer
            .from('properties')
            .select('id, slug, title, price, neighborhood, city, images')
            .in('status', AVAILABLE_PROPERTY_STATUSES)
            .neq('id', property.id)
            .order('created_at', { ascending: false })
            .limit(4);

    if (property.neighborhood) {
        const { data } = await buildBase().eq('neighborhood', property.neighborhood);
        if (data && data.length > 0) return data;
    }

    if (property.city) {
        const { data } = await buildBase().eq('city', property.city);
        return data || [];
    }

    return [];
});
