export function verifyBridgeAttachmentRows(
  rows:AsyncIterable<{key:string;value:unknown}>|Iterable<{key:string;value:unknown}>,
):Promise<{attachments:number;ready:number;chunks:number;bytes:number}>;
