import {C as react,h as jsx,m as Icon} from './mountPublicDemo-BQz7hkT8.js';
import {deviceTypes,suggestPlatform} from './ostix-device-types.js';
const {useState,useRef,useId}=react();
const {jsx:h,jsxs:j,Fragment}=jsx();
const iconPath={
  phone:'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 15h2',
  laptop:'M5 5h14v11H5zm-2 14h18',
  desktop:'M4 5h16v11H4zm5 15h6m-3-4v4'
};
const mark=key=>h('svg',{viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor',strokeWidth:1.55,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,children:h('path',{d:iconPath[key]})});

export function DeviceAddControl({count,onAdd,className='primary'}){
  const [selected,setSelected]=useState('');
  const [suggested,setSuggested]=useState('');
  const dialog=useRef(null),trigger=useRef(null),submitting=useRef(false);
  const title=useId(),help=useId(),picker=useId(),group=useId();
  const full=count>=3;
  const show=()=>{
    if(full||dialog.current?.open)return;
    const modal=dialog.current;
    if(!modal)return;
    submitting.current=false;
    const current=suggestPlatform();
    setSuggested(current);setSelected(current);
    modal.showModal();
    const field=current?modal.querySelector('input[value="'+current+'"]'):modal.querySelector('input');
    field?.focus({preventScroll:true});
  };
  const dismiss=()=>dialog.current?.close();
  const afterClose=()=>{
    if(dialog.current?.open)return;
    submitting.current=false;
    const button=trigger.current;
    if(!button?.isConnected)return;
    if(button.disabled){
      const heading=button.closest('.oa-tools,.panel-heading')?.querySelector('h2');
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    }else button.focus({preventScroll:true});
  };
  const submit=event=>{
    event.preventDefault();
    if(full||submitting.current||!deviceTypes.some(type=>type.id===selected))return;
    submitting.current=true;
    onAdd(selected);dismiss();
  };
  return j(Fragment,{children:[
    j('button',{ref:trigger,type:'button',className,disabled:full,onClick:show,'aria-haspopup':'dialog','aria-controls':picker,
      children:[h(Icon,{name:'add'}),'Добавить']}),
    h('dialog',{ref:dialog,id:picker,className:'odt-dialog','aria-labelledby':title,'aria-describedby':help,onClose:afterClose,
      onClick:event=>{if(event.target===event.currentTarget)dismiss();},
      children:j('form',{className:'odt-content',onSubmit:submit,children:[
        j('header',{className:'odt-heading',children:[
          h('h2',{id:title,children:'Тип устройства'}),
          h('p',{id:help,children:full?'Лимит достигнут. Сначала удалите одно устройство.':suggested?'Если добавляете другое устройство, смените тип.':'Выберите, на каком устройстве хотите пользоваться VPN.'})
        ]}),
        h('fieldset',{className:'odt-options',children:[
          h('legend',{className:'odt-sr',children:'Платформа'}),
          ...deviceTypes.map(({id,label,icon})=>j('label',{className:'odt-option',children:[
            h('span',{className:'odt-mark',children:mark(icon)}),
            j('span',{className:'odt-label',children:[
              label,suggested===id&&h('span',{className:'odt-suggested',children:'Это устройство'})
            ]}),
            h('input',{type:'radio',name:group,value:id,checked:selected===id,onChange:()=>setSelected(id),required:true})
          ]},id))
        ]}),
        j('footer',{className:'odt-actions',children:[
          h('button',{className:'secondary',type:'button',onClick:dismiss,children:'Отмена'}),
          h('button',{className:'primary',type:'submit',disabled:!selected||full,children:'Добавить устройство'})
        ]})
      ]})
    })
  ]});
}
