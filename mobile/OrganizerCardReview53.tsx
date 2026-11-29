import {NIGHT334} from './activityMapTheme108';
import React from 'react';
import {StyleSheet,Text,View} from 'react-native';
import ExploreActivityCard from './ExploreActivityCard';
import {organizerPublicPreview53} from './organizerPublicPreview53';
import type {Draft,ManagedActivity} from './organizerValidation';

type Props={
  draft:Draft;
  startAt:string|null;
  endAt:string|null;
  editing:ManagedActivity|null;
  now:number;
};

/** Organizer Public Preview v53.0: the real Explore card, without live actions. */
export default function OrganizerPublicPreview53({draft,startAt,endAt,editing,now}:Props){
  const preview=organizerPublicPreview53(draft,startAt,endAt,editing);
  return <View style={styles.frame}>
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text style={styles.overline}>ACTIVITYMAP · EXPLORE CARD</Text>
        <Text style={styles.heading}>What people will see</Text>
      </View>
      <View style={styles.previewFlag}>
        <Text style={styles.previewFlagText}>PREVIEW ONLY</Text>
      </View>
    </View>
    {preview.activity && (!editing || editing.status==='ACTIVE') ?
      <ExploreActivityCard activity={preview.activity}
        onOpen={()=>undefined} preview now={now} night334/> :
      <View style={styles.incomplete} accessibilityRole="alert">
        <Text style={styles.incompleteTitle}>
          {editing && editing.status!=='ACTIVE'
            ? 'This activity is not currently in Explore'
            : 'Your card is not ready yet'}
        </Text>
        <Text style={styles.incompleteText}>
          {editing && editing.status!=='ACTIVE' ? preview.visibilityNote
            : `Check ${preview.issues.join(', ')}. Fix these fields to see the participant card.`}
        </Text>
      </View>}
    <View style={styles.details}>
      {preview.duration&&<Text style={styles.duration}>
        ◷ Duration · {preview.duration}
      </Text>}
      <Text style={styles.note}>{preview.visibilityNote}</Text>
      {draft.attendanceEnabled&&<Text style={styles.note}>
        ✓ Attendance check-in enabled · Participants see this in activity details
      </Text>}
      <Text style={styles.disclaimer}>
        This preview does not publish, register anyone, or reserve a place.
        Actual availability and visibility are determined by the server.
      </Text>
    </View>
  </View>;
}

const baseStyles336=StyleSheet.create({
  frame:{backgroundColor:'#f2f7fc',borderRadius:17,padding:11,gap:11,
    borderWidth:1,borderColor:'#d8e6f6'},
  header:{flexDirection:'row',alignItems:'center',gap:9},
  headerCopy:{flex:1,gap:4},
  overline:{fontSize:10,fontWeight:'800',color:'#5881a9',letterSpacing:0.6},
  heading:{fontSize:15,fontWeight:'800',color:'#1d3857'},
  previewFlag:{backgroundColor:'#dcecff',paddingHorizontal:8,paddingVertical:6,
    borderRadius:8},
  previewFlagText:{fontSize:9,fontWeight:'800',color:'#1769c2'},
  incomplete:{padding:18,backgroundColor:'#fff',borderRadius:13,
    borderWidth:1,borderColor:'#e5eaf2',gap:7},
  incompleteTitle:{fontSize:15,fontWeight:'800',color:'#24415f'},
  incompleteText:{fontSize:12,color:'#8c6730',lineHeight:19},
  details:{gap:6,paddingHorizontal:2},
  duration:{fontSize:12,fontWeight:'800',color:'#2c618b'},
  note:{fontSize:11,color:'#597088',lineHeight:17},
  disclaimer:{fontSize:11,color:'#6c8097',lineHeight:17},
});

// v336: presentation-only night palette, existing organizer actions unchanged.
const styles={...baseStyles336,...StyleSheet.create({
  frame:{...baseStyles336.frame,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border,borderRadius:18},
  overline:{...baseStyles336.overline,color:NIGHT334.accent},
  heading:{...baseStyles336.heading,color:NIGHT334.text},
  previewFlag:{...baseStyles336.previewFlag,backgroundColor:NIGHT334.control},
  previewFlagText:{...baseStyles336.previewFlagText,color:NIGHT334.accent},
  incomplete:{...baseStyles336.incomplete,backgroundColor:NIGHT334.surface,borderColor:NIGHT334.border},
  incompleteTitle:{...baseStyles336.incompleteTitle,color:NIGHT334.text},
  incompleteText:{...baseStyles336.incompleteText,color:NIGHT334.noticeText},
  duration:{...baseStyles336.duration,color:NIGHT334.accent},
  note:{...baseStyles336.note,color:NIGHT334.muted},
  disclaimer:{...baseStyles336.disclaimer,color:NIGHT334.muted},
})};
