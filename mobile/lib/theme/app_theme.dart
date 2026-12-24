import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class AppColors {
  static const bg = Color(0xFF090A0E);
  static const bgSoft = Color(0xFF0F1016);
  static const surface = Color(0xFF15161D);
  static const surfaceHigh = Color(0xFF1D1F28);
  static const accent = Color(0xFFF6C453);
  static const accentWarm = Color(0xFFF0A63A);
  static const textPrimary = Color(0xFFFFFFFF);
  static const textSecondary = Color(0xFFA2A5B4);
  static const textMuted = Color(0xFF6C7080);
  static const border = Color(0x14FFFFFF);
  static const success = Color(0xFF4ADE80);
  static const danger = Color(0xFFFF6B6B);
}

ThemeData buildAppTheme() {
  final base = ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    scaffoldBackgroundColor: AppColors.bg,
    fontFamily: 'PlusJakartaSans',
    colorScheme: const ColorScheme.dark(
      primary: AppColors.accent,
      onPrimary: Colors.black,
      secondary: AppColors.accent,
      onSecondary: Colors.black,
      surface: AppColors.surface,
      onSurface: AppColors.textPrimary,
      error: AppColors.danger,
    ),
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(
      fontFamily: 'PlusJakartaSans',
      bodyColor: AppColors.textPrimary,
      displayColor: AppColors.textPrimary,
    ),
    splashColor: AppColors.accent.withValues(alpha: 0.08),
    highlightColor: Colors.transparent,
    dividerColor: AppColors.border,
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: AppColors.surface,
      surfaceTintColor: Colors.transparent,
      modalBackgroundColor: AppColors.surface,
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: AppColors.surfaceHigh,
      contentTextStyle: const TextStyle(
        fontFamily: 'PlusJakartaSans',
        color: Colors.white,
        fontSize: 13,
        fontWeight: FontWeight.w500,
      ),
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
    inputDecorationTheme: const InputDecorationTheme(
      filled: false,
      border: InputBorder.none,
      hintStyle: TextStyle(color: AppColors.textMuted, fontSize: 14),
    ),
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        TargetPlatform.android: FadeUpwardsPageTransitionsBuilder(),
      },
    ),
  );
}

const systemOverlayStyle = SystemUiOverlayStyle(
  statusBarColor: Colors.transparent,
  statusBarIconBrightness: Brightness.light,
  statusBarBrightness: Brightness.dark,
  systemNavigationBarColor: AppColors.bg,
  systemNavigationBarIconBrightness: Brightness.light,
);
