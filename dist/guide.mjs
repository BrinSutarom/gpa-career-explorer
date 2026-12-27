import {courses} from './intelligence.mjs';
import {vocabulary} from './pathways.mjs';

const key='gpa-atlas-memory';
export const memory=JSON.parse(localStorage.getItem(key)||'null') || {visits:[],turns:[]};
export function saveMemory(){
  localStorage.setItem(key,JSON.stringify(memory));
}
export function recordVisit(){
  const [page,id=page==='map'?'Backtesting':'']=location.hash.slice(1).split('?')[0].split('/');
  if(!id || !['map','role','course','opening'].includes(page)) return;
  const entry={page,id:decodeURIComponent(id)};
  if(page==='role' && /^\d+$/.test(id)){
    memory.goal=Number(id);
    delete memory.skill;
  }
  if(page==='map' && vocabulary.includes(entry.id))memory.skill=entry.id;
  if(page==='course')memory.skill=courses.find(course=>course.id===entry.id)?.skills[0];
  const last=memory.visits.at(-1);
  if(last?.page===page&&last.id===entry.id)return;
  memory.visits=[...memory.visits.slice(-19),entry];
  saveMemory();
}
if(!memory.turns.length || memory.lastPage!==location.hash)recordVisit();
window.addEventListener('hashchange',recordVisit);

let tour;
window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#map/'))tour=undefined});
export function nextStop(focus){
  if(tour?.path[tour.index]===focus)return tour.path[tour.index+1];
}
export function startGuide(path){
  if(path.length<2)return;
  tour={path,index:0,paused:false};
  const hash='#map/'+encodeURIComponent(path[0]);
  if(location.hash===hash)window.dispatchEvent(new Event('gpa-guide'));
  else location.hash=hash;
}

export function attachGuide(stage,scene,focus,fit){
  if(!tour)return;
  const {path}=tour;
  if(path[tour.index]!==focus){tour=undefined;return}
  const frame=stage.parentElement;
  const bar=document.createElement('div');
  bar.className='tour-bar';
  bar.innerHTML='<div class="tour-title" role="status"></div><div class="tour-controls"><button>Previous</button><button>Pause</button><button>Next</button><button>End tour</button></div>';
  stage.before(bar);
  const [back,pause,next,end]=bar.querySelectorAll('button');
  const title=bar.querySelector('.tour-title');
  const walker=document.createElement('div');
  walker.className='walker';
  walker.innerHTML='<img alt="" src="companions/atlas.png">';
  const sprite=walker.querySelector('img');
  sprite.src=document.querySelector('#pet img').src;
  if(document.querySelector('#pet').dataset.name==='Atlas'){
    walker.classList.add('atlas-sprite');
    for(const part of ['rear','front']){
      const hoof=sprite.cloneNode();
      hoof.className=part;
      walker.append(hoof);
    }
  }
  scene.append(walker);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let animation, delay, disposed=false;
  const update=()=>{
    title.textContent=path.map((name,i)=>i===tour.index?'● '+name:name).join('  →  ');
    back.disabled=tour.index===0;
    next.disabled=tour.index===path.length-1;
    pause.disabled=next.disabled;
    pause.textContent=tour.paused?'Resume':'Pause';
  };
  function go(index){
    tour.index=index;
    const hash='#map/'+encodeURIComponent(path[index]);
    if(location.hash===hash)window.dispatchEvent(new Event('gpa-guide'));
    else location.hash=hash;
  }
  function stop(){
    clearTimeout(delay);
    animation?.cancel();
    walker.remove();
    bar.remove();
    scene.querySelector('.guided')?.classList.remove('guided');
    scene.querySelector('.destination')?.classList.remove('destination');
    tour=undefined;
    fit();
  }
  function play(){
    if(disposed||!tour||next.disabled)return;
    const line=Array.from(scene.querySelectorAll('path')).find(el=>el.dataset.from===focus&&el.dataset.to===path[tour.index+1]);
    if(!line){
      title.textContent='Choose Next to continue to '+path[tour.index+1];
      tour.paused=true;
      pause.textContent='Resume';
      return;
    }
    walker.classList.toggle('reverse',line.classList.contains('foundation'));
    line.classList.add('guided');
    const target=Array.from(scene.querySelectorAll('.map-piece a')).find(a=>a.hash==='#map/'+encodeURIComponent(path[tour.index+1]));
    target?.classList.add('destination');

    const frames=Array.from({length:41},(_,i)=>{
      const point=line.getPointAtLength(line.getTotalLength()*i/40);
      return {transform:'translate('+(point.x-23)+'px,'+(point.y-43)+'px)'};
    });
    walker.style.transform=frames[0].transform;
    walker.style.visibility='visible';
    if(reduced){tour.paused=true;update();pause.disabled=true;return}
    if(tour.paused)return;
    walker.classList.add('walking');
    animation=walker.animate(frames,{delay:350,duration:2400,fill:'both',easing:'ease-in-out'});
    animation.onfinish=()=>{walker.classList.remove("walking");delay=setTimeout(()=>{if(!disposed&&!tour.paused)go(tour.index+1)},650)};
  }
  back.onclick=()=>go(tour.index-1);
  next.onclick=()=>go(tour.index+1);
  end.onclick=stop;
  pause.onclick=()=>{
    tour.paused=!tour.paused;
    clearTimeout(delay);
    walker.classList.toggle('walking',!tour.paused);
    if(tour.paused)animation?.pause();
    else if(animation?.playState==='paused')animation.play();
    else if(animation?.playState==='finished')go(tour.index+1);
    else play();
    update();
  };
  update();
  if(next.disabled){
    title.textContent='Arrived · '+focus;
    walker.remove();
    const more=document.createElement('a');
    more.href='#jobs?'+new URLSearchParams({skill:focus});
    more.textContent='View related jobs';
    title.append(' · ',more);
  }else{
    fit();
    play();
  }
  frame.scrollIntoView({block:'nearest'});
  return ()=>{disposed=true;clearTimeout(delay);animation?.cancel();walker.remove();bar.remove()};
}
