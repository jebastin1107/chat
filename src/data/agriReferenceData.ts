export interface SpecimenSample {
  id: string;
  name: string;
  crop: string;
  category: string;
  imagePath: string;
  fileName: string;
  observations: string;
  suggestedPrompt: string;
}

export interface FertilizerReferenceItem {
  id: string;
  crop: string;
  category: 'Vegetables' | 'Cereals' | 'Orchard & Citrus';
  stage: string;
  npkRatio: string;
  keyNutrient: string;
  ratePerHectare: string;
  deficiencySign: string;
  promptTemplate: string;
}

export const SPECIMEN_SAMPLES: SpecimenSample[] = [
  {
    id: 'tomato-blight',
    name: 'Tomato Early Blight',
    crop: 'Solanum lycopersicum',
    category: 'Fungal Lesion Check',
    imagePath: '/src/assets/images/specimen_tomato_blight_1796268293912.jpg',
    fileName: 'tomato_early_blight_specimen.jpg',
    observations: 'Concentric dark target rings with chlorotic halo on lower foliage.',
    suggestedPrompt:
      'Analyze this tomato leaf for fungal infection and suggest a treatment and potassium-balanced recovery fertilizer.',
  },
  {
    id: 'wheat-rust',
    name: 'Wheat Leaf Rust',
    crop: 'Triticum aestivum',
    category: 'Spore Pustule Check',
    imagePath: '/src/assets/images/specimen_wheat_rust_1796268292298.jpg',
    fileName: 'wheat_leaf_rust_specimen.jpg',
    observations: 'Scattered orange-brown uredinial pustules across upper leaf blades.',
    suggestedPrompt:
      'Identify the infection on this wheat leaf and advise whether nitrogen top-dressing should be paused during fungicide treatment.',
  },
  {
    id: 'citrus-chlorosis',
    name: 'Citrus Interveinal Chlorosis',
    crop: 'Citrus sinensis',
    category: 'Nutrient vs Pathogen',
    imagePath: '/src/assets/images/specimen_leaf_chlorosis_1796268291644.jpg',
    fileName: 'citrus_chlorosis_specimen.jpg',
    observations: 'Yellowing between dark green leaf veins without necrotic pustules.',
    suggestedPrompt:
      'Determine whether this citrus leaf shows an infection or magnesium/iron deficiency, and recommend the right fertilizer.',
  },
];

export const QUICK_FERTILIZER_PROMPTS: Array<{
  id: string;
  label: string;
  topic: string;
  prompt: string;
}> = [
  {
    id: 'tomato-npk',
    label: 'Fruiting tomato NPK schedule',
    topic: 'NPK Dosage',
    prompt:
      'What NPK fertilizer ratio and calcium schedule should I use for tomatoes entering flowering and fruit set?',
  },
  {
    id: 'wheat-topdress',
    label: 'Wheat nitrogen top-dressing',
    topic: 'Cereal Nutrition',
    prompt:
      'How much urea or ammonium nitrate should I top-dress on winter wheat at tillering stage, and what soil moisture is needed?',
  },
  {
    id: 'organic-compost',
    label: 'Organic NPK for leafy greens',
    topic: 'Organic Feed',
    prompt:
      'Recommend an organic nitrogen-rich fertilizer program for spinach and lettuce without causing nitrate burn.',
  },
  {
    id: 'recovery-feed',
    label: 'Post-infection recovery feed',
    topic: 'Recovery Plan',
    prompt:
      'After treating fungal leaf blight, what potassium and micronutrient fertilizer helps plants rebuild foliage safely?',
  },
];

export const NPK_REFERENCE_ROWS: FertilizerReferenceItem[] = [
  {
    id: 'tomato-vegetative',
    crop: 'Tomato',
    category: 'Vegetables',
    stage: 'Vegetative Growth',
    npkRatio: '12-12-17',
    keyNutrient: 'Nitrogen + Calcium',
    ratePerHectare: '150 kg/ha split',
    deficiencySign: 'Pale lower leaves; stunted stems',
    promptTemplate:
      'Give me a detailed vegetative stage fertilizer plan for tomatoes using a 12-12-17 or equivalent NPK blend.',
  },
  {
    id: 'tomato-fruiting',
    crop: 'Tomato',
    category: 'Vegetables',
    stage: 'Flowering & Fruit Set',
    npkRatio: '05-10-15',
    keyNutrient: 'Potassium + Boron',
    ratePerHectare: '180 kg/ha fertigation',
    deficiencySign: 'Blossom-end rot; uneven fruit ripening',
    promptTemplate:
      'How do I prevent blossom-end rot and apply 5-10-15 fertilizer during tomato fruit set?',
  },
  {
    id: 'pepper-flowering',
    crop: 'Bell Pepper / Chili',
    category: 'Vegetables',
    stage: 'Bud & Pod Fill',
    npkRatio: '08-16-16',
    keyNutrient: 'Phosphorus + Magnesium',
    ratePerHectare: '140 kg/ha banded',
    deficiencySign: 'Purpling leaf undersides; flower drop',
    promptTemplate:
      'What fertilizer schedule works best for bell peppers during bud and pod fill to avoid flower drop?',
  },
  {
    id: 'wheat-tillering',
    crop: 'Wheat',
    category: 'Cereals',
    stage: 'Basal & Tillering',
    npkRatio: '20-10-00',
    keyNutrient: 'Nitrogen + Sulfur',
    ratePerHectare: '120 kg N/ha total',
    deficiencySign: 'Uniform yellowing from older leaf tips',
    promptTemplate:
      'Explain split nitrogen and sulfur fertilizer application for wheat at basal and tillering stages.',
  },
  {
    id: 'maize-v6',
    crop: 'Maize / Corn',
    category: 'Cereals',
    stage: 'V6 Side-Dress',
    npkRatio: '28-00-00',
    keyNutrient: 'Nitrogen + Zinc',
    ratePerHectare: '160 kg N/ha + Zn',
    deficiencySign: 'V-shaped yellow striping; broad white band',
    promptTemplate:
      'What is the recommended V6 side-dress nitrogen and zinc fertilizer rate for maize?',
  },
  {
    id: 'rice-panicle',
    crop: 'Paddy Rice',
    category: 'Cereals',
    stage: 'Panicle Initiation',
    npkRatio: '16-08-16',
    keyNutrient: 'Potassium + Silicon',
    ratePerHectare: '110 kg/ha top-dress',
    deficiencySign: 'Weak culms; brown leaf margin necrosis',
    promptTemplate:
      'How should potassium and nitrogen fertilizer be balanced at panicle initiation in rice to reduce disease susceptibility?',
  },
  {
    id: 'citrus-flush',
    crop: 'Citrus (Orange / Lemon)',
    category: 'Orchard & Citrus',
    stage: 'Spring Flush',
    npkRatio: '12-06-12',
    keyNutrient: 'Magnesium + Iron + Zinc',
    ratePerHectare: '450 g/tree + foliar',
    deficiencySign: 'Interveinal chlorosis with green veins',
    promptTemplate:
      'How do I correct interveinal chlorosis in citrus using soil NPK and chelated micronutrient foliar sprays?',
  },
  {
    id: 'apple-postharvest',
    crop: 'Apple / Pome Fruit',
    category: 'Orchard & Citrus',
    stage: 'Fruit Sizing & Post-Harvest',
    npkRatio: '10-05-20',
    keyNutrient: 'Potassium + Boron',
    ratePerHectare: '130 kg/ha',
    deficiencySign: 'Bitter pit; corky fruit spots',
    promptTemplate:
      'What calcium and potassium fertilizer program prevents bitter pit and strengthens orchard trees against fungal canker?',
  },
];
