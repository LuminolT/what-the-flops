'use strict';
const $=id=>document.getElementById(id), cards=DATA.cards, byId=Object.fromEntries(cards.map(c=>[c.id,c]));
const metricsForLocale=()=>({bf16:{label:'BF16',unit:'TFLOPS',desc:'BF16 · DENSE TENSOR'},fp16:{label:'FP16',unit:'TFLOPS',desc:'FP16 · DENSE TENSOR'},fp8:{label:'FP8',unit:'TFLOPS',desc:'FP8 · DENSE TENSOR'},fp4:{label:'FP4',unit:'TFLOPS',desc:L('FP4 · DENSE TENSOR（格式可能不同）','FP4 · DENSE TENSOR (formats may differ)')},mem:{label:L('显存容量','Memory'),unit:'GB',desc:'MEMORY CAPACITY'},bw:{label:L('显存带宽','Bandwidth'),unit:'TB/s',desc:'MEMORY BANDWIDTH'},link:{label:L('卡间互联','Interconnect'),unit:'GB/s',desc:'INTERCONNECT · REPORTED'},power:{label:L('功耗','Power'),unit:'W',desc:'BOARD POWER · REPORTED'}});let METRICS=metricsForLocale();
const keys=Object.keys(METRICS), statusNamesForLocale=()=>({official:L('官方规格','Official spec'),derived:L('官方数据推导','Derived from official specs'),estimate:L('第三方 / 待核实','Third-party / unverified')});let statusNames=statusNamesForLocale();
let metric='fp4';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=2)=>n==null?'—':Number(n).toLocaleString('en-US',{maximumFractionDigits:d});
const f=(c,k)=>c.fields[k]||null;
const val=(c,k,strict=$('strict').checked)=>{const x=f(c,k);return x && !(strict&&x.status==='estimate') && Number.isFinite(x.value) ? x.value:null};
const densityLabel=()=>L('稠密口径未确认','Dense basis unconfirmed');
function specWarning(...fields) {
 if (fields.some(field => field?.density_unconfirmed)) return densityLabel();
 return fields.some(field => field?.status === 'estimate') ? L('含待核实数据','Includes unverified specs') : '';
}
const count=id=>Math.max(1,Math.min(100000,Math.floor(Number($(id).value)||1)));
const num=(v,u)=>v==null?'—':`${fmt(v,3)} ${u}`;
const dot=x=>x?`<i class="dot ${esc(x.status)}" title="${esc(statusNames[x.status])}"></i>`:'';
function specButton(card, key, value) {
 const field = f(card, key);
 if (value == null && !card.withheld?.[key] && !field) return '<span class="missing">—</span>';
 const m = METRICS[key];
 const density = field?.density_unconfirmed;
 const label = [loc(card.name), m.label, num(value,m.unit), density && densityLabel(), L('查看单卡来源','View per-card source')].filter(Boolean).join(' · ');
 return `<button class="spec-source" data-card="${esc(card.id)}" data-field="${key}" aria-label="${esc(label)}" title="${esc(label)}">${value == null ? '—' : dot(field) + fmt(value,3) + (density ? '*' : '')}</button>`;
}
function openFieldSource(event) {
 const button = event.target.closest('button[data-field]');
 if (button) showDetail(byId[button.dataset.card], button.dataset.field);
}
const productLabel=c=>`${loc(c.vendor)} ${loc(c.name)}`;
const getPair=()=>({a:byId[$('a').value],b:byId[$('b').value],na:count('na'),nb:count('nb')});
let detailCard=null, detailField=null;
function refreshLocale(){
 const selectedA=$('a').value,selectedB=$('b').value,selectedVendor=$('vendor').value;
 METRICS=metricsForLocale();statusNames=statusNamesForLocale();applyStatic();
 const vendors=[...new Set(cards.map(c=>c.vendor))];
 for(const id of ['a','b']) $(id).innerHTML=vendors.map(v=>`<optgroup label="${esc(loc(v))}">${cards.filter(c=>c.vendor===v).map(c=>`<option value="${esc(c.id)}">${esc(loc(c.name))} · ${esc(loc(c.vendor))}</option>`).join('')}</optgroup>`).join('');
 $('vendor').innerHTML=`<option value="all">${L('全部厂商','All vendors')}</option>`+vendors.map(v=>`<option value="${esc(v)}">${esc(loc(v))}</option>`).join('');
 $('metrics').innerHTML=keys.map(k=>`<button data-metric="${k}" aria-pressed="false">${METRICS[k].label}</button>`).join('');
 $('cardCount').textContent=cards.length.toString().padStart(2,'0');
 $('sourceList').innerHTML=Object.entries(DATA.sources).map(([id,s])=>`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(loc(s.title))} ↗</a>`).join('');
 $('a').value=selectedA||'pro6000';$('b').value=selectedB||'b300';$('vendor').value=selectedVendor||'all';
 render();
 renderCost();
 if($('detail').open&&detailCard)showDetail(detailCard,detailField);
}
function markCurrentSection() {
 const links = document.querySelectorAll('.top nav a[href^="#"]');
 const section = location.hash === '#cost-results' ? '#cost' : location.hash;
 const active = Array.from(links).find(link => link.hash === section) || links[0];
 for (const link of links) {
  link.classList.toggle('active',link === active);
  if (link === active) link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 }
}
function init(){
 const header = document.querySelector('header.top');
 const syncNavHeight = () => document.documentElement.style.setProperty('--nav-height', header.offsetHeight + 'px');
 markCurrentSection();
 window.addEventListener('hashchange',markCurrentSection);
 initCost();
 captureStatic();refreshLocale();
 syncNavHeight();
 new ResizeObserver(syncNavHeight).observe(header);
 for(const [id,code] of [['langZH','zh'],['langEN','en']])$(id).addEventListener('click',()=>{lang=code;try{localStorage.setItem('wtf-lang',lang)}catch{}refreshLocale()});
 ['a','b','na','nb','strict','divisor','tier','intensity','roofPrecision'].forEach(id=>$(id).addEventListener('input',render));
 ['na','nb'].forEach(id=>$(id).addEventListener('blur',()=>{$(id).value=count(id)}));
 ['search','vendor','sort'].forEach(id=>$(id).addEventListener('input',renderTable));
 $('metrics').addEventListener('click',e=>{const k=e.target.dataset.metric;if(k){metric=k;render()}});
 document.querySelector('.presets').addEventListener('click',e=>{const p=e.target.dataset.preset;if(!p)return;const presets={generation:['pro6000','b300',1,1,'fp4'],cross:['s5000','h100',1,1,'mem'],amd:['mi350x','b300',1,1,'bf16'],cluster:['950dt','h100',8,8,'fp8']};const [a,b,na,nb,m]=presets[p];$('a').value=a;$('b').value=b;$('na').value=na;$('nb').value=nb;metric=m;render()});
 $('swap').addEventListener('click',()=>{const {a,b,na,nb}=getPair();$('a').value=b.id;$('b').value=a.id;$('na').value=nb;$('nb').value=na;render()});
 try{document.body.classList.toggle('light',localStorage.getItem('wtf-theme')==='light')}catch{}$('theme').textContent=document.body.classList.contains('light')?'☾':'☼';$('theme').addEventListener('click',()=>{const light=document.body.classList.toggle('light');$('theme').textContent=light?'☾':'☼';try{localStorage.setItem('wtf-theme',light?'light':'dark')}catch{}});
 $('near').addEventListener('click',e=>{if(e.target.dataset.ref){$('b').value=e.target.dataset.ref;render()}});
 $('tableBody').addEventListener('click',e=>{const id=e.target.dataset.id;if(!id)return;if(e.target.dataset.action==='detail'){showDetail(byId[id]);return}if(e.target.dataset.action==='a'||e.target.dataset.action==='b'){$(e.target.dataset.action).value=id;render();$('calculator').scrollIntoView({behavior:'smooth'})}});
 $('matrix').addEventListener('click',openFieldSource);
 $('tableBody').addEventListener('click',openFieldSource);
 $('closeDetail').addEventListener('click',()=>$('detail').close());
 $('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(DATA,null,2)],{type:'application/json'}), url=URL.createObjectURL(blob);let a=document.createElement('a');a.href=url;a.download='accelerators.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)});
 $('matrix').addEventListener('click',e=>{const el=e.target.closest('[data-alias-metric]');if(el){metric=el.dataset.aliasMetric;render()}});
 $('copyMeme').addEventListener('click',async()=>{const t=$('nicknameTitle').textContent+'\n'+$('nicknameLead').textContent+'\n'+$('nicknameExplain').textContent+'\n'+L('what-the-flops · 虚拟型号，非实际产品','what-the-flops · Fictional alias, not an actual SKU');try{if(!navigator.clipboard)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(t);$('copyMeme').textContent=L('已复制 ✓','Copied ✓')}catch{const el=document.createElement('textarea');el.value=t;document.body.append(el);el.select();let ok=false;try{ok=document.execCommand('copy')}catch{}el.remove();$('copyMeme').textContent=ok?L('已复制 ✓','Copied ✓'):L('复制失败，请手动选取文案','Copy failed — select text manually')} });
 render();
}
// A reference product number is a fictional linear scale, not a real SKU relationship.
function nickname(b,k,av,bv){
 if(!(av>0&&bv>0)||k==='power')return null;
 const ratio=av/bv,s=b.nickname_scale;
 if(!s)return {name:fmt(ratio,3)+'× '+loc(b.name),ratio,fictional:false};
 const raw=s.number*ratio;
 // For B300 use tens, for S5000 hundreds; adapt downwards for small ratios.
 const step=10**Math.min(Math.floor(Math.log10(s.number))-1,Math.floor(Math.log10(raw)));
 const rounded=Number((Math.round(raw/step)*step).toPrecision(12));
 return {name:s.prefix+String(rounded)+s.suffix,ratio,raw,rounded,step,base:s.number,fictional:true};
}
function renderNickname(a,b,k,av,bv,na,nb){
 const m=METRICS[k],n=nickname(b,k,av,bv);
 const inputs=[f(a,k),f(b,k)];
 const warning=specWarning(...inputs);
 const basis=inputs.some(field=>field?.density_unconfirmed) ? densityLabel() : L('稠密','Dense');
 $('nicknameMetric').textContent=m.unit==='TFLOPS' ? m.label+' · '+basis : m.label;
 $('nicknameLead').textContent=L(`${loc(a.name)} 以 ${loc(b.name)} 为参照 · ${m.label} · 单卡对单卡`,`${loc(a.name)} vs. ${loc(b.name)} · ${m.label} · Per card`);
 $('nicknameTitle').textContent=n?(n.fictional?L('这不就是 '+n.name+'！','That’s a '+n.name+'!'):L('这就是 '+n.name+'！','That’s '+n.name+'!')):k==='power'?L('瓦数不是战力。','Watts aren’t FLOPS.'):L('这次还起不了名。','No specs, no roast.');
 $('chipName').textContent=n?n.name:k==='power'?'WATTS':'N/A';
 $('chipSub').textContent=n?'NOT A REAL SKU':k==='power'?'NOT PERFORMANCE':'DATA UNAVAILABLE';
 $('nicknameExplain').textContent=n?(n.fictional?`${n.base} × ${fmt(n.ratio,4)} ≈ ${fmt(n.raw,3)} → ${fmt(n.rounded,3)} `+L(`（按 ${fmt(n.step,6)} 为单位取整）`,`(rounded to nearest ${fmt(n.step,6)})`):L(`单卡规格比值 ${fmt(n.ratio,4)}×；参考卡没有数字型号刻度`,`Per-card spec ratio ${fmt(n.ratio,4)}×; reference has no numeric scale`))+(warning?' · '+warning:'')+L('。','.')+((na!==1||nb!==1)?L(' 多卡总比值见下方。',' Aggregate ratio below.'):''):k==='power'?L('仅比较标称功耗，不生成性能型号。','Reported power only; no performance alias.'):L('当前指标数据缺失或被严格模式排除。','Specs missing or excluded by strict mode.');
 $('copyMeme').disabled=!n;$('copyMeme').innerHTML=L('复制梗名文案','Copy the roast')+' <span>↗</span>';
}
function render(){
 const {a,b,na,nb}=getPair(), m=METRICS[metric], av=val(a,metric), bv=val(b,metric), x=av==null?null:av*na, y=bv==null?null:bv*nb;
 $('metaA').textContent=`${loc(a.arch)}  /  ${loc(a.form)}  /  ${a.stack}`;$('metaB').textContent=`${loc(b.arch)}  /  ${loc(b.form)}  /  ${b.stack}`;
 document.querySelectorAll('#metrics button').forEach(el=>{const on=el.dataset.metric===metric;el.classList.toggle('selected',on);el.setAttribute('aria-pressed',String(on))});
 const fields=[f(a,metric),f(b,metric)];
 const uncertain=fields.some(field=>field?.density_unconfirmed);
 const warning=specWarning(...fields);
 $('metricTitle').textContent=uncertain ? m.label+' · '+densityLabel() : m.desc;
 renderNickname(a,b,metric,av,bv,na,nb);
 if(x!=null&&y!=null&&y>0){
 const ratio=x/y, equivalent=x/bv, needed=Math.ceil(y/av-1e-10);$('ratio').innerHTML=`${fmt(ratio,3)}<span>×</span>`;
 $('ratioText').textContent=`${na} × ${loc(a.name)} ≈ ${fmt(equivalent,2)} × ${loc(b.name)} (${m.label})`;
 $('formula').textContent=`(${fmt(av,3)} × ${na}) / (${fmt(bv,3)} × ${nb}) = ${fmt(ratio,4)}`;
 $('resultStatus').innerHTML=warning?`<span class="warn">● ${esc(warning)}</span>`:L('● 官方规格或官方数据推导','● Official or derived from official specs');
 $('equivCount').textContent=metric==='power'?L('A/B 标称总功耗；不是性能或能效。','A/B reported total power, not performance or efficiency.'):metric==='link'?L('互联为标称值相加，不代表实际集群互联吞吐。','Sum of reported links, not actual cluster throughput.'):L(`达到 B 配置的此项总规格，至少需 ${fmt(needed,0)} 张 A（理论）`,`At least ${fmt(needed,0)} A card(s) to match B on this metric (theoretical).`);
 }else{$('ratio').textContent='—';$('ratioText').textContent=L('该指标暂无可比规格','No comparable specs for this metric');$('formula').textContent=L('缺失或被排除的数据不参与计算','Missing or excluded values are not calculated');$('resultStatus').textContent=L('请更换指标或选择其他卡型','Try another metric or card');$('equivCount').textContent=''}
 $('comparisonEvidence').innerHTML = [[a,'A'],[b,'B']].map(([card,side]) =>
  `<section><h4>${side} · ${esc(productLabel(card))}</h4>${renderFieldEvidence(card,metric)}</section>`
 ).join('');
 const max=Math.max(x||0,y||0,1);
 $('bars').innerHTML=[[a,na,x,'a'],[b,nb,y,'b']].map(([c,n,total,cls])=>`<div><div class="bar-label"><span>${esc(loc(c.name))} × ${n}</span><strong>${num(total,m.unit)}</strong></div><div class="track">${total!=null?`<div class="fill ${cls}" style="width:${total/max*100}%"></div>`:''}</div></div>`).join('');
 $('matrix').innerHTML=`<div class="matrix-head"><span>${L('指标','Metric')}</span><span>${L('A 总计','A total')}</span><span>${L('B 总计','B total')}</span><span>${L('总倍数','Ratio')}</span><span>${L('单卡梗名','Per-card alias')}</span></div>`+keys.map(k=>{let av=val(a,k),bv=val(b,k);let x=av==null?null:av*na,y=bv==null?null:bv*nb;let alias=nickname(b,k,av,bv);return `<div class="mrow ${k===metric?'active-mrow':''}"><span>${METRICS[k].label}<small style="color:var(--muted);font-size:10px"> ${METRICS[k].unit}${[f(a,k),f(b,k)].some(field=>field?.density_unconfirmed) ? ' *' : ''}</small></span><span data-label="A">${specButton(a,k,x)}</span><span data-label="B">${specButton(b,k,y)}</span><span class="ratio-small" data-label="${L('倍率','Ratio')}">${x!=null&&y>0?fmt(x/y,3)+'×':'—'}</span><span>${alias?`<button class="alias-button" data-alias-metric="${k}" title="${L('切换至','Switch to')} ${esc(METRICS[k].label)}">${esc(alias.name)}!</button>`:k==='power'?`<span class="missing">${L('不命名','No alias')}</span>`:'—'}</span></div>`}).join('');
 const near=av>0?cards.filter(c=>c.id!==a.id && val(c,metric)>0).map(c=>({c,v:val(c,metric),ratio:av/val(c,metric)})).sort((u,v)=>Math.abs(Math.log(u.ratio))-Math.abs(Math.log(v.ratio))).slice(0,4):[];
 $('nearCaption').textContent=L(`以 1 × ${loc(a.name)} 为基准 · ${m.label} · 按对数距离排序`,`1 × ${loc(a.name)} · ${m.label} · Sorted by log distance`)+(av!=null && f(a,metric).density_unconfirmed ? ' · '+densityLabel() : '');
 $('near').innerHTML=near.length?near.map(({c,v,ratio})=>`<div class="near-row"><div><b>${esc(loc(c.name))}</b><small>${esc(loc(c.vendor))} · ${dot(f(c,metric))}${num(v,m.unit)}${f(c,metric).density_unconfirmed ? ' · '+densityLabel() : ''}</small></div><span class="nratio">${fmt(ratio,2)}×</span><button data-ref="${esc(c.id)}">${L('设为 B','Set B')}</button></div>`).join(''):`<div class="empty">${L('暂无足够数据用于寻找近邻。','Not enough data to find matches.')}</div>`;
 $('customRef').textContent=loc(b.name);const d=Number($('divisor').value), tier=$('tier').value.trim()||L('自定义档位','Custom tier');
 $('customResult').textContent=bv!=null&&d>0&&Number.isFinite(d)?`${tier} = ${num(bv/d,m.unit)} · ${loc(a.name)}${av!=null?' ≈ '+fmt(av/(bv/d),2)+' × '+tier:''}${uncertain?' · '+densityLabel():''}`:L('无法折算（参考值或除数无效）','Cannot calculate (invalid reference or divisor)');
 renderRoof(a,b);renderTable();
}
function renderRoof(a,b){const k=$('roofPrecision').value,I=10**Number($('intensity').value),av=val(a,k),bv=val(b,k),aw=val(a,'bw'),bw=val(b,'bw');$('aiLabel').textContent=fmt(I,1)+' FLOP/B';if([av,bv,aw,bw].some(v=>!(v>0))){$('roofRatio').textContent=L('当前组合缺少算力或带宽数据','Compute or bandwidth data missing');$('roofGraph').innerHTML=`<div class="empty">${L('请选择有完整理论规格的卡型和精度。','Choose accelerators and precision with complete peak specs.')}</div>`;return}
 const pa=Math.min(av,I*aw),pb=Math.min(bv,I*bw),warning=specWarning(f(a,k),f(b,k),f(a,'bw'),f(b,'bw'));
 $('roofRatio').innerHTML=`<b>${fmt(pa/pb,2)}×</b> · ${esc(loc(a.name))} ${num(pa,'TFLOPS')} / ${esc(loc(b.name))} ${num(pb,'TFLOPS')}${warning?` <span class="warn">${esc(warning)}</span>`:''}`;
 const W=530,H=175,LEFT=52,R=13,T=13,B=30,w=W-LEFT-R,h=H-T-B;const low=Math.floor(Math.log10(Math.min(aw,bw,av,bv))),high=Math.max(low+1,Math.ceil(Math.log10(Math.max(av,bv))));const X=t=>LEFT+t/4*w,Y=v=>T+(high-Math.log10(Math.max(v,1e-9)))/(high-low)*h;
 const line=(p,band)=>Array.from({length:81},(_,i)=>{let t=i/20;return `${i?'L':'M'}${X(t).toFixed(2)} ${Y(Math.min(p,10**t*band)).toFixed(2)}`}).join(' ');
 let grid='';for(let j=0;j<=4;j++){const xx=X(j);grid+=`<line x1="${xx}" y1="${T}" x2="${xx}" y2="${H-B}" stroke="var(--border)"/><text x="${xx}" y="${H-12}" text-anchor="middle" fill="var(--muted)" font-size="10">${['1','10','100','1k','10k'][j]}</text>`}for(let i=low;i<=high;i++){const yy=Y(10**i);grid+=`<line x1="${LEFT}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="var(--border)"/><text x="${LEFT-6}" y="${yy+3}" text-anchor="end" fill="var(--muted)" font-size="10">${fmt(10**i,2)}</text>`}
 const ix=X(Math.log10(I));$('roofGraph').innerHTML=`<svg class="roof-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Roofline 上界曲线，A 绿色 B 蓝色','Roofline ceilings: A green, B blue')}"><text x="${LEFT}" y="9" font-size="9" fill="var(--muted)">TFLOPS · LOG SCALE</text>${grid}<path d="${line(av,aw)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><path d="${line(bv,bw)}" fill="none" stroke="var(--blue)" stroke-width="2.5"/><line x1="${ix}" y1="${T}" x2="${ix}" y2="${H-B}" stroke="var(--muted)" stroke-dasharray="4 4"/><circle cx="${ix}" cy="${Y(pa)}" r="4" fill="var(--accent)"/><circle cx="${ix}" cy="${Y(pb)}" r="4" fill="var(--blue)"/></svg>`;
}
function renderTable(){const q=$('search').value.trim().toLowerCase(),vendor=$('vendor').value,sort=$('sort').value;let list=cards.filter(c=>(vendor==='all'||c.vendor===vendor)&&[c.name,c.vendor,c.arch,c.stack,c.form,EN[c.name],EN[c.vendor],EN[c.arch],EN[c.form]].join(' ').toLowerCase().includes(q));if(sort!=='default')list.sort((a,b)=>(val(b,sort)??-1)-(val(a,sort)??-1));$('tableBody').innerHTML=list.map(c=>`<tr><td><b>${esc(loc(c.name))}</b><small>${esc(loc(c.vendor))} · ${esc(loc(c.arch))} · ${esc(loc(c.form))}</small></td>${keys.map(k=>`<td data-label="${esc(METRICS[k].label)} · ${METRICS[k].unit}">${specButton(c,k,val(c,k))}</td>`).join('')}<td><button data-id="${c.id}" data-action="a">A</button><button data-id="${c.id}" data-action="b">B</button><button data-id="${c.id}" data-action="detail" aria-label="${esc(loc(c.name))} ${L('数据来源','sources')}">${L('来源','Sources')}</button></td></tr>`).join('')||`<tr><td colspan="${keys.length + 2}" class="empty">${L('没有匹配的卡型。','No matching accelerators.')}</td></tr>`;$('tableCount').textContent=L(`显示 ${list.length} / ${cards.length} 个型号 · 点击来源查看字段级证据`,`Showing ${list.length} / ${cards.length} models · Open Sources for field-level evidence`)}
function renderReferences(evidence) {
 const items = Object.entries(evidence).map(([id,locator]) => {
  const source = DATA.sources[id];
  return `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(loc(source.title))} ↗</a>
   <div>${esc(loc(locator))}</div></li>`;
 });
 return `<ul class="evidence-list">${items.join('')}</ul>`;
}
function renderFieldEvidence(card, key) {
 const field = f(card, key);
 const m = METRICS[key];
 if (!field) {
  const reason = card.withheld?.[key];
  const explanation = reason ? loc(reason.note) : L('暂无可用于此项换算的规格。','No comparable specification is recorded.');
  const review = reason ? `<p>${L('核对日期','Checked on')} <time>${esc(reason.checked_on)}</time></p>${renderReferences(reason.evidence)}` : '';
  return `<div class="detail-row"><strong>${m.label} · —</strong><p>${esc(explanation)}</p>${review}</div>`;
 }
 const excluded = field.status === 'estimate' && $('strict').checked;
 const note = field.note ? `<p>${esc(loc(field.note))}</p>` : '';
 return `<div class="detail-row">
  <strong>${m.label} · ${num(field.value,m.unit)}</strong>
  <p class="evidence-meta">${dot(field)}${esc(statusNames[field.status])}${field.density_unconfirmed ? ' · '+densityLabel() : ''} · ${L('核对日期','Checked on')} <time>${esc(field.checked_on)}</time>${excluded ? L(' · 已从本次计算排除',' · Excluded from this calculation') : ''}</p>
  ${note}${renderReferences(field.evidence)}</div>`;
}
function showDetail(card, key=null) {
 detailCard = card;
 detailField = key;
 $('detailTitle').textContent = productLabel(card);
 const description = [loc(card.arch),loc(card.form),card.stack].filter(Boolean).map(esc).join(' · ');
 const note = card.note ? `<br>${esc(loc(card.note))}` : '';
 $('detailBody').innerHTML = `<p class="footnote">${description}${note}</p>` +
  (key ? [key] : keys).map(k => renderFieldEvidence(card,k)).join('');
 if (!$('detail').open) $('detail').showModal();
}
init();
