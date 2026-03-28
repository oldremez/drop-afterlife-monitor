const API_BASE = "https://rest-lb.neutron.org";

// Circulating dASSET supply for this page = chain supply minus this contract's balance of each dASSET denom.
const DASSET_SUPPLY_EXCLUDED_ADDRESS =
  "neutron1suhgf5svhu4usrurvxzlgn54ksxmn8gljarjtxqnapv8kjnp4nrstdxvff";

// Hardcoded sections (per request)
const SECTIONS = [
  {
    name: "dATOM converter",
    smartContractAddress: "neutron15024sa6het7qrgccrx9wtxff7mh9qrcu9m6gvvlvez6em46ylscqk4kqj9",
    withdrawalManagerAddress: "neutron1gcklauurx4ckyp0t8a6axl0500vy3n09y5utpspjg8ruxnln8erq2uumck",
    dassetName: "dATOM",
    dassetDenom:
      "factory/neutron1k6hr0f83e7un2wjf29cspk7j69jrnskk65k3ek2nj9dztrlzpj6q00rtsa/udatom",
    assetName: "ATOM",
    assetDenom: "ibc/C4CFF46FD6DE35CA4CF4CE031E643C8FDC9BA4B99AE598E9B0ED98FE3A2319F9",
  },
  {
    name: "dNTRN converter",
    smartContractAddress: "neutron1xng27d3t2jnqx5s7m4ru4m3avqcqzlac96yk9srjf90cnm5sc2xqmj35wf",
    withdrawalManagerAddress: "neutron1qmuwpaxwhea6zhnrakvhd09wvfmu8xvuweweljst5mjfru6m6d0st7wahc",
    dassetName: "dNTRN",
    dassetDenom:
      "factory/neutron1frc0p5czd9uaaymdkug2njz7dc7j65jxukp9apmt9260a8egujkspms2t2/udntrn",
    assetName: "NTRN",
    assetDenom: "untrn",
  },
  {
    name: "dTIA converter",
    smartContractAddress: "neutron17z8wx8a9t3a6vg2q2gtc9s8qyp34y7k7f7q5jnm7fma3guffckyq7w7kgx",
    withdrawalManagerAddress: "neutron1l343cnfh85hjefxuhxhxyzvunanteu8gc5xu4teuf3v5yxlslj0s7f9f06",
    dassetName: "dTIA",
    dassetDenom:
      "factory/neutron1ut4c6pv4u6vyu97yw48y8g7mle0cat54848v6m97k977022lzxtsaqsgmq/udtia",
    assetName: "TIA",
    assetDenom: "ibc/773B4D0A3CD667B2275D5A4A7A2F0909C0BA0F4059C0B9181E680DDF4965DCC7",
  },
  {
    name: "deINIT converter",
    smartContractAddress: "neutron1v8fsmzzc0q2egt8dpmkwggv8tvcd73stu08pmx9l0hpx5vnj696szcf68a",
    withdrawalManagerAddress: "neutron1w5jnlr2zgy58jwx6hdydeuuqkc2ch4jg7v672lasj0gyhew503ysh8kzy7",
    dassetName: "deINIT",
    dassetDenom:
      "factory/neutron10546f0nskmykr27s85l953gztyevxluqdd3ycl0guf648p68r2fsukxxnr/udinit",
    assetName: "LP-INIT-USDC",
    assetDenom: "ibc/0AFE3A940F9F6030164DCFA96B4DA132E2DD234E11A44E2F88D279A9C34874FA",
  },
];

const COLORS = {
  converted: "#7c5cff",
  left: "#2ee59d",
};

function formatIntegerString(intString) {
  const s = String(intString);
  // Group every 3 digits from the end: 1234567 -> 1,234,567
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const BASE_UNIT_DECIMALS = 6;
const DISPLAY_DECIMALS = 2;

function formatTokenAmount(baseUnitAmount) {
  // Converts base-unit integers (e.g. 1e-6) into a decimal string with `DISPLAY_DECIMALS`.
  // Uses integer math + rounding so it stays accurate.
  const bi = typeof baseUnitAmount === "bigint" ? baseUnitAmount : safeBigIntFromDecimalString(baseUnitAmount);
  const sign = bi < 0n ? "-" : "";
  const abs = bi < 0n ? -bi : bi;

  const factor = 10n ** BigInt(DISPLAY_DECIMALS); // 10^2
  const baseFactor = 10n ** BigInt(BASE_UNIT_DECIMALS); // 10^6

  // q is the amount scaled by 10^DISPLAY_DECIMALS
  const scaled = abs * factor;
  let q = scaled / baseFactor;
  const r = scaled % baseFactor;

  // Round half up
  if (r * 2n >= baseFactor) q += 1n;

  const intPart = q / factor;
  const fracPart = q % factor;

  const intStr = formatIntegerString(intPart.toString());
  const fracStr = fracPart.toString().padStart(DISPLAY_DECIMALS, "0");
  return `${sign}${intStr}.${fracStr}`;
}

function safeBigIntFromDecimalString(s) {
  // Accepts only base-10 integers (as returned by bank/supply endpoints).
  // If you later need fractional parsing, do it before calling BigInt.
  if (typeof s !== "string") return 0n;
  if (!/^-?\d+$/.test(s.trim())) return 0n;
  return BigInt(s.trim());
}

function parseDecimalToRational(decStr) {
  // Converts decimal string like "1.301309" into {num, den} integers.
  // num/den represents the original decimal exactly.
  const s = String(decStr).trim();
  const m = s.match(/^(-?\d+)(?:\.(\d+))?$/);
  if (!m) return { num: 0n, den: 1n, decimals: 0, human: 0 };
  const whole = m[1];
  const frac = m[2] ?? "";
  const sign = whole.startsWith("-") ? -1n : 1n;
  const absWhole = whole.startsWith("-") ? whole.slice(1) : whole;
  const decimals = frac.length;
  const num = BigInt(absWhole + frac) * sign;
  const den = 10n ** BigInt(decimals);
  const human = Number(s);
  return { num, den, decimals, human };
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${text.slice(0, 200)}`);
  }
  return res.json();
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
  const convertedBi = safeBigIntFromDecimalString(converted);
  const leftBi = safeBigIntFromDecimalString(left);
  const total = convertedBi + leftBi;
  const convertedPct = total === 0n ? 0 : Number((convertedBi * 1000000n) / total) / 1000000; // [0..1]
  const leftPct = 1 - convertedPct;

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
    ${convertedPathD ? `<path d="${convertedPathD}" fill="none" stroke="${COLORS.converted}" stroke-width="${strokeWidth}" stroke-linecap="butt" />` : ""}
    ${leftPathD ? `<path d="${leftPathD}" fill="none" stroke="${COLORS.left}" stroke-width="${strokeWidth}" stroke-linecap="butt" />` : ""}
    <g>
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-size="16" font-weight="650">${pctForLabel(convertedPct)}%</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="12">converted</text>
    </g>
  `;
}

function computeConversion({ dassetSupply, exchangeRateNum, exchangeRateDen, balanceLeftAsset }) {
  // Assumption (matches your request): exchange rate is used as a plain decimal multiplier
  // between dasset amount and asset amount. We apply it to base-unit integers.
  //
  // totalAssetNeeded = dassetSupply * rate
  // dassetLeft = balanceLeftAsset / rate
  // dassetConverted = dassetSupply - dassetLeft
  if (exchangeRateNum === 0n) {
    return {
      dassetConverted: 0n,
      dassetLeft: dassetSupply,
      totalAssetNeeded: 0n,
    };
  }
  const totalAssetNeeded = (dassetSupply * exchangeRateNum) / exchangeRateDen;

  let dassetLeft = totalAssetNeeded === 0n ? 0n : (balanceLeftAsset * exchangeRateDen) / exchangeRateNum;
  if (dassetLeft < 0n) dassetLeft = 0n;
  if (dassetLeft > dassetSupply) dassetLeft = dassetSupply;

  const dassetConverted = dassetSupply - dassetLeft;

  return {
    dassetConverted,
    dassetLeft,
    totalAssetNeeded,
  };
}

function createSectionCard(section, metrics) {
  const card = document.createElement("section");
  card.className = "sectionCard";

  const header = document.createElement("div");
  header.className = "sectionCard__header";

  const title = document.createElement("div");
  title.innerHTML = `
    <h2 class="sectionCard__name">${section.name}</h2>
    <div style="margin-top: 10px;" class="pill pill--wrap">Contract: <span style="font-family: inherit; opacity: 0.95;">${section.smartContractAddress}</span></div>
  `;

  const exchangePill = document.createElement("div");
  exchangePill.className = "pill pill--wrap";
  exchangePill.textContent = `Exchange rate: 1 ${section.dassetName} = ${metrics.exchangeRateHuman} ${section.assetName}`;

  header.appendChild(title);
  header.appendChild(exchangePill);

  const pieArea = document.createElement("div");
  pieArea.className = "pieArea";
  pieArea.innerHTML = `
    <div class="pieHeader">
      <p class="pieHeader__t">${section.dassetName} converted (pie)</p>
      <p class="pieHeader__p">Share of ${formatTokenAmount(metrics.dassetSupply)} ${section.dassetName}</p>
    </div>
    <div class="pieMain">
      <svg class="pieSvg" width="150" height="150" viewBox="0 0 200 200" role="img" aria-label="Dasset converted vs balance left pie chart"></svg>
      <div class="pieLegend">
        <div class="legendItem"><span class="swatch" style="background:${COLORS.converted};"></span> Converted: <span style="font-weight:650;">${formatTokenAmount(metrics.dassetConverted)}</span></div>
        <div class="legendItem"><span class="swatch" style="background:${COLORS.left};"></span> Left (${section.dassetName}): <span style="font-weight:650;">${formatTokenAmount(metrics.dassetLeft)}</span></div>
      </div>
    </div>
  `;

  card.appendChild(header);

  // Two-column layout under the header:
  // - left: (line1 metrics) + (line2 consistency check)
  // - right: pie panel only
  const leftCol = document.createElement("div");
  leftCol.className = "sectionCard__left";

  const leftMetrics = document.createElement("div");
  leftMetrics.className = "leftMetrics";
  leftMetrics.innerHTML = `
    <div class="metric">
      <p class="metric__k">Dasset converted</p>
      <p class="metric__v">${formatTokenAmount(metrics.dassetConverted)} ${section.dassetName}</p>
    </div>
    <div class="metric">
      <p class="metric__k">Balance left (asset)</p>
      <p class="metric__v">${formatTokenAmount(metrics.balanceLeftAsset)} ${section.assetName}</p>
    </div>
  `;
  leftCol.appendChild(leftMetrics);

  const expectedAssetLeft = metrics?.check?.expectedAssetLeft ?? 0n;
  const actualAssetLeft = metrics?.check?.actualAssetLeft ?? 0n;
  const isCheckOk = expectedAssetLeft <= actualAssetLeft;

  const checkEl = document.createElement("div");
  checkEl.className = isCheckOk ? "checkBanner checkOk" : "checkBanner checkBad";
  checkEl.innerHTML = `
    <div class="checkBanner__top">
      <div class="checkBanner__title">Consistency check</div>
      <div class="checkBanner__status">
        ${
          isCheckOk
            ? '<span class="checkBanner__statusText">OK</span>'
            : '<span class="checkBanner__statusText">ALERT</span><span class="alertIcon" aria-hidden="true">!</span>'
        }
      </div>
    </div>
    <div class="checkBanner__desc">
      dASSET left × rate = ${formatTokenAmount(expectedAssetLeft)} ${section.assetName}
      (vs asset balance left = ${formatTokenAmount(actualAssetLeft)} ${section.assetName})
    </div>
  `;

  leftCol.appendChild(checkEl);

  // Requested by user: show this line below the Consistency check panel.
  const unclaimedManualWithdrawalsEl = document.createElement("div");
  unclaimedManualWithdrawalsEl.className = "metric";
  unclaimedManualWithdrawalsEl.innerHTML = `
    <p class="metric__k">Unclaimed manual withdrawals</p>
    <p class="metric__v">${formatTokenAmount(metrics.unclaimedManualWithdrawals)} ${section.assetName}</p>
  `;
  leftCol.appendChild(unclaimedManualWithdrawalsEl);

  const rightCol = document.createElement("div");
  rightCol.className = "sectionCard__right";
  rightCol.appendChild(pieArea);

  card.appendChild(leftCol);
  card.appendChild(rightCol);

  const svgEl = pieArea.querySelector("svg.pieSvg");
  renderPie(svgEl, metrics.dassetConverted, metrics.dassetLeft);

  return card;
}

async function queryContractRateRaw(contractAddress) {
  // Your request: "exchange rate is queried as raw data 'rate' from the contract"
  //
  // Contract raw endpoint expects a base64(query-key) of the storage key bytes.
  // For storage key "rate", the base64 is "cmF0ZQ==".
  const queryKeyB64 = "cmF0ZQ==";
  const url = `${API_BASE}/cosmwasm/wasm/v1/contract/${contractAddress}/raw/${encodeURIComponent(queryKeyB64)}`;

  const resp = await fetchJson(url);
  const dataB64 = resp?.data;
  if (!dataB64) throw new Error("Missing contract raw data field");

  // dataB64 is base64 of JSON-encoded content (often a quoted string).
  const decoded = atob(dataB64);
  let rateValue;
  try {
    rateValue = JSON.parse(decoded);
  } catch {
    rateValue = decoded;
  }
  const rate = parseDecimalToRational(String(rateValue));
  return {
    exchangeRateHuman: String(rateValue),
    exchangeRateNum: rate.num,
    exchangeRateDen: rate.den,
    rateValue: String(rateValue),
  };
}

async function querySupplyByDenom(denom) {
  const url = `${API_BASE}/cosmos/bank/v1beta1/supply/by_denom?denom=${encodeURIComponent(denom)}`;
  const resp = await fetchJson(url);
  const amount = resp?.amount?.amount;
  if (!amount) throw new Error("Missing supply.amount.amount field");
  return safeBigIntFromDecimalString(amount);
}

async function queryBalanceByDenom(address, denom) {
  const url = `${API_BASE}/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=${encodeURIComponent(denom)}`;
  const resp = await fetchJson(url);
  const amount = resp?.balance?.amount;
  if (!amount) throw new Error("Missing balances.balance.amount field");
  return safeBigIntFromDecimalString(amount);
}

async function queryBalanceByDenomOrZero(address, denom) {
  const url = `${API_BASE}/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=${encodeURIComponent(denom)}`;
  const res = await fetch(url);
  if (!res.ok) return 0n;
  const resp = await res.json();
  const amount = resp?.balance?.amount;
  if (!amount) return 0n;
  return safeBigIntFromDecimalString(amount);
}

async function fetchSectionMetrics(section) {
  const rate = await queryContractRateRaw(section.smartContractAddress);
  const dassetSupplyRaw = await querySupplyByDenom(section.dassetDenom);
  const excludedSupplyBalance = await queryBalanceByDenomOrZero(DASSET_SUPPLY_EXCLUDED_ADDRESS, section.dassetDenom);
  let dassetSupply = dassetSupplyRaw - excludedSupplyBalance;
  if (dassetSupply < 0n) dassetSupply = 0n;
  const dassetConverted = await queryBalanceByDenom(section.smartContractAddress, section.dassetDenom);
  const balanceLeftAsset = await queryBalanceByDenom(section.smartContractAddress, section.assetDenom);
  // User request: show the asset amount held by the "withdrawal manager" contract.
  const unclaimedManualWithdrawals = section.withdrawalManagerAddress
    ? await queryBalanceByDenom(section.withdrawalManagerAddress, section.assetDenom)
    : 0n;

  // Remaining (unconverted) dASSET implied by total supply - converted balance.
  let dassetLeft = dassetSupply - dassetConverted;
  if (dassetLeft < 0n) dassetLeft = 0n;

  // Consistency check:
  // expectedAssetLeft = dassetLeft × rate, compared to actual asset balance left.
  const expectedAssetLeft = (dassetLeft * rate.exchangeRateNum) / rate.exchangeRateDen;

  return {
    exchangeRateHuman: rate.exchangeRateHuman,
    dassetSupply: dassetSupply.toString(),
    dassetConverted: dassetConverted.toString(),
    dassetLeft: dassetLeft.toString(),
    balanceLeftAsset: balanceLeftAsset.toString(),
    unclaimedManualWithdrawals: unclaimedManualWithdrawals.toString(),
    check: {
      expectedAssetLeft,
      actualAssetLeft: balanceLeftAsset,
    },
  };
}

async function init() {
  const container = document.getElementById("sections");
  if (!container) return;

  container.innerHTML = "";

  const results = await Promise.all(
    SECTIONS.map(async (section) => {
      try {
        const metrics = await fetchSectionMetrics(section);
        return { section, metrics, error: null };
      } catch (e) {
        return { section, metrics: null, error: e };
      }
    })
  );

  for (const r of results) {
    if (!r.metrics) {
      const card = document.createElement("section");
      card.className = "sectionCard";
      card.innerHTML = `
        <div class="sectionCard__header">
          <div>
            <h2 class="sectionCard__name">${r.section.name}</h2>
            <div style="margin-top: 10px;" class="pill">Contract: <span style="font-family: inherit; opacity: 0.95;">${r.section.smartContractAddress}</span></div>
          </div>
          <div class="pill" style="border-color: rgba(255, 107, 107, 0.45); color: rgba(255, 107, 107, 0.9);">Query failed</div>
        </div>
        <div style="color: rgba(255,255,255,0.7); font-size: 13px; line-height: 1.5; margin-top: 12px;">
          ${String(r.error?.message ?? r.error ?? "Unknown error")}
        </div>
      `;
      container.appendChild(card);
      continue;
    }

    container.appendChild(createSectionCard(r.section, r.metrics));
  }
}

window.addEventListener("DOMContentLoaded", init);
