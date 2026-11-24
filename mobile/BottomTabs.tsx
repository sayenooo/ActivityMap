import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { friendRequestBadge } from './friendRequests38';
import {AM108} from './activityMapTheme108';

export type MainTab = 'explore' | 'joined' | 'chats' | 'organize' | 'profile';

const TABS: { key: MainTab; title: string; glyph: string }[] = [
  { key: 'explore', title: 'Explore', glyph: '⌖' },
  { key: 'joined', title: 'My Events', glyph: '▣' },
  { key: 'chats', title: 'Chats', glyph: '◌' },
  { key: 'organize', title: 'Organize', glyph: '+' },
  { key: 'profile', title: 'Profile', glyph: '●' },
];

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
        tab.key==='organize'&&active===tab.key&&styles.createGlyphActive108]}>
        <Text style={[styles.glyph,active === tab.key&&styles.activeLabel,
          tab.key==='organize'&&styles.createGlyphText108,
          dark178&&styles.darkLabel178,dark178&&active===tab.key&&styles.darkActiveLabel178,
          dark178&&tab.key==='organize'&&styles.createGlyphText108]}>{tab.glyph}</Text>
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
  bar: { flexDirection:'row',minHeight:76,borderTopWidth:1,borderColor:'#e2eaf3',
    backgroundColor:'#fdfefe',paddingHorizontal:9,paddingTop:8,paddingBottom:9,
    shadowColor:'#203b60',shadowOffset:{width:0,height:-3},
    shadowOpacity:0.055,shadowRadius:12,elevation:7,gap:4 },
  tab: { flex:1,minWidth:0,minHeight:57,alignItems:'center',justifyContent:'center',
    gap:2,borderRadius:15,paddingHorizontal:2,borderWidth:1,borderColor:'transparent' },
  activeTab:{backgroundColor:AM108.primarySoft,borderColor:'#CCD8FF'},
  activeRail107:{position:'absolute',top:0,width:26,height:3,
    borderRadius:5,backgroundColor:AM108.primary},
  inactiveRail107:{opacity:0},
  glyphRow:{flexDirection:'row',alignItems:'center',gap:3,minHeight:27},
  createGlyphFrame108:{width:30,height:30,borderRadius:11,
    backgroundColor:AM108.primary,justifyContent:'center',alignItems:'center'},
  createGlyphActive108:{backgroundColor:AM108.primaryDark},
  createGlyphText108:{color:'#FFFFFF',fontSize:24,lineHeight:27,fontWeight:'800'},
  unreadBadge: { minWidth:18,height:18,paddingHorizontal:5,borderRadius:9,
    backgroundColor:'#db4863',justifyContent:'center',alignItems:'center' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  glyph: {color:'#687c93',fontSize:22,lineHeight:27,fontWeight:'700'},
  label: {color:'#687c93',fontSize:10,fontWeight:'700'},
  activeLabel:{color:AM108.primaryDark,fontWeight:'900'},
  darkBar178:{backgroundColor:'#1D1D22',borderColor:'#303037',shadowColor:'#000',shadowOpacity:0.18},
  darkTab178:{borderColor:'transparent'},
  darkActiveTab178:{backgroundColor:'#31303B',borderColor:'#31303B'},
  darkRail178:{backgroundColor:'#C5A5FF'},
  darkLabel178:{color:'#9C9DA7'},
  darkActiveLabel178:{color:'#E1C9FF',fontWeight:'900'},
  darkUnreadBadge178:{backgroundColor:'#B99AEE'},
});
