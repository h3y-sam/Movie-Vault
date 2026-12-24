import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'screens/onboarding_screen.dart';
import 'screens/root_shell.dart';
import 'services/api_client.dart';
import 'services/app_store.dart';
import 'theme/app_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(systemOverlayStyle);
  await AppPrefs.init();

  final savedBase = AppPrefs.baseUrl;
  if (savedBase.isNotEmpty) {
    ApiClient.instance.baseUrl = savedBase;
  }
  watchlistController.load();

  runApp(const StremioTvApp());
}

class StremioTvApp extends StatelessWidget {
  const StremioTvApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'StremioTV',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      home: AppPrefs.onboarded ? const RootShell() : const OnboardingScreen(),
    );
  }
}
