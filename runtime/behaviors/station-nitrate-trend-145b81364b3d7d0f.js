export default async function install(app) {
  const mount = app.getMount("station-trend");
  const layerId = app.config.layerId;
  const layer = app.layers[layerId];
  app.assert(layer, "The merged nitrate station layer is not available.");
  await layer.load();

  const style = document.createElement("style");
  style.textContent = `
    .trend-panel { display: grid; gap: var(--app-gap, 12px); color: var(--app-text); }
    .trend-muted { color: var(--app-text-muted); font-size: 0.9rem; line-height: 1.35; }
    .trend-title { font-weight: 650; line-height: 1.2; }
    .trend-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .trend-card { border: 1px solid var(--app-border); border-radius: var(--app-radius, 8px); padding: 10px; background: var(--app-surface-raised); }
    .trend-value { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 1.25rem; color: var(--app-accent); }
    .trend-label { color: var(--app-text-muted); font-size: 0.78rem; }
    .trend-chart-wrap { border: 1px solid var(--app-border); border-radius: var(--app-radius, 8px); padding: 8px; background: var(--app-surface); overflow: hidden; }
    .trend-chart { width: 100%; height: 260px; display: block; }
    .trend-axis { stroke: var(--app-border); stroke-width: 1; }
    .trend-gridline { stroke: var(--app-border-subtle, var(--app-border)); stroke-width: 1; opacity: 0.65; }
    .trend-line { fill: none; stroke: var(--app-series-1, var(--app-accent)); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
    .trend-point { fill: var(--app-series-1, var(--app-accent)); stroke: var(--app-surface); stroke-width: 1.2; }
    .trend-tick { fill: var(--app-text-muted); font-size: 10px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .trend-unit { fill: var(--app-text-muted); font-size: 11px; }
  `;

  function node(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }
  function svgNode(tag) {
    return document.createElementNS("http://www.w3.org/2000/svg", tag);
  }
  function getAttr(attrs, name) {
    if (!attrs) return null;
    if (Object.prototype.hasOwnProperty.call(attrs, name)) return attrs[name];
    const found = Object.keys(attrs).find((key) => key.toLowerCase() === name.toLowerCase());
    return found ? attrs[found] : null;
  }
  function formatValue(value, unit = "") {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    return `${n.toFixed(2)}${unit}`;
  }
  function parseTrend(attrs) {
    const raw = getAttr(attrs, "TrendJson");
    if (!raw) return [];
    try {
      const parsed = JSON.parse(String(raw));
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((d) => ({ year: Number(d.year), mean: Number(d.mean), count: Number(d.count ?? 0) }))
        .filter((d) => Number.isFinite(d.year) && Number.isFinite(d.mean))
        .sort((a, b) => a.year - b.year);
    } catch {
      return [];
    }
  }
  function renderMessage(message) {
    const panel = node("div", "trend-panel");
    panel.append(node("p", "trend-muted", message));
    mount.replaceChildren(style, panel);
  }
  function renderLoading() {
    const panel = node("div", "trend-panel");
    const loader = document.createElement("calcite-loader");
    loader.label = "Loading station nitrate trend";
    panel.append(loader, node("p", "trend-muted", "Loading full station trend…"));
    mount.replaceChildren(style, panel);
  }
  function drawLineChart(series) {
    const wrap = node("div", "trend-chart-wrap");
    if (!series.length) {
      wrap.append(node("p", "trend-muted", "No annual NO3-N values are available for this station."));
      return wrap;
    }
    const width = 380;
    const height = 260;
    const margin = { left: 48, right: 16, top: 18, bottom: 40 };
    const years = series.map((d) => d.year);
    const values = series.map((d) => d.mean);
    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const padding = Math.max(0.05, (maxValue - minValue) * 0.15);
    const yMin = Math.max(0, minValue - padding);
    const yMax = maxValue + padding;
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;
    const x = (year) => margin.left + ((year - minYear) / Math.max(1, maxYear - minYear)) * plotW;
    const y = (value) => margin.top + (1 - ((value - yMin) / Math.max(0.0001, yMax - yMin))) * plotH;

    const svg = svgNode("svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.classList.add("trend-chart");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Line chart of annual mean NO3-N in milligrams per litre over time");

    const chartTitle = svgNode("title");
    chartTitle.textContent = "Annual mean NO3-N(mg/l) over time";
    svg.append(chartTitle);

    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const value = yMin + (yMax - yMin) * frac;
      const yy = y(value);
      const grid = svgNode("line");
      grid.setAttribute("x1", margin.left);
      grid.setAttribute("x2", width - margin.right);
      grid.setAttribute("y1", yy);
      grid.setAttribute("y2", yy);
      grid.setAttribute("class", "trend-gridline");
      svg.append(grid);
      const label = svgNode("text");
      label.setAttribute("x", margin.left - 7);
      label.setAttribute("y", yy + 3);
      label.setAttribute("text-anchor", "end");
      label.setAttribute("class", "trend-tick");
      label.textContent = value.toFixed(1);
      svg.append(label);
    }

    const yAxis = svgNode("line");
    yAxis.setAttribute("x1", margin.left); yAxis.setAttribute("x2", margin.left); yAxis.setAttribute("y1", margin.top); yAxis.setAttribute("y2", height - margin.bottom); yAxis.setAttribute("class", "trend-axis");
    svg.append(yAxis);
    const xAxis = svgNode("line");
    xAxis.setAttribute("x1", margin.left); xAxis.setAttribute("x2", width - margin.right); xAxis.setAttribute("y1", height - margin.bottom); xAxis.setAttribute("y2", height - margin.bottom); xAxis.setAttribute("class", "trend-axis");
    svg.append(xAxis);

    const path = svgNode("path");
    path.setAttribute("d", series.map((d, index) => `${index ? "L" : "M"}${x(d.year).toFixed(1)},${y(d.mean).toFixed(1)}`).join(" "));
    path.setAttribute("class", "trend-line");
    svg.append(path);

    for (const d of series) {
      const point = svgNode("circle");
      point.setAttribute("cx", x(d.year));
      point.setAttribute("cy", y(d.mean));
      point.setAttribute("r", 3.2);
      point.setAttribute("class", "trend-point");
      const title = svgNode("title");
      title.textContent = `${d.year}: ${d.mean.toFixed(2)} mg/l${d.count ? ` (${d.count} samples)` : ""}`;
      point.append(title);
      svg.append(point);
    }

    const minLabel = svgNode("text");
    minLabel.setAttribute("x", margin.left);
    minLabel.setAttribute("y", height - 14);
    minLabel.setAttribute("text-anchor", "start");
    minLabel.setAttribute("class", "trend-tick");
    minLabel.textContent = String(minYear);
    svg.append(minLabel);
    const maxLabel = svgNode("text");
    maxLabel.setAttribute("x", width - margin.right);
    maxLabel.setAttribute("y", height - 14);
    maxLabel.setAttribute("text-anchor", "end");
    maxLabel.setAttribute("class", "trend-tick");
    maxLabel.textContent = String(maxYear);
    svg.append(maxLabel);
    const unit = svgNode("text");
    unit.setAttribute("x", margin.left);
    unit.setAttribute("y", 11);
    unit.setAttribute("class", "trend-unit");
    unit.textContent = "NO3-N mg/l";
    svg.append(unit);

    wrap.append(svg);
    return wrap;
  }
  function renderStation(attrs) {
    const series = parseTrend(attrs);
    const panel = node("div", "trend-panel");
    const title = getAttr(attrs, "Location") || getAttr(attrs, "StationCode") || "Monitoring station";
    panel.append(node("div", "trend-title", String(title)));
    panel.append(node("div", "trend-muted", `${getAttr(attrs, "StationCode") || "No station code"} • ${getAttr(attrs, "PrimaryBasin") || "No basin recorded"}`));

    const grid = node("div", "trend-grid");
    const cards = [
      ["Samples", getAttr(attrs, "SampleCount"), ""],
      ["Mean", getAttr(attrs, "MeanNO3"), " mg/l"],
      ["Latest", getAttr(attrs, "LatestNO3"), " mg/l"],
      ["Change", getAttr(attrs, "ChangeNO3"), " mg/l"]
    ];
    for (const [label, value, unit] of cards) {
      const card = node("div", "trend-card");
      const text = label === "Samples" && Number.isFinite(Number(value)) ? String(Math.round(Number(value))) : formatValue(value, unit);
      card.append(node("div", "trend-value", text), node("div", "trend-label", label));
      grid.append(card);
    }
    panel.append(grid);
    panel.append(drawLineChart(series));
    const firstYear = getAttr(attrs, "FirstYear") ?? (series[0]?.year ?? "—");
    const lastYear = getAttr(attrs, "LastYear") ?? (series[series.length - 1]?.year ?? "—");
    panel.append(node("div", "trend-muted", `Line shows annual mean NO3-N(mg/l) for the selected station from ${firstYear} to ${lastYear}.`));
    mount.replaceChildren(style, panel);
  }

  renderMessage("Click a merged monitoring station on the map to display its NO3-N line chart over time.");

  let requestSerial = 0;
  app.actions.register("show-station-trend", async ({ graphic }) => {
    const serial = ++requestSerial;
    renderLoading();
    try {
      const objectId = typeof graphic?.getObjectId === "function" ? graphic.getObjectId() : graphic?.attributes?.[layer.objectIdField];
      if (objectId == null) {
        renderStation(graphic?.attributes || {});
        return;
      }
      const query = layer.createQuery();
      query.objectIds = [objectId];
      query.outFields = ["*"];
      query.returnGeometry = false;
      const result = await layer.queryFeatures(query);
      if (serial !== requestSerial) return;
      renderStation(result.features?.[0]?.attributes || graphic?.attributes || {});
    } catch (error) {
      if (serial !== requestSerial) return;
      renderMessage(`Could not load the station trend: ${error?.message || error}`);
    }
  });

  app.onCleanup(() => mount.replaceChildren());
}