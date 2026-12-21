'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { Bell, Send, AlertCircle } from 'lucide-react';

const TEMPLATES = [
    { key: 'weekend_suggestion', title: 'Long Weekend Escape Ideas', body: 'Discover top 2-3 day hill & beach getaways under ₹8,000 near you.', category: 'weekend_suggestion' },
    { key: 'new_destination', title: 'New Destination Guide Live', body: 'Explore our updated guide with verified routes, timings, and interactive maps.', category: 'new_destination' },
    { key: 'new_feature', title: 'New App Feature Available', body: 'Sync your saved weekend itineraries across Android and Web seamlessly.', category: 'new_feature' },
];

export default function NotificationsPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [fcmConfigured, setFcmConfigured] = useState(false);
    const [fcmMode, setFcmMode] = useState<'http_v1' | 'legacy' | 'none'>('none');
    const [fcmReadyDevices, setFcmReadyDevices] = useState(0);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);

    const [form, setForm] = useState({
        title: '',
        body: '',
        targetPlatform: 'all',
        locationTarget: '',
        deepLink: '/explore',
        category: 'announcement',
        scheduledAt: '',
    });

    const loadData = async () => {
        try {
            const res = await api.get('/control/notifications');
            setCampaigns(res.data.campaigns || []);
            setFcmConfigured(Boolean(res.data.fcmConfigured));
            setFcmMode(res.data.fcmMode || 'none');
            setFcmReadyDevices(res.data.fcmReadyDevices || 0);
        } catch {
            toast.error('Failed to load notification campaigns');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSending(true);
            const res = await api.post('/control/notifications/send', {
                ...form,
                scheduledAt: form.scheduledAt || null,
            });
            setCampaigns((prev) => [res.data.campaign, ...prev]);
            if (res.data.campaign.status === 'failed') {
                toast.warning(res.data.campaign.failureReason || 'Campaign recorded as failed');
            } else {
                toast.success(`Notification campaign ${res.data.campaign.status}`);
            }
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || 'Failed to send notification');
        } finally {
            setSending(false);
        }
    };

    if (loading) return <div className="p-8 text-slate-400">Loading Push Notifications...</div>;

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Bell className="w-6 h-6 text-indigo-500" />
                        Push Notification Management (FCM)
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {fcmReadyDevices} opted-in devices with active FCM tokens · FCM Mode: {fcmConfigured ? (fcmMode === 'http_v1' ? 'HTTP v1 (Service Account)' : 'Legacy Server Key') : 'Not Configured'}
                    </p>
                </div>
            </div>

            {!fcmConfigured && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-3 text-sm text-amber-300">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>
                        Set <code>FIREBASE_SERVICE_ACCOUNT_JSON</code> (or <code>FIREBASE_PROJECT_ID</code> + <code>FIREBASE_CLIENT_EMAIL</code> + <code>FIREBASE_PRIVATE_KEY</code>) in backend environment variables to enable FCM HTTP v1 delivery.
                    </span>
                </div>
            )}

            {/* Quick Templates */}
            <div className="flex flex-wrap gap-2">
                {TEMPLATES.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setForm({ ...form, title: t.title, body: t.body, category: t.category })}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-semibold hover:border-indigo-500"
                    >
                        Use Template: {t.title}
                    </button>
                ))}
            </div>

            <form
                onSubmit={handleSend}
                className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4"
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input
                        type="text"
                        placeholder="Notification Title"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        required
                        className="md:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                    <select
                        value={form.targetPlatform}
                        onChange={(e) => setForm({ ...form, targetPlatform: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    >
                        <option value="all">All Platforms</option>
                        <option value="android">Android Only</option>
                        <option value="ios">iOS Only</option>
                        <option value="web">Web Only</option>
                    </select>
                </div>

                <textarea
                    rows={3}
                    placeholder="Notification Body"
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                />

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    >
                        <option value="announcement">Announcement</option>
                        <option value="new_destination">New Destination</option>
                        <option value="weekend_suggestion">Weekend Suggestion</option>
                        <option value="travel_inspiration">Travel Inspiration</option>
                        <option value="new_feature">New App Feature</option>
                        <option value="promo">Promotional</option>
                    </select>
                    <input
                        type="text"
                        placeholder="Location Target (e.g. Delhi)"
                        value={form.locationTarget}
                        onChange={(e) => setForm({ ...form, locationTarget: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                    <input
                        type="text"
                        placeholder="Deep Link (e.g. /explore/manali)"
                        value={form.deepLink}
                        onChange={(e) => setForm({ ...form, deepLink: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                    <input
                        type="datetime-local"
                        value={form.scheduledAt}
                        onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                </div>

                <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                    <Send className="w-4 h-4" />
                    {sending ? 'Dispatching...' : form.scheduledAt ? 'Schedule Campaign' : 'Send Push Notification'}
                </button>
            </form>

            {/* History */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-4">
                <h2 className="font-bold text-slate-900 dark:text-white">Campaign History</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-zinc-800">
                            <tr>
                                <th className="py-2 pr-4">Title</th>
                                <th className="py-2 pr-4">Platform</th>
                                <th className="py-2 pr-4">Status</th>
                                <th className="py-2 pr-4">Delivered / Sent</th>
                                <th className="py-2 pr-4">Clicks</th>
                                <th className="py-2">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-zinc-800">
                            {campaigns.map((c) => (
                                <tr key={c._id}>
                                    <td className="py-2.5 pr-4">
                                        <p className="font-semibold">{c.title}</p>
                                        {c.failureReason && <p className="text-xs text-rose-400">{c.failureReason}</p>}
                                    </td>
                                    <td className="py-2.5 pr-4 uppercase text-xs">{c.targetPlatform}</td>
                                    <td className="py-2.5 pr-4">
                                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-zinc-800">
                                            {c.status}
                                        </span>
                                    </td>
                                    <td className="py-2.5 pr-4">{c.deliveredCount} / {c.sentCount}</td>
                                    <td className="py-2.5 pr-4">{c.clickCount || 0}</td>
                                    <td className="py-2.5 text-xs text-slate-500">{new Date(c.createdAt).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
