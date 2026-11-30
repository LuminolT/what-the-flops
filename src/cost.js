const costStreams = ['cached', 'uncached', 'output'];
const costRateIds = ['cached-rate', 'uncached-rate', 'output-rate'];
const costFlowIds = ['cached-tps', 'uncached-tps', 'compute-tps', 'total-tps', 'output-tps'];
const costEl = id => document.getElementById('cost-' + id);
const costNumber = id => costEl(id).valueAsNumber;
const hoursInDay = 24;
const daysInMonth = 30;
const rentalHours = {hour: 1, day: hoursInDay, month: hoursInDay * daysInMonth};
const rentalQuotes = new Map();
function rememberRental(rentId) {
 rentalQuotes.set(rentId, {amount: costNumber(rentId), period: costEl(rentId + '-period').value});
}
function hourlyRental(rentId) {
 const quote = rentalQuotes.get(rentId);
 return quote.amount / rentalHours[quote.period];
}
function displayRental(rentId) {
 const quote = rentalQuotes.get(rentId);
 const period = costEl(rentId + '-period').value;
 // Convert from the entered quote so rounding in the display never compounds.
 if (period === quote.period) costEl(rentId).value = Number.isFinite(quote.amount) ? quote.amount : '';
 else setCostNumber(rentId, quote.amount * (rentalHours[period] / rentalHours[quote.period]));
}
function switchClusterRentBasis(perNode) {
 const from = perNode ? 'cluster-rent' : 'node-rent';
 const to = perNode ? 'node-rent' : 'cluster-rent';
 const count = costNumber('cluster-count');
 if (!Number.isInteger(count) || count < 1 || !costEl(from).validity.valid) return;
 const quote = rentalQuotes.get(from);
 const amount = perNode ? quote.amount / count : quote.amount * count;
 rentalQuotes.set(to, {amount, period: quote.period});
 costEl(to + '-period').value = costEl(from + '-period').value;
 displayRental(to);
}
const costStreamLabels = () => [L('缓存命中输入','Cached input'), L('未缓存输入','Uncached input'), L('输出','Output')];
const costMoney = value => '¥' + fmt(value, 2);
const manualCostRates = new Map();
let costCatalogLocale, costPreviousMode, costPreviousTopology, costPreviousUnit;

function modelTierLabel(price) {
 return price.model + (price.tier ? ' · ' + loc(price.tier) : '');
}

function modelSource(price) {
 return `<a href="${esc(price.url)}" target="_blank" rel="noopener noreferrer" title="${esc(price.source)}">${esc(price.provider)} ↗</a> · ${esc(price.checked_on)}`;
}

function renderPriceCatalog() {
 const select = costEl('model');
 const selected = select.value || MODEL_PRICES[0].id;
 const providers = [...new Set(MODEL_PRICES.map(price => price.provider))];
 select.innerHTML = providers.map(provider => {
  const options = MODEL_PRICES.filter(p => p.provider === provider).map(price =>
   `<option value="${esc(price.id)}">${esc(modelTierLabel(price))}</option>`);
  return `<optgroup label="${esc(provider)}">${options.join('')}</optgroup>`;
 }).join('') + `<option value="custom">${L('自定义单价','Custom prices')}</option>`;
 select.value = selected;
 costEl('price-rows').innerHTML = MODEL_PRICES.map(price =>
  `<tr><th scope="row"><button type="button" class="spec-source" data-price-id="${esc(price.id)}">${esc(modelTierLabel(price))}</button></th>${costStreams.map(key => `<td>${fmt(price[key],4)}</td>`).join('')}<td>${esc(loc(price.scope))}<br>${modelSource(price)}</td></tr>`
 ).join('');
 costCatalogLocale = lang;
}

function loadCostRates() {
 const id = costEl('model').value;
 const price = MODEL_PRICES.find(p => p.id === id);
 const draft = manualCostRates.get(id);
 costRateIds.forEach((id,i) => {
  const input = costEl(id);
  input.readOnly = Boolean(price && price.pricing_status !== 'unpublished');
  if (input.readOnly) input.value = price[costStreams[i]];
  else if (draft) input.value = draft[i];
  else if (price) input.value = '';
 });
}

function setCostNumber(id, value) {
 costEl(id).value = Number.isFinite(value) ? Number(value.toPrecision(14)) : '';
}

// Input-token shares refer to the same interval and scope as the measured rate.
function costInputFlows(mode) {
 if (mode === 'direct') {
  return {cached: costNumber('cached-tps'), uncached: costNumber('uncached-tps')};
 }
 const hitPercent = costNumber('hit-rate');
 const missPercent = 100 - hitPercent;
 if (mode === 'compute') {
  const uncached = costNumber('compute-tps');
  const cached = missPercent > 0 ? uncached * (hitPercent / missPercent) : NaN;
  return {cached, uncached};
 }
 const total = costNumber('total-tps');
 return {cached: total * (hitPercent / 100), uncached: total * (missPercent / 100)};
}

// Preserve the workload when its units, aggregation or cache representation changes.
function changeCostView(id) {
 const unit = costEl('unit').value;
 const topology = costEl('topology').value;
 const mode = costEl('mode').value;
 if (id === 'unit' && unit !== costPreviousUnit) {
  const scale = unit === 'tpm' ? 60 : 1 / 60;
  costFlowIds.forEach(key => setCostNumber(key, costNumber(key) * scale));
 }
 if (id === 'topology' && topology !== costPreviousTopology) {
  costFlowIds.forEach(key => {
   const nodes = costNumber(key === 'output-tps' ? 'd-count' : 'p-count');
   if (Number.isInteger(nodes) && nodes > 0) {
    setCostNumber(key, costNumber(key) * (topology === 'pd' ? 1 / nodes : nodes));
   }
  });
 }
 if (id === 'mode' && mode !== costPreviousMode) {
  const {cached, uncached} = costInputFlows(costPreviousMode);
  const total = cached + uncached;
  if (costPreviousMode === 'direct') {
   setCostNumber('hit-rate', total === 0 ? 0 : (cached / total) * 100);
  }
  if (mode === 'direct') {
   setCostNumber('cached-tps', cached);
   setCostNumber('uncached-tps', uncached);
  } else if (mode === 'compute') {
   setCostNumber('compute-tps', uncached);
  } else {
   setCostNumber('total-tps', total);
  }
 }
 costPreviousMode = mode;
 costPreviousTopology = topology;
 costPreviousUnit = unit;
}

function initCost() {
 costPreviousMode = costEl('mode').value;
 costPreviousTopology = costEl('topology').value;
 costPreviousUnit = costEl('unit').value;
 renderPriceCatalog();
 loadCostRates();
 const section = document.getElementById('cost');
 section.querySelectorAll('select[data-rent-for]').forEach(select => rememberRental(select.dataset.rentFor));
 costEl('price-rows').addEventListener('click', event => {
  const button = event.target.closest('button[data-price-id]');
  if (!button) return;
  costEl('model').value = button.dataset.priceId;
  loadCostRates();
  costEl('price-catalog').open = false;
  costEl('model').focus();
  renderCost();
 });
 section.addEventListener('change', event => {
  const select = event.target;
  if (select.tagName !== 'SELECT') return;
  const id = select.id.slice(5);
  const rentId = select.dataset.rentFor;
  if (rentId) displayRental(rentId);
  else if (id === 'model') loadCostRates();
  else changeCostView(id);
  renderCost();
 });
 section.addEventListener('input', event => {
  if (event.target.tagName !== 'INPUT') return;
  const id = event.target.id.slice(5);
  if (event.target.name === 'cluster-rent-mode') switchClusterRentBasis(costEl('rent-node-mode').checked);
  if (rentalQuotes.has(id)) rememberRental(id);
  if (costRateIds.includes(id) && !event.target.readOnly) {
   manualCostRates.set(costEl('model').value, costRateIds.map(key => costEl(key).value));
  }
  renderCost();
 });
}

// All streams refer to the same active wall-clock interval. Rental covers all 24 hours.
function priceCostDay(flows, prices, sellingPrices, unitSeconds, utilization, hourlyRent) {
 const activeHours = hoursInDay * utilization;
 const tokens = flows.map(flow => flow / unitSeconds * 3600 * activeHours);
 const listAmounts = tokens.map((count, i) => count / 1e6 * prices[i]);
 const listRevenue = listAmounts.reduce((sum, amount) => sum + amount, 0);
 const amounts = tokens.map((count, i) => count / 1e6 * sellingPrices[i]);
 const revenue = amounts.reduce((sum, amount) => sum + amount, 0);
 const rent = hourlyRent * hoursInDay;
 const profit = revenue - rent;
 const margin = revenue > 0 ? 100 * (profit / revenue) : null;
 const breakEvenFactor = listRevenue > 0 ? rent / listRevenue : null;
 const breakEvenRates = breakEvenFactor === null ? [] : prices.map(rate => rate * breakEvenFactor);
 const values = [...tokens, ...sellingPrices, ...amounts, revenue, rent, profit, profit * daysInMonth, ...breakEvenRates];
 if (margin !== null) values.push(margin);
 if (breakEvenFactor !== null) values.push(100 * breakEvenFactor);
 if (!values.every(Number.isFinite)) return null;
 return {activeHours,tokens,amounts,revenue,rent,profit,margin,breakEvenFactor,breakEvenRates};
}

function renderBreakEven(day) {
 const labels = costStreamLabels();
 const title = L('保本成交价','Break-even selling prices');
 let body;
 if (day.breakEvenFactor !== null) {
  body = `<p>${L('维持当前三档相对单价，覆盖 24 小时租金需按参考价的','At the current price mix, covering 24 hours of rental requires')} <strong>${fmt(day.breakEvenFactor * 100, 2)}%</strong>${L(' 收费。下列为每百万 token 的保本成交价。',' of the reference rates. Break-even prices per million tokens are shown below.')}</p>
  <dl class="cost-be-rates">${labels.map((label,i) => `<div><dt>${label}</dt><dd id="cost-be-${costStreams[i]}">¥${formatUnitPrice(day.breakEvenRates[i])}</dd></div>`).join('')}</dl>`;
 } else {
  body = `<p>${day.rent > 0 ? L('当前没有可计费流量或有效单价，按此价格比例无法覆盖租金。','With no billable volume or effective rate, this price mix cannot cover rental.')
   : L('租金和按参考价计算的流水均为零，无法确定唯一的保本价。','Rental and reference revenue are both zero. There is no unique break-even rate.')}</p>`;
 }
 costEl('infra').innerHTML = `<h3>${title}</h3>${body}`;
}

function formatUnitPrice(value) {
 if (value > 0 && value < 0.000001) return value.toExponential(2);
 return fmt(value, 6);
}

function renderCost() {
 if (costCatalogLocale !== lang) renderPriceCatalog();
 const pd = costEl('topology').value === 'pd';
 const perNodeRent = costEl('rent-node-mode').checked;
 const mode = costEl('mode').value;
 const unit = costEl('unit').value.toUpperCase();
 const price = MODEL_PRICES.find(p => p.id === costEl('model').value);
 costEl('pd-fields').hidden = !pd;
 costEl('cluster-fields').hidden = pd;
 costEl('total-rent-fields').hidden = perNodeRent;
 costEl('node-rent-fields').hidden = !perNodeRent;
 costEl('direct').hidden = mode !== 'direct';
 costEl('estimate').hidden = mode === 'direct';
 costEl('hit').hidden = mode !== 'hit';
 costEl('compute').hidden = mode !== 'compute';
 costEl('compute-note').hidden = mode !== 'compute';
 const scope = pd ? L('输入填每台 P 的吞吐，输出填每台 D 的吞吐。','Enter input per prefill node and output per decode node.')
                  : L('填写整个集群的输入和输出吞吐。','Enter total input and output throughput across the cluster.');
 costEl('throughput-scope').textContent = scope;
 document.querySelectorAll('#cost [data-cost-unit]').forEach(el => {el.textContent = unit;});
 costEl('price-source').innerHTML = price
  ? `${modelSource(price)}<br>${esc(loc(price.scope))}`
  : L('自定义参考单价，单位为元 / 百万 token。','Custom reference prices in CNY per million tokens.');
 if (price?.provider === 'DeepSeek') {
  costEl('price-source').append(' ' + L('本次将选中的时段单价用于全部流量。','This scenario applies the selected time-band price to all traffic.'));
 }

 const hitPercent = costNumber('hit-rate');
 const hitError = mode === 'compute' && hitPercent === 100
  ? L('命中率为 100% 时，纯 Compute 吞吐无法确定总输入。请选择「已知总输入」并填写实测值。',
      'At a 100% hit rate, compute throughput cannot determine total input. Select “Split measured total input” and enter the measured rate.')
  : '';
 costEl('hit-rate').setCustomValidity(hitError);
 const invalid = [...document.querySelectorAll('#cost input[type="number"]')].filter(input => {
  const active = !input.closest('[hidden]') && !input.disabled;
  const bad = active && (!Number.isFinite(input.valueAsNumber) || !input.validity.valid);
  input.toggleAttribute('data-invalid', bad);
  if (bad) input.setAttribute('aria-invalid','true');
  else input.removeAttribute('aria-invalid');
  return bad;
 });
 const inputScale = pd ? costNumber('p-count') : 1;
 const outputScale = pd ? costNumber('d-count') : 1;
 const {cached, uncached} = costInputFlows(mode);
 const flows = [inputScale * cached, inputScale * uncached, outputScale * costNumber('output-tps')];
 const prices = costRateIds.map(costNumber);
 const multiplier = costNumber('discount') / 100;
 const sellingPrices = prices.map(rate => rate >= 0 && multiplier >= 0 ? rate * multiplier : NaN);
 costStreams.forEach((stream,i) => {
  const amount = sellingPrices[i];
  costEl(stream + '-selling').textContent = Number.isFinite(amount) ? '¥' + formatUnitPrice(amount) : '—';
 });
 let rent = hourlyRental('cluster-rent');
 if (pd) {
  rent = inputScale * hourlyRental('p-rent') + outputScale * hourlyRental('d-rent');
 } else if (perNodeRent) {
  const count = costNumber('cluster-count');
  rent = count * hourlyRental('node-rent');
  const period = costEl('node-rent-period');
  const total = rent * rentalHours[period.value];
  costEl('node-rent-summary').textContent = costEl('cluster-count').validity.valid && costEl('node-rent').validity.valid && Number.isFinite(total)
   ? `${fmt(count,0)} × ${fmt(costNumber('node-rent'),6)} = ${fmt(total,6)} ${period.selectedOptions[0].textContent}` : '';
 }
 const day = invalid.length ? null : priceCostDay(flows, prices, sellingPrices, unit === 'TPM' ? 60 : 1,
  costNumber('utilization')/100, rent);
 const error = costEl('error');
 error.hidden = Boolean(day);
 const summary = costEl('input-summary');
 if (!day) {
  summary.textContent = hitError;
  const missingQuote = price?.pricing_status === 'unpublished' && prices.some(Number.isNaN);
  error.textContent = hitError || (missingQuote ? L('官方单价待公布，请填写缓存命中、未命中和输出单价以试算。','Official prices are pending. Enter assumed cached, uncached and output rates to calculate.')
                                    : invalid.length ? L('请检查标出的字段及其取值范围。','Check the highlighted fields and their allowed ranges.')
                                                 : L('数值超出可计算范围。','These values exceed the calculation range.'));
  for (const id of ['profit','daily','rental','monthly','margin','active-hours']) costEl(id).textContent = '—';
  costEl('profit').removeAttribute('data-sign');
  costEl('breakdown').replaceChildren();
  costEl('infra').replaceChildren();
  return;
 }
 error.textContent = '';
 const totalInput = fmt(flows[0] + flows[1], 3) + ' ' + unit;
 const clusterInput = L('整集群总输入','Total cluster input');
 if (mode === 'compute') {
  const miss = formatUnitPrice(100 - hitPercent) + '%';
  summary.textContent = `${clusterInput} = ${fmt(flows[1],3)} ${unit} ÷ ${miss} = ${totalInput} · ${L('缓存命中','Cached')} ${fmt(flows[0],3)} ${unit}`;
 } else {
  summary.textContent = `${clusterInput} = ${totalInput}`;
 }
 costEl('profit').textContent = costMoney(day.profit);
 costEl('profit').dataset.sign = day.profit < 0 ? 'negative' : 'positive';
 costEl('daily').textContent = costMoney(day.revenue);
 costEl('rental').textContent = costMoney(day.rent);
 costEl('monthly').textContent = costMoney(day.profit * daysInMonth);
 costEl('margin').textContent = day.margin === null ? '—' : fmt(day.margin,2)+'%';
 costEl('active-hours').textContent = fmt(day.activeHours, 3) + ' h';
 costEl('breakdown').innerHTML = costStreamLabels().map((label,i) =>
  `<tr><th scope="row">${label}</th><td>${fmt(flows[i],3)}</td><td>${fmt(day.tokens[i],2)}</td><td>${costMoney(day.amounts[i])}</td></tr>`
 ).join('');
 renderBreakEven(day);
}
