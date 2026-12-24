import 'package:flutter/material.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../services/app_store.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'player_screen.dart';

class DetailScreen extends StatefulWidget {
  final MediaItem item;
  final List<MediaItem> similar;

  const DetailScreen({super.key, required this.item, this.similar = const []});

  @override
  State<DetailScreen> createState() => _DetailScreenState();
}

class _DetailScreenState extends State<DetailScreen> {
  late MediaItem _item = widget.item;
  bool _loadingDetail = true;
  String? _detailError;

  List<SeasonInfo> _seasons = [];
  int _seasonIndex = 0;
  bool _loadingEpisodes = false;

  @override
  void initState() {
    super.initState();
    _loadDetail();
    if (_item.isSeries) _loadEpisodes();
  }

  Future<void> _loadDetail() async {
    try {
      final detail = await ApiClient.instance.getDetail(_item.id);
      if (!mounted) return;
      setState(() {
        _item = detail.copyWith(
          poster: detail.poster.isNotEmpty ? detail.poster : _item.poster,
          description: detail.description,
          runtime: detail.runtime,
          cast: detail.cast,
          // Ensure subjectType is preserved for isSeries detection
          subjectType: detail.subjectType,
        );
        _loadingDetail = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingDetail = false);
    }
  }

  Future<void> _loadEpisodes() async {
    setState(() => _loadingEpisodes = true);
    try {
      final seasons = await ApiClient.instance.getEpisodes(_item.id);
      if (!mounted) return;
      setState(() {
        _seasons = seasons.where((s) => s.episodes.isNotEmpty).toList();
        _seasonIndex = _seasons.isNotEmpty ? 0 : -1;
        _loadingEpisodes = false;
      });
      // If no seasons had episodes, try once more with a longer wait
      if (_seasons.isEmpty) {
        await Future<void>.delayed(const Duration(seconds: 2));
        final fallback = await ApiClient.instance.getEpisodes(_item.id);
        if (!mounted) return;
        setState(() {
          _seasons = fallback.where((s) => s.episodes.isNotEmpty).toList();
          _seasonIndex = _seasons.isNotEmpty ? 0 : -1;
          _loadingEpisodes = false;
        });
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingEpisodes = false);
    }
  }

  Future<void> _toggleWatchlist() async {
    final wasSaved = watchlistController.contains(_item.id);
    await watchlistController.toggle(_item);
    if (!mounted) return;
    showAppSnack(context, wasSaved ? 'Removed from watchlist' : 'Added to watchlist');
  }

  void _play({int season = 0, int episode = 0, String? episodeTitle}) {
    final related = widget.similar.where((e) => e.id != _item.id && e.isValid).toList();
    final queue = <PlayerQueueItem>[
      PlayerQueueItem(
        subjectId: _item.id,
        title: _item.title,
        poster: _item.poster,
        season: season,
        episode: episode,
        episodeTitle: episodeTitle,
      ),
      ...related.map((e) => PlayerQueueItem(subjectId: e.id, title: e.title, poster: e.poster)),
    ];
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => PlayerScreen(
          subjectId: _item.id,
          title: _item.title,
          poster: _item.poster,
          season: season,
          episode: episode,
          episodeTitle: episodeTitle,
          queue: queue,
          queueIndex: 0,
        ),
      ),
    );
  }

  void _playPrimary() {
    if (_item.isSeries && _seasons.isNotEmpty) {
      final season = _seasons[_seasonIndex.clamp(0, _seasons.length - 1)];
      if (season.episodes.isNotEmpty) {
        final first = season.episodes.first;
        _play(season: season.number, episode: first.number, episodeTitle: first.title);
        return;
      }
    }
    _play();
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    final topInset = MediaQuery.paddingOf(context).top;

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: Stack(
        children: [
          CustomScrollView(
            physics: const BouncingScrollPhysics(),
            slivers: [
              SliverToBoxAdapter(
                child: SizedBox(
                  height: size.height * 0.56,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      NetworkPoster(url: _item.poster, memWidth: 720),
                      DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [
                              AppColors.bg.withValues(alpha: 0.62),
                              Colors.transparent,
                              AppColors.bg.withValues(alpha: 0.28),
                              AppColors.bg,
                            ],
                            stops: const [0, 0.26, 0.62, 1],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              SliverToBoxAdapter(child: _buildBody()),
              const SliverToBoxAdapter(child: SizedBox(height: 48)),
            ],
          ),
          Positioned(
            top: topInset + 10,
            left: 16,
            right: 16,
            child: Row(
              children: [
                GlassIconButton(icon: Icons.arrow_back_rounded, onTap: () => Navigator.of(context).pop()),
                const Spacer(),
                AnimatedBuilder(
                  animation: watchlistController,
                  builder: (context, _) {
                    final saved = watchlistController.contains(_item.id);
                    return GlassIconButton(
                      icon: saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                      active: saved,
                      onTap: _toggleWatchlist,
                    );
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody() {
    final chips = <Widget>[
      if (_item.yearLabel != null) MetaChip(text: _item.yearLabel!),
      MetaChip(text: _item.typeLabel),
      if (_item.runtimeLabel != null) MetaChip(text: _item.runtimeLabel!),
      if (_item.scoreLabel != null)
        MetaChip(icon: Icons.star_rounded, iconColor: AppColors.accent, text: _item.scoreLabel!),
      const MetaChip(text: 'HD'),
    ];

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            _item.title,
            style: const TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w800,
              height: 1.16,
              letterSpacing: -0.4,
            ),
          ),
          const SizedBox(height: 14),
          Wrap(spacing: 8, runSpacing: 8, children: chips),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: PrimaryButton(
                  label: _item.isSeries ? 'Play Episode 1' : 'Watch Now',
                  icon: Icons.play_arrow_rounded,
                  onTap: _playPrimary,
                  height: 52,
                ),
              ),
              const SizedBox(width: 10),
              AnimatedBuilder(
                animation: watchlistController,
                builder: (context, _) {
                  final saved = watchlistController.contains(_item.id);
                  return SizedBox(
                    width: 52,
                    height: 52,
                    child: GlassIconButton(
                      icon: saved ? Icons.bookmark_rounded : Icons.bookmark_add_outlined,
                      active: saved,
                      size: 52,
                      onTap: _toggleWatchlist,
                    ),
                  );
                },
              ),
            ],
          ),
          const SizedBox(height: 22),
          if (_loadingDetail)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8),
              child: Row(
                children: [
                  SizedBox(
                    width: 14,
                    height: 14,
                    child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.accent),
                  ),
                  SizedBox(width: 8),
                  Text(
                    'Loading details…',
                    style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                  ),
                ],
              ),
            )
          else if (_item.description.isNotEmpty) ...[
            const _SectionHeading(title: 'Synopsis'),
            const SizedBox(height: 8),
            Text(
              _item.description,
              style: const TextStyle(
                color: Color(0xFFC4C6D0),
                fontSize: 13.5,
                height: 1.6,
              ),
            ),
            const SizedBox(height: 24),
          ] else if (_detailError != null) ...[
            Text(
              _detailError!,
              style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
            ),
            const SizedBox(height: 20),
          ],
          if (_item.cast.isNotEmpty) ...[
            const _SectionHeading(title: 'Top Cast'),
            const SizedBox(height: 12),
            SizedBox(
              height: 106,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                physics: const BouncingScrollPhysics(),
                itemCount: _item.cast.length,
                separatorBuilder: (_, __) => const SizedBox(width: 16),
                itemBuilder: (context, index) {
                  final member = _item.cast[index];
                  return SizedBox(
                    width: 68,
                    child: Column(
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: AppColors.surfaceHigh,
                            border: Border.all(color: Colors.white.withValues(alpha: 0.1), width: 1.5),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: member.avatar.isEmpty
                              ? Center(
                                  child: Text(
                                    member.name.isNotEmpty ? member.name[0].toUpperCase() : '?',
                                    style: const TextStyle(
                                      fontSize: 20,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.accent,
                                    ),
                                  ),
                                )
                              : NetworkPoster(url: member.avatar, memWidth: 160),
                        ),
                        const SizedBox(height: 7),
                        Text(
                          member.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                        ),
                        if (member.role.isNotEmpty) ...[
                          const SizedBox(height: 1),
                          Text(
                            member.role,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: const TextStyle(fontSize: 9.5, color: AppColors.textMuted),
                          ),
                        ],
                      ],
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 24),
          ],
          if (_item.isSeries) _buildEpisodes(),
          if (widget.similar.isNotEmpty) ...[
            const _SectionHeading(title: 'More like this'),
            const SizedBox(height: 12),
            SizedBox(
              height: 230,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                physics: const BouncingScrollPhysics(),
                clipBehavior: Clip.none,
                itemCount: widget.similar.where((e) => e.id != _item.id).length,
                separatorBuilder: (_, __) => const SizedBox(width: 12),
                itemBuilder: (context, index) {
                  final item = widget.similar.where((e) => e.id != _item.id).toList()[index];
                  return SizedBox(
                    width: 122,
                    child: PosterGridTile(
                      item: item,
                      onTap: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => DetailScreen(item: item, similar: widget.similar),
                          ),
                        );
                      },
                    ),
                  );
                },
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildEpisodes() {
    if (_loadingEpisodes) {
      return const Padding(
        padding: EdgeInsets.only(bottom: 24),
        child: Row(
          children: [
            SizedBox(
              width: 14,
              height: 14,
              child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.accent),
            ),
            SizedBox(width: 8),
            Text('Loading episodes…', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
          ],
        ),
      );
    }
    if (_seasons.isEmpty) return const SizedBox.shrink();

    final season = _seasons[_seasonIndex.clamp(0, _seasons.length - 1)];

    // If no episodes in any season, show a message instead of empty list
    final totalEpCount = _seasons.fold(0, (a, s) => a + s.episodes.length);
    if (totalEpCount == 0) {
      return const Padding(
        padding: EdgeInsets.only(bottom: 24),
        child: Row(
          children: [
            SizedBox(
              width: 14,
              height: 14,
              child: Icon(Icons.info_outline_rounded, color: AppColors.textMuted, size: 14),
            ),
            SizedBox(width: 8),
            Text(
              'No episode data available for this series',
              style: TextStyle(fontSize: 12, color: AppColors.textMuted),
            ),
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const _SectionHeading(title: 'Episodes'),
            const Spacer(),
            if (_seasons.length > 1)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<int>(
                    value: _seasonIndex,
                    dropdownColor: AppColors.surfaceHigh,
                    borderRadius: BorderRadius.circular(14),
                    icon: const Icon(Icons.expand_more_rounded, size: 18, color: AppColors.textSecondary),
                    style: const TextStyle(
                      fontFamily: 'PlusJakartaSans',
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                    items: List.generate(
                      _seasons.length,
                      (i) => DropdownMenuItem(
                        value: i,
                        child: Text('Season ${_seasons[i].number}'),
                      ),
                    ),
                    onChanged: (value) {
                      if (value != null) setState(() => _seasonIndex = value);
                    },
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        ...List.generate(season.episodes.length, (index) {
          final ep = season.episodes[index];
          return Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Material(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(14),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () => _play(season: season.number, episode: ep.number, episodeTitle: ep.title),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  child: Row(
                    children: [
                      Container(
                        width: 34,
                        height: 34,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: AppColors.surfaceHigh,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          '${ep.number}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          ep.title.isNotEmpty ? ep.title : 'Episode ${ep.number}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600),
                        ),
                      ),
                      const Icon(Icons.play_circle_fill_rounded, color: AppColors.accent, size: 26),
                    ],
                  ),
                ),
              ),
            ),
          );
        }),
        const SizedBox(height: 16),
        // Show total episode count at the bottom
        if (_seasons.length > 1 || season.episodes.length > 1)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(
              'Episode ${_seasonIndex + 1} of ${_seasons.length} • ${totalEpCount} episodes total',
              style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
            ),
          ),
      ],
    );
  }
}

class _SectionHeading extends StatelessWidget {
  final String title;

  const _SectionHeading({required this.title});

  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, letterSpacing: -0.1),
    );
  }
}
