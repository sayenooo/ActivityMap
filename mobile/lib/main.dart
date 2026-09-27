import 'package:flutter/material.dart';

import 'features/activities/activity_map_screen.dart';
import 'features/auth/auth_screen.dart';


void main() {
  runApp(const ActivityMapApp());
}


class ActivityMapApp extends StatefulWidget {
  const ActivityMapApp({super.key});

  @override
  State<ActivityMapApp> createState() => _ActivityMapAppState();
}


class _ActivityMapAppState extends State<ActivityMapApp> {
  String? _token;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'ActivityMap',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
        useMaterial3: true,
      ),
      home: _token == null
          ? AuthScreen(
              onAuthenticated: (token) => setState(() => _token = token),
            )
          : ActivityMapScreen(
              token: _token!,
              onLogout: () => setState(() => _token = null),
            ),
    );
  }
}
