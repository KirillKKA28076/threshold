// The authoring document contains only reproducible scene data. Runtime state stays separate.
const Project=((W,G,Props)=>{
  const slot='threshold.studio.v1';
  const base=(zone=0,seed=1897)=>{
    const z=W.zones[zone];
    return {schemaVersion:1,zone,seed,light:z.light,fog:z.fog,grid:W.generate(zone,seed).grid,
      spawn:{...W.pos(7,12),yaw:0},entities:[]}
  };
  function validate(d){
    if(d?.schemaVersion!==1||!Number.isInteger(d.zone)||!W.zones[d.zone]||!Number.isSafeInteger(d.seed))throw Error('Неверная версия или узел');
    if(!Array.isArray(d.grid)||d.grid.length!==15||!d.grid.every((a,j)=>Array.isArray(a)&&a.length===15&&a.every((v,i)=>v===1||v===0&&i>0&&i<14&&j>0&&j<14)))throw Error('Ошибка сетки');
    const within=(a,l,h)=>Number.isFinite(a)&&a>=l&&a<=h;
    if(!within(d.light,.15,1.8)||!Number.isInteger(d.fog)||!within(d.fog,0,16777215))throw Error('Ошибка света');
    if(!Array.isArray(d.entities)||d.entities.length>250)throw Error('Лимит сцены — 250 объектов');
    const ids=new Set();
    for(const a of d.entities){
      if(!Number.isSafeInteger(a.id)||ids.has(a.id)||!Props.names.includes(a.kind)||!Number.isInteger(a.variant)||!within(a.variant,0,7)||
        !within(a.x,1.6,43.2)||!within(a.z,1.6,43.2)||!within(a.y,-1,10)||!within(a.scale,.1,5)||!Number.isFinite(a.angle)||!/^#[0-9a-f]{6}$/i.test(a.tint))throw Error('Проверьте параметры объекта');
      ids.add(a.id)
    }
    if(!Number.isFinite(d.spawn?.yaw)||!within(d.spawn.x,2,42.8)||!within(d.spawn.z,2,42.8)||G.solid(d,d.spawn.x,d.spawn.z))throw Error('Старт внутри стены или объекта');
    return d
  }
  function apply(d,s){
    validate(d);
    const n=G.ensure(s,d.zone);
    n.grid=structuredClone(d.grid);n.entities=structuredClone(d.entities);n.rev++;
    n.light=d.light;n.fog=d.fog;n.authored=true;
    return n
  }
  return {slot,base,validate,apply}
})(typeof require==='function'?require('./world'):World,typeof require==='function'?require('./sim'):Game,typeof require==='function'?require('./props'):Props);
if(typeof module!=='undefined')module.exports=Project;
