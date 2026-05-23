# Fix: Table 'lingolocal-cultural-lexicon' Not Found

## Problem
You're getting this error because the DynamoDB tables haven't been created yet. The seeding script requires the infrastructure to be deployed first.

## Quick Fix (3 Steps)

### Step 1: Deploy the Infrastructure

```bash
cd LingoLocal/infrastructure
npm install
npm run build
npx cdk deploy
```

This will create all the DynamoDB tables, Lambda functions, and API Gateway.

**Time**: 5-10 minutes

### Step 2: Verify Tables Exist

```bash
aws dynamodb list-tables --region us-east-1
```

You should see:
```
lingolocal-cultural-lexicon
lingolocal-translations
lingolocal-users
lingolocal-feedback
```

### Step 3: Run the Seeding Script

```bash
./seed-lexicon.sh
```

Now it will work! ✅

---

## Alternative: Use the Quick Deploy Script

I've created a script that does everything automatically:

```bash
cd LingoLocal/infrastructure
chmod +x quick-deploy.sh
./quick-deploy.sh
```

This script will:
1. ✅ Check AWS credentials
2. ✅ Install dependencies
3. ✅ Bootstrap CDK (if needed)
4. ✅ Build the stack
5. ✅ Deploy infrastructure
6. ✅ Verify tables
7. ✅ Seed the Nigerian lexicon

---

## First Time Using CDK?

If this is your first time using AWS CDK in this account/region, you need to bootstrap:

```bash
npx cdk bootstrap aws://497248976034/us-east-1
```

Then proceed with the deployment steps above.

---

## What Gets Created

When you run `npx cdk deploy`, AWS will create:

- **4 DynamoDB Tables**
  - lingolocal-translations
  - lingolocal-cultural-lexicon ← This is what you need!
  - lingolocal-users
  - lingolocal-feedback

- **5 Lambda Functions**
  - Translation handler
  - Cultural analysis handler
  - History handler
  - Feedback handler
  - Cleanup handler (90-day retention)

- **API Gateway** (HTTP API)
- **Cognito User Pool** (authentication)
- **S3 Bucket + CloudFront** (frontend hosting)

---

## Troubleshooting

### "CDK bootstrap required"
```bash
npx cdk bootstrap aws://497248976034/us-east-1
```

### "Insufficient permissions"
Your AWS user needs permissions for:
- CloudFormation
- DynamoDB
- Lambda
- API Gateway
- Cognito
- IAM
- S3
- CloudFront

### "Stack already exists"
If you've deployed before and want to update:
```bash
npx cdk deploy --force
```

---

## After Deployment

1. **Save the API endpoint** from the deployment output
2. **Update your frontend** `.env` file with the endpoint
3. **Test the API** with a simple curl command
4. **Deploy the frontend** to S3/CloudFront

---

## Cost

Everything is configured for AWS Free Tier:
- DynamoDB: On-demand (pay per request)
- Lambda: 1M free requests/month
- API Gateway: 1M free requests/month

**Expected cost**: $0-5/month for light usage
