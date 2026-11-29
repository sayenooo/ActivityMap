import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { displayEventTime } from './timeUI';
import { activityTimeBadge } from './activityCardPresentation';
import { activityCardFacts89 } from './activityCardFacts89';
import { activityCardAction95 } from './activityCardAction95';
import {AM108,activityCategoryVisual108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';

export type ExploreCardEvent = {
  id: string; title: string; description: string; category: string;
  location_name: string; start_at: string; end_at: string;
  capacity: number | null; registration_open: boolean;
  status?: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  attendance_enabled: boolean;
};

type Props = {
  activity: ExploreCardEvent;
  onOpen: (activity: ExploreCardEvent) => void;
  compact?: boolean;
  /** Night presentation only; explicit preview opt-in keeps the actual Explore appearance. */
  night334?: boolean;
  /** v53: identical card visuals but no navigation when shown as a draft preview. */
  preview?: boolean;
  /** Caller clock is shared with Explore's 30-second freshness tick. */
  now?: number;
  onShowOnMap?: (activity: ExploreCardEvent) => void;
};

function categoryEmoji(value: string): string {
  const text = value.toLowerCase();
  if (/sport|fit|yoga|basket|lacrosse|soccer|run|gym/.test(text)) return '🏃';
  if (/study|learn|tech|cod|workshop|education/.test(text)) return '📚';
  if (/art|museum|music|dance|paint|creative/.test(text)) return '🎨';
  if (/hik(?:e|ing)|nature|walk|outdoor|travel/.test(text)) return '🌿';
  if (/coffee|food|social|meet/.test(text)) return '☕';
  return '✨';
}

/** A lightweight card: real activity data only, with no invented rating/image. */
export default function ExploreActivityCard({ activity, onOpen, compact = false, preview = false, now = Date.now(), onShowOnMap, night334 = false }: Props) {
  const styles = night334 ? nightCardStyles334 : baseCardStyles334;
  const category = activity.category.trim() || 'Activity';
  const visual108=activityCategoryVisual108(category);
  const description = activity.description?.trim();
  // Activity Card v23.0: schedule labels are based on event instants, not guesses about open spots.
  const schedule = activityTimeBadge(activity, now);
  const facts89 = activityCardFacts89(activity, now);
  const action95 = activityCardAction95(activity, now);
  // Preview and Explore share the exact same content and styles. A draft
  // renders inside View, never a dummy clickable Pressable.
  const cardContent = <>
    <View style={styles.topRow}>
      <View style={[styles.emojiCircle,{backgroundColor:visual108.tint}]}>
        <Text style={styles.emoji}>{categoryEmoji(category)}</Text>
      </View>
      <View style={styles.titleGroup}>
        <View style={styles.badgeRow}>
          <Text style={[styles.category,
            {backgroundColor:visual108.tint,color:visual108.accent}]}>{category}</Text>
          <Text accessibilityLabel={`Activity schedule: ${schedule.label}`}
            style={[styles.scheduleBadge,
              schedule.tone === 'live' && styles.scheduleLive,
              schedule.tone === 'soon' && styles.scheduleSoon]}>
            {schedule.label}
          </Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>{activity.title}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </View>
    {!compact && !!description && <Text style={styles.description} numberOfLines={2}>{description}</Text>}
    <View style={styles.infoRow}>
      <Text style={styles.info} numberOfLines={2}>📅 {displayEventTime(activity.start_at)}</Text>
      <Text style={styles.info} numberOfLines={2}>📍 {activity.location_name}</Text>
    </View>
    <View style={styles.footer89}>
      <View style={styles.statusRow89}>
        <Text accessibilityLabel={`Activity registration: ${facts89.statusLabel}`}
          style={[styles.status89,
            facts89.statusTone === 'open' && styles.statusOpen89,
            facts89.statusTone === 'closed' && styles.statusClosed89]}>
          {facts89.statusLabel}
        </Text>
        <Text style={styles.duration89} numberOfLines={1}>⏱ {facts89.durationLabel}</Text>
      </View>
      <Text accessibilityLabel={`Activity capacity limit: ${facts89.capacityLabel}`}
        style={styles.capacity89}>{facts89.capacityLabel}</Text>
      {!compact&&facts89.showAvailabilityNote&&
        <Text style={styles.availabilityNote89}>
          Registration is not a confirmed place. Check details before joining.
        </Text>}
    </View>
  </>;
  return <View style={[styles.card, compact && styles.compact]}>
    <View style={[styles.accent108,{backgroundColor:visual108.accent}]}/>
    {preview ? <View style={styles.cardBody}>{cardContent}</View> :
      <Pressable accessibilityRole="button"
        accessibilityLabel={`View activity: ${activity.title}`}
        onPress={() => onOpen(activity)} style={styles.cardBody}>
        {cardContent}
      </Pressable>}
    {!preview && !compact && <View style={styles.cardActions95}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={`${action95.label}: ${activity.title}`}
        accessibilityHint={action95.hint}
        onPress={() => onOpen(activity)}
        style={[styles.primaryAction95,
          action95.tone === 'available' && styles.primaryActionAvailable95]}>
        <Text style={[styles.primaryActionText95,
          action95.tone === 'available' && styles.primaryActionTextAvailable95]}
          numberOfLines={2}>{action95.label}</Text>
        <Text style={[styles.primaryActionArrow95,
          action95.tone==='available'&&styles.primaryActionArrowAvailable108]}>›</Text>
      </Pressable>
      {!!onShowOnMap && <Pressable accessibilityRole="button"
        accessibilityLabel={`Show ${activity.title} on map`}
        onPress={() => onShowOnMap(activity)}
        style={[styles.showOnMapButton,styles.showOnMapInline95]}>
        <Text style={styles.showOnMapText}>⌖ Show on map</Text>
        <Text style={styles.showOnMapArrow}>›</Text>
      </Pressable>}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  card:{backgroundColor:AM108.surface,borderRadius:AM108.radius.card,
    borderWidth:1,borderColor:AM108.border,padding:AM108.spacing.lg,gap:AM108.spacing.md},
  accent108:{width:30,height:4,borderRadius:2,marginBottom:-3},
  compact: { padding: 12, gap: 8 },
  cardBody: { gap: 10, minHeight: 44 },
  cardActions95: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 8 },
  primaryAction95:{flex:1.35,minWidth:126,minHeight:48,
    flexDirection:'row',alignItems:'center',justifyContent:'space-between',
    borderRadius:15,paddingHorizontal:14,borderWidth:1,
    borderColor:'#DCE5FF',backgroundColor:AM108.primarySoft},
  primaryActionAvailable95:{borderColor:AM108.primary,backgroundColor:AM108.primary},
  primaryActionText95: { fontSize: 12, fontWeight: '800', color: '#1769c2', flexShrink: 1 },
  primaryActionTextAvailable95:{color:'#FFFFFF'},
  primaryActionArrow95:{fontSize:23,color:AM108.primary,marginLeft:4},
  primaryActionArrowAvailable108:{color:'#FFFFFF'},
  showOnMapButton:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',
    minHeight:48,paddingHorizontal:12,borderRadius:15,backgroundColor:'#F1F4FB'},
  showOnMapInline95: { flex: 1, minWidth: 112, paddingHorizontal: 9 },
  showOnMapText: { color: '#1769c2', fontSize: 13, fontWeight: '700' },
  showOnMapArrow: { color: '#1769c2', fontSize: 23 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  emojiCircle:{width:48,height:48,backgroundColor:AM108.primarySoft,
    borderRadius:15,justifyContent:'center',alignItems:'center'},
  emoji: { fontSize: 24 },
  titleGroup: { flex: 1, gap: 5 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  category:{color:AM108.primary,fontSize:10,fontWeight:'900',
    overflow:'hidden',paddingHorizontal:9,paddingVertical:5,borderRadius:99},
  scheduleBadge: { color: '#596f88', fontSize: 11, fontWeight: '700',
    backgroundColor: '#eef2f6', borderRadius: 8, overflow: 'hidden',
    paddingHorizontal: 8, paddingVertical: 4 },
  scheduleLive: { color: '#176944', backgroundColor: '#e1f6e9' },
  scheduleSoon: { color: '#a45a14', backgroundColor: '#fff1db' },
  title:{color:AM108.ink,fontSize:AM108.type.title,lineHeight:26,fontWeight:'800',
    letterSpacing:-0.45},
  chevron: { color: '#6c85a6', fontSize: 29, fontWeight: '400' },
  description: { color: AM108.textSecondary, fontSize: 14, lineHeight: 21 },
  infoRow: { gap: 7 },
  info: { color: '#4f657e', fontSize: 12, lineHeight: 18 },
  footer89:{borderTopWidth:1,borderColor:'#edf1f6',paddingTop:10,gap:7},
  statusRow89:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8},
  status89:{fontSize:11,fontWeight:'800',paddingHorizontal:9,paddingVertical:5,
    borderRadius:8,overflow:'hidden',backgroundColor:'#eef2f6',color:'#50667f'},
  statusOpen89:{backgroundColor:'#e5f6ec',color:'#176746'},
  statusClosed89:{backgroundColor:'#fff1e6',color:'#99622b'},
  duration89:{fontSize:11,color:'#536c86',fontWeight:'700'},
  capacity89:{fontSize:11,color:'#536c86',fontWeight:'700'},
  availabilityNote89:{fontSize:12,lineHeight:17,color:AM108.textSecondary},
  footer: { borderTopWidth: 1, borderColor: '#edf1f6', paddingTop: 9,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  status: { color: '#176746', fontWeight: '700', fontSize: 11 },
  closed: { color: '#a1632d' },
  capacity: { color: '#718298', fontSize: 11 },
});

// Explore can adopt Chats' palette without changing Organizer draft previews.
const baseCardStyles334=styles;
const nightCardStyles334=StyleSheet.create({
  ...baseCardStyles334,
  card:{...styles.card,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  primaryAction95:{...styles.primaryAction95,backgroundColor:NIGHT334.control,borderColor:NIGHT334.border},
  primaryActionAvailable95:{...styles.primaryActionAvailable95,backgroundColor:NIGHT334.accent,borderColor:NIGHT334.accent},
  primaryActionText95:{...styles.primaryActionText95,color:NIGHT334.accent},
  primaryActionTextAvailable95:{color:NIGHT334.onAccent},
  primaryActionArrow95:{...styles.primaryActionArrow95,color:NIGHT334.accent},
  primaryActionArrowAvailable108:{color:NIGHT334.onAccent},
  showOnMapButton:{...styles.showOnMapButton,backgroundColor:NIGHT334.control},
  showOnMapText:{...styles.showOnMapText,color:NIGHT334.accent},
  showOnMapArrow:{...styles.showOnMapArrow,color:NIGHT334.accent},
  scheduleBadge:{...styles.scheduleBadge,backgroundColor:NIGHT334.control,color:NIGHT334.muted},
  scheduleLive:{backgroundColor:NIGHT334.greenSurface,color:NIGHT334.greenText},
  scheduleSoon:{backgroundColor:NIGHT334.notice,color:NIGHT334.noticeText},
  title:{...styles.title,color:NIGHT334.text},
  chevron:{...styles.chevron,color:NIGHT334.muted},
  description:{...styles.description,color:NIGHT334.muted},
  info:{...styles.info,color:NIGHT334.muted},
  footer89:{...styles.footer89,borderColor:NIGHT334.border},
  status89:{...styles.status89,backgroundColor:NIGHT334.control,color:NIGHT334.muted},
  statusOpen89:{backgroundColor:NIGHT334.greenSurface,color:NIGHT334.greenText},
  statusClosed89:{backgroundColor:NIGHT334.notice,color:NIGHT334.noticeText},
  duration89:{...styles.duration89,color:NIGHT334.muted},
  capacity89:{...styles.capacity89,color:NIGHT334.muted},
  availabilityNote89:{...styles.availabilityNote89,color:NIGHT334.muted},
});
