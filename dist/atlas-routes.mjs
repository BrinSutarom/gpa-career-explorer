import {children,parents} from './intelligence.mjs';
import {vocabulary} from './pathways.mjs';

export function mentionedSkills(question){
  const text=question.toLowerCase();
  const matches=[];
  for(const name of vocabulary){
    const word=name.toLowerCase();
    for(let i=text.indexOf(word);i>=0;i=text.indexOf(word,i+1)){
      if(/[a-z0-9]/.test(text[i-1]||'') || /[a-z0-9]/.test(text[i+word.length]||''))continue;
      matches.push({name,i,end:i+word.length});
    }
  }
  matches.sort((a,b)=>a.i-b.i||b.end-a.end);
  let end=0;
  const names=new Set();
  for(const match of matches){
    if(match.i<end)continue;
    names.add(match.name);
    end=match.end;
  }
  return [...names];
}

export function findPath(start,end,via){
  if(!vocabulary.includes(start)||!vocabulary.includes(end))return [];
  if(via && via!==start && via!==end){
    const first=findPath(start,via), second=findPath(via,end);
    if(first.length && second.length) return [...first,...second.slice(1)];
  }
  const forward=search(start,end,children);
  return forward.length?forward:search(start,end,parents);
}

function search(start,end,neighbors){
  const queue=[[start]], seen=new Set([start]);
  for(const path of queue){
    const last=path.at(-1);
    if(last===end)return path;
    for(const next of neighbors(last)){
      if(seen.has(next))continue;
      seen.add(next);
      queue.push([...path,next]);
    }
  }
  return [];
}

