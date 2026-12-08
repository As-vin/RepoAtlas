const cache = new Map();
let observer;

export function coverSkeleton() {
  return '<div class="visually-hidden" role="status">正在加载项目</div>' +
    '<div class="card skeleton-card" aria-hidden="true"><span></span><i></i><i></i></div>'.repeat(9);
}

async function findCover(repo) {
  const key = repo.full_name.toLowerCase();
  const stored=cache.get(key);
  if (stored && stored.expires>Date.now()) return stored.promise;
  const lookup = (async () => {
    const base = 'https://raw.githubusercontent.com/' + repo.full_name + '/HEAD/';
    let readme='', readmeBase=base;
    for(const filename of ['README.md','readme.md','README.MD','README.rst','.github/README.md']) {
      const response = await fetch(base + filename, {signal: AbortSignal.timeout(12000)});
      if(response.status===404)continue;
      if(!response.ok)throw new Error('README '+response.status);
      readme=await response.text();
      readmeBase=new URL('.',base+filename).href;
      break;
    }
    const images = [...readme.matchAll(/!\[[^\]]*\]\(\s*<?([^\s)>]+)>?[^)]*\)|<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)]
      .map(image=>image[1]||image[2]);
    const references=new Map([...readme.matchAll(/^\s*\[([^\]]+)\]:\s*<?([^\s>]+)/gm)].map(match=>[match[1].toLowerCase(),match[2]]));
    for(const image of readme.matchAll(/!\[([^\]]*)\]\[([^\]]*)\]/g)) {
      const src=references.get((image[2]||image[1]).toLowerCase());
      if(src)images.push(src);
    }
    for (const image of images.slice(0,16)) {
      try {
        let url = new URL(image.replaceAll('&amp;','&'), readmeBase);
        if(url.hostname==='github.com' && /^\/[^/]+\/[^/]+\/(blob|raw)\//.test(url.pathname)) {
          url=new URL('https://raw.githubusercontent.com/'+url.pathname.slice(1).replace(/\/(blob|raw)\//,'/'));
        }
        if (url.protocol !== 'https:' || url.username || url.password ||
          /(?:shields\.io|badgen\.net|\/badge|badge\.|tracking)/i.test(url.hostname+url.pathname)) continue;
        const loaded = new Image();
        loaded.referrerPolicy = 'no-referrer';
        loaded.alt = '';
        loaded.className = 'project-cover';
        loaded.src = url.href;
        let timer;
        try {
          await Promise.race([loaded.decode(), new Promise((_,reject)=>{timer=setTimeout(reject,10000);})]);
        } finally {clearTimeout(timer);}
        if (loaded.naturalWidth >= 220 && loaded.naturalHeight >= 95) return loaded;
      } catch {}
    }
    return null;
  })().catch(()=>null);
  if(cache.size>=240) cache.delete(cache.keys().next().value);
  const entry={promise:lookup,expires:Date.now()+300000};
  cache.set(key,entry);
  void lookup.then(image=>{entry.expires=Date.now()+(image?86400000:30000);});
  return lookup;
}

export function hydrateCovers(container, repos) {
  observer?.disconnect();
  const cards = [...container.querySelectorAll('.card')];
  const unveil = async card => {
    const repo = repos[cards.indexOf(card)];
    const cover = card.querySelector('.cover-wrap');
    if (!cover) return;
    if(repo.private===true) return;
    cover.classList.add('cover-pending');
    const image = await findCover(repo);
    if (!cover.isConnected) return;
    if (image) cover.append(image.cloneNode());
    cover.classList.remove('cover-pending');
  };
  const columns = getComputedStyle(container).gridTemplateColumns.split(' ').length;
  const immediate = container.classList.contains('list') ? 3 : Math.max(1,columns)*3;
  observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if(!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      void unveil(entry.target);
    }
  },{rootMargin:'100px'});
  cards.forEach((card,index)=>index<immediate?void unveil(card):observer.observe(card));
}
