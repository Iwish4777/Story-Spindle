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
 return {types,type,isChapter,count,number,prefix,label,matterKey,existingMatter,legacyMatter,create};
})();
