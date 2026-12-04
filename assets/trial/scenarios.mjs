import {TRIAL_MS,WARNINGS,advanceTrial,freshTrial,remaining,telegramPayload} from './policy.mjs';

const result=document.querySelector('#outcome'),previews=document.querySelector('#previews');
const clock=(ms)=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
for(const button of document.querySelectorAll('[data-scenario]'))button.addEventListener('click',()=>{
 const key=button.dataset.scenario,start=1000;
 let t=advanceTrial(freshTrial(),{type:'connect',now:start}),now=start;
 if(key==='10h'||key==='5m'){
  if(key==='5m')t={...t,notices:['10h']};
  now+=WARNINGS.find(n=>n.id===key).usedSeconds*1000;
  t=advanceTrial(t,{now});t=advanceTrial(t,{now});
 }else if(key==='paid'){
  t=advanceTrial(t,{now:start+1000,isPaid:true});
  now+=TRIAL_MS-60000;
  t=advanceTrial(t,{now,isPaid:true});
 }else if(key==='paused'){
  t=advanceTrial(t,{type:'disconnect',now:start+3600000});
  now+=2*3600000;t=advanceTrial(t,{now});
 }else{
  now+=TRIAL_MS;t=advanceTrial(t,{now});
 }
 const notifications=t.notices.filter(id=>key!=='5m'||id==='5m');
 result.textContent='Остаток: '+clock(remaining(t,now))+'. Новых предупреждений: '+notifications.length+'.';
 previews.replaceChildren(...notifications.map(id=>{
  const n=telegramPayload('demo',WARNINGS.find(w=>w.id===id));
  const card=document.createElement('article');card.className='glass panel';
  const heading=document.createElement('h3');heading.textContent='Пример сообщения Telegram';
  const text=document.createElement('p');text.textContent=n.text;
  const link=document.createElement('a');link.textContent=n.reply_markup.inline_keyboard[0][0].text;
  link.href=n.reply_markup.inline_keyboard[0][0].url;link.className='secondary';
  card.append(heading,text,link);return card;
 }));
});
