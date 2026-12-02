(function(){
  'use strict';
  const ICON_COLORS={preta:['#080a0d','#d6dbe2'],verde:['#06150d','#22d46f'],amarela:['#151107','#f0bd27'],azul:['#071322','#3297f0'],vermelha:['#18090b','#e04444'],rosa:['#180d16','#ec72b5']};
  function syncHomeIcon(theme){
    const pair=ICON_COLORS[theme]||ICON_COLORS.verde;
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="'+pair[0]+'"/><g transform="translate(106 112) scale(12.5)" fill="none" stroke="'+pair[1]+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h2.5l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 7H6"/><circle cx="9.5" cy="20" r="1.4" fill="'+pair[1]+'"/><circle cx="17" cy="20" r="1.4" fill="'+pair[1]+'"/><path d="M9.6 10.4l1.9 1.9 3.6-3.6" stroke="'+pair[1]+'" stroke-width="1.7"/></g></svg>';
    const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(link=>{link.href=uri;link.type='image/svg+xml';});
  }
  const KEY='lista-compras-paleta-v1';
  const choices=['preta','verde','amarela','azul','vermelha','rosa'];
  const body=document.body;
  const buttons=Array.from(document.querySelectorAll('[data-palette-choice]'));
  function apply(name,save){
    const value=choices.includes(name)?name:'verde';
    body.dataset.palette=value;
    syncHomeIcon(value);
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