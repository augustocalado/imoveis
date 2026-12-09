import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Cliente usado apenas em leituras públicas (site, feeds, sitemap, SEO).
 *
 * No Next.js 15 o `fetch` é `no-store` por padrão. Sem um `revalidate`, cada
 * visita a uma página de imóvel/bairro/post executava a mesma consulta no
 * Supabase, mesmo com `export const revalidate` na página. Aqui as respostas
 * do PostgREST entram no Data Cache por 5 minutos, reduzindo drasticamente o
 * Disk IO do banco.
 *
 * Ajuste com `SUPABASE_FETCH_REVALIDATE` (segundos) se precisar de mais ou
 * menos frescor. Não use este cliente para dados privados/administrativos.
 */
const revalidateSeconds = Math.max(
    30,
    Number(process.env.SUPABASE_FETCH_REVALIDATE || 900)
);

export const supabaseServer = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
        fetch: (input, init) =>
            fetch(input, {
                ...(init as any),
                next: { revalidate: revalidateSeconds },
            } as any),
    },
});
