#!/bin/bash

# List available Bedrock models in your region

echo "=== Available Bedrock Models ==="
echo ""
echo "Listing foundation models in your region..."
echo ""

aws bedrock list-foundation-models --region eu-north-1 --query 'modelSummaries[?contains(modelId, `claude`)].{ModelId:modelId, ModelName:modelName}' --output table

echo ""
echo "If you see models listed above, use the ModelId in your code."
echo "If no models are shown, Bedrock might not be available in eu-north-1."
echo ""
echo "Try checking us-east-1:"
aws bedrock list-foundation-models --region us-east-1 --query 'modelSummaries[?contains(modelId, `claude`)].{ModelId:modelId, ModelName:modelName}' --output table
