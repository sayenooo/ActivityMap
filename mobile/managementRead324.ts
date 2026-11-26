export type ManagementReadTicket324={epoch:number;requestId:number};
export type ManagementReadContext324=ManagementReadTicket324&{isForeground:boolean};

/** Reads may show historical events, unlike active-only write ownership. */
export function managementReadCurrent324(ticket:ManagementReadTicket324,current:ManagementReadContext324):boolean{
 return current.isForeground&&ticket.epoch===current.epoch&&ticket.requestId===current.requestId;
}
