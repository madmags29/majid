'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { TabletSmartphone, Search } from 'lucide-react';

export default function DevicesPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [devices, setDevices] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [dist, setDist] = useState<any>({ byPlatform: [], byVersion: [], byOs: [] });
    const [platform, setPlatform] = useState('');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await api.get('/control/devices', { params: { platform, search } });
            setDevices(res.data.devices || []);
            setDist(res.data.distributions || { byPlatform: [], byVersion: [], byOs: [] });
        } catch {
            toast.error('Failed to load devices');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [platform]);

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <TabletSmartphone className="w-6 h-6 text-indigo-500" />
                    Device Management & Distribution
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Inspect registered Android, iOS, and Web devices, installed versions, OS distribution, and FCM status.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase text-slate-500">By Platform</h3>
                    {(dist.byPlatform as Array<{ _id: string; count: number }> || []).map((p) => (
                        <div key={p._id} className="flex justify-between text-sm">
                            <span className="uppercase font-medium">{p._id}</span>
                            <span className="font-bold">{p.count}</span>
                        </div>
                    ))}
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase text-slate-500">By App Version</h3>
                    {(dist.byVersion as Array<{ _id?: { platform?: string; version?: string }; count: number }> || []).slice(0, 5).map((v, idx: number) => (
                        <div key={idx} className="flex justify-between text-sm">
                            <span>{v._id?.platform} v{v._id?.version}</span>
                            <span className="font-bold">{v.count}</span>
                        </div>
                    ))}
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase text-slate-500">By OS Version</h3>
                    {(dist.byOs as Array<{ _id?: string; count: number }> || []).slice(0, 5).map((o, idx: number) => (
                        <div key={idx} className="flex justify-between text-sm">
                            <span>{o._id || 'Unknown'}</span>
                            <span className="font-bold">{o.count}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search model, version, OS, city..."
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
                </select>
                <button onClick={loadData} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                    Search
                </button>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 overflow-x-auto">
                {loading ? (
                    <p className="text-slate-400 text-sm">Loading devices...</p>
                ) : (
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-zinc-800">
                            <tr>
                                <th className="py-2 pr-4">Platform</th>
                                <th className="py-2 pr-4">Model / OS</th>
                                <th className="py-2 pr-4">App Version</th>
                                <th className="py-2 pr-4">User</th>
                                <th className="py-2 pr-4">FCM</th>
                                <th className="py-2">Last Active</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-zinc-800">
                            {devices.map((d) => (
                                <tr key={d._id}>
                                    <td className="py-2.5 pr-4 uppercase font-semibold text-xs">{d.platform}</td>
                                    <td className="py-2.5 pr-4">
                                        {d.deviceModel || 'Device'} <span className="text-xs text-slate-500">({d.osVersion || '-'})</span>
                                    </td>
                                    <td className="py-2.5 pr-4">v{d.appVersion} (#{d.buildNumber})</td>
                                    <td className="py-2.5 pr-4 text-xs text-slate-400">
                                        {d.userId?.email || 'Guest'}
                                    </td>
                                    <td className="py-2.5 pr-4 text-xs">
                                        {d.fcmToken ? 'Ready' : 'No token'}
                                    </td>
                                    <td className="py-2.5 text-xs text-slate-500">
                                        {new Date(d.lastActiveAt).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                            {devices.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="py-6 text-center text-slate-500 text-xs">
                                        No registered devices found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
