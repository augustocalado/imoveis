import Link from 'next/link';
import { Home, Search, MapPin, Building2, ArrowRight, Compass } from 'lucide-react';
import Footer from '@/components/Footer';

export default function NotFound() {
    return (
        <div className="min-h-screen flex flex-col bg-[#FDFDFF] text-[#1B263B] relative overflow-hidden">
            {/* Decorative ambient gradients */}
            <div className="absolute top-[-10%] right-[-10%] w-[520px] h-[520px] bg-primary-100/60 blur-[140px] rounded-full pointer-events-none" />
            <div className="absolute bottom-[10%] left-[-10%] w-[480px] h-[480px] bg-amber-100/40 blur-[140px] rounded-full pointer-events-none" />

            <main className="flex-1 flex items-center justify-center pt-36 pb-24 px-4 relative z-10">
                <div className="max-w-3xl w-full">
                    <div className="bg-white/90 backdrop-blur-2xl rounded-[48px] p-8 sm:p-14 md:p-16 shadow-2xl shadow-primary-900/10 border border-slate-100 relative overflow-hidden text-center">
                        {/* Subtle top gold line */}
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1B263B] via-[#c5a059] to-[#1B263B]" />

                        {/* Architectural watermark icon */}
                        <div className="absolute -right-8 -top-8 opacity-[0.04] pointer-events-none">
                            <Building2 className="h-56 w-56 text-[#1B263B]" />
                        </div>

                        {/* Status badge */}
                        <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-100 px-5 py-2 rounded-full mb-8">
                            <Compass className="h-3.5 w-3.5 text-[#c5a059]" />
                            <span className="text-[11px] font-black uppercase tracking-[0.3em] text-[#1B263B]">
                                Erro 404 • Página Não Encontrada
                            </span>
                        </div>

                        {/* Stylized 404 numeral */}
                        <div className="relative flex items-center justify-center mb-6 select-none">
                            <span className="text-[110px] sm:text-[150px] font-black leading-none tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-[#1B263B] via-[#1B263B] to-[#1B263B]/40">
                                404
                            </span>
                        </div>

                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1B263B] tracking-tighter uppercase mb-5 leading-[0.95]">
                            Endereço não encontrado
                        </h1>

                        <p className="text-slate-500 font-medium text-base sm:text-lg max-w-xl mx-auto leading-relaxed mb-10">
                            O link que você tentou acessar não existe, foi movido ou não está disponível no momento.
                            Continue navegando para encontrar o imóvel ideal em Praia Grande.
                        </p>

                        {/* Primary action buttons */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
                            <Link
                                href="/"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-[#1B263B] hover:bg-[#c5a059] text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all duration-300 shadow-xl shadow-[#1B263B]/20 hover:shadow-[#c5a059]/30 active:scale-95 group"
                            >
                                <Home className="h-4 w-4" />
                                <span>Voltar ao Início</span>
                                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Link>

                            <Link
                                href="/catalogo"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-slate-50 hover:bg-white text-[#1B263B] border border-slate-200 hover:border-[#1B263B] px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all duration-300 active:scale-95"
                            >
                                <Search className="h-4 w-4 text-[#c5a059]" />
                                <span>Explorar Imóveis</span>
                            </Link>
                        </div>

                        {/* Quick navigation pills */}
                        <div className="pt-8 border-t border-slate-100">
                            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 mb-4">
                                Atalhos rápidos
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Link
                                    href="/lancamentos"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 hover:bg-primary-50 text-xs font-bold text-slate-600 hover:text-[#1B263B] transition-colors"
                                >
                                    <Building2 className="h-3.5 w-3.5 text-[#c5a059]" />
                                    Lançamentos
                                </Link>
                                <Link
                                    href="/bairros"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 hover:bg-primary-50 text-xs font-bold text-slate-600 hover:text-[#1B263B] transition-colors"
                                >
                                    <MapPin className="h-3.5 w-3.5 text-[#c5a059]" />
                                    Bairros de Praia Grande
                                </Link>
                                <Link
                                    href="/contato"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 hover:bg-primary-50 text-xs font-bold text-slate-600 hover:text-[#1B263B] transition-colors"
                                >
                                    Fale Conosco
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
