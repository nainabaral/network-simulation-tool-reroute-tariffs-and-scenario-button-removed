// Reroute logic (v7) — Select flow by table row; no flow dropdown, no chips, no instructions.
const qs = s => document.querySelector(s);
const qsa = s => Array.from(document.querySelectorAll(s));

function loadFlows(){
  try{
    const saved = JSON.parse(localStorage.getItem('scenario_scope_flows')||'null');
    if(saved && saved.length) return saved;
  }catch(e){}
  const brands = ["Oncology OPU","Cardio OPU","Immunology OPU","Respiratory OPU"];
  const types = ["Finished Goods","API","Intermediates","Packaging"];
  const materials = ["NVS-4210","API-7781","IMD-3390","PKG-8842","API-2250","FG-9001"];
  const temps = ["Yes","No"]; const plm = ["Dev","Approved","Sunset"];
  const rand = arr => arr[Math.floor(Math.random()*arr.length)];
  return Array.from({length:8}).map((_,i)=>({ id:`FLW-${100+i}`, brand:rand(brands), type:rand(types), material:rand(materials), temp:rand(temps), plm:rand(plm)}));
}
const flows = loadFlows();

// Sites data
const defaultNodes = ["Basel-DC","Dublin-Plant","Singapore-Hub","Tokyo-DC","New Jersey-DC","Hamburg-DC","São Paulo-DC","Los Angeles-DC","Shanghai-DC"];
let userNodes = JSON.parse(localStorage.getItem('scenario_nodes')||'[]');
const nodeSelect = qs('#node-select'); const anchorSelect = qs('#anchor-select');
function refreshNodeSelect(){
  const all = Array.from(new Set([...defaultNodes, ...userNodes]));
  nodeSelect.innerHTML = all.map(n=>`<option value="${n}">${n}</option>`).join('');
}
refreshNodeSelect();

// Keep per-flow site list in storage
const flowSites = JSON.parse(localStorage.getItem('scenario_reroute_sites')||'{}');
flows.forEach(f=>{ if(!flowSites[f.id]) flowSites[f.id] = ["Site A","Site B","Site C"]; });
function refreshAnchorSelect(flowId){
  const list = flowSites[flowId] || [];
  anchorSelect.innerHTML = list.map(s=>`<option value="${s}">${s}</option>`).join('');
}

// Table render + selection handling
const tbody = qs('#flows-table tbody');
tbody.innerHTML = flows.map(f => `
  <tr data-id="${f.id}">
    <td><input type="checkbox" class="row-check" data-id="${f.id}"></td>
    <td>${f.id}</td>
    <td>${f.brand}</td>
    <td>${f.type}</td>
    <td>${f.material}</td>
    <td>${f.temp}</td>
    <td>${f.plm}</td>
  </tr>`).join('');

// select-all checkbox
qs('#th-select-all').addEventListener('change', (e)=>{ qsa('.row-check').forEach(ch => ch.checked = e.target.checked); });

function getSelectedFlowId(){
  const first = qsa('.row-check:checked')[0];
  return first ? first.getAttribute('data-id') : null;
}

// Initialize anchor select to first row (if any)
const initialId = flows[0]?.id;
if(initialId){ refreshAnchorSelect(initialId); }

// Create Node
qs('#create-node').addEventListener('click', () => {
  const name = prompt('Enter new node name (e.g., Basel-DC):');
  if(!name) return;
  userNodes.push(name);
  localStorage.setItem('scenario_nodes', JSON.stringify(userNodes));
  refreshNodeSelect();
});

// Apply operation using selects only
qs('#apply-op').addEventListener('click', () => {
  const flowId = getSelectedFlowId();
  if(!flowId){ alert('Select a flow (checkbox) in the table first.'); return; }
  const op = qs('#op-select').value;
  const route = flowSites[flowId] || [];
  const node = nodeSelect.value;
  const anchor = anchorSelect.value;

  switch(op){
    case 'add_start':
      route.unshift(node); break;
    case 'add_end':
      route.push(node); break;
    case 'add_between': {
      const idx = route.indexOf(anchor);
      if(idx===-1){ alert('Pick an existing site to insert after.'); return; }
      route.splice(idx+1,0,node); break;
    }
    case 'remove': {
      const idx = route.indexOf(anchor);
      if(idx===-1){ alert('Pick an existing site to remove.'); return; }
      route.splice(idx,1); break;
    }
    case 'replace': {
      const idx = route.indexOf(anchor);
      if(idx===-1){ alert('Pick an existing site to replace.'); return; }
      route[idx]=node; break;
    }
  }
  flowSites[flowId] = route;
  localStorage.setItem('scenario_reroute_sites', JSON.stringify(flowSites));
  refreshAnchorSelect(flowId);
});

// Update anchor options when row selection changes (first checked row drives it)
tbody.addEventListener('change', (e) => {
  if(e.target.classList.contains('row-check')){
    const id = getSelectedFlowId();
    if(id) refreshAnchorSelect(id);
  }
});
