#!/bin/bash

# Check Lambda logs for errors

echo "=== Checking Lambda Logs for Errors ==="
echo ""

echo "Translation Lambda Logs (last 20 lines):"
echo "----------------------------------------"
aws logs tail /aws/lambda/lingolocal-translation --since 10m --format short 2>/dev/null | tail -20
echo ""

echo "History Lambda Logs (last 20 lines):"
echo "----------------------------------------"
aws logs tail /aws/lambda/lingolocal-history --since 10m --format short 2>/dev/null | tail -20
echo ""

echo "Cultural Analysis Lambda Logs (last 20 lines):"
echo "----------------------------------------"
aws logs tail /aws/lambda/lingolocal-cultural-analysis --since 10m --format short 2>/dev/null | tail -20
echo ""
