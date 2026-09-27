class Activity {
  const Activity({
    required this.id,
    required this.organizerId,
    required this.title,
    required this.description,
    required this.category,
    required this.latitude,
    required this.longitude,
    required this.locationName,
    required this.startAt,
    required this.endAt,
    required this.capacity,
    required this.status,
  });

  final int id;
  final int organizerId;
  final String title;
  final String description;
  final String category;
  final double latitude;
  final double longitude;
  final String locationName;
  final DateTime startAt;
  final DateTime endAt;
  final int? capacity;
  final String status;

  factory Activity.fromJson(Map<String, dynamic> json) {
    return Activity(
      id: json['id'] as int,
      organizerId: json['organizer_id'] as int,
      title: json['title'] as String,
      description: json['description'] as String,
      category: json['category'] as String,
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      locationName: json['location_name'] as String,
      startAt: DateTime.parse(json['start_at'] as String),
      endAt: DateTime.parse(json['end_at'] as String),
      capacity: json['capacity'] as int?,
      status: json['status'] as String,
    );
  }
}
