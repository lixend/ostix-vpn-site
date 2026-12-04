export const TRIAL_HOURS = 55;
export const TRIAL_SECONDS = TRIAL_HOURS * 3600;
export const TRIAL_MS = TRIAL_SECONDS * 1000;
export const TRIAL_LABEL = TRIAL_HOURS + ' часов';
export const PLANS_URL = 'https://ostixvpn.com/web/#plans';
export const WARNINGS = Object.freeze([
  Object.freeze({id:'10h', usedSeconds:162000, text:'Ваш пробный период закончится через 10 часов. Не забудьте оформить подписку, чтобы оставаться с нами! 🧡'}),
  Object.freeze({id:'5m', usedSeconds:197700, text:'До окончания пробного периода осталось всего 5 минут. Оформите подписку, чтобы сохранить доступ к OSTIX VPN! 🧡'}),
]);
export const freshTrial = () => ({remainingMs:TRIAL_MS,deadline:null,started:false,notices:[],paidEver:false});
const old4 = 4*3600*1000;
const old33 = 33*3600*1000;
const valid = n => typeof n==='number' && Number.isFinite(n);
export const paid = (subscription,now) => !!subscription && subscription.endsAt>now;
export function remaining(trial,now){
  return Math.max(0,Math.min(TRIAL_MS,trial.remainingMs,trial.deadline===null ? Infinity : trial.deadline-now));
}
export function normalizeTrial(trial,hours,now){
  if(!trial||!valid(trial.remainingMs)||trial.remainingMs<0||(trial.deadline!==null&&!valid(trial.deadline))||typeof trial.started!=='boolean')return freshTrial();
  const oldLimit=hours===33?old33:hours===4?old4:hours===undefined?(trial.remainingMs<=old4?old4:old33):TRIAL_MS;
  const left=Math.min(oldLimit,remaining(trial,now));
  const expired=left===0; // Do not reopen an expired legacy trial as a side effect of migration.
  const next=expired?0:TRIAL_MS-(oldLimit-left);
  return {...trial,remainingMs:next,deadline:trial.deadline===null||expired?null:now+next,
    notices:WARNINGS.map(w=>w.id).filter(id=>Array.isArray(trial.notices)&&trial.notices.includes(id)),paidEver:trial.paidEver===true};
}
export function advanceTrial(t,{type='tick',now,isPaid=false}){
  const left=remaining(t,now);
  const wasConnected=t.deadline!==null&&left>0;
  let notices=t.notices||[], paidEver=t.paidEver||isPaid;
  if(wasConnected&&!paidEver){
    for(const w of WARNINGS){
      if(TRIAL_MS-left>=w.usedSeconds*1000 && !notices.includes(w.id))notices=[...notices,w.id];
    }
  }
  let deadline=t.deadline;
  if(left===0||isPaid||type==='disconnect'||(type==='toggle'&&wasConnected))deadline=null;
  else if((type==='connect'||type==='toggle')&&!wasConnected)deadline=now+left;
  const started=t.started||deadline!==null;
  // Do not write localStorage every tick; the absolute deadline is authoritative for the local demo.
  const stored=deadline===t.deadline && deadline!==null?t.remainingMs:left;
  if(deadline===t.deadline&&stored===t.remainingMs&&started===t.started&&notices===t.notices&&paidEver===t.paidEver)return t;
  return {...t,remainingMs:stored,deadline,started,notices,paidEver};
}
export function telegramPayload(chatId,notice){
  if(!WARNINGS.includes(notice))throw new Error('Unknown trial notice');
  return {chat_id:chatId,text:notice.text,reply_markup:{inline_keyboard:[[{text:'Выбрать тариф',url:PLANS_URL}]]}};
}
