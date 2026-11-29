/* TELEMETRY DECK — concept dashboard. ALL DATA IS SIMULATED SAMPLE DATA generated below
   with a simple toy model. It is NOT real flight data from any company or vehicle. */
(function(){
  var root=document.getElementById('dash'); if(!root) return;
  var DUR=540, data=[];
  // toy model (deterministic)
  for(var s=0;s<=DUR;s++){
    var alt,vel,thr,dr;
    if(s<=165){ var k=s/165; alt=80*Math.pow(k,1.8); vel=6000*Math.pow(k,1.6); thr=(s>50&&s<75)?72:100; }
    else { var k2=(s-165)/(DUR-165); alt=80+120*(1-Math.pow(1-k2,2)); vel=6000+20800*Math.pow(k2,1.25); thr=(s<172)?0:(s<510?100:0); if(s>=510){vel=26800;} }
    dr=(s<=165)?(vel/3600*s*0.35):(0.35*6000/3600*165+((vel+6000)/2)/3600*(s-165)*0.9);
    data.push({t:s,alt:alt,vel:vel,thr:thr,dr:dr,q:s<120?Math.max(0,35*Math.sin(Math.PI*s/124)):0});
  }
  var EVENTS=[[0,'Liftoff','Décollage'],[62,'Max-Q','Max-Q'],[165,'MECO','Extinction moteurs étage 1'],[170,'Stage separation','Séparation des étages'],[175,'Upper stage ignition','Allumage étage 2'],[510,'SECO','Extinction étage 2'],[530,'Orbit insertion (sample)','Mise en orbite (exemple)']];
  var $=function(id){return document.getElementById(id);};
  var t=0,playing=false,speed=10;
  function path(key,max,w,h){var d='';for(var i=0;i<=DUR;i+=3){var x=i/DUR*w,y=h-(data[i][key]/max)*h;d+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);}return d;}
  function chart(id,key,max,color,unitFmt){
    var svg=$(id),w=600,h=180;
    var grid='';for(var g=0;g<=4;g++){var y=h-g*h/4;grid+='<line x1="0" x2="'+w+'" y1="'+y+'" y2="'+y+'" stroke="#1f2a44"/><text x="4" y="'+(y-4)+'" fill="#5d6a89" font-size="11" font-family="monospace">'+unitFmt(max*g/4)+'</text>';}
    svg.innerHTML=grid+'<path d="'+path(key,max,w,h)+'" fill="none" stroke="'+color+'" stroke-width="2" opacity=".35"/>'+
      '<path class="done" fill="none" stroke="'+color+'" stroke-width="2.5"/><line class="cur" y1="0" y2="'+h+'" stroke="#fff" stroke-dasharray="3 4"/><circle class="dot" r="4" fill="'+color+'"/>';
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    return {svg:svg,key:key,max:max,w:w,h:h};
  }
  var charts=[chart('ch-alt','alt',220,'#7cc4ff',function(v){return v.toFixed(0)+' km';}),chart('ch-vel','vel',28000,'#ff7a45',function(v){return (v/1000).toFixed(0)+'k km/h';})];
  // trajectory (downrange vs altitude)
  var tr=$('ch-traj'),maxDr=data[DUR].dr;
  var td='';for(var i=0;i<=DUR;i+=3){td+=(i?'L':'M')+(data[i].dr/maxDr*300).toFixed(1)+' '+(150-data[i].alt/220*140).toFixed(1);}
  tr.setAttribute('viewBox','0 0 300 150');
  tr.innerHTML='<path d="M0 150 Q150 135 300 150" fill="#2a1e16"/><path d="'+td+'" fill="none" stroke="#c9a7ff" stroke-width="2" stroke-dasharray="4 4" opacity=".5"/><circle id="tr-dot" r="5" fill="#c9a7ff"/>';
  var ev=$('events');
  function lang(){return (window.NL&&NL.lang())||'en';}
  function renderEvents(){ev.innerHTML=EVENTS.map(function(e){return '<li data-t="'+e[0]+'">T+'+fmt(e[0])+' · '+(lang()==='fr'?e[2]:e[1])+'</li>';}).join('');}
  function fmt(s){s=Math.floor(s);var m=Math.floor(s/60),r=s%60;return (m<10?'0':'')+m+':'+(r<10?'0':'')+r;}
  function render(){
    var i=Math.min(DUR,Math.floor(t)),d=data[i];
    $('m-clock').textContent='T+'+fmt(t);
    $('m-alt').textContent=d.alt.toFixed(1);
    $('m-vel').textContent=Math.round(d.vel).toLocaleString('en-US');
    $('m-dr').textContent=d.dr.toFixed(0);
    $('m-q').textContent=d.q.toFixed(1);
    $('m-thr').style.width=d.thr+'%';$('m-thr-v').textContent=d.thr+'%';
    charts.forEach(function(c){var dd='';for(var k=0;k<=i;k+=3){dd+=(k?'L':'M')+(k/DUR*c.w).toFixed(1)+' '+(c.h-data[k][c.key]/c.max*c.h).toFixed(1);}
      c.svg.querySelector('.done').setAttribute('d',dd||'M0 '+c.h);var x=i/DUR*c.w,y=c.h-d[c.key]/c.max*c.h;
      var cur=c.svg.querySelector('.cur');cur.setAttribute('x1',x);cur.setAttribute('x2',x);var dot=c.svg.querySelector('.dot');dot.setAttribute('cx',x);dot.setAttribute('cy',y);});
    var dot=$('tr-dot');dot.setAttribute('cx',d.dr/maxDr*300);dot.setAttribute('cy',150-d.alt/220*140);
    var b1=$('st-b'),b2=$('st-s'),fr=lang()==='fr';
    var boost=i<165?(fr?'PROPULSION':'BURNING'):i<170?(fr?'EXTINCTION':'MECO'):(fr?'RETOUR (concept)':'RETURN (concept)');
    var ship=i<175?(fr?'EN ATTENTE':'STANDBY'):i<510?(fr?'PROPULSION':'BURNING'):(fr?'CROISIÈRE':'COAST');
    b1.textContent=boost;b2.textContent=ship;
    var next=null;ev.querySelectorAll('li').forEach(function(li){var et=+li.dataset.t;li.className=et<=t?'done':'';if(et>t&&next===null){next=li;}});if(next)next.className='next';
    $('scrub').value=t;$('scrub').setAttribute('aria-valuetext','T+'+fmt(t));
  }
  $('scrub').max=DUR;
  $('scrub').addEventListener('input',function(e){t=+e.target.value;render();});
  $('play').addEventListener('click',function(){playing=!playing;if(t>=DUR)t=0;this.setAttribute('aria-pressed',playing);updBtn();});
  function updBtn(){var b=$('play');b.querySelector('[data-l=en]').textContent=playing?'❚❚ Pause':'▶ Play';b.querySelector('[data-l=fr]').textContent=playing?'❚❚ Pause':'▶ Lecture';}
  document.querySelectorAll('[data-speed]').forEach(function(b){b.addEventListener('click',function(){speed=+b.dataset.speed;document.querySelectorAll('[data-speed]').forEach(function(x){x.setAttribute('aria-pressed',x===b);});});});
  document.addEventListener('langchange',function(){renderEvents();render();});
  var last=performance.now();
  function loop(now){var dt=(now-last)/1000;last=now;if(playing){t=Math.min(DUR,t+dt*speed);if(t>=DUR){playing=false;updBtn();}render();}requestAnimationFrame(loop);}
  renderEvents();t=95;render();requestAnimationFrame(loop);
  window.TelemetryDeck={set:function(v){t=v;render();},get t(){return t;}};
})();
