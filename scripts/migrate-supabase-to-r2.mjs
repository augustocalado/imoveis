import { createClient } from '@supabase/supabase-js';
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const r2 = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
});

const R2_BUCKET = process.env.R2_BUCKET_NAME || 'imoveis-storage';
const R2_PUBLIC_URL = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || 'https://pub-542b228b1ebb449cacc05a8382e11115.r2.dev').replace(/\/$/, '');

async function fileExistsInR2(key) {
    try {
        await r2.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key: key }));
        return true;
    } catch (e) {
        return false;
    }
}

async function migrate() {
    console.log('=== MIGRAÇÃO SUPABASE STORAGE -> CLOUDFLARE R2 ===');
    console.log('R2 Bucket:', R2_BUCKET);
    console.log('R2 Public URL:', R2_PUBLIC_URL);

    // 1. Busca todos os imóveis que possuem fotos no Supabase
    console.log('\n1. Carregando imóveis com imagens do Supabase...');
    const { data: props, error } = await supabase.from('properties').select('id, images');
    if (error) {
        console.error('Erro ao buscar imóveis:', error);
        return;
    }

    const propsWithSupabase = props.filter(p => 
        Array.isArray(p.images) && p.images.some(img => typeof img === 'string' && img.includes('supabase.co'))
    );

    console.log(`> Imóveis totais: ${props.length}`);
    console.log(`> Imóveis que precisam de migração: ${propsWithSupabase.length}`);

    let totalMigratedFiles = 0;
    let totalUpdatedProps = 0;
    let failedUploads = 0;
    const successfullyMigratedSupabaseKeys = [];

    // Concorrência de upload para rapidez
    const CONCURRENCY = 8;

    for (let pIndex = 0; pIndex < propsWithSupabase.length; pIndex++) {
        const prop = propsWithSupabase[pIndex];
        const newImages = [];
        let propHasChanges = false;

        for (const imgUrl of prop.images) {
            if (typeof imgUrl === 'string' && imgUrl.includes('supabase.co')) {
                // Extrai nome do arquivo: ex: prop_123.webp
                const filename = imgUrl.split('/').pop()?.split('?')[0];
                if (!filename) {
                    newImages.push(imgUrl);
                    continue;
                }

                const r2Key = `properties/${filename}`;
                const newR2Url = `${R2_PUBLIC_URL}/${r2Key}`;

                try {
                    // Verifica se já está no R2
                    const alreadyInR2 = await fileExistsInR2(r2Key);
                    if (!alreadyInR2) {
                        // Baixa do Supabase
                        const { data: fileData, error: downloadError } = await supabase.storage
                            .from('properties')
                            .download(`properties/${filename}`);

                        if (downloadError || !fileData) {
                            throw new Error(downloadError?.message || 'Falha no download');
                        }

                        const arrayBuffer = await fileData.arrayBuffer();
                        const buffer = Buffer.from(arrayBuffer);

                        // Upload para R2
                        await r2.send(new PutObjectCommand({
                            Bucket: R2_BUCKET,
                            Key: r2Key,
                            Body: buffer,
                            ContentType: fileData.type || 'image/webp',
                        }));
                    }

                    newImages.push(newR2Url);
                    successfullyMigratedSupabaseKeys.push(`properties/${filename}`);
                    totalMigratedFiles++;
                    propHasChanges = true;
                } catch (err) {
                    console.error(`\nErro migrando ${filename}:`, err.message);
                    failedUploads++;
                    newImages.push(imgUrl); // mantém o original se falhar
                }
            } else {
                newImages.push(imgUrl);
            }
        }

        // Atualiza o imóvel no banco se teve mudança
        if (propHasChanges) {
            const { error: updateError } = await supabase
                .from('properties')
                .update({ images: newImages })
                .eq('id', prop.id);

            if (updateError) {
                console.error(`\nErro ao atualizar imóvel ${prop.id}:`, updateError.message);
            } else {
                totalUpdatedProps++;
            }
        }

        const pct = (((pIndex + 1) / propsWithSupabase.length) * 100).toFixed(1);
        process.stdout.write(`Progresso: Imóvel ${pIndex + 1}/${propsWithSupabase.length} (${pct}%) | Fotos transferidas: ${totalMigratedFiles} | Falhas: ${failedUploads}\r`);
    }

    console.log('\n\n=== MIGRAÇÃO CONCLUÍDA ===');
    console.log(`> Imóveis atualizados no banco: ${totalUpdatedProps}`);
    console.log(`> Fotos transferidas com sucesso para o R2: ${totalMigratedFiles}`);
    console.log(`> Falhas: ${failedUploads}`);

    // 2. Agora apaga com segurança do Supabase apenas os arquivos que foram com sucesso pro R2
    if (successfullyMigratedSupabaseKeys.length > 0) {
        console.log(`\n2. Liberando espaço no Supabase Storage (${successfullyMigratedSupabaseKeys.length} arquivos)...`);
        
        // Remove duplicatas
        const uniqueKeys = Array.from(new Set(successfullyMigratedSupabaseKeys));
        const batchSize = 100;
        let deletedFromSupabase = 0;

        for (let i = 0; i < uniqueKeys.length; i += batchSize) {
            const batch = uniqueKeys.slice(i, i + batchSize);
            const { error: delError } = await supabase.storage
                .from('properties')
                .remove(batch);

            if (delError) {
                console.error(`Erro deletando lote do Supabase:`, delError.message);
            } else {
                deletedFromSupabase += batch.length;
                process.stdout.write(`Apagados do Supabase: ${deletedFromSupabase}/${uniqueKeys.length}\r`);
            }
        }
        console.log(`\n> Total apagado com sucesso do Supabase Storage: ${deletedFromSupabase}`);
    }
}

migrate().catch(console.error);

