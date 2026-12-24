import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:video_player/video_player.dart';

import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';

class PlayerQueueItem {
  final String subjectId;
  final String title;
  final String poster;
  final int season;
  final int episode;
  final String? episodeTitle;

  const PlayerQueueItem({
    required this.subjectId,
    required this.title,
    required this.poster,
    this.season = 0,
    this.episode = 0,
    this.episodeTitle,
  });
}

class PlayerScreen extends StatefulWidget {
  final String subjectId;
  final String title;
  final String poster;
  final int season;
  final int episode;
  final String? episodeTitle;
  final bool startPortrait;
  final List<PlayerQueueItem> queue;
  final int queueIndex;

  const PlayerScreen({
    super.key,
    required this.subjectId,
    required this.title,
    required this.poster,
    this.season = 0,
    this.episode = 0,
    this.episodeTitle,
    this.startPortrait = false,
    this.queue = const [],
    this.queueIndex = 0,
  });

  bool get hasNext => queue.isNotEmpty && queueIndex >= 0 && queueIndex < queue.length - 1;

  @override
  State<PlayerScreen> createState() => _PlayerScreenState();
}

class _PlayerScreenState extends State<PlayerScreen> {
  static const List<double> _speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
  static const MethodChannel _screenChannel = MethodChannel('stremiotv/screen');

  VideoPlayerController? _controller;

  bool _loading = true;
  String? _error;
  bool _controlsVisible = true;
  bool _fullscreen = true;
  bool _initialized = false;
  bool _portraitMode = false;
  double _speed = 1.0;
  String _quality = '720p';
  List<String> _qualities = const ['480p', '720p'];
  List<PlaybackCandidate> _candidates = const [];
  int _serverIndex = 0;
  // Tracks if we've already resolved playback candidates (even if no server initialized yet)
  bool _candidatesResolved = false;
  Timer? _hideTimer;
  int _requestId = 0;

  @override
  void initState() {
    super.initState();
    _portraitMode = widget.startPortrait;
    if (_portraitMode) {
      _enterImmersivePortrait();
    } else {
      _enterImmersiveLandscape();
    }
    _setKeepScreenOn(true);
    _loadStream();
  }

  @override
  void dispose() {
    _hideTimer?.cancel();
    _controller?.removeListener(_onVideoChanged);
    _controller?.dispose();
    _setKeepScreenOn(false);
    _restoreSystemUi();
    super.dispose();
  }

  void _setKeepScreenOn(bool enabled) {
    _screenChannel.invokeMethod<void>('keepScreenOn', enabled).catchError((_) {});
  }

  void _enterImmersiveLandscape() {
    SystemChrome.setPreferredOrientations([
      DeviceOrientation.landscapeLeft,
      DeviceOrientation.landscapeRight,
    ]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  }

  void _enterImmersivePortrait() {
    SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  }

  void _restoreSystemUi() {
    SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    SystemChrome.setSystemUIOverlayStyle(systemOverlayStyle);
  }

  void _toggleFullscreen() {
    setState(() => _fullscreen = !_fullscreen);
    if (_fullscreen) {
      if (_portraitMode) {
        _enterImmersivePortrait();
      } else {
        _enterImmersiveLandscape();
      }
    } else {
      SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
      SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    }
  }

  Future<void> _loadStream({String? quality, int serverIndex = 0}) async {
    final requestId = ++_requestId;
    final requestedQuality = quality ?? _quality;
    _hideTimer?.cancel();

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final targetSeason = widget.season;
      final targetEpisode = widget.episode;
      final stream = await ApiClient.instance.getStream(
        widget.subjectId,
        season: targetSeason,
        episode: targetEpisode,
        quality: requestedQuality,
      );
      final available = stream.qualityList.isNotEmpty
          ? stream.qualityList
          : const ['480p', '720p'];
      final resolvedQuality = stream.quality.trim();
      final actualQuality = available.firstWhere(
            (q) => q.toLowerCase() == resolvedQuality.toLowerCase(),
            orElse: () => resolvedQuality.isNotEmpty ? resolvedQuality : requestedQuality,
          );
      final candidates = ApiClient.instance.resolvePlaybackCandidates(
        widget.subjectId,
        stream,
        targetSeason,
        targetEpisode,
        actualQuality,
      );
      // Store candidates immediately so server switching UI is available right away.
      _candidatesResolved = true;
      _candidates = candidates;
      if (candidates.isEmpty) {
        throw const ApiException('No playable server was found for this title.');
      }
      final startIndex = serverIndex.clamp(0, candidates.length - 1);

      Object? lastError;
      for (var i = startIndex; i < candidates.length; i++) {
        if (!mounted || requestId != _requestId) return;
        final candidate = candidates[i];
        try {
          final previous = _controller;
          _controller = null;
          previous?.removeListener(_onVideoChanged);
          await previous?.dispose();

          final controller = VideoPlayerController.networkUrl(
            Uri.parse(candidate.url),
            httpHeaders: candidate.headers,
            videoPlayerOptions: VideoPlayerOptions(mixWithOthers: false),
          );
          await controller.initialize().timeout(const Duration(seconds: 45));
          await controller.setPlaybackSpeed(_speed);
          await controller.play();
          controller.addListener(_onVideoChanged);

          if (!mounted || requestId != _requestId) {
            controller.dispose();
            return;
          }

          final isPortraitVideo = controller.value.isInitialized && controller.value.size.height > controller.value.size.width + 20;
          if (isPortraitVideo && !_portraitMode) {
            _portraitMode = true;
            _enterImmersivePortrait();
          } else if (!isPortraitVideo && _portraitMode && !widget.startPortrait) {
            _portraitMode = false;
            _enterImmersiveLandscape();
          }

          setState(() {
            _controller = controller;
            _qualities = available;
            _quality = actualQuality;
            _candidates = candidates;
            _serverIndex = i;
            _initialized = true;
            _loading = false;
          });
          _scheduleHide();
          return;
        } catch (e) {
          lastError = e;
          // Try next server automatically.
        }
      }

      if (!mounted || requestId != _requestId) return;
      final message = lastError is ApiException
          ? lastError.message
          : 'This title could not be played right now. Try another server.';
      setState(() {
        _loading = false;
        _error = message;
        _candidates = candidates;
        _serverIndex = startIndex;
        _qualities = available;
        _quality = actualQuality;
      });
    } catch (e) {
      if (!mounted || requestId != _requestId) return;
      // Fallback: try backend compat HLS directly (it resolves streams internally).
      final fallback = PlaybackCandidate(
        id: 'compat-fallback',
        label: 'Server 1 (HLS)',
        url: Uri.parse('${ApiClient.instance.baseUrl}/play-compat-hls/${Uri.encodeComponent(widget.subjectId)}/playlist.m3u8')
            .replace(queryParameters: {
          'season': '${widget.season}',
          'episode': '${widget.episode}',
          'quality': (quality ?? _quality).toLowerCase(),
        }).toString(),
      );
      for (var attempt = 0; attempt < 2; attempt++) {
        try {
          final previous = _controller;
          _controller = null;
          previous?.removeListener(_onVideoChanged);
          await previous?.dispose();
          final controller = VideoPlayerController.networkUrl(
            Uri.parse(fallback.url),
            videoPlayerOptions: VideoPlayerOptions(mixWithOthers: false),
          );
          await controller.initialize().timeout(const Duration(seconds: 45));
          await controller.setPlaybackSpeed(_speed);
          await controller.play();
          controller.addListener(_onVideoChanged);
          if (!mounted || requestId != _requestId) {
            controller.dispose();
            return;
          }
          setState(() {
            _controller = controller;
            _candidates = [fallback];
            _serverIndex = 0;
            _initialized = true;
            _loading = false;
          });
          _scheduleHide();
          return;
        } catch (_) {
          if (attempt == 0) {
            await Future<void>.delayed(const Duration(milliseconds: 1500));
            continue;
          }
          // Ignore and show the original error.
        }
      }
      final message = e is ApiException ? e.message : 'This title could not be played right now.';
      setState(() {
        _loading = false;
        _error = message;
        _candidates = [fallback];
        _serverIndex = 0;
      });
    }
  }

  void _onVideoChanged() {
    if (mounted) setState(() {});
  }

  void _scheduleHide() {
    _hideTimer?.cancel();
    _hideTimer = Timer(const Duration(milliseconds: 4500), () {
      if (mounted && (_controller?.value.isPlaying ?? false)) {
        setState(() => _controlsVisible = false);
      }
    });
  }

  void _toggleControls() {
    setState(() => _controlsVisible = !_controlsVisible);
    if (_controlsVisible) _scheduleHide();
  }

  void _togglePlay() {
    final controller = _controller;
    if (controller == null) return;
    if (controller.value.isPlaying) {
      controller.pause();
      _hideTimer?.cancel();
    } else {
      controller.play();
      _scheduleHide();
    }
    setState(() {});
  }

  Future<void> _seekBy(Duration offset) async {
    final controller = _controller;
    if (controller == null) return;
    final value = controller.value;
    var target = value.position + offset;
    if (target < Duration.zero) target = Duration.zero;
    if (target > value.duration) target = value.duration;
    await controller.seekTo(target);
    _scheduleHide();
  }

  String _format(Duration d) {
    if (d.isNegative) d = Duration.zero;
    final hours = d.inHours;
    final minutes = d.inMinutes.remainder(60);
    final seconds = d.inSeconds.remainder(60);
    if (hours > 0) {
      return '$hours:${minutes.toString().padLeft(2, '0')}:${seconds.toString().padLeft(2, '0')}';
    }
    return '${minutes.toString().padLeft(2, '0')}:${seconds.toString().padLeft(2, '0')}';
  }

  Future<void> _showSpeedSheet() async {
    _hideTimer?.cancel();
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Playback speed', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _speeds.map((s) {
                  final active = (s - _speed).abs() < 0.01;
                  return GestureDetector(
                    onTap: () async {
                      Navigator.of(context).pop();
                      await _controller?.setPlaybackSpeed(s);
                      if (mounted) setState(() => _speed = s);
                      _scheduleHide();
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      decoration: BoxDecoration(
                        color: active ? AppColors.accent : AppColors.surfaceHigh,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        s == s.roundToDouble() ? '${s.toInt()}x' : '${s}x',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: active ? Colors.black : Colors.white,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
      ),
    );
    if (mounted) _scheduleHide();
  }

  Future<void> _showQualitySheet() async {
    _hideTimer?.cancel();
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Video quality', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _qualities.map((q) {
                  final active = q.toLowerCase() == _quality.toLowerCase();
                  return GestureDetector(
                    onTap: () {
                      Navigator.of(context).pop();
                      if (!active) _loadStream(quality: q);
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      decoration: BoxDecoration(
                        color: active ? AppColors.accent : AppColors.surfaceHigh,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        q,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: active ? Colors.black : Colors.white,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
      ),
    );
    if (mounted) _scheduleHide();
  }

  Future<void> _showServerSheet() async {
    // Show server sheet if we have candidates resolved from the API,
    // even if no server has initialized playback yet.
    if (!_candidatesResolved && _candidates.isEmpty) return;
    _hideTimer?.cancel();
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Server', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              const Text(
                'If a video does not play, switch server.',
                style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
              ),
              const SizedBox(height: 14),
              ...List.generate(_candidates.length, (index) {
                final candidate = _candidates[index];
                final active = index == _serverIndex;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Material(
                    color: active ? AppColors.accent.withValues(alpha: 0.14) : AppColors.surfaceHigh,
                    borderRadius: BorderRadius.circular(14),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () {
                        Navigator.of(context).pop();
                        if (!active) _loadStream(serverIndex: index);
                      },
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                        child: Row(
                          children: [
                            Icon(
                              active ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded,
                              color: active ? AppColors.accent : AppColors.textMuted,
                              size: 20,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                candidate.label,
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                  color: active ? Colors.white : AppColors.textSecondary,
                                ),
                              ),
                            ),
                            if (active)
                              const Text('Active', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.accent)),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }),
            ],
          ),
        ),
      ),
    );
    if (mounted) _scheduleHide();
  }

  void _playNextInQueue() {
    if (!widget.hasNext) return;
    final nextIndex = widget.queueIndex + 1;
    final next = widget.queue[nextIndex];
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => PlayerScreen(
          subjectId: next.subjectId,
          title: next.title,
          poster: next.poster,
          season: next.season,
          episode: next.episode,
          episodeTitle: next.episodeTitle,
          startPortrait: _portraitMode || widget.startPortrait,
          queue: widget.queue,
          queueIndex: nextIndex,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    final value = controller?.value;
    final isPlaying = value?.isPlaying ?? false;
    final position = value?.position ?? Duration.zero;
    final duration = value?.duration ?? Duration.zero;
    final buffering = _loading || (value != null && value.isBuffering && !value.hasError);
    final aspectRatio = (value != null && value.isInitialized && value.aspectRatio > 0)
        ? value.aspectRatio
        : 16 / 9;

    return Scaffold(
      backgroundColor: Colors.black,
      body: PopScope(
        canPop: true,
        onPopInvokedWithResult: (didPop, _) {
          if (didPop) _restoreSystemUi();
        },
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (controller != null && _initialized)
              Center(
                child: AspectRatio(
                  aspectRatio: aspectRatio,
                  child: VideoPlayer(controller),
                ),
              )
            else
              Center(
                child: AspectRatio(
                  aspectRatio: 16 / 9,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      if (widget.poster.isNotEmpty)
                        Opacity(opacity: 0.32, child: NetworkPoster(url: widget.poster, memWidth: 600)),
                      const ColoredBox(color: Color(0x66000000)),
                    ],
                  ),
                ),
              ),

            // Tap surface to toggle controls
            Positioned.fill(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: _toggleControls,
                onDoubleTapDown: (details) {
                  final width = MediaQuery.sizeOf(context).width;
                  if (details.localPosition.dx < width / 2) {
                    _seekBy(const Duration(seconds: -10));
                  } else {
                    _seekBy(const Duration(seconds: 10));
                  }
                },
                onDoubleTap: () {},
                onVerticalDragEnd: widget.hasNext
                    ? (details) {
                        final v = details.primaryVelocity ?? 0;
                        if (v < -350) _playNextInQueue();
                      }
                    : null,
              ),
            ),

            if (buffering && _error == null)
              const Center(
                child: SizedBox(
                  width: 34,
                  height: 34,
                  child: CircularProgressIndicator(strokeWidth: 3, color: AppColors.accent),
                ),
              ),

            if (_error != null) _buildError(),

            // Controls overlay
            IgnorePointer(
              ignoring: !_controlsVisible,
              child: AnimatedOpacity(
                opacity: _controlsVisible ? 1 : 0,
                duration: const Duration(milliseconds: 220),
                child: Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Colors.black.withValues(alpha: 0.72),
                        Colors.transparent,
                        Colors.transparent,
                        Colors.black.withValues(alpha: 0.82),
                      ],
                      stops: const [0, 0.28, 0.62, 1],
                    ),
                  ),
                  child: SafeArea(
                    child: Column(
                      children: [
                        _buildTopBar(),
                        Expanded(child: _buildCenterControls(isPlaying)),
                        _buildBottomBar(position, duration, controller),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTopBar() {
    final subtitle = widget.episodeTitle != null && widget.episodeTitle!.isNotEmpty
        ? widget.episodeTitle!
        : (widget.season > 0 ? 'S${widget.season} • E${widget.episode}' : null);

    return Padding(
      padding: const EdgeInsets.fromLTRB(10, 6, 14, 0),
      child: Row(
        children: [
          GlassIconButton(
            icon: Icons.arrow_back_rounded,
            size: 38,
            onTap: () => Navigator.of(context).maybePop(),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  widget.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800),
                ),
                if (subtitle != null)
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 10.5, color: AppColors.textSecondary),
                  ),
              ],
            ),
          ),
          GestureDetector(
            onTap: _showServerSheet,
            behavior: HitTestBehavior.opaque,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.5),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.dns_outlined, size: 15, color: Colors.white),
                  const SizedBox(width: 4),
                  Text(
                    _candidatesResolved && _candidates.isNotEmpty ? 'S${_serverIndex + 1}' : _candidatesResolved ? 'Server resolving...' : 'Server',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: _showQualitySheet,
            behavior: HitTestBehavior.opaque,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.5),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.hd_outlined, size: 16, color: Colors.white),
                  const SizedBox(width: 4),
                  Text(
                    _quality,
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 8),
          GlassIconButton(
            icon: _fullscreen ? Icons.fullscreen_exit_rounded : Icons.fullscreen_rounded,
            size: 38,
            onTap: _toggleFullscreen,
          ),
        ],
      ),
    );
  }

  Widget _buildCenterControls(bool isPlaying) {
    if (_error != null || _loading) return const SizedBox.shrink();
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _RoundControl(icon: Icons.replay_10_rounded, size: 46, onTap: () => _seekBy(const Duration(seconds: -10))),
        const SizedBox(width: 34),
        _RoundControl(
          icon: isPlaying ? Icons.pause_rounded : Icons.play_arrow_rounded,
          size: 66,
          filled: true,
          onTap: _togglePlay,
        ),
        const SizedBox(width: 34),
        _RoundControl(icon: Icons.forward_10_rounded, size: 46, onTap: () => _seekBy(const Duration(seconds: 10))),
      ],
    );
  }

  Widget _buildBottomBar(Duration position, Duration duration, VideoPlayerController? controller) {
    final safeDuration = duration.inMilliseconds > 0 ? duration : Duration.zero;
    final maxMs = safeDuration.inMilliseconds > 0 ? safeDuration.inMilliseconds.toDouble() : 1.0;
    final posMs = position.inMilliseconds.clamp(0, safeDuration.inMilliseconds).toDouble();

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 14, 8),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (widget.hasNext)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  GestureDetector(
                    onTap: _playNextInQueue,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text('Next', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                          SizedBox(width: 4),
                          Icon(Icons.skip_next_rounded, size: 18, color: Colors.white),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          if (widget.hasNext && _portraitMode)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Text(
                'Swipe up for next',
                style: TextStyle(fontSize: 10, color: Colors.white.withValues(alpha: 0.65), fontWeight: FontWeight.w600),
              ),
            ),
          Row(
            children: [
              Text(
                _format(position),
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.white),
              ),
              Expanded(
                child: SliderTheme(
                  data: SliderTheme.of(context).copyWith(
                    trackHeight: 3,
                    thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 6),
                    overlayShape: const RoundSliderOverlayShape(overlayRadius: 14),
                    activeTrackColor: AppColors.accent,
                    inactiveTrackColor: Colors.white.withValues(alpha: 0.24),
                    thumbColor: AppColors.accent,
                    overlayColor: AppColors.accent.withValues(alpha: 0.2),
                  ),
                  child: Slider(
                    value: posMs.clamp(0, maxMs),
                    max: maxMs,
                    onChanged: controller == null || safeDuration.inMilliseconds == 0
                        ? null
                        : (value) async {
                            _hideTimer?.cancel();
                            await controller.seekTo(Duration(milliseconds: value.round()));
                          },
                    onChangeEnd: (_) => _scheduleHide(),
                  ),
                ),
              ),
              Text(
                _format(safeDuration),
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.white),
              ),
              const SizedBox(width: 10),
              GestureDetector(
                onTap: _showSpeedSheet,
                behavior: HitTestBehavior.opaque,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    '${_speed}x',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildError() {
    return Center(
      child: Container(
        constraints: const BoxConstraints(maxWidth: 460),
        margin: const EdgeInsets.symmetric(horizontal: 28),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
        decoration: BoxDecoration(
          color: const Color(0xF215161D),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: Colors.white.withValues(alpha: 0.09)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline_rounded, color: AppColors.accent, size: 34),
            const SizedBox(height: 10),
            const Text(
              'Playback failed',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            Text(
              _error ?? '',
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 12, color: AppColors.textSecondary, height: 1.45),
            ),
            const SizedBox(height: 16),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              alignment: WrapAlignment.center,
              children: [
                SizedBox(
                  width: 150,
                  child: PrimaryButton(
                    label: 'Try again',
                    height: 44,
                    onTap: () {
                      _requestId++;
                      _loadStream(serverIndex: _serverIndex);
                    },
                  ),
                ),
                if (_candidates.length > 1)
                  SizedBox(
                    width: 150,
                    child: OutlineActionButton(
                      label: 'Switch server',
                      height: 44,
                      onTap: _showServerSheet,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _RoundControl extends StatelessWidget {
  final IconData icon;
  final double size;
  final bool filled;
  final VoidCallback onTap;

  const _RoundControl({
    required this.icon,
    required this.size,
    required this.onTap,
    this.filled = false,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: filled ? AppColors.accent : Colors.black.withValues(alpha: 0.45),
      shape: CircleBorder(
        side: BorderSide(color: Colors.white.withValues(alpha: filled ? 0.0 : 0.16)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          width: size,
          height: size,
          child: Icon(icon, color: filled ? Colors.black : Colors.white, size: size * 0.56),
        ),
      ),
    );
  }
}
