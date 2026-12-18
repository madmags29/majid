'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { Sliders, Save, RotateCcw } from 'lucide-react';

export default function RemoteConfigPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [remoteConfig, setRemoteConfig] = useState<any>({
        announcement: {},
        runtimeSettings: {},
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [history, setHistory] = useState<any[]>([]);
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get('/control/config')
            .then((res) => {
                setRemoteConfig(res.data.remoteConfig || { announcement: {}, runtimeSettings: {} });
                setHistory(res.data.configHistory || []);
            })
            .catch(() => toast.error('Failed to load remote config'))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            const res = await api.put('/control/remote-config', {
                announcement: remoteConfig.announcement,
                runtimeSettings: remoteConfig.runtimeSettings,
                scheduledAt: remoteConfig.scheduledAt || null,
                note: note || 'Remote configuration update',
            });
            setRemoteConfig(res.data.remoteConfig);
            setHistory(res.data.configHistory || []);
            setNote('');
            toast.success(`Published Remote Config v${res.data.remoteConfig?.configVersion}`);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || 'Failed to publish remote config');
        } finally {
            setSaving(false);
        }
    };

    const handleRollback = async (snapshotId: string) => {
        if (!confirm('Roll back remote configuration and feature flags to this snapshot?')) return;
        try {
            const res = await api.post(`/control/remote-config/rollback/${snapshotId}`);
            setRemoteConfig(res.data.remoteConfig);
            toast.success(`Rolled back & published as v${res.data.remoteConfig?.configVersion}`);
        } catch {
            toast.error('Rollback failed');
        }
    };

    if (loading) return <div className="p-8 text-slate-400">Loading Remote Configuration...</div>;

    const ann = remoteConfig.announcement || {};
    const rt = remoteConfig.runtimeSettings || {};

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Sliders className="w-6 h-6 text-indigo-500" />
                        Remote App Configuration (v{remoteConfig.configVersion || 1})
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Update live app announcements, runtime limits, and behavior with instant rollback snapshots.
                    </p>
                </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="font-bold text-slate-900 dark:text-white">In-App & Web Announcement Banner</h2>
                        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(ann.enabled)}
                                onChange={(e) =>
                                    setRemoteConfig({
                                        ...remoteConfig,
                                        announcement: { ...ann, enabled: e.target.checked },
                                    })
                                }
                                className="w-4 h-4 accent-indigo-600"
                            />
                            Enable Announcement
                        </label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            type="text"
                            placeholder="Announcement Title"
                            value={ann.title || ''}
                            onChange={(e) =>
                                setRemoteConfig({ ...remoteConfig, announcement: { ...ann, title: e.target.value } })
                            }
                            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                        <select
                            value={ann.severity || 'info'}
                            onChange={(e) =>
                                setRemoteConfig({ ...remoteConfig, announcement: { ...ann, severity: e.target.value } })
                            }
                            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        >
                            <option value="info">Info</option>
                            <option value="promo">Promo</option>
                            <option value="warning">Warning</option>
                        </select>
                    </div>
                    <textarea
                        rows={2}
                        placeholder="Announcement Message"
                        value={ann.message || ''}
                        onChange={(e) =>
                            setRemoteConfig({ ...remoteConfig, announcement: { ...ann, message: e.target.value } })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            type="text"
                            placeholder="CTA Button Text (optional)"
                            value={ann.ctaText || ''}
                            onChange={(e) =>
                                setRemoteConfig({ ...remoteConfig, announcement: { ...ann, ctaText: e.target.value } })
                            }
                            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                        <input
                            type="text"
                            placeholder="CTA URL / Deep Link (optional)"
                            value={ann.ctaUrl || ''}
                            onChange={(e) =>
                                setRemoteConfig({ ...remoteConfig, announcement: { ...ann, ctaUrl: e.target.value } })
                            }
                            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                </div>

                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                    <h2 className="font-bold text-slate-900 dark:text-white">Runtime Settings</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Client Cache TTL (minutes)</label>
                            <input
                                type="number"
                                value={rt.cacheTtlMinutes ?? 30}
                                onChange={(e) =>
                                    setRemoteConfig({
                                        ...remoteConfig,
                                        runtimeSettings: { ...rt, cacheTtlMinutes: e.target.value },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Max Itinerary Days</label>
                            <input
                                type="number"
                                value={rt.maxItineraryDays ?? 4}
                                onChange={(e) =>
                                    setRemoteConfig({
                                        ...remoteConfig,
                                        runtimeSettings: { ...rt, maxItineraryDays: e.target.value },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Default Currency</label>
                            <input
                                type="text"
                                value={rt.defaultCurrency || 'INR'}
                                onChange={(e) =>
                                    setRemoteConfig({
                                        ...remoteConfig,
                                        runtimeSettings: { ...rt, defaultCurrency: e.target.value },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Home Banner Title</label>
                            <input
                                type="text"
                                value={rt.homeBannerTitle || ''}
                                onChange={(e) =>
                                    setRemoteConfig({
                                        ...remoteConfig,
                                        runtimeSettings: { ...rt, homeBannerTitle: e.target.value },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Home Banner Subtitle</label>
                            <input
                                type="text"
                                value={rt.homeBannerSubtitle || ''}
                                onChange={(e) =>
                                    setRemoteConfig({
                                        ...remoteConfig,
                                        runtimeSettings: { ...rt, homeBannerSubtitle: e.target.value },
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Scheduled Activation (optional)</label>
                            <input
                                type="datetime-local"
                                value={remoteConfig.scheduledAt ? String(remoteConfig.scheduledAt).slice(0, 16) : ''}
                                onChange={(e) =>
                                    setRemoteConfig({
                                        ...remoteConfig,
                                        scheduledAt: e.target.value || null,
                                    })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            />
                        </div>
                    </div>
                    <input
                        type="text"
                        placeholder="Change note (for snapshot history)"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                    >
                        <Save className="w-4 h-4" />
                        {saving ? 'Publishing...' : 'Publish Remote Configuration'}
                    </button>
                </div>
            </form>

            {/* Snapshots & Rollback */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                <h2 className="font-bold text-slate-900 dark:text-white">Configuration Snapshots & Rollback</h2>
                <div className="space-y-2">
                    {history.map((snap) => (
                        <div
                            key={snap._id}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800 flex items-center justify-between gap-4"
                        >
                            <div>
                                <p className="text-sm font-semibold">
                                    v{snap.configVersion} — {snap.note || 'Snapshot'}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Saved by {snap.savedBy} on {new Date(snap.createdAt).toLocaleString()}
                                </p>
                            </div>
                            <button
                                onClick={() => handleRollback(snap._id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-xs font-semibold"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Rollback
                            </button>
                        </div>
                    ))}
                    {history.length === 0 && (
                        <p className="text-xs text-slate-500">No snapshots yet. Publish a change to create a snapshot.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
