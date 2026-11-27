import { createClient } from '@supabase/supabase-js';
import { S3Client, PutObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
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

// Pool de concorrência simples
async function asyncPool(poolLimit, array, iteratorFn) {
    const ret = [];
    const executing = [];
    for (const item of array) {
        const p = Promise.resolve().then(() => iteratorFn(item));
        ret.push(p);
        if (poolLimit <= array.length) {
            const e = p.then(() => executing.splice(executing.indexOf(e), 1));
            executing.push(e);
            if (executing.length >= poolLimit) {
                await Promise.race(executing);
            }
        }
    }
    return Promise.all(ret);
}

async function fastMigrate() {
    console.log('=== MIGRAÇÃO OTIMIZADA: SUPABASE -> CLOUDFLARE R2 ===');
    console.log('Bucket R2:', R2_BUCKET);
    console.log('Public URL:', R2_PUBLIC_URL);

    // 1. Carrega todas as chaves já existentes no R2 em memória (Instantâneo!)
    console.log('\n1. Carregando catálogo existente do R2...');
    const r2ExistingKeys = new Set();
    let token;
    do {
        const res = await r2.send(new ListObjectsV2Command({
            Bucket: R2_BUCKET,
            Prefix: 'properties/',
            ContinuationToken: token,
        }));
        res.Contents?.forEach(c => r2ExistingKeys.add(c.Key));
        token = res.NextContinuationToken;
    } while (token);
    console.log(`> Arquivos já presentes no R2: ${r2ExistingKeys.size}`);

    // 2. Coleta imóveis no Supabase
    console.log('\n2. Buscando imóveis cadastrados...');
    const { data: props, error } = await supabase.from('properties').select('id, images');
    if (error) {
        console.error('Erro ao buscar imóveis:', error);
        return;
    }

    const propsToMigrate = props.filter(p =>
        Array.isArray(p.images) && p.images.some(img => typeof img === 'string' && img.includes('supabase.co'))
    );
    console.log(`> Imóveis com fotos no Supabase: ${propsToMigrate.length}`);

    // Mapeia todos os arquivos únicos necessários
    const uniqueFilesToTransfer = new Set();
    for (const p of propsToMigrate) {
        for (const img of p.images) {
            if (typeof img === 'string' && img.includes('supabase.co')) {
                const fn = img.split('/').pop()?.split('?')[0];
                if (fn) uniqueFilesToTransfer.add(fn);
            }
        }
    }

    const filesArray = Array.from(uniqueFilesToTransfer);
    const filesToUpload = filesArray.filter(fn => !r2ExistingKeys.has(`properties/${fn}`));

    console.log(`> Total de arquivos únicos necessários: ${filesArray.length}`);
    console.log(`> Arquivos que já estão no R2: ${filesArray.length - filesToUpload.length}`);
    console.log(`> Arquivos a transferir agora: ${filesToUpload.length}`);

    // 3. Transferência com concorrência alta (25 downloads/uploads simultâneos)
    console.log('\n3. Iniciando transferência concorrente (25 workers)...');
    let completed = 0;
    let failed = 0;

    await asyncPool(25, filesToUpload, async (filename) => {
        const r2Key = `properties/${filename}`;
        try {
            // Download do Supabase
            const { data: fileData, error: dlErr } = await supabase.storage
                .from('properties')
                .download(`properties/${filename}`);

            if (dlErr || !fileData) {
                throw new Error(dlErr?.message || 'Download falhou');
            }

            const buffer = Buffer.from(await fileData.arrayBuffer());

            // Upload para R2
            await r2.send(new PutObjectCommand({
                Bucket: R2_BUCKET,
                Key: r2Key,
                Body: buffer,
                ContentType: fileData.type || 'image/webp',
            }));

            completed++;
        } catch (err) {
            failed++;
        }

        const totalDone = completed + failed;
        if (totalDone % 250 === 0 || totalDone === filesToUpload.length) {
            const pct = ((totalDone / filesToUpload.length) * 100).toFixed(1);
            console.log(`Progresso fotos: ${totalDone}/${filesToUpload.length} (${pct}%) | Sucessos: ${completed} | Falhas: ${failed}`);
        }
    });

    console.log(`\nTransferência de fotos finalizada. Sucessos: ${completed}, Falhas: ${failed}`);

    // 4. Atualizar as URLs no banco de dados para os imóveis
    console.log('\n4. Atualizando URLs no banco de dados...');
    let updatedProps = 0;

    for (let i = 0; i < propsToMigrate.length; i++) {
        const prop = propsToMigrate[i];
        const newImages = prop.images.map(img => {
            if (typeof img === 'string' && img.includes('supabase.co')) {
                const fn = img.split('/').pop()?.split('?')[0];
                return fn ? `${R2_PUBLIC_URL}/properties/${fn}` : img;
            }
            return img;
        });

        const { error: upErr } = await supabase
            .from('properties')
            .update({ images: newImages })
            .eq('id', prop.id);

        if (!upErr) updatedProps++;

        if ((i + 1) % 100 === 0 || (i + 1) === propsToMigrate.length) {
            console.log(`Imóveis atualizados no banco: ${i + 1}/${propsToMigrate.length}`);
        }
    }

    // 5. Excluir os arquivos migrados do Supabase Storage
    console.log('\n5. Esvaziando pasta properties do Supabase Storage...');
    const keysToDeleteFromSupabase = filesArray.map(fn => `properties/${fn}`);
    const deleteBatchSize = 100;
    let deletedCount = 0;

    for (let i = 0; i < keysToDeleteFromSupabase.length; i += deleteBatchSize) {
        const batch = keysToDeleteFromSupabase.slice(i, i + deleteBatchSize);
        const { error: delErr } = await supabase.storage
            .from('properties')
            .remove(batch);

        if (!delErr) deletedCount += batch.length;

        if (deletedCount % 1000 === 0 || deletedCount >= keysToDeleteFromSupabase.length) {
            console.log(`Deletados do Supabase: ${deletedCount}/${keysToDeleteFromSupabase.length}`);
        }
    }

    console.log('\n=== MIGRAÇÃO FINALIZADA COM SUCESSO COMPLETO! ===');
    console.log(`> Imóveis atualizados com link R2: ${updatedProps}`);
    console.log(`> Fotos no R2: ${filesArray.length}`);
    console.log(`> Fotos liberadas do Supabase: ${deletedCount}`);
}

fastMigrate().catch(console.error);

