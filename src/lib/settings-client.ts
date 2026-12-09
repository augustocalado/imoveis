'use client';

import { supabase } from './supabase';
import { AVAILABLE_PROPERTY_STATUSES } from './property-status';

export type SiteSettingsMap = Record<string, any>;

export interface NeighborhoodRow {
    neighborhood: string;
    city: string | null;
}

const CACHE_PREFIX = 'kf_cache_v1:';
const SETTINGS_TTL = 5 * 60 * 1000;
const NEIGHBORHOODS_TTL = 5 * 60 * 1000;

const memory = new Map<string, { data: any; ts: number }>();
const inflight = new Map<string, Promise<any>>();

function readSession<T>(key: string): { data: T; ts: number } | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.sessionStorage.getItem(CACHE_PREFIX + key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function writeSession<T>(key: string, entry: { data: T; ts: number }) {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
    } catch {
        // Storage cheio/indisponível: segue apenas com o cache em memória.
    }
}

/**
 * Cache em memória + sessionStorage, com deduplicação de requisições
 * concorrentes. Evita que Navbar, Footer, ThemeProvider, Pixel, catálogo e
 * busca global consultem `site_settings`/`properties` ao mesmo tempo.
 */
async function cached<T>(key: string, ttl: number, loader: () => Promise<T>): Promise<T> {
    const mem = memory.get(key);
    if (mem && Date.now() - mem.ts < ttl) return mem.data as T;

    const pending = inflight.get(key);
    if (pending) return pending as Promise<T>;

    const promise = (async () => {
        const stored = readSession<T>(key);
        if (stored && Date.now() - stored.ts < ttl) {
            memory.set(key, stored);
            return stored.data;
        }

        const data = await loader();
        const entry = { data, ts: Date.now() };
        memory.set(key, entry);
        writeSession(key, entry);
        return data;
    })().finally(() => {
        inflight.delete(key);
    });

    inflight.set(key, promise);
    return promise;
}

export function invalidateClientCache(key?: 'settings' | 'neighborhoods') {
    if (!key) {
        memory.clear();
        if (typeof window !== 'undefined') {
            Object.keys(window.sessionStorage)
                .filter((k) => k.startsWith(CACHE_PREFIX))
                .forEach((k) => window.sessionStorage.removeItem(k));
        }
        return;
    }
    memory.delete(key);
    if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(CACHE_PREFIX + key);
    }
}

export function getSiteSettingsClient(): Promise<SiteSettingsMap> {
    return cached<SiteSettingsMap>('settings', SETTINGS_TTL, async () => {
        const { data, error } = await supabase
            .from('site_settings')
            .select('key, value');

        if (error) {
            console.error('[settings-client] erro ao carregar configurações:', error.message);
            return {};
        }

        return (data || []).reduce<SiteSettingsMap>((acc, row: any) => {
            acc[row.key] = row.value;
            return acc;
        }, {});
    });
}

export function getNeighborhoodsClient(): Promise<NeighborhoodRow[]> {
    return cached<NeighborhoodRow[]>('neighborhoods', NEIGHBORHOODS_TTL, async () => {
        const { data, error } = await supabase
            .from('properties')
            .select('neighborhood, city')
            .in('status', AVAILABLE_PROPERTY_STATUSES)
            .not('neighborhood', 'is', null);

        if (error) {
            console.error('[neighborhoods-client] erro ao carregar bairros:', error.message);
            return [];
        }

        // Retorna as linhas brutas (com repetição) para que a página de bairros
        // continue calculando a contagem de imóveis por bairro corretamente.
        return (data || [])
            .map((row: any) => ({
                neighborhood: String(row.neighborhood || '').trim(),
                city: row.city || null,
            }))
            .filter((row) => row.neighborhood.length > 0);
    });
}
