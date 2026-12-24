String str(dynamic value) {
  if (value == null) return '';
  if (value is String) return value.trim();
  return value.toString();
}

/// Removes emoji / non-ASCII decoration from section titles and tidies spacing.
String cleanSectionTitle(String raw) {
  final cleaned = raw
      .replaceAll(RegExp(r'[^\x20-\x7E]+'), ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
  return cleaned.isEmpty ? raw.trim() : cleaned;
}

class CastMember {
  final String name;
  final String role;
  final String avatar;

  const CastMember({required this.name, this.role = '', this.avatar = ''});

  factory CastMember.fromJson(Map<String, dynamic> json) => CastMember(
        name: str(json['name']),
        role: str(json['role']),
        avatar: str(json['avatar']),
      );

  Map<String, dynamic> toJson() => {'name': name, 'role': role, 'avatar': avatar};
}

class MediaItem {
  final String id;
  final String title;
  final String poster;
  final String score;
  final String releaseYear;
  final String runtime;
  final String description;
  final int subjectType;
  final List<CastMember> cast;

  const MediaItem({
    required this.id,
    required this.title,
    required this.poster,
    this.score = '',
    this.releaseYear = '',
    this.runtime = '',
    this.description = '',
    this.subjectType = 1,
    this.cast = const [],
  });

  bool get isValid =>
      id.isNotEmpty &&
      id != '0' &&
      title.isNotEmpty &&
      title.toLowerCase() != 'unknown' &&
      title.toLowerCase() != 'null';

  bool get isSeries => subjectType == 2;

  String get typeLabel => isSeries ? 'Series' : 'Movie';

  /// Score suitable for display, or null when the backend has no rating.
  String? get scoreLabel {
    if (score.isEmpty) return null;
    final lower = score.toLowerCase();
    if (lower == 'n/a' || lower == 'null' || lower == '0' || lower == '0.0') return null;
    return score;
  }

  String? get runtimeLabel {
    if (runtime.isEmpty || runtime.toLowerCase() == 'null') return null;
    return runtime;
  }

  String? get yearLabel {
    if (releaseYear.isEmpty || releaseYear.toLowerCase() == 'n/a') return null;
    return releaseYear;
  }

  factory MediaItem.fromJson(Map<String, dynamic> json) {
    final rawType = json['subjectType'] ?? json['type'];
    var subjectType = 1;
    if (rawType is int) {
      subjectType = rawType;
    } else if (rawType is num) {
      subjectType = rawType.toInt();
    } else if (rawType is String) {
      subjectType = int.tryParse(rawType) ??
          ((rawType.toLowerCase().contains('series') || rawType.toLowerCase().contains('tv'))
              ? 2
              : 1);
    }

    final cast = <CastMember>[];
    final rawCast = json['cast'];
    if (rawCast is List) {
      for (final entry in rawCast) {
        if (entry is Map) {
          cast.add(CastMember.fromJson(Map<String, dynamic>.from(entry)));
        }
      }
    }

    return MediaItem(
      id: str(json['subjectId'] ?? json['id']),
      title: str(json['title'] ?? json['name']),
      poster: str(json['poster'] ?? json['cover']),
      score: str(json['score'] ?? json['imdbRatingValue']),
      releaseYear: str(json['releaseTime'] ?? json['year']),
      runtime: str(json['runtime']),
      description: str(json['description']),
      subjectType: subjectType,
      cast: cast,
    );
  }

  Map<String, dynamic> toJson() => {
        'subjectId': id,
        'title': title,
        'poster': poster,
        'score': score,
        'releaseTime': releaseYear,
        'runtime': runtime,
        'description': description,
        'subjectType': subjectType,
        'cast': cast.map((c) => c.toJson()).toList(),
      };

  MediaItem copyWith({
    String? poster,
    String? description,
    String? runtime,
    List<CastMember>? cast,
    int? subjectType,
  }) {
    return MediaItem(
      id: id,
      title: title,
      poster: (poster != null && poster.isNotEmpty) ? poster : this.poster,
      score: score,
      releaseYear: releaseYear,
      runtime: (runtime != null && runtime.isNotEmpty) ? runtime : this.runtime,
      description: (description != null && description.isNotEmpty) ? description : this.description,
      subjectType: subjectType ?? this.subjectType,
      cast: (cast != null && cast.isNotEmpty) ? cast : this.cast,
    );
  }
}

class HomeSection {
  final String title;
  final String type;
  final List<MediaItem> items;

  const HomeSection({required this.title, required this.type, required this.items});

  String get displayTitle => cleanSectionTitle(title);

  factory HomeSection.fromJson(Map<String, dynamic> json) {
    final items = <MediaItem>[];
    final rawItems = json['items'];
    if (rawItems is List) {
      for (final entry in rawItems) {
        if (entry is Map) {
          final item = MediaItem.fromJson(Map<String, dynamic>.from(entry));
          if (item.isValid) items.add(item);
        }
      }
    }
    return HomeSection(
      title: str(json['title']),
      type: str(json['type'] ?? json['subjectType']),
      items: items,
    );
  }
}

class EpisodeItem {
  final int number;
  final String title;

  const EpisodeItem({required this.number, required this.title});

  factory EpisodeItem.fromJson(Map<String, dynamic> json) {
    final rawNumber = json['episodeNumber'] ?? json['episode'] ?? json['number'];
    return EpisodeItem(
      number: int.tryParse(str(rawNumber)) ?? 1,
      title: str(json['title'] ?? json['name']),
    );
  }
}

class SeasonInfo {
  final int number;
  final List<EpisodeItem> episodes;

  const SeasonInfo({required this.number, required this.episodes});

  factory SeasonInfo.fromJson(Map<String, dynamic> json) {
    final episodes = <EpisodeItem>[];
    final rawEpisodes = json['episodes'];
    if (rawEpisodes is List) {
      for (final entry in rawEpisodes) {
        if (entry is Map) {
          episodes.add(EpisodeItem.fromJson(Map<String, dynamic>.from(entry)));
        }
      }
    }
    return SeasonInfo(
      number: int.tryParse(str(json['seasonNumber'] ?? json['season'])) ?? 1,
      episodes: episodes,
    );
  }
}

class StreamInfo {
  final String url;
  final String cookie;
  final String referer;
  final String quality;
  final List<String> qualityList;
  final String streamId;
  final bool isHevc;
  final bool isHls;
  final double duration;
  final int season;
  final int episode;

  const StreamInfo({
    required this.url,
    this.cookie = '',
    this.referer = '',
    this.quality = '',
    this.qualityList = const [],
    this.streamId = '',
    this.isHevc = false,
    this.isHls = false,
    this.duration = 0,
    this.season = 0,
    this.episode = 0,
  });

  factory StreamInfo.fromJson(Map<String, dynamic> json) {
    final qualities = <String>[];
    final rawList = json['qualityList'];
    if (rawList is List) {
      for (final q in rawList) {
        final value = str(q);
        if (value.isNotEmpty && !qualities.any((e) => e.toLowerCase() == value.toLowerCase())) {
          qualities.add(value);
        }
      }
    }
    final rawDuration = json['duration'];
    double duration = 0;
    if (rawDuration is num) duration = rawDuration.toDouble();
    if (rawDuration is String) duration = double.tryParse(rawDuration) ?? 0;

    return StreamInfo(
      url: str(json['url']),
      cookie: str(json['cookie']),
      referer: str(json['referer']),
      quality: str(json['quality']),
      qualityList: qualities,
      streamId: str(json['streamId'] ?? json['resource_id']),
      isHevc: json['isHevc'] == true || json['isHevc'] == 1 || str(json['isHevc']) == 'true',
      isHls: json['isHls'] == true || json['isHls'] == 1 || str(json['isHls']) == 'true',
      duration: duration,
      season: int.tryParse(str(json['season'])) ?? 0,
      episode: int.tryParse(str(json['episode'])) ?? 0,
    );
  }
}
