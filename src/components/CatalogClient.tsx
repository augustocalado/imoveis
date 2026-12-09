'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import { getSiteSettingsClient } from '@/lib/settings-client';
import Footer from '@/components/Footer';
import {
    MapPin, Bed, Maximize2, Loader2, Building2, LayoutGrid, List, X
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import GlobalSearch from './GlobalSearch';
import PropertyCard from '@/components/PropertyCard';
import { normalizeCardProperty } from '@/lib/property-columns';

function CatalogResults() {
    const searchParams = useSearchParams();
    const [properties, setProperties] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [filter, setFilter] = useState<'todos' | 'venda' | 'aluguel'>('todos');
    const [isVideoOpen, setIsVideoOpen] = useState(false);
    const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
    const [specs, setSpecs] = useState<any[]>([]);
    const requestId = useRef(0);

    const PAGE_SIZE = 36;

    /**
     * A consulta agora passa por `/api/properties`, que é cacheada no CDN.
     * Antes cada visitante/filtro consultava o Supabase direto.
     */
    const buildUrl = (from: number) => {
        const params = new URLSearchParams(searchParams.toString());
        if (filter !== 'todos') params.set('type', filter);
        params.set('from', String(from));
        params.set('to', String(from + PAGE_SIZE));
        return `/api/properties?${params.toString()}`;
    };

    const fetchProperties = async () => {
        const currentRequest = ++requestId.current;
        setIsLoading(true);

        // Busca PAGE_SIZE + 1 para saber se existe próxima página sem
        // executar um COUNT(*) extra a cada carregamento.
        try {
            const res = await fetch(buildUrl(0));
            const payload = await res.json();
            if (currentRequest !== requestId.current) return;

            const rawList = payload?.data || [];
            setProperties(rawList.slice(0, PAGE_SIZE).map(normalizeCardProperty));
            setHasMore(rawList.length > PAGE_SIZE);
        } catch (err) {
            console.error("Search Error:", err);
            setProperties([]);
            setHasMore(false);
        }
        setIsLoading(false);

        // Configurações vêm do cache compartilhado (1 consulta por sessão/janela),
        // em vez de uma nova consulta a cada busca.
        const settings = await getSiteSettingsClient();
        if (currentRequest !== requestId.current) return;

        if (settings.property_specs) setSpecs(settings.property_specs);
        else setSpecs([
            { id: 'area', label: 'Área', field: 'area', icon: 'Maximize2', suffix: 'm²' },
            { id: 'rooms', label: 'Dorm', field: 'rooms', icon: 'Bed' },
            { id: 'suites', label: 'Suítes', field: 'suites', icon: 'BedDouble' },
            { id: 'bathrooms', label: 'Banheiros', field: 'bathrooms', icon: 'Bath' },
            { id: 'parking', label: 'Vagas', field: 'parking_spaces', icon: 'Car' }
        ]);
    };

    const loadMore = async () => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);

        const currentRequest = requestId.current;
        const from = properties.length;

        try {
            const res = await fetch(buildUrl(from));
            const payload = await res.json();
            if (currentRequest !== requestId.current) {
                setIsLoadingMore(false);
                return;
            }

            const rawBatch = payload?.data || [];
            const nextBatch = rawBatch.slice(0, PAGE_SIZE).map(normalizeCardProperty);
            setProperties(prev => [...prev, ...nextBatch]);
            setHasMore(rawBatch.length > PAGE_SIZE);
        } catch (err) {
            console.error("Load More Error:", err);
        }
        setIsLoadingMore(false);
    };

    useEffect(() => {
        fetchProperties();
    }, [filter, searchParams.toString()]);

    return (
        <main className="min-h-screen bg-slate-50">
            {/* Hero Section com o Card de Busca no lado esquerdo */}
            <div className="bg-[#1B263B] text-white pt-36 sm:pt-40 pb-20 sm:pb-24 relative overflow-hidden">
                {/* Background glow effects */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-accent/20 rounded-full blur-[150px] -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-primary-800/40 rounded-full blur-[130px] translate-y-1/2 -translate-x-1/2" />
                
                <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
                    <nav className="flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-white/50 mb-8 uppercase">
                        <Link href="/" className="hover:text-accent transition-colors">Home</Link>
                        <span>/</span>
                        <span className="text-accent">Catálogo de Imóveis</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                        {/* LADO ESQUERDO: Retângulo Card de Busca */}
                        <div className="w-full lg:col-span-5 order-2 lg:order-1 relative z-20">
                            <div className="bg-[#151D2A]/95 backdrop-blur-2xl p-6 sm:p-7 border border-white/20 rounded-[36px] shadow-2xl shadow-black/60">
                                <Suspense fallback={null}>
                                    <GlobalSearch variant="card" />
                                </Suspense>
                            </div>
                        </div>

                        {/* LADO DIREITO: Título, Descrição e Filtros Rápidos */}
                        <div className="w-full lg:col-span-7 order-1 lg:order-2 space-y-6 lg:space-y-8 lg:pt-4">
                            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 text-white px-5 py-2.5 rounded-full font-bold text-[11px] sm:text-[12px] tracking-[0.2em] shadow-xl uppercase">
                                <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                                Curadoria Exclusiva na Praia Grande
                            </div>

                            <div className="space-y-4">
                                <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black text-white tracking-tight leading-[1.05] animate-in fade-in duration-700">
                                    {searchParams.toString() ? 'Resultados da ' : 'Portfólio de '}
                                    <br className="hidden sm:inline" />
                                    <span className="text-accent underline decoration-white/20">
                                        {searchParams.toString() ? 'Busca' : 'Imóveis'}
                                    </span>
                                </h1>
                                <p className="text-white/70 text-base sm:text-lg lg:text-xl font-medium max-w-xl leading-relaxed">
                                    {searchParams.toString() 
                                        ? 'Encontramos as melhores oportunidades alinhadas com as suas preferências.' 
                                        : 'Descubra os melhores imóveis selecionados a dedo em Praia Grande. Onde o conforto e sofisticação encontram o seu novo endereço.'}
                                </p>
                            </div>

                            {/* Botões de Filtro Rápido */}
                            <div className="flex flex-wrap gap-3 pt-2">
                                {['todos', 'venda', 'aluguel'].map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setFilter(t as any)}
                                        className={clsx(
                                            "px-7 py-3.5 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] transition-all border",
                                            filter === t 
                                                ? "bg-accent border-accent text-white shadow-xl shadow-accent/25 scale-105" 
                                                : "bg-white/10 border-white/15 text-white/80 hover:bg-white/20 hover:text-white"
                                        )}
                                    >
                                        {t === 'todos' ? 'Ver Tudo' : t === 'venda' ? 'Comprar' : 'Alugar'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Results Grid */}
            <section className="max-w-7xl mx-auto px-6 py-24">
                <div className="flex flex-col md:flex-row items-end justify-between gap-8 mb-16 px-4">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="h-2 w-10 bg-accent rounded-full" />
                            <span className="text-[10px] md:text-[12px] font-black text-slate-400 tracking-[0.4em] uppercase">
                                {properties.length} Imóveis Encontrados
                            </span>
                        </div>
                        <h2 className="text-4xl md:text-6xl font-black text-primary-900 leading-none tracking-tighter uppercase">
                            Catálogo de <span className="text-accent italic">Elite</span>
                        </h2>
                    </div>
                    <div className="hidden md:flex items-center gap-4 text-slate-300 bg-white p-3 rounded-2xl shadow-sm border border-slate-50">
                         <LayoutGrid className="h-5 w-5 text-accent" />
                         <div className="w-px h-4 bg-slate-100" />
                         <List className="h-5 w-5 hover:text-accent transition-colors cursor-pointer" />
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-40 gap-8">
                        <Loader2 className="h-16 w-16 text-accent animate-spin" />
                        <p className="text-slate-400 font-bold tracking-[0.4em] text-[10px] uppercase">Organizando o Catálogo...</p>
                    </div>
                ) : properties.length === 0 ? (
                    <div className="text-center py-40 space-y-6">
                        <Building2 className="h-20 w-20 text-slate-200 mx-auto" />
                        <h3 className="text-2xl font-black text-primary-900 tracking-tighter">Nenhum imóvel disponível para esta categoria</h3>
                        <p className="text-slate-400 font-bold text-sm uppercase">Tente alterar o filtro ou veja todos os imóveis.</p>
                        <button onClick={() => setFilter('todos')} className="text-accent font-black text-[12px] uppercase tracking-widest border-b-2 border-accent pb-1">Ver tudo</button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {properties.map((prop, i) => (
                            <PropertyCard 
                                key={prop.id} 
                                prop={prop} 
                                index={i} 
                                specs={specs}
                                onVideoClick={(url) => {
                                    setSelectedVideo(url);
                                    setIsVideoOpen(true);
                                }} 
                            />
                        ))}
                    </div>
                )}

                {hasMore && !isLoading && (
                    <div className="mt-16 text-center">
                        <button
                            onClick={loadMore}
                            disabled={isLoadingMore}
                            className="bg-primary-900 text-white px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.25em] hover:bg-accent transition-all shadow-xl shadow-primary-900/10 active:scale-95 disabled:opacity-50 inline-flex items-center gap-3"
                        >
                            {isLoadingMore ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin text-accent" />
                                    <span>Carregando Mais...</span>
                                </>
                            ) : (
                                <span>Carregar Mais Imóveis</span>
                            )}
                        </button>
                    </div>
                )}
            </section>

            {/* Video Modal */}
            {isVideoOpen && selectedVideo && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-primary-900/95 backdrop-blur-2xl" onClick={() => setIsVideoOpen(false)} />
                    <div className="relative w-full max-w-5xl aspect-video bg-black rounded-[40px] overflow-hidden shadow-3xl border border-white/10">
                        <button 
                            onClick={() => setIsVideoOpen(false)}
                            className="absolute top-6 right-6 h-12 w-12 bg-white/10 hover:bg-white text-white hover:text-primary-900 rounded-full flex items-center justify-center backdrop-blur-md transition-all z-10 border border-white/20"
                        >
                            <X className="h-6 w-6" />
                        </button>
                        <iframe
                            src={selectedVideo.includes('youtube.com') || selectedVideo.includes('youtu.be') 
                                ? `https://www.youtube.com/embed/${selectedVideo.split('v=')[1]?.split('&')[0] || selectedVideo.split('/').pop()}?autoplay=1`
                                : selectedVideo}
                            className="w-full h-full"
                            allow="autoplay; fullscreen"
                        />
                    </div>
                </div>
            )}

            <Footer />
        </main>
    );
}

export default function CatalogClient() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <Loader2 className="h-12 w-12 text-accent animate-spin" />
            </div>
        }>
            <CatalogResults />
        </Suspense>
    );
}
