// Commands are executable + arguments. Substitute the file after parsing so a
// space, quote, or shell metacharacter in a filename cannot change argv.
export function commandArgs(source,path) {
  const args=[]; let word='', quote='', started=false;
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(!quote && /\s/.test(c)){if(started){args.push(word);word='';started=false;}continue;}
    if(c==='\\' && (source[i+1]===quote || (!quote && /[\s'"]/.test(source[i+1]||'\0')))){word+=source[++i];started=true;continue;}
    if(c==='"'||c==="'"){if(quote===c){quote='';continue;}if(!quote){quote=c;started=true;continue;}}
    word+=c; started=true;
  }
  if(quote)throw Error('命令里的引号未闭合。');
  if(started)args.push(word);
  if(!args[0] || !args.some(a=>a.includes('{file}')))throw Error('请输入程序名，并用 {file} 指定当前文件。');
  return args.map(a=>a.replaceAll('{file}',()=>path));
}
export function defaultProfile(ext,windows){
  switch(ext){
    case 'py':return windows?'py -3 {file}':'python3 {file}';
    case 'js':case 'mjs':case 'cjs':return 'node {file}';
    case 'sh': return 'sh {file}';
    case 'bash':return 'bash {file}';
    case 'zsh':return 'zsh {file}';
    case 'ps1':return (windows?'powershell':'pwsh')+' -NoProfile -File {file}';
    case 'tex':return 'latexmk -xelatex -interaction=nonstopmode {file}';
    default:return '';
  }
}
export function chooseCommand({parent,name,path,system,device,scope}){
  const ext=name.toLowerCase().split('.').pop();
  const key='bridge:run-profile:'+JSON.stringify([scope,device,ext]);
  const initial=localStorage.getItem(key)??defaultProfile(ext,system==='Windows');
  const dialog=document.createElement('dialog');dialog.className='remote-profile';
  const form=document.createElement('form'),title=document.createElement('h2'),label=document.createElement('label'),input=document.createElement('input'),hint=document.createElement('small'),err=document.createElement('p'),controls=document.createElement('div'),run=document.createElement('button'),cancel=document.createElement('button');
  title.textContent='运行 '+name; label.textContent='运行命令';input.value=initial;input.spellcheck=false;input.required=true;input.placeholder='程序 参数 {file}';label.append(input);
  hint.textContent='在文件所在目录执行。{file} 代表完整路径，可用引号包住含空格的程序名。';
  controls.className='fm-dialog-actions';run.type='submit';run.textContent='运行';cancel.type='button';cancel.textContent='取消';
  controls.append(cancel,run);form.append(title,label,hint,err,controls);dialog.append(form);parent.append(dialog);
  return new Promise(resolve=>{
    let argv;cancel.onclick=()=>dialog.close();
    form.onsubmit=e=>{e.preventDefault();try{argv=commandArgs(input.value,path);localStorage.setItem(key,input.value);dialog.close();}catch(error){err.textContent=error.message;input.focus();}};
    dialog.onclose=()=>{dialog.remove();resolve(argv);};
    dialog.showModal();(initial?run:input).focus();
  });
}
