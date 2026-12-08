import { repositoryWorkspace, cloneMenu, loadRepositoryWorkspace } from './repository.js';
import { setupProjectTools } from './project-tools.js';
import { hydrateCovers, coverSkeleton } from './covers.js';
import { initializeInterests, interestState, interestsMarkup, interestPicker, toggleDraft, commitDraft, removeInterest, clearInterests, recommendInterests, filterInterestChoices } from './interests.js';
import { artwork, icon } from './art.js';
import { setupExplore } from './explore.js';

const $ = id => document.getElementById(id);
const siteTitle = 'GitHub-RepoAtlas';
const avatarSource=login=>window.repoAtlasAvatarSource
  ?window.repoAtlasAvatarSource(login)
  :new URL('api/avatar?login='+encodeURIComponent(login),document.baseURI).href;
document.addEventListener('error',event=>{
  const img=event.target;
  if(!(img instanceof HTMLImageElement)||!img.dataset.avatarLogin)return;
  const login=img.dataset.avatarLogin;
  const sources=[
    'https://avatars.githubusercontent.com/'+encodeURIComponent(login)+'?s=256',
    'https://github.com/'+encodeURIComponent(login)+'.png?size=256',
    new URL('images/brand.png',document.baseURI).href
  ];
  const attempt=Number(img.dataset.avatarAttempt||0);
  if(attempt>=sources.length)return;
  img.dataset.avatarAttempt=String(attempt+1);
  img.src=sources[attempt];
},true);
const navDropdowns=document.querySelectorAll('nav details.nav-more');
const toolSections=new Set(['compare','trends','workbench','discover','migration']);
const projectTools=setupProjectTools({root:$('projectTools'),github,hasToken:()=>Boolean(state.token),notify:toast});
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const explore=setupExplore($('explorePage'),escape,toast,github);
const exploreSections=new Set(['releases','topics','collections']);
const fmt = number => number == null ? '—' : number >= 1e6 ? (number/1e6).toFixed(1)+'m' : number >= 1000 ? (number/1000).toFixed(1)+'k' : String(number);
const date = time => time ? new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(time.includes('T') ? time : time.replace(' ','T')+'Z')) : '—';
const repositoryPattern = /^[\w.-]+\/[\w.-]+$/;
const notes = {
  'free-programming-books':'面向开发者的免费编程书籍、课程与学习资源，覆盖多种语言和技术领域。',
  'freeCodeCamp':'通过交互式课程与实践项目免费学习编程，加入全球开发者学习社区。',
  'awesome':'精心整理的优质资源清单索引，探索开发工具、框架和各领域的开源收藏。',
  'linux':'Linux 内核源码，为服务器、移动设备和嵌入式系统提供基础支持。',
  'coding-interview-university':'一份系统的计算机科学自学路线，涵盖算法、数据结构和软件工程师面试准备。',
  'tensorflow':'端到端开源机器学习框架，支持构建、训练与部署机器学习模型。',
  'system-design-primer':'通过图解、练习和案例了解大规模系统设计，准备系统设计面试。',
  'developer-roadmap':'面向开发者的学习路线图，按岗位、技能和技术方向探索学习路径。'
};
const hues = {Python:'#529bd2',TypeScript:'#568ee0',JavaScript:'#ead565',C:'#a3a6b9','C++':'#de82a8',HTML:'#e98d65',Go:'#70c7db',Rust:'#e0a581',Shell:'#8ac88c',Java:'#e5a16b',Vue:'#79c99c'};
const sections = {
  all:['PUBLIC REPOSITORIES','全部<em>项目</em>','浏览 GitHub 公开仓库。使用顶部搜索查找任意项目。','公开项目'],
  daily:['DAILY PICKS','每日<em>推荐</em>','每天从近期受关注的公开项目中随机选出 30 个。','今日精选'],
  recommend:['TOPIC DISCOVERY','按类型<em>搜索</em>','按你选择的类型查找 GitHub 项目。','搜索结果'],
  rank:['REPOSITORY RANKINGS','Top <em>100</em> 排行榜','发现 GitHub 上订阅人数最多的开源项目。','项目排名'],
  authors:['AUTHOR DISCOVERY','发现<em>开发者</em>','每批发现 50 位高关注度 GitHub 作者，可点击查看公开项目。','推荐作者'],
  author:['PUBLIC REPOSITORIES','作者<em>项目</em>','查看该作者拥有的公开项目。','公开项目'],
  profile:['MY GITHUB','GitHub <em>项目</em>','浏览账号的仓库和星标。','项目列表'],
  mine:['MY REPOSITORIES','我的<em>项目</em>','在一个地方浏览和管理你的 GitHub 仓库。','项目列表'],
  stars:['STARRED REPOSITORIES','我的<em>星标</em>','重新发现你在 GitHub 上收藏的项目。','星标项目'],
  find:['GITHUB SEARCH','GitHub <em>搜索</em>','搜索公开项目和作者。','搜索结果']
};
const modes = {rank:[['watch','eye','订阅最多'],['star','star','关注最多'],['visit','pulse','访问最多']],profile:[['mine','folder','全部项目'],['stars','star','星标项目']],find:[['repos','folder','项目'],['users','compass','作者']]};
const state = {section:'',mode:'watch',page:1,language:'',search:'',layout:localStorage.getItem('atlas-view')==='list'?'list':'grid',rows:[],snapshot:null,visits:{},recentVisits:{},token:sessionStorage.getItem('atlas-tab-token') || '',login:sessionStorage.getItem('atlas-public-login') || '',error:'',busy:false};
let loadId=0, detailId=0, opened='', toastTimeout;
const liveCache=new Map();
const searchCache=new Map();
const starCache=new Map();
const pageSize=12;
const remotePageSize=20;
const languagesForSearch=['C','C#','C++','Go','Java','JavaScript','Python','Rust','TypeScript','Vue'];
const isRemote = section => section==='find';
function toast(message) { $('toast').textContent=message;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').textContent='',3300); }
async function github(endpoint, options={}) {
  const headers = {Accept:options.accept || 'application/vnd.github+json'};
  if(state.token) headers.Authorization='Bearer '+state.token;
  const response=await fetch('https://api.github.com'+endpoint,{headers,signal:AbortSignal.timeout(20000),...options});
  if(!response.ok) {
    const body=await response.json().catch(()=>({}));
    const error=new Error(response.status===401?'GitHub 凭据已失效，请重新连接。':response.status===403 && /rate limit/i.test(body.message || '')?'GitHub API 请求额度已用完，请稍后重试或连接账号。':body.message || 'GitHub 请求失败（'+response.status+'）');
    const reset=Number(response.headers.get('x-ratelimit-reset'));
    if((response.status===403||response.status===429)&&/rate limit/i.test(body.message||'')&&reset>0) {
      error.message='GitHub API 请求额度已用完，预计 '+new Date(reset*1000).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai'})+'（北京时间）恢复。可连接令牌提高额度。';
    }
    error.status=response.status;throw error;
  }
  return response.status===204?null:options.asText?response.text():response.json();
}
function windowStart(period) {
  const start=new Date(Date.now()+8*3600000);
  start.setUTCHours(0,0,0,0);
  if(period==='week') start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
  if(period==='month') start.setUTCDate(1);
  return new Date(+start-8*3600000).toISOString().replace('.000','');
}
async function personal(section) {
  const base=state.token?'/user':'/users/'+encodeURIComponent(state.login);
  const resource=section==='mine'?'/repos':'/starred';
  const options=section==='mine'?(state.token?'&affiliation=owner':'&type=owner')+'&sort=updated':'';
  const rows=[];
  for(let page=1;;page++) {
    const part=await github(base+resource+'?per_page=100&page='+page+options);
    rows.push(...part);
    if(part.length<100) return rows;
  }
}
const datasets = new Map();
const publicViews = [['daily'], ['all'], ['rank','watch'], ['rank','star'], ['rank','visit']];
let dailyRound=0;
let dailyDate='';
let dailyRows=[];
function drawDaily(picks) {
  const day=dailyStamp();
  if(dailyDate!==day){dailyDate=day;dailyRound=0;dailyRows=[];}
  const former=new Set(dailyRows.map(repo=>repo.full_name.toLowerCase()));
  const unique=[...new Map(picks.items.map(repo=>[repo.full_name.toLowerCase(),repo])).values()];
  let seed=Number(day.replaceAll('-',''))+dailyRound*65537;
  for(let index=unique.length-1;index>0;index--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const other=seed%(index+1);
    [unique[index],unique[other]]=[unique[other],unique[index]];
  }
  if(dailyRound)unique.sort((a,b)=>Number(former.has(a.full_name.toLowerCase()))-Number(former.has(b.full_name.toLowerCase())));
  dailyRows=unique.slice(0,30);
  return dailyRows;
}
const catalogBatches = new Map();
let catalogLastPage = 50;
async function catalogBatch(index) {
  if(!catalogBatches.has(index)) {
    const pending=readData('/api/public-feed?batch='+index).catch(error=>{
      catalogBatches.delete(index);
      throw error;
    });
    catalogBatches.set(index,pending);
  }
  return catalogBatches.get(index);
}
let syncing = false;
let accountRevision = 0;
const dataKey = (section, mode = '') => section + '/' + (mode || '');
const dailyStamp = () => new Date(Date.now()+28800000).toISOString().slice(0,10);
let lastSyncDay = '';

async function readData(path, options) {
  const response = await fetch(path, {cache:'no-store', ...options});
  if(!response.ok) throw new Error('暂时无法同步项目，请稍后重试。');
  return response.json();
}
async function collect(section, mode, manual = false) {
  if(section==='all') {
    const catalog=await readData('/api/catalog',manual?{method:'POST'}:undefined)
      .catch(()=>readData(new URL('data/catalog.json',document.baseURI).href));
    try {
      const batch=await catalogBatch(0);
      return {rows:batch.items,catalog:{...catalog,fallback:batch.source==='snapshot'}};
    } catch {
      return {rows:catalog.items,catalog:{...catalog,fallback:true}};
    }
  }
  if(section==='daily') {
    const picks=await readData('/data/recommendations.json');
    if(picks.basis!=='watch-events') throw new Error('近 7 日榜单正在生成，请稍后重试。');
    return {rows:drawDaily(picks),picks};
  }
  if(section==='rank' && mode==='watch') {
    const snapshot=await readData('/data/ranking.json');
    return {rows:snapshot.items,snapshot};
  }
  if(section==='rank' && mode==='visit') {
    const visits=await readData('/api/visits');
    return {visits};
  }
  if(section==='rank' || section==='new') {
    const q=section==='new'?'is:public created:>='+windowStart(mode):'is:public stars:>10000';
    const sort=section==='rank'?'&sort=stars&order=desc':'';
    const result=await github('/search/repositories?q='+encodeURIComponent(q)+sort+'&per_page=100');
    const rows=result.items.filter(repo=>repo.private===false);
    if(section==='new') rows.sort((a,b)=>b.created_at.localeCompare(a.created_at));
    return {rows};
  }
  return {rows:state.login?await personal(section):[]};
}
async function syncProjects(manual=false, onlyPersonal=false) {
  if(syncing && !onlyPersonal) return;
  if(!onlyPersonal) {
    syncing=true;
    lastSyncDay=dailyStamp();
    $('sync').disabled=true;
    $('sync').setAttribute('aria-busy','true');
  }
  const revision=accountRevision;
  const views=onlyPersonal?[['mine'],['stars']]:[...publicViews,...(state.login?[['mine'],['stars']]:[])];
  const finished=await Promise.all(views.map(async ([section, mode])=>{
    const key=dataKey(section,mode);
    const old=datasets.get(key);
    try {
      const next=await collect(section,mode,manual);
      if((section==='mine'||section==='stars') && revision!==accountRevision) return false;
      datasets.set(key,next);
      for(const repo of next.rows||[]) liveCache.set(repo.full_name.toLowerCase(),repo);
      if(next.snapshot) state.snapshot=next.snapshot;
    } catch(error) {
      if((section==='mine'||section==='stars') && revision!==accountRevision) return false;
      if(!old) datasets.set(key,{error:error.message});
      return false;
    } finally {
      if((state.section===section && (state.mode||'')===(mode||'')) || (state.section==='profile'&&state.mode===section)) showDataset();
    }
    return true;
  }));
  if(!onlyPersonal) {
    syncing=false;
    $('sync').disabled=false;
    $('sync').setAttribute('aria-busy','false');
    if(state.section!=='find') showDataset();
    if(manual) toast(finished.every(Boolean)?'同步完成':'部分项目未能同步，已保留上次数据。');
  }
}
function setLanguages(options) {
  if(!options.includes(state.language)) state.language='';
  $('language').innerHTML='<option value="">全部语言</option>'+options.map(lang=>
    '<option '+(lang===state.language?'selected':'')+'>'+escape(lang)+'</option>').join('');
}
function showDataset() {
  const {section,mode}=state;
  if(section==='author'||section==='authors') return;
  if(section==='recommend') {
    const interest=interestState();
    state.rows=interest.rows;
    state.busy=interest.loading;
    state.error=interest.error;
    for(const repo of state.rows)liveCache.set(repo.full_name.toLowerCase(),repo);
    setLanguages([...new Set(state.rows.map(repo=>repo.language).filter(Boolean))].sort());
    render();
    return;
  }
  const entry=section==='profile'?datasets.get(dataKey(mode)):datasets.get(dataKey(section,mode));
  state.busy=!entry && syncing;
  state.error=entry?.error||'';
  state.rows=entry?.rows||[];
  state.catalog=entry?.catalog;
  state.picks=entry?.picks;
  if(section==='all'&&entry?.catalog) {
    void loadCatalogPage();
    return;
  }
  if(mode==='visit') {
    if(entry?.visits) state.visits={...state.recentVisits,...entry.visits};
    for(const [name,count] of Object.entries(state.recentVisits)) state.visits[name]=Math.max(state.visits[name]||0,count);
    state.rows=Object.keys(state.visits).sort((a,b)=>state.visits[b]-state.visits[a]).slice(0,100)
      .map(name=>{const repo=liveCache.get(name);return repo&&!repo.private?repo:{full_name:name};});
  }
  setLanguages([...new Set(state.rows.map(repo=>repo.language).filter(Boolean))].sort());
  render();
}
async function loadRows() {
  const id=++loadId;
  if(state.section==='authors'||state.section==='author') {
    await loadAuthors(id);
    return;
  }
  if(state.section!=='find') { showDataset(); return; }
  const query=state.search.trim();
  state.busy=Boolean(query);
  state.error='';
  state.rows=[];
  state.remoteTotal=0;
  setLanguages(languagesForSearch);
  render();
  if(!query) return;
  try {
    let rows, total;
    if(state.mode==='users') {
      const q=query.replace(/^@/,'')+' type:user';
      const params=new URLSearchParams({q,per_page:remotePageSize,page:state.page});
      const result=await github('/search/users?'+params);
      rows=result.items.map(user=>({full_name:user.login+'/projects',author:user.login,authorReason:'点击查看公开项目'}));
      total=result.total_count;
    } else if(repositoryPattern.test(query)) {
      const repo=await github('/repos/'+query).catch(error=>{if(error.status===404)return null;throw error;});
      rows=repo?.private===false&&(!state.language||repo.language===state.language)?[repo]:[];
      total=rows.length;
    } else {
      const q=query+' is:public fork:true'+(state.language?' language:"'+state.language+'"':'');
      const params=new URLSearchParams({q,per_page:remotePageSize,page:state.page});
      const key=params.toString();
      let results=searchCache.get(key);
      if(!results) {
        results=await github('/search/repositories?'+params);
        if(searchCache.size>=50) searchCache.delete(searchCache.keys().next().value);
        searchCache.set(key,results);
      }
      rows=results.items.filter(repo=>repo.private===false);
      total=results.total_count;
    }
    if(id!==loadId) return;
    state.rows=rows;
    state.remoteTotal=total;
    for(const repo of rows) liveCache.set(repo.full_name.toLowerCase(),repo);
  } catch(error) {
    if(id!==loadId) return;
    state.error=error.message;
  }
  state.busy=false;
  render();
}
async function loadCatalogPage() {
  const id=++loadId;
  const page=state.page;
  const index=Math.floor((page-1)/50);
  if(page%50===0 && page<Math.ceil(state.catalog.total/20)) {
    catalogLastPage=Math.max(catalogLastPage,page+50);
    void catalogBatch(index+1).catch(()=>{});
  }
  state.busy=true;
  state.error='';
  state.rows=[];
  render();
  try {
    const batch=await catalogBatch(index);
    if(id!==loadId||state.section!=='all')return;
    state.rows=batch.items.slice(((page-1)%50)*20,((page-1)%50+1)*20);
    const sparse=state.rows.filter(repo=>repo.stargazers_count==null||repo.forks_count==null);
    if(sparse.length) {
      const enriched=await Promise.all(sparse.map(async repo=>{
        try {
          const metadata=await github('/repos/'+repo.full_name);
          return metadata.private===false?metadata:repo;
        } catch {return repo;}
      }));
      if(id!==loadId||state.section!=='all')return;
      const byName=new Map(enriched.map(repo=>[repo.full_name.toLowerCase(),repo]));
      state.rows=state.rows.map(repo=>byName.get(repo.full_name.toLowerCase())||repo);
      for(const repo of state.rows)liveCache.set(repo.full_name.toLowerCase(),repo);
    }
    if(!state.rows.length && batch.source==='snapshot') state.error='当前缓存未覆盖此页。可点击后续页码继续尝试读取公开索引。';

  } catch(error) {
    if(id!==loadId)return;
    state.error=error.message;
  }
  state.busy=false;
  setLanguages([...new Set(state.rows.map(repo=>repo.language).filter(Boolean))].sort());
  render();
}
let authorBatch=0;
async function loadAuthors(id) {
  state.busy=true;state.error='';state.rows=[];render();
  try {
    if(state.section==='authors') {
      const key='authors/'+authorBatch;
      if(!datasets.has(key)) {
        const result=await github('/search/users?q='+encodeURIComponent('type:user followers:>=100')+'&sort=followers&per_page=50&page='+(authorBatch+1));
        datasets.set(key,{rows:result.items.map(user=>({full_name:user.login+'/projects',author:user.login,authorReason:'GitHub 高关注度开源作者'}))});
      }
      const rows=datasets.get(key).rows;
      if(id!==loadId)return;
      state.rows=rows;
    } else {
      const owner=state.author;
      const key='author/'+owner.toLowerCase();
      if(!datasets.has(key)) {
        const rows=[];
        for(let page=1;;page++) {
          const batch=await github('/users/'+encodeURIComponent(owner)+'/repos?type=owner&sort=updated&per_page=100&page='+page);
          rows.push(...batch.filter(repo=>repo.private===false));
          if(batch.length<100)break;
        }
        datasets.set(key,{rows});
      }
      if(id!==loadId)return;
      state.rows=datasets.get(key).rows;
    }
  } catch(error) {
    if(id!==loadId)return;
    state.error=error.message;
  }
  state.busy=false;
  setLanguages([...new Set(state.rows.map(repo=>repo.language).filter(Boolean))].sort());
  render();
}
function metric(type,number,title,main=false) {
  return '<span class="metric '+(main?'main':'')+'" title="'+escape(title)+'" aria-label="'+escape(title)+' '+(number??'未知')+'">'+icon(type)+fmt(number)+'</span>';
}
function card(repo,index) {
  if(repo.author) return '<article class="card author-card"><img loading="lazy" alt="" data-avatar-login="'+escape(repo.author)+'" src="'+avatarSource(repo.author)+'"><div><h3 class="repo-name"><a href="#author/'+escape(repo.author)+'">'+escape(repo.author)+'</a></h3><p>'+escape(repo.authorReason||'GitHub 作者')+'</p></div></article>';
  const [owner,name]=repo.full_name.split('/');
  const isRank=state.section==='rank';
  const position=index+1;
  const rank=isRank?'<span class="rank '+(['gold','silver','bronze'][index]||'')+'"># '+String(position).padStart(2,'0')+'</span>':'';
  const language=repo.language?'<span class="language"><b class="dot" style="--dot:'+(hues[repo.language] || '#aeb7b3')+'"></b>'+escape(repo.language)+'</span>':'';
  const reason=(state.section==='recommend'||state.section==='daily')&&repo.reason?'<p class="recommend-reason">'+escape(repo.reason)+'</p>':'';
  return '<article class="card"><div class="cover-wrap">'+artwork(repo)+rank+'</div><div class="card-body"><div class="owner">'+escape(owner)+'</div><h3 class="repo-name"><a href="#'+state.section+'/repo/'+escape(repo.full_name)+'" title="'+escape(repo.full_name)+'">'+escape(name)+'</a></h3>'+reason+'<p class="desc">'+escape(notes[name] || repo.description || '暂无项目简介。')+'</p></div><div class="card-footer">'+(state.mode==='visit'&&isRank?metric('pulse',state.visits[repo.full_name.toLowerCase()],'本站访问',true):repo.subscribers_count!=null?metric('eye',repo.subscribers_count,'订阅',true):'')+metric('star',repo.stargazers_count,'Star')+metric('fork',repo.forks_count,'Fork')+language+'<button type="button" class="card-compare" aria-label="将 '+escape(repo.full_name)+' 加入对比" data-compare="'+escape(repo.full_name)+'">对比</button></div></article>';
}
function empty(title,desc,action='',label='') {
  return '<div class="empty">'+icon('compass')+'<h3>'+escape(title)+'</h3><p>'+escape(desc)+'</p>'+(action?'<button class="btn" data-act="'+action+'">'+label+'</button>':'')+'</div>';
}
const profileSummaries = new Map();
function cacheProfile(profile) {
  const {login,name,bio,location,followers,public_repos}=profile;
  const summary={name,bio,location,followers,public_repos};
  const key=login.toLowerCase();
  profileSummaries.set(key,summary);
  try {localStorage.setItem('atlas-profile-'+key,JSON.stringify(summary));}catch {}
}
function showProfileSummary(login) {
  const panel = $('profileSummary');
  panel.hidden = !login;
  if (!login || panel.dataset.login === login) return;
  panel.dataset.login = login;
  const key = login.toLowerCase();
  function paint(profile) {
    if (panel.dataset.login !== login || panel.hidden) return;
    const avatar = avatarSource(login);
    panel.innerHTML = `<div class="profile-identity"><img src="${avatar}" data-avatar-login="${escape(login)}" width="112" height="112" alt="${escape(login)} 的头像">
      <div class="profile-copy"><strong>${escape(profile?.name || login)}</strong><a href="https://github.com/${encodeURIComponent(login)}" target="_blank" rel="noopener noreferrer">@${escape(login)}</a>
      <p>${escape(profile ? (profile.bio || '暂无个人简介') : '正在读取 GitHub 资料…')}</p>
      ${profile?.location ? '<p>'+escape(profile.location)+'</p>' : ''}
      ${profile && Number.isFinite(profile.followers) ? '<div class="profile-stats">关注者 '+fmt(profile.followers)+' · 公开仓库 '+fmt(profile.public_repos)+'</div>' : ''}</div></div>`;
  }
  let cached = profileSummaries.get(key);
  if(!cached)try {cached=JSON.parse(localStorage.getItem('atlas-profile-'+key)||'null');}catch {}
  if (cached) { paint(cached); return; }
  paint();
  github('/users/' + encodeURIComponent(login)).then(profile=>{
    cacheProfile(profile);
    paint(profile);
  }).catch(error=>{
    paint({bio:'个人简介暂未加载成功。'});
    if(panel.dataset.login!==login||panel.hidden){if(panel.dataset.login===login)delete panel.dataset.login;return;}
    const message=document.createElement('p');
    message.textContent=error.message;
    const retry=document.createElement('button');
    retry.className='btn';
    retry.textContent='重新读取资料';
    retry.onclick=()=>{delete panel.dataset.login;showProfileSummary(login);};
    panel.append(message,retry);
  });
}
function renderAccount() {
  const button=$('account');
  button.lastElementChild.textContent=state.login || '连接 GitHub';
  button.title=state.token?'已连接令牌':state.login?'公开浏览模式 · 点击连接令牌':'连接 GitHub';
  button.setAttribute('aria-label',state.login?state.login+' · '+button.title:button.title);
}
function render() {
  const {section,mode,layout}=state;
  const copy=sections[section];if(!copy)return;
  document.querySelector('#catalogPage > .hero').hidden=section==='recommend';
  $('exploreUpdateNotice').hidden=section!=='daily';
  if(section==='daily')void explore.banner($('exploreUpdateNotice'));
  $('kicker').textContent=copy[0];$('heading').innerHTML=copy[1];$('intro').textContent=copy[2];$('sectionTitle').textContent=copy[3];
  if(section==='rank' && mode!=='watch')$('intro').textContent=mode==='star'?'探索 GitHub 上获得 Star 最多的公开项目。':'按本站公开项目详情页的累计访问次数排名。';
  const scheduled=section==='all'||(section==='rank'&&mode==='watch');
  document.querySelector('.schedule').style.display=scheduled?'flex':'none';
  if($('projectTools').hidden&&$('explorePage').hidden&&!state.detailReturn) document.querySelectorAll('[data-nav]').forEach(el=>{el.classList.toggle('active',el.dataset.nav===(section==='author'?'authors':section));if(el.dataset.nav===(section==='author'?'authors':section))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
  $('filters').innerHTML=(modes[section]||[]).map(([key,type,label])=>'<button data-mode="'+key+'" class="'+(mode===key?'active':'')+'" aria-pressed="'+(mode===key)+'">'+icon(type)+label+'</button>').join('');
  $('filters').style.visibility=modes[section]?'visible':'hidden';
  $('grid').classList.toggle('active',layout==='grid');$('list').classList.toggle('active',layout==='list');
  for(const key of ['grid','list']) $(key).setAttribute('aria-pressed',String(key===layout));
  $('cards').className='cards '+layout;$('cards').setAttribute('aria-busy',String(state.busy));
  renderAccount();
  if(section==='profile'&&state.login)$('heading').textContent=state.login+'的项目';
  if(section==='author')$('heading').textContent=state.author+'的项目';
  showProfileSummary(section==='profile'?state.login:section==='author'?state.author:'');
  const remote=isRemote(section);
  const matches=state.rows.map((repo,index)=>({repo,index})).filter(({repo})=>remote||!state.language||repo.language===state.language);
  const total=state.busy?0:remote?(state.remoteTotal??0):matches.length;
  const size=remote||section==='all'?remotePageSize:pageSize;
  const pages=section==='all'&&state.catalog?Math.min(catalogLastPage,Math.ceil(state.catalog.total/20)):Math.ceil((remote?Math.min(total,1000):total)/size);
  if(!remote&&section!=='all')state.page=Math.max(1,Math.min(state.page,pages));
  const start=(state.page-1)*size;
  $('count').textContent=state.busy?'…':(section==='all'?(state.catalog?.total??total):total).toLocaleString('zh-CN');
  const daily=$('daily-count');
  daily.hidden=section!=='all'||state.catalog?.created==null;
  daily.textContent=daily.hidden?'':'↑'+state.catalog.created.toLocaleString('zh-CN');
  daily.title='上一自然日新建的公开仓库（北京时间）';
  daily.setAttribute('aria-label','昨日新建项目 '+(state.catalog?.created??''));
  const upper=section==='all'?start+matches.length:Math.min(start+size,total);
  $('range').textContent=total?(start+1)+' – '+upper+' / '+(section==='all'?state.catalog.total:total).toLocaleString('zh-CN'):'';
  let notice='';
  if(section==='rank'&&mode==='visit') notice='仅统计本站公开项目的详情访问，已有 '+Object.keys(state.visits).length+' 个项目被打开。';
  if(remote&&total>1000) notice='搜索范围为 GitHub 全站公开仓库。GitHub API 每组条件最多可浏览前 1,000 条结果。';
  if(section==='all'&&state.catalog) {
    notice='按公开仓库索引的 Star 排序，每组最多 1,000 个仓库。统计值来自索引快照。';
    if(state.catalog.fallback)notice='GitHub 请求受限，暂时展示缓存的热门项目。已缓存的页面可继续浏览。';
    if(state.catalog.created==null) notice+=' 昨日新增数暂未同步。';
  }
  $('notice').textContent=notice;$('notice').hidden=!notice;
  const chosen=section==='recommend'?interestState().selected:[];
  $('interestLabels').innerHTML=section==='recommend'?interestsMarkup():'';
  const picking=section==='recommend'&&!chosen.length;
  document.querySelector('.toolbar').hidden=picking;
  document.querySelector('.section-title').hidden=picking;
  const sync=$('sync');
  sync.setAttribute('aria-label',['daily','recommend','authors'].includes(section)?'重新推荐':'同步项目');
  sync.title=sync.getAttribute('aria-label');
  if(!$('syncLabel')) sync.insertAdjacentHTML('beforeend','<span id="syncLabel"></span>');
  $('syncLabel').textContent='';
  sync.classList.toggle('interest-refresh',section==='recommend');
  sync.disabled=section==='recommend'?state.busy:syncing;
  sync.setAttribute('aria-busy',String(section==='recommend'?state.busy:syncing));
  if(picking) {
    $('cards').innerHTML=interestPicker();
    $('pages').replaceChildren();
    return;
  }
  if(state.busy)$('cards').innerHTML=coverSkeleton();
  else if(state.error)$('cards').innerHTML=empty('暂时无法读取项目',state.error,'retry','重新加载');
  else if(section==='profile'&&!state.login)$('cards').innerHTML=empty('连接你的 GitHub 账号','输入用户名即可浏览公开仓库和星标，使用令牌可管理项目。','account','连接 GitHub');
  else if(!matches.length)$('cards').innerHTML=empty(mode==='visit'?'还没有访问记录':'暂无匹配项目',mode==='visit'?'打开公开项目的卡片后，这里会记录访问次数。':'试试其他关键词、语言或时间范围。');
  else {
    const drawn=remote||section==='all'?matches:matches.slice(start,start+size);
    $('cards').innerHTML=drawn.map(({repo,index})=>card(repo,index)).join('');
    hydrateCovers($('cards'),drawn.map(({repo})=>repo));
  }
  const pageBtn=(n,label,disabled=false)=>'<button data-page="'+n+'" '+(disabled?'disabled':'')+' class="'+(label===state.page?'active':'')+'" aria-label="'+(typeof label==='number'?'第 '+n+' 页':label)+'">'+label+'</button>';
  const visible=section==='all'?[...new Set([...Array.from({length:Math.min(11,pages)},(_,i)=>Math.max(1,state.page-5)+i).filter(n=>n<=pages&&!(state.page<=5&&n===11)),pages])].filter(Boolean)
    :Array.from({length:pages},(_,i)=>i+1).filter(n=>pages<=9||n===1||n===pages||Math.abs(n-state.page)<=1);
  $('pages').innerHTML=pages>1?pageBtn(state.page-1,'‹',state.page===1)+visible.map((n,i)=>(i&&n-visible[i-1]>1?'…':'')+pageBtn(n,n)).join('')+pageBtn(state.page+1,'›',state.page===pages):'';
}
function show(html) {
  $('dialogBody').innerHTML=html;
  if(!$('modal').open)$('modal').showModal();
}
function closeModal() {
  $('modal').close();
}
function accountDialog() {
  show('<div class="eyebrow">'+icon('github')+' GITHUB ACCOUNT</div><h2>连接 GitHub</h2><p>输入用户名浏览公开项目。使用个人访问令牌可以 Star、Fork 和查看已授权的私有项目。</p><form id="loginForm"><label class="form-label" for="username">GitHub 用户名</label><input class="field" id="username" autocomplete="off" placeholder="octocat" value="'+escape(state.login)+'"><label class="form-label" for="token">个人访问令牌（可选）</label><input id="token" type="password" class="field" autocomplete="off" placeholder="Personal access token"><p>令牌直接发送至 GitHub，连接时自动识别账号。</p><p class="error" id="loginError" role="alert"></p><div class="actions"><button class="primary" type="submit">连接账号</button>'+(state.login?'<button class="btn" type="button" data-act="logout">断开连接</button>':'')+'</div></form>');
  const remember = document.createElement('label');
  remember.className = 'remember-token';
  remember.innerHTML = '<input id="rememberToken" type="checkbox"> 在当前标签页记住令牌（刷新后可继续使用）';
  $('token').after(remember);
  $('rememberToken').checked = Boolean(sessionStorage.getItem('atlas-tab-token'));
  if(state.login) {
    const connection=document.createElement('p');
    connection.textContent=state.token?'当前已连接令牌。填入新令牌可替换。':'当前为公开浏览模式。输入个人访问令牌后可在本站加星。勾选记住令牌后，刷新可继续使用。';
    $('loginForm').before(connection);
  }
  const tokenLabel = document.querySelector('label[for="token"]');
  $('username').addEventListener('input',()=>{
    if($('username').value.trim().toLowerCase()!==state.login.toLowerCase()) $('token').value='';
  });
  const help = document.createElement('dialog');
  help.className='token-help';
  help.setAttribute('aria-label','创建 GitHub 个人访问令牌');
  help.innerHTML=`<h2>GitHub 个人访问令牌</h2>
    <button type="button" class="close" aria-label="关闭令牌帮助">×</button>
    <p>查看公开仓库和星标，只需输入用户名。</p>
    <div class="token-steps">
      <section>
        <h3>公开仓库 · Star 和 Fork</h3>
        <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer">打开经典令牌设置 ↗</a>
        <ol>
          <li>展开 <strong>Generate new token</strong>，选下方的 <strong>Generate new token (classic)</strong>。</li>
          <li>在 <strong>Note</strong> 填写 RepoAtlas，再设置 <strong>Expiration</strong>（到期时间）。</li>
          <li>在 <strong>Select scopes</strong> 展开 <strong>repo</strong>，仅勾选子项 <code>public_repo</code>。</li>
          <li>点击页面底部的 <strong>Generate token</strong>，复制生成的令牌。</li>
          <li>回到 RepoAtlas，将令牌粘贴到「个人访问令牌」，点击「连接账号」。打开公开项目详情即可尝试 Star 或 Fork。</li>
        </ol>
      </section>
      <section>
        <h3>操作授权范围内的仓库</h3>
        <p>使用细粒度令牌，选择资源所有者和仓库。Star 需要 <strong>Starring</strong> 读写与 <strong>Metadata</strong> 读取。生成后复制令牌回本站连接。</p>
        <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener noreferrer">打开细粒度令牌设置 ↗</a>
      </section>
    </div>
    <details class="token-fork-help"><summary>Fork 需要什么权限？</summary>
      <p>公开仓库可在 GitHub 直接 Fork。通过 API 操作时，细粒度令牌需要 <strong>Contents</strong> 读取，以及 <strong>Repository creation</strong> 或 <strong>Administration</strong> 写入权限。</p>
    </details>`;
  const labelRow = document.createElement('div');
  labelRow.className='token-label-row';
  tokenLabel.before(labelRow);
  const helpButton=document.createElement('button');
  helpButton.type='button';
  helpButton.className='token-question';
  helpButton.textContent='?';
  helpButton.setAttribute('aria-label','查看 GitHub 个人访问令牌创建步骤');
  helpButton.setAttribute('aria-haspopup','dialog');
  labelRow.append(tokenLabel,helpButton);
  $('dialogBody').append(help);
  helpButton.onclick=()=>help.showModal();
  help.querySelector('button').onclick=()=>help.close();

  $('loginForm').onsubmit=async event=>{
    event.preventDefault();const login=$('username').value.trim();
    const token=$('token').value.trim() || (login.toLowerCase()===state.login.toLowerCase()?state.token:'');
    const rememberToken=$('rememberToken').checked;
    if(!token&&!/^[a-z\d-]{1,39}$/i.test(login)){ $('loginError').textContent='请输入有效的 GitHub 用户名或令牌。';return; }
    const submit=event.target.querySelector('[type=submit]');submit.disabled=true;
    try {
      const user=await github(token?'/user':'/users/'+encodeURIComponent(login),{headers:token?{Authorization:'Bearer '+token}:{}});
      if(token && rememberToken) sessionStorage.setItem('atlas-tab-token',token);
      else sessionStorage.removeItem('atlas-tab-token');
      state.token=token;state.login=user.login;sessionStorage.setItem('atlas-public-login',user.login);starCache.clear();liveCache.clear();searchCache.clear();
      cacheProfile(user);
      projectTools.credentialsChanged();
      delete $('profileSummary').dataset.login;
      $('modal').close();
      renderAccount();
      toast(token?'已连接 GitHub 令牌':'正在浏览 '+user.login+' 的公开资料');
      accountRevision++;
      datasets.delete('mine/');
      datasets.delete('stars/');
      if(opened)void detail(opened,false);
      void syncProjects(false,true);
    } catch(error) { if($('loginError'))$('loginError').textContent=error.message; }
    finally {submit.disabled=false;}
  };
}
function detailContent(repo,live=false,issue='') {
  const [owner,name]=repo.full_name.split('/');
  const href='https://github.com/'+repo.full_name;
  const starred=starCache.get(repo.full_name);
  const starLabel=starred===true?'取消 Star':'Star';
  const actions = state.token
    ? '<button class="btn" data-act="star" '+(!live&&starred===undefined?'disabled':'')+'>'+icon('star')+starLabel+'</button><button class="btn" data-act="fork">Fork</button>'
    : '<button class="btn" data-act="account">'+icon('star')+'连接令牌以加星</button><a class="btn" href="'+href+'/fork" target="_blank" rel="noopener">Fork</a>';
  $('repositoryPage').innerHTML=
    '<a class="repo-back" href="#'+escape(state.detailReturn||state.section)+'">← 返回项目列表</a>'+
    '<div class="repo-detail-heading"><div class="owner">'+escape(owner)+'</div><h1 tabindex="-1">'+escape(name)+'</h1><p>'+escape(repo.description||notes[name]||'暂无简介。')+'</p>'+
    '<div class="details">'+metric('star',repo.stargazers_count,'Star',true)+metric('eye',repo.subscribers_count,'订阅')+metric('fork',repo.forks_count,'Fork')+'</div>'+
    '<div class="actions">'+cloneMenu(repo)+actions+'<button class="btn" data-compare="'+escape(repo.full_name)+'">加入对比</button>'+
    (repo.private===false?'<a class="btn" href="#trends/'+escape(repo.full_name)+'">项目趋势</a>':'')+
    '<a class="btn" href="#migration/'+escape(repo.full_name)+'">寻找替代项目</a>'+
    '<a class="btn" href="'+href+'" target="_blank" rel="noopener">GitHub 仓库 '+icon('external')+'</a></div>'+
    '<p id="detailStatus" role="status">'+escape(issue || (live?'':'正在读取最新仓库数据…'))+'</p></div>'+
    (live?repositoryWorkspace(repo):'');
  if(live) {
    loadRepositoryWorkspace($('repositoryPage'),repo,(endpoint,options={})=>github(endpoint,options).catch(error=>{
      if(state.token && repo.private===false && [403,404].includes(error.status)) {
        return github(endpoint,{...options,headers:{Accept:options.accept||'application/vnd.github+json'}});
      }
      throw error;
    }));
  }
}
async function detail(name,register=true) {
  const navigating=opened!==name;
  const id=++detailId;opened=name;
  $('catalogPage').hidden=true;
  $('repositoryPage').hidden=false;
  document.title=name+' · '+siteTitle;
  const indexed=state.snapshot?.items.find(repo=>repo.full_name.toLowerCase()===name.toLowerCase());
  const cached=liveCache.get(name.toLowerCase()) || indexed || {full_name:name};
  const knownPublic=cached.private===false || (cached.private!==true && (indexed || cached.category));
  const record = async fullName => {
    try {
      const visits=await readData('/api/visits?repo='+encodeURIComponent(fullName),{method:'POST'});
      const key=fullName.toLowerCase();
      state.recentVisits[key]=Math.max(state.recentVisits[key]||0,visits[key]||0);
      if(state.section==='rank'&&state.mode==='visit')showDataset();
    } catch {}
  };
  if(register && knownPublic) void record(cached.full_name);
  detailContent(cached);
  if(navigating) {
    window.scrollTo(0,0);
    $('repositoryPage').querySelector('h1').focus({preventScroll:true});
  }
  try {
    const repo=await github('/repos/'+name).catch(error=>{
      if(state.token && (error.status===403 || error.status===404)) {
        return github('/repos/'+name,{headers:{Accept:'application/vnd.github+json'}});
      }
      throw error;
    });
    if(register && !knownPublic && repo.visibility==='public') void record(repo.full_name);
    if(id!==detailId||!opened)return;
    liveCache.set(name.toLowerCase(),repo);
    let issue='';
    if(state.token) {
      try {await github('/user/starred/'+name);starCache.set(repo.full_name,true);}
      catch(error){
        if(error.status===404)starCache.set(repo.full_name,false);
        else issue=error.status===403
          ? 'GitHub 拒绝读取星标状态。仍可尝试 Star，或前往 GitHub 仓库操作。'
          : '暂时无法读取星标状态。'+error.message;
      }
    }
    if(id===detailId && opened)detailContent(repo,true,issue);
  } catch(error){if(id===detailId && opened)detailContent(cached,false,'实时详情暂不可用。'+error.message);}
}
async function mutate(action,button) {
  const name=opened,repo=liveCache.get(name.toLowerCase());if(!repo||!state.token)return;
  const starred=starCache.get(repo.full_name);
  button.disabled=true;
  try {
    if(action==='star'){
      await github('/user/starred/'+name,{method:starred?'DELETE':'PUT'});
      starCache.set(repo.full_name,!starred);
      if(typeof starred==='boolean' && Number.isFinite(repo.stargazers_count))repo.stargazers_count+=starred?-1:1;
      if(opened===name && button.isConnected) {
        button.innerHTML=icon('star')+(starred?'Star':'取消 Star');
        const starCount=$('repositoryPage').querySelector('.metric.main');
        if(starCount) starCount.outerHTML=metric('star',repo.stargazers_count,'Star',true);
        $('detailStatus').textContent='';
      }
      const savedStars=datasets.get('stars/');
      if(savedStars?.rows) savedStars.rows=starred?savedStars.rows.filter(item=>item.full_name!==repo.full_name):[repo,...savedStars.rows.filter(item=>item.full_name!==repo.full_name)];
      toast(starred?'已取消 Star':'已添加 Star');if(state.section==='profile'&&state.mode==='stars')showDataset();
    } else {
      const fork=await github('/repos/'+name+'/forks',{method:'POST'});
      if(opened===name)$('detailStatus').innerHTML='已提交 Fork。 <a href="https://github.com/'+escape(fork.full_name)+'" target="_blank" rel="noopener">查看 '+escape(fork.full_name)+' ↗</a>';
    }
  } catch(error){
    if(opened===name && $('detailStatus')) {
      const status=$('detailStatus');
      if(action==='star' && error.status===403 && /resource not accessible/i.test(error.message)) {
        const publicOutsideOwner=repo.private===false && name.split('/')[0].toLowerCase()!==state.login.toLowerCase();
        status.textContent=publicOutsideOwner && state.token.startsWith('github_pat_')
          ? '细粒度令牌可能未覆盖这个公开仓库。可改用勾选 public_repo 的经典令牌，或'
          : '当前令牌无法对这个仓库执行 Star。可检查令牌的权限和仓库范围，或';
        const link=document.createElement('a');
        link.href='https://github.com/'+name;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent='前往 GitHub 操作 ↗';
        status.append(' ',link);
      } else status.textContent=error.message;
    }
  }
  finally {button.disabled=false;}
}
async function route() {
  document.title=siteTitle;
  renderAccount();
  for(const dropdown of navDropdowns)dropdown.open=false;
  const currentHash=location.hash;
  const [requested,kind,owner,name]=location.hash.slice(1).split('/');
  const leavingExplore=!$('explorePage').hidden||Boolean(state.detailReturn);
  if(exploreSections.has(requested)) {
    projectTools.close();
    explore.close();
    loadId++;detailId++;opened='';
    $('catalogPage').hidden=true;
    $('repositoryPage').hidden=true;
    $('repositoryPage').replaceChildren();
    document.querySelectorAll('[data-nav]').forEach(link=>{
      const active=link.dataset.nav===requested;
      link.classList.toggle('active',active);
      if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
    const parts=currentHash.slice(1).split('/');
    const repo=parts.slice(3).join('/');
    state.detailReturn='';
    renderAccount();
    if(owner==='repo'&&repositoryPattern.test(repo)) {
      state.detailReturn=requested+'/'+kind;
      void detail(repo);
    } else {
      document.title=({releases:'最新发布',topics:'专题',collections:'精选集'})[requested]+' · '+siteTitle;
      explore.open(requested,kind);
    }
    return;
  }
  explore.close();
  state.detailReturn='';
  if(toolSections.has(requested)) {
    opened='';detailId++;loadId++;
    $('catalogPage').hidden=true;
    $('repositoryPage').hidden=true;
    $('repositoryPage').replaceChildren();
    document.querySelectorAll('[data-nav]').forEach(link=>{
      const active=link.dataset.nav===requested;
      link.classList.toggle('active',active);
      if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
    projectTools.open(requested,kind+'/'+owner);
    return;
  }
  const leavingTools=!$('projectTools').hidden;
  if(leavingTools || leavingExplore) {
    projectTools.close();
    $('catalogPage').hidden=false;
  }
  const section=Object.hasOwn(sections,requested)?requested:'daily';
  $('catalogPage').dataset.section=section;
  $('catalogPage').classList.toggle('specialized-catalog',section==='recommend');
  const author=section==='author'&&/^[a-z0-9-]{1,39}$/i.test(kind||'')?kind:'';
  const authorChanged=state.author!==author;
  state.author=author;
  const repo=kind==='repo'&&repositoryPattern.test(owner+'/'+name)&&owner&&name?owner+'/'+name:'';
  if(!repo && opened) {
    opened='';detailId++;
    $('repositoryPage').hidden=true;
    $('repositoryPage').replaceChildren();
    $('catalogPage').hidden=false;
    if(state.section==='rank'&&state.mode==='visit')void loadRows();
  }
  if(leavingTools || leavingExplore || state.section!==section || (section==='author'&&authorChanged)) {
    state.section=section;state.mode=modes[section]?.[0][0]||'';state.page=1;state.language='';
    if(section==='find'&&state.search.startsWith('@'))state.mode='users';
    if(section!=='find'){state.search='';$('search').value='';}
    window.scrollTo(0,0);await loadRows();
  }
  if(repo && location.hash===currentHash && opened!==repo)void detail(repo);
}
document.addEventListener('click',event=>{
  for(const dropdown of navDropdowns) {
    if(dropdown.open && (!dropdown.contains(event.target)||event.target.closest('.nav-more-panel a'))) dropdown.open=false;
  }
  const clone=document.querySelector('.repo-clone[open]');
  if(clone&&!clone.contains(event.target))clone.open=false;
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.compare){projectTools.add(button.dataset.compare);return;}
  if(button.dataset.interest) {
    const draft=toggleDraft(button.dataset.interest);
    button.setAttribute('aria-pressed',String(draft.includes(button.dataset.interest)));
    $('interest-picked').textContent=draft.length?'已选 '+draft.length+' 种类型':'尚未选择';
    $('interest-go').disabled=!draft.length;
    return;
  }
  if(button.id==='interest-go'||button.dataset.interestRemove||button.hasAttribute('data-interest-clear')) {
    if(button.id==='interest-go')commitDraft();
    else if(button.dataset.interestRemove)removeInterest(button.dataset.interestRemove);
    else clearInterests();
    state.page=1;state.language='';
    void refreshInterests();
    return;
  }
  if(button.dataset.mode && button.dataset.mode!==state.mode){state.mode=button.dataset.mode;state.language='';state.page=1;void loadRows();}
  if(button.dataset.page){
    state.page=+button.dataset.page;
    if(isRemote(state.section)||state.section==='all')void loadRows();else render();
    requestAnimationFrame(()=>{
      const target=document.querySelector('.section-title');
      const header=document.querySelector('header');
      const top=window.scrollY+target.getBoundingClientRect().top-header.getBoundingClientRect().height-16;
      window.scrollTo({top:Math.max(0,top),behavior:'instant'});
    });
  }
  if(button.id==='grid'||button.id==='list'){state.layout=button.id;localStorage.setItem('atlas-view',state.layout);render();}
  const action=button.dataset.act||button.id;
  if(state.section==='daily'&&action==='sync'&&datasets.get('daily/')?.picks) {
    const entry=datasets.get('daily/');
    dailyRound++;
    entry.rows=drawDaily(entry.picks);
    state.page=1;
    state.language='';
    showDataset();
    return;
  }
  if(state.section==='recommend'&&(action==='sync'||action==='retry')) {
    state.page=1;state.language='';
    void refreshInterests(action==='sync');
    return;
  }
  if(action==='account'){detailId++;accountDialog();}
  if(action==='close')closeModal();
  if(action==='clone-method') {
    const menu=button.closest('.repo-clone-box');
    for(const method of menu.querySelectorAll('[data-act="clone-method"]')) {
      method.setAttribute('aria-pressed', String(method===button));
    }
    menu.querySelector('input').value=button.dataset.command;
    menu.querySelector('.repo-clone-tip').textContent=button.dataset.tip;
    menu.querySelector('.repo-copy-status').textContent='';
  }
  if(action==='copy-clone') {
    const menu=button.closest('.repo-clone-box');
    const field=menu.querySelector('input');
    const status=menu.querySelector('.repo-copy-status');
    Promise.resolve().then(()=>navigator.clipboard.writeText(field.value)).then(()=>{status.textContent='已复制克隆命令。';}).catch(()=>{field.select();status.textContent='命令已选中，请手动复制。';});
  }
  if(action==='sync'&&state.section==='authors') {
    authorBatch++;state.page=1;void loadRows();return;
  }
  if(action==='sync'||(action==='retry'&&!['find','authors','author'].includes(state.section))) {
    if(action==='sync')catalogBatches.clear();
    void syncProjects(true);
  }
  if(action==='retry'&&(['find','authors','author'].includes(state.section)||(state.section==='all'&&state.catalog)))void loadRows();
  if(action==='star'||action==='fork')void mutate(action,button);
  if(action==='logout'){accountRevision++;datasets.delete('mine/');datasets.delete('stars/');state.token='';state.login='';projectTools.credentialsChanged();starCache.clear();liveCache.clear();searchCache.clear();sessionStorage.removeItem('atlas-public-login');sessionStorage.removeItem('atlas-tab-token');$('modal').close();void loadRows();if(opened)void detail(opened,false);}
  if(action==='source')show('<div class="eyebrow">'+icon('chart')+' DATA SOURCE</div><h2>榜单数据说明</h2><p>订阅榜按 GitHub 的 subscribers_count（Watch）排序，展示索引范围内的前 100 个仓库。候选来自 ClickHouse 公开仓库数据集与 GitHub 高 Star 项目搜索。GitHub 未提供按订阅数检索全部仓库的接口。</p><p>服务每天北京时间 00:00 重新采集。遇到 API 限额时，保留可用的上次记录或归档值。</p><p>最近生成于 '+escape(state.snapshot?.generated_at ? new Date(state.snapshot.generated_at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}) : '—')+'。本次索引 '+(state.snapshot?.candidates??'—')+' 个候选，实时核验 '+(state.snapshot?.verified??'—')+' 个。</p><p>关注榜按 GitHub Star 总数排序。访问榜统计本站详情页访问次数。最新项目按北京时间筛选创建日期，展示 GitHub 搜索返回的最多 100 条记录。</p>');
});
for(const dropdown of navDropdowns) {
  const panel=dropdown.querySelector('.nav-more-panel');
  function fitDropdown() {
    if(!dropdown.open)return;
    const available=document.documentElement.clientWidth-dropdown.getBoundingClientRect().left-8;
    panel.style.setProperty('--nav-panel-shift',Math.min(0,available-panel.offsetWidth)+'px');
  }
  dropdown.addEventListener('toggle',fitDropdown);
  window.addEventListener('resize',fitDropdown);
  dropdown.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&dropdown.open) {
      dropdown.open=false;
      dropdown.querySelector('summary').focus();
    }
  });
}
$('modal').addEventListener('cancel',event=>{event.preventDefault();closeModal();});
$('modal').addEventListener('click',event=>{if(event.target===$('modal')){const rect=$('modal').getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeModal();}});
$('language').onchange=()=>{state.language=$('language').value;state.page=1;if(isRemote(state.section))void loadRows();else render();};
let searchTimer;
let previousSection='daily';
function runSearch() {
  const query=$('search').value.trim();
  if(!query) {
    if(state.section==='find')location.hash=previousSection;
    return;
  }
  state.search=query;
  state.page=1;
  state.language='';
  if(location.hash==='#find') {if(query.startsWith('@'))state.mode='users';void loadRows();}
  else {previousSection=state.section||'daily';location.hash='find';}
}
$('search').oninput=()=>{
  clearTimeout(searchTimer);
  if(state.section==='find')loadId++;
  searchTimer=setTimeout(runSearch,450);
};
document.addEventListener('input',event=>{
  if(event.target.id==='interest-search')filterInterestChoices(event.target.value);
});
$('searchForm').onsubmit=event=>{
  event.preventDefault();
  clearTimeout(searchTimer);
  runSearch();
};
document.addEventListener('keydown',event=>{if(event.key==='/'&&!$('modal').open&&!['INPUT','SELECT','TEXTAREA'].includes(event.target.tagName)){event.preventDefault();$('search').focus();}});
window.addEventListener('hashchange',()=>{
  void route();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const page=document.querySelector('main:not([hidden])');
  page?.getAnimations().filter(animation=>animation.id==='page-enter').forEach(animation=>animation.cancel());
  const animation=page?.animate([{opacity:.72,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:240,easing:'cubic-bezier(.2,.7,.3,1)'});
  if(animation)animation.id='page-enter';
});
const savedTheme=localStorage.getItem('atlas-theme');
let themeMode=savedTheme==='sun'?'sun':'moon';
if(savedTheme==='auto')localStorage.setItem('atlas-theme',themeMode);
function applyTheme() {
  const dark=themeMode==='moon';
  document.documentElement.dataset.theme=dark?'dark':'light';
  const theme=$('theme');
  theme.innerHTML=icon(themeMode);
  theme.title=dark?'当前为黑色主题，点击切换为白色':'当前为白色主题，点击切换为黑色';
  theme.setAttribute('aria-label',theme.title);
}
$('theme').onclick=()=>{
  themeMode=themeMode==='moon'?'sun':'moon';
  localStorage.setItem('atlas-theme',themeMode);
  applyTheme();
};
applyTheme();
function syncIfDayChanged() {
  if(lastSyncDay!==dailyStamp()) void syncProjects();
}
setInterval(syncIfDayChanged, 1000);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden) syncIfDayChanged();
});
function refreshInterests(next=false) {
  const cached=[...liveCache.values(),...(datasets.get('daily/')?.picks.items||[]),...(state.snapshot?.items||[])];
  return recommendInterests(github,()=>{if(state.section==='recommend')showDataset();},next,cached);
}
initializeInterests();
void syncProjects();
void route();
if(interestState().selected.length)void refreshInterests();
