'use client';

import { useEffect, useState, Suspense } from 'react';
import { supabase, STORAGE_BUCKET } from '@/lib/supabase';
import { invalidateClientCache } from '@/lib/settings-client';
import { uploadFileToR2 } from '@/lib/upload';
import { deleteObjectFromR2, R2_PUBLIC_URL } from '@/lib/r2';
import { optimizeImage } from '@/lib/imageOptimizer';
import {
    Users, Building2, BarChart3, Settings, ShieldCheck, Mail, Loader2, PieChart,
    TrendingUp, Search, LogOut, Home, Check, X, Bell, LayoutDashboard, Flag,
    Globe, Phone, MessageSquare, Plus, Edit2, Trash2, Image as ImageIcon,
    ChevronDown, ChevronRight, ArrowUpRight, Filter, List, Calendar, DollarSign, FileText,
    Download, UserPlus, Handshake, Briefcase, TrendingDown, MoreHorizontal, MapPin, Upload, Menu,
    Bed, Bath, Maximize2, XCircle, Star, Info, Newspaper, Link2, Zap, Instagram, Facebook, Rocket, Share2, Save, Layout, Camera, CheckCircle2, User, Palette, Car, Navigation,
    Sofa, Utensils, ChefHat, Laptop, Tv, Waves, Sun, Wind, Cctv, DoorOpen, Thermometer, Wifi, Flame, Table, Gem, Dumbbell, Bike, CarFront, ParkingCircle, Store, Building, Warehouse, Shirt, Cpu, AirVent, Fence, Trees, Flower, Component, ArrowUp, Shovel, Palmtree, BedDouble,
    Volleyball, Goal, Trophy, Gamepad2, Dog, PartyPopper, Coffee, TreePine, Shield,
    Anchor, Award, Battery, BookOpen, BriefcaseBusiness, Calculator, CircleDollarSign, ClipboardList, Clock, Cloud, Code, Compass, Copy, Database, Disc, Droplets, Ear, Eye, Fingerprint, Focus, Folder, Gauge, Gift, Glasses, GraduationCap, Heart, HelpCircle, Highlighter, History, Hourglass, Inbox, Key, Landmark, Layers, Lightbulb, Lock, Map, Mic, Monitor, Moon, Music, Package, Paperclip, PenTool, Percent, Pin, Play, Power, Printer, QrCode, Radio, RefreshCw, Repeat, RotateCcw, Rss, Scale, Scissors, Send, Server, Settings2, ShieldAlert, ShoppingBag, Shuffle, Signal, SkipForward, Smile, Snowflake, Sparkles, Speaker, Square, Stamp, StickyNote, StopCircle, Target, Terminal, Ticket, Timer, ToggleLeft, Trash, Triangle, Truck, Umbrella, Unlock, UserCheck, Video, Volume2, Wallet, Watch, Wrench
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import { generatePropertyFriendlySlug } from '@/utils/slug';
import { useRef } from 'react';
import SmartLeadsSection from '@/components/admin/SmartLeadsSection';
import ChatAIConfigSection from '@/components/admin/ChatAIConfigSection';
import SystemToolsSection from '@/components/admin/SystemToolsSection';
import PixelConfigSection from '@/components/admin/PixelConfigSection';
import Toast, { ToastType } from '@/components/Toast';
import VisitsManagement from '@/components/admin/VisitsManagement';
import AdminSearchBar from '@/components/admin/AdminSearchBar';
import GlobalSearch from '@/components/GlobalSearch';
import { normalizeNeighborhoodList, getRawNeighborhoodVariants } from '@/utils/neighborhood';
import { PROPERTY_CARD_COLUMNS, normalizeCardProperty, isMissingColumnError } from '@/lib/property-columns';

type Tab = 'overview' | 'imoveis' | 'blog' | 'crm' | 'financeiro' | 'agenda' | 'documentos' | 'parceiros' | 'config' | 'marketing' | 'integracao' | 'smart-leads' | 'perfil';
type ConfigTab = 'visual' | 'contatos' | 'home' | 'sobre' | 'master' | 'sede' | 'bairros' | 'chat_ai' | 'features' | 'specs' | 'pixels';

const ICON_MAP: Record<string, any> = {
    Bed, Bath, Maximize2, Car, Star, Navigation, MapPin, Zap, Info, Check, X, Building2, Home, Search, LayoutDashboard, Flag, Globe, Phone, Mail, MessageSquare, Plus, Edit2, Trash2, ChevronRight, ArrowUpRight, Filter, List, Calendar, DollarSign, FileText, Download, UserPlus, Handshake, Briefcase, TrendingDown, TrendingUp, MoreHorizontal, User, Palette, Camera, CheckCircle2, ShieldCheck, PieChart, BarChart3, Rocket, Image: ImageIcon, Share2, Save, Layout, Newspaper, Link2, Upload, Menu, XCircle, Instagram, Facebook,
    Sofa, Utensils, ChefHat, Laptop, Tv, Waves, Sun, Wind, Cctv, Bell, DoorOpen, Thermometer, Wifi, Flame, Table, Gem, Dumbbell, Bike, CarFront, ParkingCircle, Store, Building, Warehouse, Shirt, Cpu, AirVent, Fence, Trees, Flower, Component, ArrowUp, Shovel, Palmtree, BedDouble,
    Volleyball, Goal, Trophy, Gamepad2, Dog, PartyPopper, Coffee, TreePine, Shield,
    Anchor, Award, Battery, BookOpen, BriefcaseBusiness, Calculator, CircleDollarSign, ClipboardList, Clock, Cloud, Code, Compass, Copy, Database, Disc, Droplets, Ear, Eye, Fingerprint, Focus, Folder, Gauge, Gift, Glasses, GraduationCap, Heart, HelpCircle, Highlighter, History, Hourglass, Inbox, Key, Landmark, Layers, Lightbulb, Lock, Map, Mic, Monitor, Moon, Music, Package, Paperclip, PenTool, Percent, Pin, Play, Power, Printer, QrCode, Radio, RefreshCw, Repeat, RotateCcw, Rss, Scale, Scissors, Send, Server, Settings2, ShieldAlert, ShoppingBag, Forbidden: XCircle, Shuffle, Signal, SkipForward, Smile, Snowflake, Sparkles, Speaker, Square, Stamp, StickyNote, StopCircle, Target, Terminal, Ticket, Timer, ToggleLeft, Trash, Triangle, Truck, Umbrella, Unlock, UserCheck, Video, Volume2, Wallet, Watch, Wrench,
    // Alias para garantir que o ícone de suítes apareça mesmo com variações de texto no banco
    "suites": BedDouble,
    "Suítes": BedDouble
};

const fireToast = (message: string, type: ToastType = 'success') => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('show-toast', { detail: { message, type } }));
    }
};

function AdminDashboardContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const initialTab = (searchParams.get('tab') as Tab) || 'overview';
    
    const [currentTab, setCurrentTab] = useState<Tab>(initialTab);
    const [configTab, setConfigTab] = useState<ConfigTab>('visual');
    const [selectedProperty, setSelectedProperty] = useState<any>(null);
    const [editingUser, setEditingUser] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);
    const [isTermoModalOpen, setIsTermoModalOpen] = useState(false);
    const [selectedLeadForTermo, setSelectedLeadForTermo] = useState<any>(null);
    const [siteContact, setSiteContact] = useState<any>({
        phone: '',
        email: '',
        address: '',
        cnpj: '' // Will allow manual input if not found
    });
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState({
        totalProperties: 0,
        totalLeads: 0,
        monthlyRevenue: 0,
        occupancyRate: 0,
        conversionRate: 0
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [properties, setProperties] = useState<any[]>([]);
    const [leads, setLeads] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [documents, setDocuments] = useState<any[]>([]);
    const [posts, setPosts] = useState<any[]>([]);
    const [pendingRequests, setPendingRequests] = useState<any[]>([]);
    const [activities, setActivities] = useState<any[]>([]);
    const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);
    const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [visits, setVisits] = useState<any[]>([]);
    const [chatLeads, setChatLeads] = useState<any[]>([]);
    const [toast, setToast] = useState<{ message: string, type: ToastType } | null>(null);
    const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
    const [rawNeighborhoodsMap, setRawNeighborhoodsMap] = useState<Record<string, string[]>>({});
    const [selectedNeighborhoods, setSelectedNeighborhoods] = useState<string[]>([]);
    const [filterCategory, setFilterCategory] = useState('');
    const [filterMaxPrice, setFilterMaxPrice] = useState('');
    const [filterRef, setFilterRef] = useState('');
    const [filterRooms, setFilterRooms] = useState('');
    const [isBairroOpen, setIsBairroOpen] = useState(false);

    useEffect(() => {
        const savedTheme = localStorage.getItem('kf_admin_theme');
        if (savedTheme === 'dark') setIsDarkMode(true);
    }, []);

    useEffect(() => {
        const fetchNeighborhoods = async () => {
            const { data } = await supabase
                .from('properties')
                .select('neighborhood')
                .not('neighborhood', 'is', null);
            const { unique, mapToRaw } = normalizeNeighborhoodList(data?.map((p: any) => p.neighborhood) || []);
            setNeighborhoods(unique);
            setRawNeighborhoodsMap(mapToRaw);
        };
        fetchNeighborhoods();
    }, []);

    useEffect(() => {
        localStorage.setItem('kf_admin_theme', isDarkMode ? 'dark' : 'light');
    }, [isDarkMode]);

    useEffect(() => {
        const handleToast = (e: any) => {
            setToast(e.detail);
        };
        window.addEventListener('show-toast', handleToast);
        return () => window.removeEventListener('show-toast', handleToast);
    }, []);

    const showToast = (message: string, type: ToastType = 'success') => {
        setToast({ message, type });
    };

    const [adminFilters, setAdminFilters] = useState<any>({});

    const fetchProperties = async (search?: string, filters?: any) => {
        try {
            const build = (columns: string) => {
            let query = supabase
                .from('properties')
                .select(columns)
                .in('status', ['disponivel', 'disponível', 'Disponivel', 'Disponível', 'DISPONIVEL', 'DISPONÍVEL'])
                .order('created_at', { ascending: false });

            const f = filters !== undefined ? filters : adminFilters;

            if (search) {
                const s = search.trim();
                query = query.or(`title.ilike.%${s}%,reference_id.ilike.%${s}%,neighborhood.ilike.%${s}%,category.ilike.%${s}%,city.ilike.%${s}%,address.ilike.%${s}%,type.ilike.%${s}%,rooms::text.ilike.%${s}%`);
            }

            if (f?.ref) {
                const cleanRef = f.ref.trim().toUpperCase();
                const searchTerms = [
                    `reference_id.ilike.%${cleanRef}%`,
                    `title.ilike.%${cleanRef}%`
                ];
                if (/^\d+$/.test(cleanRef)) {
                    searchTerms.push(`reference_id.ilike.%KF%${cleanRef}%`);
                }
                query = query.or(searchTerms.join(','));
            } else if (f) {
                if (f.neighborhoods && f.neighborhoods.length > 0) {
                    const variants = getRawNeighborhoodVariants(f.neighborhoods, rawNeighborhoodsMap);
                    query = query.in('neighborhood', variants);
                }

                if (f.category) {
                    if (Array.isArray(f.category) && f.category.length > 0) {
                        if (f.category.length === 1) query = query.eq('category', f.category[0]);
                        else query = query.in('category', f.category);
                    } else if (typeof f.category === 'string' && f.category) {
                        query = query.eq('category', f.category);
                    }
                }

                if (f.maxPrice) {
                    query = query.lte('price', parseFloat(f.maxPrice));
                }

                if (f.rooms) {
                    const roomList = Array.isArray(f.rooms) ? f.rooms.map((r: any) => parseInt(r)) : [parseInt(f.rooms)];
                    const has4Plus = roomList.includes(4);
                    const exactRooms = roomList.filter((r: any) => r < 4);

                    if (has4Plus && exactRooms.length > 0) {
                        const conditions = [...exactRooms.map((r: any) => `rooms.eq.${r}`), 'rooms.gte.4'].join(',');
                        query = query.or(conditions);
                    } else if (has4Plus) {
                        query = query.gte('rooms', 4);
                    } else if (exactRooms.length === 1) {
                        query = query.eq('rooms', exactRooms[0]);
                    } else if (exactRooms.length > 1) {
                        query = query.in('rooms', exactRooms);
                    }
                }

                if (f.parking && f.parking.length > 0) {
                    const pList = f.parking.map((p: any) => parseInt(p));
                    const has5Plus = pList.includes(5);
                    const exactP = pList.filter((p: any) => p < 5);

                    if (has5Plus && exactP.length > 0) {
                        const conditions = [...exactP.map((p: any) => `parking_spaces.eq.${p}`), 'parking_spaces.gte.5'].join(',');
                        query = query.or(conditions);
                    } else if (has5Plus) {
                        query = query.gte('parking_spaces', 5);
                    } else if (exactP.length === 1) {
                        query = query.eq('parking_spaces', exactP[0]);
                    } else if (exactP.length > 1) {
                        query = query.in('parking_spaces', exactP);
                    }
                }

                if (f.elevator === 'sim' || f.elevator === 'true') {
                    query = query.or('features.cs.{"Elevador"},features.cs.{"Elevador Social"},features.cs.{"Elevador de Serviço"}');
                } else if (f.elevator === 'nao' || f.elevator === 'false') {
                    query = query.not('features', 'cs', '{"Elevador"}')
                                 .not('features', 'cs', '{"Elevador Social"}')
                                 .not('features', 'cs', '{"Elevador de Serviço"}');
                }

                if (f.furnished === 'sim') {
                    query = query.or('features.cs.{"Mobiliado"},features.cs.{"Semi-Mobiliado"},features.cs.{"Móveis Planejados"},title.ilike.%mobiliado%,description.ilike.%mobiliado%');
                } else if (f.furnished === 'semi') {
                    query = query.or('features.cs.{"Semi-Mobiliado"},features.cs.{"Móveis Planejados"},title.ilike.%semi mobiliado%,title.ilike.%semi-mobiliado%,description.ilike.%semi mobiliado%');
                } else if (f.furnished === 'nao') {
                    query = query.not('features', 'cs', '{"Mobiliado"}');
                }

                if (f.seaView && f.seaView.length > 0) {
                    const conditions: string[] = [];
                    if (f.seaView.includes('beira_mar')) {
                        conditions.push('features.cs.{"Frente mar"}', 'title.ilike.%beira mar%', 'title.ilike.%frente mar%', 'description.ilike.%beira mar%', 'description.ilike.%frente mar%');
                    }
                    if (f.seaView.includes('lateral_mar')) {
                        conditions.push('title.ilike.%lateral mar%', 'title.ilike.%lateral ao mar%', 'description.ilike.%lateral mar%', 'description.ilike.%lateral ao mar%');
                    }
                    if (f.seaView.includes('vista_mar')) {
                        conditions.push('features.cs.{"Vista para o mar"}', 'features.cs.{"Vista total para o mar"}', 'title.ilike.%vista mar%', 'title.ilike.%vista para o mar%', 'description.ilike.%vista para o mar%');
                    }
                    if (conditions.length > 0) {
                        query = query.or(conditions.join(','));
                    }
                }
            }

            return query;
            };

            // Painel não precisa das ~23 imagens nem da descrição completa de
            // cada imóvel: isso sozinho passava de 3 MB por carregamento.
            let { data, error } = await build(`${PROPERTY_CARD_COLUMNS},is_featured,owner_name,profiles!corretor_id(full_name)`);
            if (isMissingColumnError(error)) {
                ({ data } = await build('*, profiles!corretor_id(full_name)'));
            }
            setProperties((data || []).map(normalizeCardProperty));
        } catch (err) {
            console.error('Erro ao buscar imóveis:', err);
        }
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchProperties(searchTerm);
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, selectedNeighborhoods, filterCategory, filterMaxPrice, filterRef, filterRooms]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setIsLoading(true);
                // Stats and other data...
                const { count: propsCount } = await supabase.from('properties').select('*', { count: 'exact', head: true });
                const { count: leadsCount } = await supabase.from('leads').select('*', { count: 'exact', head: true });

                const { data: revenueData } = await supabase.from('financial_records').select('amount').eq('status', 'paid');
                const monthlyRevenue = revenueData?.reduce((acc, curr) => acc + Number(curr.amount), 0) || 0;

                const { count: activeProps } = await supabase.from('properties').select('*', { count: 'exact', head: true }).in('status', ['disponivel', 'disponível', 'Disponivel', 'Disponível', 'DISPONIVEL', 'DISPONÍVEL']);

                setStats({
                    totalProperties: propsCount || 0,
                    totalLeads: leadsCount || 0,
                    monthlyRevenue,
                    occupancyRate: propsCount ? Math.round((activeProps! / propsCount) * 100) : 0,
                    conversionRate: leadsCount ? Math.round((activeProps! / leadsCount) * 10) : 0 // Exemplo de cálculo mais dinâmico ou manter 0
                });

                // Get auth user and profile
                const { data: { user: currentUser } } = await supabase.auth.getUser();
                let currentProfile = null;
                if (currentUser) {
                    setCurrentUserEmail(currentUser.email || null);
                    const { data: profile } = await supabase.from('profiles').select('*').eq('id', currentUser.id).single();
                    currentProfile = profile;
                    setCurrentUserProfile(profile);

                    if (profile?.role === 'admin') {
                        const { data: allUsers } = await supabase.from('profiles').select('*');
                        setUsers(allUsers || []);
                    }
                }

                // Initial properties fetch
                await fetchProperties();

                // Fetch leads...
                const { data: allLeads } = await supabase
                    .from('leads')
                    .select('*, properties(title, reference_id), profiles(full_name)')
                    .neq('status', 'arquivado') // Não mostra arquivados no CRM por padrão
                    .order('created_at', { ascending: false });

                setLeads(allLeads || []);

                const { data: recentLeads } = await supabase.from('leads').select('*, properties(title)').order('created_at', { ascending: false }).limit(3);
                const transformedActivities = recentLeads?.map(l => ({
                    type: l.status === 'proposta' ? 'Proposta' : 'Lead',
                    msg: `Interesse em ${l.properties?.title || 'Imóvel'}`,
                    time: new Date(l.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    icon: l.status === 'proposta' ? FileText : Mail
                })) || [];
                setActivities(transformedActivities);

                const { data: requests } = await supabase.from('profiles').select('*').eq('role', 'corretor').eq('is_approved', false);
                setPendingRequests(requests || []);

                const { data: docsList } = await supabase.from('documents').select('*');
                setDocuments(docsList || []);

                const { data: blogPosts } = await supabase.from('blog_posts').select('*').order('created_at', { ascending: false });
                setPosts(blogPosts || []);

                const { data: chatLds } = await supabase.from('chat_leads').select('*').order('created_at', { ascending: false });
                setChatLeads(chatLds || []);

                const { data: vsts } = await supabase.from('visits').select('*').order('visit_date', { ascending: true });
                setVisits(vsts || []);

                const { data: contactData } = await supabase.from('site_settings').select('value').eq('key', 'site_contact').single();
                if (contactData && contactData.value) setSiteContact(contactData.value);
            } catch (err) {
                console.error('Erro ao buscar dados do dashboard:', err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        window.location.href = '/login';
    };

    // Client-side filtering as fallback/additional refinement
    const filteredProperties = properties;

    const menuItems = [
        { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
        { id: 'imoveis', label: 'Imóveis', icon: Building2 },
        { id: 'desabilitados', label: 'Imóveis desabilitados', icon: Power, isLink: true, href: '/painel/imoveis/desabilitados' },
        { id: 'blog', label: 'Blog e conteúdo', icon: Newspaper, roles: ['admin'] },
        { id: 'crm', label: 'CRM / Leads', icon: Users },
        { id: 'financeiro', label: 'Financeiro', icon: DollarSign },
        { id: 'agenda', label: 'Agenda de visitas', icon: Calendar },
        { id: 'documentos', label: 'Documentos', icon: FileText },
        { id: 'parceiros', label: 'Parceiros', icon: Handshake },
        { id: 'marketing', label: 'Marketing IA', icon: Zap },
        { id: 'integracao', label: 'Integrações de portais', icon: Globe, roles: ['admin'] },
        { id: 'config', label: 'Configurações', icon: Settings, roles: ['admin'] },
        { id: 'smart-leads', label: 'Leads IA (Chat)', icon: MessageSquare },
    ];


    const dynamicMenuItems = menuItems.filter(item => {
        if (!item.roles) return true;
        return item.roles.includes(currentUserProfile?.role);
    });

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

    // Trava o scroll do fundo enquanto o menu mobile está aberto
    useEffect(() => {
        if (typeof document === 'undefined') return;
        document.body.style.overflow = isSidebarOpen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [isSidebarOpen]);

    // Notification counts
    const newLeadsCount = leads.filter(l => l.status === 'Novo').length;
    const newChatLeadsCount = chatLeads.filter(l => l.status === 'Novo' || l.status === 'Pendente').length;

    const handleDeleteProperty = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir este imóvel permanentemente? As imagens também serão apagadas. Esta ação não pode ser desfeita.')) return;

        setIsDeleting(id);
        try {
            // 1. Buscar imagens do imóvel
            const { data: prop } = await supabase
                .from('properties')
                .select('images, cover_image')
                .eq('id', id)
                .single();

            // 2. Apagar imagens do storage
            if (prop) {
                const allUrls: string[] = [
                    ...(Array.isArray(prop.images) ? prop.images : []),
                    ...(prop.cover_image ? [prop.cover_image] : []),
                ].filter(Boolean);

                for (const url of allUrls) {
                    try {
                        if (url.includes('r2.dev') || url.includes('r2.cloudflarestorage.com')) {
                            const baseUrl = R2_PUBLIC_URL.endsWith('/') ? R2_PUBLIC_URL.slice(0, -1) : R2_PUBLIC_URL;
                            const key = url.replace(baseUrl + '/', '');
                            await deleteObjectFromR2(key);
                        } else if (url.includes('supabase.co/storage')) {
                            const match = url.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
                            if (match) {
                                await supabase.storage.from(match[1]).remove([match[2]]);
                            }
                        }
                    } catch (imgErr) {
                        console.warn('Erro ao apagar imagem:', url, imgErr);
                    }
                }
            }

            // 3. Deletar o imóvel do banco
            const { error } = await supabase.from('properties').delete().eq('id', id);
            if (error) {
                fireToast('Erro ao excluir imóvel: ' + error.message, 'error');
            } else {
                setProperties(properties.filter(p => p.id !== id));
                fireToast('Imóvel e imagens excluídos com sucesso!', 'success');
            }
        } catch (err: any) {
            fireToast('Erro ao excluir: ' + (err.message || 'Erro desconhecido'), 'error');
        } finally {
            setIsDeleting(null);
        }
    };

    if (isLoading) {
        return (
            <div className={clsx("min-h-screen flex items-center justify-center px-6", isDarkMode ? "bg-[#0b1120]" : "bg-[#f8fafc]")}>
                <div className="flex flex-col items-center gap-4 text-center">
                    <Loader2 className={clsx("h-12 w-12 animate-spin", isDarkMode ? "text-[#10b981]" : "text-[#1B263B]")} />
                    <p className={clsx("text-[11px] sm:text-[12px] font-black uppercase tracking-[0.25em] sm:tracking-[0.3em]", isDarkMode ? "text-slate-400" : "text-[#1B263B]/40")}>Carregando Seu Sistema</p>
                </div>
            </div>
        );
    }

    const currentMenuLabel = dynamicMenuItems.find(i => i.id === currentTab)?.label
        || (currentTab === 'perfil' ? 'Meu Perfil' : 'Painel');

    return (
        <div className={clsx(
            "kf-admin min-h-screen flex flex-col lg:flex-row relative transition-colors duration-500 overflow-x-clip",
            isDarkMode ? "bg-[#0b1120] text-slate-100 dark-theme" : "bg-[#f6f8fb] text-slate-800"
        )}>
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[65] lg:hidden animate-in fade-in duration-200"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Mobile Header */}
            <header className={clsx(
                "lg:hidden h-16 flex items-center justify-between px-4 sticky top-0 z-[60] border-b backdrop-blur-xl",
                isDarkMode ? "bg-[#0f172a]/95 border-slate-800 text-white" : "bg-white/90 border-slate-200/80 text-slate-800"
            )}>
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 bg-gradient-to-br from-[#10b981] to-emerald-600 rounded-xl flex items-center justify-center shadow-sm shadow-emerald-500/20 shrink-0">
                        <Building2 className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex flex-col leading-none min-w-0">
                        <span className={clsx("text-sm font-extrabold tracking-tight truncate", isDarkMode ? "text-white" : "text-[#1B263B]")}>KF Imóveis</span>
                        <span className="text-[10px] font-semibold text-slate-400 tracking-wide mt-0.5 truncate">{currentMenuLabel}</span>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        onClick={() => setIsMobileSearchOpen((v) => !v)}
                        aria-label="Buscar imóvel"
                        aria-expanded={isMobileSearchOpen}
                        className={clsx("h-10 w-10 rounded-xl border flex items-center justify-center transition-colors active:scale-95", isDarkMode ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-200 text-slate-600")}
                    >
                        <Search className="h-[18px] w-[18px]" />
                    </button>
                    <button
                        onClick={() => { setCurrentTab('crm'); router.push('/painel?tab=crm', { scroll: false }); }}
                        aria-label="Abrir CRM / Leads"
                        className={clsx("relative h-10 w-10 rounded-xl border flex items-center justify-center transition-colors active:scale-95", isDarkMode ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-200 text-slate-600")}
                    >
                        <Bell className="h-[18px] w-[18px]" />
                        {newLeadsCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 border-2 border-white rounded-full flex items-center justify-center text-[9px] text-white font-bold">{newLeadsCount}</span>
                        )}
                    </button>
                    <button
                        onClick={() => setIsDarkMode(!isDarkMode)}
                        aria-label={isDarkMode ? "Ativar modo claro" : "Ativar modo escuro"}
                        className={clsx("h-10 w-10 rounded-xl border flex items-center justify-center transition-colors active:scale-95", isDarkMode ? "bg-slate-800 border-slate-700 text-yellow-400" : "bg-white border-slate-200 text-slate-500")}
                    >
                        {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    </button>
                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        aria-label={isSidebarOpen ? "Fechar menu" : "Abrir menu"}
                        aria-expanded={isSidebarOpen}
                        className={clsx("h-10 w-10 rounded-xl border flex items-center justify-center transition-colors active:scale-95", isDarkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-[#1B263B] border-[#1B263B] text-white")}
                    >
                        {isSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </header>

            {isMobileSearchOpen && (
                <div className={clsx(
                    "lg:hidden sticky top-16 z-[55] px-3 sm:px-4 py-3 border-b backdrop-blur-xl max-h-[calc(100dvh-4rem)] overflow-y-auto",
                    isDarkMode ? "bg-[#0f172a]/95 border-slate-800" : "bg-white/95 border-slate-200/80"
                )}>
                    <GlobalSearch
                        theme="light"
                        variant="bar"
                        onFilterChange={(newFilters) => {
                            setAdminFilters(newFilters);
                            fetchProperties(searchTerm, newFilters);
                            setCurrentTab('imoveis');
                            router.push('/painel?tab=imoveis', { scroll: false });
                            setIsMobileSearchOpen(false);
                        }}
                        onResetFilters={() => {
                            setAdminFilters({});
                            fetchProperties(searchTerm, {});
                            setIsMobileSearchOpen(false);
                        }}
                    />
                </div>
            )}

            {/* Sidebar */}
            <aside className={clsx(
                "w-[min(300px,86vw)] shrink-0 border-r fixed lg:sticky top-0 h-[100dvh] lg:h-screen z-[70] flex flex-col transition-transform duration-300 shadow-2xl lg:shadow-none",
                isDarkMode ? "bg-[#0f172a] text-slate-100 border-slate-800" : "bg-white text-slate-700 border-slate-200/80",
                isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            )}>
                <div className="px-5 sm:px-6 pt-6 pb-4">
                    <div className="flex items-center justify-between gap-3 mb-6">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="h-10 w-10 bg-gradient-to-br from-[#10b981] to-emerald-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                                <Building2 className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex flex-col leading-none min-w-0">
                                <span className={clsx("text-base font-extrabold tracking-tight truncate", isDarkMode ? "text-white" : "text-[#1B263B]")}>KF Imóveis</span>
                                <span className="text-[11px] font-medium text-slate-400 mt-1">Painel de gestão</span>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsSidebarOpen(false)}
                            aria-label="Fechar menu"
                            className={clsx("lg:hidden h-9 w-9 rounded-xl border flex items-center justify-center shrink-0", isDarkMode ? "bg-slate-800 border-slate-700 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-500")}
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <div className={clsx(
                        "flex items-center gap-3 p-3 rounded-2xl border",
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-slate-50 border-slate-100"
                    )}>
                        <div className={clsx("h-11 w-11 rounded-full bg-[#1B263B] text-white flex items-center justify-center text-sm font-bold overflow-hidden shrink-0 ring-2 shadow-sm", isDarkMode ? "ring-slate-700" : "ring-white")}>
                            {currentUserProfile?.avatar_url ? (
                                <img src={currentUserProfile.avatar_url} className="w-full h-full object-cover" alt="" />
                            ) : (
                                (currentUserProfile?.full_name?.charAt(0) || 'U').toUpperCase()
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className={clsx("text-sm font-semibold truncate", isDarkMode ? "text-white" : "text-slate-800")}>{currentUserProfile?.full_name || 'Usuário'}</p>
                            <p className="text-[11px] font-medium text-slate-400 capitalize">{currentUserProfile?.role || 'Acesso'}</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto custom-scrollbar px-3 sm:px-4 pb-4 space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-2 px-3 mt-2">Menu</p>
                    {dynamicMenuItems.map((item) => {
                        const isActive = currentTab === item.id;
                        if ((item as any).isLink) {
                            return (
                                <Link
                                    key={item.id}
                                    href={(item as any).href}
                                    onClick={() => setIsSidebarOpen(false)}
                                    className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group text-amber-600 hover:bg-amber-50 font-medium"
                                >
                                    <item.icon className="h-[18px] w-[18px] text-amber-500 shrink-0" />
                                    <span className="text-[13px] truncate">{item.label}</span>
                                </Link>
                            );
                        }
                        return (
                            <button
                                key={item.id}
                                onClick={() => {
                                    setCurrentTab(item.id as Tab);
                                    setIsSidebarOpen(false);
                                    router.push(`/painel?tab=${item.id}`, { scroll: false });
                                }}
                                className={clsx(
                                    "w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
                                    isActive
                                        ? (isDarkMode ? "bg-emerald-500/10 text-emerald-400 font-semibold" : "bg-emerald-50 text-emerald-700 font-semibold")
                                        : (isDarkMode ? "text-slate-400 hover:bg-slate-800 hover:text-slate-200" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800")
                                )}
                            >
                                <span className={clsx("absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-full transition-all", isActive ? "bg-emerald-500 opacity-100" : "opacity-0")} />
                                <item.icon className={clsx("h-[18px] w-[18px] shrink-0", isActive ? "text-emerald-500" : "text-slate-400 group-hover:text-slate-600")} />
                                <span className="text-[13px] truncate">{item.label}</span>
                                {item.id === 'crm' && newLeadsCount > 0 && (
                                    <span className="ml-auto min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{newLeadsCount}</span>
                                )}
                                {item.id === 'smart-leads' && newChatLeadsCount > 0 && (
                                    <span className="ml-auto min-w-[20px] h-5 px-1.5 bg-emerald-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{newChatLeadsCount}</span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                <div className={clsx("p-3 sm:p-4 space-y-1 border-t pb-[max(0.75rem,env(safe-area-inset-bottom))]", isDarkMode ? "border-slate-800" : "border-slate-100")}>
                    <Link
                        href="/"
                        className={clsx("w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group", isDarkMode ? "text-slate-400 hover:bg-slate-800 hover:text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800")}
                    >
                        <Globe className="h-[18px] w-[18px]" />
                        <span className="text-[13px] font-medium">Ver site</span>
                    </Link>
                    <button
                        onClick={() => {
                            setCurrentTab('perfil');
                            setIsSidebarOpen(false);
                            router.push(`/painel?tab=perfil`, { scroll: false });
                        }}
                        className={clsx(
                            "w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group",
                            currentTab === 'perfil'
                                ? (isDarkMode ? "bg-slate-800 text-white font-semibold" : "bg-slate-100 text-slate-800 font-semibold")
                                : (isDarkMode ? "text-slate-400 hover:bg-slate-800 hover:text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800")
                        )}
                    >
                        <User className="h-[18px] w-[18px]" />
                        <span className="text-[13px] font-medium">Meu perfil</span>
                    </button>
                    <button
                        onClick={() => { handleSignOut(); setIsSidebarOpen(false); }}
                        className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-500 hover:bg-red-50 transition-all group"
                    >
                        <LogOut className="h-[18px] w-[18px]" />
                        <span className="text-[13px] font-medium">Sair</span>
                    </button>
                </div>
            </aside>

            {/* Content Area */}
            <main className="flex-1 flex flex-col min-w-0 min-h-[calc(100dvh-64px)] lg:min-h-screen">
                {/* Header Desktop */}
                <header className={clsx(
                    "hidden lg:flex h-[72px] border-b items-center justify-between px-8 sticky top-0 z-[60] transition-all",
                    isDarkMode ? "bg-[#0f172a]/90 backdrop-blur-xl border-slate-800" : "bg-white/90 backdrop-blur-xl border-slate-200/80"
                )}>
                    <div className="flex items-center gap-6 min-w-0">
                        <div className="min-w-0">
                            <p className={clsx("text-[11px] font-semibold uppercase tracking-[0.16em]", isDarkMode ? "text-slate-500" : "text-slate-400")}>Painel</p>
                            <h1 className={clsx("text-lg font-bold tracking-tight truncate", isDarkMode ? "text-white" : "text-slate-800")}>{currentMenuLabel}</h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-[340px]">
                            <AdminSearchBar />
                        </div>
                        <div className={clsx("h-8 w-px mx-1", isDarkMode ? "bg-slate-800" : "bg-slate-200")} />
                        <button
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            className={clsx(
                                "h-10 w-10 rounded-xl flex items-center justify-center transition-all border",
                                isDarkMode ? "bg-slate-800 border-slate-700 text-yellow-400 hover:bg-slate-700" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                            )}
                            title={isDarkMode ? "Modo claro" : "Modo escuro"}
                        >
                            {isDarkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
                        </button>
                        <button
                            onClick={() => setCurrentTab('crm')}
                            className={clsx(
                                "h-10 w-10 rounded-xl flex items-center justify-center relative transition-colors border",
                                isDarkMode ? "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                            )}
                            title="Leads CRM"
                        >
                            <Bell className="h-[18px] w-[18px]" />
                            {newLeadsCount > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-red-500 border-2 border-white rounded-full flex items-center justify-center text-[9px] text-white font-bold">
                                    {newLeadsCount}
                                </span>
                            )}
                        </button>
                        <button
                            onClick={() => setCurrentTab('smart-leads')}
                            className={clsx(
                                "h-10 w-10 rounded-xl flex items-center justify-center relative transition-colors border",
                                isDarkMode ? "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                            )}
                            title="Leads IA"
                        >
                            <MessageSquare className="h-[18px] w-[18px]" />
                            {newChatLeadsCount > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-emerald-500 border-2 border-white rounded-full flex items-center justify-center text-[9px] text-white font-bold">
                                    {newChatLeadsCount}
                                </span>
                            )}
                        </button>
                        <div className={clsx("h-8 w-px mx-1", isDarkMode ? "bg-slate-800" : "bg-slate-200")} />
                        <button
                            onClick={() => { setCurrentTab('perfil'); router.push('/painel?tab=perfil', { scroll: false }); }}
                            className={clsx("flex items-center gap-3 pl-1 pr-2 py-1 rounded-xl transition-all", isDarkMode ? "hover:bg-slate-800" : "hover:bg-slate-50")}
                        >
                            <div className="h-9 w-9 rounded-full bg-[#1B263B] text-white flex items-center justify-center text-sm font-bold overflow-hidden ring-2 ring-slate-100">
                                {currentUserProfile?.avatar_url ? (
                                    <img src={currentUserProfile.avatar_url} className="w-full h-full object-cover" alt="" />
                                ) : (
                                    (currentUserProfile?.full_name?.charAt(0) || 'U').toUpperCase()
                                )}
                            </div>
                            <div className="flex flex-col text-left leading-tight">
                                <span className={clsx("text-sm font-semibold max-w-[160px] truncate", isDarkMode ? "text-white" : "text-slate-800")}>{currentUserProfile?.full_name || 'Usuário'}</span>
                                <span className="text-[11px] text-slate-400 capitalize">{currentUserProfile?.role || 'Acesso'}</span>
                            </div>
                            <ChevronDown className="h-4 w-4 text-slate-400 ml-1" />
                        </button>
                    </div>
                </header>

                <div className="p-3.5 sm:p-5 md:p-8 space-y-5 sm:space-y-6">

                    {currentTab === 'overview' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            {/* Welcome */}
                            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                                <div>
                                    <p className={clsx("text-sm font-medium mb-1", isDarkMode ? "text-slate-400" : "text-slate-500")}>Bem-vindo de volta,</p>
                                    <h2 className={clsx("text-2xl md:text-3xl font-bold tracking-tight", isDarkMode ? "text-white" : "text-slate-900")}>
                                        {currentUserProfile?.full_name?.split(' ')[0] || 'Admin'} <span className="inline-block">👋</span>
                                    </h2>
                                    <p className="text-sm text-slate-400 mt-1 capitalize">
                                        {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Link href="/painel/imoveis/novo" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-emerald-600 text-white px-5 py-3 sm:py-2.5 rounded-xl text-sm font-semibold shadow-sm shadow-emerald-500/20 transition-all active:scale-[0.98]">
                                        <Plus className="h-4 w-4" /> Novo imóvel
                                    </Link>
                                </div>
                            </div>

                            {/* KPI Grid */}
                            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-5">
                                {[
                                    { label: 'Receita mensal', value: `R$ ${stats.monthlyRevenue.toLocaleString('pt-BR')}`, sub: 'Total recebido', icon: DollarSign, iconBg: 'bg-emerald-50 text-emerald-600', iconBgDark: 'bg-emerald-500/10 text-emerald-400' },
                                    { label: 'Total de leads', value: stats.totalLeads.toString(), sub: 'Cadastrados no sistema', icon: UserPlus, iconBg: 'bg-blue-50 text-blue-600', iconBgDark: 'bg-blue-500/10 text-blue-400' },
                                    { label: 'Imóveis ativos', value: stats.totalProperties.toString(), sub: 'Publicados no site', icon: Building2, iconBg: 'bg-violet-50 text-violet-600', iconBgDark: 'bg-violet-500/10 text-violet-400' },
                                    { label: 'Taxa de ocupação', value: `${stats.occupancyRate}%`, sub: 'Imóveis disponíveis', icon: TrendingUp, iconBg: 'bg-amber-50 text-amber-600', iconBgDark: 'bg-amber-500/10 text-amber-400' },
                                ].map((stat, i) => (
                                    <div key={i} className={clsx(
                                        "p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-md transition-all min-w-0",
                                        isDarkMode ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200/80"
                                    )}>
                                        <div className="flex items-start justify-between gap-3 mb-4 sm:mb-5">
                                            <div className={clsx("h-10 w-10 sm:h-11 sm:w-11 rounded-xl flex items-center justify-center shrink-0", isDarkMode ? stat.iconBgDark : stat.iconBg)}>
                                                <stat.icon className="h-5 w-5" />
                                            </div>
                                            <span className={clsx("text-[11px] font-medium px-2.5 py-1 rounded-full", isDarkMode ? "bg-slate-800 text-slate-400" : "bg-slate-50 text-slate-500")}>Geral</span>
                                        </div>
                                        <p className={clsx("text-xs sm:text-sm font-medium mb-1", isDarkMode ? "text-slate-400" : "text-slate-500")}>{stat.label}</p>
                                        <h4 className={clsx("text-2xl sm:text-3xl font-bold tracking-tight mb-1.5 break-words", isDarkMode ? "text-white" : "text-slate-900")}>{stat.value}</h4>
                                        <p className="text-[11px] sm:text-xs text-slate-400">{stat.sub}</p>
                                    </div>
                                ))}
                            </div>
                            {/* Bottom Grid: Agenda + Activities */}
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
                                {/* Agenda de Visitas */}
                                <div className={clsx("rounded-2xl border shadow-sm overflow-hidden", isDarkMode ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200/80")}>
                                    <div className={clsx("px-4 sm:px-6 py-4 sm:py-5 border-b flex items-center justify-between gap-3", isDarkMode ? "border-slate-800" : "border-slate-100")}>
                                        <div className="flex items-center gap-3">
                                            <div className={clsx("h-10 w-10 rounded-xl flex items-center justify-center", isDarkMode ? "bg-emerald-500/10 text-emerald-400" : "bg-emerald-50 text-emerald-600")}>
                                                <Calendar className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h3 className={clsx("text-base font-semibold", isDarkMode ? "text-white" : "text-slate-900")}>Agenda de hoje</h3>
                                                <p className="text-xs text-slate-400">Visitas agendadas para o dia</p>
                                            </div>
                                        </div>
                                        <span className={clsx("text-xs font-semibold px-2.5 py-1 rounded-full", isDarkMode ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600")}>
                                            {visits.filter(v => { const today = new Date().toISOString().split('T')[0]; return v.status === 'agendado' && v.visit_date === today; }).length}
                                        </span>
                                    </div>
                                    <div className="p-4">
                                        {(() => {
                                            const today = new Date().toISOString().split('T')[0];
                                            const todays = visits.filter(v => v.status === 'agendado' && v.visit_date === today).slice(0, 4);
                                            if (todays.length === 0) {
                                                return (
                                                    <div className="py-10 text-center">
                                                        <div className={clsx("h-12 w-12 rounded-2xl flex items-center justify-center mx-auto mb-3", isDarkMode ? "bg-slate-800 text-slate-500" : "bg-slate-50 text-slate-300")}>
                                                            <Calendar className="h-6 w-6" />
                                                        </div>
                                                        <p className={clsx("text-sm font-medium", isDarkMode ? "text-slate-300" : "text-slate-700")}>Nenhuma visita hoje</p>
                                                        <p className="text-xs text-slate-400 mt-1">Quando houver visitas agendadas, elas aparecem aqui.</p>
                                                    </div>
                                                );
                                            }
                                            return (
                                                <div className="space-y-3">
                                                    {todays.map((v, i) => (
                                                        <div key={i} onClick={() => setCurrentTab('agenda')} className={clsx("p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-4", isDarkMode ? "bg-slate-800/50 border-slate-700 hover:bg-slate-800" : "bg-slate-50/70 border-slate-100 hover:bg-slate-50 hover:border-slate-200")}>
                                                            <div className="min-w-0">
                                                                <p className={clsx("text-sm font-semibold truncate", isDarkMode ? "text-white" : "text-slate-800")}>{v.client_name}</p>
                                                                <p className="text-xs text-slate-400 mt-0.5">{v.property_ids?.length || 0} imóvel(is) selecionado(s)</p>
                                                            </div>
                                                            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg shrink-0">{String(v.visit_time).slice(0,5)}h</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            );
                                        })()}
                                        <button onClick={() => setCurrentTab('agenda')} className={clsx("w-full mt-4 py-2.5 rounded-xl text-sm font-medium border transition-colors", isDarkMode ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-slate-200 text-slate-600 hover:bg-slate-50")}>
                                            Ver agenda completa
                                        </button>
                                    </div>
                                </div>

                                {/* Atividades Recentes */}
                                <div className={clsx("rounded-2xl border shadow-sm overflow-hidden", isDarkMode ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200/80")}>
                                    <div className={clsx("px-4 sm:px-6 py-4 sm:py-5 border-b flex items-center justify-between gap-3", isDarkMode ? "border-slate-800" : "border-slate-100")}>
                                        <div className="flex items-center gap-3">
                                            <div className={clsx("h-10 w-10 rounded-xl flex items-center justify-center", isDarkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600")}>
                                                <BarChart3 className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h3 className={clsx("text-base font-semibold", isDarkMode ? "text-white" : "text-slate-900")}>Atividades recentes</h3>
                                                <p className="text-xs text-slate-400">Últimas movimentações do CRM</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4">
                                        {activities.length > 0 ? (
                                            <div className="space-y-2">
                                                {activities.map((activity, i) => (
                                                    <div key={i} onClick={() => setCurrentTab('crm')} className={clsx("flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all", isDarkMode ? "hover:bg-slate-800" : "hover:bg-slate-50")}>
                                                        <div className={clsx("h-10 w-10 min-w-[40px] rounded-xl flex items-center justify-center border", isDarkMode ? "bg-slate-800 border-slate-700 text-slate-300" : "bg-white border-slate-200 text-slate-500")}>
                                                            <activity.icon className="h-4 w-4" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center justify-between gap-3">
                                                                <span className={clsx("text-sm font-medium truncate", isDarkMode ? "text-slate-100" : "text-slate-800")}>{activity.msg}</span>
                                                                <span className="text-[11px] text-slate-400 shrink-0">{activity.time}</span>
                                                            </div>
                                                            <p className="text-xs text-slate-400 mt-0.5">{activity.type}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="py-10 text-center">
                                                <div className={clsx("h-12 w-12 rounded-2xl flex items-center justify-center mx-auto mb-3", isDarkMode ? "bg-slate-800 text-slate-500" : "bg-slate-50 text-slate-300")}>
                                                    <BarChart3 className="h-6 w-6" />
                                                </div>
                                                <p className={clsx("text-sm font-medium", isDarkMode ? "text-slate-300" : "text-slate-700")}>Nenhuma atividade recente</p>
                                                <p className="text-xs text-slate-400 mt-1">As interações dos leads aparecerão aqui.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {currentTab === 'imoveis' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                                <div>
                                    <p className={clsx("text-sm font-medium mb-1", isDarkMode ? "text-slate-400" : "text-slate-500")}>Catálogo</p>
                                    <h2 className={clsx("text-2xl font-bold tracking-tight", isDarkMode ? "text-white" : "text-slate-900")}>Gestão de imóveis</h2>
                                    <p className="text-sm text-slate-400 mt-1">{properties.length} imóvel(is) encontrado(s)</p>
                                </div>
                                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-3">
                                    <Link href="/painel/imoveis/desabilitados" className="w-full sm:w-auto">
                                        <button className={clsx("w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-3 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all active:scale-[0.98]", isDarkMode ? "border-slate-700 text-slate-200 hover:bg-slate-800" : "border-slate-200 text-slate-700 hover:bg-slate-50 bg-white")}>
                                            <Power className="h-4 w-4 text-amber-500 shrink-0" /> Desabilitados
                                        </button>
                                    </Link>
                                    <Link href="/painel/imoveis/novo" className="w-full sm:w-auto">
                                        <button className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-emerald-600 text-white px-3 sm:px-5 py-3 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold shadow-sm shadow-emerald-500/20 transition-all active:scale-[0.98]">
                                            <Plus className="h-4 w-4 shrink-0" /> Cadastrar imóvel
                                        </button>
                                    </Link>
                                </div>
                            </div>

                            <div className={clsx("relative z-20 p-3 sm:p-4 md:p-5 rounded-2xl border shadow-sm", isDarkMode ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200/80")}>
                                <div className="flex items-center justify-between mb-4 px-1 gap-3">
                                    <div className="flex items-center gap-2 shrink-0">
                                        <Filter className="h-4 w-4 text-slate-400" />
                                        <span className={clsx("text-sm font-semibold", isDarkMode ? "text-slate-200" : "text-slate-700")}>Filtros</span>
                                    </div>
                                    <span className="text-[11px] sm:text-xs text-slate-400 truncate">Use os filtros para refinar a lista</span>
                                </div>
                                <GlobalSearch
                                    theme="light"
                                    variant="bar"
                                    onFilterChange={(newFilters) => {
                                        setAdminFilters(newFilters);
                                        fetchProperties(searchTerm, newFilters);
                                    }}
                                    onResetFilters={() => {
                                        setAdminFilters({});
                                        fetchProperties(searchTerm, {});
                                    }}
                                />
                            </div>

                            {/* Property Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6">
                                {filteredProperties.length > 0 ? filteredProperties.map((item, i) => (
                                    <div key={i} className={clsx(
                                        "rounded-2xl overflow-hidden group border shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col",
                                        isDarkMode ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200/80"
                                    )}>
                                        <div className="h-44 sm:h-48 overflow-hidden relative bg-slate-100">
                                            <img src={item.images?.[0] || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                                            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                                                <span className="bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wide text-slate-700 shadow-sm">Ref: {item.reference_id}</span>
                                                <span className={clsx(
                                                    "px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wide shadow-sm capitalize",
                                                    (item.status || '').toLowerCase().includes('dispon') ? "bg-emerald-500 text-white" : "bg-slate-700 text-white"
                                                )}>{item.status || '—'}</span>
                                            </div>
                                        </div>
                                        <div className="p-4 sm:p-5 flex-1 flex flex-col">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mb-2">
                                                    <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                                                    <span className="truncate">{item.neighborhood || 'Bairro não informado'}</span>
                                                </div>
                                                <h4 className={clsx("text-[15px] font-semibold leading-snug line-clamp-2 mb-3", isDarkMode ? "text-white" : "text-slate-800")}>{item.title}</h4>
                                                <p className={clsx("text-xl font-bold tracking-tight mb-4", isDarkMode ? "text-emerald-400" : "text-slate-900")}>
                                                    {item.price ? item.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Sob consulta'}
                                                </p>
                                                <div className={clsx("grid grid-cols-5 gap-1 sm:gap-2 py-3 border-y", isDarkMode ? "border-slate-800" : "border-slate-100")}>
                                                    <div className="text-center">
                                                        <Bed className="h-4 w-4 text-slate-400 mx-auto mb-1" />
                                                        <span className={clsx("text-[11px] font-semibold", isDarkMode ? "text-slate-300" : "text-slate-700")}>{item.rooms ?? 0}</span>
                                                        <p className="text-[10px] text-slate-400">Dorm.</p>
                                                    </div>
                                                    <div className="text-center">
                                                        <BedDouble className="h-4 w-4 text-slate-400 mx-auto mb-1" />
                                                        <span className={clsx("text-[11px] font-semibold", isDarkMode ? "text-slate-300" : "text-slate-700")}>{item.suites ?? 0}</span>
                                                        <p className="text-[10px] text-slate-400">Suíte</p>
                                                    </div>
                                                    <div className="text-center">
                                                        <Bath className="h-4 w-4 text-slate-400 mx-auto mb-1" />
                                                        <span className={clsx("text-[11px] font-semibold", isDarkMode ? "text-slate-300" : "text-slate-700")}>{item.bathrooms ?? 0}</span>
                                                        <p className="text-[10px] text-slate-400">WC</p>
                                                    </div>
                                                    <div className="text-center">
                                                        <Car className="h-4 w-4 text-slate-400 mx-auto mb-1" />
                                                        <span className={clsx("text-[11px] font-semibold", isDarkMode ? "text-slate-300" : "text-slate-700")}>{item.parking_spaces ?? 0}</span>
                                                        <p className="text-[10px] text-slate-400">Vagas</p>
                                                    </div>
                                                    <div className="text-center">
                                                        <Maximize2 className="h-4 w-4 text-slate-400 mx-auto mb-1" />
                                                        <span className={clsx("text-[11px] font-semibold", isDarkMode ? "text-slate-300" : "text-slate-700")}>{item.area ?? 0}</span>
                                                        <p className="text-[10px] text-slate-400">m²</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="pt-4 flex items-center gap-2">
                                                <button
                                                    onClick={() => setSelectedProperty(item)}
                                                    className={clsx("h-10 w-10 sm:h-9 sm:w-9 shrink-0 rounded-lg flex items-center justify-center border transition-colors", isDarkMode ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800")}
                                                    title="Visualizar"
                                                >
                                                    <Search className="h-4 w-4" />
                                                </button>
                                                <Link href={`/painel/imoveis/editar/${item.id}`}>
                                                    <button className={clsx("h-10 w-10 sm:h-9 sm:w-9 rounded-lg flex items-center justify-center border transition-colors", isDarkMode ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800")} title="Editar">
                                                        <Edit2 className="h-4 w-4" />
                                                    </button>
                                                </Link>
                                                <button
                                                    onClick={() => handleDeleteProperty(item.id)}
                                                    disabled={isDeleting === item.id}
                                                    className={clsx("h-10 w-10 sm:h-9 sm:w-9 shrink-0 rounded-lg flex items-center justify-center border transition-colors disabled:opacity-50", isDarkMode ? "border-slate-700 text-slate-300 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30" : "border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200")}
                                                    title="Excluir"
                                                >
                                                    {isDeleting === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        const url = `${window.location.origin}/imovel/${item.slug}`;
                                                        const message = `Confira este imóvel: ${item.title} - ${url}`;
                                                        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
                                                    }}
                                                    className="flex-1 min-w-0 inline-flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 h-10 sm:h-9 rounded-lg text-xs font-semibold hover:bg-emerald-100 transition-colors border border-emerald-100"
                                                >
                                                    <Share2 className="h-3.5 w-3.5" /> Compartilhar
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <div className={clsx("col-span-full py-16 text-center rounded-2xl border border-dashed", isDarkMode ? "bg-slate-900/40 border-slate-700" : "bg-white border-slate-200")}>
                                        <div className={clsx("h-14 w-14 rounded-2xl flex items-center justify-center mx-auto mb-4", isDarkMode ? "bg-slate-800 text-slate-500" : "bg-slate-50 text-slate-300")}>
                                            <Building2 className="h-7 w-7" />
                                        </div>
                                        <p className={clsx("text-sm font-semibold", isDarkMode ? "text-slate-200" : "text-slate-800")}>Nenhum imóvel encontrado</p>
                                        <p className="text-xs text-slate-400 mt-1 mb-4">Tente ajustar os filtros ou cadastrar um novo imóvel.</p>
                                        <button onClick={() => setSearchTerm('')} className="text-sm font-medium text-emerald-600 hover:text-emerald-700">Limpar busca</button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {currentTab === 'agenda' && (
                        <VisitsManagement 
                            properties={properties}
                            leads={leads}
                            chatLeads={chatLeads}
                            visits={visits}
                            onRefresh={() => window.location.reload()}
                            currentUserProfile={currentUserProfile}
                        />
                    )}

                    {currentTab === 'blog' && <BlogSection posts={posts} setPosts={setPosts} />}
                    {currentTab === 'marketing' && <MarketingSection properties={properties} />}
                    {currentTab === 'integracao' && <IntegracaoSection properties={properties} />}
                    {currentTab === 'smart-leads' && <SmartLeadsSection />}

                    {currentTab === 'documentos' && (
                        <div className="space-y-6 sm:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-8">
                                <div className="lg:col-span-2 space-y-6 md:space-y-8">
                                    <div className="bg-white p-4 sm:p-6 md:p-8 rounded-3xl md:rounded-[40px] border border-slate-100 shadow-sm">
                                        <h3 className="text-base sm:text-xl font-black tracking-tighter uppercase mb-5 sm:mb-8">Arquivos Recentes</h3>
                                        <div className="space-y-3 sm:space-y-4">
                                            {documents.length > 0 ? documents.map((doc, i) => (
                                                <div key={i} className="flex items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-slate-100 sm:border-transparent sm:hover:border-slate-100 group">
                                                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                                        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-[#10b981]/10 flex items-center justify-center shrink-0">
                                                            <FileText className="h-5 w-5 sm:h-6 sm:w-6 text-[#10b981]" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs sm:text-sm font-black text-[#1B263B] truncate">{doc.file_name}</p>
                                                            <p className="text-[10px] sm:text-[12px] font-bold text-slate-400 uppercase tracking-widest truncate">{doc.file_type || 'Geral'}</p>
                                                        </div>
                                                    </div>
                                                    <button className="h-10 w-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-[#10b981] shadow-sm shrink-0 transition-all">
                                                        <Download className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            )) : (
                                                <div className="py-10 sm:py-12 text-center">
                                                    <p className="text-[11px] sm:text-sm font-bold text-slate-400 uppercase tracking-widest">Nenhum documento encontrado</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6 md:space-y-8">
                                    <div className="bg-[#1B263B] p-6 sm:p-8 md:p-10 rounded-3xl md:rounded-[50px] shadow-2xl space-y-5 sm:space-y-8">
                                        <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-2xl bg-[#10b981]/20 flex items-center justify-center">
                                            <Plus className="h-6 w-6 sm:h-8 sm:w-8 text-[#10b981]" />
                                        </div>
                                        <div>
                                            <h4 className="text-white text-lg sm:text-xl font-black tracking-tighter uppercase mb-2">Upload de Arquivos</h4>
                                            <p className="text-white/40 text-[11px] sm:text-[12px] font-bold uppercase tracking-wider sm:tracking-widest leading-relaxed">Arraste contratos, certidões ou documentos dos proprietários para arquivamento digital seguro.</p>
                                        </div>
                                        <div className="p-6 sm:p-8 border-2 border-dashed border-white/10 rounded-3xl text-center hover:border-[#10b981]/40 transition-colors cursor-pointer group">
                                            <Download className="h-7 w-7 sm:h-8 sm:w-8 text-white/10 mx-auto mb-3 sm:mb-4 group-hover:text-[#10b981] transition-all" />
                                            <p className="text-[11px] font-black text-white/40 uppercase tracking-widest">Clique ou arraste aqui</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {currentTab === 'config' && currentUserProfile?.role === 'admin' && (
                        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                             {/* Sub-tabs de Configuração */}
                             <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 pb-3 sm:mx-0 sm:px-0 sm:pb-4 md:flex-wrap md:gap-3 md:pb-8 border-b border-slate-100">
                                {[
                                    { id: 'visual', label: 'Marca e Estilo', icon: Palette },
                                    { id: 'home', label: 'Layout da Home', icon: Layout },
                                    { id: 'contatos', label: 'Canais de Contato', icon: MessageSquare },
                                    { id: 'sobre', label: 'Sobre Nós', icon: Info },
                                    { id: 'features', label: 'Características', icon: List },
                                    { id: 'specs', label: 'Atributos principais', icon: Star },
                                    { id: 'chat_ai', label: 'Config. Chat IA', icon: Zap },
                                    { id: 'master', label: 'Gestão de Acesso', icon: ShieldCheck },
                                    { id: 'sede', label: 'Sede e Mapas', icon: MapPin },
                                    { id: 'bairros', label: 'Cidades e Bairros', icon: MapPin },
                                    { id: 'pixels', label: 'Pixel & Remarketing', icon: Target }
                                ].map(st => (
                                    <button
                                        key={st.id}
                                        onClick={() => setConfigTab(st.id as any)}
                                        className={clsx(
                                            "shrink-0 whitespace-nowrap flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-all sm:px-4 md:px-6 md:py-3 md:rounded-2xl md:gap-3 md:text-[12px] md:tracking-widest",
                                            configTab === st.id ? "bg-[#1B263B] text-white shadow-xl" : "bg-white text-slate-400 border border-slate-100 hover:border-[#1B263B] hover:text-[#1B263B]"
                                        )}
                                    >
                                        <st.icon className="h-4 w-4 shrink-0" />
                                        {st.label}
                                    </button>
                                ))}
                            </div>

                            <div className="mt-8">
                                {configTab === 'visual' && <ThemeConfigSection />}
                                {configTab === 'pixels' && <PixelConfigSection />}
                                {configTab === 'home' && (
                                    <div className="space-y-12">
                                        <HomeConfigSection />
                                        <HomeSettingsSection />
                                    </div>
                                )}
                                {configTab === 'contatos' && <ContactSettingsSection />}
                                {configTab === 'features' && <FeaturesConfigSection />}
                                {configTab === 'specs' && <SpecsConfigSection />}
                                {configTab === 'sede' && <HQConfigSection />}
                                {configTab === 'sobre' && <AboutConfigSection />}
                                {configTab === 'bairros' && <LocationsConfigSection />}
                                {configTab === 'chat_ai' && <ChatAIConfigSection />}
                                {configTab === 'master' && (
                                    <div className="space-y-12">
                                        <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm">
                                            <header className="flex justify-between items-center gap-4 mb-6 sm:mb-10 md:mb-12">
                                                <div className="min-w-0">
                                                    <h3 className="text-lg sm:text-2xl md:text-3xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Gestão de Acesso</h3>
                                                    <p className="text-slate-400 font-bold text-[10px] sm:text-[12px] uppercase tracking-wider sm:tracking-widest">Controle total sobre corretores e permissões do sistema</p>
                                                </div>
                                                <div className="hidden sm:flex h-12 w-12 md:h-14 md:w-14 rounded-2xl bg-slate-50 border border-slate-100 items-center justify-center shrink-0">
                                                    <ShieldCheck className="h-6 w-6 text-[#10b981]" />
                                                </div>
                                            </header>

                                            <div className="space-y-3 md:space-y-4">
                                                <div className="hidden md:grid md:grid-cols-12 px-8 py-4 bg-slate-50 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 mb-6">
                                                    <div className="col-span-4">Usuário / Corretor</div>
                                                    <div className="col-span-3 text-center">Nível de Acesso</div>
                                                    <div className="col-span-2 text-center">Status</div>
                                                    <div className="col-span-3 text-right">Ações Rápidas</div>
                                                </div>

                                                {users.map((u, i) => (
                                                    <div key={i} className="flex flex-col gap-3 md:grid md:grid-cols-12 md:items-center px-4 py-4 sm:px-5 md:px-8 md:py-6 rounded-2xl md:rounded-3xl border border-slate-100 md:border-transparent hover:border-slate-100 hover:bg-slate-50/50 transition-all group">
                                                        <div className="md:col-span-4 flex items-center gap-3 md:gap-4 min-w-0">
                                                            <div className="h-11 w-11 md:h-12 md:w-12 shrink-0 rounded-2xl bg-[#1B263B] text-white flex items-center justify-center font-black overflow-hidden">
                                                                {u.avatar_url ? (
                                                                    <img src={u.avatar_url} className="h-full w-full object-cover" alt="" />
                                                                ) : (
                                                                    u.full_name?.charAt(0) || 'U'
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-black text-[#1B263B] flex items-center gap-2">
                                                                    <span className="truncate">{u.full_name}</span>
                                                                    {u.role === 'corretor' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" title="Corretor Ativo" />}
                                                                    {u.email === 'augustocalado@hotmail.com' && <span title="Master Admin" className="shrink-0"><ShieldCheck className="h-4 w-4 text-amber-500" /></span>}
                                                                </p>
                                                                <p className="text-[11px] sm:text-[12px] font-bold text-slate-400 lowercase truncate">{u.email}</p>
                                                            </div>
                                                        </div>

                                                        <div className="md:col-span-3 flex items-center justify-between md:justify-center gap-2 pl-14 md:pl-0">
                                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 md:hidden">Acesso</span>
                                                            <select
                                                                disabled={u.email === 'augustocalado@hotmail.com' || (u.role === 'admin' && currentUserProfile?.id !== u.id)}
                                                                value={u.role}
                                                                onChange={async (e) => {
                                                                    const { error } = await supabase.from('profiles').update({ role: e.target.value }).eq('id', u.id);
                                                                    if (!error) {
                                                                        const newUsers = users.map(user => user.id === u.id ? { ...user, role: e.target.value } : user);
                                                                        setUsers(newUsers);
                                                                    }
                                                                }}
                                                                className="bg-white border border-slate-200 md:border-slate-100 px-3 md:px-4 py-2 rounded-xl font-bold text-[11px] md:text-[12px] uppercase tracking-wider md:tracking-widest text-[#1B263B] outline-none focus:ring-2 focus:ring-[#10b981]/20 appearance-none cursor-pointer disabled:opacity-50"
                                                            >
                                                                <option value="cliente">Cliente</option>
                                                                <option value="corretor">Corretor</option>
                                                                <option value="admin">Administrador</option>
                                                            </select>
                                                        </div>

                                                        <div className="md:col-span-2 flex items-center justify-between md:justify-center pl-14 md:pl-0">
                                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 md:hidden">Status</span>
                                                            <div className={clsx(
                                                                "px-3 md:px-4 py-1.5 rounded-full text-[10px] md:text-[12px] font-black uppercase tracking-widest",
                                                                u.is_approved ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-red-50 text-red-600 border border-red-100"
                                                            )}>
                                                                {u.is_approved ? 'Ativo' : 'Pendente'}
                                                            </div>
                                                        </div>

                                                        <div className="md:col-span-3 flex justify-end gap-2 md:px-4 pt-2 md:pt-0 border-t border-slate-100 md:border-0 transition-opacity">
                                                            <button
                                                                onClick={() => setEditingUser(u)}
                                                                className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-sm border border-indigo-100"
                                                                title="Editar Usuário"
                                                            >
                                                                <Edit2 className="h-4 w-4" />
                                                            </button>
                                                            {!u.is_approved && (
                                                                <button
                                                                    onClick={async () => {
                                                                        const { error } = await supabase.from('profiles').update({ is_approved: true }).eq('id', u.id);
                                                                        if (!error) setUsers(users.map(user => user.id === u.id ? { ...user, is_approved: true } : user));
                                                                    }}
                                                                    className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all shadow-sm border border-emerald-100"
                                                                    title="Aprovar Usuário"
                                                                >
                                                                    <ShieldCheck className="h-4 w-4" />
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={async () => {
                                                                    if (u.id === currentUserProfile?.id) {
                                                                        alert('Você não pode excluir seu próprio perfil administrativo!');
                                                                        return;
                                                                    }
                                                                    if (u.email === 'augustocalado@hotmail.com') {
                                                                        alert('Este usuário é o Master Supremo e não pode ser excluído do sistema.');
                                                                        return;
                                                                    }
                                                                    if (confirm(`Deseja realmente excluir permanentemente o perfil de ${u.full_name}?`)) {
                                                                        const { error } = await supabase.from('profiles').delete().eq('id', u.id);
                                                                        if (!error) {
                                                                            setUsers(users.filter(user => user.id !== u.id));
                                                                        } else {
                                                                            fireToast('Erro ao excluir: ' + error.message, 'error');
                                                                        }
                                                                    }
                                                                }}
                                                                className={clsx(
                                                                    "h-10 w-10 rounded-xl flex items-center justify-center transition-all border shadow-sm",
                                                                    u.email === 'augustocalado@hotmail.com'
                                                                        ? "bg-slate-50 text-slate-200 border-slate-100 cursor-not-allowed"
                                                                        : "bg-red-50 text-red-600 border-red-100 hover:bg-red-600 hover:text-white"
                                                                )}
                                                                title={u.email === 'augustocalado@hotmail.com' ? "Proibido excluir master" : "Excluir Usuário"}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="bg-primary-900 p-5 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-white/5 shadow-2xl relative overflow-hidden group">
                                            <div className="absolute top-0 right-0 w-80 h-80 bg-accent/20 blur-[120px] -z-10 group-hover:bg-accent/30 transition-all duration-1000" />
                                            <header className="flex justify-between items-center gap-4 mb-6 sm:mb-8 relative z-10">
                                                <div className="space-y-2 min-w-0">
                                                    <div className="inline-flex items-center gap-2 bg-accent/20 border border-white/10 text-white px-3 sm:px-4 py-1.5 rounded-full font-bold text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest mb-2">
                                                        <Info className="h-3.5 w-3.5 text-accent" /> Gestão de Acesso
                                                    </div>
                                                    <h3 className="text-lg sm:text-2xl md:text-3xl font-black text-white tracking-tighter uppercase mb-1">Como adicionar um Corretor?</h3>
                                                    <p className="text-primary-200 font-bold text-xs sm:text-sm max-w-xl leading-relaxed">
                                                        Para garantir a segurança e vinculação correta ao sistema, os corretores devem realizar o cadastro por conta própria utilizando a página pública.
                                                    </p>
                                                </div>
                                                <div className="hidden sm:flex h-14 w-14 md:h-16 md:w-16 rounded-[24px] md:rounded-[28px] bg-white/5 items-center justify-center border border-white/10 shadow-inner shrink-0">
                                                    <UserPlus className="h-6 w-6 md:h-7 md:w-7 text-accent" />
                                                </div>
                                            </header>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8 relative z-10 pt-4 border-t border-white/5 mt-4">
                                                <div className="space-y-4">
                                                    <div className="h-10 w-10 rounded-2xl bg-accent text-white flex items-center justify-center font-black text-sm">01</div>
                                                    <p className="text-white font-black text-[12px] uppercase tracking-widest">Link de Cadastro</p>
                                                    <p className="text-primary-300/60 text-[12px] font-bold leading-relaxed">Envie o link do site: <br /><span className="text-accent underline text-left">/cadastro</span> para o seu corretor.</p>
                                                </div>
                                                <div className="space-y-4">
                                                    <div className="h-10 w-10 rounded-2xl bg-accent text-white flex items-center justify-center font-black text-sm">02</div>
                                                    <p className="text-white font-black text-[12px] uppercase tracking-widest">Preenchimento</p>
                                                    <p className="text-primary-300/60 text-[12px] font-bold leading-relaxed">O corretor preenche os dados e anexa sua foto profissional obrigatória.</p>
                                                </div>
                                                <div className="space-y-4">
                                                    <div className="h-10 w-10 rounded-2xl bg-accent text-white flex items-center justify-center font-black text-sm">03</div>
                                                    <p className="text-white font-black text-[12px] uppercase tracking-widest">Aprovação</p>
                                                    <p className="text-primary-300/60 text-[12px] font-bold leading-relaxed">Você receberá a solicitação aqui e poderá aprová-la clicando em "Aprovar".</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <SystemToolsSection />
                        </div>
                    )}

                    {currentTab === 'crm' && (
                        <div className="space-y-6 sm:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                            {/* CRM Imobisis Value Proposition */}
                            <div className="bg-[#1B263B] p-5 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] shadow-2xl relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-80 h-80 bg-[#10b981]/20 blur-[120px] -z-10 group-hover:bg-[#10b981]/30 transition-all duration-1000" />
                                <div className="max-w-5xl relative z-10">
                                    <div className="flex items-center gap-3 sm:gap-4 mb-5 sm:mb-6">
                                        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-[#10b981] flex items-center justify-center shadow-lg shadow-[#10b981]/20 shrink-0">
                                            <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tighter uppercase italic leading-none">CRM <span className="text-[#10b981]">KF IMOVEIS</span></h3>
                                            <p className="text-[#10b981] font-black text-[9px] sm:text-[11px] uppercase tracking-[0.25em] sm:tracking-[0.4em] mt-1">Solução Integrada de Gestão</p>
                                        </div>
                                    </div>

                                    <p className="text-white/70 font-bold text-xs sm:text-sm tracking-tight leading-relaxed mb-6 sm:mb-10 md:mb-12 max-w-2xl">
                                        Eleve o patamar do seu atendimento, garantindo que nenhuma oportunidade passe despercebida.
                                        Com uma interface intuitiva, você organiza sua rotina e foca no que realmente traz resultado: <span className="text-white border-b-2 border-[#10b981]">o fechamento</span>.
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
                                        {[
                                            { title: 'Alertas de Leads', desc: 'Saiba instantaneamente no WhatsApp quando um novo lead chega ou um cliente volta ao site.', icon: Bell, color: 'text-emerald-400' },
                                            { title: 'Funil com Lembretes', desc: 'Visualize negociações e receba avisos automáticos via WhatsApp para follow-ups.', icon: Filter, color: 'text-blue-400' },
                                            { title: 'Envio em Um Clique', desc: 'Compartilhe imóveis pelo WhatsApp de maneira rápida, profissional e personalizada.', icon: MessageSquare, color: 'text-indigo-400' },
                                            { title: 'Agenda Inteligente', desc: 'Centralize compromissos, elimine o retrabalho e mantenha sua rotina organizada.', icon: Calendar, color: 'text-amber-400' }
                                        ].map((benefit, i) => (
                                            <div key={i} className="bg-white/5 border border-white/10 p-5 sm:p-6 md:p-8 rounded-2xl sm:rounded-[30px] md:rounded-[35px] hover:bg-white/10 transition-all hover:-translate-y-1">
                                                <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-white/5 flex items-center justify-center mb-4 sm:mb-6">
                                                    <benefit.icon className={`h-5 w-5 sm:h-6 sm:w-6 ${benefit.color}`} />
                                                </div>
                                                <h4 className="text-white text-xs sm:text-sm font-black uppercase tracking-wider sm:tracking-widest mb-2 sm:mb-3 leading-tight">{benefit.title}</h4>
                                                <p className="text-white/40 text-[11px] sm:text-[12px] font-bold leading-relaxed">{benefit.desc}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-2 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm overflow-hidden">
                                <div className="p-4 sm:p-6 md:p-10 border-b border-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/30">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-[#10b981] text-white flex items-center justify-center shrink-0">
                                            <Users className="h-5 w-5" />
                                        </div>
                                        <h4 className="text-base sm:text-xl font-black tracking-tighter uppercase">Gestão de Leads</h4>
                                    </div>
                                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{leads.length} lead(s)</span>
                                </div>
                                {/* Mobile: lista em cards */}
                                <div className="md:hidden p-2 space-y-3">
                                    {leads.length === 0 ? (
                                        <div className="py-14 text-center">
                                            <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">Nenhum lead capturado ainda</p>
                                        </div>
                                    ) : leads.map((lead, i) => (
                                        <div key={lead.id || i} className="rounded-2xl border border-slate-100 bg-white p-4 space-y-3 shadow-sm">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="h-10 w-10 rounded-xl bg-[#1B263B] text-white flex items-center justify-center font-black shrink-0">
                                                        {(lead.name || lead.profiles?.full_name || 'U').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-black text-[#1B263B] truncate">{lead.name || lead.profiles?.full_name || 'Interessado Desconhecido'}</p>
                                                        <p className="text-[11px] font-bold text-slate-400 truncate">{lead.customer_whatsapp || 'Sem número / Via Sistema'}</p>
                                                    </div>
                                                </div>
                                                <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-600 border border-emerald-100 shrink-0">
                                                    {lead.status || 'Novo'}
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                                                <div className="bg-slate-50 rounded-xl p-2.5 min-w-0">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Data</p>
                                                    <p className="font-bold text-slate-600">{new Date(lead.created_at).toLocaleDateString('pt-BR')}</p>
                                                </div>
                                                <div className="bg-slate-50 rounded-xl p-2.5 min-w-0">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Corretor</p>
                                                    <p className="font-bold text-slate-600 truncate">{lead.profiles?.full_name || 'Autônomo'}</p>
                                                </div>
                                                <div className="bg-slate-50 rounded-xl p-2.5 col-span-2 min-w-0">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Imóvel de Interesse</p>
                                                    <p className="font-bold text-[#1B263B] truncate">{lead.properties?.title || 'Interesse Geral / Site'}</p>
                                                    <p className="text-[10px] font-bold text-slate-400">Ref: {lead.properties?.reference_id || 'N/A'}</p>
                                                </div>
                                            </div>
                                            {lead.message && <p className="text-[11px] text-slate-500 italic line-clamp-2">"{lead.message}"</p>}
                                            <div className="grid grid-cols-4 gap-2 pt-1">
                                                {lead.customer_whatsapp && lead.customer_whatsapp.replace(/\D/g, '').length >= 10 ? (
                                                    <a href={`https://wa.me/55${lead.customer_whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="h-10 rounded-xl bg-[#10b981] text-white flex items-center justify-center shadow-sm" title="Chamar no WhatsApp">
                                                        <MessageSquare className="h-4 w-4" />
                                                    </a>
                                                ) : (
                                                    <div className="h-10 rounded-xl bg-slate-100 text-slate-300 flex items-center justify-center border border-slate-200" title="Sem WhatsApp Válido">
                                                        <MessageSquare className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <button
                                                    onClick={async () => {
                                                        const newStatus = prompt('Novo status do lead:', lead.status || 'Novo');
                                                        if (newStatus) {
                                                            const { error } = await supabase.from('leads').update({ status: newStatus }).eq('id', lead.id);
                                                            if (!error) setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, status: newStatus } : l));
                                                        }
                                                    }}
                                                    className="h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center border border-slate-200"
                                                    title="Editar Status"
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => { setSelectedLeadForTermo(lead); setIsTermoModalOpen(true); }}
                                                    className="h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center border border-slate-200"
                                                    title="Gerar Termo de Visita"
                                                >
                                                    <FileText className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={async () => {
                                                        if (currentUserProfile?.role === 'admin') {
                                                            if (confirm('Deseja realmente excluir este lead permanentemente do sistema?')) {
                                                                const { error } = await supabase.from('leads').delete().eq('id', lead.id);
                                                                if (!error) {
                                                                    setLeads(prev => prev.filter(l => l.id !== lead.id));
                                                                    fireToast('Lead excluído permanentemente!');
                                                                } else {
                                                                    fireToast('Erro ao excluir: ' + error.message, 'error');
                                                                }
                                                            }
                                                        } else {
                                                            if (confirm('Deseja remover este lead da sua visualização? (Ele permanecerá no sistema mestre)')) {
                                                                const { error } = await supabase.from('leads').update({ status: 'arquivado' }).eq('id', lead.id);
                                                                if (!error) {
                                                                    setLeads(prev => prev.filter(l => l.id !== lead.id));
                                                                    fireToast('Lead arquivado com sucesso!');
                                                                } else {
                                                                    fireToast('Erro ao arquivar: ' + error.message, 'error');
                                                                }
                                                            }
                                                        }
                                                    }}
                                                    className="h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center border border-red-100"
                                                    title={currentUserProfile?.role === 'admin' ? "Excluir Lead Permanentemente" : "Remover Lead (Arquivar)"}
                                                >
                                                    <XCircle className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full min-w-[900px] text-left">
                                        <thead>
                                            <tr className="bg-slate-50/50">
                                                <th className="px-5 lg:px-10 py-4 lg:py-6 text-[11px] lg:text-[12px] font-black text-slate-400 uppercase tracking-widest">Data</th>
                                                <th className="px-5 lg:px-10 py-4 lg:py-6 text-[11px] lg:text-[12px] font-black text-slate-400 uppercase tracking-widest">Cliente</th>
                                                <th className="px-5 lg:px-10 py-4 lg:py-6 text-[11px] lg:text-[12px] font-black text-slate-400 uppercase tracking-widest">Imóvel de Interesse</th>
                                                <th className="px-5 lg:px-10 py-4 lg:py-6 text-[11px] lg:text-[12px] font-black text-slate-400 uppercase tracking-widest text-center">Corretor</th>
                                                <th className="px-5 lg:px-10 py-4 lg:py-6 text-[11px] lg:text-[12px] font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                                                <th className="px-5 lg:px-10 py-4 lg:py-6 text-[11px] lg:text-[12px] font-black text-slate-400 uppercase tracking-widest text-right">Ação</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {leads.map((lead, i) => (
                                                <tr key={i} className="hover:bg-slate-50/50 transition-colors group">
                                                    <td className="px-5 lg:px-10 py-5 lg:py-8 text-[12px] font-bold text-slate-400">
                                                        {new Date(lead.created_at).toLocaleDateString('pt-BR')}
                                                    </td>
                                                    <td className="px-5 lg:px-10 py-5 lg:py-8">
                                                        <div className="flex items-center gap-3">
                                                            <div className="h-10 w-10 rounded-xl bg-[#1B263B] text-white flex items-center justify-center font-black shrink-0">
                                                                {(lead.name || lead.profiles?.full_name || 'U').charAt(0).toUpperCase()}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-black text-[#1B263B]">{lead.name || lead.profiles?.full_name || 'Interessado Desconhecido'}</p>
                                                                <p className="text-[12px] font-bold text-slate-400 tracking-widest mt-1 mb-2">{lead.customer_whatsapp || 'Sem número / Via Sistema'}</p>
                                                                {lead.message && (
                                                                    <p className="text-[12px] text-slate-500 italic max-w-[200px] truncate" title={lead.message}>
                                                                        "{lead.message}"
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-5 lg:px-10 py-5 lg:py-8">
                                                        <p className="text-sm font-black text-[#1B263B]">{lead.properties?.title || 'Interesse Geral / Site'}</p>
                                                        <p className="text-[11px] font-bold text-slate-400">Ref: {lead.properties?.reference_id || 'N/A'}</p>
                                                    </td>
                                                    <td className="px-5 lg:px-10 py-5 lg:py-8 text-center text-sm font-bold text-slate-400 uppercase">
                                                        {lead.profiles?.full_name || 'Autônomo'}
                                                    </td>
                                                    <td className="px-5 lg:px-10 py-5 lg:py-8 text-center">
                                                        <span className="px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                            {lead.status || 'Novo'}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 lg:px-10 py-5 lg:py-8 text-right">
                                                        <div className="flex items-center justify-end gap-3">
                                                        {lead.customer_whatsapp && lead.customer_whatsapp.replace(/\D/g, '').length >= 10 ? (
                                                            <a
                                                                href={`https://wa.me/55${lead.customer_whatsapp.replace(/\D/g, '')}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="h-10 w-10 rounded-xl bg-[#10b981] text-white flex items-center justify-center hover:scale-110 transition-all shadow-lg shadow-[#10b981]/20"
                                                                title="Chamar no WhatsApp"
                                                            >
                                                                <MessageSquare className="h-4 w-4" />
                                                            </a>
                                                        ) : (
                                                            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-300 flex items-center justify-center border border-slate-200 cursor-not-allowed" title="Sem WhatsApp Válido">
                                                                <MessageSquare className="h-4 w-4" />
                                                            </div>
                                                        )}
                                                        <button
                                                            onClick={async () => {
                                                                const newStatus = prompt('Novo status do lead:', lead.status || 'Novo');
                                                                if (newStatus) {
                                                                    const { error } = await supabase.from('leads').update({ status: newStatus }).eq('id', lead.id);
                                                                    if (!error) {
                                                                        setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, status: newStatus } : l));
                                                                    }
                                                                }
                                                            }}
                                                            className="h-10 w-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-amber-50 hover:text-amber-500 transition-all border border-slate-200"
                                                            title="Editar Status"
                                                        >
                                                            <Edit2 className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setSelectedLeadForTermo(lead);
                                                                setIsTermoModalOpen(true);
                                                            }}
                                                            className="h-10 w-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-[#10b981] hover:text-white transition-all border border-slate-200"
                                                            title="Gerar Termo de Visita"
                                                        >
                                                            <FileText className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            onClick={async () => {
                                                                if (currentUserProfile?.role === 'admin') {
                                                                    if (confirm('Deseja realmente excluir este lead permanentemente do sistema?')) {
                                                                        const { error } = await supabase.from('leads').delete().eq('id', lead.id);
                                                                        if (!error) {
                                                                            setLeads(prev => prev.filter(l => l.id !== lead.id));
                                                                            fireToast('Lead excluído permanentemente!');
                                                                        } else {
                                                                            fireToast('Erro ao excluir: ' + error.message, 'error');
                                                                        }
                                                                    }
                                                                } else {
                                                                    if (confirm('Deseja remover este lead da sua visualização? (Ele permanecerá no sistema mestre)')) {
                                                                        const { error } = await supabase.from('leads').update({ status: 'arquivado' }).eq('id', lead.id);
                                                                        if (!error) {
                                                                            setLeads(prev => prev.filter(l => l.id !== lead.id));
                                                                            fireToast('Lead arquivado com sucesso!');
                                                                        } else {
                                                                            fireToast('Erro ao arquivar: ' + error.message, 'error');
                                                                        }
                                                                    }
                                                                }
                                                            }}
                                                            className="h-10 w-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-all border border-slate-200"
                                                            title={currentUserProfile?.role === 'admin' ? "Excluir Lead Permanentemente" : "Remover Lead (Arquivar)"}
                                                        >
                                                            <XCircle className="h-4 w-4" />
                                                        </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {leads.length === 0 && (
                                        <div className="py-20 text-center">
                                            <p className="text-sm font-bold text-slate-300 uppercase tracking-widest">Nenhum lead capturado ainda</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {currentTab === 'parceiros' && <PartnersSection />}
                    {currentTab === 'perfil' && <ProfileSection profile={currentUserProfile} setProfile={setCurrentUserProfile} />}


                    {currentTab === 'financeiro' && (
                        <div className="bg-white p-8 sm:p-16 md:p-24 rounded-3xl md:rounded-[60px] border border-slate-100 shadow-sm text-center animate-in fade-in zoom-in-95 duration-700">
                            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-[32px] sm:rounded-[40px] bg-slate-50 flex items-center justify-center mx-auto mb-6 sm:mb-10 border border-slate-100 relative">
                                <DollarSign className="h-10 w-10 sm:h-12 sm:w-12 text-slate-300 animate-pulse" />
                                <div className="absolute -top-2 -right-2 h-8 w-8 bg-amber-500 rounded-full flex items-center justify-center text-white font-black text-[12px] shadow-lg">Soon</div>
                            </div>
                            <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-[#1B263B] tracking-tighter mb-4 uppercase">Financeiro Estratégico</h3>
                            <p className="text-slate-400 font-bold text-xs sm:text-sm uppercase tracking-[0.15em] sm:tracking-[0.3em] max-w-lg mx-auto leading-relaxed">Gestão de comissões, contratos e fluxo de caixa automatizado para sua imobiliária.</p>
                            <button onClick={() => setCurrentTab('overview')} className="mt-8 sm:mt-12 w-full sm:w-auto bg-[#1B263B] text-white px-6 sm:px-10 py-4 sm:py-5 rounded-2xl sm:rounded-3xl text-[11px] sm:text-[12px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] shadow-xl shadow-[#1B263B]/20 hover:scale-105 active:scale-95 transition-all">Explorar Visão Geral</button>
                        </div>
                    )}
                </div>

                <footer className={clsx("mt-auto px-4 py-5 md:p-12 border-t flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-left", isDarkMode ? "border-slate-800 bg-slate-900/40" : "border-slate-100 bg-white/50 backdrop-blur-sm")}>
                    <p className="text-[10px] sm:text-[11px] md:text-[12px] font-black text-slate-400 md:text-slate-300 uppercase tracking-wider md:tracking-widest leading-relaxed">© 2026 Kátia e Flávio DIGITAL SAAS • SISTEMA DE GESTÃO END-TO-END</p>
                    <div className="flex gap-5 md:gap-6">
                        {['Termos', 'Privacidade', 'Ajuda'].map(t => (
                            <button key={t} className="text-[11px] md:text-[12px] font-black text-slate-400 uppercase tracking-widest hover:text-[#10b981] transition-colors">{t}</button>
                        ))}
                    </div>
                </footer>
            </main>
            {/* Quick View Lightbox */}
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            {
                selectedProperty && (
                    <div className="fixed inset-0 bg-[#1B263B]/80 backdrop-blur-md z-[100] flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">
                        <div className="bg-white w-full max-w-4xl rounded-3xl md:rounded-[50px] overflow-hidden shadow-2xl relative animate-in zoom-in-95 duration-500 overflow-y-auto max-h-[92dvh]">
                            <button
                                onClick={() => setSelectedProperty(null)}
                                aria-label="Fechar"
                                className="absolute top-4 right-4 sm:top-8 sm:right-8 h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-white/90 backdrop-blur-xl text-[#1B263B] hover:bg-red-500 hover:text-white transition-all flex items-center justify-center z-10 shadow-xl border border-white/60"
                            >
                                <X className="h-5 w-5 sm:h-6 sm:w-6" />
                            </button>

                            <div className="grid grid-cols-1 md:grid-cols-2">
                                <div className="h-[220px] sm:h-[300px] md:h-[600px] relative group">
                                    <img src={selectedProperty.cover_image || selectedProperty.images?.[0]} className="w-full h-full object-cover" alt="" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                                    <div className="absolute bottom-4 left-4 right-4 sm:bottom-10 sm:left-10 text-white">
                                        <span className="bg-[#10b981] px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl font-black text-[10px] sm:text-[11px] uppercase tracking-widest mb-2 sm:mb-4 inline-block">{selectedProperty.reference_id}</span>
                                        <h3 className="text-xl sm:text-3xl md:text-4xl font-black tracking-tighter uppercase leading-tight">{selectedProperty.title || 'Sem Título'}</h3>
                                    </div>
                                </div>
                                <div className="p-4 sm:p-8 md:p-12 flex flex-col justify-between">
                                    <div className="space-y-5 sm:space-y-8">
                                        <div className="flex justify-between items-start gap-4">
                                            <div className="min-w-0">
                                                <p className="text-[10px] sm:text-[12px] font-black text-slate-300 uppercase tracking-widest mb-1.5 sm:mb-2">Localização</p>
                                                <p className="text-xs sm:text-sm font-bold text-slate-500 truncate">{selectedProperty.neighborhood}, PG</p>
                                            </div>
                                            <div className="text-right min-w-0">
                                                <p className="text-[10px] sm:text-[12px] font-black text-slate-300 uppercase tracking-widest mb-1.5 sm:mb-2">Proprietário</p>
                                                <p className="text-xs sm:text-sm font-bold text-[#1B263B] truncate">{selectedProperty.owner_name || 'Não informado'}</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-4 gap-2 sm:gap-4">
                                            <div className="bg-slate-50 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl text-center">
                                                <Bed className="h-4 w-4 text-[#10b981] mx-auto mb-1.5 sm:mb-2" />
                                                <p className="text-[11px] sm:text-sm font-black">{selectedProperty.rooms ?? 0} Dorm</p>
                                            </div>
                                            <div className="bg-slate-50 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl text-center">
                                                <Bath className="h-4 w-4 text-[#10b981] mx-auto mb-1.5 sm:mb-2" />
                                                <p className="text-[11px] sm:text-sm font-black">{selectedProperty.bathrooms ?? 0} WC</p>
                                            </div>
                                            <div className="bg-slate-50 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl text-center">
                                                <Car className="h-4 w-4 text-[#10b981] mx-auto mb-1.5 sm:mb-2" />
                                                <p className="text-[11px] sm:text-sm font-black">{selectedProperty.parking_spaces ?? 0} Vaga</p>
                                            </div>
                                            <div className="bg-slate-50 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl text-center">
                                                <Maximize2 className="h-4 w-4 text-[#10b981] mx-auto mb-1.5 sm:mb-2" />
                                                <p className="text-[11px] sm:text-sm font-black">{selectedProperty.area ?? 0}m²</p>
                                            </div>
                                        </div>

                                        <div className="space-y-3 sm:space-y-4">
                                            <p className="text-[10px] sm:text-[12px] font-black text-slate-300 uppercase tracking-widest">Resumo Financeiro</p>
                                            <div className="p-4 sm:p-6 bg-[#10b981]/5 rounded-2xl sm:rounded-3xl border border-[#10b981]/10">
                                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 mb-2">
                                                    <span className="text-[10px] sm:text-[12px] font-black text-[#10b981] uppercase tracking-widest">Valor de Tabela</span>
                                                    <span className="text-lg sm:text-xl font-black text-[#1B263B]">{selectedProperty.price?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                                </div>
                                                <div className="flex justify-between items-center gap-2 opacity-50">
                                                    <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest">Comissão Estimada</span>
                                                    <span className="text-xs sm:text-sm font-black">{((selectedProperty.price || 0) * 0.06).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mt-6 sm:mt-12">
                                        <Link href={`/painel/imoveis/editar/${selectedProperty.id}`} className="flex-1">
                                            <button className="w-full bg-[#1B263B] text-white py-3.5 sm:py-5 rounded-xl sm:rounded-2xl font-black text-[11px] sm:text-[12px] uppercase tracking-widest shadow-xl shadow-[#1B263B]/20 hover:scale-[1.03] transition-all">Editar Completo</button>
                                        </Link>
                                        <Link href={`/imovel/${selectedProperty.slug}`} target="_blank" className="flex-1">
                                            <button className="w-full border border-slate-200 sm:border-slate-100 py-3.5 sm:py-5 rounded-xl sm:rounded-2xl font-black text-[11px] sm:text-[12px] uppercase tracking-widest hover:bg-slate-50 transition-all">Ver no Site</button>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {editingUser && (
                <EditUserModal
                    user={editingUser}
                    onClose={() => setEditingUser(null)}
                    onUpdate={(updatedUser) => {
                        setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
                        setEditingUser(null);
                    }}
                />
            )}

            {isTermoModalOpen && selectedLeadForTermo && (
                <TermoVisitaModal
                    lead={selectedLeadForTermo}
                    corretor={currentUserProfile}
                    siteContact={siteContact}
                    onClose={() => {
                        setIsTermoModalOpen(false);
                        setSelectedLeadForTermo(null);
                    }}
                />
            )}
        </div>
    );
}


function TermoVisitaModal({ lead, corretor, siteContact, onClose }: { lead: any, corretor: any, siteContact: any, onClose: () => void }) {
    const [formData, setFormData] = useState({
        visitante_nome: lead.name || '',
        visitante_cpf: '',
        visitante_tel: lead.customer_whatsapp || '',
        visitante_email: '',
        imobiliaria_nome: 'Kátia e Flávio Imóveis',
        imobiliaria_cnpj: siteContact.cnpj || '',
        imobiliaria_end: siteContact.address || '',
        imobiliaria_tel: siteContact.phone || '',
        imovel_end: lead.properties?.title + ' (Ref: ' + lead.properties?.reference_id + ')',
        data_visita: new Date().toLocaleDateString('pt-BR'),
        horario_visita: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        corretor_nome: corretor?.full_name || '',
        corretor_creci: corretor?.creci || ''
    });

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 bg-[#1B263B]/80 backdrop-blur-md z-[100] flex items-center justify-center p-2.5 sm:p-6 animate-in fade-in duration-300 overflow-y-auto">
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    body * { visibility: hidden; }
                    #printable-area, #printable-area * { visibility: visible; }
                    #printable-area { 
                        position: absolute; 
                        left: 0; 
                        top: 0; 
                        width: 100%;
                        padding: 0 !important;
                        margin: 0 !important;
                    }
                    .no-print { display: none !important; }
                }
            `}} />
            
            <div className="bg-white w-full max-w-4xl rounded-3xl md:rounded-[40px] shadow-2xl relative animate-in zoom-in-95 duration-500 overflow-hidden flex flex-col max-h-[94dvh]">
                <header className="p-3.5 pb-3 sm:p-6 md:p-8 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:gap-4 sm:justify-between sm:items-center bg-white sticky top-0 z-10 no-print">
                    <div className="min-w-0 pr-10 sm:pr-0">
                        <h3 className="text-base sm:text-xl font-black text-[#1B263B] uppercase tracking-tighter leading-tight">Gerador de Termo de Visita</h3>
                        <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest mt-1">Preencha os campos faltantes antes de imprimir</p>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <button
                            onClick={handlePrint}
                            className="flex-1 sm:flex-none bg-[#10b981] text-white px-4 sm:px-6 py-3 rounded-xl text-[10px] sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest shadow-xl shadow-[#10b981]/20 hover:scale-105 transition-all flex items-center justify-center gap-2"
                        >
                            <Download className="h-4 w-4" /> Imprimir / PDF
                        </button>
                        <button
                            onClick={onClose}
                            aria-label="Fechar"
                            className="h-11 w-11 sm:h-12 sm:w-12 shrink-0 rounded-xl bg-slate-50 text-slate-400 hover:text-red-500 transition-all flex items-center justify-center border border-slate-100"
                        >
                            <X className="h-5 w-5 sm:h-6 sm:w-6" />
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 md:p-12 bg-slate-50 no-scrollbar">
                    {/* Form Edit Section */}
                    <div className="mb-6 sm:mb-12 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 no-print">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">CPF do Visitante</label>
                            <input 
                                type="text" value={formData.visitante_cpf} 
                                onChange={e => setFormData({...formData, visitante_cpf: e.target.value})}
                                className="w-full bg-white border border-slate-200 p-3 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#10b981]/20 outline-none"
                                placeholder="000.000.000-00"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail do Visitante</label>
                            <input 
                                type="email" value={formData.visitante_email} 
                                onChange={e => setFormData({...formData, visitante_email: e.target.value})}
                                className="w-full bg-white border border-slate-200 p-3 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#10b981]/20 outline-none"
                                placeholder="exemplo@email.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">CNPJ da Imobiliária</label>
                            <input 
                                type="text" value={formData.imobiliaria_cnpj} 
                                onChange={e => setFormData({...formData, imobiliaria_cnpj: e.target.value})}
                                className="w-full bg-white border border-slate-200 p-3 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#10b981]/20 outline-none"
                                placeholder="00.000.000/0000-00"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Data da Visita</label>
                            <input 
                                type="text" value={formData.data_visita} 
                                onChange={e => setFormData({...formData, data_visita: e.target.value})}
                                className="w-full bg-white border border-slate-200 p-3 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#10b981]/20 outline-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Horário</label>
                            <input 
                                type="text" value={formData.horario_visita} 
                                onChange={e => setFormData({...formData, horario_visita: e.target.value})}
                                className="w-full bg-white border border-slate-200 p-3 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#10b981]/20 outline-none"
                            />
                        </div>
                    </div>

                    {/* Printable Document */}
                    <div id="printable-area" className="bg-white p-4 sm:p-8 md:p-20 shadow-xl border border-slate-200 rounded-xl sm:rounded-[20px] text-slate-800 font-serif leading-relaxed text-[12px] sm:text-sm lg:text-base break-words">
                        <div className="text-center mb-6 sm:mb-12">
                            <h1 className="text-base sm:text-xl md:text-2xl font-bold uppercase tracking-wider sm:tracking-widest border-b-2 border-slate-800 pb-3 sm:pb-4 inline-block">TERMO DE VISITA DE IMÓVEL</h1>
                        </div>

                        <p className="mb-8 text-justify">
                            Declaro, na qualidade de eventual comprador(a), que realizei a visita presencial ao(s) imóvel(eis) descrito(s) neste documento, tendo recebido todas as informações necessárias acerca de preços, condições de pagamento e demais esclarecimentos por intermédio do corretor de imóveis <strong>{formData.corretor_nome}</strong>, devidamente registrado no CRECI/DF sob o número <strong>{formData.corretor_creci}</strong>. Declaro ainda estar plenamente ciente de que qualquer contato direto com o(s) proprietário(s) do(s) referido(s) imóvel(eis) será feito exclusivamente por meio do corretor mencionado, garantindo o respeito à intermediação profissional.
                        </p>

                        <div className="space-y-6 mb-8">
                            <h2 className="font-bold border-b border-slate-200 pb-2">1. Identificação das Partes:</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4">
                                <div className="space-y-1">
                                    <p><strong>Visitante:</strong> {formData.visitante_nome || '________________________________'}</p>
                                    <p><strong>CPF:</strong> {formData.visitante_cpf || '________________________________'}</p>
                                    <p><strong>Telefone:</strong> {formData.visitante_tel || '________________________________'}</p>
                                    <p><strong>E-mail:</strong> {formData.visitante_email || '________________________________'}</p>
                                </div>
                                <div className="space-y-1">
                                    <p><strong>Responsável pelo Imóvel:</strong> {formData.imobiliaria_nome || '________________________________'}</p>
                                    <p><strong>CNPJ:</strong> {formData.imobiliaria_cnpj || '________________________________'}</p>
                                    <p><strong>Endereço:</strong> {formData.imobiliaria_end || '________________________________'}</p>
                                    <p><strong>Telefone:</strong> {formData.imobiliaria_tel || '________________________________'}</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6 mb-8">
                            <h2 className="font-bold border-b border-slate-200 pb-2">2. Imóvel Visitado:</h2>
                            <div className="space-y-1">
                                <p><strong>Endereço do Imóvel:</strong> {formData.imovel_end || '________________________________'}</p>
                                <p><strong>Data da Visita:</strong> {formData.data_visita} <strong>Horário:</strong> {formData.horario_visita}</p>
                            </div>
                        </div>

                        <div className="space-y-4 mb-8 text-xs text-slate-500">
                            <h2 className="font-bold border-b border-slate-200 pb-2 text-slate-800 text-sm">3. Finalidade da Coleta de Dados:</h2>
                            <p>Os dados pessoais fornecidos pelo Visitante neste termo serão utilizados exclusivamente para registro e controle das visitas realizadas ao imóvel, garantia de segurança dos envolvidos e contato posterior para negociações ou esclarecimentos relacionados ao imóvel visitado.</p>
                            
                            <h2 className="font-bold border-b border-slate-200 pb-2 text-slate-800 text-sm">4. Base Legal:</h2>
                            <p>A coleta e o tratamento dos dados pessoais do Visitante são realizados com fundamento no consentimento livre, expresso e informado, conforme o disposto no Art. 7º, inciso I da Lei nº 13.709/2018 (LGPD).</p>
                            
                            <h2 className="font-bold border-b border-slate-200 pb-2 text-slate-800 text-sm">5. Compartilhamento de Dados:</h2>
                            <p>Os dados pessoais coletados poderão ser compartilhados apenas com proprietários do imóvel (quando necessário) e colaboradores/parceiros da imobiliária envolvidos diretamente na intermediação.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-20 mt-10 md:mt-20 no-break">
                            <div className="text-center pt-4 border-t border-slate-800">
                                <p className="font-bold">Assinatura do Visitante</p>
                                <p className="text-xs uppercase mt-2">Data: {formData.data_visita}</p>
                            </div>
                            <div className="text-center pt-4 border-t border-slate-800">
                                <p className="font-bold">Assinatura do Responsável</p>
                                <p className="text-xs uppercase mt-2">Data: {formData.data_visita}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ThemeConfigSection() {
    const [isSaving, setIsSaving] = useState(false);
    const [theme, setTheme] = useState({
        primary_color: '#1B263B',
        button_color: '#10b981',
        logo_height: 56,
        header_opacity: 100
    });

    const [logoUrl, setLogoUrl] = useState('');
    const [faviconUrl, setFaviconUrl] = useState('');

    const handleFaviconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsSaving(true);
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `favicon_${Math.random()}.${fileExt}`;
            const filePath = `assets/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('properties')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('properties')
                .getPublicUrl(filePath);

            setFaviconUrl(publicUrl);
            fireToast('Favicon alterado com sucesso! Salve para aplicar.', 'success');
        } catch (err: any) {
            fireToast('Erro ao atualizar favicon: ' + err.message, 'error');
        } finally {
            setIsSaving(false);
        }
    };

    useEffect(() => {
        const fetchBranding = async () => {
            const { data: themeData } = await supabase.from('site_settings').select('value').eq('key', 'site_theme').single();
            if (themeData && themeData.value) setTheme(themeData.value);

            const { data: logoData } = await supabase.from('site_settings').select('value').eq('key', 'site_logo').single();
            if (logoData) setLogoUrl(logoData.value);

            const { data: faviconData } = await supabase.from('site_settings').select('value').eq('key', 'site_favicon').single();
            if (faviconData) setFaviconUrl(faviconData.value);
        };
        fetchBranding();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        await supabase.from('site_settings').upsert({ key: 'site_theme', value: theme });
        await supabase.from('site_settings').upsert({ key: 'site_logo', value: logoUrl });
        await supabase.from('site_settings').upsert({ key: 'site_favicon', value: faviconUrl });
        invalidateClientCache('settings');
        setIsSaving(false);
        alert('Identidade visual atualizada com sucesso!');
    };

    return (
        <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 blur-[100px] -z-10" />
            
            <header className="flex justify-between items-center gap-4 mb-6 sm:mb-10">
                <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Paleta de Cores</h3>
                    <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest text-left">Defina a identidade cromática da sua plataforma</p>
                </div>
                <div className="hidden sm:flex h-12 w-12 rounded-2xl bg-indigo-50 items-center justify-center shrink-0">
                    <Zap className="h-6 w-6 text-indigo-600" />
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                <div className="space-y-5 sm:space-y-6">
                    <div className="space-y-4">
                        <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">Cor Principal do Site</label>
                        <div className="flex items-center gap-4">
                            <input
                                type="color"
                                value={theme.primary_color}
                                onChange={e => setTheme({ ...theme, primary_color: e.target.value })}
                                className="h-12 w-16 sm:h-14 sm:w-24 rounded-xl cursor-pointer border-none bg-transparent shrink-0"
                            />
                            <input
                                type="text"
                                value={theme.primary_color}
                                onChange={e => setTheme({ ...theme, primary_color: e.target.value })}
                                className="flex-1 min-w-0 bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-mono text-xs sm:text-sm uppercase font-bold outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">Cor dos Botões</label>
                        <div className="flex items-center gap-4">
                            <input
                                type="color"
                                value={theme.button_color}
                                onChange={e => setTheme({ ...theme, button_color: e.target.value })}
                                className="h-12 w-16 sm:h-14 sm:w-24 rounded-xl cursor-pointer border-none bg-transparent shrink-0"
                            />
                            <input
                                type="text"
                                value={theme.button_color}
                                onChange={e => setTheme({ ...theme, button_color: e.target.value })}
                                className="flex-1 min-w-0 bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-mono text-xs sm:text-sm uppercase font-bold outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                        <div className="space-y-4">
                        <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">Opacidade do Header ({theme.header_opacity || 100}%)</label>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={theme.header_opacity || 100}
                            onChange={e => setTheme({ ...theme, header_opacity: parseInt(e.target.value) })}
                            className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                        <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">Ajuste para deixar o menu mais ou menos transparente</p>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">Altura do Logo ({theme.logo_height || 56}px)</label>
                        <div className="flex items-center gap-6">
                            <input
                                type="range"
                                min="30"
                                max="150"
                                value={theme.logo_height || 56}
                                onChange={e => setTheme({ ...theme, logo_height: parseInt(e.target.value) })}
                                className="flex-1 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                            <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 font-bold text-sm text-slate-400">
                                {theme.logo_height || 56}px
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] sm:text-[12px] font-black text-[#1B263B] uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">URL do Logotipo</label>
                        <input
                            type="text"
                            value={logoUrl}
                            onChange={e => setLogoUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <div className="space-y-4">
                        <label className="text-[12px] font-black text-[#1B263B] uppercase tracking-widest ml-2 block text-left">Configurar Favicon (Ícone Navegador)</label>
                        <div className="flex gap-4">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFaviconUpload}
                                className="hidden"
                                id="favicon-upload"
                            />
                            <label
                                htmlFor="favicon-upload"
                                className="flex-1 bg-slate-50 border border-slate-100 p-4 rounded-xl font-bold text-sm text-slate-600 cursor-pointer hover:bg-slate-100 transition-all flex items-center gap-3 border-dashed"
                            >
                                <Upload className="h-4 w-4 text-indigo-600" />
                                {isSaving ? 'Enviando...' : 'Fazer Upload do Favicon'}
                            </label>
                            {faviconUrl && (
                                <div className="h-14 w-14 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2">
                                    <img src={faviconUrl} className="h-full w-full object-contain" alt="Favicon" />
                                </div>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">O ícone que aparece na aba do navegador. Use .ico ou .png quadrado.</p>
                    </div>
                </div>

                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full sm:w-auto bg-indigo-600 text-white px-6 sm:px-10 py-4 sm:py-5 rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                        Aplicar Novas Cores
                    </button>
                </div>

                <div className="bg-slate-50 rounded-3xl md:rounded-[40px] p-5 sm:p-8 md:p-10 border border-slate-100 flex flex-col justify-center items-center gap-5 sm:gap-8 group">
                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.25em] sm:tracking-[0.3em] mb-0 sm:mb-4">Prévia Instantânea</span>
                    
                    <div className="w-full space-y-4 sm:space-y-6">
                        <div className="h-10 w-full rounded-2xl shadow-sm border border-slate-100 flex items-center px-4" style={{ backgroundColor: theme.primary_color + '10' }}>
                           <div className="h-3 w-24 rounded-full opacity-20" style={{ backgroundColor: theme.primary_color }} />
                        </div>
                        
                        <button className="w-full py-4 sm:py-5 rounded-2xl text-white font-black text-[11px] sm:text-[12px] uppercase tracking-widest shadow-xl transition-all" style={{ backgroundColor: theme.button_color }}>
                            Botão de Exemplo
                        </button>
                        
                        <div className="flex gap-4">
                            <div className="h-12 w-12 rounded-2xl flex items-center justify-center text-white" style={{ backgroundColor: theme.primary_color }}>
                                <Star className="h-5 w-5" />
                            </div>
                            <div className="flex-1 space-y-2 py-1">
                                <div className="h-2 w-3/4 rounded-full bg-slate-200" />
                                <div className="h-2 w-1/2 rounded-full bg-slate-100" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}



function HomeSettingsSection() {
    const [isSaving, setIsSaving] = useState(false);
    const [config, setConfig] = useState({
        horizontal_count: 8,
        vertical_count: 6,
        show_horizontal: false,
        show_vertical: true,
        horizontal_title: 'Destaques Exclusive',
        vertical_title: 'Oportunidades em Praia Grande',
        grid_columns: 4
    });

    useEffect(() => {
        const fetchConfig = async () => {
            const { data } = await supabase.from('site_settings').select('value').eq('key', 'home_config').single();
            if (data && data.value) setConfig(prev => ({ ...prev, ...data.value }));
        };
        fetchConfig();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        const { error } = await supabase.from('site_settings').upsert({ key: 'home_config', value: config });
        invalidateClientCache('settings');
        setIsSaving(false);
        setIsSaving(false);
        if (error) fireToast('Erro ao salvar configurações: ' + error.message, 'error');
        else fireToast('Configurações da Home atualizadas com sucesso!');
    };

    return (
        <div className="space-y-5 sm:space-y-8">
            <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 blur-[100px] -z-10" />
                
                <header className="flex justify-between items-center mb-6 sm:mb-10">
                    <div className="min-w-0">
                        <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-primary-900 tracking-tighter uppercase">Layout da Home</h3>
                        <p className="text-slate-400 font-bold text-[10px] sm:text-xs md:text-sm tracking-wider md:tracking-widest uppercase mt-1">Configure o fluxo de exibição dos imóveis</p>
                    </div>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8 md:gap-12">
                    <div className="space-y-5 sm:space-y-8">
                        <div className="p-4 sm:p-6 md:p-8 bg-slate-50/50 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-slate-100 space-y-4 sm:space-y-6">
                            <div className="flex items-center justify-between gap-3">
                                <h4 className="text-xs sm:text-sm font-black text-primary-900 uppercase tracking-wider sm:tracking-[0.2em]">Seção Horizontal (Slider)</h4>
                                <input 
                                    type="checkbox" 
                                    checked={config.show_horizontal}
                                    onChange={e => setConfig({...config, show_horizontal: e.target.checked})}
                                    className="h-6 w-12 appearance-none bg-slate-200 checked:bg-accent rounded-full transition-all relative cursor-pointer before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-7 before:transition-all"
                                />
                            </div>
                            
                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-2">Título da Seção</label>
                                <input
                                    type="text"
                                    value={config.horizontal_title}
                                    onChange={e => setConfig({...config, horizontal_title: e.target.value})}
                                    className="w-full bg-white border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-sm outline-none focus:border-accent transition-all uppercase"
                                />
                            </div>

                            <div className="space-y-4">
                                <label className="flex justify-between items-center px-2">
                                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Quantidade de Itens</span>
                                    <span className="text-sm font-black text-accent">{config.horizontal_count} Imóveis</span>
                                </label>
                                <input
                                    type="range"
                                    min="4"
                                    max="24"
                                    step="1"
                                    value={config.horizontal_count}
                                    onChange={e => setConfig({...config, horizontal_count: parseInt(e.target.value)})}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-accent"
                                />
                            </div>
                        </div>

                        <div className="p-4 sm:p-6 md:p-8 bg-slate-50/50 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-slate-100 space-y-4 sm:space-y-6">
                            <div className="flex items-center justify-between gap-3">
                                <h4 className="text-xs sm:text-sm font-black text-primary-900 uppercase tracking-wider sm:tracking-[0.2em]">Seção Vertical (Grade)</h4>
                                <input 
                                    type="checkbox" 
                                    checked={config.show_vertical}
                                    onChange={e => setConfig({...config, show_vertical: e.target.checked})}
                                    className="h-6 w-12 appearance-none bg-slate-200 checked:bg-accent rounded-full transition-all relative cursor-pointer before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-7 before:transition-all"
                                />
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-2">Título da Seção</label>
                                <input
                                    type="text"
                                    value={config.vertical_title}
                                    onChange={e => setConfig({...config, vertical_title: e.target.value})}
                                    className="w-full bg-white border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-sm outline-none focus:border-accent transition-all uppercase"
                                />
                            </div>

                            <div className="space-y-4">
                                <label className="flex justify-between items-center px-2">
                                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Quantidade Total</span>
                                    <span className="text-sm font-black text-accent">{config.vertical_count} Imóveis</span>
                                </label>
                                <input
                                    type="range"
                                    min="4"
                                    max="40"
                                    step={config.grid_columns || 4}
                                    value={config.vertical_count}
                                    onChange={e => setConfig({...config, vertical_count: parseInt(e.target.value)})}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-accent"
                                />
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter text-center">
                                    O passo do ajuste é automático com base no número de colunas ({config.grid_columns || 4})
                                </p>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-2">Cards por Linha (Desktop)</label>
                                <div className="flex gap-4">
                                    {[3, 4].map(cols => (
                                        <button
                                            key={cols}
                                            onClick={() => setConfig({...config, grid_columns: cols, vertical_count: Math.ceil(config.vertical_count / cols) * cols})}
                                            className={clsx(
                                                "flex-1 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-[11px] sm:text-[12px] uppercase tracking-wider sm:tracking-[0.2em] transition-all flex items-center justify-center gap-2",
                                                (config.grid_columns || 4) === cols 
                                                    ? "bg-accent text-white shadow-xl shadow-accent/20 scale-[1.02]" 
                                                    : "bg-white text-slate-400 border border-slate-100 hover:border-accent/40"
                                            )}
                                        >
                                            {cols} Colunas
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col justify-center bg-slate-50 rounded-2xl sm:rounded-3xl md:rounded-[40px] p-5 sm:p-8 md:p-10 border border-slate-100 relative group overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-tr from-accent/5 to-transparent group-hover:opacity-70 transition-opacity" />
                        <div className="relative z-10 text-center space-y-4 sm:space-y-6">
                            <div className="h-14 w-14 sm:h-20 sm:w-20 bg-white rounded-2xl sm:rounded-3xl shadow-xl flex items-center justify-center mx-auto mb-4 sm:mb-8 rotate-3 group-hover:rotate-6 transition-transform">
                                <Layout className="h-7 w-7 sm:h-10 sm:w-10 text-accent" />
                            </div>
                            <h4 className="text-lg sm:text-xl font-black text-primary-900 tracking-tight uppercase">Equilíbrio Visual</h4>
                            <p className="text-slate-400 font-bold text-xs sm:text-sm leading-relaxed max-w-xs mx-auto uppercase">O layout horizontal é ideal para destaques exclusivos com rolagem infinita. Já o vertical (grade) apresenta as oportunidades recentes de forma organizada.</p>
                        </div>
                    </div>
                </div>

                <div className="mt-6 sm:mt-12 flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full sm:w-auto bg-primary-900 text-white px-6 sm:px-12 py-4 sm:py-6 rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl hover:bg-accent transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Salvar Configurações
                    </button>
                </div>
            </div>
        </div>
    );
}

function ContactSettingsSection() {
    const [isSaving, setIsSaving] = useState(false);
    const [contact, setContact] = useState({
        phone: '(13) 3474-0000',
        email: 'katiaeflavioimoveis@gmail.com',
        address: 'Rua Fumio Miyazi, 141 - Sala 811 - Boqueirão',
        instagram: 'https://instagram.com',
        facebook: 'https://facebook.com',
        youtube: 'https://youtube.com',
        linkedin: 'https://linkedin.com',
        whatsapp: '5513999999999'
    });

    useEffect(() => {
        const fetchContact = async () => {
            const { data } = await supabase.from('site_settings').select('value').eq('key', 'site_contact').single();
            if (data && data.value) setContact(data.value);
        };
        fetchContact();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        const { error } = await supabase.from('site_settings').upsert({ key: 'site_contact', value: contact });
        invalidateClientCache('settings');
        setIsSaving(false);
        if (error) fireToast('Erro ao salvar contatos: ' + error.message, 'error');
        else fireToast('Informações de contato atualizadas!', 'success');
    };

    return (
        <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50/50 blur-[100px] -z-10" />
            
            <header className="flex justify-between items-center gap-4 mb-6 sm:mb-10">
                <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Informações de Contato</h3>
                    <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest text-left">Gerencie como seus clientes encontram você</p>
                </div>
                <div className="hidden sm:flex h-12 w-12 rounded-2xl bg-emerald-50 items-center justify-center shrink-0">
                    <Phone className="h-6 w-6 text-emerald-600" />
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Telefone de Contato</label>
                    <input
                        type="text"
                        value={contact.phone}
                        onChange={e => setContact({ ...contact, phone: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>
                <div className="space-y-4">
                    <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">E-mail Oficial</label>
                    <input
                        type="email"
                        value={contact.email}
                        onChange={e => setContact({ ...contact, email: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>
                <div className="space-y-4">
                    <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">Instagram (URL Completa)</label>
                    <input
                        type="text"
                        value={contact.instagram}
                        onChange={e => setContact({ ...contact, instagram: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>
                <div className="space-y-4">
                    <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">YouTube (URL Completa)</label>
                    <input
                        type="text"
                        value={contact.youtube}
                        onChange={e => setContact({ ...contact, youtube: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>
                <div className="space-y-4">
                    <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">LinkedIn (URL Completa)</label>
                    <input
                        type="text"
                        value={contact.linkedin}
                        onChange={e => setContact({ ...contact, linkedin: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>
                <div className="space-y-4 md:col-span-2">
                    <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">Endereço Físico (Exibido no Rodapé)</label>
                    <input
                        type="text"
                        value={contact.address}
                        onChange={e => setContact({ ...contact, address: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>
                <div className="space-y-4 md:col-span-2">
                    <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">WhatsApp (Apenas Números com DDD)</label>
                    <input
                        type="text"
                        value={contact.whatsapp}
                        onChange={e => setContact({ ...contact, whatsapp: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                        placeholder="Ex: 5513997654321"
                    />
                </div>

                <div className="md:col-span-2 pt-2 sm:pt-4">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full sm:w-auto bg-[#1B263B] text-white px-6 sm:px-10 py-4 sm:py-5 rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl shadow-[#1B263B]/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                        Salvar Informações de Contato
                    </button>
                </div>
            </div>
        </div>
    );
}

function HomeConfigSection() {
    const [settings, setSettings] = useState({
        title: 'Encontre seu imóvel \nna Praia Grande \ncom atendimento rápido',
        subtitle: 'As melhores oportunidades no Canto do Forte, Boqueirão e toda região da Baixada Santista.',
        image_url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1920',
        title_font_size: 72
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const fetchSettings = async () => {
            const { data } = await supabase.from('site_settings').select('value').eq('key', 'home_hero').single();
            if (data && data.value) setSettings(prev => ({ ...prev, ...data.value }));
        };
        fetchSettings();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        const { error } = await supabase.from('site_settings').upsert({ key: 'home_hero', value: settings });
        invalidateClientCache('settings');
        setIsSaving(false);
        if (!error) fireToast('Configurações salvas com sucesso!', 'success');
        else fireToast('Erro ao salvar: ' + error.message, 'error');
    };

    return (
        <div className="bg-[#1B263B] p-5 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] shadow-2xl relative overflow-hidden group mt-6 sm:mt-12">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#10b981]/10 blur-[100px] -z-10 group-hover:bg-[#10b981]/20 transition-all duration-1000" />

            <header className="flex justify-between items-center gap-4 mb-6 sm:mb-10 md:mb-12">
                <div className="min-w-0">
                    <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tighter uppercase mb-2">Página Inicial</h3>
                    <p className="text-white/40 font-bold text-[10px] sm:text-[12px] uppercase tracking-wider sm:tracking-widest">Personalize o impacto visual da sua imobiliária</p>
                </div>
                <div className="hidden sm:flex h-12 w-12 md:h-14 md:w-14 rounded-2xl bg-white/5 border border-white/10 items-center justify-center shrink-0">
                    <Globe className="h-6 w-6 text-[#10b981]" />
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-12 text-left">
                <div className="space-y-5 sm:space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] sm:text-[12px] font-black text-white/40 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Título Principal (Hero) - Use \n para nova linha</label>
                        <textarea
                            rows={3}
                            value={settings.title}
                            onChange={e => setSettings({ ...settings, title: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-base sm:text-sm text-white outline-none focus:ring-2 focus:ring-[#10b981]/20 transition-all resize-none"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] sm:text-[12px] font-black text-white/40 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Subtítulo</label>
                        <textarea
                            rows={3}
                            value={settings.subtitle}
                            onChange={e => setSettings({ ...settings, subtitle: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-base sm:text-sm text-white outline-none focus:ring-2 focus:ring-[#10b981]/20 transition-all resize-none"
                        />
                    </div>

                    <div className="space-y-3 sm:space-y-4">
                        <label className="text-[10px] sm:text-[12px] font-black text-white/40 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Tamanho da Fonte (Título Desktop: {settings.title_font_size || 72}px)</label>
                        <div className="flex items-center gap-3 sm:gap-6">
                            <input
                                type="range"
                                min="32"
                                max="120"
                                value={settings.title_font_size || 72}
                                onChange={e => setSettings({ ...settings, title_font_size: parseInt(e.target.value) })}
                                className="flex-1 min-w-0 h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#10b981]"
                            />
                            <div className="bg-white/5 px-3 sm:px-4 py-2 rounded-xl border border-white/10 font-bold text-xs sm:text-sm text-white/40 shrink-0">
                                {settings.title_font_size || 72}px
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full sm:w-auto bg-[#10b981] text-white px-6 sm:px-10 py-4 sm:py-5 rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl shadow-[#10b981]/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                        Salvar Alterações
                    </button>
                </div>

                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[12px] font-black text-white/40 uppercase tracking-widest ml-2">Imagem de Fundo (Upload)</label>
                        <div className="flex gap-4">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;

                                    setIsSaving(true);
                                    try {
                                        const { blob, extension, mimeType } = await optimizeImage(file, {
                                            maxWidth: 1920,
                                            maxHeight: 1080,
                                            quality: 0.8,
                                        });

                                        const fileName = `hero_${Date.now()}.${extension}`;
                                        const filePath = `hero/${fileName}`;

                                        const { error: uploadError } = await supabase.storage
                                            .from('properties')
                                            .upload(filePath, blob, {
                                                contentType: mimeType,
                                                cacheControl: '31536000',
                                            });

                                        if (uploadError) {
                                            fireToast('Erro no upload: ' + uploadError.message, 'error');
                                            setIsSaving(false);
                                            return;
                                        }

                                        const { data: { publicUrl } } = supabase.storage
                                            .from('properties')
                                            .getPublicUrl(filePath);

                                        setSettings({ ...settings, image_url: publicUrl });
                                    } catch (err: any) {
                                        fireToast('Erro no processamento da imagem: ' + err.message, 'error');
                                    } finally {
                                        setIsSaving(false);
                                    }
                                }}
                                className="hidden"
                                id="hero-upload"
                            />
                            <label
                                htmlFor="hero-upload"
                                className="flex-1 min-w-0 bg-white/5 border border-white/10 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm text-white/60 cursor-pointer hover:bg-white/10 transition-all flex items-center gap-3"
                            >
                                <Upload className="h-5 w-5" />
                                {isSaving ? 'Enviando...' : 'Selecionar Nova Imagem'}
                            </label>
                        </div>
                        <p className="text-[10px] sm:text-[12px] text-white/20 font-bold uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 break-all">URL Atual: {settings.image_url}</p>
                    </div>
                    <div className="aspect-video rounded-3xl bg-white/5 border border-white/10 overflow-hidden relative">
                        <img
                            src={settings.image_url}
                            className="w-full h-full object-cover opacity-50"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

function MasterLogoSection() {
    const [isSaving, setIsSaving] = useState(false);
    const [logoUrl, setLogoUrl] = useState('/logo.png');
    const [theme, setTheme] = useState({
        primary_color: '#1B263B',
        button_color: '#10b981',
        header_opacity: 100,
        logo_height: 56
    });

    useEffect(() => {
        const fetchData = async () => {
            const { data: logoData } = await supabase.from('site_settings').select('value').eq('key', 'site_logo').single();
            if (logoData) setLogoUrl(logoData.value);

            const { data: themeData } = await supabase.from('site_settings').select('value').eq('key', 'site_theme').single();
            if (themeData) setTheme(prev => ({ ...prev, ...themeData.value }));
        };
        fetchData();
    }, []);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsSaving(true);
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `logo_${Math.random()}.${fileExt}`;
            const filePath = `assets/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('properties') // Usando property bucket para simplificar, mas ideal seria 'assets'
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('properties')
                .getPublicUrl(filePath);

            const { error: dbError } = await supabase
                .from('site_settings')
                .upsert({ key: 'site_logo', value: publicUrl });
            invalidateClientCache('settings');

            if (dbError) throw dbError;

            setLogoUrl(publicUrl);
            fireToast('Logotipo atualizado com sucesso! Atualize para ver em todo o site.');
        } catch (err: any) {
            fireToast('Erro ao atualizar logo: ' + err.message, 'error');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
                <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-amber-50 flex items-center justify-center shrink-0">
                    <Star className="h-5 w-5 sm:h-6 sm:w-6 text-amber-500 fill-amber-500" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-base sm:text-xl font-black uppercase tracking-tighter">Configurações Master</h3>
                    <p className="text-[10px] sm:text-[12px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest">Acesso Restrito: Alteração de Identidade Visual</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8 items-center">
                    <div className="space-y-5 sm:space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Logotipo do Site</label>
                            <p className="text-xs sm:text-sm text-slate-400 mb-3 sm:mb-4">Recomendado: PNG transparente ou SVG, altura de 56px.</p>
                            <div className="flex gap-4">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleUpload}
                                    className="hidden"
                                    id="logo-upload"
                                />
                                <label
                                    htmlFor="logo-upload"
                                    className="flex-1 min-w-0 bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm text-slate-600 cursor-pointer hover:bg-slate-100 transition-all flex items-center gap-3 border-dashed"
                                >
                                    <Upload className="h-5 w-5 text-amber-500" />
                                    {isSaving ? 'Enviando...' : 'Fazer Upload de Novo Logo'}
                                </label>
                            </div>
                        </div>

                        <div className="space-y-4 pt-4">
                            <label className="text-[12px] font-black text-slate-400 uppercase tracking-widest ml-2 block text-left">Tamanho do Logo ({theme.logo_height || 56}px)</label>
                            <div className="flex items-center gap-6">
                                <input
                                    type="range"
                                    min="30"
                                    max="150"
                                    value={theme.logo_height || 56}
                                    onChange={async (e) => {
                                        const newHeight = parseInt(e.target.value);
                                        setTheme({ ...theme, logo_height: newHeight });
                                        // Auto-save height for convenience in Master section
                                        await supabase.from('site_settings').upsert({ key: 'site_theme', value: { ...theme, logo_height: newHeight } });
                                        invalidateClientCache('settings');
                                    }}
                                    className="flex-1 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-amber-500"
                                />
                                <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 font-bold text-sm text-slate-400">
                                    {theme.logo_height || 56}px
                                </div>
                            </div>
                            <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">
                                Ajuste a altura em pixels. O cabeçalho se adaptará automaticamente.
                            </p>
                        </div>
                    </div>

                <div className="bg-slate-900/5 p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-slate-100 flex items-center justify-center min-h-[140px] sm:min-h-[160px]">
                    <div className="flex flex-col items-center gap-4">
                        <span className="text-[12px] font-black text-slate-300 uppercase tracking-widest">Visualização Atual</span>
                        <img 
                            src={logoUrl} 
                            alt="Logo Preview" 
                            style={{ height: `${theme.logo_height || 56}px` }}
                            className="w-auto object-contain brightness-110 drop-shadow-xl transition-all duration-300" 
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

function HQConfigSection() {
    const [isSaving, setIsSaving] = useState(false);
    const [settings, setSettings] = useState({
        hq_title: 'Nossa Sede em Praia Grande',
        hq_description: 'Venha nos visitar e conhecer as melhores oportunidades imobiliárias pessoalmente.',
        hq_maps_url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3648.4682014844397!2d-46.4172448!3d-24.004944!2m3!1f0!2f0!3f3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x94ce1c4f00000001%3A0x0!2zMjTCsDAwJzE3LjgiUyA0NsKwMjUnMDIuMSJX!5e0!3m2!1spt-BR!2sbr!4v1714589254321!5m2!1spt-BR!2sbr'
    });

    useEffect(() => {
        const fetchSettings = async () => {
            const { data } = await supabase.from('site_settings').select('value').eq('key', 'home_hq').single();
            if (data) setSettings(data.value);
        };
        fetchSettings();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        const { error } = await supabase.from('site_settings').upsert({ key: 'home_hq', value: settings });
        invalidateClientCache('settings');
        setIsSaving(false);
        if (error) fireToast('Erro ao salvar: ' + error.message, 'error');
        else fireToast('Informações da Sede atualizadas com sucesso!');
    };

    return (
        <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm relative overflow-hidden">
            <header className="flex justify-between items-center gap-4 mb-6 sm:mb-10">
                <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Sede e Localização</h3>
                    <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest text-left">Gerencie o destaque da sede na Home</p>
                </div>
                <div className="hidden sm:flex h-12 w-12 rounded-2xl bg-slate-50 items-center justify-center shrink-0">
                    <MapPin className="h-6 w-6 text-indigo-600" />
                </div>
            </header>

            <div className="space-y-5 sm:space-y-8">
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Título do Bloco</label>
                    <input
                        type="text"
                        value={settings.hq_title}
                        onChange={e => setSettings({ ...settings, hq_title: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-indigo-500/10"
                        placeholder="Ex: Nossa Sede em Praia Grande"
                    />
                </div>
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Texto Informativo</label>
                    <textarea
                        value={settings.hq_description}
                        onChange={e => setSettings({ ...settings, hq_description: e.target.value })}
                        rows={3}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 resize-none"
                    />
                </div>
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">URL do Iframe do Google Maps</label>
                    <input
                        type="text"
                        value={settings.hq_maps_url}
                        onChange={e => setSettings({ ...settings, hq_maps_url: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-indigo-500/10"
                        placeholder="Cole o src do iframe aqui..."
                    />
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider sm:tracking-widest leading-relaxed mt-2 bg-amber-50 p-3 sm:p-4 rounded-xl border border-amber-100/50 break-words">
                        ⚠️ <span className="text-amber-600">Atenção:</span> Não use links curtos (como share.google/...). <br />
                        <span className="opacity-70 mt-1 block">Siga: Google Maps ➔ Compartilhar ➔ Incorporar um Mapa ➔ Copie apenas o link dentro de src="...".</span>
                    </p>
                </div>

                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="w-full sm:w-auto bg-indigo-600 text-white px-6 sm:px-10 py-4 sm:py-5 rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                >
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    Salvar Sede
                </button>
            </div>
        </div>
    );
}

function LocationsConfigSection() {
    const [isSaving, setIsSaving] = useState(false);
    const [cities, setCities] = useState<any[]>([]);

    useEffect(() => {
        const fetchLocations = async () => {
            const { data } = await supabase.from('site_settings').select('value').eq('key', 'site_locations').single();
            if (data) setCities(data.value);
            else {
                // Fallback and Initialize
                setCities([
                    { name: 'Praia Grande', slug: 'praia-grande', neighborhoods: ['Canto do Forte', 'Boqueirão', 'Guilhermina', 'Aviação', 'Tupi'] }
                ]);
            }
        };
        fetchLocations();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        const { error } = await supabase.from('site_settings').upsert({ key: 'site_locations', value: cities });
        invalidateClientCache('settings');
        setIsSaving(false);
        if (error) fireToast('Erro ao salvar: ' + error.message, 'error');
        else fireToast('Localidades atualizadas com sucesso!');
    };

    const addCity = () => {
        const name = prompt('Nome da Cidade:');
        if (name) {
            setCities([...cities, { name, slug: name.toLowerCase().replace(/ /g, '-'), neighborhoods: [] }]);
        }
    };

    const addNeighborhood = (cityIndex: number) => {
        const name = prompt('Nome do Bairro:');
        if (name) {
            const newCities = [...cities];
            newCities[cityIndex].neighborhoods.push(name);
            setCities(newCities);
        }
    };

    const removeNeighborhood = (cityIndex: number, nebIndex: number) => {
        const newCities = [...cities];
        newCities[cityIndex].neighborhoods.splice(nebIndex, 1);
        setCities(newCities);
    };

    return (
        <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm relative overflow-hidden">
            <header className="flex justify-between items-center gap-4 mb-6 sm:mb-10">
                <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Estrutura de Localização</h3>
                    <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest text-left">Gerencie Cidades e Bairros do sistema</p>
                </div>
                <div className="hidden sm:flex h-12 w-12 rounded-2xl bg-amber-50 items-center justify-center shrink-0">
                    <MapPin className="h-6 w-6 text-amber-600" />
                </div>
            </header>

            <div className="space-y-6 sm:space-y-10">
                <button 
                    onClick={addCity}
                    className="w-full sm:w-auto flex items-center justify-center gap-3 px-5 sm:px-6 py-3.5 sm:py-4 bg-slate-50 border border-slate-100 rounded-2xl text-[10px] sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
                >
                    <Plus className="h-4 w-4" /> Adicionar Cidade
                </button>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8 text-left">
                    {cities.map((city, cityIdx) => (
                        <div key={cityIdx} className="bg-slate-50/50 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl md:rounded-[35px] border border-slate-100 space-y-4 sm:space-y-6">
                            <div className="flex justify-between items-center gap-3">
                                <h4 className="text-base sm:text-lg font-black text-primary-900 uppercase tracking-tighter truncate">{city.name}</h4>
                                <button 
                                    onClick={() => setCities(cities.filter((_, i) => i !== cityIdx))}
                                    className="text-red-300 hover:text-red-500 transition-colors shrink-0 p-1"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {city.neighborhoods.map((neb: string, nebIdx: number) => (
                                    <div key={nebIdx} className="flex items-center gap-2 bg-white px-3 sm:px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider sm:tracking-widest border border-slate-100 max-w-full break-words">
                                        {neb}
                                        <button onClick={() => removeNeighborhood(cityIdx, nebIdx)} className="text-slate-300 hover:text-red-500 shrink-0"><X className="h-3 w-3" /></button>
                                    </div>
                                ))}
                                <button 
                                    onClick={() => addNeighborhood(cityIdx)}
                                    className="bg-indigo-100 text-indigo-600 px-3 sm:px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-indigo-600 hover:text-white transition-all"
                                >
                                    + Bairro
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="pt-5 sm:pt-8 border-t border-slate-50">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full sm:w-auto bg-indigo-600 text-white px-6 sm:px-10 py-4 sm:py-5 rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                        Salvar Localidades
                    </button>
                </div>
            </div>
        </div>
    );
}

function AboutConfigSection() {
    const [isSaving, setIsSaving] = useState(false);
    const [settings, setSettings] = useState({
        title: 'Sua parceira de sucesso em Praia Grande.',
        subtitle: 'Mais que uma imobiliária, sua escolha estratégica.',
        text_1: 'Fundada com o propósito de transformar o mercado imobiliário da Baixada Santista, nossa empresa consolidou-se como referência em imóveis de alto padrão e investimentos seguros em Praia Grande.',
        text_2: 'Nossa equipe é formada por especialistas que entendem profundamente a dinâmica local, garantindo que cada cliente não apenas encontre um imóvel, mas realize um investimento estratégico para o futuro de sua família.',
        image_url: 'https://images.unsplash.com/photo-1541888946425-d81bb19480c5?q=80&w=1200',
        years_of_history: '15+'
    });

    useEffect(() => {
        const fetchSettings = async () => {
            const { data } = await supabase.from('site_settings').select('value').eq('key', 'about_us').single();
            if (data && data.value) setSettings(prev => ({ ...prev, ...data.value }));
        };
        fetchSettings();
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        const { error } = await supabase.from('site_settings').upsert({ key: 'about_us', value: settings });
        invalidateClientCache('settings');
        setIsSaving(false);
        if (error) fireToast('Erro ao salvar: ' + error.message, 'error');
        else fireToast('Página Sobre Nós atualizada com sucesso!');
    };

    return (
        <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
                <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-indigo-50 flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-base sm:text-xl font-black uppercase tracking-tighter">Página Sobre Nós</h3>
                    <p className="text-[10px] sm:text-[12px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest">Personalize a história e missão da empresa</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Título de Destaque</label>
                    <input
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
                        value={settings.title}
                        onChange={e => setSettings({ ...settings, title: e.target.value })}
                    />
                </div>
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Subtítulo (Headline)</label>
                    <input
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
                        value={settings.subtitle}
                        onChange={e => setSettings({ ...settings, subtitle: e.target.value })}
                    />
                </div>
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Parágrafo 1</label>
                    <textarea
                        rows={3}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                        value={settings.text_1}
                        onChange={e => setSettings({ ...settings, text_1: e.target.value })}
                    />
                </div>
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Parágrafo 2</label>
                    <textarea
                        rows={3}
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                        value={settings.text_2}
                        onChange={e => setSettings({ ...settings, text_2: e.target.value })}
                    />
                </div>
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">URL da Imagem de Capa</label>
                    <input
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
                        value={settings.image_url}
                        onChange={e => setSettings({ ...settings, image_url: e.target.value })}
                    />
                </div>
                <div className="space-y-2 sm:space-y-4">
                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Anos de História</label>
                    <input
                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
                        value={settings.years_of_history}
                        placeholder="Ex: 15+"
                        onChange={e => setSettings({ ...settings, years_of_history: e.target.value })}
                    />
                </div>
                <div className="lg:col-span-2 pt-2 sm:pt-4">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full lg:w-fit px-6 sm:px-12 py-4 sm:py-5 bg-indigo-600 text-white rounded-2xl sm:rounded-[24px] text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-4"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar Alterações'}
                    </button>
                </div>
            </div>
        </div>
    );
}

function ProfileSection({ profile, setProfile }: { profile: any; setProfile: (p: any) => void }) {
    const [isSaving, setIsSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [formData, setFormData] = useState({
        full_name: profile?.full_name || '',
        creci: profile?.creci || '',
        avatar_url: profile?.avatar_url || ''
    });

    const handleSave = async () => {
        if (!profile?.id) return;
        setIsSaving(true);
        const { error } = await supabase.from('profiles').update(formData).eq('id', profile.id);
        
        if (!error) {
            setProfile({ ...profile, ...formData });
            fireToast('Perfil atualizado com sucesso!');
        } else {
            fireToast('Erro ao salvar perfil: ' + error.message, 'error');
        }
        setIsSaving(false);
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !profile?.id) return;

        setUploading(true);
        try {
            const { blob, extension, mimeType } = await optimizeImage(file, {
                maxWidth: 400,
                maxHeight: 400,
                quality: 0.85,
            });

            // Upload para Cloudflare R2
            const publicUrl = await uploadFileToR2(blob, 'avatars');

            setFormData(prev => ({ ...prev, avatar_url: publicUrl }));
        } catch (err: any) {
            alert('Erro no upload: ' + err.message);
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-5 sm:space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <header className="flex justify-between items-center bg-white p-4 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 blur-[100px] -z-10" />
                <div className="flex items-center gap-4 sm:gap-6 min-w-0">
                    <div className="relative group shrink-0">
                        <div className="h-20 w-20 sm:h-28 sm:w-28 md:h-32 md:w-32 rounded-2xl sm:rounded-[28px] md:rounded-[32px] bg-[#1B263B] text-white flex items-center justify-center text-2xl sm:text-3xl md:text-4xl font-black shadow-2xl overflow-hidden border-4 border-white">
                            {formData.avatar_url ? (
                                <img src={formData.avatar_url} className="w-full h-full object-cover" alt="" />
                            ) : (
                                formData.full_name?.charAt(0) || 'U'
                            )}
                        </div>
                        <label className="absolute -bottom-1.5 -right-1.5 sm:-bottom-2 sm:-right-2 h-9 w-9 sm:h-10 sm:w-10 bg-indigo-600 text-white rounded-xl sm:rounded-2xl flex items-center justify-center shadow-xl cursor-pointer hover:scale-110 active:scale-95 transition-all">
                            {uploading ? <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" /> : <Camera className="h-4 w-4 sm:h-5 sm:w-5" />}
                            <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} />
                        </label>
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[#1B263B] tracking-tighter uppercase mb-1">Meu Perfil</h2>
                        <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest flex flex-wrap items-center gap-x-2 gap-y-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-indigo-500 shrink-0" /> Nível de Acesso: <span className="text-indigo-600">{profile?.role || 'Usuário'}</span>
                        </p>
                    </div>
                </div>
            </header>

            <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm space-y-5 sm:space-y-8 md:space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
                    <div className="space-y-2 sm:space-y-4 text-left">
                        <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block italic">Nome Completo</label>
                        <div className="relative">
                            <User className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-slate-300" />
                            <input
                                type="text"
                                value={formData.full_name}
                                onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 pl-11 sm:pl-14 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 placeholder:text-slate-300"
                                placeholder="Seu Nome Completo"
                            />
                        </div>
                    </div>

                    <div className="space-y-2 sm:space-y-4 text-left">
                        <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block italic">Registro CRECI / Profissional</label>
                        <div className="relative">
                            <Briefcase className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-slate-300" />
                            <input
                                type="text"
                                value={formData.creci}
                                onChange={e => setFormData({ ...formData, creci: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 pl-11 sm:pl-14 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 placeholder:text-slate-300"
                                placeholder="Ex: 123.456-F"
                            />
                        </div>
                    </div>
                </div>

                <div className="p-4 sm:p-6 md:p-8 bg-indigo-50/50 rounded-2xl sm:rounded-3xl md:rounded-[35px] border border-indigo-100/50 flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 sm:gap-6">
                    <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-white flex items-center justify-center shadow-sm border border-indigo-100 shrink-0">
                        <Info className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="text-xs sm:text-sm font-black text-indigo-900 uppercase tracking-wider sm:tracking-widest mb-1">Dica Profissional</h4>
                        <p className="text-indigo-600/60 text-[11px] sm:text-[12px] font-bold leading-relaxed max-w-xl">Mantenha seu CRECI atualizado. Ele será exibido em todos os seus roteiros de visita e propostas geradas pelo sistema para garantir conformidade legal.</p>
                    </div>
                </div>

                <div className="flex gap-4 pt-2 sm:pt-4">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="flex-1 md:flex-none w-full md:w-auto px-6 sm:px-12 py-4 sm:py-5 bg-[#1B263B] text-white rounded-2xl sm:rounded-[24px] text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-xl shadow-[#1B263B]/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 sm:gap-4 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        Salvar Alterações
                    </button>
                </div>
            </div>
        </div>
    );
}

function FeaturesConfigSection() {
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [features, setFeatures] = useState<any[]>([]);
    const [editingFeature, setEditingFeature] = useState<any | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [formData, setFormData] = useState({
        name: '',
        category: 'Outros'
    });

    const CATEGORIES = ['Localização', 'Área de Lazer', 'Diferenciais Internos', 'Infraestrutura', 'Outros'];

    const fetchFeatures = async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from('property_features')
            .select('*')
            .order('category', { ascending: true })
            .order('name', { ascending: true });
        
        if (!error) {
            setFeatures(data || []);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchFeatures();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            if (editingFeature) {
                const { error } = await supabase
                    .from('property_features')
                    .update({
                        name: formData.name,
                        category: formData.category
                    })
                    .eq('id', editingFeature.id);
                
                if (error) throw error;
                fireToast('Característica atualizada com sucesso!');
            } else {
                const { error } = await supabase
                    .from('property_features')
                    .insert([{
                        name: formData.name,
                        category: formData.category
                    }]);
                
                if (error) throw error;
                fireToast('Característica adicionada com sucesso!');
            }

            setFormData({ name: '', category: 'Outros' });
            setEditingFeature(null);
            setIsModalOpen(false);
            fetchFeatures();
        } catch (error: any) {
            fireToast(`Erro: ${error.message}`, 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir esta característica?')) return;

        const { error } = await supabase
            .from('property_features')
            .delete()
            .eq('id', id);
        
        if (error) {
            fireToast('Erro ao excluir. Verifique se ela está sendo usada em algum imóvel.', 'error');
        } else {
            fireToast('Característica removida com sucesso!');
            fetchFeatures();
        }
    };

    const openEditModal = (feature: any) => {
        setEditingFeature(feature);
        setFormData({ name: feature.name, category: feature.category });
        setIsModalOpen(true);
    };

    if (isLoading) {
        return (
            <div className="py-20 flex flex-col items-center justify-center gap-8">
                <Loader2 className="h-12 w-12 text-[#1B263B] animate-spin" />
                <p className="text-[12px] font-black uppercase tracking-[0.4em] text-slate-300">Carregando Características</p>
            </div>
        );
    }

    return (
        <div className="space-y-5 sm:space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white p-4 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-slate-100 shadow-sm">
                <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl md:text-3xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Gestão de Características</h3>
                    <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest text-left">Comodidades, detalhes técnicos e diferenciais dos imóveis</p>
                </div>
                <button
                    onClick={() => {
                        setEditingFeature(null);
                        setFormData({ name: '', category: 'Outros' });
                        setIsModalOpen(true);
                    }}
                    className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-3 bg-[#1B263B] text-white px-5 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-[#10b981] transition-all shadow-xl shadow-[#10b981]/10 group"
                >
                    <Plus className="h-4 w-4" />
                    Adicionar Novo
                </button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
                {CATEGORIES.map(cat => (
                    <div key={cat} className="bg-white rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
                        <div className="p-4 sm:p-6 md:p-8 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between gap-3">
                            <h3 className="font-black text-xs sm:text-sm uppercase tracking-wider sm:tracking-widest text-[#1B263B]">{cat}</h3>
                            <span className="bg-[#10b981]/10 text-[#10b981] px-2.5 sm:px-3 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest shrink-0">
                                {features.filter(f => f.category === cat).length} itens
                            </span>
                        </div>
                        <div className="p-3 sm:p-5 md:p-6 flex-1 space-y-1.5 sm:space-y-2">
                            {features.filter(f => f.category === cat).length > 0 ? (
                                features.filter(f => f.category === cat).map(feature => (
                                    <div key={feature.id} className="flex items-center justify-between gap-2 p-3 sm:p-4 hover:bg-slate-50 rounded-xl sm:rounded-2xl transition-all group border border-transparent hover:border-slate-100">
                                        <span className="text-xs sm:text-sm font-bold text-slate-600 group-hover:text-[#1B263B] min-w-0 break-words">{feature.name}</span>
                                        <div className="flex gap-1.5 sm:gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0">
                                            <button 
                                                onClick={() => openEditModal(feature)}
                                                className="h-9 w-9 sm:h-8 sm:w-8 rounded-lg bg-white border border-slate-200 sm:border-slate-100 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(feature.id)}
                                                className="h-9 w-9 sm:h-8 sm:w-8 rounded-lg bg-white border border-slate-200 sm:border-slate-100 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-6 sm:p-8 text-center text-slate-300">
                                    <p className="text-[10px] font-black uppercase tracking-widest italic">Nenhum item cadastrado</p>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6 md:p-12">
                    <div className="absolute inset-0 bg-[#1B263B]/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
                    <div className="bg-white w-full max-w-lg max-h-[92dvh] rounded-3xl md:rounded-[50px] shadow-2xl relative z-10 overflow-y-auto animate-in fade-in zoom-in-95 duration-300">
                        <div className="p-4 sm:p-8 md:p-10 border-b border-slate-50 flex justify-between items-center gap-3">
                            <div className="min-w-0">
                                <h2 className="text-lg sm:text-2xl font-black tracking-tighter uppercase">
                                    {editingFeature ? 'Editar Característica' : 'Nova Característica'}
                                </h2>
                                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-wider sm:tracking-[0.3em] mt-1 text-left">
                                    Organização técnica do inventário
                                </p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} aria-label="Fechar" className="h-10 w-10 shrink-0 rounded-xl bg-slate-50 text-slate-300 flex items-center justify-center hover:text-red-500">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSave} className="p-4 sm:p-8 md:p-10 space-y-5 sm:space-y-8">
                            <div className="space-y-2 sm:space-y-4 text-left">
                                <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 italic block text-left">Nome da Característica</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="Ex: Aquecimento Central, Tomadas USB"
                                    className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-[24px] font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2 sm:space-y-4 text-left">
                                <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 italic block text-left">Categoria do Sistema</label>
                                <div className="relative">
                                    <select
                                        required
                                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-[24px] font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all appearance-none"
                                        value={formData.category}
                                        onChange={e => setFormData({ ...formData, category: e.target.value })}
                                    >
                                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                    <ChevronRight className="absolute right-4 sm:right-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 rotate-90 pointer-events-none" />
                                </div>
                            </div>
                            <div className="flex gap-3 sm:gap-4 pt-2 sm:pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 bg-slate-50 text-slate-400 p-4 sm:p-5 rounded-xl sm:rounded-[24px] font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-[0.2em] hover:bg-slate-100 transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="flex-[2] bg-[#1B263B] text-white p-4 sm:p-5 px-4 sm:px-10 rounded-xl sm:rounded-[24px] font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-[0.2em] hover:bg-indigo-600 transition-all shadow-xl shadow-[#1B263B]/10 disabled:opacity-50"
                                >
                                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : (editingFeature ? 'Salvar Alterações' : 'Criar Característica')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

function PartnersSection() {
    const [partners, setPartners] = useState<any[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [newName, setNewName] = useState('');
    const [newLogoUrl, setNewLogoUrl] = useState('');

    const fetchPartners = async () => {
        setIsLoading(true);
        const { data } = await supabase.from('partners').select('*').order('created_at', { ascending: false });
        if (data) setPartners(data);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchPartners();
    }, []);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsSaving(true);
        try {
            const { blob, extension, mimeType } = await optimizeImage(file, {
                maxWidth: 600,
                maxHeight: 300,
                quality: 0.85,
            });

            // Upload para Cloudflare R2
            const publicUrl = await uploadFileToR2(blob, 'partners');

            setNewLogoUrl(publicUrl);
        } catch (err: any) {
            alert('Erro no upload: ' + err.message);
        } finally {
            setIsSaving(false);
            e.target.value = '';
        }
    };

    const handleAdd = async () => {
        if (!newName || !newLogoUrl) {
            alert('Preencha o nome e faça upload da logo.');
            return;
        }

        setIsSaving(true);
        const { error } = await supabase.from('partners').insert({
            name: newName,
            logo_url: newLogoUrl
        });

        if (!error) {
            setNewName('');
            setNewLogoUrl('');
            fetchPartners();
            fireToast('Parceiro adicionado com sucesso!');
        } else {
            fireToast('Erro ao salvar: ' + error.message, 'error');
        }
        setIsSaving(false);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Deseja excluir este parceiro?')) return;
        const { error } = await supabase.from('partners').delete().eq('id', id);
        if (!error) fetchPartners();
    };

    return (
        <div className="space-y-5 sm:space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="bg-white p-4 sm:p-8 md:p-12 rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm">
                <header className="flex justify-between items-center gap-4 mb-6 sm:mb-10 md:mb-12">
                    <div className="min-w-0">
                        <h3 className="text-lg sm:text-2xl md:text-3xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Nossos Parceiros</h3>
                        <p className="text-slate-400 font-bold text-[10px] sm:text-[12px] uppercase tracking-wider sm:tracking-widest">Gerencie as marcas e logotipos exibidos na Home</p>
                    </div>
                    <div className="hidden sm:flex h-12 w-12 md:h-14 md:w-14 rounded-2xl bg-slate-50 border border-slate-100 items-center justify-center shrink-0">
                        <Handshake className="h-6 w-6 text-[#10b981]" />
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-8">
                    <div className="lg:col-span-1 bg-slate-50 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl md:rounded-[40px] space-y-4 sm:space-y-6">
                        <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider sm:tracking-widest text-[#1B263B]">Novo Parceiro</h4>

                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Nome da Empresa</label>
                            <input
                                type="text"
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                className="w-full bg-white border border-slate-200 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-[#10b981]/20"
                                placeholder="Ex: Banco Itaú"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Logotipo</label>
                            <div className="flex flex-col gap-4">
                                {newLogoUrl ? (
                                    <div className="relative aspect-video rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-center">
                                        <img src={newLogoUrl} className="max-h-full max-w-full object-contain" />
                                        <button
                                            onClick={() => setNewLogoUrl('')}
                                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg"
                                        >
                                            <XCircle className="h-4 w-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <input type="file" id="partner-logo" className="hidden" accept="image/*" onChange={handleUpload} />
                                        <label htmlFor="partner-logo" className="w-full aspect-video rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white transition-all text-slate-400 hover:text-[#10b981] hover:border-[#10b981]/50">
                                            <Upload className="h-8 w-8" />
                                            <span className="text-[12px] font-black uppercase tracking-widest">Upload Logo</span>
                                        </label>
                                    </>
                                )}
                            </div>
                        </div>

                        <button
                            disabled={isSaving}
                            onClick={handleAdd}
                            className="w-full bg-[#1B263B] text-white py-4 sm:py-5 rounded-xl sm:rounded-2xl font-black text-[11px] sm:text-[12px] uppercase tracking-wider sm:tracking-[0.2em] shadow-xl hover:scale-105 transition-all active:scale-95 disabled:opacity-50"
                        >
                            {isSaving ? 'Processando...' : 'Adicionar Parceiro'}
                        </button>
                    </div>

                    <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            {isLoading ? (
                                <p className="col-span-full text-center py-12 text-slate-400 uppercase font-black text-[12px] tracking-widest">Carregando...</p>
                            ) : partners.length > 0 ? partners.map((p) => (
                                <div key={p.id} className="bg-white border border-slate-100 p-3.5 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl md:rounded-[30px] flex items-center justify-between gap-3 group hover:shadow-xl hover:shadow-slate-200/50 transition-all">
                                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                        <div className="h-14 w-20 sm:h-16 sm:w-24 shrink-0 bg-slate-50 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 flex items-center justify-center border border-slate-50">
                                            <img src={p.logo_url} className="max-h-full max-w-full object-contain" alt={p.name} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs sm:text-sm font-black text-[#1B263B] truncate">{p.name}</p>
                                            <p className="text-[9px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest">Ativo na Home</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDelete(p.id)}
                                        className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full bg-red-50 text-red-500 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all flex items-center justify-center hover:bg-red-500 hover:text-white"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            )) : (
                                <p className="col-span-full text-center py-12 text-slate-400 uppercase font-black text-[12px] tracking-widest">Nenhum parceiro cadastrado</p>
                            )}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

function EditUserModal({ user, onClose, onUpdate }: { user: any, onClose: () => void, onUpdate: (user: any) => void }) {
    const [fullName, setFullName] = useState(user.full_name);
    const [creci, setCreci] = useState(user.creci || '');
    const [role, setRole] = useState(user.role);
    const [isApproved, setIsApproved] = useState(user.is_approved);
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        setIsSaving(true);
        const { data, error } = await supabase.from('profiles').update({
            full_name: fullName,
            creci: creci,
            role: role,
            is_approved: isApproved
        }).eq('id', user.id).select();

        if (!error && data && data.length > 0) {
            onUpdate({ ...user, full_name: fullName, role, is_approved: isApproved });
            fireToast('Usuário atualizado com sucesso!', 'success');
        } else {
            fireToast('Erro ao atualizar: ' + (error?.message || 'Nenhuma linha afetada. Verifique as permissões de RLS.'), 'error');
        }
        setIsSaving(false);
    };

    const handleResetPassword = async () => {
        const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
            redirectTo: `${window.location.origin}/redefinir-senha`,
        });
        if (!error) {
            fireToast(`E-mail de redefinição enviado para ${user.email}`, 'success');
        } else {
            fireToast('Erro ao enviar e-mail: ' + error.message, 'error');
        }
    };

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4">
            <div className="absolute inset-0 bg-primary-900/60 backdrop-blur-md" onClick={onClose} />
            <div className="relative bg-white w-full max-w-lg max-h-[92dvh] rounded-3xl md:rounded-[40px] shadow-2xl overflow-y-auto animate-in zoom-in duration-300">
                <div className="p-4 sm:p-6 md:p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center gap-3 text-[#1B263B] sticky top-0 z-10">
                    <div className="min-w-0">
                        <h3 className="text-lg sm:text-xl font-black text-primary-900 tracking-tighter uppercase">Editar Usuário</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest truncate">{user.email}</p>
                    </div>
                    <button onClick={onClose} aria-label="Fechar" className="h-10 w-10 shrink-0 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 text-slate-400 hover:text-red-500 transition-all">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1">Nome Completo</label>
                            <input
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 text-[#1B263B]"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1">Registro CRECI</label>
                            <input
                                value={creci}
                                onChange={(e) => setCreci(e.target.value)}
                                placeholder="123.456-F"
                                className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 text-[#1B263B]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1">Nível de Acesso</label>
                            <select
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                disabled={user.email === 'augustocalado@hotmail.com'}
                                className={clsx(
                                    "w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 text-[#1B263B]",
                                    user.email === 'augustocalado@hotmail.com' && "opacity-50 cursor-not-allowed"
                                )}
                            >
                                <option value="corretor">Corretor</option>
                                <option value="admin">Administrador</option>
                                <option value="cliente">Cliente</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1">Status da Conta</label>
                            <select
                                value={isApproved ? 'true' : 'false'}
                                onChange={(e) => setIsApproved(e.target.value === 'true')}
                                disabled={user.email === 'augustocalado@hotmail.com'}
                                className={clsx(
                                    "w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl font-bold text-base sm:text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 text-[#1B263B]",
                                    user.email === 'augustocalado@hotmail.com' && "opacity-50 cursor-not-allowed"
                                )}
                            >
                                <option value="true">Ativo / Aprovado</option>
                                <option value="false">Pendente / Bloqueado</option>
                            </select>
                        </div>
                    </div>

                    <div className="pt-4 sm:pt-6 border-t border-slate-100">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 sm:p-4 bg-red-50 rounded-2xl border border-red-100">
                            <div className="min-w-0">
                                <p className="text-[11px] font-black text-red-600 uppercase tracking-widest">Segurança</p>
                                <p className="text-[12px] font-bold text-red-900/60 mt-1">Resetar a senha do usuário.</p>
                            </div>
                            <button
                                onClick={handleResetPassword}
                                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-white text-red-600 border border-red-100 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-sm shrink-0"
                            >
                                Enviar Reset
                            </button>
                        </div>
                    </div>
                </div>

                <div className="p-4 sm:p-6 md:p-8 bg-slate-50 border-t border-slate-100 flex flex-col-reverse sm:flex-row gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400 hover:text-primary-900 transition-all"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="flex-[2] bg-primary-900 text-white px-4 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-emerald-600 shadow-xl shadow-primary-900/20 transition-all flex items-center justify-center gap-3 sm:gap-4 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Salvar Informações
                    </button>
                </div>
            </div>
        </div>
    );
}


function BlogSection({ posts, setPosts }: { posts: any[], setPosts: any }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<any>(null);

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir esta postagem?')) return;
        const { error } = await supabase.from('blog_posts').delete().eq('id', id);
        if (!error) setPosts(posts.filter(p => p.id !== id));
    };

    return (
        <div className="space-y-5 sm:space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 sm:gap-6 pb-4 sm:pb-6 border-b border-slate-100">
                <div className="min-w-0">
                    <h3 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tighter uppercase flex items-center gap-3 sm:gap-4 text-[#1B263B]">
                        <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl sm:rounded-2xl bg-indigo-50 flex items-center justify-center">
                            <Newspaper className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600" />
                        </div>
                        <span className="leading-tight">Blog e Conteúdo</span>
                    </h3>
                    <p className="text-[10px] sm:text-[12px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-[0.4em] mt-2 sm:mt-3 ml-12 sm:ml-16">Gerencie artigos, dicas e novidades do site</p>
                </div>
                <div className="flex flex-wrap gap-3 sm:gap-4 w-full sm:w-auto">
                    <button
                        onClick={() => {
                            setEditingPost(null);
                            setIsModalOpen(true);
                        }}
                        className="w-full sm:w-auto justify-center bg-[#1B263B] text-white px-5 sm:px-10 py-3.5 sm:py-5 rounded-2xl sm:rounded-3xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-[0.2em] shadow-2xl hover:bg-indigo-600 transition-all flex items-center gap-3 sm:gap-4 group"
                    >
                        <Plus className="h-4 w-4 sm:h-5 sm:w-5 group-hover:rotate-90 transition-transform" />
                        Nova Postagem
                    </button>
                </div>
            </header>


            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
                {posts.map((post) => (
                    <div key={post.id} className="bg-white rounded-2xl sm:rounded-3xl md:rounded-[45px] border border-slate-100 shadow-sm overflow-hidden group hover:border-indigo-200 transition-all duration-500">
                        <div className="h-44 sm:h-56 relative overflow-hidden">
                            <img src={post.image_url || 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt="" />
                            <div className="absolute top-4 left-4 sm:top-6 sm:left-6">
                                <span className="bg-white/90 backdrop-blur-md text-[#1B263B] px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl font-black text-[10px] uppercase tracking-wider sm:tracking-widest shadow-lg">
                                    {post.category || 'Geral'}
                                </span>
                            </div>
                        </div>
                        <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
                            <h4 className="text-base sm:text-lg md:text-xl font-black text-[#1B263B] tracking-tight line-clamp-2 uppercase leading-tight min-h-0 sm:min-h-[3rem] group-hover:text-indigo-600 transition-colors">
                                {post.title}
                            </h4>
                            <p className="text-xs sm:text-sm text-slate-400 font-bold line-clamp-2 min-h-0 sm:min-h-[2.5rem] italic">
                                {post.excerpt || post.content?.substring(0, 100) + '...'}
                            </p>
                            <div className="flex items-center justify-between pt-4 sm:pt-6 border-t border-slate-50">
                                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                                    {new Date(post.created_at).toLocaleDateString()}
                                </span>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => {
                                            setEditingPost(post);
                                            setIsModalOpen(true);
                                        }}
                                        className="h-10 w-10 rounded-xl bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all flex items-center justify-center border border-slate-100"
                                    >
                                        <Edit2 className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(post.id)}
                                        className="h-10 w-10 rounded-xl bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all flex items-center justify-center border border-slate-100"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}

                {posts.length === 0 && (
                    <div className="col-span-full py-16 sm:py-32 px-4 text-center bg-white rounded-3xl md:rounded-[60px] border border-dashed border-slate-200">
                        <Newspaper className="h-14 w-14 sm:h-20 sm:w-20 text-slate-100 mx-auto mb-4 sm:mb-6" />
                        <p className="text-slate-400 font-bold text-xs sm:text-sm uppercase tracking-wider sm:tracking-[0.3em]">Nenhuma postagem no blog ainda.</p>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <NewsPostModal
                    post={editingPost}
                    onClose={() => setIsModalOpen(false)}
                    onUpdate={(newPost) => {
                        if (editingPost) {
                            setPosts(posts.map(p => p.id === newPost.id ? newPost : p));
                        } else {
                            setPosts([newPost, ...posts]);
                        }
                        setIsModalOpen(false);
                    }}
                />
            )}
        </div>
    );
}

function MarketingSection({ properties }: { properties: any[] }) {
    const [selectedPropertyForAI, setSelectedPropertyForAI] = useState<any>(null);
    const [templateId, setTemplateId] = useState<'modern' | 'glass' | 'bold'>('modern');
    const [format, setFormat] = useState<'feed' | 'stories'>('feed');
    const [aiPitch, setAiPitch] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const templateRef = useRef<HTMLDivElement>(null);

    const downloadTemplate = async (platform: string) => {
        if (!templateRef.current) return;
        try {
            // Set dimensions for high quality
            const width = format === 'feed' ? 1080 : 1080;
            const height = format === 'feed' ? 1350 : 1920;

            const { toPng } = await import('html-to-image');
            const dataUrl = await toPng(templateRef.current, { 
                cacheBust: true,
                canvasWidth: width,
                canvasHeight: height,
                pixelRatio: 2
            });
            const link = document.createElement('a');
            link.download = `${platform}-${format}-${selectedPropertyForAI?.reference_id || 'imovel'}.png`;
            link.href = dataUrl;
            link.click();
        } catch (error) {
            console.error('Error downloading image:', error);
            alert('Erro ao baixar imagem. Tente novamente.');
        }
    };

    const generateAIPitch = () => {
        if (!selectedPropertyForAI) return;
        setIsGenerating(true);
        setTimeout(() => {
            const prop = selectedPropertyForAI;
            const pitch = `✨ OPORTUNIDADE EM ${prop.neighborhood?.toUpperCase()}! ✨\n\nEste incrível imóvel de ${prop.rooms} dormitórios com ${prop.area}m² é exatamente o que você procura. Com acabamento premium e localização privilegiada em ${prop.city}, ele oferece o equilíbrio perfeito entre conforto e sofisticação.\n\n💰 Investimento: ${prop.price?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}\n\nEntre em contato agora para uma visita exclusiva! 🚀 #KFEImoveis #ImoveisPraiaGrande`;
            setAiPitch(pitch);
            setIsGenerating(false);
        }, 1200);
    };

    return (
        <div className="space-y-5 sm:space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <header className="pb-4 sm:pb-6 border-b border-slate-100">
                <h3 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tighter uppercase flex items-center gap-3 sm:gap-4 text-[#1B263B]">
                    <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl sm:rounded-2xl bg-indigo-50 flex items-center justify-center">
                        <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600 fill-indigo-600" />
                    </div>
                    <span className="leading-tight">Marketing & IA de Vendas</span>
                </h3>
                <p className="text-[10px] sm:text-[12px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-[0.4em] mt-2 sm:mt-3 ml-12 sm:ml-16">Crie artes e conteúdos profissionais para WhatsApp e Instagram</p>
            </header>

            <div className="bg-[#1B263B] p-4 sm:p-6 md:p-10 rounded-3xl md:rounded-[50px] shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 blur-[100px] group-hover:bg-accent/30 transition-all" />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 md:gap-8 relative z-10">
                    {/* Control Side */}
                    <div className="lg:col-span-3 space-y-5 sm:space-y-8 bg-white/5 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-white/5 flex flex-col justify-between">
                        <div className="space-y-5 sm:space-y-8">
                            <div className="inline-flex items-center gap-3 bg-accent/20 border border-white/10 px-4 py-1.5 rounded-full">
                                <Zap className="h-4 w-4 text-accent fill-accent" />
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">IA KF IMOVEIS</span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tighter uppercase leading-none">Criar Postagem</h3>
                            
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-white/40 uppercase tracking-widest ml-1">Imóvel</label>
                                    <select 
                                        className="w-full bg-[#1B263B] border border-white/10 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-3xl text-white font-bold text-sm outline-none focus:ring-4 focus:ring-accent/20 transition-all appearance-none"
                                        onChange={(e) => {
                                            const prop = properties.find(p => p.id === e.target.value);
                                            setSelectedPropertyForAI(prop);
                                        }}
                                    >
                                        <option value="" className="bg-[#1B263B]">Selecionar...</option>
                                        {properties.map(p => (
                                            <option key={p.id} value={p.id}>{p.title}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-white/40 uppercase tracking-widest ml-1">Estilo</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[
                                            {id: 'modern', label: 'Mod'},
                                            {id: 'glass', label: 'Gla'},
                                            {id: 'bold', label: 'Bld'}
                                        ].map(t => (
                                            <button 
                                                key={t.id}
                                                onClick={() => setTemplateId(t.id as any)}
                                                className={clsx(
                                                    "p-3 rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all",
                                                    templateId === t.id ? "bg-accent text-white shadow-xl" : "bg-white/5 text-white/40 hover:bg-white/10"
                                                )}
                                            >
                                                {t.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-white/40 uppercase tracking-widest ml-1">Formato</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            {id: 'feed', label: 'Feed (4:5)'},
                                            {id: 'stories', label: 'Stories (9:16)'}
                                        ].map(f => (
                                            <button 
                                                key={f.id}
                                                onClick={() => setFormat(f.id as any)}
                                                className={clsx(
                                                    "p-3 rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all",
                                                    format === f.id ? "bg-emerald-500 text-white shadow-xl" : "bg-white/5 text-white/40 hover:bg-white/10"
                                                )}
                                            >
                                                {f.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button 
                            onClick={generateAIPitch}
                            disabled={!selectedPropertyForAI || isGenerating}
                            className="w-full py-3.5 sm:py-5 bg-white text-[#1B263B] rounded-2xl sm:rounded-3xl font-black text-[11px] sm:text-[12px] uppercase tracking-wider sm:tracking-widest hover:bg-accent hover:text-white transition-all shadow-2xl disabled:opacity-40"
                        >
                            {isGenerating ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : '🚀 Gerar Card e Texto'}
                        </button>
                    </div>

                    {/* Preview Side */}
                    <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 sm:p-6 md:p-8 bg-black/40 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-white/5 space-y-4 sm:space-y-6">
                        {selectedPropertyForAI ? (
                            <>
                                <div 
                                    ref={templateRef}
                                    style={{ 
                                        aspectRatio: format === 'feed' ? '4/5' : '9/16',
                                        width: '100%',
                                        maxWidth: format === 'feed' ? '320px' : '280px'
                                    }}
                                    className={clsx(
                                        "relative rounded-[40px] overflow-hidden shadow-2xl transition-all duration-700 group/card bg-white mx-auto",
                                        templateId === 'glass' && "bg-white/10 backdrop-blur-xl border border-white/20",
                                        templateId === 'bold' && "bg-accent"
                                    )}
                                >
                                    <img src={selectedPropertyForAI.cover_image || selectedPropertyForAI.images?.[0] || ''} className="absolute inset-0 w-full h-full object-cover" crossOrigin="anonymous" />
                                    
                                    {templateId === 'modern' && (
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent flex flex-col justify-end p-8">
                                            <div className="space-y-4">
                                                <span className="bg-accent px-4 py-2 rounded-xl text-white font-black text-[9px] uppercase tracking-[0.2em]">{selectedPropertyForAI.neighborhood}</span>
                                                <h4 className={clsx(
                                                    "font-black text-white leading-tight uppercase tracking-tighter line-clamp-2",
                                                    format === 'stories' ? "text-3xl" : "text-2xl"
                                                )}>{selectedPropertyForAI.title}</h4>
                                                <div className="flex items-center gap-4">
                                                    <p className={clsx("font-black text-white", format === 'stories' ? "text-3xl" : "text-2xl")}>{selectedPropertyForAI.price?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
                                                    <div className="h-8 w-px bg-white/20" />
                                                    <div className="flex flex-col">
                                                        <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Área Útil</span>
                                                        <span className="text-sm font-bold text-white">{selectedPropertyForAI.area}m²</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {templateId === 'glass' && (
                                        <div className={clsx(
                                            "absolute inset-x-4 bottom-4 p-8 rounded-[30px] bg-white/10 backdrop-blur-2xl border border-white/20 text-white shadow-2xl",
                                            format === 'stories' && "bottom-12"
                                        )}>
                                            <div className="absolute top-[-15px] left-1/2 -translate-x-1/2 bg-accent px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest shadow-xl">Luxo Exclusive</div>
                                            <h4 className="text-xl font-black mb-3 uppercase leading-none">{selectedPropertyForAI.title}</h4>
                                            <div className="grid grid-cols-2 gap-4 items-end">
                                                <div>
                                                    <span className="text-[8px] font-black text-white/40 uppercase tracking-widest block mb-0.5">Valor</span>
                                                    <p className="text-xl font-black">{selectedPropertyForAI.price?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-[8px] font-black text-white/40 uppercase tracking-widest block mb-0.5">Ref. {selectedPropertyForAI.reference_id}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {templateId === 'bold' && (
                                        <>
                                            <div className="absolute top-0 right-0 h-32 w-32 bg-accent rotate-45 shadow-2xl translate-x-12 -translate-y-12" />
                                            <div className={clsx(
                                                "absolute inset-x-0 bottom-0 p-8 bg-accent text-white",
                                                format === 'stories' && "pb-20"
                                            )}>
                                                <p className="text-5xl font-black tracking-tighter leading-none mb-3">{selectedPropertyForAI.price?.toLocaleString('pt-BR', { maximumFractionDigits: 0, currency: 'BRL' }).split(',')[0]}K</p>
                                                <h4 className="text-md font-black uppercase tracking-widest leading-none mb-4 border-b border-white/20 pb-4">{selectedPropertyForAI.neighborhood}</h4>
                                                <div className="flex gap-4">
                                                    <div className="flex gap-1.5 items-center"><Bed className="h-4 w-4" /><span className="font-bold text-sm">{selectedPropertyForAI.rooms}</span></div>
                                                    <div className="flex gap-1.5 items-center"><Bath className="h-4 w-4" /><span className="font-bold text-sm">{selectedPropertyForAI.bathrooms}</span></div>
                                                    <div className="flex gap-1.5 items-center"><Maximize2 className="h-4 w-4" /><span className="font-bold text-sm">{selectedPropertyForAI.area}m²</span></div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                                <div className="w-full grid grid-cols-2 gap-3">
                                    <button 
                                        onClick={() => downloadTemplate('instagram')}
                                        className="py-4 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl flex items-center justify-center gap-2"
                                    >
                                        <Instagram className="h-4 w-4" /> Instagram
                                    </button>
                                    <button 
                                        onClick={() => downloadTemplate('facebook')}
                                        className="py-4 bg-[#1877F2] text-white rounded-3xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl flex items-center justify-center gap-2"
                                    >
                                        <Facebook className="h-4 w-4" /> Facebook
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="text-center space-y-4">
                                <div className="h-20 w-20 bg-white/5 rounded-[30px] flex items-center justify-center mx-auto border border-white/10">
                                    <ImageIcon className="h-8 w-8 text-white/5" />
                                </div>
                                <p className="text-white/10 font-bold text-[9px] uppercase tracking-widest">Aguardando Seleção</p>
                            </div>
                        )}
                    </div>

                    {/* Content Side */}
                    <div className="lg:col-span-5 bg-white/5 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-white/5 flex flex-col">
                        <h4 className="text-base sm:text-lg md:text-xl font-black text-white tracking-wider sm:tracking-widest uppercase mb-5 sm:mb-8 flex items-center gap-3">
                            <FileText className="h-5 w-5 text-accent" />
                            Legenda de Vendas
                        </h4>
                        {aiPitch ? (
                            <div className="flex-1 flex flex-col justify-between space-y-8 animate-in fade-in slide-in-from-right-10 duration-700">
                                <div className="bg-[#1B263B] p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl md:rounded-[35px] border border-white/5 relative group/text">
                                    <p className="text-sm text-white/80 font-medium whitespace-pre-line leading-relaxed italic pr-4 select-all">
                                        "{aiPitch}"
                                    </p>
                                    <div className="absolute top-4 right-4 h-8 w-8 rounded-full bg-accent/10 flex items-center justify-center">
                                        <Zap className="h-3 w-3 text-accent fill-accent animate-pulse" />
                                    </div>
                                </div>
                                
                                <div className="space-y-4">
                                    <button 
                                        onClick={() => {
                                            navigator.clipboard.writeText(aiPitch);
                                            alert('Texto copiado!');
                                        }}
                                        className="w-full py-4 sm:py-5 bg-accent/10 text-accent border border-accent/20 rounded-2xl sm:rounded-3xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-accent hover:text-white transition-all flex items-center justify-center gap-3"
                                    >
                                        <Download className="h-4 w-4 rotate-180" /> Copiar para o WhatsApp
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex items-center justify-center">
                                <div className="text-center space-y-4">
                                    <MessageSquare className="h-12 w-12 text-white/5 mx-auto" />
                                    <p className="text-white/10 font-bold text-[10px] uppercase tracking-widest max-w-[200px] leading-relaxed">Clique em "Gerar" para criar a legenda.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function IntegracaoSection({ properties }: { properties: any[] }) {
    const [baseUrl, setBaseUrl] = useState('');

    useEffect(() => {
        setBaseUrl(`${window.location.protocol}//${window.location.host}`);
    }, []);

    const feedUrl = `${baseUrl}/api/feed/zap`;
    
    return (
        <div className="space-y-5 sm:space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <header className="pb-4 sm:pb-6 border-b border-slate-100">
                <h3 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tighter uppercase flex items-center gap-3 sm:gap-4 text-[#1B263B]">
                    <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl sm:rounded-2xl bg-[#10b981]/10 flex items-center justify-center">
                        <Globe className="h-5 w-5 sm:h-6 sm:w-6 text-[#10b981]" />
                    </div>
                    <span className="leading-tight">Integrações com Portais</span>
                </h3>
                <p className="text-[10px] sm:text-[12px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-[0.4em] mt-2 sm:mt-3 ml-12 sm:ml-16">Sincronize seus imóveis com o Zap Imóveis e VivaReal</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8 max-w-5xl mx-auto">
                <div className="bg-white rounded-3xl md:rounded-[60px] p-4 sm:p-8 md:p-12 border border-slate-100 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#10b981]/5 blur-[60px] group-hover:bg-[#10b981]/10 transition-all duration-700" />
                    
                    <div className="flex items-center gap-3 sm:gap-6 mb-5 sm:mb-10">
                        <div className="h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 shrink-0 rounded-2xl md:rounded-3xl bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:scale-110 transition-transform shadow-sm">
                            <Zap className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10 text-[#10b981]" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-lg sm:text-xl md:text-2xl font-black text-[#1B263B] leading-none mb-2 uppercase">Zap & VivaReal</h3>
                            <span className="px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest border border-emerald-100 italic inline-block">VrSync / ZAP Active</span>
                        </div>
                    </div>

                    <p className="text-slate-500 font-medium text-xs sm:text-sm leading-relaxed mb-5 sm:mb-10">
                        O portal solicita uma URL de Feed XML para coletar seus anúncios. Utilize o link abaixo no portal do "Grupo OLX" para sincronização automática a cada 12 horas.
                    </p>

                    <div className="space-y-3 sm:space-y-4">
                        <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1">URL do Feed XML (VrSync)</label>
                        <div className="flex flex-col sm:flex-row gap-2">
                            <input 
                                readOnly
                                value={feedUrl}
                                className="flex-1 min-w-0 bg-slate-50 border border-slate-100 px-4 sm:px-6 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl font-bold text-[10px] sm:text-xs text-slate-400 outline-none"
                            />
                            <button 
                                onClick={() => {
                                    navigator.clipboard.writeText(feedUrl);
                                    alert('Link copiado! Cole no portal Zap Imóveis.');
                                }}
                                className="w-full sm:w-auto px-5 sm:px-6 py-3.5 sm:py-4 bg-[#1B263B] text-white rounded-xl sm:rounded-2xl font-black text-[10px] uppercase tracking-wider sm:tracking-widest hover:bg-[#10b981] transition-all whitespace-nowrap"
                            >
                                Copiar Link
                            </button>
                        </div>
                    </div>

                    <div className="mt-6 sm:mt-10 pt-5 sm:pt-8 border-t border-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-[#10b981] shrink-0" />
                            <span className="text-[10px] sm:text-[11px] font-black uppercase text-slate-400">Total: {properties.length} imóveis disponíveis</span>
                        </div>
                        <Link href="/api/feed/zap" target="_blank" className="text-[10px] font-black uppercase text-[#1B263B] hover:text-[#10b981] underline decoration-wavy underline-offset-4 sm:underline-offset-8">
                            Ver Arquivo XML
                        </Link>
                    </div>
                </div>

                <div className="bg-[#1B263B] rounded-3xl md:rounded-[60px] p-5 sm:p-8 md:p-12 shadow-2xl relative overflow-hidden flex flex-col justify-between border border-white/5">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-[#10b981]/10 blur-[100px]" />
                    
                    <div className="relative z-10">
                        <Star className="h-8 w-8 sm:h-12 sm:w-12 text-[#10b981] mb-5 sm:mb-8 animate-pulse" />
                        <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white leading-tight uppercase mb-4 sm:mb-6">Cadastre uma vez,<br/><span className="text-[#10b981]">venda em dobro.</span></h3>
                        <p className="text-white/40 font-medium text-xs sm:text-sm leading-relaxed mb-5 sm:mb-8">
                            A integração via XML é a maneira mais profissional de manter seu estoque atualizado nos maiores portais do Brasil sem trabalho manual repetitivo.
                        </p>

                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-center gap-3 text-white/60">
                                <div className="h-6 w-6 shrink-0 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-black">1</div>
                                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">Acesse o CRM do Zap Imóveis</span>
                            </div>
                            <div className="flex items-center gap-3 text-white/60">
                                <div className="h-6 w-6 shrink-0 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-black">2</div>
                                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">Vá em Configurações &gt; Carga de Dados</span>
                            </div>
                            <div className="flex items-center gap-3 text-[#10b981]">
                                <div className="h-6 w-6 shrink-0 rounded-full bg-[#10b981]/20 flex items-center justify-center text-[10px] font-black">3</div>
                                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">Cole o link copiado aqui ao lado</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-6 sm:pt-8 text-[8px] sm:text-[9px] font-black text-white/20 uppercase tracking-[0.3em] sm:tracking-[0.5em]">KF Network Integration Service</div>
                </div>
            </div>
        </div>
    );
}

function NewsPostModal({ post, onClose, onUpdate }: { post: any, onClose: () => void, onUpdate: (post: any) => void }) {
    const [title, setTitle] = useState(post?.title || '');
    const [excerpt, setExcerpt] = useState(post?.excerpt || '');
    const [content, setContent] = useState(post?.content || '');
    const [imageUrl, setImageUrl] = useState(post?.image_url || '');
    const [importUrl, setImportUrl] = useState('');
    const [isExtracting, setIsExtracting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const handleExtract = async () => {
        if (!importUrl) return;
        setIsExtracting(true);
        try {
            const res = await fetch('/api/blog/extract', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: importUrl })
            });
            const data = await res.json();
            if (data.title) setTitle(data.title);
            if (data.image) setImageUrl(data.image);
            if (data.excerpt) setExcerpt(data.excerpt);
            if (data.source) setContent(`Fonte: ${data.source}\n\n${content}`);
        } catch (error) {
            console.error('Erro ao extrair:', error);
            alert('Não foi possível extrair dados deste link.');
        } finally {
            setIsExtracting(false);
        }
    };

    const handleSave = async () => {
        if (!title || !content) {
            alert('Título e conteúdo são obrigatórios.');
            return;
        }

        setIsSaving(true);
        const postData = {
            title,
            excerpt,
            content,
            image_url: imageUrl,
            slug: title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '')
        };

        if (post) {
            const { data, error } = await supabase.from('blog_posts').update(postData).eq('id', post.id).select().single();
            if (!error && data) onUpdate(data);
            else alert('Erro ao atualizar: ' + error?.message);
        } else {
            const { data, error } = await supabase.from('blog_posts').insert([postData]).select().single();
            if (!error && data) onUpdate(data);
            else alert('Erro ao Criar: ' + error?.message);
        }
        setIsSaving(false);
    };

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-2.5 sm:p-4">
            <div className="absolute inset-0 bg-[#1B263B]/80 backdrop-blur-md" onClick={onClose} />
            <div className="relative bg-white w-full max-w-4xl rounded-3xl md:rounded-[50px] shadow-2xl overflow-hidden animate-in zoom-in duration-300 max-h-[94dvh] overflow-y-auto">
                <div className="p-4 sm:p-6 md:p-10 border-b border-slate-100 flex justify-between items-center gap-3 sticky top-0 bg-white z-10">
                    <div className="min-w-0">
                        <h3 className="text-lg sm:text-2xl md:text-3xl font-black text-[#1B263B] tracking-tighter uppercase">{post ? 'Editar Postagem' : 'Nova Postagem'}</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest mt-1">Crie conteúdo relevante para seu público</p>
                    </div>
                    <button onClick={onClose} aria-label="Fechar" className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 bg-slate-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-slate-400 hover:text-red-500 transition-all">
                        <X className="h-5 w-5 sm:h-6 sm:w-6" />
                    </button>
                </div>

                <div className="px-4 sm:px-6 md:px-10 py-4 sm:py-6 bg-indigo-50/50 border-b border-indigo-100 flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-end">
                    <div className="flex-1 min-w-0 space-y-2">
                        <label className="text-[10px] font-black text-indigo-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Importar conteúdo de link externo (Real Time)</label>
                        <div className="relative">
                            <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-300" />
                            <input
                                value={importUrl}
                                onChange={(e) => setImportUrl(e.target.value)}
                                placeholder="Cole o link da notícia aqui (ex: G1, Portais...)"
                                className="w-full bg-white border border-indigo-100 p-3.5 sm:p-4 pl-11 sm:pl-12 rounded-xl sm:rounded-2xl font-bold text-base sm:text-xs outline-none focus:ring-4 focus:ring-indigo-500/10"
                            />
                        </div>
                    </div>
                    <button
                        onClick={handleExtract}
                        disabled={isExtracting || !importUrl}
                        className="w-full sm:w-auto justify-center bg-indigo-600 text-white px-5 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-[10px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-[#1B263B] transition-all disabled:opacity-40 flex items-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        {isExtracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                        {isExtracting ? 'Extraindo...' : 'Extrair Dados'}
                    </button>
                </div>

                <div className="p-4 sm:p-6 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8 md:gap-10">
                    <div className="space-y-4 sm:space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Título do Artigo</label>
                            <input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10"
                                placeholder="Ex: Por que investir em Praia Grande agora?"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Resumo (opcional)</label>
                            <textarea
                                value={excerpt}
                                onChange={(e) => setExcerpt(e.target.value)}
                                rows={3}
                                className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 resize-none"
                                placeholder="Uma breve descrição que aparece na listagem..."
                            />
                        </div>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">URL da Imagem</label>
                                <input
                                    value={imageUrl}
                                    onChange={(e) => setImageUrl(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl md:rounded-3xl font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10"
                                    placeholder="https://..."
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 sm:space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Conteúdo do Artigo (Markdown/HTML)</label>
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                rows={10}
                                className="w-full h-[240px] sm:h-[350px] bg-slate-50 border border-slate-100 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl md:rounded-[40px] font-medium text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 resize-none leading-relaxed"
                                placeholder="Escreva seu artigo aqui..."
                            />
                        </div>
                    </div>
                </div>

                <div className="p-4 sm:p-6 md:p-10 bg-slate-50 border-t border-slate-100 flex flex-col-reverse sm:flex-row gap-3 sm:gap-4">
                    <button onClick={onClose} className="flex-1 px-5 sm:px-8 py-3.5 sm:py-5 rounded-xl sm:rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400 hover:text-[#1B263B] transition-all">Cancelar</button>
                    <button
                        disabled={isSaving}
                        onClick={handleSave}
                        className="flex-[2] bg-[#1B263B] text-white px-5 sm:px-8 py-3.5 sm:py-5 rounded-xl sm:rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-indigo-600 shadow-xl shadow-[#1B263B]/20 transition-all flex items-center justify-center gap-3 sm:gap-4 disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
                        {isSaving ? 'Processando...' : 'Publicar Artigo'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function AdminDashboard() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-slate-50 dark:bg-[#0b1120] flex items-center justify-center">
                <Loader2 className="h-12 w-12 text-[#10b981] animate-spin" />
            </div>
        }>
            <AdminDashboardContent />
        </Suspense>
    );
}
function SpecsConfigSection() {
    const [specs, setSpecs] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSpec, setEditingSpec] = useState<any>(null);

    const [formData, setFormData] = useState({
        label: '',
        field: 'rooms',
        icon: 'Bed',
        color: 'text-blue-500',
        suffix: ''
    });

    const AVAILABLE_FIELDS = [
        { value: 'rooms', label: 'Dormitórios' },
        { value: 'suites', label: 'Suítes' },
        { value: 'bathrooms', label: 'Banheiros/WC' },
        { value: 'parking_spaces', label: 'Vagas de Garagem' },
        { value: 'area', label: 'Área Útil' },
        { value: 'area_total', label: 'Área Total' }
    ];

    const AVAILABLE_ICONS = [
        { value: 'Bed', label: 'Cama' },
        { value: 'BedDouble', label: 'Cama Casal (Suíte)' },
        { value: 'Bath', label: 'Banheira/WC' },
        { value: 'Car', label: 'Carro' },
        { value: 'Maximize2', label: 'Área/Expansão' },
        { value: 'Star', label: 'Estrela' },
        { value: 'Navigation', label: 'Navegação' },
        { value: 'Building2', label: 'Prédio' },
        { value: 'Home', label: 'Casa' },
        { value: 'Zap', label: 'Raio' },
        { value: 'Check', label: 'Check' },
        { value: 'Sofa', label: 'Sala/Sofá' },
        { value: 'Fence', label: 'Quintal/Cerca' },
        { value: 'Waves', label: 'Piscina/Água' },
        { value: 'Flame', label: 'Churrasqueira/Fogo' },
        { value: 'Dumbbell', label: 'Academia' },
        { value: 'Trees', label: 'Jardim/Horta' },
        { value: 'TreePine', label: 'Natureza/Lazer' },
        { value: 'Wifi', label: 'Internet/WiFi' },
        { value: 'Bike', label: 'Bicicleta' },
        { value: 'Volleyball', label: 'Esportes/Bola' },
        { value: 'Goal', label: 'Quadra/Futebol' },
        { value: 'Trophy', label: 'Troféu' },
        { value: 'Gamepad2', label: 'Salão de Jogos' },
        { value: 'Dog', label: 'Pet Place/Animais' },
        { value: 'PartyPopper', label: 'Salão das Festas' },
        { value: 'Coffee', label: 'Café/Bem-estar' },
        { value: 'Info', label: 'Info' }
    ];

    const AVAILABLE_COLORS = [
        { value: 'text-blue-500', label: 'Azul' },
        { value: 'text-emerald-500', label: 'Verde' },
        { value: 'text-amber-500', label: 'Amarelo' },
        { value: 'text-indigo-500', label: 'Índigo' },
        { value: 'text-red-500', label: 'Vermelho' },
        { value: 'text-slate-500', label: 'Cinza' }
    ];

    const fetchSpecs = async () => {
        setIsLoading(true);
        const { data } = await supabase.from('site_settings').select('value').eq('key', 'property_specs').single();
        if (data && data.value) {
            setSpecs(data.value);
        } else {
            // Default initial state if empty
            const defaultSpecs = [
                { id: 'area', label: 'Área', field: 'area', icon: 'Maximize2', color: 'text-emerald-500', suffix: 'm²' },
                { id: 'rooms', label: 'Dorm', field: 'rooms', icon: 'Bed', color: 'text-blue-500' },
                { id: 'suites', label: 'Suítes', field: 'suites', icon: 'BedDouble', color: 'text-indigo-500' },
                { id: 'parking', label: 'Vagas', field: 'parking_spaces', icon: 'Car', color: 'text-amber-500' },
                { id: 'bathrooms', label: 'WC', field: 'bathrooms', icon: 'Bath', color: 'text-indigo-500' }
            ];
            setSpecs(defaultSpecs);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchSpecs();
    }, []);

    const handleSaveSpecs = async (newSpecs: any[]) => {
        setIsSaving(true);
        const { error } = await supabase.from('site_settings').upsert({ key: 'property_specs', value: newSpecs });
        invalidateClientCache('settings');
        if (!error) {
            setSpecs(newSpecs);
            fireToast('Atributos atualizados com sucesso!');
        } else {
            fireToast('Erro ao salvar atributos: ' + error.message, 'error');
        }
        setIsSaving(false);
    };

    const handleAddOrEdit = (e: React.FormEvent) => {
        e.preventDefault();
        let newSpecs;
        if (editingSpec) {
            newSpecs = specs.map(s => s.id === editingSpec.id ? { ...formData, id: editingSpec.id } : s);
        } else {
            const newId = Math.random().toString(36).substr(2, 9);
            newSpecs = [...specs, { ...formData, id: newId }];
        }
        handleSaveSpecs(newSpecs);
        setIsModalOpen(false);
        setEditingSpec(null);
    };

    const handleDelete = (id: string) => {
        if (!confirm('Deseja remover este atributo da exibição?')) return;
        const newSpecs = specs.filter(s => s.id !== id);
        handleSaveSpecs(newSpecs);
    };

    if (isLoading) {
        return (
            <div className="py-20 flex flex-col items-center justify-center gap-8">
                <Loader2 className="h-12 w-12 text-[#1B263B] animate-spin" />
                <p className="text-[12px] font-black uppercase tracking-[0.4em] text-slate-300">Carregando Configurações</p>
            </div>
        );
    }

    return (
        <div className="space-y-5 sm:space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white p-4 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl md:rounded-[40px] border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 blur-[100px] -z-10" />
                <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl md:text-3xl font-black text-[#1B263B] tracking-tighter uppercase mb-2">Atributos dos Imóveis</h3>
                    <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest text-left">Configure os ícones e informações que aparecem nos cards e detalhes</p>
                </div>
                <button
                    onClick={() => {
                        setEditingSpec(null);
                        setFormData({ label: '', field: 'rooms', icon: 'Bed', color: 'text-blue-500', suffix: '' });
                        setIsModalOpen(true);
                    }}
                    className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-3 bg-[#1B263B] text-white px-5 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-[#10b981] transition-all shadow-xl shadow-[#10b981]/10 group"
                >
                    <Plus className="h-4 w-4" />
                    Adicionar Atributo
                </button>
            </header>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-8">
                {specs.map((spec) => {
                    const IconComp = ICON_MAP[spec.icon] || Info;
                    return (
                        <div key={spec.id} className="bg-white p-4 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl md:rounded-[50px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all duration-500 flex flex-col items-center text-center gap-3 sm:gap-6 group relative translate-y-0 sm:hover:-translate-y-2">
                             <div className="absolute top-2 right-2 sm:top-4 sm:right-4 flex gap-1.5 sm:gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all">
                                <button 
                                    onClick={() => {
                                        setEditingSpec(spec);
                                        setFormData({ label: spec.label, field: spec.field, icon: spec.icon, color: spec.color, suffix: spec.suffix || '' });
                                        setIsModalOpen(true);
                                    }}
                                    className="h-9 w-9 sm:h-8 sm:w-8 rounded-xl bg-slate-50 text-slate-400 hover:bg-indigo-600 hover:text-white flex items-center justify-center transition-all"
                                >
                                    <Edit2 className="h-4 w-4" />
                                </button>
                                <button 
                                    onClick={() => handleDelete(spec.id)}
                                    className="h-9 w-9 sm:h-8 sm:w-8 rounded-xl bg-slate-50 text-slate-400 hover:bg-red-500 hover:text-white flex items-center justify-center transition-all"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                            
                            <div className={clsx("h-12 w-12 sm:h-16 sm:w-16 rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-inner mt-4 sm:mt-0 sm:mb-2", spec.color.replace('text-', 'bg-') + '/10')}>
                                <IconComp className={clsx("h-6 w-6 sm:h-8 sm:w-8", spec.color)} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[9px] sm:text-[10px] font-black text-slate-300 tracking-wider sm:tracking-[0.3em] mb-1 uppercase truncate">{spec.label}</p>
                                <p className="text-[11px] sm:text-sm font-black text-[#1B263B] uppercase tracking-tighter break-words">Campo: <span className="text-slate-400">{spec.field}</span></p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6 md:p-12">
                    <div className="absolute inset-0 bg-[#1B263B]/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
                    <div className="bg-white w-full max-w-lg max-h-[92dvh] rounded-3xl md:rounded-[50px] shadow-2xl relative z-10 overflow-y-auto animate-in fade-in zoom-in-95 duration-300">
                        <div className="p-4 sm:p-8 md:p-10 border-b border-slate-50 flex justify-between items-center gap-3">
                            <div className="min-w-0">
                                <h2 className="text-lg sm:text-2xl font-black tracking-tighter uppercase">
                                    {editingSpec ? 'Editar Atributo' : 'Novo Atributo'}
                                </h2>
                                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-wider sm:tracking-[0.3em] mt-1 text-left">
                                    Configure como a informação será exibida
                                </p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} aria-label="Fechar" className="h-10 w-10 shrink-0 rounded-xl bg-slate-50 text-slate-300 flex items-center justify-center hover:text-red-500">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={handleAddOrEdit} className="p-4 sm:p-8 md:p-10 space-y-5 sm:space-y-6">
                            <div className="space-y-2 sm:space-y-4 text-left">
                                <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block">Rótulo Exibido (Label)</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="Ex: Dormitórios, Área, Suítes"
                                    className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-[24px] font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                    value={formData.label}
                                    onChange={e => setFormData({ ...formData, label: e.target.value })}
                                />
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                                <div className="space-y-2 sm:space-y-4 text-left">
                                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Campo de Dados MySQL</label>
                                    <input
                                        list="available-fields"
                                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-[24px] font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        value={formData.field}
                                        onChange={e => setFormData({ ...formData, field: e.target.value })}
                                        placeholder="Digite ou selecione o campo..."
                                    />
                                    <datalist id="available-fields">
                                        {AVAILABLE_FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                                    </datalist>
                                    <p className="text-[9px] font-bold text-slate-400 px-1 sm:px-2 leading-relaxed">
                                        * Esse deve ser o nome exato da coluna no seu Banco de Dados (ex: `iptu`, `condominio`, `area`). Caso informe um campo que não existe na tabela, ao cadastrar um novo imóvel você não poderá salvar esse valor. 
                                    </p>
                                </div>
                                <div className="space-y-2 sm:space-y-4 text-left">

                                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Ícone</label>
                                    <select
                                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-[24px] font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        value={formData.icon}
                                        onChange={e => setFormData({ ...formData, icon: e.target.value })}
                                    >
                                        {AVAILABLE_ICONS.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                                <div className="space-y-2 sm:space-y-4 text-left">
                                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Cor do Ícone</label>
                                    <select
                                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-[24px] font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        value={formData.color}
                                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                                    >
                                        {AVAILABLE_COLORS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2 sm:space-y-4 text-left">
                                    <label className="text-[10px] sm:text-[12px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2 block text-left">Sufixo (ex: m²)</label>
                                    <input
                                        type="text"
                                        placeholder="Opcional"
                                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl md:rounded-[24px] font-bold text-base sm:text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        value={formData.suffix}
                                        onChange={e => setFormData({ ...formData, suffix: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 sm:gap-4 pt-2 sm:pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 bg-slate-50 text-slate-400 p-4 sm:p-5 rounded-xl sm:rounded-[24px] font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-[0.2em] hover:bg-slate-100 transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="flex-[2] bg-[#1B263B] text-white p-4 sm:p-5 px-4 sm:px-10 rounded-xl sm:rounded-[24px] font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-[0.2em] hover:bg-indigo-600 transition-all shadow-xl shadow-[#1B263B]/10 disabled:opacity-50"
                                >
                                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : (editingSpec ? 'Salvar Alterações' : 'Adicionar Atributo')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
