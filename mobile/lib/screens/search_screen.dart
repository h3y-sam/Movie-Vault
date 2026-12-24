import 'dart:async';

import 'package:flutter/material.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'detail_screen.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final TextEditingController _textController = TextEditingController();
  final FocusNode _focusNode = FocusNode();

  Timer? _debounce;
  List<MediaItem> _results = [];
  bool _loading = false;
  bool _searched = false;
  String? _error;
  String _activeQuery = '';
  int _requestId = 0;

  static const _suggestions = [
    'Pathaan',
    'Pushpa 2',
    'Kalki 2898 AD',
    'Jawan',
    'Animal',
    'Stree 2',
    'Salaar',
    'Farzi',
    'Hindi',
    'Action',
  ];

  @override
  void dispose() {
    _debounce?.cancel();
    _textController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _onChanged(String value) {
    _debounce?.cancel();
    final query = value.trim();
    if (query.isEmpty) {
      _requestId++;
      setState(() {
        _results = [];
        _searched = false;
        _loading = false;
        _error = null;
        _activeQuery = '';
      });
      return;
    }
    _debounce = Timer(const Duration(milliseconds: 500), () => _search(query));
  }

  Future<void> _search(String query) async {
    final keyword = query.trim();
    if (keyword.isEmpty) return;
    final requestId = ++_requestId;
    FocusScope.of(context).unfocus();
    setState(() {
      _loading = true;
      _error = null;
      _activeQuery = keyword;
    });
    try {
      final results = await ApiClient.instance.search(keyword);
      if (!mounted || requestId != _requestId) return;
      setState(() {
        _results = results;
        _loading = false;
        _searched = true;
      });
    } on ApiException catch (e) {
      if (!mounted || requestId != _requestId) return;
      setState(() {
        _loading = false;
        _searched = true;
        _error = e.message;
      });
    } catch (_) {
      if (!mounted || requestId != _requestId) return;
      setState(() {
        _loading = false;
        _searched = true;
        _error = 'Search failed. Please try again.';
      });
    }
  }

  void _applySuggestion(String value) {
    _textController.text = value;
    _textController.selection = TextSelection.collapsed(offset: value.length);
    _debounce?.cancel();
    _search(value);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 16, 20, 2),
              child: Text(
                'Search',
                style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800, letterSpacing: -0.4),
              ),
            ),
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 4, 20, 12),
              child: Text(
                'Find movies, series and more',
                style: TextStyle(fontSize: 12.5, color: AppColors.textSecondary),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
              child: Container(
                height: 50,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.search_rounded, color: AppColors.textSecondary, size: 22),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: _textController,
                        focusNode: _focusNode,
                        onChanged: _onChanged,
                        onSubmitted: (value) {
                          _debounce?.cancel();
                          _search(value);
                        },
                        textInputAction: TextInputAction.search,
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                        decoration: const InputDecoration(
                          hintText: 'Movies, series, genres…',
                          isDense: true,
                        ),
                      ),
                    ),
                    if (_textController.text.isNotEmpty)
                      GestureDetector(
                        onTap: () {
                          _textController.clear();
                          _onChanged('');
                        },
                        behavior: HitTestBehavior.opaque,
                        child: const Padding(
                          padding: EdgeInsets.all(4),
                          child: Icon(Icons.close_rounded, color: AppColors.textSecondary, size: 19),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            Expanded(child: _buildContent()),
          ],
        ),
      ),
    );
  }

  Widget _buildContent() {
    if (_loading) {
      return const _SearchSkeleton();
    }
    if (!_searched && _activeQuery.isEmpty) {
      return ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 120),
        physics: const BouncingScrollPhysics(),
        children: [
          const Text(
            'Trending searches',
            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _suggestions.map((s) {
              return GestureDetector(
                onTap: () => _applySuggestion(s),
                behavior: HitTestBehavior.opaque,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 10),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.trending_up_rounded, size: 15, color: AppColors.accent),
                      const SizedBox(width: 6),
                      Text(
                        s,
                        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 28),
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.white.withValues(alpha: 0.06)),
            ),
            child: const Row(
              children: [
                Icon(Icons.tips_and_updates_outlined, color: AppColors.accent, size: 26),
                SizedBox(width: 12),
                Expanded(
                  child: Text(
                    'Tip: search by title, genre or language — try “Pathaan” or “Comedy”.',
                    style: TextStyle(fontSize: 12.5, color: AppColors.textSecondary, height: 1.45),
                  ),
                ),
              ],
            ),
          ),
        ],
      );
    }
    if (_error != null) {
      return EmptyState(
        icon: Icons.wifi_tethering_error_rounded,
        title: 'Could not search',
        message: _error!,
        actionLabel: 'Try again',
        onAction: () => _search(_activeQuery),
      );
    }
    if (_results.isEmpty) {
      return EmptyState(
        icon: Icons.search_off_rounded,
        title: 'No results for “$_activeQuery”',
        message: 'Try a different keyword or check the spelling.',
      );
    }

    return CustomScrollView(
      physics: const BouncingScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 6, 20, 12),
            child: Text(
              '${_results.length} result${_results.length == 1 ? '' : 's'} for “$_activeQuery”',
              style: const TextStyle(fontSize: 12.5, color: AppColors.textSecondary, fontWeight: FontWeight.w600),
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 120),
          sliver: SliverGrid(
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 3,
              mainAxisSpacing: 16,
              crossAxisSpacing: 12,
              childAspectRatio: 0.56,
            ),
            delegate: SliverChildBuilderDelegate(
              (context, index) {
                final item = _results[index];
                return PosterGridTile(
                  item: item,
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => DetailScreen(item: item, similar: _results),
                      ),
                    );
                  },
                );
              },
              childCount: _results.length,
            ),
          ),
        ),
      ],
    );
  }
}

class _SearchSkeleton extends StatelessWidget {
  const _SearchSkeleton();

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 120),
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        mainAxisSpacing: 16,
        crossAxisSpacing: 12,
        childAspectRatio: 0.56,
      ),
      itemCount: 9,
      itemBuilder: (_, __) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: const [
          Expanded(child: PulseBox(height: 160, radius: 14)),
          SizedBox(height: 8),
          PulseBox(width: 80, height: 11, radius: 5),
          SizedBox(height: 6),
          PulseBox(width: 54, height: 9, radius: 5),
        ],
      ),
    );
  }
}
