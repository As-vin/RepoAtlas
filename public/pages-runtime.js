// Installed only by the GitHub Pages build; the Node deployment keeps native APIs.
(() => {
  const nativeFetch=window.fetch.bind(window);
  const base=new URL('.',document.currentScript.src);
  window.repoAtlasAvatarSource=login=>new URL('images/avatars/'+encodeURIComponent(login.toLowerCase())+'.png',base).href;
  window.fetch=(input,options={})=>{
    if(typeof input!=='string'||!input.startsWith('/'))return nativeFetch(input,options);
    const url=new URL(input,location.origin);
    if(url.pathname.startsWith('/api/')) {
      let path;
      switch(url.pathname) {
        case '/api/catalog':path='data/catalog.json';break;
        case '/api/explore-updates':path=url.searchParams.has('date')?'data/history/'+encodeURIComponent(url.searchParams.get('date'))+'.json':'data/explore-updates.json';break;
        case '/api/releases':path='data/releases/'+encodeURIComponent(url.searchParams.get('period')||'today')+'.json';break;
        case '/api/visits': {
          const repo=url.searchParams.get('repo');
          const visits=JSON.parse(localStorage.getItem('atlas-pages-visits')||'{}');
          if(options.method==='POST'&&repo){visits[repo.toLowerCase()]=(visits[repo.toLowerCase()]||0)+1;localStorage.setItem('atlas-pages-visits',JSON.stringify(visits));}
          return Promise.resolve(new Response(JSON.stringify(visits),{headers:{'Content-Type':'application/json'}}));
        }
        case '/api/public-feed':return Promise.resolve(new Response('Persistent pagination requires the Node backend',{status:503}));
        default:return Promise.resolve(new Response('This endpoint requires the Node backend',{status:503}));
      }
      return nativeFetch(new URL(path,base),{...options,method:'GET'});
    }
    return nativeFetch(new URL(input.slice(1),base),options);
  };
  // JS-created banner images also need the repository base path.
  new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1){
      const images=[...(node.matches('img')?[node]:[]),...node.querySelectorAll('img')];
      for(const img of images){const src=img.getAttribute('src');if(src?.startsWith('/images/'))img.src=new URL(src.slice(1),base);}
    }
  }).observe(document.documentElement,{childList:true,subtree:true});
})();
