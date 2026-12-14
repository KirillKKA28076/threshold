'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomUUID,randomInt}=require('node:crypto');
const game=require('./src/sim.js');
const rooms=new Map();
const files=new Map([['/','index.html'],['/index.html','index.html'],['/style.css','style.css']]);
for(const f of ['editor.html','editor.css'])files.set('/'+f,f);
for(const name of fs.readdirSync(path.join(__dirname,'src')))if(name.endsWith('.js'))files.set('/src/'+name,'src/'+name);
for(const size of [1024,2048,4096,8192]){const name='assets/textures/surface-'+size+'.jpg';files.set('/'+name,name)}
const mime={'.jpg':'image/jpeg','.html':'text/html','.css':'text/css','.js':'text/javascript'};
function api(url,data){
  if(!data||typeof data!=='object')return [400,{}];
  if(url==='/join'){
    const code=String(data.room||'').trim().toUpperCase();
    if(!/^[A-ZА-ЯЁ0-9_-]{3,16}$/.test(code))return [400,{error:'Код комнаты — от 3 до 16 букв или цифр'}];
    if(!rooms.has(code)){
      if(rooms.size>=80)return [503,{error:'Нет свободных комнат'}];
      rooms.set(code,{s:game.create(randomInt(10000000)),clients:new Map(),last:Date.now()})
    }
    const room=rooms.get(code),id=randomUUID().slice(0,8),token=randomUUID();
    const p=game.addPlayer(room.s,id,String(data.name||'Странник').trim().slice(0,18),Number.isInteger(data.role)?data.role:0);
    if(!p)return [409,{error:room.s.end?'Экспедиция завершена. Выберите другой код.':'Комната заполнена (6/6)'}];
    room.clients.set(token,{id,last:Date.now(),input:{},actions:[]});
    return [200,{id,token,code,state:room.s}]
  }
  const room=rooms.get(data.code),client=room?.clients.get(data.token);
  if(!client)return [404,{error:'Связь прервана. Войдите в комнату заново.'}];
  if(url==='/leave'){
    delete room.s.players[client.id];room.clients.delete(data.token);return [200,{}]
  }
  const num=x=>Number.isFinite(x)?x:0;
  client.last=room.last=Date.now();
  client.input={x:Math.sign(num(data.x)),z:Math.sign(num(data.z)),yaw:num(data.yaw),run:!!data.run,quiet:!!data.quiet};
  if(typeof data.cmd==='string'&&client.actions.length<8&&['undefined','string','number'].includes(typeof data.value)){
    client.actions.push({cmd:data.cmd,value:data.value})
  }
  const s=room.s,p=s.players[client.id];
  const nodes=[];nodes[p.zone]=s.nodes[p.zone];
  return [200,{...s,nodes,chat:s.chat.filter(a=>a.zone===p.zone&&Math.hypot(a.x-p.x,a.z-p.z)<15)}]
}
function update(){
  const now=Date.now();
  for(const [code,room] of rooms){
    let inputs={};
    for(const [token,c] of room.clients){
      if(now-c.last>20000){room.clients.delete(token);delete room.s.players[c.id];continue}
      inputs[c.id]={...(now-c.last<500?c.input:{}),...c.actions.shift()}
    }
    if(room.clients.size)game.tick(room.s,inputs,.05);
    else if(now-room.last>300000)rooms.delete(code)
  }
}
function createServer(){
  const server=http.createServer(async(req,res)=>{
    const url=req.url.split('?')[0];
    const json=(status,v)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(v))};
    if(req.method==='GET'&&url==='/health')return json(200,{game:'threshold',rooms:rooms.size});
    if(req.method==='GET'&&files.has(url)){
      const f=files.get(url);res.writeHead(200,{'Content-Type':mime[path.extname(f)]+'; charset=utf-8','Cache-Control':'no-cache'});
      fs.createReadStream(path.join(__dirname,f)).pipe(res);return
    }
    if(req.method==='POST'&&['/join','/input','/leave'].includes(url)){
      if(!req.headers['content-type']?.startsWith('application/json'))return json(415,{});
      try{
        let body='';req.setEncoding('utf8');
        for await(const part of req){body+=part;if(body.length>2048)return json(413,{})}
        return json(...api(url,JSON.parse(body)))
      }catch{return json(400,{error:'Неверные данные'})}
    }
    json(404,{})
  });
  const timer=setInterval(update,50);server.on('close',()=>clearInterval(timer));return server
}
if(require.main===module)createServer().listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Threshold • '+(process.env.PORT||3000)));
module.exports={createServer};
