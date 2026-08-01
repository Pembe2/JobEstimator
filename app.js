const $ = (id) => document.getElementById(id);

const money = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

const number = (id) => Math.max(0, Number($(id).value) || 0);

function roundTo(value, increment) {
  return Math.round(value / increment) * increment;
}

function getDifficultyMultiplier() {
  const values = {
    standard: 1,
    moderate: 1.2,
    difficult: 1.45
  };
  return values[$("difficulty").value];
}

function calculateEstimate() {
  const sheets = number("sheetCount");
  const sheetCost = number("sheetCost");
  const visits = Math.max(1, Math.round(number("visitCount")));

  const laborRate = number("laborRate");
  const minimumCharge = number("minimumCharge");
  const includedHours = number("includedHours");
  const materialMarkupRate = number("materialMarkup") / 100;
  const baseTime = number("baseTime");
  const adminTime = number("adminTime");
  const travelTime = number("travelTime");
  const consumables = number("consumables");
  const contingencyRate = number("contingency") / 100;
  const roundingIncrement = Number($("rounding").value);

  const surfaceMultiplier = $("surfaceType").value === "ceiling" ? 1.35 : 1;
  const difficultyMultiplier = getDifficultyMultiplier();
  const combinedMultiplier = surfaceMultiplier * difficultyMultiplier;

  // Prototype production assumptions.
  const hangHoursPerSheet = 0.6;
  const demoHoursPerSheet = 0.45;
  const level3HoursPerSheet = 0.7;
  const level4HoursPerSheet = 1.0;
  const primeHoursPerSheet = 0.25;

  let productionHoursPerSheet = hangHoursPerSheet;
  const finishLevel = $("finishLevel").value;

  if (finishLevel === "level3") productionHoursPerSheet += level3HoursPerSheet;
  if (finishLevel === "level4") productionHoursPerSheet += level4HoursPerSheet;
  if ($("demoIncluded").value === "yes") productionHoursPerSheet += demoHoursPerSheet;
  if ($("primeIncluded").value === "yes") productionHoursPerSheet += primeHoursPerSheet;

  const productionHours = sheets * productionHoursPerSheet * combinedMultiplier;
  const fixedHours = baseTime + adminTime + travelTime * visits;
  const totalHours = productionHours + fixedHours;

  // Minimum service charge includes the first configured labor hours.
  // Above that threshold, estimated labor is priced at the selling rate.
  const laborAmount = totalHours <= includedHours
    ? minimumCharge
    : minimumCharge + (totalHours - includedHours) * laborRate;

  const boardCost = sheets * sheetCost;
  const finishingMaterials = finishLevel === "hang" ? 0 : sheets * 8;
  const primerMaterials = $("primeIncluded").value === "yes" ? sheets * 5 : 0;
  const rawMaterials = boardCost + finishingMaterials + primerMaterials + consumables;
  const materialMarkup = rawMaterials * materialMarkupRate;
  const materialSellingPrice = rawMaterials + materialMarkup;

  const preContingency = laborAmount + materialSellingPrice;
  const contingencyAmount = preContingency * contingencyRate;
  const subtotal = preContingency + contingencyAmount;
  const recommended = Math.max(minimumCharge, roundTo(subtotal, roundingIncrement));
  const effectiveRate = totalHours > 0 ? recommended / totalHours : 0;

  renderResults({
    sheets, visits, productionHoursPerSheet, productionHours, fixedHours, totalHours,
    laborAmount, boardCost, finishingMaterials, primerMaterials, consumables,
    rawMaterials, materialMarkup, materialSellingPrice, contingencyAmount,
    subtotal, recommended, effectiveRate, combinedMultiplier
  });
}

function renderResults(r) {
  $("recommendedQuote").textContent = money(r.recommended);
  $("totalHours").textContent = `${r.totalHours.toFixed(2)} hr`;
  $("effectiveRate").textContent = `${money(r.effectiveRate)}/hr`;
  $("materialSell").textContent = money(r.materialSellingPrice);
  $("subtotal").textContent = money(r.subtotal);
  $("roundedTotal").textContent = money(r.recommended);

  const rows = [
    ["Minimum service charge", `Includes first ${number("includedHours").toFixed(2)} labor hr`, money(number("minimumCharge"))],
    ["Additional estimated labor", `${Math.max(0, r.totalHours - number("includedHours")).toFixed(2)} hr × ${money(number("laborRate"))}`, money(Math.max(0, r.laborAmount - number("minimumCharge")))],
    ["Drywall board", `${r.sheets} sheet equivalent × ${money(number("sheetCost"))}`, money(r.boardCost)],
    ["Finishing materials", "Compound, tape, fasteners allowance", money(r.finishingMaterials)],
    ["Primer materials", "Allowance based on sheet quantity", money(r.primerMaterials)],
    ["Consumables", "Protection, sanding, blades and miscellaneous", money(r.consumables)],
    ["Material markup", `${number("materialMarkup").toFixed(0)}% of estimated material cost`, money(r.materialMarkup)],
    ["Contingency", `${number("contingency").toFixed(0)}% risk allowance`, money(r.contingencyAmount)]
  ];

  $("calculationRows").innerHTML = rows.map(row =>
    `<tr><td>${row[0]}</td><td>${row[1]}</td><td>${row[2]}</td></tr>`
  ).join("");

  const warnings = [];
  if (r.sheets <= 0) warnings.push("Enter at least one sheet or partial-sheet equivalent.");
  if ($("finishLevel").value !== "hang" && Number($("visitCount").value) < 2) {
    warnings.push("Finished drywall commonly requires more than one visit because compound must dry between coats.");
  }
  if ($("surfaceType").value === "ceiling") {
    warnings.push("Ceiling work uses a higher labor multiplier. Verify access, lift requirements, and fastening conditions.");
  }
  if ($("demoIncluded").value === "no") {
    warnings.push("Quote assumes framing is exposed and ready for drywall. Removal and disposal are excluded.");
  }
  if (r.effectiveRate < number("laborRate")) {
    warnings.push("Effective revenue per total hour is below the selected labor selling rate.");
  }

  $("warnings").innerHTML = warnings.map(w => `<div class="warning">${w}</div>`).join("");

  createJobberOutput(r);
}

function createJobberOutput(r) {
  const sheets = r.sheets;
  const surface = $("surfaceType").value === "ceiling" ? "ceiling" : "wall";
  const finishText = {
    hang: "hung and fastened only",
    level3: "finished to Level 3, suitable for heavy texture",
    level4: "finished to Level 4, ready for primer and paint"
  }[$("finishLevel").value];

  $("quoteTitle").value = `Install New Drywall — ${sheets} Sheet Equivalent`;

  const scopeParts = [
    `Furnish and install approximately ${sheets} sheet equivalent of new drywall on the specified ${surface} area.`,
    `Drywall will be ${finishText}.`,
    "Work includes normal setup, surface protection, fastening, standard cleanup, and removal of ordinary job-generated debris."
  ];

  if ($("demoIncluded").value === "yes") {
    scopeParts.push("Remove and dispose of the existing drywall within the quoted work area.");
  }

  if ($("primeIncluded").value === "yes") {
    scopeParts.push("Apply one coat of drywall primer to the completed repair area.");
  }

  $("customerScope").value = scopeParts.join(" ");

  const laborLine = Math.max(0, r.recommended - r.materialSellingPrice);
  $("lineItems").value =
`1 × Drywall installation and finishing ........ ${money(laborLine)}
1 × Materials and consumables .................. ${money(r.materialSellingPrice)}

TOTAL QUOTE ..................................... ${money(r.recommended)}`;

  $("exclusions").value =
`ASSUMPTIONS
• Framing is sound, properly spaced, accessible, and ready to receive drywall.
• Normal residential access and working conditions are available.
• Utilities concealed within walls or ceilings are accurately located or clearly identified.
• Work is scheduled for approximately ${r.visits} visit(s).

EXCLUSIONS
• Framing repair, insulation, electrical, plumbing, mold, asbestos, water-damage remediation, or concealed-condition repairs.
• Final wall paint unless specifically included.
• Texture matching unless specifically included.
• Permit fees or licensed-trade work.
• Additional work caused by hidden damage or unsuitable existing conditions requires written approval.`;

  $("internalNotes").value =
`ESTIMATING BASIS
• Sheet equivalents: ${r.sheets}
• Production hours per sheet before multipliers: ${r.productionHoursPerSheet.toFixed(2)}
• Combined access/surface multiplier: ${r.combinedMultiplier.toFixed(2)}
• Production labor: ${r.productionHours.toFixed(2)} hr
• Fixed/admin/travel labor: ${r.fixedHours.toFixed(2)} hr
• Total estimated time: ${r.totalHours.toFixed(2)} hr
• Raw estimated material cost: ${money(r.rawMaterials)}
• Material selling price: ${money(r.materialSellingPrice)}
• Calculated subtotal: ${money(r.subtotal)}
• Recommended rounded quote: ${money(r.recommended)}
• Expected effective revenue: ${money(r.effectiveRate)}/hr

JOB NOTES
${$("jobNotes").value || "No additional notes entered."}`;
}

function copyForJobber() {
  const text =
`${$("quoteTitle").value}

SCOPE
${$("customerScope").value}

LINE ITEMS
${$("lineItems").value}

ASSUMPTIONS AND EXCLUSIONS
${$("exclusions").value}`;

  navigator.clipboard.writeText(text).then(() => {
    const original = $("copyBtn").textContent;
    $("copyBtn").textContent = "Copied";
    setTimeout(() => $("copyBtn").textContent = original, 1400);
  }).catch(() => {
    alert("Copy failed. Select and copy the Jobber fields manually.");
  });
}

function compareActual() {
  const actualHours = number("actualHours");
  const actualMaterials = number("actualMaterials");
  const estimatedHours = parseFloat($("totalHours").textContent) || 0;
  const quote = Number($("recommendedQuote").textContent.replace(/[^0-9.-]+/g, "")) || 0;

  if (actualHours <= 0) {
    $("actualComparison").textContent = "Enter actual hours to compare the completed job.";
    return;
  }

  const hourVariance = actualHours - estimatedHours;
  const actualEffectiveRate = quote / actualHours;
  const materialMargin = actualMaterials > 0
    ? quote - actualMaterials
    : null;

  $("actualComparison").innerHTML =
`Actual time was <strong>${Math.abs(hourVariance).toFixed(2)} hr ${hourVariance >= 0 ? "over" : "under"}</strong> the estimate.
Actual effective revenue was <strong>${money(actualEffectiveRate)}/hr</strong>.
${materialMargin !== null ? `Revenue remaining after actual materials: <strong>${money(materialMargin)}</strong>.` : ""}`;
}

document.querySelectorAll("input, select, textarea").forEach(el => {
  if (!["actualHours", "actualMaterials"].includes(el.id)) {
    el.addEventListener("input", calculateEstimate);
    el.addEventListener("change", calculateEstimate);
  }
});

$("recalculateBtn").addEventListener("click", calculateEstimate);
$("copyBtn").addEventListener("click", copyForJobber);
$("compareBtn").addEventListener("click", compareActual);

calculateEstimate();
