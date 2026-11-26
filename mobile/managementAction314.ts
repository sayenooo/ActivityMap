/** UI ownership only; the API must independently authorize every mutation. */
export type ManagementTicket314={epoch:number;requestId:number;eventId:string};
export type ManagementContext314={epoch:number;requestId:number;eventId:string|null;isForeground:boolean;status:string|null};
export function managementActionCurrent314(ticket:ManagementTicket314,current:ManagementContext314):boolean{
 return current.isForeground&&current.status==='ACTIVE'&&current.eventId===ticket.eventId&&
   current.epoch===ticket.epoch&&current.requestId===ticket.requestId;
}
