import {bridgeRecordOwner} from './bridge-snapshot-partition.mjs';
import {pageDigest} from './paged-replica-snapshot';

type Part={total:number;keys:string;values:string};
type Progress={after:string|null;digest:string;rows:number;alarm?:number|null;modules:Record<string,Part>};
type Page={through:number;next:string|null;alarm:number|null;body:string;sha256:string};
const zero='0'.repeat(64);
const utf8=new TextEncoder();
function compare(a:string,b:string){
  const x=utf8.encode(a),y=utf8.encode(b);
  for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i];
  return x.length-y.length;
}
// Only the journal owner sees the values. The controller stores this bounded
// checkpoint between requests and marks it verified only after the last page.
export async function manifestSlice(input:{through:number;state:Progress},read:(x:{through:number;after:string|null;bounded:boolean;rowLimit:number})=>Promise<Page>){
  const {through,state}=input;
  const p=await read({through,after:state.after,bounded:true,rowLimit:32});
  if(p.through!==through||p.sha256!==await pageDigest(p.body)||(p.alarm!==null&&(!Number.isSafeInteger(p.alarm)||p.alarm<0)))throw Error('invalid manifest page');
  if(Object.hasOwn(state,'alarm')&&state.alarm!==p.alarm)throw Error('source alarm changed');
  let key=state.after,rows=state.rows,digest=state.digest;
  const modules={...state.modules};
  for(const row of JSON.parse(p.body)){
    if(typeof row.key!=='string'||(key!==null&&compare(key,row.key)>=0))throw Error('manifest keys are not ordered');
    key=row.key as string;
    const encoded=JSON.stringify([key,row.value]),oauth=key.startsWith('__bridge_oauth:');
    const owner=oauth?'accounts':bridgeRecordOwner({kind:'hub',key,value:row.value});
    if(!owner)throw Error('sealed snapshot contains an unclassified key');
    const module=owner==='shared-runtime'?'remote':owner;
    const m=modules[module]??{total:0,keys:zero,values:zero};
    const [d,v,k]=await Promise.all([pageDigest(digest+'\n'+encoded),pageDigest(m.values+'\n'+encoded),
      pageDigest(m.keys+'\n'+JSON.stringify(oauth?['oauth',key.slice('__bridge_oauth:'.length)]:['hub',key]))]);
    digest=d;rows++;modules[module]={total:m.total+1,keys:k,values:v};
  }
  if(p.next!==null&&(!p.next||(state.after!==null&&compare(p.next,state.after)<=0)||(key!==null&&compare(p.next,key)<0)))throw Error('manifest cursor did not advance');
  return {through,after:p.next,rows,digest,modules,alarm:p.alarm};
}
