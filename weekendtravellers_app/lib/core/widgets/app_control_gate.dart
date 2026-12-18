import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config/remote_config_service.dart';

class AppControlGate extends ConsumerStatefulWidget {
  final Widget child;
  const AppControlGate({super.key, required this.child});

  @override
  ConsumerState<AppControlGate> createState() => _AppControlGateState();
}

class _AppControlGateState extends ConsumerState<AppControlGate> {
  bool _dismissedOptionalUpdate = false;
  bool _dismissedAnnouncement = false;

  Future<void> _openUrl(String url) async {
    final uri = Uri.tryParse(url);
    if (uri != null && await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    final config = ref.watch(remoteConfigProvider);

    // 1. Maintenance Mode (Full block)
    if (config.maintenanceActive) {
      return Scaffold(
        backgroundColor: const Color(0xFF09090B),
        body: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      color: Colors.amber.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Icon(Icons.build_rounded, color: Colors.amber, size: 36),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    config.maintenanceTitle,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    config.maintenanceDescription,
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: Colors.white70, fontSize: 14, height: 1.5),
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton.icon(
                    onPressed: () => ref.read(remoteConfigProvider.notifier).refresh(),
                    icon: const Icon(Icons.refresh),
                    label: const Text('Check Again'),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    // 2. Mandatory Force Update (Non-dismissible)
    if (config.updateStatus == 'force') {
      return Scaffold(
        backgroundColor: const Color(0xFF09090B),
        body: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      color: Colors.indigo.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Icon(Icons.system_update_rounded, color: Colors.indigoAccent, size: 36),
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'Update Required',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    'Version ${config.latestVersion} is required to continue using WeekendTravellers.',
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: Colors.white70, fontSize: 14, height: 1.5),
                  ),
                  if (config.releaseNotes.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    Text(
                      config.releaseNotes,
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.white54, fontSize: 12),
                    ),
                  ],
                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: () => _openUrl(config.storeUrl),
                      icon: const Icon(Icons.download_rounded),
                      label: const Text('Update Now'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.indigoAccent,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    // 3. Normal App + Optional Update / Announcement Banner
    return Stack(
      children: [
        widget.child,
        if (config.updateStatus == 'optional' && !_dismissedOptionalUpdate)
          Positioned(
            left: 12,
            right: 12,
            bottom: 84,
            child: Material(
              color: const Color(0xFF18181B),
              borderRadius: BorderRadius.circular(16),
              elevation: 8,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                child: Row(
                  children: [
                    const Icon(Icons.system_update, color: Colors.indigoAccent, size: 22),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'Update Available (v${config.latestVersion})',
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                          ),
                          if (config.releaseNotes.isNotEmpty)
                            Text(
                              config.releaseNotes,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(color: Colors.white70, fontSize: 11),
                            ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: () => _openUrl(config.storeUrl),
                      child: const Text('Update'),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close, color: Colors.white54, size: 18),
                      onPressed: () => setState(() => _dismissedOptionalUpdate = true),
                    ),
                  ],
                ),
              ),
            ),
          ),
        if (config.announcementEnabled &&
            !_dismissedAnnouncement &&
            (config.announcementTitle.isNotEmpty || config.announcementMessage.isNotEmpty))
          Positioned(
            top: MediaQuery.of(context).padding.top + 8,
            left: 12,
            right: 12,
            child: Material(
              color: const Color(0xFF1E1B4B),
              borderRadius: BorderRadius.circular(14),
              elevation: 6,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                child: Row(
                  children: [
                    const Icon(Icons.campaign_rounded, color: Colors.amberAccent, size: 20),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (config.announcementTitle.isNotEmpty)
                            Text(
                              config.announcementTitle,
                              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                            ),
                          if (config.announcementMessage.isNotEmpty)
                            Text(
                              config.announcementMessage,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(color: Colors.white70, fontSize: 11),
                            ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close, color: Colors.white54, size: 18),
                      onPressed: () => setState(() => _dismissedAnnouncement = true),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}
