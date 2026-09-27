import 'dart:convert';

import 'package:http/http.dart' as http;


class ApiClient {
  ApiClient({http.Client? client}) : _client = client ?? http.Client();

  static const String baseUrl = String.fromEnvironment(
    'ACTIVITYMAP_API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8000/api/v1',
  );

  final http.Client _client;

  Future<dynamic> getJson(String path) async {
    final response = await _client.get(Uri.parse('$baseUrl$path'));

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(
        statusCode: response.statusCode,
        message: response.body.isEmpty ? 'Request failed' : response.body,
      );
    }

    return jsonDecode(response.body);
  }

  void close() => _client.close();
}


class ApiException implements Exception {
  ApiException({required this.statusCode, required this.message});

  final int statusCode;
  final String message;

  @override
  String toString() => 'ApiException($statusCode): $message';
}
