import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findMessageMatches, highlightSegments, navigateMatchIndex, normalizedSearch } from '../messageSearch.ts';

const messages = [
  { id: '1', content: 'Good morning! Meeting at the library.' },
  { id: '2', content: 'The library closes early today.' },
  { id: '3', content: 'Great, see everyone near the park.' },
  { id: '4', content: 'LIBRARY room booked.' },
];

test('search is case insensitive and filters only message content', () => {
  assert.deepEqual(findMessageMatches(messages, '  liBrAry  ').map(x=>x.id), ['1','2','4']);
  assert.deepEqual(findMessageMatches(messages, 'no such word'), []);
  assert.deepEqual(findMessageMatches(messages, ''), []);
  assert.equal(normalizedSearch('  PARTY '), 'party');
  assert.equal(normalizedSearch('x'.repeat(150)).length,100);
});

test('highlight segments preserve the exact original text and include repeat matches', () => {
  const text = 'Hi hi hello Hi';
  const segments = highlightSegments(text, 'HI');
  assert.equal(segments.map(x=>x.text).join(''), text);
  assert.equal(segments.filter(x=>x.match).length, 3);
  assert.deepEqual(segments.filter(x=>x.match).map(x=>x.text), ['Hi','hi','Hi']);
  assert.deepEqual(highlightSegments('ordinary text',''), [{text:'ordinary text',match:false}]);
  assert.deepEqual(highlightSegments('ordinary text','not found'), [{text:'ordinary text',match:false}]);
});

test('navigation wraps around and disabled empty lists do not have a match', () => {
  assert.equal(navigateMatchIndex(0,3,1),1);
  assert.equal(navigateMatchIndex(2,3,1),0);
  assert.equal(navigateMatchIndex(0,3,-1),2);
  assert.equal(navigateMatchIndex(0,0,1),-1);
  assert.equal(navigateMatchIndex(-1,3,-1),1);
});

test('matches can be searched in latest loaded messages without network traffic', () => {
  const subset = messages.slice(-2);
  assert.deepEqual(findMessageMatches(subset, 'library').map(x=>x.id),['4']);
  assert.equal(findMessageMatches(subset,'meeting').length,0);
});
