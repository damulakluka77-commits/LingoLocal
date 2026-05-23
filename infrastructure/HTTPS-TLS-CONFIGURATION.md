# HTTPS/TLS Configuration for LingoLocal

## Overview

This document describes the HTTPS/TLS security configuration implemented for the LingoLocal application to ensure all connections are encrypted in transit.

## Security Requirements

**Requirement 12.1**: THE System SHALL encrypt all data in transit using HTTPS/TLS

## Implementation

### 1. API Gateway HTTPS Configuration

**Status**: ✅ Configured (Default)

AWS API Gateway v2 (HttpApi) automatically enforces HTTPS for all API endpoints:

- **Protocol**: HTTPS only
- **TLS Version**: TLS 1.2 minimum (AWS managed)
- **Certificate**: AWS-managed SSL/TLS certificate
- **Endpoint**: `https://<api-id>.execute-api.<region>.amazonaws.com`

**Configuration Location**: `infrastructure/lib/lingolocal-stack.ts`

```typescript
const httpApi = new apigateway.HttpApi(this, 'HttpApi', {
  apiName: 'lingolocal-api',
  // HTTPS is enforced by default - no HTTP endpoints are created
  corsPreflight: {
    allowOrigins: ['*'],
    allowMethods: [
      apigateway.CorsHttpMethod.GET,
      apigateway.CorsHttpMethod.POST,
      apigateway.CorsHttpMethod.DELETE,
      apigateway.CorsHttpMethod.OPTIONS,
    ],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: cdk.Duration.days(1),
  },
});
```

**Key Features**:
- All API requests must use HTTPS
- HTTP requests are not supported by API Gateway v2
- AWS manages certificate rotation automatically
- TLS termination handled at the edge

### 2. CloudFront Distribution with SSL/TLS

**Status**: ✅ Configured

CloudFront distribution configured with HTTPS enforcement for the frontend PWA:

**Configuration Location**: `infrastructure/lib/lingolocal-stack.ts`

```typescript
const distribution = new cloudfront.Distribution(this, 'Distribution', {
  defaultBehavior: {
    origin: new origins.S3Origin(this.websiteBucket, {
      originAccessIdentity,
    }),
    viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
    allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
    cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
    compress: true,
    cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
  },
  minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
  httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
  // ... additional configuration
});
```

**Key Features**:
- **Viewer Protocol Policy**: `REDIRECT_TO_HTTPS` - automatically redirects HTTP to HTTPS
- **Minimum TLS Version**: TLS 1.2 (2021 security policy)
- **HTTP Version**: HTTP/2 and HTTP/3 support for improved performance
- **SSL Certificate**: AWS-managed CloudFront certificate (*.cloudfront.net)
- **Origin Security**: Origin Access Identity (OAI) ensures S3 bucket is only accessible via CloudFront

**Security Benefits**:
- All user traffic to the frontend is encrypted
- HTTP requests automatically upgraded to HTTPS
- Modern TLS protocols only (TLS 1.2+)
- Protection against downgrade attacks

### 3. S3 Bucket Security

**Status**: ✅ Configured

The S3 bucket hosting the frontend is configured with security best practices:

```typescript
const bucket = new s3.Bucket(this, 'WebsiteBucket', {
  bucketName: `lingolocal-website-${this.account}`,
  encryption: s3.BucketEncryption.S3_MANAGED,
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  removalPolicy: cdk.RemovalPolicy.DESTROY,
  autoDeleteObjects: true,
});
```

**Key Features**:
- **Block Public Access**: All public access blocked
- **Origin Access Identity**: Only CloudFront can access the bucket
- **Encryption at Rest**: S3-managed encryption (SSE-S3)
- **HTTPS Only**: CloudFront enforces HTTPS for all requests

### 4. DynamoDB Encryption

**Status**: ✅ Configured

All DynamoDB tables use AWS-managed encryption at rest:

```typescript
encryption: dynamodb.TableEncryption.AWS_MANAGED,
```

**Tables with Encryption**:
- `lingolocal-translations`
- `lingolocal-cultural-lexicon`
- `lingolocal-users`
- `lingolocal-feedback`

### 5. Lambda to AWS Services Communication

**Status**: ✅ Secure (AWS Internal)

All Lambda function communication with AWS services (DynamoDB, Bedrock, Polly) occurs over AWS's internal network using TLS:

- **DynamoDB**: AWS SDK uses HTTPS by default
- **Bedrock**: AWS SDK uses HTTPS by default
- **Polly**: AWS SDK uses HTTPS by default
- **Certificate Validation**: AWS SDK validates SSL certificates

## Security Architecture

```
┌─────────────┐
│   Browser   │
│   (User)    │
└──────┬──────┘
       │ HTTPS (TLS 1.2+)
       ▼
┌─────────────────────┐
│   CloudFront CDN    │
│  (SSL Certificate)  │
│  REDIRECT_TO_HTTPS  │
└──────┬──────────────┘
       │ HTTPS (Internal)
       ▼
┌─────────────────────┐
│   S3 Bucket (OAI)   │
│  Frontend Assets    │
│  (Encrypted at Rest)│
└─────────────────────┘

┌─────────────┐
│   Browser   │
│   (User)    │
└──────┬──────┘
       │ HTTPS (TLS 1.2+)
       ▼
┌─────────────────────┐
│   API Gateway v2    │
│  (AWS Certificate)  │
│   HTTPS Only        │
└──────┬──────────────┘
       │ AWS Internal (TLS)
       ▼
┌─────────────────────┐
│  Lambda Functions   │
└──────┬──────────────┘
       │ AWS Internal (TLS)
       ▼
┌─────────────────────┐
│  DynamoDB/Bedrock   │
│  (Encrypted at Rest)│
└─────────────────────┘
```

## Deployment

### Deploy Infrastructure

```bash
cd infrastructure
npm install
cdk deploy
```

### Outputs

After deployment, the following outputs will be available:

- `ApiEndpoint`: HTTPS API Gateway endpoint
- `CloudFrontDomainName`: HTTPS CloudFront distribution URL
- `CloudFrontDistributionId`: Distribution ID for cache invalidation

### Frontend Configuration

Update the frontend environment configuration to use the HTTPS endpoints:

```typescript
// .env.production
VITE_API_ENDPOINT=https://<api-id>.execute-api.<region>.amazonaws.com
VITE_CLOUDFRONT_URL=https://<distribution-id>.cloudfront.net
```

## Verification

### 1. Verify API Gateway HTTPS

```bash
# Test API endpoint (should only work with HTTPS)
curl https://<api-id>.execute-api.<region>.amazonaws.com/translations

# HTTP should not be supported
curl http://<api-id>.execute-api.<region>.amazonaws.com/translations
# Expected: Connection refused or not supported
```

### 2. Verify CloudFront HTTPS Redirect

```bash
# Test HTTP redirect to HTTPS
curl -I http://<distribution-id>.cloudfront.net
# Expected: 301 or 302 redirect to HTTPS

# Test HTTPS access
curl -I https://<distribution-id>.cloudfront.net
# Expected: 200 OK with HTTPS
```

### 3. Verify TLS Version

```bash
# Check TLS version for CloudFront
openssl s_client -connect <distribution-id>.cloudfront.net:443 -tls1_2
# Expected: Successful connection with TLS 1.2

# Check TLS version for API Gateway
openssl s_client -connect <api-id>.execute-api.<region>.amazonaws.com:443 -tls1_2
# Expected: Successful connection with TLS 1.2
```

## Compliance

This configuration satisfies:

- ✅ **Requirement 12.1**: All data in transit encrypted using HTTPS/TLS
- ✅ **Requirement 12.2**: Sensitive data encrypted at rest in DynamoDB
- ✅ **Best Practice**: TLS 1.2+ minimum version
- ✅ **Best Practice**: HTTP to HTTPS automatic redirect
- ✅ **Best Practice**: AWS-managed certificates with automatic rotation

## Custom Domain (Optional)

For production deployments with custom domains:

### 1. Request ACM Certificate

```bash
# Request certificate in us-east-1 (required for CloudFront)
aws acm request-certificate \
  --domain-name lingolocal.example.com \
  --validation-method DNS \
  --region us-east-1
```

### 2. Update CloudFront Configuration

```typescript
import * as acm from 'aws-cdk-lib/aws-certificatemanager';

// Reference existing certificate
const certificate = acm.Certificate.fromCertificateArn(
  this,
  'Certificate',
  'arn:aws:acm:us-east-1:ACCOUNT:certificate/CERT_ID'
);

const distribution = new cloudfront.Distribution(this, 'Distribution', {
  // ... existing config
  domainNames: ['lingolocal.example.com'],
  certificate: certificate,
});
```

### 3. Update DNS Records

Add CNAME record pointing to CloudFront distribution:

```
lingolocal.example.com -> <distribution-id>.cloudfront.net
```

## Monitoring

### CloudWatch Metrics

Monitor HTTPS traffic and security:

- **CloudFront**: `Requests`, `BytesDownloaded`, `4xxErrorRate`, `5xxErrorRate`
- **API Gateway**: `Count`, `Latency`, `4XXError`, `5XXError`

### CloudWatch Alarms

Set up alarms for security events:

```typescript
// Example: Alert on high 4xx errors (potential security probes)
new cloudwatch.Alarm(this, 'HighClientErrors', {
  metric: distribution.metricOriginLatency(),
  threshold: 100,
  evaluationPeriods: 2,
});
```

## Troubleshooting

### Issue: Mixed Content Warnings

**Symptom**: Browser shows mixed content warnings

**Solution**: Ensure all frontend API calls use HTTPS endpoints

```typescript
// ✅ Correct
const API_ENDPOINT = 'https://api.example.com';

// ❌ Incorrect
const API_ENDPOINT = 'http://api.example.com';
```

### Issue: Certificate Errors

**Symptom**: SSL certificate validation errors

**Solution**: 
- Verify certificate is valid and not expired
- Check certificate matches domain name
- Ensure TLS 1.2+ is supported by client

### Issue: CORS Errors with HTTPS

**Symptom**: CORS errors when calling API from frontend

**Solution**: Verify CORS configuration includes HTTPS origin:

```typescript
corsPreflight: {
  allowOrigins: ['https://lingolocal.example.com'],
  // ... other CORS settings
}
```

## Security Best Practices

1. ✅ **Always use HTTPS**: Never transmit sensitive data over HTTP
2. ✅ **TLS 1.2+ only**: Disable older TLS versions
3. ✅ **Certificate validation**: Always validate SSL certificates
4. ✅ **HSTS headers**: Consider adding Strict-Transport-Security headers
5. ✅ **Regular updates**: Keep TLS libraries and certificates up to date

## References

- [AWS API Gateway Security](https://docs.aws.amazon.com/apigateway/latest/developerguide/security.html)
- [CloudFront HTTPS](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-https.html)
- [AWS Certificate Manager](https://docs.aws.amazon.com/acm/latest/userguide/acm-overview.html)
- [TLS Best Practices](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/create-https-listener.html#describe-ssl-policies)
