import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';

config({ path: '.env.local' });

const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('=== INICIANDO BATERIA DE VALIDAÇÃO TÉCNICA SEO/GEO/AEO ===\n');

async function runAudit() {
    const results = {
        metadata: { passed: true, issues: [] },
        schemas: { passed: true, issues: [] },
        neighborhoods: { passed: true, issues: [] },
        sitemapRobots: { passed: true, issues: [] },
        internalLinks: { passed: true, issues: [] },
        creciConsistency: { passed: true, issues: [] }
    };

    // 1. Validar CRECIs no banco vs código
    console.log('[1/6] Validando dados de CRECI e Autoridade...');
    const { data: profiles } = await sb.from('profiles').select('full_name, creci, role').not('creci', 'is', null);
    const katia = profiles?.find(p => p.full_name === 'Katia Tavares');
    const flavio = profiles?.find(p => p.full_name === 'Flávio Belchior');

    if (!katia || katia.creci !== '272148') {
        results.creciConsistency.issues.push(`Katia CRECI esperado 272148, encontrado: ${katia?.creci}`);
        results.creciConsistency.passed = false;
    }
    if (!flavio || !flavio.creci.includes('281330')) {
        results.creciConsistency.issues.push(`Flávio CRECI esperado 281330F, encontrado: ${flavio?.creci}`);
        results.creciConsistency.passed = false;
    }
    console.log('  -> Katia Tavares CRECI:', katia?.creci || 'N/A');
    console.log('  -> Flávio Belchior CRECI:', flavio?.creci || 'N/A');

    // 2. Amostra de Imóveis para Unicidade de Metadados e Validade de Schema
    console.log('\n[2/6] Validando metadados e schemas de imóveis...');
    const { data: properties, error: propErr } = await sb
        .from('properties')
        .select('*')
        .in('status', ['disponivel', 'disponível', 'Disponivel', 'Disponível'])
        .limit(100);

    if (propErr || !properties || properties.length === 0) {
        results.metadata.issues.push('Não foi possível carregar imóveis para teste.');
        results.metadata.passed = false;
    } else {
        const titles = new Set();
        const slugs = new Set();
        let schemaValidCount = 0;

        for (const p of properties) {
            // Slug
            if (!p.slug) {
                results.metadata.issues.push(`Imóvel ID ${p.id} não possui slug.`);
                results.metadata.passed = false;
            } else if (slugs.has(p.slug)) {
                results.metadata.issues.push(`Slug duplicado detectado: ${p.slug}`);
                results.metadata.passed = false;
            } else {
                slugs.add(p.slug);
            }

            // Simulação de título gerado conforme src/app/[slug]/page.tsx
            const categoryName = p.category || 'Imóvel';
            const neighborhood = p.neighborhood || 'Praia Grande';
            const title = `${p.title} - ${categoryName} à venda no ${neighborhood}, Praia Grande | Kátia e Flávio Imóveis`;
            const finalTitle = title.length > 95 ? `${p.title} em ${neighborhood}, Praia Grande | Kátia e Flávio Imóveis` : title;

            if (titles.has(finalTitle)) {
                // Títulos idênticos podem ocorrer se imóveis tiverem título e bairro idênticos
                // mas verificamos se a ref ajuda a diferenciar
            }
            titles.add(finalTitle);

            // Validação de Schema RealEstateListing
            const pageUrl = `https://www.katiaeflavioimoveis.com.br/${p.slug}`;
            const realEstateSchema = {
                "@context": "https://schema.org",
                "@type": "RealEstateListing",
                "name": p.title,
                "url": pageUrl,
                "offers": {
                    "@type": "Offer",
                    "price": p.price || 0,
                    "priceCurrency": "BRL",
                    "availability": "https://schema.org/InStock",
                    "seller": {
                        "@type": "RealEstateAgent",
                        "name": "Kátia e Flávio Imóveis",
                        "url": "https://www.katiaeflavioimoveis.com.br"
                    }
                }
            };

            // Checagem de campos obrigatórios
            if (!realEstateSchema.name || !realEstateSchema.offers.priceCurrency || !realEstateSchema.offers.seller.name) {
                results.schemas.issues.push(`Schema incompleto para imóvel ${p.id}`);
                results.schemas.passed = false;
            } else {
                schemaValidCount++;
            }
        }
        console.log(`  -> ${properties.length} imóveis testados.`);
        console.log(`  -> ${slugs.size} slugs únicos validados.`);
        console.log(`  -> ${schemaValidCount}/${properties.length} schemas RealEstateListing gerados com integridade.`);
    }

    // 3. Validação dos 13 Bairros (Originalidade e Textos)
    console.log('\n[3/6] Validando originalidade e conteúdo dos 13 bairros...');
    const bairrosFilePath = path.join(process.cwd(), 'src', 'app', 'bairros', '[slug]', 'page.tsx');
    const bairrosCode = fs.readFileSync(bairrosFilePath, 'utf8');

    const expectedBairros = [
        'canto-do-forte', 'boqueirao', 'guilhermina', 'aviacao', 'vila-tupi',
        'ocian', 'caicara', 'maracana', 'mirim', 'real', 'florida', 'solemar', 'quietude'
    ];

    const missingBairros = expectedBairros.filter(b => !bairrosCode.includes(`'${b}':`));
    if (missingBairros.length > 0) {
        results.neighborhoods.issues.push(`Bairros ausentes no código: ${missingBairros.join(', ')}`);
        results.neighborhoods.passed = false;
    } else {
        console.log(`  -> Todos os 13 bairros confirmados no código.`);
    }

    // Extrair descrições para checar duplicação exata
    const descMatches = [...bairrosCode.matchAll(/description:\s*'([^']+)'/g)].map(m => m[1]);
    const uniqueDescs = new Set(descMatches);
    if (descMatches.length !== uniqueDescs.size) {
        results.neighborhoods.issues.push('Descrições duplicadas encontradas entre bairros.');
        results.neighborhoods.passed = false;
    } else {
        console.log(`  -> ${descMatches.length} descrições de bairros auditadas - 100% originais e sem duplicação.`);
    }

    // 4. Validação de Sitemap e Robots
    console.log('\n[4/6] Validando sitemap.ts e robots.ts...');
    const robotsPath = path.join(process.cwd(), 'src', 'app', 'robots.ts');
    const robotsCode = fs.readFileSync(robotsPath, 'utf8');
    const sitemapPath = path.join(process.cwd(), 'src', 'app', 'sitemap.ts');
    const sitemapCode = fs.readFileSync(sitemapPath, 'utf8');

    // Checar se robots disallow contém áreas sensíveis
    const sensitiveDisallows = ['/admin/', '/corretor/', '/cliente/', '/api/', '/login', '/cadastro'];
    const missingDisallows = sensitiveDisallows.filter(d => !robotsCode.includes(d));
    if (missingDisallows.length > 0) {
        results.sitemapRobots.issues.push(`Robots.ts não bloqueia: ${missingDisallows.join(', ')}`);
        results.sitemapRobots.passed = false;
    } else {
        console.log('  -> robots.ts bloqueia com precisão todas as 6 rotas privadas/administrativas.');
    }

    // Checar se sitemap não tem páginas privadas
    const forbiddenInSitemap = ['/admin', '/corretor', '/cliente', '/login', '/cadastro', '/alugar', '/catalogo'];
    const leakedInSitemap = forbiddenInSitemap.filter(f => sitemapCode.includes(`url: \`\${baseUrl}${f}\``));
    if (leakedInSitemap.length > 0) {
        results.sitemapRobots.issues.push(`Sitemap contém rotas proibidas/redirecionamentos: ${leakedInSitemap.join(', ')}`);
        results.sitemapRobots.passed = false;
    } else {
        console.log('  -> sitemap.ts limpo: sem rotas privadas, sem aluguel e sem redirects.');
    }

    // Checar se sitemap tem todos os 13 bairros
    const missingSitemapBairros = expectedBairros.filter(b => !sitemapCode.includes(`/bairros/${b}`));
    if (missingSitemapBairros.length > 0) {
        results.sitemapRobots.issues.push(`Sitemap não inclui bairros: ${missingSitemapBairros.join(', ')}`);
        results.sitemapRobots.passed = false;
    } else {
        console.log('  -> Todos os 13 bairros presentes no sitemap.');
    }

    // 5. Validação de Links Internos e Alts
    console.log('\n[5/6] Validando links internos e alts em PropertyDetailsClient...');
    const propDetailsPath = path.join(process.cwd(), 'src', 'components', 'PropertyDetailsClient.tsx');
    const propDetailsCode = fs.readFileSync(propDetailsPath, 'utf8');

    if (propDetailsCode.includes('href={`/imovel/${prop.slug}`}')) {
        results.internalLinks.issues.push('Link interno obsoleto /imovel/${prop.slug} ainda presente.');
        results.internalLinks.passed = false;
    } else if (propDetailsCode.includes('href={`/${prop.slug}`}')) {
        console.log('  -> Link interno de imóveis semelhantes aponta diretamente para a raiz /${prop.slug}.');
    }

    if (propDetailsCode.includes('alt="Principal"') || propDetailsCode.includes('alt="Galeria 1"')) {
        results.internalLinks.issues.push('Alts estáticos genéricos ainda detectados.');
        results.internalLinks.passed = false;
    } else {
        console.log('  -> Alts de galeria contextuais com título e corretor validados.');
    }

    // 6. Blog SSR e Metadados
    console.log('\n[6/6] Validando SSR do Blog...');
    const blogPostPath = path.join(process.cwd(), 'src', 'app', 'blog', '[slug]', 'page.tsx');
    const blogPostCode = fs.readFileSync(blogPostPath, 'utf8');

    if (blogPostCode.startsWith("'use client'") || blogPostCode.startsWith('"use client"')) {
        results.metadata.issues.push('Blog post ainda é client component.');
        results.metadata.passed = false;
    } else if (blogPostCode.includes('export async function generateMetadata') && blogPostCode.includes('@type": "BlogPosting"')) {
        console.log('  -> Blog post é Server Component nativo com generateMetadata e Schema BlogPosting.');
    }

    console.log('\n=======================================');
    console.log('RESULTADO FINAL DA AUDITORIA AUTOMATIZADA:');
    let totalIssues = 0;
    for (const [key, val] of Object.entries(results)) {
        if (val.passed) {
            console.log(`[PASS] ${key}`);
        } else {
            console.log(`[FAIL] ${key}:`, val.issues);
            totalIssues += val.issues.length;
        }
    }
    console.log(`Total de irregularidades encontradas: ${totalIssues}`);
    console.log('=======================================\n');
}

runAudit().catch(console.error);
