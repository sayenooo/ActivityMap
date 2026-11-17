import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import {File} from 'expo-file-system';
import {fetch as expoFetch} from 'expo/fetch';
import {BASE_URL} from './api';
import {galleryAssetKind,galleryVideoMime,sizeWithinLimit} from './groupMediaValidation';

/**
 * The iPhone gallery may return original HEIC/HEIF/AVIF, an unlabeled photo,
 * or misleading JPEG metadata for an HEIC image. Always re-encode photos
 * on-device as JPEG. The backend verifies the resulting JPEG and strips EXIF.
 * Resize/recompress large camera images BEFORE the 3 MB upload limit.
 */
async function prepareGalleryPhoto(asset:ImagePicker.ImagePickerAsset):Promise<File>{
  const width=asset.width>0?asset.width:0;
  const height=asset.height>0?asset.height:0;
  const largest=Math.max(width,height);
  for(const [edge,quality] of [[1600,0.82],[1280,0.7],[960,0.58]] as const){
    const context=ImageManipulator.manipulate(asset.uri);
    if(largest>edge){
      const factor=edge/largest;
      context.resize({
        width:Math.max(1,Math.round(width*factor)),
        height:Math.max(1,Math.round(height*factor)),
      });
    }
    const image=await context.renderAsync();
    const output=await image.saveAsync({
      format:ImageManipulator.SaveFormat.JPEG,
      compress:quality,
    });
    const nativeFile=new File(output.uri);
    if(nativeFile.exists&&sizeWithinLimit(nativeFile.size,'photo'))return nativeFile;
  }
  throw Error('This photo could not be compressed below 3 MB. Try a smaller image.');
}

export async function uploadGroupMedia<T>(
 activityId:string,token:string,asset:ImagePicker.ImagePickerAsset,
):Promise<T>{
 const kind=galleryAssetKind(asset.type,asset.mimeType,asset.fileName,asset.uri);
 let nativeFile:File;
 let filename:string;
 if(kind==='photo'){
   // Do not reject a 6 MB HEIC photo BEFORE converting/compressing it.
   try{nativeFile=await prepareGalleryPhoto(asset);}
   catch(error){
     if(error instanceof Error&&error.message.includes('3 MB'))throw error;
     throw Error('Unable to prepare this gallery photo. Try another photo.');
   }
   filename='activity-photo.jpg';
 }else{
   const mime=galleryVideoMime(asset.mimeType,asset.fileName,asset.uri);
   if(!mime)throw Error('This video format cannot be uploaded yet. Choose a MOV or MP4 video.');
   nativeFile=new File(asset.uri);
   if(!nativeFile.exists||nativeFile.size<128)throw Error('Selected video is unavailable.');
   if(!sizeWithinLimit(nativeFile.size,'video'))
     throw Error('Video is over 15 MB even after gallery compression. Choose a shorter clip.');
   filename=mime==='video/quicktime'?'activity-video.mov':'activity-video.mp4';
 }
 // Expo SDK 58 native File is a real Blob and works with expo/fetch.
 // Do not use old React Native URI objects as FormData parts.
 const form=new FormData();
 form.append('upload',nativeFile,filename);
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),120000);
 try{
   const response=await expoFetch(BASE_URL+'/api/v1/activities/'+encodeURIComponent(activityId)+'/media',{
     method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/json'},
     body:form,signal:controller.signal,
   });
   const json=await response.json().catch(()=>null) as unknown;
   if(!response.ok){
     const message=json&&typeof json==='object'&&'detail' in json?
       (json as {detail:unknown}).detail:null;
     throw Error(response.status>=500?'Media server is unavailable.':
       typeof message==='string'?message:'Upload rejected.');
   }
   if(!json||typeof json!=='object'||!('id' in json))
     throw Error('Upload was not confirmed by the server.');
   return json as T;
 }catch(error){
   if(controller.signal.aborted)throw Error('Upload timed out. Retry after checking the chat.');
   throw error;
 }finally{clearTimeout(timer);}
}
