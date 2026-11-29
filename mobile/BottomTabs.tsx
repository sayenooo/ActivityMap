import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { friendRequestBadge } from './friendRequests38';
import {AM108} from './activityMapTheme108';
import {NIGHT334} from './activityMapTheme108';

export type MainTab = 'explore' | 'joined' | 'chats' | 'organize' | 'profile';

const TABS: { key: MainTab; title: string }[] = [
  { key: 'explore', title: 'Explore' },
  { key: 'joined', title: 'My Events' },
  { key: 'chats', title: 'Chats' },
  { key: 'organize', title: 'Organize' },
  { key: 'profile', title: 'Profile' },
];

// Local native-view icons. No icon font, remote image or new dependency.
function TabIcon305({tab,color}:{tab:MainTab;color:string}){
  const line={borderColor:color};
  const fill={backgroundColor:color};
  return <View accessible={false} style={styles.iconCanvas305}>
    {tab==='explore'?<>
      <View style={[styles.compass305,line]}/>
      <View style={[styles.needle305,line]}/>
    </>:tab==='joined'?<>
      <View style={[styles.calendar305,line]}/>
      <View style={[styles.calendarLine305,fill]}/>
      <View style={[styles.calendarPinLeft305,fill]}/>
      <View style={[styles.calendarPinRight305,fill]}/>
    </>:tab==='chats'?<>
      <View style={[styles.bubble305,line]}/>
      <View style={[styles.bubbleTail305,line]}/>
      <View style={[styles.bubbleLine305,fill]}/>
    </>:tab==='organize'?<>
      <View style={[styles.plusHorizontal305,fill]}/>
      <View style={[styles.plusVertical305,fill]}/>
    </>:<>
      <View style={[styles.personHead305,line]}/>
      <View style={[styles.personBody305,line]}/>
    </>}
  </View>;
}

type Props = { active: MainTab; onSelect: (tab: MainTab) => void;
  joinedUnread?: number; organizerUnread?: number; totalUnread?: number;
  profileRequests?: number | null; dark178?: boolean };

export default function BottomTabs({ active, onSelect, joinedUnread = 0, organizerUnread = 0,
  totalUnread = 0, profileRequests = null, dark178 = false }: Props) {
  return <View style={[styles.bar,dark178&&styles.darkBar178]} accessibilityRole="tablist">
    {TABS.map(tab => <Pressable
      key={tab.key}
      accessibilityRole="tab"
      accessibilityLabel={tab.title}
      accessibilityState={{ selected: active === tab.key }}
      onPress={() => onSelect(tab.key)}
      style={[styles.tab, active === tab.key && styles.activeTab,
        dark178&&styles.darkTab178,dark178&&active===tab.key&&styles.darkActiveTab178]}>
      <View style={[styles.activeRail107,active !== tab.key&&styles.inactiveRail107,
        dark178&&styles.darkRail178]}/>
      <View style={[styles.glyphRow,
        tab.key==='organize'&&styles.createGlyphFrame108,
        tab.key==='organize'&&active===tab.key&&styles.createGlyphActive108,
        dark178&&tab.key==='organize'&&styles.nightCreate339]}>
        <TabIcon305 tab={tab.key} color={tab.key==='organize'?(dark178?NIGHT334.onAccent:AM108.surface):
          dark178?(active===tab.key?NIGHT334.accent:NIGHT334.muted):
          active===tab.key?AM108.primaryDark:AM108.textSecondary}/>
        {((tab.key === 'joined' ? joinedUnread : tab.key === 'organize' ? organizerUnread : tab.key === 'chats' ? totalUnread : 0) > 0 ||
          (tab.key === 'profile' && friendRequestBadge(profileRequests) !== null)) &&
          <View style={[styles.unreadBadge,dark178&&styles.darkUnreadBadge178]}>
            <Text style={styles.badgeText}>
              {tab.key === 'profile' ? friendRequestBadge(profileRequests) :
                (tab.key === 'joined' ? joinedUnread : tab.key === 'organize' ? organizerUnread : totalUnread) > 99 ? '99+' :
                  String(tab.key === 'joined' ? joinedUnread : tab.key === 'organize' ? organizerUnread : totalUnread)}
            </Text>
          </View>}
      </View>
      <Text style={[styles.label,active === tab.key&&styles.activeLabel,
        dark178&&styles.darkLabel178,dark178&&active===tab.key&&styles.darkActiveLabel178]} numberOfLines={1}>{tab.title}</Text>
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  bar: { flexDirection:'row',minHeight:72,borderTopWidth:1,borderColor:AM108.border,
    backgroundColor:AM108.surface,paddingHorizontal:8,paddingTop:7,paddingBottom:8,
    gap:4 },
  tab: { flex:1,minWidth:0,minHeight:57,alignItems:'center',justifyContent:'center',
    gap:2,borderRadius:15,paddingHorizontal:2,borderWidth:1,borderColor:'transparent' },
  activeTab:{backgroundColor:AM108.primarySoft,borderColor:'transparent'},
  activeRail107:{position:'absolute',top:0,width:26,height:3,
    borderRadius:5,backgroundColor:AM108.primary},
  inactiveRail107:{opacity:0},
  glyphRow:{position:'relative',alignItems:'center',justifyContent:'center',minHeight:30},
  iconCanvas305:{width:24,height:24,position:'relative'},
  compass305:{position:'absolute',left:2,top:2,width:20,height:20,borderWidth:1.8,borderRadius:10},
  needle305:{position:'absolute',left:9,top:6,width:6,height:12,borderWidth:1.7,transform:[{rotate:'42deg'}],borderRadius:3},
  calendar305:{position:'absolute',left:2,top:5,width:20,height:17,borderWidth:1.8,borderRadius:4},
  calendarLine305:{position:'absolute',left:3,right:3,top:10,height:1.8},
  calendarPinLeft305:{position:'absolute',left:7,top:2,width:2,height:6,borderRadius:1},
  calendarPinRight305:{position:'absolute',right:7,top:2,width:2,height:6,borderRadius:1},
  bubble305:{position:'absolute',left:2,top:3,width:20,height:16,borderWidth:1.8,borderRadius:6},
  bubbleTail305:{position:'absolute',left:5,top:16,width:7,height:6,borderLeftWidth:1.8,borderBottomWidth:1.8,transform:[{skewY:'-30deg'}]},
  bubbleLine305:{position:'absolute',left:7,right:7,top:10,height:1.8,borderRadius:1},
  plusHorizontal305:{position:'absolute',left:5,right:5,top:11,height:2,borderRadius:1},
  plusVertical305:{position:'absolute',top:5,bottom:5,left:11,width:2,borderRadius:1},
  personHead305:{position:'absolute',left:8,top:2,width:8,height:8,borderRadius:4,borderWidth:1.8},
  personBody305:{position:'absolute',left:4,top:13,width:16,height:9,borderWidth:1.8,borderTopLeftRadius:7,borderTopRightRadius:7,borderBottomLeftRadius:3,borderBottomRightRadius:3},
  createGlyphFrame108:{width:30,height:30,borderRadius:11,
    backgroundColor:AM108.primary,justifyContent:'center',alignItems:'center'},
  createGlyphActive108:{backgroundColor:AM108.primaryDark},
  createGlyphText108:{color:'#FFFFFF',fontSize:24,lineHeight:27,fontWeight:'800'},
  unreadBadge: { position:'absolute',top:-3,right:-12,minWidth:18,height:18,paddingHorizontal:5,borderRadius:9,
    backgroundColor:'#db4863',justifyContent:'center',alignItems:'center' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  glyph: {color:'#687c93',fontSize:22,lineHeight:27,fontWeight:'700'},
  label: {color:AM108.textSecondary,fontSize:10,fontWeight:'600'},
  activeLabel:{color:AM108.primaryDark,fontWeight:'900'},
  darkBar178:{backgroundColor:'#1D1D22',borderColor:'#303037',shadowColor:'#000',shadowOpacity:0.18},
  darkTab178:{borderColor:'transparent'},
  darkActiveTab178:{backgroundColor:NIGHT334.selection,borderColor:'transparent'},
  nightCreate339:{backgroundColor:NIGHT334.accent},
  darkRail178:{backgroundColor:NIGHT334.accent},
  darkLabel178:{color:NIGHT334.muted},
  darkActiveLabel178:{color:NIGHT334.accent,fontWeight:'800'},
  darkUnreadBadge178:{backgroundColor:'#B7415C'},
});
