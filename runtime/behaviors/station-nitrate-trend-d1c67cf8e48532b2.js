export default async function install(app) {
  const controlsMount = app.getMount("station-controls");
  const chartMount = app.getMount("station-trend");
  const layer = app.layers[app.config.layerId];
  app.assert(layer, "The merged nitrate station layer is not available.");
  await layer.load();
  const [GraphicsLayer, SketchViewModel] = await Promise.all([
    app.import("esri/layers/GraphicsLayer"),
    app.import("esri/widgets/Sketch/SketchViewModel")
  ]);

  const colors = ["#d97706", "#2563eb", "#16a34a", "#dc2626", "#7c3aed", "#0891b2", "#c2410c", "#4f46e5", "#0f766e", "#be185d"];
  let dataMinYear = null, dataMaxYear = null, timeOk = false;
  try {
    const q = layer.createQuery();
    q.where = "FirstYear IS NOT NULL AND LastYear IS NOT NULL";
    q.returnGeometry = false;
    q.outStatistics = [
      { statisticType: "min", onStatisticField: "FirstYear", outStatisticFieldName: "oldest_year" },
      { statisticType: "max", onStatisticField: "LastYear", outStatisticFieldName: "newest_year" }
    ];
    const fs = await layer.queryFeatures(q);
    const a = fs.features?.[0]?.attributes || {};
    const oldest = Number(a.oldest_year ?? a.OLDEST_YEAR);
    const newest = Number(a.newest_year ?? a.NEWEST_YEAR);
    if (Number.isFinite(oldest) && Number.isFinite(newest) && oldest <= newest) {
      dataMinYear = Math.floor(oldest);
      dataMaxYear = Math.ceil(newest);
      timeOk = true;
    }
  } catch {}
  if (!timeOk) { dataMinYear = new Date().getUTCFullYear(); dataMaxYear = dataMinYear; }
  let minYear = dataMinYear, maxYear = dataMaxYear;
  let startYear = minYear, endYear = maxYear;
  let selectedStations = [], busy = false, layerView = null, highlight = null;

  const drawLayer = new GraphicsLayer({ id: "nitrate-selection-sketch-layer", title: "Nitrate station selection area", listMode: "hide" });
  app.map.add(drawLayer);
  const sketch = new SketchViewModel({
    view: app.view,
    layer: drawLayer,
    polygonSymbol: { type: "simple-fill", color: [217,119,6,0.12], outline: { color: [217,119,6,0.95], width: 2 } }
  });
  try { layerView = await app.view.whenLayerView(layer); } catch {}

  const style = document.createElement("style");
  style.textContent = `
    #app-region-footer > h2{display:none!important}#app-region-footer.nitrate-footer-hidden{display:none!important}.nitrate-controls,.nitrate-chart{display:grid;gap:var(--app-gap,12px);color:var(--app-text);min-width:0;overflow:hidden}.nitrate-title{font-weight:650;line-height:1.2;overflow-wrap:anywhere}.nitrate-muted{color:var(--app-text-muted);font-size:.88rem;line-height:1.35}.nitrate-toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.nitrate-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.nitrate-card{border:1px solid var(--app-border);border-radius:var(--app-radius,8px);padding:8px;background:var(--app-surface-raised);min-width:0}.nitrate-value{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:1.08rem;color:var(--app-accent);overflow-wrap:anywhere}.nitrate-label{color:var(--app-text-muted);font-size:.75rem}.range-box{display:grid;gap:8px;border:1px solid var(--app-border);border-radius:var(--app-radius,8px);padding:8px;background:var(--app-surface-raised)}.time-range{position:relative;height:54px;touch-action:none;user-select:none}.time-track{position:absolute;left:10px;right:10px;top:24px;height:4px;border-radius:999px;background:var(--app-border)}.time-selected{position:absolute;top:24px;height:4px;border-radius:999px;background:var(--app-accent)}.time-handle{position:absolute;top:14px;width:24px;height:24px;margin-left:-12px;border-radius:50%;border:2px solid var(--app-accent);background:var(--app-surface);box-shadow:0 0 0 2px var(--app-surface);cursor:ew-resize}.time-handle.start{z-index:3}.time-handle.end{z-index:4}.time-handle:focus{outline:2px solid var(--calcite-color-brand);outline-offset:2px}.time-year{position:absolute;top:40px;transform:translateX(-50%);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.78rem;color:var(--app-text-muted)}.time-readout{display:flex;justify-content:space-between;gap:8px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--app-accent);font-size:.92rem}.date-selectors{display:grid;grid-template-columns:1fr 1fr;gap:8px}.date-selectors calcite-label{margin:0}.date-selectors calcite-select{width:100%}.single-year-marker{position:absolute;left:50%;top:14px;width:24px;height:24px;margin-left:-12px;border-radius:50%;border:2px solid var(--app-accent);background:var(--app-surface);box-shadow:0 0 0 2px var(--app-surface)}.station-list{display:grid;gap:5px;max-height:260px;overflow:auto;padding-right:2px}.station-row{display:grid;grid-template-columns:10px 1fr auto;gap:7px;align-items:center;border:1px solid var(--app-border);border-radius:8px;padding:5px 7px;background:var(--app-surface-raised);min-width:0}.station-swatch{width:10px;height:10px;border-radius:50%}.station-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.86rem}.chart-wrap{border:1px solid var(--app-border);border-radius:var(--app-radius,8px);padding:8px;background:var(--app-surface);overflow:hidden;min-width:0}.trend-chart{width:100%;height:260px;display:block}.trend-axis{stroke:var(--app-border);stroke-width:1}.trend-gridline{stroke:var(--app-border-subtle,var(--app-border));stroke-width:1;opacity:.65}.trend-line{fill:none;stroke-width:2.25;stroke-linejoin:round;stroke-linecap:round}.trend-point{stroke:var(--app-surface);stroke-width:1.1}.trend-tick{fill:var(--app-text-muted);font-size:10px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}.trend-unit{fill:var(--app-text-muted);font-size:11px}
  `;

  const n = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const s = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const attr = (attrs, name) => { if (!attrs) return null; if (Object.prototype.hasOwnProperty.call(attrs, name)) return attrs[name]; const k = Object.keys(attrs).find(x => x.toLowerCase() === name.toLowerCase()); return k ? attrs[k] : null; };
  const fmt = (value, unit="") => Number.isFinite(Number(value)) ? `${Number(value).toFixed(2)}${unit}` : "—";
  const seriesOf = (attrs) => { try { const parsed = JSON.parse(String(attr(attrs,"TrendJson") || "[]")); return Array.isArray(parsed) ? parsed.map(d => ({ year:Number(d.year), mean:Number(d.mean), count:Number(d.count||0) })).filter(d => Number.isFinite(d.year) && Number.isFinite(d.mean)).sort((a,b)=>a.year-b.year) : []; } catch { return []; } };
  const filtered = (st) => timeOk ? st.series.filter(d => d.year >= startYear && d.year <= endYear) : st.series;
  function selectedExtent(stations) {
    const years = stations.flatMap(st => st.series.map(d => d.year)).filter(Number.isFinite);
    if (!years.length) return null;
    return { min: Math.min(...years), max: Math.max(...years) };
  }
  function resetRangeToSelection() {
    const extent = selectedExtent(selectedStations);
    if (extent) { minYear = extent.min; maxYear = extent.max; }
    else { minYear = dataMinYear; maxYear = dataMaxYear; }
    startYear = minYear;
    endYear = maxYear;
  }
  function stationFromFeature(feature) {
    const a = feature?.attributes || {};
    const oid = Number(attr(a, layer.objectIdField) ?? attr(a,"nova_objectid_1") ?? attr(a,"ObjectID"));
    return { id:String(oid || attr(a,"StationCode") || Math.random()), objectId:oid, name:String(attr(a,"Location") || attr(a,"StationCode") || `Station ${oid}`), code:String(attr(a,"StationCode") || ""), basin:String(attr(a,"PrimaryBasin") || ""), sampleCount:Number(attr(a,"SampleCount") || 0), mean:Number(attr(a,"MeanNO3")), series:seriesOf(a) };
  }
  function refreshHighlight() {
    if (highlight) { highlight.remove(); highlight = null; }
    const ids = selectedStations.map(st => st.objectId).filter(Number.isFinite);
    if (layerView && ids.length) highlight = layerView.highlight(ids);
  }
  function setBusy(v, msg) { busy = v; app.setStatus(msg || (v ? "Selecting nitrate stations…" : "")); render(); }
  async function selectByGeometry(geometry) {
    setBusy(true, "Selecting nitrate stations inside the drawn area…");
    try {
      const q = layer.createQuery();
      q.geometry = geometry; q.spatialRelationship = "intersects"; q.outFields = ["*"]; q.returnGeometry = false; q.num = 2000;
      const fs = await layer.queryFeatures(q);
      selectedStations = (fs.features || []).map(stationFromFeature).filter(st => st.series.length).sort((a,b) => a.name.localeCompare(b.name));
      resetRangeToSelection();
      refreshHighlight(); setBusy(false, `Selected ${selectedStations.length} nitrate stations.`);
    } catch (err) { setBusy(false, `Could not select stations: ${err?.message || err}`); }
  }
  function startDraw(mode) {
    if (busy) return;
    drawLayer.removeAll(); selectedStations = []; resetRangeToSelection();
    if (highlight) { highlight.remove(); highlight = null; }
    render(); sketch.create("polygon", { mode });
    app.setStatus(mode === "freehand" ? "Draw a freehand area to select stations…" : "Click to draw a polygon; double-click to finish…");
  }
  function clearSelection() { selectedStations = []; resetRangeToSelection(); drawLayer.removeAll(); if (highlight) { highlight.remove(); highlight = null; } try { sketch.cancel(); } catch {} render(); }

  function makeTimeRange() {
    if (!timeOk) return n("div", "nitrate-muted", "No station date range is available for the current station dataset.");
    const wrap = n("div", "date-selectors");
    const years = [];
    for (let year = minYear; year <= maxYear; year += 1) years.push(year);
    const makeSelect = (labelText, value, onChange) => {
      const label = document.createElement("calcite-label");
      label.scale = "s";
      label.textContent = labelText;
      const select = document.createElement("calcite-select");
      select.scale = "s";
      select.label = labelText;
      for (const year of years) {
        const option = document.createElement("calcite-option");
        option.value = String(year);
        option.textContent = String(year);
        if (year === value) option.selected = true;
        select.append(option);
      }
      select.disabled = years.length <= 1;
      select.addEventListener("calciteSelectChange", event => {
        onChange(Number(event.target.value));
        render();
      });
      label.append(select);
      return label;
    };
    wrap.append(
      makeSelect("Start", startYear, year => { startYear = Math.min(Math.max(year, minYear), endYear); }),
      makeSelect("End", endYear, year => { endYear = Math.max(Math.min(year, maxYear), startYear); })
    );
    return wrap;
  }

  function toolbar() {
    const bar = n("div","nitrate-toolbar");
    const poly = document.createElement("calcite-button"); poly.scale = "s"; poly.textContent = "Polygon select"; poly.setAttribute("icon-start","polygon"); poly.disabled = busy; poly.addEventListener("click", () => startDraw("click"));
    const free = document.createElement("calcite-button"); free.scale = "s"; free.appearance = "outline"; free.textContent = "Freehand select"; free.setAttribute("icon-start","freehand"); free.disabled = busy; free.addEventListener("click", () => startDraw("freehand"));
    const clear = document.createElement("calcite-button"); clear.scale = "s"; clear.appearance = "outline"; clear.textContent = "Clear"; clear.disabled = busy && !selectedStations.length; clear.addEventListener("click", clearSelection);
    bar.append(poly, free, clear); return bar;
  }

  function controlsPanel() {
    const panel = n("div","nitrate-controls");
    panel.append(n("div","nitrate-title","Area select nitrate stations"), toolbar());
    panel.append(n("p","nitrate-muted", busy ? "Selecting stations…" : "Draw a polygon or freehand area on the map. Use the timeline to filter the chart."));
    const box = n("div","range-box"); box.append(n("div","nitrate-title","Chart date range"));
    if (timeOk) {
      const read = n("div","time-readout");
      read.append(n("span",null,`Start ${startYear}`), n("span",null,`End ${endYear}`));
      const helper = selectedStations.length ? `Range is based on selected station records (${minYear}–${maxYear}).` : "Range shows all station records until a selection is made.";
      const single = minYear === maxYear ? ` Only ${minYear} is available for this selection.` : " Choose start and end years to filter the chart.";
      box.append(read, makeTimeRange(), n("div","nitrate-muted", helper + single));
    }
    else { box.append(makeTimeRange(), n("div","nitrate-muted","The chart will show all available years when station records are selected.")); }
    panel.append(box);
    const visible = selectedStations.filter(st => filtered(st).length);
    const samples = visible.reduce((sum, st) => sum + filtered(st).reduce((a,d)=>a+(Number.isFinite(d.count)?d.count:0),0),0);
    const values = visible.flatMap(st => filtered(st).map(d=>d.mean)).filter(Number.isFinite);
    const avg = values.length ? values.reduce((a,b)=>a+b,0)/values.length : null;
    const cards = n("div","nitrate-cards"); [["Stations",selectedStations.length,""],["Visible",visible.length,""],["Samples",samples,""],["Avg NO3",avg," mg/l"]].forEach(([label,value,unit]) => { const c=n("div","nitrate-card"); c.append(n("div","nitrate-value", label==="Avg NO3" ? fmt(value,unit) : String(Math.round(Number(value)||0))), n("div","nitrate-label",label)); cards.append(c); });
    panel.append(cards, n("div","nitrate-title","Selected stations"));
    const list = n("div","station-list");
    if (!selectedStations.length) list.append(n("p","nitrate-muted","No stations selected."));
    selectedStations.slice(0,60).forEach((st,i) => { const inRange = filtered(st).length > 0; const row = n("div","station-row"); row.style.opacity = inRange ? "1" : "0.45"; const sw = n("span","station-swatch"); sw.style.background = colors[i%colors.length]; row.append(sw, n("span","station-name",`${st.name}${st.code ? ` (${st.code})` : ""}`), n("span","nitrate-muted", inRange ? `${filtered(st).length} yrs` : "out")); list.append(row); });
    if (selectedStations.length > 60) list.append(n("p","nitrate-muted",`Showing first 60 of ${selectedStations.length} stations.`));
    panel.append(list);
    return panel;
  }

  function drawChart(stations) {
    const wrap = n("div","chart-wrap");
    const plotted = stations.map(st => ({...st, series: filtered(st)})).filter(st => st.series.length);
    const all = plotted.flatMap(st => st.series.map(d => ({...d, station: st})));
    if (!all.length) { wrap.append(n("p","nitrate-muted", selectedStations.length ? "No selected station has values in the chosen date range. Adjust the timeline." : "Draw a polygon or freehand area to select stations. The line chart will appear here.")); return wrap; }
    const width=980, height=260, margin={left:48,right:18,top:18,bottom:38};
    const years=all.map(d=>d.year), vals=all.map(d=>d.mean); const xMin=Math.min(...years), xMax=Math.max(...years), vMin=Math.min(...vals), vMax=Math.max(...vals); const pad=Math.max(.05,(vMax-vMin)*.15); const yMin=Math.max(0,vMin-pad), yMax=vMax+pad;
    const plotW=width-margin.left-margin.right, plotH=height-margin.top-margin.bottom; const x=yr=>margin.left+((yr-xMin)/Math.max(1,xMax-xMin))*plotW; const y=v=>margin.top+(1-((v-yMin)/Math.max(.0001,yMax-yMin)))*plotH;
    const chart=s("svg"); chart.setAttribute("viewBox",`0 0 ${width} ${height}`); chart.classList.add("trend-chart"); chart.setAttribute("role","img"); chart.setAttribute("aria-label","Line chart comparing selected stations annual mean NO3-N over time"); const title=s("title"); title.textContent=`Annual mean NO3-N(mg/l), ${timeOk ? `${startYear} to ${endYear}` : "all years"}`; chart.append(title);
    for (const f of [0,.25,.5,.75,1]) { const val=yMin+(yMax-yMin)*f, yy=y(val); const grid=s("line"); grid.setAttribute("x1",margin.left); grid.setAttribute("x2",width-margin.right); grid.setAttribute("y1",yy); grid.setAttribute("y2",yy); grid.setAttribute("class","trend-gridline"); chart.append(grid); const lab=s("text"); lab.setAttribute("x",margin.left-7); lab.setAttribute("y",yy+3); lab.setAttribute("text-anchor","end"); lab.setAttribute("class","trend-tick"); lab.textContent=val.toFixed(1); chart.append(lab); }
    const yAxis=s("line"); yAxis.setAttribute("x1",margin.left); yAxis.setAttribute("x2",margin.left); yAxis.setAttribute("y1",margin.top); yAxis.setAttribute("y2",height-margin.bottom); yAxis.setAttribute("class","trend-axis"); chart.append(yAxis); const xAxis=s("line"); xAxis.setAttribute("x1",margin.left); xAxis.setAttribute("x2",width-margin.right); xAxis.setAttribute("y1",height-margin.bottom); xAxis.setAttribute("y2",height-margin.bottom); xAxis.setAttribute("class","trend-axis"); chart.append(xAxis);
    plotted.slice(0,40).forEach((st,i) => { const color=colors[i%colors.length]; const path=s("path"); path.setAttribute("d", st.series.map((d,j)=>`${j?"L":"M"}${x(d.year).toFixed(1)},${y(d.mean).toFixed(1)}`).join(" ")); path.setAttribute("class","trend-line"); path.setAttribute("stroke",color); path.setAttribute("opacity", plotted.length>12?".72":"1"); chart.append(path); if (plotted.length <= 12) for (const d of st.series) { const dot=s("circle"); dot.setAttribute("cx",x(d.year)); dot.setAttribute("cy",y(d.mean)); dot.setAttribute("r",2.5); dot.setAttribute("class","trend-point"); dot.setAttribute("fill",color); const tt=s("title"); tt.textContent=`${st.name} ${d.year}: ${d.mean.toFixed(2)} mg/l${d.count?` (${d.count} samples)`:""}`; dot.append(tt); chart.append(dot); } });
    const lx=s("text"); lx.setAttribute("x",margin.left); lx.setAttribute("y",height-12); lx.setAttribute("text-anchor","start"); lx.setAttribute("class","trend-tick"); lx.textContent=String(xMin); chart.append(lx); const rx=s("text"); rx.setAttribute("x",width-margin.right); rx.setAttribute("y",height-12); rx.setAttribute("text-anchor","end"); rx.setAttribute("class","trend-tick"); rx.textContent=String(xMax); chart.append(rx); const unit=s("text"); unit.setAttribute("x",margin.left); unit.setAttribute("y",11); unit.setAttribute("class","trend-unit"); unit.textContent="NO3-N mg/l"; chart.append(unit);
    wrap.append(chart); return wrap;
  }
  function setFooterVisible(visible) { const footer = document.getElementById("app-region-footer"); if (!footer) return; footer.classList.toggle("nitrate-footer-hidden", !visible); footer.hidden = !visible; }
  function render() { controlsMount.replaceChildren(style, controlsPanel()); const visible = selectedStations.filter(st=>filtered(st).length); if (!selectedStations.length) { chartMount.replaceChildren(); setFooterVisible(false); return; } setFooterVisible(true); const chartPanel = n("div","nitrate-chart"); chartPanel.append(drawChart(selectedStations)); if (visible.length > 40) chartPanel.append(n("p","nitrate-muted","Chart is capped at 40 lines for readability; all selected stations remain highlighted.")); chartMount.replaceChildren(chartPanel); }

  const createHandle = sketch.on("create", async event => { if (event.state === "complete" && event.graphic?.geometry) { drawLayer.removeAll(); drawLayer.add(event.graphic); await selectByGeometry(event.graphic.geometry); } });
  app.actions.register("test-select-stations-by-geometry", async ({ geometry }) => { if (!geometry) return; drawLayer.removeAll(); await selectByGeometry(geometry); });
  app.onCleanup(() => { createHandle.remove(); if (highlight) highlight.remove(); try { sketch.cancel(); sketch.destroy(); } catch {} app.map.remove(drawLayer); setFooterVisible(true); controlsMount.replaceChildren(); chartMount.replaceChildren(); });
  render();
}