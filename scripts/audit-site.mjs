import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import https from 'https';
import { URL } from 'url';

config({ path: '.env.local' });

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function httpHead(url) {
  return new Promise((resolve) => {
    try {
      const u = new URL(url);
      const mod = u.protocol === 'https:' ? https : (await import('http')).default;
      const req = https.request({ hostname: u.hostname, path: u.pathname, method: 'HEAD', timeout: 8000 }, (res) => {
        resolve({ status: res.statusCode, ok: res.statusCode < 400 });
      });
      req.on('error', () => resolve({ status: 0, ok: false }));
      req.on('timeout', () => { req.destroy(); resolve({ status: 0, ok: false }); });
      req.end();
    } catch {
      resolve({ status: 0, ok: false });
    }
  });
}

async function main() {
  console.log('=== AUDITORIA DO SITE ===\n');

  // 1. Total de imóveis
  const { count: total } = await sb.from('properties').select('*', { count: 'exact', head: true });
  console.log('Total de imóveis no banco:', total);

  // 2. Buscar todos
  let all = [];
  let from = 0;
  const pageSize = 200;
  while (true) {
    const { data, error } = await sb.from('properties').select('id, slug, images, status').range(from, from + pageSize - 1);
    if (error || !data || data.length === 0) break;
    all = all.concat(data);
    from += data.length;
    if (data.length < pageSize) break;
  }

  console.log('Imóveis carregados:', all.length);

  // 3. Análise de fotos
  const semFotos = all.filter(p => !p.images || p.images.length === 0);
  const comFotos = all.filter(p => p.images && p.images.length > 0);
  const totalFotos = all.reduce((acc, p) => acc + (p.images ? p.images.length : 0), 0);

  console.log('\n--- FOTOS ---');
  console.log('Com fotos:', comFotos.length);
  console.log('Sem fotos:', semFotos.length);
  console.log('Total de fotos:', totalFotos);

  // 4. Verificar hosts das URLs
  const urlsByHost = {};
  for (const p of all) {
    if (!p.images) continue;
    for (const img of p.images) {
      try {
        const host = new URL(img).hostname;
        urlsByHost[host] = (urlsByHost[host] || 0) + 1;
      } catch { urlsByHost['invalid'] = (urlsByHost['invalid'] || 0) + 1; }
    }
  }
  console.log('\n--- HOSTS DAS IMAGENS ---');
  for (const [host, cnt] of Object.entries(urlsByHost)) {
    console.log(' ', host, '->', cnt, 'imagens');
  }

  // 5. Teste de HTTP para amostra
  console.log('\n--- TESTE HTTP (10 imagens aleatórias) ---');
  const sample = comFotos.slice(0, 10).map(p => p.images[0]);
  let ok = 0, fail = 0;
  for (const url of sample) {
    const res = await httpHead(url);
    const icon = res.ok ? '✓' : '✗';
    console.log(icon, res.status, url.slice(0, 80));
    if (res.ok) ok++; else fail++;
  }
  console.log('HTTP OK:', ok, '| Falhas:', fail);

  // 6. Slugs duplicados
  const slugs = all.map(p => p.slug);
  const unique = new Set(slugs);
  const dupSlugs = slugs.filter((s, i) => slugs.indexOf(s) !== i);
  console.log('\n--- SLUGS ---');
  console.log('Únicos:', unique.size, '| Duplicados:', dupSlugs.length);

  // 7. Status distribution
  const statusCount = {};
  for (const p of all) {
    const s = p.status || 'null';
    statusCount[s] = (statusCount[s] || 0) + 1;
  }
  console.log('\n--- STATUS ---');
  for (const [s, c] of Object.entries(statusCount)) console.log(' ', s, '->', c);

  if (semFotos.length > 0) {
    console.log('\n--- IMÓVEIS SEM FOTOS (primeiros 10) ---');
    semFotos.slice(0, 10).forEach(p => console.log(' ID:', p.id, '| slug:', p.slug));
  }

  console.log('\n=== FIM DA AUDITORIA ===');
}

main().catch(console.error);
