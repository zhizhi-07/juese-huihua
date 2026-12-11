/* A focused drawing desk around the existing editor, not a second pixel engine. */
document.addEventListener('DOMContentLoaded', async () => {
  const app=PE.app,$=id=>document.getElementById(id);
  document.body.classList.add('studio');
  const buttons=[...document.querySelectorAll('button')];
  const byText=text=>buttons.find(b=>b.textContent.trim()===text);
  const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  function button(label,fn,cls='studio-button'){const e=node('button',cls,label);e.onclick=fn;return e;}
  const toolButtons=['pencil','eraser','eyedropper','fill','select'].map(t=>$('tool-'+t));
  const extraTools=['复制选区','粘贴选区','取消选区'].map(byText);
  const header=node('header','studio-header');header.id='studio-header';
  const brand=node('div','studio-brand');brand.innerHTML='<span class="brand-pixels" aria-hidden="true">▦</span><strong>16×16 像素工作台</strong>';
  const primary=node('div','primary-actions');
  $('import-btn').textContent='导入素材';$('import-project-btn').textContent='打开工程';$('export-project-btn').textContent='保存工程';$('export-project-btn').classList.add('save-primary');
  const oldSave=$('export-project-btn'),save=oldSave.cloneNode(true);oldSave.replaceWith(save);save.onclick=()=>app.persistence.saveNow();
  const dropdown=document.querySelector('.dropdown-wrapper');dropdown.querySelector('.dropdown-toggle').textContent='其他导出 ▾';
  const exportFrame=$('export-frame-btn');exportFrame.className='tool-btn';
  primary.append($('import-btn'),$('import-project-btn'),$('export-project-btn'),exportFrame,dropdown);header.append($('import-file-input'),$('import-project-input'));
  const more=button('更多 ···',()=>advanced.showModal());primary.append(more);header.append(brand,primary);

  const advanced=node('dialog','advanced-dialog');advanced.id='advanced-dialog';
  const advancedTitle=node('div','dialog-title');advancedTitle.append(node('h2','','更多工具'),button('关闭',()=>advanced.close()));advanced.append(advancedTitle);
  advanced.addEventListener('click',event=>{const b=event.target.closest('button');if(b&&b.textContent!=='关闭')advanced.close();},true);
  const advancedGrid=node('div','advanced-grid');advanced.append(advancedGrid);document.body.append(advanced);
  const slicing=$('cfg-apply-btn').closest('section'),actionConfig=$('cfg-action-name').parentElement;
  const properties=$('properties-panel'),inspection=$('validate-btn').closest('section');
  const secondary=node('section','panel-section secondary-tools');secondary.append(node('h3','','项目与选区'));
  for(const t of ['新建画布','提取原图色板','导出原始源文件','立即保存','恢复备份']){const e=byText(t);if(e)secondary.append(e);}
  secondary.append(...extraTools.filter(Boolean));secondary.append($('diff-toggle'));
  const fps=$('fps-input').closest('.fps-control');secondary.append(fps);
  for(const section of [slicing,properties,inspection,secondary])advancedGrid.append(section);
  actionConfig.style.display='none';advancedGrid.append(actionConfig);
  const backupText=$('save-status');
  if(backupText){backupText.className='save-status';}

  const rail=node('aside','tool-rail');rail.setAttribute('aria-label','绘画工具');
  const labels=['铅笔','橡皮','吸色','填充','框选'],shortcuts=['B','E','I','G','M'];
  const icons=['M5 19l3.5-1 10-10-2.5-2.5-10 10L5 19 M14 7l3 3','M5 14l8-9 7 6-8 9H9z M12 20h8','M5 19l2-5L17 4l3 3-10 10z M13 6l5 5','M4 12l8-8 8 8-8 8z M4 12h16','M4 8V4h4 M16 4h4v4 M20 16v4h-4 M8 20H4v-4'];
  toolButtons.forEach((b,i)=>{b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg><span>${labels[i]}</span><kbd>${shortcuts[i]}</kbd>`;b.title=labels[i]+' ('+shortcuts[i]+')'+(i===0?' · 按住 Ctrl 拖动矩形填色':i===1?' · 按住 Ctrl 拖动矩形擦除':i===3?' · 按住拖动连续填充 / 右键橡皮填充':'');b.setAttribute('aria-label',labels[i]);rail.append(b);});
  const undoGroup=node('div','rail-history');$('undo-btn').textContent='↶';$('undo-btn').setAttribute('aria-label','撤销');$('redo-btn').textContent='↷';$('redo-btn').setAttribute('aria-label','重做');undoGroup.append($('undo-btn'),$('redo-btn'));const moveButton=$('tool-move');moveButton.innerHTML='<span aria-hidden="true">↔</span><span>移动缩放</span>';moveButton.setAttribute('aria-label','移动 / 缩放');rail.append(moveButton,undoGroup);

  const sources=$('sheet-list').closest('section');sources.querySelector('h3').textContent='动作素材';
  const libraryNote=node('p','section-caption','六套原始动作 · 图层完整保留');sources.querySelector('.section-header').after(libraryNote);
  const addAction=button('＋ 新建动作',()=>{
    try{
      if(!app.persistence.ready||app.toolManager.isDrawing)throw new Error('请等待工程载入或结束当前绘画');
      const name=prompt('新动作名称（复制当前工程待机的全部方向、帧和图层，手部可独立调整）');if(name===null)return;
      const si=PE.addCharacterAction(app.project,name);
      app.animationPlayer.pause();app.toolManager.clearSelection();app.selectSheet(si);app.persistence.markDirty();
    }catch(error){alert(error.message);}
  });addAction.title='复制当前待机，保留独立手部图层；不修改原动作';libraryNote.after(addAction);
  const addMaterial=button('＋ 新建素材',()=>{
    try{
      if(!app.persistence.ready||app.toolManager.isDrawing)throw new Error('请等待工程载入或结束当前绘画');
      const name=prompt('素材名称（例如：床、台灯、衣柜）');if(name===null)return;
      const size=prompt('画布宽×高（像素，最大1024×1024）','16x16');if(size===null)return;
      const match=/^(\d+)\s*[x×*]\s*(\d+)$/.exec(size.trim());if(!match)throw new Error('请输入例如 16x32');
      app.animationPlayer.pause();app.toolManager.clearSelection();
      const si=PE.addSceneMaterial(app.project,name,Number(match[1]),Number(match[2]));
      app.selectSheet(si);app.persistence.markDirty();
    }catch(error){alert(error.message);}
  });addMaterial.hidden=true;sources.querySelector('.section-header').after(addMaterial);
  const resizeMaterial=button('调整画布尺寸',()=>{
    try{
      if(!app.persistence.ready||app.toolManager.isDrawing)throw new Error('请等待工程载入或结束当前绘画');
      const p=app.project,f=p.getCurrentFrame();if(!f)return;
      const size=prompt('当前素材全部帧的画布宽×高（1～1024）。左上角不动，不缩放图案，扩大补透明，可撤销。',f.width+'x'+f.height);
      if(size===null)return;
      const match=/^(\d+)\s*[x×*]\s*(\d+)$/.exec(size.trim());if(!match)throw new Error('请输入例如 128x96');
      const w=Number(match[1]),h=Number(match[2]);
      if(![w,h].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=1024))throw new Error('宽高需要是1到1024的整数');
      if(p.getCurrentSheet().actions.some(a=>a.frames.some(f=>f.width>w||f.height>h))&&!confirm('缩小会裁切右侧 / 下方超出新画布的图案。可以 Ctrl+Z 撤销，继续吗？'))return;
      app.animationPlayer.pause();PE.LayerColorAdjust?.commit?.({quiet:true});
      PE.resizeSceneMaterial(app,w,h);
    }catch(error){alert(error.message);}
  });resizeMaterial.id='resize-scene-canvas-btn';resizeMaterial.hidden=true;addMaterial.after(resizeMaterial);
  const renameMaterial=button('重命名素材',()=>{
    try{
      if(!app.persistence.ready||app.toolManager.isDrawing)throw new Error('请等待工程载入或结束当前绘画');
      const p=app.project,si=p.currentSheetIndex;
      const name=prompt('重命名当前素材',p.getCurrentSheet().name);
      if(name===null||!PE.renameSceneMaterial(p,si,name))return;
      app.updateSheetList();app.updateStatusBar();app.persistence.markDirty();
    }catch(error){alert(error.message);}
  });renameMaterial.hidden=true;addMaterial.after(renameMaterial);
  const deleteMaterial=button('删除素材',()=>{
    try{
      if(!app.persistence.ready||app.toolManager.isDrawing)throw new Error('请等待工程载入或结束当前绘画');
      const p=app.project,si=p.currentSheetIndex,sheet=p.getCurrentSheet();
      if(!sheet||!confirm('删除场景素材「'+sheet.name+'」？删除后保存工程生效，且不可撤销。'))return;
      app.animationPlayer.pause();app.toolManager.clearSelection();
      const next=PE.deleteSceneMaterial(p,si);
      app.history.clear();app.selectSheet(next);app.updateHistoryButtons();app.persistence.markDirty();
    }catch(error){alert(error.message);}
  });deleteMaterial.hidden=true;renameMaterial.after(deleteMaterial);
  const pngSettings=[
    ['set-scene-png',false,PE.configureScenePng],['clear-scene-png',true,PE.configureScenePng],
    ['set-scene-png-folder',false,PE.configureScenePngFolder],['clear-scene-png-folder',true,PE.configureScenePngFolder]
  ];
  for(const [id,clear,configure] of pngSettings){
    const item=dropdown.querySelector('#'+id);
    item.onclick=async()=>{
      item.disabled=true;
      try{await configure(app,clear);}catch(error){if(error.name!=='AbortError')alert('设置失败：'+error.message);}
      finally{item.disabled=false;}
    };
  }
  const directionList=$('action-list');
  const left=$('left-sidebar');left.replaceChildren(sources);
  const guide=node('div','library-guide');guide.innerHTML='<strong>从这里开始</strong><p>选择动作和朝向，再在右侧选择要画的图层。</p><span>每次只修改当前帧</span>';left.append(guide);
  const builtinReset=button('重新载入16×16素体',()=>loadBuiltins(true),'subtle-button');secondary.append(builtinReset);
  const center=$('center-viewport'),canvasHeader=node('div','canvas-header');
  const heading=node('div','canvas-title');const drawingTitle=node('strong','','正在载入角色…'),drawingMeta=node('span','','');heading.append(drawingTitle,drawingMeta);
  const handSwitch=node('label','hand-switch');const handCheckbox=node('input');handCheckbox.type='checkbox';handCheckbox.id='show-hands';handCheckbox.checked=true;handCheckbox.setAttribute('aria-label','显示手臂');handSwitch.append(handCheckbox,node('span','','显示手臂'));
  const background=node('label','background-control','背景 '),backgroundColor=node('input'),backgroundHex=node('input');
  backgroundColor.type='color';backgroundColor.setAttribute('aria-label','画布背景颜色');
  backgroundHex.type='text';backgroundHex.setAttribute('aria-label','背景颜色十六进制');backgroundHex.maxLength=7;
  background.append(backgroundColor,backgroundHex);
  const backgroundPresets=node('span','background-presets');
  for(const [name,color]of [['白色','#ffffff'],['灰绿','#b8c8c3'],['淡紫','#ddd5ed'],['深色','#2c3335']]){
    const b=button('',()=>app.setPreviewBackground(color),'background-swatch');b.style.backgroundColor=color;b.title=name;b.setAttribute('aria-label','背景：'+name);backgroundPresets.append(b);
  }
  background.append(backgroundPresets);
  const canvasOptions=node('details','canvas-options'),optionsTitle=node('summary','','画布设置');canvasOptions.append(optionsTitle,background);canvasHeader.append(heading,handSwitch,canvasOptions);
  app.syncBackgroundControls=()=>{const color=app.project.bgColor||'#b8c8c3';backgroundColor.value=color;backgroundHex.value=color;$('preview-canvas').style.backgroundColor=color;};
  app.setPreviewBackground=color=>{
    if(!/^#[0-9a-f]{6}$/i.test(color))return false;
    app.project.bgColor=color;const rgb=PE.utils.hexToRGBA(color);
    app.project.gridColor=rgb.r+rgb.g+rgb.b>480?'rgba(48,68,62,.2)':'rgba(215,230,222,.22)';
    app.syncBackgroundControls();app.canvasManager.render();app.persistence.markDirty();return true;
  };
  backgroundColor.oninput=()=>app.setPreviewBackground(backgroundColor.value);
  backgroundHex.oninput=()=>app.setPreviewBackground(backgroundHex.value);
  pixelAPI.setPreviewBackground=color=>({success:app.setPreviewBackground(color)});
  const viewbar=node('div','canvas-viewbar');const directions=directionList;directions.className='direction-tabs';
  const viewActions=node('div','view-actions');
  for(const text of ['缩小图片','放大图片']){const b=byText(text);b.className='subtle-button';viewActions.append(b);}
  const focusButton=button('聚焦角色',focusCharacter,'subtle-button');byText('适应画布').textContent='完整画布';viewActions.append(focusButton,byText('适应画布')||buttons.find(b=>b.textContent==='完整画布'));
  for(const id of ['grid-toggle','onion-toggle']){const b=$(id);b.textContent=id==='grid-toggle'?'网格':'洋葱皮';viewActions.append(b);}
  const zoom=node('div','zoom-control');$('zoom-out').textContent='−';$('zoom-in').textContent='+';zoom.append($('zoom-out'),$('zoom-level'),$('zoom-in'));viewActions.append(zoom);viewbar.append(directions,viewActions);
  center.prepend(canvasHeader,viewbar);
  const canvasHelp=node('div','canvas-help','空格拖动 · 滚轮缩放 · 右键擦除');$('canvas-container').append(canvasHelp);
  const strip=$('frame-strip-wrapper');const stripHeader=strip.firstElementChild;stripHeader.className='timeline-header';stripHeader.replaceChildren(node('strong','','动画帧'));
  const playback=node('div','timeline-playback');for(const [id,text]of [['prev-frame-btn','‹'],['play-btn','▶ 播放'],['pause-btn','Ⅱ 暂停'],['next-frame-btn','›']]){$(id).textContent=text;playback.append($(id));}stripHeader.append(playback);
  const timelineHint=node('span','timeline-hint','点击切换 · ← → 逐帧');stripHeader.append(timelineHint);

  const right=$('right-sidebar'),palette=$('palette-container').closest('section'),layers=$('layer-list').closest('section');
  palette.querySelector('h3').textContent='颜色';layers.querySelector('h3').textContent='绘画图层';$('add-layer-btn').textContent='+ 新图层';
  const paintControls=node('div','paint-controls');const color=$('color-primary'),hex=document.querySelector('input[aria-label="颜色十六进制"]');paintControls.append(color,hex);palette.querySelector('.section-header').after(paintControls);
  $('palette-container').before(node('p','palette-caption','当前画面颜色 · 点击取色'));
  const sizeControl=node('div','brush-control');sizeControl.setAttribute('role','group');sizeControl.setAttribute('aria-label','画笔 / 橡皮大小设置');
  sizeControl.title='普通画布按画布像素；高清图层按源像素。也可用 [ / ] 调整大小。';
  sizeControl.append(node('span','','画笔 / 橡皮'),$('brush-size'),$('brush-size-number'),node('span','','px'));viewbar.insertBefore(sizeControl,viewActions);
  const handCard=node('section','hand-card');const handHeading=node('div','hand-card-heading');handHeading.append(node('strong','','独立手部'),node('span','protection-pill','分支保护'));const handList=node('div','hand-layer-names');handCard.append(handHeading,handList,node('small','','主工程已开放的手臂可在身体分类修改；人物分支跟随主工程。'));
  const preview=node('section','preview-card');preview.append(node('div','preview-label','动画预览'),$('preview-canvas'));
  right.replaceChildren(palette,layers,preview);secondary.append(handCard);
  const layerControls=layers.querySelector('.button-row');if(layerControls){layerControls.prepend(node('span','','图层顺序与删除 '));secondary.append(layerControls);}
  const oldHeader=$('top-toolbar');oldHeader.replaceWith(header);document.querySelector('.workbench-hint')?.remove();
  const workspace=$('workspace');workspace.prepend(rail);
  $('animation-bar').remove();$('bottom-panel').className='studio-footer';
  const names=new Map((window.PE_BUILTIN_PACKS||[]).map(x=>[x.name.replace('.aseprite',''),x.title]));
  names.set('sit','坐姿');
  const commonActions=[['original16_walk','行走'],['original16_idle','待机'],['original16_pickup','拾取'],['original16_sit','坐姿']];
  for(const [name,title]of commonActions)names.set(name,title);
  const directionNames={down:'正面',side:'侧面',up:'背面',left:'向左',right:'向右',none:'当前方向'};

  app.updateSheetList=function(){const list=$('sheet-list');list.replaceChildren();
    const scene=PE.isSceneProject(this.project);
    const hasCommon=this.project.spriteSheets.some(s=>commonActions.some(([name])=>name===s.name));
    const originals=new Set(window.PE_BUILTIN_PACKS.map(p=>p.name.replace('.aseprite','')));
    const archive=node('details','source-archive');archive.append(node('summary','','原始动作备份'));
    let visible=0,archived=0;
    const items=this.project.spriteSheets.map((s,i)=>({s,i}));
    items.sort((a,b)=>{const rank=s=>{const n=commonActions.findIndex(([name])=>name===s.name);return n<0?99:n;};return rank(a.s)-rank(b.s);});
    items.forEach(({s,i})=>{
    if(!PE.isEditorSheet(s))return;
    const b=button('',()=>this.selectSheet(i),'sheet-item'+(i===this.project.currentSheetIndex?' active':''));
    const icon=node('span','sheet-icon','▤'),text=node('span','sheet-copy');text.append(node('strong','',(!scene&&names.get(s.name))||s.name),node('small','',s.actions.length+' 个方向 · '+s.getTotalFrames()+' 帧'));b.append(icon,text);
    if(hasCommon&&originals.has(s.name)){archive.append(b);archived++;if(i===this.project.currentSheetIndex)archive.open=true;}else{list.append(b);visible++;}
  });if(archived){archive.firstElementChild.textContent='原始动作备份 · '+archived+' 套';list.append(archive);}
    addMaterial.hidden=!scene;
    resizeMaterial.hidden=!scene;
    addAction.hidden=scene;
    renameMaterial.hidden=!scene||!this.project.getCurrentSheet()||this.project.getCurrentSheet().name==='场景画布';
    deleteMaterial.hidden=renameMaterial.hidden||visible<=1;
    for(const id of [...pngSettings.map(([id])=>id),'download-scene-png']){
      const item=$(id);
      item.hidden=id.endsWith('-folder')?!scene:!PE.scenePngKey(this);
      item.style.display=item.hidden?'none':'';
    }
    sources.querySelector('h3').textContent=scene?'场景素材':'动作素材';
    libraryNote.textContent=scene?'每件素材独立画布、图层与动画帧':visible+' 套常用动作 · 手部独立保留';
    if(scene)guide.innerHTML='<strong>从这里开始</strong><p>新建床、台灯等素材，点击名称切换绘画；右侧可加图层，下方“帧操作”可复制整帧制作动画。</p><span>素材不会自动摆入场景，可复制后粘贴到场景画布。</span>';
  };
  app.updateActionList=function(){const list=$('action-list');list.replaceChildren();this.project.getCurrentSheet()?.actions.forEach((a,i)=>{const b=button(directionNames[a.direction]||a.name,()=>this.selectAction(i),'direction-tab'+(i===this.project.currentActionIndex?' active':''));b.setAttribute('aria-pressed',i===this.project.currentActionIndex?'true':'false');list.append(b);});};
  function bounds(image) {let x0=image.width,y0=image.height,x1=-1,y1=-1;for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(image.data[(y*image.width+x)*4+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return x1<0?null:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};}
  function paintThumbnail(canvas,image,size=64){const box=bounds(image);canvas.width=size;canvas.height=size;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;if(!box)return;const temp=document.createElement('canvas');temp.width=image.width;temp.height=image.height;temp.getContext('2d').putImageData(image,0,0);const scale=Math.min((size-12)/Math.max(box.w,box.h),Math.max(1,Math.floor((size-12)/Math.max(box.w,box.h))));ctx.drawImage(temp,box.x,box.y,box.w,box.h,Math.floor((size-box.w*scale)/2),Math.floor((size-box.h*scale)/2),box.w*scale,box.h*scale);}
  const frameList=app.updateFrameList.bind(app);app.updateFrameList=function(){frameList();const p=this.project;[...$('frame-list').querySelectorAll('canvas')].forEach((c,i)=>{const scale=PE.utils.displayScale(p,p.currentSheetIndex,p.currentActionIndex,i),image=this.canvasManager.getCompositeImageData(p.currentSheetIndex,p.currentActionIndex,i,!this.canvasManager.hideHands,scale);if(image)paintThumbnail(c,image);});};
  const layerList=app.updateLayerList.bind(app);app.updateLayerList=function(){layerList();for(const label of $('layer-list').querySelectorAll('.layer-name')){const original=label.textContent;label.textContent=original.includes('衣服与发型')?'衣服与发型':({'head':'头部','body':'身体','vfx':'特效','▾ down':'▾ 正面分组','▾ side':'▾ 侧面分组','▾ up':'▾ 背面分组'}[original]||original);}
    const p=this.project,prefix=p.currentSheetIndex+'_'+p.currentActionIndex+'_';handList.replaceChildren();for(const l of p.layers){if(!PE.isHandLayer(l)||l.sheetIndex!==p.currentSheetIndex||![...l.frameData.keys()].some(k=>k.startsWith(prefix)))continue;handList.append(node('span','hand-name',l.name));}if(!handList.children.length)handList.append(node('span','hand-name','此动作无独立手层'));};
  app.updateStatusBar=function(){const p=this.project,s=p.getCurrentSheet(),a=p.getCurrentAction(),f=p.getCurrentFrame();drawingTitle.textContent=((!PE.isSceneProject(p)&&names.get(s?.name))||s?.name||'新画布')+' / '+(directionNames[a?.direction]||a?.name||'');drawingMeta.textContent=f?f.width+' × '+f.height+' · 第 '+(p.currentFrameIndex+1)+' / '+(a?.frames.length||1)+' 帧':'';$('status-bar').replaceChildren(node('span','','当前图层：'+(p.getCurrentLayer()?.name||'未选择')),...(backupText?[backupText]:[]));};
  function focusCharacter(){const p=app.project,cm=app.canvasManager,density=PE.utils.displayScale(p,p.currentSheetIndex,p.currentActionIndex,p.currentFrameIndex,6),image=cm.getCompositeImageData(undefined,undefined,undefined,!cm.hideHands,density);if(!image)return;const raw=bounds(image);if(!raw){cm.centerView();return;}const box={x:raw.x/density,y:raw.y/density,w:raw.w/density,h:raw.h/density};cm.zoom=Math.max(1,Math.min(24,Math.floor(Math.min((cm.canvas.width-100)/box.w,(cm.canvas.height-100)/box.h))));cm.offsetX=Math.round(cm.canvas.width/2-(box.x+box.w/2)*cm.zoom);cm.offsetY=Math.round(cm.canvas.height/2-(box.y+box.h/2)*cm.zoom);cm.render();app.updateZoomDisplay();app.updateStatusBar();}
  app.canvasManager.hideHands=!handCheckbox.checked;app.project.bgColor='#b8c8c3';app.project.gridColor='rgba(48,68,62,.2)';app.syncBackgroundControls();
  handCheckbox.onchange=()=>{app.canvasManager.hideHands=!handCheckbox.checked;app.canvasManager.render();app.updateFrameList();app.updatePalette();app.updateStatusBar();app.animationPlayer._renderPreviewFrame();};
  pixelAPI.setHandsPreviewVisible=show=>{handCheckbox.checked=!!show;handCheckbox.onchange();return {success:true,visible:handCheckbox.checked,referenceOnly:app.project.layers.filter(l=>PE.isHandLayer(l)).every(PE.isProtectedHandLayer)};};
  pixelAPI.getHandsInfo=()=>({success:true,visible:handCheckbox.checked,layers:app.project.layers.map((l,index)=>({layer:l,index})).filter(({layer:l})=>PE.isHandLayer(l)&&l.sheetIndex===app.project.currentSheetIndex).map(({layer:l,index})=>({index,name:l.name,referenceOnly:PE.isProtectedHandLayer(l),editable:!l.locked&&!PE.isProtectedHandLayer(l)}))});
  const selectedSheet=app.selectSheet.bind(app),selectedAction=app.selectAction.bind(app);
  app.selectSheet=i=>{selectedSheet(i);focusCharacter();};app.selectAction=i=>{selectedAction(i);focusCharacter();};
  // Tight, stable animation framing uses the union of every frame, never per-frame centering.
  app.animationPlayer._renderPreviewFrame=function(useCache=false){
    const p=app.project,action=p.spriteSheets[this.sheetIndex]?.actions[this.actionIndex],hands=!app.canvasManager.hideHands;
    if(!action||!action.frames.length)return;
    let cache=this._previewCache;
    if(!useCache||cache?.project!==p||cache.action!==action||cache.hands!==hands||cache.frames.length!==action.frames.length){
      let union=null;
      const density=Math.max(1,Math.min(6,PE.utils.imageScale(p,this.sheetIndex,this.actionIndex),Math.floor(Math.sqrt(16*1024*1024/Math.max(...action.frames.map(f=>f.width*f.height))))));
      const images=action.frames.map((_,i)=>app.canvasManager.getCompositeImageData(this.sheetIndex,this.actionIndex,i,hands,density));
      for(const image of images){const raw=bounds(image);if(!raw)continue;const b={x:raw.x/density,y:raw.y/density,w:raw.w/density,h:raw.h/density};if(!union)union={...b};else {const x=Math.min(union.x,b.x),y=Math.min(union.y,b.y),right=Math.max(union.x+union.w,b.x+b.w),bottom=Math.max(union.y+union.h,b.y+b.h);union={x,y,w:right-x,h:bottom-y};}}
      const frames=images.map(image=>{
        const canvas=document.createElement('canvas');canvas.width=144;canvas.height=144;
        if(!union||!image)return canvas;
        const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
        const tmp=document.createElement('canvas');tmp.width=image.width;tmp.height=image.height;tmp.getContext('2d').putImageData(image,0,0);
        const scale=Math.max(1,Math.min(6,Math.floor(124/Math.max(union.w,union.h))));
        ctx.drawImage(tmp,union.x*density,union.y*density,union.w*density,union.h*density,Math.floor((144-union.w*scale)/2),Math.floor((144-union.h*scale)/2),union.w*scale,union.h*scale);
        return canvas;
      });
      cache=this._previewCache={project:p,action,hands,frames};
    }
    const canvas=this.canvas;if(canvas.width!==144)canvas.width=144;if(canvas.height!==144)canvas.height=144;
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,144,144);ctx.drawImage(cache.frames[this.currentFrame],0,0);
  };
  const originalSetTool=app.toolManager.setTool.bind(app.toolManager);app.toolManager.setTool=t=>{originalSetTool(t);toolButtons.forEach((b,i)=>b.setAttribute('aria-pressed',['pencil','eraser','eyedropper','fill','select'][i]===t?'true':'false'));moveButton.setAttribute('aria-pressed',t==='move'?'true':'false');};
  toolButtons[0].setAttribute('aria-pressed','true');
  const resizeObserver=new ResizeObserver(()=>{if(!app.toolManager.isDrawing&&!app.animationPlayer.playing)focusCharacter();});resizeObserver.observe($('canvas-container'));
  const loading=node('div','studio-loading');loading.innerHTML='<span class="loading-pixel">▦</span><strong>正在打开你的角色素材</strong><span>保留原始图层与全部动作帧</span>';document.body.append(loading);
  async function loadBuiltins(reset=false){
    if(reset&&!confirm('重新载入干净16×16素体会替换当前工程，请先保存工程。继续吗？'))return;
    if(reset&&app.persistence.dirty&&!await app.persistence.saveNow()){alert('请先导出当前工程，避免覆盖尚未同步的绘画。');return;}
    builtinReset.disabled=true;loading.hidden=false;app.suspendBackup=true;
    try{
      let response=await fetch(app.persistence.base+'/api/project?id=main',{headers:app.persistence.headers,cache:'no-store'});
      if(response.status===404)response=await fetch('assets/builtin/native16-clean.json',{cache:'no-store'});
      if(!response.ok)throw new Error('当前素体读取失败：'+response.status);
      const data=await response.json();PE.characterBase(data);
      await app.exportManager.importProject(new Blob([JSON.stringify(data)],{type:'application/json'}));
      app.animationPlayer.setAction(app.project.currentSheetIndex,app.project.currentActionIndex);
      app.updateAll();app.syncBackgroundControls();focusCharacter();
    }catch(error){alert('内置素材载入失败：'+error.message+'。当前工程未被替换。');console.error(error);}
    finally{loading.hidden=true;builtinReset.disabled=false;app.suspendBackup=false;}
    if(reset)app.persistence.markDirty();
  }
  const importProject=app.exportManager.importProject.bind(app.exportManager);app.exportManager.importProject=async file=>{const result=await importProject(file);app.canvasManager.hideHands=!handCheckbox.checked;app.syncBackgroundControls();app.updateAll();focusCharacter();return result;};
  app.updateAll();
  try{if(!await app.persistence.restore()){await loadBuiltins();await app.persistence.seed();}}
  catch(error){alert('恢复工程失败，已保留原备份。请使用“恢复备份”或打开已保存工程。');console.error(error);}
  finally{loading.hidden=true;builtinReset.disabled=false;}
});
