# LingoLocal Infrastructure Deployment Steps

## Current Issue
You're trying to seed the Cultural Lexicon table, but the DynamoDB tables don't exist yet because the CDK stack hasn't been deployed.

## Solution: Deploy Infrastructure First

### Step 1: Bootstrap CDK (First Time Only)

If this is your first time using CDK in this AWS account/region, you need to bootstrap:

```bash
cd LingoLocal/infrastructure
npx cdk bootstrap aws://497248976034/us-east-1
```

**Note**: You only need to do this once per AWS account/region combination.

### Step 2: Install Dependencies

```bash
cd LingoLocal/infrastructure
npm install
```

### Step 3: Build the CDK Stack

```bash
npm run build
```

### Step 4: Review What Will Be Created (Optional)

See what resources CDK will create:

```bash
npx cdk synth
```

Or get a diff if you've deployed before:

```bash
npx cdk diff
```

### Step 5: Deploy the Stack

```bash
npm run deploy
# or
npx cdk deploy
```

**Expected Output:**
```
✨  Synthesis time: X.XXs

LingoLocalStack: deploying...
LingoLocalStack: creating CloudFormation changeset...

 ✅  LingoLocalStack

✨  Deployment time: XX.XXs

Outputs:
LingoLocalStack.ApiEndpoint = https://xxxxx.execute-api.us-east-1.amazonaws.com
LingoLocalStack.UserPoolId = us-east-1_xxxxx
...

Stack ARN:
arn:aws:cloudformation:us-east-1:497248976034:stack/LingoLocalStack/xxxxx
```

### Step 6: Verify Tables Were Created

```bash
aws dynamodb list-tables --region us-east-1
```

**Expected Output:**
```json
{
    "TableNames": [
        "lingolocal-cultural-lexicon",
        "lingolocal-feedback",
        "lingolocal-translations",
        "lingolocal-users"
    ]
}
```

### Step 7: Now Seed the Nigerian Lexicon

Once the tables exist, run the seeding script:

```bash
./seed-lexicon.sh
# or
npm run seed:nigerian-lexicon
```

---

## What Gets Deployed

The CDK stack creates:

### DynamoDB Tables (4)
1. **lingolocal-translations** - Stores user translations
2. **lingolocal-cultural-lexicon** - Stores cultural phrases and context
3. **lingolocal-users** - Stores user profiles
4. **lingolocal-feedback** - Stores user feedback

### Lambda Functions (5)
1. **Translation Lambda** - Handles translation requests
2. **Cultural Analysis Lambda** - Analyzes cultural context
3. **History Lambda** - Retrieves translation history
4. **Feedback Lambda** - Handles user feedback
5. **Cleanup Lambda** - Removes old data (90-day retention)

### API Gateway
- HTTP API with CORS configuration
- Routes for translations, history, feedback

### Cognito User Pool
- User authentication and authorization

### S3 + CloudFront (Optional)
- Website hosting bucket
- CloudFront distribution for frontend

### EventBridge Rule
- Scheduled cleanup job (daily)

---

## Troubleshooting

### Error: "Unable to resolve AWS account to use"

**Solution**: Configure AWS credentials
```bash
aws configure
```

### Error: "CDK bootstrap required"

**Solution**: Bootstrap CDK
```bash
npx cdk bootstrap aws://497248976034/us-east-1
```

### Error: "Insufficient permissions"

**Solution**: Ensure your AWS user has these permissions:
- CloudFormation (full)
- DynamoDB (full)
- Lambda (full)
- API Gateway (full)
- Cognito (full)
- IAM (create roles and policies)
- S3 (full)
- CloudFront (full)

### Error: "Stack already exists"

If you need to redeploy:
```bash
npx cdk deploy --force
```

To destroy and recreate:
```bash
npx cdk destroy
npx cdk deploy
```

---

## Cost Considerations

All services are configured to stay within AWS Free Tier:

- **DynamoDB**: On-demand billing (pay per request)
- **Lambda**: 1M free requests/month
- **API Gateway**: 1M free requests/month
- **Cognito**: 50,000 free MAUs
- **S3**: 5GB free storage
- **CloudFront**: 1TB free data transfer/month

**Estimated Monthly Cost**: $0-5 for light usage

---

## After Deployment

### 1. Save the Outputs

The deployment will output important values:
- API Gateway endpoint URL
- Cognito User Pool ID
- CloudFront distribution URL

Save these for your frontend configuration.

### 2. Update Frontend Environment Variables

Create/update `LingoLocal/.env`:
```bash
VITE_API_ENDPOINT=https://xxxxx.execute-api.us-east-1.amazonaws.com
VITE_USER_POOL_ID=us-east-1_xxxxx
VITE_USER_POOL_CLIENT_ID=xxxxx
VITE_AWS_REGION=us-east-1
```

### 3. Seed the Cultural Lexicon

```bash
cd LingoLocal/infrastructure
./seed-lexicon.sh
```

### 4. Test the API

```bash
# Test translation endpoint
curl -X POST https://xxxxx.execute-api.us-east-1.amazonaws.com/translations \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello, how are you?",
    "sourceLanguage": "en",
    "targetLanguage": "ha"
  }'
```

---

## Quick Reference

```bash
# Full deployment workflow
cd LingoLocal/infrastructure

# 1. Install dependencies
npm install

# 2. Build
npm run build

# 3. Deploy
npm run deploy

# 4. Verify tables
aws dynamodb list-tables --region us-east-1

# 5. Seed lexicon
./seed-lexicon.sh

# 6. Verify seeding
aws dynamodb scan --table-name lingolocal-cultural-lexicon --select COUNT
```

---

## Next Steps After Seeding

1. ✅ Deploy frontend to S3/CloudFront
2. ✅ Test translation with Nigerian languages
3. ✅ Verify cultural context cards appear
4. ✅ Test taboo detection
5. ✅ Verify respect protocols are applied
