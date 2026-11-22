/** v210: prevent old periodic settings GET responses overwriting a newer
 * successful Pin or Settings write, including A -> B -> A navigation.
 * The request epoch only holds local counters and scopes; never persist it.
 */
export type SettingsIO210={scope:string;serial:number;writeSerial:number|null};

export function nextSettingsIO210(previous:SettingsIO210,scope:string):SettingsIO210{
  if(previous.scope===scope)return previous;
  return {scope,serial:previous.serial+1,writeSerial:null};
}

export function canApplySettingsRead210(
  current:SettingsIO210,
  started:SettingsIO210,
  readSerial:number,
):boolean{
  return current===started&&current.writeSerial===null&&
    Number.isSafeInteger(readSerial)&&readSerial>=0&&
    current.serial===readSerial;
}
