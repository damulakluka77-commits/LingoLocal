# LingoLocal Documentation

Welcome to the LingoLocal documentation. This directory contains comprehensive guides for deploying, configuring, and using the LingoLocal translation application.

## Documentation Overview

### For Developers and DevOps

1. **[CDK Deployment Guide](./CDK_DEPLOYMENT_GUIDE.md)**
   - Complete AWS CDK deployment instructions
   - Infrastructure setup and configuration
   - Step-by-step deployment process
   - Troubleshooting and monitoring
   - Production considerations

2. **[Environment Variables Configuration](./ENVIRONMENT_VARIABLES.md)**
   - All environment variables explained
   - Frontend and backend configuration
   - Environment-specific setup (dev, staging, production)
   - Automated setup scripts
   - Security best practices

3. **[API Endpoints Documentation](./API_ENDPOINTS.md)**
   - Complete API reference
   - Request/response examples
   - Error handling
   - Rate limiting
   - SDK examples in JavaScript/TypeScript and Python

### For End Users

4. **[User Guide for Humanitarian Workers](./USER_GUIDE.md)**
   - Getting started with LingoLocal
   - Basic and advanced features
   - Offline mode usage
   - Cultural context understanding
   - Field use tips and best practices

## Quick Start

### For Developers

1. **Deploy Infrastructure**:
   ```bash
   # Follow the CDK Deployment Guide
   ./build-lambdas.sh
   cd infrastructure
   npx cdk deploy
   ```

2. **Configure Environment**:
   ```bash
   # Follow the Environment Variables guide
   cp .env.example .env
   # Edit .env with your deployment outputs
   ```

3. **Build and Deploy Frontend**:
   ```bash
   npm run build
   aws s3 sync dist/ s3://your-bucket/
   ```

### For Users

1. **Access the Application**:
   - Open the provided URL in your browser
   - Install as a PWA for offline use

2. **Start Translating**:
   - Select source and target languages
   - Type or speak your text
   - Review cultural context and sensitivity alerts

## Architecture Overview

LingoLocal uses a serverless architecture on AWS:

```
┌─────────────────┐
│   CloudFront    │  HTTPS delivery
│   (CDN + PWA)   │
└────────┬────────┘
         │
┌────────▼────────┐
│   S3 Bucket     │  Static hosting
│   (Frontend)    │
└─────────────────┘

┌─────────────────┐
│  API Gateway    │  REST API
│   (HTTP API)    │
└────────┬────────┘
         │
    ┌────┴────┬────────┬──────────┐
    │         │        │          │
┌───▼───┐ ┌──▼──┐ ┌───▼────┐ ┌──▼────┐
│Trans- │ │Cult-│ │History │ │Feed-  │
│lation │ │ural │ │        │ │back   │
│Lambda │ │Anal-│ │Lambda  │ │Lambda │
│       │ │ysis │ │        │ │       │
└───┬───┘ └──┬──┘ └───┬────┘ └──┬────┘
    │        │        │         │
    └────┬───┴────┬───┴─────────┘
         │        │
    ┌────▼────────▼────┐
    │   DynamoDB        │
    │   - Translations  │
    │   - Lexicon       │
    │   - Users         │
    │   - Feedback      │
    └───────────────────┘
         │
    ┌────▼────────┐
    │   Bedrock   │  AI translation
    │   (Nova)    │  & analysis
    └─────────────┘
```

## Key Features

### Translation
- Real-time text translation
- Speech-to-text input
- 10+ language pairs
- Sub-3-second response time

### Cultural Intelligence
- Automatic cultural element detection
- Context cards for idioms and proverbs
- Sensitivity alerts for taboo topics
- AI-powered cultural analysis

### Offline Support
- Progressive Web App (PWA)
- Service worker caching
- Offline translation history
- Request queuing and sync

### User Experience
- Mobile-responsive design
- Touch-optimized controls
- Dark/light theme support
- Accessibility compliant

## Technology Stack

### Frontend
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **State Management**: TanStack Query v5
- **UI Components**: Shadcn UI
- **Icons**: Lucide React
- **Styling**: Tailwind CSS
- **PWA**: Workbox

### Backend
- **Compute**: AWS Lambda (Node.js 18.x)
- **API**: AWS API Gateway (HTTP API)
- **Database**: AWS DynamoDB
- **AI/ML**: Amazon Bedrock (Nova model)
- **Auth**: AWS Cognito
- **CDN**: AWS CloudFront
- **Storage**: AWS S3

### Infrastructure
- **IaC**: AWS CDK (TypeScript)
- **Deployment**: Automated scripts
- **Monitoring**: CloudWatch
- **Logging**: CloudWatch Logs

## Documentation Structure

```
docs/
├── README.md                      # This file
├── CDK_DEPLOYMENT_GUIDE.md        # Infrastructure deployment
├── ENVIRONMENT_VARIABLES.md       # Configuration guide
├── API_ENDPOINTS.md               # API reference
└── USER_GUIDE.md                  # End-user documentation
```

## Additional Resources

### In Repository
- `/infrastructure/README.md` - Infrastructure-specific details
- `/lambda/DEPLOYMENT.md` - Lambda deployment guide
- `/lambda/COLD_START_OPTIMIZATION.md` - Performance optimization
- `/.env.example` - Environment variables template
- `/DEPLOYMENT.md` - Quick deployment reference

### External Links
- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [Amazon Bedrock Documentation](https://docs.aws.amazon.com/bedrock/)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)

## Support and Contribution

### Getting Help

1. **Check Documentation**: Review relevant guides above
2. **Search Issues**: Look for similar problems in the issue tracker
3. **CloudWatch Logs**: Check Lambda and API Gateway logs
4. **AWS Console**: Verify resource status and configuration

### Reporting Issues

When reporting issues, include:
- Error messages and stack traces
- Steps to reproduce
- Environment details (dev/staging/production)
- CloudWatch log excerpts
- Request IDs for API errors

### Contributing

Contributions are welcome! Please:
1. Read the contribution guidelines
2. Follow the code style
3. Add tests for new features
4. Update documentation
5. Submit a pull request

## Security

### Reporting Security Issues

**Do not** open public issues for security vulnerabilities.

Instead:
- Email: security@lingolocal.org
- Include detailed description
- Provide steps to reproduce
- Allow time for patching before disclosure

### Security Best Practices

1. **Never commit secrets** to version control
2. **Use environment variables** for sensitive data
3. **Rotate credentials** regularly
4. **Enable MFA** on AWS accounts
5. **Review IAM permissions** periodically
6. **Keep dependencies updated**
7. **Monitor CloudWatch** for anomalies

## License

[Your License Here]

## Changelog

### Version 1.0.0 (January 2024)
- Initial release
- Core translation functionality
- Cultural context analysis
- Offline PWA support
- AWS CDK infrastructure
- Comprehensive documentation

## Roadmap

### Planned Features
- Additional language support
- Voice output (text-to-speech)
- Conversation mode
- Team collaboration features
- Advanced analytics
- Mobile native apps

### Performance Improvements
- Enhanced caching strategies
- Reduced cold start times
- Optimized bundle sizes
- Improved offline capabilities

## Acknowledgments

LingoLocal was developed for humanitarian workers operating in diverse cultural contexts. Special thanks to:
- Aid workers who provided feedback
- Cultural consultants
- Open source community
- AWS for cloud infrastructure

## Contact

- **Website**: [lingolocal.org](https://lingolocal.org)
- **Email**: support@lingolocal.org
- **Documentation**: [docs.lingolocal.org](https://docs.lingolocal.org)
- **GitHub**: [github.com/lingolocal](https://github.com/lingolocal)

---

**Last Updated**: January 2024

**Documentation Version**: 1.0.0

**Application Version**: 1.0.0
