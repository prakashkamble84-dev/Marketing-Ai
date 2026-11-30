import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LEGAL_FOOTER_LINKS,
  LEGAL_REQUIRED_PLACEHOLDERS,
} from './legalDocuments';

test('LEGAL_REQUIRED_PLACEHOLDERS includes all mandatory business and legal placeholders', () => {
  const tokens = LEGAL_REQUIRED_PLACEHOLDERS.map((item) => item.token);

  assert.deepEqual(tokens, [
    '[PROPRIETOR FULL LEGAL NAME]',
    '[BUSINESS CONTACT EMAIL]',
    '[POSTAL BUSINESS ADDRESS]',
    '[PRIVACY / GRIEVANCE CONTACT]',
    '[EFFECTIVE DATE]',
    '[LAST UPDATED DATE]',
    '[SUBSCRIPTION AND PAYMENT TERMS]',
    '[CANCELLATION AND REFUND POLICY]',
    '[DATA RETENTION PERIODS]',
  ]);

  for (const item of LEGAL_REQUIRED_PLACEHOLDERS) {
    assert.ok(item.description.trim().length > 10);
  }
});

test('LEGAL_FOOTER_LINKS exposes public /privacy and /terms routes', () => {
  assert.deepEqual(LEGAL_FOOTER_LINKS, [
    { label: 'Privacy Policy', to: '/privacy' },
    { label: 'Terms of Service', to: '/terms' },
  ]);
});
