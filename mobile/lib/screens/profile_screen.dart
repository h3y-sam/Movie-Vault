import 'package:flutter/material.dart';

import '../services/api_client.dart';
import '../services/app_store.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'onboarding_screen.dart';

class ProfileScreen extends StatefulWidget {
  final VoidCallback onBackendChanged;

  const ProfileScreen({super.key, required this.onBackendChanged});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late final TextEditingController _urlController =
      TextEditingController(text: ApiClient.instance.baseUrl);
  bool _testing = false;
  bool? _healthy;

  @override
  void dispose() {
    _urlController.dispose();
    super.dispose();
  }

  Future<void> _saveBackend() async {
    var value = _urlController.text.trim();
    if (value.isEmpty) value = ApiClient.defaultBaseUrl;
    final uri = Uri.tryParse(value);
    if (uri == null || !(uri.scheme == 'http' || uri.scheme == 'https') || uri.host.isEmpty) {
      if (!mounted) return;
      showAppSnack(context, 'Enter a valid server URL starting with http:// or https://');
      return;
    }
    while (value.endsWith('/')) {
      value = value.substring(0, value.length - 1);
    }
    await AppPrefs.setBaseUrl(value == ApiClient.defaultBaseUrl ? '' : value);
    ApiClient.instance.baseUrl = value;
    _urlController.text = value;
    if (!mounted) return;
    setState(() => _healthy = null);
    showAppSnack(context, 'Server saved. Refreshing catalog…');
    widget.onBackendChanged();
  }

  Future<void> _resetBackend() async {
    await AppPrefs.setBaseUrl('');
    ApiClient.instance.baseUrl = ApiClient.defaultBaseUrl;
    _urlController.text = ApiClient.defaultBaseUrl;
    if (!mounted) return;
    setState(() => _healthy = null);
    showAppSnack(context, 'Using default server');
    widget.onBackendChanged();
  }

  Future<void> _testConnection() async {
    if (_testing) return;
    setState(() {
      _testing = true;
      _healthy = null;
    });
    final ok = await ApiClient.instance.checkHealth();
    if (!mounted) return;
    setState(() {
      _testing = false;
      _healthy = ok;
    });
  }

  Future<void> _logout() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: const Text('Show onboarding again?', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
        content: const Text(
          'You will return to the welcome screen. Your watchlist stays saved.',
          style: TextStyle(fontSize: 13, color: AppColors.textSecondary, height: 1.45),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancel', style: TextStyle(color: AppColors.textSecondary, fontWeight: FontWeight.w700)),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Continue', style: TextStyle(color: AppColors.accent, fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await AppPrefs.setOnboarded(false);
    if (!mounted) return;
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => const OnboardingScreen()),
      (route) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 22, 20, 130),
          physics: const BouncingScrollPhysics(),
          children: [
            Row(
              children: [
                Container(
                  width: 62,
                  height: 62,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [AppColors.accent, Color(0xFFE58B2A)],
                    ),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(Icons.person_rounded, color: Color(0xFF20160A), size: 36),
                ),
                const SizedBox(width: 14),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Cinephile',
                        style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -0.3),
                      ),
                      SizedBox(height: 3),
                      Text(
                        'Guest profile • India',
                        style: TextStyle(fontSize: 12.5, color: AppColors.textSecondary),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            AnimatedBuilder(
              animation: watchlistController,
              builder: (context, _) {
                return Row(
                  children: [
                    Expanded(
                      child: _StatCard(
                        icon: Icons.bookmarks_rounded,
                        value: '${watchlistController.count}',
                        label: 'Watchlist',
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: _StatCard(
                        icon: Icons.public_rounded,
                        value: 'IN',
                        label: 'Region',
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: _StatCard(
                        icon: Icons.hd_rounded,
                        value: 'HD',
                        label: 'Quality',
                      ),
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: 26),
            const Text('Server', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            const Text(
              'The app streams from a MovieBox backend. You can point it to your own deployment.',
              style: TextStyle(fontSize: 12, color: AppColors.textSecondary, height: 1.45),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
              ),
              child: TextField(
                controller: _urlController,
                keyboardType: TextInputType.url,
                autocorrect: false,
                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                decoration: const InputDecoration(
                  hintText: 'https://your-backend.onrender.com',
                  isDense: true,
                  contentPadding: EdgeInsets.symmetric(vertical: 15),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: SizedBox(
                    height: 46,
                    child: PrimaryButton(label: 'Save server', onTap: _saveBackend, height: 46),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: SizedBox(
                    height: 46,
                    child: OutlineActionButton(
                      label: _testing ? 'Testing…' : 'Test connection',
                      onTap: _testing ? null : _testConnection,
                      height: 46,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                if (_healthy != null) ...[
                  Icon(
                    _healthy! ? Icons.check_circle_rounded : Icons.error_rounded,
                    size: 15,
                    color: _healthy! ? AppColors.success : AppColors.danger,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    _healthy! ? 'Server is reachable' : 'Server did not respond',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: _healthy! ? AppColors.success : AppColors.danger,
                    ),
                  ),
                  const SizedBox(width: 12),
                ],
                GestureDetector(
                  onTap: _resetBackend,
                  behavior: HitTestBehavior.opaque,
                  child: const Padding(
                    padding: EdgeInsets.symmetric(vertical: 4),
                    child: Text(
                      'Reset to default',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.textSecondary),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 26),
            const Text('More', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
            const SizedBox(height: 10),
            _MenuTile(
              icon: Icons.replay_rounded,
              label: 'Show onboarding again',
              onTap: _logout,
            ),
            const SizedBox(height: 10),
            _MenuTile(
              icon: Icons.info_outline_rounded,
              label: 'About StremioTV',
              onTap: () => _showAbout(context),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _showAbout(BuildContext context) async {
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: const Row(
          children: [
            BrandMark(size: 26),
            SizedBox(width: 10),
            Text('StremioTV', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          ],
        ),
        content: const Text(
          'Version 1.0.0\n\nA simple and fast way to browse and stream movies and series on your phone. Catalog data is provided by the MovieBox backend.',
          style: TextStyle(fontSize: 13, color: AppColors.textSecondary, height: 1.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Close', style: TextStyle(color: AppColors.accent, fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String value;
  final String label;

  const _StatCard({required this.icon, required this.value, required this.label});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white.withValues(alpha: 0.06)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 19, color: AppColors.accent),
          const SizedBox(height: 10),
          Text(value, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          const SizedBox(height: 1),
          Text(label, style: const TextStyle(fontSize: 11, color: AppColors.textSecondary, fontWeight: FontWeight.w500)),
        ],
      ),
    );
  }
}

class _MenuTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _MenuTile({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(16),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          child: Row(
            children: [
              Icon(icon, size: 20, color: AppColors.accent),
              const SizedBox(width: 12),
              Expanded(
                child: Text(label, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
              ),
              const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
            ],
          ),
        ),
      ),
    );
  }
}
