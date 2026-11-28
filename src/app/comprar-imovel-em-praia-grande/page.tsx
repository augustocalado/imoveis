import * as React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { Search, MapPin, CheckCircle2, ArrowRight, Building2, Wallet, ShieldCheck, Star, HelpCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CatalogClient from '@/components/CatalogClient';

export const metadata: Metadata = {
    title: 'Comprar Imóvel em Praia Grande SP | Guia Completo e Ofertas Exclusivas',
    description: 'Guia definitivo para comprar casa ou apartamento em Praia Grande SP. Dicas de bairros, documentação, financiamento bancário e as melhores oportunidades à venda.',
    alternates: {
        canonical: 'https://www.katiaeflavioimoveis.com.br/comprar-imovel-em-praia-grande',
    },
    openGraph: {
        title: 'Comprar Imóvel em Praia Grande | Kátia e Flávio Imóveis',
        description: 'Encontre o seu novo lar no litoral paulista. Guia completo de documentação, bairros e financiamento em Praia Grande SP.',
        url: 'https://www.katiaeflavioimoveis.com.br/comprar-imovel-em-praia-grande',
        siteName: 'Kátia e Flávio Imóveis',
        locale: 'pt_BR',
        type: 'article',
    },
};

const FAQ_ITEMS = [
    {
        question: 'Onde comprar casa ou apartamento em Praia Grande SP?',
        answer: 'Os bairros mais procurados para compra são Canto do Forte (alto padrão e gastronomia), Boqueirão (centro comercial e conveniência), Guilhermina e Aviação (modernidade e proximidade da praia), além de Vila Tupi e Vila Caiçara (excelentes para famílias e aposentadoria). A Kátia e Flávio Imóveis possui opções selecionadas em todos esses bairros.'
    },
    {
        question: 'A imobiliária Kátia e Flávio trabalha com aluguel de imóveis?',
        answer: 'Não. A Kátia e Flávio Imóveis é especializada exclusivamente na compra e venda de imóveis residenciais e comerciais (casas, apartamentos, coberturas e lançamentos) em Praia Grande SP, garantindo dedicação e foco total na assessoria ao comprador e ao vendedor.'
    },
    {
        question: 'Quanto custa em média comprar um imóvel em Praia Grande?',
        answer: 'Os valores variam conforme a localização e metragem: kitnets e apartamentos compactos partem de R$ 150.000 a R$ 250.000 em bairros residenciais; apartamentos de 2 dormitórios com varanda gourmet ficam entre R$ 350.000 e R$ 700.000; e coberturas ou imóveis de alto padrão no Canto do Forte e frente ao mar variam de R$ 800.000 até mais de R$ 2.500.000.'
    },
    {
        question: 'Como funciona o financiamento imobiliário e o uso do FGTS?',
        answer: 'É possível financiar até 80% do valor do imóvel através de bancos como Caixa Econômica Federal, Itaú, Bradesco e Santander. O saldo do FGTS pode ser utilizado como entrada ou amortização, desde que o comprador atenda aos requisitos do SFH. Nossa equipe cuida de toda a simulação e aprovação de crédito.'
    },
    {
        question: 'O que devo verificar antes de comprar um imóvel no litoral?',
        answer: 'É fundamental exigir a matrícula atualizada do imóvel, certidões negativas de débitos municipais (IPTU) e de condomínio, além de certidões pessoais dos proprietários. Comprar com uma imobiliária credenciada pelo CRECI, como a Kátia e Flávio Imóveis, assegura total blindagem jurídica.'
    },
    {
        question: 'Praia Grande é uma boa cidade para investimento imobiliário?',
        answer: 'Sim. Praia Grande é uma das cidades com maior crescimento populacional e valorização patrimonial do Estado de São Paulo. A infraestrutura de orla, ciclovias, iluminação e acessibilidade atrai novos moradores permanentes e gera forte demanda por revenda e valorização de capital.'
    }
];

export default function ComprarImovelPilar() {
    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": FAQ_ITEMS.map(item => ({
            "@type": "Question",
            "name": item.question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": item.answer
            }
        }))
    };

    const breadcrumbsSchema = {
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
                "name": "Guia de Compra de Imóveis em Praia Grande",
                "item": "https://www.katiaeflavioimoveis.com.br/comprar-imovel-em-praia-grande"
            }
        ]
    };

    return (
        <main className="min-h-screen bg-white">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
            />
            <Navbar />
            
            {/* Hero Section */}
            <section className="relative pt-40 pb-20 bg-[#1B263B] overflow-hidden">
                <div className="absolute inset-0 opacity-20">
                    <img 
                        src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1920" 
                        className="w-full h-full object-cover" 
                        alt="Imóveis à venda em Praia Grande SP"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-primary-900 to-transparent" />
                </div>
                
                <div className="max-w-7xl mx-auto px-6 relative z-10 text-center md:text-left">
                    <div className="inline-flex items-center gap-2 bg-accent/20 border border-white/10 text-white px-6 py-2 rounded-full font-bold text-[12px] uppercase tracking-widest mb-8">
                        <Star className="h-4 w-4 text-accent" /> Guia Exclusivo de Compra
                    </div>
                    <h1 className="text-5xl md:text-8xl font-black text-white leading-[0.9] tracking-tighter uppercase mb-8">
                        Comprar Imóvel em <br /><span className="text-accent underline">Praia Grande SP</span>
                    </h1>
                    <p className="text-xl md:text-2xl text-white/80 max-w-3xl font-medium leading-relaxed mb-12">
                        Tudo o que você precisa saber para realizar a compra do seu imóvel com segurança jurídica, inteligência financeira e assessoria de quem realmente conhece a cidade.
                    </p>
                    
                    <div className="flex flex-col md:flex-row gap-6">
                        <Link href="/imoveis" className="bg-accent text-white px-10 py-5 rounded-2xl font-black text-[12px] uppercase tracking-widest shadow-2xl hover:scale-105 transition-all flex items-center justify-center gap-3">
                            Ver Imóveis à Venda <ArrowRight className="h-5 w-5" />
                        </Link>
                        <a href="https://wa.me/5513997826694" target="_blank" rel="noopener noreferrer" className="bg-white/10 backdrop-blur-md text-white border border-white/20 px-10 py-5 rounded-2xl font-black text-[12px] uppercase tracking-widest hover:bg-white hover:text-primary-900 transition-all flex items-center justify-center gap-3">
                            Falar com um Corretor
                        </a>
                    </div>
                </div>
            </section>

            {/* Content Section 1: Por que PG? */}
            <section className="py-24 px-6">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                    <div className="relative">
                        <div className="aspect-square rounded-[60px] overflow-hidden shadow-3xl">
                            <img 
                                src="https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?q=80&w=1200" 
                                className="w-full h-full object-cover" 
                                alt="Praia Grande SP - Orla e Cidade"
                            />
                        </div>
                        <div className="absolute -bottom-10 -right-10 bg-white p-10 rounded-[40px] shadow-2xl border border-slate-50 hidden md:block">
                            <div className="text-4xl font-black text-primary-900 mb-1">100%</div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Foco em Vendas</div>
                        </div>
                    </div>
                    
                    <div className="space-y-8">
                        <div className="space-y-4">
                            <p className="text-accent font-bold text-[12px] uppercase tracking-[0.5em]">Mercado Imobiliário Local</p>
                            <h2 className="text-4xl md:text-6xl font-black text-primary-900 tracking-tighter uppercase leading-none">
                                Por que comprar em <br />Praia Grande?
                            </h2>
                        </div>
                        
                        <div className="text-base md:text-lg text-slate-500 leading-relaxed font-medium space-y-6">
                            <p>
                                Praia Grande é hoje a cidade com maior dinamismo imobiliário da Baixada Santista. Com mais de 22 km de orla urbanizada com ciclovia contínua, infraestrutura completa de saneamento, iluminação em LED e monitoramento por câmeras, a cidade combina o clima de praia com a praticidade de uma grande metrópole.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                                {[
                                    'Valorização Constante',
                                    'Infraestrutura Completa',
                                    'Qualidade de Vida',
                                    'Segurança Jurídica',
                                    'Lazer o Ano Todo',
                                    'Excelente Custo-Benefício'
                                ].map((item) => (
                                    <div key={item} className="flex items-center gap-3">
                                        <CheckCircle2 className="h-5 w-5 text-[#10b981]" />
                                        <span className="font-bold text-primary-900 text-sm uppercase tracking-tight">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Documentation Hub */}
            <section className="py-24 bg-slate-50 border-y border-slate-100 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16 space-y-3">
                        <h2 className="text-3xl md:text-5xl font-black text-primary-900 tracking-tighter uppercase leading-none">Documentação Necessária para Compra</h2>
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">O que você precisa para uma negociação transparente e segura</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            {
                                icon: <ShieldCheck className="h-8 w-8 text-accent" />,
                                title: 'Documentos dos Compradores',
                                desc: 'RG, CPF, Comprovante de Residência recente e Certidão de Estado Civil (Nascimento ou Casamento com pacto antenupcial, se houver).'
                            },
                            {
                                icon: <Building2 className="h-8 w-8 text-accent" />,
                                title: 'Certidões do Imóvel',
                                desc: 'Matrícula atualizada no Cartório de Registro de Imóveis de Praia Grande com Certidão de Ônus Reais e Certidões Negativas de Débitos Municipais.'
                            },
                            {
                                icon: <Wallet className="h-8 w-8 text-accent" />,
                                title: 'Análise de Financiamento',
                                desc: 'Comprovantes de renda dos últimos 3 meses (holerites ou IRPF completo com recibo de entrega) para simulação bancária imediata.'
                            }
                        ].map((doc, i) => (
                            <div key={i} className="bg-white p-10 rounded-[40px] border border-slate-100 shadow-sm hover:shadow-xl transition-all">
                                <div className="mb-6">{doc.icon}</div>
                                <h3 className="text-xl font-black text-primary-900 uppercase tracking-tighter mb-3">{doc.title}</h3>
                                <p className="text-slate-500 font-medium leading-relaxed text-sm">{doc.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Seção FAQ Otimizada para Motores de Busca e Inteligência Artificial (GEO/AEO) */}
            <section className="py-24 px-6 bg-white">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16 space-y-4">
                        <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/20 text-accent px-5 py-2 rounded-full font-bold text-xs uppercase tracking-widest">
                            <HelpCircle className="h-4 w-4" /> Perguntas Frequentes
                        </div>
                        <h2 className="text-3xl md:text-5xl font-black text-primary-900 tracking-tight uppercase">
                            Dúvidas sobre a compra de imóveis em Praia Grande
                        </h2>
                        <p className="text-slate-400 font-medium text-base max-w-2xl mx-auto">
                            Respostas diretas e esclarecedoras para ajudar você a tomar a melhor decisão.
                        </p>
                    </div>

                    <div className="space-y-6">
                        {FAQ_ITEMS.map((item, i) => (
                            <div key={i} className="bg-slate-50 border border-slate-200/80 p-8 rounded-3xl hover:border-accent/40 transition-all">
                                <h3 className="text-lg md:text-xl font-black text-primary-900 mb-3 flex items-start gap-3">
                                    <span className="text-accent font-black">Q:</span>
                                    <span>{item.question}</span>
                                </h3>
                                <p className="text-slate-600 font-medium leading-relaxed pl-7 text-sm md:text-base">
                                    {item.answer}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Satellite Content Links (Related) */}
            <section className="py-20 px-6">
                <div className="max-w-7xl mx-auto bg-primary-900 rounded-[50px] p-10 md:p-20 relative overflow-hidden">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
                        <div className="space-y-6">
                            <h2 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase leading-tight">
                                Explore Mais Guias e <br /><span className="text-accent underline">Bairros de Praia Grande</span>
                            </h2>
                            <p className="text-white/70 text-base font-medium">Aprofunde seu conhecimento com informações detalhadas sobre financiamento, investimento e as particularidades de cada região da cidade.</p>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-3">
                            {[
                                { title: 'Financiamento Imobiliário Caixa e Bancos', href: '/financiamento-imobiliario-praia-grande' },
                                { title: 'Guia de Bairros de Praia Grande', href: '/bairros' },
                                { title: 'Investimento Imobiliário no Litoral', href: '/investimento-imobiliario-praia-grande' },
                                { title: 'Apartamentos Frente ao Mar', href: '/apartamento-frente-mar-praia-grande' },
                            ].map((link, i) => (
                                <Link 
                                    key={i} 
                                    href={link.href}
                                    className="group bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center justify-between hover:bg-white hover:text-primary-900 transition-all"
                                >
                                    <span className="font-black uppercase tracking-widest text-xs">{link.title}</span>
                                    <ArrowRight className="h-4 w-4 text-accent group-hover:translate-x-1 transition-all" />
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Catalog Preview */}
            <section className="py-20">
                <div className="max-w-7xl mx-auto px-6 text-center">
                    <div className="inline-flex items-center gap-2 text-accent font-black text-[12px] uppercase tracking-[0.4em] mb-4">
                        Catálogo em Destaque
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black text-primary-900 tracking-tighter uppercase leading-none mb-16">
                        Oportunidades à <span className="text-accent">Venda</span>
                    </h2>
                    
                    <CatalogClient />
                </div>
            </section>

            <Footer />
        </main>
    );
}
