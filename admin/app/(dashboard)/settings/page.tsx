'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { Settings, Save } from 'lucide-react';

export default function GlobalSettingsPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [settings, setSettings] = useState<any>({});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [alertRules, setAlertRules] = useState<any>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get('/control/config')
            .then((res) => {
                setSettings(res.data.globalSettings || {});
                setAlertRules(res.data.alertRules || {});
            })
            .catch(() => toast.error('Failed to load global settings'))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            await Promise.all([
                api.put('/control/global-settings', settings),
                api.put('/control/alerts/rules', alertRules),
            ]);
            toast.success('Global settings and alert rules saved');
        } catch {
            toast.error('Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-slate-400">Loading Global Settings...</div>;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Settings className="w-6 h-6 text-indigo-500" />
                    Global App Settings & Alert Rules
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Centralize app branding, support links, legal URLs, currency/language defaults, and automated alert thresholds.
                </p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                    <h2 className="font-bold text-slate-900 dark:text-white">Application Identity & Legal</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">App Name</label>
                            <input
                                type="text"
                                value={settings.appName || ''}
                                onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">App Logo URL</label>
                            <input
                                type="text"
                                value={settings.appLogoUrl || ''}
                                onChange={(e) => setSettings({ ...settings, appLogoUrl: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Support Email</label>
                            <input
                                type="email"
                                value={settings.supportEmail || ''}
                                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Support Contact URL</label>
                            <input
                                type="text"
                                value={settings.supportContact || ''}
                                onChange={(e) => setSettings({ ...settings, supportContact: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Privacy Policy URL</label>
                            <input
                                type="text"
                                value={settings.privacyPolicyUrl || ''}
                                onChange={(e) => setSettings({ ...settings, privacyPolicyUrl: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Terms & Conditions URL</label>
                            <input
                                type="text"
                                value={settings.termsUrl || ''}
                                onChange={(e) => setSettings({ ...settings, termsUrl: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Default Language</label>
                            <input
                                type="text"
                                value={settings.defaultLanguage || 'en'}
                                onChange={(e) => setSettings({ ...settings, defaultLanguage: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Default Currency</label>
                            <input
                                type="text"
                                value={settings.defaultCurrency || 'INR'}
                                onChange={(e) => setSettings({ ...settings, defaultCurrency: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Default Origin City</label>
                            <input
                                type="text"
                                value={settings.locationSettings?.defaultOriginCity || 'New Delhi'}
                                onChange={(e) =>
                                    setSettings({
                                        ...settings,
                                        locationSettings: {
                                            ...(settings.locationSettings || {}),
                                            defaultOriginCity: e.target.value,
                                        },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Default Trip Days</label>
                            <input
                                type="number"
                                min={1}
                                max={7}
                                value={settings.defaultTravelSettings?.defaultDays ?? 3}
                                onChange={(e) =>
                                    setSettings({
                                        ...settings,
                                        defaultTravelSettings: {
                                            ...(settings.defaultTravelSettings || {}),
                                            defaultDays: Number(e.target.value),
                                        },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Default Budget Tier</label>
                            <select
                                value={settings.defaultTravelSettings?.defaultBudgetTier || 'mid'}
                                onChange={(e) =>
                                    setSettings({
                                        ...settings,
                                        defaultTravelSettings: {
                                            ...(settings.defaultTravelSettings || {}),
                                            defaultBudgetTier: e.target.value,
                                        },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            >
                                <option value="budget">Budget</option>
                                <option value="mid">Balanced / Mid-Range</option>
                                <option value="luxury">Premium</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-6 pt-2">
                            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={settings.locationSettings?.autoDetectOrigin !== false}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            locationSettings: {
                                                ...(settings.locationSettings || {}),
                                                autoDetectOrigin: e.target.checked,
                                            },
                                        })
                                    }
                                    className="w-4 h-4 accent-indigo-600"
                                />
                                Auto-detect Origin City
                            </label>
                            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={settings.notificationPreferences?.allowMarketing !== false}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            notificationPreferences: {
                                                ...(settings.notificationPreferences || {}),
                                                allowMarketing: e.target.checked,
                                            },
                                        })
                                    }
                                    className="w-4 h-4 accent-indigo-600"
                                />
                                Allow Marketing Push
                            </label>
                        </div>
                    </div>
                </div>

                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                    <h2 className="font-bold text-slate-900 dark:text-white">Automated Monitoring & Alert Thresholds</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Crash Spike Threshold</label>
                            <input
                                type="number"
                                value={alertRules.crashSpikeThreshold ?? 25}
                                onChange={(e) => setAlertRules({ ...alertRules, crashSpikeThreshold: Number(e.target.value) })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">AI Quota Alert (%)</label>
                            <input
                                type="number"
                                value={alertRules.aiQuotaThresholdPct ?? 80}
                                onChange={(e) => setAlertRules({ ...alertRules, aiQuotaThresholdPct: Number(e.target.value) })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">High Response Time (ms)</label>
                            <input
                                type="number"
                                value={alertRules.highResponseTimeMs ?? 4000}
                                onChange={(e) => setAlertRules({ ...alertRules, highResponseTimeMs: Number(e.target.value) })}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Global Settings'}
                </button>
            </form>
        </div>
    );
}
