/** Inspect only a small local file prefix, not the entire attachment.
 * Header checks are format hints, never a substitute for server decoding. */
export type PhotoMime328='image/jpeg'|'image/png'|'image/webp';
export type VideoMime328='video/mp4'|'video/quicktime';
function matches(bytes:Uint8Array,offset:number,signature:number[]):boolean{
 return bytes.length>=offset+signature.length&&signature.every((value,index)=>bytes[offset+index]===value);
}
function tag(bytes:Uint8Array,offset:number):string{
 return bytes.length>=offset+4?String.fromCharCode(...bytes.subarray(offset,offset+4)):'';
}
export function photoHeaderMime328(bytes:Uint8Array):PhotoMime328|null{
 if(matches(bytes,0,[255,216,255]))return 'image/jpeg';
 if(matches(bytes,0,[137,80,78,71,13,10,26,10]))return 'image/png';
 if(tag(bytes,0)==='RIFF'&&tag(bytes,8)==='WEBP')return 'image/webp';
 return null;
}
export function videoHeaderMime328(bytes:Uint8Array,hint:VideoMime328|null):VideoMime328|null{
 if(bytes.length<24||tag(bytes,4)!=='ftyp')return null;
 const brand=tag(bytes,8);
 // HEIF and AVIF are also ISO base media containers, not video uploads.
 if(['heic','heix','hevc','hevx','heim','heis','hevm','hevs','mif1','msf1','avif','avis'].includes(brand))return null;
 if(brand==='qt  ')return 'video/quicktime';
 if(['isom','iso2','iso4','iso5','iso6','mp41','mp42','avc1','M4V ','dash'].includes(brand))return 'video/mp4';
 return hint;
}
