import { icon } from './art.js';

const external = 'target="_blank" rel="noopener noreferrer"';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const path = value => value.split('/').map(encodeURIComponent).join('/');
function safeUrl(value, base) {
  if (!value) return '';
  try {
    const url = new URL(value, base);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
function link(url, label, className = '') {
  return '<a class="'+className+'" href="'+escape(url)+'" '+external+'>'+escape(label)+'</a>';
}
const loading = '<p class="repo-message" role="status">正在从 GitHub 读取…</p>';

export function repositoryWorkspace(repo) {
  const name = repo.full_name;
  const url = 'https://github.com/' + name;
  const branch = repo.default_branch;
  const homepage = safeUrl(repo.homepage?.trim(), url + '/');
  const topics = (repo.topics || []).map(topic => '<span>'+escape(topic)+'</span>').join('');
  const license = repo.license?.name;
  return `<div class="repo-workspace">
    <div class="repo-main">
      <section class="repo-panel">
        <div class="repo-panel-head"><h3>${icon('folder')} 文件目录</h3><span class="repo-chip" title="默认分支">${escape(branch || '默认分支')}</span></div>
        <div data-repo-part="files">${loading}</div>
      </section>
      <section class="repo-panel">
        <div class="repo-panel-head"><h3>${icon('book')} README</h3>${link(url+'#readme','在 GitHub 查看 ↗')}</div>
        <div class="repo-readme" data-repo-part="readme">${loading}</div>
      </section>
    </div>
    <aside class="repo-aside" aria-label="仓库信息">
      <section class="repo-panel repo-facts"><h3>关于项目</h3>
        ${homepage ? link(homepage, new URL(homepage).host+' ↗') : ''}
        ${topics ? '<div class="topics">'+topics+'</div>' : ''}
        <dl class="meta">
          <dt>可见性</dt><dd>${escape(({private:'私有', internal:'内部', public:'公开'})[repo.visibility] || (repo.private?'私有':'公开'))}</dd>
          <dt>许可证</dt><dd>${license ? link(url+'/blob/HEAD/LICENSE',license) : '未标注'}</dd>
          <dt>最后推送</dt><dd>${repo.pushed_at ? new Date(repo.pushed_at).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}) : '—'}</dd>
        </dl>
        ${link(url+'/branches','分支')}${link(url+'/tags','标签')}${link(url+'/security/policy','安全策略')}${repo.has_issues ? link(url+'/issues','Issues') : ''}
      </section>
      <section class="repo-panel repo-facts"><h3>最新版本</h3><div data-repo-part="release">${loading}</div>${link(url+'/releases','全部版本 ↗')}</section>
      <section class="repo-panel repo-facts"><h3>贡献者</h3><div data-repo-part="contributors">${loading}</div>${link(url+'/graphs/contributors','查看贡献记录 ↗')}</section>
      <section class="repo-panel repo-facts"><h3>语言分布</h3><div data-repo-part="languages">${loading}</div></section>
    </aside>
  </div>`;
}

export function cloneMenu(repo) {
  if (!repo.default_branch) return '';
  const url = 'https://github.com/' + repo.full_name;
  const methods = [
    ['HTTPS', 'git clone ' + url + '.git', '使用 Git 通过 HTTPS 克隆。'],
    ['SSH', 'git clone git@github.com:' + repo.full_name + '.git', '需要先在 GitHub 配置 SSH 密钥。'],
    ['GitHub CLI', 'gh repo clone ' + repo.full_name, '需要安装 GitHub CLI，并运行 gh auth login。']
  ];
  return `<details class="repo-clone"><summary class="primary">${icon('code')} 克隆 / 下载</summary>
    <div class="repo-clone-box">
      <div class="repo-clone-options" role="group" aria-label="克隆方式">
        ${methods.map(([label,command,tip],index)=>`<button type="button" data-act="clone-method" data-command="${escape(command)}" data-tip="${escape(tip)}" aria-pressed="${index===0}">${label}</button>`).join('')}
      </div>
      <label>克隆命令<input class="field" readonly value="${escape(methods[0][1])}"></label>
      <p class="repo-clone-tip">${methods[0][2]}</p>
      <button type="button" class="btn" data-act="copy-clone">复制命令</button>
      ${link(url+'/archive/refs/heads/'+path(repo.default_branch)+'.zip','下载 ZIP','btn')}
      <p class="repo-copy-status" role="status"></p>
    </div>
  </details>`;
}

// Rebuild the rendered README using only inert formatting and safe links.
function readmeFragment(html, repo) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const allowed = new Set('a abbr b blockquote br caption code dd del details div dl dt em h1 h2 h3 h4 h5 h6 hr i img kbd li ol p pre s samp span strong sub summary sup table tbody td th thead tr ul'.split(' '));
  const blocked = new Set(['script','style','iframe','object','embed','svg','math','template','form']);
  const fragment = document.createDocumentFragment();
  const base = 'https://github.com/'+repo.full_name+'/blob/HEAD/';
  function append(parent, node) {
    if (node.nodeType === Node.TEXT_NODE) { parent.append(node.textContent); return; }
    if (node.nodeType !== Node.ELEMENT_NODE || blocked.has(node.localName)) return;
    const tag = node.localName;
    const child = allowed.has(tag) ? document.createElement(tag) : parent;
    if (tag === 'a') {
      const href = safeUrl(node.getAttribute('href'),base);
      if (href) Object.assign(child,{href,target:'_blank',rel:'noopener noreferrer'});
    }
    if (tag === 'img') {
      const rawBase = 'https://raw.githubusercontent.com/'+repo.full_name+'/'+path(repo.default_branch)+'/';
      const src = safeUrl(node.getAttribute('src'),rawBase);
      if (!src) return;
      Object.assign(child,{src,alt:node.getAttribute('alt') || '',loading:'lazy',referrerPolicy:'no-referrer'});
    }
    if (child !== parent) parent.append(child);
    for (const item of node.childNodes) append(child,item);
  }
  for (const node of template.content.childNodes) append(fragment,node);
  return fragment;
}

export function loadRepositoryWorkspace(root, repo, request) {
  const endpoint = '/repos/' + repo.full_name;
  const url = 'https://github.com/' + repo.full_name;
  const message = value => '<p class="repo-message">'+escape(value)+'</p>';
  function fill(part, requestPath, render, empty, options) {
    const section = root.querySelector('[data-repo-part="'+part+'"]');
    return request(endpoint+requestPath,options).then(data=>{
      if (!section.isConnected) return;
      const content = render(data);
      if (typeof content === 'string') section.innerHTML = content || message(empty);
      else section.replaceChildren(content);
    }).catch(error=>{
      if (section.isConnected) section.innerHTML = message(error.status===404 || error.status===409 ? empty : '暂时无法加载，请在 GitHub 查看。');
    });
  }
  fill('files','/contents',items=>{
    if (!Array.isArray(items) || !items.length) return '';
    const sorted = [...items].sort((a,b)=>(b.type==='dir')-(a.type==='dir') || a.name.localeCompare(b.name));
    const rows = entries => entries.map(item=>{
      const folder = item.type==='dir';
      return '<li>'+icon(folder?'folder':'file')+link(url+'/'+(folder?'tree':'blob')+'/HEAD/'+path(item.path),item.name)+'</li>';
    }).join('');
    return '<ul class="repo-files">'+rows(sorted.slice(0,16))+'</ul>'+
      (sorted.length>16 ? '<details class="repo-more"><summary>显示其余 '+(sorted.length-16)+' 项</summary><ul class="repo-files">'+rows(sorted.slice(16))+'</ul></details>' : '');
  },'仓库没有可显示的文件。');
  fill('readme','/readme',html=>readmeFragment(html,repo),'仓库没有 README。',{accept:'application/vnd.github.html+json',asText:true});
  fill('release','/releases/latest',release=>{
    const releaseUrl=safeUrl(release.html_url,url) || url+'/releases';
    const published=release.published_at ? new Date(release.published_at).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}) : '';
    return '<p>'+link(releaseUrl,release.name || release.tag_name)+' <small>'+escape(published)+'</small></p>';
  },'暂无正式发布版本。');
  fill('contributors','/contributors?per_page=8',people=>people.length
    ? '<div class="repo-avatars">'+people.map(person=>{
      const avatar=safeUrl(person.avatar_url,url);
      return '<a href="https://github.com/'+encodeURIComponent(person.login)+'" title="'+escape(person.login)+'" '+external+'>'+
        (avatar?'<img src="'+escape(avatar)+'" alt="'+escape(person.login)+'" loading="lazy" referrerpolicy="no-referrer">':escape(person.login))+'</a>';
    }).join('')+'</div>':'','暂无贡献者数据。');
  fill('languages','/languages',languages=>{
    const entries=Object.entries(languages).filter(([,bytes])=>Number.isFinite(bytes)&&bytes>0).sort((a,b)=>b[1]-a[1]);
    const total=entries.reduce((sum,[,bytes])=>sum+bytes,0);
    if (!total) return '';
    const shown=entries.slice(0,6);
    if (entries.length>6) shown.push(['其他',entries.slice(6).reduce((sum,[,bytes])=>sum+bytes,0)]);
    const colors=['#3b82f6','#16a181','#d49627','#a56cd7','#ed7774','#569cae','#89939f'];
    const segments=shown.map(([name,bytes],i)=>({name,color:colors[i],percent:bytes/total*100}));
    return '<div class="repo-language-bar" aria-hidden="true">'+segments.map(item=>
      '<span style="flex:'+item.percent+';background:'+item.color+'"></span>').join('')+'</div><ul class="repo-language-list">'+segments.map(item=>
      '<li><i style="background:'+item.color+'"></i>'+escape(item.name)+' <small>'+item.percent.toFixed(1)+'%</small></li>').join('')+'</ul>';
  },'暂无语言统计。');
}
