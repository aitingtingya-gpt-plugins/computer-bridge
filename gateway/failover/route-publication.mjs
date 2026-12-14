const matches=(route,targetId,generation)=>route?.targetId===targetId&&route.generation===generation;

/** Publish transport while the chosen backend admits only anonymous progress. */
export function createRoutePublication({driver,store,publicOrigin}){
  const parsed=new URL(publicOrigin);
  if(parsed.protocol!=='https:'||parsed.origin!==publicOrigin||
     typeof driver?.readback!=='function'||typeof driver?.publish!=='function'||
     (driver.preflight!==undefined&&typeof driver.preflight!=='function'))
    throw TypeError('direct routing requires a canonical HTTPS origin and a route driver');
  const completed=record=>record?.stage==='complete'&&record.routePublication?.phase==='confirmed';
  async function preflight({sourceId,targetId,migrationId,generation}){
    const intent={publicOrigin,sourceId,targetId,migrationId,generation,sourceWatermark:null};
    if(!matches(await driver.readback(intent),sourceId,generation-1))
      throw Error('public route does not match the active source');
    if(await driver.preflight?.(intent)===false)throw Error('direct route preflight rejected');
  }
  async function confirm(ctx, allowPublish){
    const intent={publicOrigin,...Object.fromEntries(['sourceId','targetId','migrationId','generation'].map(key=>[key,ctx[key]]))};
    const exact=route=>matches(route,intent.targetId,intent.generation)&&route.migrationId===intent.migrationId&&
      ['waiting','staging','active'].includes(route.phase);
    let route=await driver.readback(intent);
    if(exact(route))return route;
    if(!allowPublish||!matches(route,intent.sourceId,intent.generation-1))throw Error('public transport identity differs');
    let cause;
    try{await driver.publish(intent);}catch(error){cause=error;}
    route=await driver.readback(intent);
    if(!exact(route))throw Error('public route publication not confirmed',{cause});
    return route;
  }
  return {completed,preflight,confirm};
}
