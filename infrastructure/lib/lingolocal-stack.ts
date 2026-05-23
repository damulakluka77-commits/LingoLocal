import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigatewayIntegrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as apigatewayAuthorizers from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import { Construct } from 'constructs';

export class LingoLocalStack extends cdk.Stack {
  public readonly translationsTable: dynamodb.Table;
  public readonly culturalLexiconTable: dynamodb.Table;
  public readonly usersTable: dynamodb.Table;
  public readonly feedbackTable: dynamodb.Table;
  public readonly acknowledgmentsTable: dynamodb.Table;
  public readonly userPool: cognito.UserPool;
  public readonly httpApi: apigateway.HttpApi;
  public readonly websiteBucket: s3.Bucket;
  public readonly distribution: cloudfront.Distribution;
  public readonly sharedUtilsLayer: lambda.LayerVersion;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Create DynamoDB Tables
    this.translationsTable = this.createTranslationsTable();
    this.culturalLexiconTable = this.createCulturalLexiconTable();
    this.usersTable = this.createUsersTable();
    this.feedbackTable = this.createFeedbackTable();
    this.acknowledgmentsTable = this.createAcknowledgmentsTable();

    // Create Cognito User Pool
    this.userPool = this.createUserPool();

    // Create Lambda Layer for shared utilities (cold start optimization)
    this.sharedUtilsLayer = this.createSharedUtilsLayer();

    // Create Lambda Functions with layer attached
    const translationLambda = this.createTranslationLambda();
    const culturalAnalysisLambda = this.createCulturalAnalysisLambda();
    const historyLambda = this.createHistoryLambda();
    const feedbackLambda = this.createFeedbackLambda();
    const acknowledgmentLambda = this.createAcknowledgmentLambda();
    const cleanupLambda = this.createCleanupLambda();

    // Grant permissions
    this.grantLambdaPermissions(translationLambda);
    this.grantLambdaPermissions(culturalAnalysisLambda);
    this.grantLambdaPermissions(historyLambda);
    this.grantLambdaPermissions(feedbackLambda);
    
    // Grant acknowledgment Lambda permissions to write to acknowledgments table
    this.acknowledgmentsTable.grantWriteData(acknowledgmentLambda);
    
    // Grant cleanup Lambda permissions to scan and delete from translations table
    this.translationsTable.grantReadWriteData(cleanupLambda);

    // Create EventBridge rule to run cleanup Lambda daily
    this.createCleanupSchedule(cleanupLambda);

    // Create API Gateway
    this.httpApi = this.createApiGateway(
      translationLambda,
      culturalAnalysisLambda,
      historyLambda,
      feedbackLambda,
      acknowledgmentLambda
    );

    // Create S3 bucket and CloudFront distribution for frontend
    this.websiteBucket = this.createWebsiteBucket();
    this.distribution = this.createCloudFrontDistribution();

    // Outputs
    new cdk.CfnOutput(this, 'TranslationsTableName', {
      value: this.translationsTable.tableName,
      description: 'Translations DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'CulturalLexiconTableName', {
      value: this.culturalLexiconTable.tableName,
      description: 'Cultural Lexicon DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'UsersTableName', {
      value: this.usersTable.tableName,
      description: 'Users DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'FeedbackTableName', {
      value: this.feedbackTable.tableName,
      description: 'Feedback DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'AcknowledgmentsTableName', {
      value: this.acknowledgmentsTable.tableName,
      description: 'Acknowledgments DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'UserPoolId', {
      value: this.userPool.userPoolId,
      description: 'Cognito User Pool ID',
    });

    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: this.httpApi.apiEndpoint,
      description: 'API Gateway Endpoint',
    });

    new cdk.CfnOutput(this, 'WebsiteBucketName', {
      value: this.websiteBucket.bucketName,
      description: 'S3 Bucket for Website Hosting',
    });

    new cdk.CfnOutput(this, 'CloudFrontDistributionId', {
      value: this.distribution.distributionId,
      description: 'CloudFront Distribution ID',
    });

    new cdk.CfnOutput(this, 'CloudFrontDomainName', {
      value: this.distribution.distributionDomainName,
      description: 'CloudFront Distribution Domain Name (HTTPS)',
    });

    new cdk.CfnOutput(this, 'SharedUtilsLayerArn', {
      value: this.sharedUtilsLayer.layerVersionArn,
      description: 'Shared Utils Lambda Layer ARN (for cold start optimization)',
    });

    new cdk.CfnOutput(this, 'WebsiteUrl', {
      value: `https://${this.distribution.distributionDomainName}`,
      description: 'Website URL (HTTPS via CloudFront)',
    });
  }

  private createTranslationsTable(): dynamodb.Table {
    const table = new dynamodb.Table(this, 'TranslationsTable', {
      tableName: 'lingolocal-translations',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      timeToLiveAttribute: 'TTL',
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development; use RETAIN in production
    });

    // GSI for language pair queries
    table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: {
        name: 'GSI1PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI1SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    return table;
  }

  private createCulturalLexiconTable(): dynamodb.Table {
    const table = new dynamodb.Table(this, 'CulturalLexiconTable', {
      tableName: 'lingolocal-cultural-lexicon',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // GSI for category and usage count queries
    table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: {
        name: 'GSI1PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI1SK',
        type: dynamodb.AttributeType.NUMBER,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    return table;
  }

  private createUsersTable(): dynamodb.Table {
    const table = new dynamodb.Table(this, 'UsersTable', {
      tableName: 'lingolocal-users',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    return table;
  }

  private createFeedbackTable(): dynamodb.Table {
    const table = new dynamodb.Table(this, 'FeedbackTable', {
      tableName: 'lingolocal-feedback',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // GSI for querying feedback by type
    table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: {
        name: 'GSI1PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI1SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    return table;
  }

  private createAcknowledgmentsTable(): dynamodb.Table {
    const table = new dynamodb.Table(this, 'AcknowledgmentsTable', {
      tableName: 'lingolocal-acknowledgments',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      timeToLiveAttribute: 'TTL',
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development; use RETAIN in production
    });

    // GSI for querying acknowledgments by language
    table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: {
        name: 'GSI1PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI1SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    return table;
  }

  private createUserPool(): cognito.UserPool {
    const userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: 'lingolocal-users',
      selfSignUpEnabled: true,
      signInAliases: {
        email: true,
      },
      autoVerify: {
        email: true,
      },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Create user pool client
    userPool.addClient('WebClient', {
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      oAuth: {
        flows: {
          authorizationCodeGrant: true,
        },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
      },
    });

    return userPool;
  }

  /**
   * Create Lambda Layer for shared utilities
   * Optimizes cold start by reducing individual Lambda package sizes
   * Requirement 10.6: Lambda cold start optimization
   */
  private createSharedUtilsLayer(): lambda.LayerVersion {
    return new lambda.LayerVersion(this, 'SharedUtilsLayer', {
      layerVersionName: 'lingolocal-shared-utils',
      code: lambda.Code.fromAsset('../lambda/layers/shared-utils', {
        exclude: ['*.ts', 'tsconfig.json', 'README.md', 'node_modules'],
      }),
      compatibleRuntimes: [lambda.Runtime.NODEJS_18_X],
      description: 'Shared utilities (logger) for LingoLocal Lambda functions - optimizes cold starts',
    });
  }

  private createTranslationLambda(): lambda.Function {
    const fn = new lambda.Function(this, 'TranslationLambda', {
      functionName: 'lingolocal-translation',
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../lambda/translate/dist', {
        exclude: ['node_modules/@types'],
      }),
      memorySize: 512,
      timeout: cdk.Duration.seconds(60),
      environment: {
        TRANSLATIONS_TABLE_NAME: this.translationsTable.tableName,
        CULTURAL_LEXICON_TABLE: this.culturalLexiconTable.tableName,
        BEDROCK_MODEL_ID: 'eu.anthropic.claude-haiku-4-5-20251001-v1:0',
        BEDROCK_REGION: 'eu-north-1',
      },
      description: 'Translation Lambda',
    });

    return fn;
  }

  private createCulturalAnalysisLambda(): lambda.Function {
    const fn = new lambda.Function(this, 'CulturalAnalysisLambda', {
      functionName: 'lingolocal-cultural-analysis',
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../lambda/cultural-analysis/dist', {
        exclude: ['node_modules/@types'],
      }),
      memorySize: 512,
      timeout: cdk.Duration.seconds(30),
      layers: [this.sharedUtilsLayer],
      environment: {
        CULTURAL_LEXICON_TABLE: this.culturalLexiconTable.tableName,
      },
      description: 'Cultural Analysis Lambda with cold start optimization via shared layer',
    });

    return fn;
  }

  private createHistoryLambda(): lambda.Function {
    return new lambda.Function(this, 'HistoryLambda', {
      functionName: 'lingolocal-history',
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../lambda/history/dist', {
        exclude: ['node_modules/@types'],
      }),
      memorySize: 512,
      timeout: cdk.Duration.seconds(30),
      layers: [this.sharedUtilsLayer],
      environment: {
        TRANSLATIONS_TABLE: this.translationsTable.tableName,
      },
      description: 'History Lambda with cold start optimization via shared layer',
    });
  }

  private createFeedbackLambda(): lambda.Function {
    return new lambda.Function(this, 'FeedbackLambda', {
      functionName: 'lingolocal-feedback',
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../lambda/feedback/dist', {
        exclude: ['node_modules/@types'],
      }),
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      layers: [this.sharedUtilsLayer],
      environment: {
        FEEDBACK_TABLE: this.feedbackTable.tableName,
      },
      description: 'Feedback Lambda with cold start optimization via shared layer',
    });
  }

  private createAcknowledgmentLambda(): lambda.Function {
    return new lambda.Function(this, 'AcknowledgmentLambda', {
      functionName: 'lingolocal-acknowledgment',
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../lambda/acknowledgment/dist'),
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      layers: [this.sharedUtilsLayer],
      environment: {
        ACKNOWLEDGMENTS_TABLE_NAME: this.acknowledgmentsTable.tableName,
      },
      description: 'Acknowledgment logging Lambda with Nigerian cultural metadata support',
    });
  }

  private createCleanupLambda(): lambda.Function {
    return new lambda.Function(this, 'CleanupLambda', {
      functionName: 'lingolocal-cleanup',
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../lambda/cleanup', {
        exclude: ['*.ts', 'tsconfig.json', 'node_modules/@types'],
      }),
      memorySize: 256,
      timeout: cdk.Duration.minutes(5),
      layers: [this.sharedUtilsLayer],
      environment: {
        TRANSLATIONS_TABLE_NAME: this.translationsTable.tableName,
      },
      description: 'Cleanup Lambda for expired translations (90-day retention policy) with cold start optimization',
    });
  }

  private createCleanupSchedule(cleanupLambda: lambda.Function): void {
    // Create EventBridge rule to run cleanup Lambda daily at 2 AM UTC
    const rule = new events.Rule(this, 'CleanupScheduleRule', {
      ruleName: 'lingolocal-cleanup-schedule',
      description: 'Triggers cleanup Lambda daily to remove expired translations',
      schedule: events.Schedule.cron({
        minute: '0',
        hour: '2',
        day: '*',
        month: '*',
        year: '*',
      }),
    });

    // Add Lambda as target
    rule.addTarget(new targets.LambdaFunction(cleanupLambda));
  }

  private grantLambdaPermissions(lambdaFunction: lambda.Function): void {
    // Grant DynamoDB permissions
    this.translationsTable.grantReadWriteData(lambdaFunction);
    this.culturalLexiconTable.grantReadWriteData(lambdaFunction);
    this.usersTable.grantReadWriteData(lambdaFunction);
    this.feedbackTable.grantReadWriteData(lambdaFunction);

    // Grant Bedrock permissions
    lambdaFunction.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['bedrock:InvokeModel'],
        resources: ['*'],
      })
    );

    // Grant Polly permissions (for speech fallback)
    lambdaFunction.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['polly:SynthesizeSpeech'],
        resources: ['*'],
      })
    );
  }

  private createApiGateway(
    translationLambda: lambda.Function,
    culturalAnalysisLambda: lambda.Function,
    historyLambda: lambda.Function,
    feedbackLambda: lambda.Function,
    acknowledgmentLambda: lambda.Function
  ): apigateway.HttpApi {
    const httpApi = new apigateway.HttpApi(this, 'HttpApi', {
      apiName: 'lingolocal-api',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [
          apigateway.CorsHttpMethod.GET,
          apigateway.CorsHttpMethod.POST,
          apigateway.CorsHttpMethod.DELETE,
          apigateway.CorsHttpMethod.OPTIONS,
        ],
        allowHeaders: ['Content-Type', 'Authorization'],
        maxAge: cdk.Duration.days(1),
      },
    });

    // Create integrations
    const translationIntegration = new apigatewayIntegrations.HttpLambdaIntegration(
      'TranslationIntegration',
      translationLambda
    );

    const culturalAnalysisIntegration = new apigatewayIntegrations.HttpLambdaIntegration(
      'CulturalAnalysisIntegration',
      culturalAnalysisLambda
    );

    const historyIntegration = new apigatewayIntegrations.HttpLambdaIntegration(
      'HistoryIntegration',
      historyLambda
    );

    const feedbackIntegration = new apigatewayIntegrations.HttpLambdaIntegration(
      'FeedbackIntegration',
      feedbackLambda
    );

    const acknowledgmentIntegration = new apigatewayIntegrations.HttpLambdaIntegration(
      'AcknowledgmentIntegration',
      acknowledgmentLambda
    );

    // Add routes
    httpApi.addRoutes({
      path: '/translations',
      methods: [apigateway.HttpMethod.POST],
      integration: translationIntegration,
    });

    httpApi.addRoutes({
      path: '/history',
      methods: [apigateway.HttpMethod.GET],
      integration: historyIntegration,
    });

    httpApi.addRoutes({
      path: '/translations/{id}',
      methods: [apigateway.HttpMethod.DELETE],
      integration: historyIntegration,
    });

    httpApi.addRoutes({
      path: '/feedback',
      methods: [apigateway.HttpMethod.POST],
      integration: feedbackIntegration,
    });

    httpApi.addRoutes({
      path: '/acknowledgments',
      methods: [apigateway.HttpMethod.POST],
      integration: acknowledgmentIntegration,
    });

    return httpApi;
  }

  private createWebsiteBucket(): s3.Bucket {
    const bucket = new s3.Bucket(this, 'WebsiteBucket', {
      bucketName: `lingolocal-website-${this.account}`,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    return bucket;
  }

  private createCloudFrontDistribution(): cloudfront.Distribution {
    // Create CloudFront distribution with HTTPS using S3BucketOrigin
    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(this.websiteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
        compress: true,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.minutes(5),
        },
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.minutes(5),
        },
      ],
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      comment: 'LingoLocal PWA Distribution',
    });

    return distribution;
  }
}
