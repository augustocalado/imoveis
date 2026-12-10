import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export type ApiAuthResult =
    | { ok: true; user: any }
    | { ok: false; status: 401 | 403 };

/**
 * Valida a sessão no servidor para rotas de API.
 *
 * `getUser()` confere o JWT no Supabase Auth (não confia apenas no cookie),
 * diferente de `getSession()`. É usado só nas rotas administrativas, então o
 * custo de uma chamada de Auth é irrelevante.
 */
export async function requireUser(): Promise<ApiAuthResult> {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
        return { ok: false, status: 401 };
    }

    return { ok: true, user };
}

export async function requireAdmin(): Promise<ApiAuthResult> {
    const auth = await requireUser();
    if (!auth.ok) return auth;

    const role = auth.user.user_metadata?.role;
    if (role !== 'admin') {
        return { ok: false, status: 403 };
    }

    return auth;
}
