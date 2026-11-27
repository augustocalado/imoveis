import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Faltam variáveis de ambiente no .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function cleanOrphanImages() {
    console.log('--- INICIANDO LIMPEZA DE FOTOS ÓRFÃS NO SUPABASE STORAGE ---');

    // 1. Coleta todas as fotos em uso no banco
    console.log('1. Coletando fotos em uso pelos imóveis...');
    const { data: props, error: propsError } = await supabase
        .from('properties')
        .select('id, images');

    if (propsError) {
        console.error('Erro ao buscar imóveis:', propsError);
        return;
    }

    const registeredFilenames = new Set();

    props?.forEach(p => {
        if (Array.isArray(p.images)) {
            p.images.forEach(img => {
                if (typeof img === 'string') {
                    const filename = img.split('/').pop()?.split('?')[0];
                    if (filename) registeredFilenames.add(filename);
                }
            });
        }
    });

    console.log(`> Imóveis ativos: ${props?.length}`);
    console.log(`> Nomes de fotos ativas e protegidas: ${registeredFilenames.size}`);

    // 2. Coleta fotos de perfis/logos para garantir que nada institucional seja apagado
    const { data: profiles } = await supabase.from('profiles').select('avatar_url');
    profiles?.forEach(pr => {
        if (pr.avatar_url) {
            const filename = pr.avatar_url.split('/').pop()?.split('?')[0];
            if (filename) registeredFilenames.add(filename);
        }
    });

    const { data: settings } = await supabase.from('site_settings').select('value');
    settings?.forEach(st => {
        if (typeof st.value === 'string') {
            const fn = st.value.split('/').pop()?.split('?')[0];
            if (fn) registeredFilenames.add(fn);
        } else if (typeof st.value === 'object' && st.value) {
            const str = JSON.stringify(st.value);
            const matches = str.match(/[\w\d_-]+\.(jpg|jpeg|png|webp|gif)/gi);
            matches?.forEach(m => registeredFilenames.add(m));
        }
    });

    console.log(`> Total geral de arquivos protegidos (imóveis + configs + avatares): ${registeredFilenames.size}`);

    // 3. Listando arquivos no Storage dentro da pasta 'properties'
    console.log('\n2. Mapeando arquivos no Storage (properties/properties)...');
    let offset = 0;
    const limit = 1000;
    const allFiles = [];

    while (true) {
        const { data: batch, error: batchError } = await supabase.storage
            .from('properties')
            .list('properties', {
                limit,
                offset,
                sortBy: { column: 'name', order: 'asc' }
            });

        if (batchError) {
            console.error('Erro ao listar lote:', batchError);
            break;
        }

        if (!batch || batch.length === 0) break;

        for (const item of batch) {
            if (item.id) {
                allFiles.push(item);
            }
        }

        if (batch.length < limit) break;
        offset += limit;
        console.log(`Mapeados ${allFiles.length} arquivos...`);
    }

    console.log(`\nTotal de arquivos listados no storage: ${allFiles.length}`);

    // 4. Identificar órfãos
    const orphans = [];
    let orphanBytes = 0;

    for (const f of allFiles) {
        if (!registeredFilenames.has(f.name)) {
            orphans.push(`properties/${f.name}`);
            orphanBytes += f.metadata?.size || 0;
        }
    }

    console.log(`\n> Arquivos ativos identificados: ${allFiles.length - orphans.length}`);
    console.log(`> Arquivos órfãos a deletar: ${orphans.length}`);
    console.log(`> Espaço que será liberado: ${(orphanBytes / (1024 * 1024)).toFixed(2)} MB (${(orphanBytes / (1024 * 1024 * 1024)).toFixed(2)} GB)`);

    if (orphans.length === 0) {
        console.log('Nenhum arquivo órfão encontrado.');
        return;
    }

    // 5. Exclusão em lotes de 100
    console.log('\n3. Iniciando exclusão em lotes de 100...');
    const deleteBatchSize = 100;
    let deletedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < orphans.length; i += deleteBatchSize) {
        const batch = orphans.slice(i, i + deleteBatchSize);
        const { error: deleteError } = await supabase.storage
            .from('properties')
            .remove(batch);

        if (deleteError) {
            console.error(`Erro deletando lote ${i}-${i + batch.length}:`, deleteError.message);
            failedCount += batch.length;
        } else {
            deletedCount += batch.length;
            if (deletedCount % 500 === 0 || deletedCount === orphans.length) {
                const progress = ((deletedCount / orphans.length) * 100).toFixed(1);
                console.log(`Progresso: ${deletedCount}/${orphans.length} fotos excluídas (${progress}%)...`);
            }
        }
    }

    console.log(`\n--- LIMPEZA FINALIZADA COM SUCESSO ---`);
    console.log(`Total deletado: ${deletedCount} fotos órfãs.`);
    if (failedCount > 0) console.log(`Falhas: ${failedCount}`);
    console.log(`Espaço recuperado: ${(orphanBytes / (1024 * 1024)).toFixed(2)} MB!`);
}

cleanOrphanImages();
