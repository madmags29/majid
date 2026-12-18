import express from 'express';
import {
    AppConfig,
    getOrCreateAppConfig,
    DeviceRegistration,
    CrashReport,
    PushNotificationCampaign,
    AlertEvent,
} from '../models/AppControl';
import { User } from '../models/User';

const router = express.Router();

function compareSemver(a: string, b: string): number {
    const pa = (a || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = (b || '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
        if ((pa[i] || 0) < (pb[i] || 0)) return -1;
        if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    }
    return 0;
}

function deterministicBucket(seed: string): number {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return hash % 100;
}

// GET /api/app/bootstrap?platform=android&version=1.0.3&build=4&deviceId=...&email=...
router.get('/bootstrap', async (req, res) => {
    try {
        const platformRaw = String(req.query.platform || 'web').toLowerCase();
        const platform: 'android' | 'ios' | 'web' =
            platformRaw === 'android' || platformRaw === 'ios' ? platformRaw : 'web';
        const installedVersion = String(req.query.version || '1.0.0');
        const installedBuild = req.query.build !== undefined ? Number(req.query.build) : NaN;
        const deviceId = String(req.query.deviceId || 'anonymous');
        const userEmail = String(req.query.email || '').trim().toLowerCase();

        const config = await getOrCreateAppConfig();
        const platformVersion = (config.versions as any)?.[platform] || {};

        // 1. Version & Update Evaluation
        const minBuild = Number(platformVersion.minBuildNumber || 1);
        const latestBuild = Number(platformVersion.buildNumber || 1);
        const minVer = String(platformVersion.minSupportedVersion || '1.0.0');
        const latestVer = String(platformVersion.latestVersion || '1.0.0');

        const belowMin = !Number.isNaN(installedBuild)
            ? installedBuild < minBuild
            : compareSemver(installedVersion, minVer) < 0;

        const belowLatest = !Number.isNaN(installedBuild)
            ? installedBuild < latestBuild
            : compareSemver(installedVersion, latestVer) < 0;

        let updateStatus: 'none' | 'optional' | 'force' = 'none';
        if (belowMin || (platformVersion.forceUpdate && belowLatest)) {
            updateStatus = 'force';
        } else if (belowLatest && platformVersion.optionalUpdate) {
            updateStatus = 'optional';
        }

        // 2. Maintenance Evaluation
        const maint = config.maintenance || ({} as any);
        const now = new Date();
        const inScheduledWindow = Boolean(
            maint.scheduled &&
                maint.startTime &&
                maint.endTime &&
                now >= new Date(maint.startTime) &&
                now <= new Date(maint.endTime)
        );
        const isBypassed =
            Boolean(userEmail) &&
            Array.isArray(maint.bypassEmails) &&
            maint.bypassEmails.map((e: string) => e.toLowerCase()).includes(userEmail);

        const maintenanceActive =
            !isBypassed &&
            Boolean(
                maint.emergencyShutdown ||
                    maint.global ||
                    maint[platform] ||
                    inScheduledWindow
            );

        // 3. Feature Flags Evaluation (with rollout % & user overrides)
        const rawFlags: Record<string, any> =
            typeof (config.featureFlags as any)?.toObject === 'function'
                ? (config.featureFlags as any).toObject()
                : { ...(config.featureFlags || {}) };

        const rolloutPercentages = (rawFlags.rolloutPercentages || {}) as Record<string, number>;
        const userOverrides = (rawFlags.userOverrides || {}) as Record<string, Record<string, boolean>>;
        delete rawFlags.rolloutPercentages;
        delete rawFlags.userOverrides;

        const evaluatedFlags: Record<string, boolean> = {};
        for (const [flagKey, flagVal] of Object.entries(rawFlags)) {
            if (typeof flagVal !== 'boolean') continue;
            let enabled = flagVal;
            if (enabled && rolloutPercentages[flagKey] !== undefined && rolloutPercentages[flagKey] < 100) {
                const pct = Math.max(0, Math.min(100, Number(rolloutPercentages[flagKey])));
                enabled = deterministicBucket(`${deviceId}:${flagKey}`) < pct;
            }
            if (userEmail && userOverrides[userEmail] && typeof userOverrides[userEmail][flagKey] === 'boolean') {
                enabled = userOverrides[userEmail][flagKey];
            }
            evaluatedFlags[flagKey] = enabled;
        }

        // 4. Remote Config & Announcement
        const remote = config.remoteConfig || ({} as any);
        const scheduledAt = remote.scheduledAt ? new Date(remote.scheduledAt) : null;
        const announcement =
            remote.announcement?.enabled && (!scheduledAt || now >= scheduledAt)
                ? remote.announcement
                : { enabled: false };

        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
        res.json({
            platform,
            configVersion: remote.configVersion || 1,
            fetchedAt: now.toISOString(),
            versionControl: {
                updateStatus,
                latestVersion: latestVer,
                minSupportedVersion: minVer,
                latestBuildNumber: latestBuild,
                minBuildNumber: minBuild,
                forceUpdate: Boolean(platformVersion.forceUpdate),
                optionalUpdate: Boolean(platformVersion.optionalUpdate),
                storeUrl: platformVersion.storeUrl || '',
                releaseNotes: platformVersion.releaseNotes || '',
            },
            maintenance: {
                active: maintenanceActive,
                emergencyShutdown: Boolean(maint.emergencyShutdown),
                title: maint.title || 'Scheduled Maintenance',
                description:
                    maint.description ||
                    'We are upgrading WeekendTravellers. Please check back shortly.',
                startTime: maint.startTime || null,
                endTime: maint.endTime || null,
            },
            featureFlags: evaluatedFlags,
            remoteConfig: {
                announcement,
                runtimeSettings: remote.runtimeSettings || {},
            },
            globalSettings: config.globalSettings || {},
        });
    } catch (error) {
        console.error('Bootstrap config error:', error);
        res.status(500).json({ message: 'Failed to load app configuration' });
    }
});

// POST /api/app/device/register
router.post('/device/register', async (req, res) => {
    try {
        const {
            deviceId,
            userId,
            platform,
            appVersion,
            buildNumber,
            osVersion,
            deviceModel,
            fcmToken,
            notificationsEnabled,
            locationConsent,
            city,
            country,
        } = req.body;

        if (!deviceId || !platform || !['android', 'ios', 'web'].includes(platform)) {
            return res.status(400).json({ message: 'Valid deviceId and platform are required' });
        }

        const updatePayload: any = {
            platform,
            appVersion: appVersion || '1.0.0',
            buildNumber: Number(buildNumber) || 1,
            osVersion: osVersion || '',
            deviceModel: deviceModel || '',
            lastActiveAt: new Date(),
        };

        if (userId) updatePayload.userId = userId;
        if (typeof fcmToken === 'string') updatePayload.fcmToken = fcmToken;
        if (typeof notificationsEnabled === 'boolean') updatePayload.notificationsEnabled = notificationsEnabled;
        if (typeof locationConsent === 'boolean') updatePayload.locationConsent = locationConsent;
        if (typeof city === 'string') updatePayload.city = city;
        if (typeof country === 'string') updatePayload.country = country;

        const device = await DeviceRegistration.findOneAndUpdate(
            { deviceId },
            { $set: updatePayload, $setOnInsert: { createdAt: new Date() } },
            { upsert: true, new: true }
        );

        if (userId) {
            await User.findByIdAndUpdate(userId, {
                $set: {
                    platform,
                    appVersion: appVersion || '1.0.0',
                    device: deviceModel || platform,
                    lastActive: new Date(),
                },
            }).catch(() => null);
        }

        res.json({ success: true, deviceId: device.deviceId });
    } catch (error) {
        console.error('Device registration error:', error);
        res.status(500).json({ message: 'Failed to register device' });
    }
});

// POST /api/app/crash-report
router.post('/crash-report', async (req, res) => {
    try {
        const {
            message,
            stack = '',
            severity = 'error',
            platform = 'android',
            appVersion = 'unknown',
            buildNumber = 0,
            deviceModel = '',
            osVersion = '',
            category = 'other',
            context = {},
        } = req.body;

        if (!message) {
            return res.status(400).json({ message: 'Error message is required' });
        }

        const existing = await CrashReport.findOne({
            message: String(message).slice(0, 300),
            platform,
            appVersion,
            resolved: false,
        });

        let report;
        if (existing) {
            existing.occurrenceCount += 1;
            existing.lastOccurredAt = new Date();
            if (stack) existing.stack = String(stack).slice(0, 4000);
            report = await existing.save();
        } else {
            report = await CrashReport.create({
                message: String(message).slice(0, 300),
                stack: String(stack).slice(0, 4000),
                severity: ['fatal', 'error', 'warning'].includes(severity) ? severity : 'error',
                platform: ['android', 'ios', 'web', 'backend'].includes(platform) ? platform : 'android',
                appVersion,
                buildNumber: Number(buildNumber) || 0,
                deviceModel,
                osVersion,
                category,
                context,
            });
        }

        // Check crash spike threshold
        const config = await AppConfig.findOne({ key: 'primary' }).lean();
        const threshold = (config as any)?.alertRules?.crashSpikeThreshold || 25;
        if (report.occurrenceCount === threshold) {
            await AlertEvent.create({
                type: 'crash_spike',
                severity: 'critical',
                title: `Crash spike detected on ${platform} (${appVersion})`,
                message: `"${report.message}" reached ${report.occurrenceCount} occurrences.`,
            });
        }

        res.status(201).json({ success: true, id: report._id });
    } catch (error) {
        console.error('Crash report error:', error);
        res.status(500).json({ message: 'Failed to record crash report' });
    }
});

// POST /api/app/notification/click/:campaignId
router.post('/notification/click/:campaignId', async (req, res) => {
    try {
        await PushNotificationCampaign.findByIdAndUpdate(req.params.campaignId, {
            $inc: { clickCount: 1 },
        });
        res.json({ success: true });
    } catch {
        res.status(500).json({ message: 'Failed to record click' });
    }
});

export default router;
