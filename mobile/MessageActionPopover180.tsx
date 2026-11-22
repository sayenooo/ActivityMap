import React,{useEffect,useState} from 'react';
import {Modal,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';

export type MessageAnchor180={x:number;y:number};
type PopoverProps={
  anchor:MessageAnchor180|null;
  visible:boolean;
  onClose:()=>void;
  accessibilityLabel:string;
  children:React.ReactNode;
};
const MENU_WIDTH180=304;
const MIN_MARGIN180=12;
const MAX_MENU_HEIGHT180=460;

function clamp180(value:number,min:number,max:number):number{
  return Math.min(Math.max(value,min),max);
}
/**
 * Position an anchored context menu near the long-pressed bubble.
 * When insufficient room exists below, open upward; clamp to both edges
 * on small iPhones and landscape. No coordinates are persisted.
 */
export function messagePopoverPosition180(
  anchor:MessageAnchor180|null,width:number,height:number,measuredHeight=340,
){
  const w=Number.isFinite(width)&&width>0?width:375;
  const h=Number.isFinite(height)&&height>0?height:667;
  const menuWidth=Math.max(220,Math.min(MENU_WIDTH180,w-MIN_MARGIN180*2));
  const menuHeight=Math.max(1,Math.min(measuredHeight,MAX_MENU_HEIGHT180,h-72));
  const x=anchor&&Number.isFinite(anchor.x)?anchor.x:w/2;
  const y=anchor&&Number.isFinite(anchor.y)?anchor.y:h/2;
  const left=clamp180(x> w/2?x-menuWidth+36:x-36,MIN_MARGIN180,
    Math.max(MIN_MARGIN180,w-menuWidth-MIN_MARGIN180));
  const spaceBelow=h-y-18;
  const spaceAbove=y-48;
  let top:number;
  if(spaceBelow>=menuHeight+12)top=y+12;
  else if(spaceAbove>=menuHeight+12)top=y-menuHeight-12;
  else top=y-menuHeight/2;
  top=clamp180(top,48,Math.max(48,h-menuHeight-16));
  return {left,top,width:menuWidth,maxHeight:Math.max(150,h-64)};
}

/**
 * Telegram-style, lightweight contextual action popover. It is a transparent
 * overlay, not a separate chat view or a bottom sheet.
 * The host chat owns all permissions and action handlers.
 */
export default function MessageActionPopover180({
  anchor,visible,onClose,accessibilityLabel,children,
}:PopoverProps){
  const {width,height}=useWindowDimensions();
  const [measuredHeight,setMeasuredHeight]=useState(340);
  useEffect(()=>{if(!visible)setMeasuredHeight(340);},[visible]);
  const position=messagePopoverPosition180(anchor,width,height,measuredHeight);
  return <Modal visible={visible} animationType="fade" transparent
    presentationStyle="overFullScreen" statusBarTranslucent
    onRequestClose={onClose}>
    <View style={styles.cover} accessibilityViewIsModal>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message actions"
        style={styles.scrim} onPress={onClose}/>
      <View accessible accessibilityLabel={accessibilityLabel}
        style={[styles.menu,{left:position.left,top:position.top,
          width:position.width,maxHeight:position.maxHeight}]}
        onLayout={event=>{
          const actual=event.nativeEvent.layout.height;
          if(Math.abs(actual-measuredHeight)>6)setMeasuredHeight(actual);
        }}>
        <ScrollView keyboardShouldPersistTaps="always" nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.menuContent}>
          {children}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
const styles=StyleSheet.create({
  cover:{flex:1},
  scrim:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(0,0,0,0.54)'},
  menu:{position:'absolute',backgroundColor:'#29282F',borderRadius:19,
    borderWidth:1,borderColor:'#49434E',overflow:'hidden',
    shadowColor:'#000',shadowOpacity:0.36,shadowRadius:18,
    shadowOffset:{width:0,height:8},elevation:16},
  menuContent:{paddingHorizontal:8,paddingVertical:8,gap:7},
});
