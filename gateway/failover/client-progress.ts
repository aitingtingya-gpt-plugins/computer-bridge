// This snippet is embedded into the existing web chat script, not a separate asset.
export const clientProgressScript = String.raw`
  function bridgeFailoverFeedback(frame){
    if(frame?.type==='bridge.failover.rejected'){
      if(frame.code==='MODULE_PAUSED')return '服务器切换中，当前功能暂不可用。请求未执行。';
      if(frame.code==='UPSTREAM_UNAVAILABLE')return '服务器连接暂不可用。请求未执行。';
      return null;
    }
    if(frame?.type!=='bridge.failover.progress')return null;
    const progress=frame.progress;
    if(!progress || typeof progress!=='object' || Array.isArray(progress))return null;
    const validName=name=>typeof name==='string'&&name.length>0&&name.length<=40;
    const complete=Array.isArray(progress.complete)?progress.complete.filter(validName).slice(0,8):[];
    const current=progress.current;
    if(progress.stage==='sync')return '正在进行服务器数据自动同步';
    const prefix=progress.stage==='complete'?'服务器切换完成':'服务器切换中';
    const finished=complete.length?'已完成 '+complete.join('、'):'';
    const working=validName(current?.module)?current.module+(Number.isFinite(current.percent)&&current.percent>=0&&current.percent<=100?' '+Math.floor(current.percent)+'%':' 正在准备'):'';
    return [prefix,finished,working].filter(Boolean).join(' · ');
  }
`;
