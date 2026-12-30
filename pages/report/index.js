import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../../services/api';

// PUBLIC page -- no login required. Reached via the QR code printed at
// each zone (e.g. /report?zone=LOC-7 or /report?zone=GATE-A). Deliberately
// kept as light as possible: a theft just happened, the reporter is
// stressed and probably on a weak signal near the gate.
export default function ReportTheft() {
    const router = useRouter();
    const { zone } = router.query;

    const [zoneInfo, setZoneInfo] = useState(null);
    const [zoneNotFound, setZoneNotFound] = useState(false);
    const [allZones, setAllZones] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    const [form, setForm] = useState({
        zone_code: '',
        time_noticed: '',
        phone_brand: '',
        phone_model: '',
        phone_colour: '',
        description: '',
        reporter_name: '',
        callback_phone: '',
        website: '', // honeypot -- left empty by real humans, hidden via CSS below
    });

    useEffect(() => {
        if (!router.isReady) return;
        const code = typeof zone === 'string' ? zone : '';
        setForm((f) => ({ ...f, zone_code: code }));
        const loadAllZones = () => api.getZones().then((d) => {
            if (d.success) setAllZones(d.zones || []);
        }).catch(() => {});

        if (code) {
            api.getZones(code).then((data) => {
                if (data.success && data.zone) {
                    setZoneInfo(data.zone);
                } else {
                    setZoneNotFound(true);
                    loadAllZones();
                }
            }).catch(() => { setZoneNotFound(true); loadAllZones(); });
        } else {
            // Opened without a QR code -- let the reporter pick the zone
            loadAllZones();
        }
    }, [router.isReady, zone]);

    const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!form.zone_code.trim()) {
            setError('Please select the zone where the phone was taken.');
            return;
        }
        if (!form.callback_phone.trim()) {
            setError('Please enter a phone number we can reach you on.');
            return;
        }

        setSubmitting(true);
        try {
            const data = await api.submitTheftReport(form);
            if (data.success) {
                setResult(data);
            } else {
                setError(data.message || 'Could not submit your report. Please try again or find a steward nearby.');
            }
        } catch (err) {
            setError('Network error. If this keeps happening, please find a steward nearby.');
        } finally {
            setSubmitting(false);
        }
    };

    if (result) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="card max-w-md w-full text-center">
                    <div className="text-5xl mb-3">✅</div>
                    <h1 className="text-xl font-bold text-gray-800 mb-2">Report received</h1>
                    <p className="text-gray-600 mb-4">Stewards near you and at the exit gates have been alerted. Keep this reference number:</p>
                    <div className="bg-red-50 border-2 border-red-200 rounded-lg py-3 px-4 mb-4">
                        <span className="text-2xl font-mono font-bold text-primary">{result.reference_code}</span>
                    </div>
                    <p className="text-sm text-gray-500">A steward may contact you on the number you provided. If you have found the phone or it has been returned, please tell any FTSSU steward and mention this reference number.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4">
            <div className="max-w-md mx-auto">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold text-primary">Phone Theft Report</h1>
                    <p className="text-gray-600 text-sm mt-1">Faith Tabernacle Security Service Unit</p>
                </div>

                {zoneNotFound && (
                    <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm rounded-lg p-3 mb-4">
                        We couldn't recognise that QR code -- please pick your area below so stewards there can be alerted.
                    </div>
                )}

                <form onSubmit={handleSubmit} className="card space-y-4">
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">{error}</div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Where did this happen? *</label>
                        {zoneInfo ? (
                            <div className="input bg-gray-100 text-gray-700">{zoneInfo.name} ({zoneInfo.code})</div>
                        ) : (
                            <select className="input" value={form.zone_code} onChange={update('zone_code')} required>
                                <option value="">Select the area...</option>
                                {allZones.map((z) => <option key={z.code} value={z.code}>{z.name}</option>)}
                            </select>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">When did you notice it was gone?</label>
                        <input className="input" value={form.time_noticed} onChange={update('time_noticed')} placeholder="e.g. During offering, around 11:40am" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Phone brand</label>
                            <input className="input" value={form.phone_brand} onChange={update('phone_brand')} placeholder="e.g. Tecno" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
                            <input className="input" value={form.phone_model} onChange={update('phone_model')} placeholder="e.g. Camon 20" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Colour</label>
                        <input className="input" value={form.phone_colour} onChange={update('phone_colour')} placeholder="e.g. Black" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Anything else that helps identify it?</label>
                        <textarea className="input" rows={3} value={form.description} onChange={update('description')} placeholder="Case colour, cracked screen, stickers, lock screen photo, etc." />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
                        <input className="input" value={form.reporter_name} onChange={update('reporter_name')} placeholder="Optional, but helps stewards find you" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone number we can reach you on *</label>
                        <input className="input" type="tel" value={form.callback_phone} onChange={update('callback_phone')} placeholder="e.g. 080XXXXXXXX" required />
                    </div>

                    {/* Honeypot field -- hidden from real users via CSS, not display:none (bots fill display:none fields too, less often this) */}
                    <div style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
                        <label htmlFor="website">Website</label>
                        <input id="website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={update('website')} />
                    </div>

                    <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-50">
                        {submitting ? 'Submitting...' : 'Submit Report'}
                    </button>

                    <p className="text-xs text-gray-400 text-center">Submitting this report alerts FTSSU stewards immediately. False reports may be investigated.</p>
                </form>
            </div>
        </div>
    );
}
