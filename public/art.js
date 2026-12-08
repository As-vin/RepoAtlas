const paths = {
  file:'<path d="M6 3h8l4 4v14H6zM14 3v5h4"/>',
  sync:'<path d="M20 7v5h-5M4 17v-5h5M5 9a8 8 0 0 1 13-4l2 3M19 15a8 8 0 0 1-13 4l-2-3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  moon:'<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z"/>',
  auto:'<path d="M12 2v20M12 8a4 4 0 0 0 0 8M4 12H2m4-6L4.5 4.5M6 18l-1.5 1.5M15 4a8 8 0 1 1 0 16 8 8 0 0 0 0-16Z"/>',
  chart:'<path d="M4 20h16M6 16v-5m6 5V4m6 12V8"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.6 5.4L8 16l2.6-5.4z"/>',
  users:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m1-16a3 3 0 0 1 0 6m5 10v-2a4 4 0 0 0-3-4"/>',
  ellipsis:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  github:'<path fill="currentColor" stroke="none" d="M12 .9a11.1 11.1 0 0 0-3.5 21.64c.55.1.76-.24.76-.54v-2.08c-3.1.68-3.75-1.32-3.75-1.32-.51-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.7 1.15 1.7 1.15.99 1.7 2.6 1.21 3.24.93.11-.72.39-1.21.71-1.49-2.48-.28-5.08-1.24-5.08-5.51 0-1.22.44-2.21 1.15-2.99-.11-.28-.5-1.42.11-2.96 0 0 .94-.3 3.06 1.14a10.7 10.7 0 0 1 5.57 0c2.12-1.44 3.06-1.14 3.06-1.14.61 1.54.22 2.68.11 2.96.72.78 1.14 1.77 1.14 2.99 0 4.28-2.61 5.22-5.1 5.5.4.35.76 1.03.76 2.08V22c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9z"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  down:'<path d="m7 10 5 5 5-5"/>', code:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
  pulse:'<path d="M2 13h5l3-8 4 15 3-8h5"/>', fork:'<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="12" cy="19" r="2.5"/><path d="M6 8v1c0 3 6 2 6 6v1m6-8v1c0 3-6 2-6 6"/>',
  arrow:'<path d="M5 12h13m-5-5 5 5-5 5"/>', external:'<path d="M8 5h11v11m0-11L5 19"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>', book:'<path d="M4 4h6l2 2 2-2h6v14h-6l-2 2-2-2H4z"/>',
  bell:'<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zm5 3h4"/>', lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
};
export function icon(name) {
  return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name] || '')+'</svg>';
}

export function drawLandscape() {
  const canvas = document.getElementById('landscape');
  const ctx = canvas.getContext('2d');
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = width * ratio; canvas.height = height * ratio;
  ctx.scale(ratio * width / 720, ratio * height / 240);
  const peaks = [[.50,.48,105,.015,.047],[.7,.32,79,.012,.028],[.31,.5,56,.016,.04],[.87,.46,52,.014,.03]];
  function point(horizontal, depth) {
    let altitude = 0;
    for (const [left, back, size, spread, length] of peaks) {
      altitude += size * Math.exp(-((horizontal-left)**2/spread+(depth-back)**2/length));
    }
    altitude *= 1 + .13*Math.sin(horizontal*39+depth*7) + .09*Math.sin(horizontal*57-depth*13);
    altitude += 3*Math.sin(horizontal*40+depth*15)*Math.sin(Math.PI*depth);
    return [(horizontal*650+depth*125)-20, 119+depth*110-horizontal*26-altitude];
  }
  function line(first,second,color) {
    ctx.beginPath();ctx.moveTo(...first);ctx.lineTo(...second);ctx.strokeStyle=color;ctx.lineWidth=.75;ctx.stroke();
  }
  for(let col=0;col<30;col++) for(let row=0;row<11;row++) {
    ctx.fillStyle='rgba(105,207,170,.22)';ctx.fillRect(col*26+5,row*24+6,1,1);
  }
  for(let row=0;row<=40;row++){
    const depth=row/40;
    const ridge=Array.from({length:95},(_,column)=>point(column/94,depth));
    ctx.beginPath();ctx.moveTo(...ridge[0]);ridge.slice(1).forEach(pair=>ctx.lineTo(...pair));
    ctx.lineTo(ridge.at(-1)[0],250);ctx.lineTo(ridge[0][0],250);ctx.closePath();ctx.fillStyle='#0d201e';ctx.fill();
    for(let column=0;column<94;column++) {
      const horizontal=column/94;
      const luminance=Math.max(.05, Math.sin(horizontal*Math.PI)**.66*(.40 + .52*Math.sin(depth*Math.PI)));
      const color='rgba(87,221,177,'+luminance+')';
      line(ridge[column],ridge[column+1],color);
      if(row) line(ridge[column],point(horizontal,(row-1)/40),'rgba(91,199,163,'+luminance*.53+')');
    }
  }
  for(const [horizontal,depth,label] of [[.49,.47,'P.01'],[.70,.33,'P.02']]) {
    const [left,top]=point(horizontal,depth);
    line([left,top-4],[left,top-20],'#76ab98');
    ctx.fillStyle='#b2f9d9';ctx.fillRect(left-2,top-2,4,4);
    ctx.font='8px monospace';ctx.fillText(label,left+5,top-18);
  }
}

const symbols = {
  books:'<g transform="translate(14 12)" stroke-linejoin="round"><path d="m3 34 31-13 29 12-31 15z" fill="#6ed3a9"/><path d="m3 34 29 14 31-15v7L32 55 3 41z" fill="#214d40"/><path d="m3 40 29 14 31-15" fill="none" stroke="#85e7bd" stroke-width="2"/><path d="m6 23 28-12 27 11-29 14z" fill="#a3f5ce"/><path d="m6 23 26 13 29-14v7L32 43 6 30z" fill="#32715c"/><path d="m6 29 26 13 29-14" fill="none" stroke="#8ce3b9" stroke-width="2"/><path d="M9 14 35 3l23 10-26 12z" fill="#b8f9d9"/><path d="m9 14 23 11 26-12v6L32 32 9 21z" fill="#46866b"/><path d="m13 20 19 9 24-11" fill="none" stroke="#dbffe8" stroke-width="2"/></g>',
  flame:'<g fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round"><path d="M24 21c-11 13-11 26 0 40m48-40c11 13 11 26 0 40"/></g><path fill="currentColor" d="M46 9c10 11-3 17 6 26 3-3 5-7 4-12 15 16 14 31-2 36 6-8 1-13-2-17-1 6-7 9-7 15-12-7-13-16-7-26 0 7 3 8 5 9-6-14 7-18 3-31z"/><path d="M29 65h39" stroke="currentColor" stroke-width="3"/>',
  glasses:'<g fill="currentColor"><path d="M6 33c8-8 24-11 39-3l6 1c12-8 27-7 39-1l-2 6-4 2c-4 17-24 23-32 5l-2-5h-5c-7 23-30 20-34 4l-2-5z"/><path d="m10 35 5-10 10-7 4 2-10 9-2 7m59-4 7-14 6 1-7 17"/></g>',
  code:'<g fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><path d="m33 24-16 15 16 15m28-30 16 15-16 15m-8-36-11 44"/></g>',
  chip:'<g stroke="currentColor" stroke-width="3" fill="none"><rect x="25" y="18" width="45" height="43" rx="7"/><rect x="37" y="29" width="21" height="21" rx="2"/><path d="M34 11v8m13-8v8m13-8v8m-26 41v8m13-8v8m13-8v8m-42-40h8m-8 12h8m-8 12h8m44-24h8m-8 12h8m-8 12h8"/></g>'
};
export function cover(repo) {
  const name=repo.full_name.toLowerCase();
  if(name.includes('books')) return ['mint','books'];
  if(name.includes('freecodecamp')) return ['purple','flame'];
  if(name.endsWith('/awesome')) return ['amber','glasses'];
  if(name.includes('linux')) return ['blue','chip'];
  let hash = 0;
  for (const letter of name) hash=(hash*31+letter.charCodeAt(0))>>>0;
  return [['mint','purple','amber','blue','rose'][hash%5], hash%2 ? 'code' : 'chip'];
}
export function artwork(repo) {
  const [theme, symbol]=cover(repo);
  let seed=0;
  for(const letter of repo.full_name)seed=(seed*31+letter.charCodeAt(0))>>>0;
  const variant=seed%100;
  return '<div class="art '+theme+'" style="filter:hue-rotate('+(variant*3.6)+'deg)"><div class="art-grid" style="background-size:'+(15+variant%20)+'px '+(15+variant%20)+'px"></div><div class="art-orbit" style="transform:scale('+(0.7+variant%6/10)+')"></div><svg class="symbol" style="transform:rotate('+((variant%7-3)*5)+'deg)" viewBox="0 0 96 80" aria-hidden="true">'+symbols[symbol]+'</svg><span class="cross top"></span><span class="cross bottom"></span></div>';
}
