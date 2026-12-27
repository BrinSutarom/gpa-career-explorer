const view=document.querySelector('#view');
const nav=document.querySelector('#nav');
const clean=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let state=JSON.parse(localStorage.getItem('gpa-v2')||'{"plan":[],"record":{},"interest":""}');
let draft={},search='',family='',tab='role',limit=20,importType='Transcript';
const save=()=>localStorage.setItem('gpa-v2',JSON.stringify(state));
const link=(page,label)=>'<a href="#'+page+'">'+clean(label)+'</a>';
const item=(url,name,description,extra='')=>'<div class="item"><div>'+link(url,name)+'<div class="meta">'+clean(description)+'</div></div>'+extra+'</div>';
const listing=html=>'<div class="rows">'+(html||'<div class="item">ยังไม่มีรายการที่ตรงกัน</div>')+'</div>';
const subject=i=>item('topic/'+i,topics[i][0],topics[i][1]);
const roleRow=i=>item('role/'+i,roles[i][0],roles[i][3],'<small>'+families[roles[i][1]]+'</small>');
const related=i=>roles.map((r,k)=>r[2].includes(i)?k:-1).filter(k=>k>=0);
const titles={explore:'สำรวจสายงานและวิชา',import:'ประวัติการเรียน',jobs:'Job Portal',plan:'แผนของฉัน'};
let drawVersion = 0;
function draw(){
 const version = ++drawVersion;
 const [path, query = ''] = location.hash.slice(1).split('?');
 const [page='explore',arg='']=path.split('/');const p=page||'explore',i=Number(arg);
 nav.innerHTML=Object.entries(titles).map(([k,v])=>'<a class="'+((['role','topic'].includes(p)?'explore':p==='opening'?'jobs':p)===k?'active':'')+'" href="#'+k+'">'+v+'</a>').join('')+'<a href="recruitment.html">ข้อสอบและนัดโค้ช ↗</a>';
 if(p==='role'&&roles[i]){const r=roles[i];view.innerHTML=link('explore','‹ สำรวจ')+'<p>'+families[r[1]]+'</p><h1>'+r[0]+'</h1><p>'+r[3]+'</p><h2>วิชาและทักษะที่ใช้</h2>'+listing(r[2].map(subject).join(''))+'<p>'+link('jobs/r'+i,'ดูงานสำหรับตำแหน่งนี้ →')+'</p>';return}
 if(p==='topic'&&topics[i]){const t=topics[i],next=topics.map((n,k)=>n[2]?.includes(i)?k:-1).filter(k=>k>=0);
 view.innerHTML=link('explore','‹ สำรวจ')+'<h1>'+t[0]+'</h1><p>'+t[1]+'</p><button class="primary" id="keep">'+(state.plan.includes(i)?'นำออกจากแผน':'เพิ่มในแผนของฉัน')+'</button><div class="cols"><div><h2>พื้นฐานที่แนะนำ</h2>'+listing((t[2]||[]).map(subject).join('')||'<div class="item">เริ่มจากวิชานี้ได้</div>')+'</div><div><h2>เรียนอะไรต่อได้บ้าง</h2>'+listing(next.map(subject).join('')||'<div class="item">ลองประยุกต์ผ่านงานที่เกี่ยวข้องด้านล่าง</div>')+'</div></div><h2>อาชีพที่ใช้ความรู้นี้</h2>'+listing(related(i).map(roleRow).join(''))+'<p>'+link('jobs/t'+i,'ดูประกาศงานที่เกี่ยวข้อง →')+'</p>';document.querySelector('#keep').onclick=()=>{state.plan=state.plan.includes(i)?state.plan.filter(k=>k!==i):[...state.plan,i];save();draw()};return}
 if(p==='plan'){view.innerHTML='<h1>แผนของฉัน</h1><p>วิชาที่บันทึกไว้เรียนต่อ</p>'+listing(state.plan.map(subject).join(''))+'<p>'+link('explore','ค้นหาวิชาเพิ่มเติม')+'</p>';return}
 if(p==='legacy-import'){importScreen();return}
 if ((p === 'jobs' && !arg) || (p === 'opening' && arg.startsWith('SIM-JOB-'))) {
   const isCurrent = () => version === drawVersion;
   view.innerHTML = '<p lang="en" role="status">Loading job postings…</p>';
   import('./job-portal.mjs')
     .then(({ showJobPortal }) => {
       if (isCurrent()) return showJobPortal({view, id: arg, query, escape: clean, isCurrent});
     })
     .catch(error => {
       console.error('Could not open the Job Portal', error);
       if (isCurrent()) view.innerHTML = '<p lang="en" role="alert">Unable to open the Job Portal. Reload the page to try again.</p>';
     });
   return;
 }
 if(p==='opening'&&jobs[i-1]){opening(jobs[i-1]);return}
 if(p==='jobs'){legacyJobScreen(arg);return}
 view.innerHTML='<h1>สำรวจสายงานและวิชา</h1><p>ค้นพบเส้นทางในสายการเงินและการลงทุน</p><div class="tabs"><button id="rolesTab">เริ่มจากสายงาน</button><button id="topicsTab">เริ่มจากวิชา</button>'+link('import','เริ่มจากวิชาที่ฉันเรียนมา →')+'</div><div class="tools"><input id="query" aria-label="ค้นหา" placeholder="ค้นหาอาชีพ วิชา หรือทักษะ" value="'+clean(search)+'"><select id="family" aria-label="กลุ่มสายงาน"><option value="">ทุกกลุ่มสายงาน</option>'+families.map((s,i)=>'<option value="'+i+'" '+(family===String(i)?'selected':'')+'>'+s+'</option>').join('')+'</select></div><div id="results"></div>';
 const results=()=>{const q=search.toLowerCase().trim();const roleIds=roles.map((_,i)=>i).filter(i=>family===''||roles[i][1]===Number(family));let rr=roleIds.filter(i=>roles[i].slice(0,1).join().toLowerCase().includes(q));let tt=topics.map((_,i)=>i).filter(i=>(family===''||related(i).some(k=>roleIds.includes(k)))&&[topics[i][0],...(aliases[topics[i][0]]||[])].join(' ').toLowerCase().includes(q));document.querySelector('#results').innerHTML=(tab==='role'||q?'<h2>สายงาน ('+rr.length+')</h2>'+listing(rr.map(roleRow).join('')):'')+(tab==='topic'||q?'<h2>วิชา ('+tt.length+')</h2>'+listing(tt.map(subject).join('')):'')};
 for(const [id,v] of [['rolesTab','role'],['topicsTab','topic']]){const b=document.getElementById(id);b.classList.toggle('selected',tab===v);b.onclick=()=>{tab=v;draw()}}
 document.querySelector('#query').oninput=e=>{search=e.target.value;results()};document.querySelector('#family').onchange=e=>{family=e.target.value;results()};results()
}
function legacyJobScreen(arg){const filter=arg.slice(0,1),i=Number(arg.slice(1));view.innerHTML='<h1>งานและฝึกงาน</h1><p>ประกาศจำลอง · '+(filter==='r'&&roles[i]?roles[i][0]:filter==='t'&&topics[i]?topics[i][0]:'ทุกสายงาน')+'</p><div class="tools"><input id="jq" placeholder="ค้นหาบริษัท ตำแหน่ง เมือง" aria-label="ค้นหางาน">'+link('jobs/legacy','ทุกตำแหน่ง')+'</div><div id="jl"></div>';function refresh(){const q=document.querySelector('#jq').value.toLowerCase(),rows=jobs.filter(j=>(filter==='r'?j.r===i:filter==='t'?roles[j.r][2].includes(i):true)&&[j.firm,roles[j.r][0],j.city,j.type].join(' ').toLowerCase().includes(q));document.querySelector('#jl').innerHTML='<p>'+rows.length+' ตำแหน่ง</p>'+listing(rows.slice(0,limit).map(j=>item('opening/'+j.id,roles[j.r][0],j.firm+' · '+j.city+' · '+j.type,'<small>#'+j.id+'</small>')).join(''))+(rows.length>limit?'<button id="more">แสดงเพิ่ม</button>':'');if(rows.length>limit)document.querySelector('#more').onclick=()=>{limit+=20;refresh()}}document.querySelector('#jq').oninput=()=>{limit=20;refresh()};refresh()}
const statuses=['เรียนแล้ว','กำลังเรียน','อยู่ในหลักสูตร'];
function detect(text){const normalized=text.toLowerCase().replace(/\s+/g,' ');return topics.flatMap((t,i)=>[t[0],...(aliases[t[0]]||[])].some(n=>normalized.includes(n.toLowerCase()))?[i]:[])}
async function readFile(f){if(f.size>12*1024*1024)throw Error('ไฟล์ใหญ่เกิน 12 MB');if(!f.name.toLowerCase().endsWith('.pdf'))return f.text();pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;try{let pages=[];for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);pages.push((await page.getTextContent()).items.map(x=>x.str).join(' '))}return pages.join('\n')}finally{await pdf.destroy()}}
function importScreen(){
 view.innerHTML='<h1>ประวัติการเรียน</h1><p>นำรายวิชามาค้นหางานที่เกี่ยวข้อง ไฟล์ประมวลผลบนเครื่อง บันทึกเฉพาะหัวข้อและสถานะที่คุณยืนยัน</p><div class="panel"><label>ประเภทเอกสาร <select id="kind"><option>Transcript</option><option>Curriculum</option></select></label><label>เลือกไฟล์ PDF ที่มีข้อความ, TXT หรือ CSV <input type="file" id="file" accept=".pdf,.txt,.csv"></label><label>หรือวางชื่อวิชา<textarea id="paste" placeholder="Portfolio Theory, Statistics, Python"></textarea></label><div class="tools"><button id="scan" class="primary">ค้นหาวิชาจากข้อความ</button><button id="sample">ลองตัวอย่าง</button></div><p id="notice" role="status"></p></div><h2>ตรวจรายการก่อนบันทึก</h2><div id="review"></div><label>เพิ่มหัวข้อด้วยตนเอง <select id="manual"><option value="">เลือกวิชา</option>'+topics.map((t,i)=>'<option value="'+i+'">'+t[0]+'</option>').join('')+'</select></label><label>งานที่สนใจ <select id="interest"><option value="">สำรวจทุกกลุ่ม</option>'+families.map((f,i)=>'<option value="'+i+'">'+f+'</option>').join('')+'</select></label><div class="tools"><button id="commit" class="primary">บันทึกและดูสายงาน</button><button id="erase">ลบประวัติที่บันทึก</button></div><div id="match"></div>';
 const el=id=>document.getElementById(id);el('kind').value=importType;el('interest').value=state.interest;
 function review(){el('review').innerHTML=listing(Object.entries(draft).map(([i,s])=>'<div class="item"><b>'+topics[i][0]+'</b><div><select aria-label="สถานะ '+topics[i][0]+'" data-status="'+i+'">'+statuses.map(k=>'<option '+(k===s?'selected':'')+'>'+k+'</option>').join('')+'</select> <button data-remove="'+i+'">ลบ</button></div></div>').join(''));el('review').querySelectorAll('[data-status]').forEach(e=>e.onchange=()=>draft[e.dataset.status]=e.value);el('review').querySelectorAll('[data-remove]').forEach(e=>e.onclick=()=>{delete draft[e.dataset.remove];review()})}
 function parse(value){const ids=detect(value);ids.forEach(i=>draft[i]??=importType==='Curriculum'?statuses[2]:statuses[0]);el('notice').textContent=ids.length?'พบ '+ids.length+' หัวข้อที่จับคู่ได้ ตรวจวิชาและสถานะด้านล่างก่อนบันทึก':'ไม่พบชื่อที่ตรงกัน ลองเพิ่มหัวข้อด้วยตนเอง หรือวางชื่อภาษาอังกฤษ';review()}
 el('kind').onchange=e=>importType=e.target.value;el('file').onchange=async e=>{try{const file=e.target.files[0];if(file)parse(await readFile(file))}catch{el('notice').textContent='อ่านไฟล์ไม่ได้ ลอง PDF แบบข้อความที่ปลดล็อก ขนาดไม่เกิน 12 MB หรือวางรายวิชาแทน'}};
 el('sample').onclick=()=>{el('paste').value='Portfolio Theory, Statistics, Python';parse(el('paste').value)};el('scan').onclick=()=>parse(el('paste').value);el('manual').onchange=e=>{if(e.target.value!=='')draft[e.target.value]??=importType==='Curriculum'?statuses[2]:statuses[0];e.target.value='';review()};
 function match(){const entries=Object.entries(state.record);const ranked=roles.map((r,i)=>({i,done:r[2].filter(t=>state.record[t]===statuses[0]),taking:r[2].filter(t=>state.record[t]===statuses[1]),future:r[2].filter(t=>state.record[t]===statuses[2])})).filter(x=>x.done.length+x.taking.length+x.future.length>0&&(state.interest===''||roles[x.i][1]===Number(state.interest))).sort((a,b)=>b.done.length-a.done.length||b.taking.length-a.taking.length||b.future.length-a.future.length);el('match').innerHTML=entries.length?'<h2>สายงานที่ต่อยอดได้</h2>'+listing(ranked.map(x=>item('role/'+x.i,roles[x.i][0],[[x.done,'เรียนแล้ว'],[x.taking,'กำลังเรียน'],[x.future,'วิชาที่มีให้เลือก']].filter(([ids])=>ids.length).map(([ids,label])=>label+' · '+ids.map(i=>topics[i][0]).join(', ')).join(' / '))).join('')):''}
 draft={...state.record};el('commit').onclick=()=>{state.record={...draft};state.interest=el('interest').value;save();match();el('match').scrollIntoView()};el('erase').onclick=()=>{if(confirm('ลบประวัติการเรียนในอุปกรณ์นี้?')){state.record={};state.interest='';save();importScreen()}};review();match()
}

function opening(j){
 const r=roles[j.r],key='gpa-test-'+j.id,prior=localStorage.getItem(key);
 view.innerHTML=link('jobs/r'+j.r,'‹ งานในสายนี้')+'<p>'+j.firm+' · '+j.city+'</p><h1>'+r[0]+'</h1><p>'+r[3]+'</p><small>'+j.type+' · Intake 2027 · #'+j.id+' · ประกาศจำลอง</small><h2>ความรู้ที่ใช้ในงาน</h2>'+listing(r[2].map(subject).join(''))+'<h2>แบบประเมินจำลอง</h2><div id="test" class="panel"></div>';
 const box=document.getElementById('test');function result(score){const cohort=applications.filter(a=>a.job===j.id&&a.score!==null).map(a=>a.score);cohort.push(score);const n=cohort.length,p=Math.round(100*(cohort.filter(v=>v<score).length+cohort.filter(v=>v===score).length/2)/n);box.innerHTML='<b>คะแนนครั้งแรก '+score+'/3</b><p>'+(n>=30?'Percentile '+p:'รอผลครบ 30 คนก่อนแสดงอันดับ')+' · '+n+' คน · ประกาศ #'+j.id+' · รอบ 2027 · ชุด v1</p><small>กลุ่มเปรียบเทียบจำลอง</small>'}
 if(prior!==null){result(Number(prior));return}
 box.innerHTML='<p>เลือกหัวข้อความรู้ที่ตรงกับงานแต่ละข้อ · ทดลองครั้งแรกต่อประกาศบนอุปกรณ์นี้</p><form id="attempt">'+r[2].slice(0,3).map((k,n)=>'<label>'+topics[k][1]+'<br><select name="q'+n+'" required><option value="">เลือกหัวข้อ</option>'+[k,(k+7)%topics.length,(k+13)%topics.length].sort((a,b)=>a-b).map(v=>'<option value="'+v+'">'+topics[v][0]+'</option>').join('')+'</select></label>').join('')+'<button class="primary">ส่งคำตอบ</button></form>';document.getElementById('attempt').onsubmit=e=>{e.preventDefault();const fields=new FormData(e.target),score=r[2].slice(0,3).filter((k,n)=>Number(fields.get('q'+n))===k).length;localStorage.setItem(key,String(score));result(score)}
}
