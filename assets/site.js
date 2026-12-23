/* Shared behaviour: reveal on scroll, count-up, clock, progress bar, active nav, email copy. */
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rv=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;e.target.classList.add('in');io.unobserve(e.target)})},{threshold:.12});
    rv.forEach(function(el){io.observe(el)});
    if(!reduce){
      var co=new IntersectionObserver(function(es){es.forEach(function(e){
        if(!e.isIntersecting)return;co.unobserve(e.target);
        var el=e.target,to=+el.dataset.count,t0=performance.now();
        (function step(t){var k=Math.min(1,(t-t0)/1100);el.textContent=Math.round(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)})(t0);
      })},{threshold:.6});
      document.querySelectorAll('[data-count]').forEach(function(el){el.textContent='0';co.observe(el)});
    }
    /* active section in the nav */
    var links=[].slice.call(document.querySelectorAll('.nav ul a[href^="#"]'));
    if(links.length){
      var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)links.forEach(function(a){a.setAttribute('aria-current',a.getAttribute('href')==='#'+e.target.id?'true':'false')})})},{rootMargin:'-45% 0px -50% 0px'});
      links.forEach(function(a){var s=document.querySelector(a.getAttribute('href'));if(s)so.observe(s)});
    }
    /* where you are on a long page */
    var toc=[].slice.call(document.querySelectorAll('.toc a'));
    if(toc.length){
      var to=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)toc.forEach(function(a){
        var on=a.getAttribute('href')==='#'+e.target.id;
        if(on){a.setAttribute('aria-current','location');var p=a.parentNode;p.scrollLeft=a.offsetLeft-(p.clientWidth-a.offsetWidth)/2}else a.removeAttribute('aria-current');
      })})},{rootMargin:'-35% 0px -60% 0px'});
      toc.forEach(function(a){to.observe(document.querySelector(a.getAttribute('href')))});
    }
  }else rv.forEach(function(el){el.classList.add('in')});

  var clk=document.getElementById('clk');
  if(clk){var tick=function(){clk.textContent=new Date().toTimeString().slice(0,8)};tick();setInterval(tick,1000)}

  var bar=document.getElementById('bar');
  if(bar){var prog=function(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;bar.style.transform='scaleX('+(m>0?h.scrollTop/m:0)+')'};addEventListener('scroll',prog,{passive:true});prog()}

  /* the address is put together here, so it is not plain text in the page */
  var cb=document.getElementById('copy'),addr=document.getElementById('addr');
  var mail=['ahmedalsharkawy26523','gmail.com'].join('@');
  if(addr)addr.textContent=mail;
  /* contact panel: the selector picks a ready message, and the button opens it in the visitor's mail app */
  var MSG={
    job:['Automation role','Hi Ahmed, we have an opening for an automation or control role and would like to talk to you.','Company:\nLocation:\nStart date:'],
    talk:['Interview invitation','Hi Ahmed, we would like to invite you to an interview.','Company and role:\nDate and time:\nOn-site or online:'],
    ask:['Question about your work','Hi Ahmed, I have a question about one of your projects.','Project:\nQuestion:']
  };
  var panel=document.getElementById('panel');
  function choose(k){
    var m=MSG[k];
    document.querySelectorAll('[data-mail]').forEach(function(a){a.href='mailto:'+mail+'?subject='+encodeURIComponent(m[0])+'&body='+encodeURIComponent((m[1]+'\n\n'+m[2]+'\n').replace(/\n/g,'\r\n'))});
    if(!panel)return;
    document.getElementById('mSub').textContent=m[0];document.getElementById('mTxt').textContent=m[1];
    panel.querySelectorAll('[data-k]').forEach(function(b,i){var on=b.dataset.k===k;b.setAttribute('aria-pressed',on);if(on)panel.querySelector('.pick').style.setProperty('--turn',i-1)});
  }
  choose('job');
  if(panel)panel.addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(b)choose(b.dataset.k)});
  if(cb){var cl=cb.querySelector('span');cb.addEventListener('click',function(){
    try{navigator.clipboard.writeText(mail).then(function(){cl.textContent='Copied'},function(){cl.textContent='Select the address below'})}catch(e){cl.textContent='Select the address below'}
  })}
})();
/* small-screen menu */
(function(){
  var b=document.querySelector('.menu'),h=document.querySelector('.nav');if(!b||!h)return;
  b.addEventListener('click',function(){var o=h.classList.toggle('open');b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu'});
  h.querySelectorAll('nav a').forEach(function(a){a.addEventListener('click',function(){h.classList.remove('open');b.setAttribute('aria-expanded','false');b.textContent='Menu'})});
})();
