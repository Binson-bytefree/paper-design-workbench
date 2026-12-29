export function createStudio({ir,Xe,Xg,Tn,ke,ot,Ce,Td,Ir,nt,tg,Dg,TQ,clamp,rad,copy,looks,shapeNames,clean,Group,Mesh,Geometry,Attribute,Scene,vec}){
// Geometry and camera controls only. All product materials belong to V1.7F-PVC.
function shapeGeometry(kind){
 if(kind==='orb')return new ir(.5,54,32);
 const g=new Geometry(),p=[],n=[],ix=[];
 function push(x,y,z,a,b,c){p.push(x,y,z);n.push(a,b,c)}
 if(kind==='round'){
   const rings=[[0,-.5,0,-1],[.485,-.5,0,-1],[.496,-.496,.71,-.71],[.5,-.485,1,0],[.5,.485,1,0],[.496,.496,.71,.71],[.485,.5,0,1],[0,.5,0,1]];
   for(let j=0;j<rings.length;j++){
     let [r,y,a,b]=rings[j];
     for(let i=0;i<=96;i++){
       let t=i*Math.PI/48,c=Math.cos(t),s=Math.sin(t);
       push(c*r,y,s*r,c*a,b,s*a);
       if(j&&i){let k=p.length/3-1;ix.push(k-98,k-1,k,k-98,k,k-97)}
     }
   }
 }else if(kind==='back'){
   const arc=[[-18,0,0]];
   for(let i=0;i<=36;i++){
     let t=i*Math.PI/72;
     arc.push([2.5+Math.sin(t)*1.6,1.6*(1-Math.cos(t)),t]);
   }
   arc.push([4.1,25,Math.PI/2]);
   for(let i=0;i<arc.length;i++){
     const [z,y,t]=arc[i];
     for(let x of [-35,35])push(x,y,-z,0,Math.cos(t),Math.sin(t));
     if(i){let j=i*2;ix.push(j-2,j-1,j,j,j-1,j+1)}
   }
 }else{
   // Cuboids with small rounded edges and independent face normals.
   for(let f=0;f<3;f++)for(let sign of [1,-1]){
     const steps=[-.5,-.497,-.489,.489,.497,.5];
     for(let j=0;j<6;j++)for(let i=0;i<6;i++){
       let xyz=[];xyz[f]=.5*sign;xyz[(f+1)%3]=steps[i];xyz[(f+2)%3]=steps[j];
       const center=xyz.map(a=>clamp(a,-.489,.489)), normal=vec(...xyz.map((a,b)=>a-center[b])).normalize();
       push(...vec(...center).addScaledVector(normal,.011).toArray(),...normal.toArray());
       if(i&&j){const q=p.length/3-1;ix.push(...(sign>0?[q-7,q-6,q,q-7,q,q-1]:[q-7,q,q-6,q-7,q-1,q]))}
     }
   }
 }
 g.setAttribute('position',new Attribute(p,3));g.setAttribute('normal',new Attribute(n,3));g.setIndex(ix);
 return g;
}

function makeDevice(host){
 const {renderer,key,ambient}=host, scene=new Scene(), pivot=new Group(),tilt=new Group(),cargo=new Group(),decor=new Group();
 const persp=new Xe(),ortho=new Xg();
 let camera=persp;
 const geos=new Map(),items=[],owned=new Set(),proxies=new Map();
 const geo=k=>{if(!geos.has(k))geos.set(k,shapeGeometry(k));return geos.get(k)};
 const solid=()=>{
   const m=new Tn({roughness:.94,side:ke});
   owned.add(m);return m;
 };
 const platform=new Mesh(geo('round'),solid());
 // The native soft-stage shadow is behind WebGL. Let physical props receive
 // shadows directly from the same key. Product shaders never receive a second light.
 const shadows=renderer.shadowMap,wasEnabled=shadows.enabled,shadow=key.shadow;
 platform.receiveShadow=true;
 shadow.mapSize.set(1024,1024);shadow.bias=-.00015;shadow.normalBias=.001;
 shadow.radius=3;
 Object.assign(shadow.camera,{left:-2.2,right:2.2,top:2.2,bottom:-2.2,near:.1,far:10});
 shadow.camera.updateProjectionMatrix();
 const roundFoot=Array.from({length:72},(_,i)=>[Math.cos(i*Math.PI/36)*.5,Math.sin(i*Math.PI/36)*.5]);
 const squareFoot=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
 const foot={sheet:{},matrix:new ot(),loops:[]};
 scene.add(key,ambient,platform,pivot,decor);pivot.add(tilt);tilt.add(cargo);
 const bounds=new Ce(),mid=vec(),dims=vec();let unit=1,span=1,radius=.65,high=.6,flat=false,baseSpan=1;
 const aim=vec(),origin=vec(),right=vec(),up=vec(),back=vec();
 const root=document.createElement('div'),target=document.createElement('div');
 root.append(target);
 const stage=Td(target),paper=root.firstElementChild;
 paper.className='ph-paper';paper.setAttribute('aria-hidden','true');
 let view,projected,scope=null,stageKey='';
 function select(one){
   if(one===scope)return;
   scope=one;view=host.select(one);
   cargo.clear();proxies.clear();bounds.makeEmpty();
   for(const [id,pair] of host.parts){
     const copyPair={};
     for(const kind of ['body','joint']){
       const src=pair[kind],proxy=new Mesh(src.geometry,src.material);
       proxy.matrixAutoUpdate=false;copyPair[kind]=proxy;cargo.add(proxy);
       if(!src.visible||!src.geometry.attributes.position?.count)continue;
       if(!src.geometry.boundingBox)src.geometry.computeBoundingBox();
       bounds.union(src.geometry.boundingBox.clone().applyMatrix4(src.matrix));
     }
     proxies.set(id,copyPair);
   }
   if(bounds.isEmpty())throw Error('没有可拍摄的对象');
   bounds.getCenter(mid);bounds.getSize(dims);
   unit=Math.max(.001,dims.x,dims.z,dims.y);
   dims.divideScalar(unit);high=dims.y;span=Math.max(.42,Math.hypot(dims.x,dims.z));flat=high<.13*span;
   radius=Math.max(.22,Math.hypot(span,high)/2);
   baseSpan=span;
   cargo.scale.setScalar(1/unit);cargo.position.copy(mid).multiplyScalar(-1/unit);
   projected={visible:view.visible.map(v=>({...v,matrix:v.matrix.clone()}))};
   stage.refresh();
 }
 select(-1);
 function sync(){
   for(const [id,pair] of host.parts){
     const proxiesForPanel=proxies.get(id);if(!proxiesForPanel)continue;
     for(const kind of ['body','joint']){
       const src=pair[kind],obj=proxiesForPanel[kind];
       obj.geometry=src.geometry;obj.material=src.material;obj.visible=src.visible;
       const sheet=pair.body.userData.panel?.sheet;
       obj.castShadow=!['frost','pvc'].includes(sheet?.art?.front.kind)&&(sheet?.art?.front.opacity??1)>.75;
       obj.matrix.copy(src.matrix);obj.matrixWorldNeedsUpdate=true;obj.renderOrder=src.renderOrder;
     }
   }
 }
 function updateSet(s,raise){
   const pitch=s.pitch*rad,cp=Math.abs(Math.cos(pitch)),sp=Math.abs(Math.sin(pitch));
   high=dims.y*cp+dims.z*sp;
   span=Math.max(.42,Math.hypot(dims.x,dims.z*cp+dims.y*sp));
   tilt.rotation.x=pitch;tilt.position.y=high/2;
   platform.visible=s.shape!=='none';
   if(platform.visible){
     platform.geometry=geo(s.shape);
     platform.material.color.set(s.stage);
     const w=baseSpan*s.width/100;
     platform.scale.set(w,raise,w);platform.position.y=raise/2;
   }
   pivot.position.set(s.offsetX/100,raise+.0005+s.lift/100,s.offsetZ/100);
   s.pieces.forEach((v,i)=>{
     let mesh=items[i];
     if(!mesh){mesh=new Mesh(geo(v.kind),solid());items[i]=mesh;mesh.userData.index=i;decor.add(mesh)}
     mesh.castShadow=mesh.receiveShadow=true;
     mesh.visible=!v.hidden;mesh.geometry=geo(v.kind);mesh.material.color.set(v.tint);
     let h=v.kind==='orb'?v.w:v.h;
     mesh.scale.set(v.w/100,h/100,(v.kind==='orb'||v.kind==='round'?v.w:v.d)/100);
     mesh.position.set(v.x/100,(h*.5+v.y)/100,v.z/100);mesh.rotation.y=v.yaw*rad;
   });
   for(let i=s.pieces.length;i<items.length;i++)items[i].visible=false;
 }
 function layout(s,w,h,raise){
    const c=s.camera,el=c.el*rad,az=c.az*rad,aspect=w/h;
    const disk=s.shape==='none'?span:Math.max(span,baseSpan*s.width/100*(s.shape==='square'?1.33:1));
    const fitY=(high+raise+s.lift/100)*Math.cos(el)+disk*Math.sin(el);
    const frame=Math.max(.25,fitY,disk/aspect)*1.21*100/c.zoom;
    const dist=frame/(2*Math.tan(c.fov*rad/2))+radius*.48;
    camera=c.ortho?ortho:persp;
    if(c.ortho)Object.assign(ortho,{left:-frame*aspect/2,right:frame*aspect/2,top:frame/2,bottom:-frame/2,near:.01,far:100});
    else Object.assign(persp,{aspect,fov:c.fov,near:.008,far:100});
    right.set(Math.cos(az),0,-Math.sin(az));up.set(-Math.sin(el)*Math.sin(az),Math.cos(el),-Math.sin(el)*Math.cos(az));
    origin.set(0,(high+raise+s.lift/100)*.5-(s.shape==='none'?0:.05*disk),0);
    aim.copy(origin).addScaledVector(right,c.panX*.01).addScaledVector(up,c.panY*.01);
    camera.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(c.ortho?frame*12:dist).add(aim);
    if(c.ortho)camera.far=Math.max(100,frame*100);
    camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    return frame;
 }

 function draw(s,phase,w,h){
   if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
   const raise=s.shape==='none'?0:s.height*.01;
   updateSet(s,raise);const scale=layout(s,w,h,raise),turn=phase*2*Math.PI;
   const yaw=s.start*rad+(s.spin?(s.reverse?-1:1)*(s.spinType==='rock'?Math.sin(turn)*s.swing*rad:turn):0);
   pivot.rotation.y=yaw;pivot.updateMatrixWorld(true);
   scene.userData.hasSet=platform.visible||items.some(m=>m.visible);
   const light={...s.light,bg:s.bg};
   shadows.enabled=key.castShadow=scene.userData.hasSet&&light.power>0&&light.shadow>0;
   shadow.intensity=light.shadow/100;
   // Synchronise the native sine sweep with pause, seeking and repeatable PNGs.
   const elapsed=turn*s.passes/.00145;
   back.subVectors(camera.position,aim).normalize();
   host.draw(light,elapsed,s.sweep,right,up,back,dir=>{
     sync();
     paper.hidden=s.surface==='clear';
     if(!paper.hidden){
       const cache=[yaw,s.pitch,s.offsetX,s.offsetZ,s.lift,raise,s.shape,s.width].join('/');
       if(cache!==stageKey){stage.refresh();stageKey=cache}
       projected.surface=s.surface;
       projected.visible.length=view.visible.length;
       projected.visible.forEach((v,j)=>v.matrix.multiplyMatrices(cargo.matrixWorld,view.visible[j].matrix));
       if(platform.visible){
          foot.loops=[s.shape==='round'?roundFoot:squareFoot];
          foot.matrix.makeScale(platform.scale.x*.97,1,platform.scale.z*.97);
          projected.visible.push(foot);
       }
       stage.paint(projected,camera,dir,light,w,h,1,1,scale*unit);
     }
     renderer.setClearColor(0,0);
     host.renderPVC(scene,camera,proxies);
   });
   return {yaw:yaw/rad,scale};
 }
 function photo(){
   if(paper.hidden)return renderer.domElement;
   const out=document.createElement('canvas'),canvas=renderer.domElement;
   out.width=canvas.width;out.height=canvas.height;
   const ctx=out.getContext('2d');ctx.drawImage(paper,0,0);ctx.drawImage(canvas,0,0);
   return out;
 }
 const ray=new Ir();
 function hit(x,y){
   ray.setFromCamera({x,y},camera);
   return ray.intersectObjects(items.filter(m=>m.visible),false)[0]?.object.userData.index??-1;
 }
 function onPlane(x,y,height){
   ray.setFromCamera({x,y},camera);const v=ray.ray;
   if(Math.abs(v.direction.y)<.00001)return null;
   return v.at((height-v.origin.y)/v.direction.y,vec());
 }
 
 renderer.setPixelRatio(1);
 return {draw,hit,onPlane,paper,photo,select,get flat(){return flat},
   view:()=>({az:flat?0:29,el:flat?64:28,zoom:100,panX:0,panY:0,fov:28,ortho:false}),
   invalidate(){stage.refresh()},
   dispose(){
     renderer.setRenderTarget(null);renderer.setClearColor(0,0);
     shadows.enabled=wasEnabled;key.dispose();
     for(const g of geos.values())g.dispose();for(const m of owned)m.dispose();
     scene.clear();proxies.clear();paper.width=paper.height=1;
   }};
}

const symbols={
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 move:'M2 12h20M12 2v20M5 9l-3 3 3 3m14-6 3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3',
 light:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 set:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 run:'M5 12V5l8 7-8 7zM14 5l7 7-7 7',
 play:'M7 4v16l13-8z',pause:'M7 5v14M17 5v14',
 spin:'M7 7C-2 9-1 17 12 17c13 0 14-8 5-10M9 14l3 3-3 3M12 3v9',
 sweep:'M4 20 12 4m-2 16 8-16m-2 16 5-10',
 undo:'M9 5 3 11l6 6M4 11h10a7 7 0 0 1 7 7',
 redo:'M15 5l6 6-6 6m5-6H10a7 7 0 0 0-7 7',
 restart:'M5 5v14m14-14L8 12l11 7z',repeat:'M3 10V9a4 4 0 0 1 4-4h13l-3-3m3 3-3 3M21 14v1a4 4 0 0 1-4 4H4l3 3m-3-3 3-3',
 fit:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',add:'M12 4v16M4 12h16',tick:'m4 12 5 5L20 6',
 back:'m14 5-7 7 7 7',x:'M5 5l14 14M19 5 5 19',save:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5'
};
function icon(k){return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${k==='pause'?3:1.75}" stroke-linejoin="round" stroke-linecap="round"><path d="${symbols[k]}"/></svg>`}
function open(host){
 const {canvas}=host,device=makeDevice(host);
 let s=copy(host.settings),selected=-1,tab='set',phase=0,running=false,drag=null,frameId=0,stamp=0,alive=true,snapping=false;
 let size=[0,0],worldHeight=1,noticeTimer,from=null,previousTime=0,dpr=1;
 if(!s.camera)s.camera=device.view();
 s.single=false;s.sheetIndex=host.single.index;
 phase=s.phase;
 const original=JSON.stringify(s),undo=[],redo=[];
 const root=document.createElement('dialog');
 root.id='photoRoom';root.setAttribute('aria-label','摄影棚');
 const $=q=>root.querySelector(q),all=q=>root.querySelectorAll(q);
 const btn=(id,label,pic,tip=label,cls='')=>`<button type="button" class="${cls}" data-act="${id}" title="${tip}" aria-label="${tip}">${pic?icon(pic):''}${label}</button>`;
 root.innerHTML=`<div class="ph-head">
  <strong>${icon('camera')}摄影棚</strong><span class="ph-title"></span><div class="ph-flex"></div>
  ${btn('undo','','undo','撤销调整 Ctrl+Z')}${btn('redo','','redo','重做 Ctrl+Y')}<i></i>
  ${btn('cancel','取消',null,'取消本次修改')}${btn('apply','应用并返回','tick','将摄影棚设置应用到项目','ph-save')}
  ${btn('shoot','拍摄 PNG','camera','拍摄 PNG','ph-main')}
 </div>
 <div class="ph-board">
  <div class="ph-stage"><div class="ph-img"></div>
   <div class="ph-toolbar">${btn('home','默认视角','fit','默认视角 F')}${btn('front','正面')}${btn('angle','斜拍')}${btn('top','俯拍')}</div>
   <div class="ph-tag"></div><div class="ph-hint">拖动转动视角　·　滚轮缩放　·　右键平移</div>
   <div class="ph-notice" hidden role="status"></div>
   <div class="ph-material-status" hidden role="status"></div>
  </div>
  <div class="ph-player">
   ${btn('play','','play','播放 / 暂停 · 空格','ph-main ph-round')}${btn('restart','','restart','回到起点')}
   <output class="ph-now">0.0 s</output><input type="range" min="0" max="1000" step="1" value="0" aria-label="播放进度" id="ph-time">
   <output class="ph-length"></output>${btn('loop','','repeat','循环播放')}<i></i>
   ${btn('spin','自转','spin','开关产品自转','ph-chip')}${btn('sweep','扫光','sweep','开关自动扫光','ph-chip')}
  </div>
 </div>
 <div class="ph-panel"><nav>${[['set','布景'],['light','灯光'],['run','动态'],['camera','镜头']].map(([id,t])=>btn('tab-'+id,t,id)).join('')}</nav>
 <div class="ph-fields"></div></div>`;
 document.body.append(root);$('.ph-title').textContent=host.title||'未命名项目';$('.ph-img').append(device.paper,canvas);
 const fields=$('.ph-fields'),box=$('.ph-stage'),photo=$('.ph-img');
 const act=id=>$('[data-act="'+id+'"]');
 const obj=()=>s.pieces[selected];
 const field=k=>{const [key,sub]=k.split('.');return sub?[key==='obj'?obj():s[key],sub]:[s,key]};
 const get=k=>{const [o,p]=field(k);return o?.[p]};
 function notice(text,delay=2400){
    const el=$('.ph-notice');el.textContent=text;el.hidden=false;clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>el.hidden=true,delay);
 }
 const section=(title,body,note='')=>`<section><div class="ph-caption">${title}</div>${body}${note?'<div class="ph-note">'+note+'</div>':''}</section>`;
 const range=(k,t,min,max,unit='%',step=1)=>`<label class="ph-range"><span>${t}</span><input type="range" min="${min}" max="${max}" step="${step}" data-prop="${k}" aria-label="${t}"><output data-unit="${unit}"></output></label>`;
 const choice=(k,options)=>`<div class="ph-choices">${options.map(([v,t])=>`<button data-choose="${k}" data-val="${v}">${t}</button>`).join('')}</div>`;
 const list=(k,t,options)=>`<label class="ph-row">${t}<select data-prop="${k}" aria-label="${t}">${options.map(([v,title])=>`<option value="${v}">${title}</option>`).join('')}</select></label>`;
 const swatch=(k,t)=>`<label class="ph-row">${t}<span class="ph-color"><output></output><input type="color" data-prop="${k}" aria-label="${t}"></span></label>`;
 const actionRow=html=>'<div class="ph-buttons">'+html+'</div>';
 function setPanel(){
   const presets=looks.map((v,i)=>`<button data-act="look-${i}" style="--wall:${v.bg};--ped:${v.stage}" class="ph-look">
    <span class="ph-mini ph-${v.shape}"><i></i><b></b></span>${v.name}</button>`).join('');
   let body=section('场景预设','<div class="ph-looks">'+presets+'</div>');
   body+=section('背景',choice('surface',[['paper','无缝纸'],['fade','渐变'],['plain','纯色'],['clear','透明']])+
    (s.surface==='clear'?'':swatch('bg','背景颜色')+`<div class="ph-colors">${['#ffffff','#eae7df','#d1ad93','#d7b2ae','#aec6be','#9bafbf','#545a65','#252831'].map(v=>`<button title="${v}" data-choose="bg" data-val="${v}" style="background:${v}"></button>`).join('')}</div>`));
   body+=section('展台',choice('shape',[['none','无展台'],['round','圆台'],['square','方台']])+
    (s.shape==='none'?'':swatch('stage','展台颜色')+range('width','台面宽度',75,220)+range('height','展台高度',1,55)));
   let props=actionRow(Object.entries(shapeNames).map(([v,t])=>btn('add-'+v,t,'add','添加'+t)).join(''));
   if(s.pieces.length)props+=' <div class="ph-pieces">'+s.pieces.map((v,i)=>btn('pick-'+i,shapeNames[v.kind]+' '+(i+1)+(v.hidden?' · 隐藏':'')+(v.locked?' · 锁定':''))).join('')+'</div>';
   const o=obj();
   if(o){
     props+=actionRow(btn('lock',o.locked?'解锁':'锁定')+btn('hide',o.hidden?'显示':'隐藏')+btn('dup','复制')+btn('delete','删除'));
     if(!o.locked)props+=swatch('obj.tint','道具颜色')+range('obj.x','左右位置',-180,180)+range('obj.z','前后位置',-180,180)+range('obj.y','抬高',0,130)+range('obj.w',['orb','round'].includes(o.kind)?'直径':'宽度',3,220)+
      (o.kind==='orb'?'':range('obj.h','高度',1,180))+
      (['panel','square'].includes(o.kind)?range('obj.d','厚度',2,220)+range('obj.yaw','旋转',-180,180,'°'):'');
   }
   return body+section('产品摆放',actionRow(btn('pose-flat','原姿')+btn('pose-lean','斜立')+btn('pose-up','直立')+btn('pose-clear','复位'))+
     range('pitch','倾斜角度',-90,90,'°')+range('offsetX','左右位置',-120,120)+range('offsetZ','前后位置',-120,120)+range('lift','离台高度',0,100))+
     section('道具布置',props,'在画面中拖动道具调整位置。尺寸以产品最长边为基准。');
 }
 let refreshLight=null,lightStart=null;
 function switchSpin(){
   const rotation=(s.reverse?-1:1)*(s.spinType==='rock'?Math.sin(phase*Math.PI*2)*s.swing:360*phase);
   s.start=((s.start+(s.spin?rotation:-rotation)+540)%360)-180;
   s.spin=!s.spin;
 }
 function lightPanel(){
   const names=host.single.names;
   return section('观察范围',(names.length?choice('single',[[false,'整个项目'],[true,'当前纸张']]):'整个项目')+
     (s.single?list('sheetIndex','纸张',names.map((name,i)=>[i,nt(name||'纸张 '+(i+1))])):''),
     '全局灯光将应用到整个项目。单张机位仅供预览和拍摄。')+
     '<section><div class="ph-lamps"></div></section>';
 }
 function mountLamps(){
   const pane=$('.ph-lamps');
   const current=()=>({...s.light,bg:s.bg});
   const start=()=>{if(lightStart===null)lightStart=state()};
   const end=()=>{remember(lightStart);lightStart=null;sync()};
   function change(value){
      start();
      const {bg,...lamp}=Dg(value);
      if(bg!==s.bg&&s.surface==='clear')s.surface='paper';
      if(lamp.angle!==s.light.angle)s.sweep=false;
      s.light=lamp;s.bg=bg;sync();
   }
   function toggle(){
     start();
     if(s.sweep&&running){s.sweep=false;if(!s.spin)play(false)}
     else{
       // Starting the lamp from a still image leaves the product in place.
       if(!running&&s.spin)switchSpin();
       s.sweep=true;play(true);
     }
     sync();
   }
   // Mount the V1.7F-PVC widget itself. It owns the presets, sliders, ink
   // switch and background picker. Panel changes share the photo undo stack.
   refreshLight=TQ(pane,current,change,v=>{change(v);end()},()=>s.sweep&&running,toggle);
   pane.querySelector('small:last-child').textContent='点「应用并返回」保留灯光和布景。点「取消」恢复原设置。';
   pane.querySelector('small').textContent='静止时点「自动扫光」只移动主灯。开启底部的自转可同时旋转产品。';
   pane.addEventListener('click',e=>{
     if(e.target.closest('[data-lamp],[data-tint]'))end();
     e.stopPropagation();
   });
 }
 function runPanel(){
   return section('播放设置',range('period','周期',3,60,' 秒')+choice('loop',[[true,'循环播放'],[false,'播放一次']]))+
    section('产品自转　'+btn('spin2',s.spin?'已开启':'已关闭',null,'开关自转','ph-switch'),choice('spinType',[['turn','整圈旋转'],['rock','小幅摆动']])+
    choice('reverse',[[false,'正向'],[true,'反向']])+range('start','起始角度',-180,180,'°')+(s.spinType==='rock'?range('swing','摆动幅度',5,120,'°'):''),'以产品底部中心为轴，地台与背景保持固定。')+
    section('自动扫光　'+btn('sweep2',s.sweep?'已开启':'已关闭',null,'开关扫光','ph-switch'),
      range('passes','每周期往返',1,6,' 次')+btn('tab-light','调整全局灯光','light','调整全局灯光','ph-wide'),
      '主灯围绕设定方位往返移动。关闭自转可单独观察烫箔、光油与 PVC 的反射。');
 }
 function lensPanel(){
    return section('镜头与构图',choice('camera.ortho',[[false,'透视'],[true,'正交']])+range('camera.az','水平角度',-180,180,'°')+
      range('camera.el','俯拍角度',1,90,'°')+range('camera.zoom','取景缩放',30,450)+(s.camera.ortho?'':range('camera.fov','视场角',12,65,'°'))+
      actionRow(btn('recenter','居中适配','fit')+btn('near','工艺特写','camera')))+
      section('机位书签',s.views.map((v,i)=>`<div class="ph-slot"><span>机位 0${i+1}</span>${v?btn('load-'+i,'切换'):''}${btn('view-'+i,v?'更新机位':'保存当前')}</div>`).join(''))+
      section('照片输出',list('ratio','画面比例',['auto','1:1','4:5','3:4','16:9','9:16'].map(t=>[t,t==='auto'?'适应窗口':t]))+
       list('pixels','长边像素',[1200,1920,2400,3200,4096].map(t=>[t,t+' px']))+btn('photo','拍摄 PNG','camera','导出当前画面','ph-main ph-wide'),'在「布景」中选择透明背景，可导出透明 PNG。');
 }
function mark(el,v){
    if(!el)return;el.classList.toggle('ph-on',v);el.setAttribute('aria-pressed',String(!!v));
 }
 function sync(){
    refreshLight?.();
    all('[data-prop]').forEach(el=>{
       const key=el.dataset.prop,v=get(key);
       if(el.type==='range'){
         tg(el,Math.round(v));const o=el.nextElementSibling;o.value=Math.round(v)+o.dataset.unit;
       }else{
         el.value=v;if(el.type==='color')el.previousElementSibling.value=v.toUpperCase();
       }
    });
    all('[data-choose]').forEach(el=>mark(el,String(get(el.dataset.choose))===el.dataset.val));
    all('.ph-look').forEach((el,i)=>mark(el,s.bg===looks[i].bg&&s.shape===looks[i].shape&&s.surface===looks[i].surface));
    all('.ph-pieces button').forEach((el,i)=>mark(el,i===selected));
    all('nav button').forEach(el=>mark(el,el.dataset.act==='tab-'+tab));
    for(let id of ['spin','sweep','loop']){mark(act(id),s[id]);mark(act(id+'2'),s[id])}
    act('undo').disabled=!undo.length;act('redo').disabled=!redo.length;
    $('.ph-length').value=s.period+' s';
    photo.classList.toggle('ph-check',s.surface==='clear');
    $('.ph-tag').textContent=(s.single?'单张　':'')+(s.ratio==='auto'?'自由画幅':s.ratio)+'　'+Math.round(s.camera.zoom)+'%';
    resize();
 }
 function rebuild(keep=true){
    refreshLight=null;
    const y=keep?fields.scrollTop:0;
    fields.innerHTML=({set:setPanel,run:runPanel,light:lightPanel,camera:lensPanel})[tab]();
    if(tab==='light')mountLamps();
    fields.scrollTop=y;sync();
 }
 const state=()=>JSON.stringify(s);
 function remember(before){
    if(before&&before!==state()){
       if(undo.at(-1)!==before)undo.push(before);
       if(undo.length>48)undo.shift();redo.length=0;
    }
 }
 function restore(stack,to){
    if(!stack.length)return;
    to.push(state());s=JSON.parse(stack.pop());device.select(s.single?s.sheetIndex:-1);selected=Math.min(selected,s.pieces.length-1);rebuild();request();
 }
 function resize(){
    const a=box.clientWidth,b=box.clientHeight;
    if(!a||!b)return;
    const r=s.ratio==='auto'?a/b:s.ratio.split(':').reduce((x,y)=>+x/+y);
    const w=Math.min(a,b*r),h=w/r;
    photo.style.width=w+'px';photo.style.height=h+'px';
    dpr=host.quality(w,h);
    size=[Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr))];
    request();
 }
 function request(){
    if(!frameId&&alive&&!document.hidden)frameId=requestAnimationFrame(paint);
 }
 function play(value){
    running=value;stamp=0;
    if(running&&phase>=1)phase=0;
    act('play').innerHTML=icon(running?'pause':'play');
    act('play').setAttribute('aria-pressed',String(running));
    refreshLight?.();
    request();
 }
 function paint(now){
    frameId=0;
    if(!alive||snapping||!size[0])return;
    const status=document.getElementById('finishStatus'),banner=$('.ph-material-status');
    const busy=status?.dataset.phase==='busy',failed=status?.dataset.phase==='error';
    banner.hidden=!busy&&!failed;
    if(!banner.hidden)banner.textContent=busy?'正在生成纸纹和印后工艺…':status.textContent;
    if(running&&stamp){
       phase+=Math.max(0,now-stamp)/(s.period*1000);
       if(phase>=1){if(s.loop)phase%=1;else{phase=1;play(false)}}
    }
    stamp=now;
    try{
       const moving=running||!!drag;
       const q=moving?Math.min(1,Math.sqrt(1000000/(size[0]*size[1]))):1;
       const f=device.draw(s,phase,Math.round(size[0]*q),Math.round(size[1]*q),moving);worldHeight=f.scale;
       tg($('#ph-time'),phase*1000);
       $('.ph-now').value=(phase*s.period).toFixed(1)+' s';
       $('.ph-now').title='转台 '+Math.round((f.yaw%360+360)%360)+'°';
    }catch(error){running=false;notice('渲染失败 · '+error.message);console.error(error);return}
    if(running)request();
 }
 function checkVisible(){stamp=0;if(!document.hidden)request()}
 function snapshot(){
    if(snapping)return;
    if(document.getElementById('finishStatus')?.dataset.phase==='busy')return;
    let edge=Math.min(s.pixels,host.renderer.capabilities.maxTextureSize);
    const dims=size.map(n=>Math.max(1,Math.round(n*edge/Math.max(...size))));
    const resume=running;play(false);snapping=true;act('shoot').disabled=true;
    function finish(){
       if(!alive)return;
       snapping=false;act('shoot').disabled=false;play(resume);
    }
    try{
       device.draw(s,phase,...dims);
       device.photo().toBlob(blob=>{
          if(!blob){notice('导出失败，请尝试较小尺寸');return}
          const a=document.createElement('a'),url=URL.createObjectURL(blob);
          a.download=(host.title||'纸艺').replace(/[\\/:*?"<>|]/g,'-')+'-摄影棚-'+Date.now()+'.png';
          a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
          if(alive)notice('已导出 PNG　'+dims.join(' × ')+' px');
       },'image/png');
    }catch(e){notice('拍摄失败 · '+e.message)}finally{finish()}
 }
 function close(save){
    if(!alive)return;
    if(!save&&original!==state()&&!confirm('放弃本次摄影棚调整并返回工作台？'))return;
    alive=false;cancelAnimationFrame(frameId);clearTimeout(noticeTimer);robs.disconnect();
    document.removeEventListener('visibilitychange',checkVisible);window.removeEventListener('beforeunload',warn);
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
    canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);
    canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('contextmenu',prevent);
    root.close();root.remove();device.dispose();
    host.close(save?clean({...s,camera:s.projectLens||s.camera,phase}):null);
 }
 const warn=e=>{if(state()!==original){e.preventDefault();e.returnValue=''}};
 root.oncancel=e=>{e.preventDefault();close(false)};
 root.addEventListener('click',e=>{
    let el=e.target.closest('button');
    if(!el)return;
    const before=state(),id=el.dataset.act||'', [op,n]=id.split('-');
    if(el.dataset.choose){
       const [o,k]=field(el.dataset.choose),v=el.dataset.val;
       if(k==='single'&&s.single!==(v==='true')){
          device.select(v==='true'?s.sheetIndex:-1);
          if(v==='true'){s.projectLens=s.camera;s.camera=device.view()}
          else{s.camera=s.projectLens;delete s.projectLens}
       }
       o[k]=typeof o[k]==='boolean'?v==='true':v;
       if(el.dataset.choose==='bg'&&s.surface==='clear')s.surface='paper';
    }else if(op==='tab'){tab=n;rebuild(false);return}
    else if(op==='play'){play(!running);return}
    else if(op==='restart'){phase=0;stamp=0;request();return}
    else if(op==='undo')return restore(undo,redo);
    else if(op==='redo')return restore(redo,undo);
    else if(op==='cancel'||op==='apply')return close(op==='apply');
    else if(op==='shoot'||op==='photo')return snapshot();
    else if(op==='spin'||op==='sweep'||op==='spin2'||op==='sweep2'||op==='loop'){
       const key=op.replace('2','');
       if(key==='spin')switchSpin();else s[key]=!s[key];
       if(!s.spin&&!s.sweep)play(false);
       else if(s[key]&&key!=='loop'&&!running)play(true);
    }else if(op==='pose'){
       s.pitch=({flat:0,lean:65,up:90,clear:0})[n];
       if(n==='clear')Object.assign(s,{offsetX:0,offsetZ:0,lift:0});
       if(device.flat)Object.assign(s.camera,{az:s.pitch?15:0,el:s.pitch?17:64,zoom:100,panX:0,panY:0});
    }else if(op==='look'){
       const p=copy(looks[n]);s={...s,...p};delete s.name;
    }
    else if(op==='add'||op==='dup'){
       if(s.pieces.length>=16)return notice('最多可布置 16 件道具');
       const sign=s.pieces.length%2?-1:1;
       let piece={kind:n,tint:['#b8c5b5','#d1ab90','#a4a8ba','#ede9df'][s.pieces.length%4],x:52*sign,z:-18,w:24,h:32,d:26,y:0,yaw:0,locked:false,hidden:false};
       if(s.shape!=='none')piece.y=s.height;
       if(n==='panel')Object.assign(piece,{x:24,z:-82,w:115,h:92,d:3,yaw:-12,y:0});
       if(op==='dup')piece={...obj(),x:clamp(obj().x+14,-180,180),locked:false,hidden:false};
       selected=s.pieces.push(piece)-1;
    }else if(op==='pick')selected=+n;
    else if(op==='delete'){s.pieces.splice(selected,1);selected=Math.min(selected,s.pieces.length-1)}
    else if(op==='lock')obj().locked=!obj().locked;
    else if(op==='hide')obj().hidden=!obj().hidden;
    else if(op==='home')s.camera=device.view();
    else if(op==='front'||op==='angle'||op==='top'){
       const [az,el]=({front:[0,5],angle:[42,device.flat?46:28],top:[0,89.99]})[op];
       Object.assign(s.camera,{az,el,zoom:100,panX:0,panY:0});
    }else if(op==='recenter')Object.assign(s.camera,{zoom:100,panX:0,panY:0});
    else if(op==='near')Object.assign(s.camera,{zoom:185,el:device.flat?64:31});
    else if(op==='view'){s.views[n]=copy(s.camera);notice('已记住机位 0'+(+n+1))}
    else if(op==='load')s.camera=copy(s.views[n]);
    remember(before);rebuild();
    if(op==='add'||op==='dup'||op==='pick')fields.scrollTop=fields.scrollHeight;
 });
 root.oninput=e=>{
   let el=e.target;
   if(el.id==='ph-time'){phase=+el.value/1000;play(false);return}
   const k=el.dataset.prop;if(!k)return;
   if(from===null)from=state();
   const [o,p]=field(k);o[p]=typeof o[p]==='number'?+el.value:el.value;
   if(k==='camera.el'&&o[p]>=90)o[p]=89.99;
   if(k==='sheetIndex'){device.select(s.sheetIndex);s.camera=device.view()}
   if(k==='start')play(false);
   sync();
 };
 root.onchange=e=>{
   if(!e.target.dataset.prop)return;
   remember(from);from=null;
   sync();
 };
 root.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey){
       const k=e.key.toLowerCase();
       if(['z','y','s'].includes(k)){e.preventDefault();act(k==='s'?'shoot':k==='y'||e.shiftKey?'redo':'undo').click()}
       return;
    }
    if(e.code==='Space'&&!e.target.matches('select,input[type=color]')){e.preventDefault();if(!e.repeat)play(!running)}
    if(e.key.toLowerCase()==='f')act('home').click();
 };
const point=e=>{
   const r=canvas.getBoundingClientRect();
   return [(e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height];
 };
 function down(e){
   if(drag||e.button>2)return;
   e.preventDefault();
   const pos=point(e),hit=e.button===0&&!e.shiftKey?device.hit(...pos):-1;
   let mode=e.button!==0||e.shiftKey?'pan':'orbit';
   if(hit>=0){
      selected=hit;
      if(tab!=='set')tab='set';rebuild();fields.scrollTop=fields.scrollHeight;
      if(!obj().locked)mode='piece';
   }
   const y=mode==='piece'?(obj().y+(obj().kind==='orb'?obj().w:obj().h)*.5)*.01:0;
   drag={mode,id:e.pointerId,x:e.clientX,y:e.clientY,src:copy(s),base:state(),height:y,pt:device.onPlane(...pos,y),resume:running};
   canvas.setPointerCapture(e.pointerId);play(false);
 }
 function move(e){
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,c=s.camera,b=drag.src.camera;
   if(drag.mode==='orbit'){
      c.az=((b.az-dx*.35+3780)%360)-180;c.el=clamp(b.el+dy*.32,1,89.99);
   }else if(drag.mode==='pan'){
      const d=worldHeight*100/canvas.clientHeight;
      c.panX=clamp(b.panX-dx*d,-170,170);c.panY=clamp(b.panY+dy*d,-170,170);
   }else if(obj()&&drag.pt){
      const p=device.onPlane(...point(e),drag.height),o=drag.src.pieces[selected];
      if(p&&o){obj().x=clamp(o.x+(p.x-drag.pt.x)*100,-180,180);obj().z=clamp(o.z+(p.z-drag.pt.z)*100,-180,180)}
   }
   sync();
 }
 function up(e){
   if(!drag||drag.id!==e.pointerId)return;
   const d=drag;drag=null;remember(d.base);play(d.resume);sync();
 }
 function wheel(e){
   e.preventDefault();if(drag)return;
   const now=performance.now(),before=state();
   s.camera.zoom=clamp(s.camera.zoom*Math.exp(-e.deltaY*.0012),30,450);
   if(!previousTime||now-previousTime>280)remember(before);
   previousTime=now;sync();
 }
 function prevent(e){e.preventDefault()}
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);
 canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('contextmenu',prevent);
 const robs=new ResizeObserver(resize);robs.observe(box);
 window.addEventListener('beforeunload',warn);document.addEventListener('visibilitychange',checkVisible);
 root.showModal();rebuild();play(false);act('play').focus();
 return {refresh(){device.invalidate();request()}};
}

return open;
}