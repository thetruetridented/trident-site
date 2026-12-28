/* One deterministic shuffled schedule shared by every visitor. Monday 00:00 UTC. */
(function () {
  "use strict";
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const MONDAY_EPOCH = Date.UTC(1970, 0, 5);
  const weekOf = time => Math.floor((time - MONDAY_EPOCH) / WEEK_MS);
  function shuffle(length, cycle) {
    const order = Array.from({ length }, (_, i) => i);
    let state = (Math.imul(cycle + 1, 0x9e3779b1) ^ 0x7f4a7c15) >>> 0 || 1;
    function next() {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      return (state >>> 0) / 4294967296;
    }
    for (let i = length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }
  function featuredIndex(length, time = Date.now()) {
    if (length < 1) return -1;
    if (length === 1) return 0;
    const week = weekOf(time);
    if (length === 2) return ((week % 2) + 2) % 2;
    const cycle = Math.floor(week / length);
    const position = ((week % length) + length) % length;
    const order = shuffle(length, cycle);
    const prior = shuffle(length, cycle - 1);
    if (order[0] === prior[length - 1]) [order[0], order[1]] = [order[1], order[0]];
    return order[position];
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { weekOf, featuredIndex, WEEK_MS, MONDAY_EPOCH };
  if (typeof document === "undefined") return;
  const cards = [...document.querySelectorAll("#map-grid .map-card")];
  const featuredMapId = "765074";
  const get = id => document.getElementById(id);
  const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  let lastWeek = null;
  function render() {
    const time = Date.now(), week = weekOf(time);
    if (week === lastWeek || !cards.length) return;
    const card = cards.find(item => item.dataset.mapId === featuredMapId) || cards[featuredIndex(cards.length, time)];
    const source = card.querySelector(".map-source");
    const download = card.querySelector(".map-download");
    const image = card.querySelector("img");
    const name = card.querySelector("h3").textContent;
    get("featured-image").src = image.getAttribute("src");
    get("featured-image").alt = image.alt;
    get("featured-image-link").href = source ? source.href : download.href;
    get("featured-image-link").setAttribute("aria-label", source ? "See " + name + " details" : "Download " + name);
    get("featured-title").textContent = name;
    const buttons = [...card.querySelector(".map-actions").children].map(node => node.cloneNode(true));
    get("featured-actions").replaceChildren(...buttons);
    get("featured-source").hidden = !source;
    if (source) get("featured-source").href = source.href;
    const start = new Date(MONDAY_EPOCH + week * WEEK_MS);
    const end = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
    get("feature-week").dateTime = start.toISOString().slice(0, 10);
    get("feature-week").textContent = card.dataset.mapId === featuredMapId ? "IRIS ETERNITIES END" : dateFmt.format(start) + " – " + dateFmt.format(end) + " / UTC";
    lastWeek = week;
  }
  render();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
  setInterval(render, 60 * 1000);
})();
