// Scenarios Library interactivity
const qs = s => document.querySelector(s);
const qsa = s => Array.from(document.querySelectorAll(s));
const tableBody = document.querySelector('#scenarios-table tbody');

function loadData(){
  const override = localStorage.getItem('scenario_library_rows');
  if(override){
    try { return JSON.parse(override); } catch(e){ console.warn('Bad override JSON', e); }
  }
  const block = document.getElementById('scenarios-data');
  const json = JSON.parse(block.textContent);
  return json.rows;
}
let rows = loadData();

function populateFilters(){
  const brandSel = qs('#brand-filter');
  const marketSel = qs('#market-filter');
  const brands = Array.from(new Set(rows.flatMap(r => r.brands))).sort();
  const markets = Array.from(new Set(rows.map(r => r.market))).sort();
  brands.forEach(b => { const o=document.createElement('option'); o.value=b; o.textContent=b; brandSel.appendChild(o); });
  markets.forEach(m => { const o=document.createElement('option'); o.value=m; o.textContent=m; marketSel.appendChild(o); });
}
populateFilters();

let state = { sortKey: 'name', sortDir: 'asc', q: '', brand: '', market: '', type: '' };

function render(){
  const search = state.q.toLowerCase();
  const filtered = rows.filter(r => {
    const matchesText = !search || [
      r.name, r.description, r.market, r.materialType,
      ...(r.brands||[]), ...(r.users||[]),
      `${r.forecastVersion?.type} ${r.forecastVersion?.month} ${r.forecastVersion?.year}`
    ].join(' ').toLowerCase().includes(search);
    const matchesBrand = !state.brand || (r.brands||[]).includes(state.brand);
    const matchesMarket = !state.market || r.market === state.market;
    const matchesType = !state.type || (r.forecastVersion?.type === state.type);
    return matchesText && matchesBrand && matchesMarket && matchesType;
  });

  const sorted = filtered.sort((a,b) => {
    const k = state.sortKey;
    const av = (k==='forecastVersion')
      ? `${a.forecastVersion?.type||''} ${a.forecastVersion?.year||''} ${a.forecastVersion?.month||''}`
      : (Array.isArray(a[k]) ? a[k].join(', ') : (a[k]||''));
    const bv = (k==='forecastVersion')
      ? `${b.forecastVersion?.type||''} ${b.forecastVersion?.year||''} ${b.forecastVersion?.month||''}`
      : (Array.isArray(b[k]) ? b[k].join(', ') : (b[k]||''));
    return state.sortDir==='asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
  });

  tableBody.innerHTML = sorted.map(r => {
    const fv = r.forecastVersion ? `${r.forecastVersion.type} — ${r.forecastVersion.month} ${r.forecastVersion.year}` : '';
    const brands = (r.brands||[]).map(b=>`<span class="pill">${b}</span>`).join('');
    const users = (r.users||[]).join(', ');
    return `<tr>
      <td><a class="scenario-link" href="scenario.html?id=${encodeURIComponent(r.id)}" onclick="return openScenario('${r.id}')">${r.name}</a></td>
      <td>${r.description||''}</td>
      <td>${brands}</td>
      <td>${r.market||''}</td>
      <td>${fv}</td>
      <td>${r.selectedPeriod||''}</td>
      <td>${r.selectedTime||''}</td>
      <td>${r.materialType||''}</td>
      <td>${users}</td>
    </tr>`;
  }).join('');
}
render();

qsa('thead th').forEach(th => {
  th.addEventListener('click', () => {
    const key = th.getAttribute('data-key');
    if(!key) return;
    if(state.sortKey === key){ state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc'; }
    else { state.sortKey = key; state.sortDir = 'asc'; }
    render();
  });
});

qs('#search').addEventListener('input', (e) => { state.q = e.target.value || ''; render(); });
qs('#brand-filter').addEventListener('change', (e) => { state.brand = e.target.value || ''; render(); });
qs('#market-filter').addEventListener('change', (e) => { state.market = e.target.value || ''; render(); });
qs('#type-filter').addEventListener('change', (e) => { state.type = e.target.value || ''; render(); });
qs('#reset').addEventListener('click', () => {
  state = { sortKey: 'name', sortDir: 'asc', q: '', brand: '', market: '', type: '' };
  qs('#search').value = ''; qs('#brand-filter').value=''; qs('#market-filter').value=''; qs('#type-filter').value='';
  render();
});

window.openScenario = (id) => {
  localStorage.setItem('scenario_library_rows', JSON.stringify(rows));
  localStorage.setItem('scenario_library_selected', id);
  return true;
};
