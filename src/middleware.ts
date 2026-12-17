import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// A página /admin foi excluída de propósito: a única porta de entrada é /login.
// O painel interno fica em /painel e só é carregado DEPOIS do login (ver abaixo).
// Digitar "admin" no navegador não abre sistema nenhum: responde 404.

export async function middleware(req: NextRequest) {
    const url = req.nextUrl.clone();
    const host = req.headers.get('host');

    // Force WWW redirect (Production only)
    if (process.env.NODE_ENV === 'production' && host && !host.startsWith('www.') && !host.includes('localhost') && !host.includes('vercel.app')) {
        return NextResponse.redirect(`https://www.katiaeflavioimoveis.com.br${url.pathname}${url.search}`, 301);
    }

    // /admin não existe mais (nem para logado, nem para visitante): exibe a página 404 estilizada.
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
        url.pathname = '/404';
        url.search = '';
        return NextResponse.rewrite(url);
    }

    const res = NextResponse.next();
    // Áreas internas nunca devem ser indexadas nem guardadas em cache.
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'private, no-store');

    // Só as áreas com login precisam consultar a sessão no Supabase.
    // Antes, toda visita à home/catálogo/imóvel fazia uma chamada de Auth,
    // o que gerava Disk IO no banco mesmo para visitantes anônimos.
    const protectedPrefixes = ['/painel', '/corretor', '/cliente', '/login', '/pendente'];
    const isProtected = protectedPrefixes.some(
        (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
    );
    if (!isProtected) {
        return res;
    }

    // Timeout the session check so Supabase being unhealthy doesn't bring down the whole site
    const session = await Promise.race([
        (async () => {
            try {
                const supabase = createMiddlewareClient({ req, res });
                const { data: { session: s } } = await supabase.auth.getSession();
                return s;
            } catch {
                return null;
            }
        })(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
    ]);

    // FAIL-CLOSED: sem sessão válida, ninguém carrega o conteúdo das áreas
    // internas. Antes a requisição era liberada (return res) e a página do
    // painel aparecia por um instante antes do redirecionamento no cliente.
    // A única exceção é a própria página de login, para não criar loop.
    if (!session) {
        if (url.pathname === '/login') {
            return res;
        }
        url.pathname = '/login';
        url.search = '';
        return NextResponse.redirect(url);
    }

    const role = session.user.user_metadata?.role || 'cliente';
    const isApproved = session.user.user_metadata?.is_approved !== false;
    // Admin não tem mais rota /admin: o painel dele é /painel.
    const homeByRole = role === 'admin' ? '/painel' : `/${role}`;

    if (role === 'corretor' && !isApproved && !url.pathname.startsWith('/pendente')) {
        url.pathname = '/login';
        url.searchParams.set('pending', 'true');
        return NextResponse.redirect(url);
    }

    const inArea = (prefix: string) =>
        url.pathname === prefix || url.pathname.startsWith(`${prefix}/`);

    if (inArea('/painel')) {
        const isBrokerPropertyPath = role === 'corretor' && url.pathname.startsWith('/painel/imoveis');
        if (role !== 'admin' && !isBrokerPropertyPath) {
            url.pathname = homeByRole;
            return NextResponse.redirect(url);
        }
    }
    if (inArea('/corretor') && role !== 'corretor' && role !== 'admin') {
        url.pathname = homeByRole;
        return NextResponse.redirect(url);
    }
    if (inArea('/cliente') && role !== 'cliente' && role !== 'admin') {
        url.pathname = homeByRole;
        return NextResponse.redirect(url);
    }

    if (url.pathname === '/login' && !url.searchParams.has('pending')) {
        url.pathname = homeByRole;
        return NextResponse.redirect(url);
    }

    return res;
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|api/img|api/feed|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
