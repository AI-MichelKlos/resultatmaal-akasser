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
  return (d>0?'+':'')+fmt.format(d)+' procentpoint';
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
function link(){
  const url=new URL(location.href);
  url.search=new URLSearchParams({funds:selection().join(','),m3:monthChoice[3],m6:monthChoice[6],cohort:$('cohort').value,status:which,group,metrics:$('metric').value,span:$('span').value}).toString();
  history.replaceState(null,'',url);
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
      scales:{x:{grid:{display:false},ticks:{autoSkip:trend,maxTicksLimit:trend?8:12,maxRotation:60,font:{size:11},color:'#665d56'}},
        y:{...(scale||{grace:'8%'}),ticks:{maxTicksLimit:7,callback:v=>v+' %',color:'#665d56'},grid:{color:'#ece6df'}}}
    }
  });
}
function plot(h,n,trend,focus){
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
  const chart=last?`<div class="graph"><canvas id="${id}" role="img" aria-label="${esc(seriesTitle)} ${esc(title)} efter ${n} måneder"></canvas></div>`:'<p>Ingen tal for dette valg.</p>';
  return {id,n,labels,sets,chart,table,html:`<article class="card"><h3>${esc(title)} efter ${n} måneder</h3><p>${esc(subtitle)}</p>
    <div class="legend">${sets.map(s=>key(s.label,s.color)).join('')}</div>
    ${chart}
    ${trend&&window.Chart?`<details><summary>Vis månedstal</summary>${table}</details>`:table}</article>`};
}

function historyPlots(){
  const list=horizons.map(([h,n])=>plot(h,n,true));
  for(const {id} of list){charts[id]?.destroy();delete charts[id];}
  $('history').innerHTML=list.map(o=>o.html).join('');
  for(const {id,n,labels,sets} of list)if($(id))draw(id,labels,sets,n,true);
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
  $('explain').textContent=(multi?'Hver graf viser ét af dine valg. Samme farve viser samme år. Graferne for henholdsvis 3 og 6 måneder har hver sin fælles skala.':'Hver linje viser et år.')+' Tryk på et tal i tabellen for at følge de nyledige efter 3 og 6 måneder.';
  const blocks=horizons.map(([h,n])=>{
    const list=codes.map(c=>plot(h,n,false,c));
    if(!multi)return {list,html:list[0].html};
    const scale=sharedScale(list);
    const legend=list[0].sets.map(s=>key(s.label,s.color)).join('');
    const figures=list.map((o,i)=>`<div class="figure"><h4>${esc(name(codes[i]))}</h4>${o.chart}</div>`).join('');
    const tables=list.map((o,i)=>`<div><h4>${esc(name(codes[i]))}</h4>${o.table}</div>`).join('');
    const headers=list[0].sets.map(s=>`<th scope="col" style="color:${s.color}">${s.label}</th>`).join('');
    const html=`<article class="card comparison cols${codes.length}" style="--columns:${codes.length}">
      <div class="row"><h3>I job eller uddannelse efter ${n} måneder</h3><div class="legend">${legend}</div></div>
      <p class="hint">Seneste tal for nyledige i ${label(points(h).at(-1))}</p>
      <div class="compareGrid">${figures}</div>
      <div class="lookup">
        <label>Sammenlign nyledige i <select id="month${n}" aria-label="Nyledighedsmåned i tabellen for ${n} måneder"></select></label>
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
  $('cohortLead').textContent=`For nyledige i ${label(p)} måles status i ${label(shift(p,3))} og ${label(shift(p,6))}.`;
  $('results').innerHTML=horizons.map(([h,n])=>{
    const title=`<h3>Efter ${n} måneder</h3>`;
    if(pending(h,p))return `<article class="card">${title}<p>Endnu ikke opgjort for nyledige i ${label(p)}.</p></article>`;
    const rows=selection().map(c=>{
      const v=value(h,c,p),prev=value(h,c,shift(p,-12)),total=value(h,'TOTAL',p);
      const diffs=[];
      if(valid(v)&&valid(prev))diffs.push(change(v,prev)+' fra '+label(shift(p,-12),true));
      if(c!=='TOTAL'&&valid(v)&&valid(total))diffs.push(change(v,total)+' i forhold til I alt');
      return `<div class="result"><div class="row">${fundKey(c)}<strong>${pct(v)}</strong></div>${valid(v)?track(v,ink(c)):''}
        <p class="hint">${valid(count(h,c,p))?num(count(h,c,p))+' nyledige':''}</p><div class="differences">${diffs.map(t=>`<p>${t}</p>`).join('')}</div></div>`;
    }).join('');
    return `<article class="card">${title}<p>I job eller uddannelse i ${label(shift(p,n))}</p>${rows}</article>`;
  }).join('');
  const sameMonth=periods.filter(t=>t.slice(5)===p.slice(5)).reverse();
  $('multiTitle').textContent='Nyledige i '+months[+p.slice(5)-1]+' på tværs af år';
  $('matrix').innerHTML=horizons.map(([h,n])=>{
    const rows=selection().map(c=>`<tr><th scope="row">${fundKey(c)}</th>${sameMonth.map(t=>{
      const v=value(h,c,t);
      return `<td class="${p===t?'newest':''}">${valid(v)?pct(v):''}</td>`;
    }).join('')}</tr>`).join('');
    return `<div class="tablewrap"><h3>Efter ${n} måneder</h3><table><thead><tr><th>A-kasse</th>${sameMonth.map(t=>`<th>${t.slice(0,4)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');
  $('allTable').innerHTML=`<div class="tablewrap"><table><thead><tr><th>A-kasse</th><th>3 mdr.</th><th>6 mdr.</th></tr></thead><tbody>${codes.map(c=>`<tr class="${selection().includes(c)?'newest':''}"><td>${esc(name(c))}<span>${esc(data.funds[c].name)}</span></td>${horizons.map(([h])=>`<td>${pending(h,p)?'Afventer':pct(value(h,c,p))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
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
  $('detailLead').textContent=waiting?`Resultatet efter ${n} måneder er endnu ikke opgjort for nyledige i ${label(p)}. Vælg et tidligere tidspunkt.`:`Nyledige i ${label(p)} · Status i ${label(shift(p,n))}. Måneden er fælles med del 2.`;
  $('breakdown').hidden=waiting;
  if(waiting)return;
  $('status').innerHTML=STATUS.map(([k,t])=>bars(t,c=>[value(which,c,p,k)])).join('');
  const g=data.subgroups[group];
  const any=g.categories.some(item=>selection().some(c=>valid(g.slices[item.id].series[which][c]?.[p])));
  $('slices').innerHTML=any?g.categories.map(item=>{
    const s=g.slices[item.id];
    return bars(item.label,c=>[s.series[which][c]?.[p],s.counts[which][c]?.[p]]);
  }).join(''):'<p>Ingen tal for denne opdeling og måned. Prøv en anden måned.</p>';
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
  compare();cohort();historyPlots();link();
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
  if(funds.length>3){alerts.push('De første tre valg vises i graferne. Alle a-kasser kan ses i del 2.');$('overview').open=true;}
  if(!window.Chart)alerts.push('Graferne kunne ikke indlæses. Tallene er vist i tabellerne.');
  $('message').textContent=alerts.join(' ');$('message').hidden=!alerts.length;
  $('dashboard').hidden=false;
  refresh();
  for(const id of slots)$(id).onchange=refresh;
  $('reset').onclick=()=>{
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
  if(['#compare','#cohorts','#detail','#trend','#method'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView();
}
Promise.all(['data','status'].map(path=>fetch(path+'/rm01ak.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Kilden svarer ikke');return r.json();}).catch(()=>({})))).then(([d,s])=>{
  if(d.meta?.state!=='ok'||!d.funds?.TOTAL||!horizons.every(([h])=>d.series?.[h]?.TOTAL&&d.counts?.[h]?.TOTAL&&d.statusShares?.[h]?.TOTAL)||!['sex','age','region','origin'].every(g=>d.subgroups?.[g]?.categories?.length))throw Error('Data er ikke komplette');
  initialize(d,s);
}).catch(e=>{
  $('dashboard').hidden=true;$('message').hidden=false;$('message').textContent='Tallene kunne ikke indlæses. Prøv at genindlæse siden. '+e.message;
});
})();
