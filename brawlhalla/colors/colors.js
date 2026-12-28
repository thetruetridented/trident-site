const API_ROOT = "https://sussyrakas.onrender.com";

const DEFAULTS = {
  HairLt: "#d0ffff", Hair: "#a0e5ed", HairDk: "#67bee1",
  Body1VL: "#f3ffd2", Body1Lt: "#e5ff97", Body1: "#c5ff50", Body1Dk: "#6bffb0", Body1VD: "#2f766d", Body1Acc: "#1b5050",
  Body2VL: "#ffbe55", Body2Lt: "#ebda26", Body2: "#eef968", Body2Dk: "#c5ff3f", Body2VD: "#b1ff83", Body2Acc: "#c5ffb7",
  SpecialVL: "#ff7ef4", SpecialLt: "#c429d1", Special: "#6d21c3", SpecialDk: "#390ca9", SpecialVD: "#1f2575", SpecialAcc: "#28334a",
  ClothVL: "#f96a75", ClothLt: "#b83f61", Cloth: "#a5348d", ClothDk: "#5e2b63",
  WeaponVL: "#dedede", WeaponLt: "#f5e7d7", Weapon: "#aadfbb", WeaponDk: "#7090b6", WeaponAcc: "#b3fff5"
};

const GROUPS = [
  ["HAIR", ["HairLt", "Hair", "HairDk"]],
  ["BODY 1", ["Body1VL", "Body1Lt", "Body1", "Body1Dk", "Body1VD", "Body1Acc"]],
  ["BODY 2", ["Body2VL", "Body2Lt", "Body2", "Body2Dk", "Body2VD", "Body2Acc"]],
  ["SPECIAL", ["SpecialVL", "SpecialLt", "Special", "SpecialDk", "SpecialVD", "SpecialAcc"]],
  ["CLOTH", ["ClothVL", "ClothLt", "Cloth", "ClothDk"]],
  ["WEAPON", ["WeaponVL", "WeaponLt", "Weapon", "WeaponDk", "WeaponAcc"]]
];

const COLOR_KEYS = Object.keys(DEFAULTS);
const PCODE_SLOTS = {
  HairLt: 1, Hair: 2, HairDk: 3,
  Body1VL: 4, Body1Lt: 5, Body1: 6, Body1Dk: 7, Body1VD: 8, Body1Acc: 9,
  Body2VL: 10, Body2Lt: 11, Body2: 12, Body2Dk: 13, Body2VD: 14, Body2Acc: 15,
  SpecialVL: 16, SpecialLt: 17, Special: 18, SpecialDk: 19, SpecialVD: 20, SpecialAcc: 21,
  ClothVL: 26, ClothLt: 27, Cloth: 28, ClothDk: 29,
  WeaponVL: 30, WeaponLt: 31, Weapon: 32, WeaponDk: 33, WeaponAcc: 34
};
const XML_FIELDS = Object.fromEntries(COLOR_KEYS.map((key) => [key, `${key}_Swap`]));

let catalogDocument = null;
let activeCatalog = null;
let replacementColors = [];
const TEAM_COLOR_TARGETS = [
  ["Red Team · Player 1", "TeamRed1"], ["Red Team · Player 2", "TeamRed2"],
  ["Red Team · Player 3", "TeamRed3"], ["Red Team · Player 4", "TeamRed4"],
  ["Blue Team · Player 1", "TeamBlue1"], ["Blue Team · Player 2", "TeamBlue2"],
  ["Blue Team · Player 3", "TeamBlue3"], ["Blue Team · Player 4", "TeamBlue4"],
  ["Yellow Team · Player 1", "TeamYellow1"], ["Yellow Team · Player 2", "TeamYellow2"],
  ["Yellow Team · Player 3", "TeamYellow3"], ["Yellow Team · Player 4", "TeamYellow4"],
  ["Purple Team · Player 1", "TeamPurple1"], ["Purple Team · Player 2", "TeamPurple2"],
  ["Purple Team · Player 3", "TeamPurple3"], ["Purple Team · Player 4", "TeamPurple4"],
];

const LABELS = { VL: "VL", Lt: "LT", plain: "N", Dk: "DK", VD: "VD", Acc: "ACC" };
const form = document.querySelector("#color-form");
const fileInput = document.querySelector("#swf-file");
const airFileInput = document.querySelector("#air-swf-file");
const fileTitle = document.querySelector("#file-title");
const fileMeta = document.querySelector("#file-meta");
const drop = document.querySelector("#swf-drop");
const airDrop = document.querySelector("#air-swf-drop");
const airFileTitle = document.querySelector("#air-file-title");
const airFileMeta = document.querySelector("#air-file-meta");
const buildButton = document.querySelector("#build-button");
const status = document.querySelector("#form-status");
const pushbyteSelect = document.querySelector("#pushbyte-index");
const pushbyteReadout = document.querySelector("#pushbyte-readout");
const paletteName = document.querySelector("#palette-name");
const paletteImport = document.querySelector("#palette-import");
const presetPalette = document.querySelector("#preset-palette");
const swfPaletteDialog = document.querySelector("#swf-palette-dialog");
const swfPaletteChoices = document.querySelector("#swf-palette-choices");
let backendReady = false;
let hueBase = null;
let applyingHue = false;

function shadeLabel(key) {
  if (key.endsWith("Acc")) return LABELS.Acc;
  if (key.endsWith("VL")) return LABELS.VL;
  if (key.endsWith("Lt")) return LABELS.Lt;
  if (key.endsWith("Dk")) return LABELS.Dk;
  if (key.endsWith("VD")) return LABELS.VD;
  return LABELS.plain;
}

function renderPalette() {
  const host = document.querySelector("#palette-groups");
  host.innerHTML = "";
  GROUPS.forEach(([groupName, keys]) => {
    const group = document.createElement("fieldset");
    group.className = "palette-group";
    group.innerHTML = `<legend>${groupName}</legend><div class="shade-grid"></div>`;
    const grid = group.querySelector(".shade-grid");
    keys.forEach((key) => {
      const label = document.createElement("label");
      label.className = "color-control";
      label.innerHTML = `<span>${shadeLabel(key)}</span><input type="color" name="${key}" value="${DEFAULTS[key]}" aria-label="${groupName} ${shadeLabel(key)}"><code>${DEFAULTS[key].toUpperCase()}</code>`;
      const input = label.querySelector("input");
      const code = label.querySelector("code");
      input.addEventListener("input", () => {
        code.textContent = input.value.toUpperCase();
        if (!applyingHue) resetHueBaseline();
      });
      grid.append(label);
    });
    host.append(group);
  });
}

function renderReplacementColors() {
  const previous = pushbyteSelect.value;
  pushbyteSelect.replaceChildren();
  for (const color of replacementColors) pushbyteSelect.add(new Option(color.name, color.id));
  const team = document.createElement("optgroup");
  team.label = "EXPERIMENTAL TEAM COLORS";
  for (const [name, target] of TEAM_COLOR_TARGETS) team.append(new Option(name, `team:${target}`));
  if (activeCatalog) pushbyteSelect.append(team);
  if ([...pushbyteSelect.options].some(option => option.value === previous)) pushbyteSelect.value = previous;
  updateTargetReadout();
}

function selectGameBuild() {
  const buildId = document.querySelector("#game-build").value;
  const build = catalogDocument.builds.find(build => build.steamBuildIds.includes(buildId));
  const colors = build?.colors || (catalogDocument.baselineSteamBuildIds.includes(buildId) ? catalogDocument.baseline : null);
  if (!colors) throw new Error("Color indexes are unavailable for this game build.");
  replacementColors = colors;
  activeCatalog = { revision: catalogDocument.revision, steamBuildId: buildId };
  renderReplacementColors();
  updateBuildState();
}

async function loadCatalog() {
  const retry = document.querySelector("#retry-catalog");
  if (retry) retry.hidden = true;
  try {
    const response = await fetch(`${API_ROOT}/api/colorswap/catalog`, { cache: "no-store", signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error("Color catalog could not be loaded.");
    const documentData = await response.json();
    if (documentData.schemaVersion !== 1 || !Array.isArray(documentData.builds) || !Array.isArray(documentData.baselineSteamBuildIds)) throw new Error("Invalid color catalog.");
    const builds = [...documentData.baselineSteamBuildIds, ...documentData.builds.flatMap(build => build.steamBuildIds)].sort((a, b) => Number(b) - Number(a));
    if (!builds.length) throw new Error("No game builds have published color indexes.");
    catalogDocument = documentData;
    const select = document.querySelector("#game-build");
    select.replaceChildren(...builds.map((id, index) => new Option(`${index === 0 ? "Latest — " : ""}Build ${id}`, id)));
    selectGameBuild();
    select.disabled = false;
    pushbyteSelect.disabled = false;
    const catalogStatus = document.querySelector("#catalog-status");
    if (catalogStatus) catalogStatus.textContent = "Colors loaded. Select the game build your source files came from.";
  } catch (error) {
    activeCatalog = null;
    const catalogStatus = document.querySelector("#catalog-status");
    if (catalogStatus) catalogStatus.textContent = "Unable to load color indexes. Retry when the server is available.";
    if (retry) retry.hidden = false;
    updateBuildState();
  }
}

document.querySelector("#game-build").addEventListener("change", selectGameBuild);
document.querySelector("#retry-catalog")?.addEventListener("click", loadCatalog);

function selectedTeamColorName() {
  return pushbyteSelect.value.startsWith("team:") ? pushbyteSelect.value.slice(5) : null;
}

function updateTargetReadout() {
  pushbyteReadout.textContent = selectedTeamColorName() ? "experimental team color" : `color slot ${replacementColors.find(color => color.id === pushbyteSelect.value)?.index ?? "—"}`;
}

function currentColors() {
  return Object.fromEntries(COLOR_KEYS.map((key) => [key, form.elements[key].value.toLowerCase()]));
}

function resetHueBaseline() {
  hueBase = currentColors();
  const slider = document.querySelector("#hue-shift");
  const readout = document.querySelector("#hue-readout");
  if (slider) slider.value = "0";
  if (readout) readout.textContent = "0°";
}

function shiftHue(hex, degrees) {
  const value = Number.parseInt(hex.slice(1), 16);
  let r = ((value >> 16) & 255) / 255;
  let g = ((value >> 8) & 255) / 255;
  let b = (value & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  let hue = 0;
  let saturation = 0;
  if (delta) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (max === r) hue = 60 * (((g - b) / delta) % 6);
    else if (max === g) hue = 60 * ((b - r) / delta + 2);
    else hue = 60 * ((r - g) / delta + 4);
  }
  hue = (hue + degrees + 360) % 360;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const match = lightness - chroma / 2;
  const sectors = [[chroma, x, 0], [x, chroma, 0], [0, chroma, x], [0, x, chroma], [x, 0, chroma], [chroma, 0, x]];
  [r, g, b] = sectors[Math.floor(hue / 60) % 6].map((channel) => Math.round((channel + match) * 255));
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function normalizeColor(value, field) {
  let text = String(value ?? "").trim().replace(/^#/, "").replace(/^0x/i, "");
  if (!/^[0-9a-f]{6}$/i.test(text)) throw new Error(`Invalid color for ${field}: ${value}`);
  return `#${text.toLowerCase()}`;
}

function applyPalette(name, colors) {
  const missing = COLOR_KEYS.filter((key) => !(key in colors));
  if (missing.length) throw new Error(`Palette is missing: ${missing.join(", ")}`);
  COLOR_KEYS.forEach((key) => {
    const input = form.elements[key];
    input.value = normalizeColor(colors[key], key);
    input.dispatchEvent(new Event("input"));
  });
  paletteName.value = name || "Imported Palette";
  resetHueBaseline();
}

function filenameStem() {
  return (paletteName.value.trim() || "trident-palette")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
    .replace(/[. ]+$/g, "")
    .slice(0, 80) || "trident-palette";
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Give browsers time to start consuming the download before releasing it.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function downloadText(contents, extension, type) {
  downloadBlob(new Blob([contents], { type }), `${filenameStem()}.${extension}`);
}

function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, (character) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"
  })[character]);
}

function parseJsonPalette(text, fallbackName) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Palette JSON must be an object.");
  return { name: parsed.name || fallbackName, colors: parsed.colors || parsed };
}

function parseXmlPalette(text, fallbackName) {
  const documentNode = new DOMParser().parseFromString(text, "application/xml");
  if (documentNode.querySelector("parsererror")) throw new Error("The ColorModder XML is invalid.");
  const scheme = documentNode.querySelector("ColorSchemeType");
  if (!scheme) throw new Error("No ColorSchemeType was found in the XML.");
  const colors = {};
  COLOR_KEYS.forEach((key) => {
    const node = scheme.querySelector(XML_FIELDS[key]);
    if (node) colors[key] = node.textContent;
  });
  return { name: scheme.getAttribute("ColorSchemeName") || fallbackName, colors };
}

function parsePcodePalette(text, fallbackName) {
  const values = [...text.matchAll(/\bpushuint\s+(0x[0-9a-f]+|\d+)/gi)].map((match) => Number(match[1]));
  if (values.length !== 35) throw new Error(`Expected 35 pushuint values in P-code; found ${values.length}.`);
  const colors = {};
  COLOR_KEYS.forEach((key) => {
    const value = values[PCODE_SLOTS[key]];
    if (!Number.isInteger(value) || value < 0 || value > 0xffffff) throw new Error(`Invalid P-code color in slot ${PCODE_SLOTS[key]}.`);
    colors[key] = `#${value.toString(16).padStart(6, "0")}`;
  });
  return { name: fallbackName, colors };
}

async function importPaletteFile(file) {
  const fallbackName = file.name.replace(/\.[^.]+$/, "") || "Imported Palette";
  const extension = file.name.split(".").pop().toLowerCase();
  if (extension === "swf") return importSwfPalette(file);
  const text = await file.text();
  if (extension === "json") return parseJsonPalette(text, fallbackName);
  if (extension === "xml") return parseXmlPalette(text, fallbackName);
  if (extension === "pcode") return parsePcodePalette(text, fallbackName);
  throw new Error("Choose a .json, .xml, .pcode, or .swf palette file.");
}

async function importSwfPalette(file) {
  status.textContent = "Scanning the SWF for custom colors...";
  status.className = "form-status visible";
  const response = await fetch(`${API_ROOT}/api/colorswap/extract`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename: file.name, swfBase64: await readAsBase64(file) })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "The backend could not inspect this SWF.");
  if (!Array.isArray(payload.palettes) || !payload.palettes.length) throw new Error("No custom colors were detected in this SWF.");
  const selected = payload.palettes.length === 1 ? payload.palettes[0] : await chooseRecoveredPalette(payload.palettes);
  if (!selected) throw new Error("SWF import cancelled.");
  const slotName = replacementColors.find(color => color.index === selected.pushbyteIndex)?.name || `Slot ${selected.pushbyteIndex}`;
  return { name: `Recovered ${slotName}`, colors: selected.colors };
}

function chooseRecoveredPalette(palettes) {
  return new Promise((resolve) => {
    swfPaletteChoices.innerHTML = "";
    let settled = false;
    const finish = (palette) => {
      if (settled) return;
      settled = true;
      swfPaletteDialog.close();
      resolve(palette);
    };
    palettes.forEach((palette) => {
      const slotName = replacementColors.find(color => color.index === palette.pushbyteIndex)?.name || `Slot ${palette.pushbyteIndex}`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swf-palette-choice";
      button.innerHTML = `<span>${slotName}</span><small>slot ${palette.pushbyteIndex}</small>`;
      button.addEventListener("click", () => finish(palette), { once: true });
      swfPaletteChoices.append(button);
    });
    document.querySelector("#cancel-swf-palette").onclick = () => finish(null);
    swfPaletteDialog.oncancel = (event) => { event.preventDefault(); finish(null); };
    swfPaletteDialog.showModal();
  });
}

function fileIsValid(file, expectedName) {
  return Boolean(file && file.name.toLowerCase() === expectedName.toLowerCase());
}

function updateBuildState() {
  const filesReady =
    fileIsValid(fileInput.files[0], "UI_MainMenu.swf") &&
    fileIsValid(airFileInput.files[0], "BrawlhallaAir.swf");
  buildButton.dataset.filesReady = String(filesReady);
  buildButton.disabled = !filesReady || !activeCatalog || buildButton.classList.contains("is-building");
}

function updateFile(file) {
  const valid = fileIsValid(file, "UI_MainMenu.swf");
  fileTitle.textContent = file ? file.name : "DROP UI_MainMenu.swf HERE";
  fileMeta.textContent = file ? `${(file.size / 1024).toFixed(1)} KB${valid ? " · ready" : " · wrong filename"}` : "or click to browse";
  drop.classList.toggle("has-file", Boolean(valid));
  drop.classList.toggle("has-error", Boolean(file && !valid));
  updateBuildState();
}

function updateAirFile(file) {
  const valid = fileIsValid(file, "BrawlhallaAir.swf");
  airFileTitle.textContent = file ? file.name : "DROP BrawlhallaAir.swf HERE";
  airFileMeta.textContent = file ? `${(file.size / 1024).toFixed(1)} KB${valid ? " · ready" : " · wrong filename"}` : "used to discover the current identifiers";
  airDrop.classList.toggle("has-file", Boolean(valid));
  airDrop.classList.toggle("has-error", Boolean(file && !valid));
  updateBuildState();
}

async function checkBackend() {
  try {
    const response = await fetch(`${API_ROOT}/health`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error();
    backendReady = true;
  } catch {
    backendReady = false;
  }
  updateFile(fileInput.files[0]);
  updateAirFile(airFileInput.files[0]);
}

async function ensureBackendReady() {
  if (backendReady) return;
  status.textContent = "Waking the color maker backend...";
  status.className = "form-status visible";
  try {
    const response = await fetch(`${API_ROOT}/health`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    backendReady = response.ok;
  } catch {
    backendReady = false;
  }
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function requestColorSwap(payload, signal) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(`${API_ROOT}/api/colorswap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal
      });
      if (![502, 503, 504].includes(response.status) || attempt === 2) return response;
      lastError = new Error("The color maker backend is still waking up.");
    } catch (error) {
      lastError = error;
      if (signal.aborted) throw new Error("The color maker took too long to respond. Please try again.");
      if (attempt === 2) break;
    }
    status.textContent = "Render is waking up. Retrying your color...";
    status.className = "form-status visible";
    await wait(1500);
  }
  throw new Error(
    lastError instanceof TypeError
      ? "Could not connect to the color maker backend. Check your connection and try again."
      : lastError?.message || "The color maker backend could not be reached."
  );
}

function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

fileInput.addEventListener("change", () => updateFile(fileInput.files[0]));
airFileInput.addEventListener("change", () => updateAirFile(airFileInput.files[0]));

function installDropTarget(target, input, update) {
  ["dragenter", "dragover"].forEach((event) => target.addEventListener(event, (e) => { e.preventDefault(); target.classList.add("is-dragging"); }));
  ["dragleave", "drop"].forEach((event) => target.addEventListener(event, (e) => { e.preventDefault(); target.classList.remove("is-dragging"); }));
  target.addEventListener("drop", (event) => {
    if (!event.dataTransfer.files.length) return;
    input.files = event.dataTransfer.files;
    update(input.files[0]);
  });
}

installDropTarget(drop, fileInput, updateFile);
installDropTarget(airDrop, airFileInput, updateAirFile);

pushbyteSelect.addEventListener("change", updateTargetReadout);
document.querySelector("#hue-shift").addEventListener("input", (event) => {
  if (!hueBase) hueBase = currentColors();
  const degrees = Number(event.target.value);
  applyingHue = true;
  COLOR_KEYS.forEach((key) => {
    const input = form.elements[key];
    input.value = shiftHue(hueBase[key], degrees);
    input.dispatchEvent(new Event("input"));
  });
  applyingHue = false;
  document.querySelector("#hue-readout").textContent = `${degrees > 0 ? "+" : ""}${degrees}°`;
});
presetPalette.addEventListener("change", async () => {
  if (!presetPalette.value) return;
  const option = presetPalette.options[presetPalette.selectedIndex];
  try {
    const response = await fetch(presetPalette.value);
    if (!response.ok) throw new Error("The preset file could not be loaded.");
    const filename = presetPalette.value.split("/").pop();
    const file = new File([await response.blob()], filename);
    const imported = await importPaletteFile(file);
    applyPalette(option.dataset.name || imported.name, imported.colors);
    status.textContent = `${option.textContent} preset loaded.`;
    status.className = "form-status visible success";
  } catch (error) {
    status.textContent = error.message;
    status.className = "form-status visible error";
  }
});
document.querySelector("#reset-palette").addEventListener("click", () => {
  Object.entries(DEFAULTS).forEach(([key, value]) => {
    const input = form.elements[key];
    input.value = value;
    input.dispatchEvent(new Event("input"));
  });
  paletteName.value = "Test Palette";
  presetPalette.value = "";
  resetHueBaseline();
  status.textContent = "Test palette restored.";
  status.className = "form-status visible";
});

document.querySelector("#import-palette").addEventListener("click", () => paletteImport.click());
paletteImport.addEventListener("change", async () => {
  const file = paletteImport.files[0];
  if (!file) return;
  try {
    const imported = await importPaletteFile(file);
    applyPalette(imported.name, imported.colors);
    presetPalette.value = "";
    status.textContent = `Imported ${file.name}.`;
    status.className = "form-status visible success";
  } catch (error) {
    status.textContent = error.message;
    status.className = "form-status visible error";
  } finally {
    paletteImport.value = "";
  }
});

document.querySelector("#export-palette-json").addEventListener("click", () => {
  const payload = { format: "trident-color-palette", version: 1, name: paletteName.value.trim(), colors: currentColors() };
  downloadText(`${JSON.stringify(payload, null, 2)}\n`, "json", "application/json");
  status.textContent = "Shareable Trident palette exported.";
  status.className = "form-status visible success";
});

document.querySelector("#export-palette-xml").addEventListener("click", () => {
  const colors = currentColors();
  const fields = COLOR_KEYS.map((key) => `<${XML_FIELDS[key]}>${colors[key]}</${XML_FIELDS[key]}>`).join("");
  const xml = `<ColorSchemeTypes><ColorSchemeType ColorSchemeName="${escapeXml(paletteName.value.trim() || "Trident Palette")}">${fields}<IndicatorColor>#ffffff</IndicatorColor></ColorSchemeType></ColorSchemeTypes>\n`;
  downloadText(xml, "xml", "application/xml");
  status.textContent = "ColorModder-compatible XML exported.";
  status.className = "form-status visible success";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (buildButton.disabled) return;
  const file = fileInput.files[0];
  const airFile = airFileInput.files[0];
  const missingFiles = [];
  if (!fileIsValid(file, "UI_MainMenu.swf")) missingFiles.push("UI_MainMenu.swf");
  if (!fileIsValid(airFile, "BrawlhallaAir.swf")) missingFiles.push("BrawlhallaAir.swf");
  if (missingFiles.length) {
    status.textContent = `Choose the original ${missingFiles.join(" and ")} file${missingFiles.length > 1 ? "s" : ""} first.`;
    status.className = "form-status visible error";
    return;
  }
  buildButton.disabled = true;
  buildButton.classList.add("is-building");
  document.querySelector("#game-build").disabled = true;
  pushbyteSelect.disabled = true;
  status.textContent = "Building and verifying your color swap...";
  status.className = "form-status visible";
  try {
    await ensureBackendReady();
    status.textContent = "Building and verifying your color swap...";
    const colors = currentColors();
    const teamColorName = selectedTeamColorName();
    const signal = AbortSignal.timeout(180000);
    const response = await requestColorSwap(
      JSON.stringify({
        filename: file.name,
        swfBase64: await readAsBase64(file),
        airFilename: airFile.name,
        airSwfBase64: await readAsBase64(airFile),
        catalogVersion: 1,
        catalogRevision: activeCatalog.revision,
        steamBuildId: activeCatalog.steamBuildId,
        colorId: teamColorName ? undefined : pushbyteSelect.value,
        teamColorName: teamColorName || undefined,
        colors
      }),
      signal
    );
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "The backend could not build this file.");
    }
    const blob = await response.blob();
    downloadBlob(blob, "UI_MainMenu.swf");
    status.textContent = "Done — patched and verified UI_MainMenu.swf downloaded.";
    status.className = "form-status visible success";
  } catch (error) {
    status.textContent = error.message;
    status.className = "form-status visible error";
  } finally {
    buildButton.classList.remove("is-building");
    document.querySelector("#game-build").disabled = false;
    pushbyteSelect.disabled = false;
    updateFile(fileInput.files[0]);
    updateAirFile(airFileInput.files[0]);
  }
});

renderPalette();
renderReplacementColors();
resetHueBaseline();
checkBackend();
loadCatalog();
