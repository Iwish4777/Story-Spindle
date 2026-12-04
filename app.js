/* Story Spindle — client-side, deliberately AI-free. Optional Openverse search makes external requests. */
(() => {
'use strict';
const STORAGE_KEY = 'story-studio.v1';
const NAV = [
  ['dashboard','⌂','Overview'],['plot','◇','Plot'],['main','♙','Main characters'],['world','◈','Worldbuilding'],
  ['other','♧','Other characters'],['ending','⚑','Ending'],['themes','✿','Themes'],['chapters','▤','Chapter outlines'],
  ['writing','✎','Writing'],['passages','▤','Scene & Passage Bank'],['mood','◐','Mood Boards'],['maps','⌖','Map Studio'],['trees','♧','Story Trees'],['goals','◷','Goals'],['wordbank','✦','Word parking lot'],['strings','⌁','Strings'],['continuity','◎','Continuity checks'],['integrations','⌕','Research integrations'],['templates','▧','Word templates'],['settings','⚙','Project & backup']
];
const WORLD_CATEGORIES = ['Geography & lands','Cultures & societies','Science & nature','Magic & technology','History & politics','Creatures & ecology','Other'];
const GUIDES = {
 plot:{title:'Discover your plot',intro:'Answer any question that sparks an idea. There are no wrong answers and no generated story suggestions.',questions:[
  'What does your protagonist want before the story changes their life?',
  'What disrupts their ordinary world?',
  'What stands between them and the thing they want?',
  'What is one choice they will have to make that they would rather avoid?',
  'What could change if they succeed—or fail?',
  'Which three moments might permanently change the direction of the story?'
 ]},
 main:{title:'Develop a central character',intro:'Explore contradictions and motivations without forcing an archetype.',questions:[
  'What does this character want, and what do they actually need?',
  'What belief about themselves or the world might be challenged?',
  'What small habit would reveal something important about them?',
  'Which relationship most influences their decisions?',
  'What would be hard for them to do at the beginning but possible by the end?'
 ]},
 world:{title:'Explore your world',intro:'Choose the questions that match the genre and scale of your story.',questions:[
  'What feature of this place shapes ordinary daily life?',
  'What do residents take for granted that a visitor would find strange?',
  'How do climate, geography, resources, or technology constrain events?',
  'What conflicts, inequities, or mysteries are part of this society?',
  'What rules must remain consistent throughout the story?'
 ]},
 other:{title:'Develop a supporting character',intro:'Give every supporting character a life beyond their immediate usefulness to the plot.',questions:[
  'What does this person want when the protagonist is not around?',
  'How do they help, oppose, or challenge the protagonist?',
  'What assumption about them might turn out to be wrong?',
  'How would the story change if they were absent?'
 ]},
 ending:{title:'Find the ending',intro:'You can explore the destination without deciding every detail.',questions:[
  'What should be different about the protagonist at the end?',
  'What question from the beginning deserves an answer?',
  'What price is paid for the resolution?',
  'What emotion would you like the final scene to leave with the reader?',
  'Which threads should intentionally remain unresolved?'
 ]},
 themes:{title:'Uncover your themes',intro:'Themes can emerge from recurring choices and contrasts as much as from advance planning.',questions:[
  'Which questions or conflicts keep returning in your story?',
  'What do two characters believe differently about the same issue?',
  'Which symbol, location, or event might echo this idea?',
  'How might the meaning of this theme change by the ending?'
 ]},
 chapters:{title:'Shape a chapter',intro:'Focus on what changes rather than on making every chapter fit a formula.',questions:[
  'What is different at the end of this chapter?',
  'Whose goal drives the action here?',
  'What new information, decision, or obstacle shifts the story?',
  'How does this chapter connect to the one before and after it?'
 ]},
 writing:{title:'Get unstuck while drafting',intro:'These prompts invite your own creativity; nothing writes the scene for you.',questions:[
  'What does the viewpoint character notice first?',
  'What is the immediate tension in this scene?',
  'What does someone want to say but choose not to?',
  'What concrete sensory detail makes this place particular?',
  'What changes by the final paragraph?'
 ]}
};
const makeId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const defaultProject = (name='Untitled novel') => ({
 bookType:'fiction',id:makeId(),title:name,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),
 plot:{status:'unsure',summary:'',events:[]},mainCharacters:[],world:[],supportingCharacters:[],
 ending:{summary:'',openThreads:''},themes:[],chapters:[],revelations:[],customChecks:[],wordBank:[],strings:[],stringLinks:[],storyTreeLinks:[],moodBoards:[],storyMaps:[],goals:[],writingActivity:{},writingTimer:{running:false,lastTickAt:null},exerciseNotes:{},
});
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const countWords = str => (String(str || '').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length;
const options = (pairs,selected) => pairs.map(([value,label])=>`<option value="${esc(value)}" ${String(value)===String(selected)?'selected':''}>${esc(label)}</option>`).join('');
const allCharacters = project => [...project.mainCharacters,...project.supportingCharacters];
const chapterLabel = (project,id) => {const i=project.chapters.findIndex(c=>c.id===id);return i<0?'Not selected':SpindleSections.label(project,project.chapters[i],i);};
const chapterOptions = (p,selected,{none='Not specified'}={}) => options([['',none],...p.chapters.map((c,i)=>[c.id,SpindleSections.label(p,c,i)])],selected);
const toastElement = document.getElementById('toast');
let toastTimer;
function toast(message){toastElement.textContent=message;toastElement.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastElement.classList.remove('visible'),3600);}
let store;
try { const raw=localStorage.getItem(STORAGE_KEY); store=raw?JSON.parse(raw):null; } catch(e) { store=null; }
if(!store || !Array.isArray(store.projects) || !store.projects.length) {const p=defaultProject();store={version:1,activeId:p.id,projects:[p]};}
for(const p of store.projects){SpindleFeatures.ensureProject(p);SpindleProgress.ensureProject(p);SpindleTrees.ensure(p);SpindleMood.ensure(p);SpindleMaps.ensure(p);SpindleNonfiction.ensure(p);}
let activeView='dashboard';let selectedChapterId=null;let pendingPassage=null;let continuityResults=null;let storageError=false;
const project = () => store.projects.find(p=>p.id===store.activeId) || store.projects[0];
function save(){project().updatedAt=new Date().toISOString();try{localStorage.setItem(STORAGE_KEY,JSON.stringify(store));storageError=false;const el=document.getElementById('save-status');if(el)el.textContent='✓ Saved locally';return true;}catch(e){storageError=true;const el=document.getElementById('save-status');if(el)el.textContent='⚠ Storage full';toast('Browser storage is unavailable or full. Export a backup immediately.');return false;}}
function getPath(obj,path){return path.split('.').reduce((a,b)=>a?.[b],obj);}
function setPath(obj,path,val){const keys=path.split('.');const last=keys.pop();const target=keys.reduce((a,k)=>(a[k]??={}),obj);target[last]=val;}
function list(p,path){return getPath(p,path) || [];}
function newItem(path){
 const core={id:makeId()};
 switch(path){
 case 'plot.events':return {...core,title:'',details:'',chapterId:''};
 case 'mainCharacters': case 'supportingCharacters':return {...core,name:'',role:'',hair:'',eyes:'',features:'',personality:'',habits:'',background:'',relationships:'',arc:'',introChapterId:''};
 case 'world':return {...core,title:'',category:'Geography & lands',description:'',features:'',issues:'',cultures:'',science:'',rules:''};
 case 'themes':return {...core,title:'',meaning:'',expression:''};
 case 'chapters':return {...core,title:'',location:'',majorEvent:'',theme:'',outcome:'',storyDay:'',isFlashback:false,characterIds:[],knowledgeUses:[],manuscript:''};
 case 'revelations':return {...core,title:'',characterId:'',learnedChapterId:'',notes:''};
 case 'customChecks':return {...core,phrase:'',replacement:'',enabled:true};
 case 'wordBank':return {...core,word:'',meaning:'',usage:''};
 case 'strings':return {...core,text:'',tags:'',notes:'',potentialLocations:''};
 default:if(path.startsWith('nonfiction.'))return SpindleNonfiction.blank(path,core.id);throw new Error('Unknown collection');
 }
}
function field(label,path,value,placeholder='',kind='text',hint=''){
 const props=`data-bind="${esc(path)}"`;
 return `<div class="field"><label>${esc(label)}</label>${kind==='textarea'?
 `<textarea class="control textarea" rows="4" ${props} placeholder="${esc(placeholder)}">${esc(value)}</textarea>`:
 `<input class="control" type="${kind==='number'?'number':'text'}" ${props} value="${esc(value)}" placeholder="${esc(placeholder)}">`}${hint?`<small>${esc(hint)}</small>`:''}</div>`;
}
function itemField(label,path,id,key,value,placeholder='',kind='text',hint=''){
 const props=`data-list="${esc(path)}" data-id="${esc(id)}" data-key="${esc(key)}"`;
 return `<div class="field"><label>${esc(label)}</label>${kind==='textarea'?
 `<textarea class="control textarea" rows="3" ${props} placeholder="${esc(placeholder)}">${esc(value)}</textarea>`:
 `<input class="control" type="${kind==='number'?'number':'text'}" ${props} value="${esc(value)}" placeholder="${esc(placeholder)}">`}${hint?`<small>${esc(hint)}</small>`:''}</div>`;
}
function itemSelect(label,path,id,key,pairs,value,hint=''){
 return `<div class="field"><label>${esc(label)}</label><select class="control" data-list="${esc(path)}" data-id="${esc(id)}" data-key="${esc(key)}">${options(pairs,value)}</select>${hint?`<small>${esc(hint)}</small>`:''}</div>`;
}
function addButton(path,label){return `<button class="btn btn-secondary" data-action="add" data-path="${esc(path)}">＋ ${esc(label)}</button>`;}
function itemHead(title,path,id,number,canMove=true){return `<div class="item-head"><strong>${esc(title || `Entry ${number}`)}</strong><div class="inline-actions">${canMove?`<button class="btn btn-ghost btn-icon" data-action="move" data-path="${path}" data-id="${id}" data-offset="-1" aria-label="Move up" title="Move up">↑</button><button class="btn btn-ghost btn-icon" data-action="move" data-path="${path}" data-id="${id}" data-offset="1" aria-label="Move down" title="Move down">↓</button>`:''}<button class="btn btn-danger btn-icon" data-action="remove" data-path="${path}" data-id="${id}" aria-label="Remove" title="Remove">×</button></div></div>`;}
function emptyState(name,description){return `<div class="empty"><strong>${esc(name)}</strong>${esc(description)}</div>`;}
function heading(section,title,desc,actions=''){return `<div class="page-heading"><div><div class="eyebrow">${esc(section)}</div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div>${actions?`<div class="inline-actions">${actions}</div>`:''}</div>`;}
const guideButton = key => `<button class="btn btn-secondary btn-small" data-action="guide" data-guide="${key}">✳ Guided exercises</button>`;
/* Fixed, collapsible navigation dock. Preferences are independent of book data. */
const DOCK_PREF='spindle.ui.dock-collapsed.v1';
let dockCollapsed=false;try{dockCollapsed=localStorage.getItem(DOCK_PREF)==='1';}catch(_){}
const dockIcons={dashboard:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',plot:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h5a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8"/>',brief:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',main:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3"/>',other:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',world:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',ending:'<path d="M5 21V3m0 1h14l-3 4 3 4H5"/>',themes:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',chapters:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h8M8 17h8"/>',writing:'<path d="m4 20 4-1L20 7l-3-3L5 16zM14 7l3 3"/>',passages:'<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 7V3h14v14h-4M7 12h6m-6 4h6"/>',mood:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',maps:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',trees:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4H6v4m6-4h6v4"/>',goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',wordbank:'<path d="M4 4h16v16H4zM8 9h8m-8 5h5"/>',strings:'<path d="M5 3c0 5 14 4 14 9S5 16 5 21m14-18c0 5-14 4-14 9s14 4 14 9"/>',continuity:'<circle cx="10" cy="10" r="6"/><path d="m14 14 6 6m-13-10 2 2 4-4"/>',references:'<path d="M3 4h7a2 2 0 0 1 2 2v15a3 3 0 0 0-3-2H3zM12 6a2 2 0 0 1 2-2h7v15h-6a3 3 0 0 0-3 2"/>',research:'<circle cx="10" cy="10" r="6"/><path d="m14 14 6 6M7 10h6m-3-3v6"/>',permissions:'<path d="m12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6zm-4 9 3 3 5-6"/>',matter:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16M4 16h16"/>',review:'<path d="M5 3h14v18H5zM8 8l1 1 2-2m2 1h3M8 14l1 1 2-2m2 1h3"/>',templates:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/>',settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>'};
function dockIcon(id,fallback){return dockIcons[id]?'<svg viewBox="0 0 24 24" aria-hidden="true">'+dockIcons[id]+'</svg>':esc(fallback);}
function dockArrows(){const strip=document.getElementById('sidebar-nav'),prev=document.getElementById('dock-prev'),next=document.getElementById('dock-next');if(!strip||!prev||!next)return;prev.disabled=strip.scrollLeft<=1;next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;}
function dockMeasure(){const dock=document.getElementById('navigation-dock');if(dock)document.documentElement.style.setProperty('--dock-reserved-height',Math.ceil(dock.getBoundingClientRect().height)+'px');}
function revealActiveDockTab(){const strip=document.getElementById('sidebar-nav'),active=strip?.querySelector('.nav-btn.active');if(!active||dockCollapsed)return;const a=active.getBoundingClientRect(),b=strip.getBoundingClientRect();if(a.left<b.left)strip.scrollLeft+=a.left-b.left-6;else if(a.right>b.right)strip.scrollLeft+=a.right-b.right+6;}
function applyDockState(){const dock=document.getElementById('navigation-dock'),row=document.getElementById('dock-tab-row'),toggle=document.getElementById('dock-toggle'),label=document.getElementById('dock-toggle-label');if(!dock||!row||!toggle)return;dock.classList.toggle('dock-collapsed',dockCollapsed);row.hidden=dockCollapsed;toggle.setAttribute('aria-expanded',String(!dockCollapsed));label.textContent=dockCollapsed?'Expand':'Minimize';document.getElementById('dock-prev').hidden=dockCollapsed;document.getElementById('dock-next').hidden=dockCollapsed;dockMeasure();if(!dockCollapsed){revealActiveDockTab();dockArrows();}}
function toggleDock(){dockCollapsed=!dockCollapsed;try{localStorage.setItem(DOCK_PREF,dockCollapsed?'1':'0');}catch(_){}applyDockState();}
function scrollDock(dir){const strip=document.getElementById('sidebar-nav');if(strip&&!dockCollapsed)strip.scrollBy({left:dir*Math.max(120,strip.clientWidth*.75),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
function initDock(){const dock=document.getElementById('navigation-dock'),strip=document.getElementById('sidebar-nav');if(!dock||!strip)return;applyDockState();strip.addEventListener('scroll',dockArrows,{passive:true});strip.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>=Math.abs(e.deltaY)||e.ctrlKey||e.shiftKey)return;const max=strip.scrollWidth-strip.clientWidth;if(max<=0||(e.deltaY<0&&strip.scrollLeft<=0)||(e.deltaY>0&&strip.scrollLeft>=max-1))return;e.preventDefault();strip.scrollLeft+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?strip.clientWidth:1);},{passive:false});if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{dockMeasure();dockArrows();}).observe(dock);window.addEventListener('resize',()=>{dockMeasure();dockArrows();});}
function renderNav(){const nav=SpindleNonfiction.nav(NAV,project());
 const button=([id,icon,label])=>'<button class="nav-btn '+(activeView===id?'active':'')+'" data-action="nav" data-view="'+esc(id)+'" type="button" title="'+esc(label)+'" '+(activeView===id?'aria-current="page"':'')+'><span class="nav-icon" aria-hidden="true">'+dockIcon(id,icon)+'</span><span class="nav-label">'+esc(label)+'</span></button>';
 document.getElementById('bottom-nav-overview').innerHTML=button(nav[0]);
 const strip=document.getElementById('sidebar-nav'),old=strip.scrollLeft;strip.innerHTML=nav.slice(1).map(button).join('');strip.scrollLeft=old;
 const label=document.getElementById('dock-current-label');if(label)label.textContent=nav.find(x=>x[0]===activeView)?.[2]||'Overview';
 applyDockState();
}
function renderSwitcher(){document.getElementById('project-select').innerHTML=options(store.projects.map(p=>[p.id,(p.title || 'Untitled book')+' · '+(p.bookType==='nonfiction'?'Nonfiction':'Fiction')]),project().id);}
function hero(){return `<div class="hero"><img src="assets/story-spindle-banner.jpg" alt="Story Spindle — Weave the threads of your story. A vintage spinning wheel beside antique lettering on parchment." loading="eager" decoding="async"><p class="brand-tagline">Gather the threads. Shape the world. Tell your story.</p></div><div class="story-ribbon"><div class="ribbon-eyebrow">YOUR CURRENT MANUSCRIPT</div><h1>${esc(project().title)}</h1></div>`;}
function dashboard(p){
 const totalWords=p.chapters.reduce((sum,c)=>sum+countWords(c.manuscript),0);
 const today=p.writingActivity?.[SpindleProgress.dayKey()]||{};
 return `<section class="page home-page">${hero()}
 <section class="overview-snapshot" aria-label="Novel overview dashboard">
  <div class="overview-snapshot-head"><div><div class="eyebrow">YOUR WRITING DESK</div><h2>At a glance</h2></div><button class="btn btn-secondary btn-small" data-action="nav" data-view="goals">View goals</button></div>
  <div class="overview-metrics">
   <div class="overview-metric"><span class="metric-icon">✎</span><strong>${totalWords.toLocaleString()}</strong><small>Manuscript words</small></div>
   <div class="overview-metric"><span class="metric-icon">▤</span><strong>${SpindleSections.count(p)}</strong><small>Chapters planned</small></div>
   <div class="overview-metric"><span class="metric-icon">♙</span><strong>${allCharacters(p).length}</strong><small>Characters tracked</small></div>
   <div class="overview-metric"><span class="metric-icon">✦</span><strong>${(Number(today.wordsAdded)||0).toLocaleString()}</strong><small>Words added today</small></div>
   <div class="overview-metric"><span class="metric-icon">◈</span><strong>${p.world.length}</strong><small>Worldbuilding entries</small></div>
   <div class="overview-metric"><span class="metric-icon">◐</span><strong>${(p.moodBoards||[]).length+(p.storyMaps||[]).length}</strong><small>Mood boards & maps</small></div>
  </div>
 </section>
 <details class="progress-disclosure"><summary>▸ More writing progress <span class="small muted">Weekly activity, milestones & goals</span></summary><div class="progress-disclosure-body">${SpindleProgress.dashboardWidgets(p,{esc})}</div></details>
 ${heading('The writing desk','Every thread has its place','Your plot, characters, world, and chapters—all connected, all your own.')}
 <h2 class="section-title">Continue creating</h2>
 <div class="grid three">${[
 ['plot','◇','Shape the plot','Outline major events and connect them to chapters.'],
 ['main','♙','Know your characters','Develop personalities, appearances, and character arcs.'],
 ['world','◈','Build the world','Keep places, cultures, science, and rules together.'],
 ['chapters','▤','Plan chapters','Outline scenes and track your story’s chronology.'],
 ['writing','✎','Write the manuscript','Draft in a distraction-light, chapter-linked editor.'],
 ['continuity','◎','Check continuity','Run transparent, rule-based checks without AI.'],
 ['wordbank','✦','Park interesting words','Collect words you want to weave into your manuscript.'],
 ['strings','⌁','Gather your strings','Capture sparks and discover connections between them.'],
 ['goals','◷','Set writing goals','Choose daily targets or creative milestones.'],
 ['trees','♧','Explore Story Trees','See and shape connections across the story.'],
 ['mood','◐','Build mood boards','Collect images, text, and tactile color inspiration.'],
 ['maps','⌖','Illustrate story maps','Sketch worlds, landforms and routes on parchment.']
 ].map(([key,icon,title,desc])=>`<button class="link-card" data-action="nav" data-view="${key}"><span style="font-size:23px">${icon}</span><span class="title">${title}</span><span class="description">${desc}</span></button>`).join('')}</div>
 
 <div class="info" style="margin-top:19px"><strong>Private by design.</strong> Your work is saved in this browser, not on a server. Export regular backups from Project & backup. There is no AI or analytics; optional Openverse image searches use the internet.</div>
 </section>`;
}
function plotPage(p){const events=p.plot.events||[];return `<section class="page">${heading('Story architecture','Plot','Record what you know, leave what you don’t, and connect important turning points to chapters.',guideButton('plot')+'<button class="btn btn-secondary" data-action="outline-import" data-origin="plan">Paste full outline</button>')}
 <div class="card stack">
  <div class="field"><label for="plot-status">How clearly do you know the central plot?</label><select class="control" id="plot-status" data-bind="plot.status">${options([['unsure','Not sure yet'],['partial','I have some ideas'],['clear','I have a clear plan']],p.plot.status)}</select></div>
  ${p.plot.status==='unsure'?`<div class="notice"><strong>Still exploring?</strong> You can leave this blank, or try a guided exercise with questions to uncover the story yourself. <div style="margin-top:10px">${guideButton('plot')}</div></div>`:''}
  ${field('Story summary','plot.summary',p.plot.summary,'What is your story about? Write a few lines or a full synopsis.','textarea')}${field('Full imported outline / source notes','plot.importedPlan',p.plot.importedPlan||'','Complete pasted outline','textarea')}
 </div>
 <div class="card" style="margin-top:17px"><div class="card-top"><div><h3>Chain of events</h3><p>Arrange turning points in story order. Each event can link to a chapter.</p></div>${addButton('plot.events','Add plot point')}</div>
 ${events.length?events.map((e,i)=>`<div class="item-card">${itemHead(`Plot point ${i+1}`,'plot.events',e.id,i+1)}
 <div class="stack">${itemField('Event / turning point','plot.events',e.id,'title',e.title,'A discovery, decision, setback, or turning point')}${itemField('What happens and why it matters','plot.events',e.id,'details',e.details,'Describe the event and its consequences','textarea')}${itemSelect('Connected chapter','plot.events',e.id,'chapterId',[['','Not assigned'],...p.chapters.map((c,i)=>[c.id,SpindleSections.label(p,c,i)])],e.chapterId)}</div></div>`).join(''):emptyState('No plot points yet','Add the first event whenever an idea emerges.')}
 </div></section>`;}
function characterCard(p,c,path,index){return `<div class="item-card">${itemHead(c.name||`Character ${index+1}`,path,c.id,index+1)}
 <div class="stack">
 <div class="field-row">${itemField('Name',path,c.id,'name',c.name,'Character name')}${itemField('Role in the story',path,c.id,'role',c.role,'Protagonist, mentor, foil, friend…')}</div>
 <div class="field-row">${itemField('Hair',path,c.id,'hair',c.hair,'Color and appearance')}${itemField('Eyes',path,c.id,'eyes',c.eyes,'Color and appearance')}</div>
 ${itemField('Other physical characteristics',path,c.id,'features',c.features,'Build, distinctive features, clothing…','textarea')}
 <div class="field-row">${itemField('Personality and motivations',path,c.id,'personality',c.personality,'Traits, goals, fears, contradictions…','textarea')}${itemField('Habits and mannerisms',path,c.id,'habits',c.habits,'Speech patterns, routines, quirks…','textarea')}</div>
 ${itemField('Background',path,c.id,'background',c.background,'Past events that shape their choices…','textarea')}
 ${itemField('Important relationships',path,c.id,'relationships',c.relationships,'Connections, conflicts, and their evolution…','textarea')}
 ${itemField('Character arc / development',path,c.id,'arc',c.arc,'What changes and when?','textarea')}
 ${itemSelect('First appears in chapter (optional)',path,c.id,'introChapterId',[['','Not specified'],...p.chapters.map((ch,i)=>[ch.id,SpindleSections.label(p,ch,i)])],c.introChapterId,'Used by structured continuity checks.')}
 </div></div>`;}
function charactersPage(p,main){const path=main?'mainCharacters':'supportingCharacters',items=p[path];return `<section class="page">${heading('Your people',main?'Main characters':'Other characters',main?'Explore who drives the story, what shapes them, and how they change.':'Keep friends, rivals, guides, and minor characters as developed as you need.',guideButton(main?'main':'other'))}
 <div class="card"><div class="card-top"><div><h3>${main?'Central characters':'Supporting cast'}</h3><p>Add as many as your story requires.</p></div>${addButton(path,'Add character')}</div>
 ${items.length?items.map((c,i)=>characterCard(p,c,path,i)).join(''):emptyState('Your cast starts here','Add a character to begin developing their story.')}</div></section>`;}
function worldPage(p){return `<section class="page">${heading('Setting & systems','Worldbuilding','Build places, cultures, ecological systems, invented sciences, social pressures, and rules.',guideButton('world'))}
 <div class="card"><div class="card-top"><div><h3>World encyclopedia</h3><p>Every entry can represent a land, culture, creature, scientific rule, or anything else.</p></div>${addButton('world','Add entry')}</div>
 ${p.world.length?p.world.map((w,i)=>`<div class="item-card">${itemHead(w.title||`World entry ${i+1}`,'world',w.id,i+1)}<div class="stack">
 <div class="field-row">${itemField('Name / topic','world',w.id,'title',w.title,'Place, people, force, culture…')}${itemSelect('Category','world',w.id,'category',WORLD_CATEGORIES.map(c=>[c,c]),w.category)}</div>
 ${itemField('Overview','world',w.id,'description',w.description,'What is this place or concept?','textarea')}
 <div class="field-row">${itemField('Physical aspects & features','world',w.id,'features',w.features,'Terrain, structures, climate, species…','textarea')}${itemField('Issues & conflicts','world',w.id,'issues',w.issues,'Risks, tensions, struggles…','textarea')}</div>
 <div class="field-row">${itemField('Cultures & inhabitants','world',w.id,'cultures',w.cultures,'Customs, languages, communities…','textarea')}${itemField('Science, nature, or technology','world',w.id,'science',w.science,'Physical laws, biology, magic systems…','textarea')}</div>
 ${itemField('Established continuity rules','world',w.id,'rules',w.rules,'Facts that should stay true throughout this world','textarea','Reference notes for the author. Automated checks require explicit custom rules or structured timeline data.')}
 </div></div>`).join(''):emptyState('A whole world to discover','Create your first location, culture, scientific rule, or other entry.')}</div></section>`;}
function endingPage(p){return `<section class="page">${heading('The destination','Story ending','Sketch the resolution. Keep it loose if you prefer to discover the end while drafting.',guideButton('ending'))}
 <div class="card stack">${field('General overview of the ending','ending.summary',p.ending.summary,'How might the main conflict resolve? What changes?','textarea')}${field('Threads intentionally left unresolved','ending.openThreads',p.ending.openThreads,'Mysteries, ambiguities, sequel possibilities…','textarea')}</div></section>`;}
function themesPage(p){return `<section class="page">${heading('Meaning & motifs','Themes','Explore what your story asks, questions, or returns to. Themes may evolve with the draft.',guideButton('themes'))}
 <div class="card"><div class="card-top"><div><h3>Thematic threads</h3><p>Track meaning, symbols, and how each idea unfolds throughout the book.</p></div>${addButton('themes','Add theme')}</div>
 ${p.themes.length?p.themes.map((t,i)=>`<div class="item-card">${itemHead(t.title||`Theme ${i+1}`,'themes',t.id,i+1)}<div class="stack">${itemField('Theme','themes',t.id,'title',t.title,'Belonging, freedom, grief, interdependence…')}${itemField('What this theme means in your story','themes',t.id,'meaning',t.meaning,'What questions or tensions surround it?','textarea')}${itemField('How it plays out','themes',t.id,'expression',t.expression,'Scenes, arcs, symbols, conflicts…','textarea')}</div></div>`).join(''):emptyState('Themes may emerge over time','Add themes as you discover the ideas at the center of your story.')}</div></section>`;}

/* Chapter placement is transient UI state; chapter identities never change. */
let chapterPlacementProject=null,chapterPlacementType='Chapter';
function chapterPlacementActive(p){return chapterPlacementProject===p.id&&activeView==='chapters';}
function chapterPlacementBanner(p){return chapterPlacementActive(p)?'<div class="chapter-placement-banner" role="status"><span><strong>Choose an insertion point</strong><br>Scroll to the gap where the new section belongs and tap +.</span><button class="btn btn-secondary btn-small" data-action="chapter-placement-cancel">Cancel</button></div>':'';}
function chapterGap(p,i){if(!chapterPlacementActive(p)||i===0)return '';const before=p.chapters[i];return '<div class="chapter-gap"><button type="button" class="btn btn-secondary chapter-gap-button" data-action="chapter-insert" data-position="before" data-before="'+esc(before.id)+'" aria-label="Insert before '+esc(SpindleSections.label(p,before,i))+'"><span aria-hidden="true">＋</span> Insert here</button></div>';}
function insertChapterAt(p,entry,position,beforeId){let at;if(position==='top')at=0;else if(position==='bottom')at=p.chapters.length;else if(position==='before'){at=p.chapters.findIndex(c=>c.id===beforeId);if(at<0)return -1;}else return -1;p.chapters.splice(at,0,entry);return at;}
function showChapterPlacement(p){document.getElementById('modal-layer').innerHTML='<div class="modal-layer"><div class="modal" role="dialog" aria-modal="true" aria-label="Add chapter"><div class="modal-head"><h2>Add chapter or section</h2><button class="btn btn-ghost" data-action="close-guide" aria-label="Close">×</button></div><div class="stack"><div class="field"><label for="chapter-insert-type">Section type</label><select class="control" id="chapter-insert-type">'+SpindleSections.types.map(k=>'<option value="'+esc(k)+'">'+esc(k)+'</option>').join('')+'</select></div><p class="small muted">Only chapters are numbered. Other sections can be placed anywhere.</p><button class="btn btn-secondary" data-action="chapter-insert" data-position="top">↑ Insert at top</button><button class="btn btn-secondary" data-action="chapter-insert" data-position="bottom">↓ Insert at bottom</button><button class="btn btn-secondary" data-action="chapter-placement-mode" '+(p.chapters.length<2?'disabled':'')+'>＋ Choose between sections</button><p class="small muted">'+(p.chapters.length<2?'Between-section placement is available when there are at least two entries.':'Choose between sections to reveal insertion buttons throughout your outline.')+' Existing chapter drafts and references will stay attached.</p></div></div></div>';}

function chapterAddControls(p){return '<div class="chapter-add-controls"><h3>Add to your manuscript</h3><p class="small muted">Chapters and other sections added here appear in Writing in the same order. Only chapters are numbered.</p><div class="field"><label for="outline-section-type">Choose chapter or section type</label><select class="control" id="outline-section-type">'+SpindleSections.types.map(k=>'<option value="'+esc(k)+'">'+esc(k)+'</option>').join('')+'</select></div><div class="chapter-add-quick"><button type="button" class="btn btn-secondary btn-small" data-action="chapter-quick-type" data-kind="Preface">Preface</button><button type="button" class="btn btn-secondary btn-small" data-action="chapter-quick-type" data-kind="Introduction">Introduction</button><button type="button" class="btn btn-secondary btn-small" data-action="chapter-quick-type" data-kind="Reflection">Reflection</button><button type="button" class="btn btn-secondary btn-small" data-action="chapter-quick-type" data-kind="Conclusion">Conclusion</button></div><div class="inline-actions"><button type="button" class="btn btn-secondary" data-action="chapter-insert" data-position="top" data-source="outline">↑ Insert at top</button><button type="button" class="btn btn-secondary" data-action="chapter-insert" data-position="bottom" data-source="outline">↓ Insert at bottom</button><button type="button" class="btn btn-secondary" data-action="chapter-placement-mode" data-source="outline" '+(p.chapters.length<2?'disabled':'')+'>＋ Choose between sections</button></div></div>';}

function outlineFieldWrap(p,c,key,content){if(!Object.hasOwn(SpindleSections.fields(p),key))return content;if(SpindleSections.hidden(c,key))return '';const label=SpindleSections.fields(p)[key];return '<div class="outline-optional-field"><button type="button" class="outline-field-delete" data-action="outline-field-remove" data-id="'+esc(c.id)+'" data-key="'+esc(key)+'" aria-label="Remove '+esc(label)+' field" title="Remove '+esc(label)+' field">×</button>'+content+'</div>';}
function outlineField(p,c,label,key,value,placeholder='',kind='text',hint=''){return outlineFieldWrap(p,c,key,itemField(label,'chapters',c.id,key,value,placeholder,kind,hint));}
function outlineRestore(p,c){const keys=SpindleSections.removed(c).filter(k=>Object.hasOwn(SpindleSections.fields(p),k));return keys.length?'<details class="outline-restore"><summary>Restore removed fields ('+keys.length+')</summary><div class="inline-actions">'+keys.map(k=>'<button type="button" class="btn btn-secondary btn-small" data-action="outline-field-restore" data-id="'+esc(c.id)+'" data-key="'+esc(k)+'">＋ '+esc(SpindleSections.fields(p)[k])+'</button>').join('')+'</div></details>':'';}
/* Scroll only the workspace; the dock is a separate, non-scrolling grid row. */
function workspaceScroller(){return document.getElementById('workspace-scroll');}
function scrollWorkspaceTop(){const el=workspaceScroller();if(el)el.scrollTo({top:0,behavior:'instant'});}
function scrollWorkspaceBy(delta){const el=workspaceScroller();if(el)el.scrollTop+=delta;}
function rerenderOutlineEntry(id){const old=Array.from(document.querySelectorAll('[data-list="chapters"][data-key="title"]')).find(x=>x.dataset.id===id)?.closest('.item-card');const offset=old?.getBoundingClientRect().top;render();if(offset!==undefined){const current=Array.from(document.querySelectorAll('[data-list="chapters"][data-key="title"]')).find(x=>x.dataset.id===id)?.closest('.item-card');if(current)scrollWorkspaceBy(current.getBoundingClientRect().top-offset);}}

function chapterPage(p){return `<section class="page">${heading('Scene by scene','Chapter outlines','Plan each chapter and connect it to characters, revelations, and story chronology.',guideButton('chapters')+'<button class="btn btn-secondary" data-action="outline-import">Paste full outline</button>')}
 <div class="card"><div class="card-top"><div><h3>Chapters</h3><p>Reorder chapters with the arrows. The linked manuscript follows its chapter.</p></div></div>${chapterAddControls(p)}${chapterPlacementBanner(p)}
 ${p.chapters.length?p.chapters.map((c,i)=>`${chapterGap(p,i)}<div class="item-card">${itemHead(SpindleSections.label(p,c,i),'chapters',c.id,i+1)}
 <div class="stack">
 <div class="field-row">${itemField(SpindleSections.isChapter(c)?'Chapter title':'Section title','chapters',c.id,'title',c.title,'A working title is fine')}${outlineField(p,c,'Location / setting','location',c.location,'Where does it take place?')}</div>
 <div class="field-row">${outlineField(p,c,'Major event','majorEvent',c.majorEvent,'What happens in this chapter?','textarea')}${outlineField(p,c,'Theme / purpose','theme',c.theme,'What is being explored?','textarea')}</div>
 ${outlineField(p,c,'Outcome / change','outcome',c.outcome,'What is different at the end?','textarea')}${outlineField(p,c,'Part / section','part',c.part||'')}${outlineField(p,c,'Outline notes','outlineNotes',c.outlineNotes||'','Paste or expand detailed scene notes','textarea')}
 <div class="field-row">${outlineField(p,c,'Story day (optional)','storyDay',c.storyDay,'1, 2, 3…','number','Use story-relative days, not chapter numbers.')}${outlineFieldWrap(p,c,'isFlashback',`<div class="field"><span>Chronology</span><label class="toggle-row"><input type="checkbox" data-list="chapters" data-id="${c.id}" data-key="isFlashback" ${c.isFlashback?'checked':''}>This is a flashback / intentionally nonlinear scene</label><small>Allows deliberate jumps backward in chapter-order timeline checks.</small></div>`)}</div>
 ${outlineFieldWrap(p,c,'characterIds',`<div class="field"><span>Characters present</span>${characterCheckboxes(p,c)}</div>`)}
 ${outlineFieldWrap(p,c,'knowledgeUses',`<div class="field"><span>Important facts used or referenced</span>${knowledgeCheckboxes(p,c)}</div>`)}
 ${outlineRestore(p,c)}
 <div class="inline-actions"><button class="btn btn-secondary btn-small" data-action="write-chapter" data-id="${c.id}">✎ Open this chapter in Writing</button><span class="muted small">${countWords(c.manuscript)} words drafted</span></div>
 </div></div>`).join(''):emptyState('Your chapter map is empty','Add a chapter to start outlining your book.')}</div></section>`;}
function characterCheckboxes(p,c){const chars=allCharacters(p).filter(x=>x.name.trim());return chars.length?`<div class="check-grid">${chars.map(ch=>`<label class="check-tile"><input type="checkbox" data-action="toggle-ref" data-kind="characterIds" data-chapter="${c.id}" value="${ch.id}" ${c.characterIds?.includes(ch.id)?'checked':''}>${esc(ch.name)}</label>`).join('')}</div>`:`<div class="muted small">Add characters first to connect them with this chapter.</div>`;}
function knowledgeCheckboxes(p,c){return p.revelations.length?`<div class="check-grid">${p.revelations.map(r=>`<label class="check-tile"><input type="checkbox" data-action="toggle-ref" data-kind="knowledgeUses" data-chapter="${c.id}" value="${r.id}" ${c.knowledgeUses?.includes(r.id)?'checked':''}>${esc(r.title||'Untitled revelation')}</label>`).join('')}</div><small class="muted">Mark revelations a character acts on or refers to here. The checker compares them to the established discovery chapter.</small>`:`<div class="muted small">Add knowledge milestones in Continuity checks to track who learns what, and when.</div>`;}
function writingPage(p){
 if(!p.chapters.length)return `<section class="page">${heading('Your manuscript','Writing','Draft each chapter in a simple editor linked directly to its outline.',(p.bookType==='nonfiction'?'':guideButton('writing')))}${emptyState('Make room for the story','Create a chapter outline first, then your writing desk will be ready.')}<div style="margin-top:14px"><button class="btn" data-action="add-and-write">＋ Create first chapter</button></div></section>`;
 let c=p.chapters.find(c=>c.id===selectedChapterId)||p.chapters[0];selectedChapterId=c.id;const index=p.chapters.findIndex(x=>x.id===c.id);
 const pending=pendingPassage?.projectId===p.id&&pendingPassage.chapterId===c.id?SpindlePassages.ensure(p).find(x=>x.id===pendingPassage.passageId):null;
 const placement=pending?'<button id="manual-passage-insert" type="button" class="btn btn-small" data-action="passage-insert-here">Insert passage here</button><button id="manual-passage-cancel" type="button" class="btn btn-secondary btn-small" data-action="passage-cancel">Cancel placement</button>':'';
 return `<section class="page">${heading('Your manuscript','Writing desk','Your words remain yours. Draft by chapter; everything autosaves locally.',(p.bookType==='nonfiction'?'':guideButton('writing'))+'<button type="button" class="btn btn-secondary" data-action="reader-open">Preview book</button>')}
 <div class="word-total">Complete manuscript: <strong id="manuscript-total-words">${p.chapters.reduce((sum,ch)=>sum+countWords(ch.manuscript),0).toLocaleString()}</strong> words <span class="muted small">· Ordered manuscript drafts; titles and outlines excluded</span></div>
 ${SpindleProgress.timerControl(p)}
 <div class="writing-layout"><div class="chapter-index"><h3>CHAPTERS</h3>${p.chapters.map((ch,i)=>`<button class="chapter-choice ${ch.id===c.id?'selected':''}" data-action="select-chapter" data-id="${ch.id}">${esc(SpindleSections.prefix(p,ch,i))}<span data-chapter-word-count="${esc(ch.id)}">${esc(ch.title||'Untitled chapter')} · ${countWords(ch.manuscript)} words</span></button>`).join('')}<button class="btn btn-secondary btn-small" style="margin:9px 5px 3px" data-action="add-and-write">＋ Chapter</button></div>
 <div class="card writer"><div class="eyebrow">${esc(SpindleSections.prefix(p,c,index).toUpperCase())}${SpindleSections.isChapter(c)?' OF '+SpindleSections.count(p):''}</div><input class="writer-title" aria-label="Chapter title" placeholder="Untitled chapter" data-list="chapters" data-id="${c.id}" data-key="title" value="${esc(c.title)}"><div class="divider" style="margin:7px 0"></div><div class="inline-actions" style="margin-bottom:6px"><button class="btn btn-secondary btn-small" data-action="reader-open" data-scope="section">Preview this section</button></div>
 ${pending?'<div class="info" id="manual-passage-info"><strong>Placing: '+esc(pending.title||'Untitled passage')+'</strong><p>Tap or click in the chapter exactly where the passage should go. Then use Insert passage here beneath the formatting controls. Existing text will not be replaced. Choose a blank line if you want a separate scene or paragraph.</p></div>':''}
 ${SpindleLayout.ui(p)}${SpindleRich.editor(c,'chapter',placement)}${SpindleResearch.writer(p,c)}
 <div class="writer-status"><span>Autosaved locally · No AI</span><span id="writer-word-count" class="writer-word-count">Chapter: ${countWords(c.manuscript).toLocaleString()} words · Manuscript: ${p.chapters.reduce((sum,ch)=>sum+countWords(ch.manuscript),0).toLocaleString()} words · ${c.manuscript.length.toLocaleString()} characters</span></div>
 <p class="small muted">For large passages and native footnotes, use Word export. For smaller passages, copy formatted text and choose Keep Source Formatting in Word. Copied notes appear at the end; clipboard image support varies.</p><div class="inline-actions" style="margin-top:12px"><button class="btn btn-small" data-action="rich-word">Export full book to Word</button><button class="btn btn-secondary btn-small" data-action="rich-word-chapter">Export this chapter to Word</button><button class="btn btn-secondary btn-small" data-action="rich-copy" data-scope="selection">Copy formatted selection</button><button class="btn btn-secondary btn-small" data-action="rich-copy" data-scope="chapter">Copy formatted chapter</button><button class="btn btn-secondary btn-small" data-action="rich-print">Print / Save PDF</button><button class="btn btn-secondary btn-small" data-action="nav" data-view="chapters">View chapter outline</button>${p.bookType==='nonfiction'?'<button class="btn btn-secondary btn-small" data-action="nav" data-view="review">Review research</button>':`<button class="btn btn-secondary btn-small" data-action="continuity-for-chapter" data-id="${c.id}">◎ Check continuity</button>`}</div></div></div></section>`;
}
function revelationCard(p,r,i){const characters=allCharacters(p).filter(c=>c.name.trim());return `<div class="item-card">${itemHead(r.title||`Knowledge milestone ${i+1}`,'revelations',r.id,i+1)}<div class="stack">
 ${itemField('Secret / discovery / important fact','revelations',r.id,'title',r.title,'The location of the key, a true identity…')}
 <div class="field-row">${itemSelect('Who learns it?','revelations',r.id,'characterId',[['','Not specified'],...characters.map(c=>[c.id,c.name])],r.characterId)}${itemSelect('Learns it in chapter','revelations',r.id,'learnedChapterId',[['','Not specified'],...p.chapters.map((c,i)=>[c.id,SpindleSections.label(p,c,i)])],r.learnedChapterId)}</div>
 ${itemField('Notes','revelations',r.id,'notes',r.notes,'How is it learned? Who else knows?','textarea')}
 </div></div>`;}
function customRuleCard(r,i){return `<div class="item-card">${itemHead(`Phrase rule ${i+1}`,'customChecks',r.id,i+1)}<div class="stack">
 <div class="field-row">${itemField('Flag this phrase','customChecks',r.id,'phrase',r.phrase,'Old spelling, discarded name…')}${itemField('Preferred wording / note','customChecks',r.id,'replacement',r.replacement,'Use this spelling instead')}</div>
 <label class="toggle-row"><input type="checkbox" data-list="customChecks" data-id="${r.id}" data-key="enabled" ${r.enabled?'checked':''}>Enable this check</label>
 </div></div>`;}
function continuityPage(p){const findings=continuityResults;return `<section class="page">${heading('Consistency, not creativity','Continuity checks','No AI is used. This scanner compares structured facts and explicit phrase rules; it never claims to understand your story.',`<button class="btn" data-action="scan">◎ Scan manuscript</button>`)}
 <div class="info"><strong>What gets checked:</strong> Chapter chronology (with flashback exceptions), characters appearing before their recorded introduction, knowledge milestones used before they are learned, user-defined watched phrases, and simple possible hair/eye description conflicts near character names. Results are suggestions, not verdicts.</div>
 <div class="card" style="margin-top:17px"><div class="card-top"><div><h3>Knowledge milestones</h3><p>Record when specific characters learn important facts. In chapter outlines, mark where those facts are referenced.</p></div>${addButton('revelations','Add milestone')}</div>
 ${p.revelations.length?p.revelations.map((r,i)=>revelationCard(p,r,i)).join(''):emptyState('No revelations tracked','Create a knowledge milestone to help detect premature references.')}</div>
 <div class="card" style="margin-top:17px"><div class="card-top"><div><h3>Phrase watchlist</h3><p>Flag deprecated names, alternate spellings, and any wording you want to catch in your manuscript.</p></div>${addButton('customChecks','Add phrase rule')}</div>
 ${p.customChecks.length?p.customChecks.map((r,i)=>customRuleCard(r,i)).join(''):emptyState('No phrase rules yet','For example, watch for an old city name and show the approved spelling.')}</div>
 <h2 class="section-title" id="scan-results">Scan results</h2>
 ${findings===null?`<div class="empty"><strong>Ready when you are</strong>Run the scanner to review potential continuity issues in the current novel.</div>`:
 findings.length?`<p class="summary-line">Found ${findings.length} potential issue${findings.length!==1?'s':''}. Verify each against your intended story.</p>${findings.map(r=>`<div class="result ${r.level==='info'?'info-result':'warning'}"><div class="result-title">${esc(r.title)} <span class="tag">${r.level==='info'?'Review':'Possible conflict'}</span></div><div class="result-meta">${esc(r.where)}</div><p>${esc(r.details)}</p>${r.chapterId?`<div><button class="btn btn-secondary btn-mini" data-action="write-chapter" data-id="${esc(r.chapterId)}">Open chapter</button></div>`:''}</div>`).join('')}`:
 `<div class="info"><strong>No issues matched the active rules.</strong> This is not a guarantee of consistency. The checker can miss context-dependent contradictions or details that were never entered into your reference fields.</div>`}
 </section>`;}
function settingsPage(p){return `<section class="page">${heading('Ownership & control','Project & backup','Give your book a title, export your writing, or move your work to another browser.')}
 <div class="card stack"><h3>Project details</h3>${field('Book title','title',p.title,'Name your story')}<div class="muted small">Created ${new Date(p.createdAt).toLocaleDateString()} · Last edited ${new Date(p.updatedAt).toLocaleDateString()}</div></div>
 <div class="card stack" style="margin-top:16px"><h3>Backups & transfer</h3><p>Browser storage can be lost if site data is cleared, private browsing closes, or you change devices. Download backups regularly.</p><div class="inline-actions"><button class="btn" data-action="export-project">↧ Export this project (.json)</button><button class="btn btn-secondary" data-action="import-project">↥ Import a project (.json)</button><button class="btn btn-secondary" data-action="export-all">↧ Back up all projects</button></div><div class="divider"></div><h3>Word page templates</h3><p>Download editable title, contents, reference and manuscript pages.</p><button class="btn btn-secondary" data-action="nav" data-view="templates">Open Word templates</button><div class="divider"></div><h3>Manuscript export</h3><p>Export editable Word formatting (recommended for large manuscripts), a print-ready PDF preview, or plain text without changing your project.</p><div><button class="btn" data-action="rich-word">↧ Export manuscript (.docx)</button> <button class="btn btn-secondary" data-action="rich-print">Print / Save PDF</button> <button class="btn btn-secondary" data-action="export-manuscript">↧ Plain text (.txt)</button></div></div>
 ${SpindleUpdates.panel()}
 <div class="card stack" style="margin-top:16px"><h3>Story Spindle design</h3><p>Your custom Story Spindle banner is included in <code>assets/story-spindle-banner.jpg</code>. The writing desk uses coordinated parchment, walnut, bronze, and ink tones throughout.</p><div class="notice">The banner is part of your downloaded site files. It is displayed locally without being uploaded or sent to another service.</div></div>
 <div class="card stack" style="margin-top:16px"><h3>Privacy & AI-free guarantee</h3><p>Runs locally in your browser with plain JavaScript. No generative AI, machine learning, AI APIs, third-party code, account registration, analytics, or server-side manuscript processing. Continuity checks use deterministic code and simple word patterns.</p><h3>Project controls</h3><div class="inline-actions"><button class="btn btn-secondary" data-action="new-project">＋ Start another book</button><button class="btn btn-danger" data-action="delete-project">Delete current project</button></div></div>
 </section>`;}
function render(){const p=project();if(activeView!=='chapters'||chapterPlacementProject!==p.id)chapterPlacementProject=null;SpindleNonfiction.ensure(p);SpindlePassages.ensure(p);if(pendingPassage&&(activeView!=='writing'||pendingPassage.projectId!==p.id||pendingPassage.chapterId!==selectedChapterId))pendingPassage=null;if(!SpindleNonfiction.nav(NAV,p).some(x=>x[0]===activeView))activeView='dashboard';renderNav();renderSwitcher();document.getElementById('save-status').textContent=storageError?'⚠ Storage full':'✓ Saved locally';
 const extras={esc,heading,itemField,itemHead,addButton,emptyState,options,chapterPlacementBanner,chapterGap,chapterAddControls,outlineFieldWrap,outlineRestore};
 const pages={integrations:p=>SpindleResearch.page(p,extras),passages:p=>SpindlePassages.page(p,{...extras,itemSelect,countWords}),templates:p=>SpindlePublishing.ui(p,extras),dashboard,plot:plotPage,main:p=>charactersPage(p,true),world:worldPage,other:p=>charactersPage(p,false),ending:endingPage,themes:themesPage,chapters:chapterPage,writing:writingPage,wordbank:p=>SpindleFeatures.wordBankPage(p,extras),strings:p=>SpindleFeatures.stringsPage(p,extras),goals:p=>SpindleProgress.goalsPage(p,extras),trees:p=>SpindleTrees.render(p,extras),mood:p=>SpindleMood.render(p,extras),maps:p=>SpindleMaps.render(p,extras),continuity:continuityPage,settings:settingsPage};
 const nfViews=['dashboard','brief','chapters','references','research','permissions','matter','review'];document.getElementById('main-content').innerHTML=p.bookType==='nonfiction'&&nfViews.includes(activeView)?SpindleNonfiction.page(p,activeView,{...extras,field,itemSelect,countWords,hero}):(pages[activeView]||dashboard)(p);
 if(activeView==='writing'||activeView==='passages'){SpindleRich.wire();SpindleLayout.apply(p);}SpindleUpdates.refresh();
}
function tokenizeSentences(text){return String(text||'').split(/(?<=[.!?])\s+|\n+/g).filter(Boolean);}
const COLORS=['black','brown','blonde','blond','red','auburn','white','gray','grey','silver','green','blue','hazel','amber','gold','golden','purple','violet','pink','orange'];
function textConflicts(chapter,character){
 const name=(character.name||'').trim();if(!name || !chapter.manuscript)return [];
 const results=[];const fragments=tokenizeSentences(chapter.manuscript);
 for(const fragment of fragments){
  if(!new RegExp(`\\b${escapeRegExp(name)}\\b`,'i').test(fragment))continue;
  for(const [attribute,rawValue,noun] of [['hair',character.hair,'hair'],['eyes',character.eyes,'eyes']]){
   if(!rawValue?.trim())continue;
   const expected=COLORS.filter(col=>new RegExp(`\\b${col}\\b`,'i').test(rawValue.toLowerCase()));
   if(!expected.length)continue;
   const possible=COLORS.filter(col=>new RegExp(`\\b${col}\\s+(?:\\w+\\s+)?${noun}\\b|\\b${noun}\\s+(?:were|was|are|is|looked|appeared|turned|shone|seemed|became)?\\s*${col}\\b`,'i').test(fragment));
   const conflicting=possible.filter(c=>!expected.includes(c) && !(c==='blond' && expected.includes('blonde')) && !(c==='blonde' && expected.includes('blond')) && !(c==='gray' && expected.includes('grey')) && !(c==='grey' && expected.includes('gray')));
   if(conflicting.length){results.push({title:`Possible ${attribute} description mismatch: ${name}`,details:`This sentence mentions ${name} and “${conflicting[0]} ${noun},” but the reference profile says “${rawValue}.” It may describe someone else. Review context. Snippet: ${fragment.trim().slice(0,190)}`,level:'info',where:'',chapterId:chapter.id});}
  }
  if(results.length>=4)break;
 }
 return results;
}
const escapeRegExp = text => String(text).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function scan(p){const results=[];const idx=id=>p.chapters.findIndex(c=>c.id===id);const named=allCharacters(p);
 p.chapters.forEach((c,i)=>{
  const where=SpindleSections.label(p,c,i);
  const prev=p.chapters[i-1];
  if(i>0 && c.storyDay!=='' && c.storyDay!=null && prev?.storyDay!=='' && prev?.storyDay!=null && Number.isFinite(+c.storyDay) && Number.isFinite(+prev.storyDay) && +c.storyDay<+prev.storyDay && !c.isFlashback){
   results.push({title:'Story chronology moves backward',where,chapterId:c.id,details:`${where} takes place on story day ${c.storyDay}, after a chapter set on day ${prev.storyDay}. Mark this chapter as a flashback if intentional.`,level:'warning'});
  }
  for(const characterId of c.characterIds||[]){
   const ch=named.find(x=>x.id===characterId);if(ch?.introChapterId && idx(ch.introChapterId)>=0 && i<idx(ch.introChapterId)){
    results.push({title:`${ch.name||'A character'} appears before their listed introduction`,where,chapterId:c.id,details:`Profile introduction: ${chapterLabel(p,ch.introChapterId)}. This chapter is earlier in the outline.`,level:'warning'});
   }
  }
  for(const knowledgeId of c.knowledgeUses||[]){
   const milestone=p.revelations.find(x=>x.id===knowledgeId);if(!milestone?.learnedChapterId || idx(milestone.learnedChapterId)<0)continue;
   if(i<idx(milestone.learnedChapterId)){
    const character=named.find(x=>x.id===milestone.characterId);
    results.push({title:'Knowledge used before it is learned',where,chapterId:c.id,details:`“${milestone.title||'Unnamed fact'}” is linked to ${character?.name||'a character'}, who does not learn it until ${chapterLabel(p,milestone.learnedChapterId)}. Check whether this use is intentional.`,level:'warning'});
   }
  }
  for(const rule of p.customChecks){
   if(!rule.enabled || !rule.phrase?.trim())continue;
   const phrase=rule.phrase.trim();const re=new RegExp(escapeRegExp(phrase),'ig');
   const matches=[...(c.manuscript||'').matchAll(re)].length;
   if(matches)results.push({title:`Watched phrase: “${phrase}”`,where,chapterId:c.id,details:`Found ${matches} occurrence${matches===1?'':'s'}. ${rule.replacement?`Preferred wording or note: ${rule.replacement}`:'Review whether the phrase is intentional.'}`,level:'info'});
  }
  for(const ch of named){for(const possible of textConflicts(c,ch)){possible.where=where;results.push(possible);}}
 });
 return results;
}
function modalGuide(key){const guide=GUIDES[key];if(!guide)return;const note=project().exerciseNotes[key]||'';
 const layer=document.getElementById('modal-layer');layer.innerHTML=`<div class="modal-layer" role="presentation"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(guide.title)}"><div class="modal-head"><div><div class="eyebrow">SELF-GUIDED CREATIVE EXERCISE</div><h2>${esc(guide.title)}</h2></div><button class="btn btn-ghost btn-icon" data-action="close-guide" aria-label="Close">×</button></div><p>${esc(guide.intro)}</p><ol class="exercise-questions">${guide.questions.map(q=>`<li>${esc(q)}</li>`).join('')}</ol><div class="field"><label>Your working notes (saved to this project)</label><textarea class="control textarea" rows="6" data-exercise="${esc(key)}" placeholder="Explore your ideas here. You can return whenever you like.">${esc(note)}</textarea></div><div class="inline-actions" style="margin-top:17px"><button class="btn" data-action="close-guide">Done for now</button><span class="muted small">No AI. No judgment. Just questions.</span></div></div></div>`;
 layer.querySelector('textarea').focus();
}
let outlineImportProject=null;
function closeModal(){outlineImportProject=null;document.getElementById('modal-layer').innerHTML='';}
function download(name,text,mime='application/json'){const blob=new Blob([text],{type:mime});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const slug = text => String(text||'novel').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,65)||'novel';
function exportProject(){const p=project();download(`${slug(p.title)}-story-spindle-backup.json`,JSON.stringify({format:'story-studio',version:1,exportedAt:new Date().toISOString(),project:p},null,2));toast('Project backup downloaded.');}
function exportAll(){download('story-spindle-all-projects-backup.json',JSON.stringify({format:'story-studio',version:1,exportedAt:new Date().toISOString(),projects:store.projects},null,2));toast('All projects backup downloaded.');}
function exportManuscript(){const p=project();if(p.bookType==='nonfiction'){download(`${slug(p.title)}-manuscript.txt`,p.title+'\n\n'+SpindleNonfiction.manuscript(p),'text/plain;charset=utf-8');toast('Manuscript exported.');return;}const text=`${p.title}\n${'='.repeat(p.title.length)}\n\n` +p.chapters.map((c,i)=>`${SpindleSections.label(p,c,i)}\n\n${c.manuscript||''}`).join('\n\n\n');download(`${slug(p.title)}-manuscript.txt`,text,'text/plain;charset=utf-8');toast('Manuscript exported.');}
function normalizeProject(raw){
 if(!raw || typeof raw!=='object' || Array.isArray(raw) || !('plot' in raw) || !('chapters' in raw))throw new Error('File does not look like a Story Studio project.');
 const p={...defaultProject(),...raw};p.id=makeId();p.title=String(p.title||'Imported novel')+' (imported)';
 const defaults=defaultProject();for(const key of ['mainCharacters','world','supportingCharacters','themes','chapters','revelations','customChecks','wordBank','strings','passages','stringLinks','storyTreeLinks','moodBoards','storyMaps','goals']){if(!Array.isArray(p[key]))p[key]=[];}
 p.plot={...defaults.plot,...p.plot};if(!Array.isArray(p.plot.events))p.plot.events=[];
 p.ending={...defaults.ending,...p.ending};p.exerciseNotes=p.exerciseNotes&&typeof p.exerciseNotes==='object'?p.exerciseNotes:{};
 for(const c of p.chapters){if(!c.id)c.id=makeId();if(!Array.isArray(c.characterIds))c.characterIds=[];if(!Array.isArray(c.knowledgeUses))c.knowledgeUses=[];if(typeof c.manuscript!=='string')c.manuscript='';}
 SpindleFeatures.ensureProject(p);SpindleProgress.ensureProject(p);SpindleTrees.ensure(p);SpindleMood.ensure(p);SpindleMaps.ensure(p);SpindleNonfiction.ensure(p);SpindlePassages.ensure(p);
 return p;
}
async function importFile(file){if(!file)return;try{if(file.size>30*1024*1024)throw new Error('Backup exceeds 30 MB.');const parsed=JSON.parse(await file.text());const raws=parsed.project?[parsed.project]:(Array.isArray(parsed.projects)?parsed.projects:[]);if(!raws.length)throw new Error('No project was found in that file.');const imported=raws.map(normalizeProject);SpindleProgress.pauseForProjectChange(project());SpindleTrees.reset();SpindleMood.reset();SpindleMaps.reset();store.projects.push(...imported);store.activeId=imported[0].id;activeView='dashboard';continuityResults=null;selectedChapterId=null;save();render();toast(imported.length===1?`Imported “${imported[0].title}”.`:`Imported ${imported.length} novels.`);}catch(err){toast('Import failed: '+err.message);}finally{document.getElementById('import-input').value='';}}
function changeProject(id){if(!store.projects.some(p=>p.id===id))return;SpindleProgress.pauseForProjectChange(project());SpindleTrees.reset();SpindleMood.reset();SpindleMaps.reset();store.activeId=id;activeView='dashboard';selectedChapterId=null;continuityResults=null;save();render();scrollWorkspaceTop();}
function runScan(chapterId=null){continuityResults=scan(project());if(chapterId){continuityResults=continuityResults.filter(x=>x.chapterId===chapterId);}activeView='continuity';render();document.getElementById('scan-results')?.scrollIntoView({behavior:'smooth',block:'start'});}
function action(a,elem){const p=project();if(SpindleResearch.action(a,elem,p,{save,render,toast,makeId,download,current:project}))return;if(a==='rich-tab'){SpindleRich.selectTab(elem.dataset.tab);return;}if(SpindleDocument.action(a,elem,p,{save,render,toast,current:project}))return;if(SpindleLayout.action(a,elem,p,{save,render,toast,current:project}))return;if(SpindleRich.readerAction(a,elem))return;if(SpindleHelp.onAction(a,elem))return;if(SpindleMood.onAction(a,elem,p))return;if(SpindleMaps.onAction(a,elem,p))return;if(SpindleTrees.onAction(a,elem,p))return;if(SpindleProgress.handleAction(a,elem,p))return;if(SpindleFeatures.handleAction(a,elem,p,{save,render,toast,makeId}))return;switch(a){
 case 'passage-add':{const s=SpindlePassages.blank(makeId());SpindlePassages.ensure(p).push(s);SpindlePassages.choose(p,s.id);activeView='passages';save();render();break;}
 case 'passage-select':SpindlePassages.choose(p,elem.dataset.id);render();break;
 case 'passage-from-string':{const s=p.strings.find(x=>x.id===elem.dataset.id);if(!s)break;SpindlePassages.fromString(p,s,makeId());activeView='passages';save();render();toast('String copied into a new draft.');break;}
 case 'passage-insert':{const s=SpindlePassages.ensure(p).find(x=>x.id===elem.dataset.id);const c=p.chapters.find(x=>x.id===s?.targetChapterId);if(!s||!c){toast('Choose an existing destination chapter.');break;}const pos=elem.dataset.position==='start'?'start':'end';if(!confirm('Copy this draft to the '+pos+' of '+(c.title||'the selected chapter')+'? The original will remain in the bank.'+(s.insertions.some(x=>x.chapterId===c.id)?' It has already been copied to this chapter.':'') ))break;const before=c.manuscript||'';if(!SpindlePassages.incorporate(p,s,c,pos)){toast('Write a draft before incorporating it.');break;}SpindleProgress.logManuscriptEdit(p,before,c.manuscript);continuityResults=null;save();render();toast('Draft copied into chapter.');break;}
 case 'passage-manual':{const s=SpindlePassages.ensure(p).find(x=>x.id===elem.dataset.id),c=p.chapters.find(x=>x.id===s?.targetChapterId);if(!s||!c){toast('Choose an existing destination chapter.');break;}if(!SpindlePassages.draftHtml(s)){toast('Write a draft before incorporating it.');break;}if(s.insertions.some(x=>x.chapterId===c.id)&&!confirm('This passage has already been copied to this chapter. Place another copy?'))break;pendingPassage={projectId:p.id,chapterId:c.id,passageId:s.id};selectedChapterId=c.id;activeView='writing';render();document.getElementById('manual-passage-info')?.scrollIntoView({block:'start'});break;}
 case 'passage-insert-here':{const state=pendingPassage,s=SpindlePassages.ensure(p).find(x=>x.id===state?.passageId),c=p.chapters.find(x=>x.id===state?.chapterId);if(!state||state.projectId!==p.id||selectedChapterId!==state.chapterId||!s||!c){toast('No passage is waiting to be inserted here.');break;}const draft=SpindlePassages.draftHtml(s);if(!draft){toast('The passage is empty.');break;}const result=SpindleRich.insertAtCursor(draft,c.id);if(!result.ok){toast(result.reason);break;}SpindlePassages.recordInsertion(s,c,'manual location');pendingPassage=null;document.getElementById('manual-passage-info')?.remove();document.getElementById('manual-passage-insert')?.remove();document.getElementById('manual-passage-cancel')?.remove();const saved=save();if(saved)toast('Passage inserted at your chosen location. Original draft retained.');break;}
 case 'passage-cancel':{const s=pendingPassage?.passageId;pendingPassage=null;if(s)SpindlePassages.choose(p,s);activeView='passages';render();break;}
 case 'passage-word':{const s=SpindlePassages.ensure(p).find(x=>x.id===elem.dataset.id);if(!s)break;try{download(slug(s.title||'draft')+'.docx',SpindlePublishing.build({...p,chapters:[s]},{style:'book',page:'chapter-draft',chapterId:s.id}),'application/vnd.openxmlformats-officedocument.wordprocessingml.document');toast('Word draft downloaded.');}catch(e){toast('Word export failed: '+e.message);}break;}
 case 'rich-toolbar-toggle':SpindleRich.toolbarToggle();break;
 case 'rich-command':SpindleRich.command(elem.dataset.cmd,p,toast);break;
 case 'rich-copy':SpindleRich.copyFormatted(elem.dataset.scope,toast);break;
 case 'rich-select-preview':SpindleRich.selectPreview();break;
 case 'rich-word-chapter':{const c=p.chapters.find(x=>x.id===selectedChapterId);if(!c)break;try{download(slug(p.title)+'-'+slug(c.title||'chapter')+'.docx',SpindlePublishing.build(p,{...SpindleLayout.exportConfig(p),page:'chapter-draft',chapterId:c.id}),'application/vnd.openxmlformats-officedocument.wordprocessingml.document');toast('Word chapter downloaded.');}catch(e){toast('Word export failed: '+e.message);}break;}
 case 'rich-word':{try{download(slug(p.title)+'-manuscript.docx',SpindlePublishing.build(p,{...SpindleLayout.exportConfig(p),page:'complete',refs:'exact'}),'application/vnd.openxmlformats-officedocument.wordprocessingml.document');toast('Word manuscript downloaded.');}catch(e){toast('Word export failed: '+e.message);}break;}
 case 'reader-open':SpindleRich.openReader(p,elem.dataset.scope==='section'?selectedChapterId:null);break;
 case 'rich-print':SpindleRich.printPreview(p);break;
 case 'rich-print-now':window.print();break;
 case 'rich-print-close':SpindleRich.closePrint();break;
 case 'outline-import':{outlineImportProject=p.id;const origin=elem.dataset.origin==='plan'?'plan':'chapters';document.getElementById('modal-layer').innerHTML='<div class="modal-layer"><div class="modal" role="dialog" aria-modal="true" aria-label="Paste full outline"><div class="modal-head"><h2>Paste full book or chapter outline</h2><button class="btn btn-ghost" data-action="close-guide" aria-label="Close">×</button></div><p>Paste the entire outline, including book-level headings such as About the Book, Purpose, Audience or Approach, and chapters such as Chapter 1: Title. Recognized sections can populate both areas. Existing fields and manuscripts are protected.</p><div class="field"><label for="outline-mode">Chapter heading format</label><select id="outline-mode" class="control"><option value="auto">Auto-detect</option><option value="numbered">Numbered headings</option><option value="chapter">Chapter labels</option><option value="markdown">Markdown headings (# / ##)</option></select></div><div class="field"><label for="outline-text">Your full outline</label><textarea id="outline-text" data-origin="'+origin+'" class="control textarea" rows="10" placeholder="Book plan&#10;Subject: Your subject&#10;Audience: Intended readers&#10;Part I: First part&#10;Chapter 1: First chapter&#10;- First idea&#10;Chapter 2: Next chapter"></textarea></div><label class="toggle-row"><input type="checkbox" id="outline-plan" checked> Fill empty '+(p.bookType==='nonfiction'?'book plan / front matter':'plot summary')+' fields</label><label class="toggle-row"><input type="checkbox" id="outline-chapters" checked> Add missing chapters and fill empty outline fields in matching chapters</label><button class="btn btn-secondary" data-action="outline-preview">Preview import</button><div id="outline-result" aria-live="polite"></div><button class="btn" data-action="outline-confirm" id="outline-confirm" disabled>Import outline</button><small>The complete source is saved in '+(p.bookType==='nonfiction'?'Book plan':'Plot')+'. Existing text is never replaced; existing chapters are not reordered.</small></div></div>';break;}
 case 'outline-preview':{const t=document.getElementById('outline-text'),m=document.getElementById('outline-mode');if(!t||!m)break;const plan=document.getElementById('outline-plan').checked,chapters=document.getElementById('outline-chapters').checked;const result=SpindleOutline.parse(t.value,m.value,t.dataset.origin,p.bookType==='nonfiction'),ops=SpindleOutline.plan(p,result,plan,chapters);const labels=SpindleOutline.labels;document.getElementById('outline-result').innerHTML='<h3>Book-level fields</h3>'+(ops.fieldOps.length?ops.fieldOps.map(o=>'<details><summary>'+esc(labels[o.key]||o.key)+' — '+(o.status==='fill'?'Fill empty field':o.status==='same'?'Already present':'Keep existing value')+'</summary><pre style="white-space:pre-wrap">'+esc(o.value)+'</pre></details>').join(''):'<p>No selected book-level fields detected.</p>')+'<h3>'+ops.chapterOps.length+' chapter entries</h3>'+ops.chapterOps.map(o=>'<details><summary>'+esc(o.row.title)+(o.row.part?' · '+esc(o.row.part):'')+' — '+({add:'New chapter',fill:'Fill empty fields',keep:'Keep existing chapter',ambiguous:'Skipped: ambiguous match',duplicate:'Skipped: repeated heading'}[o.status])+'</summary><pre style="white-space:pre-wrap">'+esc(o.row.rawOutline)+'</pre>'+(o.conflicts?.length?'<p>Existing nonempty fields retained: '+esc(o.conflicts.join(', '))+'</p>':'')+'</details>').join('')+(result.unassigned?'<p>Unclassified text (retained in full source, not assigned to fields):</p><pre style="white-space:pre-wrap">'+esc(result.unassigned)+'</pre>':'')+'<p class="small muted">The complete source is retained even if nothing is classified.</p>';const btn=document.getElementById('outline-confirm');btn.disabled=!t.value.trim();btn.dataset.snapshot=JSON.stringify([t.value,m.value,plan,chapters,ops]);break;}
 case 'outline-confirm':{const t=document.getElementById('outline-text'),m=document.getElementById('outline-mode');if(!t||!m||outlineImportProject!==p.id)break;const plan=document.getElementById('outline-plan').checked,chapters=document.getElementById('outline-chapters').checked;const result=SpindleOutline.parse(t.value,m.value,t.dataset.origin,p.bookType==='nonfiction'),ops=SpindleOutline.plan(p,result,plan,chapters);if(JSON.stringify([t.value,m.value,plan,chapters,ops])!==elem.dataset.snapshot){toast('Outline or destinations changed. Preview again first.');break;}if(!t.value.trim())break;const stats=SpindleOutline.apply(p,result,ops,()=>newItem('chapters'));if(stats.firstId)selectedChapterId=stats.firstId;continuityResults=null;closeModal();save();render();toast('Imported: '+stats.filled+' book fields, '+stats.added+' new chapters, '+stats.updated+' updated chapter outlines. Source saved.');break;}
 case 'pub-download':{const val=id=>document.getElementById(id)?.value||'';const cfg={style:val('pub-style'),page:val('pub-page'),author:val('pub-author'),subtitle:val('pub-subtitle'),refs:val('pub-refs'),toc:val('pub-toc')};try{const bytes=SpindlePublishing.build(p,cfg);download(slug(p.title)+'-'+cfg.style+'-'+cfg.page+'.docx',bytes,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');toast('Word document downloaded.');}catch(e){toast('Template generation failed: '+e.message);}break;}
 case 'dock-toggle':toggleDock();break;
 case 'dock-scroll':scrollDock(Number(elem.dataset.dir)<0?-1:1);break;
 case 'nav':activeView=elem.dataset.view;continuityResults=null;render();scrollWorkspaceTop();break;
 case 'outline-field-remove':{if(activeView!=='chapters')break;const c=p.chapters.find(x=>x.id===elem.dataset.id),key=elem.dataset.key;if(!c||!Object.hasOwn(SpindleSections.fields(p),key))break;const label=SpindleSections.fields(p)[key];if(SpindleSections.hasValue(c,key)&&!confirm('Remove the '+label+' field and delete its contents from this section? You can restore the empty field later. Your manuscript will not be changed.'))break;if(SpindleSections.removeField(p,c,key)){continuityResults=null;save();rerenderOutlineEntry(c.id);}break;}
 case 'outline-field-restore':{if(activeView!=='chapters')break;const c=p.chapters.find(x=>x.id===elem.dataset.id);if(c&&SpindleSections.restoreField(p,c,elem.dataset.key)){save();rerenderOutlineEntry(c.id);}break;}
 case 'chapter-quick-type':{const select=document.getElementById('outline-section-type');if(select&&SpindleSections.types.includes(elem.dataset.kind)){select.value=elem.dataset.kind;select.focus();}break;}
 case 'chapter-placement-mode':{if(activeView!=='chapters'||p.chapters.length<2)break;chapterPlacementType=document.getElementById(elem.dataset.source==='outline'?'outline-section-type':'chapter-insert-type')?.value||'Chapter';closeModal();chapterPlacementProject=p.id;render();toast('Scroll and tap + at the desired gap.');break;}
 case 'chapter-placement-cancel':chapterPlacementProject=null;render();break;
 case 'chapter-insert':{if(activeView!=='chapters')break;const pos=elem.dataset.position;if(pos==='before'&&!chapterPlacementActive(p))break;const kind=pos==='before'?chapterPlacementType:document.getElementById(elem.dataset.source==='outline'?'outline-section-type':'chapter-insert-type')?.value||'Chapter';const entry=SpindleSections.create(newItem('chapters'),kind);const key=SpindleSections.matterKey(entry),old=key&&p.nonfiction?.matter?.[key];if(old&&!SpindleSections.existingMatter(p,key)){if(!confirm('Move the existing '+kind+' text from Front & back matter into this new section? It will remain part of the manuscript in the new location.'))break;entry.manuscript=old;}const at=insertChapterAt(p,entry,pos,elem.dataset.before);if(at<0){toast('That insertion point no longer exists.');break;}if(key&&old&&entry.manuscript===old)p.nonfiction.matter[key]='';chapterPlacementProject=null;chapterPlacementType='Chapter';selectedChapterId=entry.id;continuityResults=null;closeModal();const saved=save();render();const field=Array.from(document.querySelectorAll('[data-list="chapters"][data-key="title"]')).find(el=>el.dataset.id===entry.id);field?.closest('.item-card')?.scrollIntoView({block:'start'});if(saved)toast('Added '+SpindleSections.label(p,entry,at)+'.');break;}
 case 'add':{const path=elem.dataset.path;if(path==='chapters'&&activeView==='chapters'){showChapterPlacement(p);break;}const entry=newItem(path);list(p,path).push(entry);if(path==='chapters')selectedChapterId=entry.id;continuityResults=null;save();render();break;}
 case 'remove':{const path=elem.dataset.path,id=elem.dataset.id;const items=list(p,path);const x=items.findIndex(it=>it.id===id);if(x===-1)return;if(!confirm('Remove this entry? This cannot be undone unless you have a backup.'))return;items.splice(x,1);if(path==='strings')p.stringLinks=p.stringLinks.filter(link=>link.a!==id && link.b!==id);if(path==='chapters' && selectedChapterId===id)selectedChapterId=null;continuityResults=null;save();render();break;}
 case 'move':{const items=list(p,elem.dataset.path),i=items.findIndex(it=>it.id===elem.dataset.id),next=i+Number(elem.dataset.offset);if(i<0||next<0||next>=items.length)return;[items[i],items[next]]=[items[next],items[i]];continuityResults=null;save();render();break;}
 case 'guide':modalGuide(elem.dataset.guide);break;
 case 'close-guide':closeModal();break;
 case 'select-chapter':selectedChapterId=elem.dataset.id;render();break;
 case 'write-chapter':selectedChapterId=elem.dataset.id;activeView='writing';render();scrollWorkspaceTop();break;
 case 'add-and-write':{const c=newItem('chapters');p.chapters.push(c);selectedChapterId=c.id;activeView='writing';save();render();document.getElementById('manuscript-editor')?.focus();break;}
 case 'scan':runScan();break;
 case 'continuity-for-chapter':runScan(elem.dataset.id);break;
 case 'new-project':{document.getElementById('modal-layer').innerHTML='<div class="modal-layer"><div class="modal" role="dialog" aria-modal="true" aria-label="New book"><div class="modal-head"><h2>What kind of book are you writing?</h2><button class="btn btn-ghost" data-action="close-guide" aria-label="Close">×</button></div><p>Choose a workspace to match your book.</p><div class="inline-actions"><button class="btn" data-action="create-book" data-type="fiction">Fiction</button><button class="btn" data-action="create-book" data-type="nonfiction">Nonfiction</button></div></div></div>';break;}
 case 'create-book':{const type=elem.dataset.type==='nonfiction'?'nonfiction':'fiction';const title=prompt('What is your new book called?','Untitled book');if(title===null)return;closeModal();const np=defaultProject(title.trim()||'Untitled book');np.bookType=type;SpindleNonfiction.ensure(np);SpindleProgress.pauseForProjectChange(project());SpindleTrees.reset();SpindleMood.reset();SpindleMaps.reset();store.projects.push(np);store.activeId=np.id;activeView='dashboard';selectedChapterId=null;continuityResults=null;save();render();toast('New book created.');break;}
 case 'delete-project':{if(store.projects.length===1){toast('Create another project first, or export a backup before clearing data.');return;}if(!confirm(`Permanently delete “${p.title}” from this browser? Export a backup first if you want to preserve it.`))return;SpindleProgress.pauseForProjectChange(p);SpindleTrees.reset();SpindleMood.reset();SpindleMaps.reset();store.projects=store.projects.filter(x=>x.id!==p.id);store.activeId=store.projects[0].id;activeView='dashboard';selectedChapterId=null;continuityResults=null;save();render();break;}
 case 'nf-import':document.getElementById('nf-file')?.click();break;
 case 'nf-export':download(slug(p.title)+'-references.csl.json',JSON.stringify(p.nonfiction.references.map(SpindleNonfiction.toCsl),null,2));break;
 case 'nf-bib':download(slug(p.title)+'-working-references.txt',SpindleNonfiction.bibliography(p),'text/plain;charset=utf-8');break;
 case 'nf-zotero':{const id=prompt('Zotero numeric user ID (from zotero.org/settings/keys):');if(!id||!/^\d+$/.test(id.trim())){if(id)toast('Use a numeric Zotero user ID.');break;}const collection=prompt('Optional Zotero collection key (leave blank for all top-level items):','');if(collection===null)break;if(collection&&!/^[A-Za-z0-9]+$/.test(collection)){toast('Invalid collection key.');break;}const key=prompt('Optional read-only Zotero API key for private libraries (not saved; leave blank for public libraries):','');if(key===null)break;const target=p;const root='https://api.zotero.org/users/'+id.trim()+(collection?'/collections/'+collection:'')+'/items/top';(async()=>{try{const rows=[];for(let start=0;;start+=100){const response=await fetch(root+'?format=csljson&limit=100&start='+start,{headers:{'Zotero-API-Version':'3',...(key?{'Zotero-API-Key':key.trim()}: {})}});if(!response.ok)throw Error('Zotero returned '+response.status);const data=await response.json();const batch=Array.isArray(data)?data:data.items;if(!Array.isArray(batch))throw Error('Unexpected Zotero response');rows.push(...batch);if(batch.length<100)break;if(start>=9900)throw Error('Use a smaller collection (maximum 10,000 sources per import).');}if(project().id!==target.id){toast('Project changed; import cancelled.');return;}const count=SpindleNonfiction.importItems(target,rows,makeId);save();render();toast('Imported '+count+' sources.');}catch(e){toast('Zotero import failed: '+e.message+'; try CSL JSON import.');}})();break;}
 case 'update-check':SpindleUpdates.check(true);break;
 case 'update-reload':SpindleUpdates.reload();break;
 case 'export-project':exportProject();break;
 case 'export-all':exportAll();break;
 case 'export-manuscript':exportManuscript();break;
 case 'import-project':document.getElementById('import-input').click();break;
 }}
document.addEventListener('click',e=>{const target=e.target.closest('[data-action]');if(target && target.tagName!=='INPUT'){e.preventDefault();action(target.dataset.action,target);}if(e.target.classList.contains('help-layer'))SpindleHelp.close();else if(e.target.classList.contains('modal-layer'))closeModal();});
document.addEventListener('mousedown',e=>{if(e.target.closest?.('[data-action="rich-command"],[data-action="rich-tab"],[data-action="rich-copy"],[data-action="research-insert-caption"],[data-action="research-insert-image"],[data-action="passage-insert-here"],[data-action="rich-toolbar-toggle"]')){SpindleRich.capture();e.preventDefault();}});
 document.addEventListener('selectionchange',()=>{if(activeView==='writing'||activeView==='passages')SpindleRich.capture();});
 document.addEventListener('pointerdown',e=>{if(e.target.closest?.('.rich-format-field'))SpindleRich.capture();if(e.target.closest?.('[data-action="passage-insert-here"],[data-action="research-insert-caption"],[data-action="research-insert-image"],[data-action="rich-toolbar-toggle"],[data-action="rich-tab"],[data-action="rich-command"]'))SpindleRich.capture();});
 document.addEventListener('input',e=>{const target=e.target;if(target.id==='manuscript-editor'&&target.classList.contains('rich-manuscript')){const p=project(),isPassage=target.dataset.editorKind==='passage',c=(isPassage?SpindlePassages.ensure(p):p.chapters).find(x=>x.id===target.dataset.chapter);if(!c)return;SpindleRich.renumber(target);const rich=SpindleRich.clean(target.innerHTML),plain=SpindleRich.text(rich);if(!isPassage)SpindleProgress.logManuscriptEdit(p,c.manuscript||'',plain);c.richHtml=rich;c.manuscript=plain;if(isPassage){const el=document.getElementById('passage-word-count');if(el)el.textContent=countWords(plain)+' words';save();return;}const wc=document.getElementById('writer-word-count');if(wc)wc.textContent=`Chapter: ${countWords(plain).toLocaleString()} words · Manuscript: ${p.chapters.reduce((sum,ch)=>sum+countWords(ch.manuscript),0).toLocaleString()} words · ${plain.length.toLocaleString()} characters`;SpindleFeatures.updateWritingCount(p,c.id,countWords);continuityResults=null;save();return;}if(SpindleHelp.onInput(target))return;if(SpindleMood.onInput(target,project()))return;if(SpindleMaps.onInput(target,project()))return;if(target.dataset.exercise){project().exerciseNotes[target.dataset.exercise]=target.value;save();return;}if(!target.matches('[data-bind],[data-list]'))return;if(target.dataset.list){const obj=list(project(),target.dataset.list).find(x=>x.id===target.dataset.id);if(!obj)return;if(target.dataset.key==='manuscript')SpindleProgress.logManuscriptEdit(project(),obj.manuscript||'',target.value);
  obj[target.dataset.key]=target.type==='checkbox'?target.checked:target.value;
  if(target.dataset.key==='manuscript'){const wc=document.getElementById('writer-word-count');if(wc)wc.textContent=`Chapter: ${countWords(target.value).toLocaleString()} words · Manuscript: ${project().chapters.reduce((sum,ch)=>sum+countWords(ch.manuscript),0).toLocaleString()} words · ${target.value.length.toLocaleString()} characters`;SpindleFeatures.updateWritingCount(project(),target.dataset.id,countWords);}
 }else{setPath(project(),target.dataset.bind,target.value);if(target.dataset.bind==='title'){document.querySelector('.story-ribbon h1')?.replaceChildren(document.createTextNode(target.value));}}
 continuityResults=null;save();});
document.addEventListener('change',e=>{const target=e.target;if(['research-file','research-exchange-file'].includes(target.id)){SpindleResearch.fileChange(target,project(),{save,render,toast,makeId,download,current:project});return;}if(SpindleResearch.change(target,project(),{save,render,toast}))return;if(target.id==='source-format-file'){SpindleDocument.fileChange(target,project(),{save,render,toast,current:project});return;}if(SpindleDocument.change(target,project(),{save,render,toast,current:project}))return;if(SpindleRich.formatChange(target,toast))return;if(SpindleLayout.change(target,project(),{save,render,toast}))return;if(SpindleMood.onChange(target,project()))return;if(SpindleMaps.onChange(target,project()))return;if(SpindleTrees.onChange(target))return;SpindleProgress.handleChange(target);
 if(target.id==='project-select'){changeProject(target.value);return;}
 if(target.id==='rich-image-file'){SpindleRich.imageFile(target.files[0],toast);target.value='';return;}
 if(target.id==='import-input'){importFile(target.files[0]);return;}
 if(target.id==='nf-file'){const file=target.files[0],p=project();if(!file)return;(async()=>{try{if(file.size>20*1024*1024)throw Error('File exceeds 20 MB.');const raw=JSON.parse(await file.text());if(project().id!==p.id)throw Error('Project changed; import cancelled.');const count=SpindleNonfiction.importItems(p,Array.isArray(raw)?raw:raw.items,makeId);save();render();toast('Imported '+count+' sources.');}catch(e){toast('Import failed: '+e.message);}finally{target.value='';}})();return;}
 if(target.dataset.action==='toggle-ref'){const c=project().chapters.find(c=>c.id===target.dataset.chapter);if(!c)return;const collection=c[target.dataset.kind]||[];if(target.checked && !collection.includes(target.value)){collection.push(target.value);c[target.dataset.kind]=collection;}else if(!target.checked)c[target.dataset.kind]=collection.filter(x=>x!==target.value);save();return;}
 if(target.dataset.list && target.type==='checkbox'){const obj=list(project(),target.dataset.list).find(x=>x.id===target.dataset.id);if(!obj)return;obj[target.dataset.key]=target.checked;continuityResults=null;save();return;}
 if(target.dataset.list){const obj=list(project(),target.dataset.list).find(x=>x.id===target.dataset.id);if(obj)obj[target.dataset.key]=target.value;save();return;}
 if(target.dataset.bind){setPath(project(),target.dataset.bind,target.value);continuityResults=null;save();if(target.dataset.bind==='plot.status')render();}
 });
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SpindleRich.closeReader()){e.preventDefault();return;}if(SpindleHelp.onKeydown(e))return;if(SpindleMood.onKeydown(e))return;if(SpindleMaps.onKeydown(e))return;if(SpindleTrees.onKeydown(e))return;if(e.key==='Escape')closeModal();});
SpindleProgress.configure({project,projects:()=>store.projects,save,render,toast,makeId,countWords});
SpindleTrees.configure({save,render,toast,makeId,navigate:(view)=>{activeView=view;render();scrollWorkspaceTop();}});
SpindleMood.configure({project,save,render,toast,makeId,esc});
SpindleMaps.configure({project,save,render,toast,makeId,esc});
SpindleHelp.configure({currentView:()=>activeView,esc,navigate:view=>{if(!SpindleNonfiction.nav(NAV,project()).some(([id])=>id===view))return;activeView=view;render();scrollWorkspaceTop();}});
document.addEventListener('pointerdown',e=>{if(SpindleMood.onPointerDown(e))return;SpindleMaps.onPointerDown(e);});
document.addEventListener('pointermove',e=>{if(SpindleMood.onPointerMove(e))return;SpindleMaps.onPointerMove(e);});
document.addEventListener('pointerup',e=>{if(SpindleMood.onPointerUp(e))return;SpindleMaps.onPointerUp(e);});
document.addEventListener('pointercancel',e=>{SpindleMood.onPointerUp(e);SpindleMaps.onPointerUp(e);});
render();
initDock();
SpindleUpdates.init({save,toast});
})();
