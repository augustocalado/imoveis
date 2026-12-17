'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { 
    Plus, Search, Building2, Calendar, X, Download, Bed, Bath, Maximize2, Loader2, CheckCircle2, MapPin
} from 'lucide-react';
import clsx from 'clsx';

export default function VisitsManagement({ properties, leads, chatLeads, visits, onRefresh, currentUserProfile }: { 
    properties: any[], 
    leads: any[], 
    chatLeads: any[], 
    visits: any[], 
    onRefresh: () => void, 
    currentUserProfile: any 
}) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedVisitForPrint, setSelectedVisitForPrint] = useState<any>(null);
    const [selectedChatLead, setSelectedChatLead] = useState<any>(null);
    
    // Modal Form State
    const [clientName, setClientName] = useState('');
    const [clientPhone, setClientPhone] = useState('');
    const [visitDate, setVisitDate] = useState('');
    const [visitTime, setVisitTime] = useState('');
    const [selectedPropIds, setSelectedPropIds] = useState<string[]>([]);
    const [searchClient, setSearchClient] = useState('');
    const [searchProp, setSearchProp] = useState('');
    const [showClientResults, setShowClientResults] = useState(true);
    const [selectedPropsData, setSelectedPropsData] = useState<Record<string, any>>({});
    const [searchPropResults, setSearchPropResults] = useState<any[]>([]);
    const [isSearchingProp, setIsSearchingProp] = useState(false);
    const propSearchTimer = useRef<NodeJS.Timeout | null>(null);

    const allPropertiesMap: Record<string, any> = { ...selectedPropsData };
    properties.forEach(p => { allPropertiesMap[p.id] = p; });
    searchPropResults.forEach(p => { allPropertiesMap[p.id] = p; });

    const allContacts = [
        ...leads.map(l => ({ 
            name: l.name || l.full_name || 'Lead s/ Nome', 
            phone: l.customer_whatsapp || l.whatsapp || l.phone || l.email || '', 
            source: 'Lead' 
        })),
        ...chatLeads.map(l => ({ 
            name: l.name || 'Chat IA s/ Nome', 
            phone: l.phone || l.whatsapp || l.customer_whatsapp || '', 
            source: 'Chat IA' 
        }))
    ];

    const filteredContacts = searchClient.length > 1 
        ? allContacts.filter(c => c.name?.toLowerCase().includes(searchClient.toLowerCase()))
        : [];

    useEffect(() => {
        if (propSearchTimer.current) clearTimeout(propSearchTimer.current);

        if (searchProp.length < 1) {
            setSearchPropResults([]);
            return;
        }

        propSearchTimer.current = setTimeout(async () => {
            setIsSearchingProp(true);
            try {
                const s = searchProp.trim();
                const { data } = await supabase
                    .from('properties')
                    .select('*')
                    .or(`title.ilike.%${s}%,reference_id.ilike.%${s}%`)
                    .limit(20);
                setSearchPropResults(data || []);
            } catch (err) {
                console.error('Erro ao buscar imóveis:', err);
                setSearchPropResults([]);
            } finally {
                setIsSearchingProp(false);
            }
        }, 300);

        return () => {
            if (propSearchTimer.current) clearTimeout(propSearchTimer.current);
        };
    }, [searchProp]);

    const handleCreateVisit = async () => {
        if (!clientName || !visitDate || !visitTime || selectedPropIds.length === 0) {
            alert('Preencha todos os campos e selecione ao menos um imóvel.');
            return;
        }

        setIsSaving(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { error } = await supabase
                .from('visits')
                .insert({
                    corretor_id: user.id,
                    client_name: clientName,
                    client_phone: clientPhone,
                    visit_date: visitDate,
                    visit_time: visitTime,
                    property_ids: selectedPropIds,
                    status: 'agendado'
                });

            if (error) throw error;
            setIsModalOpen(false);
            onRefresh();
        } catch (err: any) {
            alert('Erro ao criar agendamento: ' + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteVisit = async (id: string) => {
        if (!confirm('Deseja excluir este agendamento?')) return;
        const { error } = await supabase.from('visits').delete().eq('id', id);
        if (error) alert('Erro ao excluir');
        else onRefresh();
    };

    return (
        <div className="space-y-5 sm:space-y-8 md:space-y-12 animate-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 px-1 sm:px-4">
                <div className="min-w-0">
                    <h2 className="text-xl sm:text-3xl md:text-4xl font-black text-[#1B263B] tracking-tighter uppercase">Agenda de Visitas</h2>
                    <p className="text-slate-400 font-bold text-[10px] sm:text-[12px] uppercase tracking-wider sm:tracking-[0.4em] mt-1">Organize atendimentos e gere roteiros profissionais</p>
                </div>
                <button 
                    onClick={() => {
                        setClientName('');
                        setClientPhone('');
                        setVisitDate('');
                        setVisitTime('');
                        setSelectedPropIds([]);
                        setSelectedPropsData({});
                        setSearchClient('');
                        setSearchProp('');
                        setIsModalOpen(true);
                    }}
                    className="w-full sm:w-auto justify-center bg-[#1B263B] text-white px-5 sm:px-10 py-3.5 sm:py-5 rounded-xl sm:rounded-3xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest shadow-2xl hover:bg-[#10b981] transition-all flex items-center gap-3 shrink-0"
                >
                    <Plus className="h-5 w-5" /> Novo Agendamento
                </button>
            </div>

            <div className="bg-white rounded-2xl sm:rounded-3xl md:rounded-[60px] border border-slate-100 shadow-2xl overflow-hidden mx-0 sm:mx-4">
                {/* Mobile cards */}
                <div className="md:hidden divide-y divide-slate-100">
                    {visits.length === 0 ? (
                        <div className="p-10 text-center text-slate-400 font-bold uppercase tracking-wider text-xs">Nenhum agendamento encontrado.</div>
                    ) : visits.map((v) => {
                        const zapMatch = chatLeads.find(c => c.phone === v.client_phone);
                        return (
                            <div key={v.id} className="p-4 space-y-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-black text-[#1B263B] uppercase tracking-tight break-words">{v.client_name}</p>
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{v.client_phone || 'Sem telefone'}</p>
                                    </div>
                                    <span className="inline-block shrink-0 px-2.5 py-1 bg-indigo-50 text-indigo-500 text-[9px] font-black rounded-lg uppercase tracking-wider">{v.property_ids?.length || 0} Imóveis</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] font-black text-slate-500 uppercase tracking-wider">
                                    <span className="bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1">{new Date(v.visit_date).toLocaleDateString('pt-BR')}</span>
                                    <span className="bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1">{v.visit_time.slice(0, 5)}h</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <button 
                                        onClick={() => setSelectedVisitForPrint(v)}
                                        className="bg-emerald-500 text-white px-3 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-[#1B263B] transition-all shadow-lg"
                                    >
                                        Imprimir Roteiro
                                    </button>
                                    {zapMatch ? (
                                        <button 
                                            onClick={() => setSelectedChatLead(zapMatch)}
                                            className="bg-blue-50 text-blue-500 px-3 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-blue-500 hover:text-white transition-all shadow-sm flex items-center justify-center gap-1"
                                        >
                                            Conversa do Zap
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={() => handleDeleteVisit(v.id)}
                                            className="bg-red-50 text-red-400 px-3 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-red-500 hover:text-white transition-all"
                                        >
                                            Excluir
                                        </button>
                                    )}
                                    {zapMatch && (
                                        <button 
                                            onClick={() => handleDeleteVisit(v.id)}
                                            className="col-span-2 bg-red-50 text-red-400 px-3 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-red-500 hover:text-white transition-all"
                                        >
                                            Excluir
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[900px]">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-5 lg:px-10 py-5 lg:py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Cliente / Contato</th>
                                <th className="px-5 lg:px-10 py-5 lg:py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Data e Hora</th>
                                <th className="px-5 lg:px-10 py-5 lg:py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Imóveis</th>
                                <th className="px-5 lg:px-10 py-5 lg:py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {visits.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="p-20 text-center text-slate-400 font-bold uppercase tracking-widest">Nenhum agendamento encontrado.</td>
                                </tr>
                            ) : (
                                visits.map((v) => (
                                    <tr key={v.id} className="hover:bg-slate-50/30 transition-all group">
                                        <td className="px-5 lg:px-10 py-5 lg:py-8">
                                            <p className="text-sm font-black text-[#1B263B] uppercase tracking-tight">{v.client_name}</p>
                                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{v.client_phone || 'Sem telefone'}</p>
                                        </td>
                                        <td className="px-5 lg:px-10 py-5 lg:py-8">
                                            <p className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">{new Date(v.visit_date).toLocaleDateString('pt-BR')}</p>
                                            <p className="text-[9px] font-bold text-slate-300 uppercase mt-1">{v.visit_time.slice(0, 5)}h</p>
                                        </td>
                                        <td className="px-5 lg:px-10 py-5 lg:py-8">
                                            <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-500 text-[9px] font-black rounded-lg uppercase tracking-widest">{v.property_ids?.length || 0} Imóveis</span>
                                        </td>
                                        <td className="px-5 lg:px-10 py-5 lg:py-8 text-right space-x-2">
                                            <button 
                                                onClick={() => setSelectedVisitForPrint(v)}
                                                className="bg-emerald-500 text-white px-4 lg:px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-[#1B263B] transition-all shadow-lg"
                                            >
                                                Imprimir Roteiro
                                            </button>
                                            {(() => {
                                                const zapMatch = chatLeads.find(c => c.phone === v.client_phone);
                                                if (zapMatch) {
                                                    return (
                                                        <button 
                                                            onClick={() => setSelectedChatLead(zapMatch)}
                                                            className="bg-blue-50 text-blue-500 px-4 lg:px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-blue-500 hover:text-white transition-all shadow-sm flex-inline items-center gap-1"
                                                        >
                                                            Conversa do Zap
                                                        </button>
                                                    );
                                                }
                                                return null;
                                            })()}
                                            <button 
                                                onClick={() => handleDeleteVisit(v.id)}
                                                className="bg-red-50 text-red-400 px-4 lg:px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
                                            >
                                                Excluir
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Novo Agendamento */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-[#1B263B]/80 backdrop-blur-md z-[200] flex items-start sm:items-center justify-center p-2.5 sm:p-6 animate-in fade-in duration-300 overflow-y-auto">
                    <div className="bg-white w-full max-w-4xl rounded-3xl md:rounded-[50px] shadow-2xl p-4 sm:p-8 md:p-12 relative my-4 sm:my-0 animate-in zoom-in-95 duration-500 max-h-none sm:max-h-[92dvh] sm:overflow-y-auto">
                        <button onClick={() => { setIsModalOpen(false); setSearchPropResults([]); }} aria-label="Fechar" className="absolute top-3 right-3 sm:top-8 sm:right-8 h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-slate-50 text-slate-400 hover:text-red-500 transition-all flex items-center justify-center border border-slate-100 z-30">
                            <X className="h-5 w-5 sm:h-6 sm:w-6" />
                        </button>

                        <div className="mb-5 sm:mb-10 text-center pr-12 sm:pr-0">
                            <h3 className="text-xl sm:text-3xl font-black text-[#1B263B] uppercase tracking-tighter">Agendar Nova Visita</h3>
                            <p className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest mt-2">Selecione o cliente e os imóveis para gerar o roteiro</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8 md:gap-10">
                            <div className="space-y-4 sm:space-y-6">
                                <div className="space-y-2 relative">
                                    <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Buscar Cliente (Lead ou IA)</label>
                                    <div className="relative">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                                        <input 
                                            type="text" 
                                            placeholder="Nome do cliente..."
                                            value={searchClient}
                                            onFocus={() => setShowClientResults(true)}
                                            onChange={(e) => {
                                                setSearchClient(e.target.value);
                                                setClientName(e.target.value);
                                                setShowClientResults(true);
                                            }}
                                            className="w-full bg-slate-50 border border-slate-100 pl-11 sm:pl-12 pr-4 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-base sm:text-sm font-bold outline-none focus:ring-4 focus:ring-[#10b981]/10 transition-all"
                                        />
                                    </div>
                                    {showClientResults && filteredContacts.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 bg-white border border-slate-100 shadow-2xl rounded-2xl mt-2 max-h-48 overflow-y-auto z-20 p-2 space-y-1">
                                            {filteredContacts.map((c, i) => (
                                                <button 
                                                    key={i}
                                                    type="button"
                                                    onMouseDown={(e) => {
                                                        e.preventDefault();
                                                        setClientName(c.name);
                                                        setClientPhone(c.phone);
                                                        setSearchClient(c.name);
                                                        setShowClientResults(false);
                                                    }}
                                                    className="w-full text-left p-3 hover:bg-slate-50 rounded-xl transition-all flex justify-between items-center gap-2 cursor-pointer relative z-30"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-black text-[#1B263B] truncate">{c.name}</p>
                                                        <p className="text-[10px] font-bold text-slate-400 truncate">{c.phone}</p>
                                                    </div>
                                                    <span className="text-[9px] font-black bg-slate-100 px-2 py-1 rounded-lg text-slate-400 uppercase shrink-0">{c.source}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Telefone (WhatsApp)</label>
                                    <input 
                                        type="text" 
                                        placeholder="(00) 00000-0000"
                                        value={clientPhone}
                                        onChange={(e) => setClientPhone(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl text-base sm:text-sm font-bold outline-none focus:ring-4 focus:ring-[#10b981]/10 transition-all"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                                    <div className="space-y-2 min-w-0">
                                        <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Data</label>
                                        <input 
                                            type="date"
                                            value={visitDate}
                                            onChange={(e) => setVisitDate(e.target.value)}
                                            className="w-full min-w-0 bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl text-base sm:text-sm font-bold outline-none cursor-pointer"
                                        />
                                    </div>
                                    <div className="space-y-2 min-w-0">
                                        <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Horário</label>
                                        <input 
                                            type="time" 
                                            value={visitTime}
                                            onChange={(e) => setVisitTime(e.target.value)}
                                            className="w-full min-w-0 bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl text-base sm:text-sm font-bold outline-none cursor-pointer"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 sm:space-y-6">
                                <div className="space-y-2 relative">
                                    <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest ml-1 sm:ml-2">Selecionar Imóveis ({selectedPropIds.length})</label>
                                    <div className="relative">
                                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                                        <input 
                                            type="text" 
                                            placeholder="Buscar por nome ou código do imóvel..."
                                            value={searchProp}
                                            onChange={(e) => setSearchProp(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-100 pl-11 sm:pl-12 pr-4 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-base sm:text-sm font-bold outline-none focus:ring-4 focus:ring-[#10b981]/10 transition-all"
                                        />
                                    </div>
                                    {isSearchingProp && (
                                        <div className="absolute top-full left-0 right-0 bg-white border border-slate-100 shadow-2xl rounded-2xl mt-2 max-h-48 overflow-y-auto z-20 p-2 flex items-center justify-center py-6">
                                            <Loader2 className="h-5 w-5 animate-spin text-slate-300" />
                                        </div>
                                    )}
                                    {!isSearchingProp && searchPropResults.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 bg-white border border-slate-100 shadow-2xl rounded-2xl mt-2 max-h-48 overflow-y-auto z-20 p-2 space-y-1">
                                            {searchPropResults.map((p) => (
                                                <button 
                                                    key={p.id}
                                                    type="button"
                                                    onMouseDown={(e) => {
                                                        e.preventDefault();
                                                        if (!selectedPropIds.includes(p.id)) {
                                                            setSelectedPropIds([...selectedPropIds, p.id]);
                                                            setSelectedPropsData(prev => ({ ...prev, [p.id]: p }));
                                                        }
                                                        setSearchProp('');
                                                    }}
                                                    className="w-full text-left p-3 hover:bg-slate-50 rounded-xl transition-all flex items-center gap-3 cursor-pointer relative z-30"
                                                >
                                                    <div className="h-10 w-10 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                                                        <img src={p.cover_image || p.images?.[0]} className="w-full h-full object-cover" alt="" />
                                                    </div>
                                                    <div className="truncate min-w-0">
                                                        <p className="text-[11px] font-black text-[#1B263B] truncate">{p.title}</p>
                                                        <p className="text-[9px] font-bold text-[#10b981] uppercase">{p.reference_id}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="bg-slate-50 p-3 sm:p-6 rounded-2xl sm:rounded-[32px] min-h-[140px] sm:min-h-[180px] max-h-[180px] overflow-y-auto space-y-3 shadow-inner">
                                    {selectedPropIds.length === 0 ? (
                                        <p className="text-[10px] font-bold text-slate-300 uppercase text-center mt-10 sm:mt-12">Nenhum imóvel adicionado</p>
                                    ) : (
                                        selectedPropIds.map(id => {
                                            const p = selectedPropsData[id] || properties.find(prop => prop.id === id);
                                            return (
                                                <div key={id} className="bg-white p-2.5 sm:p-3 rounded-xl sm:rounded-2xl flex items-center justify-between gap-2 border border-slate-100 shadow-sm">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="h-8 w-8 bg-slate-100 rounded flex-shrink-0"><img src={p?.cover_image || p?.images?.[0]} className="w-full h-full object-cover rounded" alt="" /></div>
                                                        <p className="text-[10px] font-black text-[#1B263B] truncate min-w-0">{p?.reference_id} - {p?.neighborhood}</p>
                                                    </div>
                                                    <button onClick={() => setSelectedPropIds(selectedPropIds.filter(v => v !== id))} className="text-red-400 hover:text-red-600 p-2 shrink-0"><X className="h-4 w-4" /></button>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 sm:mt-12 flex justify-center">
                            <button 
                                onClick={handleCreateVisit}
                                type="button"
                                disabled={isSaving}
                                className="w-full sm:w-auto justify-center bg-[#1B263B] text-white px-6 sm:px-20 py-4 sm:py-5 rounded-2xl sm:rounded-3xl text-xs sm:text-sm font-black uppercase tracking-wider sm:tracking-widest shadow-2xl hover:bg-[#10b981] transition-all flex items-center justify-center gap-3 sm:gap-4 disabled:opacity-50"
                            >
                                {isSaving ? <Loader2 className="h-5 w-5 sm:h-6 sm:w-6 animate-spin" /> : <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />}
                                {isSaving ? 'Agendando...' : 'Confirmar Agendamento'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Impressão de Roteiro */}
            {selectedVisitForPrint && (
                <VisitItineraryPDF 
                    visit={selectedVisitForPrint}
                    properties={properties}
                    allPropertiesMap={allPropertiesMap}
                    corretor={currentUserProfile}
                    onClose={() => setSelectedVisitForPrint(null)}
                />
            )}

            {/* Modal Histórico do Zap Integrado */}
            {selectedChatLead && (
                <div className="fixed inset-0 z-[200] flex justify-end bg-black/40 backdrop-blur-sm">
                    <div className="w-full max-w-lg bg-white h-full shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
                        <div className="p-4 sm:p-6 bg-[#1B263B] text-white flex justify-between items-center gap-3">
                            <div className="min-w-0">
                                <h3 className="text-base sm:text-lg font-black uppercase tracking-wider sm:tracking-widest flex items-center gap-2"><Search className="h-4 w-4 text-[#10b981] shrink-0" /> Memória da Catarina</h3>
                                <p className="text-white/50 text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest mt-1 truncate">{selectedChatLead.name}</p>
                            </div>
                            <button onClick={() => setSelectedChatLead(null)} aria-label="Fechar" className="h-10 w-10 shrink-0 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/50">
                            {selectedChatLead.chat_history?.map((msg: any, i: number) => (
                                <div key={i} className={clsx("flex flex-col max-w-[90%]", msg.sender === 'user' ? "self-end items-end ml-auto" : "self-start items-start")}>
                                    <div className={clsx(
                                        "p-3 rounded-2xl text-[12px] font-medium leading-relaxed whitespace-pre-line border",
                                        msg.sender === 'user' 
                                            ? "bg-[#1B263B] text-white border-[#1B263B] rounded-br-sm shadow-md" 
                                            : "bg-white text-slate-600 border-slate-200 rounded-bl-sm shadow-sm"
                                    )}>
                                        {msg.text}
                                    </div>
                                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">{msg.time}</span>
                                </div>
                            ))}
                            {(!selectedChatLead.chat_history || selectedChatLead.chat_history.length === 0) && (
                                <p className="text-center text-slate-400 text-sm font-bold uppercase tracking-widest py-10">Nenhuma conversa registrada.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function VisitItineraryPDF({ visit, properties, allPropertiesMap, corretor, onClose }: { visit: any, properties: any[], allPropertiesMap?: Record<string, any>, corretor: any, onClose: () => void }) {
    const selectedProperties = visit.property_ids.map((id: string) => allPropertiesMap?.[id] || properties.find(p => p.id === id)).filter(Boolean);

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 bg-[#1B263B]/90 backdrop-blur-md z-[250] flex flex-col items-center justify-center p-2.5 sm:p-6 md:p-12 overflow-y-auto animate-in fade-in duration-300">
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    body * { visibility: hidden; }
                    #print-itinerary, #print-itinerary * { visibility: visible; }
                    #print-itinerary { 
                        position: absolute; 
                        left: 0; 
                        top: 0; 
                        width: 100%;
                        padding: 0 !important;
                        margin: 0 !important;
                    }
                    .no-print { display: none !important; }
                    @page { size: portrait; margin: 1cm; }
                }
            `}} />

            <div className="bg-white w-full max-w-5xl rounded-2xl sm:rounded-3xl md:rounded-[40px] shadow-2xl flex flex-col max-h-[96dvh] overflow-hidden">
                <header className="p-3 sm:p-6 md:p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 bg-white sticky top-0 z-10 no-print">
                    <div className="min-w-0">
                        <h3 className="text-base sm:text-xl font-black text-[#1B263B] uppercase tracking-tighter">Roteiro de Visita Gerado</h3>
                    </div>
                    <div className="flex gap-2 sm:gap-4 shrink-0">
                        <button
                            onClick={handlePrint}
                            className="flex-1 sm:flex-none justify-center bg-[#10b981] text-white px-5 sm:px-8 py-3 sm:py-4 rounded-xl text-[11px] sm:text-[12px] font-black uppercase tracking-wider sm:tracking-widest shadow-xl shadow-[#10b981]/20 hover:scale-105 transition-all flex items-center gap-2 sm:gap-3 whitespace-nowrap"
                        >
                            <Download className="h-4 w-4 sm:h-5 sm:w-5" /> Imprimir
                        </button>
                        <button onClick={onClose} aria-label="Fechar" className="h-11 w-11 sm:h-14 sm:w-14 shrink-0 rounded-xl bg-slate-50 text-slate-400 hover:text-red-500 flex items-center justify-center border border-slate-100">
                            <X className="h-5 w-5 sm:h-7 sm:w-7" />
                        </button>
                    </div>
                </header>

                <div id="print-itinerary" className="flex-1 overflow-y-auto p-3 sm:p-6 md:p-12 bg-white print:p-0">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-5 sm:mb-8 border-b-2 border-slate-900 pb-4">
                        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
                            <img src="/logo.png" className="h-10 sm:h-16 w-auto object-contain shrink-0" alt="Logo" />
                            <div className="min-w-0">
                                <h1 className="text-base sm:text-xl font-black text-[#1B263B] uppercase tracking-tighter leading-none mb-1">Roteiro de Visita</h1>
                                <p className="text-[8px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-[0.2em]">KF Imóveis Professional Network</p>
                                <p className="text-[10px] sm:text-[11px] font-black uppercase mt-1">Corretor: {corretor?.full_name}</p>
                            </div>
                        </div>
                        <div className="text-left sm:text-right">
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest">{new Date(visit.visit_date).toLocaleDateString('pt-BR')} às {visit.visit_time.slice(0, 5)}h</p>
                            <p className="text-[11px] font-black text-[#1B263B] uppercase mt-1">Cliente: {visit.client_name}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {selectedProperties.map((p: any, index: number) => (
                            <div key={p.id} className={clsx(
                                "p-4 relative overflow-hidden page-break-inside-avoid",
                                index < selectedProperties.length - 1 && "border-b border-dashed border-slate-300 pb-4"
                            )}>
                                {/* Título Completo no Topo */}
                                <div className="mb-3">
                                    <h2 className="text-[14px] font-black text-[#1B263B] uppercase tracking-tight leading-tight">{p.title}</h2>
                                    <div className="flex flex-col mt-1">
                                        <p className="text-[10px] font-black text-[#10b981] uppercase tracking-widest flex items-center gap-1">
                                            <MapPin className="h-3 w-3" />
                                            {p.address}{p.address_number ? `, ${p.address_number}` : ''} {p.complement ? `- ${p.complement}` : ''}
                                        </p>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.25em]">{p.neighborhood}, {p.city} {p.condo_name ? ` - Ed. ${p.condo_name}` : ''}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-12 gap-2 sm:gap-4 items-center">
                                    {/* Imagem */}
                                    <div className="col-span-3 sm:col-span-2">
                                        <div className="h-14 w-full sm:h-16 sm:w-20 bg-slate-100 rounded-lg overflow-hidden border border-slate-100">
                                            <img src={p.cover_image || p.images?.[0]} className="w-full h-full object-cover" alt="" />
                                        </div>
                                    </div>

                                    {/* Valores e Specs */}
                                    <div className="col-span-9 sm:col-span-4 space-y-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[11px] sm:text-[13px] font-black text-[#10b981]">{p.price?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                            <div className="bg-slate-900 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase">REF: {p.reference_id}</div>
                                        </div>
                                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[9px] font-black text-slate-400 uppercase">
                                             {p.down_payment > 0 && <span>Entrada: R$ {p.down_payment}</span>}
                                             {p.condo_fee > 0 && <span>Cond: R$ {p.condo_fee}</span>}
                                             {p.iptu > 0 && <span>IPTU: R$ {p.iptu}</span>}
                                        </div>
                                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[9px] font-bold text-slate-500 uppercase">
                                            <span>{p.rooms} qts</span>
                                            <span>{p.area}m²</span>
                                            <span>{p.parking_spaces} vagas</span>
                                        </div>
                                    </div>

                                    {/* Avaliação */}
                                    <div className="col-span-12 sm:col-span-6 grid grid-cols-3 gap-2 mt-2 sm:mt-0">
                                        {[
                                            { label: 'Gostou', color: 'border-emerald-200' },
                                            { label: 'Não Gostou', color: 'border-red-200' },
                                            { label: 'Não Visitou', color: 'border-slate-200' }
                                        ].map((opt) => (
                                            <div key={opt.label} className={clsx("border-2 rounded-xl p-2 flex flex-col items-center justify-center gap-1", opt.color)}>
                                                <div className="h-4 w-4 border-2 border-slate-300 rounded flex-shrink-0" />
                                                <span className="text-[8px] font-black text-slate-500 uppercase text-center leading-tight">{opt.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-5">
                         <div className="space-y-3 sm:space-y-4 w-full sm:w-auto">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest">Anotações do Corretor:</p>
                            <div className="h-16 w-full sm:w-[400px] max-w-full border border-slate-100 bg-slate-50 rounded-2xl" />
                         </div>
                        <div className="text-left sm:text-right w-full sm:w-auto">
                            <p className="text-[9px] sm:text-[10px] text-slate-400 mb-5 sm:mb-6 italic break-words">Assinatura do Cliente: ___________________________________________</p>
                            <p className="text-[8px] sm:text-[9px] font-bold text-slate-300 uppercase tracking-wider sm:tracking-widest">Documento gerado em {new Date().toLocaleString('pt-BR')}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
