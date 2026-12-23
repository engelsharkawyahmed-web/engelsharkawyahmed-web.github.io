/* Hero: floating PV raft, drawn like an operator screen. Calm by design. */
(function(){
  var cv0=document.getElementById('sea');if(!cv0)return;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D=Math.PI/180;
  /* simulation: the same calm scene as before, in the new colours */
  var cv=document.getElementById('sea'),ctx=cv.getContext('2d'),W=0,H=0;
  var control=true,amp=1,ampT=1,pa=0,visible=true,tilt=null,tiltS=0;
  var rH=document.getElementById('rHull'),rP=document.getElementById('rPanel'),h1=document.getElementById('hl1'),h2=document.getElementById('hl2');
  var bOn=document.getElementById('bOn'),bOff=document.getElementById('bOff'),bTilt=document.getElementById('bTilt');
  function setCtl(on){control=on;bOn.setAttribute('aria-pressed',on);bOff.setAttribute('aria-pressed',!on);still()}
  bOn.onclick=function(){setCtl(true)};bOff.onclick=function(){setCtl(false)};
  function size(){var r=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  size();addEventListener('resize',function(){size();still()});
  cv.addEventListener('pointermove',function(e){var r=cv.getBoundingClientRect();ampT=.5+1.1*((e.clientX-r.left)/r.width)});
  cv.addEventListener('pointerleave',function(){ampT=1});
  new IntersectionObserver(function(es){visible=es[0].isIntersecting}).observe(cv);

  /* optional phone tilt: the water leans with the phone, at most 15 degrees, smoothed */
  if(window.DeviceOrientationEvent&&matchMedia('(pointer: coarse)').matches)bTilt.classList.add('show');
  function onOri(e){var a=(screen.orientation&&screen.orientation.angle)||window.orientation||0,v=a===90?e.beta:(a===-90||a===270)?-e.beta:e.gamma;if(v!=null){tilt=Math.max(-15,Math.min(15,v))*D;still()}}
  bTilt.onclick=function(){
    if(bTilt.getAttribute('aria-pressed')==='true'){removeEventListener('deviceorientation',onOri);tilt=null;bTilt.setAttribute('aria-pressed','false');bTilt.textContent='Tilt with my phone';still();return}
    var go=function(){addEventListener('deviceorientation',onOri);bTilt.setAttribute('aria-pressed','true');bTilt.textContent='Stop phone tilt'};
    var DOE=window.DeviceOrientationEvent;
    if(DOE&&typeof DOE.requestPermission==='function')DOE.requestPermission().then(function(s){if(s==='granted')go()}).catch(function(){});else go();
  };

  function roll(t){return amp*(.16*Math.sin(t*1.1)+.07*Math.sin(t*2.3+1)+.03*Math.sin(t*3.7+2))}
  function surfY(x,t){return amp*(9*Math.sin(x/88+t*1.3)+3.5*Math.sin(x/31-t*2))}
  function draw(t){
    amp+=(ampT-amp)*.05;
    tiltS+=((tilt||0)-tiltS)*(reduce?1:.06);
    var lean=tilt===null?0:tiltS;
    var th=lean+(reduce?.1:roll(t)*(tilt===null?1:.5));
    /* with control on, keep 25% of the hull roll: the simulated 75% reduction */
    var target=control?th*.25:th;
    pa+=(target-pa)*(reduce?1:.12);
    ctx.clearRect(0,0,W,H);
    var wide=W>960,wl=H*(wide?.77:.72),cx=W*(wide?.73:.5),hw=wide?Math.min(W*.13,210):Math.min(W*.26,150),hh=hw*.19,post=hw*.62,R=W*1.2;
    /* how level the panel is: 1 when flat, 0 at about 11 degrees */
    var lvl=1-Math.min(Math.abs(pa)/.2,1);

    /* sky: deep navy into a warm haze on the horizon */
    var sky=ctx.createLinearGradient(0,0,0,wl);
    sky.addColorStop(0,'#062540');sky.addColorStop(.7,'#154466');sky.addColorStop(1,'#216083');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    var haze=ctx.createRadialGradient(cx,wl,0,cx,wl,W*.5);
    haze.addColorStop(0,'rgba(240,163,21,.22)');haze.addColorStop(.45,'rgba(218,109,9,.06)');haze.addColorStop(1,'rgba(218,109,9,0)');
    ctx.fillStyle=haze;ctx.fillRect(0,0,W,H);

    /* the rest of the farm, far away: no controller, so these panels roll with the water */
    var n=wide?9:5;
    for(var q=0;q<n;q++){
      var fx=W*(q+.5)/n+(q%2?18:-14),fs=.1+.035*(q%3),fa=lean+(reduce?.12:roll(t*1.15+q*1.9)*1.25);
      ctx.save();ctx.translate(fx,wl-3+(reduce?0:Math.sin(t*1.7+q)*1.2));ctx.rotate(fa);ctx.globalAlpha=.5;
      ctx.fillStyle='#8FB3C6';ctx.fillRect(-hw*fs,-hh*fs,2*hw*fs,hh*fs*1.6);
      ctx.fillRect(-1,-post*fs-hh*fs,2,post*fs);ctx.fillStyle='#C9D9E3';ctx.fillRect(-hw*fs*1.15,-post*fs-hh*fs-3,2.3*hw*fs,3);
      ctx.restore();
    }

    /* the level line the controller works to */
    var py0=wl-hh*.4-post;
    ctx.setLineDash([3,7]);ctx.strokeStyle='rgba(240,163,21,.5)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(cx-hw*1.7,py0);ctx.lineTo(cx+hw*1.7,py0);ctx.stroke();ctx.setLineDash([]);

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

    /* the headline is part of the scene: line one rides the raft, line two follows the panel */
    if(h1&&!reduce){h1.style.transform='translateY('+(bob*.8).toFixed(2)+'px) rotate('+(th*.32).toFixed(4)+'rad)';h2.style.transform='rotate('+(pa*.32).toFixed(4)+'rad)'}
    var deg=function(r){var v=r/D;return(v>=0?'+':'')+v.toFixed(1)+'°'};
    rH.textContent=deg(th);rP.textContent=deg(pa);
  }
  function frame(ts){if(visible)draw(ts/1000);if(!reduce)requestAnimationFrame(frame)}
  /* with reduced motion the scene is drawn on demand, not animated */
  function still(){if(reduce)draw(0)}
  requestAnimationFrame(frame);
})();
