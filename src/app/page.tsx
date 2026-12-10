import HomeClient from '@/components/HomeClient';
import { supabaseServer } from '@/lib/supabase-server';
import { getSiteSettings, SiteSettingsMap } from '@/lib/site-settings';
import { getPublicNeighborhoods } from '@/lib/public-data';
import { AVAILABLE_PROPERTY_STATUSES } from '@/lib/property-status';
import { PROPERTY_CARD_COLUMNS, PROPERTY_PUBLIC_COLUMNS_LEGACY, normalizeCardProperty, isMissingColumnError } from '@/lib/property-columns';

// A home lê imóveis, blog, parceiros e configurações. 10 minutos é suficiente
// para refletir novos imóveis e evita regenerações frequentes no Supabase.
export const revalidate = 900;

async function loadHomeProperties() {
    const build = (columns: string) =>
        supabaseServer
            .from('properties')
            .select(columns)
            .in('status', AVAILABLE_PROPERTY_STATUSES)
            .order('created_at', { ascending: false })
            .limit(24);

    let result = await build(PROPERTY_CARD_COLUMNS);
    if (isMissingColumnError(result.error)) {
        result = await build(PROPERTY_PUBLIC_COLUMNS_LEGACY);
    }
    return result;
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T | null> {
    return Promise.race([
        promise,
        new Promise<T | null>((resolve) => setTimeout(() => resolve(null), ms)),
    ]);
}

export default async function Home() {
    // Uma única consulta cacheada para TODAS as configurações do site
    // (antes eram 6 consultas separadas em site_settings).
    const results = await Promise.allSettled([
        withTimeout(getSiteSettings(), 8000),
        withTimeout(loadHomeProperties(), 15000),
        withTimeout(supabaseServer.from('blog_posts').select('*').order('created_at', { ascending: false }).limit(3), 8000),
        withTimeout(getPublicNeighborhoods(), 10000),
        withTimeout(supabaseServer.from('partners').select('*').order('created_at', { ascending: false }), 8000),
    ]);

    const extract = (index: number) =>
        results[index]?.status === 'fulfilled' ? (results[index] as PromiseFulfilledResult<any>).value : null;

    const settings = (extract(0) as SiteSettingsMap | null) || {};
    const propsRes = extract(1);
    const blogRes = extract(2);
    const neighborRes = extract(3) as Array<{ neighborhood: string; city: string | null }> | null;
    const partnersRes = extract(4);

    const heroSettings = settings.home_hero || {
        title: 'Encontre seu imóvel \nna Praia Grande \ncom atendimento rápido',
        subtitle: 'As melhores oportunidades no Canto do Forte, Boqueirão e toda região da Baixada Santista.',
        image_url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1920',
        title_font_size: 72
    };

    const homeConfig = settings.home_config || {
        horizontal_count: 8,
        vertical_count: 6,
        show_horizontal: true,
        show_vertical: true,
        horizontal_title: 'Destaques Exclusive',
        vertical_title: 'Oportunidades em Praia Grande',
        grid_columns: 4
    };

    const properties = (propsRes?.data || []).map(normalizeCardProperty);
    const blogPosts = blogRes?.data || [];

    const neighborhoods = (neighborRes || [])
        .map((row) => row.neighborhood)
        .filter(Boolean) as string[];
    neighborhoods.sort();

    const hqSettings = settings.home_hq || {
        hq_title: 'Nossa Sede em Praia Grande',
        hq_description: 'Venha nos visitar e conhecer as melhores oportunidades imobiliárias pessoalmente.',
        hq_maps_url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3648.4682014844397!2d-46.4172448!3d-24.004944!2m3!1f0!2f0!3f3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x94ce1c4f00000001%3A0x0!2zMjTCsDAwJzE3LjgiUyA0NsKwMjUnMDIuMSJX!5e0!3m2!1spt-BR!2sbr!4v1714589254321!5m2!1spt-BR!2sbr'
    };

    const siteContact = settings.site_contact || {
        phone: '(13) 3474-0000',
        email: 'vendas@kfimoveis.com.br',
        address: 'Canto do Forte, PG - SP'
    };

    const specs = settings.property_specs || [
        { id: 'area', label: 'Área', field: 'area', icon: 'Maximize2', suffix: 'm²' },
        { id: 'rooms', label: 'Dorm', field: 'rooms', icon: 'Bed' },
        { id: 'suites', label: 'Suítes', field: 'suites', icon: 'BedDouble' },
        { id: 'bathrooms', label: 'Banheiros', field: 'bathrooms', icon: 'Bath' },
        { id: 'parking', label: 'Vagas', field: 'parking_spaces', icon: 'Car' }
    ];

    const partners = partnersRes?.data || [];

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "RealEstateAgent",
        "name": "Kátia e Flávio Imóveis",
        "image": "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200",
        "@id": "https://www.katiaeflavioimoveis.com.br/#organization",
        "url": "https://www.katiaeflavioimoveis.com.br",
        "telephone": "+551334740000",
        "priceRange": "R$ 150.000 - R$ 5.000.000+",
        "description": "Imobiliária especializada exclusivamente na compra e venda de apartamentos, casas e lançamentos em Praia Grande SP. Atendimento de alta qualidade, segurança jurídica e assessoria completa.",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "Rua Fumio Miyazi, 141 - Sala 811 - Boqueirão",
            "addressLocality": "Praia Grande",
            "addressRegion": "SP",
            "postalCode": "11700-000",
            "addressCountry": "BR"
        },
        "geo": {
            "@type": "GeoCoordinates",
            "latitude": -24.0049,
            "longitude": -46.4172
        },
        "areaServed": {
            "@type": "City",
            "name": "Praia Grande",
            "containedInPlace": {
                "@type": "State",
                "name": "São Paulo"
            }
        },
        "knowsAbout": [
            "Compra e venda de imóveis em Praia Grande",
            "Apartamentos à venda em Praia Grande",
            "Casas e coberturas em Praia Grande SP",
            "Financiamento imobiliário e FGTS"
        ],
        "employee": [
            {
                "@type": "Person",
                "name": "Katia Tavares",
                "jobTitle": "Corretora de Imóveis",
                "hasCredential": "CRECI 272148"
            },
            {
                "@type": "Person",
                "name": "Flávio Belchior",
                "jobTitle": "Corretor de Imóveis",
                "hasCredential": "CRECI 281330-F"
            }
        ],
        "openingHoursSpecification": {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
            "opens": "09:00",
            "closes": "18:00"
        },
        "sameAs": [
            "https://www.facebook.com/katiaeflavioimoveis",
            "https://www.instagram.com/katiaeflavioimoveis"
        ]
    };

    const websiteJsonLd = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": "https://www.katiaeflavioimoveis.com.br/#website",
        "name": "Kátia e Flávio Imóveis",
        "url": "https://www.katiaeflavioimoveis.com.br",
        "inLanguage": "pt-BR",
        "description": "Encontre imóveis à venda em Praia Grande SP: apartamentos, casas, coberturas e lançamentos nos melhores bairros.",
        "publisher": {
            "@id": "https://www.katiaeflavioimoveis.com.br/#organization"
        },
        "potentialAction": {
            "@type": "SearchAction",
            "target": {
                "@type": "EntryPoint",
                "urlTemplate": "https://www.katiaeflavioimoveis.com.br/imoveis?ref={search_term_string}"
            },
            "query-input": "required name=search_term_string"
        }
    };

    const initialData = {
        heroSettings,
        homeConfig,
        properties,
        blogPosts,
        neighborhoods,
        hqSettings,
        siteContact,
        specs,
        partners
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
            />
            <HomeClient initialData={initialData} />
        </>
    );
}
