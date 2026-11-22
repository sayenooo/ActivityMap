import React,{useEffect,useState} from 'react';
import {Modal,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';

import {messagePopoverPosition180} from './messagePopoverPosition180';
import type {MessageAnchor180} from './messagePopoverPosition180';

type PopoverProps={
  anchor:MessageAnchor180|null;
  visible:boolean;
  onClose:()=>void;
  accessibilityLabel:string;
  children:React.ReactNode;
};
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
      <View accessibilityLabel={accessibilityLabel}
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
