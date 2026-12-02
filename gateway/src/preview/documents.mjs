import {codeMarkup} from './code.mjs';
import {inflateSync} from 'fflate';
import MarkdownIt from 'markdown-it';
const md=new MarkdownIt({html:false,linkify:false,highlight:codeMarkup});md.renderer.rules.image=(tokens,i)=>md.utils.escapeHtml('〔'+(tokens[i].content||'图片')+'〕');
const el=(tag,txt)=>Object.assign(document.createElement(tag),txt==null?{}:{textContent:txt});
const dec=new TextDecoder();
export function decode(b){if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b);if(b[0]===254&&b[1]===255)return new TextDecoder('utf-16be').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{return new TextDecoder('gb18030').decode(b);}}
function select(host,items,render){const b=el('select');b.setAttribute('aria-label','选择内容');for(const [i,x] of items.entries()){let o=el('option',x);o.value=i;b.append(o);}const page=el('section');host.append(b,page);let gen=0;
  const show=async()=>{const n=++gen,tmp=el('section');try{await render(+b.value,tmp);}catch(e){tmp.textContent=e.message;}if(gen===n)page.replaceChildren(tmp);};b.onchange=show;return show();}
const leaf=(e,k)=>Array.from(e.getElementsByTagNameNS('*',k)),first=(e,k)=>leaf(e,k)[0],attr=(e,k)=>Array.from(e.attributes).find(a=>a.localName===k)?.value||'';
function xml(text){const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('此文档的 XML 结构损坏');return doc;}
export async function zipIndex(src){
 const at=Math.max(0,src.size-65557),tail=await src.read(at,src.size),v=new DataView(tail.buffer,tail.byteOffset,tail.byteLength);
 let pos=tail.length-22;while(pos>=0&&(v.getUint32(pos,true)!==0x06054b50||pos+22+v.getUint16(pos+20,true)!==tail.length))pos--;
 if(pos<0)throw Error('无法读取压缩包目录');const len=v.getUint32(pos+12,true),start=v.getUint32(pos+16,true);
 if(start+len>src.size||len>8*1024*1024)throw Error('此目录过大或采用 ZIP64 格式');const raw=await src.read(start,start+len),d=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
 const entries=new Map();for(let p=0;p+46<=raw.length&&d.getUint32(p,true)===0x02014b50;){
 const nl=d.getUint16(p+28,true),extra=d.getUint16(p+30,true),comment=d.getUint16(p+32,true);const name=dec.decode(raw.subarray(p+46,p+46+nl));
 entries.set(name,{name,flags:d.getUint16(p+8,true),method:d.getUint16(p+10,true),packed:d.getUint32(p+20,true),size:d.getUint32(p+24,true),pos:d.getUint32(p+42,true)});
 p+=46+nl+extra+comment;}
 async function read(name,max=10*1024*1024){const e=entries.get(name);if(!e)throw Error('文档中缺少 '+name);
 if(e.flags&1)throw Error('此文档已加密');if(e.size>max||e.packed>max)throw Error('此部分超出预览大小');
 const b=await src.read(e.pos,e.pos+30),h=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(h.getUint32(0,true)!==0x04034b50)throw Error('压缩文件头损坏');
 const off=e.pos+30+h.getUint16(26,true)+h.getUint16(28,true),data=await src.read(off,off+e.packed);
 if(e.method===0)return data;if(e.method!==8)throw Error('此压缩方式不支持查看内容');return inflateSync(data,{out:new Uint8Array(e.size)});}
 return {entries,read,xml:async name=>xml(decode(await read(name)))};
}
function table(parent,rows){const t=el('table');for(const row of rows){const r=el('tr');for(const cell of row)r.append(el('td',cell));t.append(r);}parent.append(t);}
function csv(text,sep){const rows=[];let row=[],v='',quoted=false;for(let i=0;i<text.length&&rows.length<300;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){v+='"';i++;}else quoted=!quoted;}
 else if(c===sep&&!quoted){if(row.length<100)row.push(v);v='';}else if(c==='\n'&&!quoted){row.push(v.replace(/\r$/,''));rows.push(row);row=[];v='';}else v+=c;}if(row.length||v){row.push(v);rows.push(row);}return rows;}
function pathName(base,ref){const u=new URL(ref,'https://archive.invalid/'+base);return u.origin==='https://archive.invalid'?decodeURIComponent(u.pathname.slice(1)):'';}
async function imageNode(z,path,ctx){if(!/\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(path))return null;
 const data=await z.read(path,6*1024*1024),img=el('img');img.alt=path.split('/').pop();img.src=ctx.objectUrl(new Blob([data]));return img;}
function relationships(z,path){const i=path.lastIndexOf('/');const rel=path.slice(0,i+1)+'_rels/'+path.slice(i+1)+'.rels';
 return z.entries.has(rel)?z.xml(rel).then(doc=>new Map(leaf(doc,'Relationship').filter(n=>attr(n,'TargetMode')!=='External').map(n=>[attr(n,'Id'),pathName(path,attr(n,'Target'))]))):new Map();}
async function rich(z,node,host,rels,ctx){for(const child of node.childNodes){if(ctx.signal.aborted)return;if(child.nodeType===3){if(node.namespaceURI?.includes('opendocument')&&['h','p','span','a'].includes(node.localName))host.append(child.nodeValue);continue;}if(child.nodeType!==1)continue;const k=child.localName;
 if(k==='r'){const props=Array.from(child.children).find(e=>e.localName==='rPr');const target=el('span');if(props){if(first(props,'b')||attr(props,'b')==='1')target.style.fontWeight='bold';if(first(props,'i')||attr(props,'i')==='1')target.style.fontStyle='italic';}host.append(target);await rich(z,child,target,rels,ctx);continue;}
 if(['p','tbl','tr','tc','h','table','table-row','table-cell','list','list-item'].includes(k)){
  const tag=({p:'p',h:'h3',tbl:'table',table:'table',tr:'tr','table-row':'tr',tc:'td','table-cell':'td',list:'ul','list-item':'li'})[k];
  const e=el(tag);host.append(e);await rich(z,child,e,rels,ctx);if(!e.childNodes.length)e.append(child.textContent);}
 else if(['t','span','a'].includes(k)){host.append(document.createTextNode(child.textContent));}
 else if(k==='tab')host.append('\t');else if(['br','line-break'].includes(k))host.append(el('br'));
 else if(k==='blip'||k==='image'){const path=k==='blip'?rels.get(attr(child,'embed')):attr(child,'href');if(path){const img=await imageNode(z,path,ctx);if(img)host.append(img);}}
 else if(!['del','pPr','rPr','tblPr','tblGrid','sectPr'].includes(k))await rich(z,child,host,rels,ctx);
 }}
function sheetIndex(ref){let n=0;for(const c of (ref.match(/^[A-Za-z]+/)||[''])[0].toUpperCase())n=n*26+c.charCodeAt(0)-64;return n-1;}
async function ebook(z,host,ctx){
 const desc=await z.xml('META-INF/container.xml'),opf=attr(first(desc,'rootfile'),'full-path'),book=await z.xml(opf);
 const manifest=new Map(leaf(book,'item').map(n=>[attr(n,'id'),pathName(opf,attr(n,'href'))]));
 const pages=leaf(book,'itemref').map(n=>manifest.get(attr(n,'idref'))).filter(Boolean);
 await select(host,pages.map((p,i)=>`第 ${i+1} 节 · ${p.split('/').pop()}`),async(i,h)=>{
 const doc=await z.xml(pages[i]),body=first(doc,'body')||doc;
 async function safe(node,dst){for(const c of node.childNodes){if(ctx.signal.aborted)return;if(c.nodeType===3){dst.append(c.nodeValue);continue;}if(c.nodeType!==1)continue;const k=c.localName.toLowerCase();
 if(['script','style','link','iframe','object','embed'].includes(k))continue;if(k==='img'){const p=pathName(pages[i],attr(c,'src'));if(z.entries.has(p)){const img=await imageNode(z,p,ctx);if(img)dst.append(img);}continue;}
 const e=el(/^(p|h[1-6]|div|b|i|blockquote|em|strong|ul|ol|li|table|tr|td|th|pre|br)$/.test(k)?k:'span');dst.append(e);await safe(c,e);}}await safe(body,h);});
}
export async function documentPreview(src,host,ext,ctx){
 const z=await zipIndex(src);
 if(z.entries.has('word/document.xml')){const path='word/document.xml';await rich(z,first(await z.xml(path),'body'),host,await relationships(z,path),ctx);return;}
 if(z.entries.has('xl/workbook.xml')){const path='xl/workbook.xml',wb=await z.xml(path),sheets=leaf(wb,'sheet'),rels=await relationships(z,path);
 const strings=z.entries.has('xl/sharedStrings.xml')?leaf(await z.xml('xl/sharedStrings.xml'),'si').map(n=>leaf(n,'t').map(t=>t.textContent).join('')):[];
 await select(host,sheets.map(n=>attr(n,'name')),async(i,h)=>{const doc=await z.xml(rels.get(attr(sheets[i],'id')));const rows=leaf(doc,'row'),arr=[];
 for(const r of rows.slice(0,300)){const row=[];for(const c of leaf(r,'c')){const j=sheetIndex(attr(c,'r'));if(j<0||j>=100)continue;const text=first(c,'v')?.textContent||'';row[j]=attr(c,'t')==='s'?strings[Number(text)]:attr(c,'t')==='inlineStr'?leaf(c,'t').map(n=>n.textContent).join(''):text;}arr.push(row);}
 table(h,arr);if(rows.length>300)h.append(el('small','显示前 300 行'));});return;}
 const slides=[...z.entries.keys()].filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 if(slides.length){await select(host,slides.map((_,i)=>'幻灯片 '+(i+1)),async(i,h)=>{const p=slides[i];await rich(z,await z.xml(p),h,await relationships(z,p),ctx);});return;}
 if(z.entries.has('META-INF/container.xml')){await ebook(z,host,ctx);return;}
 if(z.entries.has('content.xml')){await rich(z,first(await z.xml('content.xml'),'body'),host,new Map(),ctx);return;}
 host.append(el('small',z.entries.size+' 个条目'));const rows=[...z.entries.values()];table(host,rows.slice(0,1000).map(e=>[e.name,e.size+' B']));if(rows.length>1000)host.append(el('small','显示前 1000 个条目'));
}
export function textPreview(host,text,ext){if(['md','markdown','mdown'].includes(ext)){const a=el('article');a.innerHTML=md.render(text);for(const l of a.querySelectorAll('a')){l.target='_blank';l.rel='noopener noreferrer';}host.append(a);}
 else if(['csv','tsv','tab'].includes(ext))table(host,csv(text,ext==='csv'?',':'\t'));
 else{if(ext==='json'){try{text=JSON.stringify(JSON.parse(text),null,2);}catch{}}const pre=el('pre'),code=el('code');const highlighted=codeMarkup(text,ext);if(highlighted)code.innerHTML=highlighted;else code.textContent=text;pre.append(code);host.append(pre);}}
