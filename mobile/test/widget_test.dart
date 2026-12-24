import 'package:flutter_test/flutter_test.dart';

import 'package:stremiotv_mobile/models/models.dart';

void main() {
  test('MediaItem parses backend shape and exposes display helpers', () {
    final item = MediaItem.fromJson({
      'subjectId': '123',
      'title': 'Bouma [Hindi]',
      'poster': 'https://example.com/poster.jpg',
      'score': '8.1',
      'releaseTime': '2026',
      'runtime': '1h 55m',
      'subjectType': 1,
      'description': 'A story.',
    });

    expect(item.isValid, isTrue);
    expect(item.isSeries, isFalse);
    expect(item.typeLabel, 'Movie');
    expect(item.scoreLabel, '8.1');
    expect(item.yearLabel, '2026');
  });

  test('Unknown placeholders are treated as invalid', () {
    final item = MediaItem.fromJson({'subjectId': '', 'title': 'Unknown'});
    expect(item.isValid, isFalse);
  });

  test('cleanSectionTitle strips emoji decorations', () {
    expect(cleanSectionTitle('🔥Trending Now'), 'Trending Now');
    expect(cleanSectionTitle('🆓Free Now!'), 'Free Now!');
  });
}
