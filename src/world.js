// Shared by the local simulation, the renderer and the room server.
const World = (() => {
  const size=15, unit=3.2, mid=7;
  const roles=[
    ['Разведчик','Быстрый шаг, лёгкий рюкзак. Чутьё отмечает добычу и угрозы.'],
    ['Инженер','Строит вдвое быстрее. Чинит генератор и восстанавливает прочность базы.'],
    ['Медик','Перевязывает отряд и снимает панику в радиусе 6 м. Видит здоровье группы.'],
    ['Боец','Ставит резонансный щит. Импульс огнесоли действует в большем радиусе.'],
    ['Снабженец','Вместительный рюкзак. Разбирает лишние припасы на материалы.'],
    ['Оператор','Распознаёт разрывы. Глушит существ и видит сеть проходов.']
  ];
  const zones=[
    // name, category, N E S W, wall, floor, ceiling, mist, light, inhabitants
    ['Лобби',1,[5,1,4,2],0xe8c366,0x927039,0xbcaf92,0x402708,1,[0,5]],
    ['Склад',1,[3,7,0,8],0x819291,0x586165,0x434d52,0x19282b,.76,[1,2]],
    ['Трубы',2,[0,6,3,5],0x854230,0x543b32,0x3e3029,0x380d06,.55,[2,3,2]],
    ['Электростанция',2,[2,9,1,6],0x415c63,0x47463f,0x393e41,0x0b1621,.46,[1,0,3]],
    ['Игровая',0,[0,8,5,9],0xcf7771,0x545584,0xefdba9,0x452736,1,[4]],
    ['Лес',0,[4,2,0,8],0x354f38,0x485138,0x607a72,0x789688,.86,[4]],
    ['Темнота',2,[9,3,2,7],0x333e50,0x272837,0x201e28,0x06050f,.14,[5,3,0]],
    ['Океан',2,[8,6,9,1],0x6da3ad,0x1e6e81,0x739598,0x245d70,.71,[3,1]],
    ['Пещеры',0,[1,5,7,4],0x63577d,0x5b5269,0x52445c,0x1c122e,.67,[4]],
    ['Ночной город',2,[7,4,6,3],0x45495b,0x36374a,0x201d38,0x251d3d,.46,[0,2,1]],
    ['Ядро',0,[null,null,0,null],0x989196,0x6a6279,0xc0ad9d,0xd66a48,1.08,[]]
  ].map(([name,type,links,wall,floor,ceil,fog,light,mobs],id)=>({name,type,links,wall,floor,ceil,fog,light,mobs,id}));
  const districts=['Бюро','Серверная','Санаторий','Прачечная','Архив','Вокзал','Купальни','Общежитие','Ангар','Котельная','Оранжерея','Казармы'];
  // 32×32 folded grid. Parallel lines cross every eighth northbound stop.
  const baseCount=zones.length,total=1024;
  for(let i=0;i<total;i++){
    const id=baseCount+i,r=rng((i+672)*21569),theme=(i*7+Math.floor(i/12))%12,type=Math.floor(r()*3);
    const link=delta=>baseCount+(i+delta+total)%total;
    const source=zones[[0,3,7,1,0,9,7,4,1,2,5,3][theme]];
    zones.push({...source,id,theme,name:districts[theme]+' '+String(i+1).padStart(4,'0'),type,
      wall:[0xc4b594,0x6a848e,0x92ac9b,0x81b3be,0xa27e58,0xb7af8e,0x95cac5,0xa6846c,0x777e70,0xb75c41,0x689457,0x867c5d][theme],
      light:.4+r()*.65,links:[link(1),link(32),i===0?0:link(-1),i%8===0?0:link(-32)],
      mobs:type===0?[4]:[Math.floor(r()*4),type===2?5:1]})
  }
  const kinds=['Стабильный','Нестабильный','Аномальный'];
  const beasts=['Скрип','Двойник','Ищейка','Пепельница','Манекен','Слепок'];
  const tips=['Замри или посвети на него.','Проверь, кто из группы сейчас рядом.','Брось воду клавишей G.','Погаси фонарь.','Обменяй паёк на припасы.','Дай вспышку клавишей X.'];
  const names={record:'Полевой архив',water:'Миндальная вода',med:'Аптечка',food:'Паёк',salt:'Огнесоль',key:'Ключ уровня',wood:'Дерево',metal:'Металл',cloth:'Ткань',chip:'Электроника',resin:'Смола',shard:'Фрагмент Ядра',radio:'Радиостанция',core:'Сердце Сети'};
  const costs=[{wood:2,cloth:1},{metal:3,cloth:1},{chip:2,metal:2,wood:1},{resin:2,chip:2}];
  const tiers=['Укрытие','Укрепление','Форпост','Врата M.E.G.'];
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  const cell=x=>Math.round(x/unit), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const pos=(x,z)=>({x:x*unit,z:z*unit});
  function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
  function generate(id,seed,phase=0){
    const rnd=rng(seed+id*1979), zone=zones[id], grid=Array.from({length:size},()=>Array(size).fill(1));
    // Fixed odd-cell lattice. Shifts close only extra passages, never the spanning tree.
    function carve(x,z){
      grid[z][x]=0;
      const order=dirs.slice();
      while(order.length){
        const [u,v]=order.splice(Math.floor(rnd()*order.length),1)[0],a=x+u*2,b=z+v*2;
        if(a>0&&b>0&&a<14&&b<14&&grid[b][a]){grid[z+v][x+u]=0;carve(a,b)}
      }
    }
    carve(7,7);
    for(let z=1;z<14;z++)for(let x=1;x<14;x++){
      if(rnd() < ([.45,.48,.21,.33,.62,.72,.24,.68,.38,.55,1][id]??[.14,.36,.19,.56,.67,.24][id%6]) ||
        (id>=11&&((id%3===0&&x%4===1)||(id%3===1&&z%4===1)||(id%3===2&&x>4&&x<10&&z>4&&z<10))) || x===7 || z===7 ||
        id===0&&z>=10&&x>=5&&x<=9)grid[z][x]=0;
    }
    if(id===0){for(let z of [8,10,12])for(let x of [6,8])grid[z][x]=1}
    const shift=rng(seed+phase*97+233);
    if(zone.type===1)for(let z=1;z<14;z++)for(let x=1;x<14;x++)
      if(grid[z][x]&&shift()<.32&&!(id===0&&z>=8&&x>=6&&x<=8))grid[z][x]=0;
    const portals=dirs.flatMap(([dx,dz],i)=>zone.links[i]===null?[]:[{...pos(7+dx*6.44,7+dz*6.44),dir:i,to:zone.links[i],type:'portal'}]);
    if(id===0)portals.push({...pos(3,7),dir:5,to:11,type:'portal',fixed:true});
    const items=[],add=(type,x,z,n=1)=>items.push({type,...pos(x,z),n,id:items.length});
    if(id===0){add('radio',7,10);add('wood',6.9,11.4,2);add('cloth',7.32,11);add('water',5,11)}
    if(id>=11)add('record',7,7);
    if(id===10)add('core',7,7);
    if([2,5,7].includes(id))add('shard',7,7);
    const spots=[];
    for(let z=1;z<14;z+=2)for(let x=1;x<14;x+=2){
      if((x!==7||z!==7)&&!portals.some(o=>dist(o,pos(x,z))<5)&&!items.some(o=>dist(o,pos(x,z))<3.1))spots.push([x,z])
    }
    const stock=['wood','water','med','cloth','metal','chip','food','salt','key','chip','metal','food','water','resin','salt','cloth','wood','metal'];
    if(id===2)stock.unshift('resin','resin','resin','resin','resin');
    if(id!==10)for(let t of stock){
      const [x,z]=spots.splice(Math.floor(rnd()*spots.length),1)[0];add(t,x,z,['wood','metal'].includes(t)?2:1)
    }
    return {grid,portals,items,zone};
  }
  return {baseCount,total,districts,size,unit,mid,roles,zones,kinds,beasts,tips,names,costs,tiers,dirs,cell,dist,pos,rng,generate};
})();
if(typeof module!=='undefined')module.exports=World;
