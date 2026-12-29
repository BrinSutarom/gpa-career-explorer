// Targets are live elements. A new render invalidates the tour instead of reusing stale coordinates.
let active, lastFocus;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const view = document.querySelector('#view');
const targetSelector = '.compare,.metric,.job-evidence li,.review-row,.electives label,dl .pair';
view.addEventListener('click', event => {
  const el = event.target.closest(targetSelector);
  if (el) lastFocus = el;
}, true);
export function focused(selector) {
  return lastFocus?.isConnected && lastFocus.matches(selector) ? lastFocus : null;
}
export function stopExplanation() {
  active?.();
}
window.addEventListener('hashchange', stopExplanation);

export function explain(steps) {
  stopExplanation();
  if (!steps.length || steps.some(step => !step.target?.isConnected)) return;
  const pet = document.querySelector('#pet');
  const panel = document.createElement('div');
  panel.className = 'atlas-note';
  panel.innerHTML = `<div class="note-head"><strong></strong><span></span><button aria-label="Close explanation">×</button></div>
    <div role="status"></div><div class="note-actions"><button>Back</button><button>Pause</button><button>Next</button></div>`;
  const guide = document.createElement('div');
  guide.className = 'screen-guide';
  guide.append(pet.querySelector('img').cloneNode());
  document.body.append(panel,guide);
  document.body.classList.add('explaining');
  panel.querySelector('strong').textContent = pet.dataset.name;
  const [close,back,pause,next] = panel.querySelectorAll('button');
  let index = 0, timer, frame, landing, target, paused = reduced.matches;
  let origin = {x:innerWidth-78,y:innerHeight-78};
  const clamp = (value,min,max) => Math.max(min,Math.min(value,max));

  function position() {
    if (!target.isConnected || !target.getClientRects().length) return finish();
    const box = target.getBoundingClientRect();
    const height = panel.offsetHeight, width = panel.offsetWidth;
    const below = box.bottom + height + 76 < innerHeight || box.top < height + 76;
    const x = clamp(box.left + box.width/2 - 28,8,innerWidth-64);
    const y = clamp(below ? box.bottom+5 : box.top-61,5,innerHeight-61);
    panel.style.left = clamp(x+28-width/2,8,innerWidth-width-8)+'px';
    panel.style.top = clamp(below ? y+58 : y-height-3,8,innerHeight-height-8)+'px';
    guide.style.transform = 'translate('+x+'px,'+y+'px)';
    guide.classList.toggle('left',x<origin.x);
    origin = {x,y};
  }
  function schedule() {
    clearTimeout(timer);
    if (!paused && index < steps.length-1) timer = setTimeout(()=>show(index+1),5800);
  }
  function show(i) {
    clearTimeout(landing);
    cancelAnimationFrame(frame);
    target?.classList.remove('atlas-focus');
    index=i;
    target=steps[i].target;
    if (!target.isConnected) return finish();
    target.classList.add('atlas-focus');
    panel.querySelector('span').textContent=(i+1)+' / '+steps.length;
    panel.querySelector('[role=status]').textContent=steps[i].text;
    back.disabled=i===0;
    pause.hidden=reduced.matches || i===steps.length-1;
    pause.textContent=paused?'Resume':'Pause';
    next.textContent=i===steps.length-1?'Done':'Next';
    panel.classList.add('moving');
    const box=target.getBoundingClientRect();
    if(box.top<100 || box.bottom>innerHeight-180)
      target.scrollIntoView({block:'center',behavior:'instant'});
    guide.classList.add('moving');
    frame=requestAnimationFrame(()=>{
      position();
      landing=setTimeout(()=>{
        panel.classList.remove('moving');
        guide.classList.remove('moving');
      },reduced.matches?0:660);
    });
    schedule();
  }
  function finish() {
    clearTimeout(timer);
    clearTimeout(landing);
    cancelAnimationFrame(frame);
    target?.classList.remove('atlas-focus');
    panel.remove();
    guide.remove();
    observer.disconnect();
    document.body.classList.remove('explaining');
    window.removeEventListener('resize',position);
    window.removeEventListener('scroll',position,true);
    document.removeEventListener('keydown',escape);
    active=undefined;
  }
  function escape(e) { if(e.key==='Escape') finish(); }
  const observer = new MutationObserver(()=>{ if(!target.isConnected)finish(); });
  observer.observe(view,{childList:true,subtree:true});
  close.onclick=finish;
  back.onclick=()=>show(index-1);
  next.onclick=()=>index===steps.length-1?finish():show(index+1);
  pause.onclick=()=>{
    paused=!paused;
    pause.textContent=paused?'Resume':'Pause';
    schedule();
  };
  active=finish;
  document.addEventListener('keydown',escape);
  window.addEventListener('resize',position);
  window.addEventListener('scroll',position,true);
  guide.style.transform='translate('+origin.x+'px,'+origin.y+'px)';
  guide.getBoundingClientRect();
  show(0);
}

const comparisons = new WeakMap();
export function bindComparison(row,role,known,selected,courses) {
  const selectedCourses=courses.filter(c=>selected.has(c.id));
  const added=new Set(selectedCourses.flatMap(c=>c.skills));
  const weights=role.weights.filter(([name])=>known.has(name)||added.has(name));
  const total=weights.reduce((sum,[,n])=>sum+n,0);
  const gains=weights.filter(([name])=>!known.has(name));
  const count=gains.reduce((sum,[,n])=>sum+n,0);
  const button=row.querySelector('button');
  const steps=(requestedSkill)=>{
    view.querySelector('.atlas-proof')?.remove();
    const proof=document.createElement('div');
    proof.className='atlas-proof';
    row.after(proof);
    const tour=[{target:button,text:role.name+' · '+button.textContent+' วัดสัดส่วนทักษะที่ครอบคลุมตามความถี่ในประกาศงาน'}];
    function add(label,text) {
      const target=document.createElement('p');
      target.textContent=label;
      proof.append(target);
      tour.push({target,text});
    }
    const contributors=selectedCourses.filter(c=>gains.some(([s])=>c.skills.includes(s)));
    if(contributors.length){
      add(contributors.map(c=>c.id+' · '+c.name).join(' / '),'วิชาที่เลือกเพิ่มความครอบคลุม '+count+' รายการ ทักษะซ้ำในประกาศเดียวกันนับครั้งเดียว');
    }else{
      add(selectedCourses.length?'No additional coverage':'No electives selected',selectedCourses.length?'วิชาที่เลือกไม่มีทักษะใหม่ที่พบในงานสายนี้ ลองดูหัวข้อที่ยังขาด':'ลองเลือกวิชาใน Try electives เพื่อดูว่าตัวเลขเปลี่ยนอย่างไร');
    }
    const evidenceSkills=gains.length?gains:weights;
    if(evidenceSkills.length){
      add(evidenceSkills.map(([s,n])=>s+' × '+n).join('   ·   '),gains.length?'ทักษะใหม่แต่ละตัวมีน้ำหนักตามจำนวนประกาศที่พูดถึง':'หัวข้อเหล่านี้อยู่ในพื้นฐานเดิมของคุณแล้ว');
      const skill=evidenceSkills.find(([s])=>s===requestedSkill)?.[0] || evidenceSkills.find(([s])=>s==='Backtesting')?.[0] || evidenceSkills[0][0];
      const job=role.jobs.find(j=>j.values.skill.includes(skill));
      const hit=job?.skills.find(s=>s.name===skill)?.evidence[0];
      if(hit){
        add('“'+hit.quote+'”',skill+' · นี่คือหนึ่งประโยคที่ใช้ในการนับจาก '+job.id);
        const link=document.createElement('a');
        link.href='#opening/'+encodeURIComponent(job.id);
        link.textContent='Open original posting ↗';
        proof.lastChild.append(' ',link);
      }
    }
    const percent=role.total?Math.round(100*total/role.total):0;
    add('('+ (total-count)+' + '+count+') ÷ '+role.total+' × 100 ≈ '+percent+'%','พื้นฐานเดิม '+(total-count)+' รวมกับส่วนที่เพิ่ม '+count+' แล้วหารด้วยจำนวนครั้งที่พบทักษะทั้งหมด');
    tour.push({target:button,text:total+' ÷ '+role.total+' × 100 ≈ '+percent+'% ค่านี้วัดความครอบคลุมของหัวข้อ ไม่ใช่โอกาสได้งาน'});
    return tour;
  };
  comparisons.set(row,steps);
  button.onclick=()=>{
    const tour=steps();
    window.dispatchEvent(new CustomEvent('atlas-explanation',{detail:tour.map(step=>step.text)}));
    explain(tour);
  };
}

export function screenSteps(question,named) {
  const all=selector=>[...view.querySelectorAll(selector)];
  const step=(target,text)=>({target,text});
  const requested=/เซฟ|บันทึก|save|compare|difference|suggest|วิธี|ยังไง|ทำอะไร|ย้าย|เลือกยังไง|filter|what does|gap|อธิบาย|เลข|คะแนน|ทำไม|มาจาก|คิดยังไง|หลักฐาน|ตรงไหน|ดูหน่อย|ชี้|คำนวณ|เท่าไร|ผิด|เพิ่ม|ไม่ขึ้น|ไม่เจอ|แถวไหน|ขาด|ต่าง|explain|evidence|show me|why|where|how|score|%/i.test(question);
  if(!requested)return;
  const rows=all('.compare');
  if(rows.length){
    const role=rows.find(r=>question.toLowerCase().includes(r.querySelector('a').textContent.toLowerCase()));
    const percent=question.match(/\d+%/)?.[0];
    const matches=rows.filter(r=>r.querySelector('button').textContent.split(' → ').includes(percent));
    const selected=focused('.compare');
    if(percent && !matches.length)return [step(rows[0],'ไม่พบ '+percent+' ในผลปัจจุบัน กดเปอร์เซ็นต์ที่ต้องการเพื่อดูวิธีคำนวณ')];
    if(!role && matches.length>1 && !matches.includes(selected)){
      return [step(matches[0],'มีหลายอาชีพที่แสดง '+percent+' กดตัวเลขในแถวที่ต้องการให้ช่วยอธิบาย')];
    }
    const row=role || (matches.length===1?matches[0]:selected) || rows[0];
    if(/ขาด|gap/.test(question)){
      const gap=view.querySelector('.remaining');
      return [step(gap,gap.textContent)];
    }
    if(/ต่าง|compare|difference/.test(question)){
      return rows.map(r=>step(r.querySelector('button'),r.querySelector('a').textContent+' · '+r.querySelector('button').textContent+' คำนวณจากประกาศของสายงานนี้โดยเฉพาะ'));
    }
    if(/เซฟ|บันทึก|save/.test(question))return [step(view.querySelector('#commit-plan'),'กดเพื่อบันทึกวิชาที่เลือกไว้ใน Planner')];
    if(/แนะนำ|suggest/.test(question))return [step(view.querySelector('#recommend'),'เลือกวิชาที่เพิ่มความครอบคลุมมากที่สุด แล้วคำนวณซ้ำอีกครั้งโดยตัดหัวข้อที่ซ้ำออก')];
    return comparisons.get(row)(named);
  }
  const count=view.querySelector('#jobs-count');
  if(count){
    const filter=view.querySelector('.jobs-filter-heading');
    const first=view.querySelector('#jobs-results h3 a');
    const terms=all('#jobs-facets input:checked').map(input=>input.value);
    const search=view.querySelector('#jobs-query').value;
    const criteria=[search,...terms].filter(Boolean).join(' · ');
    return [step(count,count.textContent+' · จำนวนประกาศจำลองที่ตรงกับเงื่อนไขตอนนี้'),
      step(filter,criteria?'เงื่อนไขที่ใช้ '+criteria.slice(0,90):'เลือกพื้นที่ ประเภทงาน หรือทักษะเพื่อจำกัดผลลัพธ์'),
      first?step(first,'เปิดประกาศนี้เพื่อดูประโยคต้นทางของแต่ละทักษะ'):step(view.querySelector('.jobs-reset'),'ลองลดเงื่อนไขแล้วค้นหาอีกครั้ง')];
  }
  const evidence=all('.job-evidence li');
  if(evidence.length && /เซฟ|บันทึก|save/.test(question)){
    return [step(view.querySelector('#save-posting'),'กดปุ่มนี้เพื่อเปลี่ยนสถานะรายการงานที่เก็บไว้')];
  }
  if(evidence.length){
    const match=named?evidence.find(el=>el.querySelector('a').textContent===named):focused('.job-evidence li')||evidence[0];
    if(!match)return [step(view.querySelector('.job-evidence h2'),'ระบบยังไม่พบข้อความตรงกับ '+named+' ในประกาศนี้')];
    const mark=match.querySelector('mark');
    return [step(match.querySelector('h3'), 'ทักษะที่จับคู่ได้คือ '+match.querySelector('a').textContent),
      step(mark,'คำว่า “'+mark.textContent+'” อยู่ในส่วน '+mark.closest('figure').querySelector('figcaption').textContent),
      step(mark.closest('blockquote'),'อ่านประโยคเต็มเพื่อดูว่านายจ้างใช้ทักษะนี้อย่างไร')];
  }
  const metrics=all('.metric');
  if(metrics.length){
    const match=metrics.find(m=>m.querySelector('a').textContent===named);
    if(named&&!match)return [step(view.querySelector('h1'),'ไม่พบ '+named+' ในรายการทักษะของอาชีพนี้')];
    const metric=match||focused('.metric')||metrics[0];
    const progress=metric.querySelector('progress');
    return [step(metric.querySelector('a'),'ดูจำนวนประกาศที่กล่าวถึง '+metric.querySelector('a').textContent),
      step(progress,progress.value+' จาก '+progress.max+' ประกาศ หรือประมาณ '+Math.round(progress.value*100/progress.max)+'%'),
      step(metric.querySelectorAll('a')[1],'เปิดรายการนี้เพื่ออ่านหลักฐานรายประกาศ')];
  }
  const decision=view.querySelector('#decision');
  if(decision){
    const details=all('#decision p').filter(p=>/^(Calculation|Decision)/.test(p.textContent));
    if(details.length)return [step(decision.querySelector('h2'),'ได้หนึ่งคะแนนต่อคำตอบที่ถูกในส่วนคำนวณและส่วนตัดสินใจ'),
      ...details.map(p=>step(p,p.innerText))];
    const facts=all('.split dl .pair');
    const clicked=focused('dl .pair');
    if(clicked)facts.unshift(...facts.splice(facts.indexOf(clicked),1));
    return [...facts.map(el=>step(el,el.innerText.replaceAll('\n',' · '))),
      step(decision.querySelector('p')||decision.querySelector('h2'),decision.querySelector('p')?.innerText||'เลือกประเด็นที่ต้องตรวจสอบก่อน')];
  }
  const review=all('.review-row');
  if(review.length){
    const row=focused('.review-row')||review.find(r=>!r.querySelector('input').checked)||review[0];
    return [step(row.querySelector('select'),'ตรวจรหัสและชื่อวิชาที่ระบบเสนอ หากไม่ตรงให้เลือกวิชาที่ถูกต้อง'),
      step(row.querySelector('label'),'ยืนยันเฉพาะวิชาที่เรียนจบแล้ว วิชาที่ถอนหรือกำลังเรียนควรเว้นไว้')];
  }

  const page=location.hash.slice(1).split('/')[0].split('?')[0];
  const pick=selector=>view.querySelector(selector);
  if(page==='import')return [step(pick('#sample'),'ลองใช้ตัวอย่างเพื่อดูขั้นตอนตรวจรายวิชา'),
    step(pick('#parse'),'หลังวางข้อความ กด Review courses แล้วตรวจสถานะก่อนบันทึก')];
  if(page==='plan'){
    const move=pick('[data-move]');
    return [step(pick('#target'),'อาชีพที่เลือกจะใช้เป็นเป้าหมายในการเปรียบเทียบ'),
      move?step(move,'กดตรงนี้เพื่อย้ายวิชาไปอีกเทอม'):step(pick('a[href^="#whatif"]'),'ลองเลือกวิชาแล้วกด Save to planner เพื่อเติมแผนการเรียน'),
      step(pick('a[href^="#sim/"]'),'ลองโจทย์จำลองเพื่อฝึกทักษะในแผน')];
  }
  if(page==='course')return [step(pick('h1'),'รายวิชานี้เชื่อมกับหัวข้อในแผนที่'),
    step(pick('a[href^="#map/"]'),'เปิดดูพื้นฐานและทักษะที่ต่อยอดได้'),
    step(pick('a[href="#whatif"]'),'ทดลองว่าวิชานี้เพิ่มความครอบคลุมให้สายงานใด')];
  if(page==='practice')return [step(pick('#quiz h3')||pick('#quiz a'),'ฝึกจับคู่ข้อความในประกาศกับทักษะ'),
    step(pick('a[href="#plan"]'),'ดูผลการฝึกจำลองย้อนหลังในแผนการเรียน')];
  if(pick('#careers'))return [step(pick('input[type=search]'),'พิมพ์ทักษะหรือหน้าที่ที่สนใจ เช่น Python'),
    step(pick('select'),'เลือกสายงานเพื่อจำกัดรายชื่ออาชีพ'),step(pick('#careers h2'),'เปิดอาชีพเพื่อดูสัดส่วนทักษะจากประกาศจำลอง')];
}
