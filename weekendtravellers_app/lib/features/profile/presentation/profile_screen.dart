import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../shared/providers/app_providers.dart';
import '../../../shared/widgets/wt_location_picker_sheet.dart';

/// Minimal Premium Profile Screen with Travel Personality, Preferences, Legal & Logout
class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  late String _budgetStyle;
  late String _transportMode;
  late List<String> _themes;
  late Map<String, bool> _notifications;

  @override
  void initState() {
    super.initState();
    final storage = ref.read(localStorageProvider);
    final prefs = storage.getTravelPreferences();
    _budgetStyle = (prefs['budgetStyle'] as String?) ?? 'Balanced';
    _transportMode = (prefs['transportMode'] as String?) ?? 'Road / Car';
    _themes = List<String>.from((prefs['themes'] as List?) ?? ['Mountains', 'Nature']);
    _notifications = storage.getNotificationSettings();
  }

  Future<void> _openTravelPreferencesSheet(BuildContext context) async {
    String selectedBudget = _budgetStyle;
    String selectedTransport = _transportMode;
    final selectedThemes = Set<String>.from(_themes);
    const availableThemes = ['Mountains', 'Beaches', 'Heritage', 'Food', 'Adventure', 'Nature'];

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                20,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Travel Preferences',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 16),
                  const Text('Budget Style', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: ['Budget', 'Balanced', 'Luxury'].map((b) {
                      return ChoiceChip(
                        label: Text(b),
                        selected: selectedBudget == b,
                        onSelected: (_) => setSheetState(() => selectedBudget = b),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 14),
                  const Text('Preferred Transport', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: ['Road / Car', 'Train', 'Flight'].map((t) {
                      return ChoiceChip(
                        label: Text(t),
                        selected: selectedTransport == t,
                        onSelected: (_) => setSheetState(() => selectedTransport = t),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 14),
                  const Text('Favourite Themes', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: availableThemes.map((theme) {
                      final active = selectedThemes.contains(theme);
                      return FilterChip(
                        label: Text(theme),
                        selected: active,
                        onSelected: (val) {
                          setSheetState(() {
                            if (val) {
                              selectedThemes.add(theme);
                            } else {
                              selectedThemes.remove(theme);
                            }
                          });
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () async {
                        final storage = ref.read(localStorageProvider);
                        final updated = {
                          'budgetStyle': selectedBudget,
                          'transportMode': selectedTransport,
                          'themes': selectedThemes.isEmpty ? ['Nature'] : selectedThemes.toList(),
                        };
                        await storage.setTravelPreferences(updated);
                        if (mounted) {
                          setState(() {
                            _budgetStyle = selectedBudget;
                            _transportMode = selectedTransport;
                            _themes = List<String>.from(updated['themes'] as List);
                          });
                        }
                        if (ctx.mounted) Navigator.pop(ctx);
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Travel preferences saved')),
                          );
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: const Text('Save Preferences', style: TextStyle(fontWeight: FontWeight.w700)),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Future<void> _openNotificationsSheet(BuildContext context) async {
    final temp = Map<String, bool>.from(_notifications);

    await showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Trip Notifications & Alerts',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 8),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Weekend Getaway Reminders', style: TextStyle(fontWeight: FontWeight.w600)),
                    subtitle: const Text('Thursday reminders for saved trips'),
                    value: temp['weekendReminders'] ?? true,
                    activeColor: AppColors.primary,
                    onChanged: (v) => setSheetState(() => temp['weekendReminders'] = v),
                  ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Destination Weather Alerts', style: TextStyle(fontWeight: FontWeight.w600)),
                    subtitle: const Text('Rain or temperature alerts for your saved spots'),
                    value: temp['weatherAlerts'] ?? true,
                    activeColor: AppColors.primary,
                    onChanged: (v) => setSheetState(() => temp['weatherAlerts'] = v),
                  ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Long-Weekend Holiday Ideas', style: TextStyle(fontWeight: FontWeight.w600)),
                    subtitle: const Text('Curated 3-to-4 day route suggestions'),
                    value: temp['holidayIdeas'] ?? false,
                    activeColor: AppColors.primary,
                    onChanged: (v) => setSheetState(() => temp['holidayIdeas'] = v),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () async {
                        final storage = ref.read(localStorageProvider);
                        await storage.setNotificationSettings(temp);
                        if (mounted) {
                          setState(() => _notifications = temp);
                        }
                        if (ctx.mounted) Navigator.pop(ctx);
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Notification preferences updated')),
                          );
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: const Text('Save Alert Settings', style: TextStyle(fontWeight: FontWeight.w700)),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Future<void> _openPrivacyPolicy(BuildContext context) async {
    final uri = Uri.parse('https://weekendtravellers.com/privacy');
    try {
      final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!launched && context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Visit https://weekendtravellers.com/privacy')),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Visit https://weekendtravellers.com/privacy')),
        );
      }
    }
  }

  Future<void> _handleLogout(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Log Out'),
        content: const Text('Are you sure you want to log out of your Weekend Travellers session?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Log Out'),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    final storage = ref.read(localStorageProvider);
    await storage.setUserToken(null);
    await storage.setUserData(null);
    await storage.setGuest(true);

    if (!mounted) return;
    setState(() {});
    ScaffoldMessenger.of(this.context).showSnackBar(
      const SnackBar(content: Text('Logged out successfully')),
    );
    this.context.go('/onboarding');
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final locationState = ref.watch(userLocationProvider);
    final storage = ref.watch(localStorageProvider);
    final userData = storage.getUserData();
    final isGuest = storage.isGuest();
    final displayName = (userData?['name'] as String?)?.trim().isNotEmpty == true
        ? userData!['name'] as String
        : (isGuest ? 'Weekend Explorer' : 'Traveler');
    final displayEmail = userData?['email'] as String?;

    final savedTripsCount = storage.getSavedTrips().length;
    final savedDestCount = storage.getSavedDestinationIds().length;
    final recentCount = storage.getRecentSearches().length;
    final enabledAlertsCount = _notifications.values.where((v) => v).length;

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Profile'),
        elevation: 0,
      ),
      body: SingleChildScrollView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        child: Column(
          children: [
            // User Header Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: isDark ? AppColors.darkSurface : AppColors.lightSurface,
                borderRadius: BorderRadius.circular(AppTheme.radiusExtraLarge),
                border: Border.all(color: isDark ? AppColors.darkBorder : AppColors.lightBorder),
                boxShadow: AppTheme.softShadow,
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      // Avatar
                      Container(
                        width: 64,
                        height: 64,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppColors.primaryContainer,
                          border: Border.all(color: AppColors.primary, width: 2),
                        ),
                        child: const Center(
                          child: Icon(Icons.person_rounded, size: 36, color: AppColors.primary),
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              displayName,
                              style: TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                                color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                              ),
                            ),
                            if (displayEmail != null && displayEmail.isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(
                                displayEmail,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: isDark ? AppColors.textMutedDark : AppColors.textSecondaryLight,
                                ),
                              ),
                            ],
                            const SizedBox(height: 4),
                            InkWell(
                              onTap: () => WTLocationPickerSheet.show(context),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.location_on_outlined, size: 14, color: AppColors.accent),
                                  const SizedBox(width: 4),
                                  Text(
                                    locationState.city,
                                    style: const TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                      color: AppColors.accent,
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                  const Icon(Icons.edit_outlined, size: 12, color: AppColors.accent),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Travel Personality Badge
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.darkSurfaceSubtle : AppColors.lightSurfaceSubtle,
                      borderRadius: BorderRadius.circular(AppTheme.radiusMedium),
                    ),
                    child: Row(
                      children: [
                        const Text('🌿', style: TextStyle(fontSize: 24)),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Weekend Explorer',
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                  color: AppColors.primary,
                                ),
                              ),
                              Text(
                                '$_budgetStyle budget • $_transportMode • ${_themes.join(', ')}',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: isDark ? AppColors.textMutedDark : AppColors.textSecondaryLight,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Stats Row
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      _buildStatColumn('$savedTripsCount', 'Saved Trips', isDark),
                      Container(width: 1, height: 28, color: isDark ? AppColors.darkBorder : AppColors.lightBorder),
                      _buildStatColumn('$savedDestCount', 'Saved Spots', isDark),
                      Container(width: 1, height: 28, color: isDark ? AppColors.darkBorder : AppColors.lightBorder),
                      _buildStatColumn('$recentCount', 'Recent Searches', isDark),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Settings & Preferences Section
            _buildSectionCard(
              isDark: isDark,
              title: 'Preferences',
              items: [
                _buildListTile(
                  icon: Icons.tune_rounded,
                  title: 'Travel Preferences',
                  subtitle: '$_budgetStyle • $_transportMode • ${_themes.join(', ')}',
                  onTap: () => _openTravelPreferencesSheet(context),
                  isDark: isDark,
                ),
                _buildListTile(
                  icon: Icons.notifications_none_rounded,
                  title: 'Trip Notifications & Alerts',
                  subtitle: '$enabledAlertsCount of 3 alerts active',
                  onTap: () => _openNotificationsSheet(context),
                  isDark: isDark,
                ),
                ListTile(
                  leading: const Icon(Icons.dark_mode_outlined, color: AppColors.primary),
                  title: Text(
                    'Dark Mode',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                    ),
                  ),
                  trailing: Switch(
                    value: isDark,
                    activeColor: AppColors.primary,
                    onChanged: (val) {
                      ref.read(themeModeProvider.notifier).setThemeMode(
                            val ? ThemeMode.dark : ThemeMode.light,
                          );
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Help & About
            _buildSectionCard(
              isDark: isDark,
              title: 'Support & Legal',
              items: [
                _buildListTile(
                  icon: Icons.help_outline_rounded,
                  title: 'Help & FAQ',
                  onTap: () => context.push('/faq'),
                  isDark: isDark,
                ),
                _buildListTile(
                  icon: Icons.shield_outlined,
                  title: 'Privacy Policy',
                  onTap: () => _openPrivacyPolicy(context),
                  isDark: isDark,
                ),
                _buildListTile(
                  icon: Icons.info_outline_rounded,
                  title: 'About WeekendTravellers',
                  subtitle: 'Version 1.0.0 (Production)',
                  onTap: () => context.push('/about'),
                  isDark: isDark,
                ),
              ],
            ),
            const SizedBox(height: 24),

            // Logout Button
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: () => _handleLogout(context),
                icon: const Icon(Icons.logout_rounded, color: Colors.redAccent),
                label: const Text(
                  'Log Out',
                  style: TextStyle(
                    color: Colors.redAccent,
                    fontWeight: FontWeight.w700,
                    fontSize: 15,
                  ),
                ),
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  side: const BorderSide(color: Colors.redAccent),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppTheme.radiusLarge),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildStatColumn(String number, String label, bool isDark) {
    return Column(
      children: [
        Text(
          number,
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w800,
            color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: TextStyle(
            fontSize: 11,
            color: isDark ? AppColors.textMutedDark : AppColors.textSecondaryLight,
          ),
        ),
      ],
    );
  }

  Widget _buildSectionCard({
    required bool isDark,
    required String title,
    required List<Widget> items,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.darkSurface : AppColors.lightSurface,
        borderRadius: BorderRadius.circular(AppTheme.radiusLarge),
        border: Border.all(color: isDark ? AppColors.darkBorder : AppColors.lightBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
            child: Text(
              title.toUpperCase(),
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.8,
                color: isDark ? AppColors.textMutedDark : AppColors.textSecondaryLight,
              ),
            ),
          ),
          ...items,
        ],
      ),
    );
  }

  Widget _buildListTile({
    required IconData icon,
    required String title,
    String? subtitle,
    required VoidCallback onTap,
    required bool isDark,
  }) {
    return ListTile(
      leading: Icon(icon, color: AppColors.primary),
      title: Text(
        title,
        style: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w600,
          color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
        ),
      ),
      subtitle: subtitle != null
          ? Text(
              subtitle,
              style: TextStyle(
                fontSize: 12,
                color: isDark ? AppColors.textMutedDark : AppColors.textSecondaryLight,
              ),
            )
          : null,
      trailing: const Icon(Icons.chevron_right_rounded, size: 20, color: Colors.grey),
      onTap: onTap,
    );
  }
}
