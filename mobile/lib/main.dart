import 'package:flutter/material.dart';

import 'features/activities/activity_list_screen.dart';


void main() {
  runApp(const ActivityMapApp());
}


class ActivityMapApp extends StatelessWidget {
  const ActivityMapApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'ActivityMap',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
        useMaterial3: true,
      ),
      home: const ActivityListScreen(),
    );
  }
}
