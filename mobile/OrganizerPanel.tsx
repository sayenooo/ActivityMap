import React, { useEffect, useMemo, useRef, useState } from 'react';
import {AM108,activityCategoryVisual108} from './activityMapTheme108';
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
import OrganizerStations from './OrganizerStations';
import { moveStationPrompt, stationEventLabel } from './organizerStationsModel';
import { newScanAlerts, pendingCount } from './organizerParticipantsModel';
import type { ScanAlert } from './organizerParticipantsModel';
import OrganizerScanQueue from './OrganizerScanQueue';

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
};

type Station = {
  id: string;
  label: string;
  activity_id: string | null;
  activity: { id: string; title: string; check_in_mode: 'STANDARD' | 'TEST'; mine: boolean } | null;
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
  // Organisation nav: Events | Stations. The Stations tab exists only once the
  // server confirms station-admin access (GET /admin/stations answers 200).
  const [organizerTab,setOrganizerTab]=useState<'events'|'stations'>('events');
  const [canManageStations,setCanManageStations]=useState(false);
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
  // Manage sub-tabs: the event itself, or its participants and scans to review.
  const [managementTab, setManagementTab] = useState<'event' | 'participants'>('event');
  const [scanAlerts, setScanAlerts] = useState<ScanAlert[]>([]);
  // Events whose banner is showing; cleared per event by "Review" or when nothing is pending.
  const [bannerIds, setBannerIds] = useState<string[]>([]);
  const previousScanAlerts = useRef<ScanAlert[]>([]);
  const refreshScanAlertsRef = useRef<() => void>(() => {});
  const [stations, setStations] = useState<Station[]>([]);
  const [stationsLoaded, setStationsLoaded] = useState(false);
  const [editing, setEditing] = useState<ManagedActivity | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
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
  const actionInFlight = useRef(false);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (!isForeground) return;
    setClock(Date.now());
    const interval = setInterval(() => setClock(Date.now()), 10000);
    return () => clearInterval(interval);
  }, [isForeground]);

  const selected = organized.find(activity => activity.id === selectedId) ?? null;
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
  const coordinate = draft ? { latitude: Number(draft.latitude), longitude: Number(draft.longitude) } : null;
  const validCoordinate = !!coordinate && Number.isFinite(coordinate.latitude) &&
    Number.isFinite(coordinate.longitude) && Math.abs(coordinate.latitude) <= 90 && Math.abs(coordinate.longitude) <= 180;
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
    setOrganized([]); setOrganizedLoaded(false); setOrganizedLoadFailed(false);
    void request<ManagedActivity[]>('/me/organized', token)
      .then(rows => {
        if (!active) return;
        if(!Array.isArray(rows))throw new Error('Invalid organized activities response');
        setOrganized(rows);
        setOrganizedLoaded(true);
        setOrganizedLoadFailed(false);
        setScheduleAcknowledged(false);
      })
      .catch(() => { if (active) { setOrganizedLoadFailed(true); setError('Could not refresh organized activities.'); } });
    return () => { active = false; };
  }, [token, request]);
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
  useEffect(() => () => { detailsRequestId.current += 1; }, []);
  useEffect(()=>{
    let active=true;
    void request<{stations?:unknown}>('/admin/stations',token)
      .then(payload=>{
        if(!active)return;
        const allowed=!!payload&&Array.isArray(payload.stations);
        setCanManageStations(allowed);
        if(!allowed)setOrganizerTab('events');
      })
      .catch(reason=>{
        if(!active)return;
        // An HTTP refusal (403 for non-admins) hides the nav: Events only.
        // A network failure keeps the last answer instead of closing the tab.
        if(typeof (reason as {status?:unknown}|null)?.status==='number'){
          setCanManageStations(false);
          setOrganizerTab('events');
        }
      });
    return ()=>{active=false;};
  },[token,request]);
  // Scans to review (D10): no push, only a poll every 15 s in the foreground.
  // A network failure keeps the last answer and never raises an Alert.
  useEffect(() => {
    if (!isForeground) return undefined;
    let active = true;
    const poll = () => {
      void request<ScanAlert[]>('/me/scan-alerts', token)
        .then(rows => {
          if (!active || !Array.isArray(rows)) return;
          const fresh = newScanAlerts(previousScanAlerts.current, rows);
          previousScanAlerts.current = rows;
          setScanAlerts(rows);
          setBannerIds(current => {
            const kept = current.filter(id => rows.some(alert => alert.activity_id === id && alert.pending > 0));
            const added = fresh.filter(alert => alert.pending > 0).map(alert => alert.activity_id);
            return Array.from(new Set([...kept, ...added]));
          });
        })
        .catch(() => { /* keep the last alerts */ });
    };
    refreshScanAlertsRef.current = poll;
    poll();
    const timer = setInterval(poll, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [token, request, isForeground]);

  function openEditor(next: Draft | null, resetStep = true) {
    if(next)draftWriteSuppressedRef.current=false;
    // Master / detail: the editor replaces management and the Stations tab.
    // Unconditional: callbacks (Alert, calendar intent) may hold a stale selectedId.
    if(next){
      closeManagement();
      setOrganizerTab('events');
    }
    setDraft(next);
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
          'Choose another calendar day.');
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
        problem = organizerStepError(1, draft, start, end);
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
      // Check-in defaults (-15/+30 min) follow a changed start. They are only
      // suggestions: the user may then pick any opening and closing times.
      if (key === 'startAt' && draft?.attendanceEnabled && draft.checkInMode !== 'TEST') {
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

  function applyDefaultCheckInWindow() {
    if (timeInputs) {
      try {
        const start = Date.parse(resolveLocalTime(timeInputs.startAt, draft!.startAt, 'Start'));
        if (Number.isFinite(start)) {
          setTimeInputs(previous => previous ? {
            ...previous,
            checkInOpensAt: dateTimeParts(new Date(start - 15 * 60000).toISOString()),
            checkInClosesAt: dateTimeParts(new Date(start + 30 * 60000).toISOString()),
          } : previous);
        }
      } catch { /* incomplete input will produce a clear error on Save */ }
    }
  }

  function toggleAttendance(enabled: boolean) {
    if (enabled && !draft?.attendanceEnabled) applyDefaultCheckInWindow();
    // Test mode only exists with attendance: switching it off returns to a real check-in.
    if (!enabled) change('checkInMode', 'STANDARD');
    change('attendanceEnabled', enabled);
  }

  function chooseCheckInMode(mode: Draft['checkInMode']) {
    if (!draft || mode === draft.checkInMode) return;
    if (mode === 'TEST') {
      // A test event has no window: empty the fields so nothing stale remains.
      setOpenSchedulePicker(null);
      setTimeInputs(previous => previous ? {
        ...previous,
        checkInOpensAt: { date: '', time: '' },
        checkInClosesAt: { date: '', time: '' },
      } : previous);
      change('checkInOpensAt', '');
      change('checkInClosesAt', '');
    } else applyDefaultCheckInWindow();
    change('checkInMode', mode);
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
            onChangeText={value=>changeTime(key,'date',value)} />
        </View>
        <View style={styles.half}>
          <Text style={styles.hint}>Time · 24-hour</Text>
          <TextInput style={styles.input} keyboardType="numbers-and-punctuation"
            accessibilityLabel={`Type ${label} time manually`}
            autoCorrect={false} maxLength={5} placeholder="15:00"
            value={timeInputs[key].time}
            onChangeText={value=>changeTime(key,'time',value)} />
        </View>
      </View>}
    </View>;
  }

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setWizardError('');
    setScheduleAcknowledged(false);
    setDraft(previous => previous ? { ...previous, [key]: value } : previous);
  }

  async function run(work: () => Promise<void>) {
    // Prevent duplicate publishes and lifecycle requests before a rerender.
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setBusy(true); setError('');
    try { await work(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Request failed. Please retry.'); }
    finally { actionInFlight.current = false; setBusy(false); }
  }

  async function refreshOrganized() {
    const rows=await request<ManagedActivity[]>('/me/organized', token);
    if(!Array.isArray(rows))throw new Error('Invalid organized activities response');
    setOrganized(rows);
    setOrganizedLoaded(true);
    setOrganizedLoadFailed(false);
    setScheduleAcknowledged(false);
  }

  async function showDetails(activity: ManagedActivity) {
    const requestId = ++detailsRequestId.current;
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
      setManagementTab('event');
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
        if (detailsRequestId.current !== requestId) return;
        const ok = Array.isArray(rows);
        setRosterDirectory(ok ? rows : null);
        setRosterNamesAvailable(ok);
      })
      .catch(() => {
        if (detailsRequestId.current !== requestId) return;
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
      if (detailsRequestId.current !== requestId) return;
      const attendanceOk = attendeeResult.status === 'fulfilled' && Array.isArray(attendeeResult.value);
      const stationsOk = stationResult.status === 'fulfilled' && Array.isArray(stationResult.value);
      setAttendance(attendanceOk ? attendeeResult.value : []);
      setAttendanceLoaded(attendanceOk);
      setStations(stationsOk ? stationResult.value : []);
      setStationsLoaded(stationsOk);
      if (!attendanceOk || !stationsOk) {
        setError('Some event details could not load. Refresh attendance / stations to retry.');
      }
    } finally { if (detailsRequestId.current === requestId) setLoadingDetails(false); }
  }

  // Organizer Navigation v29.0: one close path also invalidates in-flight roster requests.
  function closeManagement() {
    detailsRequestId.current += 1;
    pendingArrivalRef.current = null;
    setCheckInNotice('');
    setSelectedId(null);
    setAttendance([]); setStations([]);
    setAttendanceLoaded(false); setStationsLoaded(false);
    setRosterDirectory(null); setRosterNamesAvailable(false);
    setLoadingDetails(false); setAttendanceView('active');
    setRosterQuery(''); setRosterLimit(12);
    setShowRoster(false); setShowStations(false); setShowEventActions(false);
    setManagementTab('event');
  }

  // Lighter than showDetails: only the attendance list, after a scan was handled.
  async function refreshAttendance() {
    if (!selected) return;
    const requestId = detailsRequestId.current;
    try {
      const rows = await request<Attendee[]>('/activities/' + selected.id + '/attendance', token);
      if (detailsRequestId.current !== requestId || !Array.isArray(rows)) return;
      setAttendance(rows);
      setAttendanceLoaded(true);
    } catch { /* the queue reload and the next refresh will retry */ }
  }

  function scanQueueChanged() {
    void refreshAttendance();
    refreshScanAlertsRef.current();
  }

  // The roster lives in the Participants tab and is always open there.
  function chooseManagementTab(tab: 'event' | 'participants') {
    setManagementTab(tab);
    if (tab === 'participants') setShowRoster(true);
  }

  function reviewScans(alert: ScanAlert) {
    const activity = organized.find(item => item.id === alert.activity_id);
    if (!activity) return;
    if (draft) { setError('Save or discard the open draft before reviewing scans.'); return; }
    setOrganizerTab('events');
    setBannerIds(current => current.filter(id => id !== alert.activity_id));
    onManagementOpen?.();
    void showDetails(activity);
    // Runs after showDetails reset the tab for a newly opened event.
    setManagementTab('participants');
    setShowRoster(true);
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
        ...(draft.attendanceEnabled && draft.checkInMode !== 'TEST' ? {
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
    if (!selected) return;
    Alert.alert(status === 'CANCELLED' ? 'Cancel activity?' : 'Complete activity?',
      status === 'CANCELLED' ? 'Registration stops immediately. The chat becomes read-only.' :
        'Registration and check-in stop. The chat follows its scheduled closing time.',
      [{ text: 'Keep activity', style: 'cancel' }, { text: 'Confirm', style: 'destructive', onPress: () => {
        void run(async () => {
          await request('/activities/' + selected.id + '/state', token, 'PATCH', { status });
          // A successful state RPC is authoritative. Avoid a second GET that
          // could fail and falsely suggest the cancellation/completion failed.
          const changed: ManagedActivity = { ...selected, status, registration_open: false };
          setOrganized(previous => previous.map(item => item.id === changed.id ? changed : item));
          await onSaved(changed, false);
          await showDetails(changed);
        });
      } }]);
  }

  function confirmArrival(person: Attendee) {
    // Organizer Quick Check-in v35.0: two deliberate taps, never a bulk check-in.
    // Both before the confirmation and after the user's decision, validate the
    // real check-in window, participant state and currently selected event.
    const activity = selected;
    if (!activity || !canConfirmArrival(activity, person, Date.now()) ||
        actionInFlight.current || pendingArrivalRef.current) return;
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
          if (pendingArrivalRef.current !== confirmation ||
              detailsRequestId.current !== requestId ||
              !canConfirmArrival(activity, person, Date.now()) || actionInFlight.current) {
            clearPrompt();
            return;
          }
          setCheckInNotice('');
          void run(async () => {
            await request('/activities/' + activity.id + '/attendance/' + person.user_id, token, 'POST');
            // A closed/switching panel must not reopen the old event.
            if (detailsRequestId.current !== requestId) return;
            setCheckInNotice(`Arrival recorded for ${label}.`);
            await showDetails(activity);
          }).finally(clearPrompt);
        } }],
      { cancelable: true, onDismiss: clearPrompt });
  }

  async function assignStation(station: Station) {
    if (!selected) return;
    await run(async () => {
      await request('/stations/' + station.id + '/assignment', token, 'PUT', { activity_id: selected.id });
      await showDetails(selected);
      Alert.alert('Station assigned', 'Check the station screen confirms the correct event before scans.');
    });
  }

  // A station carries one event: ask before taking it away from another one.
  function askAssignStation(station: Station) {
    if (!selected) return;
    const prompt = moveStationPrompt(station.label, station.activity, selected.id, selected.title);
    if (prompt === null) { void assignStation(station); return; }
    Alert.alert('Move station?', prompt, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Move', onPress: () => { void assignStation(station); } },
    ]);
  }

  async function unassignStation(station: Station) {
    if (!selected) return;
    await run(async () => {
      await request('/stations/' + station.id + '/assignment/' + selected.id, token, 'DELETE');
      await showDetails(selected);
    });
  }

  const canCheckIn = organizerCheckInOpen(selected, clock);

  return <View style={styles.section}>
    <View style={styles.organizerHeader}>
      <Text accessibilityRole="header" style={styles.organizerTitle}>Organisation</Text>
      {canManageStations && <View accessibilityRole="tablist" style={styles.organizerNav}>
        {([['events', 'Events'], ['stations', 'Stations']] as const).map(([tab, label]) =>
          <Pressable key={tab} accessibilityRole="tab" accessibilityLabel={`${label} tab`}
            accessibilityState={{ selected: organizerTab === tab }}
            onPress={() => setOrganizerTab(tab)}
            style={[styles.organizerNavItem, organizerTab === tab && styles.organizerNavItemActive]}>
            <Text style={[styles.organizerNavText,
              organizerTab === tab && styles.organizerNavTextActive]}>{label}</Text>
          </Pressable>)}
      </View>}
    </View>
    {scanAlerts.filter(alert => bannerIds.includes(alert.activity_id) &&
        !(selectedId === alert.activity_id && managementTab === 'participants')).map(alert =>
      <View key={alert.activity_id} accessibilityLiveRegion="polite" style={styles.scanBanner}>
        <Text style={styles.scanBannerText}>
          {`New scan at ${alert.title}: ${alert.pending} to review`}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Review scans for ${alert.title}`}
          onPress={() => reviewScans(alert)} style={styles.scanBannerButton}>
          <Text style={styles.scanBannerButtonText}>Review</Text>
        </Pressable>
      </View>)}
    {organizerTab==='stations'&&canManageStations ?
      <OrganizerStations token={token} request={request} isForeground={isForeground} /> : <>
    {!!error && <Text style={styles.error}>{error}</Text>}
    {busy && <ActivityIndicator />}
    {selected && <View style={styles.editor}>
      <View style={styles.managementHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to events"
          onPress={closeManagement} style={styles.backButton}>
          <Text style={styles.backButtonText}>‹ Back to events</Text>
        </Pressable>
      </View>
      <Text accessibilityRole="header" style={[styles.heading, styles.managementTitle]} numberOfLines={2}>
        {selected.title}
      </Text>
      <View style={styles.managementMeta}>
        <Text style={styles.managementMetaText} numberOfLines={1}>
          <Text style={styles.managementStatus}>{organizerCardState(selected, clock).label}</Text>
          {' · '}🗓 {displayEventTime(selected.start_at)}
        </Text>
        <Text style={styles.managementMetaText} numberOfLines={1}>📍 {selected.location_name || 'Location not set'}</Text>
      </View>
      {onOpenMessages && canOpenOrganizerChat(selected, clock) &&
        <Pressable accessibilityRole="button" accessibilityLabel={`Open group chat for ${selected.title}`}
          style={styles.hubChatShortcut} onPress={() => onOpenMessages(selected)}>
          <Text style={styles.hubChatShortcutText}>💬 Open group chat</Text>
        </Pressable>}
      <View accessibilityRole="tablist" style={styles.organizerNav}>
        {([['event', 'Event'], ['participants', 'Participants']] as const).map(([tab, label]) => {
          const pending = tab === 'participants' ? pendingCount(scanAlerts, selected.id) : 0;
          const text = pending > 0 ? `${label} (${pending})` : label;
          return <Pressable key={tab} accessibilityRole="tab" accessibilityLabel={`${text} tab`}
            accessibilityState={{ selected: managementTab === tab }}
            onPress={() => chooseManagementTab(tab)}
            style={[styles.organizerNavItem, styles.managementTabItem,
              managementTab === tab && styles.organizerNavItemActive]}>
            <Text style={[styles.organizerNavText,
              managementTab === tab && styles.organizerNavTextActive]}>{text}</Text>
          </Pressable>;
        })}
      </View>
      {managementTab === 'event' && selected.status === 'ACTIVE' && <>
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
      {loadingDetails && <ActivityIndicator />}
      {managementTab === 'event' && <Text style={styles.label}>Attendance</Text>}
      {managementTab === 'event' && attendanceLoaded && <>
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
            onPress={() => { setShowRoster(true); setAttendanceView('awaiting'); setRosterLimit(12); setRosterQuery('');
              setManagementTab('participants'); }}>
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
      {managementTab === 'participants' && <>
      <OrganizerScanQueue token={token} request={request} activity={selected}
        isForeground={isForeground} onChanged={scanQueueChanged} />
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
            onChangeText={value => { setRosterQuery(value); setRosterLimit(12); }} />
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
        </View>)}
        {visibleAttendance.length < matchedRoster.matches.length &&
          <Pressable accessibilityRole="button" accessibilityLabel="Show more participants"
            onPress={() => setRosterLimit(current => current + 12)}
            style={styles.rosterLoadMore}>
            <Text style={styles.rosterLoadMoreText}>Show more participants</Text>
          </Pressable>}
      </>}
      </>}
      {!loadingDetails && !attendanceLoaded &&
        <Text style={styles.hint}>Attendance unavailable. Refresh attendance / stations to retry.</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh attendance / stations"
        disabled={busy || loadingDetails} style={styles.managementRefresh}
        onPress={() => { void showDetails(selected); }}>
        <Text style={styles.managementRefreshText}>↻ Refresh attendance / stations</Text>
      </Pressable>
      {managementTab === 'event' && selected.attendance_enabled && <View style={styles.managementStations}>
        <Pressable accessibilityRole="button" accessibilityLabel="Toggle check-in station"
          accessibilityState={{ expanded: showStations }}
          onPress={() => setShowStations(previous => !previous)}
          style={styles.managementDisclosure}>
          <Text style={styles.managementDisclosureText}>Check-in station</Text>
          <Text style={styles.managementChevron}>{showStations ? '⌃' : '⌄'}</Text>
        </Pressable>
        {showStations && <>
        {!loadingDetails && !stationsLoaded &&
          <Text style={styles.hint}>Station status unavailable. Refresh to retry.</Text>}
        {stationsLoaded && stations.length === 0 &&
          <Text style={styles.hint}>You have no check-in station yet. Ask an admin to assign one to your account.</Text>}
        {stations.map(station => {
          const linked = station.activity?.id === selected.id;
          return <View key={station.id} style={styles.item}>
            <Text>{station.label}</Text>
            <Text style={styles.hint}>{linked ?
              'Assigned to this event' :
              stationEventLabel(station.activity)}</Text>
            {selected.status === 'ACTIVE' && !linked &&
              <Button title="Use for this event" disabled={busy}
                onPress={() => askAssignStation(station)} />}
            {linked && <Button title="Remove from station" disabled={busy}
              onPress={() => void unassignStation(station)} />}
          </View>;
        })}
        {canManageStations && <Pressable accessibilityRole="button"
          accessibilityLabel="Manage stations" onPress={()=>setOrganizerTab('stations')}
          style={styles.linkButton}>
          <Text style={styles.linkText}>Manage stations ›</Text>
        </Pressable>}
        </>}
      </View>}
    </View>}
    {!!draftStorageNotice&&<Text style={styles.draftStorageWarning}>{draftStorageNotice}</Text>}
    {draft && <View style={styles.editor}>
      <View style={styles.editorTop}>
        {/* Back keeps the work: same path as Save & close, never a silent discard. */}
        <Pressable accessibilityRole="button" accessibilityLabel="Back to events and keep this draft"
          disabled={busy} onPress={()=>{void saveAndCloseOrganizerDraft54();}}
          style={styles.backButton}>
          <Text style={styles.backButtonText}>‹ Back to events</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.heading}>
          {editing ? 'Edit activity' : 'Create new activity'}
        </Text>
        <View style={styles.draftStatusRow}>
          <Text numberOfLines={1}
            style={[draftSaveStatus==='error'?styles.draftSaveError:styles.draftSaveHint,styles.draftStatusText]}>
            {draftSaveStatus==='saved'?'✓ Draft saved privately on this device':
              draftSaveStatus==='error'?'⚠ Autosave failed; try Save & close':
              '◷ Autosaving draft on this device…'}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Save event draft and close editor"
            disabled={busy} onPress={()=>{void saveAndCloseOrganizerDraft54();}}
            style={styles.draftInlineButton}>
            <Text style={styles.draftSecondaryText}>Save & close</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Discard current event draft"
            disabled={busy} onPress={confirmDiscardOrganizerDraft54}
            style={styles.draftInlineButton}>
            <Text style={styles.draftSecondaryText}>Discard</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.stepTrack} accessible accessibilityRole="progressbar"
        accessibilityLabel="Activity creation progress"
        accessibilityValue={{min:1,max:3,now:wizardStep+1}}>
        {ORGANIZER_STEPS.map((name, index) => <View key={name}
          accessibilityLabel={`Step ${index+1}: ${name}`}
          style={[styles.stepItem, index <= wizardStep && styles.stepItemActive,
            index===wizardStep&&styles.stepItemCurrent111]}>
          <View style={[styles.stepNumber111,index<=wizardStep&&styles.stepNumberActive111]}>
            <Text style={[styles.stepNumberText111,index<=wizardStep&&styles.stepNumberTextActive111]}>
              {index<wizardStep?'✓':String(index+1)}
            </Text>
          </View>
          {index===wizardStep && <Text style={[styles.stepText, styles.stepTextActive]}
            numberOfLines={1}>{name}</Text>}
        </View>)}
      </View>

      {wizardStep === 0 && <View style={styles.editorSection}>
        <Text style={styles.formSectionTitle}>Tell people what you are planning</Text>
        <Text style={styles.hint}>Make the title clear, so students know what they are joining.</Text>
        <Text style={styles.label}>Activity title *</Text>
        <TextInput accessibilityLabel="Activity title" style={styles.input}
          placeholder="e.g. Weekend lacrosse practice" value={draft.title} maxLength={120}
          onChangeText={value => change('title', value)} />
        <Text style={styles.counter}>{remainingCharacters(draft.title, 120)} characters left</Text>

        <Text style={styles.label}>Category *</Text>
        <View style={styles.categoryOptions}>
          {['Sports', 'Study', 'Social', 'Arts', 'Outdoors'].map(option =>
            <Pressable key={option} accessibilityRole="button"
              accessibilityLabel={`Choose ${option} category`}
              accessibilityState={{ selected: draft.category === option }}
              style={[styles.categoryOption,
                draft.category === option && styles.categoryOptionSelected]}
              onPress={() => change('category', option)}>
              <View style={[styles.categoryIcon111,
                {backgroundColor:activityCategoryVisual108(option).tint}]}>
                <Text style={styles.categoryEmoji111}>
                  {activityCategoryVisual108(option).symbol}
                </Text>
              </View>
              <Text style={[styles.categoryText,
                draft.category === option && styles.categoryTextSelected]}>
                {option}
              </Text>
            </Pressable>)}
        </View>
        <TextInput accessibilityLabel="Activity category" style={styles.input}
          placeholder="Or type a category" value={draft.category} maxLength={60}
          onChangeText={value => change('category', value)} />

        <Text style={styles.label}>Description</Text>
        <TextInput accessibilityLabel="Activity description" style={[styles.input, styles.descriptionInput]}
          placeholder="What will happen? What should participants bring?"
          value={draft.description} multiline textAlignVertical="top"
          maxLength={3000} onChangeText={value => change('description', value)} />
        <Text style={styles.counter}>{remainingCharacters(draft.description, 3000)} characters left</Text>
      </View>}

      {wizardStep === 1 && <View style={styles.editorSection}>
        <Text style={styles.formSectionTitle}>When and where?</Text>
        <Text style={styles.label}>Location name *</Text>
        <TextInput accessibilityLabel="Activity location name" style={styles.input}
          placeholder="e.g. Sejong University sports field" value={draft.locationName}
          onChangeText={value => change('locationName', value)} maxLength={200} />
        <Text style={styles.hint}>Tap the map to place your event pin. The initial marker is at Sejong University; move it to your actual venue.</Text>
        <MapView provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={styles.map} mapType={Platform.OS === 'android' && TILE_URL ? 'none' : 'standard'}
          key={editing?.id ?? 'new'}
          initialRegion={{
            latitude: editing?.latitude ?? 37.5503, longitude: editing?.longitude ?? 127.0731,
            latitudeDelta: 0.02, longitudeDelta: 0.02,
          }}
          onPress={event => {
            const { latitude, longitude } = event.nativeEvent.coordinate;
            change('latitude', String(latitude));
            change('longitude', String(longitude));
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
            value={draft.latitude} onChangeText={value => change('latitude', value)} />
          <TextInput style={[styles.input, styles.half]} placeholder="Longitude"
            accessibilityLabel="Longitude" keyboardType="numbers-and-punctuation"
            value={draft.longitude} onChangeText={value => change('longitude', value)} />
        </View>}

        {!editing && <Pressable accessibilityRole="button"
          accessibilityLabel="Quick test: event starts in 10 min"
          disabled={busy} style={styles.demoButton}
          onPress={() => openEditor(withDemoSchedule(draft), false)}>
          <Text style={styles.demoButtonText}>⚡ Quick test: event starts in 10 min</Text>
        </Pressable>}
        <Text style={styles.hint}>Use your local time (DD.MM.YYYY and HH:mm).</Text>
        {renderTimeInput('startAt', 'Starts')}
        {renderTimeInput('endAt', 'Ends')}
      </View>}

      {wizardStep === 2 && <View style={styles.editorSection}>
        <Text style={styles.formSectionTitle}>Final settings and review</Text>
        <Text style={styles.label}>Capacity</Text>
        <TextInput accessibilityLabel="Event capacity" style={styles.input}
          placeholder="Leave blank for unlimited" value={draft.capacity}
          keyboardType="number-pad" onChangeText={value => change('capacity', value)} />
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
        {draft.attendanceEnabled && canManageStations && <View accessibilityRole="radiogroup"
          style={styles.organizerNav}>
          {([['STANDARD', 'Real check-in'], ['TEST', 'User check (test)']] as const).map(([mode, label]) =>
            <Pressable key={mode} accessibilityRole="radio" accessibilityLabel={label}
              accessibilityState={{ checked: draft.checkInMode === mode }}
              disabled={busy} onPress={() => chooseCheckInMode(mode)}
              style={[styles.organizerNavItem, draft.checkInMode === mode && styles.organizerNavItemActive]}>
              <Text style={[styles.organizerNavText,
                draft.checkInMode === mode && styles.organizerNavTextActive]}>{label}</Text>
            </Pressable>)}
        </View>}
        {draft.attendanceEnabled && draft.checkInMode !== 'TEST' && <>
          <Text style={styles.hint}>Choose any check-in window, even beyond the event end. It only has to open before it closes.</Text>
          {renderTimeInput('checkInOpensAt', 'Check-in opens')}
          {renderTimeInput('checkInClosesAt', 'Check-in closes')}
        </>}
        <View style={styles.reviewCard}>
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
    </View>}
    {/* Master / detail: the list shows only when no event is managed or edited. */}
    {!selected && !draft && <>
    <View style={styles.organizerActions}>
      <Pressable accessibilityRole="button" accessibilityLabel="Create a new event"
        disabled={busy} style={styles.createButton} onPress={startNewActivity}>
        <Text style={styles.createButtonText}>+ New event</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh my events"
        disabled={busy} style={styles.refreshButton} onPress={() => void run(refreshOrganized)}>
        <Text style={styles.refreshButtonText}>↻</Text>
      </Pressable>
    </View>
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
    <Text style={styles.heading}>My organized events</Text>
    {organizedLoaded && organized.length > 0 && <Text style={styles.hubNote}>
      {hubSummary.ongoing} happening now · {hubSummary.upcoming} upcoming · {hubSummary.history} past / closed
    </Text>}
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
            onChangeText={value => { setOrganizedQuery(value); setOrganizedLimit(20); }} />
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
      // The former "Next event" hero card is now a badge on that same event.
      const highlight = primaryOrganized?.id === activity.id ?
        (cardStatus.kind === 'ongoing' ? 'Now' : 'Next') : null;
      return <View key={activity.id} style={[styles.organizedCard, !!highlight && styles.organizedCardHighlight]}>
        <View style={styles.organizedCardTop}>
          <Text style={styles.organizedCardTitle} numberOfLines={2}>{activity.title}</Text>
          {highlight ? <Text style={styles.highlightBadge}>{highlight}</Text> :
          <Text style={[styles.organizedStatus,
            (cardStatus.kind === 'upcoming' || cardStatus.kind === 'ongoing') && styles.organizedStatusActive,
            cardStatus.kind === 'cancelled' && styles.organizedStatusCancelled]}>
            {cardStatus.label}
          </Text>}
        </View>
        <Text numberOfLines={1} style={styles.organizedCardMeta}>
          🗓 {displayEventTime(activity.start_at)} · 📍 {activity.location_name || 'Location not set'}
        </Text>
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
    </>}
    </>}
  </View>;
}

const styles = StyleSheet.create({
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
  draftSaveError:{fontSize:11,color:'#9a472a',fontWeight:'700'},
  draftStorageWarning:{fontSize:12,color:'#9a472a',backgroundColor:'#fff3e7',
    borderRadius:10,padding:10},
  draftStatusRow:{flexDirection:'row',alignItems:'center',gap:6},
  draftStatusText:{flex:1,minWidth:0},
  draftInlineButton:{minHeight:36,borderRadius:9,backgroundColor:'#e7f0fa',
    paddingHorizontal:10,alignItems:'center',justifyContent:'center'},
  organizerHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',
    flexWrap:'wrap',gap:10},
  organizerTitle:{fontSize:22,fontWeight:'900',color:AM108.ink,letterSpacing:-0.3},
  organizerNav:{flexDirection:'row',padding:3,borderRadius:12,backgroundColor:'#EEF2F8'},
  organizerNavItem:{minHeight:36,paddingHorizontal:14,borderRadius:10,
    alignItems:'center',justifyContent:'center'},
  organizerNavItemActive:{backgroundColor:AM108.surface,borderWidth:1,borderColor:AM108.border},
  organizerNavText:{fontSize:13,fontWeight:'700',color:AM108.muted},
  organizerNavTextActive:{color:AM108.primaryDark,fontWeight:'900'},
  backButton:{alignSelf:'flex-start',minHeight:40,justifyContent:'center',
    paddingHorizontal:12,borderRadius:11,backgroundColor:'#eef3fa'},
  backButtonText:{color:'#1769c2',fontSize:13,fontWeight:'800'},
  hubNote: { color: '#647b95', fontSize: 11 },
  hubChatShortcut: { minHeight: 44, borderRadius: 10, backgroundColor: '#e8f2ff',
    alignItems: 'center', justifyContent: 'center' },
  hubChatShortcutText: { color: '#1769c2', fontSize: 13, fontWeight: '800' },
  managementHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  managementTitle: { color: '#1d3b5f' },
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
  managementTabItem: { flex: 1 },
  scanBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    padding: 10, borderRadius: 12, backgroundColor: '#fff4d9', borderWidth: 1, borderColor: '#f0dcae' },
  scanBannerText: { flex: 1, color: '#7a5513', fontSize: 13, fontWeight: '800' },
  scanBannerButton: { minHeight: 40, paddingHorizontal: 14, borderRadius: 10,
    backgroundColor: '#1769c2', alignItems: 'center', justifyContent: 'center' },
  scanBannerButtonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  item: { padding: 10, backgroundColor: '#f5f8fc', borderRadius: 8, gap: 6 },
  organizedCard:{backgroundColor:AM108.surface,borderRadius:16,borderWidth:1,
    borderColor:AM108.border,paddingHorizontal:14,paddingVertical:12,gap:6},
  organizedCardHighlight:{borderColor:AM108.primary,borderWidth:1.5},
  highlightBadge:{flexShrink:0,overflow:'hidden',borderRadius:8,backgroundColor:AM108.primary,
    color:'#FFFFFF',paddingHorizontal:9,paddingVertical:5,fontSize:10,fontWeight:'900'},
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
    flexWrap: 'wrap', gap: 7, paddingTop: 3 },
  organizedManageButton:{minHeight:42,paddingHorizontal:16,borderRadius:12,
    backgroundColor:AM108.primary,justifyContent:'center',alignItems:'center'},
  organizedManageText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  organizedSecondaryButton: { minHeight: 42, paddingHorizontal: 12,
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
  createButton:{flexGrow:1,minHeight:46,paddingHorizontal:16,borderRadius:14,
    backgroundColor:AM108.primary,alignItems:'center',justifyContent:'center'},
  createButtonText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  refreshButton: { width: 46, minHeight: 46, borderRadius: 14,
    backgroundColor: '#ebf3fd', alignItems: 'center', justifyContent: 'center' },
  refreshButtonText: { color: '#1769c2', fontWeight: '800', fontSize: 18 },
  editorTop:{gap:8,paddingHorizontal:2},
  // One compact step track: numbered dots, the current step also shows its name.
  stepTrack:{flexDirection:'row',alignItems:'center',gap:6},
  stepItem:{flexDirection:'row',alignItems:'center',gap:6,borderRadius:99,padding:3,
    backgroundColor:'#F2F4F8',borderWidth:1,borderColor:AM108.border},
  stepItemActive:{backgroundColor:AM108.primarySoft,borderColor:'#D1DAFF'},
  stepItemCurrent111:{flex:1,minWidth:0,paddingRight:12,
    backgroundColor:AM108.primarySoft,borderColor:AM108.primary},
  stepNumber111:{width:24,height:24,borderRadius:12,justifyContent:'center',
    alignItems:'center',backgroundColor:'#E0E5ED'},
  stepNumberActive111:{backgroundColor:AM108.primary},
  stepNumberText111:{fontSize:12,fontWeight:'900',color:AM108.muted},
  stepNumberTextActive111:{color:'#FFFFFF'},
  stepText:{flexShrink:1,color:AM108.muted,fontWeight:'800',fontSize:12},
  stepTextActive:{color:AM108.primaryDark},
  editorSection:{gap:10,paddingTop:4},
  formSectionTitle:{fontSize:17,fontWeight:'900',color:AM108.ink,
    letterSpacing:-0.3},
  counter: { fontSize: 10, color: '#788ba1', textAlign: 'right', marginTop: -5 },
  descriptionInput: { minHeight: 100 },
  // Category pills wrap onto several lines instead of one row per category.
  categoryOptions:{flexDirection:'row',gap:8,flexWrap:'wrap'},
  categoryOption:{flexDirection:'row',alignItems:'center',gap:6,minHeight:42,
    paddingLeft:5,paddingRight:12,borderRadius:99,backgroundColor:AM108.surface,
    borderWidth:1,borderColor:AM108.border},
  categoryOptionSelected:{backgroundColor:AM108.primarySoft,
    borderColor:AM108.primary},
  categoryIcon111:{width:30,height:30,borderRadius:15,
    alignItems:'center',justifyContent:'center'},
  categoryEmoji111:{fontSize:15},
  categoryText:{color:AM108.ink,fontSize:13,fontWeight:'800'},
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
