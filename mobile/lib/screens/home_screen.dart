import 'dart:async';

import 'package:flutter/material.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../services/app_store.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'detail_screen.dart';
import 'player_screen.dart';
import 'section_screen.dart';

class HomeScreen extends StatefulWidget {
  final VoidCallback onOpenProfile;

  const HomeScreen({super.key, required this.onOpenProfile});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<HomeSection> _sections = [];
  List<HomeSection> _heroTabs = [];
  bool _loading = true;
  String? _error;
  bool _slowNetwork = false;
  int _tabIndex = 0;
  int _heroIndex = 0;
  Timer? _slowTimer;

  final PageController _pageController = PageController(viewportFraction: 0.62);
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _slowTimer?.cancel();
    _pageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _load({bool showSpinner = true}) async {
    _slowTimer?.cancel();
    if (showSpinner) {
      setState(() {
        _loading = true;
        _error = null;
        _slowNetwork = false;
      });
      _slowTimer = Timer(const Duration(seconds: 4), () {
        if (mounted && _loading) setState(() => _slowNetwork = true);
      });
    }

    try {
      final sections = await ApiClient.instance.getHome();
      if (!mounted) return;
      _slowTimer?.cancel();
      final tabs = _pickHeroTabs(sections);
      setState(() {
        _sections = sections;
        _heroTabs = tabs;
        _tabIndex = tabs.isEmpty ? 0 : _tabIndex.clamp(0, tabs.length - 1);
        _heroIndex = 0;
        _loading = false;
        _error = null;
        _slowNetwork = false;
      });
      if (_pageController.hasClients) _pageController.jumpToPage(0);
    } on ApiException catch (e) {
      if (!mounted) return;
      _slowTimer?.cancel();
      setState(() {
        _loading = false;
        _error = e.message;
        _slowNetwork = false;
      });
    } catch (_) {
      if (!mounted) return;
      _slowTimer?.cancel();
      setState(() {
        _loading = false;
        _error = 'Something went wrong while loading the catalog.';
        _slowNetwork = false;
      });
    }
  }

  List<HomeSection> _pickHeroTabs(List<HomeSection> sections) {
    const patterns = ['Trending', 'Cinema', 'Bollywood', 'South Indian', 'Indian Drama', 'Original K-Dramas'];
    final picked = <HomeSection>[];
    for (final pattern in patterns) {
      for (final section in sections) {
        if (picked.contains(section)) continue;
        final title = section.displayTitle.toLowerCase();
        if (title.contains(pattern.toLowerCase()) && section.items.isNotEmpty) {
          picked.add(section);
          break;
        }
      }
    }
    if (picked.isEmpty) {
      picked.addAll(sections.where((s) => s.items.isNotEmpty).take(6));
    }
    return picked
        .take(6)
        .map((s) => HomeSection(title: s.title, type: s.type, items: s.items.take(8).toList()))
        .toList();
  }

  String _tabLabel(HomeSection section) {
    final title = section.displayTitle;
    final lower = title.toLowerCase();
    if (lower.contains('k-drama')) return 'K-Drama';
    if (lower.contains('indian drama')) return 'Drama';
    return title;
  }

  List<HomeSection> get _rowSections => _sections.where((section) {
        final title = section.displayTitle.toLowerCase();
        if (section.items.isEmpty) return false;
        if (title == 'in banner' || title.contains('join us')) return false;
        return true;
      }).toList();

  void _selectTab(int index) {
    if (index == _tabIndex) return;
    setState(() {
      _tabIndex = index;
      _heroIndex = 0;
    });
    if (_pageController.hasClients) {
      _pageController.jumpToPage(0);
    }
    if (_scrollController.hasClients && _scrollController.offset > 0) {
      _scrollController.animateTo(
        0,
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
      );
    }
  }

  void _openDetail(MediaItem item, List<MediaItem> similar) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => DetailScreen(item: item, similar: similar)),
    );
  }

  void _watchNow(MediaItem item, List<MediaItem> similar) {
    if (item.isSeries) {
      _openDetail(item, similar);
      return;
    }
    // Heuristic: Hot Short TV style items are usually short portrait clips.
    final lowerTitle = _heroTabs.isNotEmpty
        ? _heroTabs[_tabIndex.clamp(0, _heroTabs.length - 1)].displayTitle.toLowerCase()
        : '';
    final shortSection = lowerTitle.contains('short') || lowerTitle.contains('reel') || lowerTitle.contains('story');
    final queue = <PlayerQueueItem>[
      PlayerQueueItem(subjectId: item.id, title: item.title, poster: item.poster),
      ...similar.where((e) => e.id != item.id && e.isValid).take(20).map(
            (e) => PlayerQueueItem(subjectId: e.id, title: e.title, poster: e.poster),
          ),
    ];
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => PlayerScreen(
          subjectId: item.id,
          title: item.title,
          poster: item.poster,
          season: 0,
          episode: 0,
          startPortrait: shortSection,
          queue: queue,
          queueIndex: 0,
        ),
      ),
    );
  }

  Future<void> _toggleWatchlist(MediaItem item) async {
    final wasSaved = watchlistController.contains(item.id);
    await watchlistController.toggle(item);
    if (!mounted) return;
    showAppSnack(context, wasSaved ? 'Removed from watchlist' : 'Added to watchlist');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            _buildHeader(),
            if (!_loading || _sections.isNotEmpty) _buildTabs(),
            Expanded(child: _buildContent()),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 10, 16, 4),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [AppColors.accent, Color(0xFFE58B2A)],
              ),
            ),
            alignment: Alignment.center,
            child: const Icon(Icons.person_rounded, color: Color(0xFF20160A), size: 27),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    const Icon(Icons.location_on_outlined, size: 12.5, color: AppColors.textSecondary),
                    const SizedBox(width: 3),
                    Text(
                      'India',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                const Text(
                  'Hello, Cinephile',
                  style: TextStyle(fontSize: 19.5, fontWeight: FontWeight.w800, letterSpacing: -0.2),
                ),
              ],
            ),
          ),
          GlassIconButton(
            icon: Icons.notifications_none_rounded,
            onTap: () => showAppSnack(context, 'No new notifications'),
          ),
          const SizedBox(width: 8),
          GlassIconButton(
            icon: Icons.menu_rounded,
            onTap: widget.onOpenProfile,
          ),
        ],
      ),
    );
  }

  Widget _buildTabs() {
    if (_heroTabs.isEmpty) return const SizedBox(height: 6);
    return SizedBox(
      height: 48,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
        itemCount: _heroTabs.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final active = index == _tabIndex;
          return GestureDetector(
            onTap: () => _selectTab(index),
            behavior: HitTestBehavior.opaque,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: active ? AppColors.accent : AppColors.surface,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: active ? Colors.transparent : Colors.white.withValues(alpha: 0.07),
                ),
              ),
              child: Text(
                _tabLabel(_heroTabs[index]),
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: active ? Colors.black : const Color(0xFFD2D4DC),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildContent() {
    if (_loading && _sections.isEmpty) {
      return _HomeSkeleton(showSlowHint: _slowNetwork);
    }
    if (_error != null && _sections.isEmpty) {
      return EmptyState(
        icon: Icons.wifi_tethering_error_rounded,
        title: 'Could not load movies',
        message: _error!,
        actionLabel: 'Try again',
        onAction: _load,
      );
    }
    if (_sections.isEmpty || _heroTabs.isEmpty) {
      return EmptyState(
        icon: Icons.movie_filter_outlined,
        title: 'Nothing to watch yet',
        message: 'The catalog is empty right now. Pull down or tap below to try again.',
        actionLabel: 'Refresh',
        onAction: _load,
      );
    }

    final rows = _rowSections;
    return RefreshIndicator(
      onRefresh: () => _load(showSpinner: false),
      color: AppColors.accent,
      backgroundColor: AppColors.surfaceHigh,
      child: CustomScrollView(
        controller: _scrollController,
        physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
        slivers: [
          SliverToBoxAdapter(child: _buildHeroBlock()),
          SliverToBoxAdapter(child: _buildForYouHeader(rows.length)),
          SliverList.builder(
            itemCount: rows.length,
            itemBuilder: (context, index) {
              final section = rows[index];
              return _SectionRow(
                section: section,
                onTapItem: (item) => _openDetail(item, section.items),
                onSeeAll: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => SectionScreen(section: section),
                    ),
                  );
                },
              );
            },
          ),
          const SliverToBoxAdapter(child: SizedBox(height: 120)),
        ],
      ),
    );
  }

  Widget _buildHeroBlock() {
    final tab = _heroTabs[_tabIndex];
    final items = tab.items;
    final safeIndex = _heroIndex.clamp(0, items.length - 1);
    final item = items[safeIndex];

    return Column(
      children: [
        const SizedBox(height: 4),
        SizedBox(
          height: 336,
          child: PageView.builder(
            controller: _pageController,
            itemCount: items.length,
            onPageChanged: (index) => setState(() => _heroIndex = index),
            itemBuilder: (context, index) => _HeroCard(
              controller: _pageController,
              index: index,
              item: items[index],
              onTap: () => _openDetail(items[index], items),
            ),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(items.length, (index) {
            final active = index == _heroIndex;
            return AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              margin: const EdgeInsets.symmetric(horizontal: 2.5),
              width: active ? 18 : 5,
              height: 5,
              decoration: BoxDecoration(
                color: active ? AppColors.accent : Colors.white.withValues(alpha: 0.22),
                borderRadius: BorderRadius.circular(3),
              ),
            );
          }),
        ),
        const SizedBox(height: 10),
        if (item.yearLabel != null)
          Text(
            item.yearLabel!,
            style: const TextStyle(
              fontSize: 11.5,
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.4,
            ),
          ),
        const SizedBox(height: 4),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 26),
          child: Text(
            item.title,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w800,
              height: 1.15,
              letterSpacing: -0.3,
            ),
          ),
        ),
        const SizedBox(height: 10),
        Wrap(
          alignment: WrapAlignment.center,
          spacing: 8,
          runSpacing: 8,
          children: [
            MetaChip(text: item.typeLabel),
            if (item.runtimeLabel != null) MetaChip(text: item.runtimeLabel!),
            if (item.scoreLabel != null)
              MetaChip(icon: Icons.star_rounded, iconColor: AppColors.accent, text: item.scoreLabel!),
          ],
        ),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            GestureDetector(
              onTap: () => _watchNow(item, items),
              behavior: HitTestBehavior.opaque,
              child: Container(
                height: 46,
                padding: const EdgeInsets.symmetric(horizontal: 22),
                decoration: BoxDecoration(
                  color: AppColors.accent,
                  borderRadius: BorderRadius.circular(23),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.accent.withValues(alpha: 0.22),
                      blurRadius: 18,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.play_arrow_rounded, color: Colors.black, size: 22),
                    const SizedBox(width: 5),
                    Text(
                      item.isSeries ? 'Watch Series' : 'Watch Now',
                      style: const TextStyle(
                        color: Colors.black,
                        fontWeight: FontWeight.w800,
                        fontSize: 14,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 10),
            AnimatedBuilder(
              animation: watchlistController,
              builder: (context, _) {
                final saved = watchlistController.contains(item.id);
                return GlassIconButton(
                  icon: saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                  active: saved,
                  onTap: () => _toggleWatchlist(item),
                );
              },
            ),
            const SizedBox(width: 8),
            GlassIconButton(
              icon: Icons.info_outline_rounded,
              onTap: () => _openDetail(item, items),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildForYouHeader(int count) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 4),
      child: Row(
        children: [
          const Text(
            'For you',
            style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800, letterSpacing: -0.2),
          ),
          const Spacer(),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.white.withValues(alpha: 0.06)),
            ),
            child: Text(
              '$count collections',
              style: const TextStyle(
                fontSize: 10.5,
                color: AppColors.textSecondary,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HeroCard extends StatelessWidget {
  final PageController controller;
  final int index;
  final MediaItem item;
  final VoidCallback onTap;

  const _HeroCard({
    required this.controller,
    required this.index,
    required this.item,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: controller,
      builder: (context, child) {
        double page = 0;
        if (controller.hasClients && controller.position.haveDimensions) {
          page = controller.page ?? controller.initialPage.toDouble();
        }
        final delta = (index - page).clamp(-1.6, 1.6).toDouble();
        final distance = delta.abs().clamp(0.0, 1.0).toDouble();
        final matrix = Matrix4.identity()
          ..setEntry(3, 2, 0.0018)
          ..translateByDouble(0.0, distance * 16.0, 0.0, 1.0)
          ..rotateY(delta * 0.38)
          ..scaleByDouble(1.0 - distance * 0.14, 1.0 - distance * 0.14, 1.0, 1.0);
        return Transform(alignment: Alignment.center, transform: matrix, child: child);
      },
      child: GestureDetector(
        onTap: onTap,
        behavior: HitTestBehavior.opaque,
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 7, vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.6),
                blurRadius: 24,
                offset: const Offset(0, 14),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: Stack(
              fit: StackFit.expand,
              children: [
                NetworkPoster(url: item.poster, memWidth: 520),
                DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Colors.black.withValues(alpha: 0.18),
                        Colors.transparent,
                        Colors.black.withValues(alpha: 0.35),
                      ],
                      stops: const [0, 0.42, 1],
                    ),
                  ),
                ),
                Positioned.fill(
                  child: IgnorePointer(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
                      ),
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
}

class _SectionRow extends StatelessWidget {
  final HomeSection section;
  final ValueChanged<MediaItem> onTapItem;
  final VoidCallback onSeeAll;

  const _SectionRow({
    required this.section,
    required this.onTapItem,
    required this.onSeeAll,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 14, 10),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  section.displayTitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.1,
                  ),
                ),
              ),
              GestureDetector(
                onTap: onSeeAll,
                behavior: HitTestBehavior.opaque,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'See all',
                        style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textSecondary.withValues(alpha: 0.95),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const Icon(Icons.chevron_right_rounded, size: 17, color: AppColors.textSecondary),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        SizedBox(
          height: 226,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 20),
            itemCount: section.items.length,
            separatorBuilder: (_, __) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final item = section.items[index];
              return SizedBox(
                width: 118,
                child: GestureDetector(
                  onTap: () => onTapItem(item),
                  behavior: HitTestBehavior.opaque,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      AspectRatio(
                        aspectRatio: 2 / 3,
                        child: Stack(
                          children: [
                            Positioned.fill(
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(14),
                                child: NetworkPoster(url: item.poster, memWidth: 300),
                              ),
                            ),
                            Positioned.fill(
                              child: IgnorePointer(
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: Colors.white.withValues(alpha: 0.08)),
                                    gradient: LinearGradient(
                                      begin: Alignment.topCenter,
                                      end: Alignment.bottomCenter,
                                      colors: [
                                        Colors.transparent,
                                        Colors.transparent,
                                        Colors.black.withValues(alpha: 0.3),
                                      ],
                                      stops: const [0, 0.68, 1],
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            if (item.scoreLabel != null)
                              Positioned(left: 6, bottom: 6, child: MiniRating(score: item.scoreLabel!)),
                          ],
                        ),
                      ),
                      const SizedBox(height: 7),
                      Text(
                        item.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        [
                          if (item.yearLabel != null) item.yearLabel!,
                          item.typeLabel,
                        ].join(' • '),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10.5,
                          color: AppColors.textMuted,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _HomeSkeleton extends StatelessWidget {
  final bool showSlowHint;

  const _HomeSkeleton({required this.showSlowHint});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 120),
      physics: const NeverScrollableScrollPhysics(),
      children: [
        if (showSlowHint)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const SizedBox(
                  width: 13,
                  height: 13,
                  child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.accent),
                ),
                const SizedBox(width: 8),
                Text(
                  'Waking up the projector…',
                  style: TextStyle(fontSize: 12, color: AppColors.textSecondary.withValues(alpha: 0.95)),
                ),
              ],
            ),
          ),
        Column(
          children: [
            const PulseBox(width: 232, height: 304, radius: 24),
            const SizedBox(height: 18),
            const PulseBox(width: 82, height: 20, radius: 8),
            const SizedBox(height: 10),
            const PulseBox(width: 158, height: 22, radius: 8),
            const SizedBox(height: 14),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: const [
                PulseBox(width: 62, height: 26, radius: 16),
                SizedBox(width: 8),
                PulseBox(width: 62, height: 26, radius: 16),
                SizedBox(width: 8),
                PulseBox(width: 62, height: 26, radius: 16),
              ],
            ),
          ],
        ),
        const SizedBox(height: 28),
        const Row(
          children: [
            PulseBox(width: 92, height: 20, radius: 8),
            Spacer(),
            PulseBox(width: 56, height: 14, radius: 7),
          ],
        ),
        const SizedBox(height: 14),
        SizedBox(
          height: 208,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: 4,
            separatorBuilder: (_, __) => const SizedBox(width: 12),
            itemBuilder: (_, __) => Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                PulseBox(width: 118, height: 177, radius: 14),
                SizedBox(height: 8),
                PulseBox(width: 88, height: 12, radius: 6),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
