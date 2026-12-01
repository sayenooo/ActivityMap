import * as ImagePicker from 'expo-image-picker';
import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';
import {File} from 'expo-file-system';
import {fetch as expoFetch} from 'expo/fetch';
import {BASE_URL} from './api';
import {galleryAssetKind,galleryVideoMime,sizeWithinLimit} from './groupMediaValidation';
import {photoHeaderMime328,videoHeaderMime328} from './mediaHeader328';
import {confirmedGroupUpload123} from './galleryPilot123';
import {dispatchPreparedMedia327} from './mediaDispatch327';

type ReadyMedia = {file:File; mime:string;kind:'photo'|'video'};
async function readHeader328(file:File):Promise<Uint8Array>{
 try{
   const handle=file.open();
   try{return await handle.readBytes(64);}finally{handle.close();}
 }catch{throw Error('The selected file could not be read. Choose it again from Photos.');}
}
async function prepareGalleryPhoto(asset:ImagePicker.ImagePickerAsset):Promise<ReadyMedia>{
 const input=new File(asset.uri);
 if(!input.exists||input.size<128)throw Error('The selected photo is not available on this device.');
 // Normal JPEG, PNG and WebP files can be sent directly. This avoids depending
 // on iOS image conversion for every gallery image, and keeps source quality.
 const nativeMime=photoHeaderMime328(await readHeader328(input));
 if(nativeMime){
   if(!sizeWithinLimit(input.size,'photo'))
     throw Error('This photo exceeds 40 MB. Choose a smaller photo.');
   return {file:input,mime:nativeMime,kind:'photo'};
 }
 // HEIC/HEIF and unknown iPhone exports are converted to a full-resolution JPEG.
 // Only the backend-aligned 40 MB safety limit applies after conversion;
 // no arbitrary 3 MB resize loop or forced downscaling.
 try{
   const context=ImageManipulator.manipulate(asset.uri);
   const image=await context.renderAsync();
   const output=await image.saveAsync({
     format:SaveFormat.JPEG,compress:0.94,
   });
   const converted=new File(output.uri);
   if(!converted.exists||converted.size<128||photoHeaderMime328(await readHeader328(converted))!=='image/jpeg')throw Error('Converted image was invalid.');
   if(!sizeWithinLimit(converted.size,'photo'))
     throw Error('This photo exceeds 40 MB after conversion. Choose a smaller photo.');
   return {file:converted,mime:'image/jpeg',kind:'photo'};
 }catch(error){
   if(error instanceof Error&&error.message.startsWith('This photo exceeds 40 MB'))
     throw error;
   throw Error('Could not open this iPhone photo. Check Photos access or try another image.');
 }
}
async function prepareGalleryMedia(asset:ImagePicker.ImagePickerAsset):Promise<ReadyMedia>{
 const kind=galleryAssetKind(asset.type,asset.mimeType,asset.fileName,asset.uri);
 if(kind==='photo')return prepareGalleryPhoto(asset);
 const file=new File(asset.uri);
 if(!file.exists||file.size<128)throw Error('Selected video is not available on this device.');
 const mime=videoHeaderMime328(await readHeader328(file),galleryVideoMime(asset.mimeType,asset.fileName,asset.uri));
 if(!mime)throw Error('Only valid MOV and MP4 gallery videos are supported.');
 if(!sizeWithinLimit(file.size,'video'))
   throw Error('This video is over 15 MB. Select a shorter clip.');
 return {file,mime,kind:'video'};
}

export async function uploadGroupMedia<T>(
 activityId:string,token:string,asset:ImagePicker.ImagePickerAsset,stillAuthorized:()=>boolean,
):Promise<T>{
 // A raw file request uses Expo's native File/Blob implementation instead of
 // FormData, avoiding the iOS "Unsupported FormDataPart implementation" failure.
 return dispatchPreparedMedia327(()=>prepareGalleryMedia(asset),stillAuthorized,async media=>{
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
     throw Error('Upload status is unknown. Check the group chat before trying again.');
   }
   const result=await response.json().catch(()=>null) as unknown;
   if(!response.ok){
     const message=result&&typeof result==='object'&&'detail' in result?
       (result as {detail:unknown}).detail:null;
     throw Error(response.status>=500?'Media server is temporarily unavailable.':
       typeof message==='string'?message:
       'Media upload rejected (HTTP '+response.status+').');
   }
   if(!confirmedGroupUpload123(result,media.kind))
     throw Error('Upload response was not confirmed. Check the chat before trying again.');
   return result as T;
 }finally{clearTimeout(timer);}
 });
}
