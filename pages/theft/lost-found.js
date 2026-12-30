import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../../services/api';
import { isTheftStaff } from '../../utils/theftPermissions';

const PHOTO_BASE = 'https://impactdigitalacademy.com.ng/ftssu/';

export default function LostFoundDesk() {
    const router = useRouter();
    const [member, setMember] = useState(null);
    const [zones, setZones] = useState([]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddForm, setShowAddForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [matchModal, setMatchModal] = useState(null); // found item being matched
    const [candidates, setCandidates] = useState([]);
    const [handoverItem, setHandoverItem] = useState(null); // { item, incident? }
    const [handoverForm, setHandoverForm] = useState({ verification_method: 'owner_unlocked_device', verification_notes: '', receiver_name: '', receiver_phone: '' });

    const [form, setForm] = useState({
        zone_id: '', phone_brand: '', phone_model: '', phone_colour: '',
        found_at: new Date().toISOString().slice(0, 16), stored_location: '',
    });
    const [photo, setPhoto] = useState(null);

    useEffect(() => {
        const stored = localStorage.getItem('ftssu_member');
        if (!stored) { router.push('/'); return; }
        const m = JSON.parse(stored);
        if (!isTheftStaff(m)) { router.push('/dashboard'); return; }
        setMember(m);
        api.getZones().then((d) => { if (d.success) setZones(d.zones || []); });
        loadItems(m);
    }, [router]);

    const loadItems = async (m) => {
        setLoading(true);
        try {
            const data = await api.getFoundItems(m.id);
            if (data.success) setItems(data.found_items || []);
        } finally {
            setLoading(false);
        }
    };

    const handleAddItem = async (e) => {
        e.preventDefault();
        if (!form.zone_id || !form.stored_location.trim()) {
            alert('Zone and storage location are required.');
            return;
        }
        setSaving(true);
        try {
            const fd = new FormData();
            fd.append('member_id', member.id);
            Object.entries(form).forEach(([k, v]) => fd.append(k, v));
            if (photo) fd.append('photo', photo);

            const data = await api.addFoundItem(fd);
            if (data.success) {
                setShowAddForm(false);
                setForm({ zone_id: '', phone_brand: '', phone_model: '', phone_colour: '', found_at: new Date().toISOString().slice(0, 16), stored_location: '' });
                setPhoto(null);
                await loadItems(member);
                alert(`Logged as ${data.reference_code}`);
            } else {
                alert(data.message || 'Could not log this item.');
            }
        } finally {
            setSaving(false);
        }
    };

    const openMatch = async (item) => {
        setMatchModal(item);
        setCandidates([]);
        const data = await api.matchFoundItem(member.id, item.id);
        if (data.success) setCandidates(data.candidates || []);
    };

    const openHandover = (item, incident = null) => {
        setMatchModal(null);
        setHandoverItem({ item, incident });
        setHandoverForm({
            verification_method: 'owner_unlocked_device', verification_notes: '',
            receiver_name: incident?.reporter_name || '', receiver_phone: incident?.callback_phone || '',
        });
    };

    const submitHandover = async (e) => {
        e.preventDefault();
        if (!handoverForm.receiver_name.trim() || !handoverForm.receiver_phone.trim()) {
            alert('Receiver name and phone are required.');
            return;
        }
        setSaving(true);
        try {
            const data = await api.createHandover({
                member_id: member.id,
                found_item_id: handoverItem.item.id,
                incident_id: handoverItem.incident?.id || null,
                ...handoverForm,
            });
            if (data.success) {
                setHandoverItem(null);
                await loadItems(member);
                alert('Handover recorded.');
            } else {
                alert(data.message || 'Could not record handover.');
            }
        } finally {
            setSaving(false);
        }
    };

    if (!member) return null;

    return (
        <div className="min-h-screen bg-gray-50 pb-16">
            <div className="bg-white border-b">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-3">
                    <div>
                        <button onClick={() => router.push('/theft')} className="text-gray-400 text-sm mb-1">← Theft dashboard</button>
                        <h1 className="text-xl font-bold text-gray-800">🧳 Lost &amp; Found Desk</h1>
                    </div>
                    <button onClick={() => setShowAddForm(true)} className="btn-primary text-sm py-2 px-4">+ Log found phone</button>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 pt-6">
                {loading ? (
                    <div className="text-center py-10 text-gray-400">Loading...</div>
                ) : items.length === 0 ? (
                    <div className="card text-center py-10 text-gray-400">No found items logged yet.</div>
                ) : (
                    <div className="space-y-3">
                        {items.map((item) => (
                            <div key={item.id} className="card flex items-center gap-4">
                                {item.photo_path && (
                                    <img src={`${PHOTO_BASE}${item.photo_path}`} alt="" className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
                                )}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-mono text-sm font-bold text-primary">{item.reference_code}</span>
                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${item.status === 'in_custody' ? 'bg-yellow-100 text-yellow-800' : item.status === 'released' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                                            {item.status.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <div className="text-gray-800 font-medium mt-1">{[item.phone_brand, item.phone_model, item.phone_colour].filter(Boolean).join(' · ') || 'Phone (no description)'}</div>
                                    <div className="text-sm text-gray-500">{item.zone_name} &middot; found {item.found_at} &middot; stored at {item.stored_location}</div>
                                </div>
                                {item.status === 'in_custody' && (
                                    <div className="flex flex-col gap-2 flex-shrink-0">
                                        <button onClick={() => openMatch(item)} className="btn-secondary text-sm py-1.5 px-3">Find matches</button>
                                        <button onClick={() => openHandover(item)} className="btn-primary text-sm py-1.5 px-3">Hand over</button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showAddForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowAddForm(false)}>
                    <form onSubmit={handleAddItem} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-3">
                        <h2 className="text-lg font-bold text-gray-800 mb-2">Log a found phone</h2>

                        <label className="block text-sm font-medium text-gray-700">Zone found *</label>
                        <select className="input" value={form.zone_id} onChange={(e) => setForm({ ...form, zone_id: e.target.value })} required>
                            <option value="">Select zone...</option>
                            {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                        </select>

                        <div className="grid grid-cols-2 gap-3">
                            <input className="input" placeholder="Brand" value={form.phone_brand} onChange={(e) => setForm({ ...form, phone_brand: e.target.value })} />
                            <input className="input" placeholder="Model" value={form.phone_model} onChange={(e) => setForm({ ...form, phone_model: e.target.value })} />
                        </div>
                        <input className="input" placeholder="Colour" value={form.phone_colour} onChange={(e) => setForm({ ...form, phone_colour: e.target.value })} />

                        <label className="block text-sm font-medium text-gray-700">Found at *</label>
                        <input className="input" type="datetime-local" value={form.found_at} onChange={(e) => setForm({ ...form, found_at: e.target.value })} required />

                        <label className="block text-sm font-medium text-gray-700">Storage location *</label>
                        <input className="input" placeholder="e.g. Lost & Found desk, Secretariat" value={form.stored_location} onChange={(e) => setForm({ ...form, stored_location: e.target.value })} required />

                        <label className="block text-sm font-medium text-gray-700">Photo (optional)</label>
                        <input className="input" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} />

                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary flex-1">Cancel</button>
                            <button type="submit" disabled={saving} className="btn-primary flex-1 disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button>
                        </div>
                    </form>
                </div>
            )}

            {matchModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setMatchModal(null)}>
                    <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-1">Possible matches for {matchModal.reference_code}</h2>
                        <p className="text-xs text-gray-400 mb-4">These are suggestions only -- confirm ownership (owner unlocks the device, or matching ID) before handing over.</p>
                        {candidates.length === 0 ? (
                            <p className="text-gray-400 text-sm">No open reports match closely. You can still search the full incident list.</p>
                        ) : (
                            <div className="space-y-2">
                                {candidates.map((c) => (
                                    <div key={c.id} className="border rounded-lg p-3 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-mono text-sm font-bold text-primary">{c.reference_code}</div>
                                            <div className="text-sm text-gray-700">{[c.phone_brand, c.phone_model, c.phone_colour].filter(Boolean).join(' · ')}</div>
                                            <div className="text-xs text-gray-400">{c.zone_name} &middot; score {c.match_score}</div>
                                        </div>
                                        <button onClick={() => openHandover(matchModal, c)} className="btn-primary text-sm py-1.5 px-3 flex-shrink-0">Hand over</button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <button onClick={() => setMatchModal(null)} className="btn-secondary w-full mt-4">Close</button>
                    </div>
                </div>
            )}

            {handoverItem && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setHandoverItem(null)}>
                    <form onSubmit={submitHandover} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
                        <h2 className="text-lg font-bold text-gray-800">Record handover — {handoverItem.item.reference_code}</h2>
                        {handoverItem.incident && (
                            <p className="text-sm text-gray-500">Linked to incident <span className="font-mono font-bold text-primary">{handoverItem.incident.reference_code}</span> — this will mark that incident as recovered.</p>
                        )}

                        <label className="block text-sm font-medium text-gray-700">Verification method *</label>
                        <select className="input" value={handoverForm.verification_method} onChange={(e) => setHandoverForm({ ...handoverForm, verification_method: e.target.value })}>
                            <option value="owner_unlocked_device">Owner unlocked the device</option>
                            <option value="id_matched_to_report">ID matched to the report</option>
                            <option value="other">Other</option>
                        </select>
                        <textarea className="input" rows={2} placeholder="Verification notes" value={handoverForm.verification_notes} onChange={(e) => setHandoverForm({ ...handoverForm, verification_notes: e.target.value })} />

                        <label className="block text-sm font-medium text-gray-700">Receiver name *</label>
                        <input className="input" value={handoverForm.receiver_name} onChange={(e) => setHandoverForm({ ...handoverForm, receiver_name: e.target.value })} required />

                        <label className="block text-sm font-medium text-gray-700">Receiver phone *</label>
                        <input className="input" value={handoverForm.receiver_phone} onChange={(e) => setHandoverForm({ ...handoverForm, receiver_phone: e.target.value })} required />

                        <p className="text-xs text-gray-400">This record cannot be edited once saved.</p>

                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setHandoverItem(null)} className="btn-secondary flex-1">Cancel</button>
                            <button type="submit" disabled={saving} className="btn-primary flex-1 disabled:opacity-50">{saving ? 'Saving...' : 'Confirm handover'}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
