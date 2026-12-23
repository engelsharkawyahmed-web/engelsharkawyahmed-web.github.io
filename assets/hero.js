/* Hero: floating PV raft, drawn like an operator screen. Calm by design. */
(function(){
  var cv0=document.getElementById('sea');if(!cv0)return;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D=Math.PI/180;
  var cv=document.getElementById('sea'),ctx=cv.getContext('2d'),W=0,H=0;
  var control=true,amp=1,ampT=1,pa=0,visible=true,tilt=null,tiltS=0;
  var tc=document.getElementById('trend'),tx=tc.getContext('2d'),TW=0,TH=0,hist=[],before=true,SPAN=12;
  var rH=document.getElementById('rHull'),rP=document.getElementById('rPanel'),tMode=document.getElementById('tMode'),h1=document.getElementById('hl1'),h2=document.getElementById('hl2');
  var bOn=document.getElementById('bOn'),bOff=document.getElementById('bOff'),bTilt=document.getElementById('bTilt');
  function setCtl(on){if(on!==control)before=control;control=on;bOn.setAttribute('aria-pressed',on);bOff.setAttribute('aria-pressed',!on);tMode.innerHTML='Mode <b>'+(on?'Stabilize':'Manual')+'</b>';tMode.className='tag'+(on?'':' warn');still()}
  if(bOn){bOn.onclick=function(){setCtl(true)};bOff.onclick=function(){setCtl(false)}}

  /* case study: the visitor sets the sea, and the PLC picks its mode a moment later */
  var seas=document.getElementById('seas'),note=document.getElementById('seaNote'),timer=0;
  var SEA={calm:[.3,'Eco hold',false,'Calm sea: the PLC goes to ECO HOLD and saves drive energy.'],normal:[1,'Stabilize',true,'Normal sea: the PLC stabilizes and holds the panel close to level.'],storm:[1.75,'Stow',false,'Storm: the PLC parks the panel in STOW.']};
  if(seas)seas.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;var s=SEA[b.dataset.sea];
    seas.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});
    ampT=s[0];if(reduce)amp=ampT;
    clearTimeout(timer);timer=setTimeout(function(){
      if(s[2]!==control)before=control;control=s[2];
      tMode.innerHTML='Mode <b>'+s[1]+'</b>';tMode.className='tag'+(b.dataset.sea==='storm'?' warn':'');note.textContent=s[3];still();
    },reduce?0:1200);
    still();
  });
  function size(){var r=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    r=tc.getBoundingClientRect();TW=r.width;TH=r.height;tc.width=Math.round(TW*dpr);tc.height=Math.round(TH*dpr);tx.setTransform(dpr,0,0,dpr,0,0)}
  size();addEventListener('resize',function(){size();still()});
  if(!seas)cv.addEventListener('pointermove',function(e){var r=cv.getBoundingClientRect();ampT=.5+1.1*((e.clientX-r.left)/r.width)});
  if(!seas)cv.addEventListener('pointerleave',function(){ampT=1});
  new IntersectionObserver(function(es){visible=es[0].isIntersecting}).observe(cv.closest('.op'));

  /* optional phone tilt: the water leans with the phone, at most 15 degrees, smoothed */
  if(bTilt&&window.DeviceOrientationEvent&&matchMedia('(pointer: coarse)').matches)bTilt.classList.add('show');
  function onOri(e){var a=(screen.orientation&&screen.orientation.angle)||window.orientation||0,v=a===90?e.beta:(a===-90||a===270)?-e.beta:e.gamma;if(v!=null){tilt=Math.max(-15,Math.min(15,v))*D;still()}}
  if(bTilt)bTilt.onclick=function(){
    if(bTilt.getAttribute('aria-pressed')==='true'){removeEventListener('deviceorientation',onOri);tilt=null;bTilt.setAttribute('aria-pressed','false');bTilt.textContent='Tilt with my phone';still();return}
    var go=function(){addEventListener('deviceorientation',onOri);bTilt.setAttribute('aria-pressed','true');bTilt.textContent='Stop phone tilt'};
    var DOE=window.DeviceOrientationEvent;
    if(DOE&&typeof DOE.requestPermission==='function')DOE.requestPermission().then(function(s){if(s==='granted')go()}).catch(function(){});else go();
  };

  function roll(t){return amp*(.16*Math.sin(t*1.1)+.07*Math.sin(t*2.3+1)+.03*Math.sin(t*3.7+2))}
  function surfY(x,t){return amp*(7*Math.sin(x/46+t*1.6)+3.5*Math.sin(x/19-t*2.4))}
  function draw(t){
    amp+=(ampT-amp)*.05;
    tiltS+=((tilt||0)-tiltS)*(reduce?1:.06);
    var lean=tilt===null?0:tiltS;
    var th=lean+roll(t)*(tilt===null?1:.5);
    /* with control on, keep 25% of the hull roll: the simulated 75% reduction */
    var target=control?th*.25:th;
    if(!hist.length||t-hist[hist.length-1][0]>.5)pa=target;
    pa+=(target-pa)*(reduce?1:.12);
    ctx.clearRect(0,0,W,H);
    var wl=H*.66,cx=W*.5,hw=Math.min(W*.22,140),hh=Math.max(14,H*.07),post=H*.23,R=W;
    /* how level the panel is: 1 when flat, 0 at about 11 degrees */
    var lvl=1-Math.min(Math.abs(pa)/.2,1);

    /* sky: deep navy into a warm haze on the horizon */
    var sky=ctx.createLinearGradient(0,0,0,wl);
    sky.addColorStop(0,'#062540');sky.addColorStop(.7,'#154466');sky.addColorStop(1,'#216083');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    var haze=ctx.createRadialGradient(W*.62,wl,0,W*.62,wl,W*.6);
    haze.addColorStop(0,'rgba(240,163,21,.22)');haze.addColorStop(.45,'rgba(218,109,9,.06)');haze.addColorStop(1,'rgba(218,109,9,0)');
    ctx.fillStyle=haze;ctx.fillRect(0,0,W,H);

    /* dotted grid, like an HMI canvas */
    ctx.fillStyle='rgba(254,246,231,.08)';
    for(var gx=12;gx<W;gx+=24)for(var gy=12;gy<wl;gy+=24)ctx.fillRect(gx,gy,1.2,1.2);

    /* level reference with a small label */
    var py0=wl-hh*.4-post;
    ctx.setLineDash([3,5]);ctx.strokeStyle='rgba(240,163,21,.55)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,py0);ctx.lineTo(W,py0);ctx.stroke();ctx.setLineDash([]);
    ctx.font='500 10px "JetBrains Mono",monospace';ctx.fillStyle='rgba(240,163,21,.75)';ctx.textAlign='right';
    ctx.fillText('LEVEL 0°',W-10,py0-6);ctx.textAlign='left';

    function water(off,ph,a,fill,crest){
      ctx.save();ctx.translate(cx,wl);ctx.rotate(lean);ctx.beginPath();ctx.moveTo(-R,H);
      for(var x=-R;x<=R;x+=6)ctx.lineTo(x,off+surfY(x+ph,t)*a);
      ctx.lineTo(R,H);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      if(crest){ctx.beginPath();for(x=-R;x<=R;x+=6){var y=off+surfY(x+ph,t)*a;x===-R?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.strokeStyle=crest;ctx.lineWidth=1.2;ctx.stroke()}
      ctx.restore();
    }
    var g=ctx.createLinearGradient(0,wl-10,0,H);g.addColorStop(0,'#2A7399');g.addColorStop(.35,'#154466');g.addColorStop(1,'#062540');
    water(6,0,1,g,'rgba(254,246,231,.28)');

    var bob=reduce?0:Math.sin(t*1.7)*2.5;
    var d=hh*.4+post,px=Math.sin(th)*d,py=-Math.cos(th)*d,ox=cx+px,oy=wl+bob+py,pw=hw*1.15;

    /* light on the water below the panel: brighter when the panel is level */
    ctx.save();ctx.translate(ox,wl+(H-wl)*.35);ctx.scale(1,2.4);
    var rf=ctx.createRadialGradient(0,0,0,0,0,pw*.5);
    rf.addColorStop(0,'rgba(240,163,21,'+(.10+.20*lvl)+')');rf.addColorStop(1,'rgba(240,163,21,0)');
    ctx.fillStyle=rf;ctx.beginPath();ctx.arc(0,0,pw*.5,0,7);ctx.fill();ctx.restore();

    /* shadow of the raft on the water */
    ctx.fillStyle='rgba(3,18,32,.35)';ctx.beginPath();ctx.ellipse(cx,wl+bob+hh*1.05,hw*.95,hh*.35,0,0,7);ctx.fill();

    /* raft */
    ctx.save();ctx.translate(cx,wl+bob);ctx.rotate(th);
    var hg=ctx.createLinearGradient(0,-hh*.4,0,hh);hg.addColorStop(0,'#F6EEDF');hg.addColorStop(1,'#CDBFA4');
    ctx.fillStyle=hg;ctx.beginPath();ctx.moveTo(-hw,-hh*.4);ctx.lineTo(hw,-hh*.4);ctx.quadraticCurveTo(hw-hh*.2,hh*.6,hw-hh*.9,hh);ctx.lineTo(-hw+hh*.9,hh);ctx.quadraticCurveTo(-hw+hh*.2,hh*.6,-hw,-hh*.4);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(6,37,64,.22)';ctx.fillRect(-hw+hh*.6,hh*.45,2*hw-hh*1.2,hh*.22);
    ctx.fillStyle='#9FB2BC';ctx.fillRect(-hw-2,-hh*.4-3,2*hw+4,4);
    ctx.fillStyle='#DCE4E8';ctx.fillRect(-7,-hh*.4-7,14,5);
    var mg=ctx.createLinearGradient(-3,0,3,0);mg.addColorStop(0,'#FEF6E7');mg.addColorStop(1,'#BFCAD1');
    ctx.fillStyle=mg;ctx.fillRect(-2.5,-hh*.4-post,5,post-5);
    ctx.restore();

    /* soft glow behind the panel */
    var gl=ctx.createRadialGradient(ox,oy,0,ox,oy,pw*1.1);
    gl.addColorStop(0,'rgba(240,163,21,'+(.05+.16*lvl)+')');gl.addColorStop(1,'rgba(240,163,21,0)');
    ctx.fillStyle=gl;ctx.beginPath();ctx.arc(ox,oy,pw*1.1,0,7);ctx.fill();

    /* solar panel */
    ctx.save();ctx.translate(ox,oy);ctx.rotate(pa);
    var pg=ctx.createLinearGradient(-pw,0,pw,0);pg.addColorStop(0,'#123B5C');pg.addColorStop(.6,'#1B5478');pg.addColorStop(1,'#2A7399');
    ctx.fillStyle=pg;ctx.beginPath();ctx.roundRect?ctx.roundRect(-pw,-8,2*pw,10,2):ctx.rect(-pw,-8,2*pw,10);ctx.fill();
    ctx.strokeStyle='rgba(254,246,231,.22)';ctx.lineWidth=1;
    for(var k=-pw+pw/5;k<pw-1;k+=pw/5){ctx.beginPath();ctx.moveTo(k,-7);ctx.lineTo(k,1);ctx.stroke()}
    ctx.fillStyle='rgba(254,246,231,.9)';ctx.fillRect(-pw,-8.5,2*pw,1);
    ctx.fillStyle='rgba(240,163,21,'+(.5+.45*lvl)+')';ctx.fillRect(-pw,-7.5,2*pw,1.6);
    ctx.fillStyle='#F0A315';ctx.beginPath();ctx.arc(0,3,4,0,7);ctx.fill();
    ctx.fillStyle='#062540';ctx.beginPath();ctx.arc(0,3,1.6,0,7);ctx.fill();
    ctx.restore();

    /* near water, see-through at the top */
    var fg=ctx.createLinearGradient(0,wl,0,H);fg.addColorStop(0,'rgba(21,68,102,.55)');fg.addColorStop(1,'rgba(6,37,64,.96)');
    water(hh*.7,40,.6,fg,'rgba(254,246,231,.14)');

    /* vignette */
    var vg=ctx.createRadialGradient(cx,H*.5,Math.min(W,H)*.35,cx,H*.5,Math.max(W,H)*.75);
    vg.addColorStop(0,'rgba(3,18,32,0)');vg.addColorStop(1,'rgba(3,18,32,.45)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    var deg=function(r){var v=r/D;return(v>=0?'+':'')+v.toFixed(1)+'°'};
    rH.textContent=deg(th);rP.textContent=deg(pa);
    /* the headline is part of the scene: line one rolls with the raft, line two with the panel */
    h1.style.transform=lean2(th);h2.style.transform=lean2(pa);
    trend(t,th);
  }
  function lean2(r){return 'rotate('+Math.max(-.045,Math.min(.045,r*.2)).toFixed(4)+'rad)'}

  /* trend of the last 12 seconds: raft in cream, panel in amber */
  function past(t){
    hist=[];
    for(var s=t-SPAN;s<t;s+=.05){var on=reduce&&s<t-SPAN*.5?before:control,r=roll(s);hist.push([s,r,on?r*.25:r])}
  }
  function trend(t,th){
    if(reduce||!hist.length||t-hist[hist.length-1][0]>.5)past(t);
    hist.push([t,th,pa]);while(hist[0][0]<t-SPAN)hist.shift();
    tx.clearRect(0,0,TW,TH);
    tx.strokeStyle='rgba(254,246,231,.16)';tx.lineWidth=1;tx.beginPath();tx.moveTo(0,TH/2);tx.lineTo(TW,TH/2);tx.stroke();
    [['rgba(254,246,231,.7)',1,1.4],['#F0A315',2,2.2]].forEach(function(l){
      tx.strokeStyle=l[0];tx.lineWidth=l[2];tx.lineJoin='round';tx.beginPath();
      hist.forEach(function(p,i){var x=TW*(1-(t-p[0])/SPAN),y=TH/2-Math.max(-1,Math.min(1,p[l[1]]/.42))*(TH/2-5);i?tx.lineTo(x,y):tx.moveTo(x,y)});
      tx.stroke();
    });
  }
  function frame(ts){if(visible)draw(reduce?1:ts/1000);if(!reduce)requestAnimationFrame(frame)}
  /* with reduced motion the scene is drawn on demand, not animated */
  function still(){if(reduce)draw(1)}
  requestAnimationFrame(frame);
})();
