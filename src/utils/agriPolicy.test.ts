import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyScope,
  normalizeDiagnosticReport,
  OUT_OF_SCOPE_MESSAGE,
} from './agriPolicy.ts';

test('allows fertilizer questions', () => {
  const res = classifyScope('What NPK fertilizer ratio should I use for fruiting tomatoes?', false);
  assert.equal(res.allowed, true);
  assert.equal(res.category, 'fertilizer');
});

test('allows plant infection and leaf image queries', () => {
  const imgOnly = classifyScope('', true);
  assert.equal(imgOnly.allowed, true);
  assert.equal(imgOnly.category, 'infection_detection');

  const textSymptom = classifyScope('My wheat leaves have orange rust spots and blight lesions', false);
  assert.equal(textSymptom.allowed, true);
  assert.equal(textSymptom.category, 'infection_detection');
});

test('allows combined infection + fertilizer recovery questions', () => {
  const combined = classifyScope(
    'My citrus leaf has yellow chlorosis spots, what infection is this and what fertilizer fixes it?',
    true,
  );
  assert.equal(combined.allowed, true);
  assert.equal(combined.category, 'combined');
});

test('rejects out-of-scope non-agricultural questions', () => {
  const coding = classifyScope('Write a Python bubble sort algorithm', false);
  assert.equal(coding.allowed, false);
  assert.equal(coding.category, 'out_of_scope');
  assert.equal(coding.reason, OUT_OF_SCOPE_MESSAGE);

  const cooking = classifyScope('Give me a chocolate cake recipe', false);
  assert.equal(cooking.allowed, false);
  assert.equal(cooking.category, 'out_of_scope');
});

test('normalizes partial diagnostic payloads cleanly', () => {
  const report = normalizeDiagnosticReport({
    topic: 'infection_detection',
    title: 'Early Blight on Tomato',
    severity: 'critical',
    detectedCondition: 'Alternaria solani (Early Blight)',
    treatmentSteps: ['Remove lower infected leaves', 'Apply copper-based fungicide'],
    summary: 'Concentric target-like lesions indicate early blight.',
  });

  assert.equal(report.topic, 'infection_detection');
  assert.equal(report.severity, 'critical');
  assert.equal(report.severityLabel, 'Infection Detected');
  assert.equal(report.treatmentSteps.length, 2);
});
