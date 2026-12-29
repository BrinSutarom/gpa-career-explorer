import {screenSteps,explain,stopExplanation} from './on-screen.mjs';
import {walks} from './walks.mjs';
import {startWalk} from './guide.mjs';
import {findPath,mentionedSkills} from './atlas-routes.mjs';
import {memory,saveMemory,startGuide} from './guide.mjs';
const companions = [
  ['Alfi', 'The young banker'],
  ['Pip', 'The bookworm'],
  ['Atlas', 'The explorer'],
  ['Graham', 'The graduate']
];
const pet=document.querySelector('#pet');
const chat=document.querySelector('#chat');
const trigger = document.querySelector('#companion');
const picker = document.querySelector('#companion-picker');
const choices = picker.querySelector('.companions');
const storageKey = 'gpa-companion';
const portrait = name => 'companions/' + name.toLowerCase() + '.png';

function display(name) {
  trigger.querySelector('img').src = portrait(name);
  pet.querySelector('img').src = portrait(name);
  pet.dataset.name = name;
  pet.setAttribute('aria-label','Chat with '+name);
  chat.querySelector('h2').textContent=name;
  trigger.querySelector('span').textContent = name;
  trigger.setAttribute('aria-label', name + ' · Change companion');
  trigger.title = 'Change companion';
  for (const button of choices.children) {
    button.setAttribute('aria-pressed', String(button.value === name));
  }
}

for (const [name, description] of companions) {
  const button = document.createElement('button');
  button.value = name;
  button.innerHTML = `<img src="${portrait(name)}" alt="" width="112" height="112">
    <strong>${name}</strong><small>${description}</small>`;
  button.onclick = () => {
    display(name);
    localStorage.setItem(storageKey, name);
  };
  choices.append(button);
}

function restore() {
  const saved = localStorage.getItem(storageKey);
  display(companions.some(([name]) => name === saved) ? saved : 'Atlas');
}
function choose() {
  picker.showModal();
  choices.querySelector('[aria-pressed=true]').focus({preventScroll:true});
};
trigger.onclick = choose;
picker.onclick = event => {
  if (event.target === picker) picker.close();
};
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) restore();
});
restore();

import {loadCatalog} from './job-portal.mjs';
import {buildMarket, courses, recommend, fitCareerSearch, parents, children} from './intelligence.mjs';
import {vocabulary} from './pathways.mjs';

const log = chat.querySelector('#messages');
const form = chat.querySelector('#ask');
const input = form.querySelector('input');
const summary=chat.querySelector('.chat-summary');
let market, search, activeSkill, activeRole;
function message(text, links = [], question = false, path = null, remember = true) {
  const entry = document.createElement('p');
  entry.textContent = text;
  if (question) entry.className = 'question';
  for (const [label, hash] of links) {
    const anchor = document.createElement('a');
    anchor.href = '#' + hash;
    anchor.textContent = label;
    anchor.onclick = () => closeChat();
    entry.append(document.createElement('br'), anchor);
  }
  if(path){
    const button=document.createElement('button');
    button.className='primary';
    button.textContent='Show my path';
    button.onclick=()=>{
      closeChat();
      const walk=walks.find(w=>w.path.join('|')===path.join('|'));
      if(walk)startWalk(walk);
      else startGuide(path);
    };
    entry.append(document.createElement('br'),button);
  }
  if(remember){
    memory.turns=[...memory.turns.slice(-17),{text,links,question,path}];
    saveMemory();
  }
  log.append(entry);
  log.scrollTop = log.scrollHeight;
}
const mapLink = name => [name,'map/'+encodeURIComponent(name)];
function advise(question = '') {
  const [page, arg = ''] = location.hash.slice(1).split('?')[0].split('/');
  const profile = JSON.parse(localStorage.getItem('gpa-workspace') || '{}');
  const jobs = market.flatMap(role => role.jobs);
  const job = jobs.find(item => item.id === arg);
  const course = courses.find(item => item.id === arg);
  const target = market[profile.target] || market[12];
  const topic = page === 'map' ? decodeURIComponent(arg) || 'Backtesting' : course?.skills[0];
  const text = question.toLowerCase();
  const mentioned=mentionedSkills(text);
  const named=mentioned.at(-1);
  if(question && !/เส้นทาง|พาไป|route|path|เดิน|จำ|เคยดู|คลิก|history|random|สุ่ม|เทอม|semester|ฝึกโจทย์/.test(text) && mentioned.length<2){
    const steps=screenSteps(question,named);
    if(steps?.length && steps.every(item=>item.target?.isConnected)){
      message(steps.map(item=>item.text).join('\n'));
      closeChat();
      explain(steps);
      return;
    }
  }
  const roleNamed = market.find(role => text.includes(role.name.toLowerCase()));
  if (!question) {
    activeSkill = topic || memory.skill;
    if(topic && vocabulary.includes(topic)) memory.skill=topic;
    activeRole = job ? market[job.career.id] : ['role','sim','whatif'].includes(page) && arg ? market[Number(arg)] : market[memory.goal] || target;
    if(job || (arg && ['role','sim','whatif'].includes(page))){
      memory.goal=activeRole?.id;
      activeSkill=undefined;
      delete memory.skill;
    }
    saveMemory();
  }
  const recent=memory.visits.filter(item=>item.page==='map'&&vocabulary.includes(item.id)).map(item=>item.id);
  const quant=(!roleNamed || roleNamed.id===12) && /quant|ควอนต์|ควอนท|เชิงปริมาณ/.test(text);
  if(quant) activeRole=market[12];
  if (roleNamed) {
    activeRole = roleNamed;
    activeSkill = undefined;
  }
  if (named) activeSkill = named;
  if(question && (named||roleNamed||quant)){
    memory.goal=activeRole?.id;
    memory.skill=activeSkill;
    saveMemory();
  }
  const role = activeRole || target;
  const routeRequest=/เส้นทาง|พาดู|ไปต่อ|ไปที่|ไปดู|take me|navigate|walk me|go to|พาไป|นำทาง|เริ่ม|ไปถึง|path|route|guide|where should|how do i|get to|จาก.*ไป|show me|เดิน/.test(text);
  const scenario=walks.find(w=>w.role.id===role.id);
  if(/สุ่ม|surprise|random/.test(text)){
    const pick=walks[Math.floor(Math.random()*walks.length)];
    activeRole=pick.role;
    memory.goal=pick.role.id;
    activeSkill=memory.skill=pick.path.at(-1);
    return message(pick.title+' · '+pick.path.join(' → '),[],false,pick.path);
  }
  if(scenario && routeRequest && roleNamed && !named){
    activeSkill=memory.skill=scenario.path.at(-1);
    return message(scenario.title+' · '+scenario.path.join(' → '),[],false,scenario.path);
  }
  const lastPath=memory.turns.findLast(turn=>turn.path)?.path;
  if(routeRequest && !named && !quant && !roleNamed && lastPath && lastPath.at(-1)===memory.skill){
    return message('ไปตามเส้นทางนี้กัน'+String.fromCharCode(10)+lastPath.join(' → '),[],false,lastPath);
  }
  if(quant || routeRequest || mentioned.length>1 && /ก่อน|ทำไม|why|before|\bto\b|→|->/.test(text) || /python.*(ไม่คล่อง|ไม่เก่ง|weak)/.test(text)){
    const destination=mentioned.length===1 && /ไป(?:ที่|ถึง|ดู)?\s*$|\bto\s*$/i.test(text.slice(0,text.indexOf(named.toLowerCase())));
    const goal=mentioned.length>1||destination?named:quant||role.id===12?'Backtesting':
      role.weights.find(([skill])=>parents(skill).length)?.[0]||role.weights[0][0];
    const start=mentioned.length>1?mentioned[0]:destination?topic||recent.at(-1):named||activeSkill||recent.at(-1);
    const from=start===goal || !start ? recent.filter(s=>s!==goal).at(-1)||(goal==='Backtesting'?'Python':parents(goal)[0]) : start;
    const via=from==='Python'&&goal==='Backtesting'?'Financial Time Series':undefined;
    let path=findPath(from,goal,via);
    if(!path.length && destination && !topic && parents(goal).length)path=findPath(parents(goal)[0],goal);
    memory.goal=role.id;
    activeSkill=memory.skill=goal;
    saveMemory();
    if(path.length===1)return message('อยู่ที่ '+goal+' แล้ว ลองดูวิชาหรืองานที่ใช้ทักษะนี้',[mapLink(goal),[ 'ดูประกาศงาน','jobs?'+new URLSearchParams({skill:goal})]]);
    if(path.length>1){
      const context=recent.length?'คุณเพิ่งดู '+[...new Set(recent.slice(-3))].join(' → ')+'\n':'';
      const explain=from==='Statistics'&&goal==='Machine Learning'
        ? 'สถิติช่วยวัดความไม่แน่นอน ส่วน Regression เป็นตัวอย่างการเรียนรู้ความสัมพันธ์ที่ใช้ทำนายผล ลองดูเส้นทางนี้ได้'
        : via?'ลองใช้ Python จัดข้อมูลตามเวลา แล้วทดสอบกลยุทธ์ด้วยข้อมูลที่มี ณ วันนั้น':'ลองเดินตามหัวข้อที่เชื่อมกันในแผนที่';
      return message(context+explain+'\n'+path.join(' → '),[[role.name,'role/'+role.id]],false,path);
    }
    return message('จาก '+(from||'หัวข้อนี้')+' ยังไม่มีเส้นทางต่อเนื่องถึง '+goal+' ลองดูพื้นฐานของหัวข้อปลายทางก่อน',[mapLink(goal)]);
  }
  const known = new Set([...(profile.known || []), ...courses.filter(c => profile.completed?.includes(c.id)).flatMap(c=>c.skills)]);
  const planned= courses.filter(c=>profile.plan?.[c.id]).flatMap(c=>c.skills);
  const next = recommend(role,new Set([...known,...planned])).find(({course})=>!profile.plan?.[course.id]);
  const plan = ['ลองเปรียบเทียบวิชา','whatif/'+role.id];
  const simulation = ['ลองทำโจทย์','sim/'+role.id];
  if (/แผน|planner|what.if|เลือกวิชา|elective|เทอม|semester|เวลา|one term/.test(text) || (!question && ['whatif','plan'].includes(page))) {
    return message(next ? `สำหรับ ${role.name} ลองดู ${next.course.name} วิชานี้เพิ่มความครอบคลุมทักษะใน JD ได้ ${next.gain} จุดเปอร์เซ็นต์ เทียบกับวิชาที่เรียนแล้วและในแผน` : 'ลองตรวจวิชาในแผนและเปรียบเทียบกับงานที่สนใจ', [plan,['เปิดแผน','plan']]);
  }
  if (/simulation|ฝึก|โจทย์|ทดลอง|practice/.test(text) || (!question && page==='sim')) {
    return message(`ลองฝึกเคสของสาย ${role.name} แล้วดูคำอธิบายหลังตอบครบทั้งสามขั้น`,[simulation,['ประวัติการฝึก','plan']]);
  }
  if(!question && page==='jobs'){
    const filters=new URLSearchParams(location.hash.split('?')[1]);
    const skill=filters.get('skill');
    if(skill && vocabulary.includes(skill)) activeSkill=skill;
    else {
      const career=market.find(r=>r.name===filters.get('career'))||role;
      return message('ลองเปรียบเทียบงานในสาย '+career.name+' แล้วเปิดหลักฐานทักษะจากแต่ละประกาศ',[['ดูงานในสายนี้','jobs?'+new URLSearchParams({career:career.name})],['ดูทักษะที่พบ','role/'+career.id]]);
    }
  }
  if(question && /จำ|เคยดู|คลิก|history|visited|ที่ผ่านมา|เพิ่งดู|กดอะไร|เปิดอะไร/.test(text)){
    const history=memory.visits.slice(-5).map(({page,id})=>[
      ({map:id,role:market[id]?.name,course:courses.find(c=>c.id===id)?.name,opening:jobs.find(j=>j.id===id)?.raw.title})[page],
      page+'/'+encodeURIComponent(id)
    ]).filter(([name])=>name);
    return message(history.length?'คุณเพิ่งเปิด '+history.map(([name])=>name).join(' → '):'ลองเปิดทักษะบนแผนที่ก่อน แล้วฉันจะจำเส้นทางให้',history.slice(-3));
  }
  if (!question && page==='import') return message('ยืนยันวิชาที่เรียนจบแล้วก่อน แล้วฉันจะช่วยเลือกวิชาเพิ่มเติมจากประกาศงานของอาชีพเป้าหมายได้',[plan]);
  if (job?.skills.length && !named && !roleNamed && (!question || /งานนี้|jd|posting|skill|ทักษะ/.test(text))) {
    const skill=job.skills.find(s=>!known.has(s.name)) || job.skills[0];
    return message(`งาน ${job.raw.title} กล่าวถึง ${skill.name} ในประโยค “${skill.evidence[0].quote}”`,[mapLink(skill.name),plan]);
  }
  if(question && /ทำไม|why|อธิบาย/.test(text) && lastPath && lastPath.at(-1)===memory.skill){
    return message(lastPath.map((skill,i)=>i?(parents(skill).includes(lastPath[i-1])?lastPath[i-1]+' เป็นพื้นฐานของ '+skill:skill+' เป็นพื้นฐานของ '+lastPath[i-1]):'').filter(Boolean).join('\n'),lastPath.map(mapLink));
  }
  if (activeSkill && (!question || named || /เรียน|วิชา|พื้นฐาน|ต่อ|งาน|อาชีพ|course|next|job|career|why|ทำไม|นี้|skill/.test(text))) {
    const skill = activeSkill;
    const matches = jobs.filter(j=>j.values.skill.includes(skill));
    const related = courses.filter(c=>c.skills.includes(skill));
    const foundation = parents(skill).filter(s=>!known.has(s));
    const onward = children(skill);
    const suggestion = foundation.length ? 'ลองเริ่มจาก '+foundation[0] : onward.length ? 'ลองเรียนต่อเรื่อง '+onward[0] : 'ลองดูวิชาที่เกี่ยวข้อง';
    const links = [];
    if (foundation.length || onward.length) links.push(mapLink(foundation[0]||onward[0]));
    if (related.length) links.push([related[0].name,'course/'+related[0].id]);
    if (matches.length) links.push([matches.length+' ประกาศงาน','jobs?'+new URLSearchParams({skill})]);
    return message(`${skill} พบใน ${matches.length} ประกาศจำลอง ${suggestion}`,links);
  }
  if (question && !roleNamed) {
    const hits = search(question);
    if (hits.length) {
      activeRole=hits[0].role;
      return message('จากคำที่พบในประกาศงาน ลองสำรวจอาชีพเหล่านี้',[...hits.map(({role})=>[role.name,'role/'+role.id])]);
    }
    if (!/งาน|เรียน|อาชีพ|ทักษะ|career|job|skill|course/.test(text)) return message('ลองถามว่า “ควรเรียนอะไรต่อ” หรือพิมพ์ชื่อทักษะ เช่น Python เพื่อดูวิชาและงานที่เกี่ยวข้อง');
  }
  const gap=role.weights.find(([name])=>!known.has(name));
  const links = [plan,simulation];
  if(gap) links.unshift(mapLink(gap[0]));
  message(gap ? `ในสาย ${role.name} มี ${gap[1]} ประกาศที่กล่าวถึง ${gap[0]} ลองดูเส้นทางเรียนหรือทดสอบกับเคสจำลอง` : `ลองสำรวจ ${role.name} ผ่านงานและโจทย์จำลอง`,links);
}
function closeChat(){
  chat.hidden=true;
  document.body.classList.remove('chat-open');
}
function refreshHint(){
  const hint=chat.querySelector('#hint');
  const prompts={jobs:'เลขนี้คิดยังไง',explore:'ค้นหาอาชีพยังไง',course:'วิชานี้ต่อยอดยังไง',plan:'ย้ายวิชายังไง',practice:'ฝึกยังไง',whatif:'เลขนี้มาจากไหน',role:'ตัวเลขนี้คิดยังไง',opening:'ชี้หลักฐานให้หน่อย',sim:'อธิบายโจทย์นี้',import:'ทำไมวิชานี้ไม่ถูกเลือก',map:'สุ่มเส้นทางให้หน่อย'};
  const page=location.hash.slice(1).split('/')[0].split('?')[0]||'explore';
  hint.textContent=prompts[page]||'สุ่มเส้นทางให้หน่อย';
  hint.onclick=()=>{input.value=hint.textContent;form.requestSubmit()};
}
function refreshContext(){
  refreshHint();
  if(!market)return;
  const recent=memory.visits.filter(item=>item.page==='map').slice(-3).map(item=>item.id);
  summary.textContent=recent.length?'ล่าสุด · '+recent.join(' → '):'สำรวจทักษะและอาชีพจากข้อมูล GPA';
  if(memory.lastPage===location.hash && memory.turns.length){
    activeRole=market[memory.goal];
    activeSkill=memory.skill;
    return;
  }
  memory.lastPage=location.hash;
  advise();
}
window.addEventListener('atlas-explanation',event=>{
  message(event.detail.join('\n'));
  closeChat();
});
pet.onclick = async () => {
  stopExplanation();
  chat.hidden=false;
  document.body.classList.add('chat-open');
  refreshHint();
  input.focus();
  if(market){log.scrollTop=log.scrollHeight;return;}
  try {
    market=buildMarket(await loadCatalog());
    search=fitCareerSearch(market);
    log.replaceChildren();
    for(const turn of memory.turns)message(turn.text,turn.links,turn.question,turn.path,false);
    refreshContext();
    if(memory.goal!==undefined)activeRole=market[memory.goal];
  } catch {
    message('เปิดข้อมูลไม่ได้ ลองโหลดหน้าเว็บใหม่',[],false,null,false);
  }
};
window.addEventListener('hashchange',()=>{
  if(!chat.hidden)refreshContext();
  else market=undefined;
});
form.onsubmit = event => {
  event.preventDefault();
  const question=input.value.trim();
  if (!question || !market || !search) return;
  message(question,[],true);
  input.value='';
  advise(question);
};
chat.querySelector('#suggest').onclick=()=>{
  closeChat();
  location.hash='walks';
};
chat.querySelector('#close-chat').onclick=()=>closeChat();
chat.querySelector('#switch').onclick=()=>{closeChat();choose()};
chat.querySelector('#memory').onclick=()=>{
  memory.turns=[];
  memory.visits=[];
  delete memory.lastPage;
  delete memory.goal;
  delete memory.skill;
  activeRole=undefined;
  activeSkill=undefined;
  saveMemory();
  log.replaceChildren();
  summary.textContent='ล้างประวัติแล้ว';
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!chat.hidden&&!picker.open)closeChat();
});
