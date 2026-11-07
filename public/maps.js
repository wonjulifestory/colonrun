'use strict';
// Web SDK Client ID is public and restricted by the registered Web service URL.
// Never put a Client Secret here.
window.CourseMaps=(()=>{
 const clientId='uq6fi7hyt0';let loading;
 function naverLoad(){return new Promise((resolve,reject)=>{
  if(window.naver?.maps?.Map){resolve();return}
  const script=document.createElement('script');let settled=false;
  const finish=error=>{if(settled)return;settled=true;clearTimeout(timer);if(error){script.remove();reject(Error('naver unavailable'))}else resolve()};
  const timer=setTimeout(()=>finish(true),10000);
  // The current SDK invokes its callback just before exporting window.naver.
  window.colonNaverReady=()=>setTimeout(()=>finish(!window.naver?.maps?.Map),0);
  window.navermap_authFailure=()=>{finish(true);window.dispatchEvent(new Event('colon-map-auth-failure'))};
  script.src='https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId='+encodeURIComponent(clientId)+'&callback=colonNaverReady';
  script.onerror=()=>finish(true);document.head.appendChild(script);
 })}
 function leafletLoad(){if(window.L)return Promise.resolve();return new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);
  const script=document.createElement('script');const timer=setTimeout(()=>fail(),10000);
  const fail=()=>{clearTimeout(timer);script.remove();reject(Error('map unavailable'))};
  script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.onload=()=>{clearTimeout(timer);window.L?resolve():fail()};script.onerror=fail;document.head.appendChild(script);
 })}
 function naverAdapter(){const n=window.naver.maps,coord=p=>new n.LatLng(p[0],p[1]);
  function group(){return{items:[],map:null,addTo(map){this.map=map;map.groups.push(this);return this},add(item){this.items.push(item);item.setMap(this.map.raw)},clearLayers(){for(const item of this.items){n.Event.clearInstanceListeners(item);item.setMap(null)}this.items=[]}}}
  return{
   map(el){const raw=new n.Map(el,{center:coord([37.5665,126.978]),zoom:13,zoomControl:true,zoomControlOptions:{position:n.Position.TOP_RIGHT,style:n.ZoomControlStyle.SMALL}});return{raw,groups:[],
    setView(p,z){raw.setCenter(coord(p));raw.setZoom(z,false);return this},
    invalidateSize(){if(el.isConnected)raw.setSize(new n.Size(el.clientWidth,el.clientHeight))},
    fitBounds(bounds){raw.fitBounds(Array.isArray(bounds)?bounds.map(coord):bounds,{top:72,right:72,bottom:72,left:72,maxZoom:18})},
    on(type,fn){n.Event.addListener(raw,type,e=>fn({latlng:{lat:e.coord.lat(),lng:e.coord.lng()}}));return this},
    remove(){this.groups.forEach(g=>g.clearLayers());raw.destroy()}
   }},
   layerGroup:group,
   circleMarker(point,options){let target;return{addTo(g){target=g;return this},bindTooltip(label){
    const content=document.createElement('div');content.className='naver-point';const text=document.createElement('span');text.className='point-label';text.textContent=label;const dot=document.createElement('i');dot.style.backgroundColor=options.fillColor;content.append(text,dot);
    target.add(new n.Marker({position:coord(point),title:label,clickable:false,zIndex:100,icon:{content,anchor:new n.Point(10,10)}}));return this
   }}},
   polyline(points,options){const raw=new n.Polyline({path:points.map(coord),strokeColor:options.color,strokeWeight:options.weight,strokeOpacity:options.opacity,clickable:true});return{
    addTo(g){g.add(raw);return this},on(type,fn){n.Event.addListener(raw,type,e=>{e.pointerEvent?.stopPropagation?.();fn()});return this},
    setStyle(style){raw.setOptions({strokeWeight:style.weight,strokeOpacity:style.opacity,zIndex:style.opacity>.5?10:1})},bringToFront(){raw.setZIndex(10)},getBounds(){return raw.getBounds()}
   }}
  }
 }
 async function oldMap(){await leafletLoad();
  const L = window.L;
  const adapter = Object.assign({}, L, {
   poiMarker(point, options){
    let target;
    return{addTo(g){target=g;return this},bindTooltip(label){
     const icon = L.divIcon({className: 'osm-poi-marker '+(options.className||''), html: '<span class="poi-ico">'+(options.icon||'📍')+'</span><span class="point-label">'+label+'</span>', iconSize:[24,24], iconAnchor:[12,12]});
     L.marker(point, {icon}).addTo(target);
     return this;
    }}
   }
  });
  return{api:adapter,provider:'osm'};
 }
 async function load(){if(!loading)loading=(async()=>{try{await naverLoad();return{api:naverAdapter(),provider:'naver'}}catch{return oldMap()}})().catch(e=>{loading=null;throw e});return loading}
 function fallback(){loading=oldMap().catch(e=>{loading=null;throw e});return loading}
 return{load,fallback};
})();
