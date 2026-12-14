// Synthesised soundscape. No audio files, microphone, or network access required.
const Sound=(()=>{
  let ctx,master,hum,rumble,lastStep=0,lastBeep=-1;
  function tone(start,end,duration,volume,wave='sine'){
    if(!ctx)return;
    const osc=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime;
    osc.type=wave;osc.frequency.value=start;osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(volume,t+.014);
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(amp);amp.connect(master);osc.start();osc.stop(t+duration+.01)
  }
  function drone(hz,wave){
    const src=ctx.createOscillator(),amp=ctx.createGain();amp.gain.value=.028;
    src.type=wave;src.frequency.value=hz;src.connect(amp);amp.connect(master);src.start();return amp
  }
  function start(vol){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);
      hum=drone(99.5,'triangle');drone(100.3,'sine');rumble=drone(42,'sine');
      drone(49.8,'triangle')
    }
    ctx.resume();master.gain.value=vol;click()
  }
  function click(){tone(820,460,.105,.11,'triangle')}
  function update(p,n,t){
    if(!ctx)return;
    const threat=n.mobs.some(m=>m.gone<t&&m.alert&&World.dist(m,p)<8);
    hum.gain.setTargetAtTime(p.light?.115:.026,ctx.currentTime,.11);
    rumble.gain.setTargetAtTime(threat?.32:.044,ctx.currentTime,.29);
    const step=Math.floor(p.steps/1.76);
    if(step!==lastStep){tone(100+Math.random()*20,38,.22,p.speed<2?.04:.17,'triangle');lastStep=step}
    if(p.beep!==lastBeep){
      if(p.hurt>t)tone(129,24,.52,.33,'sawtooth');
      else if(p.blink>t)tone(55,461,.86,.27);
      else click();
      lastBeep=p.beep
    }
  }
  return {start,click,update,tone};
})();
