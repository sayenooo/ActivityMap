import 'package:flutter/material.dart';

import 'activity_repository.dart';
import 'participation_model.dart';


class ChatAccessScreen extends StatelessWidget {
  const ChatAccessScreen({
    super.key,
    required this.activityId,
    required this.repository,
  });

  final int activityId;
  final ActivityRepository repository;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Participant Chat')),
      body: FutureBuilder<ChatAccess>(
        future: repository.getChatAccess(activityId),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Text(
                  snapshot.error.toString(),
                  textAlign: TextAlign.center,
                ),
              ),
            );
          }

          final access = snapshot.data!;
          return Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.forum_outlined, size: 64),
                  const SizedBox(height: 16),
                  Text(
                    'Chat access granted',
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                  const SizedBox(height: 12),
                  Text('Chat ID: ${access.chatId}'),
                  Text('Status: ${access.chatStatus}'),
                  const SizedBox(height: 20),
                  const Text(
                    'Realtime messages are the next increment. '
                    'This screen proves the participant-only chat boundary.',
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'After an activity ends, its participant chat remains '
                    'open for 24 hours before closing automatically.',
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
