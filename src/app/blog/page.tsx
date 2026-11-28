import * as React from 'react';
import { Metadata } from 'next';
import BlogListingClient from '@/components/BlogListingClient';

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

export default function BlogListingPage() {
    return <BlogListingClient />;
}
