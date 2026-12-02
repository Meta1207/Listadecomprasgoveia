(function(){
  'use strict';
  const ICON_COLORS={preta:['#080a0d','#d6dbe2'],verde:['#06150d','#22d46f'],amarela:['#151107','#f0bd27'],azul:['#071322','#3297f0'],vermelha:['#18090b','#e04444'],rosa:['#180d16','#ec72b5'],marrom:['#1a100b','#c58a5a'],laranja:['#1b1008','#ff8a24'],roxa:['#120d20','#a78bfa']};
  function syncHomeIcon(theme){
    const name=['preta','verde','amarela','azul','vermelha','rosa'].includes(theme)?theme:'verde';
    const icon='icons/icon-'+name+'.svg';
    const manifest=document.querySelector('link[rel="manifest"]');
    if(manifest) manifest.href='manifest-'+name+'.webmanifest';
    document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(link=>{link.href=icon;link.type='image/svg+xml';});
  }
  const KEY='lista-compras-paleta-v1';
  const choices=['preta','verde','amarela','azul','vermelha','rosa','marrom','laranja','roxa'];
  const body=document.body;
  const buttons=Array.from(document.querySelectorAll('[data-palette-choice]'));
  function apply(name,save){
    const value=choices.includes(name)?name:'verde';
    body.dataset.palette=value;
    syncHomeIcon(value);
    buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.paletteChoice===value)));
    if(save){try{localStorage.setItem(KEY,value);}catch(e){}}
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta){const colors={preta:'#080a0d',verde:'#06150d',amarela:'#151107',azul:'#071322',vermelha:'#18090b',rosa:'#180d16',marrom:'#1a100b',laranja:'#1b1008',roxa:'#120d20'};meta.setAttribute('content',colors[value]);}
  }
  let saved='verde';
  try{saved=localStorage.getItem(KEY)||'verde';}catch(e){}
  apply(saved,false);
  buttons.forEach(btn=>btn.addEventListener('click',()=>apply(btn.dataset.paletteChoice,true)));
})();