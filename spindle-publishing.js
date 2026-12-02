/* Local outline import and editable Word document templates. */
const SpindlePublishing = (function publishingModule(){
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const chapterPattern=/^(?:chapter|ch\.?)\s+(\d+|[ivxlcdm]+)\b\s*[.:\-–—]?\s*(.*)$/i;
 const numbered=/^(\d+)[.)]\s+(.+)$/;
 function parseOutline(text,mode='auto'){
  const lines=String(text||'').replace(/\r\n?/g,'\n').split('\n');
  const clean=s=>s.trim().replace(/^#{1,6}\s+/,'').replace(/^\*\*(.*)\*\*$/,'$1').trim();
  const numberedLevels=lines.filter(l=>numbered.test(clean(l))).map(l=>l.match(/^\s*/)[0].replace(/\t/g,'    ').length);
  const baseIndent=numberedLevels.length?Math.min(...numberedLevels):0;
  const hasExplicit=lines.some(l=>chapterPattern.test(clean(l)));
  const hasNumber=numberedLevels.length>0;
  const chapters=[],preamble=[];let part='',current=null,activeField='outlineNotes';
  function push(title){current={title:title.trim()||'Untitled chapter',part,outlineNotes:'',rawOutline:'',majorEvent:'',theme:'',outcome:'',opening:'',reflection:'',sections:'',evidence:'',researchGaps:'',closing:'',location:''};chapters.push(current);activeField='outlineNotes';}
  function append(k,v){current[k]+=(current[k]?'\n':'')+v;}
  const fieldNames={ 'purpose':'theme','theme':'theme','purpose / theme':'theme','central question':'majorEvent','main argument':'majorEvent','major event':'majorEvent','plot':'majorEvent','reader takeaway':'outcome','outcome':'outcome','where it started':'opening','opening':'opening','where it took me':'reflection','reflection':'reflection','sections':'sections','key points':'sections','evidence':'evidence','research gaps':'researchGaps','fact-checks':'researchGaps','closing':'closing','transition':'closing','location':'location','setting':'location','notes':'outlineNotes'};
  for(const raw of lines){
   const line=clean(raw),indent=raw.match(/^\s*/)[0].replace(/\t/g,'    ').length;
   if(!line){if(current&&current.rawOutline)append('rawOutline','');continue;}
   if(/^part\s+(?:\d+|[ivxlcdm]+)\b(?:\s*[:.\-–—]?\s*.*)?$/i.test(line)&&indent<=baseIndent){part=line;current=null;continue;}
   const explicit=chapterPattern.exec(line),num=numbered.exec(line);
   const markdown=/^\s*#{1,2}\s+/.test(raw);
   if(explicit&&(mode==='auto'||mode==='chapter')){push(explicit[2]||`Chapter ${explicit[1]}`);continue;}
   if(num&&indent===baseIndent&&(mode==='numbered'||(mode==='auto'&&!hasExplicit))){push(num[2]);continue;}
   if(markdown&&(mode==='markdown'||(mode==='auto'&&!hasExplicit&&!hasNumber))&&!/^part\b/i.test(line)){push(line);continue;}
   if(!current){preamble.push(raw);continue;}
   append('rawOutline',raw);
   const m=/^(?:[-*•]\s*)?([^:]+):\s*(.*)$/.exec(line);
   const key=m&&fieldNames[m[1].trim().toLowerCase()];
   if(key){activeField=key;if(m[2])append(key,m[2]);}
   else{append(activeField,raw);}
  }
  return {chapters,preamble:preamble.join('\n').trim()};
 }
 function applyOutline(row,chapter,nonfiction){
  chapter.title=row.title;chapter.part=row.part;
  for(const k of ['majorEvent','theme','outcome','location'])chapter[k]=row[k];
  if(nonfiction){for(const k of ['opening','reflection','evidence','researchGaps','closing'])chapter[k]=row[k];chapter.sections=[row.sections,row.outlineNotes,row.location&&'Setting: '+row.location].filter(Boolean).join('\n');}
  else chapter.outlineNotes=row.rawOutline;
  chapter.importedOutline=row.rawOutline;
  return chapter;
 }
 const styles={book:'General book manuscript',apa:'APA 7 – student',apap:'APA 7 – professional',mla:'MLA 9',chicago:'Chicago / Turabian – notes & bibliography',chicagoad:'Chicago / Turabian – author-date',imrad:'Scientific manuscript – generic IMRaD',vancouver:'Vancouver / ICMJE – biomedical',ama:'AMA 11 – medical sciences',csecs:'CSE 9 – citation-sequence',csecn:'CSE 9 – citation-name',cseny:'CSE 9 – name-year',acs:'ACS – numbered chemistry',acsad:'ACS – author-date chemistry',ieee:'IEEE – engineering / computing (draft)',harvard:'Harvard – author-date (generic)'};
 const scienceStyles=new Set(['imrad','vancouver','ama','csecs','csecn','cseny','acs','acsad','ieee','harvard']);
 const scienceNotes={imrad:'Select a journal citation style before submission.',vancouver:'Number sources in first-citation order; follow the journal’s in-text number convention.',ama:'Superscript reference numbers in first-citation order.',csecs:'Number sources in first-citation order.',csecn:'Number sources in alphabetical author order.',cseny:'Use author and year in text; list references alphabetically.',acs:'Number sources in first-citation order; follow the journal’s superscript or parenthetical convention.',acsad:'Use author and year; list references alphabetically.',ieee:'Use bracketed numbers in first-citation order; use the official IEEE template for submission.',harvard:'Use author and year; variants differ by institution or journal.'};
 const pages={title:'Title page / MLA first page',toc:'Table of contents',chapter:'Chapter / main text',references:'References / Works Cited / Bibliography',preface:'Preface',intro:'Introduction',appendix:'Appendix',copyright:'Copyright page (book)',abstract:'Abstract',ack:'Acknowledgments',complete:'Complete starter / project manuscript',paper:'Scientific paper – full IMRaD starter',methods:'Materials & methods',results:'Results',discussion:'Discussion',conclusion:'Conclusion',declarations:'Funding, ethics & declarations',figures:'Figure legends / captions',tables:'Table titles & notes',supplement:'Supplementary material'};
 function ui(p,h){const {heading,esc}=h;return `<section class="page">${heading('Publishing desk','Word page templates','Download editable .docx files generated privately in your browser. Choose a style and a page or a complete manuscript starter.')}<div class="card stack"><div class="field"><label for="pub-style">Formatting style</label><select class="control" id="pub-style">${Object.entries(styles).map(([k,v])=>`<option value="${k}">${escape(v)}</option>`).join('')}</select></div><div class="field"><label for="pub-page">Page template</label><select class="control" id="pub-page">${Object.entries(pages).map(([k,v])=>`<option value="${k}">${escape(v)}</option>`).join('')}</select></div><div class="field"><label for="pub-toc">Table of contents entries</label><select class="control" id="pub-toc"><option value="headings">Automatic Word headings (levels 1–2)</option><option value="chapters">Use chapter titles and main sections from outline</option></select><p class="small muted">Applies to the Table of contents page and the general book complete starter. A standalone outline-based contents page includes editable titles in manuscript order, without page numbers. In a complete book, Word can update the main-heading entries and page numbers.</p></div><div class="field"><label for="pub-author">Author name (optional)</label><input class="control" id="pub-author" placeholder="Your name"></div><div class="field"><label for="pub-subtitle">Subtitle (optional)</label><input class="control" id="pub-subtitle" value="${esc(p.nonfiction?.brief?.subtitle||'')}"></div><div class="field"><label for="pub-refs">Reference content</label><select class="control" id="pub-refs"><option value="placeholder">Blank / sample placeholders</option><option value="exact">Include saved exact citations only</option><option value="working">Include all working references (not style-checked)</option></select></div><button class="btn" data-action="pub-download">Download Word template (.docx)</button><div class="info">The complete starter uses your project title, existing chapter titles and draft text, and nonfiction front/back matter. In Word, update the automatic table of contents after editing (right-click → Update Field). Standalone automatic contents pages must be inserted into the destination document before updating. Outline-based standalone contents pages are editable lists; add page numbers once your manuscript is laid out. APA and MLA do not normally require a contents page for standard papers; MLA normally uses a first-page heading instead of a separate title page. Publisher or institution rules can override these layout starting points. Citation styling itself should be generated in Zotero or checked manually. Scientific presets are editable single-column submission drafts, not official journal layouts. Use Scientific paper – full IMRaD starter for research sections. IEEE final layouts and other journal-specific requirements must use the publisher’s official template. <a href="https://journals.ieeeauthorcenter.ieee.org/create-your-ieee-journal-article/authoring-tools-and-templates/tools-for-ieee-authors/ieee-article-templates/" target="_blank" rel="noopener noreferrer">IEEE templates</a> · <a href="https://www.icmje.org/recommendations/browse/manuscript-preparation/preparing-for-submission.html" target="_blank" rel="noopener noreferrer">ICMJE recommendations</a> · <a href="https://www.csemanual.org/Tools/CSE-Citation-Quick-Guide.html" target="_blank" rel="noopener noreferrer">CSE citation guide</a> · <a href="https://www.zotero.org/styles" target="_blank" rel="noopener noreferrer">Zotero citation styles</a>.</div></div></section>`;}
 const x=s=>escape(String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''));
 const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const prolog='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 function para(t='',o={}){
  const pp=[o.style&&`<w:pStyle w:val="${o.style}"/>`,o.page&&'<w:pageBreakBefore/>',o.before!=null&&`<w:spacing w:before="${o.before}"${o.line?` w:line="${o.line}" w:lineRule="auto"`:''} w:after="0"/>`,o.indent&&'<w:ind w:firstLine="720"/>',o.hanging&&'<w:ind w:left="720" w:hanging="720"/>',o.align&&`<w:jc w:val="${o.align}"/>`].filter(Boolean).join('');
  const rp=[o.bold&&'<w:b/>',o.italic&&'<w:i/>',o.size&&`<w:sz w:val="${o.size}"/>`].filter(Boolean).join('');
  const runs=String(t??'').split('\n').map((v,i)=>(i?'<w:br/>':'')+`<w:t xml:space="preserve">${x(v)}</w:t>`).join('');
  return `<w:p>${pp?`<w:pPr>${pp}</w:pPr>`:''}<w:r>${rp?`<w:rPr>${rp}</w:rPr>`:''}${runs}</w:r></w:p>`;
 }
 function field(instruction,placeholder){return `<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${x(instruction)} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>${x(placeholder)}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>`;}
 function build(p,config={}){
  const style=styles[config.style]?config.style:'book',page=pages[config.page]||config.page==='chapter-draft'?config.page:'title',isAPA=style.startsWith('apa'),isMLA=style==='mla',isChicago=style.startsWith('chicago'),academic=style!=='book',author=config.author||'[Author name]',subtitle=config.subtitle||'',title=p.title||'[Book title]',matter=SpindleSections.legacyMatter(p);
  const scientific=scienceStyles.has(style),numbered=['vancouver','ama','csecs','csecn','acs','ieee'].includes(style);
  const refName=scientific?'References':isMLA?'Works Cited':style==='chicago'?'Bibliography':isAPA||style==='chicagoad'?'References':'Bibliography';
  const layout=config.layout?.active?SpindleLayout.config({destinationLayout:config.layout}):null;const line=layout?Math.round(layout.spacing*240):academic?480:360;
  const normal=para;
  const rich=typeof SpindleRich!=='undefined'?SpindleRich.wordContext():null;
  const head=(t,newPage=false)=>para(t,{style:'Heading1',page:newPage,align:'center',bold:!isMLA});
  const body=t=>String(t||'[Begin writing here.]').split(/\r?\n/).map(v=>para(v,{indent:!layout&&!!v.trim()})).join('');
  function titlePage(complete=false){
   if(scientific)return para(title,{align:'center',bold:true,size:32,before:240})+(subtitle?para(subtitle,{align:'center'}):'')+para(author,{align:'center',before:240})+para('[Coauthors and institutional affiliations]',{align:'center'})+para('[Corresponding author: name, email, address]',{align:'center'})+para('[ORCID identifiers, if applicable]',{align:'center'});
   if(isMLA)return [author,'[Instructor]','[Course]','[Day Month Year]'].map(t=>para(t)).join('')+para(title,{align:'center'})+ (subtitle?para(subtitle,{align:'center'}):'')+(!complete?para('[Begin main text here.]',{indent:true}):'');
   const top=isAPA?1440:isChicago?3600:2400;
   return para(title,{align:'center',bold:isAPA||!academic,size:academic?24:44,before:top})+(subtitle?para(subtitle,{align:'center',size:academic?24:30}):'')+
    para(author,{align:'center',before:isChicago?2500:480})+(isAPA?para('[Affiliation]',{align:'center'})+(style==='apa'?['[Course number and name]','[Instructor]','[Due date]'].map(v=>para(v,{align:'center'})).join(''):para('Author Note',{align:'center',bold:true,before:1440})+para('[Author note / contact information]',{align:'center'})):isChicago?para('[Course / institution]',{align:'center'})+para('[Date]',{align:'center'}):para('[Publisher / imprint]',{align:'center',before:720}));
  }
  function outlineTocEntries(){
   const entries=[];
   if(matter.preface)entries.push('Preface');
   if(matter.introduction)entries.push('Introduction');
   for(const [i,c] of (p.chapters||[]).entries())entries.push(SpindleSections.label(p,c,i));
   if(page==='complete'&&!(p.chapters||[]).length)entries.push('Chapter 1: [Title]');
   if(matter.acknowledgments)entries.push('Acknowledgments');
   if(matter.appendix)entries.push('Appendix');
   if(matter.glossary)entries.push('Glossary / index notes');
   if(matter.authorNote)entries.push('Author note');
   if((academic&&page==='complete')||(p.nonfiction?.references||[]).length)entries.push(refName);
   return entries;
  }
  function toc(newPage=false){
   const title=para('Table of Contents',{align:'center',bold:true,page:newPage});
   if(config.toc!=='chapters')return title+field('TOC \\o "1-2" \\h \\z \\u','[Update this table in Word after adding headings.]');
   const entries=outlineTocEntries();
   if(page==='toc')return title+(entries.length?entries.map(t=>para(t,{style:'TOC1'})).join(''):para('[Add chapter titles to your outline, then download this template again.]'));
   return title+field('TOC \\o "1-1" \\h \\z','[Update this table in Word to show main sections and page numbers.]');
  }
  function refs(newPage=false){let rows=[];const rs=p.nonfiction?.references||[];if(config.refs==='exact')rows=rs.map(r=>r.formatted).filter(t=>typeof t==='string'&&t.trim());if(config.refs==='working'&&typeof SpindleNonfiction!=='undefined'){if(numbered){rows=rs.map(r=>r.formatted||[r.authors?.replace(/\n/g,'; '),r.title,r.container,r.date,r.volume,r.issue,r.pages,r.doi||r.url].filter(Boolean).join('. ')).filter(Boolean);}else rows=SpindleNonfiction.bibliography(p).split('\n\n').filter(Boolean);}const placeholders=!rows.length;if(placeholders)rows=['[Insert a correctly formatted reference here.]','[Insert the next reference here.]'];let note=scientific?para('['+scienceNotes[style]+' Verify reference order and formatting in Zotero before submission.]',{italic:true}):'';if(numbered&&config.refs==='working'&&!placeholders)note+=para('[Working list in source-library order; reorder to match the required citation system. Numbers are not assigned automatically.]',{italic:true});return head(refName,newPage)+note+rows.map((t,i)=>para(numbered&&placeholders?(style==='ieee'?'['+(i+1)+'] ':(i+1)+'. ')+t:t,{hanging:true,line:isChicago?240:line,before:isChicago?240:0})).join('');}
  function section(label,text,newPage=false,chapter=null){return head(label,newPage)+(rich&&typeof chapter?.richHtml==='string'?rich.convert(chapter.richHtml):body(text));}
  const scienceSections={methods:['Materials and Methods','[Study design, setting, participants or samples, procedures, instruments, statistical analysis, ethics approval and reproducibility details.]'],results:['Results','[Present findings, effect sizes, uncertainty, and relevant tables or figures.]'],discussion:['Discussion','[Interpret findings in context, compare with prior research, address limitations and implications.]'],conclusion:['Conclusion','[Summarize findings and implications without overstating the evidence.]'],declarations:['Declarations','[Funding and funder role]\n[Conflicts of interest]\n[Ethics approval and informed consent, as applicable]\n[Data and code availability]\n[Author contributions]\n[Trial registration, if applicable]'],figures:['Figure Legends','Figure 1. [Caption, labels, units, abbreviations, credit and permissions.]'],tables:['Tables','Table 1. [Title]\n[Insert an editable table in Word. Include units, abbreviations, notes and source.]'],supplement:['Supplementary Material','[Describe supplemental methods, data, figures, tables, and files.]']};
  function researchPaper(){const existing=p.chapters||[],used=new Set();function draft(label,placeholder,aliases=[]){const norm=t=>String(t||'').toLowerCase().replace(/[^a-z]/g,'');const found=existing.find(c=>!used.has(c.id||c)&&[label,...aliases].some(a=>norm(c.title)===norm(a)));if(found)used.add(found.id||found);return section(label,found?.manuscript||placeholder,false,found);}
   let out=titlePage(true)+draft('Abstract',style==='vancouver'||style==='ama'?'[Background / Objective]\n[Methods]\n[Results]\n[Conclusions]':'[Purpose, methods, key findings and conclusion.]')+para('Keywords: [3–6 keywords]');out+=draft('Introduction','[Background, knowledge gap, research question and objectives.]')+draft('Materials and Methods',scienceSections.methods[1],['Methods','Methodology','Materials & Methods'])+draft('Results',scienceSections.results[1])+draft('Discussion',scienceSections.discussion[1])+draft('Conclusion',scienceSections.conclusion[1],['Conclusions']);
   for(const c of existing)if(!used.has(c.id||c)&&(c.manuscript||c.richHtml))out+=section(c.title||'Additional draft section',c.manuscript,false,c);
   out+=section('Acknowledgments',matter.acknowledgments||'[Acknowledge contributors as appropriate.]')+section(...scienceSections.declarations)+refs(true)+section(...scienceSections.figures)+section(...scienceSections.tables)+section(...scienceSections.supplement);return out;}
  let content='';
  if(page==='chapter-draft'){const c=(p.chapters||[]).find(x=>x.id===config.chapterId);if(!c)throw Error('Chapter not found');content=section(c.title||'Untitled chapter',c.manuscript,false,c);}
  else if(page==='paper'){content=researchPaper();}
  else if(scienceSections[page]){content=section(...scienceSections[page]);}
  else if(page==='complete'){
   content=titlePage(true);
   if(!isMLA&&!academic)content+=toc(true);
   if(matter.preface)content+=section('Preface',matter.preface,true);
   if(matter.introduction)content+=section('Introduction',matter.introduction,true);
   const ch=p.chapters||[];
   if(ch.length){for(const [i,c] of ch.entries())content+=section(SpindleSections.label(p,c,i),c.manuscript,!(isMLA&&i===0&&!matter.preface&&!matter.introduction),c);}else content+=section('Chapter 1: [Title]','',!isMLA);
   if(matter.acknowledgments)content+=section('Acknowledgments',matter.acknowledgments,true);
   if(matter.appendix)content+=section('Appendix',matter.appendix,true);
   if(matter.glossary)content+=section('Glossary / index notes',matter.glossary,true);
   if(matter.authorNote)content+=section('Author note',matter.authorNote,true);
   if(academic||(p.nonfiction?.references||[]).length)content+=refs(true);
  }else if(page==='title')content=titlePage();else if(page==='toc')content=toc();else if(page==='references')content=refs();else if(page==='chapter')content=section(p.chapters?.[0]?.title||'Chapter 1: [Title]','');else if(page==='copyright')content=para(`Copyright © [Year] ${author}\nAll rights reserved.\n[ISBN]\n[Publisher / permissions / edition details]`,{before:3600});else if(page==='abstract')content=section('Abstract',scientific?(style==='vancouver'||style==='ama'?'[Background / Objective]\n[Methods]\n[Results]\n[Conclusions]':'[Purpose, methods, findings and conclusion.]'):'[Write the abstract here.]')+(scientific?para('Keywords: [3–6 keywords]'):'');else {const labels={preface:'Preface',intro:'Introduction',appendix:'Appendix',ack:'Acknowledgments'};const keys={preface:'preface',intro:'introduction',appendix:'appendix',ack:'acknowledgments'};content=section(labels[page],matter[keys[page]]);}
  const defaultFont=x(layout?.font||'Times New Roman');const defaultSize=Math.round((layout?.size||12)*2);
  const styleXml=prolog+`<w:styles xmlns:w="${ns}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${defaultFont}" w:hAnsi="${defaultFont}" w:cs="${defaultFont}"/><w:sz w:val="${defaultSize}"/><w:szCs w:val="${defaultSize}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="${layout?Math.round(layout.after*20):0}" w:line="${line}" w:lineRule="auto"/>${layout?`<w:ind w:firstLine="${Math.round(layout.first*1440)}"/><w:jc w:val="${layout.align==='justify'?'both':layout.align}"/>`:''} </w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:after="${academic&&!isChicago?0:240}"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr>${isMLA?'':'<w:b/>'}<w:sz w:val="${academic?24:32}"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>${[3,4,5,6].map(n=>`<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="${n-1}"/><w:ind w:firstLine="0"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>`).join('')}<w:style w:type="paragraph" w:styleId="TOC1"><w:name w:val="toc 1"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="120"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="120"/></w:pPr><w:rPr><w:i/><w:sz w:val="20"/></w:rPr></w:style></w:styles>`;
  const headerText=layout?x(layout.header):isMLA?`${x(author.replace(/^\[Author name\]$/,'[Surname]').split(' ').slice(-1)[0])} `:style==='apap'?'[SHORTENED TITLE]   ':'';
  const header=prolog+`<w:hdr xmlns:w="${ns}"><w:p><w:pPr>${style==='apap'?'<w:tabs><w:tab w:val="right" w:pos="9360"/></w:tabs><w:jc w:val="left"/>':'<w:jc w:val="right"/>'}</w:pPr><w:r><w:t xml:space="preserve">${headerText.trimEnd()}${isMLA?' ':''}</w:t>${style==='apap'?'<w:tab/>':''}</w:r>${!layout||layout.numbers?'<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>':''}</w:p></w:hdr>`;
  const doc=prolog+`<w:document xmlns:w="${ns}" xmlns:r="${rel}"><w:body>${content}<w:sectPr>${(layout?layout.numbers||layout.header:academic)?'<w:headerReference w:type="default" r:id="rId3"/>':''}<w:pgSz w:w="${layout?Math.round(layout.width*1440):12240}" w:h="${layout&&layout.height?Math.round(layout.height*1440):15840}"/><w:pgMar w:top="${layout?Math.round(layout.margin*1440):1440}" w:right="${layout?Math.round(Math.min(layout.margin,(layout.width-1)/2)*1440):1440}" w:bottom="${layout?Math.round(layout.margin*1440):1440}" w:left="${layout?Math.round(Math.min(layout.margin,(layout.width-1)/2)*1440):1440}" w:header="720" w:footer="720" w:gutter="0"/>${isChicago&&(page==='title'||page==='complete')?'<w:titlePg/>':''}</w:sectPr></w:body></w:document>`;
  const extra=rich?rich.parts():{files:{},rels:[],overrides:''};
  const types=prolog+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+[['document','document.main'],['styles','styles'],['settings','settings'],['header1','header']].map(([f,t])=>`<Override PartName="/word/${f}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${t}+xml"/>`) .join('')+extra.overrides+'</Types>';
  const rels=(items)=>prolog+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+items.map(([id,type,target])=>`<Relationship Id="${id}" Type="${rel}/${type}" Target="${target}"/>`).join('')+'</Relationships>';
  return zip({...extra.files,'[Content_Types].xml':types,'_rels/.rels':rels([['rId1','officeDocument','word/document.xml']]),'word/document.xml':doc,'word/styles.xml':styleXml,'word/settings.xml':prolog+`<w:settings xmlns:w="${ns}"><w:updateFields w:val="true"/></w:settings>`,'word/header1.xml':header,'word/_rels/document.xml.rels':rels([['rId1','styles','styles.xml'],['rId2','settings','settings.xml'],['rId3','header','header1.xml'],...extra.rels])});
 }
 function zip(files){
  const encode=s=>{const bytes=[];for(const c of String(s)){const n=c.codePointAt(0);if(n<128)bytes.push(n);else if(n<2048)bytes.push(192|(n>>6),128|(n&63));else if(n<65536)bytes.push(224|(n>>12),128|((n>>6)&63),128|(n&63));else bytes.push(240|(n>>18),128|((n>>12)&63),128|((n>>6)&63),128|(n&63));}return Uint8Array.from(bytes);};
  const crc32=bytes=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
  const chunks=[],central=[];let offset=0,centralSize=0;
  const make=(n)=>{const a=new Uint8Array(n),v=new DataView(a.buffer);return {a,u16:(i,x)=>v.setUint16(i,x,true),u32:(i,x)=>v.setUint32(i,x,true)};};
  for(const [path,value] of Object.entries(files)){const name=encode(path),data=value instanceof Uint8Array?value:encode(value),crc=crc32(data);const l=make(30);l.u32(0,0x04034b50);l.u16(4,20);l.u16(6,0x800);l.u16(12,33);l.u32(14,crc);l.u32(18,data.length);l.u32(22,data.length);l.u16(26,name.length);chunks.push(l.a,name,data);const c=make(46);c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(8,0x800);c.u16(14,33);c.u32(16,crc);c.u32(20,data.length);c.u32(24,data.length);c.u16(28,name.length);c.u32(42,offset);central.push(c.a,name);centralSize+=46+name.length;offset+=30+name.length+data.length;}
  const e=make(22);e.u32(0,0x06054b50);e.u16(8,Object.keys(files).length);e.u16(10,Object.keys(files).length);e.u32(12,centralSize);e.u32(16,offset);const out=new Uint8Array(offset+centralSize+22);let pos=0;for(const a of [...chunks,...central,e.a]){out.set(a,pos);pos+=a.length;}return out;
 }
 return {parseOutline,applyOutline,ui,build};
})();
