import * as React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase-server';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Calendar, User, Clock, ChevronLeft, ArrowRight, MessageCircle } from 'lucide-react';
import Link from 'next/link';

export const revalidate = 3600;

interface Props {
    params: Promise<{ slug: string }>;
}

async function getPost(slug: string) {
    const isId = !isNaN(Number(slug));
    const query = isId 
        ? supabaseServer.from('blog_posts').select('*').eq('id', slug).maybeSingle()
        : supabaseServer.from('blog_posts').select('*').eq('slug', slug).maybeSingle();

    const { data } = await query;
    return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const slug = (await params).slug;
    const post = await getPost(slug);

    if (!post) {
        return {
            title: 'Artigo não encontrado | Kátia e Flávio Imóveis',
        };
    }

    const pageUrl = `https://www.katiaeflavioimoveis.com.br/blog/${post.slug || post.id}`;
    const postImage = post.image_url || 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d';
    const description = (post.excerpt || post.content?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Artigo do blog Kátia e Flávio Imóveis').slice(0, 160);

    return {
        title: `${post.title} | Blog Kátia e Flávio Imóveis`,
        description,
        alternates: {
            canonical: pageUrl,
        },
        openGraph: {
            title: post.title,
            description,
            url: pageUrl,
            siteName: 'Kátia e Flávio Imóveis',
            images: [
                {
                    url: postImage,
                    width: 1200,
                    height: 630,
                    alt: post.title,
                }
            ],
            locale: 'pt_BR',
            type: 'article',
            publishedTime: post.created_at,
            authors: ['Kátia e Flávio Imóveis'],
        },
        twitter: {
            card: 'summary_large_image',
            title: post.title,
            description,
            images: [postImage],
        },
    };
}

export default async function BlogPostPage({ params }: Props) {
    const slug = (await params).slug;
    const post = await getPost(slug);

    if (!post) {
        notFound();
    }

    // Busca artigos relacionados
    const { data: relatedPosts } = await supabaseServer
        .from('blog_posts')
        .select('*')
        .neq('id', post.id)
        .order('created_at', { ascending: false })
        .limit(3);

    const pageUrl = `https://www.katiaeflavioimoveis.com.br/blog/${post.slug || post.id}`;
    const postImage = post.image_url || 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d';

    // Schema.org Article / BlogPosting
    const articleSchema = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": post.title,
        "description": post.excerpt || post.title,
        "image": postImage,
        "datePublished": post.created_at,
        "dateModified": post.updated_at || post.created_at,
        "url": pageUrl,
        "mainEntityOfPage": {
            "@type": "WebPage",
            "@id": pageUrl
        },
        "author": {
            "@type": "Organization",
            "name": "Kátia e Flávio Imóveis",
            "url": "https://www.katiaeflavioimoveis.com.br"
        },
        "publisher": {
            "@type": "Organization",
            "name": "Kátia e Flávio Imóveis",
            "url": "https://www.katiaeflavioimoveis.com.br",
            "logo": {
                "@type": "ImageObject",
                "url": "https://www.katiaeflavioimoveis.com.br/logo.png"
            }
        }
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
                "name": "Blog",
                "item": "https://www.katiaeflavioimoveis.com.br/blog"
            },
            {
                "@type": "ListItem",
                "position": 3,
                "name": post.title,
                "item": pageUrl
            }
        ]
    };

    return (
        <main className="min-h-screen bg-[#fcfcfc]">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
            />
            <Navbar />

            {/* Hero Section */}
            <section className="relative h-[60vh] md:h-[70vh] w-full overflow-hidden">
                <img 
                    src={postImage} 
                    className="w-full h-full object-cover"
                    alt={post.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#fcfcfc] via-primary-900/60 to-transparent" />
                
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-20">
                    <div className="max-w-4xl mx-auto space-y-6">
                        <Link href="/blog" className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.4em] text-accent hover:text-white transition-colors mb-4 bg-white/10 backdrop-blur-md px-6 py-3 rounded-full border border-white/10">
                            <ChevronLeft className="h-3 w-3" /> Voltar ao Blog
                        </Link>
                        
                        <div className="flex flex-wrap gap-4 items-center text-[11px] font-black uppercase tracking-[0.3em] text-white/80">
                            <span className="flex items-center gap-2"><Calendar className="h-3 w-3 text-accent" /> {new Date(post.created_at).toLocaleDateString('pt-BR')}</span>
                            <span className="h-1 w-1 rounded-full bg-accent" />
                            <span className="flex items-center gap-2"><User className="h-3 w-3 text-accent" /> Kátia e Flávio Imóveis</span>
                            <span className="h-1 w-1 rounded-full bg-accent" />
                            <span className="flex items-center gap-2"><Clock className="h-3 w-3 text-accent" /> 5 min de leitura</span>
                        </div>

                        <h1 className="text-3xl md:text-6xl font-black text-white leading-[1.05] tracking-tighter uppercase drop-shadow-2xl">
                            {post.title}
                        </h1>
                    </div>
                </div>
            </section>

            {/* Content Section */}
            <section className="py-20 px-6">
                <div className="max-w-4xl mx-auto">
                    <div className="bg-white rounded-[50px] p-8 md:p-16 shadow-xl border border-slate-100">
                        {post.excerpt && (
                            <p className="text-xl md:text-2xl font-bold text-slate-500 mb-12 italic leading-relaxed border-l-4 border-accent pl-8">
                                {post.excerpt}
                            </p>
                        )}
                        <div 
                            className="text-slate-600 leading-[1.8] font-medium text-lg whitespace-pre-wrap space-y-6"
                            dangerouslySetInnerHTML={{ __html: post.content }} 
                        />

                        {/* Author Box */}
                        <div className="mt-16 pt-16 border-t border-slate-100 flex flex-col md:flex-row items-center gap-8">
                            <div className="h-20 w-20 rounded-2xl bg-primary-900 border-2 border-white shadow-lg overflow-hidden shrink-0 flex items-center justify-center text-white font-black text-2xl">
                                KF
                            </div>
                            <div className="space-y-2 text-center md:text-left">
                                <span className="text-[10px] font-black text-accent uppercase tracking-[0.4em]">Publicado por</span>
                                <h4 className="text-xl font-black text-primary-900 uppercase tracking-tighter">Equipe Kátia e Flávio Imóveis</h4>
                                <p className="text-sm text-slate-400 leading-relaxed font-bold">Especialistas no mercado imobiliário de Praia Grande SP, focados exclusivamente na compra e venda de casas e apartamentos no litoral paulista.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Related Posts */}
            {relatedPosts && relatedPosts.length > 0 && (
                <section className="py-24 bg-slate-50 border-t border-slate-100 px-6">
                    <div className="max-w-7xl mx-auto">
                        <div className="flex justify-between items-end mb-12">
                            <div>
                                <p className="text-accent font-bold text-[12px] uppercase tracking-[0.5em] mb-2">Continue Lendo</p>
                                <h2 className="text-3xl md:text-4xl font-black text-primary-900 uppercase tracking-tighter">Artigos Relacionados</h2>
                            </div>
                            <Link href="/blog" className="text-accent font-black text-xs uppercase tracking-widest hover:underline flex items-center gap-2">
                                Ver todos <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {relatedPosts.map((rPost) => (
                                <Link 
                                    key={rPost.id} 
                                    href={`/blog/${rPost.slug || rPost.id}`}
                                    className="group"
                                >
                                    <div className="bg-white p-3 rounded-[32px] border border-slate-100 hover:shadow-xl transition-all duration-500">
                                        <div className="h-48 rounded-[24px] overflow-hidden mb-5 relative">
                                            <img src={rPost.image_url || 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d'} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" alt={rPost.title} />
                                        </div>
                                        <div className="p-4 space-y-3">
                                            <h3 className="text-base font-black text-primary-900 uppercase tracking-tight leading-snug group-hover:text-accent transition-colors line-clamp-2">{rPost.title}</h3>
                                            <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                                                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{new Date(rPost.created_at).toLocaleDateString('pt-BR')}</span>
                                                <div className="h-7 w-7 rounded-full bg-slate-50 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-all"><ArrowRight className="h-3.5 w-3.5" /></div>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Newsletter / CTA */}
            <section className="py-24 px-6">
                <div className="max-w-5xl mx-auto bg-primary-900 rounded-[50px] p-10 md:p-20 text-center relative overflow-hidden">
                    <div className="relative z-10 space-y-8">
                        <MessageCircle className="h-14 w-14 text-accent mx-auto" />
                        <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter leading-none">
                            Dúvidas sobre o mercado <br /><span className="text-accent underline">imobiliário de Praia Grande?</span>
                        </h2>
                        <p className="text-white/60 font-medium text-base max-w-xl mx-auto">Converse com nossos corretores credenciados para tirar dúvidas sobre financiamento, valores e documentação.</p>
                        <div className="flex flex-col sm:flex-row justify-center gap-4">
                            <a href="https://wa.me/5513997826694" target="_blank" rel="noopener noreferrer" className="bg-[#25d366] text-white px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-3">
                                <MessageCircle className="h-4 w-4 fill-white" /> Conversar no WhatsApp
                            </a>
                            <Link href="/contato" className="bg-white/10 hover:bg-white hover:text-primary-900 text-white border border-white/20 px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center">
                                Fale Conosco
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            <Footer />
        </main>
    );
}
