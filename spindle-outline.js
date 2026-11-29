/* Two-way local outline import with non-destructive field filling. */
const SpindleOutline = (function moduleFn(){
 const names={
 'title':'title','book title':'title','subtitle':'subtitle','genre':'genre','nonfiction type':'genre','book type':'genre','subgenre':'otherGenre','subgenre / hybrid format details':'otherGenre','format':'otherGenre','subject':'subject','central question':'subject','subject / central question':'subject','about the book':'subject','book overview':'subject','overview':'subject','book summary':'subject','purpose':'purpose','goals':'purpose','purpose and goals':'purpose','purpose and goals of the book':'purpose','audience':'audience','intended readers':'audience','target audience':'audience','reader takeaway':'takeaway','takeaway':'takeaway','reader outcomes':'takeaway','what should readers understand, feel or be able to do?':'takeaway','scope':'scope','scope and what is outside it':'scope','approach':'approach','voice':'approach','structure':'approach','literary structure':'approach','literary structure and additional materials':'approach','approach, voice and structure':'approach','evidence':'evidence','evidence standards':'evidence','evidence standards and limitations':'evidence','research approach':'evidence','ethics':'ethics','permissions':'ethics','incorporating personal experiences':'ethics','privacy, consent and ethical boundaries':'ethics','privacy and consent':'ethics','a note on the book’s development':'approach',"a note on the book's development":'approach','preface':'matter.preface','introduction':'matter.introduction','acknowledgments':'matter.acknowledgments','acknowledgements':'matter.acknowledgments','appendix':'matter.appendix','glossary':'matter.glossary','author note':'matter.authorNote',"author's note":'matter.authorNote','story summary':'subject','synopsis':'subject','premise':'subject','plot summary':'subject'
 };
 const labels={title:'Project title',subtitle:'Subtitle',genre:'Nonfiction type',otherGenre:'Hybrid format',subject:'Subject / central question',purpose:'Purpose and goals',audience:'Intended readers',takeaway:'Reader takeaway',scope:'Scope',approach:'Approach, voice and structure',evidence:'Evidence standards',ethics:'Privacy and consent','matter.preface':'Preface','matter.introduction':'Introduction','matter.acknowledgments':'Acknowledgments','matter.appendix':'Appendix','matter.glossary':'Glossary','matter.authorNote':'Author note',summary:'Story summary'};
 const chapter=/^(?:chapter|ch\.?)\s+(\d+|[ivxlcdm]+)\b\s*[.:\-–—]?\s*(.*)$/i, part=/^part\s+(?:\d+|[ivxlcdm]+)\b(?:\s*[:.\-–—]?\s*.*)?$/i, num=/^(\d+)[.)]\s+(.+)$/;
 const norm=s=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
 const clean=s=>String(s).trim().replace(/^#{1,6}\s+/,'').replace(/\*\*/g,'').trim();
 const planMarker=/^(?:book plan|book brief|project overview|proposed book overview and chapter outline|full book outline|plot plan|book-level plan)$/i;
 const chMarker=/^(?:proposed )?(?:chapter outlines?|chapter plan|table of contents|chapters)$/i;
 const divider=/^(?:[-*_]\s*){3,}$/;
 function parse(raw,mode='auto',origin='chapters',isNF=true){
  raw=String(raw||'').replace(/\r\n?/g,'\n');const lines=raw.split('\n');const explicit=lines.some(l=>chapter.test(clean(l)));
  const numbers=lines.filter(l=>num.test(clean(l))).map(l=>l.match(/^\s*/)[0].replace(/\t/g,'    ').length),base=numbers.length?Math.min(...numbers):0;
  const chapters=[],fields={},unassigned=[];let zone=origin==='plan'?'plan':'unknown',key='',current=false,chapterLevel=0,titleFound=false;
  function append(k,v){if(!k){unassigned.push(v);return;}if(!fields[k])fields[k]=[];fields[k].push(v);}
  for(const rawLine of lines){
   const line=clean(rawLine),head=/^\s*(#{1,6})\s+/.exec(rawLine),level=head?head[1].length:0,indent=rawLine.match(/^\s*/)[0].replace(/\t/g,'    ').length;
   if(!line){if(current)chapters.push('');else if(key)append(key,'');continue;}
   if(divider.test(line))continue;
   if(planMarker.test(line)){zone='plan';key='';current=false;continue;}
   if(chMarker.test(line)){zone='chapters';key='';current=false;continue;}
   if(part.test(line)&&indent<=base){chapters.push(line);zone='chapters';current=false;key='';continue;}
   const ex=chapter.exec(line),n=num.exec(line);
   const isEx=ex&&(mode==='auto'||mode==='chapter');
   const isNum=n&&indent===base&&(mode==='numbered'||(mode==='auto'&&!explicit))&&(zone!=='plan'||!key);
   if(isEx||isNum){chapters.push(isEx?'Chapter '+ex[1]+': '+(ex[2]||'Chapter '+ex[1]):n[1]+'. '+n[2]);zone='chapters';current=true;chapterLevel=level;key='';continue;}
   const colon=/^([^:]+):\s*(.*)$/.exec(line);
   const name=norm(colon?colon[1]:line),matched=names[name];
   // Shared labels such as Purpose and Evidence belong to a chapter while inside it.
   const globalOnly=matched&&!['purpose','subject','takeaway','evidence'].includes(matched)||['about the book','book overview','book summary','subject / central question','purpose and goals of the book','evidence standards','evidence standards and limitations','research approach','story summary','synopsis','premise','plot summary'].includes(name);
   const canPlan=matched&&(!current||(level>0&&(!chapterLevel||level<chapterLevel))||(globalOnly&&(level>0||colon)&&!['structure','voice','format','permissions'].includes(name)));
   if(canPlan){zone='plan';current=false;key=matched;if(colon&&colon[2])append(key,colon[2]);continue;}
   const markdown=level>0&&level<=2&&(mode==='markdown'||(mode==='auto'&&!explicit&&!numbers.length));
   if(markdown&&zone!=='plan'){chapters.push(rawLine);zone='chapters';current=true;chapterLevel=level;key='';continue;}
   if(!current&&zone!=='chapters'&&!key&&level===1&&!titleFound&&!matched){append('title',line);titleFound=true;zone='plan';continue;}
   if(!current&&zone==='plan'&&!key&&level===3&&titleFound&&!fields.subtitle&&!Object.keys(fields).some(k=>k!=='title')){append('subtitle',line);continue;}
   if(current){chapters.push(rawLine);continue;}
   append(key,rawLine);
  }
  const out={};for(const [k,v] of Object.entries(fields)){const val=v.join('\n').trim();if(val)out[k]=val;}
  const parsed=SpindlePublishing.parseOutline(chapters.join('\n'),mode);
  if(parsed.preamble)unassigned.push(parsed.preamble);
  if(!isNF){
   const summary=[out.subject,out.purpose,out.approach,out.scope].filter(Boolean).join('\n\n');
   const title=out.title;for(const k of Object.keys(out))delete out[k];if(title)out.title=title;if(summary)out.summary=summary;
  }
  return {raw,fields:out,chapters:parsed.chapters,unassigned:unassigned.join('\n').trim()};
 }
 function get(p,k){if(k==='title')return /^(?:untitled(?: novel| book| nonfiction)?|new book)$/i.test(p.title||'')?'':p.title;if(k==='summary')return p.plot?.summary;if(k.startsWith('matter.'))return SpindleSections.existingMatter(p,k.slice(7))?.manuscript||p.nonfiction?.matter?.[k.slice(7)];return p.nonfiction?.brief?.[k];}
 function put(p,k,v){if(k==='title'){p.title=v;return;}if(k==='summary'){p.plot.summary=v;return;}const n=SpindleNonfiction.ensure(p);if(k.startsWith('matter.')){const c=SpindleSections.existingMatter(p,k.slice(7));if(c&&!c.richHtml)c.manuscript=v;else n.matter[k.slice(7)]=v;}else n.brief[k]=v;}
 function plan(p,result,includePlan=true,includeChapters=true){
  const fieldOps=includePlan?Object.entries(result.fields).map(([key,value])=>({key,value,status:!String(get(p,key)||'').trim()?'fill':norm(get(p,key))===norm(value)?'same':'keep'})):[];
  const seen=new Set(),chapterOps=[];
  for(const row of includeChapters?result.chapters:[]){
   const k=norm(row.title)+'|'+norm(row.part);if(seen.has(k)){chapterOps.push({row,status:'duplicate'});continue;}seen.add(k);
   const matches=p.chapters.filter(c=>SpindleSections.isChapter(c)&&norm(c.title)===norm(row.title));
   const exact=matches.filter(c=>norm(c.part)===norm(row.part));
   const possible=exact.length?exact:matches.filter(c=>!c.part||!row.part);
   if(possible.length>1){chapterOps.push({row,status:'ambiguous'});continue;}
   const c=possible[0];if(!c){chapterOps.push({row,status:'add'});continue;}
   const next=SpindlePublishing.applyOutline(row,{},p.bookType==='nonfiction'),updates={},conflicts=[];
   for(const [key,value] of Object.entries(next)){if(!String(value||'').trim()||key==='title'||SpindleSections.hidden(c,key))continue;if(!String(c[key]||'').trim())updates[key]=value;else if(norm(c[key])!==norm(value))conflicts.push(key);}
   chapterOps.push({row,status:Object.keys(updates).length?'fill':'keep',id:c.id,updates,conflicts});
  }
  return {fieldOps,chapterOps};
 }
 function apply(p,result,ops,newChapter,keepRaw=true){
  let filled=0,added=0,updated=0,firstId=null;
  for(const o of ops.fieldOps)if(o.status==='fill'){put(p,o.key,o.value);filled++;}
  for(const o of ops.chapterOps){if(o.status==='add'){const c=SpindlePublishing.applyOutline(o.row,newChapter(),p.bookType==='nonfiction');p.chapters.push(c);firstId??=c.id;added++;}else if(o.status==='fill'){const c=p.chapters.find(x=>x.id===o.id);if(c){Object.assign(c,o.updates);firstId??=c.id;updated++;}}}
  if(keepRaw&&result.raw.trim()){const dest=p.bookType==='nonfiction'?SpindleNonfiction.ensure(p).brief:p.plot;const previous=String(dest.importedPlan||'');if(!previous.split('\n\n--- Imported outline ---\n\n').includes(result.raw.trim()))dest.importedPlan=[previous,result.raw.trim()].filter(Boolean).join('\n\n--- Imported outline ---\n\n');}
  return {filled,added,updated,firstId};
 }
 return {parse,plan,apply,labels};
})();
