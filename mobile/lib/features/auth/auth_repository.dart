import '../../core/api_client.dart';


class AuthRepository {
  AuthRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<String> register({
    required String displayName,
    required String email,
    required String password,
  }) async {
    final payload = await _apiClient.postJson(
      '/auth/register',
      body: {
        'display_name': displayName,
        'email': email,
        'password': password,
      },
    ) as Map<String, dynamic>;
    return payload['access_token'] as String;
  }

  Future<String> login({
    required String email,
    required String password,
  }) async {
    final payload = await _apiClient.postJson(
      '/auth/login',
      body: {
        'email': email,
        'password': password,
      },
    ) as Map<String, dynamic>;
    return payload['access_token'] as String;
  }

  void close() => _apiClient.close();
}
