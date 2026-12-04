import test from 'node:test';
import assert from 'node:assert/strict';
import {freshTrial,normalizeTrial,advanceTrial,remaining,paid,telegramPayload,WARNINGS,TRIAL_SECONDS} from '../assets/trial/policy.mjs';
import {readFileSync} from 'node:fs';

const h=3600000, start=1_000_000;
const connect=(t=freshTrial(),now=start)=>advanceTrial(t,{type:'connect',now});
const tick=(t,activeMs)=>advanceTrial(t,{now:start+activeMs});

test('one trial limit and exact boundaries',()=>{
 assert.equal(TRIAL_SECONDS,198000);
 let t=connect(),before=tick(t,162000000-1);
 assert.deepEqual(before.notices,[]);
 let first=tick(before,162000000);assert.deepEqual(first.notices,['10h']);
 assert.strictEqual(tick(first,162000001),first);
 assert.deepEqual(tick(first,197700000-1).notices,['10h']);
 let second=tick(first,197700000);assert.deepEqual(second.notices,['10h','5m']);
 assert.strictEqual(tick(second,197700001),second);
 assert.deepEqual(tick(normalizeTrial(JSON.parse(JSON.stringify(second)),55,start+197700001),197700002).notices,['10h','5m']);
});
test('idle, active, pause and resume use only connection time',()=>{
 const initial=freshTrial();assert.equal(remaining(initial,start+2*h),55*h);
 const t=connect(initial);assert.equal(remaining(t,start+2*h),53*h);
 const paused=advanceTrial(t,{type:'disconnect',now:start+2*h});
 assert.equal(remaining(paused,start+30*h),53*h);
 const resumed=connect(paused,start+30*h);
 assert.equal(remaining(resumed,start+31*h),52*h);
});
test('zero clamps, expires and cannot reconnect',()=>{
 let t=tick(connect(),55*h+10000);
 assert.equal(remaining(t,start+100*h),0);assert.equal(t.deadline,null);
 assert.strictEqual(connect(t,start+100*h),t);assert.deepEqual(t.notices,[]);
});
test('paid purchase suppresses future warnings and never resets used time',()=>{
 const t=tick(connect(),45*h);
 const p=advanceTrial(t,{now:start+46*h,isPaid:paid({endsAt:start+120*h},start+46*h)});
 assert.equal(p.remainingMs,9*h);assert.equal(p.deadline,null);assert.equal(p.paidEver,true);
 assert.deepEqual(tick(p,54*h).notices,['10h']);
 let again=connect(p,start+80*h);
 assert.deepEqual(advanceTrial(again,{now:start+89*h-1000}).notices,['10h']);
});
test('migration preserves consumed time for paused and running old trials',()=>{
 const record={remainingMs:31*h,deadline:null,started:true};
 assert.equal(normalizeTrial(record,33,start).remainingMs,53*h);
 const running=normalizeTrial({...record,deadline:start+28*h},33,start);
 assert.equal(running.remainingMs,50*h);assert.equal(running.deadline,start+50*h);
 assert.equal(normalizeTrial({...record,remainingMs:3*h},undefined,start).remainingMs,54*h);
});
test('migration does not reopen trials already expired, even with stale snapshot',()=>{
 const record={remainingMs:20*h,deadline:start-1,started:true};
 assert.equal(normalizeTrial(record,33,start).remainingMs,0);
 assert.equal(normalizeTrial({...record,remainingMs:0,deadline:null},undefined,start).remainingMs,0);
});
test('Telegram payloads contain exact copy and public plans button, with no network',()=>{
 assert.deepEqual(WARNINGS.map(n=>n.text),[
  'Ваш пробный период закончится через 10 часов. Не забудьте оформить подписку, чтобы оставаться с нами! 🧡',
  'До окончания пробного периода осталось всего 5 минут. Оформите подписку, чтобы сохранить доступ к OSTIX VPN! 🧡']);
 for(const notice of WARNINGS){
  const payload=telegramPayload('test-chat',notice);
  assert.deepEqual(payload.reply_markup.inline_keyboard,[[{text:'Выбрать тариф',url:'https://ostixvpn.com/web/#plans'}]]);
 }
});
test('website, cabinet and Mini App load the same demo store; routes point to real entries',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const web=read('web/index.html'),mini=read('mini-app/index.html');
 for(const entry of [web,mini,read('faq/index.html'),read('sub/index.html')]) assert.match(entry,/mountPublicDemo-trial55\.js/);
 assert.match(web,/index-ostix-web-volume-v2\.js/);
 assert.match(mini,/ostix-mini-settle\.js/);
 assert.match(read('assets/ostix-motion/index-ostix-web-volume-v2.js'),/formatTrialClock\(V\)/);
 assert.match(read('assets/index-B479-J99.js'),/a\(k.remaining\)/);
});
