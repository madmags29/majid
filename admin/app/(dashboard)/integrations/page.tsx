'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { Plug, Activity } from 'lucide-react';

export default function IntegrationsPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [integrations, setIntegrations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [checking, setChecking] = useState<string | null>(null);

    const loadData = async () => {
        try {
            const res = await api.get('/control/integrations');
            setIntegrations(res.data.integrations || []);
        } catch {
            toast.error('Failed to load API integrations');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const toggleEnabled = async (item: any) => {
        try {
            await api.put('/control/integrations', { provider: item.provider, enabled: !item.enabled });
            toast.success(`${item.label} ${!item.enabled ? 'enabled' : 'disabled'}`);
            loadData();
        } catch {
            toast.error('Failed to update integration');
        }
    };

    const runHealthCheck = async (provider: string) => {
        try {
            setChecking(provider);
            const res = await api.post(`/control/integrations/${provider}/health-check`);
            const status = res.data.metric?.status;
            toast[status === 'healthy' ? 'success' : 'warning'](
                `${provider}: ${status} (${res.data.metric?.avgResponseTimeMs}ms)`
            );
            loadData();
        } catch {
            toast.error(`Health check failed for ${provider}`);
        } finally {
            setChecking(null);
        }
    };

    if (loading) return <div className="p-8 text-slate-400">Loading API Integrations...</div>;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Plug className="w-6 h-6 text-indigo-500" />
                    API & Third-Party Integration Monitor
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Monitor live API health, latency, quotas, credentials status, and enable/disable providers securely.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {integrations.map((item) => (
                    <div
                        key={item.provider}
                        className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="font-bold text-slate-900 dark:text-white">{item.label}</h3>
                                <p className="text-xs text-slate-500">
                                    Provider: {item.provider} · Credentials: {item.credentialsConfigured ? 'Present' : 'Missing'}
                                </p>
                            </div>
                            <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                    item.status === 'healthy'
                                        ? 'bg-emerald-500/15 text-emerald-400'
                                        : item.status === 'degraded'
                                        ? 'bg-amber-500/15 text-amber-400'
                                        : 'bg-rose-500/15 text-rose-400'
                                }`}
                            >
                                {item.status}
                            </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950">
                                <p className="text-slate-500">Latency</p>
                                <p className="font-bold mt-0.5">{item.avgResponseTimeMs || 0} ms</p>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950">
                                <p className="text-slate-500">Errors (24h)</p>
                                <p className="font-bold mt-0.5">{item.errorCount24h || 0}</p>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950">
                                <p className="text-slate-500">Timeout</p>
                                <p className="font-bold mt-0.5">{item.timeoutMs} ms</p>
                            </div>
                        </div>

                        {item.lastError && (
                            <p className="text-xs text-rose-400 truncate">Last error: {item.lastError}</p>
                        )}

                        <div className="flex items-center justify-between pt-1">
                            <button
                                onClick={() => runHealthCheck(item.provider)}
                                disabled={checking === item.provider}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                            >
                                <Activity className="w-3.5 h-3.5" />
                                {checking === item.provider ? 'Checking...' : 'Run Health Check'}
                            </button>
                            <button
                                onClick={() => toggleEnabled(item)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                                    item.enabled
                                        ? 'border-emerald-500/30 text-emerald-400'
                                        : 'border-rose-500/30 text-rose-400'
                                }`}
                            >
                                {item.enabled ? 'Enabled' : 'Disabled'}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
