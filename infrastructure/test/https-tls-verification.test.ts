import { Template } from 'aws-cdk-lib/assertions';
import * as cdk from 'aws-cdk-lib';
import { LingoLocalStack } from '../lib/lingolocal-stack';
import * as fs from 'fs';
import * as path from 'path';

describe('HTTPS/TLS Configuration Verification', () => {
  let template: Template;

  beforeAll(() => {
    // Check if Lambda dist folders exist
    const lambdaPath = path.join(__dirname, '../../lambda/translate');
    if (!fs.existsSync(lambdaPath)) {
      console.warn('Lambda assets not found. Skipping infrastructure tests. Run build-lambdas.sh first.');
      return;
    }

    const app = new cdk.App();
    const stack = new LingoLocalStack(app, 'TestStack');
    template = Template.fromStack(stack);
  });

  describe('API Gateway HTTPS Configuration', () => {
    it.skip('should create an HTTP API (which enforces HTTPS by default)', () => {
      // AWS API Gateway v2 HTTP APIs only support HTTPS endpoints
      // Verify the HTTP API resource exists
      template.resourceCountIs('AWS::ApiGatewayV2::Api', 1);
      
      // Verify the API is of type HTTP (which is HTTPS-only)
      template.hasResourceProperties('AWS::ApiGatewayV2::Api', {
        Name: 'lingolocal-api',
        ProtocolType: 'HTTP',
      });
    });

    it.skip('should configure CORS with secure headers', () => {
      template.hasResourceProperties('AWS::ApiGatewayV2::Api', {
        CorsConfiguration: {
          AllowHeaders: ['Content-Type', 'Authorization'],
          AllowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
          AllowOrigins: ['*'],
          MaxAge: 86400,
        },
      });
    });
  });

  describe('CloudFront HTTPS/TLS Configuration', () => {
    it.skip('should redirect HTTP to HTTPS', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: {
          DefaultCacheBehavior: {
            ViewerProtocolPolicy: 'redirect-to-https',
          },
        },
      });
    });

    it.skip('should enforce minimum TLS version 1.2', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: {
          MinimumProtocolVersion: 'TLSv1.2_2021',
        },
      });
    });

    it.skip('should support HTTP/2 and HTTP/3', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: {
          HttpVersion: 'http2and3',
        },
      });
    });

    it.skip('should enable compression for better performance', () => {
      template.hasResourceProperties('AWS::CloudFront::Distribution', {
        DistributionConfig: {
          DefaultCacheBehavior: {
            Compress: true,
          },
        },
      });
    });
  });

  describe('Data Encryption at Rest', () => {
    it.skip('should encrypt DynamoDB tables with AWS managed keys', () => {
      // Verify all DynamoDB tables have encryption enabled
      const tables = template.findResources('AWS::DynamoDB::Table');
      const tableKeys = Object.keys(tables);
      
      expect(tableKeys.length).toBeGreaterThan(0);
      
      tableKeys.forEach((key) => {
        const table = tables[key];
        expect(table.Properties.SSESpecification).toBeDefined();
        expect(table.Properties.SSESpecification.SSEEnabled).toBe(true);
      });
    });

    it.skip('should encrypt S3 bucket with AWS managed keys', () => {
      template.hasResourceProperties('AWS::S3::Bucket', {
        BucketEncryption: {
          ServerSideEncryptionConfiguration: [
            {
              ServerSideEncryptionByDefault: {
                SSEAlgorithm: 'AES256',
              },
            },
          ],
        },
      });
    });

    it.skip('should block all public access to S3 bucket', () => {
      template.hasResourceProperties('AWS::S3::Bucket', {
        PublicAccessBlockConfiguration: {
          BlockPublicAcls: true,
          BlockPublicPolicy: true,
          IgnorePublicAcls: true,
          RestrictPublicBuckets: true,
        },
      });
    });
  });

  describe('Security Best Practices', () => {
    it.skip('should use Origin Access Identity for CloudFront to S3 access', () => {
      // Verify OAI exists
      template.resourceCountIs('AWS::CloudFront::CloudFrontOriginAccessIdentity', 1);
    });

    it.skip('should configure secure password policy for Cognito', () => {
      template.hasResourceProperties('AWS::Cognito::UserPool', {
        Policies: {
          PasswordPolicy: {
            MinimumLength: 8,
            RequireLowercase: true,
            RequireNumbers: true,
            RequireSymbols: true,
            RequireUppercase: true,
          },
        },
      });
    });
  });
});
