// QLTT · Leaflet overlay. Loaded only for the signed-in workspace map.
// The session client owns authorization and refresh. Station rows live in memory only.
const PERIOD = 150000;
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();

function stations(map, rows) {
  const points = [];
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const [code, name, lat, lng, detail] = row;
    if (!code || typeof name !== 'string' || !Number.isFinite(lat) || !Number.isFinite(lng)
      || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (!lat && !lng)) continue;
    const title = name.trim() || String(code);
    points.push({code: String(code), title, lat, lng, detail: !!detail,
      search: normalize(code + ' ' + title), pos: map.project([lat, lng], 0)});
  }
  return points;
}

// Bin in world pixels, never relative to the moving viewport. Retain all members,
// including several stations sharing the same coordinates at maximum zoom.
function groupsFor(points, zoom, scale) {
  const radius = zoom < 12 ? 46 : zoom < 15 ? 37 : 28;
  const cells = new Map();
  const groups = [];
  const key = (i, j) => i * 10000000 + j;
  for (const item of points) {
    const x = item.pos.x * scale, y = item.pos.y * scale;
    const a = Math.floor(x / radius), b = Math.floor(y / radius);
    let group, best = radius * radius;
    for (let i = a-1; i <= a+1; i++) for (let j = b-1; j <= b+1; j++) {
      const bucket = cells.get(key(i, j));
      if (!bucket) continue;
      for (const g of bucket) {
        const dist = (x-g.x)**2 + (y-g.y)**2;
        if (dist < best) { group = g; best = dist; }
      }
    }
    if (!group) {
      group = {x, y, members: [item]};
      const cell = key(a, b);
      if (!cells.has(cell)) cells.set(cell, []);
      cells.get(cell).push(group);
      groups.push(group);
    } else group.members.push(item);
  }
  return groups;
}

function pin(detail, ratio) {
  const sprite = document.createElement('canvas');
  sprite.width = 24*ratio; sprite.height = 33*ratio;
  const ctx = sprite.getContext('2d');
  ctx.scale(ratio * 0.82, ratio * 0.82);
  const path = new Path2D('M14 1C7.1 1 1.5 6.6 1.5 13.5c0 9.7 12.5 24.7 12.5 24.7S26.5 23.2 26.5 13.5C26.5 6.6 20.9 1 14 1z');
  ctx.fillStyle = '#0b78d0'; ctx.strokeStyle = 'white'; ctx.lineWidth = 2;
  ctx.fill(path); ctx.stroke(path);
  ctx.beginPath(); ctx.arc(14,14,5,0,2*Math.PI);
  ctx.fillStyle = detail ? 'white' : '#ffcd23'; ctx.fill();
  return sprite;
}

function createOverlay(L, map, choose) {
  const pane = map.getPane('qlttStations') || map.createPane('qlttStations');
  Object.assign(pane.style, {zIndex:'310', pointerEvents:'none'});
  const canvas = L.DomUtil.create('canvas', 'leaflet-zoom-animated qst-canvas', pane);
  canvas.setAttribute('aria-hidden','true');
  canvas.style.pointerEvents = 'none';
  const ctx = canvas.getContext('2d');
  const pins = [pin(false,2),pin(true,2)];
  let data = [], groups = [], hits = [], projectionZoom, anchor, frame, enabled = true;
  let zooming = false, moving = false, origin, padding = 0;
  const queue = () => { if (!frame && enabled && !zooming) frame = requestAnimationFrame(draw); };
  function draw() {
    frame = 0;
    if (!enabled || zooming) return;
    const size = map.getSize(), zoom = map.getZoom();
    if (!size.x || !size.y) return;
    padding = Math.round(Math.min(96, Math.min(size.x,size.y)*0.16));
    const width = size.x+2*padding, height = size.y+2*padding;
    // Cap backing-store memory on tablets, high-DPI phones and wide screens.
    const ratio = Math.min(window.devicePixelRatio||1, 2, Math.sqrt(2400000/(width*height)));
    const w = Math.ceil(width*ratio), h = Math.ceil(height*ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      canvas.style.width = width+'px'; canvas.style.height = height+'px';
    }
    const top = map.containerPointToLayerPoint([-padding,-padding]).round();
    origin = top.add(map.getPixelOrigin());
    anchor = map.unproject(origin,zoom);
    L.DomUtil.setPosition(canvas,top);
    ctx.setTransform(ratio,0,0,ratio,0,0); ctx.clearRect(0,0,width,height);
    const scale = map.getZoomScale(zoom,0), world = scale*256;
    if (zoom !== projectionZoom) {
      groups = groupsFor(data, zoom, scale);
      projectionZoom = zoom;
    }
    hits = [];
    const mid = origin.x+width/2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px system-ui,sans-serif';
    for (const g of groups) {
      const x = Math.round(g.x+Math.round((mid-g.x)/world)*world-origin.x);
      const y = Math.round(g.y-origin.y);
      if (x < -25 || y < -20 || x > width+25 || y > height+35) continue;
      const count = g.members.length;
      if (count === 1) ctx.drawImage(pins[+g.members[0].detail],x-12,y-32,24,33);
      else {
        const radius = count >= 100 ? 18 : 15;
        ctx.beginPath(); ctx.arc(x,y,radius,0,Math.PI*2);
        ctx.fillStyle = '#075ba6'; ctx.fill(); ctx.lineWidth=2.5;
        ctx.strokeStyle='white'; ctx.stroke();
        ctx.fillStyle='white'; ctx.fillText(String(count),x,y+0.5,2*radius-4);
      }
      hits.push({x, y:count===1 ? y-17 : y, group:g});
    }
    if (zoom >= 16) {
      ctx.textAlign='left'; ctx.font='600 12px system-ui,sans-serif'; ctx.lineJoin='round';
      const used = [];
      for (const hit of hits) {
        if (hit.group.members.length !== 1 || used.length >= 40) continue;
        const title=hit.group.members[0].title;
        const label=title.length>25 ? title.slice(0,24)+'…' : title;
        const x=hit.x+15, y=hit.y, end=x+ctx.measureText(label).width;
        if (hits.some(h=>h!==hit && h.x>x-18 && h.x<end+18 && Math.abs(h.y-y)<24)
          || used.some(r=>x<r.end+6 && end>r.x-6 && Math.abs(r.y-y)<17)) continue;
        used.push({x,y,end});
        ctx.strokeStyle='#ffffffed'; ctx.lineWidth=3.5; ctx.strokeText(label,x,y);
        ctx.fillStyle='#074174'; ctx.fillText(label,x,y);
      }
    }
  }
  function onMove() {
    if (!enabled || !origin || zooming) return;
    const delta = map.getPixelBounds().min.subtract(origin);
    if (Math.abs(delta.x-padding)>padding*0.75 || Math.abs(delta.y-padding)>padding*0.75) queue();
  }
  function transform({center = map.getCenter(), zoom = map.getZoom()}) {
    if (!enabled || !anchor || projectionZoom === undefined) return;
    const top = map.project(anchor,zoom).subtract(map.project(center,zoom))
      .add(map.containerPointToLayerPoint(map.getSize().divideBy(2)));
    L.DomUtil.setTransform(canvas,top,map.getZoomScale(zoom,projectionZoom));
  }
  function onClick(e) {
    if (!enabled || !origin || moving || zooming || e.sourceTarget !== map) return;
    if (e.originalEvent?.target?.closest?.('.leaflet-interactive,.leaflet-control,.leaflet-popup')) return;
    const p = e.layerPoint.add(map.getPixelOrigin()).subtract(origin);
    let best=22*22, found;
    for (const hit of hits) {
      const dist = (hit.x-p.x)**2+(hit.y-p.y)**2;
      if (dist < best) { found=hit.group; best=dist; }
    }
    if (found) choose(found.members);
  }
  const events = {
    movestart:()=>{moving=true;}, move:onMove, moveend:()=>{moving=false;queue();},
    zoomstart:()=>{zooming=true;}, zoomanim:transform, zoom:transform,
    zoomend:()=>{zooming=false;queue();}, resize:queue, viewreset:queue, click:onClick
  };
  map.on(events);
  return {
    update(rows) { data=rows; groups=[]; hits=[]; projectionZoom=undefined; queue(); },
    visible(on) {
      enabled=on; canvas.hidden=!on;
      if (on) queue();
      else { hits=[]; canvas.width=0; anchor=origin=null; }
    },
    destroy() {
      map.off(events); cancelAnimationFrame(frame);
      data=groups=hits=[]; canvas.width=0; canvas.remove();
    }
  };
}

// No labels, names or coordinates from the server are used as HTML.
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
const paths = {
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  find: '<circle cx="10" cy="10" r="6.8"/><path d="m15.1 15.1 5.7 5.7"/>',
  show: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  hide: '<path d="m3 3 18 18M9 5.5A10 10 0 0 1 12 5c6 0 10 7 10 7l-3 4M5 8l-3 4s4 7 10 7c1.3 0 2.5-.2 3.5-.6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>',
  directions: '<path d="m12 2 10 10-10 10L2 12zM8 15v-4h8m-3-3 3 3-3 3"/>'
};
function icon(name) {
  const box = element('span','qst-icon');
  box.setAttribute('aria-hidden','true');
  box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
  return box;
}
function button(parent, label, cls, name, click) {
  const node = element('button', cls);
  node.type='button'; node.title=label; node.setAttribute('aria-label',label);
  node.append(icon(name)); node.addEventListener('click',click); parent.append(node);
  return node;
}


const QLTT_IMAGERY = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg';
// Keep this switch independent of session, station data and map camera.
function installBasemap(L,map,root,bar) {
  const pane='qlttSatellite';
  const target=map.getPane(pane)||map.createPane(pane);
  Object.assign(target.style,{zIndex:'205',pointerEvents:'none'});
  const picker=element('div','qst-basemap-picker');
  const trigger=element('button','qst-basemap-trigger','Kiểu bản đồ');
  trigger.type='button'; trigger.setAttribute('aria-expanded','false');
  const options=element('div','qst-basemap-options');
  options.hidden=true; options.setAttribute('role','group');
  options.setAttribute('aria-label','Kiểu bản đồ');
  const road=element('button',null,'Đường phố');
  const satellite=element('button',null,'Vệ tinh');
  const message=element('div','qst-basemap-message');
  message.hidden=true; message.setAttribute('role','status');
  road.type=satellite.type='button';
  options.append(road,satellite); picker.append(trigger,options,message); bar.append(picker);
  L.DomEvent.disableClickPropagation(picker);
  L.DomEvent.disableScrollPropagation(picker);
  const credit='<a href="https://cloudless.eox.at/" target="_blank" rel="noopener noreferrer">EOxCloudless</a> by <a href="https://eox.at/" target="_blank" rel="noopener noreferrer">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016)';
  let imagery=null, timer, messageTimer;
  function menu(open) {
    options.hidden=!open; trigger.setAttribute('aria-expanded',String(open));
  }
  function sync() {
    trigger.textContent=imagery?'Vệ tinh':'Kiểu bản đồ';
    trigger.setAttribute('aria-label','Kiểu bản đồ: '+(imagery?'Vệ tinh':'Đường phố'));
    road.setAttribute('aria-pressed',String(!imagery));
    satellite.setAttribute('aria-pressed',String(!!imagery));
  }
  function notice(text) {
    clearTimeout(messageTimer); message.textContent=text; message.hidden=!text;
    if (text) messageTimer=setTimeout(()=>{message.hidden=true},4500);
  }
  function street(error=false) {
    clearTimeout(timer);
    const previous=imagery; imagery=null;
    if (previous) { previous.off('tileload tileerror loading load'); if(map.hasLayer(previous))map.removeLayer(previous); }
    sync();
    notice(error?'Không tải được ảnh vệ tinh. Đang dùng bản đồ đường phố.':'');
  }
  function start() {
    menu(false); trigger.focus();
    if (imagery) return;
    if (navigator.onLine===false) {street(true); return;}
    notice('');
    const layer=L.tileLayer(QLTT_IMAGERY,{pane,attribution:credit,maxNativeZoom:13,maxZoom:map.getMaxZoom(),
      keepBuffer:1,updateWhenIdle:true,updateWhenZooming:false,referrerPolicy:'no-referrer'});
    imagery=layer; let currentSuccess=false;
    const arm=()=>{
      clearTimeout(timer); currentSuccess=false;
      timer=setTimeout(()=>{if(imagery===layer&&!currentSuccess)street(true)},8500);
    };
    layer.on('loading',arm);
    layer.on('tileload',()=>{if(imagery===layer){currentSuccess=true;clearTimeout(timer);}});
    layer.on('load',()=>{if(!currentSuccess)queueMicrotask(()=>{if(imagery===layer&&!currentSuccess)street(true);});});
    arm(); sync();
    try {layer.addTo(map);} catch {street(true);}
  }
  function outside(e) { if(!options.hidden&&!picker.contains(e.target))menu(false); }
  function offline() { if(imagery)street(true); }
  trigger.addEventListener('click',()=>menu(options.hidden));
  picker.addEventListener('keydown',e=>{if(e.key==='Escape'&&!options.hidden){menu(false);trigger.focus();e.stopPropagation();}});
  road.addEventListener('click',()=>{street();menu(false);trigger.focus();});
  satellite.addEventListener('click',start);
  document.addEventListener('pointerdown',outside,true);
  window.addEventListener('offline',offline);
  sync();
  return ()=>{document.removeEventListener('pointerdown',outside,true);window.removeEventListener('offline',offline);street();clearTimeout(messageTimer);picker.remove();};
}
const QLTT_BASEMAP_CSS = `
  .qst-basemap-picker{position:relative;margin:0 3px 0 2px;border-left:1px solid #dce5ed}
  .qst button.qst-basemap-trigger{font-weight:650;white-space:nowrap;padding:0 10px;min-width:84px}
  .qst-basemap-options,.qst-basemap-message{position:absolute;z-index:12;right:0;top:calc(100% + 6px);width:155px;background:white;border:1px solid #dce5ed;border-radius:13px;box-shadow:0 3px 15px #193c5a37;padding:4px}
  .qst-basemap-options button{display:flex;width:100%;justify-content:flex-start;border-radius:9px}
  .qst-basemap-options button[aria-pressed="true"]{background:#e1eeff;color:#07559c;font-weight:700}
  .qst-basemap-message{width:180px;font-size:12px;padding:9px}
  .map-stage.qst-ready .map-corner-progress,.map-stage.qst-ready .map-corner-warning{left:auto;right:18px}
  @media(max-width:390px){.qst button.qst-basemap-trigger{min-width:78px;font-size:12px;padding:0 7px}}
`;

export function installStations(L, map, request, onScopeReset, touched) {
  const container=map.getContainer(), stage=container.closest('.map-stage');
  if (!stage || !container.isConnected) return;
  const root = element('div','qst');
  root.setAttribute('role','group'); root.setAttribute('aria-label','Lớp trạm điện');
  const sheet = element('section','qst-sheet');
  sheet.hidden = true; sheet.setAttribute('aria-label','Tìm trạm điện');
  const bar = element('div','qst-bar');
  const opener = button(bar,'Tìm trạm điện','qst-open','pin',()=>sheet.hidden ? openSheet() : closeSheet());
  opener.setAttribute('aria-expanded','false');
  opener.append(document.createTextNode('Trạm'));
  const toggle = button(bar,'Ẩn trạm','qst-toggle','show',()=>toggleLayer(!enabled));
  const header = element('header');
  const heading = element('strong',null,'Trạm điện');
  const status = element('div','qst-status');
  status.setAttribute('role','status');
  const intro = element('div');
  intro.append(heading,status); header.append(intro);
  const reload = button(header,'Làm mới danh sách trạm','qst-refresh','refresh',()=>load(true));
  button(header,'Đóng tìm trạm','qst-close','close',()=>closeSheet(true));
  const entry = element('label','qst-field');
  const input = element('input');
  input.type='search'; input.autocomplete='off'; input.maxLength=110;
  input.placeholder='Tìm tên hoặc mã trạm'; input.setAttribute('aria-label',input.placeholder);
  input.addEventListener('input',()=>{ subset=null; renderResults(); });
  entry.append(icon('find'),input);
  const legend = element('div','qst-legend');
  legend.append(element('span','qst-ok','Có chi tiết'),element('span','qst-miss','Chưa có chi tiết'));
  const list = element('div','qst-results');
  sheet.append(header,entry,legend,list);
  const css=element('style',null,STYLES+QLTT_BASEMAP_CSS);
  root.append(css,bar,sheet); container.parentElement.append(root);
  const disposeBasemap=installBasemap(L,map,root,bar);

  let points=[], revision='', subset=null, selected=null, popup;
  let disposed=false, generation=0, loading=false, failed=false, enabled=true;
  let timer, due=0, retryAt=0, lastCheck=0, active=false;
  const overlay=createOverlay(L,map,choose);
  function closePopup() {
    if (popup) map.closePopup(popup);
    popup=selected=null;
  }
  function choose(members) {
    if (!active || !enabled) return;
    touched();
    const first=members[0];
    if (members.length === 1) return show(first,false);
    if (map.getZoom() >= map.getMaxZoom() || members.every(p=>p.lat===first.lat && p.lng===first.lng)) {
      openSheet(members);
    } else {
      closePopup();
      map.setView(wrapped(first),Math.min(map.getMaxZoom(),map.getZoom()+2),{animate:false});
    }
  }
  function wrapped(point) {
    return [point.lat,point.lng+360*Math.round((map.getCenter().lng-point.lng)/360)];
  }
  function show(point, focus) {
    closeSheet(); closePopup(); touched();
    const coords=wrapped(point);
    if (focus) map.setView(coords,Math.min(map.getMaxZoom(),Math.max(map.getZoom(),17)),{animate:false});
    const content=element('div','qst-card');
    content.append(element('strong',null,point.title),element('span',null,'Mã trạm · '+point.code),
      element('span',point.detail?'qst-ok':'qst-miss',point.detail?'Có chi tiết':'Chưa có chi tiết'));
    const link=element('a');
    link.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(point.lat+','+point.lng)+'&travelmode=driving';
    link.target='_blank'; link.rel='noopener noreferrer';
    link.append(icon('directions'),document.createTextNode('Chỉ đường Google Maps')); content.append(link);
    const size=map.getSize();
    popup=L.popup({className:'qst-popup', minWidth:Math.min(size.x-108,210),
      maxWidth:Math.min(size.x-108,264), offset:[0,-20],
      autoPanPaddingTopLeft:[10,size.y<480?82:146],autoPanPaddingBottomRight:[78,20]})
      .setLatLng(coords).setContent(content);
    selected=point;
    popup.on('remove',()=>{ content.replaceChildren(); if (selected===point) selected=popup=null; });
    popup.openOn(map);
    const close=popup.getElement()?.querySelector('.leaflet-popup-close-button');
    if (close) { close.title='Đóng thông tin trạm'; close.setAttribute('aria-label',close.title); }
  }
  function displayState() {
    reload.disabled=loading || navigator.onLine===false || Date.now()<retryAt;
    const total=points.length.toLocaleString('vi-VN')+' trạm';
    status.textContent=failed ? (points.length ? total+' · Chưa thể làm mới' : 'Chưa tải được trạm. Hãy thử lại.')
      : (loading || !revision) ? 'Đang tải vị trí trạm…' : total+' trong phạm vi';
    status.classList.toggle('qst-error',failed);
    opener.classList.toggle('qst-offline',failed);
    toggle.title=enabled?'Ẩn trạm':'Hiện trạm';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-pressed',String(enabled));
    bar.classList.toggle('qst-off',!enabled);
  }
  function renderResults() {
    if (sheet.hidden) return;
    const q=normalize(input.value);
    const matches=subset || (q ? points.filter(r=>r.search.includes(q)) : points);
    list.replaceChildren();
    if (subset) list.append(element('div','qst-note',subset.length+' trạm gần nhau · Chọn một trạm'));
    else if (!matches.length && revision) list.append(element('div','qst-note',
      q ? 'Không tìm thấy trạm phù hợp.' : 'Chưa có trạm trong phạm vi.'));
    let cursor=0;
    function page() {
      const dest=Math.min(matches.length,cursor+32);
      const fragment=document.createDocumentFragment();
      while (cursor<dest) {
        const point=matches[cursor++];
        const line=element('button','qst-row'); line.type='button';
        const pin=icon('pin'); pin.classList.add(point.detail?'qst-known':'qst-empty');
        const info=element('span','qst-name');
        info.append(element('strong',null,point.title),element('small',null,point.code));
        line.append(pin,info,element('span','qst-arrow','›'));
        line.addEventListener('click',()=>show(point,true));
        fragment.append(line);
      }
      if (cursor<matches.length) {
        const more=element('button','qst-more','Xem thêm trạm'); more.type='button';
        more.addEventListener('click',()=>{more.remove();page();});
        fragment.append(more);
      }
      list.append(fragment);
    }
    page();
    list.scrollTop=0;
  }
  function openSheet(group=null) {
    closePopup();
    if (!enabled) toggleLayer(true);
    subset=group; input.value=''; sheet.hidden=false; opener.setAttribute('aria-expanded','true');
    displayState(); renderResults();
    if (!group && matchMedia('(pointer:fine)').matches) input.focus({preventScroll:true});
  }
  function closeSheet(focus=false) {
    sheet.hidden=true; subset=null; input.value=''; list.replaceChildren();
    opener.setAttribute('aria-expanded','false');
    if (focus) opener.focus({preventScroll:true});
  }
  function toggleLayer(on) {
    enabled=on; toggle.replaceChildren(icon(on?'show':'hide'));
    if (!on) { closeSheet(); closePopup(); }
    displayState(); activity();
  }

  function clearData() {
    ++generation; loading=false; failed=false; due=retryAt=lastCheck=0;
    closeSheet(); closePopup(); revision=''; points=[];
    overlay.visible(false); overlay.update(points); displayState();
    clearTimeout(timer);
  }
  function schedule(delay) {
    clearTimeout(timer);
    if (active && enabled && !disposed && !loading && navigator.onLine!==false) {
      timer=setTimeout(()=>load(false),Math.max(0,delay));
    }
  }
  async function load(manual) {
    if (!active || !enabled || disposed || loading) return;
    const now=Date.now();
    if (now<retryAt || (!manual && now<due)) return schedule(Math.max(retryAt,due)-now);
    if (navigator.onLine===false) { failed=true; displayState(); return; }
    clearTimeout(timer);
    const token=generation;
    loading=true; lastCheck=now; displayState();
    try {
      const data=await request('stations.list',revision ? {ifRevision:revision} : {});
      if (token!==generation || disposed) return;
      if (!data?.revision || (data.unchanged ? data.revision!==revision : !Array.isArray(data.rows))) {
        throw new Error('Invalid station catalogue');
      }
      if (!data.unchanged) {
        const next=stations(map,data.rows);
        if (selected && !next.some(p=>p.code===selected.code && p.title===selected.title
          && p.lat===selected.lat && p.lng===selected.lng && p.detail===selected.detail)) closePopup();
        points=next; revision=data.revision; overlay.update(points);
        subset=null; renderResults();
      }
      due=lastCheck+PERIOD; retryAt=0; failed=false;
    } catch (err) {
      if (token!==generation || disposed) return;
      if (['FORBIDDEN','UNAUTHORIZED','ORG_INACTIVE','SESSION_REVOKED','STALE',
        'ACCOUNT_INACTIVE','PASSWORD_CHANGE_REQUIRED','TOKEN_EXPIRED','VALIDATION',
        'ACCOUNT_LOCKED','TEMP_PASSWORD_EXPIRED','AUTH_VERSION_CHANGED'].includes(err?.code)) {
        clearData(); overlay.visible(enabled && active);
        failed=true; displayState(); due=Date.now()+60000; schedule(60000); return;
      }
      failed=true;
      retryAt=Date.now()+Math.min(86400000,Math.max(0,Number(err?.retryAfterSec)||0)*1000);
      due=Math.max(retryAt,Date.now()+60000);
    } finally {
      if (token===generation && !disposed) {
        loading=false; displayState(); schedule(due-Date.now());
      }
    }
  }
  function activity() {
    if (disposed) return;
    const visible=stage.getAttribute('aria-hidden')!=='true' && !document.hidden;
    root.hidden=!visible;
    if (!visible) { closeSheet(); closePopup(); }
    active=visible;
    overlay.visible(enabled && active);
    if (navigator.onLine===false) failed=true;
    displayState();
    schedule(due ? due-Date.now() : 380);
  }
  function reset() {
    clearData();
    // The host changes its session synchronously after notifying listeners.
    // A replacement workspace will dispose this map before the next request.
    queueMicrotask(()=>{if (!disposed) activity();});
  }
  function outside(e) {
    if (!sheet.hidden && !root.contains(e.target)) closeSheet();
  }
  function key(e) {
    if (e.key==='Escape' && !sheet.hidden) { e.preventDefault(); e.stopPropagation(); closeSheet(true); }
    if (e.key==='Enter' && e.target===input) { e.preventDefault(); list.querySelector('.qst-row')?.click(); }
  }
  const observer=new MutationObserver(activity);
  observer.observe(stage,{attributes:true,attributeFilter:['aria-hidden']});
  document.addEventListener('visibilitychange',activity);
  document.addEventListener('pointerdown',outside,true);
  window.addEventListener('online',activity); window.addEventListener('offline',activity);
  root.addEventListener('keydown',key);
  const unsubscribe=onScopeReset(reset);
  stage.classList.add('qst-ready'); activity();
  return () => {
    disposed=true; unsubscribe(); observer.disconnect();
    document.removeEventListener('visibilitychange',activity);
    document.removeEventListener('pointerdown',outside,true);
    window.removeEventListener('online',activity); window.removeEventListener('offline',activity);
    clearData(); disposeBasemap(); overlay.destroy(); root.remove(); stage.classList.remove('qst-ready');
  };
}
const STYLES = `
  .qst{--inset-left:18px;--inset-top:calc(max(12px,env(safe-area-inset-top)) + 76px);color:#102f4c;font:14px/1.4 "Segoe UI",system-ui,sans-serif}
  .qst[hidden],.qst [hidden],.geo-map .qst-canvas[hidden]{display:none!important}
  .qst-bar,.qst-sheet{position:absolute;box-shadow:0 3px 15px #193c5a24,0 1px 3px #193c5a10;border:1px solid #dce5ed;background:#fff}
  .qst-bar{z-index:8;left:calc(var(--inset-left) + 60px);top:var(--inset-top);display:flex;align-items:center;border-radius:30px;height:50px}
  .map-stage.qst-ready .map-corner-progress{left:225px}
  .map-stage.qst-ready .map-corner-warning{left:214px}
  .qst-icon{display:inline-grid;place-items:center;flex:none;width:21px;height:21px}
  .qst-icon svg{display:block;width:100%;height:100%}
  .qst button{border:0;display:inline-flex;align-items:center;justify-content:center;font-size:14px;line-height:1.3;gap:6px;border-radius:24px;min-height:44px;min-width:44px;padding:0 10px;color:#183e62;background:transparent;touch-action:manipulation}
  .qst button:hover:not(:disabled),.qst button:focus-visible{background:#edf5fc;color:#105492}
  .qst button.qst-open{height:48px;padding:0 13px;border-radius:25px 0 0 25px;font-weight:650}
  .qst-open .qst-icon,.qst-known svg,.qst-toggle .qst-icon{color:#086bbc}
  .qst-known path,.qst-empty path,.qst-open path{fill:currentColor}
  .qst-known circle,.qst-empty circle,.qst-open circle{fill:white;stroke:white}
  .qst-empty path{fill:#086bbc;color:#086bbc}
  .qst-empty circle,.qst-offline circle{fill:#ffcd23;stroke:#ffcd23}
  .qst-off .qst-icon{color:#697c8c}
  .qst button.qst-toggle{position:relative;border-radius:0 25px 25px 0;height:48px;width:46px;padding:0 3px 0 0}
  .qst-toggle:before{content:"";position:absolute;left:0;top:12px;height:24px;border-left:1px solid #dce5ed}
  .qst-sheet{z-index:36;display:flex;flex-direction:column;left:var(--inset-left);top:calc(var(--inset-top) + 60px);border-radius:20px;overflow:hidden;width:min(355px,calc(100% - 2 * var(--inset-left)));max-height:min(545px,calc(100% - var(--inset-top) - 100px));isolation:isolate}
  .qst-sheet header{display:flex;align-items:center;gap:3px;padding:12px 8px 11px 17px;flex:none}
  .qst-sheet header>div{flex:auto;min-width:0}
  .qst-sheet header strong{font-size:17px;letter-spacing:-.28px}
  .qst-sheet header button{padding:0}
  .qst-status,.qst-legend,.qst-note{font-size:12px;color:#597188}
  .qst-status.qst-error,.qst-error{color:#924918}
  .qst-field{flex:none;display:flex;align-items:center;gap:9px;margin:0 14px;background:#f4f7fb;color:#5a7893;border:1px solid #dce6ef;border-radius:12px;padding:0 12px}
  .qst-field:focus-within{outline:2px solid #83bbea;background:#fff}
  .qst-field input{padding:0;height:44px;background:none;outline:0;border:0;margin:0;flex:auto;min-width:0;width:0;border-radius:0;font-size:16px;color:#142f4c}
  .qst-field input::placeholder{font-size:14px;color:#5d7287}
  .qst-legend{display:flex;gap:14px;padding:11px 16px;flex:none;flex-wrap:wrap}
  .qst-ok,.qst-miss{display:flex;align-items:center;gap:6px}
  .qst-ok:before,.qst-miss:before{content:"";display:inline-block;width:6px;height:6px;background:white;border-radius:50%;border:3px solid #0b78d0;flex:none}
  .qst-miss:before{background:#ffcd23}
  .qst-results{overflow-y:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin;touch-action:pan-y}
  .qst-results button.qst-row,.qst-results button.qst-more{display:flex;border-radius:0;border-top:1px solid #ebf0f4;width:100%;text-align:left;gap:12px;padding:11px 16px}
  .qst-row .qst-icon{width:20px;height:20px}
  .qst-name{flex:auto;display:grid;gap:3px;line-height:1.3;overflow-wrap:anywhere}
  .qst-name strong{font-size:14px;color:#143454;font-weight:650}
  .qst-name small{color:#607890;font-size:12px;font-weight:500;font-variant-numeric:tabular-nums}
  .qst-arrow{font-size:22px;color:#698299;font-weight:400}
  .qst-note{padding:16px 18px;border-top:1px solid #edf1f5}
  .geo-map .qst-popup .leaflet-popup-content-wrapper{border-radius:17px;padding:1px;box-shadow:0 3px 18px #12395c36}
  .geo-map .qst-popup .leaflet-popup-content{margin:16px;line-height:1.42}
  .geo-map .qst-popup a.leaflet-popup-close-button{top:2px;right:2px;width:36px;height:36px;display:grid;place-items:center;color:#476179;font-size:22px}
  .qst-card{display:grid;gap:5px;color:#183b5b;overflow-wrap:anywhere;font-family:"Segoe UI",system-ui,sans-serif}
  .qst-card strong{font-size:16px;padding-right:17px}
  .qst-card>span{font-size:13px;color:#49647d}
  .geo-map .qst-card a{display:flex;align-items:center;justify-content:center;gap:6px;background:#126bc1;color:#fff;border-radius:11px;padding:9px 10px;min-height:44px;font-size:13px;font-weight:650;text-decoration:none;margin-top:8px;line-height:1.3}
  .geo-map .qst-card a:hover{background:#0953a0}
  @media(max-width:700px){.qst{--inset-left:12px;--inset-top:calc(max(8px,env(safe-area-inset-top)) + 74px)}
    .qst-sheet{width:min(380px,calc(100% - 24px));max-height:calc(100% - var(--inset-top) - 76px - env(safe-area-inset-bottom))}}
  @media(max-width:345px){.map-stage.qst-ready .map-corner-progress{left:218px}.map-stage.qst-ready .map-corner-warning{left:206px}}
  @media(max-height:520px){.qst-sheet{top:max(8px,env(safe-area-inset-top));bottom:max(8px,env(safe-area-inset-bottom));max-height:none;z-index:45}
    .qst-sheet header{padding-block:3px}.qst-legend{padding-block:6px}}
`;
