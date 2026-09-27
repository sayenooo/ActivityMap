import 'package:flutter/material.dart';

import '../../core/api_client.dart';
import 'activity_model.dart';
import 'activity_repository.dart';
import 'chat_access_screen.dart';


class ActivityDetailScreen extends StatefulWidget {
  const ActivityDetailScreen({
    super.key,
    required this.activity,
    required this.repository,
  });

  final Activity activity;
  final ActivityRepository repository;

  @override
  State<ActivityDetailScreen> createState() => _ActivityDetailScreenState();
}


class _ActivityDetailScreenState extends State<ActivityDetailScreen> {
  bool _joining = false;
  bool _joined = false;
  String? _message;

  Future<void> _join() async {
    setState(() {
      _joining = true;
      _message = null;
    });

    try {
      await widget.repository.join(widget.activity.id);
      if (mounted) {
        setState(() {
          _joined = true;
          _message = 'Joined. Participant chat access is ready.';
        });
      }
    } on ApiException catch (exc) {
      if (exc.statusCode == 409 && exc.message.contains('already joined')) {
        if (mounted) {
          setState(() {
            _joined = true;
            _message = 'You already joined this activity.';
          });
        }
      } else if (mounted) {
        setState(() => _message = exc.message);
      }
    } finally {
      if (mounted) {
        setState(() => _joining = false);
      }
    }
  }

  void _openChat() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ChatAccessScreen(
          activityId: widget.activity.id,
          repository: widget.repository,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final activity = widget.activity;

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
          if (_message != null) ...[
            const SizedBox(height: 12),
            Text(_message!),
          ],
          const SizedBox(height: 20),
          FilledButton.icon(
            onPressed: _joining || _joined ? null : _join,
            icon: const Icon(Icons.login),
            label: Text(
              _joining ? 'Joining...' : (_joined ? 'Joined' : 'Join Activity'),
            ),
          ),
          if (_joined) ...[
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: _openChat,
              icon: const Icon(Icons.forum_outlined),
              label: const Text('Open Participant Chat'),
            ),
          ],
        ],
      ),
    );
  }
}
