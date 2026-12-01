/** Consistent decimal coordinate parsing for native pin preview, wizard and submit. */
export function validCoordinatePair313(latitude:number,longitude:number):boolean{
 return Number.isFinite(latitude)&&Number.isFinite(longitude)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180;
}
function decimal313(value:string):number{
 if(typeof value!=='string')return NaN;
 const text=value.trim();
 if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text))return NaN;
 return Number(text.replace(',','.'));
}
export function parseCoordinatePair313(lat:string,lon:string):{latitude:number;longitude:number}|null{
 const latitude=decimal313(lat),longitude=decimal313(lon);
 return validCoordinatePair313(latitude,longitude)?{latitude,longitude}:null;
}
