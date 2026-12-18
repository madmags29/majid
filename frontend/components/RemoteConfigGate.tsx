'use client';

import { useEffect, useState } from 'react';
import { API_URL } from '@/lib/config';
import { X, Wrench, Megaphone } from 'lucide-react';

interface BootstrapConfig {
  configVersion?: number;
  maintenance?: {
    active?: boolean;
    emergencyShutdown?: boolean;
    title?: string;
    description?: string;
  };
  featureFlags?: Record<string, boolean>;
  remoteConfig?: {
    announcement?: {
      enabled?: boolean;
      title?: string;
      message?: string;
      ctaText?: string;
      ctaUrl?: string;
      severity?: string;
    };
    runtimeSettings?: Record<string, unknown>;
  };
}

const CACHE_KEY = 'wt_remote_config_v1';

export default function RemoteConfigGate() {
  const [config, setConfig] = useState<BootstrapConfig | null>(null);
  const [dismissedAnnouncement, setDismissedAnnouncement] = useState(false);

  useEffect(() => {
    const fetchBootstrap = async () => {
      let fallbackConfig: BootstrapConfig | null = null;
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          fallbackConfig = JSON.parse(cached);
        }
      } catch {
        // Ignore cache read error
      }

      try {
        let email = '';
        try {
          const userStr = localStorage.getItem('user');
          if (userStr) email = JSON.parse(userStr)?.email || '';
        } catch {
          // Ignore
        }

        const res = await fetch(
          `${API_URL}/api/app/bootstrap?platform=web&version=2.0.0&build=10&email=${encodeURIComponent(email)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) {
          if (fallbackConfig) setConfig(fallbackConfig);
          return;
        }
        const data: BootstrapConfig = await res.json();
        setConfig(data);
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        (window as unknown as { __WT_REMOTE_CONFIG__?: BootstrapConfig }).__WT_REMOTE_CONFIG__ = data;
      } catch {
        if (fallbackConfig) {
          setConfig(fallbackConfig);
          (window as unknown as { __WT_REMOTE_CONFIG__?: BootstrapConfig }).__WT_REMOTE_CONFIG__ = fallbackConfig;
        }
      }
    };

    fetchBootstrap();
  }, []);

  if (config?.maintenance?.active) {
    return (
      <div className="fixed inset-0 z-[9998] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full rounded-3xl bg-slate-900 border border-slate-800 p-8 space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            {config.maintenance.title || 'Scheduled Maintenance'}
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {config.maintenance.description ||
              'We are upgrading WeekendTravellers to improve your experience. Please check back shortly.'}
          </p>
        </div>
      </div>
    );
  }

  const ann = config?.remoteConfig?.announcement;
  if (!ann?.enabled || dismissedAnnouncement || (!ann.title && !ann.message)) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-[9000] max-w-sm w-[calc(100%-2rem)] rounded-2xl bg-slate-900/95 backdrop-blur-md border border-indigo-500/30 p-4 shadow-2xl text-slate-100">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
          <Megaphone className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          {ann.title && <p className="text-sm font-bold text-white">{ann.title}</p>}
          {ann.message && <p className="text-xs text-slate-300 mt-0.5">{ann.message}</p>}
          {ann.ctaText && ann.ctaUrl && (
            <a
              href={ann.ctaUrl}
              className="inline-block mt-2 text-xs font-semibold text-indigo-300 hover:text-indigo-200 underline"
            >
              {ann.ctaText} →
            </a>
          )}
        </div>
        <button
          onClick={() => setDismissedAnnouncement(true)}
          aria-label="Dismiss announcement"
          className="text-slate-400 hover:text-white p-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
