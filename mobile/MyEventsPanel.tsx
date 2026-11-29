import React, { useState } from 'react';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { displayEventTime } from './timeUI';
import { canOpenMyEventChat, groupMyEvents, myEventStatus, searchMyEvents } from './myEvents';
import type { MyEventActivity, MyEventParticipation, MyEventRow, MyEventsFilter } from './myEvents';
import { myEventQuickActions } from './myEventQuickActions44';
import MyCalendarPanel46 from './MyCalendarPanel46';
import UpcomingQuickCards65 from './UpcomingQuickCards65';
import { findMyEventsScheduleConflicts } from './myEventsScheduleConflicts45';
import ActivityInvitePicker70 from './ActivityInvitePicker70';
import {canInviteMyEvent87} from './myEventsInvite87';
import type {DirectPeer} from './directMessages';

type Props<T extends MyEventParticipation> = {
  accountId:string;
  participations: T[];
  unreadCounts: Record<string, number>;
  now: number;
  busy: boolean;
  chatEnabled: boolean;
  onRefresh: () => void;
  onBrowse: () => void;
  onOpenFullCalendar?:()=>void;
  onOpenCalendarDate65?:(dayKey:string)=>void;
  onOpenChat: (participation: MyEventRow<T>) => void;
  onOpenDetails: (participation: MyEventRow<T>) => void;
  inviteToken87?:string;
  onInviteFriend87?:(participation:MyEventRow<T>,peer:DirectPeer)=>void;
  calendarOrganized?: MyEventActivity[];
  calendarSaved?: MyEventActivity[];
  onOpenCalendarEvent?: (activityId:string) => void;
  onCreateCalendarEvent?: (dayKey:string,startMinutes?:number) => void;
  onCreateCalendarDuration59?: (dayKey:string,startMinutes:number,durationMinutes:number) => void;
  calendarSchedulesReady?:boolean;
};

/** My Events remains a section of the app's parent ScrollView and bottom tab route. */
export default function MyEventsPanel<T extends MyEventParticipation>({
  accountId,participations, unreadCounts, now, busy, chatEnabled, onRefresh, onBrowse,
  onOpenChat, onOpenDetails, onOpenFullCalendar, onOpenCalendarDate65,
  inviteToken87,onInviteFriend87,
  calendarOrganized=[], calendarSaved=[],
  onOpenCalendarEvent,onCreateCalendarEvent,onCreateCalendarDuration59,calendarSchedulesReady=false,
}: Props<T>) {
  // My Calendar v46.0 sits inside the existing My Events tab.
  const [calendarMode,setCalendarMode] = useState(false);
  const [inviteEvent87,setInviteEvent87]=useState<string|null>(null);
  const [filter, setFilter] = useState<MyEventsFilter>('upcoming');
  // My Events Search v43.0 — only private, authenticated membership rows.
  const [query, setQuery] = useState('');
  // Schedule Conflicts v45.0: compare real current memberships, not search matches.
  const [conflictsOnly, setConflictsOnly] = useState(false);
  const groups = groupMyEvents(participations, now);
  const conflicts = findMyEventsScheduleConflicts(groups.upcoming, now);
  const conflictsInTab = filter === 'past' ? 0 :
    groups[filter].filter(row => conflicts.eventIds.has(row.activity_id)).length;
  const conflictFilterActive = conflictsOnly && conflictsInTab > 0 && filter !== 'past';
  const visible = searchMyEvents(groups[filter], query);
  const shown = conflictFilterActive
    ? visible.filter(row => conflicts.eventIds.has(row.activity_id)) : visible;
  const hasSearch = query.trim().length > 0;
  // Picker is bound to a verified current membership, not a search result or favorite.
  const inviteRow87=groups.upcoming.find(row=>row.activity_id===inviteEvent87);

  // Recheck on every tap: an event might have ended after the card rendered.
  async function openMyEventQuickAction(activity: MyEventActivity, kind: 'directions' | 'calendar') {
    if (busy) return;
    const links = myEventQuickActions(activity, Date.now());
    const url = kind === 'directions' ? links.directionsUrl : links.calendarUrl;
    if (!url) {
      Alert.alert(kind === 'directions' ? 'Map unavailable' : 'Calendar unavailable',
        'This activity no longer has a valid destination or future schedule.');
      return;
    }
    try {
      await Linking.openURL(url);
      // An external calendar draft requires user review; nothing is saved automatically.
    } catch {
      Alert.alert(kind === 'directions' ? 'Could not open maps' : 'Could not open calendar',
        'Please try again with an available maps app or browser.');
    }
  }

  return <View style={styles.section}>
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text accessibilityRole="header" style={styles.heading}>My Events</Text>
        <Text style={styles.subtitle}>Activities you’re currently a member of.</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh my events"
        onPress={onRefresh} disabled={busy} style={[styles.refresh, busy && styles.disabled]}>
        <Text style={styles.refreshGlyph}>↻</Text>
      </Pressable>
    </View>
    <View style={styles.calendarModeRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="My Events list view"
        accessibilityState={{selected:!calendarMode}}
        onPress={()=>setCalendarMode(false)}
        style={[styles.calendarModeButton,!calendarMode&&styles.calendarModeSelected]}>
        <Text style={styles.calendarModeText}>☷ List</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="My Calendar view"
        accessibilityState={{selected:calendarMode}}
        accessibilityHint="Opens the dedicated personal calendar screen"
        onPress={()=>{if(onOpenFullCalendar)onOpenFullCalendar();else setCalendarMode(true);}}
        style={[styles.calendarModeButton,calendarMode&&styles.calendarModeSelected]}>
        <Text style={styles.calendarModeText}>▦ Calendar ›</Text>
      </Pressable>
    </View>
    {calendarMode && <MyCalendarPanel46
      accountId={accountId}
      joined={[...groups.upcoming,...groups.past].map(row=>row.activity)}
      organized={calendarOrganized}
      saved={calendarSaved} now={now}
      onOpen={activityId=>onOpenCalendarEvent?.(activityId)}
      onCreateOnDay={onCreateCalendarEvent}
      onCreateWithDuration59={onCreateCalendarDuration59}
      schedulesReady={calendarSchedulesReady} />}
    {!calendarMode && <>
    {filter==='upcoming'&&!hasSearch&&!conflictsOnly&&onOpenCalendarDate65&&
      <UpcomingQuickCards65 upcoming={groups.upcoming} now={now}
        busy={busy} chatEnabled={chatEnabled} unreadCounts={unreadCounts}
        onOpenChat={onOpenChat} onOpenDetails={onOpenDetails}
        onOpenCalendarDate={onOpenCalendarDate65}/>}
    <View style={styles.tabs} accessibilityRole="tablist">
      {([
        ['upcoming', 'Upcoming'], ['today', 'Today'], ['past', 'Past'],
      ] as const).map(([key, title]) => <Pressable key={key}
        accessibilityRole="tab" accessibilityLabel={`${title} events`}
        accessibilityState={{ selected: filter === key }}
        style={[styles.tab, filter === key && styles.selectedTab]}
        onPress={() => setFilter(key)}>
        <Text style={[styles.tabText, filter === key && styles.selectedTabText]}>
          {title} ({groups[key].length})
        </Text>
      </Pressable>)}
    </View>

    <View style={styles.searchRow}>
      <Text style={styles.searchGlyph}>⌕</Text>
      <TextInput
        style={styles.searchInput}
        accessibilityLabel="Search my events"
        placeholder="Search your events or places"
        placeholderTextColor={NIGHT334.muted}
        value={query}
        onChangeText={setQuery}
        maxLength={100}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />
      {hasSearch && <Pressable accessibilityRole="button"
        accessibilityLabel="Clear my events search" onPress={() => setQuery('')}
        style={styles.searchClear}>
        <Text style={styles.searchClearText}>✕</Text>
      </Pressable>}
    </View>
    {hasSearch && <Text style={styles.searchCount}>
      {visible.length} of {groups[filter].length} matching {filter} events
    </Text>}
    {filter !== 'past' && conflictsInTab > 0 && <View style={styles.conflictBanner}>
      <View style={styles.conflictBannerCopy}>
        <Text style={styles.conflictBannerTitle}>⚠ Schedule overlap</Text>
        <Text style={styles.conflictBannerDetail}>
          {conflictsInTab} {conflictsInTab === 1 ? 'event' : 'events'} here overlap
          {' · '}{conflicts.pairCount} {conflicts.pairCount === 1 ? 'conflicting pair' : 'conflicting pairs'} overall
        </Text>
      </View>
      <Pressable accessibilityRole="button"
        accessibilityLabel={conflictFilterActive ? 'Show all my events' : 'Show only overlapping events'}
        accessibilityState={{ selected: conflictFilterActive }}
        style={[styles.conflictFilterButton, conflictFilterActive && styles.conflictFilterActive]}
        onPress={() => setConflictsOnly(current => !current)}>
        <Text style={styles.conflictFilterText}>
          {conflictFilterActive ? 'Show all' : 'Only overlaps'}
        </Text>
      </Pressable>
    </View>}
    {conflictFilterActive && <Text style={styles.conflictFilterCount}>
      Showing {shown.length} overlapping {filter} events
    </Text>}

    {filter === 'today' && <View style={styles.todayAgendaInfo}>
      <Text style={styles.todayAgendaInfoText}>
        ☀️ Today's agenda · Includes activities already happening
      </Text>
    </View>}
    {busy && <ActivityIndicator size="small" />}
    {!shown.length ? <View style={styles.empty}>
      <Text style={styles.emptyIcon}>{conflictFilterActive && !hasSearch ? '⚠️' : hasSearch ? '🔎' : filter === 'today' ? '☀️' : filter === 'upcoming' ? '🗓️' : '🌱'}</Text>
      <Text style={styles.emptyTitle}>
        {conflictFilterActive && !hasSearch ? 'No overlapping events found'
          : hasSearch ? 'No matching events'
          : filter === 'today' ? 'Nothing scheduled for today'
          : filter === 'upcoming' ? 'No upcoming activities' : 'No past activities yet'}
      </Text>
      <Text style={styles.emptyDescription}>
        {hasSearch ? 'Try a different title, category or place, or clear your search.'
          : conflictFilterActive ? 'The overlap filter has no matching memberships.'
          : filter === 'today'
          ? 'No joined events are scheduled for your local calendar day.'
          : filter === 'upcoming'
            ? 'Explore events nearby and join something that interests you.'
            : 'Ended or cancelled events you still belong to appear here.'}
      </Text>
      {conflictFilterActive && !hasSearch && <Pressable accessibilityRole="button"
        accessibilityLabel="Show all events instead of conflicts"
        style={styles.browseButton} onPress={() => setConflictsOnly(false)}>
        <Text style={styles.browseText}>Show all events</Text>
      </Pressable>}
      {hasSearch && <Pressable accessibilityRole="button" accessibilityLabel="Clear search filters"
        style={styles.browseButton} onPress={() => setQuery('')}>
        <Text style={styles.browseText}>Clear search</Text>
      </Pressable>}
      {!hasSearch && filter === 'today' && groups.upcoming.length > 0 &&
        <Pressable accessibilityRole="button" accessibilityLabel="View all upcoming events"
          style={styles.browseButton} onPress={() => setFilter('upcoming')}>
          <Text style={styles.browseText}>See upcoming events</Text>
        </Pressable>}
      {!hasSearch && (filter === 'upcoming' || (filter === 'today' && groups.upcoming.length === 0)) &&
        <Pressable accessibilityRole="button" accessibilityLabel="Explore activities"
          style={styles.browseButton} onPress={onBrowse}>
          <Text style={styles.browseText}>Explore activities</Text>
        </Pressable>}
    </View> : shown.map(p => {
      const activity = p.activity;
      const unread = Math.max(0, unreadCounts[p.activity_id] ?? 0);
      const status = myEventStatus(activity, now);
      const canChat = chatEnabled && canOpenMyEventChat(p, now);
      const checkedIn = p.attendance_status === 'CHECKED_IN';
      const overlappingWith = filter === 'past' ? [] :
        conflicts.overlappingTitles.get(p.activity_id) ?? [];
      // My Events Quick Actions v44.0: only real membership data and valid URLs.
      const quick = myEventQuickActions(activity, now);
      return <View key={p.activity_id} style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.category}>{activity.category?.trim() || 'Activity'}</Text>
          <Text style={[styles.status, status === 'Cancelled' && styles.cancelledStatus]}>
            {status}
          </Text>
        </View>
        <Pressable accessibilityRole="button"
          accessibilityLabel={`View event details: ${activity.title}`}
          onPress={() => onOpenDetails(p)} style={styles.titleTap}>
          <Text style={styles.cardTitle} numberOfLines={2}>{activity.title}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Text style={styles.detailsLine}>📅 {displayEventTime(activity.start_at)}</Text>
        <Text style={styles.detailsLine} numberOfLines={2}>📍 {activity.location_name}</Text>
        {overlappingWith.length > 0 && <View style={styles.conflictCardHint}>
          <Text style={styles.conflictCardText} numberOfLines={2}>
            ⚠ Time overlaps with {overlappingWith.join(', ')}
          </Text>
        </View>}
        <View style={styles.statusLine}>
          <Text style={[styles.participation, checkedIn && styles.checkedIn]}>
            {checkedIn ? '✓ Checked in' : '✓ Joined'}
          </Text>
          {!!unread && canChat && <Text style={styles.unreadBadge}>
            {unread > 99 ? '99+' : unread} new
          </Text>}
          {activity.attendance_enabled && !checkedIn && filter !== 'past' &&
            <Text style={styles.checkinHint}>Arrival not confirmed</Text>}
        </View>
        {(quick.directionsUrl || quick.calendarUrl ||
          (!!onInviteFriend87&&!!inviteToken87&&canInviteMyEvent87(p,Date.now()))) &&
          <View style={styles.quickActions}>
          {!!quick.directionsUrl && <Pressable accessibilityRole="button"
            accessibilityLabel={`Directions to event: ${activity.title}`}
            accessibilityHint="Opens external maps with the destination only"
            disabled={busy} style={[styles.quickActionButton, busy && styles.disabled]}
            onPress={() => void openMyEventQuickAction(activity, 'directions')}>
            <Text style={styles.quickActionText}>⌖ Directions</Text>
          </Pressable>}
          {!!quick.calendarUrl && <Pressable accessibilityRole="button"
            accessibilityLabel={`Add event to Google Calendar: ${activity.title}`}
            accessibilityHint="Opens a prefilled draft to review and save"
            disabled={busy} style={[styles.quickActionButton, busy && styles.disabled]}
            onPress={() => void openMyEventQuickAction(activity, 'calendar')}>
            <Text style={styles.quickActionText}>▣ Calendar</Text>
          </Pressable>}
          {!!onInviteFriend87&&!!inviteToken87&&canInviteMyEvent87(p,Date.now())&&
            <Pressable accessibilityRole="button"
              accessibilityLabel={`Invite friend to event: ${activity.title}`}
              accessibilityHint="Choose an accepted friend; no message is sent automatically"
              disabled={busy} style={[styles.quickActionButton,busy&&styles.disabled]}
              onPress={()=>{
                if(busy||!canInviteMyEvent87(p,Date.now()))return;
                setInviteEvent87(p.activity_id);
              }}>
              <Text style={styles.quickActionText}>✉ Invite friend</Text>
            </Pressable>}
        </View>}
        <View style={styles.actions}>
          <Pressable accessibilityRole="button"
            accessibilityLabel={`Event details: ${activity.title}`}
            onPress={() => onOpenDetails(p)} style={styles.detailsButton}>
            <Text style={styles.detailsButtonText}>Event details</Text>
          </Pressable>
          {canChat && <Pressable accessibilityRole="button"
            accessibilityLabel={`Open chat: ${activity.title}`}
            onPress={() => onOpenChat(p)} disabled={busy}
            style={[styles.chatButton, busy && styles.disabled]}>
            <Text style={styles.chatButtonText}>Open chat {unread ? `· ${unread > 99 ? '99+' : unread} new` : '›'}</Text>
          </Pressable>}
        </View>
      </View>;
    })}
    </>}
    {!!inviteRow87&&!!inviteToken87&&!!onInviteFriend87&&
      <ActivityInvitePicker70 key={accountId+':'+inviteRow87.activity_id}
        token={inviteToken87} onClose={()=>setInviteEvent87(null)}
        onChoose={peer=>{
          const selected87=groups.upcoming.find(row=>row.activity_id===inviteEvent87);
          if(!selected87||!canInviteMyEvent87(selected87,Date.now())){
            setInviteEvent87(null);
            Alert.alert('Activity unavailable','This event can no longer be shared.');
            return;
          }
          setInviteEvent87(null);
          onInviteFriend87(selected87,peer);
        }}/>}
  </View>;
}

const baseStyles335=StyleSheet.create({
  section: { gap: 14, paddingVertical: 6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerText: { flex: 1, gap: 4 },
  heading:{fontSize:28,color:AM108.ink,fontWeight:'900',letterSpacing:-0.7},
  subtitle: { fontSize: 12, color: '#71839b' },
  refresh: { backgroundColor: '#eaf3ff', width: 42, height: 42,
    borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  refreshGlyph: { color: '#1769c2', fontSize: 26 },
  disabled: { opacity: 0.5 },
  calendarModeRow:{flexDirection:'row',gap:7,backgroundColor:'#ECEFFA',borderRadius:18,padding:5},
  calendarModeButton:{flex:1,minHeight:43,alignItems:'center',justifyContent:'center',borderRadius:11},
  calendarModeSelected:{backgroundColor:'#fff'},
  calendarModeText:{fontSize:13,fontWeight:'800',color:'#1769c2'},
  tabs:{flexDirection:'row',padding:5,gap:5,backgroundColor:'#EDF0F6',borderRadius:18},
  todayAgendaInfo: { backgroundColor: '#fff8e9', borderWidth: 1, borderColor: '#f5e6c3',
    borderRadius: 11, paddingHorizontal: 13, paddingVertical: 10 },
  todayAgendaInfoText: { color: '#856227', fontSize: 12, fontWeight: '700' },
  tab: { flex: 1, minHeight: 41, justifyContent: 'center', alignItems: 'center', borderRadius: 11 },
  selectedTab:{backgroundColor:AM108.surface,borderWidth:1,borderColor:'#DAE3F6'},
  tabText: { fontSize: 13, color: '#667b94', fontWeight: '700' },
  selectedTabText: { color: '#1769c2', fontWeight: '800' },
  searchRow:{flexDirection:'row',alignItems:'center',minHeight:52,
    borderWidth:1,borderColor:AM108.border,backgroundColor:AM108.surface,
    borderRadius:17,paddingHorizontal:13,gap:9},
  searchGlyph: { color: '#7088a4', fontSize: 25 },
  searchInput: { color: '#1a2c45', fontSize: 14, flex: 1, paddingVertical: 9 },
  searchClear: { minHeight: 38, minWidth: 38, alignItems: 'center', justifyContent: 'center' },
  searchClearText: { fontSize: 15, fontWeight: '700', color: '#59728e' },
  searchCount: { color: '#5f7693', fontSize: 12, paddingHorizontal: 3 },
  conflictBanner: { flexDirection: 'row', gap: 8, alignItems: 'center',
    backgroundColor: '#fff7e9', borderRadius: 12, borderWidth: 1,
    borderColor: '#eecf96', padding: 11 },
  conflictBannerCopy: { flex: 1, gap: 4 },
  conflictBannerTitle: { color: '#925720', fontWeight: '800', fontSize: 13 },
  conflictBannerDetail: { color: '#8b6c43', fontSize: 11 },
  conflictFilterButton: { minHeight: 43, paddingHorizontal: 12,
    borderRadius: 10, backgroundColor: '#f9e6c4', justifyContent: 'center' },
  conflictFilterActive: { backgroundColor: '#e8c57d' },
  conflictFilterText: { color: '#75471e', fontWeight: '800', fontSize: 11 },
  conflictFilterCount: { color: '#986125', fontWeight: '700', fontSize: 12 },
  conflictCardHint: { backgroundColor: '#fff7e9', padding: 9, borderRadius: 9 },
  conflictCardText: { color: '#91551f', fontSize: 12, fontWeight: '700' },
  empty: { padding: 24, alignItems: 'center', backgroundColor: '#f6f9fd',
    borderRadius: 16, gap: 10 },
  emptyIcon: { fontSize: 36 },
  emptyTitle: { fontSize: 17, color: '#23364e', fontWeight: '800', textAlign: 'center' },
  emptyDescription: { fontSize: 13, color: '#647a95', textAlign: 'center', lineHeight: 20 },
  browseButton: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12,
    backgroundColor: '#1769c2', marginTop: 6 },
  browseText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  card:{backgroundColor:AM108.surface,borderWidth:1,borderColor:AM108.border,
    borderRadius:22,padding:17,gap:12,shadowColor:'#152A4C',
    shadowOpacity:0.045,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2},
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, alignItems: 'center' },
  category: { backgroundColor: '#e8f2ff', color: '#1769c2', overflow: 'hidden',
    borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5, fontSize: 11, fontWeight: '700' },
  status: { fontSize: 11, color: '#1c7452', fontWeight: '800' },
  cancelledStatus: { color: '#b44643' },
  titleTap: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 30 },
  cardTitle:{color:AM108.ink,fontSize:18,fontWeight:'900',flex:1},
  chevron: { color: '#8094ac', fontSize: 28 },
  detailsLine: { fontSize: 13, color: '#536b86' },
  statusLine: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  participation: { backgroundColor: '#eaf6f0', color: '#28724c', fontWeight: '700',
    fontSize: 11, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6, overflow: 'hidden' },
  checkedIn: { color: '#146a4b' },
  unreadBadge: { color: '#fff', backgroundColor: '#c63b57', fontWeight: '800',
    fontSize: 11, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5, overflow: 'hidden' },
  checkinHint: { color: '#8b714b', fontSize: 11 },
  quickActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickActionButton: { borderRadius: 10, backgroundColor: '#eef5ff',
    minHeight: 43, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  quickActionText: { color: '#1769c2', fontSize: 12, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 9, borderTopWidth: 1, borderColor: '#eff2f7', paddingTop: 11 },
  detailsButton:{borderRadius:15,backgroundColor:'#EEF2F9',minHeight:48,
    paddingHorizontal:12,alignItems:'center',justifyContent:'center',flex:1},
  detailsButtonText: { color: '#516d8b', fontWeight: '700', fontSize: 12 },
  chatButton:{borderRadius:15,backgroundColor:AM108.primary,minHeight:48,
    paddingHorizontal:12,alignItems:'center',justifyContent:'center',flex:1},
  chatButtonText: { color: '#fff', fontWeight: '800', fontSize: 12 },
});

// v335: presentation-only night palette; preserve existing event callbacks.
const styles={...baseStyles335,...StyleSheet.create({
  section:{...baseStyles335.section,gap:12},
  heading:{...baseStyles335.heading,color:NIGHT334.text},
  subtitle:{...baseStyles335.subtitle,color:NIGHT334.muted},
  refresh:{...baseStyles335.refresh,backgroundColor:NIGHT334.control,width:44,height:44,borderRadius:24},
  refreshGlyph:{...baseStyles335.refreshGlyph,color:NIGHT334.accent},
  calendarModeRow:{...baseStyles335.calendarModeRow,backgroundColor:NIGHT334.control},
  calendarModeSelected:{...baseStyles335.calendarModeSelected,backgroundColor:NIGHT334.selection,borderWidth:1,borderColor:NIGHT334.accent},
  calendarModeText:{...baseStyles335.calendarModeText,color:NIGHT334.accent},
  tabs:{...baseStyles335.tabs,backgroundColor:NIGHT334.control},
  todayAgendaInfo:{...baseStyles335.todayAgendaInfo,backgroundColor:NIGHT334.notice,borderColor:NIGHT334.border},
  todayAgendaInfoText:{...baseStyles335.todayAgendaInfoText,color:NIGHT334.noticeText},
  selectedTab:{...baseStyles335.selectedTab,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  tabText:{...baseStyles335.tabText,color:NIGHT334.muted},
  selectedTabText:{...baseStyles335.selectedTabText,color:NIGHT334.onAccent},
  searchRow:{...baseStyles335.searchRow,borderColor:NIGHT334.border,backgroundColor:NIGHT334.search,borderRadius:19},
  searchGlyph:{...baseStyles335.searchGlyph,color:NIGHT334.muted},
  searchInput:{...baseStyles335.searchInput,color:NIGHT334.text},
  searchClearText:{...baseStyles335.searchClearText,color:NIGHT334.accent},
  searchCount:{...baseStyles335.searchCount,color:NIGHT334.muted},
  conflictBanner:{...baseStyles335.conflictBanner,backgroundColor:NIGHT334.notice,borderColor:NIGHT334.border},
  conflictBannerTitle:{...baseStyles335.conflictBannerTitle,color:NIGHT334.noticeText},
  conflictBannerDetail:{...baseStyles335.conflictBannerDetail,color:NIGHT334.noticeText},
  conflictFilterButton:{...baseStyles335.conflictFilterButton,backgroundColor:NIGHT334.notice},
  conflictFilterActive:{...baseStyles335.conflictFilterActive,backgroundColor:NIGHT334.notice},
  conflictFilterText:{...baseStyles335.conflictFilterText,color:NIGHT334.noticeText},
  conflictFilterCount:{...baseStyles335.conflictFilterCount,color:NIGHT334.noticeText},
  conflictCardHint:{...baseStyles335.conflictCardHint,backgroundColor:NIGHT334.notice},
  conflictCardText:{...baseStyles335.conflictCardText,color:NIGHT334.noticeText},
  empty:{...baseStyles335.empty,backgroundColor:NIGHT334.canvas},
  emptyTitle:{...baseStyles335.emptyTitle,color:NIGHT334.text},
  emptyDescription:{...baseStyles335.emptyDescription,color:NIGHT334.muted},
  browseButton:{...baseStyles335.browseButton,backgroundColor:NIGHT334.accent},
  browseText:{...baseStyles335.browseText,color:NIGHT334.onAccent},
  card:{...baseStyles335.card,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18,padding:14,shadowOpacity:0,elevation:0},
  category:{...baseStyles335.category,backgroundColor:NIGHT334.surface,color:NIGHT334.muted},
  status:{...baseStyles335.status,color:NIGHT334.greenText},
  cancelledStatus:{...baseStyles335.cancelledStatus,color:NIGHT334.dangerText},
  cardTitle:{...baseStyles335.cardTitle,color:NIGHT334.text},
  chevron:{...baseStyles335.chevron,color:NIGHT334.muted},
  detailsLine:{...baseStyles335.detailsLine,color:NIGHT334.muted},
  participation:{...baseStyles335.participation,backgroundColor:NIGHT334.greenSurface,color:NIGHT334.greenText},
  checkedIn:{...baseStyles335.checkedIn,color:NIGHT334.greenText},
  unreadBadge:{...baseStyles335.unreadBadge,color:NIGHT334.text,backgroundColor:NIGHT334.dangerSurface},
  checkinHint:{...baseStyles335.checkinHint,color:NIGHT334.noticeText},
  quickActionButton:{...baseStyles335.quickActionButton,backgroundColor:NIGHT334.control},
  quickActionText:{...baseStyles335.quickActionText,color:NIGHT334.accent},
  actions:{...baseStyles335.actions,borderColor:NIGHT334.border},
  detailsButton:{...baseStyles335.detailsButton,backgroundColor:NIGHT334.control},
  detailsButtonText:{...baseStyles335.detailsButtonText,color:NIGHT334.accent},
  chatButton:{...baseStyles335.chatButton,backgroundColor:NIGHT334.accent},
  chatButtonText:{...baseStyles335.chatButtonText,color:NIGHT334.onAccent},
})};
