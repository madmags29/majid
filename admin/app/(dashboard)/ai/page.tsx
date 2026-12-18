'use client';

import { useState, useEffect } from 'react';
import { Bot, AlertCircle, Clock, ShieldAlert, Save, DollarSign } from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import api from '../../../lib/api';
import { toast } from 'sonner';

export default function AIMonitoringPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [aiConfig, setAiConfig] = useState<any>({});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [metrics, setMetrics] = useState<any>({});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [dailyBreakdown, setDailyBreakdown] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [recentFailures, setRecentFailures] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get('/control/ai/stats')
            .then((res) => {
                setAiConfig(res.data.aiConfig || {});
                setMetrics(res.data.metrics || {});
                setDailyBreakdown(res.data.dailyBreakdown || []);
                setRecentFailures(res.data.recentFailures || []);
            })
            .catch(() => toast.error('Failed to load AI management & cost stats'))
            .finally(() => setIsLoading(false));
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            const res = await api.put('/control/ai', aiConfig);
            setAiConfig(res.data.aiConfig);
            toast.success('AI configuration & limits saved');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || 'Failed to save AI config');
        } finally {
            setSaving(false);
        }
    };

    if (isLoading) return <div className="p-8 text-slate-400">Loading AI Management...</div>;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Bot className="w-6 h-6 text-indigo-500" />
                    AI Management, Limits & Cost Control
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Control AI providers, token budgets, daily/monthly quotas, prompt templates, and emergency kill switch.
                </p>
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Today / 30d Requests</p>
                    <p className="text-2xl font-bold mt-1">{metrics.dailyCount || 0} / {metrics.monthlyCount || 0}</p>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> Failure Rate</p>
                    <p className="text-2xl font-bold mt-1">{metrics.failRatePct || 0}%</p>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500">Est. Tokens (30d)</p>
                    <p className="text-2xl font-bold mt-1">{(metrics.estimatedTokensMonthly || 0).toLocaleString()}</p>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <p className="text-xs text-slate-500 flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> Est. Cost (30d)</p>
                    <p className="text-2xl font-bold mt-1">${metrics.estimatedCostMonthly || 0}</p>
                </div>
            </div>

            {/* Configuration Form */}
            <form onSubmit={handleSave} className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-5">
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <ShieldAlert className="w-5 h-5 text-rose-500" />
                        <div>
                            <p className="font-bold text-rose-400 text-sm">Emergency AI Disable Switch</p>
                            <p className="text-xs text-rose-300/80">Immediately blocks new AI itinerary generation requests on the backend.</p>
                        </div>
                    </div>
                    <input
                        type="checkbox"
                        checked={Boolean(aiConfig.emergencyDisabled)}
                        onChange={(e) => setAiConfig({ ...aiConfig, emergencyDisabled: e.target.checked })}
                        className="w-5 h-5 accent-rose-600 cursor-pointer"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">AI Provider</label>
                        <select
                            value={aiConfig.provider || 'openai'}
                            onChange={(e) => setAiConfig({ ...aiConfig, provider: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        >
                            <option value="openai">OpenAI</option>
                            <option value="gemini">Google Gemini</option>
                            <option value="anthropic">Anthropic Claude</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Primary Model</label>
                        <input
                            type="text"
                            value={aiConfig.model || 'gpt-4o-mini'}
                            onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Fallback Model</label>
                        <input
                            type="text"
                            value={aiConfig.fallbackModel || 'gpt-3.5-turbo'}
                            onChange={(e) => setAiConfig({ ...aiConfig, fallbackModel: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Max Input Tokens</label>
                        <input
                            type="number"
                            value={aiConfig.maxInputTokens ?? 2000}
                            onChange={(e) => setAiConfig({ ...aiConfig, maxInputTokens: Number(e.target.value) })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Max Output Tokens</label>
                        <input
                            type="number"
                            value={aiConfig.maxOutputTokens ?? 3500}
                            onChange={(e) => setAiConfig({ ...aiConfig, maxOutputTokens: Number(e.target.value) })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Daily Request Limit</label>
                        <input
                            type="number"
                            value={aiConfig.dailyRequestLimit ?? 5000}
                            onChange={(e) => setAiConfig({ ...aiConfig, dailyRequestLimit: Number(e.target.value) })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs text-slate-500 mb-1">System Prompt Template</label>
                    <textarea
                        rows={3}
                        value={aiConfig.promptTemplate || ''}
                        onChange={(e) => setAiConfig({ ...aiConfig, promptTemplate: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm"
                    />
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save AI Settings'}
                </button>
            </form>

            {/* Request Volume Chart */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <h2 className="font-bold text-slate-900 dark:text-white mb-4">30-Day AI Request Volume</h2>
                <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dailyBreakdown}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                            <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Area type="monotone" dataKey="requests" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {recentFailures.length > 0 && (
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-2">
                    <h2 className="font-bold text-rose-400">Recent AI Failures</h2>
                    {(recentFailures as Array<{ _id: string; prompt: string; error: string; timestamp: string }>).map((f) => (
                        <div key={f._id} className="text-xs p-2.5 rounded-lg bg-rose-500/10 text-rose-300">
                            {f.prompt} — {f.error} ({new Date(f.timestamp).toLocaleString()})
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
