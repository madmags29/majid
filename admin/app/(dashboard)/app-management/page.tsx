'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../../../lib/api';
import { toast } from 'sonner';
import {
    Smartphone,
    Globe,
    AlertTriangle,
    CheckCircle2,
    ShieldAlert,
    Bot,
    Plug,
    GitBranch,
    ToggleRight,
    Wrench,
    Bell,
    RefreshCw,
} from 'lucide-react';

export default function AppManagementPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [overview, setOverview] = useState<any>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [alerts, setAlerts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            setLoading(true);
            const [ovRes, alRes] = await Promise.all([
                api.get('/control/overview'),
                api.get('/control/alerts'),
            ]);
            setOverview(ovRes.data);
            setAlerts(alRes.data.alerts || []);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || 'Failed to load App Management overview');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleAck = async (id: string) => {
        try {
            await api.patch(`/control/alerts/${id}/ack`);
            setAlerts((prev) => prev.map((a) => (a._id === id ? { ...a, acknowledged: true } : a)));
            toast.success('Alert acknowledged');
        } catch {
            toast.error('Failed to acknowledge alert');
        }
    };

    if (loading) {
        return <div className="p-8 text-slate-400">Loading App Control Center...</div>;
    }

    const versions = overview?.versions || {};
    const maint = overview?.maintenance || {};
    const stats = overview?.stats || {};
    const flags = overview?.featureFlags || {};
    const enabledFlagsCount = Object.entries(flags).filter(([, v]) => v === true).length;

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        App Management & Control Center
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
                        Centralized operational control for Android, iOS, and Web applications.
                    </p>
                </div>
                <button
                    onClick={loadData}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
                >
                    <RefreshCw className="w-4 h-4" />
                    Refresh Status
                </button>
            </div>

            {(maint.global || maint.emergencyShutdown || maint.android || maint.ios || maint.web) && (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <ShieldAlert className="w-6 h-6 text-rose-500 shrink-0" />
                        <div>
                            <p className="font-bold text-rose-400">
                                {maint.emergencyShutdown ? 'EMERGENCY SHUTDOWN ACTIVE' : 'Maintenance Mode Active'}
                            </p>
                            <p className="text-xs text-rose-300/80">
                                Global: {String(Boolean(maint.global))} · Android: {String(Boolean(maint.android))} · iOS: {String(Boolean(maint.ios))} · Web: {String(Boolean(maint.web))}
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/maintenance"
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    >
                        Manage Maintenance
                    </Link>
                </div>
            )}

            {/* Platform Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(['android', 'ios', 'web'] as const).map((plat) => {
                    const v = versions[plat] || {};
                    const devCount = (stats.platformBreakdown as Array<{ _id: string; count: number }> | undefined)?.find((p) => p._id === plat)?.count || 0;
                    return (
                        <div
                            key={plat}
                            className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                                        {plat === 'web' ? <Globe className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-900 dark:text-white uppercase text-sm">
                                            {plat}
                                        </h3>
                                        <p className="text-xs text-slate-500">{devCount} registered devices</p>
                                    </div>
                                </div>
                                <span
                                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                        maint[plat] || maint.global
                                            ? 'bg-rose-500/10 text-rose-400'
                                            : 'bg-emerald-500/10 text-emerald-400'
                                    }`}
                                >
                                    {maint[plat] || maint.global ? 'Maintenance' : 'Operational'}
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950">
                                    <p className="text-slate-500">Latest Version</p>
                                    <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                                        v{v.latestVersion || '1.0.0'} (Build {v.buildNumber || 1})
                                    </p>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950">
                                    <p className="text-slate-500">Min Supported</p>
                                    <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                                        v{v.minSupportedVersion || '1.0.0'} (Build {v.minBuildNumber || 1})
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between text-xs pt-1">
                                <span className={v.forceUpdate ? 'text-amber-400 font-semibold' : 'text-slate-500'}>
                                    Force Update: {v.forceUpdate ? 'ON' : 'OFF'}
                                </span>
                                <Link href="/version-control" className="text-indigo-400 hover:underline font-medium">
                                    Configure →
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* KPI Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500">Active Devices (24h)</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.activeDevices24h || 0}</p>
                    <p className="text-xs text-slate-500 mt-1">of {stats.totalDevices || 0} total</p>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500">Feature Flags Enabled</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{enabledFlagsCount}</p>
                    <Link href="/feature-flags" className="text-xs text-indigo-400 hover:underline mt-1 inline-block">
                        Manage Kill Switches
                    </Link>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500">Crashes (24h) / Fatal</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                        {stats.crashes24h || 0} / <span className="text-rose-400">{stats.unresolvedFatal || 0}</span>
                    </p>
                    <Link href="/crashes" className="text-xs text-indigo-400 hover:underline mt-1 inline-block">
                        Inspect Crashes
                    </Link>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500">AI Requests (30d) / Est. Cost</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                        {stats.aiRequests30d || 0} · ${stats.estimatedCost30d || 0}
                    </p>
                    <Link href="/ai" className="text-xs text-indigo-400 hover:underline mt-1 inline-block">
                        AI Cost Control
                    </Link>
                </div>
            </div>

            {/* Quick Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                    { label: 'Version Control', href: '/version-control', icon: GitBranch },
                    { label: 'Feature Flags', href: '/feature-flags', icon: ToggleRight },
                    { label: 'Maintenance', href: '/maintenance', icon: Wrench },
                    { label: 'Push Campaigns', href: '/notifications', icon: Bell },
                    { label: 'AI Control', href: '/ai', icon: Bot },
                    { label: 'API Health', href: '/integrations', icon: Plug },
                ].map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-indigo-500/50 flex flex-col items-center gap-2 text-center transition"
                    >
                        <item.icon className="w-5 h-5 text-indigo-400" />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
                    </Link>
                ))}
            </div>

            {/* Recent Alerts */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-amber-400" />
                        System Alerts ({stats.unackedAlerts || 0} unacknowledged)
                    </h2>
                    <Link href="/crashes" className="text-xs text-indigo-400 hover:underline">
                        View Crash Monitoring
                    </Link>
                </div>
                {alerts.length === 0 ? (
                    <p className="text-sm text-slate-500 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        No active system alerts recorded.
                    </p>
                ) : (
                    <div className="space-y-2">
                        {alerts.slice(0, 8).map((a) => (
                            <div
                                key={a._id}
                                className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800 flex items-center justify-between gap-4"
                            >
                                <div>
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{a.title}</p>
                                    <p className="text-xs text-slate-500">{a.message}</p>
                                </div>
                                {!a.acknowledged ? (
                                    <button
                                        onClick={() => handleAck(a._id)}
                                        className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shrink-0"
                                    >
                                        Acknowledge
                                    </button>
                                ) : (
                                    <span className="text-xs text-emerald-500 font-medium shrink-0">Acknowledged</span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
