import React, { useEffect, useMemo, useRef, useState } from 'react';
import {AM108,activityCategoryVisual108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import {ACTIVITY_CATEGORIES340} from './activityCategories340';
import AttendanceCorrection306 from './AttendanceCorrection306';
import {stationLabel306,validRevision306} from './attendanceUi306';
import {parseCoordinatePair313,validCoordinatePair313} from './coordinateInput313';
import {managementActionCurrent314} from './managementAction314';
import {managementReadCurrent324} from './managementRead324';
import {ExploreReadEpoch312} from './exploreRefresh312';
import { ActivityIndicator, Alert, Button, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import { Platform } from 'react-native';
import { TILE_URL } from './mapTiles';
import { blankDraft, draftFromActivity, validateActivityDraft, withDemoSchedule } from './organizerValidation';
import type { Draft, ManagedActivity } from './organizerValidation';
import { dateTimeParts, displayEventTime, resolveLocalTime } from './timeUI';
import { ORGANIZER_STEPS, organizerStepError, remainingCharacters } from './organizerWizard';
import type { OrganizerStep } from './organizerWizard';
import type { LocalTimeParts } from './timeUI';
import OrganizerDateTimePicker47 from './OrganizerDateTimePicker47';
import { summarizeOrganizerAttendance } from './organizerAttendance';
import type { AttendanceView } from './organizerAttendance';
import { filterOrganizedEvents } from './organizerEventList';
import type { OrganizedEventFilter } from './organizerEventList';
import { organizerCheckInOpen } from './organizerManage';
import { canConfirmArrival, checkInProgress } from './organizerQuickCheckIn35';
import { rosterPage, searchOrganizerRoster } from './organizerRoster33';
import { authorizedRosterNames, rosterDisplayName } from './organizerNames34';
import { organizerCardState, organizerUnreadLabel } from './organizerCardUI';
import { canOpenOrganizerChat, summarizeOrganizerHub } from './organizerHub36';
import { findOrganizerScheduleConflicts52 } from './organizerScheduleReview52';
import OrganizerPublicPreview53 from './OrganizerCardReview53';
import {calendarCreateDraft55} from './calendarCreate55';
import * as SecureStore from 'expo-secure-store';
import {OrganizerDraftStore54} from './organizerDraftStore54';
import type {OrganizerDraftSnapshot54} from './organizerDraftStore54';
import type { JoinedSchedule52 } from './organizerScheduleReview52';

type TimeKey = 'startAt' | 'endAt' | 'checkInOpensAt' | 'checkInClosesAt';
type TimeInputs = Record<TimeKey, LocalTimeParts>;
const organizerDraftStore54=new OrganizerDraftStore54(SecureStore);
function toTimeInputs(draft: Draft): TimeInputs {
  return {
    startAt: dateTimeParts(draft.startAt),
    endAt: dateTimeParts(draft.endAt),
    checkInOpensAt: dateTimeParts(draft.checkInOpensAt),
    checkInClosesAt: dateTimeParts(draft.checkInClosesAt),
  };
}

type Attendee = {
  user_id: string;
  joined_at: string;
  left_at: string | null;
  attendance_status: 'JOINED' | 'CHECKED_IN';
  checked_in_at: string | null;
  check_in_method: 'RFID' | 'MANUAL' | null;
  attendance_revision?: number;
};

type Station = {
  id: string;
  label: string;
  activity_id: string | null;
  available: boolean;
  last_seen?: string | null;
};

type Request = <T>(path: string, token?: string, method?: string, body?: unknown) => Promise<T>;
type Props = {
  token: string;
  accountId: string;
  calendarCreateIntent?:{accountId:string;dayKey:string;requestId:number;startMinutes?:number;durationMinutes?:number}|null;
  onCalendarCreateHandled?:()=>void;
  isForeground: boolean;
  request: Request;
  onSaved: (activity: ManagedActivity, openAfterSave?: boolean) => Promise<void> | void;
  unreadByActivity?: Record<string, number>;
  onOpenMessages?: (activity: ManagedActivity) => void;
  onEditorStepChange?: () => void;
  onManagementOpen?: () => void;
};

export default function OrganizerPanel({
  token, accountId, calendarCreateIntent, onCalendarCreateHandled,
  isForeground, request, onSaved, unreadByActivity = {}, onOpenMessages, onEditorStepChange,
  onManagementOpen,
}: Props) {
  const [organized, setOrganized] = useState<ManagedActivity[]>([]);
  const [organizedLoaded, setOrganizedLoaded] = useState(false);
  const [organizedLoadFailed, setOrganizedLoadFailed] = useState(false);
  // v52: same-account joined schedules use the existing /me/activities endpoint.
  const [joinedSchedules,setJoinedSchedules] = useState<JoinedSchedule52[]>([]);
  const [joinedSchedulesLoaded,setJoinedSchedulesLoaded] = useState(false);
  const [joinedSchedulesFailed,setJoinedSchedulesFailed] = useState(false);
  const [scheduleAcknowledged,setScheduleAcknowledged] = useState(false);
  const [organizedQuery, setOrganizedQuery] = useState('');
  const [organizedFilter, setOrganizedFilter] = useState<OrganizedEventFilter>('all');
  const [organizedLimit, setOrganizedLimit] = useState(20);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attendance, setAttendance] = useState<Attendee[]>([]);
  const [checkInNotice, setCheckInNotice] = useState('');
  const pendingArrivalRef = useRef<{ activityId: string; userId: string; requestId: number } | null>(null);
  const [attendanceLoaded, setAttendanceLoaded] = useState(false);
  const [rosterDirectory, setRosterDirectory] = useState<unknown>(null);
  const [rosterNamesAvailable, setRosterNamesAvailable] = useState(false);
  const [attendanceView, setAttendanceView] = useState<AttendanceView>('active');
  const [rosterQuery, setRosterQuery] = useState('');
  const [rosterLimit, setRosterLimit] = useState(12);
  const [showRoster, setShowRoster] = useState(false);
  const [showStations, setShowStations] = useState(false);
  const [showEventActions, setShowEventActions] = useState(false);
  const [stations, setStations] = useState<Station[]>([]);
  const [stationsLoaded, setStationsLoaded] = useState(false);
  const [editing, setEditing] = useState<ManagedActivity | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [categoryPickerOpen,setCategoryPickerOpen]=useState(false);
  const [customCategoryOpen,setCustomCategoryOpen]=useState(false);
  const [timeInputs, setTimeInputs] = useState<TimeInputs | null>(null);
  // v54: only explicit, scoped drafts; never restore an edit automatically.
  const [recoverableDraft,setRecoverableDraft]=useState<OrganizerDraftSnapshot54|null>(null);
  const [draftStorageReady,setDraftStorageReady]=useState(false);
  const [draftSaveStatus,setDraftSaveStatus]=useState<'pending'|'saved'|'error'>('pending');
  const [draftStorageNotice,setDraftStorageNotice]=useState('');
  const draftSnapshotRef=useRef<OrganizerDraftSnapshot54|null>(null);
  // Prevent a queued autosave from resurrecting a discarded or published draft.
  const draftWriteSuppressedRef=useRef(false);
  const calendarCreateHandledRef55=useRef(0);
  // Organizer Booking Picker v47.0: touch-first date and time, optional manual fallback.
  const [openSchedulePicker,setOpenSchedulePicker] = useState<{
    key:TimeKey;mode:'date'|'time'
  }|null>(null);
  const [manualScheduleEntry,setManualScheduleEntry] = useState(false);
  const [wizardStep, setWizardStep] = useState<OrganizerStep>(0);
  const [wizardError, setWizardError] = useState('');
  const [showCoordinates, setShowCoordinates] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState('');
  const detailsRequestId = useRef(0);
  const organizedReads315=useRef(new ExploreReadEpoch312());
  const organizedScope315=useRef({token,accountId,request});
  if(organizedScope315.current.token!==token||organizedScope315.current.accountId!==accountId||organizedScope315.current.request!==request){
    organizedReads315.current.begin();
    organizedScope315.current={token,accountId,request};
  }
  const actionInFlight = useRef(false);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (!isForeground) return;
    setClock(Date.now());
    const interval = setInterval(() => setClock(Date.now()), 10000);
    return () => clearInterval(interval);
  }, [isForeground]);

  const selected = organized.find(activity => activity.id === selectedId) ?? null;
  const stateContext310=useRef({token,accountId,isForeground,selected});
  const managementEpoch314=useRef(0);
  const detailsEpoch324=useRef(-1);
  const previousScope314=stateContext310.current;
  if(previousScope314.token!==token||previousScope314.accountId!==accountId||previousScope314.isForeground!==isForeground)
    managementEpoch314.current+=1;
  const renderedEpoch314=managementEpoch314.current;
  stateContext310.current={token,accountId,isForeground,selected};
  const latestRoster314=useRef({attendance,attendanceLoaded,stations,stationsLoaded});
  latestRoster314.current={attendance,attendanceLoaded,stations,stationsLoaded};
  function captureManagement314(eventId:string){
    return {epoch:renderedEpoch314,requestId:detailsRequestId.current,eventId};
  }
  function currentManagement314(ticket:ReturnType<typeof captureManagement314>){
    const context=stateContext310.current;
    return detailsEpoch324.current===managementEpoch314.current&&managementActionCurrent314(ticket,{
      epoch:managementEpoch314.current,requestId:detailsRequestId.current,
      eventId:context.selected?.id??null,isForeground:context.isForeground,status:context.selected?.status??null,
    });
  }
  const statePrompt310=useRef<object|null>(null);
  useEffect(()=>{statePrompt310.current=null;pendingArrivalRef.current=null;return()=>{statePrompt310.current=null;pendingArrivalRef.current=null;};},[token,accountId,isForeground,selectedId]);
  // Organizer List v30.0 only refines /me/organized; it never asks for other users' events.
  const matchingOrganized = filterOrganizedEvents(organized, organizedQuery, organizedFilter, clock);
  const displayedOrganized = matchingOrganized.slice(0, organizedLimit);
  // Organizer Hub v36.0: only confirmed /me/organized rows, not participant guesses.
  const hubSummary = summarizeOrganizerHub(organized, clock);
  const primaryOrganized = hubSummary.nextEvent;
  // Organizer Dashboard v28.0: never count a participant who left as checked in.
  const attendanceSummary = summarizeOrganizerAttendance(attendance);
  const arrivalProgress = checkInProgress(attendanceSummary);
  // Organizer Names v34.0: join only the already-authorized attendance and chat
  // member directory for THIS selected event. Missing access never invents names.
  const rosterNames = authorizedRosterNames(attendance, rosterDirectory);
  // Organizer Roster v33.0: local ID/name search, filters and manageable paging.
  const matchedRoster = searchOrganizerRoster(attendance, attendanceView, rosterQuery, rosterNames);
  const visibleAttendance = rosterPage(matchedRoster.matches, rosterLimit);
  const coordinate = draft ? parseCoordinatePair313(draft.latitude,draft.longitude) : null;
  const validCoordinate = coordinate!==null;
  // v52: this is advisory only; submit still runs validateActivityDraft.
  let reviewSchedule:{start:string;end:string}|null=null;
  if(draft&&timeInputs){
    try {
      const start=resolveLocalTime(timeInputs.startAt,draft.startAt,'Start');
      const end=resolveLocalTime(timeInputs.endAt,draft.endAt,'End');
      if(Number.isFinite(Date.parse(start))&&Number.isFinite(Date.parse(end))&&
        Date.parse(end)>Date.parse(start))reviewSchedule={start,end};
    } catch { /* Wizard displays the validation error before publishing. */ }
  }
  const reviewConflicts=reviewSchedule?findOrganizerScheduleConflicts52(
    reviewSchedule.start,reviewSchedule.end,joinedSchedules,organized,editing?.id??null):[];
  const scheduleSourcesReady=organizedLoaded&&!organizedLoadFailed&&
    joinedSchedulesLoaded&&!joinedSchedulesFailed;
  const needsScheduleAcknowledgement=!scheduleSourcesReady||reviewConflicts.length>0;

  // Keep latest render in a ref for tab-switch flush. This is never stored on
  // the server. Do not persist acknowledgement or account credentials.
  const draftSnapshot=useMemo<OrganizerDraftSnapshot54|null>(()=>
    draft&&timeInputs?{
      version:1,savedAt:Date.now(),editingId:editing?.id??null,
      step:wizardStep,draft,timeInputs,
    }:null,[draft,timeInputs,wizardStep,editing?.id]);
  draftSnapshotRef.current=draftSnapshot;
  useEffect(()=>{
    let active=true;
    setDraftStorageReady(false);
    setRecoverableDraft(null);
    void organizerDraftStore54.load(accountId).then(saved=>{
      if(!active)return;
      if(saved&&!draftSnapshotRef.current)setRecoverableDraft(saved);
      setDraftStorageReady(true);
    }).catch(()=>{
      if(!active)return;
      setDraftStorageNotice('Could not read the saved draft on this device.');
      setDraftStorageReady(true);
    });
    return ()=>{active=false;};
  },[accountId]);
  useEffect(()=>{
    if(!draftStorageReady||!draftSnapshotRef.current||draftWriteSuppressedRef.current)return;
    let active=true;
    const timer=setTimeout(()=>{
      const snapshot=draftSnapshotRef.current;
      if(!snapshot||draftWriteSuppressedRef.current)return;
      void organizerDraftStore54.save(accountId,snapshot)
        .then(()=>{if(active&&draftSnapshotRef.current===snapshot)setDraftSaveStatus('saved');})
        .catch(()=>{if(active)setDraftSaveStatus('error');});
    },450);
    setDraftSaveStatus('pending');
    return ()=>{active=false;clearTimeout(timer);};
  },[accountId,draft,timeInputs,wizardStep,editing?.id,draftStorageReady]);
  useEffect(()=>()=> {
    // Switching away from Organize unmounts this panel. Flush the most recent
    // unsaved change rather than relying on a scheduled timer to run.
    const latest=draftSnapshotRef.current;
    if(latest&&!draftWriteSuppressedRef.current)
      void organizerDraftStore54.save(accountId,latest).catch(()=>{});
  },[accountId]);

  // A rotated access token represents the SAME account. Reload the organizer
  // list without destroying an open form or a selected activity.
  useEffect(() => {
    let active = true;
    const ticket=organizedReads315.current.begin();
    setOrganizedLoaded(false); setOrganizedLoadFailed(false); setScheduleAcknowledged(false);
    void request<ManagedActivity[]>('/me/organized', token)
      .then(rows => {
        if (!active||!organizedReads315.current.isCurrent(ticket)) return;
        if(!Array.isArray(rows))throw new Error('Invalid organized activities response');
        setOrganized(rows);
        setOrganizedLoaded(true);
        setOrganizedLoadFailed(false);
        setScheduleAcknowledged(false);
      })
      .catch(() => { if (active&&organizedReads315.current.isCurrent(ticket)) { setOrganizedLoaded(false); setOrganizedLoadFailed(true); setScheduleAcknowledged(false); setError('Could not refresh organized activities.'); } });
    return () => { active = false; };
  }, [token, accountId, request]);
  useEffect(() => {
    let active=true;
    setJoinedSchedules([]);
    setJoinedSchedulesLoaded(false);
    setJoinedSchedulesFailed(false);
    setScheduleAcknowledged(false);
    void request<JoinedSchedule52[]>('/me/activities',token)
      .then(rows=>{
        if(!active)return;
        if(!Array.isArray(rows))throw new Error('Invalid joined activities response');
        setJoinedSchedules(rows);
        setJoinedSchedulesLoaded(true);
        setJoinedSchedulesFailed(false);
        setScheduleAcknowledged(false);
      })
      .catch(()=>{
        if(!active)return;
        setJoinedSchedules([]);
        setJoinedSchedulesLoaded(false);
        setJoinedSchedulesFailed(true);
        setScheduleAcknowledged(false);
      });
    return ()=>{active=false;};
  },[token,request]);
  useEffect(() => () => { detailsRequestId.current += 1; organizedReads315.current.begin(); }, []);

  function openEditor(next: Draft | null, resetStep = true) {
    if(next)draftWriteSuppressedRef.current=false;
    setDraft(next);
    setCategoryPickerOpen(false);
    setCustomCategoryOpen(!!next && !ACTIVITY_CATEGORIES340.some(option=>option.toLowerCase()===next.category.trim().toLowerCase()));
    setDraftSaveStatus('pending');
    setTimeInputs(next ? toTimeInputs(next) : null);
    setOpenSchedulePicker(null);
    setManualScheduleEntry(false);
    setWizardError('');
    setScheduleAcknowledged(false);
    if (resetStep) { setWizardStep(0); setShowCoordinates(false); }
  }

  // v55 arrives from My Calendar. Wait until v54 secure storage has loaded,
  // then let the user choose between their existing draft and this calendar day.
  useEffect(()=>{
    if(!draftStorageReady||!calendarCreateIntent||
      calendarCreateIntent.accountId!==accountId||
      calendarCreateHandledRef55.current===calendarCreateIntent.requestId)return;
    calendarCreateHandledRef55.current=calendarCreateIntent.requestId;
    let active=true;
    const selectedDay=calendarCreateIntent.dayKey;
    const openForDay=()=>{
      if(!active)return;
      // The v55 default shortcut remains unchanged; v56 times are exact
      // 30-minute selections, validated again at the moment of handoff.
      const chosenStart=calendarCreateIntent.startMinutes;
      const chosenDuration=calendarCreateIntent.durationMinutes;
      const result=chosenDuration!==undefined?
        calendarCreateDraft55(selectedDay,Date.now(),chosenStart,chosenDuration):
        chosenStart===undefined?
          calendarCreateDraft55(selectedDay,Date.now()):
          calendarCreateDraft55(selectedDay,Date.now(),chosenStart);
      if(!result){
        Alert.alert('Date no longer available',
          'Choose another upcoming calendar day within the next 14 days.');
        onCalendarCreateHandled?.();
        return;
      }
      setEditing(null);
      openEditor(result.draft);
      setRecoverableDraft(null);
      setDraftStorageNotice('');
      onEditorStepChange?.();
      onCalendarCreateHandled?.();
    };
    if(draft||recoverableDraft){
      Alert.alert('You have an unfinished activity',
        'Keep your existing draft, or replace it with an event on the selected calendar day?',[
        {text:'Keep saved draft',style:'cancel',
          onPress:()=>onCalendarCreateHandled?.()},
        {text:'Create on selected day',style:'destructive',onPress:()=>{
          void organizerDraftStore54.clear(accountId).then(()=>{
            if(active)openForDay();
          }).catch(()=>{
            if(active){
              setDraftStorageNotice('Could not clear the old draft. Please try again.');
              onCalendarCreateHandled?.();
            }
          });
        }},
      ]);
    }else openForDay();
    return ()=>{active=false;};
  },[accountId,calendarCreateIntent?.requestId,draftStorageReady]);
  
  function startNewActivity() {
    if(!draft&&recoverableDraft){
      Alert.alert('Saved draft found','Start a new event instead of resuming your saved draft?',[
        {text:'Keep saved draft',style:'cancel'},
        {text:'Start over',style:'destructive',onPress:()=>{
          setRecoverableDraft(null);
          void organizerDraftStore54.clear(accountId).catch(()=>
            setDraftStorageNotice('Could not remove the old saved draft.'));
          setEditing(null);openEditor(blankDraft());setError('');
          onEditorStepChange?.();
        }},
      ]);
      return;
    }
    if (draft) {
      Alert.alert('Discard unsaved changes?', 'The draft has not been published.',
        [{ text: 'Keep editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => { void discardOrganizerDraft54(); } }]);
      return;
    }
    setEditing(null); openEditor(blankDraft()); setError('');
    onEditorStepChange?.();
  }

  function startEditingActivity(activity: ManagedActivity) {
    const open = () => {
      setRecoverableDraft(null);
      setEditing(activity); openEditor(draftFromActivity(activity)); setError('');
      onEditorStepChange?.();
    };
    if(!draft&&recoverableDraft){
      Alert.alert('Saved draft found','Editing this event replaces the saved local draft.',[
        {text:'Keep saved draft',style:'cancel'},
        {text:'Edit event',style:'destructive',onPress:()=>{
          void organizerDraftStore54.clear(accountId).catch(()=>
            setDraftStorageNotice('Could not remove the old saved draft.'));
          open();
        }},
      ]);
      return;
    }
    if (draft) {
      Alert.alert('Discard unsaved changes?', 'Switching events replaces the current draft.',
        [{ text: 'Keep editing', style: 'cancel' },
          { text: 'Switch event', style: 'destructive', onPress: open }]);
    } else open();
  }

  function resumeOrganizerDraft54(){
    const saved=recoverableDraft;
    if(!saved)return;
    let event:ManagedActivity|null=null;
    if(saved.editingId){
      if(!organizedLoaded||organizedLoadFailed){
        setDraftStorageNotice('Refresh your organized events before restoring an edit.');
        return;
      }
      event=organized.find(item=>item.id===saved.editingId)??null;
      if(!event){
        setDraftStorageNotice('The original event is no longer available. Discard this saved edit.');
        return;
      }
    }
    setEditing(event);
    openEditor(saved.draft);
    setTimeInputs(saved.timeInputs);
    setWizardStep(saved.step);
    setRecoverableDraft(null);
    setDraftStorageNotice('');
    onEditorStepChange?.();
  }
  async function discardOrganizerDraft54(){
    draftWriteSuppressedRef.current=true;
    draftSnapshotRef.current=null;
    setRecoverableDraft(null);
    setEditing(null);
    openEditor(null);
    try{
      await organizerDraftStore54.clear(accountId);
      setDraftStorageNotice('');
    }catch{
      setDraftStorageNotice('Could not delete the encrypted draft. Try again.');
    }
  }
  function confirmDiscardOrganizerDraft54(){
    Alert.alert('Discard this draft?','This permanently removes the saved local event draft.',[
      {text:'Keep editing',style:'cancel'},
      {text:'Discard draft',style:'destructive',onPress:()=>{void discardOrganizerDraft54();}},
    ]);
  }
  async function saveAndCloseOrganizerDraft54(){
    const snapshot=draftSnapshotRef.current;
    if(!snapshot)return;
    draftWriteSuppressedRef.current=true;
    try{
      await organizerDraftStore54.save(accountId,snapshot);
      draftSnapshotRef.current=null;
      setRecoverableDraft(snapshot);
      setEditing(null);
      openEditor(null);
      setDraftStorageNotice('');
    }catch{
      draftWriteSuppressedRef.current=false;
      setDraftSaveStatus('error');
      setDraftStorageNotice('Draft could not be saved. Keep editing and try again.');
    }
  }

  function nextWizardStep() {
    if (!draft || wizardStep === 2) return;
    let problem: string | null = null;
    if (wizardStep === 0) {
      problem = organizerStepError(0, draft);
    } else {
      try {
        if (!timeInputs) throw new Error('Date/time fields are unavailable.');
        const start = resolveLocalTime(timeInputs.startAt, draft.startAt, 'Start');
        const end = resolveLocalTime(timeInputs.endAt, draft.endAt, 'End');
        problem = organizerStepError(1, draft, start, end, editing);
      } catch (reason) {
        problem = reason instanceof Error ? reason.message : 'Check the date and time.';
      }
    }
    if (problem) { setWizardError(problem); return; }
    setWizardError('');
    setWizardStep(current => (current + 1) as OrganizerStep);
    onEditorStepChange?.();
  }

  function previousWizardStep() {
    setWizardError('');
    setWizardStep(current => Math.max(0, current - 1) as OrganizerStep);
    onEditorStepChange?.();
  }

  function changeTime(key: TimeKey, part: keyof LocalTimeParts, value: string) {
    setWizardError('');
    setScheduleAcknowledged(false);
    setTimeInputs(previous => {
      if (!previous) return previous;
      const next = { ...previous, [key]: { ...previous[key], [part]: value } };
      // Check-in defaults follow a changed start, respecting the existing
      // -15/+30 minute backend policy. User may still adjust them afterward.
      if (key === 'startAt' && draft?.attendanceEnabled) {
        try {
          const iso = resolveLocalTime(next.startAt, draft.startAt, 'Start');
          const start = Date.parse(iso);
          if (Number.isFinite(start)) {
            next.checkInOpensAt = dateTimeParts(new Date(start - 15 * 60000).toISOString());
            next.checkInClosesAt = dateTimeParts(new Date(start + 30 * 60000).toISOString());
          }
        } catch { /* allow partially typed date/time until Save validates */ }
      }
      return next;
    });
  }

  function toggleAttendance(enabled: boolean) {
    if (enabled && !draft?.attendanceEnabled && timeInputs) {
      try {
        const start = Date.parse(resolveLocalTime(timeInputs.startAt, draft!.startAt, 'Start'));
        const end = Date.parse(resolveLocalTime(timeInputs.endAt, draft!.endAt, 'End'));
        if (Number.isFinite(start) && Number.isFinite(end)) {
          setTimeInputs(previous => previous ? {
            ...previous,
            checkInOpensAt: dateTimeParts(new Date(start - 15 * 60000).toISOString()),
            checkInClosesAt: dateTimeParts(new Date(Math.min(start + 30 * 60000, end)).toISOString()),
          } : previous);
        }
      } catch { /* incomplete input will produce a clear error on Save */ }
    }
    change('attendanceEnabled', enabled);
  }

  function renderTimeInput(key: TimeKey, label: string) {
    if (!timeInputs) return null;
    const active = openSchedulePicker?.key === key ? openSchedulePicker.mode : null;
    return <View style={styles.timeGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable accessibilityRole="button"
          accessibilityLabel={`Choose ${label} date from calendar`}
          accessibilityState={{expanded:active==='date'}}
          style={[styles.dateTimePickerButton,styles.half,active==='date'&&styles.pickerActive]}
          onPress={()=>setOpenSchedulePicker(current=>
            current?.key===key&&current.mode==='date'?null:{key,mode:'date'})}>
          <Text style={styles.dateTimePickerHint}>📅 DATE</Text>
          <Text style={styles.dateTimePickerValue}>{timeInputs[key].date||'Choose day'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button"
          accessibilityLabel={`Choose ${label} time from slots`}
          accessibilityState={{expanded:active==='time'}}
          style={[styles.dateTimePickerButton,styles.half,active==='time'&&styles.pickerActive]}
          onPress={()=>setOpenSchedulePicker(current=>
            current?.key===key&&current.mode==='time'?null:{key,mode:'time'})}>
          <Text style={styles.dateTimePickerHint}>◷ TIME</Text>
          <Text style={styles.dateTimePickerValue}>{timeInputs[key].time||'Choose time'}</Text>
        </Pressable>
      </View>
      {active && <OrganizerDateTimePicker47 key={key+'-'+active}
        mode={active} label={label} value={timeInputs[key]}
        isNewStart={!editing && key==='startAt'}
        onChange={(kind,value)=>changeTime(key,kind,value)}
        onDone={()=>setOpenSchedulePicker(null)} />}
      <Pressable accessibilityRole="button"
        accessibilityLabel="Toggle manual date and time entry"
        onPress={()=>setManualScheduleEntry(current=>!current)}
        style={styles.manualScheduleButton}>
        <Text style={styles.manualScheduleText}>
          {manualScheduleEntry?'Hide manual input':'Prefer typing? Enter date/time manually'}
        </Text>
      </Pressable>
      {manualScheduleEntry && <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.hint}>Date · DD.MM.YYYY</Text>
          <TextInput style={styles.input} keyboardType="numbers-and-punctuation"
            accessibilityLabel={`Type ${label} date manually`}
            autoCorrect={false} maxLength={10} placeholder="20.11.2026"
            value={timeInputs[key].date}
            onChangeText={value=>changeTime(key,'date',value)} placeholderTextColor={NIGHT334.muted} />
        </View>
        <View style={styles.half}>
          <Text style={styles.hint}>Time · 24-hour</Text>
          <TextInput style={styles.input} keyboardType="numbers-and-punctuation"
            accessibilityLabel={`Type ${label} time manually`}
            autoCorrect={false} maxLength={5} placeholder="15:00"
            value={timeInputs[key].time}
            onChangeText={value=>changeTime(key,'time',value)} placeholderTextColor={NIGHT334.muted} />
        </View>
      </View>}
    </View>;
  }

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setWizardError('');
    setScheduleAcknowledged(false);
    setDraft(previous => previous ? { ...previous, [key]: value } : previous);
  }

  async function run(work: () => Promise<void>, acceptError:()=>boolean=()=>true) {
    // Prevent duplicate publishes and lifecycle requests before a rerender.
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setBusy(true); setError('');
    try { await work(); }
    catch (reason) { if(acceptError())setError(reason instanceof Error ? reason.message : 'Request failed. Please retry.'); }
    finally { actionInFlight.current = false; setBusy(false); }
  }

  async function refreshOrganized() {
    const scope=organizedScope315.current;
    if(scope.token!==token||scope.accountId!==accountId||scope.request!==request)return;
    const ticket=organizedReads315.current.begin();
    setOrganizedLoaded(false);setOrganizedLoadFailed(false);setScheduleAcknowledged(false);
    try{
      const rows=await request<ManagedActivity[]>('/me/organized', token);
      if(!organizedReads315.current.isCurrent(ticket))return;
      if(!Array.isArray(rows))throw new Error('Invalid organized activities response');
      setOrganized(rows);
      setOrganizedLoaded(true);
      setOrganizedLoadFailed(false);
    }catch(reason){
      if(!organizedReads315.current.isCurrent(ticket))return;
      setOrganizedLoaded(false);setOrganizedLoadFailed(true);
      setError(reason instanceof Error?reason.message:'Could not refresh organized activities.');
    }
  }

  async function showDetails(activity: ManagedActivity) {
    if(!isForeground||renderedEpoch314!==managementEpoch314.current)return;
    const requestId = ++detailsRequestId.current;
    const epoch=renderedEpoch314;
    detailsEpoch324.current=epoch;
    const current324=()=>managementReadCurrent324({epoch,requestId},{
      epoch:managementEpoch314.current,requestId:detailsRequestId.current,
      isForeground:stateContext310.current.isForeground,
    });
    if (selectedId !== activity.id) {
      pendingArrivalRef.current = null;
      setCheckInNotice('');
      const checkInOpen = organizerCheckInOpen(activity, Date.now());
      // During check-in, focus the organizer on people still awaiting arrival.
      setAttendanceView(checkInOpen ? 'awaiting' : 'active');
      setRosterQuery('');
      setRosterLimit(12);
      // Compact Manage v32.0: keep the roster open during valid arrival check-in.
      setShowRoster(checkInOpen);
      setShowStations(false);
      setShowEventActions(false);
    }
    setSelectedId(activity.id);
    setAttendance([]); setStations([]); setAttendanceLoaded(false); setStationsLoaded(false);
    setRosterDirectory(null); setRosterNamesAvailable(false);
    setLoadingDetails(true); setError('');
    // Organizer Names v34.0: optional chat-authorized names must NEVER delay
    // attendance or check-in when the member service is slow or unavailable.
    // A late reply after event switch/close is ignored by request ID.
    void request<unknown>('/activities/' + activity.id + '/members', token)
      .then(rows => {
        if (!current324()) return;
        const ok = Array.isArray(rows);
        setRosterDirectory(ok ? rows : null);
        setRosterNamesAvailable(ok);
      })
      .catch(() => {
        if (!current324()) return;
        setRosterDirectory(null);
        setRosterNamesAvailable(false);
      });
    try {
      // Station availability and participant attendance are separate features:
      // failure of one endpoint must not hide successful data from the other.
      const [attendeeResult, stationResult] = await Promise.allSettled([
        request<Attendee[]>('/activities/' + activity.id + '/attendance', token),
        request<Station[]>('/stations', token),
      ]);
      if (!current324()) return;
      const attendanceOk = attendeeResult.status === 'fulfilled' && Array.isArray(attendeeResult.value);
      const stationsOk = stationResult.status === 'fulfilled' && Array.isArray(stationResult.value);
      setAttendance(attendanceOk ? attendeeResult.value : []);
      setAttendanceLoaded(attendanceOk);
      setStations(stationsOk ? stationResult.value : []);
      setStationsLoaded(stationsOk);
      if (!attendanceOk || !stationsOk) {
        setError('Some event details could not load. Refresh attendance / stations to retry.');
      }
    } finally { if (current324()) setLoadingDetails(false); }
  }

  // v324: on a token/foreground change, old reads are already invalidated by
  // the render epoch. Refresh the current selection using the new scope.
  useEffect(()=>{
    detailsRequestId.current+=1;
    detailsEpoch324.current=-1;
    setAttendance([]);setStations([]);setAttendanceLoaded(false);setStationsLoaded(false);
    setRosterDirectory(null);setRosterNamesAvailable(false);setLoadingDetails(false);
    setCheckInNotice('');
    const activity=stateContext310.current.selected;
    if(isForeground&&activity)void showDetails(activity);
  },[token,accountId,isForeground]);

  // Organizer Navigation v29.0: one close path also invalidates in-flight roster requests.
  function closeManagement() {
    detailsRequestId.current += 1;
    detailsEpoch324.current=-1;
    statePrompt310.current=null;
    pendingArrivalRef.current = null;
    setCheckInNotice('');
    setSelectedId(null);
    setAttendance([]); setStations([]);
    setAttendanceLoaded(false); setStationsLoaded(false);
    setRosterDirectory(null); setRosterNamesAvailable(false);
    setLoadingDetails(false); setAttendanceView('active');
    setRosterQuery(''); setRosterLimit(12);
    setShowRoster(false); setShowStations(false); setShowEventActions(false);
  }

  async function save() {
    if (!draft) return;
    await run(async () => {
      if (!timeInputs) throw new Error('Date/time fields are unavailable. Reopen the editor.');
      // Only transform at submission: incomplete typing never corrupts the
      // stored event timestamp or its PostgreSQL microsecond precision.
      const normalized: Draft = {
        ...draft,
        startAt: resolveLocalTime(timeInputs.startAt, draft.startAt, 'Start'),
        endAt: resolveLocalTime(timeInputs.endAt, draft.endAt, 'End'),
        ...(draft.attendanceEnabled ? {
          checkInOpensAt: resolveLocalTime(timeInputs.checkInOpensAt, draft.checkInOpensAt, 'Check-in opens'),
          checkInClosesAt: resolveLocalTime(timeInputs.checkInClosesAt, draft.checkInClosesAt, 'Check-in closes'),
        } : {}),
      };
      // Publish-time validation remains authoritative. Keep errors beside the
      // wizard buttons so the organizer can correct them without hunting at
      // the top of the long Organize tab.
      let payload: ReturnType<typeof validateActivityDraft>;
      try {
        payload = validateActivityDraft(normalized, editing);
      } catch (reason) {
        setWizardError(reason instanceof Error ? reason.message : 'Check your activity details.');
        throw reason;
      }
      const currentConflicts=findOrganizerScheduleConflicts52(
        payload.start_at,payload.end_at,joinedSchedules,organized,editing?.id??null);
      // Explicit acknowledgement only. Never silently treat a missing schedule
      // feed as proof that there are no clashes.
      if((!scheduleSourcesReady||currentConflicts.length>0)&&!scheduleAcknowledged){
        setWizardError('Review the schedule warning and acknowledge it before publishing.');
        return;
      }
      const path = editing ? '/activities/' + editing.id : '/activities';
      const saved = await request<ManagedActivity>(path, token, editing ? 'PUT' : 'POST', payload);
      // Persist server-confirmed changes locally before any follow-up fetch.
      // A temporary discovery-network error must not invite a duplicate publish.
      draftWriteSuppressedRef.current=true;
      draftSnapshotRef.current=null;
      // A read started before this confirmed mutation must not undo it.
      organizedReads315.current.begin();
      setScheduleAcknowledged(false);
      setOrganized(previous => [saved, ...previous.filter(item => item.id !== saved.id)]
        .sort((left, right) => left.start_at.localeCompare(right.start_at)));
      setRecoverableDraft(null);
      openEditor(null); setEditing(null);
      try{
        await organizerDraftStore54.clear(accountId);
        setDraftStorageNotice('');
      }catch{
        setDraftStorageNotice('Event saved, but an old local draft may remain on this device.');
      }
      Alert.alert('Saved', editing ? 'Activity updated.' : 'Your activity is published.');
      await onSaved(saved, true);
    });
  }

  function changeState(status: 'COMPLETED' | 'CANCELLED') {
    if (!selected || selected.status!=='ACTIVE' || !isForeground ||
        actionInFlight.current || statePrompt310.current) return;
    const activityId=selected.id, requestId=detailsRequestId.current;
    const prompt={};statePrompt310.current=prompt;
    const clearPrompt=()=>{if(statePrompt310.current===prompt)statePrompt310.current=null;};
    const sameSession=()=>stateContext310.current.token===token&&
      stateContext310.current.accountId===accountId&&stateContext310.current.isForeground;
    const sameView=()=>sameSession()&&detailsRequestId.current===requestId&&
      stateContext310.current.selected?.id===activityId;
    Alert.alert(status === 'CANCELLED' ? 'Cancel activity?' : 'Complete activity?',
      status === 'CANCELLED' ? 'Registration and chat access stop immediately.' :
        'Registration, check-in and event chat access stop.',
      [{ text: 'Keep activity', style: 'cancel', onPress:clearPrompt },
        { text: 'Confirm', style: 'destructive', onPress: () => {
          if(statePrompt310.current!==prompt||!sameView()||actionInFlight.current||
             stateContext310.current.selected?.status!=='ACTIVE'){clearPrompt();return;}
          clearPrompt();
          void run(async () => {
            await request('/activities/' + activityId + '/state', token, 'PATCH', { status });
            if(!sameSession())return;
            // Preserve other current event fields; never reopen a departed view.
            const changed:ManagedActivity={...selected,status,registration_open:false};
            organizedReads315.current.begin();
            setScheduleAcknowledged(false);
            setOrganized(previous=>previous.map(item=>item.id===activityId?{...item,status,registration_open:false}:item));
            await onSaved(changed,false);
            if(sameView())await showDetails(changed);
          });
        } }],
      {cancelable:true,onDismiss:clearPrompt});
  }

  function confirmArrival(person: Attendee) {
    // Organizer Quick Check-in v35.0: two deliberate taps, never a bulk check-in.
    // Both before the confirmation and after the user's decision, validate the
    // real check-in window, participant state and currently selected event.
    const activity = selected;
    if (!activity || !canConfirmArrival(activity, person, Date.now()) ||
        actionInFlight.current || pendingArrivalRef.current) return;
    const ticket=captureManagement314(activity.id);
    if(!currentManagement314(ticket)||!latestRoster314.current.attendanceLoaded)return;
    const requestId = detailsRequestId.current;
    const confirmation = { activityId: activity.id, userId: person.user_id, requestId };
    pendingArrivalRef.current = confirmation;
    const clearPrompt = () => {
      if (pendingArrivalRef.current === confirmation) pendingArrivalRef.current = null;
    };
    // Include the short ID even with a display name to distinguish namesakes.
    const name = rosterDisplayName(person.user_id, rosterNames);
    const label = name ? `${name} (${person.user_id.slice(0, 8)}…)` :
      `participant ${person.user_id.slice(0, 8)}…`;
    Alert.alert('Confirm arrival?', `Is ${label} physically present? This action is recorded.`,
      [{ text: 'Not yet', style: 'cancel', onPress: clearPrompt },
        { text: 'Confirm arrival', onPress: () => {
          const roster=latestRoster314.current;
          const latestPerson=roster.attendance.find(row=>row.user_id===person.user_id);
          if (pendingArrivalRef.current !== confirmation ||
              detailsRequestId.current !== requestId || !currentManagement314(ticket) ||
              !roster.attendanceLoaded || !canConfirmArrival(stateContext310.current.selected, latestPerson, Date.now()) || actionInFlight.current) {
            clearPrompt();
            return;
          }
          setCheckInNotice('');
          void run(async () => {
            await request('/activities/' + activity.id + '/attendance/' + person.user_id, token, 'POST');
            // A closed/switching panel must not reopen the old event.
            if (!currentManagement314(ticket)) return;
            setCheckInNotice(`Arrival recorded for ${label}.`);
            await showDetails(stateContext310.current.selected!);
          },()=>currentManagement314(ticket)).finally(clearPrompt);
        } }],
      { cancelable: true, onDismiss: clearPrompt });
  }

  async function assignStation(station: Station) {
    if (!selected) return;
    const activityId=selected.id,ticket=captureManagement314(activityId);
    const current=latestRoster314.current;
    const latestStation=current.stations.find(row=>row.id===station.id);
    if(!currentManagement314(ticket)||!stateContext310.current.selected?.attendance_enabled||
       !current.stationsLoaded||!latestStation||(!latestStation.available&&latestStation.activity_id!==activityId))return;
    await run(async () => {
      await request('/stations/' + station.id + '/assignment', token, 'PUT', { activity_id: activityId });
      if(!currentManagement314(ticket))return;
      Alert.alert('Station assigned', 'Check the station screen confirms the correct event before scans.');
      await showDetails(stateContext310.current.selected!);
    },()=>currentManagement314(ticket));
  }

  const canCheckIn = organizerCheckInOpen(selected, clock);

  return <View style={styles.section}>
    <Text style={styles.heading}>Organize activities</Text>
    <Text style={styles.hint}>Create campus events and manage attendance from your phone.</Text>
    <View style={styles.organizerActions}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={draft ? 'Close activity editor' : 'Create activity'}
        disabled={busy} style={styles.createButton} onPress={startNewActivity}>
        <Text style={styles.createButtonText}>{draft ? '✕ Close editor' : '+ Create activity'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh my events"
        disabled={busy} style={styles.refreshButton} onPress={() => void run(refreshOrganized)}>
        <Text style={styles.refreshButtonText}>↻ Refresh</Text>
      </Pressable>
    </View>
    {!!error && <Text style={styles.error}>{error}</Text>}
    {busy && <ActivityIndicator color={NIGHT334.accent} />}
    {selected && <View style={styles.editor}>
      <View style={styles.managementHeader}>
        <Text accessibilityRole="header" style={[styles.heading, styles.managementTitle]}>
          Manage: {selected.title}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close management"
          onPress={closeManagement} style={styles.managementClose}>
          <Text style={styles.managementCloseText}>✕ Close</Text>
        </Pressable>
      </View>
      <View style={styles.managementMeta}>
        <Text style={styles.managementStatus}>Status: {selected.status}</Text>
        <Text style={styles.managementMetaText} numberOfLines={1}>📍 {selected.location_name}</Text>
        <Text style={styles.managementMetaText} numberOfLines={1}>🗓 {displayEventTime(selected.start_at)}</Text>
      </View>
      {onOpenMessages && canOpenOrganizerChat(selected, clock) &&
        <Pressable accessibilityRole="button" accessibilityLabel={`Open group chat for ${selected.title}`}
          style={styles.hubChatShortcut} onPress={() => onOpenMessages(selected)}>
          <Text style={styles.hubChatShortcutText}>💬 Open group chat</Text>
        </Pressable>}
      {selected.status === 'ACTIVE' && <>
        <Pressable accessibilityRole="button" accessibilityLabel="Toggle event actions"
          accessibilityState={{ expanded: showEventActions }}
          onPress={() => setShowEventActions(previous => !previous)} style={styles.managementDisclosure}>
          <Text style={styles.managementDisclosureText}>Event actions</Text>
          <Text style={styles.managementChevron}>{showEventActions ? '⌃' : '⌄'}</Text>
        </Pressable>
        {showEventActions && <View style={styles.managementActions}>
          <Text style={styles.hint}>These actions change the event for everyone. Confirm to continue.</Text>
          <View style={styles.row}>
            <Button title="Complete" disabled={busy} onPress={() => changeState('COMPLETED')} />
            <Button title="Cancel" color="#aa3333" disabled={busy} onPress={() => changeState('CANCELLED')} />
          </View>
        </View>}
      </>}
      {loadingDetails && <ActivityIndicator color={NIGHT334.accent} />}
      <Text style={styles.label}>Attendance</Text>
      {attendanceLoaded && <>
        <View style={styles.attendanceSummary}>
          <View style={styles.attendanceMetric}>
            <Text style={styles.attendanceMetricValue}>{attendanceSummary.active}</Text>
            <Text style={styles.attendanceMetricLabel}>Active</Text>
          </View>
          <View style={styles.attendanceMetric}>
            <Text style={styles.attendanceMetricValue}>{attendanceSummary.awaiting}</Text>
            <Text style={styles.attendanceMetricLabel}>Awaiting</Text>
          </View>
          <View style={styles.attendanceMetric}>
            <Text style={styles.attendanceMetricValue}>{attendanceSummary.checkedIn}</Text>
            <Text style={styles.attendanceMetricLabel}>Checked in</Text>
          </View>
          <View style={styles.attendanceMetric}>
            <Text style={styles.attendanceMetricValue}>{attendanceSummary.left}</Text>
            <Text style={styles.attendanceMetricLabel}>Left</Text>
          </View>
        </View>
        <Text style={styles.hint}>Counts show registration records, not free spaces or capacity.</Text>
        {canCheckIn && <View style={styles.quickCheckInSummary}>
          <View style={styles.quickCheckInHeading}>
            <Text style={styles.quickCheckInTitle}>✓ Arrival check-in</Text>
            <Text style={styles.quickCheckInCount}>{arrivalProgress.checkedIn} / {arrivalProgress.total} checked in</Text>
          </View>
          <View style={styles.quickProgressTrack}>
            <View style={[styles.quickProgressFill,
              { width: `${arrivalProgress.percent}%` as `${number}%` }]} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Review waiting arrivals"
            style={styles.quickWaitingButton}
            onPress={() => { setShowRoster(true); setAttendanceView('awaiting'); setRosterLimit(12); setRosterQuery(''); }}>
            <Text style={styles.quickWaitingButtonText}>
              Review waiting arrivals · {arrivalProgress.awaiting}
            </Text>
          </Pressable>
        </View>}
      </>}
      {!!checkInNotice && <Text accessibilityLiveRegion="polite" style={styles.quickSuccess}>
        ✓ {checkInNotice}
      </Text>}
      {!!error && attendanceLoaded && <Text style={styles.error}>{error}</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Toggle participant list"
        accessibilityState={{ expanded: showRoster }}
        onPress={() => setShowRoster(previous => !previous)} style={styles.managementDisclosure}>
        <Text style={styles.managementDisclosureText}>
          {showRoster ? 'Hide participants' : canCheckIn ? 'Review arrivals' : 'View participants'}
          {attendanceLoaded ? ` · ${attendanceSummary.active} active` : ''}
        </Text>
        <Text style={styles.managementChevron}>{showRoster ? '⌃' : '⌄'}</Text>
      </Pressable>
      {showRoster && attendanceLoaded && <>
        <View style={styles.rosterSearchRow}>
          <TextInput accessibilityLabel="Search participant name or ID"
            placeholder="Search name or participant ID"
            style={styles.rosterSearchInput} value={rosterQuery}
            autoCapitalize="none" autoCorrect={false} maxLength={80}
            onChangeText={value => { setRosterQuery(value); setRosterLimit(12); }} placeholderTextColor={NIGHT334.muted} />
          {!!rosterQuery && <Pressable accessibilityRole="button"
            accessibilityLabel="Clear participant search"
            onPress={() => { setRosterQuery(''); setRosterLimit(12); }}
            style={styles.rosterSearchClear}>
            <Text style={styles.rosterSearchClearText}>✕</Text>
          </Pressable>}
        </View>
        <Text style={styles.hint}>
          {rosterNamesAvailable
            ? 'Search confirmed member names or participant IDs.'
            : 'Names unavailable for this event; participant IDs are shown.'}
        </Text>
        {rosterNamesAvailable && Object.keys(rosterNames).length === 0 &&
          <Text style={styles.hint}>No verified participant names in the current directory.</Text>}
        <View style={styles.attendanceFilters}>
          {([
            ['active', 'Active'],
            ['awaiting', 'Awaiting'],
            ['checked_in', 'Checked in'],
            ['left', 'Left'],
            ['all', 'All'],
          ] as const).map(([view, label]) => (
            <Pressable key={view} accessibilityRole="button"
              accessibilityLabel={`Show ${label.toLowerCase()} participants`}
              accessibilityState={{ selected: attendanceView === view }}
              onPress={() => { setAttendanceView(view); setRosterLimit(12); }}
              style={[styles.attendanceFilter, attendanceView === view && styles.attendanceFilterActive]}>
              <Text style={[styles.attendanceFilterText,
                attendanceView === view && styles.attendanceFilterTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.rosterCount}>
          Showing {visibleAttendance.length} of {matchedRoster.matches.length}
          {matchedRoster.matches.length === 1 ? ' participant' : ' participants'}
          {rosterQuery.trim() ? ` matching search · ${matchedRoster.totalInView} in this view` : ''}
        </Text>
        {matchedRoster.matches.length === 0 &&
          <Text style={styles.hint}>{rosterQuery.trim() ? 'No matching participants.' :
            attendanceView === 'awaiting' ? 'No one waiting for check-in.' : 'No participants in this view.'}</Text>}
        {visibleAttendance.map(person => <View key={person.user_id}
          style={[styles.item, canConfirmArrival(selected, person, clock) && styles.quickPendingCard]}>
          <View style={styles.quickParticipantHeading}>
            <Text style={styles.rosterPersonName}>
              {rosterDisplayName(person.user_id, rosterNames) ?? `Participant: ${person.user_id.slice(0, 8)}…`}
            </Text>
            {canConfirmArrival(selected, person, clock) &&
              <Text style={styles.quickWaitingBadge}>Awaiting</Text>}
          </View>
          {!!rosterDisplayName(person.user_id, rosterNames) &&
            <Text style={styles.hint}>ID: {person.user_id.slice(0, 8)}…</Text>}
          <Text style={styles.hint}>{person.left_at ? 'Left activity' :
            person.attendance_status === 'CHECKED_IN' ? 'Checked in via ' + person.check_in_method : 'Joined · not confirmed'}</Text>
          {person.checked_in_at && <Text style={styles.hint}>Arrival: {displayEventTime(person.checked_in_at)}</Text>}
          {person.left_at === null && person.attendance_status === 'JOINED' && canCheckIn &&
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Manually confirm arrival for ${rosterDisplayName(person.user_id, rosterNames) ??
                person.user_id.slice(0, 8)}`}
              disabled={busy || loadingDetails}
              style={[styles.quickConfirmButton, (busy || loadingDetails) && styles.organizedActionDisabled]}
              onPress={() => confirmArrival(person)}>
              <Text style={styles.quickConfirmText}>✓ Confirm present</Text>
            </Pressable>}
          {isForeground&&validRevision306(person.attendance_revision)&&
            <AttendanceCorrection306 key={accountId+':'+selected.id+':'+person.user_id+':'+person.attendance_revision}
              activityId={selected.id} userId={person.user_id} token={token}
              revision={person.attendance_revision} status={person.attendance_status}
              disabled={busy||loadingDetails}
              canCorrect={person.left_at===null&&(person.attendance_status==='CHECKED_IN'||canConfirmArrival(selected,person,clock))}
              canConfirmNow={()=>canConfirmArrival(selected,person,Date.now())}
              request={request} onChanged={()=>{void showDetails(selected);}}/>}
          {!validRevision306(person.attendance_revision)&&
            <Text style={styles.hint}>Correction history unavailable on this server version.</Text>}
        </View>)}
        {visibleAttendance.length < matchedRoster.matches.length &&
          <Pressable accessibilityRole="button" accessibilityLabel="Show more participants"
            onPress={() => setRosterLimit(current => current + 12)}
            style={styles.rosterLoadMore}>
            <Text style={styles.rosterLoadMoreText}>Show more participants</Text>
          </Pressable>}
      </>}
      {!loadingDetails && !attendanceLoaded &&
        <Text style={styles.hint}>Attendance unavailable. Refresh attendance / stations to retry.</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh attendance / stations"
        disabled={busy || loadingDetails} style={styles.managementRefresh}
        onPress={() => { void showDetails(selected); }}>
        <Text style={styles.managementRefreshText}>↻ Refresh attendance / stations</Text>
      </Pressable>
      {selected.attendance_enabled && <View style={styles.managementStations}>
        <Pressable accessibilityRole="button" accessibilityLabel="Toggle RFID stations"
          accessibilityState={{ expanded: showStations }}
          onPress={() => setShowStations(previous => !previous)}
          style={styles.managementDisclosure}>
          <Text style={styles.managementDisclosureText}>RFID stations</Text>
          <Text style={styles.managementChevron}>{showStations ? '⌃' : '⌄'}</Text>
        </Pressable>
        {showStations && <>
        {!loadingDetails && !stationsLoaded &&
          <Text style={styles.hint}>Station status unavailable. Refresh to retry.</Text>}
        {stationsLoaded && stations.length === 0 &&
          <Text style={styles.hint}>No enabled stations are configured.</Text>}
        {stations.map(station => <View key={station.id} style={styles.item}>
          <Text style={styles.stationTitle306}>{station.label}</Text>
          <Text style={styles.stationStatus306}>{stationLabel306(station.last_seen,clock)}</Text>
          {typeof station.last_seen==='string'&&Number.isFinite(Date.parse(station.last_seen))&&
            <Text style={styles.hint}>Last seen: {displayEventTime(station.last_seen)} · Refresh for latest status</Text>}
          <Text style={styles.hint}>{station.activity_id === selected.id ? 'Assigned to this event' :
            station.available ? 'Available' : 'In use by another activity'}</Text>
          {selected.status === 'ACTIVE' && (station.available || station.activity_id === selected.id) &&
            <Button title={station.activity_id === selected.id ? 'Reconfirm assignment' : 'Assign station'}
              disabled={busy} onPress={() => void assignStation(station)} />}
        </View>)}
        </>}
      </View>}
    </View>}
    {!!draftStorageNotice&&<Text style={styles.draftStorageWarning}>{draftStorageNotice}</Text>}
    {!draft&&recoverableDraft&&<View style={styles.draftRecovery}>
      <Text style={styles.draftRecoveryTitle}>📝 Unfinished event saved on this device</Text>
      <Text style={styles.draftRecoveryInfo} numberOfLines={2}>
        {recoverableDraft.draft.title.trim()||'Untitled activity'} ·
        {' '}Step {recoverableDraft.step+1} of 3
        {recoverableDraft.editingId?' · Edit draft':' · New event'}
      </Text>
      <Text style={styles.draftRecoveryInfo}>
        Private to this account and this device. Nothing is published.
      </Text>
      <View style={styles.draftActions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Resume saved event draft"
          onPress={resumeOrganizerDraft54} style={styles.draftPrimaryButton}>
          <Text style={styles.draftPrimaryText}>Resume draft</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Discard saved event draft"
          onPress={confirmDiscardOrganizerDraft54} style={styles.draftSecondaryButton}>
          <Text style={styles.draftSecondaryText}>Discard</Text>
        </Pressable>
      </View>
    </View>}
    {draft && <View style={styles.editor}>
      <View style={styles.wizardBanner111}>
        <View pointerEvents="none" style={styles.wizardOrbit111}/>
        <View pointerEvents="none" style={styles.wizardOrbitInner111}/>
        <View style={styles.wizardBannerEyebrow111}>
          <Text style={styles.wizardBannerEyebrowText111}>ACTIVITYMAP  /  ORGANIZE</Text>
          <Text style={styles.wizardBannerSpark111}>✦</Text>
        </View>
        <Text style={styles.wizardBannerTitle111}>
          {editing?'Make it even better.':'Bring people together.'}
        </Text>
        <Text style={styles.wizardBannerCaption111}>
          {editing?'Update your activity in three easy steps.':
            'Plan your next experience in three easy steps.'}
        </Text>
        <View accessible accessibilityRole="progressbar"
          accessibilityLabel="Activity creation progress"
          accessibilityValue={{min:1,max:3,now:wizardStep+1}}
          style={styles.wizardProgressTrack111}>
          <View style={[styles.wizardProgressFill111,
            {width:wizardStep===0?'33%':wizardStep===1?'66%':'100%'}]}/>
        </View>
      </View>
      <View style={styles.editorTop}>
        <Text style={styles.heading}>{editing ? 'Edit activity' : 'Create new activity'}</Text>
        <Text style={styles.hint}>Step {wizardStep + 1} of 3 · {ORGANIZER_STEPS[wizardStep]}</Text>
        <Text style={draftSaveStatus==='error'?styles.draftStorageWarning:styles.draftSaveHint}>
          {draftSaveStatus==='saved'?'✓ Draft saved privately on this device':
            draftSaveStatus==='error'?'⚠ Autosave failed; try Save & close':
            '◷ Autosaving draft on this device…'}
        </Text>
        <View style={styles.draftActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Save event draft and close editor"
            disabled={busy} onPress={()=>{void saveAndCloseOrganizerDraft54();}}
            style={styles.draftSecondaryButton}>
            <Text style={styles.draftSecondaryText}>Save & close</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Discard current event draft"
            disabled={busy} onPress={confirmDiscardOrganizerDraft54}
            style={styles.draftSecondaryButton}>
            <Text style={styles.draftSecondaryText}>Discard</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.stepTrack}>
        {ORGANIZER_STEPS.map((name, index) => <View key={name}
          accessibilityLabel={`Step ${index+1}: ${name}`}
          style={[styles.stepItem, index <= wizardStep && styles.stepItemActive,
            index===wizardStep&&styles.stepItemCurrent111]}>
          <View style={[styles.stepNumber111,index<=wizardStep&&styles.stepNumberActive111]}>
            <Text style={[styles.stepNumberText111,index<=wizardStep&&styles.stepNumberTextActive111]}>
              {index<wizardStep?'✓':String(index+1)}
            </Text>
          </View>
          <Text style={[styles.stepText, index <= wizardStep && styles.stepTextActive]}
            numberOfLines={2}>{name}</Text>
        </View>)}
      </View>

      {wizardStep === 0 && <View style={styles.editorSection}>
        <Text style={styles.formSectionEyebrow111}>01 / THE IDEA</Text>
        <Text style={styles.formSectionTitle}>Tell people what you are planning</Text>
        <Text style={styles.hint}>Make the title clear, so students know what they are joining.</Text>
        <Text style={styles.label}>Activity title *</Text>
        <TextInput accessibilityLabel="Activity title" style={styles.input}
          placeholder="e.g. Weekend lacrosse practice" value={draft.title} maxLength={120}
          onChangeText={value => change('title', value)} placeholderTextColor={NIGHT334.muted} />
        <Text style={styles.counter}>{remainingCharacters(draft.title, 120)} characters left</Text>

        <Text style={styles.label}>Category *</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Choose activity category"
          accessibilityState={{expanded:categoryPickerOpen}}
          onPress={()=>setCategoryPickerOpen(open=>!open)} style={styles.categoryPickerSummary}>
          <View style={[styles.categoryIcon111,{backgroundColor:activityCategoryVisual108(draft.category).tint}]}>
            <Text style={styles.categoryEmoji111}>{activityCategoryVisual108(draft.category).symbol}</Text>
          </View>
          <Text style={styles.categoryText} numberOfLines={2}>{draft.category.trim()||'Choose a category'}</Text>
          <Text style={styles.categoryArrow111}>{categoryPickerOpen?'⌃':'⌄'}</Text>
        </Pressable>
        {categoryPickerOpen && <View style={styles.categoryPickerBody}>
          <View style={styles.categoryOptions}>
            {ACTIVITY_CATEGORIES340.map(option =>
              <Pressable key={option} accessibilityRole="button"
                accessibilityLabel={`Choose ${option} category`}
                accessibilityState={{selected:!customCategoryOpen&&draft.category.trim().toLowerCase()===option.toLowerCase()}}
                style={[styles.categoryOption,
                  !customCategoryOpen&&draft.category.trim().toLowerCase()===option.toLowerCase()&&styles.categoryOptionSelected]}
                onPress={()=>{change('category',option);setCustomCategoryOpen(false);setCategoryPickerOpen(false);}}>
                <View style={[styles.categoryIcon111,{backgroundColor:activityCategoryVisual108(option).tint}]}>
                  <Text style={styles.categoryEmoji111}>{activityCategoryVisual108(option).symbol}</Text>
                </View>
                <Text style={styles.categoryText}>{option}</Text>
              </Pressable>)}
            <Pressable accessibilityRole="button" accessibilityLabel="Use a custom category"
              accessibilityState={{selected:customCategoryOpen}}
              style={[styles.categoryOption,customCategoryOpen&&styles.categoryOptionSelected]}
              onPress={()=>setCustomCategoryOpen(true)}>
              <Text style={styles.categoryText}>＋ Custom category</Text>
            </Pressable>
          </View>
          {customCategoryOpen && <View style={styles.categoryPickerBody}>
            <TextInput accessibilityLabel="Activity category" style={styles.input}
              placeholder="e.g. Photography" placeholderTextColor={NIGHT334.muted} value={draft.category} maxLength={60}
              onChangeText={value => change('category', value)} />
            <Pressable accessibilityRole="button" accessibilityLabel="Done choosing category"
              disabled={!draft.category.trim()} accessibilityState={{disabled:!draft.category.trim()}}
              style={styles.categoryPickerDone} onPress={()=>setCategoryPickerOpen(false)}>
              <Text style={styles.categoryTextSelected}>Done</Text>
            </Pressable>
          </View>}
        </View>}

        <Text style={styles.label}>Description</Text>
        <TextInput accessibilityLabel="Activity description" style={[styles.input, styles.descriptionInput]}
          placeholder="What will happen? What should participants bring?"
          value={draft.description} multiline textAlignVertical="top"
          maxLength={3000} onChangeText={value => change('description', value)} placeholderTextColor={NIGHT334.muted} />
        <Text style={styles.counter}>{remainingCharacters(draft.description, 3000)} characters left</Text>
      </View>}

      {wizardStep === 1 && <View style={styles.editorSection}>
        <Text style={styles.formSectionEyebrow111}>02 / THE PLAN</Text>
        <Text style={styles.formSectionTitle}>When and where?</Text>
        <Text style={styles.label}>Location name *</Text>
        <TextInput accessibilityLabel="Activity location name" style={styles.input}
          placeholder="e.g. Sejong University sports field" value={draft.locationName}
          onChangeText={value => change('locationName', value)} maxLength={200} placeholderTextColor={NIGHT334.muted} />
        <Text style={styles.hint}>Tap the map to place your event pin. The initial marker is at Sejong University; move it to your actual venue.</Text>
        <MapView provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={styles.map} mapType={Platform.OS === 'android' && TILE_URL ? 'none' : 'standard'}
          key={editing?.id ?? 'new'}
          initialRegion={{
            latitude: coordinate?.latitude ?? 37.5503, longitude: coordinate?.longitude ?? 127.0731,
            latitudeDelta: 0.02, longitudeDelta: 0.02,
          }}
          onPress={event => {
            const { latitude, longitude } = event.nativeEvent.coordinate;
            if(!validCoordinatePair313(latitude,longitude))return;
            setDraft(previous=>previous?{...previous,latitude:String(latitude),longitude:String(longitude)}:previous);
          }}>
          {TILE_URL && <UrlTile urlTemplate={TILE_URL} tileSize={256} />}
          {validCoordinate && coordinate && <Marker coordinate={coordinate} />}
        </MapView>
        {TILE_URL && <Text style={styles.hint}>© OpenStreetMap contributors · Map tiles by configured provider</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="Show coordinate fields"
          onPress={() => setShowCoordinates(value => !value)} style={styles.linkButton}>
          <Text style={styles.linkText}>{showCoordinates ? 'Hide coordinates' : 'Enter coordinates manually'}</Text>
        </Pressable>
        {showCoordinates && <View style={styles.row}>
          <TextInput style={[styles.input, styles.half]} placeholder="Latitude"
            accessibilityLabel="Latitude" keyboardType="numbers-and-punctuation"
            value={draft.latitude} onChangeText={value => change('latitude', value)} placeholderTextColor={NIGHT334.muted} />
          <TextInput style={[styles.input, styles.half]} placeholder="Longitude"
            accessibilityLabel="Longitude" keyboardType="numbers-and-punctuation"
            value={draft.longitude} onChangeText={value => change('longitude', value)} placeholderTextColor={NIGHT334.muted} />
        </View>}
        {!validCoordinate&&<Text accessibilityLiveRegion="polite" style={styles.hint}>Choose a valid map location or enter latitude and longitude.</Text>}

        {!editing && <Pressable accessibilityRole="button"
          accessibilityLabel="Quick test: event starts in 10 min"
          disabled={busy} style={styles.demoButton}
          onPress={() => openEditor(withDemoSchedule(draft), false)}>
          <Text style={styles.demoButtonText}>⚡ Quick test: event starts in 10 min</Text>
        </Pressable>}
        <Text style={styles.hint}>Use your local time (DD.MM.YYYY and HH:mm). Events must start within the next 14 days.</Text>
        {renderTimeInput('startAt', 'Starts')}
        {renderTimeInput('endAt', 'Ends')}
      </View>}

      {wizardStep === 2 && <View style={styles.editorSection}>
        <Text style={styles.formSectionEyebrow111}>03 / READY TO GO</Text>
        <Text style={styles.formSectionTitle}>Final settings and review</Text>
        <Text style={styles.label}>Capacity</Text>
        <TextInput accessibilityLabel="Event capacity" style={styles.input}
          placeholder="Leave blank for unlimited" value={draft.capacity}
          keyboardType="number-pad" onChangeText={value => change('capacity', value)} placeholderTextColor={NIGHT334.muted} />
        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.label}>Registration open</Text>
            <Text style={styles.hint}>People can join until registration closes or the event ends.</Text>
          </View>
          <Switch accessibilityLabel="Registration open" value={draft.registrationOpen}
            onValueChange={value => change('registrationOpen', value)} />
        </View>
        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.label}>Enable attendance check-in</Text>
            <Text style={styles.hint}>Optional RFID or manual arrival confirmation.</Text>
          </View>
          <Switch accessibilityLabel="Enable attendance check-in" value={draft.attendanceEnabled}
            onValueChange={toggleAttendance} />
        </View>
        {draft.attendanceEnabled && <>
          <Text style={styles.hint}>Check-in can run from 15 minutes before until 30 minutes after the start, ending no later than the event.</Text>
          {renderTimeInput('checkInOpensAt', 'Check-in opens')}
          {renderTimeInput('checkInClosesAt', 'Check-in closes')}
        </>}
        <View style={styles.reviewCard}>
          <Text style={styles.reviewEyebrow111}>HOW OTHERS WILL SEE IT</Text>
          <Text style={styles.reviewHeading}>Preview before publishing</Text>
          <OrganizerPublicPreview53 draft={draft}
            startAt={reviewSchedule?.start??null}
            endAt={reviewSchedule?.end??null}
            editing={editing} now={clock}/>
        </View>
        <View style={[styles.scheduleReview,
          needsScheduleAcknowledgement&&styles.scheduleReviewWarning]}>
          <Text style={styles.scheduleReviewTitle}>Schedule check · ActivityMap only</Text>
          {joinedSchedulesFailed||organizedLoadFailed ?
            <Text style={styles.scheduleReviewWarningText}>
              ⚠ Could not verify every confirmed activity. Your schedule may overlap.
            </Text> : !scheduleSourcesReady ?
            <Text style={styles.hint}>
              Checking your joined and organized activities…
            </Text> : !reviewSchedule ?
            <Text style={styles.scheduleReviewWarningText}>
              Check your event start and end times before publishing.
            </Text> : reviewConflicts.length===0 ?
            <Text style={styles.scheduleReviewOkay}>
              ✓ No overlap with your loaded confirmed ActivityMap activities.
            </Text> : <>
            <Text style={styles.scheduleReviewWarningText}>
              ⚠ {reviewConflicts.length} confirmed {reviewConflicts.length===1?'activity overlaps':'activities overlap'} this time:
            </Text>
            {reviewConflicts.slice(0,4).map(item=><View key={item.id} style={styles.conflictItem}>
              <Text numberOfLines={2} style={styles.conflictItemTitle}>{item.title||'Untitled activity'}</Text>
              <Text style={styles.conflictItemMeta}>
                {item.source==='joined'?'Joined':'Organizing'} · {displayEventTime(item.start_at)}
              </Text>
            </View>)}
            {reviewConflicts.length>4&&<Text style={styles.hint}>
              +{reviewConflicts.length-4} more overlapping activities
            </Text>}
          </>}
          <Text style={styles.reviewNote}>
            Saved ★ plans and external calendars aren't checked. This warning won't block
            publication if you explicitly choose to proceed.
          </Text>
          {needsScheduleAcknowledgement && <Pressable accessibilityRole="checkbox"
            accessibilityLabel="Acknowledge schedule warning"
            accessibilityState={{checked:scheduleAcknowledged}}
            onPress={()=>{setScheduleAcknowledged(value=>!value);setWizardError('');}}
            style={styles.scheduleConfirm}>
            <Text style={styles.scheduleConfirmText}>
              {scheduleAcknowledged?'☑':'☐'} I understand the schedule warning and want to continue
            </Text>
          </Pressable>}
        </View>
      </View>}

      {!!wizardError && <Text style={styles.wizardError}>{wizardError}</Text>}
      <View style={styles.wizardButtons}>
        {wizardStep > 0 && <Pressable accessibilityRole="button" accessibilityLabel="Previous step"
          disabled={busy} style={styles.secondaryAction} onPress={previousWizardStep}>
          <Text style={styles.secondaryActionText}>‹ Back</Text>
        </Pressable>}
        {wizardStep < 2
          ? <Pressable accessibilityRole="button" accessibilityLabel="Next step"
              disabled={busy} style={styles.primaryAction} onPress={nextWizardStep}>
              <Text style={styles.primaryActionText}>Continue →</Text>
            </Pressable>
          : <Pressable accessibilityRole="button"
              accessibilityLabel={editing ? 'Save changes' : 'Publish activity'}
              disabled={busy} style={styles.primaryAction} onPress={() => void save()}>
              <Text style={styles.primaryActionText}>{editing ? 'Save changes' : 'Publish activity'}</Text>
            </Pressable>}
      </View>
      <Text style={styles.hint}>Draft changes stay on this screen until saved or discarded.</Text>
    </View>}
    {organizedLoaded && organized.length > 0 && <View style={styles.hubContainer}>
      <Text style={styles.hubHeading}>Organizer Hub</Text>
      <View style={styles.hubMetrics}>
        <View style={styles.hubMetric}>
          <Text style={styles.hubMetricValue}>{hubSummary.ongoing}</Text>
          <Text style={styles.hubMetricLabel}>Happening now</Text>
        </View>
        <View style={styles.hubMetric}>
          <Text style={styles.hubMetricValue}>{hubSummary.upcoming}</Text>
          <Text style={styles.hubMetricLabel}>Upcoming</Text>
        </View>
        <View style={styles.hubMetric}>
          <Text style={styles.hubMetricValue}>{hubSummary.history}</Text>
          <Text style={styles.hubMetricLabel}>Past / closed</Text>
        </View>
      </View>
      {primaryOrganized ? <View style={styles.hubSpotlight}>
        <Text style={styles.hubEyebrow}>
          {organizerCardState(primaryOrganized, clock).kind === 'ongoing' ? 'HAPPENING NOW' : 'NEXT EVENT'}
        </Text>
        <Text numberOfLines={2} style={styles.hubEventTitle}>{primaryOrganized.title}</Text>
        <Text numberOfLines={1} style={styles.organizedCardMeta}>📍 {primaryOrganized.location_name || 'Location not set'}</Text>
        <Text numberOfLines={1} style={styles.organizedCardMeta}>🗓 {displayEventTime(primaryOrganized.start_at)}</Text>
        <View style={styles.hubActions}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Manage next event: ${primaryOrganized.title}`}
            disabled={busy} style={[styles.organizedManageButton, busy && styles.organizedActionDisabled]}
            onPress={() => { onManagementOpen?.(); void showDetails(primaryOrganized); }}>
            <Text style={styles.organizedManageText}>Manage event</Text>
          </Pressable>
          {onOpenMessages && canOpenOrganizerChat(primaryOrganized, clock) &&
            <Pressable accessibilityRole="button" accessibilityLabel={`Open chat for next event: ${primaryOrganized.title}`}
              disabled={busy} style={[styles.organizedSecondaryButton, busy && styles.organizedActionDisabled]}
              onPress={() => onOpenMessages(primaryOrganized)}>
              <Text style={styles.organizedSecondaryText}>💬 Chat</Text>
            </Pressable>}
        </View>
      </View> : <Text style={styles.hint}>No active events to manage. Create an activity or review your history below.</Text>}
      <Text style={styles.hubNote}>Only your organized events are counted. Chat access is verified by the server.</Text>
    </View>}
    <Text style={styles.heading}>My organized events</Text>
    {!organizedLoaded ? <Text style={styles.hint}>
      {organizedLoadFailed ? 'Organized events unavailable. Tap Refresh to retry.' :
        'Loading your organized events…'}
    </Text> :
      organized.length === 0 ? <Text style={styles.hint}>No events yet. Create one above.</Text> :
      <View style={styles.organizedListControls}>
        <View style={styles.organizedSearchRow}>
          <Text style={styles.organizedSearchIcon}>⌕</Text>
          <TextInput accessibilityLabel="Search my organized events"
            placeholder="Search by name, category or place"
            style={styles.organizedSearchInput} value={organizedQuery} maxLength={120}
            autoCapitalize="none" autoCorrect={false} returnKeyType="search"
            onChangeText={value => { setOrganizedQuery(value); setOrganizedLimit(20); }} placeholderTextColor={NIGHT334.muted} />
          {!!organizedQuery && <Pressable accessibilityRole="button" accessibilityLabel="Clear organized event search"
            onPress={() => { setOrganizedQuery(''); setOrganizedLimit(20); }}
            style={styles.organizedClearSearch}>
            <Text style={styles.organizedClearSearchText}>✕</Text>
          </Pressable>}
        </View>
        <View style={styles.organizedFilterRow}>
          {([
            ['all', 'All'], ['active', 'Active'], ['history', 'Past / cancelled'],
          ] as const).map(([filter, label]) => <Pressable key={filter}
            accessibilityRole="button" accessibilityLabel={`Show ${label.toLowerCase()} organized events`}
            accessibilityState={{ selected: organizedFilter === filter }}
            onPress={() => { setOrganizedFilter(filter); setOrganizedLimit(20); }}
            style={[styles.organizedFilterChip, organizedFilter === filter && styles.organizedFilterChipActive]}>
            <Text style={[styles.organizedFilterText,
              organizedFilter === filter && styles.organizedFilterTextActive]}>{label}</Text>
          </Pressable>)}
        </View>
        <Text style={styles.organizedCount}>
          Showing {displayedOrganized.length} of {matchingOrganized.length} matching
          {matchingOrganized.length === 1 ? ' event' : ' events'} · {organized.length} total
        </Text>
        {matchingOrganized.length === 0 &&
          <View style={styles.organizedEmpty}>
            <Text style={styles.hint}>No matching events. Try another search or filter.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Reset organized event filters"
              onPress={() => { setOrganizedQuery(''); setOrganizedFilter('all'); setOrganizedLimit(20); }}
              style={styles.organizedReset}>
              <Text style={styles.organizedResetText}>Clear filters</Text>
            </Pressable>
          </View>}
      </View>}
    {displayedOrganized.map(activity => {
      // Organizer Cards v31.0: consistent compact cards across all list filters.
      const cardStatus = organizerCardState(activity, clock);
      const unreadLabel = organizerUnreadLabel(unreadByActivity[activity.id]);
      return <View key={activity.id} style={styles.organizedCard}>
        <View style={styles.organizedCardTop}>
          <Text style={styles.organizedCardTitle} numberOfLines={2}>{activity.title}</Text>
          <Text style={[styles.organizedStatus,
            (cardStatus.kind === 'upcoming' || cardStatus.kind === 'ongoing') && styles.organizedStatusActive,
            cardStatus.kind === 'cancelled' && styles.organizedStatusCancelled]}>
            {cardStatus.label}
          </Text>
        </View>
        <Text numberOfLines={1} style={styles.organizedCardMeta}>📍 {activity.location_name || 'Location not set'}</Text>
        <Text numberOfLines={1} style={styles.organizedCardMeta}>🗓 {displayEventTime(activity.start_at)}</Text>
        {!!unreadLabel && <Text style={styles.unreadNote}>{unreadLabel} group messages</Text>}
        <View style={styles.organizedCardActions}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Manage ${activity.title}`}
            disabled={busy} style={[styles.organizedManageButton, busy && styles.organizedActionDisabled]}
            onPress={() => { onManagementOpen?.(); void showDetails(activity); }}>
            <Text style={styles.organizedManageText}>Manage</Text>
          </Pressable>
          {activity.status === 'ACTIVE' && <Pressable accessibilityRole="button"
            accessibilityLabel={`Edit ${activity.title}`} disabled={busy}
            style={[styles.organizedSecondaryButton, busy && styles.organizedActionDisabled]}
            onPress={() => startEditingActivity(activity)}>
            <Text style={styles.organizedSecondaryText}>Edit</Text>
          </Pressable>}
          {onOpenMessages && canOpenOrganizerChat(activity, clock) &&
            <Pressable accessibilityRole="button" accessibilityLabel={`View messages for ${activity.title}`}
              disabled={busy} style={[styles.organizedSecondaryButton, busy && styles.organizedActionDisabled]}
              onPress={() => onOpenMessages(activity)}>
              <Text style={styles.organizedSecondaryText}>💬 Messages{unreadLabel ? ` · ${unreadLabel}` : ''}</Text>
            </Pressable>}
        </View>
      </View>;
    })}
    {displayedOrganized.length < matchingOrganized.length &&
      <Pressable accessibilityRole="button" accessibilityLabel="Show more organized events"
        onPress={() => setOrganizedLimit(current => current + 20)}
        style={styles.organizedLoadMore}>
        <Text style={styles.organizedLoadMoreText}>Show more events</Text>
      </Pressable>}
  </View>;
}

const baseStyles336=StyleSheet.create({
  section:{padding:15,borderWidth:1,borderColor:AM108.border,
    borderRadius:21,gap:12,backgroundColor:AM108.surface},
  editor:{padding:16,borderRadius:21,borderColor:AM108.border,
    borderWidth:1,gap:12,backgroundColor:AM108.surface},
  draftRecovery:{padding:13,gap:7,borderRadius:14,borderWidth:1,
    borderColor:'#bdd9ef',backgroundColor:'#edf6ff'},
  draftRecoveryTitle:{fontSize:14,fontWeight:'800',color:'#1d4770'},
  draftRecoveryInfo:{fontSize:12,color:'#527394',lineHeight:18},
  draftActions:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:5},
  draftPrimaryButton:{minHeight:42,borderRadius:10,backgroundColor:'#1769c2',
    paddingHorizontal:14,alignItems:'center',justifyContent:'center'},
  draftPrimaryText:{fontSize:12,fontWeight:'800',color:'#fff'},
  draftSecondaryButton:{minHeight:42,borderRadius:10,backgroundColor:'#e7f0fa',
    paddingHorizontal:12,alignItems:'center',justifyContent:'center'},
  draftSecondaryText:{fontSize:12,fontWeight:'800',color:'#2e618f'},
  draftSaveHint:{fontSize:11,color:'#347855'},
  draftStorageWarning:{fontSize:12,color:'#9a472a',backgroundColor:'#fff3e7',
    borderRadius:10,padding:10},
  hubContainer:{borderRadius:23,padding:17,borderWidth:1,
    borderColor:'#D8E2FF',backgroundColor:'#EFF3FF',gap:13},
  hubHeading:{fontSize:20,fontWeight:'900',color:AM108.ink},
  hubMetrics: { flexDirection: 'row', gap: 7 },
  hubMetric:{flex:1,minWidth:0,paddingVertical:13,paddingHorizontal:6,
    borderRadius:16,backgroundColor:AM108.surface,alignItems:'center',gap:6},
  hubMetricValue:{color:AM108.primary,fontSize:24,fontWeight:'900'},
  hubMetricLabel: { color: '#546e8a', fontSize: 10, textAlign: 'center', fontWeight: '700' },
  hubSpotlight: { padding: 12, borderRadius: 13, backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#e1eaf5', gap: 6 },
  hubEyebrow: { color: '#14714d', fontSize: 10, fontWeight: '800' },
  hubEventTitle: { color: '#193c60', fontSize: 16, lineHeight: 22, fontWeight: '800' },
  hubActions: { flexDirection: 'row', gap: 9, flexWrap: 'wrap', paddingTop: 5 },
  hubNote: { color: '#647b95', fontSize: 11 },
  hubChatShortcut: { minHeight: 44, borderRadius: 10, backgroundColor: '#e8f2ff',
    alignItems: 'center', justifyContent: 'center' },
  hubChatShortcutText: { color: '#1769c2', fontSize: 13, fontWeight: '800' },
  managementHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  managementTitle: { flex: 1, color: '#1d3b5f' },
  managementClose: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 13,
    borderRadius: 11, backgroundColor: '#eef3fa' },
  managementCloseText: { color: '#1769c2', fontSize: 12, fontWeight: '800' },
  managementMeta: { gap: 4, paddingBottom: 4 },
  managementStatus: { color: '#1769c2', fontWeight: '800', fontSize: 12 },
  managementMetaText: { color: '#61758a', fontSize: 12 },
  managementDisclosure: { minHeight: 46, paddingHorizontal: 12,
    borderRadius: 12, backgroundColor: '#edf5ff', flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  managementDisclosureText: { color: '#1e5e9f', fontWeight: '800', fontSize: 13, flex: 1 },
  managementChevron: { color: '#1e5e9f', fontWeight: '800', fontSize: 19 },
  managementActions: { gap: 9, padding: 12, backgroundColor: '#fff6f5', borderRadius: 12 },
  managementRefresh: { minHeight: 44, borderRadius: 11,
    backgroundColor: '#f0f4f9', paddingHorizontal: 12, justifyContent: 'center',
    alignItems: 'center' },
  managementRefreshText: { color: '#2e658f', fontSize: 12, fontWeight: '800' },
  managementStations: { gap: 9 },
  stationTitle306:{fontSize:15,fontWeight:'800',color:AM108.ink},
  stationStatus306:{fontSize:13,fontWeight:'700',color:AM108.primaryDark},
  item: { padding: 10, backgroundColor: '#f5f8fc', borderRadius: 8, gap: 6 },
  organizedCard:{backgroundColor:AM108.surface,borderRadius:20,borderWidth:1,
    borderColor:AM108.border,paddingHorizontal:16,paddingVertical:15,gap:9},
  organizedCardTop: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  organizedCardTitle: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 21,
    color: '#1a3658', fontWeight: '800' },
  organizedStatus: { flexShrink: 0, maxWidth: 115, overflow: 'hidden', borderRadius: 8,
    backgroundColor: '#eff2f7', paddingHorizontal: 9, paddingVertical: 5,
    fontSize: 10, fontWeight: '800', color: '#5a6e85' },
  organizedStatusActive: { backgroundColor: '#e9f5ee', color: '#16724c' },
  organizedStatusCancelled: { backgroundColor: '#fff0f0', color: '#a33942' },
  organizedCardMeta: { color: '#5c7087', fontSize: 12, lineHeight: 17 },
  organizedCardActions: { flexDirection: 'row', alignItems: 'center',
    flexWrap: 'wrap', gap: 7, paddingTop: 5 },
  organizedManageButton:{minHeight:47,paddingHorizontal:17,borderRadius:14,
    backgroundColor:AM108.primary,justifyContent:'center',alignItems:'center'},
  organizedManageText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  organizedSecondaryButton: { minHeight: 43, paddingHorizontal: 12,
    borderRadius: 11, backgroundColor: '#eef5ff', justifyContent: 'center',
    alignItems: 'center' },
  organizedSecondaryText: { color: '#1769c2', fontSize: 12, fontWeight: '800' },
  organizedActionDisabled: { opacity: 0.5 },
  organizedListControls: { gap: 9 },
  organizedSearchRow: { minHeight: 47, backgroundColor: '#f2f6fc',
    borderRadius: 12, borderWidth: 1, borderColor: '#dce8f6',
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 7 },
  organizedSearchIcon: { fontSize: 23, color: '#7590ad' },
  organizedSearchInput: { flex: 1, fontSize: 14, color: '#1b314c', paddingVertical: 10 },
  organizedClearSearch: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 7 },
  organizedClearSearchText: { fontSize: 14, color: '#617b96' },
  organizedFilterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  organizedFilterChip: { borderRadius: 11, minHeight: 42, paddingHorizontal: 12,
    backgroundColor: '#eef3f9', justifyContent: 'center', borderWidth: 1,
    borderColor: '#e1eaf4' },
  organizedFilterChipActive: { backgroundColor: '#e1efff', borderColor: '#9ac3f1' },
  organizedFilterText: { color: '#60758c', fontSize: 12, fontWeight: '700' },
  organizedFilterTextActive: { color: '#1769c2', fontWeight: '800' },
  organizedCount: { fontSize: 12, color: '#60748b' },
  organizedEmpty: { backgroundColor: '#f5f8fc', borderRadius: 12, padding: 13, gap: 10 },
  organizedReset: { alignSelf: 'flex-start', paddingHorizontal: 14,
    minHeight: 41, borderRadius: 11, backgroundColor: '#e8f1ff', justifyContent: 'center' },
  organizedResetText: { color: '#1769c2', fontWeight: '800', fontSize: 12 },
  organizedLoadMore: { minHeight: 46, backgroundColor: '#eaf3ff',
    borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  organizedLoadMoreText: { color: '#1769c2', fontWeight: '800', fontSize: 13 },
  heading: { fontWeight: '700', fontSize: 18 },
  label: { fontWeight: '600', fontSize: 14 },
  hint: { color: '#536579', fontSize: 12 },
  unreadNote: { color: '#ba3151', fontSize: 12, fontWeight: '700' },
  attendanceSummary: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  attendanceMetric: { flexGrow: 1, flexBasis: '20%', minWidth: 67,
    alignItems: 'center', paddingVertical: 11, paddingHorizontal: 6,
    backgroundColor: '#eef5ff', borderRadius: 12, gap: 4 },
  attendanceMetricValue: { color: '#1b578c', fontWeight: '800', fontSize: 21 },
  attendanceMetricLabel: { color: '#526982', fontSize: 10, fontWeight: '700' },
  rosterSearchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 46,
    borderRadius: 11, borderWidth: 1, borderColor: '#dce7f4',
    backgroundColor: '#f4f8fd', paddingHorizontal: 10 },
  rosterSearchInput: { flex: 1, fontSize: 13, color: '#263b55', paddingVertical: 10 },
  rosterSearchClear: { paddingHorizontal: 8, minHeight: 40, justifyContent: 'center' },
  rosterSearchClearText: { color: '#4b6885', fontSize: 16, fontWeight: '700' },
  rosterCount: { color: '#536f88', fontSize: 12, fontWeight: '700' },
  rosterPersonName: { flex: 1, color: '#213a58', fontSize: 14, fontWeight: '800' },
  quickCheckInSummary: { padding: 12, borderRadius: 12, backgroundColor: '#f0f8f4',
    gap: 9, borderWidth: 1, borderColor: '#d0e9dc' },
  quickCheckInHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 8, flexWrap: 'wrap' },
  quickCheckInTitle: { color: '#147149', fontWeight: '800', fontSize: 14 },
  quickCheckInCount: { color: '#216c4d', fontSize: 12, fontWeight: '700' },
  quickProgressTrack: { height: 8, borderRadius: 8, overflow: 'hidden', backgroundColor: '#dbeee3' },
  quickProgressFill: { height: '100%', backgroundColor: '#239b69', borderRadius: 8 },
  quickWaitingButton: { minHeight: 44, borderRadius: 10, backgroundColor: '#dff1e7',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  quickWaitingButtonText: { color: '#147149', fontWeight: '800', fontSize: 12 },
  quickParticipantHeading: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  quickWaitingBadge: { color: '#895d16', backgroundColor: '#fff4d9', overflow: 'hidden',
    borderRadius: 8, fontSize: 10, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 5 },
  quickPendingCard: { borderWidth: 1, borderColor: '#c9e9d7', backgroundColor: '#f8fdf9' },
  quickConfirmButton: { minHeight: 46, borderRadius: 11, backgroundColor: '#167a51',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 },
  quickConfirmText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  quickSuccess: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10,
    backgroundColor: '#e6f6eb', color: '#147149', fontSize: 12, fontWeight: '800' },
  rosterLoadMore: { minHeight: 44, borderRadius: 11, backgroundColor: '#eef5ff',
    alignItems: 'center', justifyContent: 'center' },
  rosterLoadMoreText: { color: '#1769c2', fontSize: 12, fontWeight: '800' },
  attendanceFilters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  attendanceFilter: { minHeight: 40, paddingHorizontal: 11,
    paddingVertical: 9, backgroundColor: '#eff3f8', borderRadius: 11,
    justifyContent: 'center' },
  attendanceFilterActive: { backgroundColor: '#dfeeff', borderColor: '#95c2f1', borderWidth: 1 },
  attendanceFilterText: { color: '#5b7088', fontSize: 12, fontWeight: '700' },
  attendanceFilterTextActive: { color: '#1769c2', fontWeight: '800' },
  error: { color: '#9f2d2d' },
  input:{borderWidth:1,borderColor:AM108.border,borderRadius:15,
    backgroundColor:AM108.surface,padding:13,color:AM108.ink,fontSize:14},
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  half: { flexGrow: 1, flexBasis: '45%', minWidth: 110, gap: 4 },
  dateTimePickerButton:{minHeight:70,backgroundColor:'#F3F6FC',borderWidth:1,
    borderColor:AM108.border,borderRadius:16,
    paddingHorizontal:12,paddingVertical:10,gap:5},
  pickerActive:{borderColor:AM108.primary,backgroundColor:AM108.primarySoft},
  dateTimePickerHint:{fontSize:10,color:'#59789a',fontWeight:'800'},
  dateTimePickerValue:{fontSize:15,fontWeight:'900',color:AM108.ink},
  manualScheduleButton:{alignSelf:'flex-start',paddingVertical:9},
  manualScheduleText:{fontSize:12,color:'#1769c2',fontWeight:'700'},
  timeGroup:{gap:9,padding:13,backgroundColor:'#F7F9FD',
    borderRadius:18,borderWidth:1,borderColor:AM108.border},
  map:{height:220,width:'100%',borderRadius:18,overflow:'hidden'},
  organizerActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  createButton:{flexGrow:2,minHeight:48,paddingHorizontal:16,borderRadius:15,
    backgroundColor:AM108.primary,alignItems:'center',justifyContent:'center'},
  createButtonText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  refreshButton: { flexGrow: 1, minHeight: 44, borderRadius: 12, paddingHorizontal: 12,
    backgroundColor: '#ebf3fd', alignItems: 'center', justifyContent: 'center' },
  refreshButtonText: { color: '#1769c2', fontWeight: '700', fontSize: 13 },
  wizardBanner111:{borderRadius:22,backgroundColor:AM108.ink,
    minHeight:174,padding:19,gap:10,position:'relative',overflow:'hidden'},
  wizardOrbit111:{position:'absolute',width:194,height:194,borderRadius:97,
    top:-114,right:-74,backgroundColor:AM108.primary,opacity:0.88},
  wizardOrbitInner111:{position:'absolute',width:74,height:74,borderRadius:37,
    top:28,right:11,backgroundColor:'#7166F0',opacity:0.85},
  wizardBannerEyebrow111:{flexDirection:'row',alignItems:'center',
    justifyContent:'space-between',gap:8},
  wizardBannerEyebrowText111:{color:'#DCE5FF',fontWeight:'900',
    fontSize:9,letterSpacing:1.3},
  wizardBannerSpark111:{color:AM108.lime,fontSize:17,fontWeight:'900'},
  wizardBannerTitle111:{fontSize:25,lineHeight:30,fontWeight:'900',
    color:'#FFFFFF',letterSpacing:-0.5,maxWidth:'90%'},
  wizardBannerCaption111:{fontSize:12,color:'#D0DCF5',
    lineHeight:17,fontWeight:'600',maxWidth:'90%'},
  wizardProgressTrack111:{height:6,borderRadius:99,
    backgroundColor:'#34425F',overflow:'hidden',marginTop:5},
  wizardProgressFill111:{height:6,borderRadius:99,backgroundColor:AM108.lime},
  editorTop:{gap:8,paddingHorizontal:2},
  stepTrack:{flexDirection:'row',gap:7},
  stepItem:{flex:1,minWidth:0,borderRadius:15,paddingVertical:11,
    paddingHorizontal:5,backgroundColor:'#F2F4F8',alignItems:'center',gap:6,
    borderWidth:1,borderColor:AM108.border},
  stepItemActive:{backgroundColor:AM108.primarySoft,borderColor:'#D1DAFF'},
  stepItemCurrent111:{backgroundColor:AM108.primarySoft,
    borderColor:AM108.primary},
  stepNumber111:{width:26,height:26,borderRadius:13,justifyContent:'center',
    alignItems:'center',backgroundColor:'#E0E5ED'},
  stepNumberActive111:{backgroundColor:AM108.primary},
  stepNumberText111:{fontSize:12,fontWeight:'900',color:AM108.muted},
  stepNumberTextActive111:{color:'#FFFFFF'},
  stepText:{color:AM108.muted,fontWeight:'800',fontSize:10,
    lineHeight:13,textAlign:'center'},
  stepTextActive:{color:AM108.primaryDark},
  editorSection:{gap:12,paddingTop:10},
  formSectionEyebrow111:{fontSize:10,fontWeight:'900',letterSpacing:1.4,
    color:AM108.primary},
  formSectionTitle:{fontSize:19,fontWeight:'900',color:AM108.ink,
    letterSpacing:-0.3},
  counter: { fontSize: 10, color: '#788ba1', textAlign: 'right', marginTop: -5 },
  descriptionInput: { minHeight: 100 },
  categoryPickerSummary:{flexDirection:'row',alignItems:'center',minHeight:52,gap:9,paddingHorizontal:10,paddingVertical:7,borderRadius:13,borderWidth:1,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface},
  categoryPickerBody:{gap:8},
  categoryPickerDone:{minHeight:44,alignItems:'center',justifyContent:'center',backgroundColor:NIGHT334.selection,borderRadius:12},
  categoryOptions:{flexDirection:'row',gap:7,flexWrap:'wrap'},
  categoryOption:{flexGrow:1,flexBasis:'46%',minWidth:112,minHeight:48,
    flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:10,
    paddingVertical:10,borderRadius:16,backgroundColor:AM108.surface,
    borderWidth:1,borderColor:AM108.border},
  categoryOptionSelected:{backgroundColor:AM108.primarySoft,
    borderColor:AM108.primary},
  categoryIcon111:{width:28,height:28,borderRadius:9,
    alignItems:'center',justifyContent:'center'},
  categoryEmoji111:{fontSize:16},
  categoryArrow111:{fontSize:18,fontWeight:'900',color:'#9BA7B6'},
  categoryArrowActive111:{color:AM108.primary},
  categoryText:{flex:1,color:AM108.ink,fontSize:12,fontWeight:'900'},
  categoryTextSelected:{color:AM108.primaryDark},
  linkButton: { paddingVertical: 6 },
  linkText: { color: '#1769c2', fontWeight: '700', fontSize: 12 },
  demoButton: { padding: 12, backgroundColor: '#eef5ff', borderRadius: 11 },
  demoButtonText: { color: '#1769c2', fontWeight: '700', fontSize: 12 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'center',
    borderWidth: 1, borderColor: '#e7edf5', borderRadius: 12, padding: 12 },
  settingText: { flex: 1, gap: 4 },
  reviewCard:{gap:9,padding:12,borderRadius:18,
    backgroundColor:'#F6F8FE',borderWidth:1,borderColor:AM108.border},
  reviewEyebrow111:{color:AM108.primary,fontSize:9,fontWeight:'900',
    letterSpacing:1.1},
  reviewHeading:{color:AM108.ink,fontWeight:'900',fontSize:15},
  reviewNote: { color: '#576e88', fontSize: 12, marginTop: 3 },
  scheduleReview:{backgroundColor:'#eef7f1',borderWidth:1,borderColor:'#d2e6d9',
    borderRadius:13,padding:13,gap:8},
  scheduleReviewWarning:{backgroundColor:'#fff7eb',borderColor:'#f0d5ae'},
  scheduleReviewTitle:{fontSize:13,fontWeight:'800',color:'#234461'},
  scheduleReviewOkay:{fontSize:12,fontWeight:'700',color:'#23744b'},
  scheduleReviewWarningText:{fontSize:12,fontWeight:'800',color:'#98621a'},
  conflictItem:{backgroundColor:'#fff',borderRadius:10,padding:9,gap:3},
  conflictItemTitle:{fontSize:12,fontWeight:'800',color:'#29445e'},
  conflictItemMeta:{fontSize:11,color:'#627b96'},
  scheduleConfirm:{minHeight:48,borderRadius:10,borderWidth:1,
    borderColor:'#cba977',backgroundColor:'#fff',padding:11,justifyContent:'center'},
  scheduleConfirmText:{fontSize:12,fontWeight:'800',color:'#75501a'},
  wizardError: { color: '#a12e35', fontSize: 13, padding: 10, borderRadius: 10, backgroundColor: '#fff2f2' },
  wizardButtons:{flexDirection:'row',gap:9,justifyContent:'flex-end',
    paddingTop:12,borderTopWidth:1,borderColor:AM108.border},
  secondaryAction:{minHeight:50,justifyContent:'center',
    paddingHorizontal:16,borderRadius:15,backgroundColor:'#F0F3FA'},
  secondaryActionText: { color: '#546b85', fontWeight: '700' },
  primaryAction:{flex:1,minHeight:52,alignItems:'center',justifyContent:'center',
    backgroundColor:AM108.primary,borderRadius:16,paddingHorizontal:12},
  primaryActionText:{color:'#FFFFFF',fontWeight:'900',fontSize:14},
});

// v336: presentation-only night palette, existing organizer actions unchanged.
const styles={...baseStyles336,...StyleSheet.create({
  section:{...baseStyles336.section,borderWidth:0,backgroundColor:NIGHT334.canvas,borderRadius:0,padding:0},
  editor:{...baseStyles336.editor,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface,borderRadius:18,padding:14},
  draftRecovery:{...baseStyles336.draftRecovery,borderColor:NIGHT334.accent,backgroundColor:NIGHT334.selection},
  draftRecoveryTitle:{...baseStyles336.draftRecoveryTitle,color:NIGHT334.text},
  draftRecoveryInfo:{...baseStyles336.draftRecoveryInfo,color:NIGHT334.muted},
  draftPrimaryButton:{...baseStyles336.draftPrimaryButton,backgroundColor:NIGHT334.accent},
  draftPrimaryText:{...baseStyles336.draftPrimaryText,color:NIGHT334.onAccent},
  draftSecondaryButton:{...baseStyles336.draftSecondaryButton,backgroundColor:NIGHT334.control},
  draftSecondaryText:{...baseStyles336.draftSecondaryText,color:NIGHT334.accent},
  draftSaveHint:{...baseStyles336.draftSaveHint,color:NIGHT334.greenText},
  draftStorageWarning:{...baseStyles336.draftStorageWarning,color:NIGHT334.noticeText,backgroundColor:NIGHT334.notice},
  hubContainer:{...baseStyles336.hubContainer,borderWidth:0,backgroundColor:NIGHT334.canvas,borderRadius:0,padding:0,gap:10},
  hubHeading:{...baseStyles336.hubHeading,color:NIGHT334.text},
  hubMetric:{...baseStyles336.hubMetric,backgroundColor:NIGHT334.control,paddingVertical:10,borderRadius:14},
  hubMetricValue:{...baseStyles336.hubMetricValue,color:NIGHT334.accent},
  hubMetricLabel:{...baseStyles336.hubMetricLabel,color:NIGHT334.muted},
  hubSpotlight:{...baseStyles336.hubSpotlight,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  hubEyebrow:{...baseStyles336.hubEyebrow,color:NIGHT334.greenText},
  hubEventTitle:{...baseStyles336.hubEventTitle,color:NIGHT334.text},
  hubNote:{...baseStyles336.hubNote,color:NIGHT334.muted},
  hubChatShortcut:{...baseStyles336.hubChatShortcut,backgroundColor:NIGHT334.control},
  hubChatShortcutText:{...baseStyles336.hubChatShortcutText,color:NIGHT334.accent},
  managementTitle:{...baseStyles336.managementTitle,color:NIGHT334.text},
  managementClose:{...baseStyles336.managementClose,backgroundColor:NIGHT334.control},
  managementCloseText:{...baseStyles336.managementCloseText,color:NIGHT334.accent},
  managementStatus:{...baseStyles336.managementStatus,color:NIGHT334.accent},
  managementMetaText:{...baseStyles336.managementMetaText,color:NIGHT334.muted},
  managementDisclosure:{...baseStyles336.managementDisclosure,backgroundColor:NIGHT334.control},
  managementDisclosureText:{...baseStyles336.managementDisclosureText,color:NIGHT334.accent},
  managementChevron:{...baseStyles336.managementChevron,color:NIGHT334.accent},
  managementActions:{...baseStyles336.managementActions,backgroundColor:NIGHT334.dangerSurface},
  managementRefresh:{...baseStyles336.managementRefresh,backgroundColor:NIGHT334.control},
  managementRefreshText:{...baseStyles336.managementRefreshText,color:NIGHT334.accent},
  stationTitle306:{...baseStyles336.stationTitle306,color:NIGHT334.text},
  stationStatus306:{...baseStyles336.stationStatus306,color:NIGHT334.accent},
  item:{...baseStyles336.item,backgroundColor:NIGHT334.control},
  organizedCard:{...baseStyles336.organizedCard,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  organizedCardTitle:{...baseStyles336.organizedCardTitle,color:NIGHT334.text},
  organizedStatus:{...baseStyles336.organizedStatus,backgroundColor:NIGHT334.control,color:NIGHT334.muted},
  organizedStatusActive:{...baseStyles336.organizedStatusActive,backgroundColor:NIGHT334.greenSurface,color:NIGHT334.greenText},
  organizedStatusCancelled:{...baseStyles336.organizedStatusCancelled,backgroundColor:NIGHT334.dangerSurface,color:NIGHT334.dangerText},
  organizedCardMeta:{...baseStyles336.organizedCardMeta,color:NIGHT334.muted},
  organizedManageButton:{...baseStyles336.organizedManageButton,backgroundColor:NIGHT334.accent},
  organizedManageText:{...baseStyles336.organizedManageText,color:NIGHT334.onAccent},
  organizedSecondaryButton:{...baseStyles336.organizedSecondaryButton,backgroundColor:NIGHT334.control},
  organizedSecondaryText:{...baseStyles336.organizedSecondaryText,color:NIGHT334.accent},
  organizedSearchRow:{...baseStyles336.organizedSearchRow,backgroundColor:NIGHT334.search,borderColor:NIGHT334.border,borderRadius:19},
  organizedSearchIcon:{...baseStyles336.organizedSearchIcon,color:NIGHT334.muted},
  organizedSearchInput:{...baseStyles336.organizedSearchInput,color:NIGHT334.text},
  organizedClearSearchText:{...baseStyles336.organizedClearSearchText,color:NIGHT334.muted},
  organizedFilterChip:{...baseStyles336.organizedFilterChip,backgroundColor:NIGHT334.control,borderColor:NIGHT334.border,borderRadius:99},
  organizedFilterChipActive:{...baseStyles336.organizedFilterChipActive,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  organizedFilterText:{...baseStyles336.organizedFilterText,color:NIGHT334.muted},
  organizedFilterTextActive:{...baseStyles336.organizedFilterTextActive,color:NIGHT334.onAccent},
  organizedCount:{...baseStyles336.organizedCount,color:NIGHT334.muted},
  organizedEmpty:{...baseStyles336.organizedEmpty,backgroundColor:NIGHT334.surface},
  organizedReset:{...baseStyles336.organizedReset,backgroundColor:NIGHT334.control},
  organizedResetText:{...baseStyles336.organizedResetText,color:NIGHT334.accent},
  organizedLoadMore:{...baseStyles336.organizedLoadMore,backgroundColor:NIGHT334.control},
  organizedLoadMoreText:{...baseStyles336.organizedLoadMoreText,color:NIGHT334.accent},
  heading:{...baseStyles336.heading,color:NIGHT334.text,fontSize:20},
  label:{...baseStyles336.label,color:NIGHT334.text},
  hint:{...baseStyles336.hint,color:NIGHT334.muted},
  unreadNote:{...baseStyles336.unreadNote,color:NIGHT334.dangerText},
  attendanceMetric:{...baseStyles336.attendanceMetric,backgroundColor:NIGHT334.control},
  attendanceMetricValue:{...baseStyles336.attendanceMetricValue,color:NIGHT334.accent},
  attendanceMetricLabel:{...baseStyles336.attendanceMetricLabel,color:NIGHT334.muted},
  rosterSearchRow:{...baseStyles336.rosterSearchRow,borderColor:NIGHT334.border,backgroundColor:NIGHT334.search},
  rosterSearchInput:{...baseStyles336.rosterSearchInput,color:NIGHT334.text},
  rosterSearchClearText:{...baseStyles336.rosterSearchClearText,color:NIGHT334.accent},
  rosterCount:{...baseStyles336.rosterCount,color:NIGHT334.muted},
  rosterPersonName:{...baseStyles336.rosterPersonName,color:NIGHT334.text},
  quickCheckInSummary:{...baseStyles336.quickCheckInSummary,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  quickCheckInTitle:{...baseStyles336.quickCheckInTitle,color:NIGHT334.greenText},
  quickCheckInCount:{...baseStyles336.quickCheckInCount,color:NIGHT334.greenText},
  quickProgressTrack:{...baseStyles336.quickProgressTrack,backgroundColor:NIGHT334.control},
  quickProgressFill:{...baseStyles336.quickProgressFill,backgroundColor:NIGHT334.greenText},
  quickWaitingButton:{...baseStyles336.quickWaitingButton,backgroundColor:NIGHT334.control},
  quickWaitingButtonText:{...baseStyles336.quickWaitingButtonText,color:NIGHT334.greenText},
  quickWaitingBadge:{...baseStyles336.quickWaitingBadge,color:NIGHT334.noticeText,backgroundColor:NIGHT334.notice},
  quickPendingCard:{...baseStyles336.quickPendingCard,borderColor:NIGHT334.border,backgroundColor:NIGHT334.greenSurface},
  quickConfirmButton:{...baseStyles336.quickConfirmButton,backgroundColor:NIGHT334.greenSurface},
  quickConfirmText:{...baseStyles336.quickConfirmText,color:NIGHT334.greenText},
  quickSuccess:{...baseStyles336.quickSuccess,backgroundColor:NIGHT334.greenSurface,color:NIGHT334.greenText},
  rosterLoadMore:{...baseStyles336.rosterLoadMore,backgroundColor:NIGHT334.control},
  rosterLoadMoreText:{...baseStyles336.rosterLoadMoreText,color:NIGHT334.accent},
  attendanceFilter:{...baseStyles336.attendanceFilter,backgroundColor:NIGHT334.control},
  attendanceFilterActive:{...baseStyles336.attendanceFilterActive,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  attendanceFilterText:{...baseStyles336.attendanceFilterText,color:NIGHT334.muted},
  attendanceFilterTextActive:{...baseStyles336.attendanceFilterTextActive,color:NIGHT334.onAccent},
  error:{...baseStyles336.error,color:NIGHT334.dangerText},
  input:{...baseStyles336.input,borderColor:NIGHT334.border,backgroundColor:NIGHT334.search,color:NIGHT334.text},
  dateTimePickerButton:{...baseStyles336.dateTimePickerButton,backgroundColor:NIGHT334.control,borderColor:NIGHT334.border},
  pickerActive:{...baseStyles336.pickerActive,borderColor:NIGHT334.accent,backgroundColor:NIGHT334.selection},
  dateTimePickerHint:{...baseStyles336.dateTimePickerHint,color:NIGHT334.muted},
  dateTimePickerValue:{...baseStyles336.dateTimePickerValue,color:NIGHT334.text},
  manualScheduleText:{...baseStyles336.manualScheduleText,color:NIGHT334.accent},
  timeGroup:{...baseStyles336.timeGroup,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  createButton:{...baseStyles336.createButton,backgroundColor:NIGHT334.accent},
  createButtonText:{...baseStyles336.createButtonText,color:NIGHT334.onAccent},
  refreshButton:{...baseStyles336.refreshButton,backgroundColor:NIGHT334.control},
  refreshButtonText:{...baseStyles336.refreshButtonText,color:NIGHT334.accent},
  wizardBanner111:{...baseStyles336.wizardBanner111,backgroundColor:NIGHT334.canvas,minHeight:0,padding:4,borderRadius:0},
  wizardOrbit111:{...baseStyles336.wizardOrbit111,backgroundColor:NIGHT334.surface,opacity:0},
  wizardOrbitInner111:{...baseStyles336.wizardOrbitInner111,backgroundColor:NIGHT334.surface,opacity:0},
  wizardBannerEyebrowText111:{...baseStyles336.wizardBannerEyebrowText111,color:NIGHT334.accent},
  wizardBannerSpark111:{...baseStyles336.wizardBannerSpark111,color:NIGHT334.accent},
  wizardBannerTitle111:{...baseStyles336.wizardBannerTitle111,color:NIGHT334.text},
  wizardBannerCaption111:{...baseStyles336.wizardBannerCaption111,color:NIGHT334.muted},
  wizardProgressTrack111:{...baseStyles336.wizardProgressTrack111,backgroundColor:NIGHT334.control},
  wizardProgressFill111:{...baseStyles336.wizardProgressFill111,backgroundColor:NIGHT334.accent},
  stepItem:{...baseStyles336.stepItem,backgroundColor:NIGHT334.control,borderColor:NIGHT334.border,borderRadius:13},
  stepItemActive:{...baseStyles336.stepItemActive,backgroundColor:NIGHT334.selection,borderColor:NIGHT334.accent},
  stepItemCurrent111:{...baseStyles336.stepItemCurrent111,backgroundColor:NIGHT334.selection,borderColor:NIGHT334.accent},
  stepNumber111:{...baseStyles336.stepNumber111,backgroundColor:NIGHT334.control},
  stepNumberActive111:{...baseStyles336.stepNumberActive111,backgroundColor:NIGHT334.accent},
  stepNumberText111:{...baseStyles336.stepNumberText111,color:NIGHT334.muted},
  stepNumberTextActive111:{...baseStyles336.stepNumberTextActive111,color:NIGHT334.onAccent},
  stepText:{...baseStyles336.stepText,color:NIGHT334.muted},
  stepTextActive:{...baseStyles336.stepTextActive,color:NIGHT334.accent},
  formSectionEyebrow111:{...baseStyles336.formSectionEyebrow111,color:NIGHT334.accent},
  formSectionTitle:{...baseStyles336.formSectionTitle,color:NIGHT334.text},
  counter:{...baseStyles336.counter,color:NIGHT334.muted},
  categoryOption:{...baseStyles336.categoryOption,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,minHeight:48},
  categoryOptionSelected:{...baseStyles336.categoryOptionSelected,backgroundColor:NIGHT334.selection,borderColor:NIGHT334.accent},
  categoryArrow111:{...baseStyles336.categoryArrow111,color:NIGHT334.muted},
  categoryArrowActive111:{...baseStyles336.categoryArrowActive111,color:NIGHT334.accent},
  categoryText:{...baseStyles336.categoryText,color:NIGHT334.text},
  categoryTextSelected:{...baseStyles336.categoryTextSelected,color:NIGHT334.accent},
  linkText:{...baseStyles336.linkText,color:NIGHT334.accent},
  demoButton:{...baseStyles336.demoButton,backgroundColor:NIGHT334.control},
  demoButtonText:{...baseStyles336.demoButtonText,color:NIGHT334.accent},
  settingRow:{...baseStyles336.settingRow,borderColor:NIGHT334.border,backgroundColor:NIGHT334.surface},
  reviewCard:{...baseStyles336.reviewCard,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  reviewEyebrow111:{...baseStyles336.reviewEyebrow111,color:NIGHT334.accent},
  reviewHeading:{...baseStyles336.reviewHeading,color:NIGHT334.text},
  reviewNote:{...baseStyles336.reviewNote,color:NIGHT334.muted},
  scheduleReview:{...baseStyles336.scheduleReview,backgroundColor:NIGHT334.greenSurface,borderColor:NIGHT334.border},
  scheduleReviewWarning:{...baseStyles336.scheduleReviewWarning,backgroundColor:NIGHT334.notice,borderColor:NIGHT334.border},
  scheduleReviewTitle:{...baseStyles336.scheduleReviewTitle,color:NIGHT334.text},
  scheduleReviewOkay:{...baseStyles336.scheduleReviewOkay,color:NIGHT334.greenText},
  scheduleReviewWarningText:{...baseStyles336.scheduleReviewWarningText,color:NIGHT334.noticeText},
  conflictItem:{...baseStyles336.conflictItem,backgroundColor:NIGHT334.surface},
  conflictItemTitle:{...baseStyles336.conflictItemTitle,color:NIGHT334.text},
  conflictItemMeta:{...baseStyles336.conflictItemMeta,color:NIGHT334.muted},
  scheduleConfirm:{...baseStyles336.scheduleConfirm,borderColor:NIGHT334.border,backgroundColor:NIGHT334.notice},
  scheduleConfirmText:{...baseStyles336.scheduleConfirmText,color:NIGHT334.noticeText},
  wizardError:{...baseStyles336.wizardError,color:NIGHT334.dangerText,backgroundColor:NIGHT334.dangerSurface},
  wizardButtons:{...baseStyles336.wizardButtons,borderColor:NIGHT334.border},
  secondaryAction:{...baseStyles336.secondaryAction,backgroundColor:NIGHT334.control},
  secondaryActionText:{...baseStyles336.secondaryActionText,color:NIGHT334.accent},
  primaryAction:{...baseStyles336.primaryAction,backgroundColor:NIGHT334.accent},
  primaryActionText:{...baseStyles336.primaryActionText,color:NIGHT334.onAccent},
})};
