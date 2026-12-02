/* Rich manuscript editor, native Word formatting and local print preview. */
const SpindleRich = (function richModule(){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const dec=v=>String(v).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0'})[k.toLowerCase()]||m;});
 const allowed=new Set('p div br b strong i em u s strike sub sup span h1 h2 h3 h4 h5 h6 blockquote ul ol li table tbody thead tr th td img hr'.split(' '));
 const voids=new Set(['br','img','hr']);
 const skip=new Set(['script','style','iframe','object','svg','math','template','noscript']);
 const imagePattern=/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/;
 function parse(input){
  const root={tag:'root',children:[]},stack=[root];let blocked=0;
  const tokens=String(input||'').match(/<!--[\s\S]*?-->|<\/?[A-Za-z][^>]*>|[^<]+|</g)||[];
  for(const t of tokens){
   if(t.startsWith('<!--'))continue;
   const m=/^<(\/?)([a-z][\w-]*)\b([^>]*)>$/i.exec(t);
   if(!m){if(!blocked)stack.at(-1).children.push(dec(t));continue;}
   const [,end,raw,attrs]=m,tag=raw.toLowerCase()==='font'?'span':raw.toLowerCase();
   if(skip.has(tag)){if(end)blocked=Math.max(0,blocked-1);else blocked++;continue;}if(blocked||!allowed.has(tag))continue;
   if(end){for(let i=stack.length-1;i>0;i--)if(stack[i].tag===tag){stack.length=i;break;}continue;}
   const a={};for(const match of attrs.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g)){a[match[1].toLowerCase()]=dec(match[2]??match[3]??match[4]??'');}
   const safe={};
   if(tag==='img'){if(!imagePattern.test(a.src||'')||a.src.length>2800000)continue;safe.src=a.src;safe.alt=String(a.alt||'').slice(0,500);for(const k of ['width','height'])if(/^\d{1,5}$/.test(a[k]||''))safe[k]=a[k];}
   if(tag==='sup'&&a['data-note']){safe['data-note']=a['data-note'].slice(0,20000);safe.contenteditable='false';}
   if(['p','div'].includes(tag)&&['figure-caption','table-caption','page-break'].includes(a['data-kind']))safe['data-kind']=a['data-kind'];
   const style=String(a.style||'').toLowerCase();const rules=[];if(/(?:^|;)\s*font-weight\s*:\s*(bold|[6-9]00)\b/.test(style))rules.push('font-weight:bold');if(/(?:^|;)\s*font-style\s*:\s*italic\b/.test(style))rules.push('font-style:italic');if(/(?:^|;)\s*text-decoration(?:-line)?\s*:\s*underline\b/.test(style))rules.push('text-decoration:underline');if(/(?:^|;)\s*text-decoration(?:-line)?\s*:\s*line-through\b/.test(style))rules.push('text-decoration:line-through');const align=/(?:^|;)\s*text-align\s*:\s*(left|right|center|justify)\b/.exec(style);if(align)rules.push('text-align:'+align[1]);const vertical=/(?:^|;)\s*vertical-align\s*:\s*(sub|super)\b/.exec(style);if(vertical)rules.push('vertical-align:'+vertical[1]);const original=String(a.style||'');const fam=SpindleLayout.fontName(/(?:^|;)\s*font-family\s*:\s*([^;]+)/i.exec(original)?.[1]||a.face);if(fam)rules.push('font-family:"'+fam+'"');const sz=/(?:^|;)\s*font-size\s*:\s*(\d+(?:\.\d+)?)\s*(pt|px)\b/i.exec(original);const fs=sz?Number(sz[1])*(sz[2].toLowerCase()==='px'?.75:1):({1:8,2:10,3:12,4:14,5:18,6:24,7:36}[a.size]);if(fs>=6&&fs<=96)rules.push('font-size:'+Math.round(fs*100)/100+'pt');for(const key of ['margin-left','margin-right','text-indent','margin-top','margin-bottom']){const m=new RegExp('(?:^|;)\\s*'+key+'\\s*:\\s*(-?\\d+(?:\\.\\d+)?)\\s*(pt|px|in)\\b','i').exec(original);if(m){const v=Number(m[1])*({pt:1,px:.75,in:72}[m[2].toLowerCase()]);if(v>= (key==='text-indent'?-108:0)&&v<=216)rules.push(key+':'+Math.round(v*100)/100+'pt');}}const lh=/(?:^|;)\s*line-height\s*:\s*(\d+(?:\.\d+)?)\s*(?:;|$)/i.exec(original);if(lh&&Number(lh[1])>=1&&Number(lh[1])<=3)rules.push('line-height:'+Number(lh[1]));if(rules.length)safe.style=rules.join(';');
   const n={tag,a:safe,children:[]};stack.at(-1).children.push(n);if(!voids.has(tag))stack.push(n);
  }return root;
 }
 function serialize(n){if(typeof n==='string')return esc(n);if(n.tag==='root')return n.children.map(serialize).join('');return '<'+n.tag+Object.entries(n.a||{}).map(([k,v])=>' '+k+'="'+esc(v)+'"').join('')+'>'+ (voids.has(n.tag)?'':n.children.map(serialize).join('')+'</'+n.tag+'>');}
 const clean=html=>serialize(parse(html));
 const plainToHtml=t=>String(t||'').split('\n').map(l=>'<p>'+ (l?esc(l):'<br>')+'</p>').join('');
 const TOOLBAR_PREF='spindle.ui.formatting-collapsed.v1';
 let toolbarCollapsed=false;try{toolbarCollapsed=localStorage.getItem(TOOLBAR_PREF)==='1';}catch(_){}
 function toolbarToggle(){const panel=document.getElementById('formatting-tools'),toggle=document.getElementById('formatting-toggle'),label=document.getElementById('formatting-toggle-label'),hint=document.getElementById('formatting-hint');if(!panel||!toggle||!label)return;capture();toolbarCollapsed=!toolbarCollapsed;panel.hidden=toolbarCollapsed;if(hint)hint.hidden=toolbarCollapsed;toggle.setAttribute('aria-expanded',String(!toolbarCollapsed));label.textContent=toolbarCollapsed?'Show formatting tools':'Hide formatting tools';try{localStorage.setItem(TOOLBAR_PREF,toolbarCollapsed?'1':'0');}catch(_){}}
 let activeTab='text';try{const tab=localStorage.getItem('spindle.ui.format-tab');if(['text','paragraph','insert','document','review'].includes(tab))activeTab=tab;}catch(_){}
 const formatCommands=[["bold","B","Bold"],["italic","𝑰","Italic"],["underline","U","Underline"],["strikeThrough","S̶","Strikethrough"],["subscript","x₂","Subscript"],["superscript","x²","Superscript"],["heading","H2","Section heading"],["heading3","H3","Subheading"],["heading4","H4","Heading level 4"],["heading5","H5","Heading level 5"],["heading6","H6","Heading level 6"],["paragraph","¶","Normal paragraph"],["insertUnorderedList","• List","Bulleted list"],["insertOrderedList","1. List","Numbered list"],["justifyLeft","Align left","Align left"],["justifyCenter","Center","Center text"],["justifyRight","Align right","Align right"],["justifyFull","Justify","Justify text"],["indentMore","Increase indent","Increase paragraph indentation"],["indentLess","Decrease indent","Decrease paragraph indentation"],["firstIndent","First-line indent","Half-inch first-line indent"],["hangingIndent","Hanging indent","Half-inch hanging indent"],["clearIndent","Clear indent","Remove paragraph indentation"],["blockquote","❝","Block quotation"],["footnote","¹ Note","Insert footnote"],["figure","Figure caption","Insert figure caption"],["tablecaption","Table caption","Insert table caption"],["image","＋ Image","Insert PNG or JPEG"],["localfile","＋ File","Insert local file (Word, text or image)"],["table","▦ Table","Insert editable table"],["symbol","Ω Symbol","Insert scientific symbol"],["cite","[Cite]","Insert citation text"],["pagebreak","Page break","Insert page break"],["removeFormat","Clear","Clear character formatting"],["undo","↶","Undo"],["redo","↷","Redo"]],tabCommands={"text":["bold","italic","underline","strikeThrough","subscript","superscript","removeFormat","undo","redo"],"paragraph":["heading","heading3","heading4","heading5","heading6","paragraph","insertUnorderedList","insertOrderedList","justifyLeft","justifyCenter","justifyRight","justifyFull","indentMore","indentLess","firstIndent","hangingIndent","clearIndent","blockquote"],"insert":["footnote","figure","tablecaption","image","localfile","table","symbol","cite","pagebreak"],"document":[],"review":[]};
 function toolbarTabs(kind){const labels={text:'Text',paragraph:'Paragraph',insert:'Insert',document:'Page layout',review:'Review'},tabs=kind==='passage'?['text','paragraph','insert']:Object.keys(labels);if(!tabs.includes(activeTab))activeTab='text';const btn=(a,l)=>'<button type="button" class="btn btn-secondary btn-small" data-action="'+a+'">'+l+'</button>';return '<div class="format-tab-list" role="tablist" aria-label="Formatting categories">'+tabs.map(k=>'<button type="button" role="tab" id="format-tab-'+k+'" aria-selected="'+(k===activeTab)+'" aria-controls="format-panel-'+k+'" tabindex="'+(k===activeTab?0:-1)+'" data-action="rich-tab" data-tab="'+k+'">'+labels[k]+'</button>').join('')+'</div>'+tabs.map(k=>'<div class="format-tab-panel" role="tabpanel" id="format-panel-'+k+'" aria-labelledby="format-tab-'+k+'" '+(k!==activeTab?'hidden':'')+'>'+(k==='text'||k==='paragraph'?SpindleLayout.fontTools(k):'')+formatCommands.filter(c=>tabCommands[k].includes(c[0])).map(([cmd,label,title])=>'<button type="button" class="btn btn-secondary btn-small" data-action="rich-command" data-cmd="'+cmd+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+esc(label)+'</button>').join('')+(k==='document'?btn('document-furniture-open','Headers, footers & numbers'):k==='review'?btn('rich-check-layout','Check writing standard')+btn('source-format-open','Match source formatting'):'')+'</div>').join('');}
 function selectTab(k,focus=false){const tab=document.getElementById('format-tab-'+k);if(!tab)return;capture();activeTab=k;for(const t of document.querySelectorAll('#formatting-tools [role="tab"]')){const on=t===tab;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;const panel=document.getElementById(t.getAttribute('aria-controls'));if(panel)panel.hidden=!on;}if(focus)tab.focus();try{localStorage.setItem('spindle.ui.format-tab',k);}catch(_){}}
 function editor(c,kind='chapter',extraTools=''){return `<div class="formatting-dock"><button id="formatting-toggle" type="button" class="formatting-toggle" data-action="rich-toolbar-toggle" aria-expanded="${!toolbarCollapsed}" aria-controls="formatting-tools"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg><span id="formatting-toggle-label">${toolbarCollapsed?'Show formatting tools':'Hide formatting tools'}</span></button><div id="formatting-tools" class="research-toolbar" role="group" aria-label="Manuscript formatting" ${toolbarCollapsed?'hidden':''}>${toolbarTabs(kind)}</div>${extraTools?'<div class="placement-tools" role="group" aria-label="Passage placement">'+extraTools+'</div>':''}</div><p id="formatting-hint" class="small muted" ${toolbarCollapsed?'hidden':''}>Select text to format it. Double-click a footnote marker to edit its note. Images are stored locally; use small files and back up regularly.</p><div class="destination-stage"><div id="manuscript-editor" class="rich-manuscript" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${kind==='passage'?'Passage draft':'Chapter manuscript'}" data-editor-kind="${kind}" data-chapter="${esc(c.id)}" spellcheck="true">${typeof c.richHtml==='string'?clean(c.richHtml):plainToHtml(c.manuscript)}</div></div><input id="rich-image-file" type="file" accept="image/png,image/jpeg" hidden><input id="rich-local-file" type="file" accept=".docx,.txt,.md,.markdown,.csv,.png,.jpg,.jpeg,text/plain,text/markdown,text/csv,image/png,image/jpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden><div id="rich-note-list" class="rich-note-list"></div>`;
 }
 let savedRange=null,savedEditor=null;
 function capture(){const e=document.getElementById('manuscript-editor'),s=window.getSelection?.();if(e&&s?.rangeCount&&e.contains(s.anchorNode)&&e.contains(s.focusNode)){savedRange=s.getRangeAt(0).cloneRange();savedEditor=e;}}
 function restore(e){e.focus();const s=window.getSelection();if(savedEditor===e&&savedRange&&e.contains(savedRange.commonAncestorContainer)){s.removeAllRanges();s.addRange(savedRange);}else if(!s.rangeCount||!e.contains(s.anchorNode)){const r=document.createRange();r.selectNodeContents(e);r.collapse(false);s.removeAllRanges();s.addRange(r);}}
 function sync(e){e.dispatchEvent(new Event('input',{bubbles:true}));capture();}
 function renumber(e){let i=0;for(const n of e.querySelectorAll('sup[data-note]')){const next=String(++i);if(n.textContent!==next)n.textContent=next;n.title=n.getAttribute('data-note');}const box=document.getElementById('rich-note-list');if(box)box.innerHTML=i?'<h4>Footnotes (this draft)</h4><ol>'+Array.from(e.querySelectorAll('sup[data-note]')).map(n=>'<li>'+esc(n.getAttribute('data-note'))+'</li>').join('')+'</ol>':'';}
 function insert(e,html){restore(e);document.execCommand('insertHTML',false,html);renumber(e);sync(e);}
 function insertAtCursor(html,chapterId){
  const e=document.getElementById('manuscript-editor');
  if(!e||e.dataset.editorKind!=='chapter'||e.dataset.chapter!==chapterId)return {ok:false,reason:'Open the destination chapter first.'};
  if(savedEditor!==e||!savedRange||!e.contains(savedRange.startContainer)||!e.contains(savedRange.endContainer))return {ok:false,reason:'Tap or click where you want the passage in the manuscript first.'};
  if(!savedRange.collapsed)return {ok:false,reason:'Place a single cursor rather than selecting text. No existing text will be replaced.'};
  const node=savedRange.startContainer,el=node.nodeType===1?node:node.parentElement;
  if(el?.closest('[contenteditable="false"],td,th'))return {ok:false,reason:'Choose a position in ordinary chapter text, outside tables and footnote markers.'};
  const range=savedRange.cloneRange(),sel=window.getSelection(),before=e.innerHTML;
  try{e.focus();sel.removeAllRanges();sel.addRange(range);document.execCommand('insertHTML',false,clean(html));}
  catch(_){if(e.innerHTML===before)return {ok:false,reason:'The browser could not insert the formatted passage. Try another cursor position.'};}
  if(e.innerHTML===before)return {ok:false,reason:'No text was inserted. Try tapping another position.'};
  renumber(e);sync(e);return {ok:true};
 }
 function paragraphStyle(e,fn){restore(e);const s=window.getSelection();if(!s.rangeCount)return;let r=s.getRangeAt(0),blocks=Array.from(e.querySelectorAll('p,div,h1,h2,h3,h4,h5,h6,li,blockquote')).filter(x=>!x.hasAttribute('data-kind')&&!x.querySelector('p,div,h1,h2,h3,h4,h5,h6,li,blockquote')&&r.intersectsNode(x));if(!blocks.length){document.execCommand('formatBlock',false,'p');r=s.rangeCount?s.getRangeAt(0):r;blocks=Array.from(e.querySelectorAll('p,div')).filter(x=>r.intersectsNode(x)&&!x.hasAttribute('data-kind'));}for(const b of blocks)fn(b.style);sync(e);}
 function formatChange(t,toast){if(!['rich-font','rich-size','rich-line','rich-par-after','rich-par-before'].includes(t.id))return false;const e=document.getElementById('manuscript-editor');if(!e||!t.value)return true;restore(e);if(t.id==='rich-font'){const font=SpindleLayout.fontName(t.value);if(!font){toast('Enter a valid font family name.');return true;}SpindleLayout.loadFont(font);document.execCommand('styleWithCSS',false,false);document.execCommand('fontName',false,font);sync(e);}
 else if(t.id==='rich-size'){const n=Number(t.value);const sel=window.getSelection();if(sel.isCollapsed){toast('Select text to set an exact size, or set the destination default size.');return true;}document.execCommand('styleWithCSS',false,false);document.execCommand('fontSize',false,'7');for(const node of e.querySelectorAll('font[size="7"]')){node.style.fontSize=n+'pt';node.removeAttribute('size');}sync(e);}
 else{paragraphStyle(e,style=>{if(t.id==='rich-line')style.lineHeight=t.value;else if(t.id==='rich-par-before')style.marginTop=t.value+'pt';else style.marginBottom=t.value+'pt';});}return true;}
 function command(cmd,p,toast){
  const e=document.getElementById('manuscript-editor');if(!e)return;restore(e);
  if(['indentMore','indentLess','firstIndent','hangingIndent','clearIndent'].includes(cmd)){paragraphStyle(e,s=>{const left=parseFloat(s.marginLeft)||0;if(cmd==='indentMore'||cmd==='indentLess')s.marginLeft=Math.max(0,Math.min(216,left+(cmd==='indentMore'?18:-18)))+'pt';else if(cmd==='firstIndent'){s.textIndent='36pt';s.marginLeft='0pt';}else if(cmd==='hangingIndent'){s.textIndent='-36pt';s.marginLeft='36pt';}else{s.textIndent='0pt';s.marginLeft='0pt';s.marginRight='0pt';}});return;}
   if(cmd==='localfile'){chooseLocalFile(e,toast);return;}
  if(cmd==='image'){capture();document.getElementById('rich-image-file').click();return;}
  if(cmd==='footnote'){capture();const note=prompt('Footnote text:');if(note?.trim())insert(e,'<sup data-note="'+esc(note.trim())+'" contenteditable="false">1</sup>');return;}
  if(cmd==='figure'||cmd==='tablecaption'){capture();const label=cmd==='figure'?'Figure':'Table',kind=cmd==='figure'?'figure-caption':'table-caption';const count=p.chapters.reduce((s,c)=>s+(String(c.richHtml||'').match(new RegExp('data-kind="'+kind+'"','g'))||[]).length,0);const n=prompt(label+' caption:',label+' '+(count+1)+'. ');if(n?.trim())insert(e,'<p data-kind="'+kind+'">'+esc(n)+'</p><p><br></p>');return;}
  if(cmd==='table'){capture();const rows=Number(prompt('Rows (including headings), 1–20:','3'));if(!Number.isInteger(rows)||rows<1||rows>20)return;const cols=Number(prompt('Columns, 1–10:','3'));if(!Number.isInteger(cols)||cols<1||cols>10)return;let h='<table><tbody>';for(let r=0;r<rows;r++){h+='<tr>';for(let c=0;c<cols;c++)h+=r===0?'<th>Heading '+(c+1)+'</th>':'<td><br></td>';h+='</tr>';}insert(e,h+'</tbody></table><p><br></p>');return;}
  if(cmd==='symbol'){capture();const sym=prompt('Enter a scientific symbol or expression. Examples: α β γ Δ μ σ ± × ÷ ≤ ≥ ≈ ∞ ° → ∑ √','±');if(sym)insert(e,esc(sym));return;}
  if(cmd==='cite'){capture();const refs=p.nonfiction?.references||[];const label=refs.length?'\n'+refs.slice(0,30).map((r,i)=>(i+1)+'. '+(r.title||'Untitled')).join('\n'):'';const val=prompt('Enter formatted in-text citation, or a source number to start from its author and year. Review against your style.'+label);if(val){const r=/^\d+$/.test(val)?refs[Number(val)-1]:null;const text=r?'('+((r.authors||'Author').split('\n')[0].split(',')[0])+', '+(r.date||'n.d.').split('-')[0]+')':val;insert(e,esc(text));}return;}
  if(cmd==='pagebreak'){insert(e,'<p data-kind="page-break">[Page break]</p><p><br></p>');return;}
  if(['heading','heading3','heading4','heading5','heading6','paragraph','blockquote'].includes(cmd))document.execCommand('formatBlock',false,cmd==='heading'?'h2':cmd.startsWith('heading')?'h'+cmd.slice(-1):cmd==='paragraph'?'p':'blockquote');else document.execCommand(cmd,false,null);sync(e);
 }

 // Read only the main Word document XML from a bounded ZIP archive; never run imported content.
 async function wordPart(file,part='word/document.xml'){
  const limit=4*1024*1024,bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer);
  let end=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===bytes.length){end=i;break;}}
  if(end<0||v.getUint16(end+4,true)||v.getUint16(end+6,true))throw Error('Invalid or unsupported Word document.');
  const entries=v.getUint16(end+10,true),centralSize=v.getUint32(end+12,true);let at=v.getUint32(end+16,true);
  const centralEnd=at+centralSize;
  if(centralEnd>end||entries>10000)throw Error('Invalid Word archive.');
  for(let i=0;i<entries;i++){
   if(at+46>centralEnd||v.getUint32(at,true)!==0x02014b50)throw Error('Invalid Word archive.');
   const flags=v.getUint16(at+8,true),method=v.getUint16(at+10,true),packed=v.getUint32(at+20,true),size=v.getUint32(at+24,true),n=v.getUint16(at+28,true),x=v.getUint16(at+30,true),c=v.getUint16(at+32,true),offset=v.getUint32(at+42,true);
   if(at+46+n+x+c>centralEnd)throw Error('Invalid Word archive.');
   const name=new TextDecoder().decode(bytes.subarray(at+46,at+46+n));at+=46+n+x+c;
   if(name!==part)continue;
   if((flags&1)||size>limit||offset+30>bytes.length||v.getUint32(offset,true)!==0x04034b50)throw Error('Word document is protected, invalid or too large.');
   const start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);
   if(start+packed>bytes.length)throw Error('Invalid Word archive.');
   let xmlBytes;
   if(method===0){if(packed!==size)throw Error('Invalid Word archive.');xmlBytes=bytes.subarray(start,start+packed);}
   else if(method===8){
    let stream;try{stream=new Blob([bytes.subarray(start,start+packed)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}catch(_){throw Error('This browser cannot unpack Word files. Save as .txt and try again.');}
    const reader=stream.getReader(),parts=[];let total=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit||total>size){await reader.cancel();throw Error('Word document is too large or invalid.');}parts.push(value);}}finally{reader.releaseLock();}
    if(total!==size)throw Error('Invalid Word archive.');
    xmlBytes=new Uint8Array(total);let pos=0;for(const part of parts){xmlBytes.set(part,pos);pos+=part.byteLength;}
   }else throw Error('Unsupported Word compression.');
   const xml=new TextDecoder().decode(xmlBytes);
   if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unsupported Word document XML.');
   return xml;
  }
  throw Error('Word document part not found.');
 }
 async function wordFileText(file){const xml=await wordPart(file);const doc=new DOMParser().parseFromString(xml,'application/xml');
   if(doc.getElementsByTagName('parsererror').length)throw Error('Invalid Word document XML.');
   const ns=doc.documentElement.namespaceURI;
   if(!['http://schemas.openxmlformats.org/wordprocessingml/2006/main','http://purl.oclc.org/ooxml/wordprocessingml/main'].includes(ns))throw Error('Invalid Word document.');
   const body=doc.getElementsByTagNameNS(ns,'body')[0];if(!body)throw Error('Word document has no text.');
   return Array.from(body.getElementsByTagNameNS(ns,'p')).map(p=>Array.from(p.getElementsByTagNameNS(ns,'*')).filter(n=>['t','tab','br','cr'].includes(n.localName)).map(n=>n.localName==='t'?n.textContent:n.localName==='tab'?'\t':'\n').join('')).join('\n');
 }
 function chooseLocalFile(e,toast){
  const picker=document.getElementById('rich-local-file');if(!picker)return;
  capture();const selection=window.getSelection();
  const range=selection?.rangeCount&&e.contains(selection.anchorNode)&&e.contains(selection.focusNode)?selection.getRangeAt(0).cloneRange():null;
  if(!range){toast('Place your cursor in the manuscript first.');return;}
  if(!range.collapsed){toast('Place a single cursor so existing text is not replaced.');return;}
  const before=e.innerHTML;
  const place=html=>{
   if(document.getElementById('manuscript-editor')!==e||e.innerHTML!==before||!e.contains(range.startContainer)||!e.contains(range.endContainer)){toast('The draft changed. Choose your insertion point and file again.');return;}
   e.focus();const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);capture();insert(e,html);
   if(e.innerHTML===before)toast('The browser could not insert the file at that location.');
  };
  picker.value='';
  picker.onchange=async()=>{
   const file=picker.files?.[0];picker.value='';if(!file)return;
   try{
    if(/\.(png|jpe?g)$/i.test(file.name)||['image/png','image/jpeg'].includes(file.type)){
     if(file.size>1500000)throw Error('Choose an image under 1.5 MB.');
     const mime=/\.png$/i.test(file.name)||file.type==='image/png'?'image/png':'image/jpeg';
     const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('Image could not be read.'));reader.onload=()=>resolve(String(reader.result));reader.readAsDataURL(new Blob([file],{type:mime}));});
     if(!imagePattern.test(src))throw Error('Choose a PNG or JPEG image.');
     const im=await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Image could not be decoded.'));image.src=src;});
     const w=Math.min(600,im.naturalWidth),h=Math.max(1,Math.round(im.naturalHeight*w/im.naturalWidth));if(!w)throw Error('Invalid image.');
     place('<p><img src="'+src+'" alt="'+esc(file.name)+'" width="'+w+'" height="'+h+'"></p><p><br></p>');return;
    }
    let value;
    if(/\.docx$/i.test(file.name)){if(file.size>10*1024*1024)throw Error('Choose a Word file under 10 MB.');value=await wordFileText(file);}
    else if(/\.(txt|md|markdown|csv)$/i.test(file.name)){if(file.size>512*1024)throw Error('Choose a text file under 512 KB.');value=await file.text();}
    else throw Error('Choose a Word (.docx), text, Markdown, CSV, PNG or JPEG file. PDF files are not supported.');
    value=value.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if(!value.trim())throw Error('This file has no text to insert.');
    if(value.includes('\u0000')||value.length>200000)throw Error('Choose a smaller UTF-8 text document (up to 200,000 characters).');
    place(plainToHtml(value));
   }catch(error){toast(error?.message||'The file could not be imported.');}
  };
  picker.click();
 }

 function imageFile(file,toast){const e=document.getElementById('manuscript-editor');if(!file||!e)return;if(!['image/png','image/jpeg'].includes(file.type)||file.size>1500000){toast('Choose a PNG or JPEG under 1.5 MB.');return;}const reader=new FileReader();reader.onerror=()=>toast('Image could not be read.');reader.onload=()=>{const src=String(reader.result);if(!imagePattern.test(src))return;const im=new Image();im.onload=()=>{if(document.getElementById('manuscript-editor')!==e){toast('Chapter changed; image not inserted.');return;}const alt=prompt('Image description / alt text (optional):','');if(alt===null)return;const w=Math.min(600,im.naturalWidth),h=Math.max(1,Math.round(im.naturalHeight*w/im.naturalWidth));insert(e,'<p><img src="'+src+'" alt="'+esc(alt)+'" width="'+w+'" height="'+h+'"></p><p><br></p>');};im.onerror=()=>toast('Image could not be decoded.');im.src=src;};reader.readAsDataURL(file);}
 function wire(){const tabs=document.querySelector('.format-tab-list');tabs?.addEventListener('keydown',ev=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;const items=Array.from(tabs.querySelectorAll('[role="tab"]')),i=items.indexOf(document.activeElement);if(i<0)return;ev.preventDefault();const next=ev.key==='Home'?0:ev.key==='End'?items.length-1:(i+(ev.key==='ArrowRight'?1:-1)+items.length)%items.length;selectTab(items[next].dataset.tab,true);});SpindleLayout.fillFonts();const e=document.getElementById('manuscript-editor');if(!e||!e.classList.contains('rich-manuscript'))return;savedRange=null;savedEditor=null;renumber(e);e.addEventListener('paste',event=>{event.preventDefault();const t=event.clipboardData?.getData('text/plain')||'';document.execCommand('insertText',false,t);sync(e);});e.addEventListener('drop',event=>event.preventDefault());e.addEventListener('dblclick',event=>{const n=event.target.closest('sup[data-note]');if(!n)return;const text=prompt('Edit footnote:',n.getAttribute('data-note'));if(text===null)return;if(text.trim())n.setAttribute('data-note',text);else n.remove();renumber(e);sync(e);});e.addEventListener('keyup',capture);e.addEventListener('mouseup',capture);e.addEventListener('touchend',capture);}
 function text(html){const block=new Set(['p','div','h1','h2','h3','h4','h5','h6','blockquote','li','tr','table','ul','ol','hr']);function walk(n){if(typeof n==='string')return n;if(n.tag==='br')return '\n';if(n.tag==='img'||n.a?.['data-note']||n.a?.['data-kind']==='page-break')return '';return n.children.map(walk).join('')+(block.has(n.tag)?'\n':n.tag==='td'||n.tag==='th'?'\t':'');}return walk(parse(html)).replace(/\n{3,}/g,'\n\n').trimEnd();}
 const xml=v=>esc(String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''));
 const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main',prolog='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 function wordContext(){
  const notes=[],media=[],lists=[];
  const rp=f=>[f.font&&'<w:rFonts w:ascii="'+xml(f.font)+'" w:hAnsi="'+xml(f.font)+'" w:cs="'+xml(f.font)+'"/>',f.size&&'<w:sz w:val="'+Math.round(f.size*2)+'"/><w:szCs w:val="'+Math.round(f.size*2)+'"/>',f.b&&'<w:b/>',f.i&&'<w:i/>',f.s&&'<w:strike/>',f.u&&'<w:u w:val="single"/>',f.vert&&`<w:vertAlign w:val="${f.vert}"/>`].filter(Boolean).join('');
  const run=(t,f={})=>`<w:r>${rp(f)?'<w:rPr>'+rp(f)+'</w:rPr>':''}${String(t).split('\n').map((s,i)=>(i?'<w:br/>':'')+'<w:t xml:space="preserve">'+xml(s)+'</w:t>').join('')}</w:r>`;
  function img(n){const m=imagePattern.exec(n.a.src||'');if(!m)return '';const id=media.length+1,ext=m[1]==='jpeg'?'jpg':'png',name='image'+id+'.'+ext;const b64=m[2];const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let arr=[];for(let i=0;i<b64.length;i+=4){const a=abc.indexOf(b64[i]),b=abc.indexOf(b64[i+1]),c=abc.indexOf(b64[i+2]),d=abc.indexOf(b64[i+3]);arr.push((a<<2)|(b>>4));if(c>=0)arr.push(((b&15)<<4)|(c>>2));if(d>=0)arr.push(((c&3)<<6)|d);}media.push({id,name,bytes:Uint8Array.from(arr)});const width=Math.min(600,Number(n.a.width)||480),height=Math.min(760,Math.round(width*(Number(n.a.height)||300)/(Number(n.a.width)||480))),cx=width*9525,cy=height*9525;return `<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Image ${id}" descr="${xml(n.a.alt)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImage${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;}
  function inline(n,f={}){if(typeof n==='string')return run(n,f);if(n.tag==='br')return '<w:r><w:br/></w:r>';if(n.tag==='img')return img(n);if(n.a?.['data-note']){const id=notes.push(n.a['data-note']);return `<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="${id}"/></w:r>`;}const st=n.a?.style||'';const g={...f};const family=/font-family:"([^"]+)"/.exec(st)?.[1],size=/font-size:([\d.]+)pt/.exec(st)?.[1];if(family)g.font=family;if(size)g.size=Number(size);if(['b','strong','th'].includes(n.tag)||st.includes('font-weight:bold'))g.b=true;if(['i','em'].includes(n.tag)||st.includes('font-style:italic'))g.i=true;if(n.tag==='u'||st.includes('text-decoration:underline'))g.u=true;if(['s','strike'].includes(n.tag)||st.includes('text-decoration:line-through'))g.s=true;if(n.tag==='sub'||st.includes('vertical-align:sub'))g.vert='subscript';if(n.tag==='sup'||st.includes('vertical-align:super'))g.vert='superscript';return n.children.map(c=>inline(c,g)).join('');}
  function para(n,opts={}){const k=n.a?.['data-kind'],align=/text-align:(left|right|center|justify)/.exec(n.a?.style||'')?.[1];if(k==='page-break')return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';let pp='';if(/^h[1-6]$/.test(n.tag))pp+='<w:pStyle w:val="Heading'+Math.max(2,Number(n.tag[1]))+'"/>';if(k?.endsWith('caption'))pp+='<w:pStyle w:val="Caption"/>';if(opts.num)pp+=`<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${opts.num}"/></w:numPr>`;const st=n.a?.style||'',pt=k=>{const m=new RegExp('(?:^|;)'+k+':(-?[\\d.]+)pt').exec(st);return m?Math.round(Number(m[1])*20):null;},left=pt('margin-left'),right=pt('margin-right'),first=pt('text-indent'),before=pt('margin-top'),after=pt('margin-bottom'),line=/(?:^|;)line-height:([\d.]+)/.exec(st);if(before!==null||after!==null||line)pp+='<w:spacing'+(before!==null?' w:before="'+before+'"':'')+(after!==null?' w:after="'+after+'"':'')+(line?' w:line="'+Math.round(Number(line[1])*240)+'" w:lineRule="auto"':'')+'/>';if(left!==null||right!==null||first!==null||n.tag==='blockquote')pp+='<w:ind'+(left!==null||n.tag==='blockquote'?' w:left="'+(left??720)+'"':'')+(right!==null||n.tag==='blockquote'?' w:right="'+(right??720)+'"':'')+(first!==null?(first<0?' w:hanging="'+(-first)+'"':' w:firstLine="'+first+'"'):'')+'/>';if(align)pp+='<w:jc w:val="'+(align==='justify'?'both':align)+'"/>';return `<w:p>${pp?'<w:pPr>'+pp+'</w:pPr>':''}${inline(n)||'<w:r><w:t/></w:r>'}</w:p>`;}
  function blocks(nodes){let out='',pending=[];function flush(){if(pending.length){out+=para({tag:'p',a:{},children:pending});pending=[];}}for(const n of nodes){if(typeof n==='string'||['b','strong','i','em','u','s','strike','sup','sub','span','br','img'].includes(n.tag)){pending.push(n);continue;}flush();if(n.tag==='table'){const rows=[];function collect(q){if(q.tag==='tr')rows.push(q);else for(const c of q.children||[])if(typeof c!=='string')collect(c);}collect(n);if(!rows.length)continue;const max=Math.max(...rows.map(r=>r.children.filter(c=>c.tag==='td'||c.tag==='th').length),1);out+=`<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:color="999999"/>').join('')}</w:tblBorders></w:tblPr><w:tblGrid>${Array.from({length:max},()=>`<w:gridCol w:w="${Math.floor(9360/max)}"/>`).join('')}</w:tblGrid>${rows.map(r=>'<w:tr>'+r.children.filter(c=>c.tag==='td'||c.tag==='th').map(c=>'<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>'+ (c.children.some(q=>q.tag==='p'||q.tag==='div')?blocks(c.children):para(c))+'</w:tc>').join('')+'</w:tr>').join('')}</w:tbl>`;}else if(n.tag==='ol'||n.tag==='ul'){const id=lists.push(n.tag);for(const li of n.children.filter(c=>c.tag==='li'))out+=para(li,{num:id});}else if(n.tag==='hr')out+='<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1"/></w:pBdr></w:pPr></w:p>';else if(n.tag==='div'&&n.children.some(c=>['p','div','table','ol','ul','h2','blockquote'].includes(c.tag))&&!n.a?.['data-kind'])out+=blocks(n.children);else out+=para(n);}flush();return out;}
  function parts(){const files={},rels=[],overrides=[];if(notes.length){rels.push(['rIdFootnotes','footnotes','footnotes.xml']);overrides.push('<Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/>');files['word/footnotes.xml']=prolog+`<w:footnotes xmlns:w="${ns}"><w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>${notes.map((n,i)=>`<w:footnote w:id="${i+1}"><w:p><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteRef/></w:r>${run(' '+n)}</w:p></w:footnote>`).join('')}</w:footnotes>`;}if(lists.length){rels.push(['rIdNumbering','numbering','numbering.xml']);overrides.push('<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>');files['word/numbering.xml']=prolog+`<w:numbering xmlns:w="${ns}">${['ul','ol'].map((k,i)=>`<w:abstractNum w:abstractNumId="${i}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${k==='ul'?'bullet':'decimal'}"/><w:lvlText w:val="${k==='ul'?'•':'%1.'}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`).join('')}${lists.map((k,i)=>`<w:num w:numId="${i+1}"><w:abstractNumId w:val="${k==='ul'?0:1}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`;}if(media.length){overrides.push('<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>');for(const m of media){files['word/media/'+m.name]=m.bytes;rels.push(['rIdImage'+m.id,'image','media/'+m.name]);}}return {files,rels,overrides:overrides.join('')};}
  return {convert:h=>blocks(parse(h).children)||'<w:p/>',parts};
 }
/* Read-only, local, book-style preview. Separate from print and manuscript editing. */
 let readerState=null,readerReturnFocus=null;
 function readerSections(p){
  const m=SpindleSections.legacyMatter(p),items=[];
  const legacy=(key,title)=>{if(String(m[key]||'').trim())items.push({id:'legacy-'+key,title,html:plainToHtml(m[key])});};
  legacy('preface','Preface');legacy('introduction','Introduction');
  (p.chapters||[]).forEach((c,i)=>items.push({id:'draft-'+c.id,chapterId:c.id,title:SpindleSections.label(p,c,i),part:String(c.part||''),html:typeof c.richHtml==='string'?clean(c.richHtml):plainToHtml(c.manuscript),empty:!String(c.manuscript||'').trim()&&!/<(?:img|table|sup)\b/i.test(c.richHtml||'')}));
  legacy('acknowledgments','Acknowledgments');legacy('appendix','Appendix');legacy('glossary','Glossary');legacy('authorNote','Author note');
  const refs=(p.nonfiction?.references||[]).map(r=>String(r.formatted||'')).filter(t=>t.trim());if(refs.length)items.push({id:'legacy-references',title:'References',html:refs.map(t=>'<p>'+esc(t)+'</p>').join(''),references:true});
  return items;
 }
 function readerMarkup(p,items,scope='book',selected=''){
  const notes=[];let previousPart='';
  function content(h,idx){const tree=parse(h);function visit(n){if(typeof n==='string')return;if(n.a?.['data-note']){const num=notes.length+1;notes.push(n.a['data-note']);n.children=[String(num)];delete n.a.contenteditable;delete n.a['data-note'];}for(const c of n.children)visit(c);}visit(tree);return serialize(tree);}
  const chosen=scope==='section'?items.filter(x=>x.id===selected):items;
  const title=esc(p.title||'Untitled book'),subtitle=esc(p.nonfiction?.brief?.subtitle||'');
  let out=scope==='book'?'<section class="reader-title-page"><div class="reader-title-rule"></div><h1>'+title+'</h1>'+(subtitle?'<p class="reader-subtitle">'+subtitle+'</p>':'')+'<div class="reader-title-rule"></div></section>':'';
  chosen.forEach((x,i)=>{if(scope==='book'&&x.part&&x.part!==previousPart){out+='<div class="reader-part">'+esc(x.part)+'</div>';previousPart=x.part;}out+='<section class="reader-section" id="reader-section-'+items.indexOf(x)+'"><header class="reader-section-head"><span class="reader-ornament" aria-hidden="true">—</span><h2>'+esc(x.title)+'</h2><span class="reader-ornament" aria-hidden="true">—</span></header><div class="reader-prose'+(x.references?' reader-references':'')+'">'+(x.empty?'<p class="reader-empty">[This section has not been drafted yet.]</p>':content(x.html,i))+'</div></section>';});
  if(notes.length)out+='<section class="reader-section reader-notes"><h2>Notes</h2><ol>'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ol></section>';
  if(!chosen.length)out+='<p class="reader-empty">No drafted sections yet.</p>';
  return out;
 }
 function readerRender(){const root=document.getElementById('spindle-reader-root');if(!root||!readerState)return;const {p,items,scope,selected}=readerState;const index=items.findIndex(x=>x.id===selected);root.innerHTML='<div class="reader-controls"><div class="reader-topline"><div><strong>Book preview</strong><small>Read-only · illustrative layout</small></div><button type="button" class="btn btn-secondary btn-small" data-action="reader-close" id="reader-close">Close preview ×</button></div><div class="reader-options"><div class="reader-segment"><button type="button" class="btn btn-small '+(scope==='book'?'':'btn-secondary')+'" aria-pressed="'+(scope==='book')+'" data-action="reader-scope" data-scope="book">Full book</button><button type="button" class="btn btn-small '+(scope==='section'?'':'btn-secondary')+'" aria-pressed="'+(scope==='section')+'" data-action="reader-scope" data-scope="section" '+(!items.length?'disabled':'')+'>Current section</button></div><div class="reader-jump"><label for="reader-section-select">Go to section</label><select id="reader-section-select" class="control" '+(!items.length?'disabled':'')+'>'+items.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select><button type="button" class="btn btn-secondary btn-small" data-action="reader-jump" '+(!items.length?'disabled':'')+'>Go</button></div></div>'+(scope==='section'?'<div class="reader-step"><button type="button" class="btn btn-secondary btn-small" data-action="reader-step" data-dir="-1" '+(index<=0?'disabled':'')+'>← Previous</button><small>'+(index+1)+' of '+items.length+'</small><button type="button" class="btn btn-secondary btn-small" data-action="reader-step" data-dir="1" '+(index>=items.length-1?'disabled':'')+'>Next →</button></div>':'')+'</div><div class="reader-scroll" id="reader-scroll" tabindex="0" aria-label="Book preview pages"><article class="reader-paper">'+readerMarkup(p,items,scope,selected)+'</article></div>';root.querySelector('#reader-scroll').scrollTop=0;}
 function openReader(p,chapterId){let root=document.getElementById('spindle-reader-root');if(!root){root=document.createElement('dialog');root.id='spindle-reader-root';root.setAttribute('aria-label','Published book preview');root.addEventListener('cancel',e=>{e.preventDefault();closeReader();});document.body.appendChild(root);}readerReturnFocus=document.activeElement;const items=readerSections(p);readerState={p,items,scope:chapterId?'section':'book',selected:items.find(x=>x.chapterId===chapterId)?.id||items[0]?.id||''};readerRender();if(!root.open){if(typeof root.showModal==='function')root.showModal();else root.setAttribute('open','');}root.querySelector('#reader-close')?.focus({preventScroll:true});}
 function closeReader(){const root=document.getElementById('spindle-reader-root');if(!root?.open)return false;if(typeof root.close==='function')root.close();else root.removeAttribute('open');root.innerHTML='';readerState=null;readerReturnFocus?.focus?.({preventScroll:true});readerReturnFocus=null;return true;}
 function readerAction(action,elem){if(!readerState)return false;const root=document.getElementById('spindle-reader-root');if(action==='reader-close'){closeReader();return true;}if(action==='reader-scope'){readerState.scope=elem.dataset.scope==='section'?'section':'book';readerRender();root.querySelector('[data-action="reader-scope"][aria-pressed="true"]')?.focus({preventScroll:true});return true;}if(action==='reader-jump'){const id=root.querySelector('#reader-section-select')?.value;const idx=readerState.items.findIndex(x=>x.id===id);if(idx<0)return true;readerState.selected=id;if(readerState.scope==='section')readerRender();else root.querySelector('#reader-section-'+idx)?.scrollIntoView({block:'start',behavior:'auto'});return true;}if(action==='reader-step'){const i=readerState.items.findIndex(x=>x.id===readerState.selected)+Number(elem.dataset.dir);if(readerState.items[i]){readerState.selected=readerState.items[i].id;readerRender();root.querySelector('[data-action="reader-step"][data-dir="'+elem.dataset.dir+'"]:not(:disabled)')?.focus({preventScroll:true});}return true;}return false;}
 
 function printPreview(p){
  let root=document.getElementById('spindle-print-root');if(!root){root=document.createElement('div');root.id='spindle-print-root';document.body.appendChild(root);}
  let note=0;const notes=[];function forPrint(h){const tree=parse(h);function visit(n){if(typeof n==='string')return;if(n.a?.['data-note']){notes.push(n.a['data-note']);n.children=[String(++note)];delete n.a.contenteditable;}for(const c of n.children)visit(c);}visit(tree);return serialize(tree);}
  const m=SpindleSections.legacyMatter(p),references=(p.nonfiction?.references||[]).map(r=>r.formatted).filter(t=>typeof t==='string'&&t.trim());const section=(label,t)=>t?'<h2>'+esc(label)+'</h2>'+plainToHtml(t):'';
  root.innerHTML='<div class="print-controls"><button class="btn" data-action="rich-print-now">Print / Save as PDF</button> <button class="btn btn-secondary" data-action="rich-print-close">Close preview</button><p>Choose Save as PDF in the system print dialog. On iPhone, use the print preview sharing options if needed. Footnotes appear at the end of this PDF preview.</p></div><article class="print-manuscript"><h1>'+esc(p.title)+'</h1>'+section('Preface',m.preface)+section('Introduction',m.introduction)+p.chapters.map((c,i)=>'<section class="print-chapter"><h2>'+esc(SpindleSections.label(p,c,i))+'</h2>'+forPrint(typeof c.richHtml==='string'?c.richHtml:plainToHtml(c.manuscript))+'</section>').join('')+section('Acknowledgments',m.acknowledgments)+section('Appendices',m.appendix)+section('Glossary / index notes',m.glossary)+section('Author note',m.authorNote)+(references.length?'<h2>References</h2>'+references.map(r=>'<p class="print-reference">'+esc(r)+'</p>').join(''):'')+(notes.length?'<h2>Notes</h2><ol>'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ol>':'')+'</article>';root.hidden=false;document.body.classList.add('spindle-print-open');root.scrollTop=0;
 }
 function closePrint(){const root=document.getElementById('spindle-print-root');if(root){root.hidden=true;root.innerHTML='';}document.body.classList.remove('spindle-print-open');}

 function clipboardContent(html){
  const tree=parse(html),notes=[];let images=0;
  function visit(n){if(typeof n==='string')return;
   const attrs=n.a|| (n.a={}),kind=attrs['data-kind'];const styles=attrs.style?[attrs.style]:[];
   if(attrs['data-note']){notes.push(attrs['data-note']);n.children=[String(notes.length)];delete attrs['data-note'];delete attrs.contenteditable;styles.push('vertical-align:super');}
   if(kind==='page-break'){n.children=[];styles.push('page-break-before:always');}
   if(kind==='figure-caption'||kind==='table-caption')styles.push('font-style:italic','font-size:10pt','margin:6pt 0');
   delete attrs['data-kind'];
   if((n.tag==='p'||n.tag==='div')&&!attrs.style?.includes('margin-'))styles.push('margin:0 0 6pt');
   if(n.tag==='table')styles.push('border-collapse:collapse','width:100%');
   if(n.tag==='td'||n.tag==='th')styles.push('border:1px solid #999','padding:4pt','vertical-align:top');
   if(n.tag==='th')styles.push('font-weight:bold');
   if(n.tag==='blockquote')styles.push('margin-left:36pt','margin-right:36pt');
   if(n.tag==='img')images++;
   if(styles.length)attrs.style=styles.join(';');
   for(const c of n.children)visit(c);
  }
  visit(tree);
  const fragment=serialize(tree)+(notes.length?'<h2>Notes</h2><ol>'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ol>':'');
  const plain=text(serialize(tree))+(notes.length?'\n\nNotes\n'+notes.map((n,i)=>(i+1)+'. '+n).join('\n'):'');
  return {fragment,html:'<html><body><!--StartFragment--><div style="font-family:Times New Roman,serif;font-size:12pt;line-height:1.5">'+fragment+'</div><!--EndFragment--></body></html>',plain,notes:notes.length,images};
 }
 function copyPreview(payload,toast){
  const layer=document.getElementById('modal-layer');
  layer.innerHTML='<div class="modal-layer"><div class="modal" role="dialog" aria-modal="true" aria-label="Copy formatted text"><div class="modal-head"><h2>Copy formatted text</h2><button class="btn btn-ghost" data-action="close-guide" aria-label="Close">×</button></div><p>Your browser did not allow automatic rich clipboard copying. Select the preview below and use your device’s Copy command, then paste into Word using Keep Source Formatting. For best results with images, footnotes and large documents, use Word export.</p><div class="rich-manuscript" id="rich-copy-preview" style="min-height:0;max-height:320px;overflow:auto;user-select:text">'+payload.fragment+'</div><button class="btn btn-secondary" data-action="rich-select-preview">Select preview text</button></div></div>';
  toast('Automatic formatted copy unavailable. Manual copy preview opened.');
 }
 function selectPreview(){const e=document.getElementById('rich-copy-preview');if(!e)return;const r=document.createRange();r.selectNodeContents(e);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);}
 function copyFormatted(scope,toast){
  const e=document.getElementById('manuscript-editor');if(!e)return;
  let h=e.innerHTML;
  if(scope==='selection'){
   capture();
   if(savedEditor!==e||!savedRange||savedRange.collapsed||!e.contains(savedRange.commonAncestorContainer)){toast('Select a passage first, or use Copy chapter.');return;}
   const box=document.createElement('div');box.appendChild(savedRange.cloneContents());h=box.innerHTML;
  }
  const payload=clipboardContent(h);
  if(!payload.fragment.trim()){toast('No text to copy.');return;}
  if(payload.html.length>1500000){toast('This passage is large; Export Word is recommended.');copyPreview(payload,toast);return;}
  const success=()=>toast('Formatted content copied. In Word choose Keep Source Formatting.'+(payload.notes?' Notes copied at the end; use Word export for native footnotes.':''));
  const fallback=()=>{
   const handler=ev=>{if(!ev.clipboardData)return;ev.preventDefault();ev.clipboardData.setData('text/html',payload.html);ev.clipboardData.setData('text/plain',payload.plain);};
   document.addEventListener('copy',handler);
   let ok=false;try{ok=document.execCommand('copy');}catch(_){}finally{document.removeEventListener('copy',handler);}
   if(ok)success();else copyPreview(payload,toast);
  };
  if(typeof ClipboardItem!=='undefined'&&navigator.clipboard?.write){
   try{navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([payload.html],{type:'text/html'}),'text/plain':new Blob([payload.plain],{type:'text/plain'})})]).then(success,fallback);}catch(_){fallback();}
  }else fallback();
 }
 return {clean,text,editor,capture,wire,command,formatChange,selectTab,wordPart,imageFile,renumber,wordContext,printPreview,closePrint,plainToHtml,clipboardContent,copyFormatted,selectPreview,insertAtCursor,toolbarToggle,openReader,closeReader,readerAction,readerSections,readerMarkup};
})();
