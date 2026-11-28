import fs from 'fs';
import path from 'path';

const bairrosFilePath = path.join(process.cwd(), 'src', 'app', 'bairros', '[slug]', 'page.tsx');
const code = fs.readFileSync(bairrosFilePath, 'utf8');

// Extrair textos dos subtopics e descrições
const regex = /'([a-z-]+)':\s*\{[\s\S]*?name:\s*'([^']+)'[\s\S]*?description:\s*'([^']+)'[\s\S]*?subtopics:\s*\[([\s\S]*?)\]\s*\}/g;

const bairros = [];
let match;
while ((match = regex.exec(code)) !== null) {
    const slug = match[1];
    const name = match[2];
    const description = match[3];
    const subtopicsBlock = match[4];
    
    const texts = [];
    const textMatches = [...subtopicsBlock.matchAll(/text:\s*'([^']+)'/g)].map(m => m[1]);
    
    bairros.push({ slug, name, description, texts: textMatches });
}

console.log(`Bairros extraídos: ${bairros.length}`);

// Tokenizador simples para calcular similaridade de Jaccard
function getTokens(str) {
    return new Set(str.toLowerCase().replace(/[^a-záàâãéèêíïóôõöúçñ0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 3));
}

function jaccard(setA, setB) {
    const intersection = new Set([...setA].filter(x => setB.has(x)));
    const union = new Set([...setA, ...setB]);
    return intersection.size / union.size;
}

let highestSimilarity = 0;
let mostSimilarPair = null;

for (let i = 0; i < bairros.length; i++) {
    for (let j = i + 1; j < bairros.length; j++) {
        const fullTextA = [bairros[i].description, ...bairros[i].texts].join(' ');
        const fullTextB = [bairros[j].description, ...bairros[j].texts].join(' ');
        
        const sim = jaccard(getTokens(fullTextA), getTokens(fullTextB));
        if (sim > highestSimilarity) {
            highestSimilarity = sim;
            mostSimilarPair = [bairros[i].name, bairros[j].name];
        }
    }
}

console.log(`Maior similaridade entre bairros: ${(highestSimilarity * 100).toFixed(1)}% entre ${mostSimilarPair?.[0]} e ${mostSimilarPair?.[1]}`);
if (highestSimilarity < 0.35) {
    console.log('[SUCESSO] Todos os bairros possuem conteúdo semântico altamente independente e original (< 35% de sobreposição vocabular).');
} else {
    console.log('[ALERTA] Sobreposição vocabular acima de 35% encontrada.');
}
