import { Metadata, ResolvingMetadata } from 'next';
import { cache } from 'react';
import { supabaseServer } from '@/lib/supabase-server';
import { getSiteSettings } from '@/lib/site-settings';
import { getRelatedProperties } from '@/lib/public-data';
import { PROPERTY_PUBLIC_COLUMNS, PROFILE_PUBLIC_COLUMNS } from '@/lib/property-columns';
import PropertyDetailsClient from '@/components/PropertyDetailsClient';
import { notFound, redirect } from 'next/navigation';

// Campos internos que não devem ser serializados para o navegador.
const PRIVATE_PROPERTY_FIELDS = [
    'owner_name',
    'owner_address',
    'owner_contact',
    'owner_document',
    'observations',
    'keys_location',
    'capturer',
    'marketing_source',
] as const;

function toPublicProperty(property: any) {
    if (!property) return property;
    const clone = { ...property };
    for (const field of PRIVATE_PROPERTY_FIELDS) delete clone[field];
    return clone;
}

export const revalidate = 1800;

interface Props {
    params: Promise<{ slug: string }>;
}

const getProperty = cache(async (slug: string) => {
    const { data: prop } = await supabaseServer
        .from('properties')
        .select(`${PROPERTY_PUBLIC_COLUMNS}, corretor:profiles!corretor_id(${PROFILE_PUBLIC_COLUMNS})`)
        .eq('slug', slug)
        .single();
    
    return prop;
});

export async function generateMetadata(
    { params }: Props,
    parent: ResolvingMetadata
): Promise<Metadata> {
    const slug = (await params).slug;
    const property = await getProperty(slug);

    if (!property) {
        return {
            title: 'Imóvel não encontrado | Kátia e Flávio Imóveis',
        };
    }

    const previousImages = (await parent).openGraph?.images || [];
    const mainImage = property.images?.[0] || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200';
    const pageUrl = `https://www.katiaeflavioimoveis.com.br/${slug}`;

    // Construção semântica de Title e Description focados em intenção de busca local
    const categoryName = property.category || 'Imóvel';
    const neighborhood = property.neighborhood || 'Praia Grande';
    const title = `${property.title} - ${categoryName} à venda no ${neighborhood}, Praia Grande | Kátia e Flávio Imóveis`;
    
    // Descrição informativa com especificações reais
    const specsParts: string[] = [];
    if (property.rooms) specsParts.push(`${property.rooms} dorm.`);
    if (property.suites) specsParts.push(`${property.suites} suíte(s)`);
    if (property.parking_spaces) specsParts.push(`${property.parking_spaces} vaga(s)`);
    if (property.area) specsParts.push(`${property.area}m²`);
    const specsStr = specsParts.length > 0 ? ` (${specsParts.join(', ')})` : '';

    const priceFormatted = property.price 
        ? property.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
        : '';
    const priceStr = priceFormatted ? ` por ${priceFormatted}` : '';

    const customDesc = property.description 
        ? property.description.replace(/\s+/g, ' ').trim().slice(0, 150)
        : '';
    const description = customDesc 
        ? `${categoryName} à venda no ${neighborhood} em Praia Grande${priceStr}${specsStr}. ${customDesc}. Ref: ${property.reference_id || ''}`
        : `${categoryName} à venda no ${neighborhood} em Praia Grande SP${priceStr}${specsStr}. Confira fotos, detalhes e fale com corretores especializados. Ref: ${property.reference_id || ''}`;

    return {
        title: title.length > 95 ? `${property.title} em ${neighborhood}, Praia Grande | Kátia e Flávio Imóveis` : title,
        description: description.slice(0, 160),
        alternates: {
            canonical: pageUrl,
        },
        openGraph: {
            title: `${property.title} em ${neighborhood}, Praia Grande`,
            description: `Valor: ${priceFormatted || 'Consulte'} | ${neighborhood}, Praia Grande - SP. Ref: ${property.reference_id || ''}`,
            url: pageUrl,
            siteName: 'Kátia e Flávio Imóveis',
            images: [
                {
                    url: mainImage,
                    width: 1200,
                    height: 630,
                    alt: `${property.title} no bairro ${neighborhood} em Praia Grande SP`,
                }
            ],
            locale: 'pt_BR',
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image',
            title: `${property.title} | ${neighborhood}, Praia Grande`,
            description: description.slice(0, 160),
            images: [mainImage],
        },
    };
}

export default async function Page({ params }: Props) {
    const slug = (await params).slug;
    
    // Lista de rotas estáticas que não devem ser tratadas como slugs de imóveis
    const staticRoutes = ['admin', 'blog', 'contato', 'catalogo', 'imoveis', 'sobre-nos', 'login', 'api', 'bairros', 'redefinir-senha'];
    if (staticRoutes.includes(slug)) {
        notFound();
    }

    let property = await getProperty(slug);

    if (!property) {
        // Tenta encontrar pelo id ou reference_id caso alguém tente acessar o link antigo na raiz
        const { data: fallbackProp } = await supabaseServer
            .from('properties')
            .select('slug')
            .or(`reference_id.eq.${slug},id.eq.${slug},reference_id.eq.${slug.toUpperCase()}`)
            .maybeSingle();

        if (fallbackProp?.slug) {
            redirect(`/${fallbackProp.slug}`);
        }
        
        notFound();
    }

    const pageUrl = `https://www.katiaeflavioimoveis.com.br/${slug}`;
    const mainImage = property.images?.[0] || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200';

    // Schema.org RealEstateListing + Breadcrumbs
    const realEstateSchema = {
        "@context": "https://schema.org",
        "@type": "RealEstateListing",
        "name": property.title,
        "description": property.description ? property.description.slice(0, 300) : property.title,
        "url": pageUrl,
        "datePosted": property.created_at || new Date().toISOString(),
        ...(property.images && property.images.length > 0 ? { "image": property.images.slice(0, 8) } : { "image": [mainImage] }),
        ...(property.rooms ? { "numberOfRooms": property.rooms } : {}),
        ...(property.bathrooms ? { "numberOfBathroomsTotal": property.bathrooms } : {}),
        ...(property.suites ? { "numberOfBedrooms": property.suites } : {}),
        ...(property.area ? {
            "floorSize": {
                "@type": "QuantitativeValue",
                "value": property.area,
                "unitCode": "MTK"
            }
        } : {}),
        "address": {
            "@type": "PostalAddress",
            "addressLocality": "Praia Grande",
            "addressRegion": "SP",
            "addressCountry": "BR",
            "streetAddress": property.neighborhood || "Praia Grande"
        },
        "offers": {
            "@type": "Offer",
            "price": property.price || 0,
            "priceCurrency": "BRL",
            "availability": "https://schema.org/InStock",
            "validFrom": property.created_at || new Date().toISOString(),
            "seller": {
                "@type": "RealEstateAgent",
                "name": "Kátia e Flávio Imóveis",
                "url": "https://www.katiaeflavioimoveis.com.br",
                "telephone": "+551334740000"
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
                "name": "Imóveis à Venda",
                "item": "https://www.katiaeflavioimoveis.com.br/imoveis"
            },
            ...(property.neighborhood ? [{
                "@type": "ListItem",
                "position": 3,
                "name": property.neighborhood,
                "item": `https://www.katiaeflavioimoveis.com.br/imoveis?neighborhood=${encodeURIComponent(property.neighborhood)}`
            }] : []),
            {
                "@type": "ListItem",
                "position": property.neighborhood ? 4 : 3,
                "name": property.title,
                "item": pageUrl
            }
        ]
    };

    // Configurações e imóveis relacionados são resolvidos no servidor (com
    // cache) e enviados prontos ao cliente, eliminando 3 consultas por visita.
    const [settings, relatedProperties] = await Promise.all([
        getSiteSettings(),
        getRelatedProperties({
            id: property.id,
            neighborhood: property.neighborhood,
            city: property.city,
        }),
    ]);

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(realEstateSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
            />
            <PropertyDetailsClient
                initialProperty={toPublicProperty(property)}
                slug={slug}
                initialSpecs={settings.property_specs}
                initialRelatedProperties={relatedProperties}
            />
        </>
    );
}
