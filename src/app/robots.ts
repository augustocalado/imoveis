import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
    const baseUrl = 'https://www.katiaeflavioimoveis.com.br';

    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: [
                    '/admin/',
                    '/corretor/',
                    '/cliente/',
                    '/api/',
                    '/login',
                    '/cadastro',
                    '/confirmacao-email',
                    '/redefinir-senha',
                ],
            },
        ],
        sitemap: `${baseUrl}/sitemap.xml`,
        host: baseUrl,
    };
}
