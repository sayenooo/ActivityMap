import React,{useEffect,useState} from 'react';
import {Modal,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';

import {messagePopoverPosition180} from './messagePopoverPosition180';
import type {MessageAnchor180} from './messagePopoverPosition180';

type PopoverProps={
  anchor:MessageAnchor180|null;
  visible:boolean;
  onClose:()=>void;
  onDismiss?:()=>void;
  accessibilityLabel:string;
  children:React.ReactNode;
};
/**
 * Telegram-style, lightweight contextual action popover. It is a transparent
 * overlay, not a separate chat view or a bottom sheet.
 * The host chat owns all permissions and action handlers.
 */
export default function MessageActionPopover180({
  anchor,visible,onClose,onDismiss,accessibilityLabel,children,
}:PopoverProps){
  const {width,height}=useWindowDimensions();
  const [viewport181,setViewport181]=useState<{width:number;height:number}|null>(null);
  const [measuredHeight,setMeasuredHeight]=useState<number|null>(null);
  // The native modal viewport can differ from the non-modal window (status bar).
  // Measure the true menu height before revealing it, so it cannot visibly jump.
  useEffect(()=>{if(!visible)setMeasuredHeight(null);},[visible]);
  const position=messagePopoverPosition180(anchor,viewport181?.width??width,
    viewport181?.height??height,measuredHeight??340);
  return <Modal visible={visible} animationType="fade" transparent
    presentationStyle="overFullScreen" statusBarTranslucent
    onRequestClose={onClose} onDismiss={onDismiss}>
    <View style={styles.cover} accessibilityViewIsModal
      onAccessibilityEscape={onClose}
      onLayout={({nativeEvent:{layout}})=>{
        if(layout.width<100||layout.height<100)return;
        setViewport181(previous=>previous&&
          Math.abs(previous.width-layout.width)<1&&Math.abs(previous.height-layout.height)<1
          ?previous:{width:layout.width,height:layout.height});
      }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message actions"
        style={styles.scrim} onPress={onClose}/>
      <View accessibilityLabel={accessibilityLabel}
        pointerEvents={measuredHeight===null?'none':'auto'}
        style={[styles.menu,measuredHeight===null&&styles.measuring181,
          {left:position.left,top:position.top,
          width:position.width,maxHeight:position.maxHeight}]}
        onLayout={event=>{
          const actual=event.nativeEvent.layout.height;
          if(measuredHeight===null||Math.abs(actual-measuredHeight)>6)
            setMeasuredHeight(actual);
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
  measuring181:{opacity:0},
});
