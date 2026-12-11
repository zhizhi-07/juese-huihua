/* Drawing-time suggestions only: reuse import color matching without recoloring artwork. */
window.PE=window.PE||{};
(() => {
  'use strict';
  PE.recommendPaletteColor=function(color){
    if(!color||!['r','g','b'].every(k=>Number.isInteger(color[k])&&color[k]>=0&&color[k]<=255))return null;
    const sample={data:new Uint8ClampedArray([color.r,color.g,color.b,255])};
    PE.adaptOtterisk96(sample);
    return {r:sample.data[0],g:sample.data[1],b:sample.data[2],a:color.a??255};
  };
  document.addEventListener('DOMContentLoaded',()=>{
    const app=PE.app,controls=document.querySelector('.paint-controls');
    if(!app||!controls||typeof PE.adaptOtterisk96!=='function')return;
    const panel=document.createElement('div');
    panel.id='palette-recommendation';panel.setAttribute('role','group');
    panel.setAttribute('aria-label','色板相近色推荐');
    const caption=document.createElement('small');caption.textContent='Otterisk 96 · 最接近的色板色';
    const button=document.createElement('button');button.id='palette-recommend-apply';button.type='button';
    button.title='点击只更换画笔颜色，不改已画内容；保留当前透明度';
    const swatch=document.createElement('span');swatch.className='palette-recommend-swatch';swatch.setAttribute('aria-hidden','true');
    const label=document.createElement('span');label.setAttribute('aria-live','polite');
    button.append(swatch,label);panel.append(caption,button);
    (document.querySelector('.brush-color-adjust')||controls).after(panel);
    let recommended;
    function render(){
      const color=app.toolManager.primaryColor;
      recommended=PE.recommendPaletteColor(color);
      panel.hidden=!recommended;
      if(!recommended)return;
      const hex=app.rgbToHex(recommended.r,recommended.g,recommended.b).toUpperCase();
      const exact=['r','g','b'].every(k=>color[k]===recommended[k]);
      swatch.style.backgroundColor=hex;
      label.textContent=hex+(exact?' · 已在色板中':' · 点击使用');
      button.disabled=exact;
      button.setAttribute('aria-label',exact?'当前颜色已在 Otterisk 96 色板中 '+hex:'使用推荐色 '+hex);
    }
    // Observe the shared setter: HSL sliders also call older bound app setters.
    const setColor=app.toolManager.setColor;
    app.toolManager.setColor=function(...args){
      const result=setColor.apply(this,args);
      render();
      return result;
    };
    button.addEventListener('click',()=>{if(recommended)app.setPrimaryColor(recommended);});
    render();
  });
})();
