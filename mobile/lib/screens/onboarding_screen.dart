import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../services/api_client.dart';
import '../services/app_store.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'root_shell.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  List<String> _posters = [];
  bool _finishing = false;

  @override
  void initState() {
    super.initState();
    _prefetchPosters();
  }

  Future<void> _prefetchPosters() async {
    try {
      final sections = await ApiClient.instance.getHome();
      final urls = <String>[];
      for (final section in sections) {
        for (final item in section.items) {
          if (item.poster.isNotEmpty && !urls.contains(item.poster)) {
            urls.add(item.poster);
          }
          if (urls.length >= 15) break;
        }
        if (urls.length >= 15) break;
      }
      if (mounted && urls.isNotEmpty) {
        setState(() => _posters = urls);
      }
    } catch (_) {
      // Collage falls back to designed placeholder tiles when offline.
    }
  }

  Future<void> _finish() async {
    if (_finishing) return;
    setState(() => _finishing = true);
    await AppPrefs.setOnboarded(true);
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 450),
        pageBuilder: (_, animation, __) => FadeTransition(opacity: animation, child: const RootShell()),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final topInset = MediaQuery.paddingOf(context).top;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: systemOverlayStyle,
      child: Scaffold(
        backgroundColor: AppColors.bg,
        body: Stack(
          children: [
            // Poster collage backdrop
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              height: size.height * 0.68,
              child: ClipRect(
                child: Transform.scale(
                  scale: 1.28,
                  child: Transform.rotate(
                    angle: -0.16,
                    child: GridView.builder(
                      padding: const EdgeInsets.all(4),
                      physics: const NeverScrollableScrollPhysics(),
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 3,
                        mainAxisSpacing: 8,
                        crossAxisSpacing: 8,
                        childAspectRatio: 0.68,
                      ),
                      itemCount: 18,
                      itemBuilder: (context, index) {
                        final url = _posters.isNotEmpty ? _posters[index % _posters.length] : '';
                        return ClipRRect(
                          borderRadius: BorderRadius.circular(14),
                          child: url.isEmpty
                              ? _CollageFallback(index: index)
                              : NetworkPoster(url: url, memWidth: 320),
                        );
                      },
                    ),
                  ),
                ),
              ),
            ),

            // Darkening gradients so foreground reads clearly
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      AppColors.bg.withValues(alpha: 0.55),
                      AppColors.bg.withValues(alpha: 0.35),
                      AppColors.bg.withValues(alpha: 0.92),
                      AppColors.bg,
                    ],
                    stops: const [0, 0.28, 0.56, 0.74],
                  ),
                ),
              ),
            ),

            // Brand
            Positioned(
              top: topInset + 20,
              left: 24,
              right: 24,
              child: Row(
                children: [
                  const BrandMark(size: 32),
                  const SizedBox(width: 10),
                  const Text(
                    'StremioTV',
                    style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, letterSpacing: -0.2),
                  ),
                  const Spacer(),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
                    ),
                    child: const Text(
                      'HD STREAMING',
                      style: TextStyle(
                        fontSize: 9.5,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.1,
                        color: Color(0xFFD7D9E0),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Bottom sheet
            Align(
              alignment: Alignment.bottomCenter,
              child: Container(
                width: double.infinity,
                padding: EdgeInsets.fromLTRB(24, 14, 24, 22 + bottomInset),
                decoration: BoxDecoration(
                  color: const Color(0xFF12131A).withValues(alpha: 0.97),
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
                  border: Border.all(color: Colors.white.withValues(alpha: 0.08)),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.55),
                      blurRadius: 30,
                      offset: const Offset(0, -8),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 38,
                        height: 4,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'Your Entertainment\nStarts Right Here Today',
                      style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800, height: 1.22, letterSpacing: -0.4),
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'Discover movies, series, and originals. Stream anytime, anywhere effortlessly.',
                      style: TextStyle(fontSize: 13.5, color: AppColors.textSecondary, height: 1.55),
                    ),
                    const SizedBox(height: 24),
                    SizedBox(
                      width: double.infinity,
                      child: PrimaryButton(label: 'Get Started', onTap: _finishing ? null : _finish),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: OutlineActionButton(label: 'Sign In', onTap: _finishing ? null : _finish),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CollageFallback extends StatelessWidget {
  final int index;

  const _CollageFallback({required this.index});

  static const _palettes = [
    [Color(0xFF2A3142), Color(0xFF11151F)],
    [Color(0xFF3A2233), Color(0xFF150E16)],
    [Color(0xFF1E3A3C), Color(0xFF0C1417)],
    [Color(0xFF3B2E1A), Color(0xFF141008)],
    [Color(0xFF2B2544), Color(0xFF100E1A)],
    [Color(0xFF3D1F22), Color(0xFF160B0D)],
  ];

  @override
  Widget build(BuildContext context) {
    final palette = _palettes[index % _palettes.length];
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: palette,
        ),
      ),
      alignment: Alignment.center,
      child: Icon(
        index.isEven ? Icons.movie_creation_outlined : Icons.play_circle_outline_rounded,
        color: Colors.white.withValues(alpha: 0.16),
        size: 36,
      ),
    );
  }
}
