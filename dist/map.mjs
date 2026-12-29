import {attachGuide,nextStop,startGuide} from './guide.mjs';
import {courses, parents, children} from './intelligence.mjs';
import {vocabulary} from './pathways.mjs';

const glyphs={
  plus:'M5 12h14M12 5v14', minus:'M5 12h14',
  fit:'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5M8 9h8v6H8z',
  expand:'M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l7-7',
  close:'M5 5l14 14M5 19L19 5',
  search:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1q5-3 10-1V5q-5-2-10 1v14'
};
function icon(key){
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[key]}"/></svg>`;
}
const control=(key,label)=>`<button type="button" data-action="${key}" title="${label}" aria-label="${label}">${icon(key)}</button>`;
const url=name=>'#map/'+encodeURIComponent(name);

const settings={courses:true,expanded:false};
export function mountMap(host,focus,escape){
  host.innerHTML=`<div class="atlas-heading"><h1>Knowledge Map</h1>
    <div class="lookup">${icon('search')}<input aria-label="Find a skill or course" type="search" placeholder="Find a skill or course" autocomplete="off">
    <div class="matches" hidden></div></div></div>
    <div class="atlas-frame">
      <div class="atlas-tools">
        <div class="atlas-filters">
          <a href="#walks">Career Walks</a>
          <button id="walk-click" aria-pressed="false">Walk on click</button>
          <label><input type="checkbox"  checked> Courses</label>
        </div>
        <div class="atlas-controls">${control('minus','Zoom out')}<output>100%</output>${control('plus','Zoom in')}${control('fit','Fit map')}${control('expand','Expand map')}</div>
      </div>
      <div class="tree" role="region" aria-label="Learning pathways. Drag to pan or use arrow keys. Use plus and minus to zoom." tabindex="0">
        <div class="world"></div>
      </div>
      <div class="atlas-footer"><span>Zoom out to explore more branches · Zoom in for details</span><a href="${url(focus)}" data-reset>Centre on ${escape(focus)}</a></div>
    </div>`;
  const search=host.querySelector('input[type=search]');
  const matches=host.querySelector('.matches');
  const stage=host.querySelector('.tree');
  const scene=host.querySelector('.world');

  const showCourses=host.querySelector('[type=checkbox]');
  const output=host.querySelector('output');
  const expand=host.querySelector('[data-action=expand]');

  showCourses.checked=settings.courses;
  host.classList.toggle('expanded',settings.expanded);
  const lookup=host.querySelector('.lookup');
  const suggestions=[
    ...vocabulary.slice().sort().map(name=>[name,url(name),'Skill']),
    ...courses.map(c=>[c.name,'#course/'+encodeURIComponent(c.id),c.id])
  ];
  function suggest(){
    const term=search.value.trim().toLowerCase();
    const hits=suggestions.filter(([name,,id])=>(name+' '+id).toLowerCase().includes(term));
    matches.innerHTML=hits.map(([name,href,type])=>`<a href="${href}">${escape(name)}<small>${escape(type)}</small></a>`).join('')||'<p>No matches</p>';
    matches.hidden=false;
    matches.scrollTop=0;
  }
  search.oninput=search.onfocus=suggest;
  lookup.onfocusout=e=>{if(!lookup.contains(e.relatedTarget)) matches.hidden=true};
  lookup.onkeydown=e=>{
    if(e.key==='Escape') matches.hidden=true;
    if(e.key==='Enter'&&e.target===search) matches.querySelector('a')?.click();
    if(e.key==='ArrowDown') (e.target===search?matches.querySelector('a'):e.target.nextElementSibling)?.focus();
    if(e.key==='ArrowUp') (e.target.previousElementSibling||search).focus();
  };
  matches.onclick=()=>matches.hidden=true;

  let x=0,y=0,scale=1,bounds;
  const offsets=new Map();
  let narrow;
  const courseLimit=3;
  let releaseGuide;
  function draw(){
    releaseGuide?.();
    narrow=stage.clientWidth<620;
    const nodes=[], paths=[];
    let level=1;
    const pageSize=key=>key==='courses'?courseLimit:(narrow?3:6);
    const node=(html,cx,cy,width,height,style)=>{
      nodes.push(`<div data-level="${level}" class="map-piece ${style}" style="left:${cx-width/2}px;top:${cy-height/2}px;width:${width}px;height:${height}px">${html}</div>`);
    };
    const heading=(text,cx,cy)=>node(text,cx,cy,222,22,'map-label');
    function connect(x1,y1,x2,y2,type,from="",to=""){
      const mx=(x1+x2)/2,my=(y1+y2)/2;
      const curve=narrow||type==='course'?`${x1} ${my} ${x2} ${my}`:`${mx} ${y1} ${mx} ${y2}`;
      paths.push(`<path data-from="${escape(from)}" data-to="${escape(to)}" data-level="${level}" class="${type}" d="M${x1} ${y1} C${curve} ${x2} ${y2}"/><circle data-level="${level}" class="${type}" cx="${x2}" cy="${y2}" r="3"/>`);
    }
    function page(items,key){
      const limit=pageSize(key);
      if(items.length<=limit) return items;
      return items.slice(offsets.get(key)||0,(offsets.get(key)||0)+limit);
    }
    function more(items,key,cx,cy){
      const limit=pageSize(key);
      if(items.length<=limit) return;
      const start=offsets.get(key)||0;
      const next=start+limit>=items.length?0:start+limit;
      node(`<button data-key="${key}" data-next="${next}">${start+1}–${Math.min(start+limit,items.length)} of ${items.length} · ${next?'Next':'First'}</button>`,cx,cy,200,30,'cycle');
    }
    const seen=new Set([focus]);
    const groups=[];
    for(const side of [-1,1]){
      let previous=new Map([[focus,0]]);
      const related=side<0?parents:children;
      for(let step=1;step<=3;step++){
        const all=[...new Set([...previous.keys()].flatMap(related))].filter(name=>!seen.has(name));
        if(!all.length) break;
        const key=String(side*step);
        if(step===1 && !offsets.has(key)){
          const index=all.indexOf(nextStop(focus));
          if(index>=0) offsets.set(key,index-index%pageSize(key));
        }
        const items=page(all,key);
        const column=side*step*321;
        const positions=new Map(items.map((name,i)=>[name,(i-(items.length-1)/2)*79]));
        groups.push({side,step,previous,all,key,column,positions});
        for(const name of items) seen.add(name);
        previous=positions;
      }
    }
    const count=Math.max(3,...groups.filter(g=>g.step===1).map(g=>g.positions.size));
    const half=(count-1)*39.5;
    const hasMore=groups.some(g=>g.step===1&&g.all.length>pageSize(g.key));
    const linked=showCourses.checked?courses.filter(c=>c.skills.includes(focus)):[];
    const courseY=half+(hasMore?160:122);
    if(narrow){
      const rows=new Map([[focus,0]]);
      let top=-54,bottom=54;
      for(const {side,step,previous,all,key,positions} of groups){
        const cy=side*156*step;
        level=step;
        const style=side<0?'foundation':'forward';
        const label=side<0?'Foundations':'Learn next';
        const hasPages=all.length>pageSize(key);
        heading(label+(step>1?' · '+step:''),hasPages?-88:0,cy+side*56);
        more(all,key,101,cy+side*56);
        let i=0;
        for(const name of positions.keys()){
          const cx=(i++-(positions.size-1)/2)*145;
          rows.set(name,cx);
          node(`<a href="${url(name)}">${escape(name)}</a>`,cx,cy,139,78,style);
          for(const from of previous.keys()){
            if(!(side<0?parents(from):children(from)).includes(name))continue;
            connect(rows.get(from),cy-side*(156-(step===1?51:39)),cx,cy-side*42,style,from,name);
          }
        }
        if(step>1)continue;
        top=Math.min(top,cy-75);
        bottom=Math.max(bottom,cy+75);
      }
      level=1;
      node(`<small>Focus skill</small><strong>${escape(focus)}</strong>`,0,0,234,102,'node');
      if(linked.length){
        heading('Courses',linked.length>3?-85:0,bottom+24);
        more(linked,'courses',100,bottom+24);
        const visible=page(linked,'courses');
        visible.forEach((c,i)=>{
          const cx=(i-(visible.length-1)/2)*145;
          node(`<a href="#course/${encodeURIComponent(c.id)}"><small>${escape(c.id)}</small>${escape(c.name)}</a>`,cx,bottom+104,139,116,'course');
        });
        bottom+=165;
      }
      bounds={left:-217,right:217,top,bottom};
    }else{
      for(const {side,step,previous,all,key,column,positions} of groups){
        level=step;
        const style=side<0?'foundation':'forward';
        const label=side<0?'Foundations':'Learn next';
        heading(label+(step>1?' · '+step:''),column,-half-61);
        for(const [name,cy] of positions){
          node(`<a href="${url(name)}">${escape(name)}</a>`,column,cy,218,56,style);
          for(const [from,py] of previous){
            if(!(side<0?parents(from):children(from)).includes(name)) continue;
            connect(column-side*321+side*(step===1?117:109),py,column-side*112,cy,style,from,name);
          }
        }
        more(all,key,column,half+57);
      }
      level=1;
      node(`<small>Focus skill</small><strong>${escape(focus)}</strong>`,0,0,234,102,'node');
      const visible=page(linked,'courses');
      const courseColumns=visible.length;
      for(const [i,c] of visible.entries()){
        const cx=(i-(courseColumns-1)/2)*263;
        const cy=courseY;
        connect(0,51,cx,cy-42,'course');
        node(`<a href="#course/${encodeURIComponent(c.id)}"><small>${icon('book')}${escape(c.id)}</small>${escape(c.name)}</a>`,cx,cy,235,78,'course');
      }
      const bottom=visible.length?courseY+45:half+80;
      more(linked,'courses',0,bottom+18);
      const left=Math.min(-130,...groups.filter(g=>g.step===1).map(g=>g.column-112),-courseColumns*132);
      const right=Math.max(130,...groups.filter(g=>g.step===1).map(g=>g.column+112),courseColumns*132);
      bounds={left,right,top:-half-80,bottom:bottom+(linked.length>courseLimit?40:0)};
    }
    const relatedCourses=courses.filter(c=>c.skills.includes(focus));
    scene.innerHTML=`<svg class="wires" aria-hidden="true" width="1" height="1">${paths.join('')}</svg>`+nodes.join('');
    for(const item of scene.querySelectorAll('.foundation a,.forward a')){
      const name=item.textContent;
      const detail=document.createElement('small');
      detail.className='zoom-detail';
      detail.textContent=courses.filter(c=>c.skills.includes(name)).length+' courses';
      item.append(detail);
    }
    const central=scene.querySelector('.node');
    central.insertAdjacentHTML('beforeend',`<span class="zoom-detail">${relatedCourses.length} courses · ${children(focus).length} next topics</span>`);
    fit();
    releaseGuide=attachGuide(stage,scene,focus,fit);
  }
  let baseScale=1;
  function move(){
    scene.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
    const ratio=scale/baseScale;
    stage.classList.toggle('close-up',ratio>1.1);
    for(const el of scene.querySelectorAll('[data-level]')){
      const tier=Number(el.dataset.level);
      const opacity=tier===1?1:Math.max(0,Math.min(1,(1-ratio-(tier-2)*.26)*5));
      el.style.opacity=opacity;
      el.style.pointerEvents=opacity<.35?'none':'';
      if(el.classList.contains('map-piece')) el.inert=opacity<.35;
    }
    output.textContent=Math.round(scale*100)+'%';
  }
  function fit(){
    scale=Math.min(1.25,(stage.clientWidth-32)/(bounds.right-bounds.left),(stage.clientHeight-32)/(bounds.bottom-bounds.top));
    scale=Math.max(.18,scale);
    baseScale=scale;
    x=(stage.clientWidth-(bounds.left+bounds.right)*scale)/2;
    y=(stage.clientHeight-(bounds.top+bounds.bottom)*scale)/2;
    move();
  }
  function zoom(ratio,px=stage.clientWidth/2,py=stage.clientHeight/2){
    const next=Math.max(.15,Math.min(3,scale*ratio));
    x=px+(x-px)*next/scale;
    y=py+(y-py)*next/scale;
    scale=next;
    move();
  }
  function toggle(){
    settings.expanded=host.classList.toggle('expanded');
    reflectExpansion();
    expand.focus();
    draw();
  }
  function reflectExpansion(){
    const full=settings.expanded;
    expand.innerHTML=icon(full?'close':'expand');
    expand.title=full?'Exit expanded view':'Expand map';
    expand.setAttribute('aria-label',expand.title);
  }
  reflectExpansion();
  expand.onclick=toggle;
  host.onkeydown=e=>{
    if(e.key==='Escape'&&host.classList.contains('expanded'))toggle();
    if(e.key==='Tab'&&host.classList.contains('expanded')){
      const last=host.querySelector('[data-reset]');
      if(e.shiftKey&&e.target===search){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&e.target===last){e.preventDefault();search.focus()}
    }
  };
  host.querySelector('[data-action=plus]').onclick=()=>zoom(1.25);
  host.querySelector('[data-action=minus]').onclick=()=>zoom(.8);
  host.querySelector('[data-action=fit]').onclick=fit;
  host.querySelector('[data-reset]').onclick=e=>{
    e.preventDefault();scale=1;x=stage.clientWidth/2;y=stage.clientHeight/2;move();
  };
  showCourses.onchange=()=>{

    settings.courses=showCourses.checked;
    offsets.clear();
    draw();
  };
  stage.onkeydown=e=>{
    const directions={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]};
    if(e.key in directions){
      e.preventDefault();const [dx,dy]=directions[e.key];x+=dx;y+=dy;move();
    }else if(e.key==='+'||e.key==='=')zoom(1.25);
    else if(e.key==='-')zoom(.8);
    else if(e.key==='0')fit();
  };
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    const box=stage.getBoundingClientRect();
    zoom(Math.exp(-Math.max(-150,Math.min(150,e.deltaY))*.002),e.clientX-box.left,e.clientY-box.top);
  },{passive:false});
  const fingers=new Map();
  let dragged=false;
  function gesture(){
    const [a,b=a]=fingers.values();
    return {cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  stage.ondragstart=e=>e.preventDefault();
  stage.onpointerdown=e=>{
    if(e.button!==0)return;
    if(!fingers.size)dragged=false;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    e.target.setPointerCapture(e.pointerId);
    stage.classList.add('panning');
  };
  stage.onpointermove=e=>{
    const start=fingers.get(e.pointerId);
    if(!start)return;
    if(!dragged&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<4)return;
    dragged=true;
    const before=gesture();
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const after=gesture();
    x+=after.cx-before.cx;y+=after.cy-before.cy;
    const box=stage.getBoundingClientRect();
    if(before.d&&after.d)zoom(after.d/before.d,after.cx-box.left,after.cy-box.top);
    else move();
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    fingers.delete(e.pointerId);
    if(!fingers.size)stage.classList.remove('panning');
  };
  const walkClick=host.querySelector('#walk-click');
  walkClick.setAttribute('aria-pressed',Boolean(settings.walk));
  walkClick.onclick=()=>{
    settings.walk=!settings.walk;
    walkClick.setAttribute('aria-pressed',settings.walk);
  };
  stage.onclick=e=>{
    if(dragged&&e.detail){e.preventDefault();return}
    const skill=e.target.closest('.map-piece[data-level="1"] a[href^="#map/"]');
    if(settings.walk && skill && !e.ctrlKey && !e.metaKey && !e.shiftKey){
      e.preventDefault();
      startGuide([focus,decodeURIComponent(skill.hash.slice(5))]);
      return;
    }
    const button=e.target.closest('[data-next]');
    if(button){
      offsets.set(button.dataset.key,Number(button.dataset.next));
      draw();
    }
  };
  draw();

  const observer=new ResizeObserver(()=>{
    if(narrow!==(stage.clientWidth<620)) {
      offsets.clear();
      draw();
    } else fit();
  });
  observer.observe(stage);
  return ()=>{
    if(!location.hash.startsWith('#map')) settings.expanded=false;
    releaseGuide?.();
    observer.disconnect();
  };
}
