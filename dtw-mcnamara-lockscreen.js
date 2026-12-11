// DTW McNamara Long Term — Lock Screen Widget
// Supports: accessoryCircular · accessoryRectangular · accessoryInline

const API_URL  = "https://pages.flyfruition.com/api/widgets/dtw/parking-lot-status/data";
const LOT_NAME = /mcnamara long term/i;
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1";

async function loadLongTermTotal() {
  let req = new Request(API_URL);
  req.headers = { "User-Agent": UA, "Accept": "application/json" };
  let data = await req.loadJSON();
  let lot = (data.parkingLots || []).find(l => LOT_NAME.test(l.title || l.name || ""));
  if (!lot || lot.available_spots == null) throw new Error("No data");
  return {
    status: lot.level_status || lot.status,
    available: lot.available_spots,
    levelpercentage: lot.occupancy_percentage ?? 0,
  };
}

function pickColor(status, available) {
  const s = (status || "").toLowerCase();
  if (s === "closed") return new Color("#636366");
  if (s === "full" || available === 0) return new Color("#ff453a"); // red
  if (available <= 50) return new Color("#ff9f0a");                 // orange
  return new Color("#30d158");                                       // green
}

// Circular gauge image — arc drawn with DrawContext
function makeGauge(pct, color) {
  const size = 100;
  let ctx = new DrawContext();
  ctx.size = new Size(size, size);
  ctx.opaque = false;
  ctx.respectScreenScale = true;

  const cx = size / 2, cy = size / 2, r = 38, lw = 8;
  const start = -(Math.PI / 2);                         // 12 o'clock
  const end   = start + (Math.min(pct, 100) / 100) * 2 * Math.PI;

  // Track ring
  let track = new Path();
  track.addArc(new Point(cx, cy), r, 0, 2 * Math.PI, true);
  ctx.addPath(track);
  ctx.setStrokeColor(new Color("#ffffff", 0.18));
  ctx.setLineWidth(lw);
  ctx.strokePath();

  // Colored fill arc
  if (pct > 0) {
    let fill = new Path();
    fill.addArc(new Point(cx, cy), r, start, end, false);
    ctx.addPath(fill);
    ctx.setStrokeColor(color);
    ctx.setLineWidth(lw);
    ctx.strokePath();
  }

  // Percentage label
  ctx.setFont(Font.boldSystemFont(22));
  ctx.setTextColor(Color.white());
  ctx.setTextAlignedCenter();
  ctx.drawTextInRect(`${pct}%`, new Rect(0, cy - 16, size, 30));

  // Sub-label
  ctx.setFont(Font.systemFont(9));
  ctx.setTextColor(new Color("#ffffff", 0.55));
  ctx.drawTextInRect("LT PARK", new Rect(0, cy + 16, size, 16));

  return ctx.getImage();
}

// ── Widget ─────────────────────────────────────────────────────────────────

let widget = new ListWidget();
widget.backgroundColor = Color.clear();

try {
  let total = await loadLongTermTotal();

  let color = pickColor(total.status, total.available);
  let pct   = total.levelpercentage || 0;
  let avail = total.available;

  const family = config.widgetFamily;

  // ── Circular ────────────────────────────────────────────────────────
  if (family === "accessoryCircular") {
    let img = widget.addImage(makeGauge(pct, color));
    img.imageSize = new Size(62, 62);
    img.centerAlignImage();

  // ── Rectangular ─────────────────────────────────────────────────────
  } else if (family === "accessoryRectangular") {
    let titleEl = widget.addText("McNamara Long Term");
    titleEl.font = Font.boldSystemFont(11);
    titleEl.textColor = Color.white();
    titleEl.minimumScaleFactor = 0.8;

    widget.addSpacer(3);

    let pctEl = widget.addText(`${pct}% full`);
    pctEl.font = Font.boldSystemFont(20);
    pctEl.textColor = color;
    pctEl.minimumScaleFactor = 0.8;

    widget.addSpacer(2);

    let availEl = widget.addText(`${avail.toLocaleString()} spaces open`);
    availEl.font = Font.systemFont(10);
    availEl.textColor = new Color("#ebebf5", 0.55);
    availEl.minimumScaleFactor = 0.8;

  // ── Inline (single line, top of lock screen) ─────────────────────────
  } else if (family === "accessoryInline") {
    let line = widget.addText(`McNamara LT · ${pct}% full`);
    line.font = Font.systemFont(12);
    line.textColor = color;
  }

} catch (err) {
  let errEl = widget.addText("DTW —");
  errEl.font = Font.boldSystemFont(10);
  errEl.textColor = Color.white();

  let errMsg = widget.addText("Unavailable");
  errMsg.font = Font.systemFont(10);
  errMsg.textColor = new Color("#ff453a");
}
// Ask iOS to refresh every 5 minutes (iOS treats this as a suggestion, not a guarantee)
widget.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  // Change to presentAccessoryCircular() or presentAccessoryInline() to preview others
  widget.presentAccessoryRectangular();
}
Script.complete();
