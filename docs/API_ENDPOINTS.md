# API Endpoints Documentation

This document provides comprehensive documentation for all LingoLocal API endpoints.

## Base URL

```
https://[api-id].execute-api.[region].amazonaws.com
```

Replace with your actual API Gateway endpoint from CDK deployment outputs.

## Authentication

Currently, the API endpoints are publicly accessible. For production deployments, implement Cognito authentication:

```http
Authorization: Bearer <cognito-jwt-token>
```

## Common Headers

All requests should include:

```http
Content-Type: application/json
Accept: application/json
```

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error type",
  "message": "Human-readable error message",
  "requestId": "unique-request-id"
}
```

### HTTP Status Codes

- `200 OK`: Request successful
- `400 Bad Request`: Invalid request parameters
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error
- `503 Service Unavailable`: Service temporarily unavailable

---

## Endpoints

### 1. Create Translation

Translate text from source language to target language with cultural analysis.

**Endpoint**: `POST /translations`

**Request Body**:
```json
{
  "text": "string (required, 1-5000 characters)",
  "sourceLanguage": "string (required, ISO 639-1 code)",
  "targetLanguage": "string (required, ISO 639-1 code)",
  "userId": "string (optional)"
}
```

**Example Request**:
```bash
curl -X POST "https://your-api.amazonaws.com/translations" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Break a leg!",
    "sourceLanguage": "en",
    "targetLanguage": "es"
  }'
```

**Response**: `200 OK`
```json
{
  "translation": {
    "id": "uuid",
    "originalText": "Break a leg!",
    "translatedText": "¡Buena suerte!",
    "sourceLanguage": "en",
    "targetLanguage": "es",
    "timestamp": 1704067200000,
    "confidence": 0.95
  },
  "culturalCards": [
    {
      "id": "uuid",
      "phrase": "Break a leg",
      "literalTranslation": "Romper una pierna",
      "culturalMeaning": "A way to wish someone good luck, especially before a performance",
      "usageContext": "Commonly used in theater and performing arts",
      "type": "IDIOM",
      "position": {
        "start": 0,
        "end": 12
      }
    }
  ],
  "sensitivityAlerts": []
}
```

**Supported Languages**:
- `en` - English
- `es` - Spanish
- `fr` - French
- `de` - German
- `ar` - Arabic
- `zh` - Chinese
- `hi` - Hindi
- `pt` - Portuguese
- `ru` - Russian
- `ja` - Japanese

**Error Responses**:

`400 Bad Request` - Missing or invalid parameters:
```json
{
  "error": "Validation failed",
  "message": "Missing required field: text"
}
```

`429 Too Many Requests` - Rate limit exceeded:
```json
{
  "error": "Rate limit exceeded",
  "message": "Please try again in a moment"
}
```

`500 Internal Server Error` - Translation service error:
```json
{
  "error": "Translation failed",
  "message": "Unable to process translation request"
}
```

---

### 2. Get Translation History

Retrieve user's translation history with optional filtering.

**Endpoint**: `GET /history`

**Query Parameters**:
- `userId` (optional): Filter by user ID
- `limit` (optional): Number of results (default: 50, max: 100)
- `lastEvaluatedKey` (optional): Pagination token
- `sourceLanguage` (optional): Filter by source language
- `targetLanguage` (optional): Filter by target language
- `searchQuery` (optional): Search in translation text

**Example Request**:
```bash
curl -X GET "https://your-api.amazonaws.com/history?limit=10&sourceLanguage=en" \
  -H "Content-Type: application/json"
```

**Response**: `200 OK`
```json
{
  "translations": [
    {
      "id": "uuid",
      "originalText": "Hello world",
      "translatedText": "Hola mundo",
      "sourceLanguage": "en",
      "targetLanguage": "es",
      "timestamp": 1704067200000,
      "culturalCards": [],
      "sensitivityAlerts": [],
      "isFavorite": false
    }
  ],
  "lastEvaluatedKey": "pagination-token",
  "count": 10
}
```

**Pagination Example**:
```bash
# First page
curl "https://your-api.amazonaws.com/history?limit=10"

# Next page (use lastEvaluatedKey from previous response)
curl "https://your-api.amazonaws.com/history?limit=10&lastEvaluatedKey=token"
```

**Search Example**:
```bash
curl "https://your-api.amazonaws.com/history?searchQuery=hello&sourceLanguage=en"
```

**Error Responses**:

`400 Bad Request` - Invalid parameters:
```json
{
  "error": "Invalid parameter",
  "message": "limit must be between 1 and 100"
}
```

---

### 3. Delete Translation

Delete a specific translation from history.

**Endpoint**: `DELETE /translations/{id}`

**Path Parameters**:
- `id` (required): Translation ID (UUID)

**Example Request**:
```bash
curl -X DELETE "https://your-api.amazonaws.com/translations/123e4567-e89b-12d3-a456-426614174000" \
  -H "Content-Type: application/json"
```

**Response**: `200 OK`
```json
{
  "message": "Translation deleted successfully",
  "id": "123e4567-e89b-12d3-a456-426614174000"
}
```

**Error Responses**:

`404 Not Found` - Translation doesn't exist:
```json
{
  "error": "Not found",
  "message": "Translation not found"
}
```

---

### 4. Submit Feedback

Submit user feedback about translation quality or issues.

**Endpoint**: `POST /feedback`

**Request Body**:
```json
{
  "translationId": "string (required, UUID)",
  "feedbackType": "string (required: QUALITY | BUG | FEATURE | OTHER)",
  "rating": "number (optional, 1-5)",
  "comment": "string (optional, max 1000 characters)",
  "userId": "string (optional)"
}
```

**Example Request**:
```bash
curl -X POST "https://your-api.amazonaws.com/feedback" \
  -H "Content-Type: application/json" \
  -d '{
    "translationId": "123e4567-e89b-12d3-a456-426614174000",
    "feedbackType": "QUALITY",
    "rating": 4,
    "comment": "Good translation but could be more natural"
  }'
```

**Response**: `200 OK`
```json
{
  "message": "Feedback submitted successfully",
  "feedbackId": "uuid"
}
```

**Feedback Types**:
- `QUALITY`: Translation quality issues
- `BUG`: Technical bugs or errors
- `FEATURE`: Feature requests
- `OTHER`: General feedback

**Error Responses**:

`400 Bad Request` - Invalid feedback:
```json
{
  "error": "Validation failed",
  "message": "Invalid feedbackType. Must be one of: QUALITY, BUG, FEATURE, OTHER"
}
```

---

## Rate Limiting

API endpoints are rate-limited to ensure fair usage:

- **Translation endpoint**: 100 requests per minute per IP
- **History endpoint**: 200 requests per minute per IP
- **Feedback endpoint**: 50 requests per minute per IP

When rate limit is exceeded, the API returns:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 60

{
  "error": "Rate limit exceeded",
  "message": "Please try again in 60 seconds"
}
```

## CORS Configuration

The API supports Cross-Origin Resource Sharing (CORS) with the following configuration:

- **Allowed Origins**: `*` (all origins)
- **Allowed Methods**: `GET`, `POST`, `DELETE`, `OPTIONS`
- **Allowed Headers**: `Content-Type`, `Authorization`
- **Max Age**: 86400 seconds (24 hours)

## Request/Response Examples

### Complete Translation Flow

```bash
# 1. Create translation
RESPONSE=$(curl -s -X POST "https://your-api.amazonaws.com/translations" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "When in Rome, do as the Romans do",
    "sourceLanguage": "en",
    "targetLanguage": "es"
  }')

echo $RESPONSE | jq .

# 2. Extract translation ID
TRANSLATION_ID=$(echo $RESPONSE | jq -r '.translation.id')

# 3. View history
curl -s "https://your-api.amazonaws.com/history?limit=5" | jq .

# 4. Submit feedback
curl -X POST "https://your-api.amazonaws.com/feedback" \
  -H "Content-Type: application/json" \
  -d "{
    \"translationId\": \"$TRANSLATION_ID\",
    \"feedbackType\": \"QUALITY\",
    \"rating\": 5,
    \"comment\": \"Excellent cultural context!\"
  }" | jq .

# 5. Delete translation (if needed)
curl -X DELETE "https://your-api.amazonaws.com/translations/$TRANSLATION_ID" | jq .
```

### Batch Translation

```bash
# Translate multiple phrases
for phrase in "Hello" "Goodbye" "Thank you"; do
  curl -X POST "https://your-api.amazonaws.com/translations" \
    -H "Content-Type: application/json" \
    -d "{
      \"text\": \"$phrase\",
      \"sourceLanguage\": \"en\",
      \"targetLanguage\": \"es\"
    }" | jq '.translation.translatedText'
  sleep 1  # Respect rate limits
done
```

### Search History

```bash
# Search for translations containing "hello"
curl -s "https://your-api.amazonaws.com/history?searchQuery=hello" | jq '.translations[] | {text: .originalText, translation: .translatedText}'
```

## SDK Examples

### JavaScript/TypeScript

```typescript
// Translation Service
class TranslationService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async translate(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ) {
    const response = await fetch(`${this.baseUrl}/translations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        sourceLanguage,
        targetLanguage,
      }),
    });

    if (!response.ok) {
      throw new Error(`Translation failed: ${response.statusText}`);
    }

    return response.json();
  }

  async getHistory(limit: number = 50) {
    const response = await fetch(
      `${this.baseUrl}/history?limit=${limit}`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch history: ${response.statusText}`);
    }

    return response.json();
  }

  async deleteTranslation(id: string) {
    const response = await fetch(`${this.baseUrl}/translations/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete: ${response.statusText}`);
    }

    return response.json();
  }

  async submitFeedback(
    translationId: string,
    feedbackType: string,
    rating?: number,
    comment?: string
  ) {
    const response = await fetch(`${this.baseUrl}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        translationId,
        feedbackType,
        rating,
        comment,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to submit feedback: ${response.statusText}`);
    }

    return response.json();
  }
}

// Usage
const service = new TranslationService('https://your-api.amazonaws.com');

const result = await service.translate(
  'Hello world',
  'en',
  'es'
);

console.log(result.translation.translatedText);
```

### Python

```python
import requests
from typing import Optional, Dict, Any

class TranslationService:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json'
        })

    def translate(
        self,
        text: str,
        source_language: str,
        target_language: str
    ) -> Dict[str, Any]:
        response = self.session.post(
            f'{self.base_url}/translations',
            json={
                'text': text,
                'sourceLanguage': source_language,
                'targetLanguage': target_language
            }
        )
        response.raise_for_status()
        return response.json()

    def get_history(self, limit: int = 50) -> Dict[str, Any]:
        response = self.session.get(
            f'{self.base_url}/history',
            params={'limit': limit}
        )
        response.raise_for_status()
        return response.json()

    def delete_translation(self, translation_id: str) -> Dict[str, Any]:
        response = self.session.delete(
            f'{self.base_url}/translations/{translation_id}'
        )
        response.raise_for_status()
        return response.json()

    def submit_feedback(
        self,
        translation_id: str,
        feedback_type: str,
        rating: Optional[int] = None,
        comment: Optional[str] = None
    ) -> Dict[str, Any]:
        response = self.session.post(
            f'{self.base_url}/feedback',
            json={
                'translationId': translation_id,
                'feedbackType': feedback_type,
                'rating': rating,
                'comment': comment
            }
        )
        response.raise_for_status()
        return response.json()

# Usage
service = TranslationService('https://your-api.amazonaws.com')

result = service.translate('Hello world', 'en', 'es')
print(result['translation']['translatedText'])
```

## Testing

### Health Check

```bash
# Test API availability
curl -X POST "https://your-api.amazonaws.com/translations" \
  -H "Content-Type: application/json" \
  -d '{"text":"test","sourceLanguage":"en","targetLanguage":"es"}' \
  -w "\nStatus: %{http_code}\nTime: %{time_total}s\n"
```

### Load Testing

```bash
# Simple load test (requires 'ab' - Apache Bench)
ab -n 100 -c 10 -p request.json -T application/json \
  https://your-api.amazonaws.com/translations
```

`request.json`:
```json
{"text":"test","sourceLanguage":"en","targetLanguage":"es"}
```

## Monitoring

### CloudWatch Metrics

Monitor API performance in CloudWatch:

```bash
# Get API Gateway metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApiGateway \
  --metric-name Count \
  --dimensions Name=ApiId,Value=YOUR_API_ID \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-02T00:00:00Z \
  --period 3600 \
  --statistics Sum
```

### API Logs

View API Gateway logs:

```bash
aws logs tail /aws/apigateway/lingolocal-api --follow
```

## Troubleshooting

### Common Issues

**Issue**: 403 Forbidden

**Cause**: CORS or authentication issue

**Solution**:
- Verify API endpoint URL
- Check CORS configuration
- Ensure proper headers are sent

---

**Issue**: 500 Internal Server Error

**Cause**: Lambda function error

**Solution**:
```bash
# Check Lambda logs
aws logs tail /aws/lambda/lingolocal-translation --follow
```

---

**Issue**: Slow response times

**Cause**: Cold start or Bedrock latency

**Solution**:
- Enable provisioned concurrency
- Implement request caching
- Monitor CloudWatch metrics

## Best Practices

1. **Implement retry logic** with exponential backoff
2. **Cache responses** on the client side
3. **Handle rate limits** gracefully
4. **Validate input** before sending requests
5. **Use pagination** for large result sets
6. **Monitor API usage** and costs
7. **Implement proper error handling**
8. **Use HTTPS** for all requests

## Support

For API issues:
- Check CloudWatch Logs
- Review error messages
- Verify request format
- Test with curl examples
- Contact support with request ID

## Next Steps

- [CDK Deployment Guide](./CDK_DEPLOYMENT_GUIDE.md)
- [Environment Variables](./ENVIRONMENT_VARIABLES.md)
- [User Guide](./USER_GUIDE.md)
