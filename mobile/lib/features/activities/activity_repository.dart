import '../../core/api_client.dart';
import 'activity_model.dart';
import 'participation_model.dart';


class ActivityRepository {
  ActivityRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<List<Activity>> listActivities() async {
    final payload = await _apiClient.getJson('/activities') as List<dynamic>;
    return payload
        .map((item) => Activity.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<Activity> getActivity(int id) async {
    final payload =
        await _apiClient.getJson('/activities/$id') as Map<String, dynamic>;
    return Activity.fromJson(payload);
  }

  Future<JoinResult> join(int activityId) async {
    final payload = await _apiClient.postJson(
      '/activities/$activityId/join',
    ) as Map<String, dynamic>;
    return JoinResult.fromJson(payload);
  }

  Future<void> leave(int activityId) async {
    await _apiClient.deleteJson('/activities/$activityId/join');
  }

  Future<ChatAccess> getChatAccess(int activityId) async {
    final payload = await _apiClient.getJson(
      '/activities/$activityId/chat-access',
    ) as Map<String, dynamic>;
    return ChatAccess.fromJson(payload);
  }
}
