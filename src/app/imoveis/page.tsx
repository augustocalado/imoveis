import * as React from 'react';
import { Metadata } from 'next';
import CatalogClient from '@/components/CatalogClient';

type Props = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata(
    { searchParams }: Props
): Promise<Metadata> {
    const resolvedSearchParams = await searchParams;
    const city = resolvedSearchParams.city as string;
    const neighborhood = resolvedSearchParams.neighborhood as string;
    const type = resolvedSearchParams.type as string;

    let titleParts = [];
    if (neighborhood) {
        titleParts.push(`Imóveis à Venda no ${neighborhood.split(',')[0]} em Praia Grande`);
    } else if (city && city.toLowerCase() !== 'praia grande') {
        titleParts.push(`Imóveis à Venda em ${city}`);
    } else {
        titleParts.push('Imóveis à Venda em Praia Grande SP');
    }

    const title = `${titleParts.join(' ')} | Kátia e Flávio Imóveis`;
    const description = `Confira as melhores opções de ${titleParts.join(' ')}. Apartamentos, casas, coberturas e lançamentos com segurança jurídica e atendimento especializado.`;

    return {
        title,
        description,
        alternates: {
            canonical: 'https://www.katiaeflavioimoveis.com.br/imoveis',
        },
        openGraph: {
            title,
            description,
            url: 'https://www.katiaeflavioimoveis.com.br/imoveis',
            siteName: 'Kátia e Flávio Imóveis',
            locale: 'pt_BR',
            type: 'website',
        },
    };
}

export default async function SearchPage({ searchParams }: Props) {
    // searchParams is awaited for Next.js 15 compatibility
    await searchParams;
    return <CatalogClient />;
}
