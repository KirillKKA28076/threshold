const Game = (W=>{
  const {zones,cell,pos,unit,dist,dirs,tiers,costs,names,beasts,tips}=W;
  const clamp=(x,lo=0,hi=100)=>Math.min(hi,Math.max(lo,x));
  const place=o=>({x:o.x,z:o.z,zone:o.zone});
  const all=s=>Object.values(s.players);
  const local=(s,p)=>all(s).filter(a=>a.zone===p.zone && a!==p && !a.dead);
  const effect=(p,k,t=0)=>p[k]>t;
  function create(seed=1){
    const s={schemaVersion:2,survey:[],seed,time:0,players:{},nodes:[],anchor:null,shards:[],rep:0,end:0,seen:[0],path:[],text:'',chat:[],uid:500};
    for(const z of zones.slice(0,W.baseCount))ensure(s,z.id);
    return s
  }
  function ensure(s,id){
      if(s.nodes[id])return s.nodes[id];
      const z=zones[id],seed=s.seed;
      let {grid,portals,items}=W.generate(z.id,seed);
      let mobs=z.mobs.map((kind,i)=>monster(kind,[3,11,3][i],[3,5,11][i]));
      return s.nodes[id]={id:z.id,grid,items,portals,mobs,entities:[],st:100,phase:0,bases:[],notes:[],scents:[],hostile:false,rev:0,broken:[],next:7200}
  }
  function monster(kind,x,z){return {...pos(x,z),kind,home:pos(x,z),hit:0,stun:0,gone:0,yaw:0,alert:false}}
  function addPlayer(s,id,name,role){
    if(all(s).length>=6||s.end||!W.roles[role])return;
    const p=s.players[id]={...pos(7,12),id,name,role,zone:0,yaw:0,hp:100,mind:96,noise:0,light:false,
      bag:{water:2,food:1,med:1,salt:2,key:0,wood:0,cloth:0,metal:0,chip:0,resin:0},
      cap:role===4?54:role===0?21:32,cool:0,pulse:0,shield:0,scan:0,dead:0,msg:'',until:0,flash:0,inv:s.time+5,
      ritual:0,steps:0,action:null,beep:0,blink:0,trade:0};
    tell(p,s,'Сигнал M.E.G. впереди. Подойдите к радио и нажмите E.',7);
    return p
  }
  const load=p=>Object.values(p.bag).reduce((a,b)=>a+b,0);
  function tell(p,s,text,duration=3){p.msg=text;p.until=s.time+duration;p.beep++}
  function broadcast(s,text){all(s).forEach(p=>tell(p,s,text,5))}
  function solid(n,x,z){return n.grid[cell(z)]?.[cell(x)]!==0||!!n.entities?.some(o=>o.solid&&o.y<1.6&&Math.hypot(x-o.x,z-o.z)<o.scale*.42)}
  function clear(n,p,q){
    const l=Math.ceil(dist(p,q)/.35);
    for(let i=1;i<l;i++)if(solid(n,p.x+(q.x-p.x)*i/l,p.z+(q.z-p.z)*i/l))return false;
    return true
  }
  function walk(n,p,dx,dz){
    function ok(x,z){return [-.26,.26].every(a=>[-.26,.26].every(b=>!solid(n,x+a,z+b)))}
    if(ok(p.x+dx,p.z))p.x+=dx;
    if(ok(p.x,p.z+dz))p.z+=dz
  }
  function move(n,p,input,dt){
    const {x=0,z=0,run,quiet,yaw=p.yaw}=input;
    const speed=(quiet?1.32:run?5.7:3.3)*(p.role===0?1.24:1);
    const k=dt*speed/Math.max(1,Math.hypot(x,z));
    p.yaw=yaw;p.speed=(x||z)?speed:0;p.steps+=p.speed*dt;
    walk(n,p,k*(x*Math.cos(yaw)+z*Math.sin(yaw)),k*(x*Math.sin(yaw)-z*Math.cos(yaw)))
  }
  function nearest(n,p,list,r=2.35){
    let best;
    for(let o of list){let d=dist(o,p);if(d<r&&clear(n,p,o)){best=o;r=d}}
    return best
  }
  function target(s,p){
    const n=s.nodes[p.zone];
    const obj=nearest(n,p,[...n.items,...n.portals,...n.bases,...n.mobs.filter(m=>m.kind===4&&!n.hostile&&m.gone<=s.time)]);
    if(!obj)return null;
    let label=names[obj.type];
    if(obj.type==='portal')label='Разрыв  /  '+(s.path.includes(p.zone+'-'+obj.dir)||p.role===5||obj.fixed?zones[obj.to].name:'неизвестно');
    else if(obj.type==='base')label=tiers[obj.level-1]+(obj.level===4?' • перейти к Ядру':' • отдохнуть');
    else if(obj.kind===4)label='Обменять паёк';
    else if(obj.type==='radio')label=s.rep?'M.E.G. • связь установлена':'M.E.G. • контракт';
    else if(obj.type==='core')label='Прикоснуться к Ядру';
    else if(obj.n>1)label+=' ×'+obj.n;
    return {obj,label}
  }
  function noise(n,p,v){p.noise=100;n.st=clamp(n.st-v)}
  function travel(s,p,to){
    const old=p.zone, node=ensure(s,to), back=node.portals.find(o=>o.to===old);
    if(back&&back.dir<4){
      const [x,z]=dirs[back.dir];p.x=back.x-x*2.7;p.z=back.z-z*2.7;p.yaw=Math.atan2(-x,z);
      s.path.push(to+'-'+back.dir);
    }else Object.assign(p,pos(7,11),{yaw:0});
    p.zone=to;p.blink=s.time+.65;p.inv=s.time+4;p.action=null;
    if(!s.seen.includes(to))s.seen.push(to);
    tell(p,s,zones[to].name+'  ·  '+W.kinds[zones[to].type]+' узел')
  }
  function surveyTask(s,n){
    const members=all(s).filter(a=>!a.dead&&a.zone===n.id);
    const [text,ready]=[
      ['Поставьте Якорь у архива',s.anchor?.zone===n.id&&dist(s.anchor,pos(7,7))<4],
      ['Выключите все фонари в узле',members.every(a=>!a.light)],
      ['Подойдите тихо. Шум ниже 10',members.every(a=>a.noise<10)],
      ['Поднимите рассудок отряда до 65%',members.every(a=>a.mind>=65)],
      ['Соберите два металла',members.some(a=>a.bag.metal>=2)],
      ['Изучите один из разрывов на востоке или севере',s.path.includes(n.id+'-0')||s.path.includes(n.id+'-1')],
      ['Найдите электронику',members.some(a=>a.bag.chip>0)],
      ['Оставьте заметку на карте',n.notes.length>0]
    ][(n.id+s.seed)%8];
    const log=['Здесь проверяли, сколько людей забудут своё имя.','В журнале голосов нет ни одного исходящего звонка.','Голос диспетчера принадлежит вам.','Колонию эвакуировали до её основания.','M.E.G. прятала координаты в шуме радио.','Проверьте тени. Одна из них отстаёт.','Сигнал идёт из соседней версии этой комнаты.','Вода запомнила номер вашей группы.'][Math.floor(n.id/8)%8];
    return {text,ready,log}
  }
  function use(s,p,n,o){
    if(!o)return tell(p,s,'Подойдите ближе к предмету');
    if(o.type==='portal'){
      s.path.push(n.id+'-'+o.dir);travel(s,p,o.to);return
    }
    if(o.type==='base'){
      if(o.level===4)return travel(s,p,10);
      if(o.hp<1)return tell(p,s,'Генератор повреждён. Нужен инженер');
      p.hp=clamp(p.hp+28);p.mind=clamp(p.mind+40);return tell(p,s,'Отдых в укрытии')
    }
    if(o.kind===4){
      if(p.trade>s.time)return tell(p,s,'Манекен отвернулся');
      if(!p.bag.food)return tell(p,s,'Манекен просит паёк');
      p.bag.food--;p.trade=s.time+10;
      let t=['resin','chip','key','salt'][Math.floor(s.time*17)%4];p.bag[t]++;return tell(p,s,'Получено • '+names[t])
    }
    if(o.type==='record'){
      const task=surveyTask(s,n);
      if(!task.ready)return tell(p,s,task.text,5);
      s.survey.push(n.id);n.items.splice(n.items.indexOf(o),1);
      n.st=100;p.mind=100;
      n.items.push({...pos(7,7),type:['resin','chip','salt','key'][n.id%4],n:2,id:s.uid++});
      broadcast(s,'Архив '+s.survey.length+' / '+W.total+' • '+task.log);return
    }
    if(o.type==='radio'){
      if(s.rep)return tell(p,s,'M.E.G. • Врата доступны. Мы запомнили ваши координаты.',5);
      if(p.bag.resin>=5){p.bag.resin-=5;s.rep=1;return broadcast(s,'M.E.G. • Чертёж Врат получен. В журнале вы числитесь расходным материалом.')}
      p.contract=true;return tell(p,s,'M.E.G. • Принесите 5 смол из Труб. Награда — чертёж Врат.',6)
    }
    if(o.type==='core'){
      if(s.shards.length===3||s.rep){p.decision=true;return}
      return tell(p,s,'Нужны три фрагмента или допуск M.E.G.')
    }
    if(o.type==='shard'){
      s.shards.push(n.id);broadcast(s,'Фрагмент Ядра  '+s.shards.length+' / 3  •  Сеть помнит, кого здесь оставили.')
    }else{
      const k=Math.min(o.n,p.cap-load(p));if(!k)return tell(p,s,'Рюкзак полон. Выбросьте лишнее в инвентаре.');
      p.bag[o.type]+=k;o.n-=k;noise(n,p,.25);tell(p,s,'+ '+names[o.type]+' ×'+k,1.8);
      if(o.n)return
    }
    n.items.splice(n.items.indexOf(o),1);
  }
  const baseAt=(n,p)=>nearest(n,p,n.bases,2.7);
  const has=(p,c)=>Object.entries(c).every(([k,v])=>p.bag[k]>=v);
  function build(s,p,n){
    const b=baseAt(n,p),lv=b?.level||0;
    if(zones[p.zone].type===2||p.zone===10)return tell(p,s,'Здесь можно поставить только Якорь');
    if(lv===4)return tell(p,s,'Врата активны');
    if(lv===3&&!s.rep)return tell(p,s,'Выполните контракт M.E.G. для Врат');
    if(!has(p,costs[lv]))return tell(p,s,'Не хватает материалов. Список в рюкзаке [I].');
    const point=b||pos(cell(p.x),cell(p.z));
    if(!b&&[...n.portals,...n.items].some(o=>dist(o,point)<1.9))return tell(p,s,'Освободите клетку или отойдите на шаг');
    if(!p.action){
      const time=p.role===1?1.3:2.6;p.action={...place(p),finish:s.time+time,time,lv};
      noise(n,p,9);return tell(p,s,'Строительство • стойте на месте',time)
    }
    for(const [k,v] of Object.entries(costs[lv]))p.bag[k]-=v;
    if(!b)n.bases.push(Object.assign(point,{type:'base',level:1,hp:100,stock:0}));
    else {b.level++;b.hp=100}
    tell(p,s,tiers[lv]+' • готово');
  }
  function ability(s,p,n){
    if(p.cool>s.time)return tell(p,s,'Подождите '+Math.ceil(p.cool-s.time)+' с');
    const group=local(s,p).filter(a=>dist(a,p)<6);
    switch(p.role){
      case 0:p.scan=s.time+10;break;
      case 1:{
        const b=baseAt(n,p);if(!b)return tell(p,s,'Встаньте у базы для ремонта');b.hp=100;n.st=clamp(n.st+22);break}
      case 2:for(const a of [p,...group]){a.hp=clamp(a.hp+32);a.mind=clamp(a.mind+24)}break;
      case 3:for(const a of [p,...group])a.shield=s.time+12;break;
      case 4:if(!p.bag.food||p.cap-load(p)<2)return tell(p,s,'Нужны паёк и два свободных места');
        p.bag.food--;p.bag.metal+=2;p.bag.chip++;break;
      case 5:for(const m of n.mobs)m.stun=s.time+10;p.scan=s.time+6;break
    }
    p.cool=s.time+24;tell(p,s,['Чутьё','Ремонт','Полевая помощь','Щит','Разбор пайка','Помехи'][p.role]+' • активно')
  }
  function act(s,p,cmd,value){
    if(!p||p.dead||s.end)return;
    const n=s.nodes[p.zone],o=target(s,p)?.obj,t=s.time,b=p.bag;
    switch(cmd){
      case 'use':return use(s,p,n,o);
      case 'light':p.light=!p.light;break;
      case 'ability':return ability(s,p,n);
      case 'build':if(!p.action)build(s,p,n);break;
      case 'anchor':
        if(s.anchor?.zone===n.id&&dist(p,s.anchor)<2){s.anchor=null;return broadcast(s,'Якорь снят')}
        s.anchor=place(p);noise(n,p,6);broadcast(s,'Якорь • '+zones[n.id].name+' / сигнал слышат все');break;
      case 'drink':if(!b.water)return tell(p,s,'Вода закончилась');
        b.water--;p.mind=clamp(p.mind+38);tell(p,s,n.id===5?'Вкус родника':n.id===0?'Вкус пыли':'Вкус железа');break;
      case 'heal':if(!b.med)return tell(p,s,'Нет аптечек');b.med--;p.hp=clamp(p.hp+46);tell(p,s,'Раны перевязаны');break;
      case 'bait':if(!b.water&&!b.food)return tell(p,s,'Нужна вода или паёк');
        b[b.food?'food':'water']--;n.bait={...place(p),until:t+14};
        walk(n,n.bait,Math.sin(p.yaw)*1.5,-Math.cos(p.yaw)*1.5);tell(p,s,'Приманка • 14 с');break;
      case 'flash':case 'salt':{
        const salt=cmd==='salt';
        if(salt&&!b.salt)return tell(p,s,'Нет огнесоли');
        if(!salt&&p.pulse>t)return tell(p,s,'Вспышка заряжается');
        if(salt)b.salt--;else p.pulse=t+9;
        p.flash=t+.32;noise(n,p,salt?13:7);
        for(const m of n.mobs){
          if(m.gone>t||dist(p,m)>(salt?(p.role===3?9:5):8)||!clear(n,p,m))continue;
          if(salt){
            if(m.kind===4)n.hostile=true;
            m.gone=t+48;n.items.push({...place(m),type:'resin',id:s.uid++,n:1})
          }else if(m.kind===5||m.kind===0)m.stun=t+8;
        }
        break}
      case 'key':case 'seal':{
        if(o?.type==='portal'){
          if(cmd==='key'){
            if(!b.key)return tell(p,s,'Нужен ключ уровня');
            b.key--;return travel(s,p,o.to)
          }
          if(!b.resin)return tell(p,s,'Нужна смола');b.resin--;o.fixed=true;n.st=clamp(n.st+30);return tell(p,s,'Разрыв закреплён')
        }
        const x=cell(p.x+Math.sin(p.yaw)*2.3),z=cell(p.z-Math.cos(p.yaw)*2.3);
        if(cmd==='seal'&&x>=1&&x<=13&&z>=1&&z<=13&&n.grid[z][x]&&b.salt){
          b.salt--;n.broken.push([x,z]);n.grid[z][x]=0;n.rev++;noise(n,p,22);tell(p,s,'Открыт проход')
        }else tell(p,s,'Нужен разрыв или внутренняя стена и огнесоль');break}
      case 'note':if(typeof value==='string'&&value.trim()){
        n.notes.push({...place(p),text:value.trim().slice(0,40),end:zones[p.zone].type===1?t+180:0});
        if(n.notes.length>24)n.notes.shift()
      }break;
      case 'drop':if(Object.hasOwn(b,value)&&b[value]>0){
        b[value]--;n.items.push({...place(p),type:value,n:1,id:s.uid++})
      }break;
      case 'chat':if(typeof value==='string'&&value.trim()){
        s.chat.push({...place(p),name:p.name,text:value.trim().slice(0,96),time:t});
        if(s.chat.length>12)s.chat.shift();noise(n,p,3)
      }break;
      case 'leaveCore':p.decision=false;break;
      case 'end':if(p.decision&&n.id===10&&o?.type==='core'){
        if(value===1&&s.rep)s.end=1;
        if(value===2&&s.shards.length===3)s.end=2;
        if(value===3){p.ritual=t+15;p.decision=false;broadcast(s,'Ритуал • все шестеро должны коснуться Ядра за 15 с');
          if(all(s).length===6&&all(s).every(a=>a.zone===10&&!a.dead&&a.ritual>t&&dist(a,o)<2.35))s.end=3}
      }break;
    }
  }
  // Breadth-first next hop, only when a wall blocks direct movement.
  function route(n,m,dest){
    if(clear(n,m,dest))return dest;
    const a=cell(m.x),b=cell(m.z),tx=cell(dest.x),tz=cell(dest.z);
    const q=[[a,b,null]],seen=new Set([a+15*b]);
    for(let i=0;i<q.length;i++){
      const [x,z,first]=q[i];
      if(x===tx&&z===tz)return first||dest;
      for(let [dx,dz] of dirs){
        const u=x+dx,v=z+dz,k=u+15*v;
        if(!n.grid[v]?.[u]&&!seen.has(k)&&u>0&&u<14){
          seen.add(k);q.push([u,v,first||pos(u,v)])
        }
      }
    }
    return m.home
  }
  function think(s,n,m,group,dt){
    const t=s.time,k=m.kind;
    if(m.gone>t||m.stun>t)return;
    if(m.gone){Object.assign(m,m.home);m.gone=0}
    const anchor=s.anchor?.zone===n.id?s.anchor:null;
    // Perception and memory are local to the creature, including interrupted pursuits.
    const score=q=>dist(q,m)+(clear(n,m,q)?0:7)-(q.noise/28)-(q.light?1:0)-(m.lastId===q.id?2:0);
    const victim=group.reduce((a,b)=>score(a)<score(b)?a:b);
    const d=dist(m,victim),sight=clear(n,m,victim);
    const lit=victim.light&&d<10&&sight&&((m.x-victim.x)*Math.sin(victim.yaw)-(m.z-victim.z)*Math.cos(victim.yaw))>d*.71;
    let goal=null,speed=[2.6,2.1,4.4,3.8,2,2.25][k];
    const loud=group.find(a=>a.noise>8&&dist(a,m)<5+a.noise*.18);
    if(k===0){
      if(lit){goal=m.home;speed=4}
      else goal=loud||(d<9&&sight&&victim.speed>1.5?victim:null)
    }
    if(k===1){m.copy=victim.name;m.role=victim.role;if(d<5||victim.action||victim.mind<60)goal=victim}
    if(k===2){
      goal=n.bait?.until>t?n.bait:d<5?victim:(n.scents.find(a=>dist(a,m)>1.2&&dist(a,m)<14)||loud);
      if(n.id===7)goal=null
    }
    if(k===3)goal=group.find(a=>a.light&&dist(a,m)<16);
    if(k===4&&n.hostile)goal=victim;
    if(k===5&&!victim.light&&(zones[n.id].light<.4||n.st<60||d<5))goal=victim;
    if(!goal&&anchor&&k!==4&&dist(m,anchor)<18)goal=anchor;
    const pacified=(k===0&&(lit||(!victim.speed&&victim.noise<9)))||(k===3&&!victim.light)||(k===4&&!n.hostile);
    if(goal&&goal!==m.home&&goal!==anchor&&goal!==n.bait&&(!sight&&goal===victim&&k!==2&&!loud))goal=null;
    const threat=group.filter(q=>q.shield>t&&dist(m,q)<5).length;
    if(threat&&k!==5&&k!==4){goal=m.home;m.fear=t+3}
    if(m.fear>t)goal=m.home;
    if(goal&&goal!==m.home&&goal!==n.bait){
      m.memory??=[];
      if(!m.memory.length||t-m.memory.at(-1).time>.8){
        m.memory.push({x:goal.x,z:goal.z,time:t,cue:goal===anchor?'anchor':sight?'sight':'noise'});
        if(m.memory.length>12)m.memory.shift()
      }
      m.lastId=victim.id;
      if(k===2&&sight)n.call={...place(victim),time:t};
    }
    m.behaviour=goal===m.home?'retreat':goal?'pursue':'patrol';
    const recall=m.memory?.at(-1);
    if(!goal&&!pacified&&recall&&t-recall.time<7&&dist(recall,m)>.65){goal=recall;m.behaviour='search'}
    if(!goal&&k===2&&n.call&&t-n.call.time<4){goal=n.call;m.behaviour='assist'}
    m.alert=!!goal&&goal!==m.home;
    if(!goal){
      if(k===1||k===4)return;
      const i=(Math.floor(t/13)+k)%4;goal=pos(...[[3,3],[11,3],[11,11],[3,11]][i]);speed=.72
    }
    const safe=nearest(n,victim,n.bases.filter(b=>b.hp>0),1.85);
    if(d<1.38&&sight&&m.hit<=t&&m.alert&&goal!==n.bait&&victim.inv<t&&victim.shield<t){
      if(safe&&(safe.level>1||k!==5)){safe.hp-=safe.level>1?2:6;if(safe.level>1)m.stun=t+4}
      else{victim.hp-=k===5?29:15;victim.mind-=7;victim.hurt=t+.48;tell(victim,s,beasts[k]+' • '+tips[k])}
      m.hit=t+1.65;
    }
    const aim=route(n,m,goal),l=dist(aim,m);
    if(l>.11){m.yaw=Math.atan2(aim.x-m.x,m.z-aim.z);let r=Math.min(1,speed*dt/l);walk(n,m,(aim.x-m.x)*r,(aim.z-m.z)*r)}
  }
  function shift(s,n){
    const map=W.generate(n.id,s.seed,++n.phase);
    const keep=[...n.items,...n.bases,...n.mobs,...all(s).filter(a=>a.zone===n.id),...n.broken.map(v=>pos(...v))];
    if(s.anchor?.zone===n.id)keep.push(s.anchor);
    for(let o of keep)for(let a of [-.32,.32])for(let b of [-.32,.32])
      map.grid[cell(o.z+b)][cell(o.x+a)]=0;
    n.grid=map.grid;n.rev++;n.next=s.time+7200;
    if(n.mobs.length<5)n.mobs.push(monster(5,11,11));
    n.st=76;all(s).filter(a=>a.zone===n.id).forEach(p=>tell(p,s,'Сдвиг • стены переместились'))
  }
  function tick(s,inputs,dt){
    if(s.end)return;s.time+=dt;
    const t=s.time;
    if((s.shards.length===3||s.rep)&&!s.nodes[0].portals.some(o=>o.to===10))
      s.nodes[0].portals.push({...pos(7,7),dir:4,to:10,fixed:true,type:'portal'});
    for(const p of all(s)){
      if(p.dead){
        if(t>=p.dead){
          const home=s.anchor||s.nodes.filter(Boolean).flatMap(n=>n.bases.filter(b=>b.level>=3&&b.hp>0).map(b=>({...b,zone:n.id})))[0]||{...pos(7,12),zone:0};
          Object.assign(p,place(home),{hp:100,mind:75,inv:t+6,dead:0,yaw:0,blink:t+.6});
          tell(p,s,'Возвращение • часть припасов потеряна')
        }
        continue
      }
      const n=s.nodes[p.zone],input=inputs[p.id]||{};
      if(input.cmd)act(s,p,input.cmd,input.value);
      if(n.id!==p.zone||p.decision)continue;
      move(n,p,input,dt);
      const allies=local(s,p).some(a=>dist(p,a)<7);
      const anchor=s.anchor?.zone===p.zone&&dist(s.anchor,p)<5;
      const home=nearest(n,p,n.bases.filter(b=>b.hp>0),2);
      const sight=n.mobs.some(m=>m.kind!==4&&m.gone<t&&dist(m,p)<7&&clear(n,p,m));
      const dark=!p.light&&zones[p.zone].light<.65;
      p.mind=clamp(p.mind+dt*((anchor||home?4:0)+(allies?.52:-.08)-(dark?.56:0)-(sight?.85:0)-[0,.085,.18][zones[n.id].type]));
      if(!p.mind)p.hp-=dt*2;
      if(p.hp<=0){
        p.dead=t+4;p.action=null;p.decision=false;p.light=false;
        for(let k in p.bag)p.bag[k]=Math.floor(p.bag[k]*.75);continue
      }
      p.noise=Math.max(p.noise-dt*42,p.speed?(input.quiet?1:input.run?72:22):0,p.light?15:0);
      if(p.speed&&(!n.scents.length||dist(p,n.scents[0])>1.2))n.scents.unshift({...place(p),time:t});
      if(p.action){
        if(dist(p,p.action)>.75){p.action=null;tell(p,s,'Стройка прервана')}
        else if(p.action.finish<=t){if((baseAt(n,p)?.level||0)===p.action.lv)build(s,p,n);p.action=null}
      }
    }
    for(const n of s.nodes){
      if(!n)continue;
      const type=zones[n.id].type,group=all(s).filter(a=>a.zone===n.id&&!a.dead);
      n.notes=n.notes.filter(a=>!a.end||a.end>t);
      if(type===1){
        n.bases.forEach(b=>b.hp-=dt*.12/b.level);n.bases=n.bases.filter(b=>b.hp>0)
      }
      if(!group.length)continue;
      n.scents=n.scents.filter(a=>t-a.time<13).slice(0,48);
      n.st=clamp(n.st+dt*(.16-group.reduce((sum,p)=>sum+p.noise*.009+(p.light?.15:0),0)));
      if(!n.authored&&type===1&&(n.st<=25||n.next<t))shift(s,n);
      if(type===2&&n.st<25){if(n.mobs.length<6)n.mobs.push(monster(0,3,11));n.st=52}
      for(const m of n.mobs)think(s,n,m,group,dt)
    }
  }
  return {ensure,surveyTask,create,addPlayer,tick,act,move,target,baseAt,load,clear,route,solid,clamp,all,local,shift};
})(typeof require==='function'?require('./world.js'):World);
if(typeof module!=='undefined')module.exports=Game;
