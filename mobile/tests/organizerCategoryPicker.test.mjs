import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const panel=read('../OrganizerPanel.tsx');
const validation=read('../organizerValidation.ts');

test('category picker starts collapsed for new, edited and restored drafts',()=>{
 assert.ok(panel.includes('const [categoryPickerOpen,setCategoryPickerOpen]=useState(false)'));
 const open=panel.slice(panel.indexOf('function openEditor('),panel.indexOf('// v55 arrives from My Calendar'));
 assert.ok(open.includes('setDraft(next)'));
 assert.ok(open.includes('setCategoryPickerOpen(false)'));
 assert.ok(open.includes('next.category.trim().toLowerCase()'));
 assert.ok(panel.includes('openEditor(draftFromActivity(activity))'));
 assert.ok(panel.includes('openEditor(saved.draft)'));
});
test('standard selection is explicit and closes the picker',()=>{
 assert.ok(panel.includes('ACTIVITY_CATEGORIES.map(option'));
 assert.ok(panel.includes("change('category',option);setCustomCategoryOpen(false);setCategoryPickerOpen(false);"));
 assert.ok(panel.includes('!customCategoryOpen&&draft.category.trim().toLowerCase()===option.toLowerCase()'));
});
test('custom mode preserves existing category until edited and has bounded input',()=>{
 assert.ok(panel.includes('onPress={()=>setCustomCategoryOpen(true)}'));
 assert.ok(panel.includes('{customCategoryOpen && <View'));
 assert.ok(panel.includes('value={draft.category} maxLength={60}'));
 assert.ok(panel.includes("onChangeText={value => change('category', value)}"));
 assert.ok(panel.includes('disabled={!draft.category.trim()}'));
});
test('category changes still flow through draft validation and authenticated save',()=>{
 assert.ok(panel.includes('payload = validateActivityDraft(normalized, editing)'));
 assert.ok(panel.includes("editing ? 'PUT' : 'POST'"));
 assert.ok(validation.includes('category: activity.category'));
 assert.ok(validation.includes('const category = draft.category.trim()'));
 assert.ok(validation.includes('!category || category.length > 60'));
});
test('compact picker has accessible controls and no mandatory expansion',()=>{
 assert.ok(panel.includes('accessibilityState={{expanded:categoryPickerOpen}}'));
 assert.ok(panel.includes('{categoryPickerOpen && <View'));
 assert.ok(panel.includes('categoryOption:{flexGrow:1,flexBasis:\'46%\',minWidth:112,minHeight:48'));
 assert.ok(panel.includes('categoryPickerDone:{minHeight:44'));
});
