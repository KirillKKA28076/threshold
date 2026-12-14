'use strict';
// Self-contained GLB 2.0 writer. Every mesh has UVs, an embedded wear map and vertex colours.
// Moving meshes use samples of the same procedural poses that drive the game.
const fs=require('node:fs'),path=require('node:path');
const World=global.World=require('../src/world'),Mesh=global.Mesh=require('../src/mesh');
const Art=global.Art=require('../src/art'),Props=global.Props=require('../src/props');
const root=path.join(__dirname,'../assets/models');
const wear=fs.readFileSync(path.join(__dirname,'../assets/textures/wear.jpg'));
const catalogue=[];
function padded(b,fill=0){return Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,fill)])}
function word(n){const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
function write(name,render,duration=0){
  const parts=[],views=[],accessors=[],primitives=[];
  let length=0;
  function view(bytes){
    const piece=padded(bytes);
    views.push({buffer:0,byteLength:bytes.length,byteOffset:length});length+=piece.length;parts.push(piece);
    return views.length-1
  }
  function data(values,width,bounds=false){
    const arr=new Float32Array(values);
    const acc={bufferView:view(Buffer.from(arr.buffer)),componentType:5126,count:arr.length/width,type:width===1?'SCALAR':'VEC'+width};
    if(bounds){
      acc.min=Array(width).fill(Infinity);acc.max=Array(width).fill(-Infinity);
      arr.forEach((v,i)=>{const j=i%width;acc.min[j]=Math.min(acc.min[j],v);acc.max[j]=Math.max(acc.max[j],v)})
    }
    accessors.push(acc);return accessors.length-1
  }
  function sample(t){
    const m=new Mesh();render(m,t);
    if(!m.data.length||!m.data.every(Number.isFinite))throw Error(name);
    return m.data
  }
  const base=sample(0),frames=duration?[.25,.5,.75].map(t=>sample(duration*t)):[];
  const gltf={asset:{version:'2.0',generator:'Threshold Atelier'},scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],
    images:[{bufferView:view(wear),mimeType:'image/jpeg'}],textures:[{source:0}],materials:[],
    meshes:[{name,primitives}],accessors,bufferViews:views};
  const groups=new Map();
  for(let i=0;i<base.length;i+=30){
    const mat=base[i+9],group=mat===5?1:[4,6,7].includes(mat)?2:0;
    if(!groups.has(group))groups.set(group,[]);
    const rows=groups.get(group);
    if(Math.hypot(...base.slice(i+3,i+6))>.5)rows.push(i,i+10,i+20)
  }
  for(const [k,rows] of groups){
    if(!rows.length)continue;
    const pos=[],norm=[],uv=[],col=[];
    for(const i of rows){
      const [x,y,z,a,b,c,r,g,l]=base.slice(i,i+9);
      pos.push(x,y,z);norm.push(a,b,c);
      uv.push(...(Math.abs(b)>.6?[x,z]:Math.abs(c)>.6?[x,y]:[z,y]));
      col.push(r**2.2,g**2.2,l**2.2)
    }
    const p={attributes:{POSITION:data(pos,3,true),NORMAL:data(norm,3),TEXCOORD_0:data(uv,2),COLOR_0:data(col,3)},material:gltf.materials.length};
    gltf.materials.push({name:['Patina','Metal','Signal'][k],doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:k===1?.7:.06,roughnessFactor:k===1?.35:.76},emissiveFactor:k===2?[.27,.14,.04]:[0,0,0]});
    if(duration)p.targets=frames.map(frame=>{
      if(frame.length!==base.length)throw Error('Pose topology '+name);
      const delta=[],dn=[];
      for(let i of rows)for(let j=0;j<3;j++){delta.push(frame[i+j]-base[i+j]);dn.push(frame[i+j+3]-base[i+j+3])}
      return {POSITION:data(delta,3,true),NORMAL:data(dn,3)}
    });
    primitives.push(p)
  }
  if(duration){
    gltf.meshes[0].weights=[0,0,0];
    gltf.animations=[{name:'Loop',samplers:[{input:data([0,.25,.5,.75,1].map(t=>t*duration),1,true),output:data([0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],1),interpolation:'LINEAR'}],channels:[{sampler:0,target:{node:0,path:'weights'}}]}]
  }
  gltf.buffers=[{byteLength:length}];
  const json=padded(Buffer.from(JSON.stringify(gltf)),32);
  const bytes=Buffer.concat([Buffer.from('glTF'),word(2),word(28+json.length+length),word(json.length),Buffer.from('JSON'),json,word(length),word(0x004e4942),...parts]);
  const file=path.join(root,name+'.glb');
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);
  catalogue.push({file:name+'.glb',animated:!!duration,vertices:primitives.reduce((a,p)=>a+accessors[p.attributes.POSITION].count,0)})
}
for(let role=0;role<6;role++)write('actors/role-'+role,(m,t)=>Art.human(m,role,t,true),Math.PI/4);
for(let kind=0;kind<6;kind++)write('actors/entity-'+kind,(m,t)=>{
  if([1,4].includes(kind))m.pose(0,0,0,.24*Math.sin(t*5));
  Art.creature(m,kind,t)
},kind===3?2*Math.PI/17:kind===2?Math.PI/6:Math.PI/3);
for(const k of [...Object.keys(World.names),'anchor'])write('supplies/'+k,(m,t)=>Art.item(m,k==='record'?'radio':k,t),['shard','core'].includes(k)?2*Math.PI/3:0);
for(let lv=1;lv<=4;lv++)write('architecture/shelter-'+lv,m=>Art.shelter(m,lv));
write('architecture/rift',m=>Art.portal(m));
for(const kind of Props.names)for(let v=0;v<8;v++)write('props/'+kind+'-'+v,(m,t)=>Props.make(m,kind,v,t),['washer','dryer','files','fan'].includes(kind)?1:0);
fs.writeFileSync(path.join(root,'index.json'),JSON.stringify(catalogue,null,2)+'\n');
console.log(catalogue.length,'models,',catalogue.filter(a=>a.animated).length,'animated');
