import type { Metadata } from 'next';

// Área interna: nunca indexar. O conteúdo só é entregue após login
// (middleware fail-closed + checagem no cliente, como defesa em profundidade).
export const metadata: Metadata = {
    robots: { index: false, follow: false },
};

export default function PainelLayout({ children }: { children: React.ReactNode }) {
    return <div className="kf-admin">{children}</div>;
}
