import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../constants/app_constants.dart';
import '../notifications/fcm_service.dart';
import '../../shared/providers/app_providers.dart';

class RemoteAppConfig {
  final String updateStatus; // none | optional | force
  final String latestVersion;
  final String minSupportedVersion;
  final String storeUrl;
  final String releaseNotes;
  final bool maintenanceActive;
  final String maintenanceTitle;
  final String maintenanceDescription;
  final Map<String, bool> featureFlags;
  final bool announcementEnabled;
  final String announcementTitle;
  final String announcementMessage;
  final String announcementCtaText;
  final String announcementCtaUrl;
  final Map<String, dynamic> runtimeSettings;

  const RemoteAppConfig({
    this.updateStatus = 'none',
    this.latestVersion = AppConstants.appVersion,
    this.minSupportedVersion = '1.0.0',
    this.storeUrl = AppConstants.playStoreUrl,
    this.releaseNotes = '',
    this.maintenanceActive = false,
    this.maintenanceTitle = 'Scheduled Maintenance',
    this.maintenanceDescription =
        'We are upgrading WeekendTravellers to improve your experience. Please check back shortly.',
    this.featureFlags = const {},
    this.announcementEnabled = false,
    this.announcementTitle = '',
    this.announcementMessage = '',
    this.announcementCtaText = '',
    this.announcementCtaUrl = '',
    this.runtimeSettings = const {},
  });

  bool isFeatureEnabled(String key, {bool defaultValue = true}) {
    return featureFlags[key] ?? defaultValue;
  }

  factory RemoteAppConfig.fromJson(Map<String, dynamic> json) {
    final vc = (json['versionControl'] as Map<String, dynamic>?) ?? {};
    final maint = (json['maintenance'] as Map<String, dynamic>?) ?? {};
    final rawFlags = (json['featureFlags'] as Map<String, dynamic>?) ?? {};
    final rc = (json['remoteConfig'] as Map<String, dynamic>?) ?? {};
    final ann = (rc['announcement'] as Map<String, dynamic>?) ?? {};
    final rt = (rc['runtimeSettings'] as Map<String, dynamic>?) ?? {};

    final parsedFlags = <String, bool>{};
    rawFlags.forEach((k, v) {
      if (v is bool) parsedFlags[k] = v;
    });

    return RemoteAppConfig(
      updateStatus: (vc['updateStatus'] as String?) ?? 'none',
      latestVersion: (vc['latestVersion'] as String?) ?? AppConstants.appVersion,
      minSupportedVersion: (vc['minSupportedVersion'] as String?) ?? '1.0.0',
      storeUrl: (vc['storeUrl'] as String?)?.isNotEmpty == true
          ? vc['storeUrl'] as String
          : AppConstants.playStoreUrl,
      releaseNotes: (vc['releaseNotes'] as String?) ?? '',
      maintenanceActive: (maint['active'] as bool?) ?? false,
      maintenanceTitle: (maint['title'] as String?) ?? 'Scheduled Maintenance',
      maintenanceDescription: (maint['description'] as String?) ??
          'We are upgrading WeekendTravellers to improve your experience. Please check back shortly.',
      featureFlags: parsedFlags,
      announcementEnabled: (ann['enabled'] as bool?) ?? false,
      announcementTitle: (ann['title'] as String?) ?? '',
      announcementMessage: (ann['message'] as String?) ?? '',
      announcementCtaText: (ann['ctaText'] as String?) ?? '',
      announcementCtaUrl: (ann['ctaUrl'] as String?) ?? '',
      runtimeSettings: rt,
    );
  }
}

class RemoteConfigNotifier extends Notifier<RemoteAppConfig> {
  static const String _cacheKey = 'wt_remote_config_cache_v1';
  static const String _deviceIdKey = 'wt_device_uuid_v1';

  @override
  RemoteAppConfig build() {
    // Load cached config synchronously-safe via microtask and refresh from backend
    Future.microtask(() => initialize());
    return const RemoteAppConfig();
  }

  String _platformName() {
    if (kIsWeb) return 'web';
    if (Platform.isIOS) return 'ios';
    return 'android';
  }

  Future<String> _getOrCreateDeviceId(SharedPreferences prefs) async {
    var id = prefs.getString(_deviceIdKey);
    if (id == null || id.isEmpty) {
      id = '${_platformName()}_${DateTime.now().millisecondsSinceEpoch}';
      await prefs.setString(_deviceIdKey, id);
    }
    return id;
  }

  Future<void> initialize() async {
    final prefs = await SharedPreferences.getInstance();

    // 1. Load cached config immediately as offline fallback
    final cachedStr = prefs.getString(_cacheKey);
    if (cachedStr != null && cachedStr.isNotEmpty) {
      try {
        final decoded = jsonDecode(cachedStr) as Map<String, dynamic>;
        state = RemoteAppConfig.fromJson(decoded);
      } catch (_) {}
    }

    // 2. Fetch live bootstrap config from backend
    await refresh(prefs: prefs);
  }

  Future<void> refresh({SharedPreferences? prefs}) async {
    try {
      final p = prefs ?? await SharedPreferences.getInstance();
      final deviceId = await _getOrCreateDeviceId(p);
      final apiClient = ref.read(apiClientProvider);
      final storage = ref.read(localStorageProvider);
      final userEmail = storage.getUserData()?['email']?.toString() ?? '';

      final response = await apiClient.get(
        '/api/app/bootstrap',
        queryParameters: {
          'platform': _platformName(),
          'version': AppConstants.appVersion,
          'build': 4,
          'deviceId': deviceId,
          if (userEmail.isNotEmpty) 'email': userEmail,
        },
      );

      if (response.data is Map<String, dynamic>) {
        final data = response.data as Map<String, dynamic>;
        state = RemoteAppConfig.fromJson(data);
        await p.setString(_cacheKey, jsonEncode(data));
      }

      // Register device heartbeat non-blocking
      apiClient.post(
        '/api/app/device/register',
        data: {
          'deviceId': deviceId,
          'platform': _platformName(),
          'appVersion': AppConstants.appVersion,
          'buildNumber': 4,
          'osVersion': kIsWeb ? 'web' : Platform.operatingSystemVersion,
          'fcmToken': FcmService.latestToken ?? '',
          'notificationsEnabled': FcmService.notificationsEnabled,
          'userId': storage.getUserData()?['_id'] ?? storage.getUserData()?['id'],
        },
      ).catchError((_) => response);
    } catch (e) {
      debugPrint('[RemoteConfig] Using cached fallback config: $e');
    }
  }

  Future<void> reportCrash({
    required String message,
    String stack = '',
    String severity = 'error',
    String category = 'other',
  }) async {
    try {
      final apiClient = ref.read(apiClientProvider);
      await apiClient.post(
        '/api/app/crash-report',
        data: {
          'message': message,
          'stack': stack,
          'severity': severity,
          'platform': _platformName(),
          'appVersion': AppConstants.appVersion,
          'buildNumber': 4,
          'osVersion': kIsWeb ? 'web' : Platform.operatingSystemVersion,
          'category': category,
        },
      );
    } catch (_) {
      // Never throw from crash reporter
    }
  }
}

final remoteConfigProvider = NotifierProvider<RemoteConfigNotifier, RemoteAppConfig>(
  RemoteConfigNotifier.new,
);
