'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { Bug, CheckCircle2, Search } from 'lucide-react';

export default function CrashesPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [reports, setReports] = useState<any[]>([]);
    const [platform, setPlatform] = useState('');
    const [severity, setSeverity] = useState('');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await api.get('/control/crashes', {
                params: { platform, severity, search },
            });
            setReports(res.data.reports || []);
        } catch {
            toast.error('Failed to load crash reports');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [platform, severity]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const toggleResolve = async (r: any) => {
        try {
            await api.patch(`/control/crashes/${r._id}/resolve`, { resolved: !r.resolved });
            setReports((prev) => prev.map((x) => (x._id === r._id ? { ...x, resolved: !r.resolved } : x)));
            toast.success(r.resolved ? 'Reopened error' : 'Marked resolved');
        } catch {
            toast.error('Failed to update status');
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Bug className="w-6 h-6 text-rose-500" />
                    Crash Reporting & Error Monitoring
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Track mobile crashes, JS errors, API failures, and stack traces across versions.
                </p>
            </div>

            <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search error message, version, device..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadData()}
                        className="bg-transparent outline-none text-sm w-full"
                    />
                </div>
                <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm"
                >
                    <option value="">All Platforms</option>
                    <option value="android">Android</option>
                    <option value="ios">iOS</option>
                    <option value="web">Web</option>
                    <option value="backend">Backend</option>
                </select>
                <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm"
                >
                    <option value="">All Severities</option>
                    <option value="fatal">Fatal</option>
                    <option value="error">Error</option>
                    <option value="warning">Warning</option>
                </select>
                <button
                    onClick={loadData}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                >
                    Filter
                </button>
            </div>

            {loading ? (
                <div className="p-8 text-slate-400">Loading Crash Reports...</div>
            ) : (
                <div className="space-y-3">
                    {reports.map((r) => (
                        <div
                            key={r._id}
                            className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-2"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded text-xs font-bold uppercase bg-rose-500/15 text-rose-400">
                                            {r.severity}
                                        </span>
                                        <span className="text-xs font-semibold uppercase text-slate-400">
                                            {r.platform} · v{r.appVersion}
                                        </span>
                                        <span className="text-xs text-slate-500">
                                            {r.occurrenceCount} occurrences
                                        </span>
                                    </div>
                                    <p className="font-semibold text-sm text-slate-900 dark:text-white mt-1">
                                        {r.message}
                                    </p>
                                </div>
                                <button
                                    onClick={() => toggleResolve(r)}
                                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                                        r.resolved
                                            ? 'bg-emerald-500/15 text-emerald-400'
                                            : 'bg-slate-100 dark:bg-zinc-800 text-slate-300'
                                    }`}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {r.resolved ? 'Resolved' : 'Mark Resolved'}
                                </button>
                            </div>
                            {r.stack && (
                                <pre className="p-3 rounded-xl bg-slate-950 text-slate-300 text-xs overflow-x-auto max-h-36">
                                    {r.stack}
                                </pre>
                            )}
                        </div>
                    ))}
                    {reports.length === 0 && (
                        <div className="p-8 text-center text-slate-500 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                            No crash reports matching filters.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
