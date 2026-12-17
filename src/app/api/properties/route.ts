import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { supabaseServer } from '@/lib/supabase-server';
import { AVAILABLE_PROPERTY_STATUSES } from '@/lib/property-status';
import { PROPERTY_CARD_COLUMNS, PROPERTY_PUBLIC_COLUMNS_LEGACY, isMissingColumnError } from '@/lib/property-columns';

/**
 * Catálogo servido por uma rota cacheada.
 *
 * Antes o navegador consultava o Supabase direto a cada visita e a cada filtro
 * (37 imóveis ≈ 181 KB por consulta). Agora a resposta fica no CDN da Vercel
 * por 10 minutos; visitas repetidas ao mesmo filtro não leem o banco.
 *
 * `stale-while-revalidate` mantém a resposta antiga no ar enquanto o CDN
 * regenera em segundo plano, então o usuário nunca espera o Supabase.
 */
const CDN_CACHE = 'public, max-age=60, s-maxage=600, stale-while-revalidate=86400';

function parseNumber(value: string | null): number | null {
    if (!value) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function buildQuery(sp: URLSearchParams, columns: string) {
    const neighborhood = sp.get('neighborhood');
    const maxPrice = sp.get('maxPrice');
    const ref = sp.get('ref');
    const cat = sp.get('cat');
    const rooms = sp.get('rooms');
    const parking = sp.get('parking');
    const elevator = sp.get('elevator');
    const furnished = sp.get('furnished');
    const seaView = sp.get('sea_view');
    const filter = sp.get('type');

    let query = supabaseServer
        .from('properties')
        .select(columns)
        .in('status', AVAILABLE_PROPERTY_STATUSES);

    if (filter && filter !== 'todos') {
        query = query.eq('type', filter);
    }

    if (ref) {
        const cleanRef = ref.trim().toUpperCase();
        const searchTerms = [
            `reference_id.ilike.%${cleanRef}%`,
            `title.ilike.%${cleanRef}%`,
        ];
        if (/^\d+$/.test(cleanRef)) {
            searchTerms.push(`reference_id.ilike.%KF%${cleanRef}%`);
        }
        query = query.or(searchTerms.join(','));
    } else {
        if (neighborhood) {
            const list = neighborhood
                .split(/[,;]+/)
                .map((item) => item.replace(/[(),]/g, ' ').replace(/\s+/g, ' ').trim())
                .filter(Boolean);
            if (list.length > 0) {
                const orFilter = list.map((item) => `neighborhood.ilike.%${item}%`).join(',');
                query = query.or(orFilter);
            }
        }

        const price = parseNumber(maxPrice);
        if (price !== null) {
            query = query.lte('price', price);
        }

        if (cat) {
            const catList = cat.split(',');
            if (catList.length === 1) {
                query = query.eq('category', catList[0]);
            } else {
                query = query.in('category', catList);
            }
        }

        if (rooms) {
            const roomList = rooms.split(',').map(r => parseInt(r, 10));
            const has4Plus = roomList.includes(4);
            const exactRooms = roomList.filter(r => r < 4);

            if (has4Plus && exactRooms.length > 0) {
                const conditions = [
                    ...exactRooms.map(r => `rooms.eq.${r}`),
                    'rooms.gte.4',
                ].join(',');
                query = query.or(conditions);
            } else if (has4Plus) {
                query = query.gte('rooms', 4);
            } else if (exactRooms.length === 1) {
                query = query.eq('rooms', exactRooms[0]);
            } else if (exactRooms.length > 1) {
                query = query.in('rooms', exactRooms);
            }
        }

        if (parking) {
            const pList = parking.split(',').map(p => parseInt(p, 10));
            const has5Plus = pList.includes(5);
            const exactP = pList.filter(p => p < 5);

            if (has5Plus && exactP.length > 0) {
                const conditions = [
                    ...exactP.map(p => `parking_spaces.eq.${p}`),
                    'parking_spaces.gte.5',
                ].join(',');
                query = query.or(conditions);
            } else if (has5Plus) {
                query = query.gte('parking_spaces', 5);
            } else if (exactP.length === 1) {
                query = query.eq('parking_spaces', exactP[0]);
            } else if (exactP.length > 1) {
                query = query.in('parking_spaces', exactP);
            }
        }

        if (elevator === 'true' || elevator === 'sim') {
            query = query.or('features.cs.{"Elevador"},features.cs.{"Elevador Social"},features.cs.{"Elevador de Serviço"}');
        } else if (elevator === 'false' || elevator === 'nao') {
            query = query.not('features', 'cs', '{"Elevador"}')
                .not('features', 'cs', '{"Elevador Social"}')
                .not('features', 'cs', '{"Elevador de Serviço"}');
        }

        if (furnished === 'sim') {
            query = query.or('features.cs.{"Mobiliado"},features.cs.{"Semi-Mobiliado"},features.cs.{"Móveis Planejados"},title.ilike.%mobiliado%,description.ilike.%mobiliado%');
        } else if (furnished === 'nao') {
            query = query.not('features', 'cs', '{"Mobiliado"}');
        }

        if (seaView) {
            const list = seaView.split(',');
            const conditions: string[] = [];
            if (list.includes('beira_mar')) {
                conditions.push('features.cs.{"Frente mar"}', 'title.ilike.%beira mar%', 'title.ilike.%frente mar%', 'description.ilike.%beira mar%', 'description.ilike.%frente mar%');
            }
            if (list.includes('lateral_mar')) {
                conditions.push('title.ilike.%lateral mar%', 'title.ilike.%lateral ao mar%', 'description.ilike.%lateral mar%', 'description.ilike.%lateral ao mar%');
            }
            if (list.includes('vista_mar')) {
                conditions.push('features.cs.{"Vista para o mar"}', 'features.cs.{"Vista total para o mar"}', 'title.ilike.%vista mar%', 'title.ilike.%vista para o mar%', 'description.ilike.%vista para o mar%');
            }
            if (conditions.length > 0) {
                query = query.or(conditions.join(','));
            }
        }
    }

    return query.order('created_at', { ascending: false });
}

/**
 * Cache de dados do Next, além do cache de CDN.
 *
 * Garante que, mesmo quando o CDN não tiver a resposta (primeira visita de
 * uma região, por exemplo), a consulta ao Supabase seja reaproveitada por
 * 10 minutos em vez de rodar de novo.
 */
const getCatalogPage = unstable_cache(
    async (queryString: string) => {
        const sp = new URLSearchParams(queryString);
        const from = Math.max(0, parseInt(sp.get('from') || '0', 10) || 0);
        const to = Math.max(from, parseInt(sp.get('to') || String(from + 36), 10) || from + 36);

        let result = await buildQuery(sp, PROPERTY_CARD_COLUMNS).range(from, to);

        if (isMissingColumnError(result.error)) {
            // Banco ainda sem `cover_image`/`description_preview`.
            result = await buildQuery(sp, PROPERTY_PUBLIC_COLUMNS_LEGACY).range(from, to);
        }

        return {
            data: result.data || [],
            error: result.error?.message || null,
        };
    },
    ['catalog-page-v1'],
    { revalidate: 600, tags: ['properties'] }
);

export async function GET(request: NextRequest) {
    const payload = await getCatalogPage(request.nextUrl.searchParams.toString());

    if (payload.error) {
        return NextResponse.json(
            { data: [], error: payload.error },
            { status: 500, headers: { 'Cache-Control': 'no-store' } }
        );
    }

    return NextResponse.json(
        { data: payload.data },
        { headers: { 'Cache-Control': CDN_CACHE } }
    );
}
