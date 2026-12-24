import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/models.dart';

class ApiException implements Exception {
  final String message;
  const ApiException(this.message);

  @override
  String toString() => message;
}

class PlaybackCandidate {
  final String id;
  final String label;
  final String url;
  final Map<String, String> headers;
  const PlaybackCandidate({
    required this.id,
    required this.label,
    required this.url,
    this.headers = const {},
  });
}

class ApiClient {
  ApiClient._();

  static final ApiClient instance = ApiClient._();

  static const String defaultBaseUrl = 'https://movie-vault-1-mx3d.onrender.com';

  String baseUrl = defaultBaseUrl;

  String get _base {
    var value = baseUrl.trim();
    if (value.isEmpty) value = defaultBaseUrl;
    while (value.endsWith('/')) {
      value = value.substring(0, value.length - 1);
    }
    return value;
  }

  Future<Map<String, dynamic>> _getJson(
    String path, {
    Map<String, String>? query,
    int timeoutSeconds = 60,
  }) async {
    final uri = Uri.parse('$_base$path').replace(queryParameters: query);
    http.Response response;
    try {
      response = await http
          .get(uri, headers: const {'Accept': 'application/json'})
          .timeout(Duration(seconds: timeoutSeconds));
    } on TimeoutException {
      throw const ApiException('The server took too long to respond. It may be waking up — please try again.');
    } catch (_) {
      throw const ApiException('Could not reach the server. Check your connection and try again.');
    }

    if (response.statusCode != 200) {
      final retryableStatus = response.statusCode == 502 || response.statusCode == 503 || response.statusCode == 504;
      throw ApiException(
        retryableStatus
            ? 'The server is waking up (${response.statusCode}). Please try again in a moment.'
            : 'Server error (${response.statusCode}). Please try again.',
      );
    }

    try {
      final decoded = json.decode(utf8.decode(response.bodyBytes));
      if (decoded is Map<String, dynamic>) return decoded;
      throw const FormatException('Expected a JSON object');
    } catch (_) {
      throw const ApiException('Unexpected response from the server.');
    }
  }

  Future<List<HomeSection>> getHome() async {
    final json = await _getJson('/home', timeoutSeconds: 70);
    final data = json['data'];
    final rawList = data is Map ? data['list'] : json['list'];
    final sections = <HomeSection>[];
    if (rawList is List) {
      for (final entry in rawList) {
        if (entry is Map) {
          final section = HomeSection.fromJson(Map<String, dynamic>.from(entry));
          if (section.items.isNotEmpty && section.title.trim().isNotEmpty) {
            sections.add(section);
          }
        }
      }
    }
    return sections;
  }

  Future<List<MediaItem>> search(String query) async {
    final keyword = query.trim();
    if (keyword.isEmpty) return [];
    final json = await _getJson('/search', query: {'q': keyword}, timeoutSeconds: 60);
    final data = json['data'];
    final rawItems = data is Map ? data['items'] : json['items'];
    final items = <MediaItem>[];
    final seen = <String>{};
    if (rawItems is List) {
      for (final entry in rawItems) {
        if (entry is Map) {
          final item = MediaItem.fromJson(Map<String, dynamic>.from(entry));
          if (item.isValid && seen.add(item.id)) items.add(item);
        }
      }
    }
    return items;
  }

  Future<MediaItem> getDetail(String subjectId) async {
    final json = await _getJson('/detail/${Uri.encodeComponent(subjectId)}', timeoutSeconds: 60);
    final data = json['data'];
    if (data is Map) {
      return MediaItem.fromJson(Map<String, dynamic>.from(data));
    }
    throw const ApiException('Could not load details for this title.');
  }

  Future<List<SeasonInfo>> getEpisodes(String subjectId) async {
    final json = await _getJson('/episodes/${Uri.encodeComponent(subjectId)}', timeoutSeconds: 60);
    final data = json['data'];
    final rawSeasons = data is Map ? data['seasons'] : null;
    final seasons = <SeasonInfo>[];
    if (rawSeasons is List) {
      for (final entry in rawSeasons) {
        if (entry is Map) {
          final season = SeasonInfo.fromJson(Map<String, dynamic>.from(entry));
          if (season.episodes.isNotEmpty) seasons.add(season);
        }
      }
    }
    return seasons;
  }

  Future<StreamInfo> getStream(
    String subjectId, {
    required int season,
    required int episode,
    String quality = '720p',
  }) async {
    ApiException? lastError;
    for (var attempt = 0; attempt < 3; attempt++) {
      try {
        final json = await _getJson(
          '/stream/${Uri.encodeComponent(subjectId)}',
          query: {
            'season': '$season',
            'episode': '$episode',
            'quality': quality.toLowerCase(),
          },
          timeoutSeconds: 90,
        );
        final stream = StreamInfo.fromJson(json);
        if (stream.url.isEmpty) {
          throw const ApiException('No stream is available for this title right now.');
        }
        return stream;
      } on ApiException catch (e) {
        lastError = e;
        // Retry on timeout/cold-start/5xx failures.
        final msg = e.message.toLowerCase();
        final retryable = msg.contains('too long') ||
            msg.contains('reach the server') ||
            msg.contains('waking up') ||
            msg.contains('502') ||
            msg.contains('503') ||
            msg.contains('504') ||
            msg.contains('try again');
        if (attempt < 2 && retryable) {
          await Future<void>.delayed(Duration(milliseconds: 1500 * (attempt + 1)));
          continue;
        }
        rethrow;
      }
    }
    throw lastError ?? const ApiException('No stream is available for this title right now.');
  }

  /// Mirrors the web player: HEVC/MPD streams go through the backend HLS
  /// transcode endpoint; other streams go through the media proxy.
  String resolvePlaybackUrl(
    String subjectId,
    StreamInfo stream,
    int season,
    int episode,
    String quality,
  ) {
    return resolvePlaybackCandidates(subjectId, stream, season, episode, quality).first.url;
  }

  List<PlaybackCandidate> resolvePlaybackCandidates(
    String subjectId,
    StreamInfo stream,
    int season,
    int episode,
    String quality,
  ) {
    final upstream = stream.url.toLowerCase();
    final needsTranscode = stream.isHevc ||
        RegExp(r'\.mpd(?:$|\?)').hasMatch(upstream) ||
        RegExp(r'h265|x265|hev1|h\.265|hevc').hasMatch(upstream);
    final isMpd = RegExp(r'\.mpd(?:$|\?)').hasMatch(upstream);

    String compatUrl() {
      final uri = Uri.parse('$_base/play-compat-hls/${Uri.encodeComponent(subjectId)}/playlist.m3u8');
      return uri.replace(queryParameters: {
        'season': '$season',
        'episode': '$episode',
        'quality': quality.toLowerCase(),
        if (stream.streamId.isNotEmpty) 'resource_id': stream.streamId,
      }).toString();
    }

    String proxyUrl() {
      final uri = Uri.parse('$_base/proxy-media');
      return uri.replace(queryParameters: {
        'url': stream.url,
        if (stream.cookie.isNotEmpty) 'cookie': stream.cookie,
        if (stream.referer.isNotEmpty) 'referer': stream.referer,
      }).toString();
    }

    final candidates = <PlaybackCandidate>[];

    if (needsTranscode) {
      // MPD/HEVC is most reliable through backend HLS transcode.
      candidates.add(PlaybackCandidate(id: 'compat', label: 'Server 1 (HLS)', url: compatUrl()));
      // Some players/devices can handle the proxied file directly.
      candidates.add(PlaybackCandidate(id: 'proxy', label: 'Server 2 (Proxy)', url: proxyUrl()));
    } else {
      // Direct/proxy first for quick start; compat as fallback.
      candidates.add(PlaybackCandidate(id: 'proxy', label: 'Server 1 (Proxy)', url: proxyUrl()));
      if (!isMpd && stream.url.isNotEmpty) {
        final headers = <String, String>{};
        if (stream.cookie.isNotEmpty) headers['Cookie'] = stream.cookie;
        if (stream.referer.isNotEmpty) headers['Referer'] = stream.referer;
        candidates.add(PlaybackCandidate(id: 'direct', label: 'Server 2 (Direct)', url: stream.url, headers: headers));
      }
      candidates.add(PlaybackCandidate(id: 'compat', label: 'Server 3 (HLS)', url: compatUrl()));
    }

    // Deduplicate by URL.
    final seen = <String>{};
    return candidates.where((c) => seen.add(c.url)).toList();
  }

  Future<bool> checkHealth() async {
    try {
      await _getJson('/health', timeoutSeconds: 15);
      return true;
    } catch (_) {
      return false;
    }
  }
}
