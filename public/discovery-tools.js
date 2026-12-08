import { interests, aliasesFor } from './interests.js';
import { icon } from './art.js';

const examples = [
  ['家庭相册','找一个能在 NAS 上用 Docker 部署、支持中文的家庭相册'],
  ['离线笔记','找一个支持离线使用、能导出 Markdown 的笔记工具'],
  ['团队看板','找一个可以自托管的任务看板，支持标签和附件']
];

const useCases = [
  ['相册','photo-management',['photo gallery','photo library','photo manager']],
  ['笔记','note-taking',['notes','note taking']],
  ['网盘','file-sharing',['cloud storage','file sharing']],
  ['追剧','media-server',['media server','media library']],
  ['持续集成','continuous-integration',['CI/CD']],
  ['任务看板','kanban',['kanban','task board']],
  ['个人记账','personal-finance',['记账','预算管理','personal finance','expense tracker','budgeting']],
  ['密码管理','password-manager',['密码库','password manager','password vault']],
  ['书签管理','bookmark-manager',['收藏网页','bookmark manager','bookmarking']],
  ['文档管理','document-management',['管理文档','文件归档','document management','paperless']],
  ['博客','blog',['搭建博客','blog engine','static site generator']]
];

const requirements = [
  ['Docker 部署',/docker|容器|compose/i,/\bdocker(?: compose)?\b|容器/i],
  ['NAS 部署',/\bnas\b|群晖|威联通/i,/\bNAS\b|Synology|QNAP|群晖|威联通/i],
  ['中文界面',/中文|简体|chinese|zh-cn/i,/简体中文|chinese|zh[-_]cn|中文/i],
  ['自托管',/自托管|私有部署|self.hosted/i,/self[- ]host(?:ed|ing)?|自托管|私有部署/i],
  ['离线使用',/离线|offline/i,/offline|离线/i],
  ['Markdown',/markdown/i,/\bmarkdown\b|\.md\b/i],
  ['附件',/附件|attachments?/i,/attachments?|附件/i],
  ['标签',/标签|\btags?\b/i,/\btags?\b|标签/i],
  ['数据导入',/导入|import/i,/\bimport(?:ing|ed|er|s)?\b|导入/i],
  ['数据导出',/导出|export/i,/\bexport(?:ing|ed|er|s)?\b|导出/i]
];

const migrationChecks = [
  ['导出与备份',[/\bexport(?:ing|s|ed)?\b|\bbackup\b|导出|备份/i]],
  ['导入与恢复',[/\bimport(?:ing|ed|er|s)?\b|\brestore\b|导入|恢复/i]],
  ['格式与接口',[/markdown|\bCSV\b|\bJSON\b|WebDAV|\bAPI\b|数据格式/i]],
  ['部署环境',[/docker|installation|deployment|kubernetes|部署/i]]
];

function literal(value) {
  const escaped=value.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
  return new RegExp(/^[a-z\d]/i.test(value)?'\\b'+escaped+'\\b':escaped,'i');
}

function identifyUses(text) {
  const catalog=[...useCases,...interests.map(([label,topic])=>[label,topic,aliasesFor(label)])];
  return catalog.filter(([label,topic,aliases])=>[label,topic,...aliases].some(term=>literal(term).test(text)));
}

function parseNeeds(text) {
  const uses=identifyUses(text);
  const checks=[];
  for(const clause of text.split(/[，。！？；、,;!?\n]+|并且|以及/).map(value=>value.trim()).filter(Boolean)) {
    const matched=uses.filter(([label,topic,aliases])=>[label,topic,...aliases].some(term=>literal(term).test(clause)));
    const known=requirements.filter(([,read])=>read.test(clause));
    const use=matched[0];
    if(use)checks.push([use[0],[use[0],use[1],...use[2]].map(literal)]);
    for(const [label,,evidence] of known)checks.push([label,[evidence]]);
    // Keep every original clause available for manual review if it adds conditions.
    if((!use&&!known.length)||/不支持|不要|必须|免费|无广告|开源|隐私|\d|至少|无须|仅|不用/.test(clause)) {
      checks.push([clause,[]]);
    }
  }
  const infrastructure=new Set(['docker','nas','synology','self-hosted','deployment','kubernetes','linux','windows','android','ios']);
  const topics=uses.filter(([,topic])=>!infrastructure.has(topic));
  const prioritized=topics.length?topics:uses;
  const queries=[...new Set(prioritized.map(([,topic])=>'topic:'+topic))].slice(0,2);
  if(queries.length===1) {
    const alias=prioritized[0][2].find(term=>/^[a-z]+[ -][a-z]+/i.test(term)&&term!==prioritized[0][1]);
    if(alias)queries.push('"'+alias.replaceAll('-',' ')+'" in:name,description,readme');
  }
  const meaningful=text.replace(/找一个|帮我找|我想找|开源|支持|可以|能够|项目|工具/g,' ').trim();
  if(queries.length<2)queries.push(meaningful.replace(/[:"/]/g,' ').split(/[，。！？；、,;!?\n]/)[0].trim());
  return {checks:[...new Map(checks).entries()],queries:queries.filter(Boolean)};
}

function discoveryPlan(text) {
  const {checks}=parseNeeds(text);
  const constraints=new Set(['docker','nas','self-hosted','deployment','kubernetes','linux','windows','android','ios','markdown','containers']);
  const uses=identifyUses(text);
  const primary=uses.find(([,topic])=>!constraints.has(topic))||uses[0];
  const queries=[];
  if(primary) {
    const [,topic,aliases]=primary;
    const phrases=[...new Set([topic,...aliases].filter(term=>/^[a-z\d][a-z\d -]+$/i.test(term)).map(term=>term.replaceAll('-',' ')))];
    queries.push('topic:'+topic);
    queries.push(...phrases.slice(0,3).map(phrase=>'"'+phrase+'" in:name,description,readme'));
  } else {
    const keywords=text.replace(/帮我找|我想找|想找|找一个|有没有|一个|开源|项目|工具|软件/g,' ').replace(/[:"/]/g,' ');
    queries.push(...keywords.split(/[,，、。;；\n]|并且|以及/).map(term=>term.trim()).filter(Boolean).slice(0,4));
  }
  const purposePatterns=primary?[primary[0],primary[1],...primary[2]].flatMap(term=>[literal(term),literal(term.replaceAll('-',' '))]):[];
  return {checks,queries,purposePatterns,purpose:primary?.[0]};
}

export function setupDiscoveryTools({root, github, addPair, escape, status, detailLink, repositoryName}) {
  let revision=0;
  let lastNeed='';
  const cache=new Map();
  const controls=()=>root.querySelector('.tool-controls');
  const body=()=>root.querySelector('.tool-body');
  const validName=name=>typeof name==='string'&&repositoryName.test(name)&&name.split('/').every(part=>part!=='.'&&part!=='..');
  const external=(name,path,label)=>'<a href="https://github.com/'+escape(name+path)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+' ↗</a>';

  async function cached(key, read) {
    if(cache.has(key))return cache.get(key);
    const task=read();
    cache.set(key,task);
    if(cache.size>120)cache.delete(cache.keys().next().value);
    try {return await task;}
    catch(error) {
      if(cache.get(key)===task)cache.delete(key);
      throw error;
    }
  }

  async function readEvidence(repo) {
    const name=repo.full_name;
    const base='/repos/'+name;
    const results=await Promise.allSettled([
      cached(base+'/readme',()=>github(base+'/readme',{accept:'application/vnd.github.raw+json',asText:true})),
      cached(base+'/releases/latest',()=>github(base+'/releases/latest'))
    ]);
    const [readme,release]=results;
    return {
      sources:[
        {label:'仓库简介',path:'',text:repo.description},
        {label:'README',path:'#readme',text:readme.value},
        {label:'最新发布说明',path:'/releases/latest',text:release.value?.body}
      ],
      unavailable:results.some(result=>result.status==='rejected'&&result.reason.status!==404)
    };
  }

  function findEvidence(data, patterns) {
    for(const source of data.sources) {
      if(typeof source.text!=='string')continue;
      const lines=source.text.slice(0,150000).split(/\r?\n/);
      for(const line of lines) {
        if(/^\s*(?:<!--|!\[|\[!\[)/.test(line))continue;
        const offset=Math.min(...patterns.map(pattern=>line.search(pattern)).filter(index=>index>=0));
        if(!Number.isFinite(offset))continue;
        const start=Math.max(0,offset-42);
        return {...source,quote:(start?'…':'')+line.slice(start,start+165).trim()+(line.length>start+165?'…':'')};
      }
    }
  }

  function evidenceCell(repo,data,patterns) {
    const found=findEvidence(data,patterns);
    if(!found)return '<span class="tool-muted">'+(data.unavailable?'资料读取不全 · 待验证':'待验证')+'</span>';
    return '<span class="discovery-found">资料提及 · '+external(repo.full_name,found.path,found.label)+'</span><q>'+escape(found.quote)+'</q>';
  }

  async function candidates(queries, exclude, id, fallback='', discovery=null) {
    const matches=new Map();
    let failure;
    let partial=false;
    const primary=new Set(queries);
    for(const query of [...primary,...(fallback&&!primary.has(fallback)?[fallback]:[])]) {
      if(!primary.has(query)&&matches.size>=3)break;
      if(id!==revision)return {rows:[]};
      const params=new URLSearchParams({q:query+' is:public archived:false fork:false',per_page:discovery?'24':'16'});
      try {
        const result=await github('/search/repositories?'+params);
        partial ||= Boolean(result.incomplete_results);
        for(const [index,repo] of (result.items||[]).entries()) {
          if(!validName(repo.full_name)||repo.private||repo.archived)continue;
          const key=repo.full_name.toLowerCase();
          if(key===exclude)continue;
          const entry=matches.get(key);
          matches.set(key,{repo, hits:(entry?.hits||0)+1,rank:Math.min(index,entry?.rank??index)});
        }
      } catch(error) {
        failure=error;
        if([401,403,429].includes(error.status))break;
      }
    }
    if(!matches.size&&failure)throw failure;
    const score=entry=>{
      const metadata=[entry.repo.name,entry.repo.description,...(entry.repo.topics||[])].join(' ');
      return discovery.purposePatterns.some(pattern=>pattern.test(metadata))?1:0;
    };
    const rows=[...matches.values()].sort((a,b)=>discovery
      ?score(b)-score(a)||b.hits-a.hits||a.rank-b.rank
      :b.hits-a.hits).slice(0,discovery?12:6).map(entry=>entry.repo);
    return {rows,total:matches.size,warning:failure?.message||(partial?'GitHub 只返回了部分搜索结果。':'')};
  }

  async function discover(text) {
    const id=++revision;
    const output=body();
    const plan=discoveryPlan(text);
    const {checks,queries,purposePatterns}=plan;
    if(!queries.length) {
      output.innerHTML=status('请加上具体用途，例如「管理家庭照片」或「自托管笔记」。');
      return;
    }
    const explanation='<details class="discovery-method"><summary>查看本次搜索依据</summary><p>'+
      (plan.purpose?'识别到用途「'+escape(plan.purpose)+'」。':'使用原文中的关键词搜索。')+
      ' 搜索范围为 GitHub 公开、未归档的原始仓库。部署、语言等条件用于核对资料。<br>搜索词 '+queries.map(query=>'<code>'+escape(query)+'</code>').join('、')+'</p></details>';
    output.innerHTML='<div class="tool-panel discovery-loading"><p role="status">正在搜索 GitHub 仓库…</p><div class="discovery-skeleton" aria-hidden="true"><i></i><i></i><i></i></div></div>';
    const progress=output.querySelector('[role=status]');
    try {
      const {rows,total,warning}=await candidates(queries,'',id,'',plan);
      if(id!==revision)return;
      if(!rows.length) {output.innerHTML=explanation+status('GitHub 没有返回候选项目。可试试更短的用途、英文别名或已知项目名。');return;}
      progress.textContent='正在读取 '+rows.length+' 个候选项目的资料…';
      const results=[];
      for(let index=0;index<rows.length;index+=2) {
        const batch=await Promise.all(rows.slice(index,index+2).map(async repo=>({repo,data:await readEvidence(repo)})));
        if(id!==revision)return;
        results.push(...batch);
      }
      const count=data=>checks.filter(([,patterns])=>findEvidence(data,patterns)).length;
      const matchesPurpose=({repo,data})=>Number(purposePatterns.some(pattern=>pattern.test([repo.name,...(repo.topics||[])].join(' ')))||Boolean(findEvidence(data,purposePatterns)));
      results.sort((a,b)=>matchesPurpose(b)-matchesPurpose(a)||count(b.data)-count(a.data));
      output.innerHTML=(warning?status(warning):'')+explanation+
        '<div class="discovery-result-heading"><h2>候选项目</h2><p role="status">找到 '+total+' 个候选，已核对 '+rows.length+' 个</p></div>'+
        '<div class="discovery-grid discovery-results">'+results.map(({repo,data})=>
          '<article class="tool-panel discovery-card"><div class="discovery-card-title"><span aria-hidden="true">'+icon('folder')+'</span><h3>'+detailLink(repo.full_name)+'</h3></div><p>'+escape(repo.description||'暂无简介')+'</p>'+
          '<dl class="discovery-evidence">'+checks.map(([label,patterns])=>'<div><dt>'+escape(label)+'</dt><dd>'+evidenceCell(repo,data,patterns)+'</dd></div>').join('')+'</dl>'+
          '<div class="discovery-actions"><a class="btn" href="#migration/'+escape(repo.full_name)+'">寻找替代项目</a><button class="btn" data-compare="'+escape(repo.full_name)+'">加入对比</button></div></article>'
        ).join('')+'</div>';
    } catch(error) {
      if(id===revision)output.innerHTML=status(error.message)+explanation;
    }
  }

  async function migration(name, purpose='') {
    const id=++revision;
    const output=body();
    output.innerHTML=status('正在读取原项目和用途相近的仓库…');
    try {
      const source=await github('/repos/'+name);
      if(id!==revision)return;
      if(!validName(source.full_name))throw new Error('GitHub 返回了无法识别的仓库名称。');
      const {checks,queries}=parseNeeds(purpose);
      const topics=(source.private?[]:source.topics||[]).filter(topic=>/^[a-z0-9-]+$/.test(topic));
      const broad=new Set(['self-hosted','docker','javascript','typescript','python','react','opensource','open-source']);
      const related=(topics.some(topic=>!broad.has(topic))?topics.filter(topic=>!broad.has(topic)):topics).slice(0,2).map(topic=>'topic:'+topic);
      const hint=source.private?'':(source.description||source.name||'').match(/[a-z\d][a-z\d-]{2,}/gi)?.filter(term=>!/^(the|and|for|open|source|simple|with|free|self-hosted|modern|your|powerful)$/i.test(term)).slice(0,3).join(' ');
      const searches=purpose?queries:related;
      if(!searches.length&&!hint) {output.innerHTML=status('请输入希望替代的用途，以便搜索公开候选。');return;}
      const {rows,warning}=await candidates(searches,source.full_name.toLowerCase(),id,hint);
      if(id!==revision)return;
      if(!rows.length) {output.innerHTML=status('未找到替代项目。可填入具体用途再搜一次。');return;}
      output.innerHTML=(warning?status(warning):'')+'<div class="tool-result-heading"><h2>替代候选</h2><span>原项目 · '+detailLink(source.full_name)+'</span></div>'+
        '<form class="tool-form" data-form="migration-guide"><label>替代项目<select class="field" name="target">'+rows.map(repo=>'<option value="'+escape(repo.full_name)+'">'+escape(repo.full_name)+'</option>').join('')+'</select></label>'+
        '<button class="primary">查看迁移指南</button></form><div class="migration-guide"></div>';
      migrationContext={source,rows,checks};
      void guide(rows[0].full_name);
    } catch(error) {
      if(id===revision)output.innerHTML=status(error.message);
    }
  }

  let migrationContext;
  async function guide(targetName) {
    const {source,rows,checks}=migrationContext;
    const target=rows.find(repo=>repo.full_name===targetName);
    if(!target)return;
    const id=++revision;
    const output=root.querySelector('.migration-guide');
    output.innerHTML=status('正在核对两边的 README 和发布说明…');
    const [from,to]=await Promise.all([readEvidence(source),readEvidence(target)]);
    if(id!==revision)return;
    const dimensions=[...new Map([...migrationChecks,...checks]).entries()];
    const path=findEvidence(from,migrationChecks[0][1])&&findEvidence(to,migrationChecks[1][1]);
    output.innerHTML='<div class="tool-table-wrap tool-comparison" tabindex="0" role="region" aria-label="迁移资料对照表"><table class="tool-table"><thead><tr><th scope="col">核对项</th><th scope="col">'+detailLink(source.full_name)+'</th><th scope="col">'+detailLink(target.full_name)+'</th></tr></thead><tbody>'+
      dimensions.map(([label,patterns])=>'<tr><th scope="row">'+escape(label)+'</th><td>'+evidenceCell(source,from,patterns)+'</td><td>'+evidenceCell(target,to,patterns)+'</td></tr>').join('')+
      '</tbody></table></div><section class="tool-panel migration-steps"><h2>试迁清单</h2><p>迁移成本待评估。'+(path?'两边都有数据交换线索，先核对格式、版本和字段。':'先确认原项目能导出、目标项目能导入，再决定是否需要格式转换或手动重建。')+'</p>'+
      '<ol><li>记录两边版本，备份原项目的数据、附件和配置。</li><li>在独立的目标实例中导入少量代表性样本，记录导入耗时和需要手动修复的内容。</li><li>核对条目数、字段、附件、标签、权限和关键操作，再估算全量迁移耗时。</li><li>验证备份可恢复后再切换，保留原实例作为回退路径。</li></ol>'+
      '<button class="btn" data-tool="migration-compare" data-source="'+escape(source.full_name)+'" data-target="'+escape(target.full_name)+'">将两者加入对比</button></section>';
  }

  root.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.shiftKey||event.isComposing||event.keyCode===229)return;
    if(!event.target.matches('#discovery-need'))return;
    event.preventDefault();
    if(!event.repeat)event.target.form.requestSubmit();
  });

  root.addEventListener('click',event=>{
    const example=event.target.closest('[data-discovery-example]');
    if(example) {
      const input=root.querySelector('[name="need"]');
      input.value=examples[Number(example.dataset.discoveryExample)][1];
      input.focus();
      input.setSelectionRange(input.value.length,input.value.length);
      return;
    }
    const button=event.target.closest('[data-tool="migration-compare"]');
    if(button&&addPair(button.dataset.source,button.dataset.target))location.hash='compare';
  });

  function migrationForm(name,purpose='') {
    controls().innerHTML='<form class="tool-form discovery-form" data-form="migration"><label>当前仓库<input class="field" name="repo" placeholder="所有者/仓库名" autocomplete="off" required value="'+escape(name)+'"></label>'+
      '<label>希望保留的用途或功能（可选）<input class="field" name="purpose" maxlength="240" placeholder="例如 笔记，Markdown，附件和标签" value="'+escape(purpose)+'"></label><button class="primary">寻找替代项目</button></form>';
  }

  return {
    cancel(){revision++;migrationContext=undefined;},
    clearCache(){cache.clear();},
    open(section,name) {
      if(section==='discover') {
        controls().innerHTML='<form class="discovery-composer" data-form="discover">'+
          '<label for="discovery-need">你想找什么项目？</label>'+
          '<textarea id="discovery-need" class="field" name="need" maxlength="240" rows="3" placeholder="描述用途，并加上你在意的条件，比如部署方式或数据格式。" required>'+escape(lastNeed)+'</textarea>'+
          '<div class="discovery-composer-footer"><div class="discovery-examples" aria-label="需求示例"><span>试试</span>'+
          examples.map(([label],index)=>'<button type="button" class="btn" data-discovery-example="'+index+'">'+label+'</button>').join('')+
          '</div><button class="primary">'+icon('search')+'发现项目</button></div></form>';
        if(lastNeed)void discover(lastNeed);
      } else {
        const repo=validName(name)?name:'';
        migrationForm(repo);
        if(repo)void migration(repo);
      }
    },
    submit(form,data) {
      if(form==='discover') {
        lastNeed=String(data.get('need')).trim();
        if(lastNeed)void discover(lastNeed);
        return true;
      }
      if(form==='migration') {
        const name=String(data.get('repo')).trim();
        if(!validName(name)) {
          revision++;
          body().innerHTML=status('请输入 GitHub 的所有者/仓库名。');
          return true;
        }
        const purpose=String(data.get('purpose')).trim();
        history.replaceState(null,'','#migration/'+name);
        void migration(name,purpose);
        return true;
      }
      if(form==='migration-guide') {
        if(migrationContext)void guide(String(data.get('target')));
        return true;
      }
      return false;
    }
  };
}
