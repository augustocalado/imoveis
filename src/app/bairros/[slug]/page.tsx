import * as React from 'react';
import { Metadata } from 'next';
import { MapPin, CheckCircle2, Star, ArrowRight, Building2, TrendingUp, Waves, ShoppingBag, ShieldCheck, Home, Trees, Compass } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CatalogClient from '@/components/CatalogClient';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const revalidate = 86400;

interface NeighborhoodInfo {
    name: string;
    title: string;
    description: string;
    heroImg: string;
    subtopics: {
        iconName: string;
        title: string;
        text: string;
    }[];
}

const NEIGHBORHOOD_CONTENT: Record<string, NeighborhoodInfo> = {
    'canto-do-forte': {
        name: 'Canto do Forte',
        title: 'Imóveis no Canto do Forte | O Bairro Mais Nobre de Praia Grande SP',
        description: 'Encontre apartamentos de alto padrão e coberturas no Canto do Forte em Praia Grande. Segurança, sofisticação gastronômica e proximidade com a Fortaleza de Itaipu.',
        heroImg: 'https://images.unsplash.com/photo-1444676632488-26a136c45b9b?q=80&w=1200',
        subtopics: [
            { iconName: 'Star', title: 'O Metro Quadrado Mais Valorizado', text: 'O Canto do Forte é a região mais nobre e desejada de Praia Grande, com valorização constante, arborização e residenciais de altíssimo padrão.' },
            { iconName: 'Building2', title: 'Empreendimentos Exclusivos', text: 'Prédios modernos com áreas de lazer completas, piscinas aquecidas, varandas gourmet com vista para o mar e acabamento de primeira linha.' },
            { iconName: 'ShieldCheck', title: 'Polo Gastronômico e Segurança', text: 'Famoso pela Avenida Marechal Mallet, reúne os melhores restaurantes, bares, bistrôs da Baixada Santista e um ambiente extremamente seguro para a família.' }
        ]
    },
    'boqueirao': {
        name: 'Boqueirão',
        title: 'Imóveis no Boqueirão | Centro Comercial e Lazer em Praia Grande SP',
        description: 'Comprar apartamento no Boqueirão em Praia Grande. Infraestrutura completa de comércio, bancos, clínicas, escolas e fácil acesso à praia com feirinha de artesanato.',
        heroImg: 'https://images.unsplash.com/photo-1464933058529-0af70acec40c?q=80&w=1200',
        subtopics: [
            { iconName: 'ShoppingBag', title: 'Faça Tudo a Pé com Comércio Completo', text: 'No Boqueirão estão os principais bancos, lojas, farmácias, supermercados e hospitais da cidade, proporcionando conveniência total no dia a dia.' },
            { iconName: 'TrendingUp', title: 'Mobilidade Urbana e Acesso Rápido', text: 'Localização estratégica de entrada da cidade com acesso facilitado à Rodovia dos Imigrantes e transporte público integrado.' },
            { iconName: 'Star', title: 'Excelente Liquidez e Rentabilidade', text: 'A alta procura constante faz do Boqueirão o bairro mais tradicional e seguro para moradia e investidores focados em valorização patrimonial.' }
        ]
    },
    'guilhermina': {
        name: 'Guilhermina',
        title: 'Imóveis à Venda na Guilhermina | Praia, Lazer e Modernidade em PG',
        description: 'Apartamentos e coberturas à venda na Vila Guilhermina em Praia Grande SP. Orla revitalizada, feira de artesanato gastronômica, ciclovia e excelente qualidade de vida.',
        heroImg: 'https://images.unsplash.com/photo-1519046464350-3e28aa4ff0f1?q=80&w=1200',
        subtopics: [
            { iconName: 'Star', title: 'Equilíbrio Entre Tranquilidade e Serviços', text: 'A Vila Guilhermina une uma orla espetacular com ciclovias, quiosques modernos e comércio forte na Avenida Costa e Silva e Avenida Brasil.' },
            { iconName: 'Waves', title: 'Apartamentos Modernos Perto da Praia', text: 'Empreendimentos modernos a poucas quadras da faixa de areia, com opções de 1 a 3 dormitórios com varanda gourmet e lazer completo.' },
            { iconName: 'TrendingUp', title: 'Constante Crescimento e Valorização', text: 'Um dos bairros que mais recebeu investimentos e modernizações imobiliárias nos últimos anos em Praia Grande, atraindo famílias e novos moradores.' }
        ]
    },
    'aviacao': {
        name: 'Aviação',
        title: 'Imóveis no Bairro Aviação | Vista Mar e Lazer em Praia Grande SP',
        description: 'Imóveis à venda no bairro Aviação em Praia Grande. Bairro nobre com orla ampla, prédios modernos frente mar e proximidade com o tradicional Aeroclube.',
        heroImg: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1200',
        subtopics: [
            { iconName: 'Waves', title: 'Orla Ampla e Prédios Frente ao Mar', text: 'A orla do bairro Aviação se destaca pelo visual limpo e calçadão espaçoso, sendo o local preferido para quem busca acordar de frente para o mar.' },
            { iconName: 'Building2', title: 'Condomínios Clube Modernos', text: 'Grande concentração de edifícios novos com lazer de resort: piscinas, academias completas, salões de festas e portaria 24 horas.' },
            { iconName: 'Compass', title: 'Bairro Tradicional e Sossegado', text: 'Com o histórico Aeroclube de Praia Grande, o bairro preserva uma atmosfera agradável, residencial e muito procurada por famílias paulistanas.' }
        ]
    },
    'vila-tupi': {
        name: 'Vila Tupi',
        title: 'Imóveis na Vila Tupi | Praia Familiar e Ótima Infraestrutura em PG',
        description: 'Apartamentos e casas à venda na Vila Tupi em Praia Grande SP. Bairro tradicional com padarias renomadas, supermercados e excelente convivência familiar.',
        heroImg: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1200',
        subtopics: [
            { iconName: 'Home', title: 'Ambiente Residencial e Acolhedor', text: 'A Vila Tupi é conhecida pela receptividade familiar, ruas planas bem iluminadas e segurança para caminhadas a qualquer hora.' },
            { iconName: 'ShoppingBag', title: 'Comércio Forte na Av. Presidente Kennedy', text: 'Supermercados, farmácias, padarias tradicionais e escolas próximas garantem que você resolva tudo sem precisar usar carro.' },
            { iconName: 'Waves', title: 'Excelente Custo-Benefício à Beira-Mar', text: 'Opções de apartamentos de 1 e 2 dormitórios com preços justos e excelente valorização para compra com financiamento bancário.' }
        ]
    },
    'ocian': {
        name: 'Ocian',
        title: 'Imóveis na Cidade Ocian | Tradição, Comércio e Praia em Praia Grande',
        description: 'Comprar apartamento ou casa na Ocian em Praia Grande SP. Centro comercial tradicional, estátua de Netuno, feiras e ótimas oportunidades de investimento.',
        heroImg: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?q=80&w=1200',
        subtopics: [
            { iconName: 'ShoppingBag', title: 'Calçadão Comercial Vibrante', text: 'A Cidade Ocian conta com um comércio vibrante durante todo o ano, com galerias, lojas e restaurantes que atendem moradores e turistas.' },
            { iconName: 'Star', title: 'Pontos Turísticos e Orla Viva', text: 'A praça central com a estátua de Netuno e as feirinhas de artesanato tornam o lazer à beira-mar convidativo para todas as idades.' },
            { iconName: 'TrendingUp', title: 'Oportunidades em Lançamentos e Reformados', text: 'Grande oferta de kitnets e apartamentos de 1 e 2 dormitórios com facilidade de entrada e financiamento direto ou bancário.' }
        ]
    },
    'caicara': {
        name: 'Vila Caiçara',
        title: 'Imóveis na Vila Caiçara | Tranquilidade, Feirinha e Lazer em Praia Grande',
        description: 'Encontre casas e apartamentos na Vila Caiçara em Praia Grande SP. Bairro arborizado com praça central, feira artesanal e clima de veraneio o ano todo.',
        heroImg: 'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?q=80&w=1200',
        subtopics: [
            { iconName: 'TrendingUp', title: 'Ideal para Lazer em Família ou Aposentadoria', text: 'A atmosfera serena da Vila Caiçara é a escolha número um para quem deseja sossego, segurança e contato com o mar na Baixada Santista.' },
            { iconName: 'Waves', title: 'Praça de Eventos e Feira de Artesanato', text: 'Um dos pontos mais charmosos do litoral paulista, com quiosques gastronômicos, artesanato e diversão aos fins de semana.' },
            { iconName: 'CheckCircle2', title: 'Crescimento com Empreendimentos Modernos', text: 'Novos edifícios com varanda gourmet e lazer completo integrados à tranquilidade das ruas residenciais do bairro.' }
        ]
    },
    'maracana': {
        name: 'Maracanã',
        title: 'Imóveis no Maracanã | Excelente Custo-Benefício em Praia Grande SP',
        description: 'Casas e apartamentos à venda no Maracanã em Praia Grande SP. Bairro residencial com fácil acesso às principais vias, comércios locais e praias tranquilas.',
        heroImg: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1200',
        subtopics: [
            { iconName: 'Home', title: 'Preços Acessíveis e Boas Metragens', text: 'O Maracanã oferece casas isoladas, sobrados em condomínio e apartamentos com metragem generosa a valores muito competitivos.' },
            { iconName: 'CheckCircle2', title: 'Bairro Tranquilo e Estruturado', text: 'Conta com escolas, postos de saúde, mercados de bairro e transporte urbano ágil, ideal para moradia permanente.' },
            { iconName: 'Compass', title: 'Fácil Acesso à Rodovia Padre Manoel da Nóbrega', text: 'Mobilidade estratégica para quem transita entre Praia Grande, São Vicente, Santos e municípios vizinhos do Litoral Sul.' }
        ]
    },
    'mirim': {
        name: 'Mirim',
        title: 'Imóveis na Nova Mirim | Polo Cívico e Desenvolvimento em Praia Grande',
        description: 'Imóveis à venda na Mirim em Praia Grande SP. Próximo à Prefeitura, Rodoviária Tude Bastos/Terminal Tático e áreas de expansão comercial e residencial.',
        heroImg: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200',
        subtopics: [
            { iconName: 'Building2', title: 'Centro Cívico e Administrativo', text: 'A região abriga órgãos públicos, Terminal Rodoviário e serviços essenciais, garantindo agilidade no cotidiano.' },
            { iconName: 'TrendingUp', title: 'Grande Potencial de Expansão', text: 'O bairro é alvo de investimentos constantes em pavimentação, comércios atacadistas e novos residenciais planejados.' },
            { iconName: 'Home', title: 'Casas e Sobrados com Condições Especiais', text: 'Grande disponibilidade de casas com financiamento Caixa e parcelas acessíveis para conquistar a casa própria.' }
        ]
    },
    'real': {
        name: 'Real',
        title: 'Imóveis no Balneário Real | Sossego e Qualidade de Vida em Praia Grande',
        description: 'Apartamentos e casas à venda no Balneário Real em Praia Grande SP. Região residencial tranquila entre o mar e a serra, com praias limpas e arborizadas.',
        heroImg: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1200',
        subtopics: [
            { iconName: 'Waves', title: 'Praias Preservadas e Arborizadas', text: 'Faixa de areia limpa, ciclovia plana e clima fresco para quem aprecia caminhadas matinais e contato com a natureza.' },
            { iconName: 'Home', title: 'Perfil Residencial de Baixa Densidade', text: 'Menos movimentação turística agressiva, garantindo silêncio e segurança para descansar em qualquer época do ano.' },
            { iconName: 'CheckCircle2', title: 'Excelente Custo-Benefício', text: 'Oportunidades em casas com quintal, espaço para churrasqueira e condomínios com baixo custo de manutenção.' }
        ]
    },
    'florida': {
        name: 'Flórida',
        title: 'Imóveis no Balneário Flórida | Exclusividade Residencial em Praia Grande',
        description: 'Casas de alto padrão e sobrados no Balneário Flórida em Praia Grande SP. Bairro nobre e tranquilo no Litoral Sul com ruas arborizadas e praias preservadas.',
        heroImg: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1200',
        subtopics: [
            { iconName: 'Trees', title: 'Casas com Terrenos Grandes e Quintal', text: 'Um dos poucos bairros do litoral com predominância de belas casas térreas e sobrados com piscina e amplas áreas verdes.' },
            { iconName: 'ShieldCheck', title: 'Tranquilidade e Privacidade', text: 'Bairro estritamente residencial, procurado por quem busca fugir do tráfego urbano e viver com privacidade à beira-mar.' },
            { iconName: 'Star', title: 'Refúgio de Férias e Moradia Sossegada', text: 'Excelente para descanso em família, aposentadoria com conforto ou casa de praia definitiva com segurança.' }
        ]
    },
    'solemar': {
        name: 'Solemar',
        title: 'Imóveis em Solemar | Praia Limpa e Natureza no Extremo Sul de PG',
        description: 'Comprar imóvel em Solemar, Praia Grande SP. O bairro mais ao sul da cidade, próximo à serra, com praias calmas, orla arborizada e ambiente familiar.',
        heroImg: 'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?q=80&w=1200',
        subtopics: [
            { iconName: 'Trees', title: 'Encontro da Mata com o Mar', text: 'Ar puro, vista privilegiada da serra e ciclovia moderna ao longo de uma das praias mais limpas da Baixada Santista.' },
            { iconName: 'Home', title: 'Casas Aconchegantes e Espaçosas', text: 'Casas individuais com churrasqueira, quintal amplo e distância confortável da praia para relaxar com a família.' },
            { iconName: 'CheckCircle2', title: 'Investimento Acessível no Litoral', text: 'Valores por metro quadrado bastante convidativos, facilitando a aquisição de um imóvel de veraneio próprio.' }
        ]
    },
    'quietude': {
        name: 'Quietude',
        title: 'Imóveis no Bairro Quietude | Bairro Residencial em Praia Grande SP',
        description: 'Casas e sobrados à venda no bairro Quietude em Praia Grande SP. Região consolidada com escolas, comércios locais e transporte fácil.',
        heroImg: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1200',
        subtopics: [
            { iconName: 'Home', title: 'Forte Perfil Familiar e Residencial', text: 'Ruas residenciais pavimentadas com vizinhança fixa, feiras livres e vida comunitária ativa.' },
            { iconName: 'ShoppingBag', title: 'Serviços e Comércios Próximos', text: 'Comércio variado nas proximidades da Avenida Ministro Marcos Freire, oferecendo mercados, oficinas e padarias.' },
            { iconName: 'CheckCircle2', title: 'Oportunidades com Financiamento Bancário', text: 'Casas e sobrados prontos para morar com documentação regularizada e possibilidade de uso do FGTS.' }
        ]
    }
};

const getIcon = (name: string) => {
    switch (name) {
        case 'Star': return <Star className="h-6 w-6 text-accent" />;
        case 'Building2': return <Building2 className="h-6 w-6 text-accent" />;
        case 'ShieldCheck': return <ShieldCheck className="h-6 w-6 text-accent" />;
        case 'ShoppingBag': return <ShoppingBag className="h-6 w-6 text-accent" />;
        case 'TrendingUp': return <TrendingUp className="h-6 w-6 text-accent" />;
        case 'Waves': return <Waves className="h-6 w-6 text-accent" />;
        case 'Home': return <Home className="h-6 w-6 text-accent" />;
        case 'Trees': return <Trees className="h-6 w-6 text-accent" />;
        case 'Compass': return <Compass className="h-6 w-6 text-accent" />;
        default: return <CheckCircle2 className="h-6 w-6 text-accent" />;
    }
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const content = NEIGHBORHOOD_CONTENT[slug];
    
    if (!content) {
        return { 
            title: 'Bairro em Praia Grande SP | Kátia e Flávio Imóveis',
            description: 'Confira os melhores imóveis à venda nos bairros de Praia Grande SP com a Kátia e Flávio Imóveis.'
        };
    }

    const pageUrl = `https://www.katiaeflavioimoveis.com.br/bairros/${slug}`;

    return {
        title: content.title,
        description: content.description,
        alternates: {
            canonical: pageUrl,
        },
        openGraph: {
            title: content.title,
            description: content.description,
            url: pageUrl,
            siteName: 'Kátia e Flávio Imóveis',
            images: [
                {
                    url: content.heroImg,
                    width: 1200,
                    height: 630,
                    alt: `Bairro ${content.name} em Praia Grande SP`,
                }
            ],
            locale: 'pt_BR',
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image',
            title: content.title,
            description: content.description,
            images: [content.heroImg],
        }
    };
}

export default async function NeighborhoodPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const content = NEIGHBORHOOD_CONTENT[slug];

    if (!content) notFound();

    const pageUrl = `https://www.katiaeflavioimoveis.com.br/bairros/${slug}`;

    // Schema.org City / Place
    const placeSchema = {
        "@context": "https://schema.org",
        "@type": "Place",
        "name": `${content.name}, Praia Grande, SP`,
        "description": content.description,
        "url": pageUrl,
        "address": {
            "@type": "PostalAddress",
            "addressLocality": "Praia Grande",
            "addressRegion": "SP",
            "addressCountry": "BR",
            "streetAddress": content.name
        },
        "containedInPlace": {
            "@type": "City",
            "name": "Praia Grande",
            "sameAs": "https://pt.wikipedia.org/wiki/Praia_Grande_(S%C3%A3o_Paulo)"
        }
    };

    // Breadcrumbs Schema
    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": 1,
                "name": "Início",
                "item": "https://www.katiaeflavioimoveis.com.br"
            },
            {
                "@type": "ListItem",
                "position": 2,
                "name": "Bairros de Praia Grande",
                "item": "https://www.katiaeflavioimoveis.com.br/bairros"
            },
            {
                "@type": "ListItem",
                "position": 3,
                "name": content.name,
                "item": pageUrl
            }
        ]
    };

    return (
        <main className="min-h-screen bg-white">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(placeSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            <Navbar />
            
            {/* Hero Section */}
            <section className="relative pt-40 pb-20 bg-primary-900 overflow-hidden">
                <div className="absolute inset-0 opacity-30">
                    <img src={content.heroImg} className="w-full h-full object-cover" alt={`Bairro ${content.name} em Praia Grande SP`} />
                    <div className="absolute inset-0 bg-gradient-to-b from-primary-900 via-primary-900/40 to-white" />
                </div>
                
                <div className="max-w-7xl mx-auto px-6 relative z-10">
                    {/* Breadcrumbs visíveis */}
                    <nav aria-label="Navegação estrutural" className="flex items-center gap-2 text-xs font-bold text-white/60 mb-6 uppercase tracking-wider">
                        <Link href="/" className="hover:text-accent transition-colors">Início</Link>
                        <span>/</span>
                        <Link href="/bairros" className="hover:text-accent transition-colors">Bairros</Link>
                        <span>/</span>
                        <span className="text-accent">{content.name}</span>
                    </nav>

                    <div className="inline-flex items-center gap-2 text-accent font-black text-[10px] uppercase tracking-[0.4em] mb-4">
                        <MapPin className="h-4 w-4" /> Bairros de Praia Grande SP
                    </div>
                    <h1 className="text-4xl md:text-7xl font-black text-white leading-none tracking-tighter uppercase mb-6">
                        Imóveis no <br /><span className="text-accent underline">{content.name}</span>
                    </h1>
                    <p className="text-xl text-white/80 max-w-3xl font-medium leading-relaxed mb-8">
                        {content.description}
                    </p>
                    <div className="flex flex-wrap gap-4">
                        <Link href={`/imoveis?neighborhood=${encodeURIComponent(content.name)}`} className="bg-accent hover:bg-accent/90 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all">
                            Ver Imóveis Disponíveis
                        </Link>
                        <a href="https://wa.me/5513997826694" target="_blank" rel="noopener noreferrer" className="bg-white/10 hover:bg-white hover:text-primary-900 text-white border border-white/20 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all">
                            Consultor Especialista
                        </a>
                    </div>
                </div>
            </section>

            {/* Subtopics Clusters */}
            <section className="py-24 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                        <p className="text-accent font-black text-xs uppercase tracking-[0.3em]">Perfil do Bairro</p>
                        <h2 className="text-3xl md:text-5xl font-black text-primary-900 tracking-tight uppercase">Por que morar no {content.name}?</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {content.subtopics.map((topic, i: number) => (
                            <div key={i} className="bg-slate-50 p-10 rounded-[40px] border border-slate-100 hover:shadow-xl transition-all group">
                                <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-8 group-hover:bg-accent group-hover:text-white transition-all">
                                    {getIcon(topic.iconName)}
                                </div>
                                <h3 className="text-xl font-black text-primary-900 uppercase tracking-tighter mb-3">{topic.title}</h3>
                                <p className="text-slate-500 font-medium leading-relaxed text-sm">{topic.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Property Showcase specifically for this neighborhood */}
            <section className="py-24 bg-slate-50/60 border-t border-slate-100">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
                        <div>
                            <p className="text-accent font-black text-[10px] uppercase tracking-[0.4em] mb-2">Oportunidades à Venda</p>
                            <h2 className="text-3xl md:text-5xl font-black text-primary-900 tracking-tighter uppercase leading-none">
                                Imóveis no <span className="text-accent italic">{content.name}</span>
                            </h2>
                        </div>
                        <Link href={`/imoveis?neighborhood=${encodeURIComponent(content.name)}`} className="bg-primary-900 hover:bg-primary-800 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all">
                            Ver Todos no {content.name}
                        </Link>
                    </div>
                    
                    {/* Catalog client pre-filtered by neighborhood */}
                    <div>
                         <CatalogClient />
                    </div>
                </div>
            </section>

            {/* Outros Bairros Recomendados (Links Internos) */}
            <section className="py-20 px-6 border-t border-slate-100">
                <div className="max-w-7xl mx-auto">
                    <h3 className="text-xs font-black uppercase tracking-[0.3em] text-slate-400 mb-8 text-center">Explore Outros Bairros em Praia Grande SP</h3>
                    <div className="flex flex-wrap justify-center gap-3">
                        {Object.entries(NEIGHBORHOOD_CONTENT)
                            .filter(([nSlug]) => nSlug !== slug)
                            .map(([nSlug, nData]) => (
                                <Link
                                    key={nSlug}
                                    href={`/bairros/${nSlug}`}
                                    className="bg-white border border-slate-200 hover:border-accent hover:text-accent px-5 py-2.5 rounded-full text-xs font-bold text-slate-600 transition-all shadow-sm"
                                >
                                    {nData.name}
                                </Link>
                            ))}
                    </div>
                </div>
            </section>

            {/* FAQ/Contact CTA for the Neighborhood */}
            <section className="py-24 text-center px-6">
                <div className="max-w-4xl mx-auto bg-primary-900 rounded-[60px] p-10 md:p-24 relative overflow-hidden">
                    <div className="relative z-10 space-y-8">
                        <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter leading-tight">
                            Quer encontrar seu imóvel no <span className="text-accent">{content.name}?</span>
                        </h2>
                        <p className="text-white/60 font-medium text-base max-w-xl mx-auto">
                            Nossa equipe é especializada em Praia Grande e conhece cada detalhe do {content.name}. Converse com um corretor agora mesmo.
                        </p>
                        <div className="flex justify-center flex-wrap gap-4 pt-4">
                            <a href="https://wa.me/5513997826694" target="_blank" rel="noopener noreferrer" className="bg-[#25d366] hover:bg-[#20bd5a] text-white px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-3 shadow-xl">
                                Falar no WhatsApp <ArrowRight className="h-4 w-4" />
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            <Footer />
        </main>
    );
}
