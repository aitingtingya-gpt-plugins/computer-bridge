// Run from the installed application, after npm ci. Prove that the native binding
// and bundled Windows console host can launch a program with a genuine tty.
const pty=require('node-pty');
require('koffi');require('@xterm/headless');require('@xterm/addon-serialize');
const terminal=pty.spawn(process.execPath,['-e',"if(!process.stdin.isTTY||!process.stdout.isTTY)process.exit(9);console.log('BRIDGE_PTY_OK')"],{
  name:'xterm-256color',rows:24,cols:80,cwd:__dirname,...(process.platform==='win32'?{useConptyDll:true}:{})});
let out='';
const deadline=setTimeout(()=>{try{terminal.kill();}finally{process.exit(1);}},15000);
terminal.onData(value=>{out+=value;});
terminal.onExit(({exitCode})=>{clearTimeout(deadline);process.exit(exitCode===0&&out.includes('BRIDGE_PTY_OK')?0:1);});
