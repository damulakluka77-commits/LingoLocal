# Nigerian Cultural Lexicon Seeding Guide

This document explains how to seed the Cultural Lexicon DynamoDB table with Nigerian cultural data.

## Overview

The seeding script (`seed-nigerian-lexicon.ts`) populates the Cultural Lexicon table with:

### Hausa Content
- **Proverbs**: 'Hannu da yawa ba ya karyewa' (Unity is strength), and more
- **Idioms**: Personal responsibility sayings
- **Greetings**: 'Sannu da aiki' (work greeting), 'Sannu da abinci' (meal greeting)

### Yoruba Content
- **Proverbs**: 'Owe l'esin oro' (A proverb is the horse of speech), and more
- **Idioms**: Family and responsibility sayings
- **Greetings**: 'E kaale' (evening greeting), 'E ku ise' (work greeting)

### Igbo Content
- **Proverbs**: 'Onye aghana nwanne ya' (Don't leave your brother behind), 'Egbe bere, ugo bere' (Live and let live)
- **Idioms**: Kola nut traditions and hospitality
- **Greetings**: 'Ndewo' (formal), 'Kedu' (informal)

### Nigerian Taboos
- **Eating with left hand**: Critical taboo across all Nigerian cultures
- **Pregnancy walking restrictions**: Night and noonday walking in rural areas

### Metadata Included
- `taboos`: Array of taboo identifiers (e.g., 'eating_with_left_hand')
- `regionalContext`: Geographic context (e.g., 'northern_nigeria', 'rural_nigeria')
- `respectProtocol`: Cultural protocol identifier (e.g., 'yoruba_elder_honorific')

## Prerequisites

1. **AWS Credentials**: Ensure your AWS credentials are configured
   ```bash
   aws configure
   ```

2. **DynamoDB Table**: The Cultural Lexicon table must exist
   - Table name: `lingolocal-cultural-lexicon`
   - Or set via environment variable: `CULTURAL_LEXICON_TABLE`

3. **Dependencies**: Install required packages
   ```bash
   cd infrastructure
   npm install
   ```

## Running the Seeding Script

### Method 1: Using npm script (Recommended)

```bash
cd infrastructure
npm run seed:nigerian-lexicon
```

### Method 2: Using ts-node directly

```bash
cd infrastructure
ts-node seed-nigerian-lexicon.ts
```

### Method 3: With custom table name

```bash
cd infrastructure
CULTURAL_LEXICON_TABLE=my-custom-table-name npm run seed:nigerian-lexicon
```

### Method 4: With custom AWS region

```bash
cd infrastructure
AWS_REGION=us-west-2 npm run seed:nigerian-lexicon
```

## Expected Output

```
🌱 Starting Nigerian Cultural Lexicon seeding...
📊 Total entries to seed: 20

📦 Processing 1 batches...

⏳ Processing batch 1/1 (20 items)...
✅ Batch 1 completed successfully
   - Hannu da yawa ba ya karyewa (ha → en)
   - Kowa ya bar gidansa ya san inda zai je (ha → en)

✨ Nigerian Cultural Lexicon seeding completed successfully!

📋 Summary:
   - Hausa proverbs: 2
   - Yoruba proverbs: 2
   - Igbo proverbs: 2
   - Hausa idioms: 1
   - Yoruba idioms: 1
   - Igbo idioms: 1
   - Taboos: 4
   - Greetings: 7
   - Total entries: 20

🎉 Seeding process completed!
```

## Data Structure

Each lexicon entry includes:

```typescript
{
  PK: "PHRASE#normalized_phrase",           // Partition key
  SK: "LANG#sourceLanguage#targetLanguage", // Sort key
  id: "unique-id",
  phrase: "Original phrase",
  sourceLanguage: "ha|yo|ig|en",
  targetLanguage: "en|ha|yo|ig",
  literalTranslation: "Word-for-word translation",
  culturalMeaning: "Deep cultural significance",
  usageContext: "When and how to use",
  examples: ["Example 1", "Example 2"],
  type: "PROVERB|IDIOM|CUSTOM|TABOO|GREETING",
  category: "cooperation|wisdom|family|etc",
  confidence: 0.95,
  usageCount: 0,
  lastAccessed: timestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
  // Nigerian metadata
  taboos: ["eating_with_left_hand"],
  regionalContext: "northern_nigeria",
  respectProtocol: "hausa_work_greeting"
}
```

## Verification

After seeding, verify the data in DynamoDB:

### Using AWS CLI

```bash
# Count total items
aws dynamodb scan \
  --table-name lingolocal-cultural-lexicon \
  --select COUNT

# Query specific phrase
aws dynamodb query \
  --table-name lingolocal-cultural-lexicon \
  --key-condition-expression "PK = :pk" \
  --expression-attribute-values '{":pk":{"S":"PHRASE#hannu_da_yawa_ba_ya_karyewa"}}'
```

### Using AWS Console

1. Navigate to DynamoDB in AWS Console
2. Select `lingolocal-cultural-lexicon` table
3. Click "Explore table items"
4. Verify entries are present

## Troubleshooting

### Error: Table not found

**Solution**: Deploy the CDK stack first
```bash
cd infrastructure
npm run deploy
```

### Error: Access denied

**Solution**: Ensure your AWS credentials have DynamoDB write permissions
```bash
aws sts get-caller-identity  # Verify your identity
```

### Error: Module not found

**Solution**: Install dependencies
```bash
cd infrastructure
npm install
```

## Re-seeding

The script uses `PutRequest` which will overwrite existing items with the same PK and SK. To re-seed:

1. Run the script again - it will update existing entries
2. Or delete all items first, then seed:
   ```bash
   # Delete all items (use with caution!)
   aws dynamodb scan --table-name lingolocal-cultural-lexicon \
     --attributes-to-get "PK" "SK" \
     --query "Items[*].[PK.S, SK.S]" \
     --output text | \
     while read pk sk; do
       aws dynamodb delete-item \
         --table-name lingolocal-cultural-lexicon \
         --key "{\"PK\":{\"S\":\"$pk\"},\"SK\":{\"S\":\"$sk\"}}"
     done
   ```

## Integration with Application

Once seeded, the Cultural Analysis Lambda will automatically:

1. Query these entries when detecting Nigerian proverbs or idioms
2. Apply respect protocols based on `respectProtocol` metadata
3. Flag taboos using `taboos` array
4. Provide regional context using `regionalContext` field

## Adding More Entries

To add more Nigerian cultural data:

1. Edit `seed-nigerian-lexicon.ts`
2. Add entries to the `nigerianLexiconData` array
3. Follow the existing structure
4. Run the seeding script again

Example:
```typescript
{
  phrase: 'Your new proverb',
  sourceLanguage: 'ha',
  targetLanguage: 'en',
  literalTranslation: 'Literal meaning',
  culturalMeaning: 'Cultural significance',
  usageContext: 'When to use it',
  examples: ['Example 1', 'Example 2'],
  type: 'PROVERB',
  category: 'wisdom',
  confidence: 0.90,
  regionalContext: 'northern_nigeria',
  respectProtocol: 'hausa_elder_wisdom'
}
```

## Requirements Validated

This seeding script fulfills the following requirements:

- **13.5**: Cultural Lexicon includes Nigerian proverbs, idioms, and cultural phrases
- **15.1**: Taboo metadata fields included
- **15.2**: Proverb metadata fields included
- **15.3**: Food taboo (eating with left hand) flagged
- **15.4**: Pregnancy sensitivity (walking restrictions) flagged
- **15.5**: Hausa proverb 'Hannu da yawa ba ya karyewa' included
- **15.6**: Yoruba proverb 'Owe l'esin oro' included

## Support

For issues or questions:
1. Check the error message in the console output
2. Verify AWS credentials and permissions
3. Ensure the DynamoDB table exists
4. Check the CloudWatch logs for Lambda functions
