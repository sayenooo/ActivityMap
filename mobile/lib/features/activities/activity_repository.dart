import '../../core/api_client.dart';
import 'activity_model.dart';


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

  void close() => _apiClient.close();
}
