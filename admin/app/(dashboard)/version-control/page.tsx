'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { GitBranch, Save, History } from 'lucide-react';

type Platform = 'android' | 'ios' | 'web';

export default function VersionControlPage() {
    const [activePlatform, setActivePlatform] = useState<Platform>('android');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [versions, setVersions] = useState<Record<Platform, any>>({
        android: {},
        ios: {},
        web: {},
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get('/control/config')
            .then((res) => {
                setVersions(res.data.versions || { android: {}, ios: {}, web: {} });
                setHistory(res.data.versionHistory || []);
            })
            .catch(() => toast.error('Failed to load version config'))
            .finally(() => setLoading(false));
    }, []);

    const current = versions[activePlatform] || {};

    const updateField = (field: string, value: unknown) => {
        setVersions((prev) => ({
            ...prev,
            [activePlatform]: {
                ...prev[activePlatform],
                [field]: value,
            },
        }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            const res = await api.put('/control/versions', {
                platform: activePlatform,
                latestVersion: current.latestVersion,
                minSupportedVersion: current.minSupportedVersion,
                buildNumber: Number(current.buildNumber),
                minBuildNumber: Number(current.minBuildNumber),
                forceUpdate: Boolean(current.forceUpdate),
                optionalUpdate: Boolean(current.optionalUpdate),
                storeUrl: current.storeUrl,
                releaseNotes: current.releaseNotes,
                activationDate: current.activationDate,
            });
            setVersions(res.data.versions);
            setHistory(res.data.versionHistory || []);
            toast.success(`${activePlatform.toUpperCase()} version configuration saved`);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || 'Failed to save version config');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-slate-400">Loading Version Control...</div>;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <GitBranch className="w-6 h-6 text-indigo-500" />
                    App Version & Force Update Control
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Manage minimum supported builds, force updates, optional prompts, store URLs, and release notes.
                </p>
            </div>

            <div className="flex gap-2">
                {(['android', 'ios', 'web'] as Platform[]).map((p) => (
                    <button
                        key={p}
                        onClick={() => setActivePlatform(p)}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold uppercase transition ${
                            activePlatform === p
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-zinc-800'
                        }`}
                    >
                        {p}
                    </button>
                ))}
            </div>

            <form
                onSubmit={handleSave}
                className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-6"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Latest Available Version</label>
                        <input
                            type="text"
                            value={current.latestVersion || ''}
                            onChange={(e) => updateField('latestVersion', e.target.value)}
                            placeholder="1.0.3"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Latest Build / Version Code</label>
                        <input
                            type="number"
                            value={current.buildNumber ?? 1}
                            onChange={(e) => updateField('buildNumber', e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Minimum Supported Version</label>
                        <input
                            type="text"
                            value={current.minSupportedVersion || ''}
                            onChange={(e) => updateField('minSupportedVersion', e.target.value)}
                            placeholder="1.0.0"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Minimum Supported Build Number</label>
                        <input
                            type="number"
                            value={current.minBuildNumber ?? 1}
                            onChange={(e) => updateField('minBuildNumber', e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                            required
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Store Listing / Redirect URL</label>
                    <input
                        type="url"
                        value={current.storeUrl || ''}
                        onChange={(e) => updateField('storeUrl', e.target.value)}
                        placeholder="https://play.google.com/store/apps/details?id=com.weekendtravellers"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Release Notes</label>
                    <textarea
                        rows={3}
                        value={current.releaseNotes || ''}
                        onChange={(e) => updateField('releaseNotes', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                </div>

                <div className="flex flex-wrap gap-6">
                    <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                        <input
                            type="checkbox"
                            checked={Boolean(current.forceUpdate)}
                            onChange={(e) => updateField('forceUpdate', e.target.checked)}
                            className="w-4 h-4 rounded accent-rose-600"
                        />
                        <span>Force Update (Block older builds)</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                        <input
                            type="checkbox"
                            checked={Boolean(current.optionalUpdate)}
                            onChange={(e) => updateField('optionalUpdate', e.target.checked)}
                            className="w-4 h-4 rounded accent-indigo-600"
                        />
                        <span>Optional Update Prompt (Dismissible)</span>
                    </label>
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : `Save ${activePlatform.toUpperCase()} Version`}
                </button>
            </form>

            {/* Version History */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <History className="w-5 h-5 text-indigo-400" />
                    Version Release History
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-zinc-800">
                            <tr>
                                <th className="py-2 pr-4">Platform</th>
                                <th className="py-2 pr-4">Version</th>
                                <th className="py-2 pr-4">Min Supported</th>
                                <th className="py-2 pr-4">Force</th>
                                <th className="py-2 pr-4">Updated By</th>
                                <th className="py-2">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-zinc-800">
                            {history.map((h, i) => (
                                <tr key={h._id || i}>
                                    <td className="py-2.5 pr-4 uppercase font-semibold text-xs">{h.platform}</td>
                                    <td className="py-2.5 pr-4">v{h.version} (Build {h.buildNumber})</td>
                                    <td className="py-2.5 pr-4">v{h.minSupportedVersion} (Build {h.minBuildNumber})</td>
                                    <td className="py-2.5 pr-4">{h.forceUpdate ? 'Yes' : 'No'}</td>
                                    <td className="py-2.5 pr-4 text-xs text-slate-500">{h.updatedBy}</td>
                                    <td className="py-2.5 text-xs text-slate-500">
                                        {h.createdAt ? new Date(h.createdAt).toLocaleString() : '-'}
                                    </td>
                                </tr>
                            ))}
                            {history.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="py-4 text-center text-slate-500 text-xs">
                                        No version changes recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
