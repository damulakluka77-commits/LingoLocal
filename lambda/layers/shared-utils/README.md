# LingoLocal Shared Utils Lambda Layer

This Lambda Layer contains shared utilities used across all LingoLocal Lambda functions to optimize cold start performance.

## Contents

- **logger.ts/js**: Structured logging utility for CloudWatch integration

## Benefits

1. **Reduced Cold Start Time**: Shared code is loaded once per Lambda execution environment
2. **Smaller Deployment Packages**: Individual Lambda functions don't need to bundle shared utilities
3. **Consistent Versioning**: All functions use the same version of shared utilities
4. **Easier Maintenance**: Update shared code in one place

## Building the Layer

```bash
cd nodejs
npm install
npm run build
```

This will compile TypeScript to JavaScript in the `nodejs/` directory.

## Layer Structure

Lambda layers must follow this directory structure:
```
shared-utils/
└── nodejs/
    ├── package.json
    ├── tsconfig.json
    ├── logger.ts
    └── logger.js (generated)
```

The `nodejs/` directory is required for Node.js Lambda layers. When the layer is attached to a Lambda function, the contents of `nodejs/node_modules` are added to the NODE_PATH.

## Usage in Lambda Functions

After attaching this layer to a Lambda function, import the logger:

```typescript
import { createLogger, Logger } from '/opt/nodejs/logger';

export const handler = async (event: any) => {
  const logger = createLogger(event);
  logger.info('Lambda invoked');
  // ... rest of handler
};
```

Note: Lambda layers are mounted at `/opt`, so imports use `/opt/nodejs/` prefix.

## CDK Configuration

The layer is configured in the CDK stack with:

```typescript
const sharedUtilsLayer = new lambda.LayerVersion(this, 'SharedUtilsLayer', {
  code: lambda.Code.fromAsset('../lambda/layers/shared-utils'),
  compatibleRuntimes: [lambda.Runtime.NODEJS_18_X],
  description: 'Shared utilities for LingoLocal Lambda functions',
});
```

## Cold Start Optimization

This layer helps reduce cold start times by:

1. **Reducing package size**: Individual Lambda packages are smaller without duplicated code
2. **Caching**: Lambda caches layers separately from function code
3. **Parallel loading**: Layers can be loaded in parallel with function code
4. **Reuse across functions**: Multiple functions share the same layer instance

## Performance Impact

Expected cold start improvements:
- **Before**: ~2000-2500ms (with logger bundled in each function)
- **After**: ~1500-1800ms (with logger in shared layer)
- **Savings**: ~500-700ms per cold start
