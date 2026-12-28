/* ===== M6 · Sell in (SAP) + phân tích Chi phí / Sell in (thuần, không DOM) =====
 * Doanh số cơ sở để tính % chi phí khuyến mãi của ngân sách là Sell in (file SAP "Sales Order"), không phải doanh số thực đạt BC 2.2 (sell out).
 * Net Value của file = giá trị chưa VAT theo giá bán, đúng bảng báo cáo ngân sách đang dùng. */
(function (root) {
  "use strict";
  var N = function (s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toUpperCase().replace(/\s+/g, " ").trim(); };
  var r4 = function (x) { return Math.round(x * 1e4) / 1e4; }, r2 = function (x) { return Math.round(x * 100) / 100; };
  var num = function (x) { if (typeof x === "number") return x; var n = Number(String(x == null ? "" : x).replace(/,/g, "")); return isNaN(n) ? 0 : n; };
  var DEFAULT_CFG = { plan: 0, incFoc: 1, retSign: -1 };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function monthOf(v) {
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + "-" + pad(v.getMonth() + 1);
    if (typeof v === "number" && v > 30000 && v < 80000) { var d = new Date(Math.round((v - 25569) * 86400000)); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1); }
    var s = String(v == null ? "" : v).trim(), m;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + "-" + m[2];
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/))) return (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + pad(+m[2]);
    return "";
  }
  function typeOf(desc, code) {
    var d = N(desc);
    if (/FOC/.test(d)) return "FOC"; if (/RETURN|TRA HANG/.test(d)) return "RET"; if (/SALES|MTS|BAN HANG/.test(d)) return "MTS";
    return d || code ? "OTH" : "OTH";
  }
  /** aoa: mảng dòng của file Sell in. Trả {rows:[{typ,off,grp,kh,khTen,net,n}], month, warnings, errors, stats} */
  function parse(aoa) {
    var errors = [], warnings = [], hi = -1, i;
    for (i = 0; i < Math.min(aoa.length, 30); i++) { var h = (aoa[i] || []).map(N); if (h.indexOf("NET VALUE") >= 0 && (h.indexOf("ORDER TYPE DESCRIPTION") >= 0 || h.indexOf("ORDER TYPE") >= 0)) { hi = i; break; } }
    if (hi < 0) return { rows: [], month: "", warnings: [], errors: ["Không tìm thấy cột Order Type và Net Value. Hãy chọn đúng file Sell in (SAP Sales Order)."], stats: null };
    var H = aoa[hi].map(N), c = function (k) { return H.indexOf(k); };
    var ix = { ot: c("ORDER TYPE DESCRIPTION") >= 0 ? c("ORDER TYPE DESCRIPTION") : c("ORDER TYPE"), oc: c("ORDER TYPE"), net: c("NET VALUE"), off: c("SALES OFFICE DESCRIPTION"), grp: c("SALES GROUP DESCRIPTION"), kh: c("SOLD-TO PARTY"), khTen: c("SOLD-TO PARTY NAME"), dt: c("DOCUMENT DATE"), so: c("SALES ORDER") };
    if (ix.grp < 0 && ix.off < 0) warnings.push("File không có cột Sales Office / Sales Group: chỉ tính được tổng Sell in.");
    var A = {}, months = {}, oth = {}, nrow = 0, orders = {};
    aoa.slice(hi + 1).forEach(function (r) {
      if (!r || r[ix.net] === "" || r[ix.net] == null) return; if (ix.so >= 0 && !String(r[ix.so]).trim()) return;
      nrow++; var typ = typeOf(r[ix.ot], ix.oc >= 0 ? r[ix.oc] : ""), net = num(r[ix.net]);
      if (typ === "OTH") { oth[String(r[ix.ot])] = 1; return; }
      if (ix.dt >= 0) { var mo = monthOf(r[ix.dt]); if (mo) months[mo] = (months[mo] || 0) + 1; }
      if (ix.so >= 0) orders[typ + "|" + r[ix.so]] = 1;
      var o = ix.off >= 0 ? String(r[ix.off] || "").trim() : "", g = ix.grp >= 0 ? String(r[ix.grp] || "").trim() : "", k = ix.kh >= 0 ? String(r[ix.kh] || "").trim() : "", key = [typ, o, g, k].join("|");
      var x = A[key] || (A[key] = { typ: typ, off: o, grp: g, kh: k, khTen: ix.khTen >= 0 ? String(r[ix.khTen] || "").trim() : "", net: 0, n: 0 });
      x.net = r4(x.net + net); x.n++;
    });
    var ml = Object.keys(months).sort(function (a, b) { return months[b] - months[a]; });
    if (Object.keys(oth).length) warnings.push("Bỏ qua loại đơn không nhận diện được: " + Object.keys(oth).slice(0, 5).join(", ") + ".");
    if (ml.length > 1) warnings.push("File có nhiều tháng (" + ml.join(", ") + "); web lấy tháng nhiều dòng nhất: " + ml[0] + ".");
    var rows = Object.keys(A).map(function (k) { return A[k]; });
    if (!rows.length) errors.push("File không có dòng Sell in hợp lệ.");
    return { rows: rows, month: ml[0] || "", warnings: warnings, errors: errors, stats: { lines: nrow, orders: Object.keys(orders).length, kh: Object.keys(rows.reduce(function (o, x) { o[x.kh] = 1; return o; }, {})).length } };
  }
  /** Tổng Sell in = hàng bán (MTS) + hàng FOC (nếu tính) + trả hàng (trừ hoặc cộng theo cấu hình). Trả hàng lấy giá trị tuyệt đối vì file SAP ghi dương. */
  function calc(rows, cfg) {
    cfg = Object.assign({}, DEFAULT_CFG, cfg || {}); var t = { MTS: 0, FOC: 0, RET: 0 }, byOff = {}, byGrp = {}, any = false;
    (rows || []).forEach(function (x) { if (!(x.typ in t)) return; any = true; t[x.typ] = r4(t[x.typ] + num(x.net)); });
    var ret = Math.abs(t.RET), total = r2(t.MTS + (cfg.incFoc ? t.FOC : 0) + (cfg.retSign === 1 ? ret : -ret));
    (rows || []).forEach(function (x) { if (!(x.typ in t)) return; var v = x.typ === "MTS" ? num(x.net) : x.typ === "FOC" ? (cfg.incFoc ? num(x.net) : 0) : (cfg.retSign === 1 ? 1 : -1) * Math.abs(num(x.net));
      var o = x.off || "(không rõ)", g = (x.off ? x.off + " · " : "") + (x.grp || "(không rõ)"); byOff[o] = r4((byOff[o] || 0) + v); byGrp[g] = r4((byGrp[g] || 0) + v); });
    var list = function (m) { return Object.keys(m).map(function (k) { return { key: k, v: r2(m[k]) }; }).sort(function (a, b) { return b.v - a.v; }); };
    return { has: any, total: any ? total : null, mts: r2(t.MTS), foc: r2(t.FOC), ret: r2(ret), incFoc: cfg.incFoc, retSign: cfg.retSign, byOffice: list(byOff), byGroup: list(byGrp) };
  }
  /** Phân tích chi phí / sell in theo nhóm ngân sách. groups = kết quả withBudget; sell = Sell in thực tế; plan = Sell in kế hoạch.
   *  % CP kế hoạch = ngân sách duyệt ÷ Sell in kế hoạch; % CP thực tế = thực chi ÷ Sell in thực tế; +/- = chênh lệch điểm %; Vượt = thực chi lớn hơn ngân sách duyệt; "Tỷ lệ cao hơn KH" = thực chi chưa vượt ngân sách nhưng % CP thực tế cao hơn kế hoạch quá 0,1 điểm %. */
  function analysis(groups, sell, plan) {
    var rows = [], tb = null, ta = null, any = false;
    (groups || []).forEach(function (g) {
      if (g.state === "later") return;
      var b = g.budget === null || g.budget === undefined ? null : Number(g.budget), a = g.actual === null || g.actual === undefined || g.level === "missing" ? null : Number(g.actual);
      var pp = b !== null && plan > 0 ? b / plan : null, ap = a !== null && sell > 0 ? a / sell : null, d = pp !== null && ap !== null ? (ap - pp) * 100 : null;
      if (b !== null) tb = (tb || 0) + b; if (a !== null) { ta = (ta || 0) + a; any = true; }
      var hi = d !== null && Math.round(d * 10) / 10 > 0.1, ov = a === null || b === null ? null : a > b + 0.5, why = ""; if (ov || (ov === null && hi)) { var dv = (g.drivers || []).filter(function (x) { return x.rows && x.rows.length; })[0]; if (dv) why = "Chủ yếu do: " + dv.rows.slice().sort(function (x, y) { return y.cur - x.cur; }).slice(0, 2).map(function (x) { return x.key; }).join(", "); }
      rows.push({ k: g.k, n: g.n, budget: b, actual: a, planPct: pp, actPct: ap, delta: d, over: ov, rateHi: hi, why: why });
    });
    var tpp = tb !== null && plan > 0 ? tb / plan : null, tap = any && sell > 0 ? ta / sell : null, td = tpp !== null && tap !== null ? (tap - tpp) * 100 : null;
    return { rows: rows, total: { budget: tb, actual: any ? ta : null, planPct: tpp, actPct: tap, delta: td, over: !any || tb === null ? null : ta > tb + 0.5, rateHi: td === null ? false : Math.round(td * 10) / 10 > 0.1 }, sell: sell, plan: plan || 0 };
  }
  var API = { N: N, parse: parse, calc: calc, analysis: analysis, monthOf: monthOf, DEFAULT_CFG: DEFAULT_CFG };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.M6SI = API;
})(typeof window !== "undefined" ? window : this);
