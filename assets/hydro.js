/* Hydro-Scout pond simulator: map depth and current in murky water. A teaching sketch, not measured data. */
(function(){
  var cv=document.getElementById('hsCv'); if(!cv) return;
  var stage=document.getElementById('hsStage'),ctx=cv.getContext('2d');
  var pad=document.getElementById('hsPad'),knob=document.getElementById('hsKnob');
  var l1=document.getElementById('lcd1'),l2=document.getElementById('lcd2'),l3=document.getElementById('lcd3');
  var tag=document.getElementById('hsTag');
  var WW=6.4,WH=4.0,GW=64,GH=40,VMAX=.22,TRACK=.26,SENSE=.42;
  var OBS=[{x:4.4,y:1.2,r:.3}];
  var ROUTE=[[.9,1.1],[5.4,1.1],[5.4,2.3],[1.6,2.3]],wp=0,userT=-1e9,pause=0,TS=3;
  var W=0,H=0,dpr=1,S=1,running=false,last=0;
  var st,seen,fl,dp,found,nSeen,jx=0,jy=0,keys={},acc=0,dAvg=null,fAvg=null,txt='';
  var map=document.createElement('canvas');map.width=GW;map.height=GH;var mx=map.getContext('2d');
  var fog=document.createElement('canvas');fog.width=GW;fog.height=GH;var fx=fog.getContext('2d');
  var bed=document.createElement('canvas');bed.width=GW;bed.height=GH;
  function sm(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
  function yc(x){return .9+2.1*sm(0,WW,x)}
  function flowAt(x,y){var d=(y-yc(x))/.55;return .07+.52*Math.exp(-d*d)}
  function baseDepth(x,y){return .8+1.7*sm(.2,WW-.3,x)+.22*Math.sin(y*1.9+x*.8)}
  function obsAt(x,y){for(var i=0;i<OBS.length;i++){var o=OBS[i],d=Math.hypot(x-o.x,y-o.y);if(d<o.r)return i}return -1}
  function depthAt(x,y){var d=baseDepth(x,y),o=obsAt(x,y);return o>=0?Math.max(.35,d-1.1):d}
  function reset(){
    st={x:.7,y:1.0,a:0,l:0,r:0};
    seen=new Uint8Array(GW*GH);fl=new Float32Array(GW*GH);dp=new Float32Array(GW*GH);
    found=[false];nSeen=0;dAvg=null;fAvg=null;
    mx.clearRect(0,0,GW,GH);
    fx.globalCompositeOperation='source-over';fx.clearRect(0,0,GW,GH);fx.fillStyle='rgba(3,18,32,.55)';fx.fillRect(0,0,GW,GH);
    l1.textContent='DEPTH  --.-- m';l2.textContent='FLOW   -.-- m/s';l3.textContent='READY';l3.className='st';
  }
  function size(){
    dpr=Math.min(window.devicePixelRatio||1,2);
    var r=stage.getBoundingClientRect();W=Math.max(200,r.width);H=Math.max(150,r.height);
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    S=Math.min(W/WW,H/WH);
  }
  function col(f){
    var t=Math.max(0,Math.min(1,(f-.07)/.5)),r,g,b;
    if(t<.5){var k=t/.5;r=33+(240-33)*k;g=96+(163-96)*k;b=131+(21-131)*k}
    else{var k2=(t-.5)/.5;r=240+(218-240)*k2;g=163+(109-163)*k2;b=21+(9-21)*k2}
    return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')';
  }
  function reveal(){
    var cx=Math.floor(st.x/WW*GW),cy=Math.floor(st.y/WH*GH),R=Math.ceil(SENSE/WW*GW)+1;
    for(var j=cy-R;j<=cy+R;j++)for(var i=cx-R;i<=cx+R;i++){
      if(i<0||j<0||i>=GW||j>=GH)continue;
      var wx=(i+.5)/GW*WW,wy=(j+.5)/GH*WH;
      if(Math.hypot(wx-st.x,wy-st.y)>SENSE)continue;
      var k=j*GW+i;
      if(!seen[k]){seen[k]=1;nSeen++}
      fl[k]=flowAt(wx,wy);dp[k]=depthAt(wx,wy);
      mx.fillStyle=col(fl[k]);mx.fillRect(i,j,1,1);fx.clearRect(i,j,1,1);
    }
    for(var m=0;m<OBS.length;m++){if(!found[m]&&Math.hypot(st.x-OBS[m].x,st.y-OBS[m].y)<OBS[m].r*.9){found[m]=true}}
  }
  function readings(dt){
    acc+=dt;if(acc<.25)return;acc=0;
    var d=depthAt(st.x,st.y),f=flowAt(st.x,st.y);
    d*=1+(Math.random()-.5)*.06;f*=1+(Math.random()-.5)*.16;
    dAvg=dAvg==null?d:dAvg*.6+d*.4;fAvg=fAvg==null?f:fAvg*.6+f*.4;
    l1.textContent='DEPTH  '+dAvg.toFixed(2)+' m';
    l2.textContent='FLOW   '+fAvg.toFixed(2)+' m/s';
    var o=obsAt(st.x,st.y),msg='WATER OK',bad=false;
    if(o>=0){msg='! DEPTH CHANGE';bad=true}else if(fAvg>.42){msg='! STRONG CURRENT';bad=true}
    l3.textContent=msg;l3.className='st'+(bad?' bad':'');
  }
  var tgt=null,TU=3;
  function userActive(){return drag||tgt||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight||keys.w||keys.a||keys.s||keys.d||(performance.now()-userT<5000)}
  function auto(dt){
    if(pause>0){pause-=dt;jx=0;jy=0;if(pause<=0){reset();wp=0}return}
    var q=ROUTE[wp],dx=q[0]-st.x,dy=q[1]-st.y;
    if(Math.hypot(dx,dy)<.22){wp++;if(wp>=ROUTE.length){pause=1.6;jx=0;jy=0;return}q=ROUTE[wp];dx=q[0]-st.x;dy=q[1]-st.y}
    var e=Math.atan2(dy,dx)-st.a;while(e>Math.PI)e-=6.283;while(e<-Math.PI)e+=6.283;
    jx=Math.max(-1,Math.min(1,e*1.8));jy=-Math.max(.2,1-Math.abs(e));
  }
  function step(dt){
    var ua=userActive();
    tag.textContent=ua?'You are driving':'Auto demo';tag.className='hs-tag'+(ua?' me':'');
    var f,t;
    if(!ua){auto(dt);dt*=TS;f=-jy;t=jx}
    else{
      /* the user gives a direction on screen; the robot turns to it and drives */
      dt*=TU;
      var vx=0,vy=0;
      if(keys.ArrowUp||keys.w)vy-=1;if(keys.ArrowDown||keys.s)vy+=1;
      if(keys.ArrowRight||keys.d)vx+=1;if(keys.ArrowLeft||keys.a)vx-=1;
      if(drag){vx=jx;vy=jy}
      if(tgt&&!drag&&!vx&&!vy){var tx=tgt.x-st.x,ty=tgt.y-st.y,dd=Math.hypot(tx,ty);
        /* on arrival it holds station against the current for a few seconds, then the demo resumes */
        if(dd<.15&&!tgt.at)tgt.at=performance.now();
        if(tgt.at&&performance.now()-tgt.at>4000){tgt=null;userT=performance.now()-3000}
        else if(dd>=.12){vx=tx/dd;vy=ty/dd;if(dd<.5){vx*=dd/.5+.3;vy*=dd/.5+.3}}}
      var mag=Math.min(1,Math.hypot(vx,vy));
      if(mag>.12){
        var e=Math.atan2(vy,vx)-st.a;while(e>Math.PI)e-=6.283;while(e<-Math.PI)e+=6.283;
        t=Math.max(-1,Math.min(1,e*2.4));f=mag*Math.max(0,Math.cos(e));
      }else{f=0;t=0}
    }
    var cl=function(v){return Math.max(-1,Math.min(1,v))};
    var tl=cl(f+t),tr=cl(f-t),k=1-Math.exp(-dt/.25);
    st.l+=(tl-st.l)*k;st.r+=(tr-st.r)*k;
    var v=(st.l+st.r)/2*VMAX,w=(st.l-st.r)*VMAX/TRACK;
    st.a+=w*dt;
    var fl0=flowAt(st.x,st.y),dr=fl0*.25;
    var dyc=(yc(st.x+.01)-yc(st.x-.01))/.02,n=Math.hypot(1,dyc);
    st.x+=(Math.cos(st.a)*v+dr/n)*dt;st.y+=(Math.sin(st.a)*v+dr*dyc/n)*dt;
    st.x=Math.max(.2,Math.min(WW-.2,st.x));st.y=Math.max(.2,Math.min(WH-.2,st.y));
  }
  /* river bed: shallow water a little lighter, deep water darker */
  (function(){var bx=bed.getContext('2d');for(var j=0;j<GH;j++)for(var i=0;i<GW;i++){
    var t=Math.max(0,Math.min(1,(baseDepth((i+.5)/GW*WW,(j+.5)/GH*WH)-.6)/2.1));
    bx.fillStyle='rgb('+(33-25*t|0)+','+(96-56*t|0)+','+(131-61*t|0)+')';bx.fillRect(i,j,1,1)}})();
  function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
  function draw(){
    ctx.clearRect(0,0,W,H);
    var ox=(W-WW*S)/2,oy=(H-WH*S)/2,PW=WW*S,PH=WH*S,tt=performance.now()/1000;
    ctx.save();ctx.translate(ox,oy);
    ctx.save();rr(0,0,PW,PH,14);ctx.clip();
    ctx.imageSmoothingEnabled=true;
    /* bed, then the mapped current, softened */
    ctx.drawImage(bed,0,0,PW,PH);
    ctx.fillStyle='rgba(254,246,231,.06)';
    for(var gx=12;gx<PW;gx+=24)for(var gy=12;gy<PH;gy+=24)ctx.fillRect(gx,gy,1.2,1.2);
    var soft='blur('+Math.max(1.5,S*.05).toFixed(1)+'px)';
    ctx.filter=soft;ctx.globalAlpha=.88;ctx.drawImage(map,0,0,PW,PH);ctx.globalAlpha=1;ctx.filter='none';
    /* surface ripples */
    ctx.strokeStyle='rgba(254,246,231,.10)';ctx.lineWidth=1;
    for(var i=0;i<6;i++){ctx.beginPath();for(var x=0;x<=PW;x+=10){var y=(i+.5)*PH/6+Math.sin(x/38+tt*.9+i)*3;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
    /* murk that clears where the robot has mapped */
    ctx.filter=soft;ctx.drawImage(fog,0,0,PW,PH);ctx.filter='none';
    /* found obstacle: a shallow spot */
    OBS.forEach(function(o,k){if(!found[k])return;var X=o.x*S,Y=o.y*S,R=o.r*S;
      ctx.fillStyle='rgba(240,163,21,.16)';ctx.beginPath();ctx.arc(X,Y,R,0,6.283);ctx.fill();
      ctx.strokeStyle='#F0A315';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();ctx.arc(X,Y,R,0,6.283);ctx.stroke();ctx.setLineDash([]);
      ctx.font='600 10px "JetBrains Mono",monospace';ctx.fillStyle='#FEF6E7';ctx.textAlign='center';ctx.fillText('SHALLOW',X,Y-R-6);ctx.textAlign='left'});
    /* inner shade */
    var vg=ctx.createRadialGradient(PW/2,PH/2,Math.min(PW,PH)*.35,PW/2,PH/2,Math.max(PW,PH)*.72);
    vg.addColorStop(0,'rgba(3,18,32,0)');vg.addColorStop(1,'rgba(3,18,32,.4)');ctx.fillStyle=vg;ctx.fillRect(0,0,PW,PH);
    ctx.restore();
    ctx.strokeStyle='rgba(254,246,231,.22)';ctx.lineWidth=1.5;rr(0,0,PW,PH,14);ctx.stroke();
    /* sensor reach: a soft light with a thin ring */
    var X=st.x*S,Y=st.y*S,SR=SENSE*S;
    var sg=ctx.createRadialGradient(X,Y,0,X,Y,SR);sg.addColorStop(0,'rgba(254,246,231,.16)');sg.addColorStop(1,'rgba(254,246,231,0)');
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(X,Y,SR,0,6.283);ctx.fill();
    ctx.strokeStyle='rgba(254,246,231,.3)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(X,Y,SR,0,6.283);ctx.stroke();
    /* tap target */
    if(tgt){var TX=tgt.x*S,TY=tgt.y*S;ctx.strokeStyle='#F0A315';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.arc(TX,TY,9,0,6.283);ctx.stroke();
      ctx.beginPath();ctx.moveTo(TX-14,TY);ctx.lineTo(TX-5,TY);ctx.moveTo(TX+5,TY);ctx.lineTo(TX+14,TY);ctx.moveTo(TX,TY-14);ctx.lineTo(TX,TY-5);ctx.moveTo(TX,TY+5);ctx.lineTo(TX,TY+14);ctx.stroke();
      ctx.setLineDash([3,5]);ctx.strokeStyle='rgba(240,163,21,.5)';ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(TX,TY);ctx.stroke();ctx.setLineDash([])}
    /* robot, with a soft shadow */
    ctx.save();ctx.translate(X,Y);ctx.rotate(st.a);
    var L=.34*S,Wd=.24*S;
    ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=10;ctx.shadowOffsetY=3;
    ctx.fillStyle='#C1262B';rr(-L/2,-Wd/2,L,Wd,6);ctx.fill();
    ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.strokeStyle='rgba(120,10,16,.8)';ctx.lineWidth=1.2;rr(-L/2,-Wd/2,L,Wd,6);ctx.stroke();
    ctx.fillStyle='rgba(254,246,231,.28)';ctx.fillRect(-L/2+4,-Wd/2+4,L*.45,Wd-8);
    ctx.fillStyle='#F0A315';ctx.beginPath();ctx.arc(L/2-4,0,2.6,0,6.283);ctx.fill();
    ctx.fillStyle='#0F2E47';ctx.fillRect(-L/2-5,-Wd/2+2,6,6);ctx.fillRect(-L/2-5,Wd/2-8,6,6);
    ctx.restore();
    /* 1 m scale bar */
    ctx.strokeStyle='rgba(254,246,231,.7)';ctx.lineWidth=1.5;ctx.beginPath();
    ctx.moveTo(12,PH-12);ctx.lineTo(12+S,PH-12);ctx.moveTo(12,PH-16);ctx.lineTo(12,PH-8);ctx.moveTo(12+S,PH-16);ctx.lineTo(12+S,PH-8);ctx.stroke();
    ctx.font='500 10px "JetBrains Mono",monospace';ctx.fillStyle='rgba(254,246,231,.75)';ctx.fillText('1 m',16+S,PH-8);
    ctx.restore();
  }
  /* the end of the headline lights up as the water is mapped */
  var lit=document.getElementById('lit'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function light(){if(lit)lit.style.opacity=(.5+.5*Math.min(1,nSeen/(GW*GH*.42))).toFixed(2)}
  function frame(now){
    if(!running)return;
    var dt=Math.min(.05,(now-last)/1000);last=now;
    /* with reduced motion nothing moves until the visitor drives */
    if(reduce&&!userActive())tag.textContent='Tap to drive';
    else{step(dt);reveal();readings(dt)}
    light();draw();
    requestAnimationFrame(frame);
  }
  /* input */
  var drag=false;
  function setStick(e){
    var r=pad.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2-29;
    var dx=e.clientX-cx,dy=e.clientY-cy,m=Math.hypot(dx,dy);
    if(m>R){dx=dx/m*R;dy=dy/m*R}
    jx=dx/R;jy=dy/R;knob.style.transform='translate('+dx+'px,'+dy+'px)';
  }
  pad.addEventListener('pointerdown',function(e){tgt=null;userT=performance.now();drag=true;pad.setPointerCapture(e.pointerId);setStick(e);e.preventDefault()});
  pad.addEventListener('pointermove',function(e){if(drag)setStick(e)});
  function rel(){userT=performance.now();drag=false;jx=0;jy=0;knob.style.transform='translate(0,0)'}
  pad.addEventListener('pointerup',rel);pad.addEventListener('pointercancel',rel);
  var KS={ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1,w:1,a:1,s:1,d:1};
  function kd(e){if(KS[e.key]){tgt=null;userT=performance.now();keys[e.key]=true;e.preventDefault()}}
  function ku(e){if(KS[e.key]){keys[e.key]=false}}
  [stage,pad].forEach(function(el){el.addEventListener('keydown',kd);el.addEventListener('keyup',ku);el.addEventListener('blur',function(){keys={}})});
  pad.setAttribute('tabindex','0');
  stage.addEventListener('pointerdown',function(e){
    stage.focus({preventScroll:true});
    var r=stage.getBoundingClientRect(),ox=(W-WW*S)/2,oy=(H-WH*S)/2;
    var x=(e.clientX-r.left-ox)/S,y=(e.clientY-r.top-oy)/S;
    if(x<0||y<0||x>WW||y>WH)return;
    tgt={x:Math.max(.25,Math.min(WW-.25,x)),y:Math.max(.25,Math.min(WH-.25,y))};userT=performance.now();
  });
  window.addEventListener('resize',function(){size();draw()});
  reset();size();
  if(reduce)for(var q=0;q<230;q++){step(.05);reveal();readings(.05)}
  light();draw();
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(e){
      if(e[0].isIntersecting&&!running){running=true;last=performance.now();requestAnimationFrame(frame)}
      else if(!e[0].isIntersecting){running=false}
    },{threshold:.1}).observe(stage);
  }else{running=true;last=performance.now();requestAnimationFrame(frame)}
})();
