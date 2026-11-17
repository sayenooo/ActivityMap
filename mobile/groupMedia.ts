import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import {File} from 'expo-file-system';
import {fetch as expoFetch} from 'expo/fetch';
import {BASE_URL} from './api';
import {galleryAssetKind,galleryVideoMime,sourcePhotoMime,sizeWithinLimit} from './groupMediaValidation';

type ReadyMedia = {file:File; mime:string;kind:'photo'|'video'};
async function prepareGalleryPhoto(asset:ImagePicker.ImagePickerAsset):Promise<ReadyMedia>{
 const input=new File(asset.uri);
 if(!input.exists||input.size<128)throw Error('The selected photo is not available on this device.');
 // Normal JPEG, PNG and WebP files can be sent directly. This avoids depending
 // on iOS image conversion for every gallery image, and keeps source quality.
 const nativeMime=sourcePhotoMime(asset.mimeType,asset.fileName,asset.uri);
 if(nativeMime)return {file:input,mime:nativeMime,kind:'photo'};
 // HEIC/HEIF and unknown iPhone exports are converted to a full-resolution JPEG.
 // No size-based photo rejection, resizing loop, or forced downscaling.
 try{
   const context=ImageManipulator.manipulate(asset.uri);
   const image=await context.renderAsync();
   const output=await image.saveAsync({
     format:ImageManipulator.SaveFormat.JPEG,compress:0.94,
   });
   const converted=new File(output.uri);
   if(!converted.exists||converted.size<128)throw Error('Converted image was empty.');
   return {file:converted,mime:'image/jpeg',kind:'photo'};
 }catch{
   throw Error('Could not open this iPhone photo. Check Photos access or try another image.');
 }
}
async function prepareGalleryMedia(asset:ImagePicker.ImagePickerAsset):Promise<ReadyMedia>{
 const kind=galleryAssetKind(asset.type,asset.mimeType,asset.fileName,asset.uri);
 if(kind==='photo')return prepareGalleryPhoto(asset);
 const mime=galleryVideoMime(asset.mimeType,asset.fileName,asset.uri)
   ?? (asset.type==='video'?'video/quicktime':null);
 if(!mime)throw Error('Unable to recognize this gallery video.');
 const file=new File(asset.uri);
 if(!file.exists||file.size<128)throw Error('Selected video is not available on this device.');
 if(!sizeWithinLimit(file.size,'video'))
   throw Error('This video is over 15 MB. Select a shorter clip.');
 return {file,mime,kind:'video'};
}

export async function uploadGroupMedia<T>(
 activityId:string,token:string,asset:ImagePicker.ImagePickerAsset,
):Promise<T>{
 // A raw file request uses Expo's native File/Blob implementation instead of
 // FormData, avoiding the iOS "Unsupported FormDataPart implementation" failure.
 const media=await prepareGalleryMedia(asset);
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),120000);
 try{
   let response:Response;
   try{
     response=await expoFetch(BASE_URL+'/api/v1/activities/'+encodeURIComponent(activityId)+'/media/raw',{
       method:'POST',redirect:'error',
       headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':media.mime},
       body:media.file,signal:controller.signal,
     });
   }catch{
     if(controller.signal.aborted)throw Error('Upload timed out. Check the chat before trying again.');
     throw Error('Could not transfer this file to ActivityMap. Check the connection and retry.');
   }
   const result=await response.json().catch(()=>null) as unknown;
   if(!response.ok){
     const message=result&&typeof result==='object'&&'detail' in result?
       (result as {detail:unknown}).detail:null;
     throw Error(response.status>=500?'Media server is temporarily unavailable.':
       typeof message==='string'?message:
       'Media upload rejected (HTTP '+response.status+').');
   }
   if(!result||typeof result!=='object'||!('id' in result))
     throw Error('The server did not confirm the uploaded message.');
   return result as T;
 }finally{clearTimeout(timer);}
}
