class JoinResult {
  const JoinResult({
    required this.participationId,
    required this.activityId,
    required this.chatId,
    required this.chatStatus,
  });

  final int participationId;
  final int activityId;
  final int chatId;
  final String chatStatus;

  factory JoinResult.fromJson(Map<String, dynamic> json) {
    return JoinResult(
      participationId: json['participation_id'] as int,
      activityId: json['activity_id'] as int,
      chatId: json['chat_id'] as int,
      chatStatus: json['chat_status'] as String,
    );
  }
}


class ChatAccess {
  const ChatAccess({
    required this.activityId,
    required this.chatId,
    required this.chatStatus,
    required this.canChat,
    required this.scheduledCloseAt,
  });

  final int activityId;
  final int chatId;
  final String chatStatus;
  final bool canChat;
  final DateTime? scheduledCloseAt;

  factory ChatAccess.fromJson(Map<String, dynamic> json) {
    return ChatAccess(
      activityId: json['activity_id'] as int,
      chatId: json['chat_id'] as int,
      chatStatus: json['chat_status'] as String,
      canChat: json['can_chat'] as bool,
      scheduledCloseAt: json['scheduled_close_at'] == null
          ? null
          : DateTime.parse(json['scheduled_close_at'] as String),
    );
  }
}
