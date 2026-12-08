import {topics, collections, selectionCriteria} from './explore-data.js';

export function setupExplore(root, escape, notify, github) {
  const periods={today:'今天',week:'本周',month:'本月'};
  const headings={releases:'最新发布',topics:'专题',collections:'精选集'};
  const date=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'});
  const load=key=>{try{return JSON.parse(localStorage.getItem(key)||'[]');}catch{return [];}};
  let favorites=load('atlas-saved-collections');
  let custom=load('atlas-custom-collections');
  if(!Array.isArray(favorites))favorites=[];
  if(!Array.isArray(custom))custom=[];
  let current;
  let request;
  const releaseDescriptions=new Map();
  function loadReleaseDescriptions(output, signal) {
    const queue=[];
    let loading=false;
    let limited=false;
    async function loadVisible() {
      if(loading)return;
      loading=true;
      while(queue.length&&!signal.aborted) {
        const element=queue.shift();
        const repo=element.dataset.releaseRepo;
        const key=repo.toLowerCase();
        if(!releaseDescriptions.has(key)&&!limited) {
          try {
            const data=await github('/repos/'+repo,{signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])});
            releaseDescriptions.set(key,data.description?.trim()||'');
            if(releaseDescriptions.size>300)releaseDescriptions.delete(releaseDescriptions.keys().next().value);
          } catch(error) {
            limited=[401,403,429].includes(error.status);
          }
        }
        if(signal.aborted)break;
        const description=releaseDescriptions.get(key);
        element.textContent=description??(limited?'简介暂不可用（GitHub 请求受限）':'简介暂不可用');
        if(description==='')element.textContent='仓库暂无简介';
      }
      loading=false;
    }
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) {
        if(!entry.isIntersecting)continue;
        observer.unobserve(entry.target);
        queue.push(entry.target);
      }
      void loadVisible();
    });
    output.querySelectorAll('[data-release-repo]').forEach(element=>observer.observe(element));
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  }
  let revision=0;
  let updates={};
  let updateRequest;
  async function readUpdates() {
    if(updateRequest)return updateRequest;
    updateRequest=fetch('/api/explore-updates',{signal:AbortSignal.timeout(5000)})
      .then(async response=>{
        if(!response.ok)return;
        updates=await response.json();
        const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
        for(const section of ['topics','collections']) {
          const badge=document.querySelector('[data-update-badge="'+section+'"]');
          badge.hidden=updates.date!==today||!(section==='collections'?updates.featured:Object.values(updates.topics||{}).flat().some(item=>item.added===today));
        }
      }).catch(()=>{}).finally(()=>{updateRequest=undefined;});
    return updateRequest;
  }
  function updatedItems(items, section) {
    return items.map(item=>{
      const extras=updates[section]?.[item.id]||[];
      if(!extras.length)return item;
      return section==='topics'
        ?{...item,groups:[['每日发现',extras],...item.groups]}
        :{...item,items:[...extras,...item.items]};
    });
  }
  const validRepo=name=>/^[a-z0-9-]{1,39}\/[\w.-]{1,100}$/i.test(name)&&!name.split('/').some(part=>part==='.'||part==='..');
  const repoLink=(name,section,slug)=>'#'+section+'/'+slug+'/repo/'+escape(name);
  function save(key,value) {
    try {localStorage.setItem(key,JSON.stringify(value));return true;}
    catch {notify('浏览器无法保存，请检查存储设置。');return false;}
  }
  function repos(items,section,slug) {
    return '<ul class="explore-repos">'+items.filter(item=>validRepo(item.name)).map(item=>
      '<li><div><a class="explore-repo-name" href="'+repoLink(item.name,section,slug)+'">'+escape(item.name)+'</a>'+
      (item.added?'<span class="explore-added">新增于 '+escape(item.added)+'</span>':'')+
      (item.note?'<p><strong>入选理由</strong> '+escape(item.note)+'</p>':'')+
      '<a class="explore-source" href="https://github.com/'+escape(item.name)+'#readme" target="_blank" rel="noopener noreferrer">GitHub README ↗</a></div>'+
      '<button class="btn" data-compare="'+escape(item.name)+'">加入对比</button></li>'
    ).join('')+'</ul>';
  }
  function selection(item) {
    return '<aside class="tool-panel explore-selection"><h2>入选标准</h2><p>'+escape(selectionCriteria[item.id])+'</p></aside>';
  }
  function directory(items,section) {
    return '<div class="explore-grid">'+items.map(item=>
      '<a class="tool-panel explore-card" href="#'+section+'/'+escape(item.id)+'"'+(item.accent?' style="--topic-hue:'+Number(item.accent)+'"':'')+'><h2>'+escape(item.title)+'</h2><p>'+escape(item.description||'')+'</p><span>'+ (item.groups?item.groups.reduce((total,[,group])=>total+group.length,0):item.items.length)+' 个项目 →</span></a>'
    ).join('')+'</div>';
  }
  async function releases(period, refresh=false) {
    request?.abort();
    const controller=new AbortController();
    request=controller;
    const output=root.querySelector('.explore-body');
    output.innerHTML='<div class="tool-panel discovery-loading"><p role="status">正在读取发布记录…</p><div class="discovery-skeleton" aria-hidden="true"><i></i><i></i><i></i></div></div>';
    try {
      const response=await fetch('/api/releases?period='+period,{signal:controller.signal,...(refresh?{cache:'reload'}:{})});
      if(!response.ok)throw new Error('发布动态暂时无法读取，请稍后重试。');
      const data=await response.json();
      if(controller.signal.aborted)return;
      output.innerHTML='<p class="tool-muted">北京时间 · GH Archive 公开发布记录 · 最多 100 条 · 查询于 '+escape(date.format(new Date(data.generated_at)))+'。归档同步可能有延迟。</p>'+
        (data.items.length?'<ul class="release-list">'+data.items.map(item=>{
          const version=escape(item.tag);
          const published=new Date(item.published_at);
          return '<li class="tool-panel"><div><h2><a href="'+repoLink(item.repo,'releases',period)+'">'+escape(item.repo)+'</a></h2>'+
            '<p>'+escape(item.name||item.tag)+'</p>'+
            (validRepo(item.repo)?'<p class="release-description" data-release-repo="'+escape(item.repo)+'">正在读取项目简介…</p>':'')+
            '<time datetime="'+escape(item.published_at)+'">'+escape(date.format(published))+'</time></div>'+
            '<a class="btn" href="https://github.com/'+escape(item.repo)+'/releases/tag/'+escape(encodeURIComponent(item.tag))+'" target="_blank" rel="noopener noreferrer">'+version+' ↗</a></li>';
        }).join('')+'</ul>':'<p class="tool-panel" role="status">当前时段的归档暂无发布记录，可切换时间范围。</p>');
      loadReleaseDescriptions(output,controller.signal);
    } catch {
      if(!controller.signal.aborted)output.innerHTML='<p class="tool-status" role="status">发布动态暂时无法读取。</p><button class="btn" data-release-retry>重试</button>';
    }
  }
  async function open(section, slug) {
    const id=++revision;
    request?.abort();
    current={section,slug};
    root.hidden=false;
    if(section!=='releases') {
      root.innerHTML='<p class="tool-status" role="status">正在读取专题与精选集…</p>';
      await readUpdates();
      if(id!==revision)return;
    }
    const selectedDate=/^\d{4}-\d{2}-\d{2}$/.test(slug||'')?slug:'';
    const topicList=updatedItems(topics,'topics');
    const collectionList=updatedItems(collections,'collections');
    const list=section==='topics'?topicList:[...collectionList,...custom];
    const item=list.find(entry=>entry.id===slug);
    const isRelease=section==='releases';
    const period=Object.hasOwn(periods,slug)?slug:'month';
    const title=isRelease?headings[section]:item?.title||headings[section];
    const description=item?.description||(section==='topics'?'按实际场景整理项目，每个专题涵盖一组相关任务。':section==='collections'?'按用途挑选的人工编选清单，点进去可查看每个项目的推荐理由。':'');
    root.innerHTML='<div class="tool-heading hero tool-banner"><img class="hero-art" src="/images/hero-secondary.jpg" alt="">' +
      '<div class="hero-copy">'+(item&&!isRelease?'<a class="explore-back" href="#'+section+'">← 返回'+headings[section]+'</a>':'')+
      '<h1 tabindex="-1">'+escape(title)+'</h1>'+(description?'<p>'+escape(description)+'</p>':'')+'</div></div><div class="explore-body"></div>';
    root.querySelector('h1').focus({preventScroll:true});
    const output=root.querySelector('.explore-body');
    if(isRelease) {
      output.insertAdjacentHTML('beforebegin','<nav class="tool-chips explore-periods" aria-label="发布时段">'+Object.entries(periods).map(([key,label])=>
        '<a class="btn" href="#releases/'+key+'" '+(period===key?'aria-current="page"':'')+'>'+label+'</a>').join('')+'<button class="btn" data-release-retry aria-label="刷新发布动态" title="刷新发布动态">↻</button></nav>');
      void releases(period);
    } else if(selectedDate||!item) {
      const dates=[...new Set([...(updates.dates||[]),...(selectedDate?[selectedDate]:[])])];
      output.insertAdjacentHTML('beforebegin','<label class="explore-date-filter">发布日期 <select class="field" data-explore-date><option value="">全部日期</option>'+
        dates.map(day=>'<option value="'+escape(day)+'" '+(day===selectedDate?'selected':'')+'>'+escape(day)+'</option>').join('')+'</select></label>');
      if(selectedDate) {
        output.innerHTML='<p role="status">正在读取当日记录…</p>';
        try {
          const response=await fetch('/api/explore-updates?date='+encodeURIComponent(selectedDate),{signal:AbortSignal.timeout(5000)});
          const snapshot=response.ok?await response.json():null;
          if(id!==revision)return;
          if(!snapshot) {
            output.textContent=response.status===404?'这一天暂无发布记录。':'读取失败，请稍后重试。';
            return;
          }
          const catalog=section==='topics'?topics:collections;
          const groups=catalog.map(entry=>{
            const additions=(snapshot[section]?.[entry.id]||[]).filter(repo=>repo.added===selectedDate);
            const featured=section==='collections'&&entry.id===snapshot.featured;
            if(!featured&&!additions.length)return '';
            return '<section class="tool-panel explore-group"><h2><a href="#'+section+'/'+entry.id+'">'+escape(entry.title)+'</a></h2>'+
              (featured?'<p class="tool-muted">当日推荐精选集</p>':'')+
              (additions.length?repos(additions,section,entry.id):'')+'</section>';
          }).join('');
          output.innerHTML=groups||'<p role="status">这一天暂无新增项目。</p>';
        } catch {
          if(id===revision)output.textContent='读取失败，请稍后重试。';
        }
        return;
      }
    }
    if(isRelease)return;
    if(section==='topics') {
      output.innerHTML=item?selection(item)+'<div class="explore-task-grid">'+item.groups.map(([label,projects])=>'<section class="tool-panel explore-group"><h2>'+escape(label)+'</h2>'+repos(projects,section,item.id)+'</section>').join('')+'</div>':directory(topicList,section);
    } else if(item) {
      output.innerHTML='<div class="tool-chips">'+(item.id.startsWith('local-')?'<button class="btn" data-explore-delete>删除精选集</button>':'<button class="btn" data-explore-save aria-pressed="'+favorites.includes(item.id)+'">'+(favorites.includes(item.id)?'取消收藏':'收藏精选集')+'</button><button class="btn" data-explore-share>复制分享链接</button>')+
        '<button class="btn" data-explore-export>导出 Markdown</button></div>'+
        (selectionCriteria[item.id]?selection(item):'')+'<section class="tool-panel">'+repos(item.items,section,item.id)+'</section>';
    } else {
      const personal=[...collectionList.filter(entry=>favorites.includes(entry.id)),...custom];
      output.innerHTML=directory(collectionList,section)+'<section class="explore-group"><h2>我的精选集</h2>'+
        '<p class="tool-muted">收藏和自建清单保存在当前浏览器。</p>'+directory(personal,section)+
        '<details><summary>创建精选集</summary><form class="explore-form"><label>名称<input class="field" name="title" required maxlength="60"></label>'+
        '<label>简介<input class="field" name="description" maxlength="180"></label>'+
        '<label>项目（每行一个 owner/repo，可用 | 添加推荐理由）<textarea class="field" name="repos" required maxlength="4000" rows="4"></textarea></label>'+
        '<button class="primary">创建</button></form></details></section>';
    }
  }
  root.addEventListener('change',event=>{
    if(!current||!event.target.matches('[data-explore-date]'))return;
    const day=event.target.value;
    location.hash=current.section+(day?'/'+day:'');
  });
  root.addEventListener('click',async event=>{
    if(!current)return;
    if(event.target.closest('[data-release-retry]'))void releases(Object.hasOwn(periods,current.slug)?current.slug:'month',true);
    if(event.target.closest('[data-explore-delete]')) {
      const next=custom.filter(item=>item.id!==current.slug);
      if(save('atlas-custom-collections',next)) {custom=next;location.hash='collections';}
    }
    if(event.target.closest('[data-explore-export]')) {
      const item=[...updatedItems(collections,'collections'),...custom].find(entry=>entry.id===current.slug);
      if(item) {
        const text='# '+item.title+'\n\n'+item.description+'\n\n'+item.items.map(repo=>'- ['+repo.name+'](https://github.com/'+repo.name+') — '+repo.note).join('\n');
        const url=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));
        const link=document.createElement('a');
        link.href=url;link.download='RepoAtlas-collection.md';link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }
    }
    const saveButton=event.target.closest('[data-explore-save]');
    if(saveButton) {
      const id=current.slug;
      const saved=favorites.includes(id);
      const next=saved?favorites.filter(value=>value!==id):[...favorites,id];
      if(!save('atlas-saved-collections',next))return;
      favorites=next;
      saveButton.textContent=saved?'收藏精选集':'取消收藏';
      saveButton.setAttribute('aria-pressed',String(!saved));
    }
    if(event.target.closest('[data-explore-share]')) {
      try {await navigator.clipboard.writeText(location.href);notify('已复制分享链接');}
      catch {notify('无法自动复制，请复制地址栏中的链接。');}
    }
  });
  root.addEventListener('submit',event=>{
    if(!event.target.matches('.explore-form'))return;
    event.preventDefault();
    const data=new FormData(event.target);
    const title=data.get('title').trim();
    const items=data.get('repos').split(/\r?\n/).filter(line=>line.trim()).map(line=>{
      const [name,...note]=line.split('|');
      return {name:name.trim(),note:note.join('|').trim()};
    });
    if(!title||!items.length||items.length>30||items.some(item=>!validRepo(item.name))) {
      notify('请填写名称和 1–30 个有效的 owner/repo，每行一个。');
      return;
    }
    const id='local-'+crypto.randomUUID();
    const unique=[...new Map(items.map(item=>[item.name.toLowerCase(),item])).values()];
    const next=[...custom,{id,title,description:data.get('description').trim(),items:unique}];
    if(!save('atlas-custom-collections',next))return;
    custom=next;
    location.hash='collections/'+id;
  });
  async function banner(element) {
    await readUpdates();
    const featured=collections.find(item=>item.id===updates.featured);
    const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    const added=Object.values(updates.topics||{}).flat().filter(item=>item.added===updates.date).length;
    element.innerHTML=featured?'<strong>'+(updates.date===today?'今日更新':'最近更新')+' · '+escape(updates.date)+'</strong><p><a href="#topics">专题新增 '+added+' 条项目推荐 →</a> · <a href="#collections/'+escape(featured.id)+'">推荐精选集 · '+escape(featured.title)+' →</a></p>':'';
  }
  return {open,banner,close(){revision++;request?.abort();root.hidden=true;current=undefined;}};
}
