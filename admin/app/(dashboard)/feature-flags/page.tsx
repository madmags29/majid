'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { toast } from 'sonner';
import { ToggleRight, Save } from 'lucide-react';

const FLAG_META: { key: string; label: string; desc: string }[] = [
    { key: 'aiItinerary', label: 'AI Itinerary Generation', desc: 'Master kill switch for AI-generated weekend itineraries' },
    { key: 'destinationDiscovery', label: 'Destination Discovery', desc: 'Curated destination discovery feeds and highlights' },
    { key: 'weekendSearch', label: 'Weekend Getaway Search', desc: 'Primary destination search and route planner' },
    { key: 'exploreDestinations', label: 'Explore Destinations', desc: 'Explore directory and destination detail pages' },
    { key: 'mapsLocation', label: 'Maps & Location', desc: 'Interactive maps, origin detection, and route pins' },
    { key: 'weatherInfo', label: 'Weather Information', desc: 'Live weather widgets and seasonal forecasts' },
    { key: 'savedDestinations', label: 'Saved Destinations & Trips', desc: 'User bookmarks and saved itinerary sync' },
    { key: 'travelRecommendations', label: 'Travel Recommendations', desc: 'Dynamic destination suggestions and seasonal picks' },
    { key: 'pushNotifications', label: 'Push Notifications', desc: 'FCM push notification delivery and prompts' },
    { key: 'externalBookingLinks', label: 'External Booking Links', desc: 'Hotel, flight, and partner booking links' },
    { key: 'ads', label: 'Advertisements', desc: 'AdSense / ad unit rendering across web & app' },
    { key: 'userRegistration', label: 'User Registration', desc: 'Allow new account sign-ups' },
    { key: 'socialLogin', label: 'Social Login (Google / Gmail)', desc: 'Google OAuth & Gmail sign-in flow' },
];

export default function FeatureFlagsPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [flags, setFlags] = useState<any>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get('/control/config')
            .then((res) => setFlags(res.data.featureFlags || {}))
            .catch(() => toast.error('Failed to load feature flags'))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async () => {
        try {
            setSaving(true);
            const res = await api.put('/control/features', flags);
            setFlags(res.data.featureFlags);
            toast.success('Feature flags & kill switches updated');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || 'Failed to update feature flags');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-slate-400">Loading Feature Flags...</div>;

    const rollouts = flags.rolloutPercentages || {};

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <ToggleRight className="w-6 h-6 text-indigo-500" />
                        Feature Flags & Kill Switches
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Enable, disable, or gradually roll out features across Android, iOS, and Web without an app release.
                    </p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save All Flags'}
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {FLAG_META.map((item) => {
                    const enabled = flags[item.key] !== false;
                    const pct = rollouts[item.key] ?? 100;
                    return (
                        <div
                            key={item.key}
                            className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{item.label}</h3>
                                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFlags({ ...flags, [item.key]: !enabled })}
                                    className={`px-3 py-1 rounded-full text-xs font-bold transition shrink-0 ${
                                        enabled
                                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                    }`}
                                >
                                    {enabled ? 'ENABLED' : 'KILLED'}
                                </button>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500">
                                <span>Rollout: {pct}%</span>
                                <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    step={5}
                                    value={pct}
                                    onChange={(e) =>
                                        setFlags({
                                            ...flags,
                                            rolloutPercentages: {
                                                ...rollouts,
                                                [item.key]: Number(e.target.value),
                                            },
                                        })
                                    }
                                    className="flex-1 accent-indigo-600"
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
