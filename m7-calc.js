/* ===== M7 · Hàng mẫu (CTKM) / Hàng mẫu Sampling / PG sampling / VPKM cho KH — phần TÍNH (thuần, kiểm thử bằng Node) =====
 * Quy tắc: tiền không cộng dồn số thực (mỗi dòng giữ 4 số lẻ, tổng 2 số lẻ); giá tra theo NPP + SKU + ngày hiệu lực (thiếu giá → cảnh báo, không lấy giá NPP khác);
 * không có bảng ánh xạ hay đơn giá cứng: mọi thứ lấy từ cấu hình/ file do người dùng nhập theo từng tháng. */
(function (root) {
  "use strict";
  function norm(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim(); }
  function str(v) { return String(v == null ? "" : v).trim(); }
  function r4(x) { return Math.round(x * 10000) / 10000; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function num(v) { if (typeof v === "number") return v; var s = str(v).replace(/\s/g, ""); if (!s) return NaN; if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); else s = s.replace(/,/g, ""); return Number(s); }
  function headerRow(aoa, test) { for (var i = 0; i < Math.min(aoa.length, 15); i++) { var h = (aoa[i] || []).map(norm); if (test(h)) return i; } return -1; }
  function col(h, names, exact) { for (var j = 0; j < h.length; j++) for (var k = 0; k < names.length; k++) { if (exact ? h[j] === names[k] : h[j].indexOf(names[k]) >= 0) return j; } return -1; }
  function monthOf(v) {
    if (v instanceof Date) return v.getFullYear() + "-" + ("0" + (v.getMonth() + 1)).slice(-2);
    if (typeof v === "number" && v > 30000 && v < 80000) { var d = new Date(Math.round((v - 25569) * 86400000)); return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2); }
    var s = str(v), m;
    if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))) return m[3] + "-" + ("0" + m[2]).slice(-2);
    if ((m = s.match(/^(\d{4})[\/\-.](\d{1,2})/))) return m[1] + "-" + ("0" + m[2]).slice(-2);
    return "";
  }

  /* ---------- Đọc file ---------- */
  /** Định biên nhân sự: Miền | Vùng | Mã NPP | Tên NPP | SM | PSS | ASM | RSM (mỗi dòng 1 NPP, hoặc 1 vùng/miền cho ASM, RSM). */
  function parseStaffAoa(aoa) {
    var hi = headerRow(aoa, function (h) { return ["SM", "PSS", "ASM", "RSM"].filter(function (r) { return h.indexOf(r) >= 0; }).length >= 1; });
    if (hi < 0) return { rows: [], errors: [{ line: 0, msg: "Không tìm thấy cột SM / PSS / ASM / RSM. Dùng file mẫu: Miền | Vùng | Mã NPP | Tên NPP | SM | PSS | ASM | RSM." }] };
    var h = aoa[hi].map(norm), c = { mien: col(h, ["MIEN"]), vung: col(h, ["VUNG"]), npp: col(h, ["MA NPP", "NPP"], false), nppTen: col(h, ["TEN NPP"]), sm: h.indexOf("SM") >= 0 ? h.indexOf("SM") : col(h, ["SALES MAN", "SALESMAN"]), pss: h.indexOf("PSS"), asm: h.indexOf("ASM"), rsm: h.indexOf("RSM") };
    var errors = [], rows = [];
    for (var i = hi + 1; i < aoa.length; i++) {
      var r = aoa[i] || [], o = { line: i + 1, mien: c.mien >= 0 ? str(r[c.mien]) : "", vung: c.vung >= 0 ? str(r[c.vung]) : "", npp: c.npp >= 0 ? str(r[c.npp]) : "", nppTen: c.nppTen >= 0 ? str(r[c.nppTen]) : "" };
      if (c.npp === c.nppTen) o.nppTen = "";
      var any = o.mien || o.vung || o.npp, bad = false;
      ["sm", "pss", "asm", "rsm"].forEach(function (k) { var v = c[k] >= 0 ? r[c[k]] : ""; if (str(v) === "") { o[k] = 0; return; } var n = num(v); if (isNaN(n) || n < 0) { errors.push({ line: i + 1, msg: k.toUpperCase() + " không hợp lệ (" + v + ")." }); bad = true; } else { o[k] = n; any = true; } });
      if (!any) continue;
      if (!o.mien && !o.vung && !o.npp) { errors.push({ line: i + 1, msg: "Dòng thiếu Miền / Vùng / NPP." }); continue; }
      if (!bad) rows.push(o);
    }
    if (!rows.length && !errors.length) errors.push({ line: 0, msg: "File không có dòng nhân sự." });
    return { rows: rows, errors: errors };
  }
  /** PG theo file mẫu: Tên PG | Miền | Vùng | Tỉnh | Mã NPP | Tên NPP | Mã điểm bán | Tên điểm bán | Ngày | Số buổi | HTS | STC cam | STC Berry | Opao | Yogurt | ADCA Yougurt | ADCA Dâu.
   *  1 dòng = 1 buổi (nếu có Số buổi > 1 thì sản lượng ghi là của MỖI buổi). Cột Mã PG, Tỉnh/Thành, Thùng bán/buổi, STC, ADCA là tùy chọn (file cũ). */
  function parsePgAoa(aoa) {
    var hi = headerRow(aoa, function (h) { return col(h, ["MA PG", "TEN PG", "HO TEN", "PG"], false) >= 0 && (col(h, ["SO BUOI", "NGAY"]) >= 0); });
    if (hi < 0) return { rows: [], errors: [{ line: 0, msg: "Không tìm thấy cột Tên PG và Số buổi/Ngày. Dùng file mẫu: Tên PG | Miền | Vùng | Tỉnh | Mã NPP | Tên NPP | Mã điểm bán | Tên điểm bán | Ngày | Số buổi | HTS | STC cam | STC Berry | Opao | Yogurt | ADCA Yougurt | ADCA Dâu." }] };
    var h = aoa[hi].map(norm), ex = function (n) { return col(h, n, true); };
    var c = { ma: ex(["MA PG"]), ten: col(h, ["TEN PG", "HO TEN"]) >= 0 ? col(h, ["TEN PG", "HO TEN"]) : ex(["PG"]), mien: col(h, ["MIEN"]), vung: col(h, ["VUNG"]), npp: ex(["MA NPP"]) >= 0 ? ex(["MA NPP"]) : col(h, ["MA NPP"]), nppTen: ex(["TEN NPP"]) >= 0 ? ex(["TEN NPP"]) : col(h, ["TEN NPP"]),
      diem: col(h, ["MA DIEM BAN", "MA KH", "MA CUA HANG"]), diemTen: col(h, ["TEN DIEM BAN", "TEN KH", "TEN CUA HANG"]), tinh: col(h, ["TINH", "THANH PHO"]), ngay: col(h, ["NGAY"]), buoi: col(h, ["SO BUOI"]), thung: col(h, ["TONG THUNG", "THUNG BAN"]),
      hts: ex(["HTS"]), stcCam: col(h, ["STC CAM"]), stcBerry: col(h, ["STC BERRY"]), opao: ex(["OPAO"]), yogurt: ex(["YOGURT", "YOGURT DRINK", "YOGHURT"]), adcaYo: col(h, ["ADCA YOUGURT", "ADCA YOGURT", "ADCA YOGHURT"]), adcaDau: col(h, ["ADCA DAU"]), stc: ex(["STC"]), adca: ex(["ADCA"]) };
    if (c.npp === c.nppTen) c.nppTen = -1;
    var errors = [], rows = [];
    for (var i = hi + 1; i < aoa.length; i++) {
      var r = aoa[i] || [], g = function (k) { return c[k] >= 0 ? str(r[c[k]]) : ""; }, o = { line: i + 1, ma: g("ma"), ten: g("ten"), mien: g("mien"), vung: g("vung"), npp: g("npp"), nppTen: g("nppTen"), diem: g("diem"), diemTen: g("diemTen"), tinh: g("tinh"), ngay: c.ngay >= 0 ? dateIso(r[c.ngay]) : "" };
      if (!o.ma && !o.ten) continue;
      var b = g("buoi") === "" ? (o.ngay ? 1 : NaN) : num(g("buoi")), t = g("thung") === "" ? 0 : num(g("thung"));
      if (isNaN(b) || b < 0) { errors.push({ line: i + 1, msg: "Số buổi không hợp lệ (" + g("buoi") + ")." }); continue; }
      if (isNaN(t) || t < 0) { errors.push({ line: i + 1, msg: "Thùng bán/buổi không hợp lệ (" + g("thung") + ")." }); continue; }
      var bad = false; ALLM.forEach(function (m) { var v = g(m[0]); if (v === "") { o[m[0]] = 0; return; } var n = num(v); if (isNaN(n) || n < 0) { errors.push({ line: i + 1, msg: m[1] + " không hợp lệ (" + v + ")." }); bad = true; } else o[m[0]] = n; });
      if (bad) continue; o.buoi = b; o.thung = t; if (ALLM.some(function (m) { return o[m[0]] > 0; })) o.thung = pgThung(o); rows.push(o);
    }
    if (!rows.length && !errors.length) errors.push({ line: 0, msg: "File không có dòng PG." });
    return { rows: rows, errors: errors };
  }
  /** BC 2.2 Sell-Out: lấy các dòng thuộc ngành hàng vật phẩm khuyến mãi (cfg.nganh), cộng theo tháng đặt hàng + miền + vùng + NPP + SKU.
   *  Loại hàng "Hàng KM" cộng, "KH Trả Hàng KM" trừ; các loại khác bỏ qua. */
  function parseSellOutAoa(aoa, cfg) {
    var hi = headerRow(aoa, function (h) { return col(h, ["MA SAN PHAM"], true) >= 0 && col(h, ["NGANH HANG"], true) >= 0 && col(h, ["LOAI HANG"], true) >= 0; });
    if (hi < 0) return { rows: [], errors: [{ line: 0, msg: "Không tìm thấy cột Mã Sản Phẩm / Ngành Hàng / Loại Hàng (BC 2.2 Sell-Out)." }], ignored: 0 };
    var h = aoa[hi].map(norm), c = { ngay: col(h, ["NGAY DAT HANG"], true), mien: col(h, ["TEN MIEN"], true), vung: col(h, ["TEN VUNG"], true), npp: col(h, ["MA NPP"], true), sku: col(h, ["MA SAN PHAM"], true), ten: col(h, ["TEN SAN PHAM"], true), nganh: col(h, ["NGANH HANG"], true), loai: col(h, ["LOAI HANG"], true), le: col(h, ["SO LUONG LE"], true), thung: col(h, ["SO LUONG THUNG"], true), qc: col(h, ["QUY CACH"], true) };
    var errors = [];
    if (c.ngay < 0) errors.push({ line: 0, msg: "Thiếu cột Ngày Đặt Hàng." });
    if (c.le < 0 && c.thung < 0) errors.push({ line: 0, msg: "Thiếu cột Số lượng Lẻ / Số Lượng Thùng." });
    if (errors.length) return { rows: [], errors: errors, ignored: 0 };
    var want = norm(cfg && cfg.nganh || ""), agg = {}, order = [], ignored = 0, seen = 0;
    for (var i = hi + 1; i < aoa.length; i++) {
      var r = aoa[i] || []; if (norm(r[c.nganh]) !== want) continue; seen++;
      var loai = norm(r[c.loai]), sign = loai === "HANG KM" ? 1 : (loai.indexOf("TRA HANG") >= 0 && loai.indexOf("KM") >= 0 ? -1 : 0);
      if (!sign) { ignored++; continue; }
      var mo = monthOf(r[c.ngay]); if (!mo) { errors.push({ line: i + 1, msg: "Ngày đặt hàng không hợp lệ (" + r[c.ngay] + ")." }); continue; }
      var q = c.le >= 0 && str(r[c.le]) !== "" ? num(r[c.le]) : num(r[c.thung]) * (c.qc >= 0 && str(r[c.qc]) !== "" ? num(r[c.qc]) : 1);
      if (isNaN(q)) { errors.push({ line: i + 1, msg: "Số lượng không hợp lệ." }); continue; }
      var o = { month: mo, mien: c.mien >= 0 ? str(r[c.mien]) : "", vung: c.vung >= 0 ? str(r[c.vung]) : "", npp: c.npp >= 0 ? str(r[c.npp]) : "", sku: str(r[c.sku]), ten: c.ten >= 0 ? str(r[c.ten]) : "" }, k = [o.month, o.mien, o.vung, o.npp, o.sku].join("|");
      if (!agg[k]) { agg[k] = o; o.sl = 0; order.push(k); } agg[k].sl += sign * q;
    }
    if (!seen && !errors.length) errors.push({ line: 0, msg: "Không có dòng nào thuộc ngành hàng “" + (cfg && cfg.nganh || "") + "”. Kiểm tra lại tên ngành hàng vật phẩm ở phần cấu hình." });
    return { rows: order.map(function (k) { return agg[k]; }), errors: errors, ignored: ignored };
  }

  /* ---------- Tính ---------- */
  function skuInfo(prices, sku) { for (var i = 0; i < prices.length; i++) if (prices[i].sku === sku && prices[i].name) return prices[i].name; return ""; }
  function unitPrice(opts, npp, sku, unit, month) {
    var f = opts.priceAt(opts.prices || [], npp || "", sku, month + "-01");
    if (!f) return { err: "Chưa có giá " + (npp ? "NPP " + npp + " " : "") + "cho SKU " + sku + " (tháng " + month + ")" };
    var p = unit === "le" ? Number(f.price.priceUnit) : Number(f.price.priceCase);
    if (!(p > 0)) return { err: "SKU " + sku + (npp ? " NPP " + npp : "") + ": bảng giá thiếu giá " + (unit === "le" ? "lẻ" : "thùng") };
    return { p: p, conflict: f.conflict };
  }
  var ROLES = ["sm", "pss", "asm", "rsm"];
  /** Sữa bán trong buổi sampling (thùng) theo file mẫu PG: HTS, STC cam, STC Berry, Opao, Yogurt, ADCA Yougurt, ADCA Dâu. Tổng thùng = cộng các loại.
   *  Cột cũ "STC", "ADCA" (file/ dữ liệu đã lưu trước đây) vẫn được cộng. Không có số từng loại thì dùng cột Thùng bán/buổi. */
  var MILK = [["hts", "HTS"], ["stcCam", "STC cam"], ["stcBerry", "STC Berry"], ["opao", "Opao"], ["yogurt", "Yogurt"], ["adcaYo", "ADCA Yougurt"], ["adcaDau", "ADCA Dâu"]];
  var LEGACY = [["stc", "STC"], ["adca", "ADCA"]], ALLM = MILK.concat(LEGACY);
  function pgThung(r) { var any = ALLM.some(function (m) { return Number(r[m[0]]) > 0; }); return any ? Math.round(ALLM.reduce(function (s, m) { return s + (Number(r[m[0]]) || 0); }, 0)) : Math.round(Number(r.thung) || 0); }
  /** Ngày về dạng yyyy-mm-dd: nhận Date, số serial Excel (46331), dd/mm/yyyy, yyyy-mm-dd; không nhận ra thì giữ nguyên. */
  function dateIso(v) {
    if (v instanceof Date) return v.getFullYear() + "-" + ("0" + (v.getMonth() + 1)).slice(-2) + "-" + ("0" + v.getDate()).slice(-2);
    var s = str(v), m;
    if (/^\d+(\.\d+)?$/.test(s) && +s > 30000 && +s < 80000) { var d = new Date(Math.round((+s - 25569) * 86400000)); return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + d.getUTCDate()).slice(-2); }
    if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
    if ((m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/))) return m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2);
    return s;
  }
  function dateVn(v) { var s = dateIso(v), m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + "/" + m[2] + "/" + m[1] : s; }
  /** Hàng mẫu CTKM = Σ (số nhân sự mỗi cấp × SL phân bổ mỗi cấp) theo từng sản phẩm × giá NPP. opts: {month, prices, priceAt} */
  function calcHm(cfg, staff, opts) {
    var warnings = [], lines = (cfg && cfg.lines || []).filter(function (l) { return l.sku; }), miss = {}, agg = { total: 0, heads: { sm: 0, pss: 0, asm: 0, rsm: 0 }, lines: lines.map(function (l) { return { sku: l.sku, unit: l.unit, name: skuInfo(opts.prices || [], l.sku), qty: 0, value: 0 }; }) }, rows = [];
    if (!lines.length) warnings.push({ level: "warn", msg: "Chưa chọn sản phẩm/số lượng hàng mẫu cho tháng " + opts.month + "." });
    if (!(staff && staff.length)) warnings.push({ level: "warn", msg: "Chưa có file định biên nhân sự của tháng " + opts.month + "." });
    (staff || []).forEach(function (s) {
      var row = { mien: s.mien, vung: s.vung, npp: s.npp, nppTen: s.nppTen, heads: { sm: s.sm, pss: s.pss, asm: s.asm, rsm: s.rsm }, qty: 0, value: 0, lines: {}, missing: false };
      ROLES.forEach(function (k) { agg.heads[k] += Number(s[k]) || 0; });
      lines.forEach(function (l, i) {
        var q = 0; ROLES.forEach(function (k) { q += (Number(s[k]) || 0) * (Number(l.q && l.q[k]) || 0); });
        if (!q) return; var pr = unitPrice(opts, s.npp, l.sku, l.unit, opts.month), v = 0;
        if (pr.err) { row.missing = true; var key = (s.npp || "(không NPP)") + "|" + l.sku; if (!miss[key]) { miss[key] = 1; warnings.push({ level: "warn", msg: pr.err + (s.npp ? "" : " — dòng nhân sự không có Mã NPP nên chỉ dùng giá áp dụng chung") + "; giá trị dòng này tính 0." }); } }
        else { v = r4(q * pr.p); if (pr.conflict) warnings.push({ level: "warn", msg: "SKU " + l.sku + ": có nhiều giá cùng hiệu lực, lấy giá mới nhất." }); }
        row.lines[l.sku] = { qty: q, value: v }; row.value = r4(row.value + v); agg.lines[i].qty += q; agg.lines[i].value = r4(agg.lines[i].value + v);
      });
      agg.total = r4(agg.total + row.value); rows.push(row);
    });
    agg.lines.forEach(function (l) { l.value = r2(l.value); }); agg.total = r2(agg.total);
    return { rows: rows, lines: agg.lines, heads: agg.heads, total: agg.total, warnings: warnings };
  }
  /** Gộp kết quả hàng mẫu theo mức: mien | vung | npp */
  function groupHm(res, level) {
    var m = {}, order = [];
    res.rows.forEach(function (r) {
      var k = level === "mien" ? r.mien : level === "vung" ? r.mien + "|" + r.vung : r.mien + "|" + r.vung + "|" + (r.npp || r.nppTen);
      if (!m[k]) { m[k] = { mien: r.mien, vung: level === "mien" ? "" : r.vung, npp: level === "npp" ? (r.npp || r.nppTen) : "", heads: { sm: 0, pss: 0, asm: 0, rsm: 0 }, value: 0, missing: false }; order.push(k); }
      var g = m[k]; ROLES.forEach(function (x) { g.heads[x] += Number(r.heads[x]) || 0; }); g.value = r4(g.value + r.value); if (r.missing) g.missing = true;
    });
    return order.map(function (k) { m[k].value = r2(m[k].value); return m[k]; });
  }
  /** Hàng mẫu Sampling = Σ SL × giá NPP (giá áp dụng chung — không tách NPP). */
  function calcSp(cfg, opts) {
    var warnings = [], out = [], total = 0;
    var lines = (cfg && cfg.lines || []).filter(function (l) { return l.sku; });
    if (!lines.length) warnings.push({ level: "warn", msg: "Chưa chọn sản phẩm/số lượng hàng mẫu Sampling cho tháng " + opts.month + "." });
    lines.forEach(function (l) {
      var pr = unitPrice(opts, "", l.sku, l.unit, opts.month), v = 0;
      if (pr.err) warnings.push({ level: "warn", msg: pr.err + " (giá áp dụng chung); giá trị dòng này tính 0." }); else v = r4((Number(l.sl) || 0) * pr.p);
      total = r4(total + v); out.push({ sku: l.sku, name: skuInfo(opts.prices || [], l.sku), unit: l.unit, qty: Number(l.sl) || 0, price: pr.p || 0, value: r2(v), note: l.note || "", missing: !!pr.err });
    });
    return { lines: out, total: r2(total), warnings: warnings };
  }
  function areaHit(text, areas) { var t = " " + norm(text) + " "; return (areas || []).some(function (a) { var n = norm(a); return n && t.indexOf(" " + n + " ") >= 0; }); }
  /** Lương PG = chi phí vật dụng (vatDung × số điểm bán khác nhau PG làm trong tháng) + lương buổi (số buổi × base | high ở khu vực mức cao)
   *  + thưởng KPI (tổng thùng các loại sữa được LÀM TRÒN số nguyên trước khi so ngưỡng và nhân): mỗi buổi đạt từ kpiMin thùng/buổi thì thưởng kpiRate × TOÀN BỘ số thùng của buổi đó (dưới ngưỡng thì không thưởng). */
  function calcPg(cfg, rows) {
    cfg = cfg || {}; var warnings = [], by = {}, order = [], noArea = 0, noDiem = 0, vd = Number(cfg.vatDung) || 0, kmin = Number(cfg.kpiMin) || 0, krate = Number(cfg.kpiRate) || 0;
    (rows || []).forEach(function (r) {
      var k = (r.ma || r.ten) + "|" + (r.npp || ""), g = by[k];
      if (!g) { g = by[k] = { ma: r.ma, ten: r.ten, mien: r.mien, vung: r.vung, npp: r.npp, nppTen: r.nppTen, tinh: r.tinh, buoi: 0, thung: 0, buoiDat: 0, thungDat: 0, soDiem: 0, base: 0, vatDung: 0, kpi: 0, total: 0, high: false, ss: [] }; g._d = {}; order.push(k); }
      var hi = areaHit(r.vung || r.tinh || r.nppTen, cfg.areas); /* mức cao xét theo VÙNG (Hà Nội 1, Hà Nội 2, TP Hồ Chí Minh 1, 2), không xét Tỉnh; chỉ khi dòng không có Vùng mới dùng Tỉnh/Tên NPP */ if (!r.vung) noArea++; if (hi) g.high = true;
      var th = pgThung(r), b = Number(r.buoi) || 0, rate = hi ? cfg.high : cfg.base, dat = b > 0 && th >= kmin - 1e-9 && th > 0, kp = dat ? r4(b * th * krate) : 0, dk = r.diem || r.diemTen;
      g.buoi += b; g.thung = r4(g.thung + b * th); g.base = r4(g.base + b * rate); g.kpi = r4(g.kpi + kp); if (dat) { g.buoiDat += b; g.thungDat = r4(g.thungDat + b * th); }
      if (dk) g._d[norm(dk)] = 1; else if (b > 0) noDiem++;
      g.ss.push({ ngay: r.ngay, diem: r.diem, diemTen: r.diemTen, buoi: b, thung: th, dat: dat, kpi: kp, rate: rate });
    });
    if (noArea) warnings.push({ level: "warn", msg: noArea + " dòng không có Vùng nên khu vực mức cao (Hà Nội, TP HCM) tạm xác định theo Tỉnh/Tên NPP; nên điền Vùng để chính xác." });
    if (noDiem && vd > 0) warnings.push({ level: "warn", msg: noDiem + " dòng không có Mã/Tên điểm bán nên chưa tính chi phí vật dụng cho điểm bán đó." });
    if (!(cfg.base > 0)) warnings.push({ level: "error", msg: "Chưa cấu hình lương/buổi." });
    var out = order.map(function (k) { var g = by[k]; g.soDiem = Object.keys(g._d).length; delete g._d; g.vatDung = r4(g.soDiem * vd); g.base = r2(g.base); g.vatDung = r2(g.vatDung); g.kpi = r2(g.kpi); g.total = r2(g.base + g.vatDung + g.kpi); return g; });
    var tot = { pg: out.length, buoi: 0, soDiem: 0, thung: 0, buoiDat: 0, thungDat: 0, base: 0, vatDung: 0, kpi: 0, total: 0 };
    out.forEach(function (g) { tot.buoi += g.buoi; tot.soDiem += g.soDiem; tot.thung = r2(tot.thung + g.thung); tot.buoiDat += g.buoiDat; tot.thungDat = r2(tot.thungDat + g.thungDat); ["base", "vatDung", "kpi", "total"].forEach(function (f) { tot[f] = r2(tot[f] + g[f]); }); });
    return { rows: out, total: tot, warnings: warnings };
  }
  function groupBy(rows, key, fields) {
    var m = {}, order = [];
    rows.forEach(function (r) { var k = r[key] || "(chưa có)"; if (!m[k]) { m[k] = { key: k }; fields.forEach(function (f) { m[k][f] = 0; }); order.push(k); } fields.forEach(function (f) { m[k][f] = r4(m[k][f] + (Number(r[f]) || 0)); }); });
    return order.map(function (k) { fields.forEach(function (f) { m[k][f] = r2(m[k][f]); }); return m[k]; });
  }
  /** VPKM cho KH: SL (BC 2.2) × đơn giá vật phẩm; nhóm vật phẩm xác định bằng từ khóa trong tên sản phẩm (phân tách bằng ; hoặc ,). */
  function calcVp(cfg, rows) {
    var groups = (cfg && cfg.groups || []).map(function (g) { return { ten: g.ten, gia: Number(g.gia) || 0, kw: String(g.tuKhoa || "").split(/[;,]/).map(norm).filter(Boolean) }; }), warnings = [], unk = {}, out = {}, order = [];
    if (!groups.length) warnings.push({ level: "warn", msg: "Chưa cấu hình nhóm vật phẩm và đơn giá." });
    (rows || []).forEach(function (r) {
      var n = " " + norm(r.ten) + " ", g = null; for (var i = 0; i < groups.length && !g; i++) if (groups[i].kw.some(function (w) { return n.indexOf(" " + w + " ") >= 0; })) g = groups[i];
      if (!g) { unk[r.sku + " " + r.ten] = (unk[r.sku + " " + r.ten] || 0) + r.sl; return; }
      var k = [r.mien, r.vung, r.npp].join("|"), o = out[k]; if (!o) { o = out[k] = { mien: r.mien, vung: r.vung, npp: r.npp, qty: {}, value: 0, total: 0 }; order.push(k); }
      o.qty[g.ten] = (o.qty[g.ten] || 0) + r.sl; var v = r4(r.sl * g.gia); o.value = r4(o.value + v); o.total += r.sl;
    });
    Object.keys(unk).forEach(function (k) { warnings.push({ level: "warn", msg: "Vật phẩm chưa thuộc nhóm nào (không tính): " + k + " — SL " + unk[k] + ". Thêm từ khóa vào nhóm tương ứng." }); });
    var list = order.map(function (k) { out[k].value = r2(out[k].value); return out[k]; }), sum = { qty: {}, total: 0, value: 0 };
    groups.forEach(function (g) { sum.qty[g.ten] = 0; }); list.forEach(function (o) { Object.keys(o.qty).forEach(function (t) { sum.qty[t] = (sum.qty[t] || 0) + o.qty[t]; }); sum.total += o.total; sum.value = r2(sum.value + o.value); });
    return { rows: list, groups: groups.map(function (g) { return { ten: g.ten, gia: g.gia }; }), total: sum, warnings: warnings };
  }
  var DEFAULT_PG = { base: 120000, high: 140000, areas: ["Hà Nội", "TP HCM", "Hồ Chí Minh", "TPHCM"], vatDung: 40000, kpiMin: 3, kpiRate: 5000 };
  var DEFAULT_VP = { nganh: "VẬT PHẨM KHUYẾN MÃI", groups: [{ ten: "Áo thun", tuKhoa: "ÁO THUN; ÁO", gia: 27000 }, { ten: "Balo", tuKhoa: "BALO; BA LÔ", gia: 56000 }, { ten: "Khay đá", tuKhoa: "KHAY", gia: 19600 }, { ten: "Túi Tote", tuKhoa: "TOTE", gia: 23700 }] };
  /* ---------- Chương trình Sampling (điểm bán / tập trung) ----------
   * Buổi lấy từ file Check-in (điểm bán + ngày + giờ chụp đầu/cuối); hàng bán và doanh số lấy từ BC 2.2 đúng KH + ngày.
   * Buổi đạt = có check-in, đủ giờ tối thiểu và có doanh số. Ngân sách = giá trị hàng mẫu (cấu hình theo loại hình) của các buổi đạt. */
  var DEFAULT_SB = { gioMin: 2, dsMin: 0, groups: [{ ten: "HTS", tuKhoa: "HTS" }, { ten: "Opao", tuKhoa: "OPAO" }, { ten: "Yogurt", tuKhoa: "YOGURT" }, { ten: "STC", tuKhoa: "STC; SUA TRAI CAY" }, { ten: "ADCA", tuKhoa: "ADCA" }, { ten: "Kem", tuKhoa: "KEM; FROZEN" }], dd: [], tt: [] };
  function ckDate(v, month) {
    if (v instanceof Date || (typeof v === "number" && v > 30000 && v < 80000)) return dateIso(v);
    var s = str(v), m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2})(?!\d)/);
    if (!m) return dateIso(v);
    var a = +m[1], b = +m[2], y = m[3].length === 2 ? "20" + m[3] : m[3], d, mo;
    if (a > 12) { d = a; mo = b; } else if (b > 12) { mo = a; d = b; }
    else if (month && y + "-" + ("0" + a).slice(-2) === month && y + "-" + ("0" + b).slice(-2) !== month) { mo = a; d = b; }
    else if (month && y + "-" + ("0" + b).slice(-2) === month) { d = a; mo = b; }
    else { mo = a; d = b; }
    return y + "-" + ("0" + mo).slice(-2) + "-" + ("0" + d).slice(-2);
  }
  function ckTime(v) {
    if (typeof v === "number") { var f = v % 1; return f > 0 || v === 0 ? Math.round(f * 86400) : NaN; }
    if (v instanceof Date) return v.getHours() * 3600 + v.getMinutes() * 60 + v.getSeconds();
    var m = str(v).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?/i); if (!m) return NaN;
    var h = +m[1]; if (m[4]) { var pm = /p/i.test(m[4]); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
    return h * 3600 + +m[2] * 60 + (+m[3] || 0);
  }
  function hhmm(sec) { var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return ("0" + h).slice(-2) + ":" + ("0" + m).slice(-2); }
  function isKhCode(s) { return !!s && !/\s/.test(s) && /\d{3,}/.test(s); }
  /** File Check-in (form Google): mỗi dòng 1 ảnh; gộp theo (điểm bán, ngày chụp): giờ vào = ảnh sớm nhất, giờ ra = ảnh muộn nhất. */
  function wsp(x) { return norm(x).replace(/\s+/g, " ").trim(); }
  function durHours(v) {
    if (typeof v === "number") return v > 0 && v < 1 ? v * 24 : v;
    var s = str(v).toLowerCase(), m = s.match(/(\d+)\s*(?:giờ|gio|h|:)\s*(\d+)?/);
    return m ? (+m[1]) + (+m[2] || 0) / 60 : NaN;
  }
  /** Bảng tổng hợp buổi Sampling (sheet "Thực hiện"/"Check-in" của file quyết toán): mỗi dòng 1 buổi, có sẵn Check in / Check out / Giờ. */
  function parseCheckinSummary(aoa, month) {
    var hi = headerRow(aoa, function (h) { h = h.map(function (x) { return x.replace(/\s+/g, " ").trim(); }); return (col(h, ["NGAY CHUP"]) >= 0 || col(h, ["NGAY THUC HIEN"]) >= 0) && (col(h, ["CHECK IN", "GIO CHECK IN"], true) >= 0) && col(h, ["MA DIEM BAN"]) >= 0; });
    if (hi < 0) return null;
    var h = aoa[hi].map(wsp), c = { ngay: col(h, ["NGAY CHUP"]) >= 0 ? col(h, ["NGAY CHUP"]) : col(h, ["NGAY THUC HIEN"]), dk: col(h, ["NGAY DANG KY"]), vao: col(h, ["CHECK IN", "GIO CHECK IN"], true), ra: col(h, ["CHECK OUT", "GIO CHECK OUT"], true), gio: -1, diem: col(h, ["MA DIEM BAN"]), ten: col(h, ["TEN DIEM BAN"]), ct: col(h, ["CHUONG TRINH SAMPLING"]), mien: col(h, ["MIEN"], true), vung: col(h, ["VUNG"], true), npp: col(h, ["MA NPP"]), nppTen: col(h, ["TEN NPP"]), pss: col(h, ["TEN PSS", "PSS QUAN LY"]) };
    for (var j = 0; j < h.length; j++) if (h[j] === "GIO CHUP" || h[j] === "THOI GIAN (GIO)" || h[j] === "THOI GIAN") { c.gio = j; break; }
    var errors = [], agg = {}, order = [], ignored = 0;
    for (var i = hi + 1; i < aoa.length; i++) {
      var r = aoa[i] || [], diem = str(r[c.diem]), ten = c.ten >= 0 ? str(r[c.ten]) : "";
      if ((!diem && !ten) || /^x$/i.test(diem)) continue;
      var rawD = str(r[c.ngay]) ? r[c.ngay] : (c.dk >= 0 ? r[c.dk] : ""), ng = ckDate(rawD, month);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ng)) { if (/tổng|total/i.test(diem + ten)) continue; errors.push({ line: i + 1, msg: "Ngày không hợp lệ (" + str(rawD) + ")." }); continue; }
      if (month && ng.slice(0, 7) !== month) { ignored++; continue; }
      var a = c.vao >= 0 ? ckTime(r[c.vao]) : NaN, b = c.ra >= 0 ? ckTime(r[c.ra]) : NaN, ci = !isNaN(a) && !isNaN(b) ? 1 : 0, g = c.gio >= 0 ? durHours(r[c.gio]) : NaN;
      if (isNaN(g)) g = ci ? Math.max(0, (b - a) / 3600) : 0; if (!ci) g = 0;
      var prog = c.ct >= 0 ? norm(r[c.ct]) : "", k = ng + "|" + norm(diem || ten);
      var o = agg[k]; if (o && o.ci >= ci && o.gio >= g) continue;
      if (!o) order.push(k);
      agg[k] = { ngay: ng, loai: prog ? (prog.indexOf("TAP TRUNG") >= 0 ? "tt" : "dd") : (isKhCode(diem) ? "dd" : "tt"), diem: diem, diemTen: ten, mien: c.mien >= 0 ? str(r[c.mien]) : "", vung: c.vung >= 0 ? str(r[c.vung]) : "", npp: c.npp >= 0 ? str(r[c.npp]) : "", nppTen: c.nppTen >= 0 ? str(r[c.nppTen]) : "", pss: c.pss >= 0 ? str(r[c.pss]) : "", vao: ci ? hhmm(a) : "", ra: ci ? hhmm(b) : "", gio: r2(g), ci: ci, k22: 0, ds: 0, g: {} };
    }
    var rows = order.map(function (k) { return agg[k]; });
    if (!rows.length && !errors.length) errors.push({ line: 0, msg: "Không có buổi nào thuộc tháng " + month + "." });
    return { rows: rows, errors: errors, ignored: ignored };
  }
  function parseCheckinAoa(aoa, month) {
    var sm = parseCheckinSummary(aoa, month); if (sm) return sm;
    var hi = headerRow(aoa, function (h) { return col(h, ["NGAY CHUP"]) >= 0 && col(h, ["GIO CHUP"]) >= 0; });
    if (hi < 0) return { rows: [], errors: [{ line: 0, msg: "Không tìm thấy cột Ngày chụp / Giờ chụp (file Check-in)." }], ignored: 0 };
    var raw = aoa[hi], h = raw.map(norm);
    var c = { ngay: col(h, ["NGAY CHUP"]), gio: col(h, ["GIO CHUP"]), diem: col(h, ["MA SO DIEM BAN", "MA DIEM BAN"]), ten: col(h, ["TEN DIEM BAN"]), mien: col(h, ["CHON MIEN"]), pss: col(h, ["HO TEN PSS", "PSS QUAN LY"]) };
    var nppCols = []; h.forEach(function (x, j) { if (x.indexOf("CHON NPP") >= 0 || (x.indexOf("NPP") >= 0 && x.indexOf("KHU VUC") >= 0)) nppCols.push(j); });
    if (c.diem < 0 && c.ten < 0) return { rows: [], errors: [{ line: 0, msg: "Thiếu cột Mã số điểm bán / Tên điểm bán." }], ignored: 0 };
    var errors = [], agg = {}, order = [], ignored = 0;
    for (var i = hi + 1; i < aoa.length; i++) {
      var r = aoa[i] || [], diem = c.diem >= 0 ? str(r[c.diem]) : "", ten = c.ten >= 0 ? str(r[c.ten]) : "";
      if (!diem && !ten) continue;
      if (!str(r[c.ngay]) && !str(r[c.gio])) continue;
      var ng = ckDate(r[c.ngay], month); if (!/^\d{4}-\d{2}-\d{2}$/.test(ng)) { errors.push({ line: i + 1, msg: "Ngày chụp không hợp lệ (" + str(r[c.ngay]) + ")." }); continue; }
      if (month && ng.slice(0, 7) !== month) { ignored++; continue; }
      var t = ckTime(r[c.gio]); if (isNaN(t)) { errors.push({ line: i + 1, msg: "Giờ chụp không hợp lệ (" + str(r[c.gio]) + ")." }); continue; }
      var k = ng + "|" + norm(diem || ten), o = agg[k];
      if (!o) {
        var nv = "", vung = ""; for (var q = 0; q < nppCols.length; q++) { var cell = str(r[nppCols[q]]); if (cell) { nv = cell; vung = str(raw[nppCols[q]]).replace(/^.*?ch[oọ]n\s*npp/i, "").replace(/^[\s:\-]+/, "").trim(); break; } }
        var p = nv.split(/\s+-\s+/), npp = p[0] || "", nppTen = p.slice(1).join(" - ");
        o = agg[k] = { ngay: ng, loai: isKhCode(diem) ? "dd" : "tt", diem: diem, diemTen: ten, mien: c.mien >= 0 ? str(r[c.mien]) : "", vung: vung, npp: npp, nppTen: nppTen, pss: c.pss >= 0 ? str(r[c.pss]) : "", _a: t, _b: t, ci: 1, k22: 0, ds: 0, g: {} }; order.push(k);
      }
      if (t < o._a) o._a = t; if (t > o._b) o._b = t;
    }
    var rows = order.map(function (k) { var o = agg[k]; o.vao = hhmm(o._a); o.ra = hhmm(o._b); o.gio = r2((o._b - o._a) / 3600); delete o._a; delete o._b; return o; });
    if (!rows.length && !errors.length) errors.push({ line: 0, msg: "Không có buổi nào thuộc tháng " + month + "." });
    return { rows: rows, errors: errors, ignored: ignored };
  }
  /** BC 2.2: cộng Doanh Số và Số Lượng Thùng (Hàng Bán + KH Trả Hàng Bán — trả hàng đã là số âm) theo (Mã KH, ngày) và nhóm sản phẩm (từ khóa). */
  function parseSampling22(aoa, groups, wanted) {
    var hi = headerRow(aoa, function (h) { return col(h, ["LOAI HANG"], true) >= 0 && col(h, ["NGAY DAT HANG"], true) >= 0 && col(h, ["DOANH SO"], true) >= 0; });
    if (hi < 0) return { sales: {}, errors: [{ line: 0, msg: "Không tìm thấy cột Ngày Đặt Hàng / Loại Hàng / Doanh Số (BC 2.2)." }], extra: 0 };
    var h = aoa[hi].map(norm), c = { ngay: col(h, ["NGAY DAT HANG"], true), kh: col(h, ["MA KH"], true), kenh: col(h, ["TEN KENH KH"], true), sku: col(h, ["MA SAN PHAM"], true), ten: col(h, ["TEN SAN PHAM"], true), nganh: col(h, ["NGANH HANG"], true), nhom: col(h, ["NHOM HANG"], true), loai: col(h, ["LOAI HANG"], true), thung: col(h, ["SO LUONG THUNG"], true), ds: col(h, ["DOANH SO"], true) };
    if (c.kh < 0) c.kh = col(h, ["TNL"], true);
    if (c.kh < 0) return { sales: {}, errors: [{ line: 0, msg: "Thiếu cột Mã KH (BC 2.2)." }], extra: 0 };
    var gs = (groups || []).map(function (g) { return { ten: g.ten, kw: String(g.tuKhoa || "").split(/[;,]/).map(norm).filter(Boolean) }; });
    var sales = {}, errors = [], extraKeys = {};
    for (var i = hi + 1; i < aoa.length; i++) {
      var r = aoa[i] || [], loai = norm(r[c.loai]);
      if (loai !== "HANG BAN" && loai !== "KH TRA HANG BAN") continue;
      var kh = str(r[c.kh]); if (!kh) continue;
      var ng = dateIso(r[c.ngay]), k = norm(kh) + "|" + ng, isS = c.kenh >= 0 && norm(r[c.kenh]) === "SAMPLING";
      if (wanted && !wanted[k]) { if (isS) extraKeys[k] = 1; continue; }
      var ds = num(r[c.ds]), th = c.thung >= 0 ? num(r[c.thung]) : 0;
      if (isNaN(ds)) { errors.push({ line: i + 1, msg: "Doanh số không hợp lệ." }); continue; } if (isNaN(th)) th = 0;
      var o = sales[k] || (sales[k] = { ds: 0, g: {} }); o.ds = r4(o.ds + ds);
      var txt = norm((c.ten >= 0 ? r[c.ten] : "") + " " + (c.nhom >= 0 ? r[c.nhom] : "") + " " + (c.nganh >= 0 ? r[c.nganh] : "")), gname = "Khác";
      for (var q = 0; q < gs.length; q++) if (gs[q].kw.some(function (w) { return txt.indexOf(w) >= 0; })) { gname = gs[q].ten; break; }
      o.g[gname] = r4((o.g[gname] || 0) + th);
    }
    return { sales: sales, errors: errors, extra: Object.keys(extraKeys).length };
  }
  /** Gắn hàng bán/doanh số BC 2.2 vào từng buổi theo (mã điểm bán, ngày). */
  function attachSales(rows, sales) {
    var n = 0;
    rows.forEach(function (b) { var s = sales[norm(b.diem) + "|" + b.ngay]; if (s) { b.k22 = 1; b.ds = r2(s.ds); b.g = {}; Object.keys(s.g).forEach(function (t) { b.g[t] = r2(s.g[t]); }); n++; } else { b.k22 = 0; b.ds = 0; b.g = {}; } });
    return n;
  }
  function calcSb(cfg, rows, opts) {
    cfg = cfg || DEFAULT_SB; var gioMin = Number(cfg.gioMin) || 0, dsMin = Number(cfg.dsMin) || 0, warnings = [], miss = {}, bySku = {}, out = [];
    var tot = { buoi: rows.length, dat: 0, ds: 0, hm: 0 };
    ["dd", "tt"].forEach(function (t) { if (rows.some(function (b) { return b.loai === t; }) && !(cfg[t] || []).filter(function (l) { return l.sku; }).length) warnings.push({ level: "warn", msg: "Chưa chọn hàng mẫu cho loại hình " + (t === "dd" ? "Sampling điểm bán" : "Sampling tập trung") + ": giá trị hàng mẫu tính 0." }); });
    rows.forEach(function (b) {
      var why = !b.ci ? "Chưa check-in" : (b.gio < gioMin ? "Chưa đủ " + gioMin + " giờ" : (!b.k22 ? "Không có đơn trong BC 2.2" : (!(b.ds > dsMin) ? "Không có doanh số" : ""))), dat = !why, v = 0, o = {};
      Object.keys(b).forEach(function (k) { o[k] = b[k]; });
      if (dat) (cfg[b.loai] || []).filter(function (l) { return l.sku; }).forEach(function (l) {
        var pr = unitPrice(opts, b.npp, l.sku, l.unit, opts.month), q = Number(l.sl) || 0, lv = 0;
        if (pr.err) { var mk = (b.npp || "") + "|" + l.sku; if (!miss[mk]) { miss[mk] = 1; warnings.push({ level: "warn", msg: pr.err + "; giá trị tính 0." }); } } else lv = r4(q * pr.p);
        v = r4(v + lv); var s = bySku[b.loai + "|" + l.sku] || (bySku[b.loai + "|" + l.sku] = { loai: b.loai, sku: l.sku, name: skuInfo(opts.prices || [], l.sku), unit: l.unit, qty: 0, value: 0 });
        s.qty = r4(s.qty + q); s.value = r4(s.value + lv);
      });
      o.dat = dat ? 1 : 0; o.why = why; o.hm = r2(v); o.hmv = v; out.push(o);
      if (dat) tot.dat++; tot.ds = r4(tot.ds + (b.ds || 0)); tot.hm = r4(tot.hm + v);
    });
    tot.ds = r2(tot.ds); tot.hm = r2(tot.hm);
    return { rows: out, total: tot, bySku: Object.keys(bySku).map(function (k) { var s = bySku[k]; s.value = r2(s.value); return s; }), warnings: warnings };
  }
  var API = { MILK: MILK, ALLM: ALLM, dateIso: dateIso, dateVn: dateVn, pgThung: pgThung, norm: norm, monthOf: monthOf, parseStaffAoa: parseStaffAoa, parsePgAoa: parsePgAoa, parseSellOutAoa: parseSellOutAoa, calcHm: calcHm, groupHm: groupHm, calcSp: calcSp, calcPg: calcPg, calcVp: calcVp, groupBy: groupBy, DEFAULT_PG: DEFAULT_PG, DEFAULT_SB: DEFAULT_SB, ckDate: ckDate, ckTime: ckTime, parseCheckinAoa: parseCheckinAoa, parseCheckinSummary: parseCheckinSummary, parseSampling22: parseSampling22, attachSales: attachSales, calcSb: calcSb, DEFAULT_VP: DEFAULT_VP };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.M7CALC = API;
})(typeof window !== "undefined" ? window : this);
