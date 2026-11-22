import React,{useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Image,StyleSheet,Text,View} from 'react-native';
import {privateGroupPhotoSource124} from './groupPhotoViewer124';
import {groupMediaPresentation186} from './groupMediaPresentation186';
import type {PhotoAlbumPosition188} from './photoAlbum188';

/** Private group media as an inline messenger attachment.
 * Only server-visible photos request media bytes; bearer auth stays in headers.
 * Fullscreen photo opening remains on the parent's existing bubble Pressable.
 * Video opens through the caller's authenticated, short-lived link endpoint.
 */
type Props={
  messageId:string;
  media:unknown;
  deletedAt?:string|null;
  activityId?:string;
  authToken?:string;
  baseUrl:string;
  canOpenPhoto:boolean;
  album?:PhotoAlbumPosition188;
};

export default function GroupMediaBubble186({
  messageId,media,deletedAt,activityId,authToken,baseUrl,
  canOpenPhoto,album,
}:Props){
  const presentation=groupMediaPresentation186(media,deletedAt);
  const source=useMemo(()=>presentation.display==='photo'&&activityId&&authToken
    ?privateGroupPhotoSource124(baseUrl,activityId,messageId,authToken):null,
    [presentation.display,baseUrl,activityId,messageId,authToken]);
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{setLoading(true);setFailed(false);},
    [messageId,activityId,authToken,presentation.display]);

  if(presentation.display==='none')return null;

  if(presentation.display==='status')return <View style={styles.statusCard}>
    <Text style={styles.statusIcon} accessibilityElementsHidden>◷</Text>
    <Text style={styles.statusText} accessibilityLabel={presentation.label}>
      {presentation.label}
    </Text>
  </View>;

  // The parent message Pressable owns tap, long-press and swipe gestures.
  // Avoid nested Pressables which steal a long-press on the video preview.
  if(presentation.display==='video')return <View style={styles.videoCard}
    accessibilityElementsHidden>
    <View style={styles.videoPlay}>
      <Text style={styles.videoPlayIcon}>▶</Text>
    </View>
    <Text style={styles.videoTitle}>Video</Text>
    <Text style={styles.videoHint}>Tap to open</Text>
  </View>;

  if(!source)return <View style={styles.statusCard}>
    <Text style={styles.statusText}>Photo unavailable</Text>
  </View>;

  const grouped188=album?.placement!==undefined&&album.placement!=='single';
  return <View style={[
      styles.photoWrap,
      grouped188&&styles.albumPhoto188,
      album?.placement==='first'&&styles.albumPhotoFirst188,
      album?.placement==='middle'&&styles.albumPhotoMiddle188,
      album?.placement==='last'&&styles.albumPhotoLast188,
    ]}
    accessibilityLabel={canOpenPhoto?'Shared group photo. Tap message to view fullscreen':'Shared group photo'}>
    <Image key={messageId+':'+activityId}
      source={source} resizeMode="cover" style={styles.sharedPhoto}
      accessibilityLabel="Shared group photo"
      onLoadStart={()=>{setLoading(true);setFailed(false);}}
      onLoadEnd={()=>setLoading(false)}
      onError={()=>{setFailed(true);setLoading(false);}}/>
    {album?.placement==='first'&&<View style={styles.albumCountPill188}
      pointerEvents="none">
      <Text style={styles.albumCountText188}>{album.count} photos</Text>
    </View>}
    {loading&&!failed&&<View style={styles.photoOverlay} pointerEvents="none">
      <ActivityIndicator size="small" color="#F4EAFE"/>
    </View>}
    {failed&&<View style={styles.photoOverlay} pointerEvents="none">
      <Text style={styles.photoUnavailable}>Photo could not load</Text>
    </View>}
    {canOpenPhoto&&!failed&&!loading&&<View style={styles.photoBadge} pointerEvents="none">
      <Text style={styles.photoBadgeText}>View photo</Text>
    </View>}
  </View>;
}
const styles=StyleSheet.create({
  photoWrap:{width:226,maxWidth:'100%',height:220,borderRadius:14,
    overflow:'hidden',backgroundColor:'#1C1D22'},
  sharedPhoto:{width:'100%',height:'100%',backgroundColor:'#23242A'},
  albumPhoto188:{height:136,borderRadius:5},
  albumPhotoFirst188:{borderTopLeftRadius:14,borderTopRightRadius:14},
  albumPhotoMiddle188:{borderRadius:5},
  albumPhotoLast188:{borderBottomLeftRadius:14,borderBottomRightRadius:14},
  albumCountPill188:{position:'absolute',top:8,left:8,
    paddingVertical:5,paddingHorizontal:9,borderRadius:99,
    backgroundColor:'rgba(20,17,28,0.76)'},
  albumCountText188:{color:'#F4EBFA',fontWeight:'800',fontSize:11},
  photoOverlay:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(12,12,16,0.48)',
    justifyContent:'center',alignItems:'center'},
  photoUnavailable:{fontSize:12,fontWeight:'700',color:'#ECE8F2'},
  photoBadge:{position:'absolute',right:8,bottom:8,borderRadius:99,
    backgroundColor:'rgba(25,21,30,0.72)',paddingHorizontal:10,paddingVertical:5},
  photoBadgeText:{fontSize:11,color:'#F7ECFF',fontWeight:'700'},
  statusCard:{width:226,maxWidth:'100%',minHeight:74,borderRadius:13,
    backgroundColor:'#37313F',paddingHorizontal:13,paddingVertical:12,
    flexDirection:'row',alignItems:'center',gap:10},
  statusIcon:{fontSize:22,color:'#E1CEE9'},
  statusText:{fontSize:12,lineHeight:18,color:'#E7DCEC',fontWeight:'700',flexShrink:1},
  videoCard:{width:226,maxWidth:'100%',minHeight:155,borderRadius:14,
    alignItems:'center',justifyContent:'center',paddingVertical:15,gap:7,
    backgroundColor:'#343042',borderWidth:1,borderColor:'#4D435C'},
  videoPlay:{width:55,height:55,borderRadius:28,backgroundColor:'#C7ACF3',
    alignItems:'center',justifyContent:'center'},
  videoPlayIcon:{fontSize:23,color:'#25202E',marginLeft:3},
  videoTitle:{fontSize:15,color:'#F4F1F8',fontWeight:'900'},
  videoHint:{fontSize:11,color:'#D3C4E0'},
});
