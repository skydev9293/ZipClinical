import { openAIService } from './openai';

export interface MedicalCode {
  type: 'ICD-10' | 'CPT' | 'E/M';
  code: string;
  description: string;
}

export interface ExtractedCodes {
  icd10Codes: MedicalCode[];
  cptCodes: MedicalCode[];
  emCode: MedicalCode | null;
}

const CODE_EXTRACTION_PROMPT = `You are a medical coding expert. Analyze the provided clinical text and extract all medical codes in JSON format.

Extract the following types of codes with these specific patterns:

1. ICD-10 codes (diagnosis codes):
   - Format: One letter (A–T or V–Z), followed by 2 digits (some digits can have decimal), and up to 4 alphanumeric characters.
   - Valid examples: G43.909, J02.9, E11.65, M54.5, R07.9, Z00.00
   - Exclude codes starting with "U" (reserved for emergencies)
   - Detect codes in any of the following:
     • Near words like "ICD-10", "Dx", "diagnosis", "assessment"
     • Inside brackets [ ] or parentheses ( ) following condition names
     • Anywhere within structured sections like "Assessment", "Diagnoses", or "Medical Codes"

2. CPT codes (procedure codes, excluding E/M codes):
   - Format: Exactly 5 digits, from 10000 to 99999
   - Exclude any code that starts with 99 (those are E/M codes)
   - Look for codes near terms like: CPT, procedure, injection, labs, performed, treatment

3. E/M codes (evaluation & management):
   - Format: 5-digit codes starting with 99
   - Most common: 99202–99205, 99212–99215, 99441–99443
   - Look for terms like: E/M, visit, office visit, consult, telehealth

Return ONLY a valid JSON object with this exact structure:
{
  "icd10Codes": [
    {"type": "ICD-10", "code": "J02.9", "description": "Acute pharyngitis, unspecified"}
  ],
  "cptCodes": [
    {"type": "CPT", "code": "87880", "description": "Rapid Strep Test"}
  ],
  "emCode": {"type": "E/M", "code": "99213", "description": "Established patient, low complexity"} or null
}

Detection Rules:
- Include only codes explicitly found in the text
- Preserve format (e.g., include the decimal in ICD-10)
- Extract descriptions from the surrounding clinical context
- Set emCode to null if none found
- Use empty array [] for missing ICD-10 or CPT groups
- Prioritize structured content like “Assessment”, “Billing”, or “Medical Codes”
- Capture any code that appears in square brackets [ ], parentheses ( ), or at the end of a condition
- Do not extract unrelated 5-digit numbers or false positives
Please detect all medical codes. If there is G43.909 code in the content, output JSON must include it
Return only the JSON. Do not include any explanation or commentary.
Clinical text to analyze:
`;

export async function extractCodesWithAI(content: string, userId?: string): Promise<ExtractedCodes> {
  try {
    const usageContext = {
      userId: userId || 'system',
      promptId: 'code-extraction',
      promptTitle: 'Medical Code Extraction'
    };

    const prompt = `${CODE_EXTRACTION_PROMPT}\n\n${content}`;
    
    const response = await openAIService.generateReport(prompt, usageContext, {
      model: 'gpt-4o-mini',
      temperature: 0.5,
      maxTokens: 1000
    });

    const extractedCodes = parseAIResponse(response);
    return extractedCodes;
    
  } catch (error) {
    console.error('Error extracting codes with AI:', error);
    
    // Fallback to empty result if AI extraction fails
    return {
      icd10Codes: [],
      cptCodes: [],
      emCode: null
    };
  }
}

function parseAIResponse(response: string): ExtractedCodes {
  try {
    // Clean the response - remove any markdown formatting or extra text
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }
    
    const cleanedResponse = jsonMatch[0];
    const parsed = JSON.parse(cleanedResponse);
    
    return {
      icd10Codes: parsed.icd10Codes || [],
      cptCodes: parsed.cptCodes || [],
      emCode: parsed.emCode || null
    };
  } catch (error) {
    console.error('Error parsing AI response:', error);
    throw new Error('Failed to parse AI response as JSON');
  }
}
