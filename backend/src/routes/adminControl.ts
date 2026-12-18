import express from 'express';
import axios from 'axios';
import { adminAuth, AdminAuthRequest, requireRoles } from '../middleware/adminAuth';
import {
    AppConfig,
    getOrCreateAppConfig,
    DeviceRegistration,
    PushNotificationCampaign,
    CrashReport,
    IntegrationMetric,
    AuditLog,
    AlertEvent,
} from '../models/AppControl';
import { AIRequest, UserSession, SystemLog } from '../models/Analytics';
import { User } from '../models/User';

const router = express.Router();
router.use(adminAuth);

async function recordAudit(
    req: AdminAuthRequest,
    action: string,
    module: string,
    summary: string,
    before: any = null,
    after: any = null
) {
    try {
        await AuditLog.create({
            actorId: req.adminUser?.id || null,
            actorEmail: req.adminUser?.email || 'unknown',
            actorRole: req.adminUser?.role || 'admin',
            action,
            module,
            summary,
            before,
            after,
            ip: req.ip || '',
        });
    } catch (e) {
        console.error('Failed to record audit log:', e);
    }
}

// 1. CONTROL CENTER OVERVIEW
router.get('/overview', async (req, res) => {
    try {
        const config = await getOrCreateAppConfig();
        const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

        const [
            totalDevices,
            activeDevices24h,
            platformBreakdown,
            crashes24h,
            unresolvedFatal,
            aiRequests24h,
            aiRequests30d,
            aiFailures24h,
            unackedAlerts,
            integrationMetrics,
            totalUsers,
        ] = await Promise.all([
            DeviceRegistration.countDocuments(),
            DeviceRegistration.countDocuments({ lastActiveAt: { $gte: dayAgo } }),
            DeviceRegistration.aggregate([
                { $group: { _id: '$platform', count: { $sum: 1 } } },
            ]),
            CrashReport.countDocuments({ lastOccurredAt: { $gte: dayAgo } }),
            CrashReport.countDocuments({ severity: 'fatal', resolved: false }),
            AIRequest.countDocuments({ timestamp: { $gte: dayAgo } }),
            AIRequest.countDocuments({ timestamp: { $gte: monthAgo } }),
            AIRequest.countDocuments({ timestamp: { $gte: dayAgo }, status: 'fail' }),
            AlertEvent.countDocuments({ acknowledged: false }),
            IntegrationMetric.find().lean(),
            User.countDocuments(),
        ]);

        const estimatedCost30d = Number(
            (aiRequests30d * 1.5 * ((config.aiConfig as any)?.estimatedCostPer1kTokens || 0.0006)).toFixed(2)
        );

        res.json({
            versions: config.versions,
            maintenance: config.maintenance,
            featureFlags: config.featureFlags,
            aiConfig: {
                provider: config.aiConfig?.provider,
                model: config.aiConfig?.model,
                emergencyDisabled: config.aiConfig?.emergencyDisabled,
                dailyRequestLimit: config.aiConfig?.dailyRequestLimit,
                monthlyRequestLimit: config.aiConfig?.monthlyRequestLimit,
            },
            stats: {
                totalUsers,
                totalDevices,
                activeDevices24h,
                platformBreakdown,
                crashes24h,
                unresolvedFatal,
                aiRequests24h,
                aiRequests30d,
                aiFailures24h,
                estimatedCost30d,
                unackedAlerts,
                healthyIntegrations: integrationMetrics.filter((m) => m.status === 'healthy').length,
                totalIntegrations: config.integrations?.length || 0,
            },
        });
    } catch (error) {
        console.error('Control overview error:', error);
        res.status(500).json({ message: 'Failed to load control center overview' });
    }
});

// 2. FULL CONFIG
router.get('/config', async (req, res) => {
    try {
        const config = await getOrCreateAppConfig();
        res.json(config);
    } catch (error) {
        res.status(500).json({ message: 'Failed to load configuration' });
    }
});

// 3. APP VERSION MANAGEMENT
router.put(
    '/versions',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const { platform, latestVersion, minSupportedVersion, buildNumber, minBuildNumber, forceUpdate, optionalUpdate, storeUrl, releaseNotes, activationDate } = req.body;
            if (!['android', 'ios', 'web'].includes(platform)) {
                return res.status(400).json({ message: 'Invalid platform. Expected android, ios, or web.' });
            }
            const parsedBuild = Number(buildNumber);
            const parsedMinBuild = Number(minBuildNumber);
            if (!latestVersion || !minSupportedVersion || Number.isNaN(parsedBuild) || Number.isNaN(parsedMinBuild)) {
                return res.status(400).json({ message: 'Version strings and numeric build numbers are required.' });
            }
            if (parsedMinBuild > parsedBuild) {
                return res.status(400).json({ message: 'Minimum build number cannot exceed latest build number.' });
            }

            const config = await getOrCreateAppConfig();
            const prev = JSON.parse(JSON.stringify((config.versions as any)[platform] || {}));

            (config.versions as any)[platform] = {
                latestVersion: String(latestVersion).trim(),
                minSupportedVersion: String(minSupportedVersion).trim(),
                buildNumber: parsedBuild,
                minBuildNumber: parsedMinBuild,
                forceUpdate: Boolean(forceUpdate),
                optionalUpdate: Boolean(optionalUpdate),
                storeUrl: String(storeUrl || '').trim(),
                releaseNotes: String(releaseNotes || '').trim(),
                activationDate: activationDate ? new Date(activationDate) : new Date(),
                updatedAt: new Date(),
            };

            config.versionHistory.unshift({
                platform,
                version: String(latestVersion).trim(),
                buildNumber: parsedBuild,
                minSupportedVersion: String(minSupportedVersion).trim(),
                minBuildNumber: parsedMinBuild,
                forceUpdate: Boolean(forceUpdate),
                optionalUpdate: Boolean(optionalUpdate),
                releaseNotes: String(releaseNotes || '').trim(),
                updatedBy: req.adminUser?.email || 'admin',
                createdAt: new Date(),
            });
            if (config.versionHistory.length > 50) {
                config.versionHistory = config.versionHistory.slice(0, 50) as any;
            }
            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                'UPDATE_VERSION',
                'Version Control',
                `Updated ${platform} to v${latestVersion} (build ${parsedBuild}), min build ${parsedMinBuild}, force=${Boolean(forceUpdate)}`,
                prev,
                (config.versions as any)[platform]
            );

            res.json({ versions: config.versions, versionHistory: config.versionHistory });
        } catch (error) {
            console.error('Update versions error:', error);
            res.status(500).json({ message: 'Failed to update version configuration' });
        }
    }
);

// 4. MAINTENANCE MODE & EMERGENCY CONTROLS
router.put(
    '/maintenance',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const config = await getOrCreateAppConfig();
            const prev = JSON.parse(JSON.stringify(config.maintenance || {}));
            const {
                global,
                android,
                ios,
                web,
                title,
                description,
                startTime,
                endTime,
                scheduled,
                emergencyShutdown,
                bypassEmails,
            } = req.body;

            config.maintenance = {
                global: Boolean(global),
                android: Boolean(android),
                ios: Boolean(ios),
                web: Boolean(web),
                title: String(title || 'Scheduled Maintenance'),
                description: String(description || 'We are upgrading WeekendTravellers. Please check back shortly.'),
                startTime: startTime ? new Date(startTime) : null,
                endTime: endTime ? new Date(endTime) : null,
                scheduled: Boolean(scheduled),
                emergencyShutdown: Boolean(emergencyShutdown),
                bypassEmails: Array.isArray(bypassEmails)
                    ? bypassEmails.map((e: string) => String(e).trim().toLowerCase()).filter(Boolean)
                    : [],
            };
            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                emergencyShutdown ? 'EMERGENCY_SHUTDOWN' : 'UPDATE_MAINTENANCE',
                'Maintenance Mode',
                `Updated maintenance (global=${Boolean(global)}, emergency=${Boolean(emergencyShutdown)}, android=${Boolean(android)}, ios=${Boolean(ios)}, web=${Boolean(web)})`,
                prev,
                config.maintenance
            );

            res.json({ maintenance: config.maintenance });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update maintenance settings' });
        }
    }
);

// 5. FEATURE FLAGS & KILL SWITCHES
router.put(
    '/features',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const config = await getOrCreateAppConfig();
            const prev = JSON.parse(JSON.stringify(config.featureFlags || {}));
            const allowedBoolFlags = [
                'aiItinerary',
                'destinationDiscovery',
                'weekendSearch',
                'exploreDestinations',
                'mapsLocation',
                'weatherInfo',
                'savedDestinations',
                'travelRecommendations',
                'pushNotifications',
                'externalBookingLinks',
                'ads',
                'userRegistration',
                'socialLogin',
            ];

            for (const key of allowedBoolFlags) {
                if (typeof req.body[key] === 'boolean') {
                    (config.featureFlags as any)[key] = req.body[key];
                }
            }
            if (req.body.rolloutPercentages && typeof req.body.rolloutPercentages === 'object') {
                const sanitized: Record<string, number> = {};
                for (const [k, v] of Object.entries(req.body.rolloutPercentages)) {
                    const num = Number(v);
                    if (!Number.isNaN(num)) {
                        sanitized[k] = Math.max(0, Math.min(100, num));
                    }
                }
                (config.featureFlags as any).rolloutPercentages = sanitized;
            }
            if (req.body.userOverrides && typeof req.body.userOverrides === 'object') {
                (config.featureFlags as any).userOverrides = req.body.userOverrides;
            }

            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                'UPDATE_FEATURE_FLAGS',
                'Feature Flags',
                'Updated platform feature flags / kill switches',
                prev,
                config.featureFlags
            );

            res.json({ featureFlags: config.featureFlags });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update feature flags' });
        }
    }
);

// 6. REMOTE CONFIGURATION & ROLLBACK
router.put(
    '/remote-config',
    requireRoles('super_admin', 'admin', 'marketing_manager'),
    async (req: AdminAuthRequest, res) => {
        try {
            const config = await getOrCreateAppConfig();
            const prevRemote = JSON.parse(JSON.stringify(config.remoteConfig || {}));
            const prevFlags = JSON.parse(JSON.stringify(config.featureFlags || {}));

            // Save snapshot for rollback
            config.configHistory.unshift({
                configVersion: config.remoteConfig?.configVersion || 1,
                savedBy: req.adminUser?.email || 'admin',
                note: String(req.body.note || 'Configuration update'),
                remoteConfig: prevRemote,
                featureFlags: prevFlags,
                createdAt: new Date(),
            });
            if (config.configHistory.length > 25) {
                config.configHistory = config.configHistory.slice(0, 25) as any;
            }

            const { announcement, runtimeSettings, scheduledAt } = req.body;
            if (announcement) {
                (config.remoteConfig as any).announcement = {
                    enabled: Boolean(announcement.enabled),
                    title: String(announcement.title || ''),
                    message: String(announcement.message || ''),
                    ctaText: String(announcement.ctaText || ''),
                    ctaUrl: String(announcement.ctaUrl || ''),
                    severity: ['info', 'warning', 'promo'].includes(announcement.severity)
                        ? announcement.severity
                        : 'info',
                };
            }
            if (runtimeSettings) {
                (config.remoteConfig as any).runtimeSettings = {
                    ...(config.remoteConfig?.runtimeSettings || {}),
                    ...runtimeSettings,
                    cacheTtlMinutes: Math.max(1, Number(runtimeSettings.cacheTtlMinutes || 30)),
                    maxItineraryDays: Math.min(10, Math.max(1, Number(runtimeSettings.maxItineraryDays || 4))),
                };
            }
            (config.remoteConfig as any).scheduledAt = scheduledAt ? new Date(scheduledAt) : null;
            (config.remoteConfig as any).configVersion = (config.remoteConfig?.configVersion || 1) + 1;
            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                'UPDATE_REMOTE_CONFIG',
                'Remote Configuration',
                `Published remote config v${config.remoteConfig?.configVersion}`,
                prevRemote,
                config.remoteConfig
            );

            res.json({ remoteConfig: config.remoteConfig, configHistory: config.configHistory });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update remote configuration' });
        }
    }
);

router.post(
    '/remote-config/rollback/:snapshotId',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const config = await getOrCreateAppConfig();
            const snapshot = config.configHistory.find(
                (s: any) => String(s._id) === req.params.snapshotId
            );
            if (!snapshot) {
                return res.status(404).json({ message: 'Configuration snapshot not found' });
            }

            const prev = JSON.parse(JSON.stringify(config.remoteConfig || {}));
            const nextVersion = (config.remoteConfig?.configVersion || 1) + 1;
            config.remoteConfig = {
                ...(snapshot.remoteConfig || {}),
                configVersion: nextVersion,
            };
            if (snapshot.featureFlags) {
                config.featureFlags = snapshot.featureFlags;
            }
            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                'ROLLBACK_REMOTE_CONFIG',
                'Remote Configuration',
                `Rolled back remote config to snapshot v${snapshot.configVersion} (published as v${nextVersion})`,
                prev,
                config.remoteConfig
            );

            res.json({ remoteConfig: config.remoteConfig, featureFlags: config.featureFlags });
        } catch (error) {
            res.status(500).json({ message: 'Failed to rollback configuration' });
        }
    }
);

// 7. AI MANAGEMENT & COST CONTROL
router.get('/ai/stats', async (req, res) => {
    try {
        const config = await getOrCreateAppConfig();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

        const [dailyCount, monthlyCount, failedCount, recentFailures, dailyBreakdown] = await Promise.all([
            AIRequest.countDocuments({ timestamp: { $gte: today } }),
            AIRequest.countDocuments({ timestamp: { $gte: monthAgo } }),
            AIRequest.countDocuments({ timestamp: { $gte: monthAgo }, status: 'fail' }),
            AIRequest.find({ status: 'fail' }).sort({ timestamp: -1 }).limit(10).lean(),
            AIRequest.aggregate([
                { $match: { timestamp: { $gte: monthAgo } } },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
                        requests: { $sum: 1 },
                        failures: { $sum: { $cond: [{ $eq: ['$status', 'fail'] }, 1, 0] } },
                        avgLatencyMs: { $avg: '$responseTime' },
                    },
                },
                { $sort: { _id: 1 } },
            ]),
        ]);

        const costPer1k = (config.aiConfig as any)?.estimatedCostPer1kTokens || 0.0006;
        const estimatedTokensMonthly = monthlyCount * 1500;
        const estimatedCostMonthly = Number(((estimatedTokensMonthly / 1000) * costPer1k).toFixed(2));

        res.json({
            aiConfig: config.aiConfig,
            metrics: {
                dailyCount,
                monthlyCount,
                failedCount,
                failRatePct: monthlyCount > 0 ? Number(((failedCount / monthlyCount) * 100).toFixed(2)) : 0,
                estimatedTokensMonthly,
                estimatedCostMonthly,
            },
            dailyBreakdown,
            recentFailures,
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load AI stats' });
    }
});

router.put(
    '/ai',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const config = await getOrCreateAppConfig();
            const prev = JSON.parse(JSON.stringify(config.aiConfig || {}));
            const {
                provider,
                model,
                fallbackModel,
                maxInputTokens,
                maxOutputTokens,
                dailyRequestLimit,
                monthlyRequestLimit,
                userDailyLimit,
                estimatedCostPer1kTokens,
                emergencyDisabled,
                promptTemplate,
            } = req.body;

            config.aiConfig = {
                provider: ['openai', 'gemini', 'anthropic'].includes(provider) ? provider : 'openai',
                model: String(model || 'gpt-4o-mini').trim(),
                fallbackModel: String(fallbackModel || 'gpt-3.5-turbo').trim(),
                maxInputTokens: Math.max(100, Number(maxInputTokens || 2000)),
                maxOutputTokens: Math.max(200, Number(maxOutputTokens || 3500)),
                dailyRequestLimit: Math.max(1, Number(dailyRequestLimit || 5000)),
                monthlyRequestLimit: Math.max(1, Number(monthlyRequestLimit || 100000)),
                userDailyLimit: Math.max(1, Number(userDailyLimit || 25)),
                estimatedCostPer1kTokens: Math.max(0, Number(estimatedCostPer1kTokens ?? 0.0006)),
                emergencyDisabled: Boolean(emergencyDisabled),
                promptTemplate: String(promptTemplate || config.aiConfig?.promptTemplate || ''),
            };
            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                emergencyDisabled ? 'AI_EMERGENCY_DISABLE' : 'UPDATE_AI_CONFIG',
                'AI Management',
                `Updated AI config (provider=${config.aiConfig.provider}, model=${config.aiConfig.model}, emergencyDisabled=${config.aiConfig.emergencyDisabled})`,
                prev,
                config.aiConfig
            );

            res.json({ aiConfig: config.aiConfig });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update AI configuration' });
        }
    }
);

// 8. API & THIRD-PARTY INTEGRATIONS
router.get('/integrations', async (req, res) => {
    try {
        const config = await getOrCreateAppConfig();
        const metrics = await IntegrationMetric.find().lean();
        const metricMap = new Map(metrics.map((m) => [m.provider, m]));

        const keyConfiguredMap: Record<string, boolean> = {
            openai: Boolean(process.env.OPENAI_API_KEY),
            google_maps: Boolean(process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY),
            geocoding: true,
            weather: true,
            places: Boolean(process.env.TRAVELPAYOUTS_API_TOKEN || process.env.GOOGLE_MAPS_API_KEY || true),
            pexels: Boolean(process.env.PEXELS_API_KEY),
            unsplash: Boolean(process.env.UNSPLASH_ACCESS_KEY),
            pixabay: Boolean(process.env.PIXABAY_API_KEY),
            firebase: Boolean(process.env.FCM_SERVER_KEY || process.env.FIREBASE_PROJECT_ID || true),
            google_auth: Boolean(process.env.GOOGLE_CLIENT_ID),
        };

        const combined = (config.integrations || []).map((cfg: any) => {
            const plain = typeof cfg.toObject === 'function' ? cfg.toObject() : cfg;
            const m = metricMap.get(plain.provider);
            return {
                ...plain,
                credentialsConfigured: keyConfiguredMap[plain.provider] ?? false,
                status: !plain.enabled ? 'disabled' : m?.status || 'healthy',
                lastSuccessAt: m?.lastSuccessAt || null,
                lastCheckedAt: m?.lastCheckedAt || null,
                lastError: m?.lastError || '',
                avgResponseTimeMs: m?.avgResponseTimeMs || 0,
                errorCount24h: m?.errorCount24h || 0,
                dailyUsage: m?.dailyUsage || 0,
                monthlyUsage: m?.monthlyUsage || 0,
                estimatedCostUsd: m?.estimatedCostUsd || 0,
                recentFailures: m?.recentFailures || [],
            };
        });

        res.json({ integrations: combined });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load integrations' });
    }
});

router.put(
    '/integrations',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const { provider, enabled, dailyQuota, monthlyQuota, timeoutMs, retryCount, fallbackProvider } = req.body;
            const config = await getOrCreateAppConfig();
            const item = (config.integrations || []).find((i: any) => i.provider === provider);
            if (!item) {
                return res.status(404).json({ message: 'Integration provider not found' });
            }
            const prev = JSON.parse(JSON.stringify(item));
            if (typeof enabled === 'boolean') item.enabled = enabled;
            if (dailyQuota !== undefined) item.dailyQuota = Math.max(0, Number(dailyQuota));
            if (monthlyQuota !== undefined) item.monthlyQuota = Math.max(0, Number(monthlyQuota));
            if (timeoutMs !== undefined) item.timeoutMs = Math.max(1000, Number(timeoutMs));
            if (retryCount !== undefined) item.retryCount = Math.max(0, Math.min(5, Number(retryCount)));
            if (fallbackProvider !== undefined) item.fallbackProvider = String(fallbackProvider);

            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                'UPDATE_INTEGRATION',
                'API Integrations',
                `Updated ${provider} integration (enabled=${item.enabled}, timeout=${item.timeoutMs}ms)`,
                prev,
                item
            );

            res.json({ integration: item });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update integration' });
        }
    }
);

router.post('/integrations/:provider/health-check', async (req: AdminAuthRequest, res) => {
    const { provider } = req.params;
    const start = Date.now();
    let status: 'healthy' | 'degraded' | 'down' = 'healthy';
    let lastError = '';

    try {
        if (provider === 'weather') {
            await axios.get('https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.2090&current_weather=true', { timeout: 6000 });
        } else if (provider === 'geocoding') {
            await axios.get('https://nominatim.openstreetmap.org/search?q=Manali&format=json&limit=1', {
                timeout: 6000,
                headers: { 'User-Agent': 'WeekendTravellers-HealthCheck/1.0' },
            });
        } else if (provider === 'pexels') {
            if (!process.env.PEXELS_API_KEY) throw new Error('PEXELS_API_KEY not configured');
            await axios.get('https://api.pexels.com/v1/search?query=mountains&per_page=1', {
                timeout: 6000,
                headers: { Authorization: process.env.PEXELS_API_KEY },
            });
        } else if (provider === 'openai') {
            if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY not configured');
            await axios.get('https://api.openai.com/v1/models', {
                timeout: 6000,
                headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
            });
        } else if (provider === 'unsplash') {
            if (!process.env.UNSPLASH_ACCESS_KEY) throw new Error('UNSPLASH_ACCESS_KEY not configured');
            await axios.get('https://api.unsplash.com/photos/random', {
                timeout: 6000,
                headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` },
            });
        } else if (provider === 'pixabay') {
            if (!process.env.PIXABAY_API_KEY) throw new Error('PIXABAY_API_KEY not configured');
            await axios.get(`https://pixabay.com/api/?key=${process.env.PIXABAY_API_KEY}&q=travel&per_page=3`, { timeout: 6000 });
        } else if (provider === 'google_auth') {
            if (!process.env.GOOGLE_CLIENT_ID) throw new Error('GOOGLE_CLIENT_ID not configured');
            await axios.get('https://accounts.google.com/.well-known/openid-configuration', { timeout: 6000 });
        } else {
            // google_maps, places, firebase
            await axios.get('https://www.gstatic.com/generate_204', { timeout: 5000 });
        }
    } catch (err: any) {
        status = err?.message?.includes('not configured') ? 'degraded' : 'down';
        lastError = err?.message || 'Health check failed';
    }

    const responseTimeMs = Date.now() - start;
    const update: any = {
        status,
        lastCheckedAt: new Date(),
        avgResponseTimeMs: responseTimeMs,
        lastError,
    };
    if (status === 'healthy') {
        update.lastSuccessAt = new Date();
    }

    const metric = await IntegrationMetric.findOneAndUpdate(
        { provider },
        {
            $set: update,
            ...(status !== 'healthy'
                ? {
                      $inc: { errorCount24h: 1 },
                      $push: {
                          recentFailures: {
                              $each: [{ message: lastError, timestamp: new Date() }],
                              $slice: -10,
                          },
                      },
                  }
                : {}),
        },
        { upsert: true, new: true }
    );

    if (status === 'down') {
        await AlertEvent.create({
            type: 'api_downtime',
            severity: 'critical',
            title: `${provider} integration down`,
            message: lastError || `Health check failed after ${responseTimeMs}ms`,
        });
    }

    res.json({ metric });
});

// 9. PUSH NOTIFICATION MANAGEMENT (FCM)
router.get('/notifications', async (req, res) => {
    try {
        const campaigns = await PushNotificationCampaign.find()
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();
        const fcmReadyDevices = await DeviceRegistration.countDocuments({
            notificationsEnabled: true,
            fcmToken: { $ne: '' },
        });
        res.json({
            campaigns,
            fcmConfigured: Boolean(process.env.FCM_SERVER_KEY),
            fcmReadyDevices,
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load notification campaigns' });
    }
});

router.post(
    '/notifications/send',
    requireRoles('super_admin', 'admin', 'marketing_manager'),
    async (req: AdminAuthRequest, res) => {
        try {
            const { title, body, targetPlatform = 'all', segment = 'all_users', locationTarget = '', deepLink = '', templateKey = '', category = 'announcement', scheduledAt = null } = req.body;
            if (!title || !body) {
                return res.status(400).json({ message: 'Notification title and body are required' });
            }

            const deviceQuery: any = { notificationsEnabled: true, fcmToken: { $ne: '' } };
            if (targetPlatform !== 'all') deviceQuery.platform = targetPlatform;
            if (locationTarget) {
                deviceQuery.$or = [
                    { city: { $regex: locationTarget, $options: 'i' } },
                    { country: { $regex: locationTarget, $options: 'i' } },
                ];
            }

            const targetDevices = await DeviceRegistration.find(deviceQuery).select('fcmToken').lean();
            const tokens = targetDevices.map((d) => d.fcmToken).filter(Boolean);

            let status: 'scheduled' | 'sent' | 'partial' | 'failed' = 'sent';
            let sentCount = 0;
            let deliveredCount = 0;
            let failedCount = 0;
            let failureReason = '';

            if (scheduledAt && new Date(scheduledAt) > new Date()) {
                status = 'scheduled';
            } else if (!process.env.FCM_SERVER_KEY) {
                status = 'failed';
                failureReason = 'FCM_SERVER_KEY is not configured in backend environment variables.';
            } else if (tokens.length === 0) {
                status = 'failed';
                failureReason = 'No registered devices matched the target audience with active FCM tokens.';
            } else {
                sentCount = tokens.length;
                try {
                    const fcmRes = await axios.post(
                        'https://fcm.googleapis.com/fcm/send',
                        {
                            registration_ids: tokens.slice(0, 1000),
                            notification: { title, body },
                            data: { deepLink, category },
                        },
                        {
                            headers: {
                                Authorization: `key=${process.env.FCM_SERVER_KEY}`,
                                'Content-Type': 'application/json',
                            },
                            timeout: 10000,
                        }
                    );
                    const fcmData = fcmRes.data as any;
                    deliveredCount = Number(fcmData?.success || 0);
                    failedCount = Number(fcmData?.failure || 0);
                    status = failedCount > 0 && deliveredCount > 0 ? 'partial' : deliveredCount > 0 ? 'sent' : 'failed';
                } catch (err: any) {
                    status = 'failed';
                    failedCount = tokens.length;
                    failureReason = err?.message || 'FCM dispatch failed';
                }
            }

            const campaign = await PushNotificationCampaign.create({
                title,
                body,
                targetPlatform,
                segment,
                locationTarget,
                deepLink,
                templateKey,
                category,
                scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
                status,
                sentCount,
                deliveredCount,
                failedCount,
                failureReason,
                createdBy: req.adminUser?.email || 'admin',
                sentAt: status === 'sent' || status === 'partial' ? new Date() : null,
            });

            await recordAudit(
                req,
                'SEND_NOTIFICATION',
                'Push Notifications',
                `Campaign "${title}" (${targetPlatform}) -> status=${status}, delivered=${deliveredCount}/${sentCount}`,
                null,
                campaign
            );

            res.status(201).json({ campaign });
        } catch (error) {
            res.status(500).json({ message: 'Failed to create notification campaign' });
        }
    }
);

// 10. CRASH REPORTING & ERROR MONITORING
router.get('/crashes', async (req, res) => {
    try {
        const { platform = '', severity = '', category = '', resolved = '', search = '' } = req.query;
        const query: any = {};
        if (platform) query.platform = platform;
        if (severity) query.severity = severity;
        if (category) query.category = category;
        if (resolved === 'true') query.resolved = true;
        if (resolved === 'false') query.resolved = false;
        if (search) {
            query.$or = [
                { message: { $regex: search, $options: 'i' } },
                { appVersion: { $regex: search, $options: 'i' } },
                { deviceModel: { $regex: search, $options: 'i' } },
            ];
        }

        const [reports, summaryBySeverity, summaryByPlatform] = await Promise.all([
            CrashReport.find(query).sort({ lastOccurredAt: -1 }).limit(100).lean(),
            CrashReport.aggregate([
                { $group: { _id: '$severity', count: { $sum: '$occurrenceCount' } } },
            ]),
            CrashReport.aggregate([
                { $group: { _id: '$platform', count: { $sum: '$occurrenceCount' } } },
            ]),
        ]);

        res.json({ reports, summaryBySeverity, summaryByPlatform });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load crash reports' });
    }
});

router.patch(
    '/crashes/:id/resolve',
    requireRoles('super_admin', 'admin', 'support_manager'),
    async (req: AdminAuthRequest, res) => {
        try {
            const report = await CrashReport.findByIdAndUpdate(
                req.params.id,
                { resolved: Boolean(req.body.resolved ?? true) },
                { new: true }
            );
            if (!report) return res.status(404).json({ message: 'Crash report not found' });
            await recordAudit(
                req,
                'RESOLVE_CRASH',
                'Crash Monitoring',
                `Marked crash "${report.message}" resolved=${report.resolved}`
            );
            res.json({ report });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update crash report' });
        }
    }
);

// 11. DEVICE MANAGEMENT & ANALYTICS
router.get('/devices', async (req, res) => {
    try {
        const { platform = '', search = '', limit = 100 } = req.query;
        const query: any = {};
        if (platform) query.platform = platform;
        if (search) {
            query.$or = [
                { deviceModel: { $regex: search, $options: 'i' } },
                { appVersion: { $regex: search, $options: 'i' } },
                { osVersion: { $regex: search, $options: 'i' } },
                { city: { $regex: search, $options: 'i' } },
            ];
        }

        const [devices, byPlatform, byVersion, byOs] = await Promise.all([
            DeviceRegistration.find(query)
                .populate('userId', 'name email')
                .sort({ lastActiveAt: -1 })
                .limit(Number(limit))
                .lean(),
            DeviceRegistration.aggregate([{ $group: { _id: '$platform', count: { $sum: 1 } } }]),
            DeviceRegistration.aggregate([
                { $group: { _id: { platform: '$platform', version: '$appVersion' }, count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 12 },
            ]),
            DeviceRegistration.aggregate([
                { $group: { _id: '$osVersion', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 },
            ]),
        ]);

        res.json({ devices, distributions: { byPlatform, byVersion, byOs } });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load devices' });
    }
});

// 12. AUDIT LOGS
router.get('/audit-logs', async (req, res) => {
    try {
        const { module = '', search = '', limit = 100 } = req.query;
        const query: any = {};
        if (module) query.module = module;
        if (search) {
            query.$or = [
                { summary: { $regex: search, $options: 'i' } },
                { actorEmail: { $regex: search, $options: 'i' } },
                { action: { $regex: search, $options: 'i' } },
            ];
        }
        const logs = await AuditLog.find(query).sort({ createdAt: -1 }).limit(Number(limit)).lean();
        res.json({ logs });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load audit logs' });
    }
});

// 13. GLOBAL APP SETTINGS
router.put(
    '/global-settings',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const config = await getOrCreateAppConfig();
            const prev = JSON.parse(JSON.stringify(config.globalSettings || {}));
            config.globalSettings = {
                ...(config.globalSettings || {}),
                ...req.body,
            };
            config.updatedAt = new Date();
            await config.save();

            await recordAudit(
                req,
                'UPDATE_GLOBAL_SETTINGS',
                'Global Settings',
                'Updated global application settings',
                prev,
                config.globalSettings
            );

            res.json({ globalSettings: config.globalSettings });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update global settings' });
        }
    }
);

// 14. ALERTS & MONITORING RULES
router.get('/alerts', async (req, res) => {
    try {
        const config = await getOrCreateAppConfig();
        const alerts = await AlertEvent.find().sort({ createdAt: -1 }).limit(50).lean();
        res.json({ alerts, alertRules: config.alertRules });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load alerts' });
    }
});

router.put(
    '/alerts/rules',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const config = await getOrCreateAppConfig();
            config.alertRules = {
                ...(config.alertRules || {}),
                ...req.body,
            };
            config.updatedAt = new Date();
            await config.save();
            await recordAudit(req, 'UPDATE_ALERT_RULES', 'Alerts', 'Updated monitoring alert thresholds');
            res.json({ alertRules: config.alertRules });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update alert rules' });
        }
    }
);

router.patch('/alerts/:id/ack', async (req: AdminAuthRequest, res) => {
    try {
        const alert = await AlertEvent.findByIdAndUpdate(
            req.params.id,
            { acknowledged: true, acknowledgedBy: req.adminUser?.email || 'admin' },
            { new: true }
        );
        res.json({ alert });
    } catch (error) {
        res.status(500).json({ message: 'Failed to acknowledge alert' });
    }
});

// 15. RBAC USER ROLE ASSIGNMENT
router.patch(
    '/users/:id/role',
    requireRoles('super_admin', 'admin'),
    async (req: AdminAuthRequest, res) => {
        try {
            const { role } = req.body;
            const validRoles = [
                'super_admin',
                'admin',
                'content_manager',
                'marketing_manager',
                'support_manager',
                'analyst',
                'user',
            ];
            if (!validRoles.includes(role)) {
                return res.status(400).json({ message: 'Invalid role' });
            }
            const isAdmin = role !== 'user';
            const user = await User.findByIdAndUpdate(
                req.params.id,
                { role, isAdmin },
                { new: true }
            ).select('name email role isAdmin status');

            if (!user) return res.status(404).json({ message: 'User not found' });

            await recordAudit(
                req,
                'UPDATE_USER_ROLE',
                'Security & Permissions',
                `Changed role for ${user.email} to ${role}`
            );

            res.json({ user });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update user role' });
        }
    }
);

export default router;
