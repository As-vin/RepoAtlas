import { setupDiscoveryTools } from './discovery-tools.js';

const repositoryName = /^[a-z0-9-]{1,39}\/[\w.-]{1,100}$/i;
const escape = value => String(value ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date = value => value ? new Date(value).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}) : '—';
const number = value => typeof value === 'number' ? value.toLocaleString('zh-CN') : '—';
const githubLink = (path, label) => `<a href="https://github.com/${escape(path)}" target="_blank" rel="noopener noreferrer">${escape(label)} ↗</a>`;
const detailLink = name => `<a href="#daily/repo/${escape(name)}">${escape(name)}</a>`;
const status = message => `<p class="tool-status" role="status">${escape(message)}</p>`;
const descriptions = {
  compare:['项目对比','并排查看 2–4 个仓库的维护状态、许可和发布情况。'],
  trends:['趋势分析','查看指定仓库近 7、30 或 90 天的公开活动。'],
  workbench:['多仓库维护工作台','集中查看待处理 Issue、待审查 PR、失败的 CI 和发布草稿。'],
  discover:['按用途搜索','描述你想解决的问题，查看候选项目和每项需求的文档线索。'],
  migration:['替代与迁移','从现有仓库寻找替代项目，核对数据格式、部署和试迁步骤。']
};

export function setupProjectTools({root, github, hasToken, notify}) {
  let names = [];
  try {
    names = JSON.parse(localStorage.getItem('atlas-compare') || '[]').filter(name=>repositoryName.test(name)).slice(0,4);
  } catch {}
  let generation = 0;
  let active = '';
  let trendRepo = '';
  let days = 30;
  const trendCache = new Map();
  const comparisonCache = new Map();
  let workspaceRepos = [];
  let selected = [];

  function add(name, announce = true) {
    if (!repositoryName.test(name)) return false;
    if (names.some(item=>item.toLowerCase()===name.toLowerCase())) return true;
    if (names.length===4) {notify('最多可对比 4 个项目。');return false;}
    names.push(name);
    save();
    if (announce) notify('已加入项目对比');
    return true;
  }
  function save() {
    localStorage.setItem('atlas-compare', JSON.stringify(names));
    document.querySelector('#compare-count').textContent = names.length ? String(names.length) : '';
  }
  save();
  function addPair(source,target) {
    const missing=[source,target].filter(name=>!names.some(item=>item.toLowerCase()===name.toLowerCase()));
    if(names.length+missing.length>4) {notify('对比列表空间不足，请先移除已有项目。');return false;}
    missing.forEach(name=>add(name,false));
    return true;
  }
  const discovery=setupDiscoveryTools({root, github, addPair, escape, status, detailLink, repositoryName});

  async function compareData(name) {
    const key=name.toLowerCase();
    if(comparisonCache.has(key))return comparisonCache.get(key);
    const read=path=>github(path,{headers:{Accept:'application/vnd.github+json'}});
    const repo=await read('/repos/'+name);
    const extra=await Promise.allSettled([
      read('/repos/'+name+'/releases/latest'),
      read('/repos/'+name+'/contents'),
      read('/repos/'+name+'/readme')
    ]);
    const [release, files, readme] = extra;
    const filenames=Array.isArray(files.value)?files.value.map(file=>file.name.toLowerCase()):[];
    const installs = [];
    if(filenames.some(file=>/^(dockerfile|compose\.ya?ml|docker-compose\.ya?ml)/.test(file))) installs.push('Docker 配置');
    if(filenames.includes('package.json')) installs.push('Node.js 清单');
    if(filenames.some(file=>['pyproject.toml','requirements.txt','setup.py'].includes(file))) installs.push('Python 清单');
    if(filenames.includes('cargo.toml')) installs.push('Rust 清单');
    if(filenames.includes('go.mod')) installs.push('Go 模块');
    const data={repo,release:release.value,readme:readme.value,installs};
    comparisonCache.set(key,data);
    return data;
  }

  async function renderCompare(reload = false) {
    const id=++generation;
    root.querySelector('.tool-controls').innerHTML=`<form data-form="compare" class="tool-form">
      <label>GitHub 仓库<input class="field" name="repo" placeholder="所有者/仓库名" required></label>
      <button class="primary">加入对比</button>
      <button class="btn" type="button" data-tool="reload-compare" ${names.length<2?'disabled':''}>刷新数据</button></form>
      <div class="tool-chips"><span class="tool-selection">已选 ${names.length} / 4</span>${names.map(name=>`<button class="btn" data-tool="remove" data-name="${escape(name)}" aria-label="移除 ${escape(name)}">${escape(name)} ×</button>`).join('')}</div>`;
    const body=root.querySelector('.tool-body');
    if(names.length<2) {body.innerHTML=status('请添加至少 2 个仓库，也可从项目卡片或详情加入。');return;}
    if(reload) comparisonCache.clear();
    body.innerHTML=status('正在读取仓库信息…');
    const compared=[...names];
    const results=await Promise.allSettled(compared.map(compareData));
    if(id!==generation)return;
    const rows=[
      ['简介', ({repo})=>escape(repo.description)],
      ['主要语言', ({repo})=>escape(repo.language)],
      ['许可证', ({repo})=>escape(repo.license?.spdx_id || repo.license?.name)],
      ['维护状态', ({repo})=>repo.archived?'已归档':repo.disabled?'已禁用':'可用'],
      ['最后推送', ({repo})=>date(repo.pushed_at)],
      ['最新正式版本', ({release,repo})=>release?githubLink(repo.full_name+'/releases/latest',(release.tag_name || release.name)+' · '+date(release.published_at)):'—'],
      ['安装线索', ({repo,installs,readme})=>[escape(installs.join('、')||'—'),...(readme?[githubLink(repo.full_name+'#readme','安装说明')]:[])].join('<br>')],
      ['Star', ({repo})=>number(repo.stargazers_count)],
      ['Fork', ({repo})=>number(repo.forks_count)],
      ['Watch', ({repo})=>number(repo.subscribers_count)]
    ];
    body.innerHTML=`<div class="tool-table-wrap tool-comparison" tabindex="0" role="region" aria-label="项目对比表"><table class="tool-table"><thead><tr><th scope="col">指标</th>
      ${compared.map((name,index)=>`<th scope="col">${detailLink(name)}${results[index].status==='rejected'?'<small>GitHub 数据读取失败</small>':''}</th>`).join('')}
      </tr></thead><tbody>${rows.map(([label,read])=>`<tr><th scope="row">${label}</th>${results.map(result=>`<td>${result.status==='fulfilled'?read(result.value):'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  async function renderTrends() {
    const id=++generation;
    root.querySelector('.tool-controls').innerHTML=`<form data-form="trends" class="tool-form">
      <label>GitHub 仓库<input class="field" name="repo" placeholder="例如 schollz/croc" value="${escape(trendRepo)}" required></label>
      <button class="primary">查看趋势</button></form>
      <div class="tool-chips" aria-label="统计周期">${[7,30,90].map(period=>`<button class="btn" data-tool="period" data-days="${period}" aria-pressed="${period===days}">${period} 天</button>`).join('')}</div>`;
    const body=root.querySelector('.tool-body');
    if(!trendRepo) {body.innerHTML=status('输入仓库名，或从项目详情打开趋势。');return;}
    body.innerHTML=status('正在从 GH Archive 读取…');
    try {
      const key=trendRepo.toLowerCase();
      if(!trendCache.has(key)) {
        const response=await fetch('/api/trends?repo='+encodeURIComponent(trendRepo));
        if(!response.ok)throw new Error('趋势数据暂时无法读取，请重新查询。');
        trendCache.set(key,await response.json());
      }
      if(id!==generation)return;
      const series=trendCache.get(key).rows.slice(-days);
      const metrics=[['stars','新增 Star 事件'],['releases','发布事件'],['contributors','活跃贡献者']];
      body.innerHTML=`<div class="tool-result-heading"><h2>${detailLink(trendRepo)}</h2><span>近 ${days} 天</span></div><div class="tool-chart-grid">${metrics.map(([field,label])=>{
        const peak=Math.max(1,...series.map(row=>row[field]));
        return `<section class="tool-panel"><h3>${label}</h3><p class="tool-kpi">${number(field==='contributors'?Math.max(0,...series.map(row=>row[field])):series.reduce((sum,row)=>sum+row[field],0))} <small>${field==='contributors'?'单日峰值':'期间合计'}</small></p>
          <div class="tool-bars" aria-hidden="true">${series.map(row=>`<i title="${escape(row.date)} · ${row[field]}" style="--height:${row[field]/peak*100}%"></i>`).join('')}</div>
          <div class="tool-chart-dates"><span>${escape(series[0]?.date)}</span><span>${escape(series.at(-1)?.date)}</span></div></section>`;
      }).join('')}</div>
      <p class="tool-status">按北京时间统计已结束的自然日。Star 取公开加星事件，活跃贡献者按每天推送或新开 PR 的不同账号计数。数据来自 GH Archive。</p>
      <details><summary>查看每日数据</summary><div class="tool-table-wrap"><table class="tool-table"><thead><tr><th>日期</th>${metrics.map(([,label])=>`<th>${label}</th>`).join('')}</tr></thead>
      <tbody>${series.map(row=>`<tr><th scope="row">${escape(row.date)}</th>${metrics.map(([field])=>`<td>${number(row[field])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    } catch(error) {if(id===generation) body.innerHTML=status(error.message);}
  }

  async function workbenchData(name) {
    const base='/repos/'+name;
    const responses=await Promise.allSettled([
      github(base+'/issues?state=open&per_page=30'),
      github(base+'/pulls?state=open&per_page=30'),
      github(base+'/actions/runs?status=failure&per_page=10'),
      github(base+'/releases?per_page=30')
    ]);
    const issues=responses[0].value?.filter(item=>!item.pull_request);
    const pulls=responses[1].value?.filter(item=>!item.draft&&(item.requested_reviewers?.length||item.requested_teams?.length));
    const runs=responses[2].value?.workflow_runs;
    const drafts=responses[3].value?.filter(item=>item.draft);
    return {issues,pulls,runs,drafts};
  }
  async function renderWorkbench(reload = false) {
    const id=++generation;
    const controls=root.querySelector('.tool-controls');
    const body=root.querySelector('.tool-body');
    if(!hasToken()) {
      controls.innerHTML='<button class="primary" data-act="account">连接 GitHub</button>';
      body.innerHTML=status('连接有相应仓库读取权限的 GitHub 令牌后，即可查看个人和组织仓库。');
      return;
    }
    body.innerHTML=status('正在读取 GitHub 工作台数据…');
    if(!workspaceRepos.length || reload) {
      controls.innerHTML='<button class="btn" data-tool="workspace-sync">重新读取</button>';
      try {
        const repos=[];
        for(let page=1;;page++) {
          const rows=await github('/user/repos?affiliation=owner,organization_member,collaborator&sort=updated&per_page=100&page='+page);
          repos.push(...rows);
          if(id!==generation)return;
          if(rows.length<100)break;
        }
        workspaceRepos=repos;
        selected=selected.filter(name=>repos.some(repo=>repo.full_name===name));
        if(!selected.length)selected=repos.slice(0,4).map(repo=>repo.full_name);
      } catch(error) {
        if(id===generation)body.innerHTML=status(error.message);
        return;
      }
    }
    controls.innerHTML=`<form data-form="workbench" class="tool-form">
      <label>选择仓库（最多 8 个）<select class="field" name="repos" multiple size="5">${workspaceRepos.map(repo=>`<option ${selected.includes(repo.full_name)?'selected':''}>${escape(repo.full_name)}</option>`).join('')}</select></label>
      <button class="primary">查看所选仓库</button><button type="button" class="btn" data-tool="workspace-sync">重新读取</button></form>`;
    if(!selected.length) {body.innerHTML=status('没有可显示的仓库。');return;}
    const results=await Promise.all(selected.map(workbenchData));
    if(id!==generation)return;
    const list=(items,name,kind)=>{
      if(!items)return '<p class="tool-muted">不可读取，请检查仓库权限。</p>';
      if(!items.length)return '<p class="tool-muted">本批没有记录。</p>';
      return '<ul>'+items.slice(0,5).map(item=>{
        const path=kind==='issues'?'/issues/'+item.number:kind==='pulls'?'/pull/'+item.number:kind==='runs'?'/actions/runs/'+item.id:'/releases';
        return '<li>'+githubLink(name+path,item.title||item.name||item.tag_name)+'</li>';
      }).join('')+'</ul>';
    };
    body.innerHTML='<p class="tool-status">每个仓库展示近期列表中的最多 5 条。待审查 PR 指仍有审查请求的非草稿 PR。</p>'+results.map((result,index)=>`<section class="tool-panel workbench-repo">
      <h2>${detailLink(selected[index])}</h2>
      <div class="tool-chart-grid">${[['issues','开放 Issue'],['pulls','待审查 PR'],['runs','失败的 CI'],['drafts','发布草稿']].map(([kind,label])=>`<div><h3>${label}</h3>${list(result[kind],selected[index],kind)}</div>`).join('')}</div></section>`).join('');
  }

  root.addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.target;
    const data=new FormData(form);
    if(discovery.submit(form.dataset.form,data))return;
    if(form.dataset.form==='workbench') {
      const values=data.getAll('repos');
      if(values.length>8) {notify('最多同时查看 8 个仓库。');return;}
      if(!values.length) {notify('至少选择一个仓库。');return;}
      selected=values;
      void renderWorkbench();
      return;
    }
    const repo=String(data.get('repo')).trim();
    if(!repositoryName.test(repo)) {notify('请输入所有者/仓库名。');return;}
    if(form.dataset.form==='compare') {if(add(repo,false))void renderCompare();}
    if(form.dataset.form==='trends')location.hash='trends/'+repo;
    if(form.dataset.form==='trends'&&repo===trendRepo)void renderTrends();
  });
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-tool]');
    if(!button)return;
    if(button.dataset.tool==='remove') {names=names.filter(name=>name!==button.dataset.name);save();void renderCompare();}
    if(button.dataset.tool==='reload-compare')void renderCompare(true);
    if(button.dataset.tool==='period') {days=Number(button.dataset.days);void renderTrends();}
    if(button.dataset.tool==='workspace-sync')void renderWorkbench(true);
  });
  return {
    add,
    close(){active='';generation++;discovery.cancel();root.hidden=true;root.replaceChildren();},
    credentialsChanged() {
      discovery.clearCache();
      workspaceRepos=[];selected=[];
      if(active==='workbench')void renderWorkbench();
    },
    open(section, repo) {
      generation++;
      discovery.cancel();
      active=section;
      root.dataset.toolPage=section;
      root.hidden=false;
      const [title,description]=descriptions[section];
      const banner=['compare','trends','migration','discover'].includes(section);
      root.innerHTML=`<div class="tool-heading${banner?' hero tool-banner':''}">
        ${banner?'<img class="hero-art" src="/images/hero-secondary.jpg" alt="">':''}
        <div class="${banner?'hero-copy':''}"><h1 tabindex="-1">${title}</h1><p>${description}</p></div>
      </div><div class="tool-controls"></div><div class="tool-body"></div>`;
      root.querySelector('h1').focus({preventScroll:true});
      if(section==='compare')void renderCompare();
      if(section==='trends') {trendRepo=repositoryName.test(repo)?repo:'';void renderTrends();}
      if(section==='workbench')void renderWorkbench();
      if(section==='discover'||section==='migration')discovery.open(section,repo);
    }
  };
}

