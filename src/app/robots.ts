import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
    const baseUrl = 'https://www.katiaeflavioimoveis.com.br';

    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: [
                    // /admin não existe mais (404); /painel é a área interna pós-login.
                    '/admin',
                    '/admin/',
                    '/painel/',
                    '/corretor/',
                    '/cliente/',
                    '/api/',
                    '/login',
                    '/cadastro',
                    '/confirmacao-email',
                    '/redefinir-senha',
                    // Não indexar combinações de filtro do catálogo: cada URL
                    // nova vira uma consulta ao banco quando o robô visita.
                    '/imoveis?',
                    '/imovel?',
                    '/catalogo?',
                ],
            },
            {
                // Robôs de auditoria de SEO não trazem visitantes e varrem o
                // site inteiro repetidamente, consumindo Disk IO do Supabase.
                userAgent: [
                    'AhrefsBot',
                    'SemrushBot',
                    'MJ12bot',
                    'DotBot',
                    'PetalBot',
                    'Bytespider',
                    'DataForSeoBot',
                ],
                disallow: '/',
            },
        ],
        sitemap: `${baseUrl}/sitemap.xml`,
        host: baseUrl,
    };
}
