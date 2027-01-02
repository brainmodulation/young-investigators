/* Brain Modulation for Young Investigators: shared quiz.
   Repeat-until-all-right format with a sticky Score button. Every question is
   {q, o:[...], a:index, e:explanation}. When every answer is right the page calls
   YIScore.claim(slug, host) from scoreboard.js so the points can be added to the
   scoreboard. Usage: YIQuiz.mount(hostElement, questions, {slug:'manners'}). */
(function(){
  var cssDone=false;
  function css(){
    if(cssDone)return;cssDone=true;
    var st=document.createElement('style');
    st.textContent=
    '.yiq{display:flex;flex-direction:column;gap:24px}'+
    '.yiq-intro{margin:0 0 16px;font-size:17px;line-height:26px}'+
    '.yiq-card{background:var(--surface-raised,var(--raised,#fff));border:1px solid var(--line,#ddd);border-radius:var(--radius-lg,16px);box-shadow:var(--shadow-card,0 1px 2px rgba(0,0,0,.08));padding:24px;display:flex;flex-direction:column;gap:16px;color:var(--ink,#222);transition:border-color .2s}'+
    '.yiq-card.is-wrong{border:2px solid var(--danger,var(--bad,#b3412f));background:var(--danger-soft,rgba(179,65,47,.12))}'+
    '.yiq-card.is-unanswered{border:2px dashed var(--spark,#c4613c)}'+
    '.yiq-card.is-right{border-color:var(--teal,#4f7a5a)}'+
    '.yiq-label{font-family:var(--font-display,var(--disp,inherit));color:var(--ink-muted,var(--muted,#666));font-size:13px;line-height:16px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}'+
    '.yiq-q{font-family:var(--font-display,var(--disp,inherit));margin:0;font-size:19px;line-height:26px;font-weight:700}'+
    '.yiq-opts{display:flex;flex-direction:column;gap:12px;margin:0;padding:0;list-style:none}'+
    '.yiq-opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:inherit;font-size:17px;line-height:24px;padding:12px 16px;border-radius:var(--radius-md,10px);border:2px solid var(--line-strong,var(--strong,#888));background:var(--surface-raised,var(--raised,#fff));color:var(--ink,#222);cursor:pointer}'+
    '.yiq-opt:hover{background:var(--surface-sunken,var(--sunken,#f0f0f0))}'+
    '.yiq-opt:focus-visible{outline:none;box-shadow:0 0 0 2px var(--surface,#fff),0 0 0 5px var(--focus-ring,var(--teal,#4f7a5a))}'+
    '.yiq-key{font-family:var(--font-display,var(--disp,inherit));flex:none;width:28px;height:28px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;background:var(--surface-sunken,var(--sunken,#eee));color:var(--ink,#222)}'+
    '.yiq-opt.is-selected{border-color:var(--spark,#c4613c);background:var(--spark-soft,rgba(196,97,60,.15))}'+
    '.yiq-opt.is-selected .yiq-key{background:var(--spark,#c4613c);color:var(--on-spark,#fff)}'+
    '.yiq-opt.is-correct{border-color:var(--teal,#4f7a5a);background:var(--teal-soft,rgba(79,122,90,.15))}'+
    '.yiq-opt.is-correct .yiq-key{background:var(--teal,#4f7a5a);color:var(--on-teal,#fff)}'+
    '.yiq-opt[disabled]{cursor:default}'+
    '.yiq-verdict{margin:0;font-weight:800;min-height:1em}'+
    '.yiq-verdict.is-correct{color:var(--teal-text,var(--teal,#3a6245))}'+
    '.yiq-verdict.is-wrong{color:var(--danger-text,var(--danger,var(--bad,#9c2f21)))}'+
    '.yiq-explain{margin:0;color:var(--ink,#222);font-size:16px;line-height:24px}'+
    '.yiq-bar{position:sticky;bottom:12px;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:24px;padding:12px 16px;background:var(--surface-raised,var(--raised,#fff));border:1px solid var(--line-strong,var(--strong,#888));border-radius:var(--radius-lg,16px);box-shadow:var(--shadow-card,0 2px 8px rgba(0,0,0,.15))}'+
    '.yiq-count{font-family:var(--font-display,var(--disp,inherit));font-weight:700;color:var(--ink-muted,var(--muted,#666))}'+
    '.yiq-btn{font:inherit;font-family:var(--font-display,var(--disp,inherit));display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:16px 32px;border-radius:var(--radius-md,10px);border:2px solid var(--spark,#c4613c);background:var(--spark,#c4613c);color:var(--on-spark,#fff);font-size:19px;line-height:20px;font-weight:700;cursor:pointer}'+
    '.yiq-btn:hover{filter:brightness(1.06)}.yiq-btn[disabled]{opacity:.6;cursor:default;filter:none}'+
    '.yiq-msg{margin-top:16px;font-size:17px;line-height:26px}.yiq-msg b{font-weight:900}';
    document.head.appendChild(st);
  }
  var WORDS={20:'Twenty',30:'Thirty'};
  function mount(host,Q,opts){
    opts=opts||{};css();
    var picks=new Array(Q.length).fill(-1),locked=new Array(Q.length).fill(false),attempts=0,cards=[];
    host.innerHTML='';
    var intro=document.createElement('p');intro.className='yiq-intro';
    intro.innerHTML=(WORDS[Q.length]||Q.length)+' questions, in the order of the page. Answer all of them, then press <b>Score</b>. Questions you got wrong are marked so you can change them and score again, until every answer is right.';
    host.appendChild(intro);
    var list=document.createElement('div');list.className='yiq';host.appendChild(list);
    var count,msg;
    function updateCount(){var n=picks.filter(function(p){return p>=0}).length;count.textContent=n+' of '+Q.length+' answered'}
    Q.forEach(function(q,qi){
      var d=document.createElement('div');d.className='yiq-card';d.id='yiq-'+(qi+1);
      var lab=document.createElement('div');lab.className='yiq-label';lab.textContent='Question '+(qi+1)+' of '+Q.length;d.appendChild(lab);
      var h=document.createElement('p');h.className='yiq-q';h.textContent=q.q;d.appendChild(h);
      var ul=document.createElement('ul');ul.className='yiq-opts';
      var v=document.createElement('p');v.className='yiq-verdict';
      q.o.forEach(function(o,oi){
        var li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='yiq-opt';b.setAttribute('aria-pressed','false');
        var k=document.createElement('span');k.className='yiq-key';k.textContent='ABCD'[oi];var t=document.createElement('span');t.textContent=o;b.appendChild(k);b.appendChild(t);
        b.addEventListener('click',function(){if(locked[qi])return;picks[qi]=oi;ul.querySelectorAll('.yiq-opt').forEach(function(x){x.classList.remove('is-selected');x.setAttribute('aria-pressed','false')});b.classList.add('is-selected');b.setAttribute('aria-pressed','true');d.classList.remove('is-wrong','is-unanswered');v.textContent='';v.className='yiq-verdict';updateCount()});
        li.appendChild(b);ul.appendChild(li);
      });
      d.appendChild(ul);d.appendChild(v);
      var ex=document.createElement('p');ex.className='yiq-explain';ex.hidden=true;ex.textContent=q.e;d.appendChild(ex);
      cards.push({el:d,verdict:v,explain:ex,options:ul});list.appendChild(d);
    });
    var bar=document.createElement('div');bar.className='yiq-bar';
    count=document.createElement('span');count.className='yiq-count';
    var btn=document.createElement('button');btn.type='button';btn.className='yiq-btn';btn.textContent='Score';
    msg=document.createElement('div');msg.className='yiq-msg';msg.setAttribute('aria-live','polite');
    bar.appendChild(count);bar.appendChild(btn);host.appendChild(bar);host.appendChild(msg);
    updateCount();
    btn.addEventListener('click',function(){
      var blank=[];picks.forEach(function(p,i){if(p<0)blank.push(i)});
      if(blank.length){blank.forEach(function(i){cards[i].el.classList.add('is-unanswered');cards[i].verdict.textContent='Not answered yet';cards[i].verdict.className='yiq-verdict is-wrong'});msg.textContent=(blank.length===1?'One question is':blank.length+' questions are')+' still unanswered. Answer every question, then press Score.';cards[blank[0]].el.scrollIntoView({behavior:'smooth',block:'center'});return}
      attempts++;var right=0,firstWrong=-1;
      Q.forEach(function(q,i){var c=cards[i],ok=picks[i]===q.a;
        if(ok){right++;locked[i]=true;c.el.classList.remove('is-wrong');c.el.classList.add('is-right');c.verdict.textContent='Correct';c.verdict.className='yiq-verdict is-correct';c.options.querySelectorAll('.yiq-opt').forEach(function(x){x.disabled=true;if(x.classList.contains('is-selected')){x.classList.remove('is-selected');x.classList.add('is-correct')}})}
        else{c.el.classList.add('is-wrong');c.verdict.textContent='Not right yet. Choose another answer.';c.verdict.className='yiq-verdict is-wrong';if(firstWrong<0)firstWrong=i}});
      if(right===Q.length){
        msg.innerHTML='<p><b>'+Q.length+' out of '+Q.length+'.</b> Every answer is right'+(attempts===1?' on the first try.':' after '+attempts+' rounds.')+' The explanations are now open under each question.</p>';
        cards.forEach(function(c){c.explain.hidden=false});btn.disabled=true;
        if(opts.slug&&window.YIScore)window.YIScore.claim(opts.slug,msg);
      } else {
        msg.innerHTML='<b>'+right+' out of '+Q.length+'</b> on round '+attempts+'. '+(Q.length-right)+(Q.length-right===1?' question is':' questions are')+' marked in red. Change those answers and press Score again.';
        cards[firstWrong].el.scrollIntoView({behavior:'smooth',block:'center'});
      }
    });
  }
  window.YIQuiz={mount:mount};
})();
