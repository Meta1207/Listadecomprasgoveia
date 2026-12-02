(function(){
  'use strict';
  const KEY='lista-compras-paleta-v1';
  const choices=['preta','verde','amarela','azul','vermelha','rosa'];
  const body=document.body;
  const buttons=Array.from(document.querySelectorAll('[data-palette-choice]'));
  function apply(name,save){
    const value=choices.includes(name)?name:'verde';
    body.dataset.palette=value;
    buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.paletteChoice===value)));
    if(save){try{localStorage.setItem(KEY,value);}catch(e){}}
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta){const colors={preta:'#080a0d',verde:'#06150d',amarela:'#151107',azul:'#071322',vermelha:'#18090b',rosa:'#180d16'};meta.setAttribute('content',colors[value]);}
  }
  let saved='verde';
  try{saved=localStorage.getItem(KEY)||'verde';}catch(e){}
  apply(saved,false);
  buttons.forEach(btn=>btn.addEventListener('click',()=>apply(btn.dataset.paletteChoice,true)));
})();