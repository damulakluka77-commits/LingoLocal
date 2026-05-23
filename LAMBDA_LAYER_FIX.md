# Lambda Layer Import Fix Guide

## Problem Summary

The Lambda functions were failing with the error:
```
Error: Cannot find module '../layers/shared-utils/nodejs/logger'
```

This happened because:
1. The `acknowledgment` Lambda was importing from the wrong path (`../shared/logger` instead of `../layers/shared-utils/nodejs/logger`)
2. Some Lambda functions weren't using the `dist` directory in CDK configuration
3. The build scripts weren't running the `fix-layer-imports.js` post-build script

## What Was Fixed

### 1. Source Code Imports
- ✅ Fixed `acknowledgment/index.ts` to import from `../layers/shared-utils/nodejs/logger`
- ✅ Verified all other Lambdas use correct import paths

### 2. CDK Configuration
Updated `infrastructure/lib/lingolocal-stack.ts` to point to `dist` directories:
- ✅ `cultural-analysis` - Changed from `../lambda/cultural-analysis` to `../lambda/cultural-analysis/dist`
- ✅ `history` - Changed from `../lambda/history` to `../lambda/history/dist`
- ✅ `feedback` - Changed from `../lambda/feedback` to `../lambda/feedback/dist`

### 3. Build Scripts
Added `fix-layer-imports.js` script to all Lambda directories:
- ✅ `translate/fix-layer-imports.js` (already existed)
- ✅ `cultural-analysis/fix-layer-imports.js` (created)
- ✅ `history/fix-layer-imports.js` (created)
- ✅ `feedback/fix-layer-imports.js` (created)
- ✅ `cleanup/fix-layer-imports.js` (created)
- ✅ `acknowledgment/fix-layer-imports.js` (created)

### 4. Package.json Build Scripts
Updated build scripts to run `fix-layer-imports.js` after TypeScript compilation:
- ✅ `cultural-analysis/package.json`
- ✅ `history/package.json`
- ✅ `acknowledgment/package.json`

## How to Deploy the Fix

### Step 1: Rebuild All Lambda Functions
```bash
cd LingoLocal
./build-lambdas.sh
```

This will:
- Compile all TypeScript files
- Run the `fix-layer-imports.js` script to convert paths to `/opt/nodejs/logger`
- Create proper `dist` directories

### Step 2: Redeploy the CDK Stack
```bash
cd infrastructure
npx cdk deploy
```

This will:
- Update the Lambda Layer with the correct structure
- Update all Lambda functions to use the `dist` directories
- Attach the layer to all functions

### Step 3: Test the Deployment
```bash
cd infrastructure
./test-deployment.sh https://YOUR_API_ENDPOINT
```

## How the Fix Works

### Development (Local)
- TypeScript imports: `import { createLogger } from '../layers/shared-utils/nodejs/logger'`
- This path exists locally and TypeScript can resolve it

### Build Time
- TypeScript compiles to: `const logger_1 = require("../layers/shared-utils/nodejs/logger");`
- The `fix-layer-imports.js` script converts it to: `const logger_1 = require("/opt/nodejs/logger");`

### Runtime (AWS Lambda)
- AWS mounts the layer at `/opt/`
- The layer structure is: `/opt/nodejs/logger.js`
- The import resolves correctly: `require("/opt/nodejs/logger")`

## Verification

After deployment, check the Lambda logs:
```bash
aws logs tail /aws/lambda/lingolocal-translation --follow
```

You should see:
- No "Cannot find module" errors
- Successful Lambda initialization
- Proper logging output

## Lambda Layer Structure

The layer is packaged from `lambda/layers/shared-utils/` with this structure:
```
shared-utils/
└── nodejs/
    ├── logger.js
    ├── logger.d.ts
    └── package.json
```

When deployed, AWS creates:
```
/opt/
└── nodejs/
    ├── logger.js
    ├── logger.d.ts
    └── package.json
```

## Troubleshooting

### If you still see "Cannot find module" errors:

1. **Check the compiled output:**
   ```bash
   head -n 10 LingoLocal/lambda/translate/dist/index.js
   ```
   Should show: `require("/opt/nodejs/logger")`

2. **Verify the layer files exist:**
   ```bash
   ls -la LingoLocal/lambda/layers/shared-utils/nodejs/
   ```
   Should show: `logger.js`, `logger.d.ts`

3. **Check CDK configuration:**
   ```bash
   grep -A 5 "createSharedUtilsLayer" LingoLocal/infrastructure/lib/lingolocal-stack.ts
   ```
   Should show: `code: lambda.Code.fromAsset('../lambda/layers/shared-utils'`

4. **Rebuild and redeploy:**
   ```bash
   cd LingoLocal
   ./build-lambdas.sh
   cd infrastructure
   npx cdk deploy --force
   ```

## Summary

All Lambda import issues have been fixed. The key changes were:
1. Corrected import paths in source code
2. Updated CDK to use `dist` directories
3. Added post-build scripts to convert paths for Lambda runtime
4. Updated build scripts to run the conversion automatically

The Lambda functions should now work correctly with the shared logger layer.
