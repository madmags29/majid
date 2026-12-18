import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:weekendtravellers_app/core/constants/app_constants.dart';
import 'package:weekendtravellers_app/core/storage/local_storage_service.dart';
import 'package:weekendtravellers_app/features/profile/presentation/profile_screen.dart';
import 'package:weekendtravellers_app/shared/providers/app_providers.dart';

void main() {
  test('LocalStorageService persists travel preferences and notification settings', () async {
    SharedPreferences.setMockInitialValues({});
    final storage = await LocalStorageService.init();

    await storage.setTravelPreferences({
      'budgetStyle': 'Luxury',
      'transportMode': 'Train',
      'themes': ['Heritage', 'Food'],
    });
    final prefs = storage.getTravelPreferences();
    expect(prefs['budgetStyle'], 'Luxury');
    expect(prefs['transportMode'], 'Train');
    expect(prefs['themes'], ['Heritage', 'Food']);

    await storage.setNotificationSettings({
      'weekendReminders': false,
      'weatherAlerts': true,
      'holidayIdeas': true,
    });
    final alerts = storage.getNotificationSettings();
    expect(alerts['weekendReminders'], false);
    expect(alerts['weatherAlerts'], true);
    expect(alerts['holidayIdeas'], true);
  });

  testWidgets('ProfileScreen displays all working sections, Gmail login, and Logout', (tester) async {
    SharedPreferences.setMockInitialValues({
      'wt_is_guest': true,
      'wt_origin_city': 'Delhi',
    });
    final storage = await LocalStorageService.init();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          localStorageProvider.overrideWithValue(storage),
        ],
        child: const MaterialApp(
          home: ProfileScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('My Profile'), findsOneWidget);
    expect(find.text('Continue with Google (Gmail)'), findsOneWidget);
    expect(find.text('Travel Preferences'), findsOneWidget);
    expect(find.text('Trip Notifications & Alerts'), findsOneWidget);
    expect(find.text('Help & FAQ'), findsOneWidget);
    expect(find.text('Privacy Policy'), findsOneWidget);
    expect(find.text('Rate on Play Store'), findsOneWidget);
    expect(find.text('About WeekendTravellers'), findsOneWidget);
    expect(find.text('Version ${AppConstants.appVersion}'), findsOneWidget);
    expect(find.text('Log Out'), findsOneWidget);
  });
}
