import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../../services/api';
import { isTheftStaff, hasLeadershipFullControlOptimistic, statusMeta, INCIDENT_STATUSES } from '../../utils/theftPermissions';

const POLL_MS = 12000; // 10-15s auto-refresh, no websockets, per spec

export default function TheftDashboard() {
    const router = useRouter();
    const [member, setMember] = useState(null);
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [zones, setZones] = useState([]);
    const [zoneFilter, setZoneFilter] = useState('');
    const pollRef = useRef(null);

    useEffect(() => {
        const stored = localStorage.getItem('ftssu_member');
        if (!stored) { router.push('/'); return; }
        const m = JSON.parse(stored);
        if (!isTheftStaff(m)) { router.push('/dashboard'); return; }
        setMember(m);
        api.getZones().then((d) => { if (d.success) setZones(d.zones || []); });
    }, [router]);

    const load = useCallback(async (m, filters) => {
        if (!m) return;
        try {
            const data = await api.getIncidents(m.id, filters);
            if (data.success) setIncidents(data.incidents || []);
        } catch (e) {
            console.error('Error loading incidents:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!member) return;
        const filters = {};
        if (statusFilter) filters.status = statusFilter;
        if (zoneFilter) filters.zone_id = zoneFilter;

        load(member, filters);
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = setInterval(() => load(member, filters), POLL_MS);
        return () => clearInterval(pollRef.current);
    }, [member, statusFilter, zoneFilter, load]);

    const timeAgo = (dateStr) => {
        const diffMs = new Date() - new Date(dateStr.replace(' ', 'T'));
        const mins = Math.floor(diffMs / 60000);
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return `${Math.floor(hrs / 24)}d ago`;
    };

    if (!member) return null;

    const canManage = hasLeadershipFullControlOptimistic(member);

    return (
        <div className="min-h-screen bg-gray-50 pb-10">
            <div className="bg-white border-b sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-3">
                    <div>
                        <button onClick={() => router.push('/dashboard')} className="text-gray-400 text-sm mb-1">← Dashboard</button>
                        <h1 className="text-xl font-bold text-gray-800">📱 Phone Theft Report & Recovery</h1>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => router.push('/theft/lost-found')} className="btn-secondary text-sm py-2 px-4">Lost &amp; Found desk</button>
                        {canManage && (
                            <button onClick={() => router.push('/theft/admin')} className="btn-secondary text-sm py-2 px-4">⚙️ Admin</button>
                        )}
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 pt-6">
                <div className="flex gap-3 mb-4 flex-wrap">
                    <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                        <option value="">All statuses</option>
                        {INCIDENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                    <select className="input w-auto" value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)}>
                        <option value="">All zones</option>
                        {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                    </select>
                    <span className="text-xs text-gray-400 self-center ml-auto">Auto-refreshing every 12s</span>
                </div>

                {loading ? (
                    <div className="text-center py-10 text-gray-400">Loading incidents...</div>
                ) : incidents.length === 0 ? (
                    <div className="card text-center py-10 text-gray-400">No incidents match these filters.</div>
                ) : (
                    <div className="space-y-3">
                        {incidents.map((inc) => {
                            const meta = statusMeta(inc.status);
                            return (
                                <div key={inc.id} onClick={() => router.push(`/theft/${inc.id}`)}
                                    className="card cursor-pointer hover:shadow-lg transition flex items-center justify-between gap-4">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-mono text-sm font-bold text-primary">{inc.reference_code}</span>
                                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${meta.color}`}>{meta.label}</span>
                                        </div>
                                        <div className="text-gray-800 font-medium mt-1 truncate">
                                            {[inc.phone_brand, inc.phone_model, inc.phone_colour].filter(Boolean).join(' · ') || 'Phone (no description given)'}
                                        </div>
                                        <div className="text-sm text-gray-500 mt-0.5">
                                            {inc.zone_name} &middot; {timeAgo(inc.reported_at)}
                                        </div>
                                    </div>
                                    <div className="text-gray-300 text-xl">›</div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
