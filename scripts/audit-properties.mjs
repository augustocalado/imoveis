import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkPropertiesAudit() {
    console.log('=== AUDITORIA COMPLETA DE IMÓVEIS E IMAGENS ===\n');

    const { data: props, error } = await supabase
        .from('properties')
        .select('id, title, slug, status, reference_id, images, category, neighborhood, price')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Erro ao buscar imóveis:', error);
        return;
    }

    console.log(`1. Total de Imóveis no Banco: ${props.length}`);

    let withImages = 0;
    let withoutImages = [];
    let totalImagesCount = 0;
    let r2Images = 0;
    let otherImages = 0;

    for (const p of props) {
        if (!p.images || !Array.isArray(p.images) || p.images.length === 0) {
            withoutImages.push(p);
        } else {
            withImages++;
            totalImagesCount += p.images.length;
            p.images.forEach(img => {
                if (typeof img === 'string') {
                    if (img.includes('r2.dev')) r2Images++;
                    else otherImages++;
                }
            });
        }
    }

    console.log(`> Imóveis com fotos carregadas: ${withImages} (${((withImages / props.length) * 100).toFixed(1)}%)`);
    console.log(`> Imóveis sem nenhuma foto: ${withoutImages.length}`);
    console.log(`> Total geral de fotos cadastradas: ${totalImagesCount}`);
    console.log(`> Fotos hospedadas no Cloudflare R2: ${r2Images}`);
    console.log(`> Fotos em outros servidores: ${otherImages}`);

    if (withoutImages.length > 0) {
        console.log('\nImóveis sem fotos encontrados:');
        withoutImages.slice(0, 5).forEach(p => {
            console.log(`- Ref: ${p.reference_id || p.id} | ${p.title} (${p.status})`);
        });
    }

    // Teste de integridade HTTP (testa 20 fotos sorteadas diretamente no servidor do R2)
    console.log('\n2. Testando integridade HTTP das fotos no Cloudflare R2...');
    const sampleProps = props.filter(p => p.images && p.images.length > 0).slice(0, 15);
    let successHttp = 0;
    let failedHttp = 0;

    for (const p of sampleProps) {
        const testImg = p.images[0];
        try {
            const res = await fetch(testImg, { method: 'HEAD' });
            if (res.status === 200) {
                successHttp++;
                console.log(`[OK 200] Ref: ${p.reference_id || p.id.slice(0,8)} - ${p.title.slice(0, 45)}...`);
            } else {
                failedHttp++;
                console.log(`[HTTP ${res.status}] ${testImg}`);
            }
        } catch (err) {
            failedHttp++;
            console.log(`[FALHA] ${testImg}: ${err.message}`);
        }
    }

    console.log(`\nResultado do teste de resposta HTTP: ${successHttp} OK / ${failedHttp} Falhas`);

    // Teste de slugs e páginas dos imóveis
    console.log('\n3. Verificando integridade dos slugs para navegação...');
    const slugs = new Set();
    let duplicates = 0;
    let emptySlugs = 0;

    props.forEach(p => {
        if (!p.slug) emptySlugs++;
        else if (slugs.has(p.slug)) duplicates++;
        else slugs.add(p.slug);
    });

    console.log(`> Slugs válidos e únicos: ${slugs.size}`);
    console.log(`> Slugs duplicados: ${duplicates}`);
    console.log(`> Slugs vazios: ${emptySlugs}`);
    console.log('\n=== AUDITORIA FINALIZADA COM SUCESSO ===');
}

checkPropertiesAudit();

