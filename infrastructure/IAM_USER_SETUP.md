# IAM User Setup for LingoLocal

## Current Configuration

- **IAM User**: lingolocal-deploy-user (replace with your actual username)
- **AWS Profile**: lingolocal-deploy
- **Region**: us-east-1
- **Policy**: LingoLocalDeploymentPolicy

## Services Connected

This IAM user has full access to:
- ✅ CloudFormation (CDK deployments)
- ✅ S3 (frontend hosting, CDK assets)
- ✅ Lambda (backend functions)
- ✅ API Gateway (REST API)
- ✅ DynamoDB (all tables)
- ✅ Cognito (user authentication)
- ✅ Bedrock (AI translations)
- ✅ Translate (translations)
- ✅ Polly (speech synthesis)
- ✅ IAM (role/policy management)
- ✅ CloudWatch Logs (monitoring)
- ✅ CloudFront (CDN)
- ✅ EventBridge (scheduled tasks)

## Daily Usage

### Set Profile
```bash
export AWS_PROFILE=lingolocal-deploy
```

### Verify Identity
```bash
aws sts get-caller-identity
```

### Deploy Infrastructure
```bash
cd infrastructure
npx cdk deploy --all
```

### Deploy Frontend
```bash
./deploy-frontend.sh
```

## Security Best Practices

1. ✅ Never use root account for deployments
2. ✅ Enable MFA on IAM user
3. ✅ Rotate access keys every 90 days
4. ✅ Never commit credentials to git
5. ✅ Use AWS_PROFILE environment variable
6. ✅ Review CloudTrail logs regularly

## Troubleshooting

### "Access Denied" Errors
- Verify you're using the correct profile: `echo $AWS_PROFILE`
- Check IAM policy is attached: `aws iam list-attached-user-policies --user-name lingolocal-deploy-user`

### "Credentials Not Found"
- Run: `aws configure --profile lingolocal-deploy`
- Verify: `cat ~/.aws/credentials`

### CDK Bootstrap Issues
- Re-bootstrap: `npx cdk bootstrap aws://ACCOUNT-ID/us-east-1`

## Policy Updates

If you need to add permissions for new services:
1. Edit `infrastructure/iam-policy-lingolocal.json`
2. Update the policy in AWS:
```bash
aws iam create-policy-version \
  --policy-arn arn:aws:iam::ACCOUNT-ID:policy/LingoLocalDeploymentPolicy \
  --policy-document file://infrastructure/iam-policy-lingolocal.json \
  --set-as-default
```
