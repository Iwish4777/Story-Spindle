/* Shared manuscript section types; legacy chapter entries default to numbered chapters. */
const SpindleSections=(()=>{
 const types=['Chapter','Preface','Introduction','Foreword','Prologue','Reflection','Interlude','Part introduction','Conclusion','Epilogue','Afterword','Acknowledgments','Appendix','Glossary','Author note','Dedication','Other section'];
 const keys={'Preface':'preface','Introduction':'introduction','Acknowledgments':'acknowledgments','Appendix':'appendix','Glossary':'glossary','Author note':'authorNote'};
 const type=c=>types.includes(c?.sectionType)?c.sectionType:'Chapter';
 const isChapter=c=>type(c)==='Chapter';
 const count=p=>(p.chapters||[]).filter(isChapter).length;
 const number=(p,i)=>(p.chapters||[]).slice(0,i+1).filter(isChapter).length;
 const prefix=(p,c,i)=>isChapter(c)?'Chapter '+number(p,i):type(c);
 const label=(p,c,i)=>prefix(p,c,i)+(c.title&&c.title!==type(c)?': '+c.title:'');
 const matterKey=c=>keys[type(c)];
 const existingMatter=(p,key)=>(p.chapters||[]).find(c=>matterKey(c)===key);
 const legacyMatter=p=>{const m={...(p.nonfiction?.matter||{})};for(const [k,v] of Object.entries(m)){const c=existingMatter(p,k);if(c&&String(c.manuscript||'').trim()===String(v||'').trim())delete m[k];}return m;};
 function create(entry,kind){entry.sectionType=types.includes(kind)?kind:'Chapter';if(!isChapter(entry))entry.title=entry.sectionType;return entry;}
 const outlineFields={fiction:{location:'Location / setting',majorEvent:'Major event',theme:'Theme / purpose',outcome:'Outcome / change',part:'Part / section',outlineNotes:'Outline notes',storyDay:'Story day',isFlashback:'Chronology',characterIds:'Characters present',knowledgeUses:'Important facts used or referenced'},nonfiction:{part:'Part / section',majorEvent:'Central question / main argument',theme:'Purpose / theme',outcome:'Reader takeaway',opening:'Opening material / where it started',reflection:'Reflection / where it took me',sections:'Section outline / key points',evidence:'Evidence, examples and quotations',researchGaps:'Research gaps / fact-checks',closing:'Closing / transition',importedOutline:'Original imported outline',referenceIds:'Linked references'}};
 const fields=p=>outlineFields[p.bookType==='nonfiction'?'nonfiction':'fiction'];
 const removed=c=>Array.isArray(c.removedOutlineFields)?c.removedOutlineFields:[];
 const hidden=(c,k)=>removed(c).includes(k);
 const hasValue=(c,k)=>Array.isArray(c[k])?c[k].length>0:typeof c[k]==='boolean'?c[k]:String(c[k]??'').trim()!=='';
 function removeField(p,c,k){if(!Object.hasOwn(fields(p),k)||hidden(c,k))return false;c.removedOutlineFields=[...removed(c),k];if(['characterIds','knowledgeUses','referenceIds'].includes(k))c[k]=[];else if(k==='isFlashback')c[k]=false;else c[k]='';return true;}
 function restoreField(p,c,k){if(!Object.hasOwn(fields(p),k)||!hidden(c,k))return false;c.removedOutlineFields=removed(c).filter(x=>x!==k);return true;}
 return {types,type,isChapter,count,number,prefix,label,matterKey,existingMatter,legacyMatter,create,fields,hidden,removed,hasValue,removeField,restoreField};
})();
