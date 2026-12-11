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
      var txt = r.tinh || [r.vung, r.nppTen].filter(Boolean).join(" "), hi = areaHit(txt, cfg.areas); if (!r.tinh) noArea++; if (hi) g.high = true;
      var th = pgThung(r), b = Number(r.buoi) || 0, rate = hi ? cfg.high : cfg.base, dat = b > 0 && th >= kmin - 1e-9 && th > 0, kp = dat ? r4(b * th * krate) : 0, dk = r.diem || r.diemTen;
      g.buoi += b; g.thung = r4(g.thung + b * th); g.base = r4(g.base + b * rate); g.kpi = r4(g.kpi + kp); if (dat) { g.buoiDat += b; g.thungDat = r4(g.thungDat + b * th); }
      if (dk) g._d[norm(dk)] = 1; else if (b > 0) noDiem++;
      g.ss.push({ ngay: r.ngay, diem: r.diem, diemTen: r.diemTen, buoi: b, thung: th, dat: dat, kpi: kp, rate: rate });
    });
    if (noArea) warnings.push({ level: "warn", msg: noArea + " dòng không có cột Tỉnh nên khu vực mức cao (Hà Nội, TP HCM) tạm xác định theo Vùng/Tên NPP; nên điền Tỉnh để chính xác (vùng Hà Nội 1 có cả Vĩnh Phúc...)." });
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
  var API = { MILK: MILK, ALLM: ALLM, dateIso: dateIso, dateVn: dateVn, pgThung: pgThung, norm: norm, monthOf: monthOf, parseStaffAoa: parseStaffAoa, parsePgAoa: parsePgAoa, parseSellOutAoa: parseSellOutAoa, calcHm: calcHm, groupHm: groupHm, calcSp: calcSp, calcPg: calcPg, calcVp: calcVp, groupBy: groupBy, DEFAULT_PG: DEFAULT_PG, DEFAULT_VP: DEFAULT_VP };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.M7CALC = API;
})(typeof window !== "undefined" ? window : this);
