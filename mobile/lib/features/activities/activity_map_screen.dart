import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../../core/api_client.dart';
import 'activity_detail_screen.dart';
import 'activity_model.dart';
import 'activity_repository.dart';


class ActivityMapScreen extends StatefulWidget {
  const ActivityMapScreen({
    super.key,
    required this.token,
    required this.onLogout,
  });

  final String token;
  final VoidCallback onLogout;

  @override
  State<ActivityMapScreen> createState() => _ActivityMapScreenState();
}


class _ActivityMapScreenState extends State<ActivityMapScreen> {
  late final ApiClient _apiClient;
  late final ActivityRepository _repository;
  late Future<List<Activity>> _activities;

  @override
  void initState() {
    super.initState();
    _apiClient = ApiClient(token: widget.token);
    _repository = ActivityRepository(_apiClient);
    _reload();
  }

  void _reload() {
    _activities = _repository.listActivities();
  }

  @override
  void dispose() {
    _apiClient.close();
    super.dispose();
  }

  void _openActivity(Activity activity) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ActivityDetailScreen(
          activity: activity,
          repository: _repository,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('ActivityMap'),
        actions: [
          IconButton(
            tooltip: 'Refresh activities',
            onPressed: () => setState(_reload),
            icon: const Icon(Icons.refresh),
          ),
          IconButton(
            tooltip: 'Logout',
            onPressed: widget.onLogout,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: FutureBuilder<List<Activity>>(
        future: _activities,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(snapshot.error.toString(), textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: () => setState(_reload),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            );
          }

          final activities = snapshot.data ?? const <Activity>[];
          final center = activities.isEmpty
              ? const LatLng(37.5665, 126.9780)
              : LatLng(activities.first.latitude, activities.first.longitude);

          return Stack(
            children: [
              FlutterMap(
                options: MapOptions(
                  initialCenter: center,
                  initialZoom: activities.isEmpty ? 11 : 14,
                ),
                children: [
                  TileLayer(
                    urlTemplate:
                        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                    userAgentPackageName: 'com.activitymap.mobile',
                  ),
                  MarkerLayer(
                    markers: [
                      for (final activity in activities)
                        Marker(
                          point: LatLng(
                            activity.latitude,
                            activity.longitude,
                          ),
                          width: 48,
                          height: 48,
                          child: GestureDetector(
                            onTap: () => _openActivity(activity),
                            child: const Icon(
                              Icons.location_pin,
                              size: 46,
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SimpleAttributionWidget(
                    source: Text('OpenStreetMap contributors'),
                  ),
                ],
              ),
              if (activities.isEmpty)
                const Positioned(
                  left: 20,
                  right: 20,
                  bottom: 24,
                  child: Card(
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Text(
                        'No active activities. Run the backend demo seed, '
                        'then tap refresh.',
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
