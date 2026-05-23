#!/usr/bin/env node
/**
 * Seed Nigerian Cultural Lexicon Data
 * 
 * This script seeds the Cultural Lexicon DynamoDB table with Nigerian cultural data including:
 * - Hausa proverbs and idioms
 * - Yoruba proverbs and idioms
 * - Igbo proverbs and idioms
 * - Nigerian taboos (eating with left hand, pregnancy walking restrictions)
 * - Contextual greetings for each language
 * - Metadata: taboos, regionalContext, respectProtocol
 * 
 * Usage: ts-node seed-nigerian-lexicon.ts
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.CULTURAL_LEXICON_TABLE || 'lingolocal-cultural-lexicon';

interface CulturalLexiconEntry {
  PK: string;
  SK: string;
  id: string;
  phrase: string;
  sourceLanguage: string;
  targetLanguage: string;
  literalTranslation: string;
  culturalMeaning: string;
  usageContext: string;
  examples: string[];
  type: 'PROVERB' | 'IDIOM' | 'CUSTOM' | 'TABOO' | 'GREETING';
  category: string;
  confidence: number;
  usageCount: number;
  lastAccessed: number;
  createdAt: number;
  updatedAt: number;
  // Nigerian cultural metadata
  taboos?: string[];
  regionalContext?: string;
  respectProtocol?: string;
}

// Helper function to create normalized phrase key
function normalizePhrase(phrase: string): string {
  return phrase.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

// Helper function to generate UUID
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Nigerian Cultural Lexicon Data
const nigerianLexiconData: Omit<CulturalLexiconEntry, 'PK' | 'SK' | 'id' | 'usageCount' | 'lastAccessed' | 'createdAt' | 'updatedAt'>[] = [
  // ===== HAUSA PROVERBS =====
  {
    phrase: 'Hannu da yawa ba ya karyewa',
    sourceLanguage: 'ha',
    targetLanguage: 'en',
    literalTranslation: 'Many hands cannot be broken',
    culturalMeaning: 'Unity is strength. When people work together, they are stronger and cannot be easily defeated.',
    usageContext: 'Used to encourage cooperation and teamwork, especially in community projects or family matters. Common in rural and urban settings.',
    examples: [
      'When organizing a community event: "Hannu da yawa ba ya karyewa - let us all contribute"',
      'In family discussions about shared responsibilities',
      'During conflict resolution to promote unity'
    ],
    type: 'PROVERB',
    category: 'cooperation',
    confidence: 0.95,
    regionalContext: 'northern_nigeria',
    respectProtocol: 'hausa_community_values'
  },
  {
    phrase: 'Kowa ya bar gidansa ya san inda zai je',
    sourceLanguage: 'ha',
    targetLanguage: 'en',
    literalTranslation: 'Everyone who leaves their home knows where they are going',
    culturalMeaning: 'People act with purpose and intention. Used to suggest that actions have consequences and people should be mindful of their choices.',
    usageContext: 'Used when discussing decisions, migrations, or life choices. Often used by elders when advising youth.',
    examples: [
      'When someone makes a major life decision',
      'In discussions about migration or relocation',
      'When counseling someone about their choices'
    ],
    type: 'PROVERB',
    category: 'wisdom',
    confidence: 0.90,
    regionalContext: 'northern_nigeria',
    respectProtocol: 'hausa_elder_wisdom'
  },

  // ===== YORUBA PROVERBS =====
  {
    phrase: 'Owe l\'esin oro',
    sourceLanguage: 'yo',
    targetLanguage: 'en',
    literalTranslation: 'A proverb is the horse of speech',
    culturalMeaning: 'Proverbs carry and convey meaning effectively. They are vehicles for wisdom and important messages in Yoruba culture.',
    usageContext: 'Used to emphasize the importance of proverbs in communication. Often used when introducing a proverb or explaining cultural wisdom.',
    examples: [
      'Before sharing wisdom: "Owe l\'esin oro - let me share this proverb"',
      'In traditional storytelling sessions',
      'When teaching younger generations about culture'
    ],
    type: 'PROVERB',
    category: 'communication',
    confidence: 0.95,
    regionalContext: 'southwestern_nigeria',
    respectProtocol: 'yoruba_oral_tradition'
  },
  {
    phrase: 'Agba kii wa l\'oja, k\'ori omo tuntun o wo',
    sourceLanguage: 'yo',
    targetLanguage: 'en',
    literalTranslation: 'An elder does not sit in the marketplace while a child\'s head is not properly positioned',
    culturalMeaning: 'Elders have responsibility to guide and correct the young. Leadership requires active involvement and care.',
    usageContext: 'Used to emphasize elder responsibility in community and family matters. Common in discussions about mentorship and guidance.',
    examples: [
      'When elders discuss their role in community',
      'In family meetings about child-rearing',
      'During traditional ceremonies involving youth'
    ],
    type: 'PROVERB',
    category: 'responsibility',
    confidence: 0.90,
    regionalContext: 'southwestern_nigeria',
    respectProtocol: 'yoruba_elder_responsibility'
  },

  // ===== IGBO PROVERBS =====
  {
    phrase: 'Onye aghana nwanne ya',
    sourceLanguage: 'ig',
    targetLanguage: 'en',
    literalTranslation: 'Do not leave your brother behind',
    culturalMeaning: 'Family solidarity and mutual support are essential. One should always help and support their relatives.',
    usageContext: 'Used to encourage family unity and mutual assistance. Common in discussions about family obligations and support.',
    examples: [
      'When discussing family responsibilities',
      'In situations requiring family support',
      'During family gatherings and celebrations'
    ],
    type: 'PROVERB',
    category: 'family',
    confidence: 0.95,
    regionalContext: 'southeastern_nigeria',
    respectProtocol: 'igbo_family_values'
  },
  {
    phrase: 'Egbe bere, ugo bere',
    sourceLanguage: 'ig',
    targetLanguage: 'en',
    literalTranslation: 'Let the kite perch, let the eagle perch',
    culturalMeaning: 'Live and let live. Everyone deserves their space and opportunity. Promotes tolerance and coexistence.',
    usageContext: 'Used to promote peace, tolerance, and mutual respect. Common in conflict resolution and community harmony discussions.',
    examples: [
      'During conflict resolution',
      'When mediating disputes',
      'In discussions about community coexistence'
    ],
    type: 'PROVERB',
    category: 'tolerance',
    confidence: 0.95,
    regionalContext: 'southeastern_nigeria',
    respectProtocol: 'igbo_peace_values'
  },

  // ===== NIGERIAN TABOOS =====
  {
    phrase: 'Eating with left hand',
    sourceLanguage: 'en',
    targetLanguage: 'ha',
    literalTranslation: 'Cin abinci da hannun hagu',
    culturalMeaning: 'Using the left hand for eating is considered disrespectful and unclean in Nigerian cultures. The left hand is traditionally associated with personal hygiene tasks.',
    usageContext: 'Critical taboo across all Nigerian cultures. Especially important in communal eating situations and when dining with elders.',
    examples: [
      'Always use right hand when eating communal meals',
      'When receiving or giving food to others',
      'During traditional ceremonies involving food'
    ],
    type: 'TABOO',
    category: 'food_etiquette',
    confidence: 0.98,
    taboos: ['eating_with_left_hand', 'left_hand_food_handling'],
    regionalContext: 'all_nigeria',
    respectProtocol: 'nigerian_eating_etiquette'
  },
  {
    phrase: 'Eating with left hand',
    sourceLanguage: 'en',
    targetLanguage: 'yo',
    literalTranslation: 'Jije pelu owo osi',
    culturalMeaning: 'Using the left hand for eating is considered disrespectful and unclean in Nigerian cultures. The left hand is traditionally associated with personal hygiene tasks.',
    usageContext: 'Critical taboo across all Nigerian cultures. Especially important in communal eating situations and when dining with elders.',
    examples: [
      'Always use right hand when eating communal meals',
      'When receiving or giving food to others',
      'During traditional ceremonies involving food'
    ],
    type: 'TABOO',
    category: 'food_etiquette',
    confidence: 0.98,
    taboos: ['eating_with_left_hand', 'left_hand_food_handling'],
    regionalContext: 'all_nigeria',
    respectProtocol: 'nigerian_eating_etiquette'
  },
  {
    phrase: 'Pregnant woman walking at night',
    sourceLanguage: 'en',
    targetLanguage: 'ha',
    literalTranslation: 'Mace mai ciki tana tafiya da dare',
    culturalMeaning: 'Pregnant women are advised not to walk alone at night or during noonday in rural areas due to spiritual beliefs about vulnerable times and protection of mother and child.',
    usageContext: 'Traditional belief especially strong in rural Nigerian communities. Related to spiritual protection and community care for pregnant women.',
    examples: [
      'Community members escort pregnant women after dark',
      'Pregnant women avoid traveling during noonday heat',
      'Family members ensure pregnant women are not alone at vulnerable times'
    ],
    type: 'TABOO',
    category: 'pregnancy_customs',
    confidence: 0.85,
    taboos: ['pregnancy_night_walking', 'pregnancy_noonday_walking'],
    regionalContext: 'rural_nigeria',
    respectProtocol: 'nigerian_pregnancy_protection'
  },
  {
    phrase: 'Pregnant woman walking at noonday',
    sourceLanguage: 'en',
    targetLanguage: 'yo',
    literalTranslation: 'Obinrin oyun nrin ni osan gangan',
    culturalMeaning: 'Pregnant women should avoid walking during the intense midday sun in rural areas, both for physical health and spiritual protection beliefs.',
    usageContext: 'Traditional belief especially strong in rural Nigerian communities. Combines practical health concerns with spiritual protection.',
    examples: [
      'Pregnant women rest during midday hours',
      'Community provides shade and rest areas',
      'Family members accompany pregnant women if travel is necessary'
    ],
    type: 'TABOO',
    category: 'pregnancy_customs',
    confidence: 0.85,
    taboos: ['pregnancy_noonday_walking', 'pregnancy_heat_exposure'],
    regionalContext: 'rural_nigeria',
    respectProtocol: 'nigerian_pregnancy_protection'
  },

  // ===== HAUSA CONTEXTUAL GREETINGS =====
  {
    phrase: 'Sannu da aiki',
    sourceLanguage: 'ha',
    targetLanguage: 'en',
    literalTranslation: 'Greetings for your work',
    culturalMeaning: 'A contextual greeting used when encountering someone who is working. Shows respect for their labor and acknowledges their effort.',
    usageContext: 'Used when greeting someone engaged in work activities. Appropriate in both formal and informal work settings.',
    examples: [
      'When visiting someone at their workplace',
      'When encountering farmers in the field',
      'When greeting artisans or traders at work'
    ],
    type: 'GREETING',
    category: 'contextual_greeting',
    confidence: 0.95,
    regionalContext: 'northern_nigeria',
    respectProtocol: 'hausa_work_greeting'
  },
  {
    phrase: 'Sannu da abinci',
    sourceLanguage: 'ha',
    targetLanguage: 'en',
    literalTranslation: 'Greetings for your food',
    culturalMeaning: 'A contextual greeting used when encountering someone who is eating. Shows respect and acknowledges the meal.',
    usageContext: 'Used when greeting someone during mealtime. Often followed by an invitation to join the meal.',
    examples: [
      'When entering a room where people are eating',
      'When passing by someone having a meal',
      'Before discussing business during mealtime'
    ],
    type: 'GREETING',
    category: 'contextual_greeting',
    confidence: 0.95,
    regionalContext: 'northern_nigeria',
    respectProtocol: 'hausa_meal_greeting'
  },

  // ===== YORUBA CONTEXTUAL GREETINGS =====
  {
    phrase: 'E kaale',
    sourceLanguage: 'yo',
    targetLanguage: 'en',
    literalTranslation: 'Good evening (honorific)',
    culturalMeaning: 'Evening greeting using the honorific plural "E" to show respect. Used when greeting elders or in formal situations.',
    usageContext: 'Used in evening hours (after 4pm) when greeting elders, superiors, or in formal settings. The "E" prefix shows respect.',
    examples: [
      'Greeting elders in the evening',
      'Formal evening gatherings',
      'When entering a room of elders after 4pm'
    ],
    type: 'GREETING',
    category: 'time_based_greeting',
    confidence: 0.95,
    regionalContext: 'southwestern_nigeria',
    respectProtocol: 'yoruba_elder_honorific'
  },
  {
    phrase: 'E ku ise',
    sourceLanguage: 'yo',
    targetLanguage: 'en',
    literalTranslation: 'Well done for your work (honorific)',
    culturalMeaning: 'Greeting acknowledging someone\'s work effort using honorific form. Shows respect for their labor.',
    usageContext: 'Used when greeting someone engaged in work. The "E" prefix shows respect, especially important when addressing elders or superiors.',
    examples: [
      'Greeting workers or colleagues',
      'Acknowledging someone\'s effort',
      'When visiting someone at their workplace'
    ],
    type: 'GREETING',
    category: 'contextual_greeting',
    confidence: 0.95,
    regionalContext: 'southwestern_nigeria',
    respectProtocol: 'yoruba_work_greeting'
  },

  // ===== IGBO CONTEXTUAL GREETINGS =====
  {
    phrase: 'Ndewo',
    sourceLanguage: 'ig',
    targetLanguage: 'en',
    literalTranslation: 'Greetings (formal)',
    culturalMeaning: 'Formal greeting used in respectful or official contexts. Shows proper respect and formality.',
    usageContext: 'Used in formal situations, when greeting elders, or in official settings. More respectful than the informal "Kedu".',
    examples: [
      'Greeting elders or community leaders',
      'Formal meetings and ceremonies',
      'First-time introductions in formal settings'
    ],
    type: 'GREETING',
    category: 'formal_greeting',
    confidence: 0.95,
    regionalContext: 'southeastern_nigeria',
    respectProtocol: 'igbo_formal_register'
  },
  {
    phrase: 'Kedu',
    sourceLanguage: 'ig',
    targetLanguage: 'en',
    literalTranslation: 'How are you? (informal)',
    culturalMeaning: 'Informal greeting used among peers and in casual settings. Shows friendliness and familiarity.',
    usageContext: 'Used in informal situations, among friends, peers, or younger people. Not appropriate when addressing elders or in formal settings.',
    examples: [
      'Greeting friends and peers',
      'Casual social gatherings',
      'Among age-mates in informal settings'
    ],
    type: 'GREETING',
    category: 'informal_greeting',
    confidence: 0.95,
    regionalContext: 'southeastern_nigeria',
    respectProtocol: 'igbo_informal_register'
  },

  // ===== ADDITIONAL HAUSA IDIOMS =====
  {
    phrase: 'Kowa ya dauki nauyinsa',
    sourceLanguage: 'ha',
    targetLanguage: 'en',
    literalTranslation: 'Everyone should carry their own load',
    culturalMeaning: 'Personal responsibility is important. Each person must take responsibility for their own actions and duties.',
    usageContext: 'Used to emphasize personal accountability and self-reliance. Common in discussions about work ethics and responsibility.',
    examples: [
      'When discussing work distribution',
      'In conversations about personal accountability',
      'When teaching children about responsibility'
    ],
    type: 'IDIOM',
    category: 'responsibility',
    confidence: 0.90,
    regionalContext: 'northern_nigeria',
    respectProtocol: 'hausa_personal_responsibility'
  },

  // ===== ADDITIONAL YORUBA IDIOMS =====
  {
    phrase: 'Ibi ti a ba ti n wo omo, la ti n wo iya re',
    sourceLanguage: 'yo',
    targetLanguage: 'en',
    literalTranslation: 'The way we look at a child is how we look at their mother',
    culturalMeaning: 'A child\'s behavior reflects on their parents. Parents are responsible for their children\'s upbringing and conduct.',
    usageContext: 'Used to emphasize parental responsibility and the importance of proper child-rearing. Common in discussions about family values.',
    examples: [
      'When discussing child behavior',
      'In conversations about parenting',
      'During family counseling sessions'
    ],
    type: 'IDIOM',
    category: 'family',
    confidence: 0.90,
    regionalContext: 'southwestern_nigeria',
    respectProtocol: 'yoruba_family_values'
  },

  // ===== ADDITIONAL IGBO IDIOMS =====
  {
    phrase: 'Onye wetara oji, wetara ndu',
    sourceLanguage: 'ig',
    targetLanguage: 'en',
    literalTranslation: 'He who brings kola nut brings life',
    culturalMeaning: 'Kola nut is a symbol of hospitality, peace, and life in Igbo culture. Offering kola nut is a gesture of welcome and goodwill.',
    usageContext: 'Used in traditional ceremonies and gatherings. Kola nut presentation is an important ritual in Igbo hospitality.',
    examples: [
      'During traditional welcome ceremonies',
      'At the beginning of important meetings',
      'In marriage and reconciliation ceremonies'
    ],
    type: 'IDIOM',
    category: 'hospitality',
    confidence: 0.95,
    regionalContext: 'southeastern_nigeria',
    respectProtocol: 'igbo_kola_nut_tradition'
  }
];

// Convert data to DynamoDB format
function createLexiconEntry(data: typeof nigerianLexiconData[0]): CulturalLexiconEntry {
  const now = Date.now();
  return {
    PK: `PHRASE#${normalizePhrase(data.phrase)}`,
    SK: `LANG#${data.sourceLanguage}#${data.targetLanguage}`,
    id: generateId(),
    ...data,
    usageCount: 0,
    lastAccessed: now,
    createdAt: now,
    updatedAt: now
  };
}

// Batch write items to DynamoDB
async function seedLexicon() {
  console.log('🌱 Starting Nigerian Cultural Lexicon seeding...');
  console.log(`📊 Total entries to seed: ${nigerianLexiconData.length}`);
  
  const entries = nigerianLexiconData.map(createLexiconEntry);
  
  // DynamoDB BatchWrite can handle max 25 items at a time
  const batchSize = 25;
  const batches = [];
  
  for (let i = 0; i < entries.length; i += batchSize) {
    batches.push(entries.slice(i, i + batchSize));
  }
  
  console.log(`📦 Processing ${batches.length} batches...`);
  
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(`\n⏳ Processing batch ${i + 1}/${batches.length} (${batch.length} items)...`);
    
    const putRequests = batch.map(item => ({
      PutRequest: {
        Item: item
      }
    }));
    
    try {
      const command = new BatchWriteCommand({
        RequestItems: {
          [TABLE_NAME]: putRequests
        }
      });
      
      await docClient.send(command);
      console.log(`✅ Batch ${i + 1} completed successfully`);
      
      // Log sample items from this batch
      batch.slice(0, 2).forEach(item => {
        console.log(`   - ${item.phrase} (${item.sourceLanguage} → ${item.targetLanguage})`);
      });
      
    } catch (error) {
      console.error(`❌ Error processing batch ${i + 1}:`, error);
      throw error;
    }
  }
  
  console.log('\n✨ Nigerian Cultural Lexicon seeding completed successfully!');
  console.log('\n📋 Summary:');
  console.log(`   - Hausa proverbs: ${entries.filter(e => e.sourceLanguage === 'ha' && e.type === 'PROVERB').length}`);
  console.log(`   - Yoruba proverbs: ${entries.filter(e => e.sourceLanguage === 'yo' && e.type === 'PROVERB').length}`);
  console.log(`   - Igbo proverbs: ${entries.filter(e => e.sourceLanguage === 'ig' && e.type === 'PROVERB').length}`);
  console.log(`   - Hausa idioms: ${entries.filter(e => e.sourceLanguage === 'ha' && e.type === 'IDIOM').length}`);
  console.log(`   - Yoruba idioms: ${entries.filter(e => e.sourceLanguage === 'yo' && e.type === 'IDIOM').length}`);
  console.log(`   - Igbo idioms: ${entries.filter(e => e.sourceLanguage === 'ig' && e.type === 'IDIOM').length}`);
  console.log(`   - Taboos: ${entries.filter(e => e.type === 'TABOO').length}`);
  console.log(`   - Greetings: ${entries.filter(e => e.type === 'GREETING').length}`);
  console.log(`   - Total entries: ${entries.length}`);
}

// Run the seeding script
if (require.main === module) {
  seedLexicon()
    .then(() => {
      console.log('\n🎉 Seeding process completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Seeding process failed:', error);
      process.exit(1);
    });
}

export { seedLexicon, nigerianLexiconData };
