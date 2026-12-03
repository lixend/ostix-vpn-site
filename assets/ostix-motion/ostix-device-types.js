export const deviceTypes = Object.freeze([
  {id:'ios',label:'iPhone / iPad',system:'iOS',name:'iPhone / iPad',icon:'phone'},
  {id:'android',label:'Android',system:'Android',name:'Устройство Android',icon:'phone'},
  {id:'windows',label:'Windows',system:'Windows',name:'Компьютер Windows',icon:'laptop'},
  {id:'macos',label:'Mac',system:'macOS',name:'Mac',icon:'laptop'},
  {id:'linux',label:'Linux',system:'Linux',name:'Компьютер Linux',icon:'desktop'}
].map(Object.freeze));

export function withAddedDevice(state, typeId) {
  const type=deviceTypes.find(item=>item.id===typeId);
  if(!type||state.devices.length>=3)return state;
  const id=Math.max(0,...state.devices.map(item=>item.id))+1;
  let name=type.name;
  for(let n=2;state.devices.some(item=>item.name===name);n++)name=type.name+' '+n;
  return {...state,devices:[...state.devices,{id,name,system:type.system}]};
}

// A local UI hint only. Do not send or store browser signals as device identity.
export function suggestPlatform(signals = globalThis.navigator) {
  const hint=String(signals?.userAgentData?.platform || '').trim().toLowerCase();
  const ua=String(signals?.userAgent || '');
  const platform=String(signals?.platform || '');
  if(/cros|windows phone/i.test(ua)||/chrome\s?os/.test(hint))return '';
  if(/\b(iPhone|iPad|iPod)\b/i.test(ua)||hint==='ios'||hint==='ipados')return 'ios';
  if(hint==='android'||/\bandroid\b/i.test(ua))return 'android';
  const mac=hint==='macos'||/^(mac|macintel)/i.test(platform)||/\bMacintosh\b/i.test(ua);
  if(mac&&Number(signals?.maxTouchPoints)>1)return 'ios';
  if(hint==='windows'||/\bwindows\b/i.test(ua)||/^win/i.test(platform))return 'windows';
  if(mac)return 'macos';
  if(hint==='linux'||/\b(x11|linux)\b/i.test(ua)||/^linux/i.test(platform)){
    // Some mobile WebViews only report Linux. Do not guess in that case.
    if(Number(signals?.maxTouchPoints)>1&&hint!=='linux')return '';
    return 'linux';
  }
  return '';
}
