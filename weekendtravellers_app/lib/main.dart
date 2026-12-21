import 'dart:ui';
import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/constants/app_constants.dart';
import 'core/notifications/fcm_service.dart';
import 'core/storage/local_storage_service.dart';
import 'core/theme/app_theme.dart';
import 'core/widgets/app_control_gate.dart';
import 'firebase_options.dart';
import 'routing/app_router.dart';
import 'shared/providers/app_providers.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize Firebase (Core, Crashlytics, Analytics)
  try {
    await Firebase.initializeApp(
      options: DefaultFirebaseOptions.currentPlatform,
    );
    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
    FlutterError.onError = FirebaseCrashlytics.instance.recordFlutterFatalError;
    PlatformDispatcher.instance.onError = (error, stack) {
      FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
      return true;
    };
    await FirebaseAnalytics.instance.logAppOpen();
  } catch (e) {
    debugPrint('[WeekendTravellers] Firebase init skipped/failed: $e');
  }

  // Load .env configuration safely
  try {
    await dotenv.load(fileName: '.env');
  } catch (e) {
    debugPrint('[WeekendTravellers] Warning: Could not load .env file: $e');
  }

  // Initialize Local Storage
  final storageService = await LocalStorageService.init();

  final container = ProviderContainer(
    overrides: [
      localStorageProvider.overrideWithValue(storageService),
    ],
  );
  await FcmService.initialize(container);

  runApp(
    UncontrolledProviderScope(
      container: container,
      child: const WeekendTravellersApp(),
    ),
  );
}

class WeekendTravellersApp extends ConsumerWidget {
  const WeekendTravellersApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeModeProvider);

    return MaterialApp.router(
      title: AppConstants.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: themeMode,
      routerConfig: AppRouter.router,
      builder: (context, child) {
        return AppControlGate(child: child ?? const SizedBox.shrink());
      },
    );
  }
}
