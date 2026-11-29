import test from 'node:test';
import assert from 'node:assert/strict';
import { mapChatApiError } from './chatUtils';

test('mapChatApiError returns safe user-friendly messages across HTTP error codes', () => {
  assert.match(mapChatApiError(401), /expired|unauthorized/i);
  assert.match(mapChatApiError(429), /too many messages/i);
  assert.equal(
    mapChatApiError(400, 'Message cannot be empty.'),
    'Message cannot be empty.'
  );
  assert.equal(
    mapChatApiError(503, 'AI assistant is not configured on the server.'),
    'AI assistant is not configured on the server.'
  );
  assert.equal(
    mapChatApiError(500, 'Raw internal trace'),
    'Unable to generate a response right now. Please try again shortly.'
  );
});
