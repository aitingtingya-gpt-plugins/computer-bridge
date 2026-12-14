import {createHash} from 'node:crypto';

// All inputs come from the operator. This module performs no account, DNS or deployment writes.
export function fixedFrontConfiguration({projectName,accountId,publicOrigin,controllerScript,nodes,outputDirectory='./dist'}){
  const host=new URL(publicOrigin);
  if(host.protocol!=='https:'||host.origin!==publicOrigin||!projectName||!accountId||!controllerScript)
    throw Error('fixed front needs the existing entry origin and its same-account coordinator');
  const origins={};
  for(const {id,origin} of nodes){
    const url=new URL(origin);
    if(!/^[A-Za-z0-9_]+$/.test(id)||Object.hasOwn(origins,id)||url.protocol!=='https:'||url.origin!==origin||origin===publicOrigin)
      throw Error('invalid fixed-front node');
    origins[id]={origin,tokenBinding:'ORIGIN_'+id};
  }
  return {name:projectName,pages_build_output_dir:outputDirectory,compatibility_date:'2026-10-28',
    compatibility_flags:['global_fetch_strictly_public'],
    vars:{PUBLIC_URL:publicOrigin,BRIDGE_FRONT_ORIGIN:'https://'+projectName+'.pages.dev',BRIDGE_NODES:JSON.stringify(origins)},services:[{binding:'BRIDGE_COORDINATOR',service:controllerScript}]};
}
export function protectedPagesSettings({publicOrigin},node,originToken,{generation,initialShared=false}){
  if(node.origin!=='https://'+node.projectName+'.pages.dev'||!originToken)throw Error('verified Pages project and origin credential required');
  return {nodeId:node.id,projectName:node.projectName,accountId:node.accountId,hubScript:node.hubScript,
    hubClass:node.hubClass,oauthNamespaceId:node.oauthNamespaceId,publicOrigin,branch:node.branch??'main',generation,initialShared,
    ...(initialShared?{hubName:'shared'}:{}),tokenEnv:'PAGES_TOKEN_'+node.id,
    originTokenSha256:createHash('sha256').update(originToken).digest('hex')};
}
