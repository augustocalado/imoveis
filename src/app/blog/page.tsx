import * as React from 'react';
import { Metadata } from 'next';
import BlogListingClient from '@/components/BlogListingClient';
import { supabaseServer } from '@/lib/supabase-server';

// Blog muda pouco: gera a lista a cada hora em vez de consultar o banco
// a cada visita.
export const revalidate = 3600;

export const metadata: Metadata = {
    title: 'Blog Imobiliário de Praia Grande SP | Dicas e Notícias - Kátia e Flávio Imóveis',
    description: 'Fique por dentro das novidades do mercado imobiliário em Praia Grande SP: dicas de compra e venda de imóveis, financiamento, bairros mais valorizados e tendências do litoral.',
    alternates: {
        canonical: 'https://www.katiaeflavioimoveis.com.br/blog',
    },
    openGraph: {
        title: 'Blog Imobiliário de Praia Grande SP | Kátia e Flávio Imóveis',
        description: 'Notícias, dicas e análises sobre o mercado imobiliário no litoral paulista.',
        url: 'https://www.katiaeflavioimoveis.com.br/blog',
        siteName: 'Kátia e Flávio Imóveis',
        locale: 'pt_BR',
        type: 'website',
    },
};

export default async function BlogListingPage() {
    const { data } = await supabaseServer
        .from('blog_posts')
        .select('*')
        .order('created_at', { ascending: false });

    return <BlogListingClient initialPosts={data || []} />;
}
