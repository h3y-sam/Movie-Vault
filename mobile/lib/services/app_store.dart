import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/models.dart';

class AppPrefs {
  AppPrefs._();

  static late SharedPreferences _prefs;

  static Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
  }

  static String get baseUrl => _prefs.getString('base_url') ?? '';

  static Future<void> setBaseUrl(String value) => _prefs.setString('base_url', value);

  static bool get onboarded => _prefs.getBool('onboarded') ?? false;

  static Future<void> setOnboarded(bool value) => _prefs.setBool('onboarded', value);

  static List<MediaItem> get watchlist {
    final raw = _prefs.getString('watchlist');
    if (raw == null || raw.isEmpty) return [];
    try {
      final decoded = json.decode(raw);
      if (decoded is List) {
        final items = <MediaItem>[];
        for (final entry in decoded) {
          if (entry is Map) {
            final item = MediaItem.fromJson(Map<String, dynamic>.from(entry));
            if (item.isValid) items.add(item);
          }
        }
        return items;
      }
    } catch (_) {
      // Ignore corrupt watchlist data.
    }
    return [];
  }

  static Future<void> setWatchlist(List<MediaItem> items) {
    return _prefs.setString('watchlist', json.encode(items.map((i) => i.toJson()).toList()));
  }
}

class WatchlistController extends ChangeNotifier {
  List<MediaItem> _items = [];

  List<MediaItem> get items => List.unmodifiable(_items);

  int get count => _items.length;

  void load() {
    _items = AppPrefs.watchlist;
    notifyListeners();
  }

  bool contains(String id) => _items.any((item) => item.id == id);

  Future<void> toggle(MediaItem item) async {
    if (contains(item.id)) {
      _items.removeWhere((e) => e.id == item.id);
    } else {
      _items.insert(0, item);
    }
    await AppPrefs.setWatchlist(_items);
    notifyListeners();
  }

  Future<void> remove(String id) async {
    _items.removeWhere((e) => e.id == id);
    await AppPrefs.setWatchlist(_items);
    notifyListeners();
  }

  Future<void> clear() async {
    _items = [];
    await AppPrefs.setWatchlist(_items);
    notifyListeners();
  }
}

final WatchlistController watchlistController = WatchlistController();
