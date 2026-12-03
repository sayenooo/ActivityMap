import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {activityCategoryVisual108,AM108} from '../activityMapTheme108.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const organizer=read('../OrganizerPanel.tsx');
const wizard=read('../organizerWizard.ts');
const app=read('../App.tsx');

test('v111 keeps ActivityMap original, high-contrast v108 visual palette',()=>{
 assert.ok(organizer.includes("import {AM108,activityCategoryVisual108} from './activityMapTheme108'"));
 assert.equal(AM108.ink,'#121A33');
 assert.equal(AM108.primary,'#245BFF');
 assert.equal(AM108.lime,'#D9FF69');
 assert.ok(organizer.includes('wizardBanner111'));
 assert.ok(organizer.includes('backgroundColor:AM108.ink'));
});

test('v111 dark organizer hero reflects create versus edit without fictional event details',()=>{
 assert.ok(organizer.includes("editing?'Make it even better.':'Bring people together.'"));
 assert.ok(organizer.includes('ACTIVITYMAP  /  ORGANIZE'));
 assert.ok(organizer.includes('Plan your next experience in three easy steps.'));
 assert.ok(organizer.includes('wizardOrbit111'));
 assert.ok(!organizer.includes('fakeBookings111'));
 assert.ok(!organizer.includes('stockPhoto'));
});

test('v111 wizard progress indicator uses current known step and three-step bounds',()=>{
 assert.ok(organizer.includes('accessibilityRole="progressbar"'));
 assert.ok(organizer.includes('accessibilityLabel="Activity creation progress"'));
 assert.ok(organizer.includes('accessibilityValue={{min:1,max:3,now:wizardStep+1}}'));
 assert.ok(organizer.includes("wizardStep===0?'33%':wizardStep===1?'66%':'100%'"));
 assert.ok(organizer.includes('Step {wizardStep + 1} of 3'));
});

test('v111 stepper is visually clear but its steps remain non-navigational',()=>{
 assert.ok(organizer.includes('ORGANIZER_STEPS.map((name, index) => <View'));
 assert.ok(organizer.includes('index===wizardStep&&styles.stepItemCurrent111'));
 assert.ok(organizer.includes("index<wizardStep?'✓':String(index+1)"));
 assert.ok(organizer.includes('numberOfLines={2}>{name}</Text>'));
 const start=organizer.indexOf('<View style={styles.stepTrack}>');
 const end=organizer.indexOf("{wizardStep === 0 && <View",start);
 const part=organizer.slice(start,end);
 assert.equal((part.match(/<Pressable/g)||[]).length,0);
 assert.ok(!part.includes('setWizardStep('));
});

test('v111 shared categories are interactive with real selection state',()=>{
 assert.ok(organizer.includes("ACTIVITY_CATEGORIES340.map(option"));
 assert.ok(organizer.includes('accessibilityLabel={\`Choose \${option} category\`}'));
 assert.ok(organizer.includes('accessibilityState={{selected:!customCategoryOpen&&draft.category.trim().toLowerCase()===option.toLowerCase()}}'));
 assert.ok(organizer.includes("onPress={()=>{change('category',option);setCustomCategoryOpen(false);setCategoryPickerOpen(false);}}"));
 assert.ok(organizer.includes("onChangeText={value => change('category', value)}"));
});

test('v111 category symbols use common Explore category palette',()=>{
 for(const [name,symbol] of [
  ['Sports','🏃'],['Study','📚'],['Social','☕'],
  ['Arts','🎨'],['Outdoors','🌿'],
 ])assert.equal(activityCategoryVisual108(name).symbol,symbol,name);
 assert.ok(organizer.includes('activityCategoryVisual108(option).tint'));
 assert.ok(organizer.includes('activityCategoryVisual108(option).symbol'));
});

test('v111 category tiles remain accessible and flow on small iPhones',()=>{
 assert.ok(organizer.includes("categoryOptions:{flexDirection:'row',gap:7,flexWrap:'wrap'}"));
 assert.ok(organizer.includes("categoryOption:{flexGrow:1,flexBasis:'46%',minWidth:112,minHeight:48"));
 assert.ok(organizer.includes('categoryIcon111:{width:28,height:28'));
 assert.ok(organizer.includes("categoryText:{flex:1,color:AM108.ink"));
 assert.ok(organizer.includes('categoryOptionSelected'));
});

test('v111 three stage headings are clearly scoped but original wizard semantics survive',()=>{
 for(const phrase of ['01 / THE IDEA','02 / THE PLAN','03 / READY TO GO',
  'Tell people what you are planning','When and where?','Final settings and review']){
  assert.ok(organizer.includes(phrase),phrase);
 }
 for(const step of ['wizardStep === 0 && <View',
  'wizardStep === 1 && <View','wizardStep === 2 && <View']){
  assert.ok(organizer.includes(step),step);
 }
});

test('v111 local calendar date and time selection continue to be separate controls',()=>{
 for(const phrase of [
  'renderTimeInput(\'startAt\', \'Starts\')',
  'renderTimeInput(\'endAt\', \'Ends\')',
  'accessibilityLabel={\`Choose \${label} date from calendar\`}',
  'accessibilityLabel={\`Choose \${label} time from slots\`}',
  'onDone={()=>setOpenSchedulePicker(null)}',
  'OrganizerDateTimePicker47',
  'manualScheduleEntry && <View',
 ])assert.ok(organizer.includes(phrase),phrase);
 assert.ok(organizer.includes('dateTimePickerButton:{minHeight:70'));
});

test('v111 map pin requires user interaction; no automatic GPS or fake place names',()=>{
 assert.ok(organizer.includes("onPress={event => {"));
 assert.ok(organizer.includes('if(!validCoordinatePair313(latitude,longitude))return;'));
 assert.ok(organizer.includes('setDraft(previous=>previous?{...previous,latitude:String(latitude),longitude:String(longitude)}:previous)'));
 assert.ok(organizer.includes('accessibilityLabel="Activity location name"'));
 assert.ok(!organizer.includes('requestForegroundPermissionsAsync'));
 assert.ok(!organizer.includes('getCurrentPositionAsync'));
});

test('v111 draft autosave and discard confirmation remain unchanged',()=>{
 for(const phrase of [
  'Save event draft and close editor',
  'Discard current event draft',
  'Private to this account and this device.',
  'Alert.alert(\'Discard unsaved changes?\'',
  'draftSnapshotRef.current',
  'organizerDraftStore54.save(accountId,latest)',
  'organizerDraftStore54.clear(accountId)',
 ])assert.ok(organizer.includes(phrase),phrase);
});

test('v111 cannot skip server-side validation when navigating or publishing',()=>{
 for(const phrase of [
  'organizerStepError(0, draft)',
  'organizerStepError(1, draft, start, end, editing)',
  'if (problem) { setWizardError(problem); return; }',
  'payload = validateActivityDraft(normalized, editing)',
  "editing ? 'PUT' : 'POST'",
  'onPress={nextWizardStep}',
  'onPress={previousWizardStep}',
  'onPress={() => void save()}',
  'actionInFlight.current',
 ])assert.ok(organizer.includes(phrase),phrase);
});

test('v111 preview is still built from actual draft and schedule conflicts',()=>{
 assert.ok(organizer.includes('HOW OTHERS WILL SEE IT'));
 assert.ok(organizer.includes('Preview before publishing'));
 assert.ok(organizer.includes('<OrganizerPublicPreview53 draft={draft}'));
 assert.ok(organizer.includes('startAt={reviewSchedule?.start??null}'));
 assert.ok(organizer.includes('endAt={reviewSchedule?.end??null}'));
 assert.ok(organizer.includes('needsScheduleAcknowledgement'));
 assert.ok(organizer.includes('Acknowledge schedule warning'));
});

test('v111 attendee options are still optional and explicit',()=>{
 assert.ok(organizer.includes('accessibilityLabel="Registration open"'));
 assert.ok(organizer.includes('accessibilityLabel="Enable attendance check-in"'));
 assert.ok(organizer.includes("renderTimeInput('checkInOpensAt', 'Check-in opens')"));
 assert.ok(organizer.includes("renderTimeInput('checkInClosesAt', 'Check-in closes')"));
});

test('v111 main navigation and complete editing flow retain existing account routing',()=>{
 assert.ok(app.includes('onEditorStepChange={() => mainScrollRef.current?.scrollTo({ y: 0, animated: true })}'));
 assert.ok(organizer.includes('onEditorStepChange?.()'));
 assert.ok(organizer.includes('onPress={() => startEditingActivity(activity)}'));
 assert.ok(organizer.includes('My organized events'));
 assert.ok(organizer.includes('Save changes'));
 assert.ok(organizer.includes('Publish activity'));
});

test('v111 visual work does not add new permissions, dependencies or API endpoints',()=>{
 assert.ok(!organizer.includes('expo-location'));
 assert.ok(!organizer.includes('axios'));
 assert.ok(!organizer.includes('/api/v111'));
 assert.ok(!wizard.includes('fetch('));
});

test('v111 TSX source parses cleanly after UI changes',()=>{
 for(const [name,source,kind] of [
  ['OrganizerPanel.tsx',organizer,ts.ScriptKind.TSX],
  ['organizerWizard.ts',wizard,ts.ScriptKind.TS],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
