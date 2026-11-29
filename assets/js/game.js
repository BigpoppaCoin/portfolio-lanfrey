/* CATCH TOWER — original browser mini-game concept by Nicolas Lanfrey (AI-assisted).
   Fan concept, not affiliated with SpaceX. Units: 1 px = 0.5 m. */
(function(){
  var cv=document.getElementById('game'); if(!cv) return;
  var ctx=cv.getContext('2d'); var W=960,H=540; cv.width=W; cv.height=H;
  var live=document.getElementById('game-status');
  var GROUND=500, TOWER_X=720, ARM_Y=290, GAP=17, ARM_SPAN=46, BH=110, BW=18, HARD=26;
  var G=60, THRUST=150, ROT=Math.PI/2; // px/s², px/s², rad/s
  var LEVELS=[
    {fuel:100,wind:0,gust:0,x:160,y:70,vx:55,vy:20,guide:true},
    {fuel:90,wind:-8,gust:0,x:120,y:60,vx:70,vy:30,guide:true},
    {fuel:85,wind:-6,gust:8,x:140,y:50,vx:80,vy:40,guide:false},
    {fuel:80,wind:8,gust:10,x:90,y:40,vx:95,vy:55,guide:false},
    {fuel:65,wind:-10,gust:10,x:70,y:30,vx:100,vy:55,guide:false}
  ];
  var T={
    en:{title:'CATCH TOWER',start:'Press ENTER or tap START',ctrl:'Thrust: ↑ / Z / W / Space · Rotate: ← → / Q D (A D) · Pause: P',
      lvl:'LEVEL',fuel:'FUEL',alt:'ALT',vs:'V-SPD',hs:'H-SPD',att:'ATT',wind:'WIND',caught:'CAUGHT!',score:'Score',next:'ENTER / tap: next level',
      retry:'ENTER / tap: retry',paused:'PAUSED',fin:'All 5 levels cleared!',best:'Best',crash_ground:'Hit the ground.',crash_tower:'Hit the tower.',
      crash_arm:'Clipped a catch arm — align between the arms.',crash_fast:'Too fast or tilted at the arms.',lost:'Left the airspace.',goal:'Slide the booster between the arms: vertical ≤ 15 m/s, horizontal ≤ 10 m/s, tilt ≤ 10°.'},
    fr:{title:'CATCH TOWER',start:'Appuie sur ENTRÉE ou touche START',ctrl:'Poussée : ↑ / Z / Espace · Rotation : ← → / Q D · Pause : P',
      lvl:'NIVEAU',fuel:'CARBU',alt:'ALT',vs:'V-VERT',hs:'V-HOR',att:'ASSIETTE',wind:'VENT',caught:'ATTRAPÉ !',score:'Score',next:'ENTRÉE / touche : niveau suivant',
      retry:'ENTRÉE / touche : réessayer',paused:'PAUSE',fin:'Les 5 niveaux sont réussis !',best:'Record',crash_ground:'Contact avec le sol.',crash_tower:'Collision avec la tour.',
      crash_arm:'Bras de capture touché — aligne-toi entre les bras.',crash_fast:'Trop rapide ou trop incliné au niveau des bras.',lost:'Sorti de la zone.',goal:'Glisse le booster entre les bras : vertical ≤ 15 m/s, horizontal ≤ 10 m/s, inclinaison ≤ 10°.'}
  };
  function t(k){var l=(window.NL&&NL.lang())||'en';return (T[l]||T.en)[k];}
  var keys={}, S, stars=[], parts=[], best={};
  try{best=JSON.parse(localStorage.getItem('catchtower-best')||'{}');}catch(e){}
  for(var i=0;i<120;i++)stars.push([Math.random()*W,Math.random()*GROUND*0.8,Math.random()*1.4+0.2]);
  function reset(level){
    var L=LEVELS[level];
    S={level:level,mode:'ready',x:L.x,y:L.y,vx:L.vx,vy:L.vy,a:0.35,fuel:L.fuel,maxFuel:L.fuel,time:0,thr:false,arm:0,msg:'',score:0};
  }
  reset(0); S.mode='title';
  function say(m){if(live)live.textContent=m;}
  function setKey(e,down){
    var k=e.key, c=e.code; var used=true;
    if(k==='ArrowUp'||c==='KeyW'||k==='z'||k==='Z'||k==='w'||k==='W'||c==='Space'||k===' ')keys.up=down;
    else if(k==='ArrowLeft'||k==='q'||k==='Q'||k==='a'||k==='A')keys.left=down;
    else if(k==='ArrowRight'||k==='d'||k==='D')keys.right=down;
    else if(down&&(k==='Enter'||k==='r'||k==='R'))advance();
    else if(down&&(k==='p'||k==='P'||k==='Escape'))togglePause();
    else used=false;
    return used;
  }
  window.addEventListener('keydown',function(e){ if(!inView())return; if(setKey(e,true))e.preventDefault(); });
  window.addEventListener('keyup',function(e){ setKey(e,false); });
  function inView(){var r=cv.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;}
  function advance(){
    if(S.mode==='title'||S.mode==='ready'){S.mode='play';say(t('goal'));}
    else if(S.mode==='won'){ if(S.level<LEVELS.length-1){reset(S.level+1);S.mode='play';} else {reset(0);S.mode='play';} }
    else if(S.mode==='crash'){reset(S.level);S.mode='play';}
  }
  function togglePause(){ if(S.mode==='play')S.mode='pause'; else if(S.mode==='pause')S.mode='play'; }
  cv.addEventListener('pointerdown',function(){ if(S.mode!=='play')advance(); });
  document.querySelectorAll('[data-touch]').forEach(function(b){
    var k=b.getAttribute('data-touch');
    var on=function(e){e.preventDefault(); if(k==='start'){advance();return;} if(S.mode!=='play')advance(); keys[k]=true;};
    var off=function(e){e.preventDefault(); keys[k]=false;};
    b.addEventListener('pointerdown',on); b.addEventListener('pointerup',off); b.addEventListener('pointerleave',off); b.addEventListener('pointercancel',off);
  });
  function crash(m){S.mode='crash';S.msg=m;for(var i=0;i<60;i++)parts.push({x:S.x,y:S.y+BH/2-10,vx:(Math.random()-.5)*260,vy:-Math.random()*220,l:1.2,c:Math.random()<.5?'#ff7a45':'#ffd166'});say(t(m)+' '+t('retry'));}
  function step(dt){
    if(S.mode!=='play')return;
    var L=LEVELS[S.level]; S.time+=dt;
    if(keys.left)S.a-=ROT*dt; if(keys.right)S.a+=ROT*dt;
    S.a=Math.max(-1.2,Math.min(1.2,S.a));
    S.thr=!!keys.up&&S.fuel>0;
    var ax=L.wind+L.gust*Math.sin(S.time*1.3)*Math.sin(S.time*0.37+1), ay=G;
    if(S.thr){ax+=Math.sin(S.a)*THRUST;ay-=Math.cos(S.a)*THRUST;S.fuel=Math.max(0,S.fuel-dt*6);
      if(Math.random()<.9)parts.push({x:S.x-Math.sin(S.a)*BH/2,y:S.y+Math.cos(S.a)*BH/2,vx:-Math.sin(S.a)*200+(Math.random()-.5)*40,vy:Math.cos(S.a)*200+(Math.random()-.5)*40,l:.4,c:'#ffb347'});}
    S.vx+=ax*dt; S.vy+=ay*dt;
    var prevHard=S.y-BH/2+HARD, prevBottom=S.y+BH/2;
    S.x+=S.vx*dt; S.y+=S.vy*dt;
    var hard=S.y-BH/2+HARD, bottom=S.y+BH/2, dx=S.x-TOWER_X;
    if(S.x<-60||S.x>W+60||S.y<-200){crash('lost');return;}
    if(bottom>=GROUND){crash('crash_ground');return;}
    // tower column: x from TOWER_X+40 to +70, y from 170 to ground
    if(S.x+BW/2>TOWER_X+40&&S.x-BW/2<TOWER_X+70&&bottom>170){crash('crash_tower');return;}
    // arm level checks
    if(Math.abs(dx)<ARM_SPAN+BW/2&&bottom>=ARM_Y&&S.y-BH/2<=ARM_Y+4){
      if(Math.abs(dx)>=GAP-BW/2+9){crash('crash_arm');return;}
    }
    if(prevHard<ARM_Y&&hard>=ARM_Y&&Math.abs(dx)<GAP){
      var ok=S.vy<=30&&Math.abs(S.vx)<=20&&Math.abs(S.a)<=0.1745;
      if(ok){S.mode='won';S.thr=false;S.vx=0;S.vy=0;S.y=ARM_Y-HARD+BH/2;
        S.score=Math.round(S.fuel*10+Math.max(0,30-S.vy)*5+(1-Math.abs(dx)/GAP)*200);
        if(!best[S.level]||S.score>best[S.level]){best[S.level]=S.score;try{localStorage.setItem('catchtower-best',JSON.stringify(best));}catch(e){}}
        say(t('caught')+' '+t('score')+' '+S.score);
      } else crash('crash_fast');
    }
  }
  function draw(){
    var L=LEVELS[S.level];
    var g=ctx.createLinearGradient(0,0,0,GROUND); g.addColorStop(0,'#02040a'); g.addColorStop(.7,'#0b1430'); g.addColorStop(1,'#3a2016');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    stars.forEach(function(s){ctx.fillStyle='rgba(255,255,255,'+(0.3+s[2]/3)+')';ctx.fillRect(s[0],s[1],s[2],s[2]);});
    // ground + sea
    ctx.fillStyle='#1b1410';ctx.fillRect(0,GROUND,W,H-GROUND);
    ctx.fillStyle='#0d2a3a';ctx.fillRect(0,GROUND,420,H-GROUND);
    ctx.fillStyle='#2a1e16';ctx.fillRect(560,GROUND-6,300,6);
    // tower lattice
    ctx.strokeStyle='#8a94ad';ctx.lineWidth=2;ctx.fillStyle='#1d2335';
    ctx.fillRect(TOWER_X+40,170,30,GROUND-170);ctx.strokeRect(TOWER_X+40,170,30,GROUND-170);
    ctx.beginPath();for(var y=170;y<GROUND;y+=22){ctx.moveTo(TOWER_X+40,y);ctx.lineTo(TOWER_X+70,y+22);ctx.moveTo(TOWER_X+70,y);ctx.lineTo(TOWER_X+40,y+22);}ctx.stroke();
    ctx.fillStyle='#ff4d4d';ctx.fillRect(TOWER_X+52,162,6,8);
    // arms (open -> close on success)
    var close=S.mode==='won'?Math.min(1,(S.arm+=0.05)):0;
    var gapNow=GAP+6-close*(GAP+6-BW/2-1);
    // draw arms as two bars: left arm from TOWER_X-ARM_SPAN to TOWER_X-gapNow, right arm from TOWER_X+gapNow to tower
    ctx.fillStyle='#c9d2e8';
    ctx.fillRect(TOWER_X-ARM_SPAN,ARM_Y-4,ARM_SPAN-gapNow,8);
    ctx.fillRect(TOWER_X+gapNow,ARM_Y-4,40-gapNow,8);
    ctx.fillRect(TOWER_X-ARM_SPAN-4,ARM_Y-10,6,20);
    ctx.fillStyle='#7cc4ff';ctx.fillRect(TOWER_X-ARM_SPAN,ARM_Y+4,ARM_SPAN+40,2);
    if(L.guide&&S.mode!=='won'){ctx.setLineDash([6,8]);ctx.strokeStyle='#7cc4ff66';ctx.beginPath();ctx.moveTo(TOWER_X,40);ctx.lineTo(TOWER_X,ARM_Y-6);ctx.stroke();ctx.setLineDash([]);}
    // particles
    parts=parts.filter(function(p){p.l-=1/60;p.x+=p.vx/60;p.y+=p.vy/60;p.vy+=40/60;if(p.l>0){ctx.globalAlpha=Math.max(0,p.l*1.5);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,3,3);ctx.globalAlpha=1;}return p.l>0;});
    // booster
    if(S.mode!=='crash'){
      ctx.save();ctx.translate(S.x,S.y);ctx.rotate(S.a);
      if(S.thr){ctx.fillStyle='#ffb347';ctx.beginPath();ctx.moveTo(-6,BH/2);ctx.lineTo(6,BH/2);ctx.lineTo(0,BH/2+22+Math.random()*12);ctx.fill();}
      var bg=ctx.createLinearGradient(-BW/2,0,BW/2,0);bg.addColorStop(0,'#8c96a8');bg.addColorStop(.5,'#eef2f8');bg.addColorStop(1,'#7a8396');
      ctx.fillStyle=bg;ctx.fillRect(-BW/2,-BH/2,BW,BH);
      ctx.fillStyle='#3a4256';ctx.fillRect(-BW/2,-BH/2+HARD-3,BW,6); // hardpoints
      ctx.fillStyle='#555e73';ctx.fillRect(-BW/2-6,-BH/2+6,6,10);ctx.fillRect(BW/2,-BH/2+6,6,10); // grid fins
      ctx.fillStyle='#2b3142';ctx.fillRect(-BW/2,BH/2-8,BW,8);
      ctx.restore();
    }
    // HUD
    ctx.font='600 14px ui-monospace,Menlo,monospace';ctx.fillStyle='#e8ecf6';ctx.textAlign='left';
    var alt=Math.max(0,(ARM_Y-(S.y-BH/2+HARD))*0.5);
    var hud=[[t('lvl'),(S.level+1)+'/'+LEVELS.length],[t('alt'),alt.toFixed(0)+' m'],[t('vs'),(S.vy*0.5).toFixed(1)+' m/s'],[t('hs'),(S.vx*0.5).toFixed(1)+' m/s'],[t('att'),(S.a*57.3).toFixed(0)+'°']];
    ctx.fillStyle='#05070dcc';ctx.fillRect(12,12,190,124);ctx.strokeStyle='#1f2a44';ctx.strokeRect(12,12,190,124);
    hud.forEach(function(h,i){ctx.fillStyle='#9aa6c2';ctx.fillText(h[0],22,34+i*20);
      var warn=(i===2&&S.vy*0.5>15)||(i===3&&Math.abs(S.vx*0.5)>10)||(i===4&&Math.abs(S.a*57.3)>10);
      ctx.fillStyle=warn?'#ff7a45':'#5ee6a8';ctx.fillText(h[1],110,34+i*20);});
    ctx.fillStyle='#9aa6c2';ctx.fillText(t('fuel'),W-220,34);ctx.strokeStyle='#1f2a44';ctx.strokeRect(W-160,22,140,14);
    ctx.fillStyle=S.fuel/S.maxFuel<.25?'#ff7a45':'#7cc4ff';ctx.fillRect(W-158,24,136*S.fuel/100,10);
    var wnow=L.wind+L.gust*Math.sin(S.time*1.3)*Math.sin(S.time*0.37+1);
    ctx.fillStyle='#9aa6c2';ctx.fillText(t('wind'),W-220,58);ctx.strokeStyle='#ffd166';ctx.beginPath();ctx.moveTo(W-90,53);ctx.lineTo(W-90+wnow*2,53);ctx.stroke();
    ctx.fillStyle='#ffd166';ctx.fillText((wnow*0.5).toFixed(1)+' m/s²',W-150,58);
    // overlays
    function overlay(a,b,c){ctx.fillStyle='#02040acc';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.fillStyle='#e8ecf6';ctx.font='800 44px system-ui,Arial';ctx.fillText(a,W/2,H/2-30);
      ctx.font='500 18px system-ui,Arial';ctx.fillStyle='#9aa6c2';if(b)ctx.fillText(b,W/2,H/2+10);if(c){ctx.fillStyle='#7cc4ff';ctx.fillText(c,W/2,H/2+44);}ctx.textAlign='left';}
    if(S.mode==='title')overlay(t('title'),t('ctrl'),t('start'));
    else if(S.mode==='pause')overlay(t('paused'),t('ctrl'),'P');
    else if(S.mode==='crash')overlay('✕ '+t(S.msg),t('goal'),t('retry'));
    else if(S.mode==='won'&&close>=1)overlay(S.level===LEVELS.length-1?t('fin'):t('caught'),t('score')+': '+S.score+'   ·   '+t('best')+': '+(best[S.level]||S.score),t('next'));
  }
  var last=performance.now(),acc=0;
  function loop(now){var dt=Math.min(0.05,(now-last)/1000);last=now;acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120;}draw();requestAnimationFrame(loop);}
  requestAnimationFrame(loop);
  // QA / debug hook (no side effects outside the game)
  window.CatchTower={get state(){return S;},keys:keys,start:function(l){reset(l||0);S.mode='play';},step:step,levels:LEVELS.length};
})();
