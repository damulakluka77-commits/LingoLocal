# Fix: Region Mismatch Error

## Problem

Your CDK stack was deployed to **eu-north-1** (Stockholm), but the seeding script was looking for tables in **us-east-1** (N. Virginia).

From your deployment output:
```
Stack ARN: arn:aws:cloudformation:eu-north-1:497248976034:stack/LingoLocalStack/...
```

The tables exist in `eu-north-1`, not `us-east-1`!

## Quick Fix (Immediate Solution)

Run the seeding script with the correct region:

```bash
AWS_REGION=eu-north-1 ./seed-lexicon.sh
```

Or set it as an environment variable:

```bash
export AWS_REGION=eu-north-1
./seed-lexicon.sh
```

## Verify Tables Exist in eu-north-1

```bash
aws dynamodb list-tables --region eu-north-1
```

You should see:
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

## Permanent Fix Options

### Option 1: Always Use eu-north-1 (Recommended if staying in Stockholm)

Add to your shell profile (`~/.bashrc` or `~/.zshrc`):

```bash
export AWS_REGION=eu-north-1
export CDK_DEFAULT_REGION=eu-north-1
```

Then reload:
```bash
source ~/.bashrc  # or source ~/.zshrc
```

### Option 2: Redeploy to us-east-1 (If you prefer N. Virginia)

```bash
# Destroy the current stack in eu-north-1
AWS_REGION=eu-north-1 npx cdk destroy

# Set region to us-east-1
export AWS_REGION=us-east-1
export CDK_DEFAULT_REGION=us-east-1

# Bootstrap us-east-1 if needed
npx cdk bootstrap aws://497248976034/us-east-1

# Deploy to us-east-1
npm run deploy

# Seed the lexicon
./seed-lexicon.sh
```

### Option 3: Use the Updated Script (Auto-Detection)

I've updated `seed-lexicon.sh` to automatically detect the region from your deployed stack. Just run:

```bash
./seed-lexicon.sh
```

It will now detect that your stack is in `eu-north-1` and use that region automatically!

## Why Did This Happen?

Your AWS CLI or CDK configuration has `eu-north-1` set as the default region:

```bash
# Check your default region
aws configure get region

# Check CDK default region
echo $CDK_DEFAULT_REGION
```

The CDK stack uses this configuration:
```typescript
region: process.env.CDK_DEFAULT_REGION || 'us-east-1'
```

Since `CDK_DEFAULT_REGION=eu-north-1` in your environment, the stack was deployed there.

## Region Considerations

### eu-north-1 (Stockholm) - Your Current Region
- ✅ Lower latency for European users
- ✅ GDPR compliance easier
- ⚠️ Some AWS services may not be available
- ⚠️ Slightly higher costs than us-east-1

### us-east-1 (N. Virginia) - Default Region
- ✅ All AWS services available first
- ✅ Lowest costs
- ✅ Most documentation uses this region
- ⚠️ Higher latency for European users

## Recommendation

Since you're already deployed to `eu-north-1` and it's working, I recommend:

1. **Keep using eu-north-1** (especially if your users are in Europe)
2. **Set it permanently** in your environment
3. **Update your frontend** `.env` to use the eu-north-1 API endpoint

```bash
# Add to ~/.bashrc or ~/.zshrc
export AWS_REGION=eu-north-1
export CDK_DEFAULT_REGION=eu-north-1
```

## Update Frontend Configuration

Your API endpoint is in eu-north-1, so update `LingoLocal/.env`:

```bash
VITE_API_ENDPOINT=https://goh1ixao0i.execute-api.eu-north-1.amazonaws.com
VITE_USER_POOL_ID=eu-north-1_wrZ9Ku8oe
VITE_AWS_REGION=eu-north-1
```

## Testing After Fix

```bash
# 1. Seed the lexicon with correct region
AWS_REGION=eu-north-1 ./seed-lexicon.sh

# 2. Verify seeding worked
aws dynamodb scan \
  --table-name lingolocal-cultural-lexicon \
  --region eu-north-1 \
  --select COUNT

# 3. Query a specific entry
aws dynamodb query \
  --table-name lingolocal-cultural-lexicon \
  --region eu-north-1 \
  --key-condition-expression "PK = :pk" \
  --expression-attribute-values '{":pk":{"S":"PHRASE#hannu_da_yawa_ba_ya_karyewa"}}'
```

## Summary

**The Fix:**
```bash
AWS_REGION=eu-north-1 ./seed-lexicon.sh
```

**Make it Permanent:**
```bash
echo 'export AWS_REGION=eu-north-1' >> ~/.bashrc
echo 'export CDK_DEFAULT_REGION=eu-north-1' >> ~/.bashrc
source ~/.bashrc
```

**Then run:**
```bash
./seed-lexicon.sh  # Will now work automatically!
```

That's it! Your tables exist and are ready to be seeded. 🎉
