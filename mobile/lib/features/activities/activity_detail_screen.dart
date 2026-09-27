import 'package:flutter/material.dart';

import 'activity_model.dart';


class ActivityDetailScreen extends StatelessWidget {
  const ActivityDetailScreen({super.key, required this.activity});

  final Activity activity;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(activity.title)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            activity.title,
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 8),
          Text('${activity.category} • ${activity.status}'),
          const SizedBox(height: 20),
          Text(activity.description),
          const SizedBox(height: 24),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.place_outlined),
            title: Text(activity.locationName),
            subtitle: Text(
              '${activity.latitude.toStringAsFixed(5)}, '
              '${activity.longitude.toStringAsFixed(5)}',
            ),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.schedule_outlined),
            title: const Text('Time'),
            subtitle: Text(
              '${activity.startAt.toLocal()}\n${activity.endAt.toLocal()}',
            ),
          ),
          if (activity.capacity != null)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.groups_outlined),
              title: const Text('Capacity'),
              subtitle: Text('${activity.capacity} participants'),
            ),
          const SizedBox(height: 24),
          const FilledButton.icon(
            onPressed: null,
            icon: Icon(Icons.login),
            label: Text('Join — Week 8'),
          ),
        ],
      ),
    );
  }
}
