import React from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {AM108} from './activityMapTheme108';

type Props={
 total:number;onMap:()=>void;onList:()=>void;mode:'map'|'list';
};

/**
 * v108 premium Explore hero, inspired by the visual rhythm of fitness
 * discovery apps, with ActivityMap's own colors, copy and functionality.
 * Count only from the already-visible filtered list; buttons use old routes.
 */
export default function DiscoverHero108({total,onMap,onList,mode}:Props){
 const count=Number.isSafeInteger(total)&&total>=0?total:0;
 return <View style={styles.hero}>
   <View pointerEvents="none" style={styles.orbit}/>
   <View pointerEvents="none" style={styles.orbitCenter}/>
   <View pointerEvents="none" style={styles.dot}/>
   <View style={styles.copy}>
     <View style={styles.kicker}>
       <View style={styles.kickerDot}/>
       <Text style={styles.kickerText}>ACTIVITYMAP  /  DISCOVER</Text>
     </View>
     <Text style={styles.heading}>Go out.{"\n"}Find your people.</Text>
     <Text style={styles.caption}>New experiences start with one tap.</Text>
     <View style={styles.bottom}>
       <View style={styles.counter}>
         <Text style={styles.counterNumber}>{count}</Text>
         <Text style={styles.counterLabel}>matching activities</Text>
       </View>
       <View style={styles.ctas}>
         <Pressable accessibilityRole="button" accessibilityLabel="Explore activities on the map"
           accessibilityState={{selected:mode==='map'}} onPress={onMap}
           style={[styles.primary,mode==='map'&&styles.primaryActive]}>
           <Text style={styles.primaryText}>⌖ Map</Text>
         </Pressable>
         <Pressable accessibilityRole="button" accessibilityLabel="Browse activities in a list"
           accessibilityState={{selected:mode==='list'}} onPress={onList}
           style={[styles.secondary,mode==='list'&&styles.secondaryActive]}>
           <Text style={styles.secondaryText}>☷ List</Text>
         </Pressable>
       </View>
     </View>
   </View>
 </View>;
}
const styles=StyleSheet.create({
 hero:{position:'relative',overflow:'hidden',borderRadius:26,
  backgroundColor:AM108.ink,padding:21,minHeight:241,
  shadowColor:'#101B39',shadowOpacity:0.12,shadowRadius:16,
  shadowOffset:{width:0,height:7},elevation:5},
 orbit:{position:'absolute',right:-79,top:-94,width:245,height:245,
  borderRadius:125,backgroundColor:'#245BFF',opacity:0.9},
 orbitCenter:{position:'absolute',right:9,top:13,width:95,height:95,
  borderRadius:49,backgroundColor:'#7469FF',opacity:0.75},
 dot:{position:'absolute',right:55,top:91,width:26,height:26,
  borderRadius:13,backgroundColor:AM108.lime},
 copy:{gap:13},
 kicker:{flexDirection:'row',alignItems:'center',gap:7},
 kickerDot:{width:7,height:7,borderRadius:4,backgroundColor:AM108.lime},
 kickerText:{fontSize:9,fontWeight:'900',color:'#DDE5FF',letterSpacing:1.3},
 heading:{color:'#FFFFFF',fontSize:29,lineHeight:34,fontWeight:'900',
  letterSpacing:-0.6,maxWidth:'84%'},
 caption:{color:'#CAD5EE',fontSize:12,fontWeight:'600'},
 bottom:{gap:12,marginTop:2},
 counter:{flexDirection:'row',alignItems:'baseline',gap:7},
 counterNumber:{fontSize:22,fontWeight:'900',color:AM108.lime},
 counterLabel:{fontSize:11,color:'#D2DCED',fontWeight:'600'},
 ctas:{flexDirection:'row',alignItems:'center',gap:9},
 primary:{flex:1,minWidth:0,minHeight:45,alignItems:'center',justifyContent:'center',
  backgroundColor:AM108.primary,borderRadius:14},
 primaryActive:{borderWidth:1,borderColor:AM108.lime},
 primaryText:{color:'#FFFFFF',fontSize:13,fontWeight:'900'},
 secondary:{flex:1,minWidth:0,minHeight:45,alignItems:'center',justifyContent:'center',
  backgroundColor:'#FFFFFF',borderRadius:14},
 secondaryActive:{backgroundColor:AM108.lime},
 secondaryText:{color:AM108.ink,fontSize:13,fontWeight:'900'},
});
