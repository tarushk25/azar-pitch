/* Azar — static pitch site. No external app dependencies. */

const DATA_FILES = ["stages", "estimate", "metrics", "sources", "model"];
const MINUS = "\u2212";

/* ---------- small helpers ---------- */

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return ch;
    }
  });
}

function fmtInt(value) {
  return Number(value).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function bhdInt(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "\u2014";
  return `${n < 0 ? MINUS : ""}BHD ${fmtInt(Math.abs(n))}`;
}

function bhdRange(low, high) {
  const lo = Math.round(Number(low));
  const hi = Math.round(Number(high));
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return "\u2014";
  if (lo === hi) return `BHD ${fmtInt(lo)}`;
  return `BHD ${fmtInt(lo)}\u2013${fmtInt(hi)}`;
}

function pct(value, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "\u2014";
  const rounded = Number(value.toFixed(decimals));
  const sign = rounded < 0 ? MINUS : "";
  const abs = Math.abs(rounded).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return sign + abs + "%";
}

function months(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "\u2014";
  return value.toFixed(1);
}

function paybackText(low, high) {
  if (low === null || high === null || !Number.isFinite(low) || !Number.isFinite(high)) return "\u2014";
  if (Math.abs(high - low) < 0.05) return `${months(low)} months`;
  return `${months(low)}\u2013${months(high)} months`;
}

function dateLong(iso) {
  if (!iso) return "";
  const date = new Date(String(iso) + "T00:00:00Z");
  if (Number.isNaN(date.getTime())) return String(iso);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/* ---------- sources and citations ---------- */

function makeSourceIndex(sources) {
  const byId = new Map();
  const numbered = [];
  const allowances = [];
  for (const source of Array.isArray(sources) ? sources : []) {
    if (source.kind === "allowance") {
      allowances.push(source);
      byId.set(source.id, source);
    } else {
      numbered.push({ ...source });
    }
  }
  numbered.forEach((source, i) => {
    source.number = i + 1;
    byId.set(source.id, source);
  });
  return { byId, numbered, allowances };
}

function cite(sourceIds, srcIndex) {
  const ids = Array.isArray(sourceIds) ? sourceIds : [sourceIds];
  const items = ids
    .map((id) => srcIndex.byId.get(id))
    .filter((s) => s && s.number)
    .sort((a, b) => a.number - b.number);
  return items
    .map(
      (s) =>
        `<sup class="cite"><a href="#source-${s.number}" aria-label="Source ${s.number}: ${esc(s.title)}">[${s.number}]</a></sup>`
    )
    .join("");
}

function sourceItemHtml(source) {
  const external = source.kind === "external";
  let title = esc(source.title);
  let meta = "";
  if (external && source.url) {
    title = `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${title}<span class="sr-only"> (opens in a new tab)</span></a>`;
    meta = `Accessed ${esc(dateLong(source.accessDate))}`;
  } else if (source.url && source.url.startsWith("#")) {
    title = `<a href="${esc(source.url)}">${title}</a>`;
    meta = `Stated on this page ${esc(dateLong(source.accessDate))}`;
  } else {
    meta = `Team-supplied ${esc(dateLong(source.accessDate))}`;
  }
  return `
    <li class="source-item" id="source-${source.number}">
      <span class="source-num">${source.number}</span>
      <div class="source-body">
        <p class="source-title">${title}</p>
        <p class="source-figure"><span class="source-meta">Supported figure:</span> ${esc(source.supportedFigure)}</p>
        <p class="source-date">${meta}</p>
      </div>
    </li>`;
}

/* ---------- estimate and economics maths ---------- */

function budgetFor(estimate, stageId) {
  return (estimate.budgets || []).find((b) => b.stageId === stageId) || null;
}

function financeFor(estimate, stageId) {
  return (estimate.stages || []).find((s) => s.stageId === stageId) || null;
}

function budgetText(budget) {
  if (!budget) return "\u2014";
  return `${bhdRange(budget.low, budget.high)}${budget.addOn ? " add-on" : ""}`;
}

function econResult(model, volume, price) {
  const revenue = volume * price;
  const variable = volume * model.variableCostPerKg;
  const fixed = model.fixedMonthly;
  const net = revenue - variable - fixed;
  const margin = revenue > 0 ? (net / revenue) * 100 : null;
  const paybackLow = net > 0 && model.capExLow ? model.capExLow / net : null;
  const paybackHigh = net > 0 && model.capExHigh ? model.capExHigh / net : null;
  return { revenue, variable, fixed, net, margin, paybackLow, paybackHigh };
}

function lineAmount(line) {
  const low = Number(line.low);
  const high = Number(line.high);
  if (!Number.isFinite(low) && !Number.isFinite(high)) return "";
  if (Number.isFinite(low) && Number.isFinite(high) && low !== high) return bhdRange(low, high);
  if (Number.isFinite(low) && Number.isFinite(high)) return bhdRange(low, low);
  if (Number.isFinite(low)) return "from " + bhdRange(low, low);
  return "up to " + bhdRange(high, high);
}

/* ---------- inline SVG graphics ---------- */

function heroSvg() {
  return `
  <svg class="hero-svg" viewBox="0 0 520 560" role="img" aria-labelledby="hero-art-title hero-art-desc" focusable="false">
    <title id="hero-art-title">From a café cup to charcoal briquettes and a date-palm frond</title>
    <desc id="hero-art-desc">An editorial line drawing: a cup of coffee with spent grounds at upper left, a dashed ember-coloured arc leading to charcoal briquettes at lower right, and a date-palm frond rising on the right.</desc>

    <g fill="none" stroke="#1c1b18" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M52 126 C52 186 86 236 130 236 C174 236 208 186 208 126 Z" fill="#fbf9f4"/>
      <ellipse cx="130" cy="126" rx="78" ry="18" fill="#3a2f25"/>
      <ellipse cx="130" cy="123" rx="58" ry="10" fill="#594a3a"/>
      <path d="M208 148 C254 148 254 202 206 202"/>
      <ellipse cx="130" cy="252" rx="104" ry="12" fill="none"/>
      <path d="M30 256 C58 264 202 264 230 256" stroke-width="2.4"/>
    </g>

    <g fill="none" stroke="#57684b" stroke-width="3" stroke-linecap="round">
      <path d="M106 88 C96 70 112 60 106 44"/>
      <path d="M140 82 C130 62 148 52 142 34"/>
      <path d="M174 88 C164 70 180 60 174 44"/>
    </g>

    <g fill="#1c1b18">
      <circle cx="246" cy="286" r="4"/>
      <circle cx="266" cy="302" r="3"/>
      <circle cx="286" cy="316" r="4.5"/>
      <circle cx="252" cy="328" r="2.5"/>
      <circle cx="300" cy="342" r="3.5"/>
      <circle cx="278" cy="356" r="2.5"/>
    </g>

    <g fill="none" stroke="#b4461f" stroke-width="2.6" stroke-linecap="round">
      <path d="M310 352 C338 388 362 414 394 432" stroke-dasharray="2 11"/>
      <path d="M377 426 L396 433 L384 416"/>
    </g>

    <g stroke="#1c1b18" stroke-width="3" stroke-linejoin="round">
      <g transform="rotate(-7 335 470)">
        <rect x="268" y="438" width="136" height="64" rx="30" fill="#1c1b18"/>
      </g>
      <g transform="rotate(5 430 482)">
        <rect x="374" y="452" width="118" height="60" rx="28" fill="#2a2823"/>
      </g>
      <g transform="rotate(2 372 404)">
        <rect x="306" y="374" width="132" height="62" rx="29" fill="#1c1b18"/>
      </g>
    </g>

    <g fill="#b9c4a9">
      <circle cx="300" cy="472" r="5"/>
      <circle cx="342" cy="476" r="5"/>
      <circle cx="382" cy="478" r="5"/>
      <circle cx="405" cy="486" r="4"/>
      <circle cx="442" cy="478" r="4.2"/>
      <circle cx="352" cy="404" r="5"/>
      <circle cx="324" cy="400" r="3.5"/>
      <circle cx="392" cy="414" r="4"/>
    </g>

    <g fill="#57684b">
      <path d="M468 322 C442 316 420 304 400 286 C424 294 448 304 470 310 Z"/>
      <path d="M464 286 C438 278 414 264 396 244 C420 252 444 264 466 274 Z"/>
      <path d="M465 248 C440 240 420 226 404 206 C426 214 448 226 468 238 Z"/>
      <path d="M468 210 C446 200 428 184 416 164 C436 174 454 186 472 198 Z"/>
      <path d="M476 170 C458 160 444 146 434 126 C452 136 466 146 480 160 Z"/>
      <path d="M486 132 C470 120 460 106 452 88 C468 98 480 108 490 122 Z"/>
      <path d="M470 326 C488 318 500 308 512 296 C502 312 486 322 470 332 Z"/>
      <path d="M466 290 C484 280 500 268 514 252 C504 270 486 284 468 296 Z"/>
      <path d="M467 250 C486 240 500 226 512 210 C504 228 486 244 468 256 Z"/>
      <path d="M472 212 C490 200 502 186 512 170 C505 188 490 204 474 218 Z"/>
      <path d="M480 172 C496 160 506 146 514 130 C508 148 496 164 482 178 Z"/>
      <path d="M490 134 C502 122 510 110 516 96 C512 112 502 128 492 140 Z"/>
      <path d="M472 362 C460 286 470 196 512 76 C514 72 518 72 518 78 C486 200 478 286 480 354 Z"/>
    </g>

    <g fill="none" stroke="#1c1b18" stroke-width="1.5" opacity=".35" stroke-linecap="round">
      <path d="M268 528 H500" stroke-dasharray="1 9"/>
      <path d="M240 548 H452" stroke-dasharray="1 9"/>
    </g>
  </svg>`;
}

function flowSvg(flowSteps) {
  const label = (id) => esc((flowSteps.find((s) => s.id === id) || {}).label || id);
  return `
  <svg class="chamber-svg flow-svg" viewBox="0 0 1120 560" role="img" aria-labelledby="flow-art-title flow-art-desc" focusable="false">
    <title id="flow-art-title">The Azar process, from zero-cost feedstock to direct delivery</title>
    <desc id="flow-art-desc">A schematic flow: buckets of spent coffee grounds and date-palm fronds go to solar drying, then an oxygen-free retort, then an extruder, then an in-house van that delivers briquettes to a shisha lounge, a tikka grill and a camp. Click a step in the drawing or use the list above it to read what happens at each stage.</desc>

    <g aria-hidden="true">
      <text class="s-phase" x="24" y="34">0 BHD feedstock</text>
      <text class="s-phase" x="252" y="34">In-house processing</text>
      <text class="s-phase" x="716" y="34">Direct delivery</text>
      <g fill="none" stroke="#1c1b18" stroke-width="1.4" opacity=".35">
        <path d="M24 46 H232"/><path d="M252 46 H700"/><path d="M716 46 H1086"/>
      </g>
    </g>

    <g data-draw-part="feedstock" class="ink" fill="none" aria-hidden="true">
      <path d="M116 168 L124 240 H172 L180 168 Z" fill="#3f3c35"/>
      <ellipse cx="148" cy="168" rx="32" ry="9" fill="#57534a"/>
      <path d="M36 196 L48 274 H102 L114 196 Z" fill="#2a2823"/>
      <ellipse cx="75" cy="196" rx="39" ry="11" fill="#3f3c35"/>
      <ellipse cx="75" cy="196" rx="31" ry="8" fill="#2a2823" class="thin"/>
      <g class="no-stroke" fill="#b4461f">
        <circle cx="63" cy="196" r="3"/><circle cx="80" cy="198" r="2.3"/><circle cx="92" cy="195" r="2.6"/>
      </g>
      <path d="M74 236 L84 316 H140 L150 236 Z" fill="#2a2823"/>
      <ellipse cx="112" cy="236" rx="38" ry="11" fill="#3f3c35"/>
      <ellipse cx="112" cy="236" rx="30" ry="8" fill="#2a2823" class="thin"/>
      <g class="no-stroke" fill="#b4461f">
        <circle cx="100" cy="236" r="3.2"/><circle cx="118" cy="238" r="2.4"/><circle cx="130" cy="234" r="2.8"/><circle cx="110" cy="232" r="2"/>
      </g>
      <g class="no-stroke" fill="#57684b">
        <path d="M150 314 C166 280 176 250 180 216 C166 242 152 268 140 286 Z"/>
        <path d="M170 202 C160 222 154 246 152 272 C162 248 172 228 182 208 Z"/>
        <path d="M182 198 C168 210 156 228 148 248 C162 232 176 218 188 208 Z"/>
        <path d="M152 292 C168 288 180 280 190 270 C178 280 164 290 150 298 Z"/>
      </g>
      <path d="M140 308 C154 272 170 230 184 192" stroke="#57684b" stroke-width="2.6" stroke-linecap="round"/>
      <text class="s-lbl" x="106" y="404" text-anchor="middle">${label("feedstock")}</text>
    </g>

    <g data-draw-part="drying" class="ink" fill="none" aria-hidden="true">
      <path d="M214 296 C214 210 246 166 277 166 C309 166 341 210 341 296 Z" fill="#e6e9dd" opacity=".8"/>
      <path d="M230 296 C230 228 254 192 277 192 C301 192 325 228 325 296" class="thin"/>
      <path d="M212 296 H344" stroke-width="3"/>
      <path d="M247 296 V216 M277 296 V166 M307 296 V216" class="thin"/>
      <path d="M230 252 H325" class="thin"/>
      <circle cx="346" cy="120" r="13" fill="#f08a5d" class="no-stroke"/>
      <g stroke="#b4461f" stroke-width="2.2" stroke-linecap="round">
        <path d="M346 98 V90 M368 108 L375 102 M376 130 H384 M324 108 L317 102 M316 130 H308"/>
      </g>
      <text class="s-lbl" x="278" y="404" text-anchor="middle">${label("drying")}</text>
    </g>

    <g data-draw-part="pyrolysis" class="ink" fill="none" aria-hidden="true">
      <rect x="388" y="168" width="84" height="132" rx="16" fill="#d9d1c2"/>
      <rect x="380" y="150" width="100" height="21" rx="6" fill="#1c1b18"/>
      <path d="M402 300 V322 M458 300 V322" stroke-width="3.2"/>
      <path d="M394 322 H466" stroke-width="3.2"/>
      <path d="M472 190 H496 V106 H514" stroke-width="2.6"/>
      <rect x="514" y="88" width="14" height="42" rx="3" fill="#1c1b18"/>
      <path d="M522 84 C528 74 523 66 528 56" stroke="#b4461f" stroke-width="2.4"/>
      <path d="M512 74 C508 66 512 60 508 52" stroke="#b4461f" stroke-width="2"/>
      <path d="M412 134 V110" class="thin"/><path d="M402 110 H426" class="thin"/>
      <path d="M490 240 H508" class="thin"/>
      <circle cx="508" cy="240" r="4" fill="#1c1b18" class="no-stroke"/>
      <g class="no-stroke" fill="#b4461f">
        <circle cx="402" cy="288" r="2.4"/><circle cx="410" cy="294" r="2"/><circle cx="458" cy="288" r="2.4"/>
      </g>
      <text class="s-lbl" x="452" y="404" text-anchor="middle">${label("pyrolysis")}</text>
    </g>

    <g data-draw-part="extrusion" class="ink" fill="none" aria-hidden="true">
      <path d="M570 150 H616 L604 194 H582 Z" fill="#1c1b18"/>
      <rect x="548" y="194" width="122" height="46" rx="15" fill="#d9d1c2"/>
      <rect x="670" y="204" width="16" height="26" rx="4" fill="#1c1b18"/>
      <path d="M650 218 L670 218" class="thin"/>
      <g class="no-stroke" fill="#1c1b18">
        <rect x="614" y="272" width="50" height="26" rx="11"/>
        <rect x="566" y="276" width="46" height="24" rx="10"/>
      </g>
      <g class="no-stroke" fill="#b9c4a9">
        <circle cx="589" cy="288" r="4"/><circle cx="639" cy="285" r="4.2"/>
      </g>
      <path d="M560 194 V170 H604" class="thin"/>
      <text class="s-lbl" x="606" y="404" text-anchor="middle">${label("extrusion")}</text>
    </g>

    <g data-draw-part="delivery" class="ink" fill="none" aria-hidden="true">
      <path d="M726 196 H822 V258 H726 Z" fill="#d9d1c2"/>
      <path d="M822 212 H852 L870 234 V258 H822 Z" fill="#e9e3d8" class="thin"/>
      <path d="M830 220 H848 L858 234 H830 Z" fill="#f2eee6" class="thin"/>
      <circle cx="752" cy="264" r="13" fill="#1c1b18"/>
      <circle cx="848" cy="264" r="13" fill="#1c1b18"/>
      <circle cx="752" cy="264" r="4" fill="#f2eee6" class="no-stroke"/>
      <circle cx="848" cy="264" r="4" fill="#f2eee6" class="no-stroke"/>
      <path d="M732 212 H808 M732 244 H808" class="thin" opacity=".55"/>

      <g class="arrows" stroke="#1c1b18" stroke-width="2.2" stroke-linecap="round">
        <path d="M856 190 L906 122"/>
        <path d="M899 130 L907 122 L908 132"/>
        <path d="M872 236 L906 250"/>
        <path d="M898 246 L907 250 L899 255"/>
        <path d="M852 290 L906 384"/>
        <path d="M899 374 L907 384 L896 387"/>
      </g>

      <g class="dest">
        <rect x="932" y="96" width="66" height="22" rx="6" fill="#e6e9dd" class="thin"/>
        <rect x="922" y="118" width="86" height="24" rx="7" fill="#d9d1c2" class="thin"/>
        <path d="M930 142 V154 M1000 142 V154" class="thin"/>
        <path d="M1014 154 V120" class="thin"/>
        <circle cx="1014" cy="132" r="8" fill="#1c1b18" class="no-stroke"/>
        <path d="M1014 124 V108" class="thin"/>
        <path d="M1007 106 H1021" class="thin"/>
        <g class="no-stroke" fill="#b4461f">
          <path d="M1008 86 C1003 78 1010 72 1006 62 C1014 68 1017 78 1013 86 Z"/>
        </g>
      </g>
      <text class="s-dest" x="912" y="186" text-anchor="start">shisha lounge</text>

      <g class="dest">
        <rect x="932" y="240" width="68" height="22" rx="5" fill="#d9d1c2" class="thin"/>
        <path d="M940 262 V284 M992 262 V284" class="thin"/>
        <path d="M940 270 H992" class="thin" opacity=".6"/>
        <ellipse cx="966" cy="240" rx="34" ry="8" fill="#3f3c35" class="thin"/>
        <path d="M966 232 V220" class="thin"/>
        <circle cx="966" cy="216" r="4" fill="#1c1b18" class="no-stroke"/>
        <g class="no-stroke" fill="#b4461f">
          <path d="M950 222 C946 216 952 212 950 206 C956 210 958 216 955 222 Z"/>
          <path d="M982 222 C978 216 984 212 982 206 C988 210 990 216 987 222 Z"/>
        </g>
      </g>
      <text class="s-dest" x="912" y="312" text-anchor="start">tikka grill</text>

      <g class="dest">
        <path d="M918 428 L962 352 L1006 428 Z" fill="#e6e9dd" class="thin"/>
        <path d="M950 428 L962 382 L974 428 Z" fill="#b4461f" class="no-stroke"/>
        <path d="M914 428 H1010" class="thin"/>
        <path d="M924 442 C918 432 926 426 922 416" stroke="#b4461f" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M942 442 C936 432 944 426 940 416" stroke="#b4461f" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M960 442 C954 432 962 426 958 416" stroke="#b4461f" stroke-width="2.4" stroke-linecap="round"/>
      </g>
      <text class="s-dest" x="912" y="468" text-anchor="start">camp &amp; majlis</text>

      <text class="s-lbl" x="796" y="404" text-anchor="middle">${label("delivery")}</text>
    </g>

    <g class="hotspots" aria-hidden="true">
      <rect class="part-hot" data-part-hot="feedstock" x="18" y="60" width="180" height="366" fill="transparent" pointer-events="all"/>
      <rect class="part-hot" data-part-hot="drying" x="200" y="60" width="160" height="366" fill="transparent" pointer-events="all"/>
      <rect class="part-hot" data-part-hot="pyrolysis" x="368" y="60" width="170" height="366" fill="transparent" pointer-events="all"/>
      <rect class="part-hot" data-part-hot="extrusion" x="544" y="60" width="156" height="366" fill="transparent" pointer-events="all"/>
      <rect class="part-hot" data-part-hot="delivery" x="708" y="60" width="392" height="440" fill="transparent" pointer-events="all"/>
    </g>

    <g class="s-notes" aria-hidden="true">
      <text x="24" y="536" class="s-note">in-house logistics · no third-party freight</text>
    </g>
  </svg>`;
}

/* ---------- section helpers ---------- */

function problemHtml(model, srcIndex) {
  const stats = (model.problem.stats || [])
    .map(
      (stat) => `
      <article class="stat problem-stat">
        <p class="stat-figure">
          ${stat.prefix ? `<span class="stat-prefix">${esc(stat.prefix)}</span>` : ""}
          <span class="stat-number">${esc(stat.value)}</span>
          <span class="stat-unit">${esc(stat.unit)}</span>
        </p>
        <div class="stat-copy">
          <p class="stat-label">${esc(stat.text)} ${cite(stat.sourceIds, srcIndex)}</p>
          <ul class="stat-points">
            ${(stat.bullets || []).map((point) => `<li>${esc(point)}</li>`).join("")}
          </ul>
        </div>
      </article>`
    )
    .join("");

  return `
  <section class="problem section-dark" id="problem" aria-labelledby="problem-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="problem-title">The problem and the opportunities</h2>
        <p class="section-intro">Bahrain buries a large organic waste stream and imports its charcoal. Azar starts from two wastes already on the island: spent coffee grounds and pruned date-palm fronds. The bet is that a useful share of the imported charcoal can be served locally, from material that currently costs nothing.</p>
      </div>
      <div class="stats problem-stats">
        ${stats}
      </div>
      <p class="fineprint">${esc(model.problem.note)} ${cite(["pitch_deck", "wits_2024"], srcIndex)}</p>
    </div>
  </section>`;
}

function processHtml(model, srcIndex) {
  const steps = model.process.steps || [];
  const flowSteps = model.process.flowSteps || [];

  const stepHtml = steps
    .map(
      (step, i) => `
      <article class="process-step ${i === 1 ? "process-step--indent" : i === 2 ? "process-step--indent2" : ""}">
        <div class="process-step-head">
          <h3>${esc(step.title)}</h3>
          <p class="process-phase">${esc(step.phase)}</p>
        </div>
        <div class="process-step-body">
          <p class="process-text">${esc(step.text)} ${cite(step.sourceIds, srcIndex)}</p>
          <ul class="process-points">
            ${(step.bullets || []).map((b) => `<li>${esc(b)}</li>`).join("")}
          </ul>
        </div>
      </article>`
    )
    .join("");

  const tabsHtml = flowSteps
    .map(
      (step, i) => `
      <button class="part-tab flow-tab" type="button" role="tab" id="flow-tab-${esc(step.id)}" aria-controls="flow-panel-${esc(step.id)}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-flow-tab="${esc(step.id)}">${esc(step.label)}</button>`
    )
    .join("");

  const panelsHtml = flowSteps
    .map(
      (step, i) => `
      <div class="part-panel flow-panel" role="tabpanel" id="flow-panel-${esc(step.id)}" aria-labelledby="flow-tab-${esc(step.id)}" tabindex="0" data-flow-panel="${esc(step.id)}" ${i === 0 ? "" : "hidden"}>
        <h3>${esc(step.label)}</h3>
        <p>${esc(step.note)}</p>
        <p class="part-foot">Schematic only. Equipment is selected and signed off with qualified engineering support. ${cite(["pitch_deck"], srcIndex)}</p>
      </div>`
    )
    .join("");

  return `
  <section class="process" id="process" aria-labelledby="process-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="process-title">The Azar</h2>
        <p class="section-intro">Two waste streams, one oxygen-free retort and one briquette. Coffee grounds and date-palm fronds are dried, carbonised into char and pressed with a small amount of food-grade starch binder. No trees are cut down, and no mineral coal dust, paraffin wax or chemical lighter fluids are added.</p>
      </div>

      <div class="process-steps">
        ${stepHtml}
      </div>

      <p class="import-note">Import replacement: cheaper and more reliable than imported charcoal when shipping is disrupted. ${cite(["pitch_deck"], srcIndex)}</p>

      <h3 class="flow-title" id="flow-title">From 0 BHD feedstock to direct delivery</h3>
      <p class="flow-intro">The same flow the deck draws, step by step. Pick a step in the drawing or use the list. It is a schematic, not a build or operating guide.</p>
      <div class="part-tabs" role="tablist" aria-label="Process steps">
        ${tabsHtml}
      </div>
      <figure class="chamber-figure flow-figure">
        <div class="chamber-scroll" role="group" aria-label="Process flow schematic. On a narrow screen, scroll sideways to see the whole drawing." tabindex="0">
          ${flowSvg(flowSteps)}
        </div>
        <figcaption>${esc(model.process.flowNote)} ${cite(["pitch_deck"], srcIndex)}</figcaption>
      </figure>
      <div class="part-notes flow-notes">
        ${panelsHtml}
      </div>
    </div>
  </section>`;
}

function stageRoiLine(estimate, stageId, srcIndex) {
  const fin = financeFor(estimate, stageId);
  if (!fin) return "";
  if (!fin.model) {
    return `${esc(fin.gate)} ${cite(["pitch_deck"], srcIndex)}`;
  }
  const m = fin.model;
  const r = econResult(m, m.volumeDefault, m.priceDefault);
  return `At ~${fmtInt(m.volumeDefault)} kg a month and ${m.priceDefault.toFixed(2)} BHD/kg: about ${bhdInt(r.net)} a month net and ${paybackText(r.paybackLow, r.paybackHigh)} simple payback. ${cite(["pitch_deck"], srcIndex)}`;
}

function stagesHtml(stages, estimate, srcIndex) {
  const sorted = [...stages].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const tabs = sorted
    .map(
      (stage, i) => `
      <button class="stage-tab" type="button" role="tab" id="stage-tab-${i}" aria-controls="stage-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-stage-tab="${i}">
        <span class="tab-title">${esc(stage.title)}</span>
        <span class="tab-index">Stage ${esc(stage.order)}</span>
      </button>`
    )
    .join("");

  const panels = sorted
    .map((stage, i) => {
      const budget = budgetFor(estimate, stage.id);
      const fin = financeFor(estimate, stage.id);
      const capExHead = fin && fin.capEx ? fin.capEx.headline : "";
      return `
      <div class="stage-panel" role="tabpanel" id="stage-panel-${i}" aria-labelledby="stage-tab-${i}" tabindex="0" ${i === 0 ? "" : "hidden"}>
        <div class="stage-main">
          <h3>${esc(stage.title)}</h3>
          <p class="stage-timing">${esc(stage.timing)}</p>
          <p class="stage-tagline">${esc(stage.tagline)}</p>
          <p class="stage-desc">${esc(stage.description)}</p>

          <div class="stage-proves">
            <h4>What it proves</h4>
            <p>${esc(stage.proves)}</p>
          </div>

          <div class="stage-roles">
            <h4>Who does what</h4>
            <ul class="role-list">
              ${(stage.roles || [])
                .map(
                  (role) =>
                    `<li><span class="role-name">${esc(role.role)}.</span> ${esc(role.detail)}</li>`
                )
                .join("")}
            </ul>
          </div>

          <div class="stage-ops">
            <h4>During and after</h4>
            ${["during", "post"]
              .map((key) => {
                const list = (stage.operations && stage.operations[key]) || [];
                if (!list.length) return "";
                return `
                <div class="ops-block">
                  <p class="ops-label">${key === "during" ? "During" : "Post-production"}</p>
                  <ul class="ops-list">
                    ${list.map((item) => `<li>${esc(item)}</li>`).join("")}
                  </ul>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="stage-meta">
          <div class="meta-block">
            <h4>Budget</h4>
            <p class="meta-budget">~${esc(budget ? budgetText(budget) : "\u2014")}</p>
            <p class="meta-copy">${esc(budget ? budget.note : "")} ${cite(["pitch_deck"], srcIndex)}</p>
          </div>
          ${capExHead ? `<div class="meta-block"><h4>CapEx</h4><p class="meta-budget meta-budget--small">${esc(capExHead)}</p></div>` : ""}
          <div class="meta-block">
            <h4>Milestone to unlock the next stage</h4>
            <p class="meta-copy">${esc(stage.milestone)}</p>
          </div>
          <div class="meta-block">
            <h4>Unlocks</h4>
            <p class="meta-copy">${esc(stage.unlocks)}</p>
          </div>
          <div class="meta-block">
            <h4>Return in the deck</h4>
            <p class="meta-copy">${stageRoiLine(estimate, stage.id, srcIndex)}</p>
            <p class="meta-link"><a href="#money">See the full budget and run the numbers</a></p>
          </div>
        </div>
      </div>`;
    })
    .join("");

  return `
  <section class="stages" id="stages" aria-labelledby="stages-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="stages-title">The staged plan</h2>
        <p class="section-intro">Four gates, one at a time. Stage 0 proves it burns, Stage 1 proves people pay, Stage 2 scales the factory, and Stage 3 maximises profit. Each later gate is released only on the proof named before it. Pick a stage to see the brief, the team and the budget.</p>
      </div>
      <div class="stage-tabs" role="tablist" aria-label="Azar stages">
        ${tabs}
      </div>
      <div class="stage-panels">
        ${panels}
      </div>
      <p class="stage-footnote">The yields, volumes, prices and returns shown here are planning figures from the pitch deck, not measured results. ${cite(["pitch_deck"], srcIndex)}</p>
    </div>
  </section>`;
}

function supplyHtml(model, srcIndex) {
  const supply = model.supply;
  const rows = supply.coffee
    .map(
      (row) => `
      <tr>
        <th scope="row">${esc(row.supplier)}</th>
        <td>${esc(row.readiness)}</td>
        <td>${esc(row.next)}</td>
      </tr>`
    )
    .join("");

  const findings = supply.findings
    .map(
      (finding, i) => `
      <article class="supply-finding ${i === 1 ? "supply-finding--indent" : ""}">
        <h3>${esc(finding.title)}</h3>
        <ul class="supply-list">
          ${finding.points.map((point) => `<li>${esc(point)}</li>`).join("")}
        </ul>
      </article>`
    )
    .join("");

  return `
  <section class="supply" id="supply" aria-labelledby="supply-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="supply-title">Supply chain</h2>
        <p class="section-intro">Feedstock is the cost line Azar can get to zero. Spent coffee grounds come from café and mall outlets; date-palm fronds come from pruned municipal and farm material. The deck records six live coffee conversations. None of them is a signed supply agreement yet.</p>
      </div>

      <div class="table-scroll" role="region" aria-label="Coffee supplier conversations" tabindex="0">
        <table class="supplier-table">
          <caption>Coffee suppliers and their readiness, as recorded in the pitch deck</caption>
          <thead>
            <tr>
              <th scope="col">Supplier</th>
              <th scope="col">Readiness</th>
              <th scope="col">Next step</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>

      <div class="supply-findings">
        ${findings}
      </div>

      <p class="fineprint supply-fineprint">${esc(supply.note)} ${cite(supply.sourceIds, srcIndex)}</p>
    </div>
  </section>`;
}

function safetyHtml(model, srcIndex) {
  const safety = model.safety;
  return `
  <section class="safety section-dark" id="safety" aria-labelledby="safety-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="safety-title">Safety and compliance</h2>
        <p class="section-intro">A retort full of hot char and combustible gas is not a garage experiment to improvise. This public page describes the process; it does not show how to build or operate the plant.</p>
      </div>
      <div class="safety-grid">
        <div class="signoff">
          <p class="statement">${esc(safety.statement)}</p>
          <p>${esc(safety.text)} ${cite(safety.sourceIds, srcIndex)}</p>
        </div>
        <div class="safety-layers">
          <h3>What has to be in place first</h3>
          <ul class="safety-list">
            ${safety.layers.map((item) => `<li>${esc(item)}</li>`).join("")}
          </ul>
        </div>
      </div>
    </div>
  </section>`;
}

function calcControlsHtml(stage, fin) {
  const m = fin.model;
  const id = esc(stage.id);
  const volId = `calc-${id}-volume`;
  const priceId = `calc-${id}-price`;
  const introId = `calc-${id}-intro`;
  return `
  <div class="calc" data-calc="${id}">
    <h3 class="calc-title">Run the numbers</h3>
    <p class="calc-intro" id="${introId}">Start from the deck’s reference case: ${esc(m.reference)}. The model holds variable cost constant per kilo and fixed monthly costs flat; move the sliders to test what happens.</p>
    <div class="slider-row">
      <label class="slider-label" for="${volId}">
        <span>Monthly volume (kg)</span>
        <output for="${volId}" id="${volId}-out">${fmtInt(m.volumeDefault)}</output>
      </label>
      <input type="range" id="${volId}" data-calc-volume min="${esc(m.volumeMin)}" max="${esc(m.volumeMax)}" step="${esc(m.volumeStep)}" value="${esc(m.volumeDefault)}" aria-describedby="${introId}" />
    </div>
    <div class="slider-row">
      <label class="slider-label" for="${priceId}">
        <span>Blended price (BHD per kg)</span>
        <output for="${priceId}" id="${priceId}-out">${Number(m.priceDefault).toFixed(2)}</output>
      </label>
      <input type="range" id="${priceId}" data-calc-price min="${esc(m.priceMin)}" max="${esc(m.priceMax)}" step="${esc(m.priceStep)}" value="${esc(m.priceDefault)}" aria-describedby="${introId}" />
    </div>
    <p class="calc-actions"><button type="button" class="text-btn" data-calc-reset>Reset to the deck’s reference</button></p>
  </div>`;
}

function calcResultsHtml(stage, fin, srcIndex) {
  const m = fin.model;
  const id = esc(stage.id);
  const r = econResult(m, m.volumeDefault, m.priceDefault);
  const warn = r.net < 0;
  return `
  <aside class="econ-sidebar money-side" aria-label="Calculated returns for ${esc(stage.title)}">
    <div class="econ-summary calc-results">
      <h3>At this volume and price</h3>
      <div class="result-hero">
        <p class="result-hero-label">Net per month</p>
        <p class="result-hero-value" id="calc-${id}-net">${esc(bhdInt(r.net))}</p>
      </div>
      <dl class="result-list">
        <div class="result-row"><dt>Revenue</dt><dd id="calc-${id}-revenue">${esc(bhdInt(r.revenue))}</dd></div>
        <div class="result-row"><dt>Variable costs</dt><dd id="calc-${id}-variable">${esc(bhdInt(r.variable))}</dd></div>
        <div class="result-row"><dt>Fixed costs</dt><dd id="calc-${id}-fixed">${esc(bhdInt(r.fixed))}</dd></div>
        <div class="result-row"><dt>Net margin</dt><dd id="calc-${id}-margin">${esc(pct(r.margin))}</dd></div>
        <div class="result-row"><dt>Simple payback</dt><dd id="calc-${id}-payback">${esc(paybackText(r.paybackLow, r.paybackHigh))}</dd></div>
      </dl>
      <div class="econ-warning-slot" id="calc-${id}-warning" role="status" aria-live="polite" aria-atomic="true">${
        warn
          ? `<p class="econ-warning"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M12 3 L22 21 H2 Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9 V15 M12 18 V18.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><span><span class="warning-word">Warning.</span> This mix does not cover its fixed monthly costs.</span></p>`
          : `<p class="econ-ok">This mix covers its fixed monthly costs.</p>`
      }</div>
      <p class="econ-note">Planning model from the deck: variable cost is constant per kilo and fixed monthly costs are held flat. Payback is simple payback on CapEx, before tax and financing. ${cite(["pitch_deck"], srcIndex)}</p>
      <p class="sr-only" role="status" id="calc-${id}-status"></p>
    </div>
  </aside>`;
}

function moneyHtml(stages, estimate, srcIndex) {
  const sorted = [...stages].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const tabs = sorted
    .map(
      (stage, i) => `
      <button class="part-tab money-tab" type="button" role="tab" id="money-tab-${i}" aria-controls="money-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-money-tab="${i}">Stage ${esc(stage.order)} · ${esc(stage.title)}</button>`
    )
    .join("");

  const panels = sorted
    .map((stage, i) => {
      const budget = budgetFor(estimate, stage.id);
      const fin = financeFor(estimate, stage.id);
      if (!fin) return "";
      const capEx = fin.capEx || {};
      const opEx = fin.opEx || {};
      const lines = capEx.lines || [];
      const points = capEx.points || [];

      const capExHtml = lines.length
        ? `<ul class="money-lines">
            ${lines
              .map(
                (line) => `
                <li class="money-line">
                  <span class="money-line-label">${esc(line.label)}</span>
                  <span class="money-line-amount">${esc(lineAmount(line))}</span>
                  ${line.note ? `<span class="money-line-note">${esc(line.note)}</span>` : ""}
                </li>`
              )
              .join("")}
          </ul>`
        : `<ul class="money-points">${points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;

      return `
      <div class="money-panel" role="tabpanel" id="money-panel-${i}" aria-labelledby="money-tab-${i}" tabindex="0" ${i === 0 ? "" : "hidden"}>
        <div class="money-grid">
          <div class="money-main">
            <div class="money-budget">
              <p class="money-budget-figure">~${esc(budgetText(budget))}</p>
              <p class="money-budget-caption">Stage budget in the phased plan ${cite(["pitch_deck"], srcIndex)}</p>
              <p class="money-budget-note">${esc(budget ? budget.note : "")}</p>
            </div>

            <div class="money-block">
              <h3>CapEx</h3>
              <p class="money-headline">${esc(capEx.headline || "")}</p>
              ${capExHtml}
              ${capEx.note ? `<p class="money-note">${esc(capEx.note)}</p>` : ""}
            </div>

            <div class="money-block">
              <h3>OpEx</h3>
              <p class="money-headline">${esc(opEx.label || "")}</p>
              <ul class="money-points">
                ${(opEx.points || []).map((p) => `<li>${esc(p)}</li>`).join("")}
              </ul>
            </div>

            ${fin.model ? calcControlsHtml(stage, fin) : ""}
            ${fin.roiNote ? `<p class="money-roi-note">${esc(fin.roiNote)} ${cite(["pitch_deck"], srcIndex)}</p>` : ""}
          </div>
          ${fin.model ? calcResultsHtml(stage, fin, srcIndex) : `
          <aside class="econ-sidebar money-side" aria-label="Gate for ${esc(stage.title)}">
            <div class="econ-summary calc-results gate-card">
              <h3>Gate metric, not profit</h3>
              <p class="gate-copy">${esc(fin.gate || "")}</p>
              <p class="econ-note">Stage 0 has no payback case. It exists to produce the first measured burn result. ${cite(["pitch_deck"], srcIndex)}</p>
            </div>
          </aside>`}
        </div>
      </div>`;
    })
    .join("");

  return `
  <section class="money" id="money" aria-labelledby="money-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="money-title">Budgets and returns</h2>
        <p class="section-intro">Every figure here is a planning estimate from the deck, in BHD. The budgets are the funding gates; the CapEx lines are what the equipment is expected to cost; the return model at the foot of each stage is the deck’s simple monthly case. Nothing is quoted, audited or signed yet.</p>
      </div>

      <div class="part-tabs" role="tablist" aria-label="Stage budgets">
        ${tabs}
      </div>
      <div class="money-panels">
        ${panels}
      </div>
    </div>
  </section>`;
}

function metricReadingHtml(metric) {
  if (metric.value === null || metric.value === undefined) {
    return `<span class="metric-unmeasured">Not yet measured</span>${
      metric.note ? `<span class="metric-note">${esc(metric.note)}</span>` : ""
    }`;
  }
  const dateText = metric.dateMeasured ? `Measured ${esc(dateLong(metric.dateMeasured))}` : "Date not recorded";
  return `<span class="metric-measured">${esc(String(metric.value))} <span class="metric-unit">${esc(metric.unit)}</span></span>
    <span class="metric-note">${dateText}${metric.note ? " · " + esc(metric.note) : ""}</span>`;
}

function statusHtml(model, metrics, srcIndex) {
  const rows = (metrics || [])
    .map(
      (metric) => `
      <div class="metric-row">
        <dt class="metric-name">${esc(metric.label)}<span class="metric-unit">${esc(metric.unit)}</span></dt>
        <dd class="metric-reading">${metricReadingHtml(metric)}</dd>
      </div>`
    )
    .join("");

  return `
  <section class="traction" id="status" aria-labelledby="status-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="status-title">Status</h2>
        <p class="section-intro">We publish only what we have measured. If a field has no value or no date, it stays empty and says so.</p>
      </div>
      <div class="traction-grid">
        <div class="traction-copy">
          <p class="lead-display">${esc(model.status.lead)}</p>
          <p>${esc(model.status.text)} ${cite(model.status.sourceIds, srcIndex)}</p>
          <ul class="status-points">
            <li>Stage 0: not yet run.</li>
            <li>Signed LOIs: none yet.</li>
            <li>Supply agreements: none signed; the supplier list is a set of conversations.</li>
            <li>Permits: the City Centre collection permit is not yet issued.</li>
          </ul>
        </div>
        <dl class="metric-list">
          ${rows}
        </dl>
      </div>
    </div>
  </section>`;
}

function askHtml(model, stages, estimate, srcIndex) {
  const sorted = [...stages].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const nextStage = sorted.find((s) => s.id === model.ask.nextStageId) || sorted[0];
  const nextBudget = budgetFor(estimate, nextStage.id);
  const sumLow = (estimate.budgets || []).reduce((a, b) => a + Number(b.low || 0), 0);
  const sumHigh = (estimate.budgets || []).reduce((a, b) => a + Number(b.high || 0), 0);

  const pathRows = sorted
    .slice(1)
    .map(
      (stage) => `
      <li class="ask-path-row">
        <span class="ask-path-title">Stage ${esc(stage.order)} · ${esc(stage.title)}</span>
        <span class="ask-path-budget">~${esc(budgetText(budgetFor(estimate, stage.id)))}</span>
        <span class="ask-path-gate">${esc(stage.proves)}</span>
      </li>`
    )
    .join("");

  const nextFin = financeFor(estimate, nextStage.id);
  return `
  <section class="ask section-dark" id="ask" aria-labelledby="ask-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="ask-title">The ask</h2>
        <p class="section-intro">Staged, like everything else here. The next gate is small and specific. Each later gate is released only after the proof named before it.</p>
      </div>
      <div class="ask-grid">
        <div class="ask-now">
          <h3>${esc(model.ask.nextHeadline)}</h3>
          <p><span class="ask-key">Now:</span> Stage 0 — Validation, budgeted at about ${esc(bhdRange(nextBudget.low, nextBudget.high))}. Make 30–60 kg of test briquettes, test burn time, ash and smoke, and put free samples in front of tikka stalls, shisha lounges and kashta buyers.</p>
          <p><span class="ask-key">What it proves:</span> ${esc(nextStage.proves)}</p>
          <p><span class="ask-key">What it unlocks:</span> ${esc(nextStage.unlocks)}</p>
          <p class="ask-links">
            <a class="btn btn--ember" href="#stages">Read the Stage 0 brief</a>
            <a class="btn" href="#money">See the budgets and returns</a>
          </p>
        </div>
        <div class="ask-later">
          <p class="ask-big"><span class="ask-big-num">${esc(fmtInt(nextBudget.low))}\u2013${esc(fmtInt(nextBudget.high))}</span> <span class="ask-big-cur">BHD</span></p>
          <p class="ask-big-caption">Stage 0 validation budget in the plan ${cite(["pitch_deck"], srcIndex)}</p>
          <h3>The path after it</h3>
          <ul class="ask-path">
            ${pathRows}
          </ul>
          <p class="ask-sum">${esc(model.ask.pathNote)} Funding all four gates in sequence adds up to ${esc(bhdRange(sumLow, sumHigh))} across the plan ranges; none of it is requested up front. ${cite(["pitch_deck"], srcIndex)}</p>
        </div>
      </div>
    </div>
  </section>`;
}

function sourcesHtml(srcIndex) {
  const external = srcIndex.numbered.filter((s) => s.kind === "external");
  const internal = srcIndex.numbered.filter((s) => s.kind !== "external");
  const allowanceHtml = (srcIndex.allowances || [])
    .map(
      (source) => `
      <li class="allowance-item">
        <span class="allowance-name">${esc(source.title)}</span>
        <span class="tag tag--allowance">planning allowance, no source</span>
      </li>`
    )
    .join("");

  return `
  <section class="sources" id="sources" aria-labelledby="sources-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="sources-title">Sources</h2>
        <p class="section-intro">Every figure links to a numbered source here, or is labelled as a planning figure from the team. External links open in a new tab.</p>
      </div>
      <div class="sources-grid">
        <div class="sources-main">
          <h3 class="src-group-title">Published sources</h3>
          <ol class="source-list" role="list" aria-label="Published sources">
            ${external.map((s) => sourceItemHtml(s)).join("")}
          </ol>
          <h3 class="src-group-title">Planning source</h3>
          <p class="src-group-note">Budget, return, supplier and operations figures are the team’s own planning material, not published facts.</p>
          <ol class="source-list" role="list" aria-label="Planning sources">
            ${internal.map((s) => sourceItemHtml(s)).join("")}
          </ol>
          ${allowanceHtml ? `<ul class="allowance-list" role="list">${allowanceHtml}</ul>` : ""}
        </div>
        <aside class="allowances" id="figure-notes" aria-labelledby="figure-notes-title">
          <h3 class="src-group-title" id="figure-notes-title">How to read the figures</h3>
          <ul class="supply-list">
            <li>Stage budgets, CapEx, OpEx and returns are planning estimates from the pitch deck. They are not quotations, audited results or signed agreements.</li>
            <li>Supplier readiness is a conversation status. No supply agreement is signed.</li>
            <li>Returns are a simple monthly model with variable cost constant per kilo and fixed monthly costs held flat. Payback is simple payback on CapEx, before tax and financing.</li>
            <li>The problem figures are reproduced from the deck and its bibliography. The World Bank WITS record for 2024 is an independent cross-check for the charcoal volume.</li>
            <li>Direct contact details for suppliers are held in the working file and are not published.</li>
          </ul>
        </aside>
      </div>
    </div>
  </section>`;
}

/* ---------- the whole page ---------- */

function renderAppHtml(DATA, srcIndex) {
  const model = DATA.model;
  const stages = DATA.stages || [];
  const estimate = DATA.estimate || {};
  const metrics = DATA.metrics || [];

  return `
  <section class="hero" id="opening" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <h1 id="hero-title">Azar</h1>
        <p class="hero-lead">Bio charcoal with upcycled coffee grounds.</p>
        <p class="hero-turn">Stage 0 proves it burns, Stage 1 proves people pay, Stage 2 scales the factory, and Stage 3 maximises profit.</p>
        <p class="hero-body">Azar turns spent coffee grounds and pruned date-palm fronds into wood-free charcoal briquettes for grills and shisha. It is a staged plan: prove the burn, prove the sales, then build the factory.</p>
      </div>
      <aside class="hero-aside" aria-label="How Azar's charcoal is made">
        <figure class="hero-art">
          ${heroSvg()}
          <figcaption>Spent grounds and pruned palm fronds, heat, starch and pressure: the raw-to-briquette idea in one drawing. Not a process sheet.</figcaption>
        </figure>
      </aside>
    </div>
  </section>
  ${problemHtml(model, srcIndex)}
  ${processHtml(model, srcIndex)}
  ${stagesHtml(stages, estimate, srcIndex)}
  ${supplyHtml(model, srcIndex)}
  ${safetyHtml(model, srcIndex)}
  ${moneyHtml(stages, estimate, srcIndex)}
  ${statusHtml(model, metrics, srcIndex)}
  ${askHtml(model, stages, estimate, srcIndex)}
  ${sourcesHtml(srcIndex)}`;
}

/* ---------- interaction wiring ---------- */

function initTabs(root, config) {
  const tabs = Array.from(root.querySelectorAll(config.tabs));
  const panels = Array.from(root.querySelectorAll(config.panels));
  if (!tabs.length) return null;

  function activate(index, options = {}) {
    const next = Math.max(0, Math.min(tabs.length - 1, index));
    tabs.forEach((tab, i) => {
      const on = i === next;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach((panel, i) => {
      if (panel) panel.hidden = i !== next;
    });
    if (typeof config.onChange === "function") config.onChange(tabs[next], next);
    if (options.focus) tabs[next].focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => activate(i));
    tab.addEventListener("keydown", (event) => {
      let next = null;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
          next = (i + 1) % tabs.length;
          break;
        case "ArrowLeft":
        case "ArrowUp":
          next = (i - 1 + tabs.length) % tabs.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = tabs.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      activate(next, { focus: true });
    });
  });

  activate(0);
  return { activate };
}

function highlightPart(svg, partId) {
  if (!svg) return;
  svg.querySelectorAll("[data-draw-part]").forEach((element) => {
    element.classList.toggle("is-active", element.getAttribute("data-draw-part") === partId);
  });
}

function initCalcs(host) {
  const calculators = Array.from(host.querySelectorAll("[data-calc]"));
  calculators.forEach((calc) => {
    const stageId = calc.dataset.calc;
    const volume = calc.querySelector("[data-calc-volume]");
    const price = calc.querySelector("[data-calc-price]");
    const reset = calc.querySelector("[data-calc-reset]");
    if (!volume || !price) return;
    const get = (id) => host.querySelector(`#calc-${stageId}-${id}`);
    const els = {
      net: get("net"),
      revenue: get("revenue"),
      variable: get("variable"),
      fixed: get("fixed"),
      margin: get("margin"),
      payback: get("payback"),
      warning: get("warning"),
      status: get("status"),
      volumeOut: get("volume-out"),
      priceOut: get("price-out"),
    };
    const estimate = DATA_CACHE.estimate || {};
    const fin = financeFor(estimate, stageId);
    if (!fin || !fin.model) return;
    const m = fin.model;

    function update() {
      const v = Number(volume.value);
      const p = Number(price.value);
      const r = econResult(m, v, p);
      if (els.volumeOut) els.volumeOut.textContent = fmtInt(v);
      if (els.priceOut) els.priceOut.textContent = p.toFixed(2);
      if (els.net) els.net.textContent = bhdInt(r.net);
      if (els.revenue) els.revenue.textContent = bhdInt(r.revenue);
      if (els.variable) els.variable.textContent = bhdInt(r.variable);
      if (els.fixed) els.fixed.textContent = bhdInt(r.fixed);
      if (els.margin) els.margin.textContent = pct(r.margin);
      if (els.payback) els.payback.textContent = paybackText(r.paybackLow, r.paybackHigh);

      let warn = "";
      if (r.net < 0) {
        warn = `Fixed monthly costs are not covered at this volume and price. Net is ${bhdInt(r.net)} a month.`;
      }
      if (els.warning) {
        els.warning.innerHTML = warn
          ? `<p class="econ-warning"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M12 3.5 L21.5 21 H2.5 Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9 V15 M12 18 V18.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><span><span class="warning-word">Warning.</span> ${esc(warn)}</span></p>`
          : `<p class="econ-ok">This mix covers its fixed monthly costs.</p>`;
      }
      if (els.status) {
        els.status.textContent = `${fmtInt(v)} kg a month at ${p.toFixed(2)} BHD a kilogram: ${bhdInt(r.net)} net a month, ${pct(r.margin)} net margin, payback ${paybackText(r.paybackLow, r.paybackHigh)}.${warn ? " Warning: " + warn : ""}`;
      }
    }

    volume.addEventListener("input", update);
    price.addEventListener("input", update);
    if (reset) {
      reset.addEventListener("click", () => {
        volume.value = String(m.volumeDefault);
        price.value = String(m.priceDefault);
        update();
      });
    }
    update();
  });
}

let DATA_CACHE = {};

function initPage(host, DATA) {
  DATA_CACHE = DATA;
  const srcIndex = makeSourceIndex(DATA.sources);

  initTabs(host, { tabs: ".stage-tab", panels: ".stage-panel" });

  const flowSteps = (DATA.model.process && DATA.model.process.flowSteps) || [];
  const flowTabs = initTabs(host, {
    tabs: ".flow-tab",
    panels: ".flow-panel",
    onChange: (tab) => {
      if (tab && tab.dataset.flowTab) highlightPart(host.querySelector(".flow-svg"), tab.dataset.flowTab);
    },
  });

  const flowSvgEl = host.querySelector(".flow-svg");
  if (flowSvgEl && flowTabs) {
    flowSvgEl.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const hot = event.target.closest("[data-part-hot]");
      if (!hot) return;
      const partId = hot.getAttribute("data-part-hot");
      const index = flowSteps.findIndex((step) => step.id === partId);
      if (index >= 0) flowTabs.activate(index);
    });
  }

  initTabs(host, { tabs: ".money-tab", panels: ".money-panel" });
  initCalcs(host);

  if (window.location.hash) {
    const id = decodeURIComponent(window.location.hash.slice(1));
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ block: "start" });
    });
  }
}

/* ---------- loading ---------- */

/*
 * On the plain static site (root index.html, GitHub Pages) the JSON files in
 * data/ are the single source of truth and are fetched at runtime.
 *
 * The optional Vite build bundles these same JSON files into its single-file
 * dist/index.html. If that file is ever served on its own, without the data/
 * folder beside it, the fetches above fail and the bundled copies below are
 * used instead. The copies are generated at build time from data/*.json, not
 * maintained by hand.
 */
const BUNDLED_DATA = {
  stages: () => import("./data/stages.json"),
  estimate: () => import("./data/estimate.json"),
  metrics: () => import("./data/metrics.json"),
  sources: () => import("./data/sources.json"),
  model: () => import("./data/model.json"),
};

async function loadBundledData() {
  const entries = await Promise.all(
    Object.entries(BUNDLED_DATA).map(async ([key, load]) => {
      const module = await load();
      return [key, module && module.default !== undefined ? module.default : module];
    })
  );
  return Object.fromEntries(entries);
}

async function loadData() {
  try {
    const entries = await Promise.all(
      DATA_FILES.map(async (key) => {
        const response = await fetch(`data/${key}.json`, { cache: "no-store" });
        if (!response.ok) throw new Error(`Could not load data/${key}.json (HTTP ${response.status})`);
        return [key, await response.json()];
      })
    );
    return Object.fromEntries(entries);
  } catch (fetchError) {
    try {
      return await loadBundledData();
    } catch (bundleError) {
      throw fetchError;
    }
  }
}

export async function mountAzar(host) {
  if (!host) return;
  host.innerHTML = `<div class="wrap boot"><p class="boot-text" role="status">Loading Azar’s data\u2026</p></div>`;
  try {
    const DATA = await loadData();
    const srcIndex = makeSourceIndex(DATA.sources);
    host.innerHTML = renderAppHtml(DATA, srcIndex);
    initPage(host, DATA);
  } catch (error) {
    console.error(error);
    host.innerHTML = `
      <div class="wrap boot">
        <div class="load-error" role="alert">
          <p class="boot-text">Azar’s data could not be loaded.</p>
          <p>This page fetches its JSON files from the <code>data/</code> folder. If you are opening <code>index.html</code> directly from disk, some browsers block that. Serve the folder from any static host, or use <code>python3 -m http.server</code> for a local preview.</p>
          <button type="button" class="btn" id="azar-retry">Try again</button>
        </div>
      </div>`;
    const retry = host.querySelector("#azar-retry");
    if (retry) retry.addEventListener("click", () => mountAzar(host), { once: true });
  }
}

function bootAzar() {
  const host = document.querySelector("[data-app]");
  if (host && host.dataset.azarBooted !== "1") {
    host.dataset.azarBooted = "1";
    mountAzar(host);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootAzar, { once: true });
} else {
  bootAzar();
}
