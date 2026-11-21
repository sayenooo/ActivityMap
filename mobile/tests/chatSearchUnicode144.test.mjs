import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findMessageMatches,highlightSegments,normalizedSearch,navigateMatchIndex} from '../messageSearch.ts';

const joined=(segments)=>segments.map(row=>row.text).join('');
const highlighted=(segments)=>segments.filter(row=>row.match).map(row=>row.text);

test('v144 Turkish dotted capital I does not shift later match positions',()=>{
 const content='İstanbul İstanbul';
 const segments=highlightSegments(content,'STAN');
 assert.equal(joined(segments),content);
 assert.deepEqual(highlighted(segments),['stan','stan']);
});
test('v144 each expanded lowercase code point is highlighted only once',()=>{
 const content='İİ';
 assert.deepEqual(highlighted(highlightSegments(content,'i')),['İ','İ']);
 assert.deepEqual(highlighted(highlightSegments('İ','\u0307')),['İ']);
 assert.deepEqual(highlighted(highlightSegments('İ','i\u0307')),['İ']);
});
test('v144 astral emoji keeps original UTF-16 offsets',()=>{
 const content='🙂 İstanbul 👍';
 const segments=highlightSegments(content,'stan');
 assert.equal(joined(segments),content);
 assert.deepEqual(highlighted(segments),['stan']);
 assert.deepEqual(highlighted(highlightSegments('🙂 👍🙂','🙂')),['🙂','🙂']);
});
test('v144 Russian and Kazakh case-insensitive highlights preserve spelling',()=>{
 for(const [content,query,expected] of [
   ['Перед ВСТРЕЧЕЙ','встреч','ВСТРЕЧ'],
   ['Сәлем, ҚАЗАҚСТАН!','қазақстан','ҚАЗАҚСТАН'],
 ]){
  const segments=highlightSegments(content,query);
  assert.equal(joined(segments),content);
  assert.deepEqual(highlighted(segments),[expected]);
  assert.equal(findMessageMatches([{id:'a',content}],query).length,1);
 }
});
test('v144 Korean search preserves original exact text',()=>{
 const content='안녕하세요 서울!';
 const segments=highlightSegments(content,'서울');
 assert.equal(joined(segments),content);
 assert.deepEqual(highlighted(segments),['서울']);
 assert.equal(findMessageMatches([{id:'a',content}], '서울')[0].id,'a');
});
test('v144 contextual Greek final sigma uses whole-string casing',()=>{
 const content='ΟΣ';
 const segments=highlightSegments(content,'ος');
 assert.equal(joined(segments),content);
 assert.deepEqual(highlighted(segments),['ΟΣ']);
});
test('v144 does not accidentally highlight a nonexistent match',()=>{
 for(const content of ['', 'Nothing here', 'İstanbul']){
  const segments=highlightSegments(content,'not-the-query');
  assert.deepEqual(segments,[{text:content,match:false}]);
 }
});
test('v144 existing English behavior, 100-unit cap and navigation remain intact',()=>{
 const content='Hi hi hello Hi';
 assert.deepEqual(highlighted(highlightSegments(content,'HI')),['Hi','hi','Hi']);
 assert.equal(normalizedSearch('  PARTY '),'party');
 assert.equal(normalizedSearch('x'.repeat(150)).length,100);
 assert.equal(navigateMatchIndex(2,3,1),0);
 assert.deepEqual(findMessageMatches([{id:'a',content:'Hello'},{id:'b',content:'World'}],'HELLO').map(m=>m.id),['a']);
});
test('v144 no visible text is lost, duplicated, or reordered on mixed languages',()=>{
 const content='🙂İstanbul привет СӘЛЕМ 서울 café İİ ⚽';
 for(const query of ['i','стан','привет','сәлем','서울','fé','⚽','İ']){
   assert.equal(joined(highlightSegments(content,query)),content,query);
 }
});
