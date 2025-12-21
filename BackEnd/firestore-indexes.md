# Firestore Indexes Configuration

## Email Queue Collection Indexes

### Basic Indexes (Required)
```json
{
  "collectionGroup": "email_queue",
  "queryScope": "COLLECTION",
  "fields": [
    {
      "fieldPath": "status",
      "order": "ASCENDING"
    },
    {
      "fieldPath": "created_at",
      "order": "ASCENDING"
    }
  ]
}
```

### Alternative: Simple Status Index
```json
{
  "collectionGroup": "email_queue",
  "queryScope": "COLLECTION",
  "fields": [
    {
      "fieldPath": "status",
      "order": "ASCENDING"
    }
  ]
}
```

## Booking Locks Collection Indexes

### Expired Locks Cleanup Index
```json
{
  "collectionGroup": "booking_locks",
  "queryScope": "COLLECTION",
  "fields": [
    {
      "fieldPath": "expiresAt",
      "order": "ASCENDING"
    }
  ]
}
```

## How to Create Indexes

1. **Automatic Creation**: Firestore will provide a direct link when you run queries that need indexes
2. **Manual Creation**: Go to Firebase Console > Firestore > Indexes
3. **CLI Creation**: Use Firebase CLI with `firebase firestore:indexes`

## Current Implementation Notes

- Email queue queries are simplified to avoid complex composite indexes
- Filtering is done in memory for better performance and simpler index requirements
- Only basic indexes are needed for the current implementation

## Performance Considerations

- In-memory filtering is acceptable for small to medium email queues
- For high-volume production, consider creating composite indexes
- Monitor query performance and adjust as needed
