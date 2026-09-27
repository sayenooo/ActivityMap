import 'dart:convert';

import 'package:http/http.dart' as http;


class ApiClient {
  ApiClient({this.token, http.Client? client}) : _client = client ?? http.Client();

  static const String baseUrl = String.fromEnvironment(
    'ACTIVITYMAP_API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8000/api/v1',
  );

  final String? token;
  final http.Client _client;

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Future<dynamic> getJson(String path) async {
    final response = await _client.get(
      Uri.parse('$baseUrl$path'),
      headers: _headers,
    );
    return _decode(response);
  }

  Future<dynamic> postJson(
    String path, {
    Map<String, dynamic>? body,
  }) async {
    final response = await _client.post(
      Uri.parse('$baseUrl$path'),
      headers: _headers,
      body: jsonEncode(body ?? const <String, dynamic>{}),
    );
    return _decode(response);
  }

  Future<dynamic> deleteJson(String path) async {
    final response = await _client.delete(
      Uri.parse('$baseUrl$path'),
      headers: _headers,
    );
    return _decode(response);
  }

  dynamic _decode(http.Response response) {
    if (response.statusCode < 200 || response.statusCode >= 300) {
      String message = response.body;
      try {
        final payload = jsonDecode(response.body);
        if (payload is Map<String, dynamic> && payload['detail'] != null) {
          message = payload['detail'].toString();
        }
      } catch (_) {
        // Keep raw response text when the body is not JSON.
      }
      throw ApiException(
        statusCode: response.statusCode,
        message: message.isEmpty ? 'Request failed' : message,
      );
    }

    if (response.body.isEmpty) {
      return null;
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
  String toString() => message;
}
