import { MetadataRoute } from 'next'
import { supabaseServer } from '@/lib/supabase-server'

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
    ]);
}

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = 'https://www.katiaeflavioimoveis.com.br'

    const staticRoutes: MetadataRoute.Sitemap = [
        { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
        { url: `${baseUrl}/imoveis`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        { url: `${baseUrl}/lancamentos`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        { url: `${baseUrl}/bairros`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${baseUrl}/blog`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${baseUrl}/sobre-nos`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
        { url: `${baseUrl}/contato`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
        { url: `${baseUrl}/politica-de-privacidade`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
        { url: `${baseUrl}/comprar-imovel-em-praia-grande`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
        { url: `${baseUrl}/financiamento-imobiliario-praia-grande`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
        { url: `${baseUrl}/investimento-imobiliario-praia-grande`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
        { url: `${baseUrl}/apartamento-frente-mar-praia-grande`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
        { url: `${baseUrl}/imoveis-com-piscina-praia-grande`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
        // Bairros estratégicos atendidos
        { url: `${baseUrl}/bairros/canto-do-forte`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/boqueirao`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/guilhermina`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/aviacao`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/vila-tupi`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/ocian`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/caicara`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/maracana`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/bairros/mirim`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${baseUrl}/bairros/real`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${baseUrl}/bairros/florida`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${baseUrl}/bairros/solemar`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${baseUrl}/bairros/quietude`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    ];

    const propertyRoutes: MetadataRoute.Sitemap = [];
    const blogRoutes: MetadataRoute.Sitemap = [];

    try {
        const result: any = await withTimeout(
            supabaseServer
                .from('properties')
                .select('slug, updated_at')
                .in('status', ['disponivel', 'disponível', 'Disponivel', 'Disponível', 'DISPONIVEL', 'DISPONÍVEL']) as any,
            15000
        );
        const properties = result?.data;

        for (const p of (properties || [])) {
            if (p.slug) {
                propertyRoutes.push({
                    url: `${baseUrl}/${p.slug}`,
                    lastModified: new Date(p.updated_at || new Date()),
                    changeFrequency: 'weekly' as const,
                    priority: 0.8,
                });
            }
        }
    } catch {
        // timeout or error — property routes omitted
    }

    try {
        const result: any = await withTimeout(
            supabaseServer
                .from('blog_posts')
                .select('slug, updated_at') as any,
            10000
        );
        const posts = result?.data;

        for (const post of (posts || [])) {
            if (post.slug) {
                blogRoutes.push({
                    url: `${baseUrl}/blog/${post.slug}`,
                    lastModified: new Date(post.updated_at || new Date()),
                    changeFrequency: 'weekly' as const,
                    priority: 0.6,
                });
            }
        }
    } catch {
        // timeout or error — blog routes omitted
    }

    return [...staticRoutes, ...propertyRoutes, ...blogRoutes]
}
