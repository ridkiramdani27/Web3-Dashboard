/* =============================================
   W3VAULT — Web3 Dashboard — script.js
============================================= */

'use strict';

// =============================================
// DATA
// =============================================
const TOKENS = [
  { sym:'ETH',  name:'Ethereum',      icon:'⟠',  bg:'#1a2040', balance:2.481,   price:3380,  change:0, id:'ethereum' },
  { sym:'BTC',  name:'Bitcoin',       icon:'₿',  bg:'#2a1a10', balance:0.142,   price:67420, change:0, id:'bitcoin' },
  { sym:'SOL',  name:'Solana',        icon:'◎',  bg:'#1a1040', balance:18.5,    price:148,   change:0, id:'solana' },
  { sym:'USDC', name:'USD Coin',      icon:'◈',  bg:'#0a1a2a', balance:12400,   price:1,     change:0, id:'usd-coin' },
  { sym:'LINK', name:'Chainlink',     icon:'⬡',  bg:'#0a1a0a', balance:142,     price:18.4,  change:0, id:'chainlink' },
  { sym:'UNI',  name:'Uniswap',       icon:'🦄',  bg:'#1a0a1a', balance:85,      price:9.82,  change:0, id:'uniswap' },
  { sym:'AAVE', name:'Aave',          icon:'👻',  bg:'#1a1a0a', balance:12.3,    price:102,   change:0, id:'aave' },
  { sym:'MATIC',name:'Polygon',       icon:'⬟',  bg:'#14082a', balance:1240,    price:0.91,  change:0, id:'matic-network' },
];

const GAINERS = [
  { sym:'PEPE',  name:'Pepe',       icon:'🐸', price:'$0.0000142', pct:+28.4 },
  { sym:'ARB',   name:'Arbitrum',   icon:'◉',  price:'$1.24',      pct:+12.7 },
  { sym:'OP',    name:'Optimism',   icon:'⊕',  price:'$2.18',      pct:+9.3  },
  { sym:'IMX',   name:'Immutable',  icon:'⬡',  price:'$2.41',      pct:+8.1  },
  { sym:'STX',   name:'Stacks',     icon:'◧',  price:'$2.89',      pct:+7.6  },
];

const LOSERS = [
  { sym:'SHIB',  name:'Shiba Inu',  icon:'🐕', price:'$0.0000248', pct:-14.2 },
  { sym:'APE',   name:'ApeCoin',    icon:'🦍', price:'$1.08',      pct:-9.8  },
  { sym:'GMT',   name:'STEPN',      icon:'👟', price:'$0.24',      pct:-7.3  },
  { sym:'DYDX',  name:'dYdX',       icon:'◈',  price:'$2.14',      pct:-6.1  },
  { sym:'1INCH', name:'1inch',      icon:'⚔',  price:'$0.58',      pct:-5.4  },
];

const WATCHLIST = [
  { sym:'BNB',  name:'BNB Chain', icon:'◆', price:398.20,  pct:+2.1,  alert:true  },
  { sym:'ADA',  name:'Cardano',   icon:'◍', price:0.524,   pct:-1.4,  alert:false },
  { sym:'AVAX', name:'Avalanche', icon:'◭', price:38.40,   pct:+4.8,  alert:false },
  { sym:'DOT',  name:'Polkadot',  icon:'⬤', price:8.92,    pct:-0.7,  alert:true  },
  { sym:'ATOM', name:'Cosmos',    icon:'⊛', price:10.24,   pct:+1.9,  alert:false },
];

const TRANSACTIONS = [
  { type:'recv', label:'Received ETH',   hash:'0x4f2a...8b3c', amount:'+0.5 ETH',  usd:'+$1,690',  time:'2m ago',   status:'confirmed' },
  { type:'swap', label:'Swapped USDC→ETH',hash:'0x7e1b...2a9d', amount:'0.3 ETH',   usd:'$1,014',   time:'18m ago',  status:'confirmed' },
  { type:'send', label:'Sent USDC',       hash:'0x9c3f...4e1a', amount:'-500 USDC', usd:'-$500',    time:'1h ago',   status:'confirmed' },
  { type:'recv', label:'Received SOL',    hash:'0x2d8e...7f4b', amount:'+5 SOL',    usd:'+$740',    time:'3h ago',   status:'confirmed' },
  { type:'send', label:'Sent ETH',        hash:'0xb1a2...c3d4', amount:'-0.1 ETH',  usd:'-$338',    time:'5h ago',   status:'confirmed' },
  { type:'swap', label:'Swapped ETH→LINK',hash:'0xe5f6...a7b8', amount:'10 LINK',   usd:'$184',     time:'8h ago',   status:'confirmed' },
];

const ALLOC_COLORS = [
  '#00e5ff','#00ff88','#ffd166','#a855f7',
  '#ff3868','#4ade80','#60a5fa','#fb923c'
];

// =============================================
// STATE
// =============================================
let walletConnected = false;
let currentPage = 'dashboard';
let currentRange = '1D';
let currentMoverType = 'gainers';
let priceData = {};
let activeTokenSym = null;
let gasInterval, tickerInterval, chartInterval;

// =============================================
// UTILS
// =============================================
function fmt(n, dec = 2) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}
function fmtK(n) {
  if (n >= 1e6) return '$' + (n/1e6).toFixed(2) + 'M';
  if (n >= 1e3) return '$' + (n/1e3).toFixed(1) + 'K';
  return '$' + fmt(n);
}

function showToast(msg, color = '#00e5ff') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.style.borderColor = color;
  t.style.color = color;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

function randBetween(a, b) { return a + Math.random() * (b - a); }

const STORAGE_KEY = 'w3vault-state';

function getTokenBySym(sym) {
  return TOKENS.find(t => t.sym === sym);
}

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (stored.walletConnected) walletConnected = true;
    if (stored.watchlist) {
      WATCHLIST.length = 0;
      stored.watchlist.forEach(w => WATCHLIST.push(w));
    }
    if (stored.page) {
      const pageId = `page-${stored.page}`;
      if (document.getElementById(pageId)) {
        currentPage = stored.page;
      }
    }
    if (stored.balances) {
      stored.balances.forEach(b => {
        const token = TOKENS.find(t => t.sym === b.sym);
        if (token) token.balance = b.balance;
      });
    }
  } catch (e) {}
}

function saveState() {
  try {
    const balances = TOKENS.map(t => ({ sym: t.sym, balance: t.balance }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      walletConnected,
      page: currentPage,
      watchlist: WATCHLIST,
      balances,
    }));
  } catch (e) {
    // ignore storage errors (e.g., private mode, quota exceeded)
  }
}

function showPage(pageId) {
  const pageEl = document.getElementById(`page-${pageId}`);
  if (!pageEl) {
    // Fallback to dashboard if page doesn't exist
    pageId = 'dashboard';
  }

  currentPage = pageId;
  document.querySelectorAll('.page').forEach(p => {
    const isActive = p.id === `page-${pageId}`;
    p.hidden = !isActive;
    p.classList.toggle('active', isActive);
  });
  document.querySelectorAll('.nav-item[data-page]').forEach(n => {
    n.classList.toggle('active', n.dataset.page === pageId);
  });
  const titleTag = document.querySelector('.title-tag');
  if (titleTag) titleTag.textContent = `// ${pageId.toUpperCase()}`;
  saveState();
}

async function fetchPrices() {
  try {
    const ids = TOKENS.map(t => t.id).join(',');
    const response = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
    if (!response.ok) throw new Error('API fetch failed');
    const data = await response.json();
    TOKENS.forEach(token => {
      const coinData = data[token.id];
      if (coinData) {
        const oldPrice = token.price;
        token.price = coinData.usd;
        token.change = coinData.usd_24h_change || 0;
        // Update change based on old price if needed, but API provides 24h change
      }
    });
  } catch (e) {
    console.warn('Failed to fetch prices:', e);
    // Fallback: simulate small changes
    TOKENS.forEach(t => {
      const delta = t.price * randBetween(-0.005, 0.005);
      t.price = Math.max(0.001, t.price + delta);
      t.change = parseFloat((t.change + randBetween(-0.5, 0.5)).toFixed(2));
    });
  }
}

function updatePrices() {
  fetchPrices().then(() => {
    renderHoldings(document.getElementById('holdingSearch')?.value || '');
    renderWatchlist();
    updateTotalPortfolio();
    drawMainChart(currentRange);
    drawDonut();
    // Update other UI elements that depend on prices
  });
}

function updateTotalPortfolio() {
  const total = TOKENS.reduce((sum, t) => sum + (t.balance * t.price), 0);
  const el = document.getElementById('totalVal');
  if (el) el.textContent = fmt(total, 0);
  const changeEl = document.getElementById('totalChange');
  if (changeEl) {
    const pct = (total / 84291.46 - 1) * 100; // Assuming base total
    changeEl.textContent = `${pct >= 0 ? '▲' : '▼'} ${pct.toFixed(2)}% today`;
    changeEl.className = `stat-change ${pct >= 0 ? 'positive' : 'negative'}`;
  }
}

function generateLine(points, baseVal, volatility) {
  const arr = [baseVal];
  for (let i = 1; i < points; i++) {
    arr.push(arr[i-1] * (1 + randBetween(-volatility, volatility)));
  }
  return arr;
}

// =============================================
// SPARKLINES
// =============================================
function drawSparkline(canvas, data, color) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - ((v - min) / range) * (H - 4) - 2
  }));

  // Fill
  ctx.beginPath();
  ctx.moveTo(pts[0].x, H);
  pts.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length-1].x, H);
  ctx.closePath();
  ctx.fillStyle = color.replace(')', ', 0.12)').replace('rgb', 'rgba');
  ctx.fill();

  // Line
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function initSparklines() {
  const configs = [
    { id:'spark0', color:'#00e5ff', vol:0.015 },
    { id:'spark1', color:'#00ff88', vol:0.02  },
    { id:'spark2', color:'#ffd166', vol:0.008 },
    { id:'spark3', color:'#a855f7', vol:0.012 },
  ];
  configs.forEach(c => {
    const el = document.getElementById(c.id);
    if (el) drawSparkline(el, generateLine(20, 1000, c.vol), c.color);
  });
}

// =============================================
// MAIN CHART
// =============================================
let mainChartCtx, mainChartData = [];

function getChartPoints(range) {
  const counts = { '1D':96, '1W':168, '1M':180, '3M':180, '1Y':365 };
  const vols   = { '1D':0.004, '1W':0.007, '1M':0.012, '3M':0.018, '1Y':0.022 };
  return generateLine(counts[range] || 96, 76000, vols[range] || 0.004);
}

function drawMainChart(range) {
  const canvas = document.getElementById('mainChart');
  if (!canvas) return;

  const wrap = canvas.parentElement;
  canvas.width = wrap.clientWidth;
  canvas.height = wrap.clientHeight;

  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const data = getChartPoints(range);
  mainChartData = data;

  ctx.clearRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(26,37,64,0.8)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const y = (H / 5) * i;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  const min = Math.min(...data), max = Math.max(...data);
  const range2 = max - min || 1;
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - ((v - min) / range2) * (H - 24) - 12
  }));

  // Gradient fill
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(0,229,255,0.18)');
  grad.addColorStop(0.6, 'rgba(0,229,255,0.04)');
  grad.addColorStop(1, 'rgba(0,229,255,0)');
  ctx.beginPath();
  ctx.moveTo(pts[0].x, H);
  pts.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length-1].x, H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Glowing dot at end
  const last = pts[pts.length - 1];
  ctx.beginPath();
  ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#00e5ff';
  ctx.shadowBlur = 12; ctx.shadowColor = '#00e5ff';
  ctx.fill();
  ctx.shadowBlur = 0;

  // Y-axis labels
  ctx.fillStyle = '#4a6080';
  ctx.font = '10px "Share Tech Mono"';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = min + (range2 / 4) * i;
    const y = H - ((v - min) / range2) * (H - 24) - 12;
    ctx.fillText('$' + Math.round(v/1000) + 'K', W - 4, y - 4);
  }
}

function initMainChart() {
  drawMainChart('1D');

  const canvas = document.getElementById('mainChart');
  const tooltip = document.getElementById('chartTooltip');
  if (canvas && tooltip) {
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const idx = Math.round((x / canvas.width) * (mainChartData.length - 1));
      const price = mainChartData[Math.max(0, Math.min(idx, mainChartData.length - 1))];
      tooltip.textContent = `$${fmt(price, 2)}`;
      tooltip.style.left = `${Math.min(rect.width - 90, x + 10)}px`;
      tooltip.style.top = `${Math.max(10, e.clientY - rect.top - 28)}px`;
      tooltip.classList.add('visible');
    });
    canvas.addEventListener('mouseleave', () => tooltip.classList.remove('visible'));
  }

  document.querySelectorAll('.ctab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ctab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentRange = btn.dataset.range;
      drawMainChart(currentRange);
    });
  });
  window.addEventListener('resize', () => drawMainChart(currentRange));
}

// =============================================
// DONUT CHART
// =============================================
function drawDonut() {
  const canvas = document.getElementById('donutChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = 180, H = 180;
  canvas.width = W; canvas.height = H;
  const cx = W/2, cy = H/2, r = 74, inner = 44;

  const totals = TOKENS.map(t => t.balance * t.price);
  const total = totals.reduce((a,b) => a+b, 0);
  const slices = TOKENS.map((t, i) => ({
    pct: totals[i] / total,
    color: ALLOC_COLORS[i % ALLOC_COLORS.length],
    sym: t.sym
  }));

  let angle = -Math.PI / 2;
  slices.forEach(s => {
    const sweep = s.pct * 2 * Math.PI;
    ctx.beginPath();
    ctx.arc(cx, cy, r, angle, angle + sweep);
    ctx.arc(cx, cy, inner, angle + sweep, angle, true);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    ctx.strokeStyle = '#050508';
    ctx.lineWidth = 2;
    ctx.stroke();
    angle += sweep;
  });

  // Legend
  const legend = document.getElementById('allocLegend');
  if (legend) {
    legend.innerHTML = slices.map((s, i) => `
      <div class="legend-item">
        <div class="legend-dot" style="background:${s.color}"></div>
        <span class="legend-name">${TOKENS[i].sym}</span>
        <span class="legend-pct">${(s.pct*100).toFixed(1)}%</span>
      </div>
    `).join('');
  }
}

// =============================================
// HOLDINGS TABLE
// =============================================
function renderHoldings(filter = '') {
  const tbody = document.getElementById('holdingsTbody');
  if (!tbody) return;
  const filtered = TOKENS.filter(t =>
    t.sym.toLowerCase().includes(filter.toLowerCase()) ||
    t.name.toLowerCase().includes(filter.toLowerCase())
  );

  tbody.innerHTML = filtered.map(t => {
    const value = t.balance * t.price;
    const isPos = t.change >= 0;
    const clr = isPos ? 'positive' : 'negative';
    const sign = isPos ? '+' : '';
    const canvasId = 'mc_' + t.sym;
    return `
      <tr data-sym="${t.sym}">
        <td>
          <div class="token-cell">
            <div class="token-icon" style="background:${t.bg}">${t.icon}</div>
            <div>
              <div class="token-name">${t.sym}</div>
              <div class="token-sym">${t.name}</div>
            </div>
          </div>
        </td>
        <td class="price-col">$${t.price >= 1000 ? fmt(t.price,0) : fmt(t.price,2)}</td>
        <td class="change-col ${clr}">${sign}${t.change}%</td>
        <td class="balance-col">${t.balance >= 1000 ? fmt(t.balance,0) : fmt(t.balance,4)} ${t.sym}</td>
        <td class="value-col">${fmtK(value)}</td>
        <td><canvas class="mini-chart" id="${canvasId}" width="70" height="28"></canvas></td>
      </tr>
    `;
  }).join('');

  // Draw mini charts
  filtered.forEach(t => {
    const el = document.getElementById('mc_' + t.sym);
    if (el) drawSparkline(el, generateLine(20, t.price, 0.015), t.change >= 0 ? '#00ff88' : '#ff3868');
  });

  // Make holdings interactive
  tbody.querySelectorAll('tr[data-sym]').forEach(tr => {
    tr.addEventListener('click', () => openTokenModal(tr.dataset.sym));
  });
}

document.getElementById('holdingSearch')?.addEventListener('input', e => {
  renderHoldings(e.target.value);
});

// =============================================
// TRANSACTIONS
// =============================================
function renderTransactions() {
  const list = document.getElementById('txList');
  if (!list) return;
  list.innerHTML = TRANSACTIONS.map(tx => `
    <div class="tx-item">
      <div class="tx-icon ${tx.type}">
        ${tx.type === 'recv' ? '↓' : tx.type === 'send' ? '↑' : '⟳'}
      </div>
      <div class="tx-details">
        <div class="tx-type">${tx.label}</div>
        <div class="tx-hash">${tx.hash}</div>
      </div>
      <div class="tx-amount">
        <div class="tx-val ${tx.type === 'recv' ? 'positive' : tx.type === 'send' ? 'negative' : ''}">${tx.amount}</div>
        <div class="tx-time">${tx.time}</div>
      </div>
      <div class="tx-status ${tx.status}">${tx.status.toUpperCase()}</div>
    </div>
  `).join('');
}

// =============================================
// GAS CHART
// =============================================
let gasData = generateLine(30, 24, 0.08);

function drawGasChart() {
  const canvas = document.getElementById('gasChart');
  if (!canvas) return;
  canvas.width = canvas.parentElement.clientWidth - 28;
  canvas.height = 60;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const min = Math.min(...gasData) - 2;
  const max = Math.max(...gasData) + 2;
  const range = max - min;
  const pts = gasData.map((v, i) => ({
    x: (i / (gasData.length - 1)) * W,
    y: H - ((v - min) / range) * (H - 8) - 4
  }));

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(255,209,102,0.15)');
  grad.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.beginPath();
  ctx.moveTo(pts[0].x, H);
  pts.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length-1].x, H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function updateGas() {
  const base = gasData[gasData.length - 1];
  const newVal = Math.max(8, base * (1 + randBetween(-0.1, 0.1)));
  gasData.push(newVal);
  if (gasData.length > 30) gasData.shift();

  const slow = Math.round(newVal * 0.75);
  const normal = Math.round(newVal);
  const fast = Math.round(newVal * 1.35);

  document.getElementById('gasValue').textContent = normal;
  document.getElementById('gasSlow').textContent = slow + ' gwei';
  document.getElementById('gasNormal').textContent = normal + ' gwei';
  document.getElementById('gasFast').textContent = fast + ' gwei';

  const badge = document.getElementById('gasBadge');
  if (badge) {
    if (normal < 20) { badge.textContent = 'LOW'; badge.className = 'gas-badge'; }
    else if (normal < 50) { badge.textContent = 'MED'; badge.className = 'gas-badge medium'; }
    else { badge.textContent = 'HIGH'; badge.className = 'gas-badge high'; }
  }

  drawGasChart();
}

// =============================================
// MARKET MOVERS
// =============================================
function renderMovers(type) {
  const list = document.getElementById('moversList');
  if (!list) return;
  const data = type === 'gainers' ? GAINERS : LOSERS;
  list.innerHTML = data.map((m, i) => {
    const isPos = m.pct >= 0;
    return `
      <div class="mover-item">
        <span class="mover-rank">${i+1}</span>
        <span class="mover-icon">${m.icon}</span>
        <div class="mover-info">
          <div class="mover-sym">${m.sym}</div>
          <div class="mover-name">${m.name}</div>
        </div>
        <div class="mover-right">
          <div class="mover-pct ${isPos ? 'positive' : 'negative'}">${isPos ? '+' : ''}${m.pct}%</div>
          <div class="mover-price">${m.price}</div>
        </div>
      </div>
    `;
  }).join('');
}

document.querySelectorAll('.mtab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mtab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMoverType = btn.dataset.type;
    renderMovers(currentMoverType);
  });
});

function updateTradeEstimate() {
  const from = getTokenBySym(document.getElementById('tradeFrom')?.value);
  const to = getTokenBySym(document.getElementById('tradeTo')?.value);
  const amount = parseFloat(document.getElementById('tradeAmount')?.value || '0');
  const estimate = document.getElementById('tradeEstimate');
  if (!from || !to || !amount || amount <= 0) {
    if (estimate) estimate.textContent = '-';
    return;
  }
  const received = (amount * from.price) / to.price;
  if (estimate) estimate.textContent = `${received.toFixed(4)} ${to.sym}`;
}

function initTrade() {
  const fromSelect = document.getElementById('tradeFrom');
  const toSelect = document.getElementById('tradeTo');
  const amountInput = document.getElementById('tradeAmount');
  const submit = document.getElementById('tradeSubmit');
  const feedback = document.getElementById('tradeFeedback');

  if (!fromSelect || !toSelect || !amountInput || !submit) return;

  const options = TOKENS.map(t => `<option value="${t.sym}">${t.sym} - ${t.name}</option>`).join('');
  fromSelect.innerHTML = options;
  toSelect.innerHTML = options;
  toSelect.value = TOKENS[1]?.sym || '';

  const refreshEstimate = () => {
    updateTradeEstimate();
  };

  fromSelect.addEventListener('change', refreshEstimate);
  toSelect.addEventListener('change', refreshEstimate);
  amountInput.addEventListener('input', refreshEstimate);

  submit.addEventListener('click', (e) => {
    e.preventDefault();
    const from = getTokenBySym(fromSelect.value);
    const to = getTokenBySym(toSelect.value);
    const amount = parseFloat(amountInput.value);
    if (!from || !to || !amount || amount <= 0) {
      if (feedback) feedback.textContent = 'Enter a valid amount and tokens.';
      return;
    }

    if (from.sym === to.sym) {
      if (feedback) feedback.textContent = 'Choose two different tokens.';
      return;
    }

    if (from.balance < amount) {
      if (feedback) feedback.textContent = `Insufficient ${from.sym} balance.`;
      return;
    }

    const received = (amount * from.price) / to.price;
    from.balance -= amount;
    to.balance += received;

    renderHoldings(document.getElementById('holdingSearch')?.value || '');
    renderWatchlist();
    saveState();

    if (feedback) feedback.textContent = `Swapped ${amount.toFixed(4)} ${from.sym} for ${received.toFixed(4)} ${to.sym}.`;
    showToast('Swap executed', '#00ff88');
    amountInput.value = '';
    updateTradeEstimate();
  });
}

// =============================================
// WATCHLIST
// =============================================
function renderWatchlist() {
  const list = document.getElementById('watchList');
  if (!list) return;
  list.innerHTML = WATCHLIST.map(w => {
    const isPos = w.pct >= 0;
    return `
      <div class="watch-item" data-sym="${w.sym}">
        <span class="watch-icon">${w.icon}</span>
        <div class="watch-info">
          <div class="watch-sym">${w.sym}</div>
          <div class="watch-name">${w.name}</div>
        </div>
        <div class="watch-right" style="display:flex;align-items:center;gap:8px">
          <div>
            <div class="watch-price">$${w.price >= 1 ? fmt(w.price,2) : w.price.toFixed(4)}</div>
            <div class="watch-pct ${isPos ? 'positive' : 'negative'}">${isPos ? '+' : ''}${w.pct}%</div>
          </div>
          ${w.alert ? '<span class="watch-alert">ALERT</span>' : ''}
        </div>
      </div>
    `;
  }).join('');
}

function initWatchlistInteractions() {
  document.querySelector('.add-watch')?.addEventListener('click', () => {
    const sym = prompt('Enter token symbol to watch (e.g. ETH)')?.toUpperCase().trim();
    if (!sym) return;
    if (WATCHLIST.find(w => w.sym === sym)) return showToast(`${sym} is already on your watchlist`, '#ffd166');
    const token = getTokenBySym(sym);
    if (!token) return showToast(`Token ${sym} not found`, '#ff3868');
    WATCHLIST.push({ sym: token.sym, name: token.name, icon: token.icon, price: token.price, pct: token.change, alert: false });
    renderWatchlist();
    saveState();
    showToast(`${sym} added to watchlist`, '#00ff88');
  });

  document.getElementById('watchList')?.addEventListener('click', (e) => {
    const item = e.target.closest('.watch-item');
    if (!item) return;
    const sym = item.dataset.sym;
    const entry = WATCHLIST.find(w => w.sym === sym);
    if (!entry) return;
    entry.alert = !entry.alert;
    renderWatchlist();
    saveState();
    showToast(`${sym} alert ${entry.alert ? 'enabled' : 'disabled'}`, entry.alert ? '#00ff88' : '#ffd166');
  });
}

// =============================================
// WALLET CONNECTION
// =============================================
const FAKE_ADDRESS = '0x742d35Cc6634C0532925a3b8D4C9A2e8F3a1b2c3';

function connectWallet(provider) {
  showToast(`⟳ Connecting to ${provider}...`, '#ffd166');
  setTimeout(() => {
    walletConnected = true;
    const btn = document.getElementById('walletBtn');
    const text = document.getElementById('walletText');
    const chain = document.getElementById('walletChain');
    const banner = document.getElementById('walletBanner');

    if (btn) btn.classList.add('connected');
    if (text) text.textContent = FAKE_ADDRESS.slice(0,6) + '...' + FAKE_ADDRESS.slice(-4);
    if (chain) chain.textContent = 'ETH';
    if (banner) banner.classList.add('hidden');

    showToast('✓ Wallet connected successfully', '#00ff88');
    saveState();
  }, 1200);
}

function disconnectWallet() {
  walletConnected = false;
  const btn = document.getElementById('walletBtn');
  const text = document.getElementById('walletText');
  const chain = document.getElementById('walletChain');
  const banner = document.getElementById('walletBanner');

  if (btn) btn.classList.remove('connected');
  if (text) text.textContent = 'Connect Wallet';
  if (chain) chain.textContent = '';
  if (banner) banner.classList.remove('hidden');

  closeModal();
  showToast('◈ Wallet disconnected', '#ff3868');
  saveState();
}

function openModal() {
  const overlay = document.getElementById('modalOverlay');
  const addr = document.getElementById('walletAddress');
  if (overlay) overlay.classList.add('open');
  if (addr) addr.textContent = FAKE_ADDRESS.slice(0,6) + '...' + FAKE_ADDRESS.slice(-4);
}

function closeModal() {
  const overlay = document.getElementById('modalOverlay');
  if (overlay) overlay.classList.remove('open');
}

function refreshWalletUI() {
  const btn = document.getElementById('walletBtn');
  const text = document.getElementById('walletText');
  const chain = document.getElementById('walletChain');
  const banner = document.getElementById('walletBanner');

  if (walletConnected) {
    if (btn) btn.classList.add('connected');
    if (text) text.textContent = FAKE_ADDRESS.slice(0,6) + '...' + FAKE_ADDRESS.slice(-4);
    if (chain) chain.textContent = 'ETH';
    if (banner) banner.classList.add('hidden');
  } else {
    if (btn) btn.classList.remove('connected');
    if (text) text.textContent = 'Connect Wallet';
    if (chain) chain.textContent = '';
    if (banner) banner.classList.remove('hidden');
  }
}

function openTokenModal(sym) {
  const token = getTokenBySym(sym);
  if (!token) return;
  activeTokenSym = token.sym;
  const title = document.getElementById('tokenModalTitle');
  const price = document.getElementById('tokenPrice');
  const bal = document.getElementById('tokenBalance');
  const val = document.getElementById('tokenValue');
  if (title) title.textContent = `${token.sym} — ${token.name}`;
  if (price) price.textContent = `$${fmt(token.price,2)}`;
  if (bal) bal.textContent = `${fmt(token.balance,4)} ${token.sym}`;
  if (val) val.textContent = fmtK(token.balance * token.price);
  const overlay = document.getElementById('tokenModalOverlay');
  if (overlay) overlay.classList.add('open');
}

function initTokenModalActions() {
  const buyBtn = document.getElementById('tokenBuy');
  const sellBtn = document.getElementById('tokenSell');
  if (!buyBtn || !sellBtn) return;

  const openTradeFor = (fromSym, toSym, amount) => {
    showPage('trade');
    const fromSelect = document.getElementById('tradeFrom');
    const toSelect = document.getElementById('tradeTo');
    const amountInput = document.getElementById('tradeAmount');
    if (fromSelect) fromSelect.value = fromSym;
    if (toSelect) toSelect.value = toSym;
    if (amountInput) amountInput.value = amount?.toString() || '';
    updateTradeEstimate();
  };

  buyBtn.addEventListener('click', () => {
    if (!activeTokenSym) return;
    const toSym = activeTokenSym;
    const fromSym = TOKENS.find(t => t.sym !== toSym)?.sym || toSym;
    openTradeFor(fromSym, toSym, '0');
    closeTokenModal();
  });

  sellBtn.addEventListener('click', () => {
    if (!activeTokenSym) return;
    const fromSym = activeTokenSym;
    const toSym = TOKENS.find(t => t.sym !== fromSym)?.sym || fromSym;
    openTradeFor(fromSym, toSym, '0');
    closeTokenModal();
  });
}

function closeTokenModal() {
  const overlay = document.getElementById('tokenModalOverlay');
  if (overlay) overlay.classList.remove('open');
}

document.getElementById('tokenModalClose')?.addEventListener('click', closeTokenModal);
document.getElementById('tokenModalOverlay')?.addEventListener('click', e => {
  if (e.target === e.currentTarget) closeTokenModal();
});

// Wallet button
document.getElementById('walletBtn')?.addEventListener('click', () => {
  if (walletConnected) openModal();
  else connectWallet('MetaMask');
});

// Connect options in banner
document.getElementById('connectMeta')?.addEventListener('click', () => connectWallet('MetaMask'));
document.getElementById('connectWC')?.addEventListener('click', () => connectWallet('WalletConnect'));
document.getElementById('connectCB')?.addEventListener('click', () => connectWallet('Coinbase'));

// Modal close
document.getElementById('modalClose')?.addEventListener('click', closeModal);
document.getElementById('disconnectBtn')?.addEventListener('click', disconnectWallet);
document.getElementById('modalOverlay')?.addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

// Copy address
document.getElementById('copyBtn')?.addEventListener('click', () => {
  navigator.clipboard?.writeText(FAKE_ADDRESS).catch(() => {});
  showToast('⎘ Address copied to clipboard', '#00e5ff');
});

// =============================================
// TICKER — simulated live prices
// =============================================
function updateTicker() {
  const prices = [67420, 67380, 67510, 67290, 67640, 67420];
  const idx = Math.floor(Math.random() * prices.length);
  const el = document.getElementById('btcTicker');
  if (el) {
    el.textContent = '$' + prices[idx].toLocaleString();
    el.style.color = idx % 2 === 0 ? '#00ff88' : '#ff3868';
    setTimeout(() => { if (el) el.style.color = ''; }, 500);
  }
}

// =============================================
// SIDEBAR TOGGLE (mobile)
// =============================================
document.getElementById('sidebarToggle')?.addEventListener('click', () => {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('open');
});

// Nav items
document.querySelectorAll('.nav-item[data-page]').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    showPage(item.dataset.page);
    showToast(`// ${item.dataset.page.toUpperCase()} — loaded`, '#a855f7');

    // Close on mobile
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth < 960 && sidebar) sidebar.classList.remove('open');
  });
});

// =============================================
// LIVE PRICE SIMULATION
// =============================================
function simulatePrices() {
  TOKENS.forEach(t => {
    const delta = t.price * randBetween(-0.001, 0.001);
    t.price = Math.max(0.001, t.price + delta);
    t.change = parseFloat((t.change + randBetween(-0.05, 0.05)).toFixed(2));
  });

  WATCHLIST.forEach(w => {
    w.price = Math.max(0.001, w.price * (1 + randBetween(-0.001, 0.001)));
    w.pct = parseFloat((w.pct + randBetween(-0.05, 0.05)).toFixed(1));
  });

  renderHoldings(document.getElementById('holdingSearch')?.value || '');
  renderWatchlist();
}

// =============================================
// INIT
// =============================================
function init() {
  loadState();
  showPage(currentPage);
  refreshWalletUI();

  initSparklines();
  initMainChart();
  drawDonut();
  renderHoldings();
  renderTransactions();
  renderMovers('gainers');
  renderWatchlist();
  initWatchlistInteractions();
  initTokenModalActions();
  updateGas();
  drawGasChart();
  initTrade();

  // Live updates
  gasInterval = setInterval(updateGas, 8000);
  tickerInterval = setInterval(updateTicker, 3000);
  chartInterval = setInterval(updatePrices, 30000); // Update prices every 30 seconds

  // Redraw gas chart on resize
  window.addEventListener('resize', drawGasChart);

  console.log('%cW3VAULT Dashboard Loaded', 'color:#00e5ff;font-family:monospace;font-size:14px');
}

// Run when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
