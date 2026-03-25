const SECTIONS = [
  {
    name: "Example Vault A",
    smartContractAddress: "terra1deadbeef0000000000000000000000000000000",
    dassetDenom: "dassetuaud",
    assetDenom: "uusd",
  },
  {
    name: "Example Vault B",
    smartContractAddress: "terra1c0ffee0000000000000000000000000000000",
    dassetDenom: "dassetumars",
    assetDenom: "uluna",
  },
  {
    name: "Example Vault C",
    smartContractAddress: "cosmos1bada550000000000000000000000000000000",
    dassetDenom: "dasseturan",
    assetDenom: "uatom",
  },
];

const COLORS = {
  converted: "#7c5cff",
  left: "#2ee59d",
};

function stableHashToUnit(input) {
  // Simple deterministic hash -> [0, 1). Avoids any external dependencies.
  let h = 2166136261; // FNV-ish seed
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u = (h >>> 0) / 4294967296;
  return u;
}

function formatNumber(x) {
  const nf = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: x >= 1000 ? 2 : 6,
    minimumFractionDigits: 0,
  });
  return nf.format(x);
}

function clamp01(x) {
  return Math.min(1, Math.max(0, x));
}

function computeSectionMetrics(section) {
  // Demo-only deterministic values derived from hardcoded inputs.
  // Replace these with real on-chain queries / RPC calls as needed.
  const seedBase = `${section.smartContractAddress}|${section.dassetDenom}|${section.assetDenom}`;

  const exchangeRate = 0.05 + stableHashToUnit(`rate:${seedBase}`) * 3.0; // assetDenom per 1 dassetDenom

  const totalDasset = 2500 + Math.floor(stableHashToUnit(`total:${seedBase}`) * 9_500_000); // dassetDenom units
  const convertedRatio = 0.15 + stableHashToUnit(`ratio:${seedBase}`) * 0.7; // [0.15..0.85]

  const dassetConverted = totalDasset * clamp01(convertedRatio);
  const balanceLeft = totalDasset - dassetConverted;

  return {
    exchangeRate,
    totalDasset,
    dassetConverted,
    balanceLeft,
  };
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const span = endAngle - startAngle;
  if (span <= 0.000001) return "";

  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);

  const largeArcFlag = span <= 180 ? "0" : "1";
  const sweepFlag = "1"; // clockwise

  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} ${sweepFlag} ${end.x} ${end.y}`;
}

function renderPie(svgEl, converted, left) {
  const total = Math.max(0, converted + left);
  const convertedPct = total === 0 ? 0 : converted / total;
  const leftPct = total === 0 ? 0 : left / total;

  const cx = 100;
  const cy = 100;
  const r = 72;
  const strokeWidth = 34;
  const startAngle = 0;

  const convertedAngle = 360 * convertedPct;
  const leftAngle = 360 * leftPct;

  // We draw both arcs using path strokes.
  const convertedPathD = describeArc(cx, cy, r, startAngle, startAngle + convertedAngle);
  const leftPathD = describeArc(cx, cy, r, startAngle + convertedAngle, startAngle + convertedAngle + leftAngle);

  const pctForLabel = (pct) => Math.round(pct * 1000) / 10; // one decimal

  svgEl.innerHTML = `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="transparent" stroke="rgba(255,255,255,0.12)" stroke-width="${strokeWidth}" />
    ${convertedPathD ? `<path d="${convertedPathD}" fill="none" stroke="${COLORS.converted}" stroke-width="${strokeWidth}" stroke-linecap="round" />` : ""}
    ${leftPathD ? `<path d="${leftPathD}" fill="none" stroke="${COLORS.left}" stroke-width="${strokeWidth}" stroke-linecap="round" />` : ""}
    <g>
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-size="16" font-weight="650">${pctForLabel(convertedPct)}%</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="12">converted</text>
    </g>
  `;
}

function createSectionCard(section, metrics) {
  const card = document.createElement("section");
  card.className = "sectionCard";

  const header = document.createElement("div");
  header.className = "sectionCard__header";

  const title = document.createElement("div");
  title.innerHTML = `
    <h2 class="sectionCard__name">${section.name}</h2>
    <div style="margin-top: 10px;" class="pill">Contract: <span style="font-family: inherit; opacity: 0.95;">${section.smartContractAddress}</span></div>
  `;

  const exchangePill = document.createElement("div");
  exchangePill.className = "pill";
  exchangePill.textContent = `Exchange rate: 1 ${section.dassetDenom} = ${metrics.exchangeRate.toFixed(6)} ${section.assetDenom}`;

  header.appendChild(title);
  header.appendChild(exchangePill);

  const kv = document.createElement("div");
  kv.className = "kvList";
  kv.innerHTML = `
    <div class="kv">
      <div class="kv__k">Dasset denom</div>
      <div class="kv__v">${section.dassetDenom}</div>
    </div>
    <div class="kv">
      <div class="kv__k">Asset denom</div>
      <div class="kv__v">${section.assetDenom}</div>
    </div>
  `;

  const metricsRow = document.createElement("div");
  metricsRow.className = "metricsRow";
  metricsRow.innerHTML = `
    <div class="metric">
      <p class="metric__k">Dasset converted</p>
      <p class="metric__v">${formatNumber(metrics.dassetConverted)} ${section.dassetDenom}</p>
    </div>
    <div class="metric">
      <p class="metric__k">Balance left</p>
      <p class="metric__v">${formatNumber(metrics.balanceLeft)} ${section.dassetDenom}</p>
    </div>
  `;

  const pieArea = document.createElement("div");
  pieArea.className = "pieArea";
  pieArea.innerHTML = `
    <div class="pieHeader">
      <p class="pieHeader__t">Dasset converted (pie)</p>
      <p class="pieHeader__p">Share of ${formatNumber(metrics.totalDasset)} ${section.dassetDenom}</p>
    </div>
    <div style="display: grid; grid-template-columns: 150px 1fr; gap: 14px; align-items: center;">
      <svg class="pieSvg" width="150" height="150" viewBox="0 0 200 200" role="img" aria-label="Dasset converted vs balance left pie chart"></svg>
      <div class="pieLegend">
        <div class="legendItem"><span class="swatch" style="background:${COLORS.converted};"></span> Converted: <span style="font-weight:650;">${formatNumber(metrics.dassetConverted)}</span></div>
        <div class="legendItem"><span class="swatch" style="background:${COLORS.left};"></span> Left: <span style="font-weight:650;">${formatNumber(metrics.balanceLeft)}</span></div>
      </div>
    </div>
  `;

  card.appendChild(header);
  card.appendChild(kv);
  card.appendChild(metricsRow);
  card.appendChild(pieArea);

  const svgEl = pieArea.querySelector("svg.pieSvg");
  renderPie(svgEl, metrics.dassetConverted, metrics.balanceLeft);

  return card;
}

function init() {
  const container = document.getElementById("sections");
  if (!container) return;

  container.innerHTML = "";

  for (const section of SECTIONS) {
    const metrics = computeSectionMetrics(section);
    container.appendChild(createSectionCard(section, metrics));
  }
}

window.addEventListener("DOMContentLoaded", init);
