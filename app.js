(function dashboard(){
'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const horizons=[['three',3],['six',6]];
const months=['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
const short=months.map(m=>m.slice(0,3));
const monthKey=(y,i)=>y+'M'+String(i+1).padStart(2,'0');
const shift=(p,n)=>{
  const d=new Date(Date.UTC(+p.slice(0,4),+p.slice(5)-1+n,1));
  return monthKey(d.getUTCFullYear(),d.getUTCMonth());
};
const label=(p,compact=false)=>(compact?short:months)[+p.slice(5)-1]+' '+p.slice(0,4);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const valid=Number.isFinite;
const fmt=new Intl.NumberFormat('da-DK',{minimumFractionDigits:1,maximumFractionDigits:1});
const pct=v=>valid(v)?fmt.format(v)+' %':'Ingen tal';
const num=v=>valid(v)?v.toLocaleString('da-DK'):'Ingen tal';
function change(v,b){
  if(!valid(v)||!valid(b))return 'Ingen tal';
  const d=Math.round((v-b)*10)/10;
  return (d>0?'+':'')+fmt.format(d);
}
const STATUS=[['job','Job'],['education','Uddannelse'],['onBenefit','Fortsat på dagpenge'],['otherBenefit','Anden ydelse'],['selfSupport','Selvforsørgelse mv.']];
const metrics=[['combined','Job eller uddannelse'],...STATUS];
const colors=['#195d85','#af4c20','#147365','#74478c','#76551f','#4b6671'];
const charts={};
let data,codes,periods,years,common,group,which;
const slots=['first','second','third'];
const selection=()=>slots.map(id=>$(id).value).filter(Boolean);
const name=c=>data.funds[c].short;
const ink=c=>colors[selection().indexOf(c)];
const monthChoice={};
const key=(title,color)=>`<span class="key" style="--ink:${color}"><i class="dot"></i>${esc(title)}</span>`;
const fundKey=c=>key(name(c),ink(c));
const track=(v,color)=>`<div class="track" aria-hidden="true">${valid(v)?`<i style="width:${v}%;--ink:${color}"></i>`:''}</div>`;
const points=h=>Object.keys(data.series[h].TOTAL).sort();
const value=(h,c,p,metric='combined')=>metric==='combined'?data.series[h][c]?.[p]:data.statusShares[h][c]?.[p]?.[metric];
const count=(h,c,p)=>data.counts[h][c]?.[p];
const pending=(h,p)=>shift(p,h==='three'?3:6)>data.meta.latestStatusMonth;
function options(id,entries,preferred){
  const select=$(id);
  select.replaceChildren(...entries.map(([v,t])=>new Option(t,v)));
  if(entries.some(([v])=>v===preferred))select.value=preferred;
}
function pressed(id,yes){$(id).setAttribute('aria-pressed',String(yes));}

const exportsById=new Map();
const windowPresets=[['ytd','Året til dato'],['q1','1. kvartal'],['q2','2. kvartal'],['q3','3. kvartal'],['q4','4. kvartal'],['h1','1. halvår'],['h2','2. halvår'],['full','Hele året'],['custom','Vælg måneder']];
function bounds(preset){
  if(preset==='ytd')return [0,Number((common||periods[0]).slice(5))-1];
  if(preset==='full')return [0,11];
  if(preset==='custom')return [Number($('fromMonth').value),Number($('toMonth').value)];
  const length=preset[0]==='q'?3:6;
  return [(+preset[1]-1)*length,+preset[1]*length-1];
}
function weighted(h,c,y,lo,hi){
  let sum=0,base=0;
  for(let m=lo;m<=hi;m++){
    const p=monthKey(y,m),v=value(h,c,p),weight=count(h,c,p);
    if(!valid(v)||!valid(weight)||weight<=0)return null;
    sum+=weight*Math.round(v*10);
    base+=weight;
  }
  return base?{rate:sum/(10*base),base}:null;
}
function ranges(){
  const preset=$('window').value;
  $('customMonths').hidden=preset!=='custom';
  const [lo,hi]=bounds(preset);
  const title=lo===hi?months[lo]:months[lo]+' til '+months[hi];
  $('periodTitle').textContent=(lo===hi?'Nyledige i ':'Nyledige fra ')+title+(preset==='ytd'?' · Seneste fælles måned er '+label(common||periods[0]):'');
  $('periodResults').innerHTML=horizons.map(([h,n],i)=>{
    const rows=selection().map(c=>{
      const cells=years.map(y=>{
        const item=weighted(h,c,y,lo,hi);
        return item?`<td><b>${pct(item.rate)}</b><small>${num(item.base)}</small></td>`:'<td aria-label="Perioden er ikke dækket">·</td>';
      });
      return `<tr><th scope="row">${esc(name(c))}</th>${cells.join('')}</tr>`;
    }).join('');
    return `<div><h4><span class="ref">Tabel 1.${i+6}</span> Efter ${n} måneder</h4>
    <div class="tablewrap"><table aria-label="Nyledige i ${title} efter ${n} måneder"><thead><tr><th>A-kasse</th>${years.map(y=>`<th scope="col">${y}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }).join('');
}
function setupRanges(){
  options('window',windowPresets,query.get('period'));
  const opts=months.map((m,i)=>[String(i),m]);
  const start=opts.some(([v])=>v===query.get('from'))?query.get('from'):'0';
  const end=opts.some(([v])=>v===query.get('to'))?query.get('to'):'11';
  options('fromMonth',opts,start);
  options('toMonth',opts,String(Math.max(+start,+end)));
  for(const id of ['window','fromMonth','toMonth'])$(id).onchange=()=>{
    if(+$('fromMonth').value>+$('toMonth').value){
      if(id==='fromMonth')$('toMonth').value=$('fromMonth').value;
      else $('fromMonth').value=$('toMonth').value;
    }
    ranges();link();
  };
}
function delta(h,c,p,metric){
  const v=value(h,c,p,metric),b=value(h,c,shift(p,-12),metric);
  return valid(v)&&valid(b)?(Math.round(10*v)-Math.round(10*b))/10:null;
}
function signed(v){return valid(v)?(v>0?'+':'')+fmt.format(v):'Ingen tal';}
function downloads(id){
  return `<div class="download"><span>Hent figur</span><button type="button" data-export="${id}" data-format="png">PNG</button><button type="button" data-export="${id}" data-format="svg">SVG</button></div>`;
}
const monthGridColor='#e3ded7';
// Use category boundaries, even when Chart.js skips some month labels.
const monthGrid={
  id:'monthGrid',
  beforeDraw({ctx,chartArea,data}){
    const {left,top,width,height}=chartArea;
    const count=data.labels.length;
    ctx.save();
    ctx.fillStyle=monthGridColor;
    for(let i=1;i<count;i++)ctx.fillRect(Math.round(left+i*width/count),top,1,height);
    ctx.restore();
  }
};
function changes(){
  const metric=$('metric').value;
  const items=horizons.map(([h,n],i)=>{
    const id='yoy'+n,ref='3.'+(i+3);
    const times=points(h).filter(p=>Object.hasOwn(data.series[h].TOTAL,shift(p,-12))).slice(-Number($('span').value));
    const sets=selection().map(c=>({color:ink(c),label:name(c),keys:times,values:times.map(p=>delta(h,c,p,metric))}));
    const labels=times.map(p=>label(p,true));
    const title=$('metric').selectedOptions[0].textContent+' efter '+n+' måneder';
    const sub='Ændring fra samme måned året før i procentpoint';
    const rows=times.map((p,j)=>`<tr><th scope="row">${label(p,true)}</th>${sets.map(s=>`<td>${signed(s.values[j])}</td>`).join('')}</tr>`).join('');
    const available=sets.some(s=>s.values.some(valid));
    const body=available?`<div class="legend">${sets.map(s=>key(s.label,s.color)).join('')}</div>
    ${window.Chart?`<div class="graph"><canvas id="${id}" role="img" aria-label="${esc(title)}, ${sub}"></canvas></div>`:''}${downloads(id)}
    <details${window.Chart?'':' open'}><summary><span class="ref">Tabel ${ref}</span> Ændringer i procentpoint</summary>
    <div class="tablewrap"><table><thead><tr><th>Nyledige i</th>${sets.map(s=>`<th>${esc(s.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></details>`:'<p>Ingen sammenlignelige tal for denne periode.</p>';
    return {id,n,ref,labels,sets,title,sub,available,html:`<article class="card"><h3><span class="ref">Figur ${ref}</span> ${esc(title)}</h3><p>${sub}</p>${body}</article>`};
  });
  const max=Math.max(1,...items.flatMap(o=>o.sets.flatMap(s=>s.values.filter(valid).map(Math.abs))));
  const bound=Math.ceil(max*1.07);
  $('changes').innerHTML=items.map(o=>o.html).join('');
  for(const {id,labels,sets,title,sub,ref,available} of items){
    charts[id]?.destroy();delete charts[id];exportsById.delete(id);
    if(!available)continue;
    exportsById.set(id,{ref,title,sub,labels,sets,kind:'bar',scale:{min:-bound,max:bound}});
    if(!window.Chart)continue;
    charts[id]=new Chart($(id),{
      type:'bar',plugins:[monthGrid],data:{labels,datasets:sets.map(s=>({label:s.label,backgroundColor:s.color,data:s.values,maxBarThickness:30}))},
      options:{animation:false,maintainAspectRatio:false,responsive:true,interaction:{mode:'index',intersect:false},
        plugins:{legend:{display:false},tooltip:{callbacks:{
          title:items=>'Nyledige i '+labels[items[0].dataIndex],
          label:item=>item.dataset.label+': '+signed(item.raw)+' procentpoint'
        }}},
        scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8,maxRotation:55,font:{size:11}}},
        y:{min:-bound,max:bound,ticks:{maxTicksLimit:7},grid:{color:ctx=>ctx.tick?.value===0?'#42332c':'#ece6df',lineWidth:ctx=>ctx.tick?.value===0?1.6:1}}}
      }
    });
  }
}

function detailSpec(id){
  const n=which==='three'?3:6,p=$('cohort').value,g=data.subgroups[group];
  const status=id==='status';
  const labels=status?STATUS.map(s=>s[1]):g.categories.map(c=>c.label);
  const title=status?'Arbejdsmarkedsstatus':'I job eller uddannelse efter '+$('groups').querySelector('[aria-pressed=true]').textContent.toLowerCase();
  const sets=selection().map(c=>({color:ink(c),label:name(c),values:status?STATUS.map(([k])=>value(which,c,p,k)):g.categories.map(item=>g.slices[item.id].series[which][c]?.[p])}));
  return {ref:status?'2.1':'2.2',title,sub:`Nyledige i ${label(p)} · status efter ${n} måneder i ${label(shift(p,n))}`,sets,labels,kind:'horizontal'};
}
function graphic({ref,title,sub,sets,labels,kind,scale,xTitle}){
  const horizontal=kind==='horizontal',bar=kind==='bar';
  const row=sets.length*26+29;
  const height=horizontal?255+row*labels.length:720;
  const parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}" font-family="Arial, sans-serif"><title>${esc(title)}</title><rect width="100%" height="100%" fill="white"/>`];
  function txt(x,y,t,size=18,color='#30231e',anchor='start',weight=400){
    parts.push(`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${esc(t)}</text>`);
  }
  function rect(x,y,w,h,fill){parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`);}
  function dot(x,y,r,fill){parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`);}
  txt(45,42,'UDARBEJDET AF MICHEL KLOS     /     FIGUR '+ref,16,'#8e421e','start',700);
  txt(45,91,title,32,'#30231e','start',700);
  txt(45,126,sub,21,'#665d56');
  sets.forEach((s,i)=>{
    const x=52+i*Math.min(200,1090/sets.length);
    dot(x,164,7,s.color);txt(x+14,171,s.label,19,s.color,'start',700);
  });
  if(horizontal){
    labels.forEach((t,i)=>{
      const top=197+i*row;
      rect(45,top,1110,1,'#e6e1d8');
      txt(45,top+row/2+6,t,18);
      sets.forEach((s,j)=>{
        const v=s.values[i],y=top+15+j*26;
        if(valid(v))rect(430,y,6*v,17,s.color);
        txt(1150,y+15,pct(v),17,s.color,'end',600);
      });
    });
  }else{
    const vals=sets.flatMap(s=>s.values.filter(valid));
    const lo=scale?.min??Math.max(0,Math.floor((Math.min(...vals)-1)/5)*5);
    const hi=scale?.max??Math.min(100,Math.ceil((Math.max(...vals)+1)/5)*5);
    const y=v=>600-390*(v-lo)/(hi-lo||1);
    const step=1040/(bar?labels.length:Math.max(1,labels.length-1));
    const x=i=>90+(i+(bar ? 0.5 : 0))*step;
    if(bar)for(let i=1;i<labels.length;i++)rect(90+i*step-0.75,210,1.5,390,monthGridColor);
    const divisions=bar?4:5;
    for(let i=0;i<=divisions;i++){
      const tick=lo+(hi-lo)*i/divisions;
      rect(90,y(tick),1050,tick===0?2:1,tick===0?'#42332c':'#dcd7d0');
      txt(78,y(tick)+6,tick.toLocaleString('da-DK',{maximumFractionDigits:1})+(bar?'':' %'),17,'#665d56','end');
    }
    const maxLabels=labels[0]?.length>4?10:12;
    const indices=new Set(Array.from({length:Math.min(labels.length,maxLabels)},(_,i)=>Math.round(i*(labels.length-1)/Math.max(1,Math.min(labels.length,maxLabels)-1))));
    indices.forEach(i=>txt(x(i),632,labels[i],17,'#665d56','middle'));
    if(xTitle)txt(615,666,xTitle,17,'#665d56','middle',700);
    sets.forEach(s=>{
      let prev=null;
      s.values.forEach((v,i)=>{
        if(!valid(v)){prev=null;return;}
        if(bar){
          const width=step*.78/sets.length;
          rect(x(i)-step*.39+sets.indexOf(s)*width,Math.min(y(v),y(0)),width*.93,Math.abs(y(v)-y(0)),s.color);
        }else{
          if(prev!==null)parts.push(`<line x1="${x(i-1)}" y1="${y(prev)}" x2="${x(i)}" y2="${y(v)}" stroke="${s.color}" stroke-width="4"/>`);
          dot(x(i),y(v),5,s.color);
          prev=v;
        }
      });
    });
  }
  txt(45,height-24,'Kilde: Jobindsats.dk (RM01AK)  ·  Opgjort efter nyledighedsmåned  ·  Nyeste tal kan blive revideret',16,'#665d56');
  return parts.join('')+'</svg>';
}
function saveFile(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
async function downloadFigure(btn){
  const {export:id,format}=btn.dataset;
  const spec=['status','slices'].includes(id)?detailSpec(id):exportsById.get(id);
  if(!spec)return;
  const svg=new Blob([graphic(spec)],{type:'image/svg+xml;charset=utf-8'});
  const file=('Figur-'+spec.ref+'-'+spec.title+'-'+selection().map(name).join('-')).replace(/[^a-zA-Z0-9æøåÆØÅ.-]+/g,'-');
  if(format==='svg'){saveFile(svg,file+'.svg');return;}
  const url=URL.createObjectURL(svg);
  try{
    const img=new Image();img.src=url;await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=img.naturalWidth*2;canvas.height=img.naturalHeight*2;
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG');
    saveFile(blob,file+'.png');
  }catch{
    btn.parentElement.querySelector('span').textContent='PNG fejlede. Prøv SVG.';
  }finally{URL.revokeObjectURL(url);}
}

function link(){
  const url=new URL(location.href);
  url.search=new URLSearchParams({funds:selection().join(','),m3:monthChoice[3],m6:monthChoice[6],cohort:$('cohort').value,status:which,group,metrics:$('metric').value,span:$('span').value,period:$('window').value,from:$('fromMonth').value,to:$('toMonth').value}).toString();
  history.replaceState(null,'',url);
  url.hash='';
  $('linkedin').href='https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(url.href);
  $('copy').hidden=true;
}
function draw(id,labels,sets,n,trend,scale){
  const canvas=$(id);
  if(!window.Chart){canvas.parentElement.hidden=true;return;}
  const datasets=sets.map(s=>({
    label:s.label,data:s.values.map(v=>valid(v)?v:null),
    borderColor:s.color,backgroundColor:s.color,borderWidth:2.6,
    pointRadius:labels.length>24?2:3,pointHoverRadius:5,spanGaps:false,tension:0
  }));
  charts[id]=new Chart(canvas,{
    type:'line',data:{labels,datasets},
    options:{animation:false,maintainAspectRatio:false,responsive:true,
      interaction:{mode:'index',intersect:false},
      plugins:{legend:{display:false},tooltip:{backgroundColor:'#30231ef5',padding:10,callbacks:{
        title:items=>'Nyledige i '+(trend?label(sets[0].keys[items[0].dataIndex]):months[+sets[0].keys[items[0].dataIndex].slice(5)-1])+' · '+n+' mdr.',
        label:item=>{
          const s=sets[item.datasetIndex],p=s.keys[item.dataIndex];
          return s.label+': '+pct(item.raw)+' (opgjort '+label(shift(p,n),true)+')';
        }
      }}},
      scales:{x:{grid:{display:false},title:{display:!trend,text:'Måned, hvor personerne blev ledige',color:'#665d56',font:{size:12,weight:'600'},padding:{top:6}},ticks:{autoSkip:trend,maxTicksLimit:trend?8:12,maxRotation:60,font:{size:11},color:'#665d56'}},
        y:{...(scale||{grace:'8%'}),ticks:{maxTicksLimit:7,callback:v=>v+' %',color:'#665d56'},grid:{color:'#ece6df'}}}
    }
  });
}
function plot(h,n,trend,focus,suffix=''){
  const ref=(trend?'3.':'1.')+(n===3?'1':'2');

  const id=trend?'ts'+n:'yr'+n+'-'+focus,metric=trend?$('metric').value:'combined';
  const times=points(h).slice(-Number($('span').value));
  const sets=(trend?selection():years).map((k,i)=>{
    const code=trend?k:focus;
    const keys=trend?times:months.map((m,j)=>monthKey(k,j));
    return {code,keys,label:trend?name(k):k,color:trend?ink(code):colors[(years.length-i-1)%colors.length],values:keys.map(p=>value(h,code,p,metric))};
  });
  const labels=trend?times.map(p=>label(p,true)):short;
  const last=sets.flatMap(s=>s.keys.filter((p,j)=>valid(s.values[j]))).sort().at(-1);
  const title=trend?$('metric').selectedOptions[0].textContent:'I job eller uddannelse';
  const seriesTitle=trend?'':name(focus);
  const subtitle=last?[seriesTitle,(trend?label(times[0],true)+' til ':'Seneste tal for nyledige i ')+label(last)].filter(Boolean).join(' · '):'Ingen tal for dette valg';
  const rows=labels.map((l,i)=>{
    const cells=sets.map(s=>{
      const p=s.keys[i],v=s.values[i],desc=`Nyledige i ${label(p)}, opgjort i ${label(shift(p,n))}`;
      if(!valid(v))return `<td aria-label="${pending(h,p)?'Endnu ikke opgjort':'Ingen tal'}"></td>`;
      return `<td title="${desc}">${trend?pct(v):`<button data-period="${p}" aria-label="Følg ${esc(name(s.code))} og øvrige valgte, nyledige i ${label(p)}, ${pct(v)}">${pct(v)}</button>`}</td>`;
    }).join('');
    return `<tr class="${sets.some(s=>s.keys[i]===last)?'newest':''}"><th scope="row">${l[0].toUpperCase()+l.slice(1)}</th>${cells}</tr>`;
  }).join('');
  const table=labels.length?`<div class="tablewrap"><table class="${trend?'':'annualTable'}" aria-label="${esc(title)} efter ${n} måneder"><thead><tr><th scope="col">Nyledige i</th>${sets.map(s=>`<th scope="col" style="color:${s.color}">${esc(s.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`:'';
  const figureRef=ref+suffix;
  if(last)exportsById.set(id,{ref:figureRef,title:title+' efter '+n+' måneder',sub:trend?'Nyledige fra '+label(times[0])+' til '+label(times.at(-1)):data.funds[focus].name+' · Andel efter nyledighedsmåned',labels,sets,kind:'line',xTitle:trend?'':'Måned, hvor personerne blev ledige'});
  else exportsById.delete(id);
  const chart=last?`<div class="graph"><canvas id="${id}" role="img" aria-label="${esc(seriesTitle)} ${esc(title)} efter ${n} måneder"></canvas></div>${downloads(id)}`:'<p>Ingen tal for dette valg.</p>';
  return {id,n,labels,sets,chart,table,html:`<article class="card"><h3><span class="ref">Figur ${ref}</span> ${esc(title)} efter ${n} måneder</h3><p>${esc(subtitle)}</p>
    <div class="legend">${sets.map(s=>key(s.label,s.color)).join('')}</div>
    ${chart}
    ${trend&&window.Chart?`<details><summary><span class="ref">Tabel ${ref}</span> Vis månedstal</summary>${table}</details>`:`<div class="tableTitle"><span class="ref">Tabel ${ref}</span> Månedstal</div>${table}`}</article>`};
}

function historyPlots(){
  const list=horizons.map(([h,n])=>plot(h,n,true));
  for(const {id} of list){charts[id]?.destroy();delete charts[id];}
  $('history').innerHTML=list.map(o=>o.html).join('');
  for(const {id,n,labels,sets} of list)if($(id))draw(id,labels,sets,n,true);
  changes();
}
function sharedScale(list){
  const values=list.flatMap(o=>o.sets.flatMap(s=>s.values)).filter(valid);
  if(!values.length)return {min:0,max:100};
  return {min:Math.max(0,5*Math.floor((Math.min(...values)-1)/5)),max:Math.min(100,5*Math.ceil((Math.max(...values)+1)/5))};
}
function monthRows(h,n){
  const m=monthChoice[n];
  $('rows'+n).innerHTML=selection().map(c=>{
    const cells=years.map(y=>{
      const p=monthKey(y,m),v=value(h,c,p);
      if(!valid(v))return `<td aria-label="${pending(h,p)?'Endnu ikke opgjort':'Ingen tal'}"></td>`;
      return `<td><button data-period="${p}" aria-label="Følg nyledige i ${label(p)}, ${esc(name(c))}, ${pct(v)}">${pct(v)}</button></td>`;
    }).join('');
    return `<tr><th scope="row">${esc(name(c))}</th>${cells}</tr>`;
  }).join('');
}
function compare(){
  const codes=selection(),multi=codes.length>1;
  for(const id of Object.keys(charts))if(id.startsWith('yr')){charts[id].destroy();delete charts[id];}
  for(const id of exportsById.keys())if(id.startsWith('yr'))exportsById.delete(id);
  $('explain').textContent=(multi?'Hver graf viser ét af dine valg. Samme farve viser samme år. Graferne for henholdsvis 3 og 6 måneder har hver sin fælles skala.':'Hver linje viser et år.')+' Tryk på en procentandel for at se antal nyledige og forskelle i procentpoint i tabel 1.3 og 1.4.';
  const blocks=horizons.map(([h,n])=>{
    const list=codes.map((c,i)=>plot(h,n,false,c,multi?String.fromCharCode(97+i):''));
    if(!multi)return {list,html:list[0].html};
    const scale=sharedScale(list);
    for(const o of list)if(exportsById.has(o.id))exportsById.get(o.id).scale=scale;
    const legend=list[0].sets.map(s=>key(s.label,s.color)).join('');
    const ref=n===3?'1.1':'1.2';
    const letter=i=>String.fromCharCode(97+i);
    const figures=list.map((o,i)=>`<div class="figure"><h4><span class="ref">Figur ${ref}${letter(i)}</span> ${esc(name(codes[i]))}</h4>${o.chart}</div>`).join('');
    const tables=list.map((o,i)=>`<div><h4><span class="ref">Tabel ${ref}${letter(i)}</span> ${esc(name(codes[i]))}</h4>${o.table}</div>`).join('');
    const headers=list[0].sets.map(s=>`<th scope="col" style="color:${s.color}">${s.label}</th>`).join('');
    const html=`<article class="card comparison cols${codes.length}" style="--columns:${codes.length}">
      <div class="row"><h3>I job eller uddannelse efter ${n} måneder</h3><div class="legend">${legend}</div></div>
      <p class="hint">Seneste tal for nyledige i ${label(points(h).at(-1))}</p>
      <div class="compareGrid">${figures}</div>
      <div class="lookup">
        <label><span class="ref">Tabel ${ref}</span> Nyledige i <select id="month${n}" aria-label="Nyledighedsmåned i tabellen for ${n} måneder"></select></label>
        <div class="tablewrap"><table class="annualTable"><thead><tr><th scope="col">A-kasse</th>${headers}</tr></thead><tbody id="rows${n}"></tbody></table></div>
      </div>
      <details${window.Chart?'':' open'}><summary>Vis alle måneder i tabeller</summary><div class="compareGrid">${tables}</div></details>
    </article>`;
    return {html,list,scale};
  });
  $('annual').className=multi?'stack':'pair';
  $('annual').innerHTML=blocks.map(b=>b.html).join('');
  for(const {list,scale} of blocks){
    for(const {id,n,labels,sets} of list)if($(id))draw(id,labels,sets,n,false,scale);
  }
  if(multi)for(const [h,n] of horizons){
    const id='month'+n;
    options(id,months.map((m,i)=>[String(i),m]),String(monthChoice[n]));
    $(id).onchange=()=>{monthChoice[n]=Number($(id).value);monthRows(h,n);link();};
    monthRows(h,n);
  }
}

function cohort(){
  const p=$('cohort').value;
  $('detailMonth').value=p;

  const chosen=selection();
  $('results').innerHTML=horizons.map(([h,n])=>{
    const ref=n===3?'1.3':'1.4';
    const title=`<h4><span class="ref">Tabel ${ref}</span> Efter ${n} måneder</h4>`;
    if(pending(h,p))return `<div>${title}<p>Endnu ikke opgjort for nyledige i ${label(p)}.</p></div>`;
    const prior=shift(p,-12);
    const total=value(h,'TOTAL',p);
    const rows=[
      ['I job eller uddannelse',c=>pct(value(h,c,p))],
      ['Antal nyledige',c=>num(count(h,c,p))],
      ['Forskel fra '+label(prior,true),c=>change(value(h,c,p),value(h,c,prior))]
    ];
    if(chosen.some(c=>c!=='TOTAL'))rows.push(['Forskel fra I alt',c=>c==='TOTAL'?'Ref.':change(value(h,c,p),total)]);
    const body=rows.map(([t,f])=>`<tr><th scope="row">${t}</th>${chosen.map(c=>`<td>${f(c)}</td>`).join('')}</tr>`).join('');
    return `<div>${title}<p>Status i ${label(shift(p,n))} for nyledige i ${label(p)}</p>
      <table aria-label="Tabel ${ref} for nyledige i ${label(p)} efter ${n} måneder">
      <thead><tr><th scope="col">Mål</th>${chosen.map(c=>`<th scope="col" style="color:${ink(c)}">${esc(name(c))}</th>`).join('')}</tr></thead>
      <tbody>${body}</tbody></table></div>`;
  }).join('');

  $('allTable').innerHTML=`<div class="tablewrap"><table><caption>Andel i job eller uddannelse blandt nyledige i ${label(p)}</caption><thead><tr><th>A-kasse</th><th>3 mdr.</th><th>6 mdr.</th></tr></thead><tbody>${codes.map(c=>`<tr class="${selection().includes(c)?'newest':''}"><td>${esc(name(c))}<span>${esc(data.funds[c].name)}</span></td>${horizons.map(([h])=>`<td>${pending(h,p)?'Afventer':pct(value(h,c,p))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  detail();
}
function bars(title,get){
  return `<div class="group"><b>${esc(title)}</b>${selection().map(c=>{
    const [v,number]=get(c);
    return `<div class="line"><strong style="color:${ink(c)}">${esc(name(c))}</strong>${valid(v)?track(v,ink(c)):'<span></span>'}<span>${pct(v)}${valid(number)?` <small>(${num(number)})</small>`:''}</span></div>`;
  }).join('')}</div>`;
}
function detail(){
  const p=$('cohort').value,n=which==='three'?3:6;
  pressed('after3',n===3);pressed('after6',n===6);
  $('groups').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(group===b.dataset.key)));
  const waiting=pending(which,p);
  $('detailLead').textContent=waiting?`Resultatet efter ${n} måneder er endnu ikke opgjort for nyledige i ${label(p)}. Vælg et tidligere tidspunkt.`:`Nyledige i ${label(p)} · Status i ${label(shift(p,n))}. Måneden er fælles med tabel 1.3 og 1.4.`;
  $('breakdown').hidden=waiting;
  if(waiting)return;
  $('status').innerHTML=STATUS.map(([k,t])=>bars(t,c=>[value(which,c,p,k)])).join('')+downloads('status');
  const g=data.subgroups[group];
  const any=g.categories.some(item=>selection().some(c=>valid(g.slices[item.id].series[which][c]?.[p])));
  $('slices').innerHTML=any?g.categories.map(item=>{
    const s=g.slices[item.id];
    return bars(item.label,c=>[s.series[which][c]?.[p],s.counts[which][c]?.[p]]);
  }).join('')+downloads('slices'):'<p>Ingen tal for denne opdeling og måned. Prøv en anden måned.</p>';
}
function refresh(){
  for(const id of slots){
    const select=$(id);
    for(const opt of select.options)opt.disabled=!!opt.value&&opt.value!==select.value&&selection().includes(opt.value);
    select.classList.toggle('empty',!select.value);
    const compact=select.nextElementSibling;
    compact.textContent=select.value?name(select.value):'Ingen';
    select.title=select.selectedOptions[0].textContent;
  }
  compare();cohort();ranges();historyPlots();link();
}
  function csv(){
    const header=['Opdeling','Gruppe','Nyledighedsmåned','Opgørelsesmåned','Nedslag','A-kasse','Antal nyledige','Andel i job eller uddannelse (pct.)',...STATUS.map(([,name])=>name+' (pct.)')];
    const rows=[header];
    const raw=v=>Number.isFinite(v)?String(v).replace('.',','):'';
    const append=(slice,group,category)=>{
      for(const which of ['three','six'])for(const code of selection())for(const [p,v] of Object.entries(slice.series[which][code]||{}).sort()){
        const shares=slice.statusShares[which][code]?.[p]||{};
        rows.push([group,category,p,shift(p,which==='three'?3:6),which==='three'?'3 måneder':'6 måneder',data.funds[code].name,raw(slice.counts[which][code]?.[p]),raw(v),...STATUS.map(([key])=>raw(shares[key]))]);
      }
    };
    append(data,'Alle nyledige','Alle');
    for(const group of Object.values(data.subgroups))for(const item of group.categories)append(group.slices[item.id],group.label,item.label);
    const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
    const blob=new Blob(['\ufeff',rows.map(row=>row.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='nyledighed-job-uddannelse.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }

function setMonth(p){
  $('cohort').value=p;
  cohort();link();
}
function initialize(payload,status){
  data=payload;
  codes=Object.keys(data.funds).sort((a,b)=>a==='TOTAL'?-1:b==='TOTAL'?1:name(a).localeCompare(name(b),'da'));
  periods=[...new Set(horizons.flatMap(([h])=>points(h)))].sort().reverse();
  years=[...new Set(periods.map(p=>p.slice(0,4)))].reverse();
  common=periods.find(p=>horizons.every(([h])=>valid(value(h,'TOTAL',p))));
  const funds=[...new Set((query.get('funds')||'TOTAL').split(',').filter(c=>codes.includes(c)))];
  const optionsList=codes.map(c=>[c,c==='TOTAL'?'I alt':name(c)+' · '+data.funds[c].name]);
  slots.forEach((id,i)=>options(id,i?[['','Ingen'],...optionsList]:optionsList,funds[i]));
  for(const [h,n] of horizons){
    const requested=query.get('m'+n);
    monthChoice[n]=requested!==null&&/^(?:[0-9]|1[01])$/.test(requested)?+requested:+points(h).at(-1).slice(5)-1;
  }
  const oldReport=query.get('report');
  const start=query.get('cohort')||(/^\d{4}M\d\d$/.test(oldReport)?shift(oldReport,-3):'');
  const dates=periods.map(p=>[p,label(p)+(pending('six',p)?' (kun 3 mdr.)':!Object.hasOwn(data.series.three.TOTAL,p)?' (kun 6 mdr.)':'')]);
  for(const id of ['cohort','detailMonth'])options(id,dates,periods.includes(start)?start:common||periods[0]);
  $('common').disabled=!common;
  which=query.get('status')==='six'?'six':'three';
  group=['sex','age','origin','region'].includes(query.get('group'))?query.get('group'):'sex';
  options('metric',metrics,query.get('metrics')?.split(',')[0]);
  if(['12','24','0'].includes(query.get('span')))$('span').value=query.get('span');
  $('fresh').textContent='Kilde: Jobindsats.dk (RM01AK) · Seneste opgørelse '+label(data.meta.latestStatusMonth)+' · Hentet '+new Date(data.meta.fetchedAt).toLocaleDateString('da-DK',{timeZone:'Europe/Copenhagen'});
  const alerts=[];
  if(status.state!=='ok')alerts.push('Seneste kildekontrol er ikke gennemført. Siden viser sidst verificerede data.');
  if(funds.length>3){alerts.push('De første tre valg vises i graferne. Alle a-kasser kan ses i tabel 1.5.');$('overview').open=true;}
  if(!window.Chart)alerts.push('Graferne kunne ikke indlæses. Tallene er vist i tabellerne.');
  $('message').textContent=alerts.join(' ');$('message').hidden=!alerts.length;
  setupRanges();
  $('dashboard').addEventListener('click',event=>{
    const button=event.target.closest('button[data-export]');
    if(button)downloadFigure(button);
  });
  $('dashboard').hidden=false;
  refresh();
  for(const id of slots)$(id).onchange=refresh;
  $('reset').onclick=()=>{
    $('window').value='ytd';$('fromMonth').value='0';$('toMonth').value='11';
    $('second').value=$('third').value='';$('first').value='TOTAL';
    for(const [h,n] of horizons)monthChoice[n]=+points(h).at(-1).slice(5)-1;
    $('cohort').value=common||periods[0];which='three';group='sex';$('metric').value='combined';$('span').value='12';$('overview').open=false;refresh();
  };
  $('annual').onclick=e=>{
    const p=e.target.closest('button')?.dataset.period;
    if(!p)return;
    setMonth(p);
    $('cohorts').scrollIntoView();$('cohort').focus({preventScroll:true});
  };
  for(const id of ['cohort','detailMonth'])$(id).onchange=()=>setMonth($(id).value);
  $('common').onclick=()=>setMonth(common);
  $('latest').onclick=()=>setMonth(periods[0]);
  for(const [h,n] of horizons)$('after'+n).onclick=()=>{which=h;detail();link();};
  $('groups').onclick=e=>{if(e.target.dataset.key){group=e.target.dataset.key;detail();link();}};
  $('metric').onchange=$('span').onchange=()=>{historyPlots();link();};
  $('csv').onclick=csv;
  $('share').onclick=async()=>{
    link();const box=$('copy'),url=location.href.split('#')[0];box.hidden=false;
    try{await navigator.clipboard.writeText(url);box.textContent='Linket til dine valg er kopieret.';}
    catch{box.innerHTML='<label>Kopiér linket <input readonly></label>';const input=box.querySelector('input');input.value=url;input.select();}
  };
  if(['#compare','#periods','#changesSection','#cohorts','#detail','#trend','#method'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView();
}
Promise.all(['data','status'].map(path=>fetch(path+'/rm01ak.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Kilden svarer ikke');return r.json();}).catch(()=>({})))).then(([d,s])=>{
  if(d.meta?.state!=='ok'||!d.funds?.TOTAL||!horizons.every(([h])=>d.series?.[h]?.TOTAL&&d.counts?.[h]?.TOTAL&&d.statusShares?.[h]?.TOTAL)||!['sex','age','region','origin'].every(g=>d.subgroups?.[g]?.categories?.length))throw Error('Data er ikke komplette');
  initialize(d,s);
}).catch(e=>{
  $('dashboard').hidden=true;$('message').hidden=false;$('message').textContent='Tallene kunne ikke indlæses. Prøv at genindlæse siden. '+e.message;
});
})();
