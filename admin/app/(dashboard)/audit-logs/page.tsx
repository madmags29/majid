'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { FileClock, Search } from 'lucide-react';

export default function AuditLogsPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [logs, setLogs] = useState<any[]>([]);
    const [search, setSearch] = useState('');
    const [moduleFilter, setModuleFilter] = useState('');
    const [loading, setLoading] = useState(true);

    const loadLogs = async () => {
        try {
            setLoading(true);
            const res = await api.get('/control/audit-logs', {
                params: { module: moduleFilter, search },
            });
            setLogs(res.data.logs || []);
        } catch {
            toast.error('Failed to load audit logs');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLogs();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [moduleFilter]);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileClock className="w-6 h-6 text-indigo-500" />
                    Configuration & Admin Audit Logs
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Immutable history of version updates, feature flag toggles, maintenance changes, and permission updates.
                </p>
            </div>

            <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search summary, actor email, action..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadLogs()}
                        className="bg-transparent outline-none text-sm w-full"
                    />
                </div>
                <select
                    value={moduleFilter}
                    onChange={(e) => setModuleFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm"
                >
                    <option value="">All Modules</option>
                    <option value="Version Control">Version Control</option>
                    <option value="Maintenance Mode">Maintenance Mode</option>
                    <option value="Feature Flags">Feature Flags</option>
                    <option value="Remote Configuration">Remote Configuration</option>
                    <option value="AI Management">AI Management</option>
                    <option value="API Integrations">API Integrations</option>
                    <option value="Push Notifications">Push Notifications</option>
                    <option value="Security & Permissions">Security & Permissions</option>
                    <option value="Global Settings">Global Settings</option>
                </select>
                <button onClick={loadLogs} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                    Search
                </button>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
                {loading ? (
                    <p className="text-slate-400 text-sm">Loading audit logs...</p>
                ) : (
                    logs.map((l) => (
                        <div
                            key={l._id}
                            className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                            <div>
                                <div className="flex items-center gap-2 text-xs">
                                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 font-semibold">
                                        {l.module}
                                    </span>
                                    <span className="font-mono text-slate-400">{l.action}</span>
                                </div>
                                <p className="text-sm font-medium text-slate-900 dark:text-white mt-1">{l.summary}</p>
                            </div>
                            <div className="text-xs text-slate-500 sm:text-right shrink-0">
                                <p>{l.actorEmail} ({l.actorRole})</p>
                                <p>{new Date(l.createdAt).toLocaleString()}</p>
                            </div>
                        </div>
                    ))
                )}
                {!loading && logs.length === 0 && (
                    <p className="text-sm text-slate-500 text-center py-6">No audit logs recorded yet.</p>
                )}
            </div>
        </div>
    );
}
