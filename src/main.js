'use strict';
const $=id=>document.getElementById(id);
let engine;
try{engine=new Engine($('screen'))}catch(err){$('fatal').hidden=false;$('fatal').textContent=err.message;throw err}
$('wave').innerHTML=Array.from({length:39},(_,i)=>'<u style="height:'+(3+Math.abs(Math.sin(i*.65)**3*Math.cos(i*.38))*23)+'px;animation-delay:-'+i*.15+'s"></u>').join('');
const empty=new Mesh();
let sceneKey='';
function menuFrame(t){
  const scene=sceneKey==='menu'?null:Scene.menu();sceneKey='menu';
  engine.render({x:.03*Math.sin(t*.21),y:1.54,z:5.09,yaw:-.107+Math.sin(t*.135)*.014,pitch:-.017,fov:1.03},{...World.zones[0],light:1.22,beacon:[4.34,-8.7]},scene,empty,t,prefs.quality);
  $('clock').textContent=new Date(t*1000).toISOString().slice(11,19)
}
const {roles,names,zones,kinds,dist,tiers,costs,beasts,tips,unit}=World;
const overlay=$('overlay'),panel=$('panel'),hud=$('hud'),ui=hud.getContext('2d');
const studio=new URLSearchParams(location.search).has('studio');
const slot='threshold.solo.v2';
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function write(key,v){try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}}
const prefs={volume:.42,sens:1,quality:.9,bob:true,name:'Странник',...read('threshold.settings')};
let state=null,me='solo',room=null,screenName='menu',role=0,mode='solo',yaw=0,pitch=0,keys={},queue=[],prevTime=0,lastSave=0,lastYawZone=-1,saveError=false;
engine.setTexture(prefs.texture||0);
const player=()=>state?.players[me];
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const btn=(a,t,cl='',attrs='')=>'<button data-act="'+a+'" class="'+cl+'" '+attrs+'>'+t+'</button>';
const row=(...v)=>'<div class="row">'+v.join('')+'</div>';
const back=()=>btn('back','← Назад');
function release(){keys={};document.exitPointerLock?.()}
function show(name,title,content,wide=false,tag='Порог   /   M.E.G.'){
  screenName=name;release();overlay.hidden=false;
  panel.className=wide?'wide':'';
  panel.innerHTML='<div class="tag">'+tag+'</div><h1>'+title+'</h1>'+content;
  panel.scrollTop=0
}
function lock(){
  if(!document.pointerLockElement)try{hud.requestPointerLock()?.catch(()=>{})}catch{}
}
function play(){
  screenName='play';overlay.hidden=true;$('menu').hidden=true;keys={};lock()
}
function save(){
  if(!studio&&state&&!room&&!state.end){saveError=!write(slot,state);lastSave=state.time}
}
function menu(){
  save();
  if(room)post('/leave',room).catch(()=>{});
  room=null;state=null;queue=[];release();screenName='menu';
  overlay.hidden=true;$('menu').hidden=false;ui.clearRect(0,0,hud.width,hud.height);
  $('soloText').textContent=read(slot)?'Продолжить':'Одиночная игра'
}
function pause(){
  save();
  show('pause',room?'Экспедиция':'Пауза','<p>'+(room?'Комната '+esc(room.code)+' • мир продолжает жить':saveError?'Не удалось сохранить в этом браузере':'Экспедиция сохранена в браузере')+'</p><div class="stack">'+
    btn('play','Вернуться','primary')+btn('guide','Полевой журнал')+btn('settings','Настройки')+
    (!room?btn('restart','Новая экспедиция'):'')+btn('menu',studio?'Вернуться в редактор':'Главное меню')+'</div>')
}
function guide(){
  const controls=[['W A S D','Движение. Мышь или стрелки поворачивают камеру.'],['Shift / C','Бег и тихий шаг. Шум привлекает существ.'],['E','Подобрать, торговать, отдохнуть или пройти в разрыв.'],['F / X','Фонарь «Шахтёр» и вспышка.'],['1 / 2','Выпить миндальную воду или использовать аптечку.'],['3 / G','Импульс огнесоли или приманка для Ищейки.'],['Q / R','Способность роли и переносной Якорь. Нажмите R рядом, чтобы снять маяк.'],['B','Строить или улучшить базу. Стойте на месте до завершения.'],['Z / K','Пробить стену огнесолью или стабилизировать разрыв смолой. K применяет ключ у разрыва.'],['M / I','Карта с заметками и рюкзак.'],['Enter / Esc','Ближний чат и меню. В кооперативе время не останавливается.']];
  show('guide','Полевой журнал',
    '<p>От Лобби идите на север в Лес, на запад в Трубы, на восток через Склад к Океану. У каждого узла в центре ищите бирюзовый фрагмент. Соберите три и возвращайтесь в центр Лобби.</p>'+
    '<p>На карте Лобби к западу от центра есть пятый разрыв. За ним 1024 сектора с полевыми архивами. Выполните условие, затем активируйте терминал в центре. В каждом восьмом секторе западный разрыв возвращает в Лобби.</p><p>Другой путь предлагает M.E.G. Отнесите пять образцов смолы к радио в Лобби. Разрыв в Ядро откроется в центре Лобби. Построенные Врата тоже ведут к Ядру.</p>'+
    '<div class="list">'+controls.map(([k,t])=>'<kbd>'+k+'</kbd><span>'+t+'</span>').join('')+'</div>'+
    '<h3>Справочник наблюдений</h3>'+beasts.map((n,i)=>'<p><b>'+n+'</b> · '+tips[i]+'</p>').join('')+
    '<p>Якорь возвращает рассудок и служит точкой возрождения, но шумит и привлекает существ. В стабильных зонах базы постоянны, в нестабильных теряют прочность. В аномальных узлах можно поставить только Якорь.</p>'+
    '<p>Сеть запоминает шум. При стабильности ниже 25% стены могут сместиться. Заметки в Лобби и на Складе исчезают через три минуты. При низком рассудке не доверяйте всему, что видите.</p>'+row(back()),true)
}
function settings(){
  show('settings','Настройки',[['volume','Громкость',0,1],['sens','Чувствительность мыши',.25,2.5],['quality','Масштаб рендера',.45,1]].map(([k,t,min,max])=>
    '<label>'+t+' <span class="stat" id="'+k+'Val">'+Math.round(prefs[k]*100)+'%</span><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" step=".05" value="'+prefs[k]+'"></label>').join('')+
    '<label>Материалы · активно '+engine.resolution+' px<select id="texture"><option value="0">Авто</option><option value="1024">1K</option><option value="2048">2K</option><option value="4096">4K</option><option value="8192">8K · от 342 МиБ видеопамяти</option></select></label><label>Покачивание камеры<select id="bob"><option value="1">Включено</option><option value="0">Выключено</option></select></label>'+row(back()));
  $('texture').value=prefs.texture||0;
  $('bob').value=prefs.bob?'1':'0';
  panel.querySelectorAll('input,select').forEach(el=>el.oninput=()=>{
    prefs[el.id]=el.id==='bob'?!!+el.value:+el.value;
    if($(el.id+'Val'))$(el.id+'Val').textContent=Math.round(+el.value*100)+'%';
    if(el.id==='texture')engine.setTexture(+el.value);
    if(el.id==='volume')Sound.start(prefs.volume);
    write('threshold.settings',prefs)
  })
}
function choose(multiplayer){
  mode=multiplayer?'multi':'solo';
  const fields='<div class="flow"><label>Позывной<input id="nickname" maxlength="18" value="'+esc(prefs.name)+'"></label>'+
    (multiplayer?'<label>Код комнаты<input id="room" maxlength="16" placeholder="Например, SIGMA"></label>':'')+'</div>';
  show('choose','Выбор роли',fields+
    (multiplayer?'<p>Одинаковый код на одном сервере объединяет до шести игроков. Новая комната создаётся при первом входе.</p>':'')+
    '<div class="grid">'+roles.map(([r,d],i)=>btn('role','<span class="stat">0'+(i+1)+'</span> &nbsp; '+r+'<p>'+d+'</p>',role===i?'selected':'','data-i="'+i+'"')).join('')+'</div>'+
    '<div class="error" id="err"></div>'+row(back(),btn('begin',multiplayer?'Войти в комнату →':'Начать экспедицию →','primary')),true,multiplayer?'Сетевая экспедиция  /  2–6':'Одиночная экспедиция');
  if(multiplayer&&location.protocol==='file:')$('err').textContent='Для кооператива запустите node server.js и перейдите на адрес сервера. Одиночная игра работает офлайн.'
}
async function post(path,data){
  const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)});
  const v=await res.json();if(!res.ok)throw Error(v.error||'Сервер недоступен');return v
}
async function begin(resume=false){
  if(!resume){prefs.name=$('nickname').value.trim()||'Странник';write('threshold.settings',prefs)}
  if(!resume&&mode==='multi'){
    const err=$('err'),button=panel.querySelector('[data-act=begin]');
    button.disabled=true;
    try{
      const data=await post('/join',{room:$('room').value,name:prefs.name,role});
      const {id,token,code}=data;
      if(!err.isConnected){post('/leave',{code,token}).catch(()=>{});return}
      me=id;room={code,token};state=data.state;
    }catch(e){button.disabled=false;err.textContent=location.protocol==='file:'?'Для сетевой игры откройте игру через сервер Node.js.':e.message;return}
  }else{
    me='solo';room=null;
    state=resume?read(slot):Game.create(Math.floor(Math.random()*1e8));
    if(!resume)Game.addPlayer(state,me,prefs.name,role)
  }
  pitch=0;yaw=player().yaw;queue=[];lastYawZone=player().zone;sceneKey='';save();play();if(room)sync(room)
}
function input(){
  return {x:+!!keys.KeyD-!!keys.KeyA,z:+!!keys.KeyW-!!keys.KeyS,run:!!(keys.ShiftLeft||keys.ShiftRight),quiet:!!(keys.KeyC||keys.ControlLeft),yaw}
}
function send(cmd,value){
  if(!state)return;
  if(room)queue.push({cmd,value});
  else Game.act(state,player(),cmd,value)
}
async function sync(session){
  if(room!==session)return;
  try{
    const next=await post('/input',{...session,...(screenName==='play'?input():{yaw}),...queue.shift()});
    if(room!==session)return;
    state=next;
    setTimeout(()=>sync(session),42)
  }catch(e){
    if(room===session){menu();show('error','Сигнал потерян','<p>'+esc(e.message)+'</p>'+row(back()))}
  }
}
function costText(c){return Object.entries(c).map(([k,v])=>names[k]+' ×'+v).join(' · ')}
function inventory(){
  const p=player(),n=state.nodes[p.zone],base=Game.baseAt(n,p),lv=base?.level||0;
  show('bag','Рюкзак  '+Game.load(p)+' / '+p.cap,
    '<div class="grid">'+Object.entries(p.bag).filter(([,v])=>v).map(([k,v])=>btn('drop',names[k]+' ×'+v+'<p>Выложить один предмет</p>','','data-i="'+k+'"')).join('')+'</div>'+
    '<h3>'+(lv?tiers[lv-1]+' · '+Math.ceil(base.hp)+'%':'Строительство')+'</h3><p>'+
    (zones[n.id].type===2||n.id===10?'Доступен только Якорь':lv===4?'Врата готовы':tiers[lv]+' [B] — '+costText(costs[lv]))+
    '</p><p>'+roles[p.role][0]+' [Q] · '+roles[p.role][1]+'</p>'+row(btn('play','Закрыть','primary'),btn('drink','Вода [1]'),btn('heal','Аптечка [2]')),true)
}
function mapView(){
  const p=player(),n=state.nodes[p.zone];
  const known=a=>p.role===5||a.fixed||state.path.includes(n.id+'-'+a.dir);
  show('map',zones[n.id].name+'  /  '+kinds[zones[n.id].type].toLowerCase(),
    '<div class="maprow"><canvas id="map" width="510" height="510"></canvas><div><div class="tag">Детектор реальности</div>'+
    '<p>Стабильность '+Math.ceil(n.st)+'% · '+state.seen.length+' из 1035 узлов</p>'+
    n.portals.map(a=>'<p><b>'+['Север','Восток','Юг','Запад','Центр','Архивы'][a.dir]+'</b> — '+(known(a)?zones[a.to].name:'?')+'</p>').join('')+
    '<div class="meta">Оранжевый — проходы<br>Бирюзовый — цель<br>Белый — припасы</div>'+
    n.notes.map((a,i)=>'<p>'+(i+1)+'. '+esc(a.text)+'</p>').join('')+
    '<label>Заметка здесь<input maxlength="40" id="note"></label>'+btn('note','Поставить отметку')+'</div></div>'+
    row(btn('play','Вернуться','primary'),btn('guide','Журнал')),true);
  const c=$('map').getContext('2d'),d=34,f=x=>d*(x/unit+.5);
  for(let z=0;z<15;z++)for(let x=0;x<15;x++){
    c.fillStyle=n.grid[z][x]?'#0c0c09':'#514c3b';c.fillRect(x*d,z*d,d-1,d-1)
  }
  const dot=(a,k,color)=>{c.fillStyle=color;c.beginPath();c.arc(f(a.x),f(a.z),k,0,Math.PI*2);c.fill()};
  for(let a of n.items){const goal=['shard','core','radio','record'].includes(a.type);dot(a,goal?8:3,goal?'#78fce1':'#ded6bb')}
  for(let a of n.portals)dot(a,8,'#ff6320');
  if(state.anchor?.zone===n.id)dot(state.anchor,9,'#ffd44c');
  for(let a of n.bases)dot(a,10,'#98aaff');
  for(let a of Game.local(state,p))dot(a,6,'#68ff89');
  if(p.scan>state.time)for(let a of n.mobs)if(a.gone<=state.time)dot(a,8,'#ff4054');
  c.font='bold 20px monospace';c.fillStyle='#ffae48';n.notes.forEach((v,i)=>c.fillText(i+1,f(v.x)+8,f(v.z)-6));
  c.translate(f(p.x),f(p.z));c.rotate(yaw);c.fillStyle='white';c.beginPath();c.moveTo(0,-14);c.lineTo(-8,9);c.lineTo(0,5);c.lineTo(8,9);c.fill()
}
function decide(){
  show('decision','Ядро слышит вас','<p>По ту сторону дрожит знакомое окно. На вашей карточке M.E.G. стоит отметка «списан». Чей голос вы пропустите наружу?</p><div class="stack">'+
    (state.rep?btn('finish','Передать координаты M.E.G.','','data-i="1"'):'')+
    (state.shards.length===3?btn('finish','Разорвать связь и выйти','','data-i="2"'):'')+
    (room?btn('finish','Ритуал Сети • шесть голосов','','data-i="3"'):'')+btn('leaveCore','Отойти')+'</div>')
}
function ending(){
  const [title,txt]=[[],['Обратная связь','Вы открыли Врата. В эфире M.E.G. уже звучат шесть новых позывных. На обороте очередной карты проступает ваше лицо.'],['По ту сторону','Вы ломаете последний осколок и слышите дождь на крыше родного дома. Впервые за много дней лампа над головой молчит.'],['Сеть помнит','Шесть пульсов слились в один. Вы стали новым узлом. В ваших коридорах никогда не погаснет свет.']][state.end];
  if(!studio&&!room)try{localStorage.removeItem(slot)}catch{}
  show('ending',title,'<p>'+txt+'</p><div class="meta">'+state.seen.length+' узлов · '+Math.ceil(state.time/60)+' мин</div>'+row(btn('menu','В главное меню','primary')),false,'Конец экспедиции  /  0'+state.end)
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  Sound.start(prefs.volume);
  const i=button.dataset.i;
  switch(button.dataset.act){
    case 'solo':return read(slot)?begin(true):choose(false);
    case 'multi':return choose(true);
    case 'role':role=Number(i);panel.querySelectorAll('[data-act=role]').forEach((a,j)=>a.classList.toggle('selected',j===role));break;
    case 'begin':return begin();
    case 'restart':return choose(false);
    case 'settings':return settings();
    case 'guide':return guide();
    case 'back':return state?pause():menu();
    case 'menu':if(studio){location.href='editor.html';return}return menu();
    case 'play':return play();
    case 'heal':case 'drink':send(button.dataset.act);play();break;
    case 'drop':send('drop',i);if(room)play();else inventory();break;
    case 'note':send('note',$('note').value);play();break;
    case 'chat':send('chat',$('chat').value);play();break;
    case 'leaveCore':send('leaveCore');play();break;
    case 'finish':send('end',Number(i));play();break;
  }
});
const bindings={KeyF:'light',KeyE:'use',KeyQ:'ability',KeyR:'anchor',KeyB:'build',KeyG:'bait',KeyK:'key',KeyZ:'seal',KeyX:'flash',Digit1:'drink',Digit2:'heal',Digit3:'salt'};
addEventListener('keydown',e=>{
  if(e.code==='Escape'){
    if(e.repeat)return;
    if(screenName==='play')pause();
    else if(screenName==='decision'){send('leaveCore');play()}
    else if(state&&screenName!=='ending')play();else menu();
    return
  }
  if(e.target.tagName==='INPUT'){
    if(e.code==='Enter'&&['chat','note'].includes(e.target.id))panel.querySelector('[data-act='+e.target.id+']').click();
    return
  }
  if(e.repeat)return;
  if(screenName!=='play'){
    if((screenName==='map'&&e.code==='KeyM')||(screenName==='bag'&&e.code==='KeyI'))play();
    return
  }
  keys[e.code]=true;
  if(bindings[e.code])send(bindings[e.code]);
  if(e.code==='KeyM')mapView();
  if(e.code==='KeyI')inventory();
  if(e.code==='Enter'&&room){
    show('chat','Ближний канал','<p>Вас услышат в радиусе 15 м. Звук привлечёт существ.</p><input id="chat" maxlength="96">'+row(btn('chat','Передать','primary'),btn('play','Закрыть')));
    $('chat').focus()
  }
});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{keys={};if(screenName==='play'&&!room)pause()});
addEventListener('pagehide',()=>{save();if(room)navigator.sendBeacon('/leave',new Blob([JSON.stringify(room)],{type:'application/json'}))});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&screenName==='play')pause()});
hud.onmousedown=()=>{if(screenName==='play')lock()};
addEventListener('mousemove',e=>{
  if(screenName!=='play'||(!document.pointerLockElement&&!e.buttons))return;
  yaw+=e.movementX*.00235*prefs.sens;
  pitch=Game.clamp(pitch-e.movementY*.00235*prefs.sens,-1.34,1.34)
});
const ivory='#faf1db',orange='#ff752f',aqua='#77ffe0';
function label(text,x,y,size=14,color=ivory,align='left',font='monospace'){
  ui.font='bold '+size+'px '+font;ui.textAlign=align;ui.fillStyle=color;
  ui.shadowColor='#080700';ui.shadowBlur=5;ui.fillText(text,x,y);ui.shadowBlur=0
}
function rect(x,y,w,h,c){ui.fillStyle=c;ui.fillRect(x,y,w,h)}
function banner(text,y,color=ivory){
  const c=innerWidth/2,size=Math.min(16,innerWidth/(text.length*.61+4));
  ui.font='bold '+size+'px Arial';const w=ui.measureText(text).width+44;
  rect(c-w/2,y-23,w,34,'#0d0e09d9');rect(c-w/2,y-23,3,34,orange);label(text,c,y,size,color,'center','Arial')
}
function drawHUD(p,n,t){
  const w=innerWidth,h=innerHeight,x=w/2,y=h/2,s=state,a=s.time;
  if(hud.width!==w||hud.height!==h){hud.width=w;hud.height=h}
  ui.clearRect(0,0,w,h);
  const grad=ui.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#05030099');grad.addColorStop(.21,'#05030000');grad.addColorStop(.71,'#05030000');grad.addColorStop(1,'#060500ca');
  ui.fillStyle=grad;ui.fillRect(0,0,w,h);
  if(p.hurt>a||p.shield>a||p.mind<32){
    let glow=ui.createRadialGradient(x,y,.23*h,x,y,.68*w);glow.addColorStop(0,'transparent');
    glow.addColorStop(1,p.hurt>a?'#f32700c4':p.shield>a?'#65e4ff99':'#601629bb');ui.fillStyle=glow;ui.fillRect(0,0,w,h)
  }
  if(p.blink>a){ui.globalAlpha=Math.min(1,(p.blink-a)*1.8);rect(0,0,w,h,'#edc586');ui.globalAlpha=1}
  if(p.dead){
    rect(0,0,w,h,'#0a0101df');label('СВЯЗЬ ПОТЕРЯНА',x,y,29,orange,'center');label('Возвращение через '+Math.ceil(p.dead-a)+' с',x,y+43,17,ivory,'center');return
  }
  const mainGoal=s.rep||s.shards.length===3;
  const goal=n.id>=11?(s.survey.includes(n.id)?'Архив записан • '+s.survey.length+' / 1024':Game.surveyTask(s,n).text):n.id===10?'Коснитесь Ядра':mainGoal?'Войдите в Ядро в центре Лобби':p.contract&&!s.rep?'Смола для M.E.G.  '+p.bag.resin+' / 5':'Фрагменты Ядра  '+s.shards.length+' / 3';
  const pad=w<700?14:32;
  rect(pad,pad,3,42,orange);
  label('УЗЕЛ '+String(n.id).padStart(2,'0')+'   /   '+kinds[zones[n.id].type].toUpperCase(),pad+14,pad+10,11,ivory);
  label(zones[n.id].name.toUpperCase(),pad+14,pad+40,24,ivory,'left','Arial');
  label(goal,w-pad,pad+16,w<720?12:16,ivory,'right','Arial');
  label(room?room.code+'   /   '+Game.all(s).length+' ИЗ 6':'M   КАРТА     I   РЮКЗАК',w-pad,pad+39,12,orange,'right');
  if(w>820){
    const ang=((yaw*180/Math.PI)%360+360)%360;
    for(let i=0;i<36;i++){
      const delta=(i*10-ang+540)%360-180;
      if(Math.abs(delta)>43)continue;
      const X=x+delta*3.1;rect(X,pad,1,i%9===0?10:4,'#eee8dbaa');
      if(i%9===0)label(['С','В','Ю','З'][i/9],X,pad+24,13,ivory,'center')
    }
    rect(x-1,pad-5,2,13,orange)
  }
  const marker=(obj,value,color=ivory,H=1.1,through=false)=>{
    if(!through&&!Game.clear(n,p,obj))return;
    const proj=engine.project(obj.x,H,obj.z);if(!proj)return;
    const [u,v]=proj;if(v>78&&v<h-100)label(value,u,v,13,color,'center')
  };
  for(let o of n.items){
    const d=dist(o,p),goal=['core','radio','shard','record'].includes(o.type);
    if(p.scan>a||goal&&d<14||d<4.2&&d>2.36)marker(o,names[o.type]+' · '+Math.ceil(d)+' м',goal?aqua:ivory,goal?2.16:.83,p.scan>a)
  }
  for(let o of n.mobs)if(o.gone<=a&&(p.scan>a||o.kind===1||dist(p,o)<5))
    marker(o,o.kind===1&&p.scan<=a?o.copy:beasts[o.kind],o.kind===4||o.kind===1&&p.scan<=a?ivory:orange,2.4,p.scan>a);
  for(let q of Game.local(s,p))marker(q,q.name+(p.role===2?' '+Math.ceil(q.hp)+' HP':''),aqua,2.14);
  if(s.anchor?.zone===n.id)marker(s.anchor,'ЯКОРЬ  '+Math.ceil(dist(p,s.anchor))+' м',orange,2.2,true);
  rect(x-2,y-2,4,4,ivory);
  let hover=Game.target(s,p);
  if(hover)banner('[ E ]    '+hover.label,y+54);
  if(p.until>a)banner(p.msg,h*.704,p.hurt>a?orange:ivory);
  if(p.action){rect(x-90,y+80,180,4,'#fff5');rect(x-90,y+80,180*(1-(p.action.finish-a)/p.action.time),4,orange)}
  const meters=[['ЗДОРОВЬЕ',p.hp,'#ed6843'],['РАССУДОК',p.mind,'#ded4b2'],['СТАБИЛЬНОСТЬ',n.st,'#81cab8']];
  meters.forEach(([title,k,color],i)=>{
    const yy=h-pad-62+27*i;
    label(title,pad,yy,11,ivory);rect(pad+99,yy-7,112,5,'#e1dfc13d');rect(pad+99,yy-7,1.12*k,5,color);
    label(Math.ceil(k),pad+248,yy,12,color,'right')
  });
  if(w>800){
    const skill=p.cool>a?Math.ceil(p.cool-a)+' с':'ГОТОВО';
    label('[Q] '+roles[p.role][0].toUpperCase()+'  /  '+skill,x,h-pad-32,12,p.cool>a?ivory:aqua,'center');
    label('[1] Вода '+p.bag.water+'   [2] Аптечка '+p.bag.med+'   [3] Соль '+p.bag.salt,x,h-pad-7,13,ivory,'center')
  }
  if(w>560){
    label('ШУМ',w-pad-108,h-pad-62,11,ivory,'right');
    for(let i=0;i<16;i++)rect(w-pad-96+6*i,h-pad-64-i*.5,4,5+i,6*i<p.noise?orange:'#eee6');
    label('[F] СВЕТ '+(p.light?'ВКЛ':'ВЫКЛ')+'  [X] ВСПЫШКА',w-pad,h-pad-31,12,p.light?orange:ivory,'right');
    label('[B] БАЗА   [R] ЯКОРЬ   [ESC] МЕНЮ',w-pad,h-pad-7,12,ivory,'right')
  }
  s.chat.filter(m=>a-m.time<9).slice(-4).forEach((m,i)=>label(m.name+' / '+m.text,pad,105+i*19,14,ivory));
}
function frame(ms){
  const t=ms*.001,dt=Math.min(.1,t-prevTime);prevTime=t;
  if(!state){menuFrame(t);requestAnimationFrame(frame);return}
  if(screenName==='play'){
    yaw+=((+!!keys.ArrowRight)-!!keys.ArrowLeft)*dt*2;
    pitch=Game.clamp(pitch+((+!!keys.ArrowUp)-!!keys.ArrowDown)*dt*1.25,-1.34,1.34);
    if(!room){
      let left=dt;
      while(left>0){const d=Math.min(left,.033);Game.tick(state,{[me]:input()},d);left-=d}
      if(state.time-lastSave>8)save()
    }
  }
  const p=player(),n=state.nodes[p.zone],zone=zones[p.zone],a=state.time;
  if(state.end&&screenName!=='ending')ending();
  if(p.decision&&!state.end&&screenName==='play')decide();
  if(lastYawZone!==p.zone){yaw=p.yaw;pitch=0;lastYawZone=p.zone}
  const key=[state.seed,p.zone,n.rev].join('/');
  const mesh=sceneKey===key?null:Scene.level(n,state.seed);sceneKey=key;
  const wobble=prefs.bob?Math.sin(p.steps*3.57)*.036:0;
  const panic=Math.max(0,1-p.mind/40);
  const camera={x:p.x,y:1.55+wobble,z:p.z,yaw:yaw+panic*Math.sin(t*2)*.025,pitch: pitch+panic*Math.sin(t)*.018,
    fov:1.17+panic*Math.sin(t*3)*.035,torch:p.light?1:0,flash:Math.max(0,(p.flash-a)*7),panic};
  const source=state.anchor?.zone===n.id?state.anchor:n.portals.reduce((q,b)=>dist(p,q)<dist(p,b)?q:b);
  engine.render(camera,{...zone,light:n.light??zone.light,fog:n.fog??zone.fog,h:p.zone===1?4.7:3.2,beacon:[source.x,source.z]},mesh,Scene.animated(state,p,t),t,prefs.quality);
  if(screenName==='play'){drawHUD(p,n,t);Sound.update(p,n,a)}
  requestAnimationFrame(frame)
}
menu();
if(studio){
  const scene=Project.validate(read(Project.slot));
  state=Game.create(scene.seed);Project.apply(scene,state);
  const a=Game.addPlayer(state,me,prefs.name,1);Object.assign(a,scene.spawn,{zone:scene.zone,msg:'Тест сцены • Esc для возврата в редактор'});
  yaw=a.yaw;screenName='play';$('menu').hidden=true
}
requestAnimationFrame(frame);
