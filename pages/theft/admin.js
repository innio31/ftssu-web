import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import QRCode from 'qrcode';
import { api } from '../../services/api';
import { isTheftStaff } from '../../utils/theftPermissions';

const TABS = [
    { key: 'zones', label: 'Zones & QR' },
    { key: 'commands', label: 'Commands' },
    { key: 'departments', label: 'Departments' },
    { key: 'heads', label: 'Department Heads' },
    { key: 'roster', label: 'Roster' },
];

export default function TheftAdmin() {
    const router = useRouter();
    const [member, setMember] = useState(null);
    const [tab, setTab] = useState('zones');
    const [denied, setDenied] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem('ftssu_member');
        if (!stored) { router.push('/'); return; }
        const m = JSON.parse(stored);
        if (!isTheftStaff(m)) { router.push('/dashboard'); return; }
        setMember(m);
        // Confirm leadership access with a cheap real call -- the client-side
        // isTheftStaff()/optimistic checks aren't precise enough for IT Admin
        // (which needs the active-OC-IT check only the server can do).
        api.getZonesAdmin(m.id).then((d) => {
            if (!d.success) setDenied(true);
        });
    }, [router]);

    if (!member) return null;

    if (denied) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="card max-w-sm text-center">
                    <p className="text-gray-700 font-medium mb-2">Only Upper Room leadership can access this screen.</p>
                    <button onClick={() => router.push('/theft')} className="btn-secondary w-full mt-2">Back to Theft dashboard</button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-16">
            <div className="bg-white border-b">
                <div className="max-w-5xl mx-auto px-4 py-4">
                    <button onClick={() => router.push('/theft')} className="text-gray-400 text-sm mb-1">← Theft dashboard</button>
                    <h1 className="text-xl font-bold text-gray-800">⚙️ Theft Module Admin</h1>
                </div>
                <div className="max-w-5xl mx-auto px-4 flex gap-1 overflow-x-auto">
                    {TABS.map((t) => (
                        <button key={t.key} onClick={() => setTab(t.key)}
                            className={`px-4 py-2 text-sm font-semibold whitespace-nowrap border-b-2 transition ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-gray-500'}`}>
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 pt-6">
                {tab === 'zones' && <ZonesTab member={member} />}
                {tab === 'commands' && <CommandsTab member={member} />}
                {tab === 'departments' && <DepartmentsTab member={member} />}
                {tab === 'heads' && <DepartmentHeadsTab member={member} />}
                {tab === 'roster' && <RosterTab member={member} />}
            </div>
        </div>
    );
}

// ============================= ZONES =============================
function ZonesTab({ member }) {
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ code: '', name: '', type: 'other', roster_location_key: '' });
    const [qrPreview, setQrPreview] = useState(null);
    const reportBase = typeof window !== 'undefined' ? `${window.location.origin}/report` : '/report';

    const load = async () => {
        setLoading(true);
        const data = await api.getZonesAdmin(member.id);
        if (data.success) setZones(data.zones || []);
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const openAdd = () => { setEditing(null); setForm({ code: '', name: '', type: 'other', roster_location_key: '' }); setShowForm(true); };
    const openEdit = (z) => { setEditing(z); setForm({ code: z.code, name: z.name, type: z.type, roster_location_key: z.roster_location_key || '' }); setShowForm(true); };

    const save = async (e) => {
        e.preventDefault();
        const data = editing
            ? await api.updateZone(member.id, editing.id, form)
            : await api.addZone(member.id, form);
        if (data.success) { setShowForm(false); load(); } else alert(data.message || 'Could not save zone');
    };

    const toggleActive = async (z) => {
        const data = await api.updateZone(member.id, z.id, { is_active: z.is_active ? 0 : 1 });
        if (data.success) load(); else alert(data.message || 'Could not update zone');
    };

    const showQr = async (z) => {
        const url = `${reportBase}?zone=${encodeURIComponent(z.code)}`;
        const dataUrl = await QRCode.toDataURL(url, { width: 400, margin: 2 });
        setQrPreview({ zone: z, url, dataUrl });
    };

    const printAllQr = async () => {
        const active = zones.filter((z) => z.is_active);
        const cards = await Promise.all(active.map(async (z) => {
            const url = `${reportBase}?zone=${encodeURIComponent(z.code)}`;
            const dataUrl = await QRCode.toDataURL(url, { width: 300, margin: 2 });
            return `<div style="display:inline-block;width:260px;margin:12px;text-align:center;page-break-inside:avoid;border:1px solid #ccc;padding:16px;border-radius:12px;">
                <img src="${dataUrl}" style="width:220px;height:220px;" />
                <div style="font-weight:bold;margin-top:8px;">${z.name}</div>
                <div style="color:#888;font-size:12px;">Scan to report a stolen phone</div>
            </div>`;
        }));
        const win = window.open('', '_blank');
        win.document.write(`<html><head><title>Zone QR codes</title></head><body>${cards.join('')}</body></html>`);
        win.document.close();
        win.print();
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <p className="text-sm text-gray-500">Zones are printed as QR codes at gates/posts so a reporter's phone pre-fills the location.</p>
                <div className="flex gap-2">
                    <button onClick={printAllQr} className="btn-secondary text-sm py-2 px-4">🖨️ Print all QR codes</button>
                    <button onClick={openAdd} className="btn-primary text-sm py-2 px-4">+ Add zone</button>
                </div>
            </div>

            {loading ? <p className="text-gray-400">Loading...</p> : (
                <div className="space-y-2">
                    {zones.map((z) => (
                        <div key={z.id} className="card flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <div className="font-semibold text-gray-800">{z.name} <span className="text-gray-400 font-mono text-sm">({z.code})</span></div>
                                <div className="text-xs text-gray-500">{z.type}{z.roster_location_key ? ` · roster key ${z.roster_location_key}` : ''} · {z.is_active ? 'active' : 'inactive'}</div>
                            </div>
                            <div className="flex gap-2 flex-shrink-0">
                                <button onClick={() => showQr(z)} className="btn-secondary text-xs py-1.5 px-3">QR</button>
                                <button onClick={() => openEdit(z)} className="btn-secondary text-xs py-1.5 px-3">Edit</button>
                                <button onClick={() => toggleActive(z)} className="text-xs py-1.5 px-3 rounded-lg font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200">
                                    {z.is_active ? 'Deactivate' : 'Activate'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
                    <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
                        <h2 className="text-lg font-bold text-gray-800">{editing ? 'Edit zone' : 'Add zone'}</h2>
                        <input className="input" placeholder="Code (e.g. LOC-7, GATE-A)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
                        <input className="input" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                        <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                            {['gate', 'car_park', 'auditorium', 'overflow', 'desk', 'other'].map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <input className="input" placeholder="Roster location key (e.g. LOC-7), optional" value={form.roster_location_key} onChange={(e) => setForm({ ...form, roster_location_key: e.target.value })} />
                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                            <button type="submit" className="btn-primary flex-1">Save</button>
                        </div>
                    </form>
                </div>
            )}

            {qrPreview && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setQrPreview(null)}>
                    <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl p-6 text-center max-w-xs w-full">
                        <img src={qrPreview.dataUrl} alt="QR" className="mx-auto mb-3" />
                        <div className="font-bold text-gray-800">{qrPreview.zone.name}</div>
                        <div className="text-xs text-gray-400 break-all mb-3">{qrPreview.url}</div>
                        <a href={qrPreview.dataUrl} download={`qr-${qrPreview.zone.code}.png`} className="btn-primary w-full block">Download PNG</a>
                        <button onClick={() => setQrPreview(null)} className="btn-secondary w-full mt-2">Close</button>
                    </div>
                </div>
            )}
        </div>
    );
}

// ============================= COMMANDS =============================
function CommandsTab({ member }) {
    const [commands, setCommands] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ command_name: '', command_code: '', category: 'Main' });

    const load = async () => {
        setLoading(true);
        const data = await api.getCommandsAdmin(member.id);
        if (data.success) setCommands(data.commands || []);
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const openAdd = () => { setEditing(null); setForm({ command_name: '', command_code: '', category: 'Main' }); setShowForm(true); };
    const openEdit = (c) => { setEditing(c); setForm({ command_name: c.command_name, command_code: c.command_code || '', category: c.category || 'Main' }); setShowForm(true); };

    const save = async (e) => {
        e.preventDefault();
        const data = editing ? await api.updateCommand(member.id, editing.id, form) : await api.addCommand(member.id, form);
        if (data.success) { setShowForm(false); load(); } else alert(data.message || 'Could not save command');
    };

    const toggleStatus = async (c) => {
        const newStatus = c.status === 'active' ? 'inactive' : 'active';
        const data = await api.updateCommand(member.id, c.id, { status: newStatus });
        if (data.success) load(); else alert(data.message || 'Could not update command');
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-gray-500">Keep this list clean so command names don't get mixed up across the app.</p>
                <button onClick={openAdd} className="btn-primary text-sm py-2 px-4">+ Add command</button>
            </div>
            {loading ? <p className="text-gray-400">Loading...</p> : (
                <div className="space-y-2">
                    {commands.map((c) => (
                        <div key={c.id} className="card flex items-center justify-between gap-3">
                            <div>
                                <div className="font-semibold text-gray-800">{c.command_name} {c.command_code && <span className="text-gray-400 font-mono text-sm">({c.command_code})</span>}</div>
                                <div className="text-xs text-gray-500">{c.category} · {c.status}</div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => openEdit(c)} className="btn-secondary text-xs py-1.5 px-3">Edit</button>
                                <button onClick={() => toggleStatus(c)} className="text-xs py-1.5 px-3 rounded-lg font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200">
                                    {c.status === 'active' ? 'Deactivate' : 'Activate'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
                    <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
                        <h2 className="text-lg font-bold text-gray-800">{editing ? 'Edit command' : 'Add command'}</h2>
                        <input className="input" placeholder="Command name (e.g. COMMAND 7, GOSHEN)" value={form.command_name} onChange={(e) => setForm({ ...form, command_name: e.target.value })} required />
                        <input className="input" placeholder="Command code (optional)" value={form.command_code} onChange={(e) => setForm({ ...form, command_code: e.target.value })} />
                        <input className="input" placeholder="Category (e.g. Main, Special)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                            <button type="submit" className="btn-primary flex-1">Save</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

// ============================= DEPARTMENTS =============================
function DepartmentsTab({ member }) {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState('');

    const load = async () => {
        setLoading(true);
        const data = await api.getDepartments(true, member.id);
        if (data.success) setDepartments(data.departments || []);
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const add = async (e) => {
        e.preventDefault();
        const data = await api.addDepartment(member.id, { name });
        if (data.success) { setShowForm(false); setName(''); load(); } else alert(data.message || 'Could not add department');
    };

    const toggleActive = async (d) => {
        const data = await api.updateDepartment(member.id, d.id, { is_active: d.is_active ? 0 : 1 });
        if (data.success) load(); else alert(data.message || 'Could not update department');
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-gray-500">Everyone at Upper Room besides GC/AGC/GS/AGS/Admin belongs to one of these.</p>
                <button onClick={() => setShowForm(true)} className="btn-primary text-sm py-2 px-4">+ Add department</button>
            </div>
            {loading ? <p className="text-gray-400">Loading...</p> : (
                <div className="space-y-2">
                    {departments.map((d) => (
                        <div key={d.id} className="card flex items-center justify-between">
                            <div className="font-semibold text-gray-800">{d.name} <span className="text-xs text-gray-400 ml-2">{d.is_active ? 'active' : 'inactive'}</span></div>
                            <button onClick={() => toggleActive(d)} className="text-xs py-1.5 px-3 rounded-lg font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200">
                                {d.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                        </div>
                    ))}
                </div>
            )}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
                    <form onSubmit={add} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-sm w-full p-6 space-y-3">
                        <h2 className="text-lg font-bold text-gray-800">Add department</h2>
                        <input className="input" placeholder="Name (e.g. Welfare)" value={name} onChange={(e) => setName(e.target.value)} required />
                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                            <button type="submit" className="btn-primary flex-1">Save</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

// ============================= DEPARTMENT HEADS =============================
function DepartmentHeadsTab({ member }) {
    const [heads, setHeads] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ department_id: '', target_member_id: '' });

    const load = async () => {
        setLoading(true);
        const [h, d, m] = await Promise.all([
            api.getDepartmentHeads(member.id),
            api.getDepartments(false, member.id),
            api.getMembers(),
        ]);
        if (h.success) setHeads(h.department_heads || []);
        if (d.success) setDepartments(d.departments || []);
        if (m.success) setMembers(m.members || []);
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const assign = async (e) => {
        e.preventDefault();
        if (!form.department_id || !form.target_member_id) return;
        const data = await api.assignDepartmentHead(member.id, form.department_id, form.target_member_id);
        if (data.success) { setShowForm(false); setForm({ department_id: '', target_member_id: '' }); load(); } else alert(data.message || 'Could not assign department head');
    };

    const revoke = async (dep) => {
        if (!confirm(`Revoke ${dep.member_name.trim()} as OC of ${dep.department_name}?`)) return;
        const data = await api.revokeDepartmentHead(member.id, dep.department_id);
        if (data.success) load(); else alert(data.message || 'Could not revoke');
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-gray-500">Only the active OC of a department reaches full-control permissions via the 'IT Admin' role (or equivalent).</p>
                <button onClick={() => setShowForm(true)} className="btn-primary text-sm py-2 px-4">+ Assign head</button>
            </div>
            {loading ? <p className="text-gray-400">Loading...</p> : (
                <div className="space-y-2">
                    {heads.filter((h) => h.is_active).map((h) => (
                        <div key={h.id} className="card flex items-center justify-between">
                            <div>
                                <div className="font-semibold text-gray-800">{h.department_name}</div>
                                <div className="text-sm text-gray-600">OC: {h.member_name.trim()}</div>
                                <div className="text-xs text-gray-400">Since {h.assigned_at}</div>
                            </div>
                            <button onClick={() => revoke(h)} className="text-xs py-1.5 px-3 rounded-lg font-semibold bg-red-100 text-red-700 hover:bg-red-200">Revoke</button>
                        </div>
                    ))}
                    {heads.filter((h) => h.is_active).length === 0 && <p className="text-gray-400 text-sm">No department heads assigned yet.</p>}
                </div>
            )}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
                    <form onSubmit={assign} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-sm w-full p-6 space-y-3">
                        <h2 className="text-lg font-bold text-gray-800">Assign department head</h2>
                        <select className="input" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} required>
                            <option value="">Select department...</option>
                            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                        <select className="input" value={form.target_member_id} onChange={(e) => setForm({ ...form, target_member_id: e.target.value })} required>
                            <option value="">Select member...</option>
                            {members.map((m) => <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.role})</option>)}
                        </select>
                        <p className="text-xs text-gray-400">If this department already has an active head, they'll be moved to history automatically.</p>
                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                            <button type="submit" className="btn-primary flex-1">Assign</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

// ============================= ROSTER =============================
function RosterTab({ member }) {
    const [periods, setPeriods] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ label: '', start_date: '', end_date: '' });
    const [selected, setSelected] = useState(null);
    const [zones, setZones] = useState([]);
    const [commands, setCommands] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [savingCell, setSavingCell] = useState(null);

    const load = async () => {
        setLoading(true);
        const data = await api.getRosterPeriods(member.id);
        if (data.success) setPeriods(data.periods || []);
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    useEffect(() => {
        if (!zones.length) api.getZones().then((d) => { if (d.success) setZones(d.zones || []); });
        if (!commands.length) api.getCommandsAdmin(member.id).then((d) => { if (d.success) setCommands((d.commands || []).filter((c) => c.status === 'active')); });
    }, []);

    const create = async (e) => {
        e.preventDefault();
        const data = await api.createRosterPeriod(member.id, form);
        if (data.success) { setShowForm(false); setForm({ label: '', start_date: '', end_date: '' }); load(); } else alert(data.message || 'Could not create period');
    };

    const openPeriod = async (p) => {
        const data = await api.getRosterPeriod(member.id, p.id);
        if (data.success) { setSelected(data.period); setAssignments(data.assignments || []); }
    };

    const sundaysBetween = (start, end) => {
        const out = [];
        let d = new Date(start + 'T00:00:00');
        while (d.getDay() !== 0) d.setDate(d.getDate() + 1); // move to first Sunday
        const endDate = new Date(end + 'T00:00:00');
        while (d <= endDate) {
            out.push(d.toISOString().slice(0, 10));
            d.setDate(d.getDate() + 7);
        }
        return out;
    };

    const cellValue = (zoneId, sunday) => assignments.find((a) => a.zone_id === zoneId && a.sunday_date === sunday);

    const saveCell = async (zoneId, sunday, commandName) => {
        if (!commandName) return;
        const key = `${zoneId}-${sunday}`;
        setSavingCell(key);
        const data = await api.saveRosterAssignment(member.id, { roster_period_id: selected.id, zone_id: zoneId, sunday_date: sunday, command_name: commandName });
        setSavingCell(null);
        if (data.success) {
            setAssignments((prev) => {
                const existing = prev.find((a) => a.zone_id === zoneId && a.sunday_date === sunday);
                if (existing) return prev.map((a) => (a === existing ? { ...a, command_name: commandName } : a));
                return [...prev, { zone_id: zoneId, sunday_date: sunday, command_name: commandName }];
            });
        } else {
            alert(data.message || 'Could not save that cell');
        }
    };

    const publish = async () => {
        if (!confirm('Publish this roster period? Alert targeting will start using it immediately.')) return;
        const data = await api.publishRosterPeriod(member.id, selected.id);
        if (data.success) { alert('Published.'); openPeriod(selected); load(); } else alert(data.message || 'Could not publish');
    };

    if (selected) {
        const sundays = sundaysBetween(selected.start_date, selected.end_date);
        return (
            <div>
                <button onClick={() => setSelected(null)} className="text-gray-400 text-sm mb-3">← All roster periods</button>
                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <h2 className="font-bold text-gray-800">{selected.label} <span className="text-xs text-gray-400 font-normal">({selected.status})</span></h2>
                    {selected.status === 'draft' && <button onClick={publish} className="btn-primary text-sm py-2 px-4">Publish roster</button>}
                </div>
                <p className="text-xs text-gray-400 mb-3">Pick the command posted at each zone for each Sunday. Saves automatically as you select.</p>
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm border-collapse">
                        <thead>
                            <tr>
                                <th className="sticky left-0 bg-gray-50 text-left p-2 border">Zone</th>
                                {sundays.map((s) => <th key={s} className="p-2 border text-center whitespace-nowrap">{s}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {zones.map((z) => (
                                <tr key={z.id}>
                                    <td className="sticky left-0 bg-white p-2 border font-medium whitespace-nowrap">{z.name}</td>
                                    {sundays.map((s) => {
                                        const cell = cellValue(z.id, s);
                                        const key = `${z.id}-${s}`;
                                        return (
                                            <td key={s} className="p-1 border">
                                                <select
                                                    disabled={selected.status !== 'draft' || savingCell === key}
                                                    className="text-xs border rounded px-1 py-1 w-28"
                                                    value={cell?.command_name || ''}
                                                    onChange={(e) => saveCell(z.id, s, e.target.value)}>
                                                    <option value="">—</option>
                                                    {commands.map((c) => <option key={c.id} value={c.command_name}>{c.command_name}</option>)}
                                                </select>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-gray-500">The historical roster was imported once from the verified spreadsheet/PDF. Create future periods here.</p>
                <button onClick={() => setShowForm(true)} className="btn-primary text-sm py-2 px-4">+ New roster period</button>
            </div>
            {loading ? <p className="text-gray-400">Loading...</p> : (
                <div className="space-y-2">
                    {periods.map((p) => (
                        <div key={p.id} onClick={() => openPeriod(p)} className="card cursor-pointer hover:shadow-lg transition flex items-center justify-between">
                            <div>
                                <div className="font-semibold text-gray-800">{p.label}</div>
                                <div className="text-xs text-gray-500">{p.start_date} → {p.end_date}</div>
                            </div>
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${p.status === 'published' ? 'bg-green-100 text-green-800' : p.status === 'draft' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-600'}`}>{p.status}</span>
                        </div>
                    ))}
                </div>
            )}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
                    <form onSubmit={create} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-sm w-full p-6 space-y-3">
                        <h2 className="text-lg font-bold text-gray-800">New roster period</h2>
                        <input className="input" placeholder="Label (e.g. Aug 2027 - Jan 2028)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
                        <label className="block text-sm font-medium text-gray-700">Start date</label>
                        <input className="input" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
                        <label className="block text-sm font-medium text-gray-700">End date</label>
                        <input className="input" type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                            <button type="submit" className="btn-primary flex-1">Create draft</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
