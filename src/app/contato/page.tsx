import * as React from 'react';
import { Metadata } from 'next';
import ContatoClient from '@/components/ContatoClient';

export const metadata: Metadata = {
    title: 'Contato | Kátia e Flávio Imóveis - Atendimento Especializado em Praia Grande',
    description: 'Entre em contato com a Kátia e Flávio Imóveis. Fale com nossos corretores por WhatsApp, telefone ou visite nossa sede em Praia Grande SP.',
    alternates: {
        canonical: 'https://www.katiaeflavioimoveis.com.br/contato',
    },
    openGraph: {
        title: 'Fale Conosco - Kátia e Flávio Imóveis',
        description: 'Canais de atendimento exclusivos para você tirar suas dúvidas e agendar visitas aos melhores imóveis da região.',
        url: 'https://www.katiaeflavioimoveis.com.br/contato',
        siteName: 'Kátia e Flávio Imóveis',
        locale: 'pt_BR',
        type: 'website',
    },
};

export default function ContatoPage() {
    return <ContatoClient />;
}
