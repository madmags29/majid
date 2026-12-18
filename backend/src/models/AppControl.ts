import mongoose, { Schema } from 'mongoose';

const platformVersionSchema = new Schema(
    {
        latestVersion: { type: String, required: true, default: '1.0.3' },
        minSupportedVersion: { type: String, required: true, default: '1.0.0' },
        buildNumber: { type: Number, required: true, default: 4 },
        minBuildNumber: { type: Number, required: true, default: 1 },
        forceUpdate: { type: Boolean, default: false },
        optionalUpdate: { type: Boolean, default: true },
        storeUrl: { type: String, default: '' },
        releaseNotes: { type: String, default: '' },
        activationDate: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
    },
    { _id: false }
);

const versionHistoryEntrySchema = new Schema(
    {
        platform: { type: String, enum: ['android', 'ios', 'web'], required: true },
        version: { type: String, required: true },
        buildNumber: { type: Number, required: true },
        minSupportedVersion: { type: String, required: true },
        minBuildNumber: { type: Number, required: true },
        forceUpdate: { type: Boolean, default: false },
        optionalUpdate: { type: Boolean, default: true },
        releaseNotes: { type: String, default: '' },
        updatedBy: { type: String, default: 'system' },
        createdAt: { type: Date, default: Date.now },
    },
    { _id: true }
);

const integrationConfigSchema = new Schema(
    {
        provider: { type: String, required: true },
        label: { type: String, required: true },
        category: { type: String, default: 'api' },
        enabled: { type: Boolean, default: true },
        dailyQuota: { type: Number, default: 10000 },
        monthlyQuota: { type: Number, default: 300000 },
        timeoutMs: { type: Number, default: 15000 },
        retryCount: { type: Number, default: 2 },
        fallbackProvider: { type: String, default: '' },
    },
    { _id: false }
);

const configSnapshotSchema = new Schema(
    {
        configVersion: { type: Number, required: true },
        savedBy: { type: String, default: 'system' },
        note: { type: String, default: '' },
        remoteConfig: { type: Schema.Types.Mixed, required: true },
        featureFlags: { type: Schema.Types.Mixed, required: true },
        createdAt: { type: Date, default: Date.now },
    },
    { _id: true }
);

const appConfigSchema = new Schema({
    key: { type: String, unique: true, default: 'primary' },
    versions: {
        android: {
            type: platformVersionSchema,
            default: () => ({
                latestVersion: '1.0.3',
                minSupportedVersion: '1.0.0',
                buildNumber: 4,
                minBuildNumber: 1,
                forceUpdate: false,
                optionalUpdate: true,
                storeUrl: 'https://play.google.com/store/apps/details?id=com.weekendtravellers',
                releaseNotes: 'Firebase Analytics, Crashlytics, Play Store rating, and improved trip planning.',
            }),
        },
        ios: {
            type: platformVersionSchema,
            default: () => ({
                latestVersion: '1.0.3',
                minSupportedVersion: '1.0.0',
                buildNumber: 4,
                minBuildNumber: 1,
                forceUpdate: false,
                optionalUpdate: true,
                storeUrl: 'https://apps.apple.com',
                releaseNotes: 'Improved trip planning and remote configuration support.',
            }),
        },
        web: {
            type: platformVersionSchema,
            default: () => ({
                latestVersion: '2.0.0',
                minSupportedVersion: '1.0.0',
                buildNumber: 10,
                minBuildNumber: 1,
                forceUpdate: false,
                optionalUpdate: false,
                storeUrl: 'https://weekendtravellers.com',
                releaseNotes: 'Web platform production release.',
            }),
        },
    },
    versionHistory: { type: [versionHistoryEntrySchema], default: [] },
    maintenance: {
        global: { type: Boolean, default: false },
        android: { type: Boolean, default: false },
        ios: { type: Boolean, default: false },
        web: { type: Boolean, default: false },
        title: { type: String, default: 'Scheduled Maintenance' },
        description: {
            type: String,
            default: 'We are upgrading WeekendTravellers to improve your trip planning experience. Please check back shortly.',
        },
        startTime: { type: Date, default: null },
        endTime: { type: Date, default: null },
        scheduled: { type: Boolean, default: false },
        emergencyShutdown: { type: Boolean, default: false },
        bypassEmails: { type: [String], default: [] },
    },
    featureFlags: {
        aiItinerary: { type: Boolean, default: true },
        destinationDiscovery: { type: Boolean, default: true },
        weekendSearch: { type: Boolean, default: true },
        exploreDestinations: { type: Boolean, default: true },
        mapsLocation: { type: Boolean, default: true },
        weatherInfo: { type: Boolean, default: true },
        savedDestinations: { type: Boolean, default: true },
        travelRecommendations: { type: Boolean, default: true },
        pushNotifications: { type: Boolean, default: true },
        externalBookingLinks: { type: Boolean, default: true },
        ads: { type: Boolean, default: false },
        userRegistration: { type: Boolean, default: true },
        socialLogin: { type: Boolean, default: true },
        rolloutPercentages: { type: Schema.Types.Mixed, default: {} },
        userOverrides: { type: Schema.Types.Mixed, default: {} },
    },
    remoteConfig: {
        configVersion: { type: Number, default: 1 },
        scheduledAt: { type: Date, default: null },
        announcement: {
            enabled: { type: Boolean, default: false },
            title: { type: String, default: '' },
            message: { type: String, default: '' },
            ctaText: { type: String, default: '' },
            ctaUrl: { type: String, default: '' },
            severity: { type: String, enum: ['info', 'warning', 'promo'], default: 'info' },
        },
        runtimeSettings: {
            cacheTtlMinutes: { type: Number, default: 30 },
            maxItineraryDays: { type: Number, default: 4 },
            defaultCurrency: { type: String, default: 'INR' },
            defaultLanguage: { type: String, default: 'en' },
            supportedLanguages: { type: [String], default: ['en', 'hi'] },
            countryAvailability: { type: [String], default: ['IN', 'GLOBAL'] },
            homeBannerTitle: { type: String, default: 'Discover Your Perfect Weekend Getaway' },
            homeBannerSubtitle: { type: String, default: '2–4 Day Weekend Guides, Routes & Budget Planner' },
        },
    },
    configHistory: { type: [configSnapshotSchema], default: [] },
    aiConfig: {
        provider: { type: String, enum: ['openai', 'gemini', 'anthropic'], default: 'openai' },
        model: { type: String, default: 'gpt-4o-mini' },
        fallbackModel: { type: String, default: 'gpt-3.5-turbo' },
        maxInputTokens: { type: Number, default: 2000 },
        maxOutputTokens: { type: Number, default: 3500 },
        dailyRequestLimit: { type: Number, default: 5000 },
        monthlyRequestLimit: { type: Number, default: 100000 },
        userDailyLimit: { type: Number, default: 25 },
        estimatedCostPer1kTokens: { type: Number, default: 0.0006 },
        emergencyDisabled: { type: Boolean, default: false },
        promptTemplate: {
            type: String,
            default: 'Generate a realistic, structured 2-4 day weekend travel itinerary with practical timings, routes, and estimated costs.',
        },
    },
    integrations: {
        type: [integrationConfigSchema],
        default: () => [
            { provider: 'openai', label: 'OpenAI API', category: 'ai', enabled: true, dailyQuota: 5000, monthlyQuota: 150000, timeoutMs: 30000, retryCount: 2, fallbackProvider: '' },
            { provider: 'google_maps', label: 'Google Maps Platform', category: 'maps', enabled: true, dailyQuota: 25000, monthlyQuota: 750000, timeoutMs: 8000, retryCount: 2, fallbackProvider: 'nominatim' },
            { provider: 'geocoding', label: 'Geocoding (Nominatim / OSM)', category: 'maps', enabled: true, dailyQuota: 20000, monthlyQuota: 600000, timeoutMs: 8000, retryCount: 2, fallbackProvider: '' },
            { provider: 'weather', label: 'Open-Meteo Weather API', category: 'weather', enabled: true, dailyQuota: 50000, monthlyQuota: 1500000, timeoutMs: 6000, retryCount: 2, fallbackProvider: '' },
            { provider: 'places', label: 'Destination & Places Data', category: 'travel', enabled: true, dailyQuota: 25000, monthlyQuota: 750000, timeoutMs: 10000, retryCount: 2, fallbackProvider: '' },
            { provider: 'pexels', label: 'Pexels Media API', category: 'media', enabled: true, dailyQuota: 5000, monthlyQuota: 150000, timeoutMs: 8000, retryCount: 2, fallbackProvider: 'unsplash' },
            { provider: 'unsplash', label: 'Unsplash API', category: 'media', enabled: true, dailyQuota: 5000, monthlyQuota: 150000, timeoutMs: 8000, retryCount: 1, fallbackProvider: 'pixabay' },
            { provider: 'pixabay', label: 'Pixabay API', category: 'media', enabled: true, dailyQuota: 5000, monthlyQuota: 150000, timeoutMs: 8000, retryCount: 1, fallbackProvider: '' },
            { provider: 'firebase', label: 'Firebase (FCM / Analytics / Crashlytics)', category: 'mobile', enabled: true, dailyQuota: 100000, monthlyQuota: 3000000, timeoutMs: 8000, retryCount: 2, fallbackProvider: '' },
            { provider: 'google_auth', label: 'Google OAuth / Sign-In', category: 'auth', enabled: true, dailyQuota: 50000, monthlyQuota: 1500000, timeoutMs: 8000, retryCount: 2, fallbackProvider: '' },
        ],
    },
    globalSettings: {
        appName: { type: String, default: 'WeekendTravellers' },
        appLogoUrl: { type: String, default: 'https://weekendtravellers.com/icon.svg' },
        supportEmail: { type: String, default: 'support@weekendtravellers.com' },
        supportContact: { type: String, default: 'https://weekendtravellers.com/contact' },
        privacyPolicyUrl: { type: String, default: 'https://weekendtravellers.com/privacy' },
        termsUrl: { type: String, default: 'https://weekendtravellers.com/terms' },
        defaultLanguage: { type: String, default: 'en' },
        supportedLanguages: { type: [String], default: ['en', 'hi'] },
        defaultCurrency: { type: String, default: 'INR' },
        countryAvailability: { type: [String], default: ['IN', 'GLOBAL'] },
        locationSettings: {
            autoDetectOrigin: { type: Boolean, default: true },
            defaultOriginCity: { type: String, default: 'New Delhi' },
        },
        notificationPreferences: {
            allowMarketing: { type: Boolean, default: true },
            allowTripAlerts: { type: Boolean, default: true },
        },
        defaultTravelSettings: {
            defaultDays: { type: Number, default: 3 },
            defaultBudgetTier: { type: String, default: 'mid' },
        },
    },
    alertRules: {
        crashSpikeThreshold: { type: Number, default: 25 },
        apiDowntimeAlert: { type: Boolean, default: true },
        aiQuotaThresholdPct: { type: Number, default: 80 },
        costSpikeUsd: { type: Number, default: 50 },
        highResponseTimeMs: { type: Number, default: 4000 },
        failedItineraryThreshold: { type: Number, default: 15 },
        alertEmails: { type: [String], default: [] },
    },
    updatedAt: { type: Date, default: Date.now },
});

export const AppConfig = mongoose.model('AppConfig', appConfigSchema);

export async function getOrCreateAppConfig() {
    let doc = await AppConfig.findOne({ key: 'primary' });
    if (!doc) {
        doc = await AppConfig.create({ key: 'primary' });
    }
    return doc;
}

// Device Registration & FCM tokens
const deviceRegistrationSchema = new Schema({
    deviceId: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    platform: { type: String, enum: ['android', 'ios', 'web'], required: true, index: true },
    appVersion: { type: String, default: '1.0.0', index: true },
    buildNumber: { type: Number, default: 1 },
    osVersion: { type: String, default: '' },
    deviceModel: { type: String, default: '' },
    fcmToken: { type: String, default: '', index: true },
    notificationsEnabled: { type: Boolean, default: true },
    locationConsent: { type: Boolean, default: false },
    city: { type: String, default: '' },
    country: { type: String, default: '' },
    lastActiveAt: { type: Date, default: Date.now, index: true },
    createdAt: { type: Date, default: Date.now },
});

export const DeviceRegistration = mongoose.model('DeviceRegistration', deviceRegistrationSchema);

// Push Notification Campaigns
const pushCampaignSchema = new Schema({
    title: { type: String, required: true },
    body: { type: String, required: true },
    targetPlatform: { type: String, enum: ['all', 'android', 'ios', 'web'], default: 'all' },
    segment: { type: String, default: 'all_users' },
    locationTarget: { type: String, default: '' },
    deepLink: { type: String, default: '' },
    templateKey: { type: String, default: '' },
    category: {
        type: String,
        enum: ['new_destination', 'weekend_suggestion', 'travel_inspiration', 'new_feature', 'announcement', 'promo'],
        default: 'announcement',
    },
    scheduledAt: { type: Date, default: null },
    status: { type: String, enum: ['draft', 'scheduled', 'sent', 'partial', 'failed'], default: 'draft' },
    sentCount: { type: Number, default: 0 },
    deliveredCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    clickCount: { type: Number, default: 0 },
    failureReason: { type: String, default: '' },
    createdBy: { type: String, default: 'admin' },
    sentAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now, index: true },
});

export const PushNotificationCampaign = mongoose.model('PushNotificationCampaign', pushCampaignSchema);

// Crash & Error Reports
const crashReportSchema = new Schema({
    message: { type: String, required: true },
    stack: { type: String, default: '' },
    severity: { type: String, enum: ['fatal', 'error', 'warning'], default: 'error', index: true },
    platform: { type: String, enum: ['android', 'ios', 'web', 'backend'], default: 'android', index: true },
    appVersion: { type: String, default: 'unknown', index: true },
    buildNumber: { type: Number, default: 0 },
    deviceModel: { type: String, default: '' },
    osVersion: { type: String, default: '' },
    category: {
        type: String,
        enum: ['crash', 'js_error', 'api_failure', 'network', 'auth', 'itinerary', 'image', 'maps', 'other'],
        default: 'other',
        index: true,
    },
    context: { type: Schema.Types.Mixed, default: {} },
    occurrenceCount: { type: Number, default: 1 },
    resolved: { type: Boolean, default: false, index: true },
    lastOccurredAt: { type: Date, default: Date.now, index: true },
    createdAt: { type: Date, default: Date.now },
});

export const CrashReport = mongoose.model('CrashReport', crashReportSchema);

// Integration Health Metrics
const integrationMetricSchema = new Schema({
    provider: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ['healthy', 'degraded', 'down', 'disabled'], default: 'healthy' },
    lastSuccessAt: { type: Date, default: null },
    lastCheckedAt: { type: Date, default: Date.now },
    lastError: { type: String, default: '' },
    avgResponseTimeMs: { type: Number, default: 0 },
    errorCount24h: { type: Number, default: 0 },
    dailyUsage: { type: Number, default: 0 },
    monthlyUsage: { type: Number, default: 0 },
    estimatedCostUsd: { type: Number, default: 0 },
    recentFailures: {
        type: [
            {
                message: String,
                timestamp: { type: Date, default: Date.now },
            },
        ],
        default: [],
    },
});

export const IntegrationMetric = mongoose.model('IntegrationMetric', integrationMetricSchema);

// Admin Audit Logs
const auditLogSchema = new Schema({
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorEmail: { type: String, default: 'system' },
    actorRole: { type: String, default: 'admin' },
    action: { type: String, required: true, index: true },
    module: { type: String, required: true, index: true },
    summary: { type: String, required: true },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    ip: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now, index: true },
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);

// Alert Events
const alertEventSchema = new Schema({
    type: { type: String, required: true, index: true },
    severity: { type: String, enum: ['critical', 'warning', 'info'], default: 'warning' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    acknowledged: { type: Boolean, default: false, index: true },
    acknowledgedBy: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now, index: true },
});

export const AlertEvent = mongoose.model('AlertEvent', alertEventSchema);
