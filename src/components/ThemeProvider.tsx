'use client';

import { useEffect } from 'react';
import { getSiteSettingsClient } from '@/lib/settings-client';

export default function ThemeProvider() {
    useEffect(() => {
        let active = true;

        const fetchStyles = async () => {
            // Uma única leitura cacheada de site_settings (compartilhada com
            // Navbar, Footer e Pixel) em vez de 2 consultas isoladas.
            const settings = await getSiteSettingsClient();
            if (!active) return;

            if (settings.site_theme) applyTheme(settings.site_theme);
            if (settings.site_favicon) applyFavicon(settings.site_favicon);
        };

        fetchStyles();
        return () => {
            active = false;
        };
    }, []);

    const applyFavicon = (url: string) => {
        if (typeof document === 'undefined') return;
        let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
        if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
        }
        link.href = url;
    };

    const applyTheme = (themeData: any) => {
        if (typeof document === 'undefined') return;
        const root = document.documentElement;
        if (themeData.primary_color) {
            root.style.setProperty('--primary-color', themeData.primary_color);
        }
        if (themeData.button_color) {
            root.style.setProperty('--button-color', themeData.button_color);
        }
    };

    return null; // Este componente apenas injeta estilos
}
