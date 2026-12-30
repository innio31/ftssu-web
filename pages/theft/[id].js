import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../../services/api';
import { isTheftStaff, statusMeta, INCIDENT_STATUSES } from '../../utils/theftPermissions';

const POLL_MS = 12000;

export default function IncidentDetail() {
    const router = useRouter();
    const { id } = router.query;
    const [member, setMember] = useState(null);
    const [incident, setIncident] = useState(null);
    const [updates, setUpdates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [note, setNote] = useState('');
    const [footage, setFootage] = useState({ footage_zone: '', footage_time_window: '', footage_notes: '' });
    const [saving, setSaving] = useState(false);
    const pollRef = useRef(null);

    useEffect(() => {
        const stored = localStorage.getItem('ftssu_member');
        if (!stored) { router.push('/'); return; }
        const m = JSON.parse(stored);
        if (!isTheftStaff(m)) { router.push('/dashboard'); return; }
        setMember(m);
    }, [router]);

    const load = useCallback(async (m, incidentId) => {
        if (!m || !incidentId) return;
        try {
            const data = await api.getIncident(m.id, incidentId);
            if (data.success) {
                setIncident(data.incident);
                setUpdates(data.updates || []);
                setFootage({
                    footage_zone: data.incident.footage_zone || '',
                    footage_time_window: data.incident.footage_time_window || '',
                    footage_notes: data.incident.footage_notes || '',
                });
            }
        } catch (e) {
            console.error('Error loading incident:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!member || !id) return;
        load(member, id);
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = setInterval(() => load(member, id), POLL_MS);
        return () => clearInterval(pollRef.current);
    }, [member, id, load]);

    const changeStatus = async (status) => {
        setSaving(true);
        try {
            const data = await api.updateIncidentStatus(member.id, id, status, { note });
            if (data.success) {
                setNote('');
                await load(member, id);
            } else {
                alert(data.message || 'Could not update status');
            }
        } finally {
            setSaving(false);
        }
    };

    const saveFootageAndNote = async () => {
        setSaving(true);
        try {
            if (note.trim()) {
                await api.addIncidentUpdate(member.id, id, note, { update_type: 'note' });
            }
            await api.updateIncidentStatus(member.id, id, incident.status, footage);
            setNote('');
            await load(member, id);
        } finally {
            setSaving(false);
        }
    };

    if (!member || loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Loading...</div>;
    if (!incident) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Incident not found.</div>;

    const meta = statusMeta(incident.status);

    return (
        <div className="min-h-screen bg-gray-50 pb-16">
            <div className="bg-white border-b">
                <div className="max-w-3xl mx-auto px-4 py-4">
                    <button onClick={() => router.push('/theft')} className="text-gray-400 text-sm mb-2">← All incidents</button>
                    <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-mono font-bold text-lg text-primary">{incident.reference_code}</span>
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${meta.color}`}>{meta.label}</span>
                    </div>
                </div>
            </div>

            <div className="max-w-3xl mx-auto px-4 pt-6 space-y-4">
                <div className="card">
                    <h2 className="font-bold text-gray-800 mb-3">Report details</h2>
                    <dl className="grid grid-cols-2 gap-y-2 text-sm">
                        <dt className="text-gray-500">Zone</dt><dd className="text-gray-800 font-medium">{incident.zone_name}</dd>
                        <dt className="text-gray-500">Reported</dt><dd className="text-gray-800">{incident.reported_at}</dd>
                        <dt className="text-gray-500">Time noticed</dt><dd className="text-gray-800">{incident.time_noticed || '—'}</dd>
                        <dt className="text-gray-500">Phone</dt><dd className="text-gray-800">{[incident.phone_brand, incident.phone_model, incident.phone_colour].filter(Boolean).join(' · ') || '—'}</dd>
                        <dt className="text-gray-500">Description</dt><dd className="text-gray-800 col-span-1">{incident.description || '—'}</dd>
                        <dt className="text-gray-500">Reporter</dt><dd className="text-gray-800">{incident.reporter_name || '—'}</dd>
                        <dt className="text-gray-500">Callback</dt><dd className="text-gray-800"><a className="text-primary" href={`tel:${incident.callback_phone}`}>{incident.callback_phone}</a></dd>
                        <dt className="text-gray-500">Assigned to</dt><dd className="text-gray-800">{incident.assigned_to_name || 'Unassigned'}</dd>
                    </dl>
                </div>

                <div className="card">
                    <h2 className="font-bold text-gray-800 mb-3">Change status</h2>
                    <div className="flex flex-wrap gap-2">
                        {INCIDENT_STATUSES.map((s) => (
                            <button key={s.value} disabled={saving || s.value === incident.status}
                                onClick={() => changeStatus(s.value)}
                                className={`text-sm font-semibold px-3 py-2 rounded-lg transition disabled:opacity-40 ${s.value === incident.status ? s.color : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                                {s.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="card">
                    <h2 className="font-bold text-gray-800 mb-3">Footage review</h2>
                    <p className="text-xs text-gray-400 mb-3">Note the zone/camera and time window for whoever reviews drone/CCTV footage. This unit does not track phones itself.</p>
                    <div className="space-y-3">
                        <input className="input" placeholder="Footage zone / camera" value={footage.footage_zone} onChange={(e) => setFootage({ ...footage, footage_zone: e.target.value })} />
                        <input className="input" placeholder="Time window (e.g. 11:30am - 11:50am)" value={footage.footage_time_window} onChange={(e) => setFootage({ ...footage, footage_time_window: e.target.value })} />
                        <textarea className="input" rows={2} placeholder="Footage notes" value={footage.footage_notes} onChange={(e) => setFootage({ ...footage, footage_notes: e.target.value })} />
                    </div>
                </div>

                <div className="card">
                    <h2 className="font-bold text-gray-800 mb-3">Add a note</h2>
                    <textarea className="input mb-3" rows={2} placeholder="Add a note to the timeline..." value={note} onChange={(e) => setNote(e.target.value)} />
                    <button onClick={saveFootageAndNote} disabled={saving} className="btn-primary disabled:opacity-50">
                        {saving ? 'Saving...' : 'Save note & footage details'}
                    </button>
                </div>

                <div className="card">
                    <h2 className="font-bold text-gray-800 mb-3">Timeline</h2>
                    <div className="space-y-3">
                        {updates.map((u) => (
                            <div key={u.id} className="border-l-2 border-gray-200 pl-3 pb-1">
                                <div className="text-sm text-gray-800">{u.note}</div>
                                <div className="text-xs text-gray-400">{u.member_name ? u.member_name.trim() : 'System'} &middot; {u.created_at}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
