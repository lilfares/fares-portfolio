(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const labels = {
    en:{pending:'Pending',ready:'Ready',duplicate:'Duplicate',sent:'Previously sent',invalid:'Invalid',scan:'Checking',complete:'Complete: 3 ready / 3 skipped',initial:'Ready to check 6 sample contacts',pause:'Pause motion',play:'Play motion'},
    ar:{pending:'بانتظار الفحص',ready:'جاهز',duplicate:'مكرر',sent:'أُرسل سابقًا',invalid:'غير صالح',scan:'جارٍ فحص العنوان',complete:'اكتمل الفحص: 3 صالحة و3 مستبعدة',initial:'6 عناوين افتراضية جاهزة للفحص',pause:'إيقاف الحركة مؤقتًا',play:'استئناف الحركة'}
  };
  const input=[
    {email:'hr@northstar.example',company:'Northstar Demo'},
    {email:'jobs@cedar.example',company:'Cedar Demo'},
    {email:'HR@NORTHSTAR.EXAMPLE',company:'Northstar Demo'},
    {email:'careers@atlas.example',company:'Atlas Demo'},
    {email:'not-an-email',company:'Invalid example'},
    {email:'work@oasis.example',company:'Oasis Demo'}
  ], prior=new Set(['careers@atlas.example']);
  const flows=[
    {en:['Need','Code','App','Turn a business requirement into a usable application.','Explore the procurement project ↗'],ar:['متطلبات','برمجة','تطبيق','تحويل متطلبات الأعمال إلى تطبيقات عملية قابلة للاستخدام.','استعراض نظام المشتريات ↖'],href:'#procurement'},
    {en:['API','Data','Flow','Connect systems and avoid repetitive manual work.','Explore CareerPilot ↗'],ar:['تكامل','بيانات','أتمتة','ربط الأنظمة والبيانات لتقليل الإجراءات اليدوية المتكررة.','استعراض CareerPilot ↖'],href:'#careerpilot'},
    {en:['Research','Rules','Design','Translate user insights into clear requirements and solutions.','Explore Modkharat ↗'],ar:['بحث','متطلبات','تصميم','تحويل نتائج دراسة المستخدمين إلى متطلبات وحلول واضحة.','استعراض مدخرات ↖'],href:'#modkharat'}
  ];
  let lang='en',results=null,draftOpen=false,running=false,processed=0,animateIndex=-1,timer=null,runVersion=0,flowIndex=0,paused=reduce;
  const translatable=[...document.querySelectorAll('[data-ar]')].map(el=>({el,en:el.textContent,ar:el.dataset.ar}));
  const translatedAttrs=[...document.querySelectorAll('[data-ar-label],[data-ar-alt]')].flatMap(el=>
    [['aria-label','arLabel'],['alt','arAlt']].filter(([attr,key])=>el.dataset[key]!==undefined)
      .map(([attr,key])=>({el,attr,en:el.getAttribute(attr),ar:el.dataset[key]})));
  function normalize(s){return String(s).trim().toLowerCase()}
  function classify(){
    const seen=new Set();
    return input.map(record=>{
      const email=normalize(record.email);
      let status;
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))status='invalid';
      else if(seen.has(email))status='duplicate';
      else if(prior.has(email))status='sent';
      else status='ready';
      if(status!=='invalid')seen.add(email);
      return {...record,status};
    });
  }
  function render(){
    $('demo-rows').replaceChildren();
    const rows=results||input.map(row=>({...row,status:'pending'}));
    for(const [i,row] of rows.entries()){
      const wrapper=document.createElement('div');wrapper.className='demo-row'+(i===animateIndex?' classified':'')+(running&&i===processed?' scanning':'');
      const email=document.createElement('span');email.className='demo-email';email.textContent=row.email;
      const badge=document.createElement('span');badge.className='pill '+row.status;badge.textContent=labels[lang][row.status];
      wrapper.append(email,badge);$('demo-rows').append(wrapper);
    }
    const count=results?.filter(r=>r.status==='ready').length??0;
    const skipped=results?.filter(r=>r.status!=='ready'&&r.status!=='pending').length??0;
    $('demo-total').textContent=String(input.length);
    $('demo-ready').textContent=results?String(count):'—';
    $('demo-skipped').textContent=results?String(skipped):'—';
    $('scan-fill').style.width=(processed/input.length*100)+'%';
    $('demo-stage').textContent=running?labels[lang].scan+' '+Math.min(processed+1,input.length)+' / '+input.length:(results?labels[lang].complete:labels[lang].initial);
    $('run-demo').disabled=running;
    $('preview-draft').disabled=running||!results||count===0;
    document.querySelector('.demo').classList.toggle('processing',running);
    $('draft-area').hidden=!draftOpen;
    if(draftOpen){
      const first=results?.find(r=>r.status==='ready');
      const draft=$('sample-draft');
      draft.dir=lang==='ar'?'rtl':'ltr';
      if(first&&lang==='ar')draft.textContent='إلى: '+normalize(first.email)+'\nالموضوع: فرص العمل في تطبيقات الأعمال\n\nالسادة فريق '+first.company+'،\nأهتم بالفرص المتعلقة بتطوير تطبيقات الأعمال وتكامل الأنظمة، ولدي خبرة تطبيقية في مشاريع قواعد البيانات والواجهات البرمجية.\n\nهذه مسودة افتراضية للتوضيح فقط.';
      else if(first)draft.textContent='To: '+normalize(first.email)+'\nSubject: Business applications opportunities\n\nDear '+first.company+' team,\nI am interested in opportunities involving business applications and system integration. My experience with SQL and API-driven projects may be relevant to your team.\n\nThis is a fictional preview only.';
    }else $('sample-draft').textContent='';
  }
  function reset(){
    ++runVersion;clearTimeout(timer);running=false;results=null;processed=0;animateIndex=-1;draftOpen=false;render();
  }
  function runDemo(){
    if(running)return;
    const token=++runVersion;clearTimeout(timer);
    const final=classify();draftOpen=false;animateIndex=-1;
    if(reduce){results=final;processed=input.length;running=false;render();return}
    running=true;processed=0;results=input.map(r=>({...r,status:'pending'}));render();
    function step(){
      if(token!==runVersion)return;
      const i=processed;results[i]=final[i];processed++;animateIndex=i;
      if(processed>=input.length){running=false;render();return}
      render();timer=setTimeout(step,220);
    }
    timer=setTimeout(step,270);
  }
  const flowTabs=[...document.querySelectorAll('.flow-tab')],network=document.querySelector('.hero-network');
  function setFlow(index,animate=false){
    flowIndex=(index+flows.length)%flows.length;
    const f=flows[flowIndex],content=f[lang];
    ['flow-a','flow-b','flow-c','flow-note','flow-link'].forEach((id,i)=>$(id).textContent=content[i]);
    $('flow-link').setAttribute('href',f.href);
    flowTabs.forEach((tab,i)=>{tab.classList.toggle('active',i===flowIndex);tab.setAttribute('aria-pressed',String(i===flowIndex))});
    if(animate&&!reduce){network.classList.remove('changed');requestAnimationFrame(()=>requestAnimationFrame(()=>network.classList.add('changed')))}
  }
  function updatePause(){
    document.documentElement.classList.toggle('motion-paused',paused);
    $('motion-toggle').textContent=paused?labels[lang].play:labels[lang].pause;
    $('motion-toggle').setAttribute('aria-pressed',String(paused));
  }
  function language(next){
    lang=next==='ar'?'ar':'en';document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
    for(const t of translatable)t.el.textContent=t[lang];
    for(const t of translatedAttrs)t.el.setAttribute(t.attr,t[lang]);
    document.title=lang==='ar'?'فارس الشهري | الملف المهني':'Fares Al-Shehri — Portfolio';
    $('lang-en').setAttribute('aria-pressed',String(lang==='en'));$('lang-ar').setAttribute('aria-pressed',String(lang==='ar'));
    try{localStorage.setItem('fares-portfolio-lang',lang)}catch(_){}
    setFlow(flowIndex);updatePause();render();
  }
  $('lang-en').addEventListener('click',()=>language('en'));$('lang-ar').addEventListener('click',()=>language('ar'));
  $('run-demo').addEventListener('click',runDemo);$('reset-demo').addEventListener('click',reset);
  $('preview-draft').addEventListener('click',()=>{if(!running&&results?.some(r=>r.status==='ready')){draftOpen=!draftOpen;animateIndex=-1;render()}});
  // Choosing a workflow must not pause page motion; give the selected item a full cycle.
  let flowTimer=null;
  function scheduleFlow(){
    clearTimeout(flowTimer);
    if(paused)return;
    flowTimer=setTimeout(()=>{if(!document.hidden)setFlow(flowIndex+1,true);scheduleFlow()},4300);
  }
  flowTabs.forEach((tab,i)=>tab.addEventListener('click',()=>{setFlow(i,true);scheduleFlow()}));
  $('motion-toggle').addEventListener('click',()=>{paused=!paused;updatePause();scheduleFlow()});
  scheduleFlow();
  let saved='en';try{saved=localStorage.getItem('fares-portfolio-lang')||'en'}catch(_){}
  language(saved);$('year').textContent=String(new Date().getFullYear());

  // Accessible local project image gallery: anchors still work without JavaScript.
  const dialog=$('gallery-dialog'),images=[...document.querySelectorAll('a[href^="images/"]')].filter(a=>a.querySelector('img'));
  let galleryIndex=0,opener=null,touchX=0,touchY=0;
  function showImage(i){
    galleryIndex=(i+images.length)%images.length;
    const a=images[galleryIndex],picture=a.querySelector('img');
    const title=picture.alt||(lang==='ar'?'صورة المشروع':'Project image');
    $('gallery-title').textContent=title;
    $('gallery-image').setAttribute('src',a.getAttribute('href'));
    $('gallery-image').setAttribute('alt',title);
    $('gallery-original').setAttribute('href',a.getAttribute('href'));
    $('gallery-count').textContent=(galleryIndex+1)+' / '+images.length;
    $('gallery-image').classList.remove('gallery-slide');
    if(!reduce)requestAnimationFrame(()=>requestAnimationFrame(()=>$('gallery-image').classList.add('gallery-slide')));
  }
  if(typeof dialog.showModal==='function'){
    images.forEach((a,i)=>a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return;
      e.preventDefault();opener=a;showImage(i);dialog.showModal();$('gallery-close').focus();
    }));
    $('gallery-close').addEventListener('click',()=>dialog.close());
    $('gallery-prev').addEventListener('click',()=>showImage(galleryIndex-1));
    $('gallery-next').addEventListener('click',()=>showImage(galleryIndex+1));
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('close',()=>opener?.focus());
    dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();showImage(galleryIndex+(lang==='ar'?1:-1))}if(e.key==='ArrowRight'){e.preventDefault();showImage(galleryIndex+(lang==='ar'?-1:1))}});
    $('gallery-image').addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;touchY=e.changedTouches[0].clientY},{passive:true});
    $('gallery-image').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)showImage(galleryIndex+(dx<0?1:-1)*(lang==='ar'?-1:1))},{passive:true});
  }
  const nav=[...document.querySelectorAll('header nav a')],sections=nav.map(a=>document.querySelector(a.hash));
  function active(){
    let winner=null;
    for(let i=0;i<sections.length;i++)if(sections[i].getBoundingClientRect().top<160)winner=i;
    if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-12)winner=nav.length-1;
    nav.forEach((a,i)=>i===winner?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  const progress=document.querySelector('.reading-progress');
  function onScroll(){
    active();if(!progress)return;
    const max=document.documentElement.scrollHeight-window.innerHeight;
    const fraction=max>0?Math.max(0,Math.min(1,window.scrollY/max)):0;
    progress.style.transform='scaleX('+fraction+')';
  }
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();
  if(!reduce&&'IntersectionObserver' in window){
    const targets=[...document.querySelectorAll('.section-head,.project,.timeline article,.capabilities article,.contact')];
    const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('revealed');observer.unobserve(entry.target)}},{threshold:.06,rootMargin:'0px 0px 22px 0px'});
    for(const target of targets){target.classList.add('reveal');observer.observe(target)}
    for(const group of document.querySelectorAll('.timeline,.capabilities'))[...group.children].forEach((el,i)=>el.dataset.delay=String(Math.min(i,3)));
    document.documentElement.classList.add('motion-ready');
  }
})();
