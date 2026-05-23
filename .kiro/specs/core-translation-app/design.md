# Design Document: LingoLocal Core Translation Application

## Overview

LingoLocal is a Progressive Web Application (PWA) that provides real-time translation services with cultural context awareness for humanitarian workers. The system combines speech-to-text capabilities, AI-powered translation via Amazon Bedrock, and intelligent cultural analysis to help aid workers communicate effectively across language and cultural barriers.

The architecture follows an offline-first, serverless approach using AWS services (Lambda, API Gateway, DynamoDB, Bedrock) for the backend and React with TanStack Query for the frontend. The application implements agentic reasoning using Strands Agents patterns to provide multi-step cultural analysis and context generation.

This design prioritizes Nigerian regional support with Hausa, Yoruba, and Igbo as primary languages, incorporating a Cultural Reasoning Engine that applies regional respect protocols, contextual greetings, and cultural sensitivity specific to Nigerian communication styles.

### Key Design Principles

1. **Offline-First**: All critical functionality must work without internet connectivity
2. **Mobile-Responsive**: Optimized for field use on various devices
3. **Serverless Architecture**: AWS Free Tier compliant, no EC2 or RDS
4. **Cultural Intelligence**: AI-driven cultural context and sensitivity analysis
5. **Regional Focus**: Prioritize Nigerian languages (Hausa, Yoruba, Igbo) with respect protocols
6. **Performance**: Sub-3-second response times for translations
7. **Security**: End-to-end encryption and privacy-focused design

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        UI[React UI]
        SW[Service Worker]
        Cache[IndexedDB Cache]
        Speech[Speech API]
    end
    
    subgraph "API Layer"
        APIG[API Gateway]
        Auth[Cognito]
    end
    
    subgraph "Compute Layer"
        TranslateLambda[Translation Lambda]
        CulturalLambda[Cultural Analysis Lambda]
        HistoryLambda[History Lambda]
    end
    
    subgraph "AI Layer"
        Bedrock[Amazon Bedrock]
        Polly[Amazon Polly]
    end
    
    subgraph "Data Layer"
        DDB_Trans[Translations Table]
        DDB_Lexicon[Cultural Lexicon Table]
        DDB_Users[Users Table]
    end
    
    UI --> SW
    UI --> Speech
    SW --> Cache
    UI --> APIG
    APIG --> Auth
    APIG --> TranslateLambda
    APIG --> CulturalLambda
    APIG --> HistoryLambda
    
    TranslateLambda --> Bedrock
    TranslateLambda --> DDB_Trans
    CulturalLambda --> Bedrock
    CulturalLambda --> DDB_Lexicon
    HistoryLambda --> DDB_Trans
    Speech --> Polly
```

### Technology Stack

**Frontend:**
- React 18 with TypeScript
- Vite for build tooling
- TanStack Query v5 for state management and caching
- Shadcn UI for component library
- Lucide React for icons
- Tailwind CSS for styling
- Workbox for service worker management

**Backend:**
- AWS Lambda (Node.js 18.x runtime)
- AWS API Gateway (HTTP API for cost efficiency)
- AWS DynamoDB (on-demand billing)
- AWS Bedrock (Nova model for translation and cultural analysis)
- AWS Polly (fallback for speech-to-text)
- AWS Cognito (authentication)

**Development:**
- AWS SDK v3 (modular imports)
- Vitest for testing
- AWS CDK for infrastructure as code

## Components and Interfaces

### Frontend Components

#### 1. Speech Input Component

**Purpose**: Capture and process spoken input from users.

**Interface:**
```typescript
interface SpeechInputProps {
  onTranscript: (text: string) => void;
  onError: (error: SpeechError) => void;
  language: string;
  isEnabled: boolean;
}

interface SpeechError {
  code: 'NO_SPEECH' | 'AUDIO_CAPTURE' | 'NETWORK' | 'NOT_ALLOWED';
  message: string;
}

const SpeechInput: FC<SpeechInputProps> = ({ onTranscript, onError, language, isEnabled }) => {
  // Implementation uses Web Speech API with Polly fallback
};
```

**Key Features:**
- Uses browser Web Speech API as primary method
- Falls back to Amazon Polly when browser API unavailable
- Provides visual feedback during recording
- Handles microphone permissions
- Displays audio level indicators

#### 2. Translation Card Component

**Purpose**: Display translation results with cultural context.

**Interface:**
```typescript
interface TranslationCardProps {
  translation: Translation;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  onCardExpand: (cardId: string) => void;
  onAlertAcknowledge: (alertId: string) => void;
}

interface Translation {
  id: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  timestamp: number;
  confidence: number;
}

interface CulturalContextCard {
  id: string;
  phrase: string;
  literalTranslation: string;
  culturalMeaning: string;
  usageContext: string;
  type: 'PROVERB' | 'IDIOM' | 'CUSTOM';
  position: { start: number; end: number };
}

interface SensitivityAlert {
  id: string;
  topic: string;
  reason: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  alternatives: string[];
  position: { start: number; end: number };
}
```

#### 3. Cultural Context Card Component

**Purpose**: Display expandable cultural explanations.

**Interface:**
```typescript
interface CulturalCardProps {
  card: CulturalContextCard;
  isExpanded: boolean;
  onToggle: () => void;
}

const CulturalCard: FC<CulturalCardProps> = ({ card, isExpanded, onToggle }) => {
  // Renders as bottom sheet on mobile, popover on desktop
};
```

#### 4. Sensitivity Alert Component

**Purpose**: Display warnings about culturally sensitive content.

**Interface:**
```typescript
interface SensitivityAlertProps {
  alert: SensitivityAlert;
  onAcknowledge: () => void;
  onViewAlternatives: () => void;
}

const SensitivityAlert: FC<SensitivityAlertProps> = ({ alert, onAcknowledge, onViewAlternatives }) => {
  // Distinct visual styling with urgency indicators
};
```

#### 5. Translation History Component

**Purpose**: Display and search past translations.

**Interface:**
```typescript
interface TranslationHistoryProps {
  onSelectTranslation: (translation: Translation) => void;
  searchQuery?: string;
  languageFilter?: { source?: string; target?: string };
}

const TranslationHistory: FC<TranslationHistoryProps> = ({ onSelectTranslation, searchQuery, languageFilter }) => {
  // Uses TanStack Query for data fetching and caching
};
```

#### 6. Offline Status Banner

**Purpose**: Indicate connectivity status and offline capabilities.

**Interface:**
```typescript
interface OfflineStatusProps {
  isOnline: boolean;
  queuedRequestsCount: number;
}

const OfflineStatus: FC<OfflineStatusProps> = ({ isOnline, queuedRequestsCount }) => {
  // Shows connectivity status and pending sync operations
};
```

### Frontend Hooks

#### 1. useTranslation Hook

**Purpose**: Manage translation requests with caching and offline support.

```typescript
interface UseTranslationParams {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  enabled?: boolean;
}

interface UseTranslationResult {
  translation: Translation | null;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

const useTranslation = (params: UseTranslationParams): UseTranslationResult => {
  return useQuery({
    queryKey: ['translation', params.text, params.sourceLanguage, params.targetLanguage],
    queryFn: () => translationService.translate(params),
    staleTime: 1000 * 60 * 60, // 1 hour
    cacheTime: 1000 * 60 * 60 * 24, // 24 hours
    enabled: params.enabled && params.text.length > 0,
  });
};
```

#### 2. useTranslationHistory Hook

**Purpose**: Fetch and manage translation history.

```typescript
interface UseTranslationHistoryParams {
  limit?: number;
  searchQuery?: string;
  languageFilter?: { source?: string; target?: string };
}

const useTranslationHistory = (params: UseTranslationHistoryParams) => {
  return useQuery({
    queryKey: ['translationHistory', params],
    queryFn: () => historyService.getHistory(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
```

#### 3. useOfflineStatus Hook

**Purpose**: Monitor network connectivity and offline queue.

```typescript
interface UseOfflineStatusResult {
  isOnline: boolean;
  queuedRequests: QueuedRequest[];
  syncQueue: () => Promise<void>;
}

const useOfflineStatus = (): UseOfflineStatusResult => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  // Queue management logic
};
```

### Backend Services

#### 1. Translation Service (Lambda)

**Purpose**: Orchestrate translation and cultural analysis.

**Handler:**
```typescript
// lambda/translate/index.ts
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { TranslationService } from './services/translation.service';
import { CulturalAnalysisService } from './services/cultural-analysis.service';

interface TranslationRequest {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  userId?: string;
}

interface TranslationResponse {
  translation: Translation;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const request: TranslationRequest = JSON.parse(event.body || '{}');
    
    // Validate input
    if (!request.text || !request.sourceLanguage || !request.targetLanguage) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Missing required fields' }),
      };
    }
    
    // Initialize services
    const translationService = new TranslationService();
    const culturalService = new CulturalAnalysisService();
    
    // Perform translation
    const translation = await translationService.translate(
      request.text,
      request.sourceLanguage,
      request.targetLanguage
    );
    
    // Analyze cultural context
    const culturalAnalysis = await culturalService.analyze(
      request.text,
      translation.translatedText,
      request.sourceLanguage,
      request.targetLanguage
    );
    
    // Store translation
    await translationService.storeTranslation({
      ...translation,
      userId: request.userId,
      culturalCards: culturalAnalysis.culturalCards,
      sensitivityAlerts: culturalAnalysis.sensitivityAlerts,
    });
    
    const response: TranslationResponse = {
      translation,
      culturalCards: culturalAnalysis.culturalCards,
      sensitivityAlerts: culturalAnalysis.sensitivityAlerts,
    };
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(response),
    };
  } catch (error) {
    console.error('Translation error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Translation failed' }),
    };
  }
};
```

#### 2. Cultural Analysis Service

**Purpose**: Implement Strands Agents logic for cultural reasoning.

**Interface:**
```typescript
interface CulturalAnalysisService {
  analyze(
    originalText: string,
    translatedText: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<CulturalAnalysis>;
  
  applyRespectProtocols(
    text: string,
    language: 'ha' | 'yo' | 'ig',
    context: CommunicationContext
  ): Promise<RespectProtocolResult>;
}

interface CulturalAnalysis {
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  confidence: number;
  reasoningSteps: ReasoningStep[];
  respectProtocolsApplied?: RespectProtocolResult;
}

interface CommunicationContext {
  addresseeRelationship?: 'elder' | 'peer' | 'younger' | 'unknown';
  situation?: 'work' | 'meal' | 'greeting' | 'formal' | 'informal';
  setting?: 'urban' | 'rural';
}

interface RespectProtocolResult {
  originalText: string;
  adjustedText: string;
  protocolsApplied: string[];
  confidence: number;
  suggestions: string[];
}

interface ReasoningStep {
  step: string;
  action: 'DETECT_PROVERB' | 'DETECT_TABOO' | 'RETRIEVE_CONTEXT' | 'GENERATE_CONTEXT';
  input: any;
  output: any;
  confidence: number;
}

class CulturalAnalysisService {
  private bedrockService: BedrockService;
  private lexiconService: LexiconService;
  
  async analyze(
    originalText: string,
    translatedText: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<CulturalAnalysis> {
    const reasoningSteps: ReasoningStep[] = [];
    
    // Step 1: Detect proverbs and idioms
    const proverbs = await this.detectProverbs(originalText, sourceLanguage, reasoningSteps);
    
    // Step 2: Detect social taboos
    const taboos = await this.detectTaboos(translatedText, targetLanguage, reasoningSteps);
    
    // Step 3: Retrieve context from lexicon
    const culturalCards = await this.retrieveCulturalContext(proverbs, sourceLanguage, targetLanguage, reasoningSteps);
    
    // Step 4: Generate sensitivity alerts
    const sensitivityAlerts = await this.generateSensitivityAlerts(taboos, targetLanguage, reasoningSteps);
    
    // Step 5: Apply Nigerian respect protocols if applicable
    let respectProtocolsApplied: RespectProtocolResult | undefined;
    if (['ha', 'yo', 'ig'].includes(targetLanguage)) {
      const context = await this.detectCommunicationContext(originalText, translatedText);
      respectProtocolsApplied = await this.applyRespectProtocols(translatedText, targetLanguage as 'ha' | 'yo' | 'ig', context);
      
      // Add sensitivity alerts for Western-style abrupt greetings
      const greetingAlerts = await this.detectAbruptGreetings(translatedText, targetLanguage, context);
      sensitivityAlerts.push(...greetingAlerts);
    }
    
    // Calculate overall confidence
    const confidence = this.calculateConfidence(reasoningSteps);
    
    return {
      culturalCards,
      sensitivityAlerts,
      confidence,
      reasoningSteps,
      respectProtocolsApplied,
    };
  }
  
  private async applyRespectProtocols(
    text: string,
    language: 'ha' | 'yo' | 'ig',
    context: CommunicationContext
  ): Promise<RespectProtocolResult> {
    const protocolsApplied: string[] = [];
    let adjustedText = text;
    const suggestions: string[] = [];
    
    if (language === 'yo') {
      // Yoruba: Apply honorific plural 'Ẹ' for elders
      if (context.addresseeRelationship === 'elder') {
        const prompt = `Adjust the following Yoruba text to use the honorific plural 'Ẹ' instead of singular 'O' to show respect to an elder:\n\nText: ${text}\n\nReturn the adjusted text and explain the changes.`;
        const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
        const result = JSON.parse(response);
        adjustedText = result.adjustedText;
        protocolsApplied.push('Yoruba honorific plural (Ẹ) for elder');
        suggestions.push(result.explanation);
      }
    } else if (language === 'ha') {
      // Hausa: Apply contextual greetings
      if (context.situation === 'work') {
        suggestions.push("Consider using 'Sannu da aiki' (greetings for your work) as an appropriate contextual greeting.");
        protocolsApplied.push('Hausa work-context greeting');
      } else if (context.situation === 'meal') {
        suggestions.push("Consider using 'Sannu da abinci' (greetings for your food) as an appropriate contextual greeting.");
        protocolsApplied.push('Hausa meal-context greeting');
      }
    } else if (language === 'ig') {
      // Igbo: Apply formal/informal register
      if (context.situation === 'formal') {
        const prompt = `Adjust the following Igbo text to use the formal register 'Ndewo' instead of informal 'Kedu' where appropriate:\n\nText: ${text}\n\nReturn the adjusted text and explain the changes.`;
        const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
        const result = JSON.parse(response);
        adjustedText = result.adjustedText;
        protocolsApplied.push('Igbo formal register (Ndewo)');
        suggestions.push(result.explanation);
      }
    }
    
    return {
      originalText: text,
      adjustedText,
      protocolsApplied,
      confidence: protocolsApplied.length > 0 ? 0.85 : 1.0,
      suggestions,
    };
  }
  
  private async detectCommunicationContext(
    originalText: string,
    translatedText: string
  ): Promise<CommunicationContext> {
    const prompt = `Analyze the following text and determine the communication context:\n\nOriginal: ${originalText}\nTranslated: ${translatedText}\n\nDetermine:\n1. Addressee relationship (elder, peer, younger, unknown)\n2. Situation (work, meal, greeting, formal, informal)\n3. Setting (urban, rural, unknown)\n\nReturn as JSON with fields: addresseeRelationship, situation, setting.`;
    
    const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
    return JSON.parse(response);
  }
  
  private async detectAbruptGreetings(
    text: string,
    language: string,
    context: CommunicationContext
  ): Promise<SensitivityAlert[]> {
    const alerts: SensitivityAlert[] = [];
    
    // Check for brief Western-style greetings in rural Nigerian contexts
    if (context.setting === 'rural' && ['ha', 'yo', 'ig'].includes(language)) {
      const prompt = `Analyze if the following greeting in ${language} is too brief or abrupt for rural Nigerian cultural norms:\n\nText: ${text}\n\nRural Nigerian greetings traditionally involve extended exchanges and family inquiries. Return JSON with: isAbrupt (boolean), reason (string), alternatives (array of strings).`;
      
      const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
      const result = JSON.parse(response);
      
      if (result.isAbrupt) {
        alerts.push({
          id: crypto.randomUUID(),
          topic: 'Abrupt Western-style greeting',
          reason: `In rural Nigerian contexts, traditional greetings last several minutes and involve family inquiries. ${result.reason}`,
          severity: 'HIGH',
          alternatives: result.alternatives,
          position: { start: 0, end: text.length },
        });
      }
    }
    
    return alerts;
  }
  
  private async detectProverbs(
    text: string,
    language: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<DetectedProverb[]> {
    const prompt = `Analyze the following text in ${language} and identify any proverbs, idioms, or culturally-specific phrases. Return a JSON array of detected phrases with their positions in the text.\n\nText: ${text}`;
    
    const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
    const detected = JSON.parse(response);
    
    reasoningSteps.push({
      step: 'Detect Proverbs',
      action: 'DETECT_PROVERB',
      input: { text, language },
      output: detected,
      confidence: 0.85,
    });
    
    return detected;
  }
  
  private async detectTaboos(
    text: string,
    language: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<DetectedTaboo[]> {
    const prompt = `Analyze the following translated text in ${language} and identify any culturally sensitive topics, taboos, or potentially offensive content. Consider religious, social, and political sensitivities. Return a JSON array.\n\nText: ${text}`;
    
    const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
    const detected = JSON.parse(response);
    
    reasoningSteps.push({
      step: 'Detect Taboos',
      action: 'DETECT_TABOO',
      input: { text, language },
      output: detected,
      confidence: 0.80,
    });
    
    return detected;
  }
  
  private async retrieveCulturalContext(
    proverbs: DetectedProverb[],
    sourceLanguage: string,
    targetLanguage: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<CulturalContextCard[]> {
    const cards: CulturalContextCard[] = [];
    
    for (const proverb of proverbs) {
      // Try to retrieve from lexicon first
      let context = await this.lexiconService.getContext(
        proverb.phrase,
        sourceLanguage,
        targetLanguage
      );
      
      // If not found, generate using Bedrock
      if (!context) {
        context = await this.generateCulturalContext(proverb, sourceLanguage, targetLanguage);
        
        // Store in lexicon for future use
        await this.lexiconService.storeContext(context);
        
        reasoningSteps.push({
          step: 'Generate Context',
          action: 'GENERATE_CONTEXT',
          input: proverb,
          output: context,
          confidence: 0.75,
        });
      } else {
        reasoningSteps.push({
          step: 'Retrieve Context',
          action: 'RETRIEVE_CONTEXT',
          input: proverb,
          output: context,
          confidence: 0.95,
        });
      }
      
      cards.push({
        id: crypto.randomUUID(),
        phrase: proverb.phrase,
        literalTranslation: context.literalTranslation,
        culturalMeaning: context.culturalMeaning,
        usageContext: context.usageContext,
        type: proverb.type,
        position: proverb.position,
      });
    }
    
    return cards;
  }
  
  private async generateCulturalContext(
    proverb: DetectedProverb,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<CulturalContext> {
    const prompt = `Provide detailed cultural context for the following phrase:\n\nPhrase: "${proverb.phrase}"\nSource Language: ${sourceLanguage}\nTarget Language: ${targetLanguage}\n\nProvide:\n1. Literal translation\n2. Cultural meaning and significance\n3. Usage context and examples\n4. Any relevant historical or social background\n\nReturn as JSON.`;
    
    const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
    return JSON.parse(response);
  }
  
  private async generateSensitivityAlerts(
    taboos: DetectedTaboo[],
    targetLanguage: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<SensitivityAlert[]> {
    const alerts: SensitivityAlert[] = [];
    
    for (const taboo of taboos) {
      const prompt = `For the following culturally sensitive topic in ${targetLanguage}, provide:\n1. Explanation of why it's sensitive\n2. Severity level (LOW, MEDIUM, HIGH)\n3. Alternative phrasings that are more appropriate\n\nTopic: ${taboo.topic}\nContext: ${taboo.context}\n\nReturn as JSON.`;
      
      const response = await this.bedrockService.invokeModel(prompt, 'anthropic.claude-3-sonnet');
      const alertData = JSON.parse(response);
      
      alerts.push({
        id: crypto.randomUUID(),
        topic: taboo.topic,
        reason: alertData.reason,
        severity: alertData.severity,
        alternatives: alertData.alternatives,
        position: taboo.position,
      });
    }
    
    return alerts;
  }
  
  private calculateConfidence(steps: ReasoningStep[]): number {
    if (steps.length === 0) return 1.0;
    const sum = steps.reduce((acc, step) => acc + step.confidence, 0);
    return sum / steps.length;
  }
}
```

#### 3. Bedrock Service

**Purpose**: Interface with Amazon Bedrock for AI operations.

```typescript
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

class BedrockService {
  private client: BedrockRuntimeClient;
  private cache: Map<string, { response: string; timestamp: number }>;
  
  constructor() {
    this.client = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
    this.cache = new Map();
  }
  
  async invokeModel(prompt: string, modelId: string = 'anthropic.claude-3-sonnet'): Promise<string> {
    // Check cache first
    const cacheKey = `${modelId}:${prompt}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < 3600000) { // 1 hour cache
      return cached.response;
    }
    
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
    const content = responseBody.content[0].text;
    
    // Cache the response
    this.cache.set(cacheKey, {
      response: content,
      timestamp: Date.now(),
    });
    
    return content;
  }
}
```

#### 4. DynamoDB Service

**Purpose**: Abstract DynamoDB operations.

```typescript
import { DynamoDBClient, PutItemCommand, GetItemCommand, QueryCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';

class DynamoDBService {
  private client: DynamoDBClient;
  
  constructor() {
    this.client = new DynamoDBClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
  }
  
  async putItem<T>(tableName: string, item: T): Promise<void> {
    const command = new PutItemCommand({
      TableName: tableName,
      Item: marshall(item, { removeUndefinedValues: true }),
    });
    await this.client.send(command);
  }
  
  async getItem<T>(tableName: string, key: Record<string, any>): Promise<T | null> {
    const command = new GetItemCommand({
      TableName: tableName,
      Key: marshall(key),
    });
    const response = await this.client.send(command);
    return response.Item ? (unmarshall(response.Item) as T) : null;
  }
  
  async query<T>(
    tableName: string,
    keyCondition: string,
    values: Record<string, any>,
    indexName?: string
  ): Promise<T[]> {
    const command = new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: keyCondition,
      ExpressionAttributeValues: marshall(values),
      IndexName: indexName,
    });
    const response = await this.client.send(command);
    return response.Items?.map(item => unmarshall(item) as T) || [];
  }
}
```

## Data Models

### DynamoDB Schema

#### Translations Table

**Table Name**: `lingolocal-translations`

**Primary Key:**
- PK (Partition Key): `USER#${userId}`
- SK (Sort Key): `TRANSLATION#${timestamp}`

**Attributes:**
```typescript
interface TranslationRecord {
  PK: string;                    // USER#${userId}
  SK: string;                    // TRANSLATION#${timestamp}
  id: string;                    // UUID
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  timestamp: number;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  confidence: number;
  isFavorite: boolean;
  TTL: number;                   // Auto-delete after 90 days
}
```

**Global Secondary Index (GSI1):**
- GSI1PK: `LANGUAGE#${sourceLanguage}#${targetLanguage}`
- GSI1SK: `TRANSLATION#${timestamp}`
- Purpose: Query translations by language pair

#### Cultural Lexicon Table

**Table Name**: `lingolocal-cultural-lexicon`

**Primary Key:**
- PK (Partition Key): `PHRASE#${normalizedPhrase}`
- SK (Sort Key): `LANG#${sourceLanguage}#${targetLanguage}`

**Attributes:**
```typescript
interface CulturalLexiconRecord {
  PK: string;                    // PHRASE#${normalizedPhrase}
  SK: string;                    // LANG#${sourceLanguage}#${targetLanguage}
  id: string;                    // UUID
  phrase: string;
  sourceLanguage: string;
  targetLanguage: string;
  literalTranslation: string;
  culturalMeaning: string;
  usageContext: string;
  examples: string[];
  type: 'PROVERB' | 'IDIOM' | 'CUSTOM';
  category: string;              // e.g., 'religion', 'family', 'business'
  confidence: number;
  usageCount: number;            // Track popularity for caching
  lastAccessed: number;
  createdAt: number;
  updatedAt: number;
  // Nigerian cultural metadata
  taboos?: string[];             // e.g., ['eating_with_left_hand', 'walking_at_night_pregnant']
  regionalContext?: string;      // e.g., 'rural_nigeria', 'urban_lagos'
  respectProtocol?: string;      // e.g., 'yoruba_elder_honorific', 'hausa_work_greeting'
}
```

**Global Secondary Index (GSI1):**
- GSI1PK: `CATEGORY#${category}`
- GSI1SK: `USAGE#${usageCount}`
- Purpose: Query most popular phrases by category

#### Users Table

**Table Name**: `lingolocal-users`

**Primary Key:**
- PK (Partition Key): `USER#${userId}`
- SK (Sort Key): `PROFILE`

**Attributes:**
```typescript
interface UserRecord {
  PK: string;                    // USER#${userId}
  SK: string;                    // PROFILE
  id: string;                    // UUID
  email: string;
  name: string;
  organization: string;
  preferredLanguages: string[];
  settings: {
    theme: 'light' | 'dark' | 'auto';
    autoDetectLanguage: boolean;
    offlineMode: boolean;
    dataRetentionDays: number;
  };
  createdAt: number;
  lastLogin: number;
}
```

### Frontend Data Models

#### IndexedDB Schema (Offline Cache)

**Database Name**: `lingolocal-cache`

**Object Stores:**

1. **translations**
   - Key: `id` (UUID)
   - Indexes: `timestamp`, `languagePair`
   - Max entries: 100 (LRU eviction)

2. **culturalLexicon**
   - Key: `id` (UUID)
   - Indexes: `phrase`, `category`
   - Max entries: 500 (LRU eviction)

3. **offlineQueue**
   - Key: `id` (UUID)
   - Stores pending requests when offline
   - Synced when connectivity restored

### API Request/Response Models

#### Translation Request
```typescript
interface TranslationRequest {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  userId?: string;
}
```

#### Translation Response
```typescript
interface TranslationResponse {
  translation: {
    id: string;
    originalText: string;
    translatedText: string;
    sourceLanguage: string;
    targetLanguage: string;
    timestamp: number;
    confidence: number;
  };
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
}
```

#### History Request
```typescript
interface HistoryRequest {
  userId: string;
  limit?: number;
  lastEvaluatedKey?: string;
  searchQuery?: string;
  languageFilter?: {
    source?: string;
    target?: string;
  };
}
```

#### History Response
```typescript
interface HistoryResponse {
  translations: Translation[];
  lastEvaluatedKey?: string;
  count: number;
}
```



## Error Handling

### Error Classification

#### Client-Side Errors

1. **Network Errors**
   - Offline detection via `navigator.onLine`
   - Request queuing for offline scenarios
   - Automatic retry with exponential backoff when online

2. **Speech Recognition Errors**
   - `NO_SPEECH`: User didn't speak, prompt to try again
   - `AUDIO_CAPTURE`: Microphone access denied or unavailable
   - `NETWORK`: Speech API unavailable, fallback to Polly
   - `NOT_ALLOWED`: Permission denied, show instructions

3. **Validation Errors**
   - Empty text input
   - Unsupported language pair
   - Text exceeds maximum length (5000 characters)

#### Server-Side Errors

1. **Lambda Errors**
   - Timeout (30s limit): Return partial results if available
   - Memory limit: Optimize payload size
   - Cold start: Implement provisioned concurrency for critical functions

2. **DynamoDB Errors**
   - `ProvisionedThroughputExceededException`: Exponential backoff retry
   - `ResourceNotFoundException`: Table doesn't exist, log critical error
   - `ValidationException`: Invalid data format, return 400 error

3. **Bedrock Errors**
   - Rate limiting: Queue requests and retry
   - Model unavailable: Fallback to cached responses
   - Invalid prompt: Sanitize and retry
   - Token limit exceeded: Truncate input and retry

### Error Handling Strategy

#### Frontend Error Handling

```typescript
class ErrorHandler {
  static handle(error: Error, context: string): UserFacingError {
    console.error(`Error in ${context}:`, error);
    
    if (error instanceof NetworkError) {
      return {
        title: 'Connection Issue',
        message: 'Unable to connect. Your request will be processed when you\'re back online.',
        action: 'QUEUE',
        severity: 'WARNING',
      };
    }
    
    if (error instanceof ValidationError) {
      return {
        title: 'Invalid Input',
        message: error.message,
        action: 'RETRY',
        severity: 'ERROR',
      };
    }
    
    if (error instanceof RateLimitError) {
      return {
        title: 'Too Many Requests',
        message: 'Please wait a moment before trying again.',
        action: 'WAIT',
        severity: 'WARNING',
      };
    }
    
    // Generic error
    return {
      title: 'Something Went Wrong',
      message: 'We encountered an unexpected error. Please try again.',
      action: 'RETRY',
      severity: 'ERROR',
    };
  }
}

interface UserFacingError {
  title: string;
  message: string;
  action: 'RETRY' | 'QUEUE' | 'WAIT' | 'CONTACT_SUPPORT';
  severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
}
```

#### Backend Error Handling

```typescript
// Lambda error wrapper
export const withErrorHandling = (handler: LambdaHandler): LambdaHandler => {
  return async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
      return await handler(event);
    } catch (error) {
      console.error('Lambda error:', {
        error: error.message,
        stack: error.stack,
        requestId: event.requestContext.requestId,
      });
      
      if (error instanceof ValidationError) {
        return {
          statusCode: 400,
          body: JSON.stringify({
            error: 'Validation failed',
            message: error.message,
          }),
        };
      }
      
      if (error instanceof RateLimitError) {
        return {
          statusCode: 429,
          headers: {
            'Retry-After': '60',
          },
          body: JSON.stringify({
            error: 'Rate limit exceeded',
            message: 'Please try again in a moment',
          }),
        };
      }
      
      // Don't expose internal errors to client
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: 'Internal server error',
          message: 'An unexpected error occurred',
        }),
      };
    }
  };
};
```

### Retry Logic

#### Exponential Backoff Implementation

```typescript
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on validation errors
      if (error instanceof ValidationError) {
        throw error;
      }
      
      // Calculate delay with exponential backoff and jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      
      console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}
```

### Offline Queue Management

```typescript
class OfflineQueue {
  private db: IDBDatabase;
  
  async enqueue(request: QueuedRequest): Promise<void> {
    const transaction = this.db.transaction(['offlineQueue'], 'readwrite');
    const store = transaction.objectStore('offlineQueue');
    
    await store.add({
      id: crypto.randomUUID(),
      request,
      timestamp: Date.now(),
      retryCount: 0,
    });
  }
  
  async processQueue(): Promise<void> {
    const transaction = this.db.transaction(['offlineQueue'], 'readonly');
    const store = transaction.objectStore('offlineQueue');
    const requests = await store.getAll();
    
    for (const queuedItem of requests) {
      try {
        await this.processRequest(queuedItem.request);
        await this.removeFromQueue(queuedItem.id);
      } catch (error) {
        console.error('Failed to process queued request:', error);
        await this.incrementRetryCount(queuedItem.id);
        
        // Remove after 3 failed attempts
        if (queuedItem.retryCount >= 3) {
          await this.removeFromQueue(queuedItem.id);
        }
      }
    }
  }
}
```

## Testing Strategy

### Testing Approach

LingoLocal uses a dual testing strategy combining unit tests for specific scenarios and property-based tests for comprehensive coverage of universal properties.

### Unit Testing

**Purpose**: Validate specific examples, edge cases, and integration points.

**Scope:**
- Component rendering and user interactions
- Service layer methods with mocked dependencies
- API endpoint responses
- Error handling paths
- Edge cases (empty inputs, maximum lengths, special characters)

**Tools:**
- Vitest as test runner
- React Testing Library for component tests
- AWS SDK mocks for service tests

**Example Unit Tests:**

```typescript
// Component test
describe('TranslationCard', () => {
  it('displays translation with cultural cards', () => {
    const translation = createMockTranslation();
    const culturalCards = [createMockCulturalCard()];
    
    render(
      <TranslationCard
        translation={translation}
        culturalCards={culturalCards}
        sensitivityAlerts={[]}
        onCardExpand={vi.fn()}
        onAlertAcknowledge={vi.fn()}
      />
    );
    
    expect(screen.getByText(translation.translatedText)).toBeInTheDocument();
    expect(screen.getByText(culturalCards[0].phrase)).toBeInTheDocument();
  });
  
  it('handles empty cultural cards gracefully', () => {
    const translation = createMockTranslation();
    
    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={[]}
        onCardExpand={vi.fn()}
        onAlertAcknowledge={vi.fn()}
      />
    );
    
    expect(screen.queryByRole('button', { name: /cultural context/i })).not.toBeInTheDocument();
  });
});

// Service test
describe('CulturalAnalysisService', () => {
  it('detects proverbs in text', async () => {
    const bedrockMock = mockBedrockService();
    bedrockMock.invokeModel.mockResolvedValue(JSON.stringify([
      { phrase: 'break a leg', type: 'IDIOM', position: { start: 0, end: 11 } }
    ]));
    
    const service = new CulturalAnalysisService(bedrockMock, mockLexiconService());
    const result = await service.analyze('break a leg', 'bonne chance', 'en', 'fr');
    
    expect(result.culturalCards).toHaveLength(1);
    expect(result.culturalCards[0].phrase).toBe('break a leg');
  });
});
```

### Property-Based Testing

**Purpose**: Verify universal properties that should hold for all inputs.

**Configuration:**
- Minimum 100 iterations per property test
- Each test references its design document property
- Tag format: `Feature: core-translation-app, Property {number}: {property_text}`

**Library**: fast-check (JavaScript/TypeScript property-based testing library)

**Property Test Structure:**

```typescript
import fc from 'fast-check';

describe('Property-Based Tests', () => {
  it('Property 1: Translation preserves text length order of magnitude', () => {
    // Feature: core-translation-app, Property 1
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 1000 }),
        fc.constantFrom('en', 'es', 'fr', 'de'),
        fc.constantFrom('en', 'es', 'fr', 'de'),
        async (text, sourceLang, targetLang) => {
          if (sourceLang === targetLang) return true;
          
          const result = await translationService.translate(text, sourceLang, targetLang);
          
          // Translation should be within 3x length of original
          return result.translatedText.length <= text.length * 3;
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Integration Testing

**Scope:**
- End-to-end API flows
- DynamoDB read/write operations
- Bedrock integration
- Offline queue synchronization

**Approach:**
- Use AWS LocalStack for local DynamoDB testing
- Mock Bedrock responses for consistent testing
- Test service worker caching behavior

### Accessibility Testing

**Requirements:**
- All components pass axe-core accessibility checks
- Keyboard navigation works for all interactive elements
- Screen reader compatibility verified
- ARIA labels present on all controls

```typescript
import { axe, toHaveNoViolations } from 'jest-axe';
expect.extend(toHaveNoViolations);

it('has no accessibility violations', async () => {
  const { container } = render(<TranslationCard {...props} />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### Performance Testing

**Metrics:**
- Translation response time < 3 seconds
- Component render time < 100ms
- Service worker cache hit rate > 80%
- Lambda cold start < 2 seconds

### Test Coverage Goals

- Statements: 80%
- Branches: 75%
- Functions: 80%
- Lines: 80%
- Critical paths (translation, cultural analysis): 100%



## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Translation Core Properties

**Property 1: Translation Request Processing**
*For any* valid translation request with non-empty text and supported language pair, the Translation_Engine should return a translated text result.
**Validates: Requirements 2.1**

**Property 2: Cultural Element Detection**
*For any* text containing proverbs or idioms, the Cultural_Analyzer should identify and flag these elements for context retrieval.
**Validates: Requirements 2.2**

**Property 3: Taboo Detection**
*For any* translated text, the Cultural_Analyzer should identify culturally sensitive topics relevant to the target language culture.
**Validates: Requirements 2.3**

**Property 4: Context Retrieval Trigger**
*For any* detected proverb or culturally-significant phrase, the System should attempt to retrieve or generate cultural context.
**Validates: Requirements 2.4**

**Property 5: Alert Generation**
*For any* detected social taboo, the System should generate a Sensitivity_Alert with appropriate severity level.
**Validates: Requirements 2.5**

### Cultural Context Card Properties

**Property 6: Cultural Card Display**
*For any* detected cultural element (proverb, idiom, or custom), the System should display a Cultural_Context_Card.
**Validates: Requirements 3.1**

**Property 7: Cultural Card Completeness**
*For any* Cultural_Context_Card displayed, it should contain the original phrase, literal translation, cultural meaning, and usage context fields.
**Validates: Requirements 3.2**

**Property 8: Card Interaction**
*For any* highlighted cultural phrase, tapping it should expand the associated Cultural_Context_Card.
**Validates: Requirements 3.3**

**Property 9: Multiple Cards Handling**
*For any* translation with multiple cultural elements, all corresponding Cultural_Context_Cards should be displayed in a scrollable list.
**Validates: Requirements 3.4**

**Property 10: Card Dismissal Independence**
*For any* Cultural_Context_Card, dismissing it should not modify the translation text.
**Validates: Requirements 3.5**

**Property 11: Visual Type Indicators**
*For any* Cultural_Context_Card, it should include visual indicators that distinguish its type (proverb vs. social taboo).
**Validates: Requirements 3.6**

### Sensitivity Alert Properties

**Property 12: Alert Display**
*For any* detected social taboo in a translation, the System should display a Sensitivity_Alert.
**Validates: Requirements 4.1**

**Property 13: Alert Completeness**
*For any* Sensitivity_Alert displayed, it should contain the sensitive topic, reason for sensitivity, and suggested alternatives.
**Validates: Requirements 4.2**

**Property 14: Alert Text Highlighting**
*For any* Sensitivity_Alert with position information, the relevant portion of the translated text should be highlighted.
**Validates: Requirements 4.3**

**Property 15: Alert Acknowledgment Logging**
*For any* Sensitivity_Alert acknowledgment by a user, the System should persist a log entry.
**Validates: Requirements 4.5**

**Property 16: Alert Prioritization**
*For any* set of multiple Sensitivity_Alerts with different severity levels, they should be ordered by severity (HIGH, MEDIUM, LOW).
**Validates: Requirements 4.6**

### Cultural Lexicon Properties

**Property 17: Lexicon Storage**
*For any* phrase-context pair, storing it in the Cultural_Lexicon should persist it to DynamoDB.
**Validates: Requirements 5.1**

**Property 18: Lexicon Entry Completeness**
*For any* cultural entry stored in the lexicon, it should include phrase, source language, target language, cultural explanation, and usage examples.
**Validates: Requirements 5.2**

**Property 19: Lexicon Query Capability**
*For any* phrase, language, or cultural category, the Cultural_Lexicon should support lookup by that attribute.
**Validates: Requirements 5.4**

**Property 20: Lexicon Fallback Generation**
*For any* phrase not found in the Cultural_Lexicon, the Cultural_Analyzer should invoke Amazon Bedrock to generate context.
**Validates: Requirements 5.5**

**Property 21: Lexicon Caching**
*For any* Cultural_Lexicon entry accessed multiple times, it should be cached in the Offline_Cache.
**Validates: Requirements 5.6**

### Offline Support Properties

**Property 22: Offline Cache Serving**
*For any* cached translation, when internet connectivity is unavailable, the System should serve it from the Offline_Cache.
**Validates: Requirements 6.3**

**Property 23: Offline Request Queuing**
*For any* Translation_Request made while offline, the System should add it to the offline queue.
**Validates: Requirements 6.4**

**Property 24: Cache Size Management**
*For any* state of the Offline_Cache, it should contain at most the 100 most recent translations, evicting older entries using LRU.
**Validates: Requirements 6.5**

**Property 25: Queue Synchronization**
*For any* queued offline request, when connectivity is restored, the System should process it and sync with the backend.
**Validates: Requirements 6.6**

**Property 26: Connectivity Status Display**
*For any* connectivity state (online or offline), the System should display the current status to the user.
**Validates: Requirements 6.7**

**Property 27: Offline Feature Disabling**
*For any* feature requiring real-time AI processing, when operating offline, the System should disable it and notify the user.
**Validates: Requirements 6.8**

### Responsive Design Properties

**Property 28: Screen Size Rendering**
*For any* screen width between 320px and 2560px, the System should render correctly without horizontal scrolling or layout breaks.
**Validates: Requirements 7.1**

**Property 29: Touch Target Sizing**
*For any* interactive element on mobile devices, it should have a minimum touch target size of 44px.
**Validates: Requirements 7.2**

**Property 30: Orientation Preservation**
*For any* user input in progress, changing device orientation should preserve the input without loss.
**Validates: Requirements 7.3**

**Property 31: Theme Support**
*For any* device theme preference (light or dark), the System should apply the corresponding color scheme.
**Validates: Requirements 7.7**

### Translation History Properties

**Property 32: Translation Persistence**
*For any* completed translation, the System should persist it to DynamoDB with all associated data.
**Validates: Requirements 8.1**

**Property 33: Translation Record Completeness**
*For any* translation stored in DynamoDB, it should include original text, translated text, source language, target language, timestamp, and cultural context.
**Validates: Requirements 8.2**

**Property 34: History Search**
*For any* search query or language filter, the System should return only translations matching the criteria.
**Validates: Requirements 8.4**

**Property 35: Offline History Access**
*For any* cached translation in the Offline_Cache, when offline, the System should display it in the history view.
**Validates: Requirements 8.5**

**Property 36: Translation Favoriting**
*For any* translation marked as favorite, it should be retrievable via the favorites filter.
**Validates: Requirements 8.6**

**Property 37: Translation Deletion Consistency**
*For any* translation deleted by a user, it should be removed from both DynamoDB and the Offline_Cache.
**Validates: Requirements 8.7**

### Agentic Reasoning Properties

**Property 38: Reasoning Pipeline Execution**
*For any* Translation_Request, the Cultural_Analyzer should execute all reasoning steps: translation, cultural element detection, context retrieval, and sensitivity analysis.
**Validates: Requirements 9.2**

**Property 39: Ambiguity Handling**
*For any* ambiguous cultural element identified, the System should generate clarifying questions using Amazon Bedrock.
**Validates: Requirements 9.3**

**Property 40: Session Context Maintenance**
*For any* translation request within a session, the Cultural_Analyzer should have access to context from previous requests in that session.
**Validates: Requirements 9.4**

**Property 41: Confidence Score Provision**
*For any* Cultural_Context_Card where context is uncertain, it should include a confidence score.
**Validates: Requirements 9.5**

**Property 42: Reasoning Step Logging**
*For any* cultural analysis performed, the System should log all reasoning steps for debugging purposes.
**Validates: Requirements 9.6**

### Performance and Caching Properties

**Property 43: Bedrock Request Caching**
*For any* duplicate request to Amazon Bedrock with identical prompts, the System should return the cached response instead of making a new API call.
**Validates: Requirements 10.3**

**Property 44: DynamoDB Retry Logic**
*For any* DynamoDB operation that fails due to capacity exceeded, the System should retry with exponential backoff.
**Validates: Requirements 10.5**

### Error Handling Properties

**Property 45: Translation Failure Messaging**
*For any* translation that fails, the System should display a user-friendly error message.
**Validates: Requirements 11.1**

**Property 46: Network Loss Handling**
*For any* request in progress when network connectivity is lost, the System should notify the user and offer to retry when online.
**Validates: Requirements 11.2**

**Property 47: Rate Limit Queuing**
*For any* request that encounters Amazon Bedrock rate limits, the System should queue it and notify the user of the delay.
**Validates: Requirements 11.3**

**Property 48: Speech Recognition Fallback**
*For any* speech recognition failure, the System should provide alternative text input methods.
**Validates: Requirements 11.4**

**Property 49: Critical Error Logging**
*For any* critical error, the System should log details to CloudWatch and display a generic error message to the user.
**Validates: Requirements 11.5**

**Property 50: Recoverable Error Retry**
*For any* recoverable error, the System should automatically retry the operation up to 3 times with exponential backoff.
**Validates: Requirements 11.7**

### Security and Privacy Properties

**Property 51: PII Exclusion**
*For any* translation stored without explicit user consent, it should not contain personally identifiable information.
**Validates: Requirements 12.3**

**Property 52: Logout Data Clearing**
*For any* user logout action, the System should clear all cached sensitive data from the browser.
**Validates: Requirements 12.6**

**Property 53: Automatic Data Retention**
*For any* translation older than 90 days, the System should automatically delete it from DynamoDB.
**Validates: Requirements 12.7**

### Speech Input Properties

**Property 54: Speech Conversion Display**
*For any* successful speech-to-text conversion, the System should display the recognized text for user confirmation.
**Validates: Requirements 1.4**

**Property 55: Speech Error Handling**
*For any* speech recognition failure, the System should display an error message and enable manual text input.
**Validates: Requirements 1.5**

### Nigerian Regional Support Properties

**Property 56: Nigerian Language Support**
*For any* translation request with Hausa, Yoruba, or Igbo as source or target language, the Translation_Engine should return a translated result within 3 seconds.
**Validates: Requirements 13.1, 13.2, 13.3, 13.4**

**Property 57: Yoruba Honorific Protocol**
*For any* Yoruba translation where the addressee is identified as an elder, the Cultural_Reasoning_Engine should apply the honorific plural 'Ẹ' instead of singular 'O'.
**Validates: Requirements 14.1, 14.2**

**Property 58: Hausa Contextual Greetings**
*For any* Hausa translation in work or meal contexts, the Cultural_Reasoning_Engine should suggest appropriate contextual greetings ('Sannu da aiki' or 'Sannu da abinci').
**Validates: Requirements 14.3, 14.4, 14.5**

**Property 59: Igbo Register Distinction**
*For any* Igbo translation in formal contexts, the Cultural_Reasoning_Engine should apply the formal register 'Ndewo' instead of informal 'Kedu'.
**Validates: Requirements 14.6, 14.7**

**Property 60: Respect Protocol Confidence**
*For any* respect protocol application, the Cultural_Reasoning_Engine should provide a confidence score indicating certainty of context detection.
**Validates: Requirements 14.8**

**Property 61: Ambiguous Context Clarification**
*For any* respect protocol application where context is ambiguous, the System should prompt the user to clarify the relationship or situation.
**Validates: Requirements 14.9**

**Property 62: Nigerian Taboo Metadata**
*For any* Cultural_Context_Card stored for Nigerian languages, it should include taboo metadata fields when applicable.
**Validates: Requirements 15.1**

**Property 63: Food Taboo Flagging**
*For any* translation involving eating or food context in Yoruba or Hausa cultures, the System should flag the taboo of eating with the left hand.
**Validates: Requirements 15.3**

**Property 64: Pregnancy Sensitivity Flagging**
*For any* translation involving pregnancy or vulnerable populations in rural Nigerian contexts, the System should flag cultural sensitivities about walking at night or noonday.
**Validates: Requirements 15.4**

**Property 65: Nigerian Proverb Storage**
*For any* Cultural_Lexicon initialization, it should include Nigerian proverbs such as 'Hannu da yawa ba ya karyewa' (Hausa) and 'Owe l'esin oro' (Yoruba).
**Validates: Requirements 15.5, 15.6**

**Property 66: Proverb Cultural Card Display**
*For any* Nigerian proverb detected in translation, the System should display a Cultural_Context_Card with literal meaning and cultural significance.
**Validates: Requirements 15.7**

**Property 67: Taboo Visual Prominence**
*For any* Nigerian Cultural_Context_Card containing taboo warnings, it should display with higher visual prominence than general cultural information.
**Validates: Requirements 15.8**

**Property 68: Abrupt Greeting Detection**
*For any* translation containing abrupt or brief greetings in Nigerian language contexts, the System should generate a Sensitivity_Alert flagged as 'Potential Disrespect'.
**Validates: Requirements 16.1**

**Property 69: Extended Greeting Explanation**
*For any* Sensitivity_Alert for abrupt greetings in rural Nigerian contexts, it should explain that traditional greetings involve extended exchanges and family inquiries.
**Validates: Requirements 16.2**

**Property 70: Greeting Pattern Alternatives**
*For any* Sensitivity_Alert for Nigerian greeting protocols, it should suggest alternative greeting patterns that include family welfare inquiries.
**Validates: Requirements 16.3**

**Property 71: Yoruba Elder Honorific Alert**
*For any* translation that omits honorifics in Yoruba context where an elder is addressed, the System should generate a Sensitivity_Alert with HIGH severity.
**Validates: Requirements 16.4**

**Property 72: Extended Greeting Examples**
*For any* Nigerian language (Hausa, Yoruba, Igbo), the System should provide examples of appropriate extended greeting patterns.
**Validates: Requirements 16.5**

**Property 73: Nigerian Alert Acknowledgment Logging**
*For any* Nigerian cultural Sensitivity_Alert acknowledgment, the System should log it with language and cultural context metadata.
**Validates: Requirements 16.6**

