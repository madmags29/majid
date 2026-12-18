'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { Wrench, ShieldAlert, Save } from 'lucide-react';

export default function MaintenancePage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [maint, setMaint] = useState<any>({
        global: false,
        android: false,
        ios: false,
        web: false,
        title: 'Scheduled Maintenance',
        description: '',
        scheduled: false,
        emergencyShutdown: false,
        bypassEmails: [],
    });
    const [bypassText, setBypassText] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get('/control/config')
            .then((res) => {
                const m = res.data.maintenance || {};
                setMaint(m);
                setBypassText((m.bypassEmails || []).join(', '));
            })
            .catch(() => toast.error('Failed to load maintenance settings'))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            const bypassEmails = bypassText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
            const res = await api.put('/control/maintenance', { ...maint, bypassEmails });
            setMaint(res.data.maintenance);
            toast.success('Maintenance configuration saved');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || 'Failed to save maintenance config');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-slate-400">Loading Maintenance Controls...</div>;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Wrench className="w-6 h-6 text-indigo-500" />
                    Maintenance Mode & Emergency Shutdown
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Control platform-wide or per-platform maintenance screens, schedules, and admin bypass.
                </p>
            </div>

            <form
                onSubmit={handleSave}
                className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-6"
            >
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <ShieldAlert className="w-6 h-6 text-rose-500" />
                        <div>
                            <p className="font-bold text-rose-400 text-sm">Emergency Shutdown Switch</p>
                            <p className="text-xs text-rose-300/80">Immediately blocks Android, iOS, and Web client access.</p>
                        </div>
                    </div>
                    <input
                        type="checkbox"
                        checked={Boolean(maint.emergencyShutdown)}
                        onChange={(e) => setMaint({ ...maint, emergencyShutdown: e.target.checked })}
                        className="w-5 h-5 accent-rose-600 cursor-pointer"
                    />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { key: 'global', label: 'Global Maintenance' },
                        { key: 'android', label: 'Android Maintenance' },
                        { key: 'ios', label: 'iOS Maintenance' },
                        { key: 'web', label: 'Web Maintenance' },
                    ].map((item) => (
                        <label
                            key={item.key}
                            className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-between cursor-pointer"
                        >
                            <span className="text-sm font-semibold">{item.label}</span>
                            <input
                                type="checkbox"
                                checked={Boolean(maint[item.key])}
                                onChange={(e) => setMaint({ ...maint, [item.key]: e.target.checked })}
                                className="w-4 h-4 accent-indigo-600"
                            />
                        </label>
                    ))}
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Maintenance Title</label>
                        <input
                            type="text"
                            value={maint.title || ''}
                            onChange={(e) => setMaint({ ...maint, title: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Maintenance Message</label>
                        <textarea
                            rows={3}
                            value={maint.description || ''}
                            onChange={(e) => setMaint({ ...maint, description: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                            Admin Bypass Emails (comma-separated)
                        </label>
                        <input
                            type="text"
                            value={bypassText}
                            onChange={(e) => setBypassText(e.target.value)}
                            placeholder="admin@weekendtravellers.com, qa@weekendtravellers.com"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-3">
                        <label className="flex items-center gap-2.5 text-sm font-semibold cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(maint.scheduled)}
                                onChange={(e) => setMaint({ ...maint, scheduled: e.target.checked })}
                                className="w-4 h-4 accent-indigo-600"
                            />
                            <span>Enable Scheduled Maintenance Window</span>
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">Start Time</label>
                                <input
                                    type="datetime-local"
                                    value={maint.startTime ? String(maint.startTime).slice(0, 16) : ''}
                                    onChange={(e) => setMaint({ ...maint, startTime: e.target.value || null })}
                                    className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">End Time</label>
                                <input
                                    type="datetime-local"
                                    value={maint.endTime ? String(maint.endTime).slice(0, 16) : ''}
                                    onChange={(e) => setMaint({ ...maint, endTime: e.target.value || null })}
                                    className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Maintenance Settings'}
                </button>
            </form>
        </div>
    );
}
