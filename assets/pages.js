/* One small working part per page. Each one shows a kind of control work named on that page. */
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function press(b,on){b.setAttribute('aria-pressed',on)}
  function on(b){return b.getAttribute('aria-pressed')==='true'}

  /* projects: a greenhouse rung with an on-delay timer */
  var ld=document.getElementById('ladder');
  if(ld){
    var soil=document.getElementById('ldSoil'),lock=document.getElementById('ldLock'),ton=document.getElementById('ldTon'),pump=document.getElementById('ldPump'),note=document.getElementById('ldNote'),wait=0;
    var scan=function(){
      var a=on(soil),b=on(lock),run=a&&b;
      soil.classList.toggle('live',a);lock.classList.toggle('live',run);
      ton.classList.toggle('live',run);pump.classList.remove('live');clearTimeout(wait);
      note.textContent=!a?'Try it: press "Soil dry" and wait for the timer.':!b?'The interlock is open, so the pump stays off.':'The timer is running.';
      if(run)wait=setTimeout(function(){pump.classList.add('live');note.textContent='The pump is on. Open the interlock and it stops at once.'},3000);
    };
    [soil,lock].forEach(function(b){b.addEventListener('click',function(){press(b,!on(b));scan()})});
    scan();
  }

  /* experience: the timeline is a servo axis */
  var ax=document.getElementById('axis');
  if(ax){
    var st=[].slice.call(ax.querySelectorAll('button')),box=ax.querySelector('.stop');
    var go=function(i){
      var b=st[i];ax.style.setProperty('--at',i);st.forEach(function(x){press(x,x===b)});
      box.querySelector('b').textContent=b.dataset.t;box.querySelector('p').textContent=b.dataset.d;
      var a=box.querySelector('a');a.textContent=b.dataset.l;a.setAttribute('href',b.dataset.h);
    };
    st.forEach(function(b,i){b.addEventListener('click',function(){go(i)})});
    /* home the axis once, then move to the internship */
    if(!reduce){ax.style.setProperty('--at',0);setTimeout(function(){if(on(st[1]))ax.style.setProperty('--at',1)},700)}
  }

  /* volunteering: three stage lights on the headline */
  var show=document.getElementById('show');
  if(show){
    var bs=[].slice.call(show.querySelectorAll('.desk button')),bm=show.querySelectorAll('.beams i'),h=document.getElementById('lamp');
    var light=function(){var n=0;bs.forEach(function(b,i){var o=on(b);if(o)n++;bm[i].classList.toggle('off',!o)});h.style.opacity=.55+.15*n};
    bs.forEach(function(b){b.addEventListener('click',function(){press(b,!on(b));light()})});light();
  }
})();
