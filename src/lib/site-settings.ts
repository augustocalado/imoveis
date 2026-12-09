import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { supabaseServer } from './supabase-server';

export type SiteSettingsMap = Record<string, any>;

/**
 * Carrega TODAS as configurações do site em uma única consulta e mantém o
 * resultado em cache (5 minutos) entre requisições.
 *
 * Antes, cada página/componente fazia de 2 a 6 consultas separadas em
 * `site_settings` (tema, favicon, contato, specs, hero, hq...). Agora é 1
 * consulta por período de cache, reutilizada por toda a aplicação.
 */
const loadAllSettings = unstable_cache(
    async (): Promise<SiteSettingsMap> => {
        const { data, error } = await supabaseServer
            .from('site_settings')
            .select('key, value');

        if (error) {
            console.error('[site-settings] erro ao carregar configurações:', error.message);
            return {};
        }

        return (data || []).reduce<SiteSettingsMap>((acc, row: any) => {
            acc[row.key] = row.value;
            return acc;
        }, {});
    },
    ['site-settings-all-v1'],
    { revalidate: 300, tags: ['site-settings'] }
);

/**
 * `cache` do React evita repetir a mesma leitura dentro da mesma renderização
 * (ex.: generateMetadata + page component).
 */
export const getSiteSettings = cache(async (): Promise<SiteSettingsMap> => {
    return loadAllSettings();
});

export const getSiteSetting = cache(async (key: string): Promise<any> => {
    const settings = await getSiteSettings();
    return settings[key] ?? null;
});
