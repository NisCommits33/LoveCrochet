import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldLabel, fieldProblem, summaryMessage } from '../src/lib/required-fields.mjs';

test('labels drop optional markers and extra space', () => {
  assert.equal(fieldLabel('  Email (optional) '), 'Email');
  assert.equal(fieldLabel('', 'phone'), 'phone');
});

test('problems distinguish missing from invalid values', () => {
  assert.equal(fieldProblem('Phone', { valueMissing: true }), 'Phone is required');
  assert.equal(fieldProblem('Email', { message: 'Enter an email' }), 'Email: Enter an email');
});

test('summary lists up to three fields then counts the rest', () => {
  assert.equal(summaryMessage(['Name']), 'Please complete: Name');
  assert.equal(summaryMessage(['A', 'B', 'C']), 'Please complete: A, B, C');
  assert.equal(summaryMessage(['A', 'B', 'C', 'D', 'E']), 'Please complete: A, B, C and 2 more');
});
