#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { LingoLocalStack } from '../lib/lingolocal-stack';

const app = new cdk.App();
new LingoLocalStack(app, 'LingoLocalStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
});
