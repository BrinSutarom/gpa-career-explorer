import {bindComparison} from './on-screen.mjs';
import {walkLibrary,walks} from './walks.mjs';
import {startWalk} from './guide.mjs';
import {mountMap} from './map.mjs';
import {loadCatalog,showJobPortal} from './job-portal.mjs';
import {families,vocabulary} from './pathways.mjs';
import {fitCareerSearch,courses,buildMarket,parents,children,coverage,recommend,parseCourses} from './intelligence.mjs';
import {simulation} from './simulation.mjs';

const view=document.querySelector('#view');
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const unique=values=>[...new Set(values)];
const link=(path,text)=>`<a href="#${escape(path)}">${escape(text)}</a>`;
const skillLink=name=>link('map/'+encodeURIComponent(name),name);
const careerLink=role=>link('role/'+role.id,role.name);
const courseLink=course=>link('course/'+encodeURIComponent(course.id),course.name);
const jobLink=(filter,text)=>link('jobs?'+new URLSearchParams(filter),text);
const list=items=>items.length?items.join(' · '):'None in this sample';
const actions=role=>`<div class="tools"><a class="cta" href="#whatif/${role.id}">Explore what-if</a><a class="secondary" href="#sim/${role.id}">Start simulation</a>${jobLink({career:role.name},role.jobs.length+' openings')}</div>`;
const old=JSON.parse(localStorage.getItem('gpa-v2')||'{}');
const priorNames=indices=>indices.map(i=>topics[i]?.[0]).filter(Boolean);
const profile=JSON.parse(localStorage.getItem('gpa-workspace')||'null') || {
  completed:[], plan:{}, practice:[], target:12,
  known:priorNames(Object.keys(old.record||{}).filter(key=>old.record[key]==='เรียนแล้ว')),
  savedTopics:priorNames(old.plan||[])
};
profile.savedJobs ??= [];
profile.quizzes ??= {};
const save=()=>localStorage.setItem('gpa-workspace',JSON.stringify(profile));
const findCourse=id=>courses.find(c=>c.id===id);
const courseSkills=ids=>ids.flatMap(id=>findCourse(id)?.skills||[]);
const current=()=>new Set([...profile.known,...courseSkills(profile.completed)]);
const options=(items,selected)=>items.map(([value,label])=>`<option value="${escape(value)}" ${value===selected?'selected':''}>${escape(label)}</option>`).join('');
let market, careerSearch;
let routeNumber=0;
const menu={explore:'Career Explorer',jobs:'Job Portal',map:'Knowledge Map',whatif:'What-if',sim:'Career Simulator',plan:'Career Planner',import:'My Profile',practice:'Assessments & coaching'};
const selectRole=(role,page)=>`<label class="target">Target career <select id="target">${options(market.map(r=>[r.id,r.name]),role.id)}</select></label>`;
function bindTarget(page){
  view.querySelector('#target').onchange=e=>location.hash=page+'/'+e.target.value;
}
function courseRows(items) {
  return items.map(c=>`<div class="pair"><div>${courseLink(c)}<div class="meta">${c.id} · ${c.skills.join(', ')}</div></div>
    ${profile.completed.includes(c.id)?'<small>Completed</small>':`<button data-plan="${c.id}">${profile.plan[c.id]?'Remove from plan':'Add to plan'}</button>`}</div>`).join('');
}
function explore(query) {
  const params=new URLSearchParams(query);
  view.innerHTML=`<h1>Career Explorer</h1><p>Explore ${market.length} careers across five fields using 1,500 synthetic job postings.</p>
    <div class="tools"><input type="search" aria-label="Search careers" placeholder="Search careers, skills or responsibilities" value="${escape(params.get('q')||'')}">
    <select aria-label="Career family">${options([['','All career families'],...families.map(f=>[f,f])],params.get('family'))}</select></div>
    <div id="careers"></div>`;
  const search=view.querySelector('input'), family=view.querySelector('select');
  function update(){
    const term=search.value.trim().toLowerCase();
    const hits=market.filter(r=>(!family.value||families[r.family]===family.value)&&[r.name,r.task,r.check,...r.weights.map(([name])=>name)].join(' ').toLowerCase().includes(term));
    history.replaceState(null,'','#explore?'+new URLSearchParams({q:search.value,family:family.value}));
    view.querySelector('#careers').innerHTML=`<h2>${hits.length} careers</h2>`+hits.sort((a,b)=>Number(b.id===profile.target)-Number(a.id===profile.target)).map(role=>`
      <article class="career-row"><div><h3>${careerLink(role)}</h3><small>${families[role.family]}</small>
      <p>${role.task} and ${role.check}.</p>${list(role.skills.slice(0,4).map(skillLink))}</div>
      ${jobLink({career:role.name},role.jobs.length+' jobs')}</article>`).join('');
  }
  search.oninput=family.onchange=update;
  update();
}
function rolePage(role) {
  const walk=walks.find(w=>w.role.id===role.id);
  const known=current();
  const related=market.filter(r=>r.id!==role.id&&r.skills.some(name=>role.skills.includes(name)));
  view.innerHTML=`${link('explore','All careers')} / ${families[role.family]}<h1>${role.name}</h1>
    <p>${role.task} and ${role.check}.</p>${actions(role)}
    ${walk?'<button id="role-walk">Guided walk · '+walk.title+' →</button>':''}
    <h2>Skills in job descriptions</h2><p>Share of ${role.jobs.length} synthetic postings mentioning each skill · 24 Dec 2026</p>
    <div class="paper">${role.weights.map(([name,n])=>`<div class="metric">${skillLink(name)}<progress max="${role.jobs.length}" value="${n}"></progress>
    ${jobLink({career:role.name,skill:name},n+' jobs')}<small>${known.has(name)?'Studied':'Explore'}</small></div>`).join('')}</div>
    <h2>Suggested courses</h2>${courseRows(recommend(role,known).slice(0,4).map(item=>item.course))||'Your profile covers the mapped topics.'}
    <h2>Related careers</h2>${list(related.slice(0,6).map(careerLink))}
    <h2>Sample openings</h2>${role.jobs.slice(0,4).map(j=>`<p>${link('opening/'+j.id+'?'+new URLSearchParams({career:role.name}),j.raw.title)} · ${escape(j.raw.employerName)}</p>`).join('')}`;
  if(walk)view.querySelector('#role-walk').onclick=()=>startWalk(walk);
}
let releaseMap;
function mapPage(name){
  const associated=market.filter(r=>r.weights.some(([skill])=>name===skill));
  const linked=courses.filter(course=>course.skills.includes(name));
  view.innerHTML=`<div class="atlas"></div>
    <div class="map-details">
    <h2>Where ${escape(name)} appears</h2>
    ${jobLink({skill:name},associated.reduce((n,r)=>n+r.jobs.filter(j=>j.values.skill.includes(name)).length,0)+' matching jobs')}
    <div class="tools">${list(associated.map(careerLink))}</div>
    <h2>Courses and practice</h2>${courseRows(linked)||'No course currently mapped.'}
    ${associated.length?actions(associated.find(r=>r.id===profile.target)||associated[0]):link('whatif','Explore what-if')}</div>`;
  releaseMap=mountMap(view.querySelector('.atlas'),name,escape);
}
function coursePage(course) {
  const relevant=market.filter(role=>role.weights.some(([name])=>course.skills.includes(name)));
  view.innerHTML=`${link('map','Knowledge Map')} / ${course.id}<h1>${course.name}</h1>
    <p>Sample course · ${course.id}</p><div class="tools">${link('map/'+encodeURIComponent(course.skills[0]),'Explore on Knowledge Map')}</div>${courseRows([course])}<h2>Topics covered</h2>${list(course.skills.map(skillLink))}
    <h2>Careers using these skills</h2>${list(relevant.map(careerLink))}
    <h2>Continue learning</h2>${list(unique(course.skills.flatMap(children)).filter(s=>!course.skills.includes(s)).slice(0,12).map(skillLink))}
    <div class="tools">${link('plan','Open planner')} ${link('whatif','Compare coverage')}</div>`;
}
function whatIf(role){
  const known=current();
  const selected=new Set(Object.keys(profile.plan));
  const possible=courses.filter(c=>!profile.completed.includes(c.id));
  const ranked=recommend(role,known,possible);
  const choices=unique([...ranked.map(x=>x.course),...possible]);
  view.innerHTML=`<h1>Career What-if</h1>${selectRole(role)}
    <details class="goal"><summary>Find a career from your interests</summary>
      <form id="goal-form" class="tools"><input aria-label="Describe work" placeholder="I want to test momentum signals and control turnover" required maxlength="500"><button>Find careers</button></form>
      <div role="status" id="goals"></div><small>Local TF–IDF ranking from the English job descriptions.</small>
    </details>
    <p>Compare topics you’ve studied with skills mentioned in ${jobLink({career:role.name},role.jobs.length+' job descriptions')}. ${link('import','Edit your background')}</p>
    <div class="scenario"><div class="paper"><h2>Try electives</h2>
    <div class="tools"><button id="recommend">Suggest electives</button><button id="clear">Clear</button></div>
    <input type="search" aria-label="Find electives" placeholder="Search electives">
    <div class="electives">${choices.map(c=>`<label><input type="checkbox" value="${c.id}" ${selected.has(c.id)?'checked':''}> ${c.name}</label>`).join('')}</div>
    <button class="primary" id="commit-plan">Save to planner</button><p role="status"></p></div>
    <div id="comparison" aria-live="polite"></div></div>`;
  bindTarget('whatif');
  view.querySelector('#goal-form').onsubmit=event=>{
    event.preventDefault();
    careerSearch ||= fitCareerSearch(market);
    const results=careerSearch(event.target.querySelector('input').value);
    view.querySelector('#goals').innerHTML=results.map(({role,hits})=>
      `<p>${link('whatif/'+role.id,role.name)} · ${escape(hits.join(', '))}</p>`
    ).join('')||'Try more specific terms from a role or job description.';
  };
  const boxes=[...view.querySelectorAll('[type=checkbox]')];
  const search=view.querySelector('[type=search]');
  search.oninput=()=>boxes.forEach(box=>box.parentNode.hidden=!box.parentNode.textContent.toLowerCase().includes(search.value.toLowerCase()));
  function refresh(){
    view.querySelector('.scenario [role=status]').textContent='';
    for(const box of boxes) box.checked=selected.has(box.value);
    const projected=new Set([...known,...courseSkills([...selected])]);
    const change=r=>coverage(r,projected)-coverage(r,known);
    const gains=role.weights.filter(([s])=>projected.has(s)&&!known.has(s));
    const missing=role.weights.filter(([s])=>!projected.has(s));
    const others=market.filter(r=>r!==role).sort((a,b)=>change(b)-change(a)||coverage(b,projected)-coverage(a,projected));
    const latest=profile.practice.find(item=>item.role===role.id);
    view.querySelector('#comparison').innerHTML=`<div class="paper"><h2>Skill coverage</h2><small>Select a percentage to see the calculation with Atlas.</small>
      <div class="pair"><small>Career</small><small>Current → Projected</small></div>
      ${[role,...others.slice(0,3)].map(r=>`<div class="compare">${careerLink(r)}<button class="explain-number" title="Explain this number with Atlas">${coverage(r,known)}% → ${coverage(r,projected)}%</button>
      <div class="track"><div style="width:${coverage(r,projected)}%"></div><div style="width:${coverage(r,known)}%"></div></div></div>`).join('')}
      <p class="meta">Share of skill mentions covered by your courses. Each posting counts once per skill. This measures exposure, not proficiency.</p></div>
      ${latest?`<p>Last practice · ${skillLink(latest.skill)} · ${latest.score}/2. ${latest.score<2?'Review the linked topic before your next attempt.':'Try a different case topic next.'}</p>`:''}
      <h2>What changes for ${role.name}?</h2>
      <p>${selected.size} selected · ${list([...selected].map(id=>courseLink(findCourse(id))))}</p>
      ${gains.length?`<p>Adding ${gains.map(([s])=>skillLink(s)).join(', ')} covers ${gains.reduce((sum,[,n])=>sum+n,0)} more of ${role.total} skill mentions.</p>`:'<p>Choose a relevant course to see new coverage.</p>'}
      ${missing.length?`<p class="remaining">Largest remaining gap · ${skillLink(missing[0][0])} in ${jobLink({career:role.name,skill:missing[0][0]},missing[0][1]+' postings')}</p>`:'<p class="remaining">All mapped topics are covered.</p>'}
      ${link('sim/'+role.id,'Test your reasoning in a simulation')}`;
    const compared=[role,...others.slice(0,3)];
    view.querySelectorAll('.compare').forEach((row,i)=>bindComparison(row,compared[i],known,selected,courses));
  }
  boxes.forEach(box=>box.onchange=()=>{
    if(box.checked) selected.add(box.value);
    else selected.delete(box.value);
    refresh();
  });
  view.querySelector('#clear').onclick=()=>{selected.clear();refresh()};
  view.querySelector('#recommend').onclick=()=>{
    const previous=new Set(selected);
    selected.clear();
    for(let i=0;i<2;i++){
      const best=recommend(role,new Set([...known,...courseSkills([...selected])]),possible)[0];
      if(best) selected.add(best.course.id);
    }
    search.value='';search.oninput();refresh();
    view.querySelector('.scenario [role=status]').textContent=selected.size?
      'Ranked by extra skill mentions covered, counting overlapping topics once.':'Your background covers the available matches.';
    if(previous.size && !selected.size) view.querySelector('.scenario [role=status]').textContent+=' Your saved plan is unchanged.';
  };
  view.querySelector('#commit-plan').onclick=()=>{
    profile.plan=Object.fromEntries([...selected].map(id=>[id,profile.plan[id]||1]));
    save();
    view.querySelector('.scenario [role=status]').innerHTML=link('plan','Saved · View planner');
  };
  refresh();
}
function planner(role){
  view.innerHTML=`<h1>Career Planner</h1>${selectRole(role)}
    <p>${link('whatif','Compare projected skill coverage')} · ${link('map','Browse topics')}</p>
    <div class="split">${[1,2].map(term=>`<div class="paper"><h2>Semester ${term}</h2>
      ${Object.entries(profile.plan).filter(([,t])=>t===term).map(([id])=>`
      ${courseRows([findCourse(id)])}<button data-move="${id}">Move to semester ${3-term}</button>`).join('')||'<p>No electives planned yet.</p>'}</div>`).join('')}</div>
    ${profile.savedTopics.length?'<h2>Saved topics</h2>'+profile.savedTopics.map(skillLink).join(' · '):''}
    <h2>Practice history</h2>${profile.practice.map(result=>`<p>${careerLink(market[result.role])} · ${skillLink(result.skill)} · ${result.score}/2</p>`).join('')||'<p>Complete a simulation to see your practice review.</p>'}
    ${actions(role)}`;
  bindTarget('plan');
  for(const button of view.querySelectorAll('[data-move]')) button.onclick=()=>{
    const id=button.dataset.move;
    profile.plan[id]=3-profile.plan[id];
    save();planner(role);
  };
}
function practice(role,id){
  const job=market.flatMap(r=>r.jobs).find(j=>j.id===id);
  if(job) role=job.career;
  const context=job?link('opening/'+job.id,job.raw.title)+' · '+escape(job.raw.employerName):careerLink(role);
  const slots=['6 Jan 2027, 10:00','7 Jan 2027, 14:00'];
  view.innerHTML=`<h1>Assessments & coaching</h1><p>${context}</p>
    <div class="split"><div class="paper"><h2>Practice</h2>
    <p>${link('sim/'+role.id,'Run a career simulation')} · ${link('plan','Review practice history')}</p>
    <div id="quiz"></div></div>
    <div class="paper"><h2>Career clinic</h2><p>20 minutes · Bangkok time · Simulated booking</p>
    ${profile.booking?`<p>${escape(profile.booking)}</p><button data-slot="">Cancel booking</button>`:
      slots.map(slot=>`<button data-slot="${slot}">${slot}</button>`).join(' ')}</div></div>
    <h2>Saved openings</h2>${list(market.flatMap(r=>r.jobs).filter(j=>profile.savedJobs.includes(j.id)).map(j=>link('opening/'+j.id,j.raw.title)))}
    <p><a href="recruitment.html">Open the original V2 application demo</a></p>`;
  const quiz=view.querySelector('#quiz');
  if(!job) quiz.innerHTML=`<p>${jobLink({career:role.name},'Choose a posting for evidence practice')}</p>`;
  else {
    const answer=job.skills[0];
    const choices=unique([answer.name,...vocabulary.filter(name=>!job.values.skill.includes(name)).slice(0,2)]).sort();
    quiz.innerHTML=`<h3>Which skill is highlighted?</h3><p>${escape(answer.evidence[0].quote)}</p>
      <p>Match the phrase “${escape(job.raw.descriptionText.slice(answer.evidence[0].start,answer.evidence[0].end))}” to a skill.</p>
      ${choices.map(name=>`<button data-answer="${escape(name)}">${escape(name)}</button>`).join(' ')}<p role="status"></p>`;
    function showAnswer(name){
      quiz.querySelector('[role=status]').innerHTML=`${name===answer.name?'Correct.':'Review the evidence.'} ${skillLink(answer.name)} · ${link('opening/'+job.id,'Check original text')}`;
    }
    if(profile.quizzes[id]) showAnswer(profile.quizzes[id]);
    for(const button of quiz.querySelectorAll('button')) button.onclick=()=>{
      profile.quizzes[id]=button.dataset.answer;
      save();showAnswer(profile.quizzes[id]);
    };
  }
  for(const button of view.querySelectorAll('[data-slot]')) button.onclick=()=>{
    const slot=button.dataset.slot;
    profile.booking=slot?(job?.raw.title||role.name)+' · '+slot:'';
    save();practice(role,id);
  };
}
function student(){
  view.innerHTML=`<h1>My Profile</h1>
    <p>Confirmed coursework informs your ${link('whatif','what-if comparison')}. Files stay on this device.</p>
    <div class="paper"><h2>Transcript review</h2><label>Text PDF, TXT or CSV <input type="file" accept=".pdf,.txt,.csv"></label>
    <textarea aria-label="Paste courses" placeholder="One course per line"></textarea>
    <div class="tools"><button id="sample">Use sample</button><button id="parse" class="primary">Review courses</button></div>
    <p class="meta">Code and title suggestions use a sample catalog. Check the institution, course version and completion status before confirming.</p>
    <div id="review"></div></div>
    <h2>Completed courses</h2>${profile.completed.map(id=>`<div class="pair">${courseLink(findCourse(id))}<button data-remove="${id}">Remove</button></div>`).join('')||'No courses confirmed yet.'}
    <h2>Studied topics</h2>${list([...current()].map(skillLink))}
    <div class="tools"><select aria-label="Add studied topic">${options(vocabulary.slice().sort().map(s=>[s,s]))}</select><button id="add">Add topic</button></div>
    ${profile.known.map(name=>`<button data-forget="${escape(name)}">Remove ${escape(name)}</button>`).join(' ')}
    <p>${link('whatif','Compare careers')} · ${link('jobs?saved=yes','View saved jobs')}</p>`;
  const text=view.querySelector('textarea'), review=view.querySelector('#review');
  function parse(){
    const rows=parseCourses(text.value);
    if(!rows.length){review.textContent='No text found. Paste course rows from your transcript.';return}
    review.innerHTML=rows.map(({row,candidate,status})=>`<div class="review-row"><p>${escape(row)}</p>
      <select aria-label="Course match">${options([['','Unresolved'],...courses.map(c=>[c.id,c.id+' · '+c.name])],candidate)}</select>
      <label><input type="checkbox" ${status==='completed'&&candidate?'checked':''}> Confirm completed${status==='exclude'?' · excluded by default':''}</label></div>`).join('')+
      '<button class="primary">Save confirmed courses</button>';
    review.querySelector('button').onclick=()=>{
      for(const item of review.querySelectorAll('.review-row')){
        const id=item.querySelector('select').value;
        if(id && item.querySelector('input').checked){
          if(!profile.completed.includes(id)) profile.completed.push(id);
          delete profile.plan[id];
        }
      }
      save();student();
    };
  }
  view.querySelector('#parse').onclick=parse;
  view.querySelector('#sample').onclick=()=>{
    text.value='STA220 Applied Statistics, Completed\nEC330 Econometric Methods II, Completed\nFIN318 Portfolio Theory, In progress\nFIN399 Special Topics, Completed';
    parse();
  };
  view.querySelector('[type=file]').onchange=async event=>{
    const file=event.target.files[0];
    if(!file) return;
    try {text.value=await readFile(file);parse()}
    catch {review.textContent='Could not read this file. Try a text PDF under 12 MB or paste course rows.'}
  };
  function update(){save();student()}
  view.querySelector('#add').onclick=()=>{profile.known=unique([...profile.known,view.querySelector('.tools select').value]);update()};
  for(const button of view.querySelectorAll('[data-remove]')) button.onclick=()=>{
    profile.completed=profile.completed.filter(id=>id!==button.dataset.remove);update();
  };
  for(const button of view.querySelectorAll('[data-forget]')) button.onclick=()=>{
    profile.known=profile.known.filter(name=>name!==button.dataset.forget);update();
  };
}
async function route(){
  releaseMap?.();
  releaseMap=undefined;
  const version=++routeNumber;
  const [path,query='']=location.hash.slice(1).split('?');
  const [section,arg='']=path.split('/');
  let page=section||'explore';
  if(page==='legacy-import'||(page==='opening'&&/^\d+$/.test(arg))){
    draw();
    return;
  }
  if(page==='jobs'&&/^r\d+$/.test(arg)) page='role';
  if(page==='topic'||(page==='jobs'&&/^t\d+$/.test(arg))) page='map';
  const active={opening:'jobs',role:'explore',course:'map'}[page]||page;
  document.querySelector('#nav').innerHTML=Object.entries(menu).map(([key,label])=>`<a ${key===active?'class="active" aria-current="page"':''} href="#${key}">${label}</a>`).join('');
  document.title=(page==='walks'?'Career Walks':menu[active]||menu.explore)+' · GPA Venture';
  const isCurrent=()=>version===routeNumber;
  if(page==='jobs'||page==='opening'){
    await showJobPortal({view,id:page==='opening'?arg:'',query,escape,isCurrent,saved:profile.savedJobs,onSave:save});
    return;
  }
  if(!market){
    view.innerHTML='<p role="status">Reading job descriptions…</p>';
    market=buildMarket(await loadCatalog());
    if(!isCurrent()) return;
  }
  const requested=arg.replace(/^r/,'');
  const role=market.find(r=>r.id===Number(requested)&&requested!=='')||market[profile.target]||market[12];
  if(['role','whatif','plan','sim'].includes(page)){
    profile.target=role.id;save();
  }
  if(page==='walks') walkLibrary(view,startWalk);
  else if(page==='role') rolePage(role);
  else if(page==='whatif') whatIf(role);
  else if(page==='plan') planner(role);
  else if(page==='sim'){
    simulation({view,role,escape,skillLink,saveResult:result=>{
      profile.practice.unshift(result);save();
    }});
    view.insertAdjacentHTML('afterbegin',selectRole(role));
    bindTarget('sim');
  }
  else if(page==='practice') practice(role,arg);
  else if(page==='import') student();
  else if(page==='map'){
    const name=section==='map'?decodeURIComponent(arg):topics[Number(arg.replace(/^t/,''))]?.[0];
    mapPage(vocabulary.includes(name)?name:'Backtesting');
  }
  else if(page==='course'&&findCourse(decodeURIComponent(arg))) coursePage(findCourse(decodeURIComponent(arg)));
  else explore(query);
}
function navigate(){
  route().catch(error=>{
    console.error(error);
    view.innerHTML='<p role="alert">Unable to open this page. Please reload the local workspace.</p><a href="#explore">Career Explorer</a>';
  });
}
view.addEventListener('click',event=>{
  const id=event.target.dataset.plan;
  if(!id) return;
  if(profile.plan[id]) delete profile.plan[id];
  else profile.plan[id]=1;
  save();navigate();
});
window.addEventListener('gpa-guide',navigate);
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);navigate()});
navigate();
