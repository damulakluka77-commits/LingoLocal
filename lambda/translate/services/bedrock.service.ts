import {
  BedrockRuntimeClient,
  InvokeModelCommand,
  ThrottlingException,
  ModelTimeoutException,
} from '@aws-sdk/client-bedrock-runtime';

export class BedrockService {
  private client: BedrockRuntimeClient;
  private cache: Map<string, { response: string; timestamp: number }>;
  private maxRetries: number = 3;
  private baseDelay: number = 1000; // milliseconds
  private cacheTTL: number = 3600000; // 1 hour in milliseconds

  constructor() {
    // Bedrock client configured for eu-north-1 region
    // Note: AWS_REGION is automatically set by Lambda runtime, but we use BEDROCK_REGION
    // to explicitly configure the Bedrock client region
    this.client = new BedrockRuntimeClient({
      region: process.env.BEDROCK_REGION || process.env.AWS_REGION || 'eu-north-1',
    });
    this.cache = new Map();
  }

  /**
   * Retry logic with exponential backoff for rate limit handling
   */
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;

        // Only retry on throttling errors
        if (
          !(error instanceof ThrottlingException) &&
          !(error instanceof ModelTimeoutException)
        ) {
          throw error;
        }

        // Calculate delay with exponential backoff and jitter
        const delay =
          this.baseDelay * Math.pow(2, attempt) + Math.random() * 1000;

        console.log(
          `${operationName}: Rate limited, retry attempt ${attempt + 1}/${this.maxRetries} after ${delay}ms`
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    console.error(
      `${operationName}: Failed after ${this.maxRetries} attempts due to rate limiting`,
      lastError!
    );
    throw lastError!;
  }

  async invokeModel(
    prompt: string,
    modelId: string = process.env.BEDROCK_MODEL_ID || 'eu.anthropic.claude-haiku-4-5-20251001-v1:0'
  ): Promise<string> {
    // Check cache first (1 hour TTL)
    const cacheKey = `${modelId}:${prompt}`;
    const cached = this.cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
      console.log('Returning cached Bedrock response');
      return cached.response;
    }

    // Invoke model with retry logic
    const content = await this.retryWithBackoff(async () => {
      const command = new InvokeModelCommand({
        modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 1000,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      const response = await this.client.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      return responseBody.content[0].text;
    }, `invokeModel(${modelId})`);

    // Cache the response
    this.cache.set(cacheKey, {
      response: content,
      timestamp: Date.now(),
    });

    return content;
  }

  /**
   * Clear expired cache entries to prevent memory leaks
   */
  clearExpiredCache(): void {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp >= this.cacheTTL) {
        this.cache.delete(key);
      }
    }
  }
}
