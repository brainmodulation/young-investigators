/* Brain Modulation for Young Investigators: shared scoreboard client.
   Scores live in a Firebase Realtime Database at /scores/<name>/<slug> = timestamp.
   The database rules allow anyone to read, and allow a client only to create a
   leaf that does not exist yet, so points are earned once per explainer per name
   and cannot be edited or removed from a page. Points come from POINTS below. */
(function(){
  var DB='https://young-investigators-default-rtdb.firebaseio.com';
  var HOME='https://www.brainmodulationlab.org/young-investigators';
  var DEFAULT_POINTS=20;
  var POINTS={'buena-vista':30};
  var TITLES={
    'nuclear-power':'Nuclear Power and the Bomb',
    'sound-of-music':'The Sound of Music',
    'broadway':'How Broadway Got Its Castles',
    'investing':'How your $2,000 grows',
    'apple-chips':'Inside the Apple Chips',
    'iran':'Why is there a war with Iran?',
    'space-shuttle':'The space shuttle',
    'buena-vista':'Buena Vista Social Club',
    'concorde':'Concorde',
    'manners':'Why do we have manners?',
    'physics':'Why do physicists get to explain everything?'
  };
  var NAME_KEY='yi-player-name';

  function points(slug){return POINTS[slug]||DEFAULT_POINTS}
  function title(slug){return TITLES[slug]||slug}
  function cleanName(s){
    s=String(s||'').replace(/[.#$\[\]\/\x00-\x1f]/g,'').replace(/\s+/g,' ').trim();
    return s.slice(0,24);
  }
  function load(){
    return fetch(DB+'/scores.json',{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){return d||{}});
  }
  function totals(data){
    var rows=[];
    Object.keys(data||{}).forEach(function(name){
      var done=data[name]||{},slugs=Object.keys(done).filter(function(s){return typeof done[s]==='number'});
      var pts=0;slugs.forEach(function(s){pts+=points(s)});
      var last=0;slugs.forEach(function(s){if(done[s]>last)last=done[s]});
      rows.push({name:name,points:pts,count:slugs.length,slugs:slugs,last:last});
    });
    rows.sort(function(a,b){return b.points-a.points||a.last-b.last||a.name.localeCompare(b.name)});
    return rows;
  }
  function record(name,slug){
    name=cleanName(name);
    if(!name)return Promise.reject(new Error('Please enter a name.'));
    var leaf=DB+'/scores/'+encodeURIComponent(name)+'/'+encodeURIComponent(slug)+'.json';
    return fetch(leaf,{cache:'no-store'}).then(function(r){return r.json()}).then(function(existing){
      try{localStorage.setItem(NAME_KEY,name)}catch(e){}
      if(typeof existing==='number')return 'already';
      return fetch(leaf,{method:'PUT',body:String(Date.now())}).then(function(r){
        if(r.status===401)return 'already';
        if(!r.ok)throw new Error('The scoreboard did not answer (status '+r.status+').');
        return 'saved';
      });
    });
  }
  function subscribe(cb){
    var done=false;
    function poll(){load().then(cb).catch(function(){})}
    if(window.EventSource){
      try{
        var es=new EventSource(DB+'/scores.json');
        es.addEventListener('put',function(){poll()});
        es.addEventListener('patch',function(){poll()});
        es.onerror=function(){if(!done){done=true;es.close();setInterval(poll,20000)}};
        poll();
        return;
      }catch(e){}
    }
    poll();setInterval(poll,20000);
  }

  var cssDone=false;
  function css(){
    if(cssDone)return;cssDone=true;
    var st=document.createElement('style');
    st.textContent=
    '.yi-claim{margin-top:20px;padding:20px;border:2px solid var(--teal,#4f7a5a);border-radius:var(--radius-lg,16px);background:var(--surface-raised,var(--raised,#fff));color:var(--ink,#222);box-shadow:var(--shadow-card,0 1px 2px rgba(0,0,0,.08))}'+
    '.yi-claim h3{margin:0 0 6px;font-family:var(--font-display,var(--disp,inherit));font-size:20px;line-height:26px}'+
    '.yi-claim p{margin:0 0 12px;font-size:16px;line-height:24px}'+
    '.yi-claim-names{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px;padding:0;list-style:none}'+
    '.yi-claim-names label{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border:2px solid var(--line-strong,var(--strong,#888));border-radius:999px;cursor:pointer;font-weight:700;font-family:var(--font-display,var(--disp,inherit))}'+
    '.yi-claim-names label:has(input:checked){border-color:var(--spark,#c4613c);background:var(--spark-soft,rgba(196,97,60,.15))}'+
    '.yi-claim-names input{margin:0}'+
    '.yi-claim-new{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}'+
    '.yi-claim-new input[type=text]{font:inherit;font-size:17px;padding:10px 12px;border:2px solid var(--line-strong,var(--strong,#888));border-radius:var(--radius-md,10px);background:var(--surface,var(--bg,#fff));color:var(--ink,#222);min-width:200px}'+
    '.yi-claim-btn{font:inherit;font-family:var(--font-display,var(--disp,inherit));font-weight:700;font-size:17px;min-height:44px;padding:10px 22px;border-radius:var(--radius-md,10px);border:2px solid var(--spark,#c4613c);background:var(--spark,#c4613c);color:var(--on-spark,#fff);cursor:pointer}'+
    '.yi-claim-btn[disabled]{opacity:.6;cursor:default}'+
    '.yi-claim-status{font-weight:700}'+
    '.yi-claim a{color:var(--teal-text,var(--teal,#3a6245))}';
    document.head.appendChild(st);
  }

  /* Renders the "add to the scoreboard" card inside host after a perfect quiz. */
  function claim(slug,host){
    css();
    var pts=points(slug);
    var card=document.createElement('div');card.className='yi-claim';
    var h=document.createElement('h3');h.textContent='Add '+pts+' points to the scoreboard';card.appendChild(h);
    var p=document.createElement('p');p.textContent='Every answer right earns the points for this explainer once. Choose your name, or enter it if this is your first time.';card.appendChild(p);
    var names=document.createElement('ul');names.className='yi-claim-names';card.appendChild(names);
    var row=document.createElement('div');row.className='yi-claim-new';
    var inp=document.createElement('input');inp.type='text';inp.maxLength=24;inp.placeholder='New name';inp.setAttribute('aria-label','New name');
    var btn=document.createElement('button');btn.type='button';btn.className='yi-claim-btn';btn.textContent='Save my points';
    row.appendChild(inp);row.appendChild(btn);card.appendChild(row);
    var status=document.createElement('p');status.className='yi-claim-status';status.setAttribute('aria-live','polite');card.appendChild(status);
    host.appendChild(card);
    var remembered='';try{remembered=localStorage.getItem(NAME_KEY)||''}catch(e){}
    function chosen(){var r=names.querySelector('input:checked');return r?r.value:cleanName(inp.value)}
    inp.addEventListener('input',function(){names.querySelectorAll('input').forEach(function(r){r.checked=false})});
    names.addEventListener('change',function(){inp.value=''});
    load().then(function(data){
      var rows=totals(data);
      rows.forEach(function(r){
        var li=document.createElement('li'),lab=document.createElement('label'),rad=document.createElement('input');
        rad.type='radio';rad.name='yi-claim-name';rad.value=r.name;if(r.name===remembered)rad.checked=true;
        lab.appendChild(rad);lab.appendChild(document.createTextNode(r.name+' ('+r.points+')'));li.appendChild(lab);names.appendChild(li);
      });
      if(!rows.length)names.remove();
    }).catch(function(){names.remove()});
    btn.addEventListener('click',function(){
      var name=chosen();
      if(!name){status.textContent='Choose a name or type a new one.';return}
      btn.disabled=true;status.textContent='Saving…';
      record(name,slug).then(function(res){
        return load().then(function(data){
          var me=totals(data).filter(function(r){return r.name===name})[0];
          var total=me?me.points:pts;
          status.innerHTML='';
          var b=document.createElement('b');
          b.textContent=(res==='already'?name+' already has the points for this explainer. ':name+' now has '+total+' points. ');
          status.appendChild(b);
          var a=document.createElement('a');a.href=HOME;a.textContent='See the scoreboard';status.appendChild(a);
          inp.disabled=true;names.querySelectorAll('input').forEach(function(r){r.disabled=true});
        });
      }).catch(function(e){btn.disabled=false;status.textContent=e.message||'Something went wrong. Try again.'});
    });
    return card;
  }

  window.YIScore={DB:DB,HOME:HOME,points:points,title:title,titles:TITLES,cleanName:cleanName,load:load,totals:totals,record:record,subscribe:subscribe,claim:claim};
})();
