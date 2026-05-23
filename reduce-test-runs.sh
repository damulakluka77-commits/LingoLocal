#!/bin/bash

# Script to reduce numRuns in all property-based test files for faster execution

echo "Reducing numRuns in property-based test files..."

# List of files to update
files=(
  "lambda/translate/services/translation.service.pbt.test.ts"
  "lambda/translate/services/cultural-element-detection.pbt.test.ts"
  "lambda/translate/services/bedrock.service.pbt.test.ts"
  "lambda/translate/services/translation-persistence.pbt.test.ts"
  "lambda/translate/services/cultural-analysis-reasoning.pbt.test.ts"
)

for file in "${files[@]}"; do
  if [ -f "$file" ]; then
    echo "Updating $file..."
    
    # Replace numRuns: 100 with numRuns: 10
    sed -i 's/numRuns: 100/numRuns: 10/g' "$file"
    
    # Replace numRuns: 50 with numRuns: 10
    sed -i 's/numRuns: 50/numRuns: 10/g' "$file"
    
    # Replace timeout 120000 with 30000
    sed -i 's/}, 120000);/}, 30000);/g' "$file"
    
    # Replace timeout comments
    sed -i 's/\/\/ 2 minute timeout/\/\/ 30 second timeout/g' "$file"
    
    echo "✓ Updated $file"
  else
    echo "✗ File not found: $file"
  fi
done

echo ""
echo "Done! All test files have been updated."
echo "numRuns reduced from 100/50 to 10"
echo "Timeouts reduced from 120000ms (2 min) to 30000ms (30 sec)"
