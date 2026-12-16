(function(){
  'use strict';
  const root=document.getElementById('dak-resultat');
  const byId=id=>root.querySelector('#'+id);
  const COLORS=['#4A3428','#c0622a','#4a6fa5','#8e4f9e','#b5874a','#1a7a6e','#c0392b','#2471a3','#7d6608','#117a65','#6e2f7a','#1e5799','#7a3b00','#4a235a','#1a5276','#784212','#0e6655','#6c3483','#1b4f72','#922b21','#1d6a3a','#596579'];
  const months=['jan.','feb.','mar.','apr.','maj','jun.','jul.','aug.','sep.','okt.','nov.','dec.'];
  const label=p=>{const m=/^(\d{4})M(\d{2})$/.exec(p);return m?`${months[Number(m[2])-1]} ${m[1]}`:p};
  const pct=v=>Number.isFinite(v)?new Intl.NumberFormat('da-DK',{maximumFractionDigits:1,minimumFractionDigits:1}).format(v)+' %':'Ingen tal';
  const num=v=>Number.isFinite(v)?new Intl.NumberFormat('da-DK').format(v):'Ingen tal';
  const diff=v=>Number.isFinite(v)?`${v>0?'+':''}${new Intl.NumberFormat('da-DK',{maximumFractionDigits:1,minimumFractionDigits:1}).format(v)} procentpoint`:'Ingen tal';
  const STATUS=[['job','Job','#146298'],['education','Uddannelse','#8C7FCF'],['onBenefit','Fortsat på dagpenge','#9A5B34'],['otherBenefit','Anden ydelse','#8C9C41'],['selfSupport','Selvforsørgelse mv.','#C9BCAE']];
  const METRICS=[...STATUS,['combined','Job eller uddannelse','#4A3428']];
  const incoming=new URL(location.href).searchParams;
  let data,view,charts={},selected=new Set(['TOTAL']),chosenMetrics=new Set(['job']);
  const message=byId('message');
  function error(text){message.hidden=false;message.textContent=text;}
  function bindTooltipDismissal(canvas){
    let timer;
    const dismiss=()=>{
      const chart=Chart.getChart(canvas);
      if(!chart?.tooltip)return;
      chart.tooltip.setActiveElements([],{x:0,y:0});
      chart.setActiveElements([]);
      chart.update('none');
    };
    const schedule=()=>{clearTimeout(timer);timer=setTimeout(dismiss,900);};
    canvas.addEventListener('pointerdown',()=>clearTimeout(timer));
    canvas.addEventListener('pointerup',schedule);
    canvas.addEventListener('touchend',schedule);
    canvas.addEventListener('pointercancel',dismiss);
    canvas.addEventListener('pointerleave',dismiss);
  }
  function keys(){return Object.keys(data.funds).sort((a,b)=>a==='TOTAL'?-1:b==='TOTAL'?1:data.funds[a].short.localeCompare(data.funds[b].short,'da'));}
  function color(code){return COLORS[keys().indexOf(code)%COLORS.length];}
  function selection(){return keys().filter(code=>selected.has(code));}
  function updateLink(){
    const url=new URL(location.href),params=url.searchParams;
    params.set('funds',selection().join(','));params.delete('group');params.delete('category');
    params.delete('report');params.set('yearFund',byId('year-fund').value);params.set('cohort',byId('cohort').value);params.set('span',byId('span').value);
    params.set('subgroup',byId('subgroup-horizon').value);
    params.set('metrics',METRICS.filter(([key])=>chosenMetrics.has(key)).map(([key])=>key).join(','));
    params.set('horizon',byId('trend-horizon').value);params.set('status',byId('status-horizon').value);
    history.replaceState(null,'',url);
    if(!byId('share-box').hidden){byId('share-link').value=url.href;byId('share-status').textContent='Linket følger dine aktuelle valg. Tryk Del sammenligning for at kopiere igen.';}
  }
  function renderMetrics(){
    const box=byId('metrics');box.replaceChildren();
    for(const [key,name] of METRICS){
      const label=document.createElement('label');label.className='metric-option';
      const input=document.createElement('input');input.type='checkbox';input.value=key;input.checked=chosenMetrics.has(key);
      input.addEventListener('change',()=>{
        if(input.checked)chosenMetrics.add(key);else if(chosenMetrics.size>1)chosenMetrics.delete(key);else input.checked=true;
        render();
      });
      label.append(input,document.createTextNode(name));box.append(label);
    }
  }
  function renderTrend(){
    const which=byId('trend-horizon').value,offset=which==='three'?3:6;
    const all=Object.keys(view.series[which].TOTAL).sort(),limit=Number(byId('span').value),periods=limit?all.slice(-limit):all;
    byId('trend-context').textContent=`Nyledige fra ${label(periods[0])} til ${label(periods.at(-1))}`;
    const codes=selection(),metrics=METRICS.filter(([key])=>chosenMetrics.has(key));
    const datasets=codes.flatMap(code=>metrics.map(([key,name,metricColor],index)=>({
      label:`${data.funds[code].short} · ${name}`,
      data:periods.map(p=>{const value=key==='combined'?view.series[which][code]?.[p]:view.statusShares[which][code]?.[p]?.[key];return Number.isFinite(value)?value:null;}),
      borderColor:codes.length===1?metricColor:color(code),backgroundColor:codes.length===1?metricColor:color(code),
      borderDash:index===0?[]:[4+index*2,3],borderWidth:2.6,pointRadius:periods.length>30?1.5:2.5,pointHoverRadius:6,spanGaps:false,tension:.14
    })));
    if(charts.trend)charts.trend.destroy();
    charts.trend=new Chart(byId('trend-chart'),{
      type:'line',data:{labels:periods.map(label),datasets},
      options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'nearest',intersect:false},plugins:{legend:{position:'top',labels:{boxWidth:20,font:{size:12}}},tooltip:{callbacks:{title:items=>items[0]?monthContext(periods[items[0].dataIndex],offset):"",label:item=>`${item.dataset.label}: ${pct(item.parsed.y)}`}}},scales:{x:{type:'category',grid:{display:false},ticks:{maxRotation:45,callback:(_,index)=>index%Math.max(1,Math.ceil(periods.length/12))===0||index===periods.length-1?label(periods[index]):''}},y:{beginAtZero:true,min:0,max:100,title:{display:true,text:'Andel af nyledige, pct.'},ticks:{callback:v=>v+' %'}}}}
    });
  }
  function renderFunds(){
    const box=byId('funds');box.replaceChildren();
    for(const code of keys()){
      const fund=data.funds[code], item=document.createElement('label');item.className='fund';item.title=fund.name;
      const input=document.createElement('input');input.type='checkbox';input.value=code;input.checked=selected.has(code);
      input.addEventListener('change',()=>{
        if(input.checked)selected.add(code);else if(selected.size>1)selected.delete(code);else input.checked=true;
        setYearFund(input.checked?code:null);
        render();
      });
      item.append(input,document.createTextNode(fund.short));box.append(item);
    }
  }
  function shift(period,offset){const m=/^(\d{4})M(\d{2})$/.exec(period);if(!m)return period;const d=new Date(Date.UTC(Number(m[1]),Number(m[2])-1+offset,1));return `${d.getUTCFullYear()}M${String(d.getUTCMonth()+1).padStart(2,'0')}`;}
  function addRow(body,values){const tr=document.createElement('tr');values.forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});body.append(tr);}
  function commonMonths(){return Object.keys(view.series.three.TOTAL).filter(p=>Object.hasOwn(view.series.six.TOTAL,p)).sort();}
  // RM01AK is indexed by cohort month. Only add the offset for source references.
  function cohortMonths(){
    return [...new Set(['three','six'].flatMap(h=>Object.keys(view.series[h].TOTAL)))].sort();
  }
  function monthContext(p,offset){
    const status=shift(p,offset);
    return 'Nyledige i '+label(p)+' · status i '+label(status)+
      (status>data.meta.latestStatusMonth?' (endnu ikke opgjort)':'');
  }
  function renderYears(){
    const select=byId('year-fund'),code=selected.has(select.value)?select.value:selection()[0];
    const years=[...new Set(cohortMonths().map(p=>p.slice(0,4)))];
    const monthKey=(year,i)=>year+'M'+String(i+1).padStart(2,'0');
    const inks=['#146298','#aa5226','#236b58','#704990','#836007','#495665'];
    const yearColor=i=>inks[(years.length-1-i)%inks.length];
    for(const [which,offset] of [['three',3],['six',6]]){
      const id='year-'+which,series=view.series[which][code]||{};
      const last=Object.keys(view.series[which].TOTAL).sort().at(-1);
      const datasets=years.map((year,i)=>({
        label:year,borderColor:yearColor(i),backgroundColor:yearColor(i),
        borderWidth:i===years.length-1?3:2,pointRadius:3,pointHoverRadius:5,
        spanGaps:false,tension:0,
        data:months.map((_,j)=>{
          const v=series[monthKey(year,j)];
          return Number.isFinite(v)?v:null;
        })
      }));
      byId(id+'-context').textContent=data.funds[code].short+' · Nyledige til og med '+label(last);
      const table=byId(id+'-table'),head=table.tHead,body=table.tBodies[0];
      head.replaceChildren();body.replaceChildren();
      const row=head.insertRow();
      for(const [i,title] of ['Måned',...years].entries()){
        const th=document.createElement('th');th.scope='col';th.textContent=title;
        if(i)th.style.color=yearColor(i-1);
        row.append(th);
      }
      months.forEach((name,j)=>{
        const tr=body.insertRow(),th=document.createElement('th');
        th.scope='row';th.textContent=name[0].toUpperCase()+name.slice(1);tr.append(th);
        datasets.forEach(set=>{
          const td=tr.insertCell(),v=set.data[j],p=monthKey(set.label,j);
          td.title=monthContext(p,offset);
          if(v!==null)td.textContent=pct(v);
          else td.setAttribute('aria-label',shift(p,offset)>data.meta.latestStatusMonth?'Endnu ikke opgjort':'Ingen tal');
        });
      });
      charts[id]?.destroy();
      charts[id]=new Chart(byId(id),{
        type:'line',data:{labels:months,datasets},
        options:{responsive:true,maintainAspectRatio:false,
          interaction:{mode:'index',intersect:false},
          plugins:{legend:{position:'top',labels:{usePointStyle:true,boxHeight:8}},
            tooltip:{mode:'index',intersect:false,callbacks:{
              title:items=>'Nyledige i '+months[items[0].dataIndex]+' · efter '+offset+' mdr.',
              label:item=>{
                const p=monthKey(item.dataset.label,item.dataIndex);
                return label(p)+': '+pct(item.parsed.y)+' (opgjort '+label(shift(p,offset))+')';
              }
            }}},
          scales:{x:{grid:{display:false},ticks:{autoSkip:false,maxRotation:65,font:{size:11}}},
            y:{grace:'8%',ticks:{maxTicksLimit:7,callback:v=>v+' %'},grid:{color:'#eee6dd'}}}
        }
      });
    }
  }
  function setYearFund(preferred){
    const select=byId('year-fund'),code=preferred||select.value;
    select.replaceChildren(...selection().map(key=>new Option(data.funds[key].short,key)));
    if(selected.has(code))select.value=code;
    select.disabled=selected.size===1;
  }
  function renderReportTrend(){
    const all=cohortMonths();
    const limit=Number(byId('span').value),periods=limit?all.slice(-limit):all,codes=selection();
    const datasets=codes.flatMap(code=>[['three',3,'3 måneder','#9A5B34'],['six',6,'6 måneder','#146298']].map(([which,offset,horizon,horizonColor])=>({
      label:`${data.funds[code].short} · ${horizon}`,
      offset,data:periods.map(month=>{const value=view.series[which][code]?.[month];return Number.isFinite(value)?value:null;}),
      borderColor:codes.length===1?horizonColor:color(code),backgroundColor:codes.length===1?horizonColor:color(code),borderDash:offset===3?[]:[7,4],borderWidth:2.7,pointRadius:periods.length>30?2:3,pointHoverRadius:6,spanGaps:false,tension:.16
    })));
    if(charts.reportTrend)charts.reportTrend.destroy();
    charts.reportTrend=new Chart(byId('report-trend-chart'),{
      type:'line',data:{labels:periods.map(label),datasets},
      options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'nearest',intersect:false},plugins:{legend:{position:'top'},tooltip:{callbacks:{title:items=>items[0]?'Nyledige i '+label(periods[items[0].dataIndex]):'',label:item=>{return `${item.dataset.label}: ${pct(item.parsed.y)} · opgjort ${label(shift(periods[item.dataIndex],item.dataset.offset))}`;}}}},scales:{x:{type:'category',grid:{display:false},ticks:{maxRotation:45,callback:(_,index)=>index%Math.max(1,Math.ceil(periods.length/12))===0||index===periods.length-1?label(periods[index]):''}},y:{beginAtZero:true,min:0,max:100,title:{display:true,text:'Andel i job eller uddannelse, pct.'},ticks:{callback:v=>v+' %'}}}}
    });
  }
  function renderSubgroups(){
    const which=byId('subgroup-horizon').value,p=byId('cohort').value,offset=which==='three'?3:6,codes=selection();
    const context=byId('subgroup-context');
    context.textContent=monthContext(p,offset);
    let any=false;
    for(const groupId of ['sex','origin','age','region']){
      const group=data.subgroups[groupId],categories=group.categories,canvas=byId('subgroup-'+groupId),box=canvas.parentElement;
      box.style.height=`${Math.max(230,Math.min(1100,90+categories.length*(codes.length*22+18)))}px`;
      if(charts[groupId])charts[groupId].destroy();
      const available=categories.some(item=>codes.some(code=>Number.isFinite(group.slices[item.id].series[which][code]?.[p])));
      box.parentElement.hidden=!available;
      if(!available){delete charts[groupId];continue;}
      any=true;
      charts[groupId]=new Chart(canvas,{
        type:'bar',data:{labels:categories.map(item=>item.label),datasets:codes.map(code=>({
          label:data.funds[code].short,
          data:categories.map(item=>{const value=group.slices[item.id].series[which][code]?.[p];return Number.isFinite(value)?value:null;}),
          backgroundColor:color(code)
        }))},
        options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:{display:codes.length>1,position:'top',labels:{boxWidth:12,font:{size:11}}},tooltip:{callbacks:{title:items=>categories[items[0]?.dataIndex]?.label||'',label:item=>`${item.dataset.label}: ${pct(item.parsed.x)}`}}},scales:{x:{beginAtZero:true,min:0,max:100,ticks:{callback:value=>value+' %'},grid:{color:'#e6ddd2'}},y:{grid:{display:false},ticks:{callback:value=>{const name=categories[value]?.label||'';const max=window.matchMedia('(max-width:700px)').matches?16:27;return name.length>max?name.slice(0,max-1)+'…':name;}}}}}
      });
    }
    if(!any && shift(p,offset)<=data.meta.latestStatusMonth)context.textContent+=' · Ingen opdeling for dette valg.';
  }
  function renderCohort(){
    const p=byId('cohort').value,codes=selection();
    byId('cohort-context').textContent=`Vi følger personer, der blev nyledige i ${label(p)}, og viser, hvor stor en andel der er i job eller uddannelse i ${label(shift(p,3))} og ${label(shift(p,6))}.`;
    const points=codes.flatMap(code=>[['three',3],['six',6]].map(([which,offset])=>({
      code,which,offset,value:view.series[which][code]?.[p]??null,
      count:view.counts[which][code]?.[p],month:shift(p,offset),pending:shift(p,offset)>data.meta.latestStatusMonth
    })));
    const body=byId('report-table').tBodies[0];body.replaceChildren();
    for(const v of points){
      addRow(body,[v.offset+' måneder',data.funds[v.code].short,label(p),label(v.month),
        v.pending?'Endnu ikke opgjort':pct(v.value),v.pending?'':num(v.count)]);
    }
    const pendingOffsets=[...new Set(points.filter(v=>v.pending).map(v=>v.offset))];
    if(pendingOffsets.length)byId('cohort-context').textContent+=` Resultatet efter ${pendingOffsets.join(' og ')} måneder er endnu ikke opgjort. Seneste tilgængelige opgørelsesmåned er ${label(data.meta.latestStatusMonth)}.`;
    const canvas=byId('cohort-chart');
    canvas.parentElement.style.minWidth=`${Math.max(260,codes.length*240)}px`;
    canvas.setAttribute('aria-label',points.map(v=>`${data.funds[v.code].short}, efter ${v.offset} måneder, ${label(v.month)}: ${v.pending?'Endnu ikke opgjort':pct(v.value)}`).join('. '));
    if(charts.cohort)charts.cohort.destroy();
    charts.cohort=new Chart(canvas,{
      type:'bar',
      data:{labels:points.map(v=>codes.length===1?[`Efter ${v.offset} måneder`,label(v.month)]:[data.funds[v.code].short,`Efter ${v.offset} mdr.`,label(v.month)]),
        datasets:[{data:points.map(v=>v.value),backgroundColor:points.map(v=>v.offset===3?'#9A5B34':'#146298'),maxBarThickness:96,borderRadius:4}]},
      plugins:[{id:'cohortValues',afterDatasetsDraw(chart){
        const ctx=chart.ctx;ctx.save();ctx.font='bold 16px Arial';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='#2B211B';
        chart.getDatasetMeta(0).data.forEach((bar,i)=>{
          const value=points[i].value;
          const x=chart.scales.x.getPixelForValue(i),baseline=chart.scales.y.getPixelForValue(0);
          if(points[i].pending){
            ctx.font='13px Arial';ctx.fillText('Endnu ikke',x,baseline-25);ctx.fillText('opgjort',x,baseline-7);ctx.font='bold 16px Arial';
          }else{
            ctx.fillText(Number.isFinite(value)?pct(value):'Ingen tal',x,Number.isFinite(value)?bar.y-7:baseline-7);
          }
        });ctx.restore();
      }}],
      options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:24}},
        plugins:{legend:{display:false},tooltip:{callbacks:{
          title:items=>{const v=points[items[0]?.dataIndex];return v?data.funds[v.code].name:'';},
          label:item=>`I job eller uddannelse: ${pct(item.parsed.y)}`,
          afterLabel:item=>{const v=points[item.dataIndex];return [`Nyledige i ${label(p)}`,`Status i ${label(v.month)} (efter ${v.offset} måneder)`,`Antal personer i opgørelsen: ${num(v.count)}`];}
        }}},
        scales:{x:{grid:{display:false},ticks:{autoSkip:false,maxRotation:0,font:{size:12}}},
          y:{beginAtZero:true,min:0,max:100,title:{display:true,text:'I job eller uddannelse, pct.'},ticks:{callback:v=>v+' %'},grid:{color:'#e6ddd2'}}}}
    });
  }
  function renderStatus(){
    const which=byId('status-horizon').value,p=byId('cohort').value,codes=selection(),offset=which==='three'?3:6;
    byId('status-context').textContent=monthContext(p,offset);
    byId('status-table').parentElement.hidden=shift(p,offset)>data.meta.latestStatusMonth;
    const body=byId('status-table').querySelector('tbody');body.replaceChildren();
    const complete=[];
    for(const code of codes){
      const shares=view.statusShares[which][code]?.[p]||{};
      addRow(body,[data.funds[code].short,...STATUS.map(([key])=>pct(shares[key]))]);
      if(STATUS.every(([key])=>Number.isFinite(shares[key])))complete.push(code);
    }
    const box=byId('status-chart').parentElement;box.style.display=complete.length?'block':'none';box.style.height=`${Math.max(190,110+complete.length*35)}px`;
    if(charts.status)charts.status.destroy();
    if(!complete.length)return;
    charts.status=new Chart(byId('status-chart'),{
      type:'bar',data:{labels:complete.map(code=>data.funds[code].short),datasets:STATUS.map(([key,name,color])=>({label:name,data:complete.map(code=>view.statusShares[which][code][p][key]),backgroundColor:color}))},
      options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'top',labels:{boxWidth:15}},tooltip:{callbacks:{label:item=>`${item.dataset.label}: ${pct(item.parsed.x)}`}}},scales:{x:{stacked:true,beginAtZero:true,min:0,max:100,ticks:{callback:v=>v+' %'},grid:{color:'#e6ddd2'}},y:{stacked:true,grid:{display:false}}}}
    });
  }
  function render(){renderFunds();renderMetrics();setYearFund();renderYears();renderReportTrend();renderTrend();renderStatus();renderSubgroups();renderCohort();updateLink();}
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
    const esc=x=>'"'+String(x).replaceAll('"','""')+'"';
    const blob=new Blob(['\ufeff',rows.map(row=>row.map(esc).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='nyledighed-job-uddannelse.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  byId('all').addEventListener('click',()=>{selected=new Set(Object.keys(data.funds));render();});
  byId('reset').addEventListener('click',()=>{selected=new Set(['TOTAL']);render();});
  byId('span').addEventListener('change',()=>data&&render());
  byId('subgroup-horizon').addEventListener('change',()=>{if(data){renderSubgroups();updateLink();}});
  byId('year-fund').addEventListener('change',()=>{if(data){renderYears();updateLink();}});
  byId('cohort').addEventListener('change',()=>{if(data){renderCohort();renderStatus();renderSubgroups();updateLink();}});
  byId('trend-horizon').addEventListener('change',()=>data&&render());
  byId('status-horizon').addEventListener('change',()=>{if(data){renderStatus();updateLink();}});
  byId('csv').addEventListener('click',()=>data&&csv());
  byId('share').addEventListener('click',async()=>{
    if(!data)return;
    updateLink();const box=byId('share-box'),input=byId('share-link');box.hidden=false;input.value=location.href;
    try{await navigator.clipboard.writeText(input.value);byId('share-status').textContent='Link kopieret. Sæt det ind i en mail eller besked. Modtageren ser dine valgte filtre.';}
    catch{input.focus();input.select();byId('share-status').textContent='Markér og kopiér linket';}
  });
  Promise.all([
    fetch('data/rm01ak.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Datafil mangler');return r.json();}),
    fetch('status/rm01ak.json',{cache:'no-store'}).then(r=>r.ok?r.json():{state:'unverified'}).catch(()=>({state:'unverified'}))
  ]).then(([payload,status])=>{
    if(payload.meta?.state!=='ok'||!payload.funds?.TOTAL||!payload.series?.three?.TOTAL||!payload.series?.six?.TOTAL||!payload.statusShares?.three?.TOTAL||!payload.statusShares?.six?.TOTAL||!['sex','origin','age','region'].every(group=>payload.subgroups?.[group]?.categories?.length))throw Error('De nye datakategorier er endnu ikke verificeret');
    if(typeof Chart==='undefined')throw Error('Grafbiblioteket kunne ikke indlæses');
    Chart.defaults.events=['mousemove','mouseout','touchstart','touchmove'];
    Chart.defaults.plugins.tooltip.mode='nearest';
    Chart.defaults.plugins.tooltip.intersect=false;
    Chart.defaults.plugins.tooltip.position='nearest';
    Chart.defaults.plugins.tooltip.animation={duration:90};
    Chart.defaults.plugins.tooltip.backgroundColor='rgba(43,33,27,.87)';
    root.querySelectorAll('canvas').forEach(bindTooltipDismissal);
    data=payload;view=data;
    for(const [key,group] of Object.entries(payload.subgroups)){
      if(!group.categories?.length||!group.categories.every(c=>group.slices?.[c.id]?.series?.three?.TOTAL))throw Error(`Manglende data for ${key}`);
    }
    const options=byId('cohort');
    for(const p of cohortMonths().reverse()){
      options.add(new Option(label(p),p));
    }
    if(!options.options.length)throw Error('Ingen nyledighedsmåneder');
    // Old links may carry both a status month and a start month. Prefer the latter.
    const preferred=incoming.get('cohort')||shift(incoming.get('report')||'',-3);
    options.value=cohortMonths().includes(preferred)?preferred:(commonMonths().at(-1)||cohortMonths().at(-1));
    const funds=incoming.get('funds')?.split(',').filter(code=>Object.hasOwn(data.funds,code));
    if(funds?.length)selected=new Set(funds);
    const span=incoming.get('span');if(['0','12','24'].includes(span))byId('span').value=span;
    const metrics=incoming.get('metrics')?.split(',').filter(key=>METRICS.some(([id])=>id===key));
    if(metrics?.length)chosenMetrics=new Set(metrics);
    setYearFund(incoming.get('yearFund'));
    if(['three','six'].includes(incoming.get('horizon')))byId('trend-horizon').value=incoming.get('horizon');
    if(['three','six'].includes(incoming.get('status')))byId('status-horizon').value=incoming.get('status');
    if(['three','six'].includes(incoming.get('subgroup')))byId('subgroup-horizon').value=incoming.get('subgroup');
    byId('freshness').textContent=`Jobindsats.dk · Nyledige til og med ${label(Object.keys(view.series.three.TOTAL).sort().at(-1))} (3 mdr.) og ${label(Object.keys(view.series.six.TOTAL).sort().at(-1))} (6 mdr.) · Hentet ${new Date(payload.meta.fetchedAt).toLocaleDateString('da-DK')}`;
    if(status.state!=='ok')error('Seneste automatiske kildekontrol er ikke gennemført. De viste tal er fra den sidst verificerede datafil.');
    render();
  }).catch(e=>{byId('freshness').textContent='Data afventer kontrol';error(`Dashboardet viser endnu ikke tal: ${e.message}. Se den originale måling hos Jobindsats.dk via kildelinket nedenfor.`);});
})();
