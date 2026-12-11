// DTW McNamara Long Term — Medium (rectangular) home screen widget
const API_URL  = "https://pages.flyfruition.com/api/widgets/dtw/parking-lot-status/data";
const LOT_NAME = /mcnamara long term/i;
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1";

const green  = new Color("#30d158");
const orange = new Color("#ff9f0a");
const red    = new Color("#ff453a");
const gray   = new Color("#636366");
const barBg  = new Color("#2c2c2e");

async function loadLongTerm() {
  let req = new Request(API_URL);
  req.headers = { "User-Agent": UA, "Accept": "application/json" };
  let data = await req.loadJSON();
  let lot = (data.parkingLots || []).find(l => LOT_NAME.test(l.title || l.name || ""));
  if (!lot) throw new Error("McNamara LT not found");
  let total = {
    status: lot.level_status || lot.status,
    available: lot.available_spots ?? 0,
    levelpercentage: lot.occupancy_percentage ?? 0,
  };
  let levels = (lot.levels || [])
    .filter(l => !l.stale)
    .map(l => ({
      displayname: l.display_name,
      status: l.level_status,
      available: l.available_spots ?? 0,
      levelpercentage: l.occupancy_percentage ?? 0,
      sort: l.sort_order ?? 0,
    }))
    .sort((a, b) => a.sort - b.sort);
  let updated = lot.level_updated_at ? new Date(lot.level_updated_at) : new Date();
  return { total, levels, updated };
}

function pickColor(status, available) {
  const s = (status || "").toLowerCase();
  if (s === "closed") return gray;
  if (s === "full" || available === 0) return red;
  if (available <= 50) return orange;
  return green;
}

function drawBar(pct, w, h, color) {
  let ctx = new DrawContext();
  ctx.size = new Size(w, h);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const r = h / 2;
  let bg = new Path();
  bg.addRoundedRect(new Rect(0, 0, w, h), r, r);
  ctx.addPath(bg);
  ctx.setFillColor(barBg);
  ctx.fillPath();
  const fw = Math.max(0, Math.min(w, Math.round((pct / 100) * w)));
  if (fw > 0) {
    let fg = new Path();
    fg.addRoundedRect(new Rect(0, 0, fw, h), r, r);
    ctx.addPath(fg);
    ctx.setFillColor(color);
    ctx.fillPath();
  }
  return ctx.getImage();
}

function drawDot(color, size) {
  let ctx = new DrawContext();
  ctx.size = new Size(size, size);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  ctx.setFillColor(color);
  ctx.fillEllipse(new Rect(0, 0, size, size));
  return ctx.getImage();
}

// ── Widget ─────────────────────────────────────────────────────────────────

let widget = new ListWidget();
let gradient = new LinearGradient();
gradient.colors    = [new Color("#0d0d14"), new Color("#161620")];
gradient.locations = [0.0, 1.0];
widget.backgroundGradient = gradient;
widget.setPadding(12, 14, 10, 14);

try {
  let { total, levels: ltLevels, updated } = await loadLongTerm();

  // ── Header ────────────────────────────────────────────────────────────
  let hRow = widget.addStack();
  hRow.layoutHorizontally();
  hRow.centerAlignContent();

  let airportEl = hRow.addText("DTW");
  airportEl.font = Font.boldSystemFont(10);
  airportEl.textColor = new Color("#0a84ff");

  hRow.addSpacer(4);

  let divEl = hRow.addText("·");
  divEl.font = Font.systemFont(10);
  divEl.textColor = new Color("#3a3a3c");

  hRow.addSpacer(4);

  let titleEl = hRow.addText("McNamara Long Term");
  titleEl.font = Font.boldSystemFont(11);
  titleEl.textColor = new Color("#ebebf5");
  titleEl.minimumScaleFactor = 0.8;

  hRow.addSpacer();

  let dotEl = hRow.addImage(drawDot(pickColor(total.status, total.available), 8));
  dotEl.imageSize = new Size(8, 8);

  widget.addSpacer(2);

  // Summary
  let summaryEl = widget.addText(
    `${total.available.toLocaleString()} open  ·  ${total.levelpercentage}% full`
  );
  summaryEl.font = Font.mediumSystemFont(9);
  summaryEl.textColor = pickColor(total.status, total.available);
  summaryEl.minimumScaleFactor = 0.8;

  widget.addSpacer(6);

  // ── Two-column level grid ─────────────────────────────────────────────
  let grid = widget.addStack();
  grid.layoutHorizontally();
  grid.spacing = 12;

  let colGroups = [ltLevels.slice(0, 5), ltLevels.slice(5)];

  for (let colLevels of colGroups) {
    let col = grid.addStack();
    col.layoutVertically();
    col.spacing = 4;

    for (let level of colLevels) {
      let color = pickColor(level.status, level.available);
      let pct   = level.levelpercentage || 0;

      // "Level 7" → "L7" to save space
      let shortName = level.displayname.replace("Level ", "L");
      let label     = level.available > 0 ? String(level.available) : "Full";

      let row = col.addStack();
      row.layoutHorizontally();
      row.centerAlignContent();
      row.spacing = 4;

      let nameEl = row.addText(shortName);
      nameEl.font = new Font("Menlo", 8);
      nameEl.textColor = new Color("#8e8e93");
      nameEl.minimumScaleFactor = 0.8;
      nameEl.lineLimit = 1;

      let barEl = row.addImage(drawBar(pct, 72, 4, color));
      barEl.imageSize = new Size(72, 4);

      let countEl = row.addText(label);
      countEl.font = Font.boldSystemFont(8);
      countEl.textColor = color;
      countEl.minimumScaleFactor = 0.8;
      countEl.lineLimit = 1;
    }
  }

  // ── Footer ────────────────────────────────────────────────────────────
  widget.addSpacer(4);

  let footRow = widget.addStack();
  footRow.layoutHorizontally();
  footRow.addSpacer();

  let df = new DateFormatter();
  df.useShortTimeStyle();
  let footEl = footRow.addText(`Updated ${df.string(updated)}`);
  footEl.font = Font.systemFont(8);
  footEl.textColor = new Color("#48484a");
  footEl.minimumScaleFactor = 0.8;

} catch (err) {
  let errTitle = widget.addText("DTW Parking");
  errTitle.font = Font.boldSystemFont(14);
  errTitle.textColor = new Color("#8e8e93");
  widget.addSpacer(8);
  let errMsg = widget.addText(err.message || "Unavailable");
  errMsg.font = Font.systemFont(13);
  errMsg.textColor = red;
}

widget.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  widget.presentMedium();
}
Script.complete();
