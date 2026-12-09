import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Cliente exclusivo dos feeds (ZAP/VivaReal e Google Ads).
 *
 * Os feeds leem a tabela inteira, incluindo o array de imagens de cada imóvel
 * (~3 MB por leitura). Com o cache padrão de 15 minutos do site, isso gerava
 * centenas de MB por dia. Aqui o cache é de 6 horas, alinhado ao `revalidate`
 * das rotas — o portal não precisa de atualização mais rápida que isso.
 *
 * Ajuste com `SUPABASE_FEED_REVALIDATE` (segundos) se necessário.
 */
const revalidateSeconds = Math.max(
    3600,
    Number(process.env.SUPABASE_FEED_REVALIDATE || 21600)
);

export const supabaseFeed = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
        fetch: (input, init) =>
            fetch(input, {
                ...(init as any),
                next: { revalidate: revalidateSeconds },
            } as any),
    },
});
