# Nigerian Cultural Lexicon - Content Summary

## Overview

This document summarizes the Nigerian cultural data seeded into the Cultural Lexicon DynamoDB table.

## Total Entries: 20

### By Language
- **Hausa**: 5 entries (2 proverbs, 1 idiom, 2 greetings)
- **Yoruba**: 6 entries (2 proverbs, 1 idiom, 3 greetings)
- **Igbo**: 5 entries (2 proverbs, 1 idiom, 2 greetings)
- **Taboos**: 4 entries (cross-cultural)

---

## Hausa Content (5 entries)

### Proverbs (2)
1. **Hannu da yawa ba ya karyewa**
   - Literal: "Many hands cannot be broken"
   - Meaning: Unity is strength
   - Category: cooperation
   - Regional: northern_nigeria

2. **Kowa ya bar gidansa ya san inda zai je**
   - Literal: "Everyone who leaves their home knows where they are going"
   - Meaning: People act with purpose and intention
   - Category: wisdom
   - Regional: northern_nigeria

### Idioms (1)
3. **Kowa ya dauki nauyinsa**
   - Literal: "Everyone should carry their own load"
   - Meaning: Personal responsibility is important
   - Category: responsibility
   - Regional: northern_nigeria

### Greetings (2)
4. **Sannu da aiki**
   - Literal: "Greetings for your work"
   - Context: Work-related greeting
   - Protocol: hausa_work_greeting

5. **Sannu da abinci**
   - Literal: "Greetings for your food"
   - Context: Meal-time greeting
   - Protocol: hausa_meal_greeting

---

## Yoruba Content (6 entries)

### Proverbs (2)
1. **Owe l'esin oro**
   - Literal: "A proverb is the horse of speech"
   - Meaning: Proverbs carry and convey meaning effectively
   - Category: communication
   - Regional: southwestern_nigeria

2. **Agba kii wa l'oja, k'ori omo tuntun o wo**
   - Literal: "An elder does not sit in the marketplace while a child's head is not properly positioned"
   - Meaning: Elders have responsibility to guide and correct the young
   - Category: responsibility
   - Regional: southwestern_nigeria

### Idioms (1)
3. **Ibi ti a ba ti n wo omo, la ti n wo iya re**
   - Literal: "The way we look at a child is how we look at their mother"
   - Meaning: A child's behavior reflects on their parents
   - Category: family
   - Regional: southwestern_nigeria

### Greetings (3)
4. **E kaale**
   - Literal: "Good evening (honorific)"
   - Context: Evening greeting with respect
   - Protocol: yoruba_elder_honorific

5. **E ku ise**
   - Literal: "Well done for your work (honorific)"
   - Context: Work acknowledgment greeting
   - Protocol: yoruba_work_greeting

6. **Eating with left hand** (Yoruba translation)
   - Type: TABOO
   - See Taboos section below

---

## Igbo Content (5 entries)

### Proverbs (2)
1. **Onye aghana nwanne ya**
   - Literal: "Do not leave your brother behind"
   - Meaning: Family solidarity and mutual support are essential
   - Category: family
   - Regional: southeastern_nigeria

2. **Egbe bere, ugo bere**
   - Literal: "Let the kite perch, let the eagle perch"
   - Meaning: Live and let live
   - Category: tolerance
   - Regional: southeastern_nigeria

### Idioms (1)
3. **Onye wetara oji, wetara ndu**
   - Literal: "He who brings kola nut brings life"
   - Meaning: Kola nut is a symbol of hospitality and peace
   - Category: hospitality
   - Regional: southeastern_nigeria

### Greetings (2)
4. **Ndewo**
   - Literal: "Greetings (formal)"
   - Context: Formal situations, elders
   - Protocol: igbo_formal_register

5. **Kedu**
   - Literal: "How are you? (informal)"
   - Context: Casual, among peers
   - Protocol: igbo_informal_register

---

## Nigerian Taboos (4 entries)

### 1. Eating with Left Hand (Hausa)
- **Phrase**: "Eating with left hand"
- **Translation**: "Cin abinci da hannun hagu"
- **Meaning**: Using the left hand for eating is disrespectful and unclean
- **Context**: Critical taboo across all Nigerian cultures
- **Taboo Tags**: eating_with_left_hand, left_hand_food_handling
- **Regional**: all_nigeria
- **Protocol**: nigerian_eating_etiquette

### 2. Eating with Left Hand (Yoruba)
- **Phrase**: "Eating with left hand"
- **Translation**: "Jije pelu owo osi"
- **Meaning**: Using the left hand for eating is disrespectful and unclean
- **Context**: Critical taboo across all Nigerian cultures
- **Taboo Tags**: eating_with_left_hand, left_hand_food_handling
- **Regional**: all_nigeria
- **Protocol**: nigerian_eating_etiquette

### 3. Pregnant Woman Walking at Night (Hausa)
- **Phrase**: "Pregnant woman walking at night"
- **Translation**: "Mace mai ciki tana tafiya da dare"
- **Meaning**: Spiritual beliefs about vulnerable times and protection
- **Context**: Traditional belief in rural communities
- **Taboo Tags**: pregnancy_night_walking, pregnancy_noonday_walking
- **Regional**: rural_nigeria
- **Protocol**: nigerian_pregnancy_protection

### 4. Pregnant Woman Walking at Noonday (Yoruba)
- **Phrase**: "Pregnant woman walking at noonday"
- **Translation**: "Obinrin oyun nrin ni osan gangan"
- **Meaning**: Avoid intense midday sun for health and spiritual protection
- **Context**: Traditional belief in rural communities
- **Taboo Tags**: pregnancy_noonday_walking, pregnancy_heat_exposure
- **Regional**: rural_nigeria
- **Protocol**: nigerian_pregnancy_protection

---

## Metadata Fields

Each entry includes:

### Standard Fields
- `phrase`: Original phrase text
- `sourceLanguage`: ha (Hausa), yo (Yoruba), ig (Igbo), en (English)
- `targetLanguage`: Translation target language
- `literalTranslation`: Word-for-word translation
- `culturalMeaning`: Deep cultural significance
- `usageContext`: When and how to use
- `examples`: Array of usage examples
- `type`: PROVERB, IDIOM, CUSTOM, TABOO, GREETING
- `category`: Thematic category
- `confidence`: Confidence score (0.85-0.98)

### Nigerian-Specific Metadata
- `taboos`: Array of taboo identifiers
  - eating_with_left_hand
  - left_hand_food_handling
  - pregnancy_night_walking
  - pregnancy_noonday_walking
  - pregnancy_heat_exposure

- `regionalContext`: Geographic context
  - northern_nigeria (Hausa)
  - southwestern_nigeria (Yoruba)
  - southeastern_nigeria (Igbo)
  - rural_nigeria (Taboos)
  - all_nigeria (Universal taboos)

- `respectProtocol`: Cultural protocol identifier
  - hausa_work_greeting
  - hausa_meal_greeting
  - hausa_community_values
  - hausa_elder_wisdom
  - hausa_personal_responsibility
  - yoruba_elder_honorific
  - yoruba_oral_tradition
  - yoruba_elder_responsibility
  - yoruba_work_greeting
  - yoruba_family_values
  - igbo_formal_register
  - igbo_informal_register
  - igbo_family_values
  - igbo_peace_values
  - igbo_kola_nut_tradition
  - nigerian_eating_etiquette
  - nigerian_pregnancy_protection

---

## Usage in Application

### Cultural Analysis Lambda
The Cultural Analysis Lambda will:
1. Query these entries when detecting Nigerian phrases
2. Apply respect protocols based on `respectProtocol` metadata
3. Flag taboos using `taboos` array
4. Provide regional context using `regionalContext` field

### Cultural Context Cards
When displaying cards:
- Proverbs show literal translation + cultural meaning
- Taboos display with high visual prominence
- Greetings suggest appropriate contextual usage
- Regional context helps users understand geographic relevance

### Sensitivity Alerts
Taboo entries trigger alerts:
- HIGH severity for eating with left hand
- MEDIUM severity for pregnancy restrictions
- Alternatives and explanations provided

---

## Requirements Fulfilled

✅ **Requirement 13.5**: Cultural Lexicon includes Nigerian proverbs, idioms, and cultural phrases  
✅ **Requirement 15.1**: Taboo metadata fields included  
✅ **Requirement 15.2**: Proverb metadata fields included  
✅ **Requirement 15.3**: Food taboo (eating with left hand) flagged  
✅ **Requirement 15.4**: Pregnancy sensitivity (walking restrictions) flagged  
✅ **Requirement 15.5**: Hausa proverb 'Hannu da yawa ba ya karyewa' included  
✅ **Requirement 15.6**: Yoruba proverb 'Owe l'esin oro' included

---

## Extending the Lexicon

To add more entries:
1. Edit `seed-nigerian-lexicon.ts`
2. Add to `nigerianLexiconData` array
3. Follow existing structure
4. Run: `npm run seed:nigerian-lexicon`

## Verification

After seeding, verify in AWS Console:
1. Navigate to DynamoDB
2. Select `lingolocal-cultural-lexicon` table
3. Explore items
4. Search for specific phrases

Or use AWS CLI:
```bash
aws dynamodb scan --table-name lingolocal-cultural-lexicon --select COUNT
```
