import * as ImagePicker from 'expo-image-picker';
import {BASE_URL} from './api';
import {sizeWithinLimit} from './groupMediaValidation';
export async function uploadGroupMedia<T>(
 activityId:string,token:string,asset:ImagePicker.ImagePickerAsset,
):Promise<T>{
 const kind=asset.type==='video'?'video':'photo';
 if(!sizeWithinLimit(asset.fileSize,kind))throw Error(
   kind==='photo'?'Choose a photo under 3 MB.':'Choose a video under 15 MB.');
 const mime=kind==='photo'?(asset.mimeType||'image/jpeg'):(asset.mimeType||'');
 if(kind==='video'&&!['video/mp4','video/quicktime'].includes(mime))throw Error(
   'Choose an MP4 or MOV video.');
 if(kind==='photo'&&!['image/jpeg','image/png','image/webp'].includes(mime))
   throw Error('Choose a JPEG, PNG or WebP photo.');
 const form=new FormData();
 // React Native's FormData adapter supports URI uploads on both iPhone and Android.
 form.append('upload',{
   uri:asset.uri,type:mime,
   name:kind==='video'?(mime==='video/quicktime'?'activity-video.mov':'activity-video.mp4'):'activity-photo.jpg',
 } as unknown as Blob);
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),120000);
 try{
   const response=await fetch(BASE_URL+'/api/v1/activities/'+encodeURIComponent(activityId)+'/media',{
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
