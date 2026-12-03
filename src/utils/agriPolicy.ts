export type AgriCategory = 'fertilizer' | 'infection_detection' | 'combined' | 'out_of_scope';

export interface ScopeCheckResult {
  allowed: boolean;
  category: AgriCategory;
  reason?: string;
}

export interface DiagnosticReport {
  topic: 'infection_detection' | 'fertilizer' | 'combined' | 'out_of_scope';
  title: string;
  severity: 'healthy' | 'moderate' | 'critical' | 'advisory' | 'out_of_scope';
  severityLabel: string;
  detectedCondition?: string;
  cropOrPlant?: string;
  npkRecommendation?: string;
  dosageAndTiming?: string;
  treatmentSteps: string[];
  preventionTips: string[];
  summary: string;
}

const FERTILIZER_KEYWORDS = [
  'fertiliz',
  'fertilis',
  'npk',
  'nitrogen',
  'phosphorus',
  'potassium',
  'urea',
  'dap',
  'map',
  'potash',
  'compost',
  'manure',
  'vermicompost',
  'micronutrient',
  'macronutrient',
  'soil',
  'ph',
  'foliar',
  'fertigation',
  'topdress',
  'side-dress',
  'sidedress',
  'basal',
  'nutrient',
  'deficien',
  'chlorosis',
  'magnesium',
  'calcium',
  'boron',
  'zinc',
  'iron',
  'sulfur',
  'sulphur',
  'humic',
  'biofertilizer',
  'mycorrhiz',
  'organic feed',
  'liquid feed',
  'dosage',
  'acre',
  'hectare',
  'ppm',
  'ec ',
];

const INFECTION_KEYWORDS = [
  'infect',
  'disease',
  'blight',
  'rust',
  'mildew',
  'fungus',
  'fungal',
  'bacteri',
  'virus',
  'viral',
  'mosaic',
  'rot',
  'wilt',
  'spot',
  'lesion',
  'canker',
  'scab',
  'anthracnose',
  'mold',
  'mould',
  'necrosis',
  'yellowing',
  'curl',
  'gall',
  'pustule',
  'symptom',
  'diagnos',
  'pathogen',
  'fungicide',
  'bactericide',
  'copper spray',
  'neem',
  'pest',
  'mite',
  'aphid',
  'thrips',
  'whitefly',
];

const AGRI_CONTEXT_KEYWORDS = [
  'leaf',
  'leaves',
  'stem',
  'root',
  'crop',
  'plant',
  'tomato',
  'wheat',
  'rice',
  'maize',
  'corn',
  'potato',
  'citrus',
  'pepper',
  'chili',
  'apple',
  'grape',
  'soybean',
  'cotton',
  'banana',
  'mango',
  'rose',
];

const CLEAR_OFF_TOPIC_PATTERNS = [
  /\b(python|javascript|typescript|java|c\+\+|html|css|sql|react|algorithm|sorting|leetcode|regex)\b/i,
  /\b(bitcoin|crypto|stock market|forex|trading|mortgage|loan|tax return)\b/i,
  /\b(recipe|chocolate cake|pasta|lasagna|cocktail|movie|netflix|football|world cup|basketball|cricket score)\b/i,
  /\b(poem|write a story|essay about|homework|calculus|quantum|horoscope|astrology|politics|election)\b/i,
];

export const OUT_OF_SCOPE_MESSAGE =
  'I am specialized exclusively in agricultural fertilizer guidance and plant infection detection from plant photos or symptom descriptions. Please ask a question about crop fertilizers, nutrient deficiencies, or upload a plant image for infection screening.';

export function classifyScope(
  prompt: string,
  hasImage: boolean,
  hasConversationHistory = false,
): ScopeCheckResult {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();

  const matchesFertilizer = FERTILIZER_KEYWORDS.some((kw) => lower.includes(kw));
  const matchesInfection = INFECTION_KEYWORDS.some((kw) => lower.includes(kw));
  const matchesAgriContext = AGRI_CONTEXT_KEYWORDS.some((kw) => lower.includes(kw));
  const matchesOffTopic = CLEAR_OFF_TOPIC_PATTERNS.some((rx) => rx.test(trimmed));

  if (matchesOffTopic && !matchesFertilizer && !matchesInfection) {
    return {
      allowed: false,
      category: 'out_of_scope',
      reason: OUT_OF_SCOPE_MESSAGE,
    };
  }

  if (hasImage) {
    if (matchesFertilizer) {
      return { allowed: true, category: 'combined' };
    }
    return { allowed: true, category: 'infection_detection' };
  }

  if (matchesFertilizer && matchesInfection) {
    return { allowed: true, category: 'combined' };
  }
  if (matchesFertilizer) {
    return { allowed: true, category: 'fertilizer' };
  }
  if (matchesInfection) {
    return { allowed: true, category: 'infection_detection' };
  }
  if (matchesAgriContext) {
    return { allowed: true, category: 'combined' };
  }

  // Allow short contextual follow-ups when an agricultural conversation is already active
  if (hasConversationHistory && trimmed.length > 0 && trimmed.length <= 120 && !matchesOffTopic) {
    return { allowed: true, category: 'combined' };
  }

  // Allow short greetings that can be guided, or block clearly non-agri questions
  if (/^(hi|hello|hey|good morning|good afternoon|help|what can you do)\b/i.test(trimmed)) {
    return { allowed: true, category: 'combined' };
  }

  return {
    allowed: false,
    category: 'out_of_scope',
    reason: OUT_OF_SCOPE_MESSAGE,
  };
}

export function normalizeDiagnosticReport(raw: unknown): DiagnosticReport {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const validTopics = ['infection_detection', 'fertilizer', 'combined', 'out_of_scope'] as const;
  const topic = validTopics.includes(obj.topic as (typeof validTopics)[number])
    ? (obj.topic as DiagnosticReport['topic'])
    : 'combined';

  const validSeverities = ['healthy', 'moderate', 'critical', 'advisory', 'out_of_scope'] as const;
  const severity = validSeverities.includes(obj.severity as (typeof validSeverities)[number])
    ? (obj.severity as DiagnosticReport['severity'])
    : topic === 'out_of_scope'
      ? 'out_of_scope'
      : 'advisory';

  const defaultLabels: Record<DiagnosticReport['severity'], string> = {
    healthy: 'Healthy / Nominal',
    moderate: 'Moderate / Attention',
    critical: 'Infection Detected',
    advisory: 'Fertilizer Advisory',
    out_of_scope: 'Scope Notice',
  };

  const toStringList = (val: unknown): string[] =>
    Array.isArray(val)
      ? val.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];

  return {
    topic,
    title:
      typeof obj.title === 'string' && obj.title.trim().length > 0
        ? obj.title.trim()
        : 'Agronomy Assessment',
    severity,
    severityLabel:
      typeof obj.severityLabel === 'string' && obj.severityLabel.trim().length > 0
        ? obj.severityLabel.trim()
        : defaultLabels[severity],
    detectedCondition:
      typeof obj.detectedCondition === 'string' && obj.detectedCondition.trim().length > 0
        ? obj.detectedCondition.trim()
        : undefined,
    cropOrPlant:
      typeof obj.cropOrPlant === 'string' && obj.cropOrPlant.trim().length > 0
        ? obj.cropOrPlant.trim()
        : undefined,
    npkRecommendation:
      typeof obj.npkRecommendation === 'string' && obj.npkRecommendation.trim().length > 0
        ? obj.npkRecommendation.trim()
        : undefined,
    dosageAndTiming:
      typeof obj.dosageAndTiming === 'string' && obj.dosageAndTiming.trim().length > 0
        ? obj.dosageAndTiming.trim()
        : undefined,
    treatmentSteps: toStringList(obj.treatmentSteps),
    preventionTips: toStringList(obj.preventionTips),
    summary:
      typeof obj.summary === 'string' && obj.summary.trim().length > 0
        ? obj.summary.trim()
        : OUT_OF_SCOPE_MESSAGE,
  };
}
