'use strict';
const $=id=>document.getElementById(id),view=$('view'),engine=new Engine(view);
const {cell,pos,zones,unit}=World;
const camera={x:22.4,y:1.8,z:38.4,yaw:0,pitch:-.12,fov:1.18};
const historyBack=[],historyNext=[];
let doc=Project.base(),selected=null,dirty=true,mesh,node,keys={},snap=true,drag=null,prev=0;
const note=t=>$('status').textContent=t;
const choice=()=>doc.entities.find(e=>e.id===selected);
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const clamp=Game.clamp;
function reset(){
  Object.assign(camera,doc.spawn,{y:1.78,pitch:-.17});
}
function change(){
  historyBack.push(structuredClone(doc));if(historyBack.length>80)historyBack.shift();
  historyNext.length=0;dirty=true
}
function undo(from,to){
  if(!from.length)return;
  to.push(doc);doc=from.pop();dirty=true;refresh()
}
function adjust(x){return snap?Math.round(x*4)/4:Math.round(x*100)/100}
function floorPoint(e){
  const r=view.getBoundingClientRect(),a=camera.yaw,b=camera.pitch,k=2*Math.tan(camera.fov*.5)/r.height;
  const u=(e.clientX-r.left-r.width/2)*k,v=(r.height/2-e.clientY+r.top)*k;
  const len=-camera.y/(Math.sin(b)+v*Math.cos(b));
  if(len<=0||len>65)return null;
  const w=Math.cos(b)-v*Math.sin(b);
  return {x:adjust(camera.x+len*(Math.sin(a)*w+Math.cos(a)*u)),z:adjust(camera.z+len*(-Math.cos(a)*w+Math.sin(a)*u))}
}
function add(kind,q){
  if(!q||Game.solid(doc,q.x,q.z))return note('Выберите свободное место на полу');
  if(doc.entities.length>=250)return note('Достигнут предел в 250 объектов');
  change();selected=1+Math.max(0,...doc.entities.map(a=>a.id));
  doc.entities.push({id:selected,kind,...q,y:0,angle:0,scale:1,variant:0,tint:'#ffffff',solid:false});
  refresh()
}
function refresh(){
  $('zone').value=doc.zone;$('seed').value=doc.seed;$('light').value=doc.light;$('fog').value=hex(doc.fog);
  $('count').textContent=doc.entities.length;
  $('layers').replaceChildren();
  for(let a of doc.entities){
    const b=document.createElement('button');b.textContent='◇  '+a.kind+' · '+a.id;
    b.className=selected===a.id?'selected':'';
    b.onclick=()=>{selected=a.id;refresh()};$('layers').append(b)
  }
  const a=choice();
  if(!a){$('inspect').innerHTML='<p>Выберите модель из библиотеки или перетащите её на пол. Процедурный фон изменяется на карте и через сид.</p>';return}
  $('inspect').innerHTML='<b>'+a.kind+' #'+a.id+'</b>'+['x','y','z','angle','scale','variant'].map((k,i)=>'<label>'+['X','Y','Z','Поворот °','Масштаб','Вариант'][i]+'<input type="number" data-k="'+k+'" step="'+[.25,.1,.25,15,.1,1][i]+'" value="'+(k==='angle'?Math.round(a[k]*180/Math.PI):a[k])+'"></label>').join('')+
    '<label>Тон<input type="color" data-k="tint" value="'+a.tint+'"></label><label>Коллизия<input type="checkbox" data-k="solid" '+(a.solid?'checked':'')+'></label><button id="copy">Копия</button> <button id="remove">Удалить</button>';
  $('inspect').querySelectorAll('input').forEach(input=>input.onchange=()=>{
    const k=input.dataset.k;change();
    a[k]=k==='solid'?input.checked:k==='tint'?input.value:k==='angle'?+input.value*Math.PI/180:+input.value;
    try{Project.validate(doc)}catch(e){note(e.message);undo(historyBack,historyNext)}
    refresh()
  });
  $('remove').onclick=()=>{change();doc.entities=doc.entities.filter(v=>v!==a);selected=null;refresh()};
  $('copy').onclick=()=>{if(doc.entities.length===250)return;change();selected=Math.max(...doc.entities.map(e=>e.id))+1;doc.entities.push({...a,id:selected,x:Math.min(43,a.x+.6)});refresh()}
}
function shelf(){
  $('assets').replaceChildren();
  for(const kind of Props.names.filter(a=>a.includes($('search').value.toLowerCase()))){
    const b=document.createElement('button');b.textContent=kind;b.draggable=true;
    b.onclick=()=>add(kind,{x:adjust(camera.x+Math.sin(camera.yaw)*2.5),z:adjust(camera.z-Math.cos(camera.yaw)*2.5)});
    b.ondragstart=e=>e.dataTransfer.setData('text/plain',kind);$('assets').append(b)
  }
}
function mini(){
  const c=$('mini').getContext('2d');
  for(let j=0;j<15;j++)for(let i=0;i<15;i++){
    c.fillStyle=doc.grid[j][i]?'#141516':'#514c41';c.fillRect(i*20,j*20,19,19)
  }
  for(const [a,col] of [...doc.entities.map(a=>[a,'white']),[doc.spawn,'#ff762a'],[camera,'#72f1ed']]){
    c.fillStyle=col;c.fillRect(a.x*20/unit+6,a.z*20/unit+6,8,8)
  }
}
$('mini').onclick=e=>{
  const x=Math.floor(e.offsetX*15/e.target.clientWidth),z=Math.floor(e.offsetY*15/e.target.clientHeight);
  if(x<=0||x>=14||z<=0||z>=14)return;
  change();
  if(e.shiftKey)doc.spawn={...pos(x,z),yaw:camera.yaw};
  else doc.grid[z][x]^=1;
  try{Project.validate(doc)}catch(e){note(e.message);undo(historyBack,historyNext)}
};
view.oncontextmenu=e=>e.preventDefault();
view.ondragover=e=>e.preventDefault();
view.ondrop=e=>{e.preventDefault();const kind=e.dataTransfer.getData('text/plain');if(Props.names.includes(kind))add(kind,floorPoint(e))};
view.onpointerdown=e=>{
  view.setPointerCapture(e.pointerId);
  if(e.button===2){drag='look';return}
  const q=floorPoint(e);
  if(!q)return;
  selected=doc.entities.find(a=>World.dist(q,a)<a.scale*.72)?.id;
  if(choice()){drag='move';change()}refresh()
};
view.onpointermove=e=>{
  if(drag==='look'){camera.yaw+=e.movementX*.004;camera.pitch=clamp(camera.pitch-e.movementY*.004,-1.45,1.45)}
  if(drag==='move'){
    const q=floorPoint(e);if(q&&!Game.solid({grid:doc.grid},q.x,q.z)){Object.assign(choice(),q);dirty=true}
  }
};
view.onpointerup=view.onpointercancel=()=>{if(drag==='move')refresh();drag=null};
function save(){
  try{localStorage.setItem(Project.slot,JSON.stringify(Project.validate(doc)));note('Сцена сохранена в браузере');return true}
  catch(e){note(e.message);return false}
}
function download(url,file){
  const a=document.createElement('a');a.download=file;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('save').onclick=save;
$('export').onclick=()=>{if(save())download(URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'})),'threshold.scene.json')};
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  try{const parsed=Project.validate(JSON.parse(await e.target.files[0].text()));change();doc=parsed;selected=null;reset();refresh();note('Сцена загружена')}
  catch(e){note(e.message)}
};
$('test').onclick=()=>{if(save())location.href='index.html?studio=1'};
$('undo').onclick=()=>undo(historyBack,historyNext);$('redo').onclick=()=>undo(historyNext,historyBack);
$('reset').onclick=reset;$('snap').className='active';$('snap').onclick=()=>{$('snap').classList.toggle('active');snap=!snap};
$('shot').onclick=()=>{render(performance.now(),true);view.toBlob(b=>download(URL.createObjectURL(b),'threshold.png'))};
$('search').oninput=shelf;
$('light').onchange=()=>{change();doc.light=+$('light').value};
$('fog').onchange=()=>{change();doc.fog=parseInt($('fog').value.slice(1),16)};
$('zone').innerHTML=zones.map(z=>'<option value="'+z.id+'">'+z.id+' • '+z.name+'</option>').join('');
$('generate').onclick=()=>{
  change();doc=Project.base(+$('zone').value,clamp(Math.trunc(+$('seed').value),0,9999999));selected=null;reset();refresh()
};
onkeydown=e=>{
  if(['INPUT','SELECT'].includes(e.target.tagName))return;
  if(e.ctrlKey){if(e.code==='KeyZ')$('undo').click();if(e.code==='KeyY')$('redo').click();return}
  if(e.code==='Delete')$('remove')?.click();keys[e.code]=1
};
onkeyup=e=>keys[e.code]=0;onblur=()=>keys={};
function render(ms,shot=false){
  const dt=clamp((ms-prev)/1000,.001,.1);prev=ms;
  const dir=(a,b)=>((keys['Key'+a]||0)-(keys['Key'+b]||0))*dt*5;
  camera.x+=dir('D','A')*Math.cos(camera.yaw)+dir('W','S')*Math.sin(camera.yaw);
  camera.z+=dir('D','A')*Math.sin(camera.yaw)-dir('W','S')*Math.cos(camera.yaw);
  camera.y=clamp(camera.y+dir('E','Q'),.15,12);
  if(dirty){const s=Game.create(doc.seed);node=Project.apply(doc,s);mesh=Scene.level(node,doc.seed)}
  const m=Scene.animated({nodes:{[doc.zone]:node},players:{},time:ms*.001}, {...camera,zone:doc.zone,mind:100},ms*.001),a=choice();
  if(a&&!shot){m.pose(a.x,a.y+.04,a.z);m.rod([0,0,0],[.9,0,0],.02,0xff3311,.01,4);m.rod([0,0,0],[0,1,0],.02,0x33ff44,.01,4);m.rod([0,0,0],[0,0,.9],.02,0x4477ff,.01,4)}
  engine.render(camera,{...zones[doc.zone],light:doc.light,fog:doc.fog},dirty?mesh:null,m,ms*.001,shot?1:.8);
  dirty=false;mini();
  $('stats').textContent=Math.round(1/dt)+' FPS  /  '+Math.round((mesh.data.length+m.data.length)/30)+' △';
  if(!shot)requestAnimationFrame(render)
}
try{const saved=localStorage.getItem(Project.slot);if(saved)doc=Project.validate(JSON.parse(saved))}catch(e){note(e.message)}
shelf();refresh();reset();requestAnimationFrame(render);
