import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../firebase_options.dart';
import '../../routing/app_router.dart';
import '../../shared/providers/app_providers.dart';
import '../config/remote_config_service.dart';

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  try {
    await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
    debugPrint('[FCM Background] Received: ${message.messageId}');
  } catch (e) {
    debugPrint('[FCM Background] Init error: $e');
  }
}

class FcmService {
  FcmService._();
  static String? _latestToken;
  static bool _notificationsEnabled = true;

  static String? get latestToken => _latestToken;
  static bool get notificationsEnabled => _notificationsEnabled;

  static Future<void> initialize(ProviderContainer? container) async {
    try {
      final messaging = FirebaseMessaging.instance;
      final settings = await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );
      _notificationsEnabled =
          settings.authorizationStatus == AuthorizationStatus.authorized ||
          settings.authorizationStatus == AuthorizationStatus.provisional;

      _latestToken = await messaging.getToken();
      if (kDebugMode) {
        debugPrint('[FCM] Token: $_latestToken (enabled=$_notificationsEnabled)');
      }

      messaging.onTokenRefresh.listen((newToken) {
        _latestToken = newToken;
        if (container != null) {
          container.read(remoteConfigProvider.notifier).refresh();
        }
      });

      // Handle notification tap when app is in background
      FirebaseMessaging.onMessageOpenedApp.listen((message) {
        _handleNotificationTap(message, container);
      });

      // Handle notification tap when app was terminated
      final initialMessage = await messaging.getInitialMessage();
      if (initialMessage != null) {
        _handleNotificationTap(initialMessage, container);
      }
    } catch (e) {
      debugPrint('[FCM] Initialization skipped/failed: $e');
    }
  }

  static void _handleNotificationTap(RemoteMessage message, ProviderContainer? container) {
    final data = message.data;
    final campaignId = data['campaignId']?.toString() ?? '';
    final deepLink = data['deepLink']?.toString() ?? '';

    if (campaignId.isNotEmpty && container != null) {
      container
          .read(apiClientProvider)
          .post('/api/app/notification/click/$campaignId')
          .catchError((e) => throw e);
    }

    if (deepLink.isNotEmpty && deepLink.startsWith('/')) {
      try {
        AppRouter.router.go(deepLink);
      } catch (_) {}
    }
  }
}
