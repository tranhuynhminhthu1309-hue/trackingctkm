/* ===== M7 · Hàng mẫu (CTKM) · Hàng mẫu Sampling · PG sampling · VPKM cho KH =====
 * Cần: m7-calc.js (M7CALC), m4-calc.js (priceAt). Backend: m4.gs (act m7.get / m7.save). Chỉ admin (có số lương PG). Tải sau m6-budget.js, trước m5-nav.js.
 * Số lượng, sản phẩm, đơn giá, lương PG đều là cấu hình theo THÁNG do người dùng nhập; không có bảng ánh xạ/ đơn giá cứng trong mã. */
(function () {
  "use strict";
  if (typeof document === "undefined" || typeof API_URL === "undefined" || !window.M7CALC || !window.M4CALC) return;
  var C = window.M7CALC, K = window.M4CALC;
  var q = function (s, r) { return (r || document).querySelector(s); }, qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var nf = function (n) { return Math.round(Number(n || 0)).toLocaleString("vi-VN"); }, nd = function (n) { return (Math.round(Number(n || 0) * 100) / 100).toLocaleString("vi-VN"); };
  var pin = function () { var p = q("#pin"); return p ? p.value : ""; };
  var KINDS = {
    hm: { t: "Hàng mẫu (CTKM)", d: "Mỗi tháng chọn sản phẩm và số lượng phân bổ cho từng cấp SM / PSS / ASM / RSM; nhân với số nhân sự trong file định biên (theo NPP / vùng / miền) và giá NPP." },
    sp: { t: "Hàng mẫu Sampling", d: "Mỗi tháng chọn sản phẩm và số lượng hàng mẫu cho Sampling; giá trị = số lượng × giá bán NPP (giá áp dụng chung trong Bảng giá)." },
    pg: { t: "PG sampling", d: "Lương PG = số buổi × 120.000 đ (Hà Nội, TP HCM 140.000 đ) + thưởng KPI 5.000 đ cho mỗi thùng vượt 3 thùng/buổi. Các mức có thể chỉnh trong cấu hình tháng." },
    vp: { t: "VPKM cho KH", d: "Số lượng áo thun, balo, khay đá, túi tote lấy từ BC 2.2 (ngành hàng vật phẩm khuyến mãi, Hàng KM trừ KH Trả Hàng KM) × đơn giá vật phẩm." }
  };
  var S = { kind: "hm", month: "", data: null, gia: [], loadedPin: null, busy: "", err: "", flash: "", cfg: {}, dirty: false, level: "vung", prev: null, stage: null, open: {} };
  var css = document.createElement("style");
  css.textContent = "#m7 .fl{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:12px}#m7 .fl label{display:block;font-size:12.5px;color:var(--mute)}#m7 input,#m7 select{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-width:0}#m7 input[type=number]{width:96px;text-align:right}#m7 input.w{width:200px}" +
    "#m7 table.kt{border-collapse:collapse;width:100%;font-size:13.5px}#m7 table.kt th,#m7 table.kt td{padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:middle}#m7 table.kt th.n,#m7 table.kt td.n{text-align:right;white-space:nowrap}#m7 .tw{overflow-x:auto}#m7 tr.tot td{font-weight:700;background:var(--bg)}#m7 tr.miss td{color:#a35b00}" +
    "#m7 .nt{font-size:12.5px;color:var(--mute);margin:4px 0}#m7 .card{margin-top:12px}#m7 .warn{margin:4px 0}#m7 .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 12px}#m7 .kp .k{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--card)}#m7 .kp .k span{display:block;font-size:12px;color:var(--mute)}#m7 .kp .k b{font-size:20px}" +
    "#m7 .sp2{display:inline-block;width:12px;height:12px;border:2px solid var(--line);border-top-color:var(--acc);border-radius:50%;animation:m7s 1s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes m7s{to{transform:rotate(360deg)}}";
  document.head.appendChild(css);
  var sec = document.createElement("section"); sec.id = "m7"; sec.hidden = true; (q("#m6") || q("#m4km") || q("#m4") || q("#m3") || q("main")).insertAdjacentElement("beforebegin", sec);

  function chk(j) { if (j && j.authError && window.showLogin) window.showLogin(j.error); return j; }
  function get(act, params) { return fetch(API_URL + "?mod=m4&act=" + encodeURIComponent(act) + "&pin=" + encodeURIComponent(pin()) + (params || "") + "&t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(chk); }
  function post(act, b) { return fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ pin: pin(), mod: "m4", act: act }, b)) }).then(function (r) { return r.json(); }).then(chk); }
  function readAoa(f) { return typeof window.readFile === "function" ? window.readFile(f) : f.arrayBuffer().then(function (b) { var wb = XLSX.read(b, { type: "array", cellDates: true }); return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" }); }); }
  function xl(sheets, name) { var wb = XLSX.utils.book_new(); sheets.forEach(function (s) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s[1]), String(s[0]).replace(/[\\\/?*\[\]:]/g, " ").slice(0, 31)); }); XLSX.writeFile(wb, name + ".xlsx"); }
  function prevMonth(m) { var y = +m.slice(0, 4), k = +m.slice(5, 7) - 1; if (k < 1) { y--; k = 12; } return y + "-" + (k < 10 ? "0" : "") + k; }
  function curM() { var m = typeof window.curMonth === "function" ? window.curMonth() : ""; if (/^\d{4}-\d{2}$/.test(m || "")) return m; var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }

  /* ---------- Tải ---------- */
  function load() {
    if (!S.month) S.month = curM();
    S.busy = "Đang tải dữ liệu..."; S.err = ""; S.loadedPin = pin(); S.stage = null; render();
    return Promise.all([get("m7.get", "&thang=" + encodeURIComponent(S.month)), get("init")]).then(function (r) {
      var d = r[0], gi = r[1];
      if (!d || !d.ok) { S.busy = ""; S.data = null; S.err = ((d && d.error) || "Không tải được dữ liệu.") + (d && /act không hợp lệ/.test(d.error || "") ? " — Apps Script đang chạy bản cũ chưa có phần Hàng mẫu/PG/VPKM: dán lại ĐÚNG 2 file m4.gs và m4_core.gs (bản mới nhất), rồi Deploy → New version." : ""); render(); return; }
      S.data = d; S.gia = gi && gi.ok ? (gi.gia || []).filter(function (x) { return !x.status || x.status === "active"; }) : [];
      S.cfg = { hm: clone(d.hmcfg) || { lines: [] }, sp: clone(d.spcfg) || { lines: [] }, pg: clone(d.pgcfg) || clone(C.DEFAULT_PG), vp: clone(d.vpcfg) || clone(C.DEFAULT_VP) };
      S.pgRows = clone(d.pg) || []; S.defPg = !d.pgcfg; S.defVp = !d.vpcfg; S.dirty = false; S.busy = ""; render();
    }).catch(function (e) { S.busy = ""; S.err = "Không kết nối được máy chủ: " + e.message; render(); });
  }
  function show(kind) { S.kind = KINDS[kind] ? kind : "hm"; S.flash = ""; sec.hidden = false; if (!S.data || S.loadedPin !== pin()) load(); else { S.stage = null; render(); } }
  function hide() { sec.hidden = true; }
  function save(kind, items, thang) {
    S.busy = "Đang lưu..."; render();
    return post("m7.save", { kind: kind, thang: thang || S.month, items: items }).then(function (r) {
      if (!r || !r.ok) { S.busy = ""; S.err = ((r && r.error) || "Không lưu được.") + (r && r.error && /Loại dữ liệu/.test(r.error) ? " (Apps Script chưa cập nhật bản mới: dán m4_core.gs + m4.gs rồi Deploy.)" : ""); render(); return; }
      S.flash = "Đã lưu."; S.err = ""; return load();
    }).catch(function (e) { S.busy = ""; S.err = "Không kết nối được máy chủ: " + e.message; render(); });
  }
  function copyPrev(kind) {
    var key = kind === "hm" ? "hmcfg" : "spcfg", pm = prevMonth(S.month);
    S.busy = "Đang đọc cấu hình tháng " + pm + "..."; render();
    return get("m7.get", "&thang=" + pm).then(function (d) {
      S.busy = ""; if (!d || !d.ok || !d[key] || !d[key].lines.length) { S.err = "Tháng " + pm + " chưa có cấu hình để sao chép."; render(); return; }
      S.err = ""; S.cfg[kind] = clone(d[key]); S.dirty = true; S.flash = "Đã sao chép từ tháng " + pm + " — bấm Lưu cấu hình để áp dụng cho tháng " + S.month + "."; render();
    });
  }

  /* ---------- Hiển thị ---------- */
  function skuList() { var m = {}, o = []; S.gia.forEach(function (g) { if (!m[g.sku]) { m[g.sku] = 1; o.push(g); } }); return '<datalist id="m7sku">' + o.map(function (g) { return '<option value="' + E(g.sku) + '">' + E(g.name || "") + "</option>"; }).join("") + "</datalist>"; }
  function warnHtml(ws) { return ws && ws.length ? '<div class="wl">' + ws.map(function (w) { return '<div class="warn">' + E(w.msg) + "</div>"; }).join("") + "</div>" : ""; }
  function th(a) { return "<thead><tr>" + a.map(function (x) { return "<th" + (x[1] ? ' class="n"' : "") + ">" + E(x[0]) + "</th>"; }).join("") + "</tr></thead>"; }
  function linesEditor(kind) {
    var L = S.cfg[kind].lines, hm = kind === "hm", h = hm ? [["Mã SKU"], ["Đơn vị"], ["SM", 1], ["PSS", 1], ["ASM", 1], ["RSM", 1], [""]] : [["Mã SKU"], ["Đơn vị"], ["Số lượng", 1], ["Ghi chú"], [""]];
    return '<div class="tw"><table class="kt" id="m7ed">' + th(h) + "<tbody>" + L.map(function (l, i) {
      var nm = ""; for (var j = 0; j < S.gia.length; j++) if (S.gia[j].sku === l.sku) { nm = S.gia[j].name || ""; break; }
      return '<tr data-i="' + i + '"><td><input class="w" list="m7sku" data-f="sku" value="' + E(l.sku) + '" placeholder="Mã SKU"><div class="nt">' + E(nm) + "</div></td><td><select data-f=\"unit\"><option value=\"thung\"" + (l.unit !== "le" ? " selected" : "") + ">Thùng</option><option value=\"le\"" + (l.unit === "le" ? " selected" : "") + ">Lẻ</option></select></td>" +
        (hm ? ["sm", "pss", "asm", "rsm"].map(function (k) { return '<td><input type="number" min="0" step="any" data-f="q.' + k + '" value="' + (l.q && l.q[k] != null ? l.q[k] : 0) + '"></td>'; }).join("") : '<td><input type="number" min="0" step="any" data-f="sl" value="' + (l.sl != null ? l.sl : 0) + '"></td><td><input class="w" data-f="note" value="' + E(l.note || "") + '"></td>') +
        '<td><button class="m7x" data-i="' + i + '" title="Xóa dòng">✕</button></td></tr>'; }).join("") + "</tbody></table></div>" + skuList();
  }
  function cfgCard(kind) {
    return '<div class="card"><h3 style="margin:0 0 6px">Cấu hình tháng ' + E(S.month) + '</h3><p class="nt">' + (kind === "hm" ? "Số lượng cho mỗi người ở từng cấp (đơn vị theo cột Đơn vị). Đổi sản phẩm/số lượng mỗi tháng rồi bấm Lưu." : "Số lượng cả tháng (đơn vị theo cột Đơn vị).") + "</p>" + linesEditor(kind) +
      '<div class="fl" style="margin-top:8px"><button id="m7add">+ Thêm sản phẩm</button><button id="m7cp">Sao chép từ tháng ' + E(prevMonth(S.month)) + '</button><button id="m7save" class="pri">Lưu cấu hình</button>' + (S.dirty ? '<span class="nt">Có thay đổi chưa lưu — kết quả bên dưới vẫn là số đã lưu.</span>' : "") + "</div></div>";
  }
  function opts() { return { month: S.month, prices: S.gia, priceAt: K.priceAt }; }
  function resCard(title, body) { return '<div class="card" id="m7res"><h3 style="margin:0 0 6px">' + E(title) + "</h3>" + body + "</div>"; }
  function stageHtml(label, rows, errs, saveLabel) {
    return '<div class="card" id="m7stg"><b>' + E(label) + "</b><p class=\"nt\">" + rows + " dòng đọc được" + (errs.length ? ", <b style=\"color:var(--r)\">" + errs.length + " dòng lỗi</b>" : "") + ". Chưa ghi gì cho đến khi bấm Lưu.</p>" +
      (errs.length ? "<ul>" + errs.slice(0, 8).map(function (e) { return "<li>" + (e.line ? "Dòng " + e.line + ": " : "") + E(e.msg) + "</li>"; }).join("") + (errs.length > 8 ? "<li>... và " + (errs.length - 8) + " lỗi khác</li>" : "") + "</ul>" : "") +
      '<div class="fl"><button id="m7sok" class="pri"' + (errs.length || !rows ? " disabled" : "") + ">" + E(saveLabel) + '</button><button id="m7sno">Bỏ</button></div></div>';
  }
  function upload(id, label, tpl) { return '<div class="card"><div class="fl"><label>' + E(label) + '<br><input type="file" id="' + id + '" accept=".xlsx,.xls,.xlsb,.csv"></label>' + (tpl ? '<button id="m7tpl">Tải file mẫu</button>' : "") + "</div></div>"; }

  function viewHm() {
    var d = S.data, h = cfgCard("hm") + upload("m7f", "File định biên nhân sự tháng " + S.month + " (Miền | Vùng | Mã NPP | Tên NPP | SM | PSS | ASM | RSM)", true) + (S.stage ? stageHtml("Xem trước file định biên", S.stage.rows.length, S.stage.errors, "Lưu định biên tháng " + S.month) : "");
    var res = C.calcHm(d.hmcfg || { lines: [] }, d.nv, opts()), g = C.groupHm(res, S.level), hd = res.heads;
    h += '<div class="kp"><div class="k"><span>Tổng giá trị hàng mẫu</span><b>' + nf(res.total) + ' đ</b></div><div class="k"><span>Nhân sự (SM / PSS / ASM / RSM)</span><b>' + [hd.sm, hd.pss, hd.asm, hd.rsm].map(nd).join(" / ") + '</b></div><div class="k"><span>Dòng nhân sự</span><b>' + d.nv.length + "</b></div></div>";
    var seg = '<div class="fl"><label>Xem theo<br><select id="m7lv">' + [["mien", "Miền"], ["vung", "Vùng"], ["npp", "NPP"]].map(function (x) { return '<option value="' + x[0] + '"' + (S.level === x[0] ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + '</select></label><button id="m7x">⬇ Xuất Excel</button></div>';
    var t = '<div class="tw"><table class="kt">' + th([["Miền"], ["Vùng"], ["NPP"], ["SM", 1], ["PSS", 1], ["ASM", 1], ["RSM", 1], ["Giá trị (đ)", 1]]) + "<tbody>" + g.map(function (r) { return "<tr" + (r.missing ? ' class="miss"' : "") + "><td>" + E(r.mien) + "</td><td>" + E(r.vung) + "</td><td>" + E(r.npp) + '</td><td class="n">' + nd(r.heads.sm) + '</td><td class="n">' + nd(r.heads.pss) + '</td><td class="n">' + nd(r.heads.asm) + '</td><td class="n">' + nd(r.heads.rsm) + '</td><td class="n">' + nf(r.value) + (r.missing ? " ⚠" : "") + "</td></tr>"; }).join("") +
      '<tr class="tot"><td colspan="3">Tổng</td><td class="n">' + nd(hd.sm) + '</td><td class="n">' + nd(hd.pss) + '</td><td class="n">' + nd(hd.asm) + '</td><td class="n">' + nd(hd.rsm) + '</td><td class="n">' + nf(res.total) + "</td></tr></tbody></table></div>";
    var t2 = '<h4 style="margin:12px 0 4px">Theo sản phẩm</h4><div class="tw"><table class="kt">' + th([["Mã SKU"], ["Sản phẩm"], ["Đơn vị"], ["Số lượng", 1], ["Giá trị (đ)", 1]]) + "<tbody>" + res.lines.map(function (l) { return "<tr><td>" + E(l.sku) + "</td><td>" + E(l.name) + "</td><td>" + (l.unit === "le" ? "Lẻ" : "Thùng") + '</td><td class="n">' + nd(l.qty) + '</td><td class="n">' + nf(l.value) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    S._res = { hm: res }; return h + resCard("Kết quả hàng mẫu CTKM tháng " + S.month, warnHtml(res.warnings) + seg + t + t2);
  }
  function viewSp() {
    var res = C.calcSp(S.data.spcfg || { lines: [] }, opts()); S._res = { sp: res };
    var t = '<div class="tw"><table class="kt">' + th([["Mã SKU"], ["Sản phẩm"], ["Đơn vị"], ["Số lượng", 1], ["Giá NPP (đ)", 1], ["Giá trị (đ)", 1], ["Ghi chú"]]) + "<tbody>" + res.lines.map(function (l) { return "<tr" + (l.missing ? ' class="miss"' : "") + "><td>" + E(l.sku) + "</td><td>" + E(l.name) + "</td><td>" + (l.unit === "le" ? "Lẻ" : "Thùng") + '</td><td class="n">' + nd(l.qty) + '</td><td class="n">' + (l.missing ? "thiếu giá" : nd(l.price)) + '</td><td class="n">' + nf(l.value) + "</td><td>" + E(l.note) + "</td></tr>"; }).join("") + '<tr class="tot"><td colspan="5">Tổng</td><td class="n">' + nf(res.total) + "</td><td></td></tr></tbody></table></div>";
    return cfgCard("sp") + '<div class="kp"><div class="k"><span>Giá trị hàng mẫu Sampling</span><b>' + nf(res.total) + ' đ</b></div></div>' + resCard("Hàng mẫu Sampling tháng " + S.month, warnHtml(res.warnings) + '<div class="fl"><button id="m7x">⬇ Xuất Excel</button></div>' + t);
  }
  function pgCfgCard() {
    var c = S.cfg.pg;
    return '<div class="card"><h3 style="margin:0 0 6px">Cấu hình tháng ' + E(S.month) + (S.defPg ? ' <span class="nt">(đang dùng mức mặc định, chưa lưu)</span>' : "") + '</h3><div class="fl" id="m7pc">' +
      '<label>Lương / buổi (đ)<br><input type="number" min="0" data-p="base" value="' + c.base + '"></label><label>Lương / buổi khu vực mức cao (đ)<br><input type="number" min="0" data-p="high" value="' + c.high + '"></label><label>Khu vực mức cao (phân tách bằng ;)<br><input class="w" style="width:260px" data-p="areas" value="' + E((c.areas || []).join("; ")) + '"></label>' +
      '<label>Thưởng khi thùng/buổi vượt<br><input type="number" min="0" step="any" data-p="kpiMin" value="' + c.kpiMin + '"></label><label>Thưởng / thùng vượt (đ)<br><input type="number" min="0" data-p="kpiRate" value="' + c.kpiRate + '"></label><button id="m7save" class="pri">Lưu cấu hình</button></div>' + (S.dirty ? '<span class="nt">Có thay đổi chưa lưu.</span>' : "") + "</div>";
  }
  function pgEditor() {
    var R = S.pgRows || [], M = C.MILK, hd = [["Ngày"], ["Mã PG"], ["Tên PG"], ["Vùng"], ["NPP"], ["Tỉnh/Thành"], ["Số buổi", 1]].concat(M.map(function (m) { return [m[1] + " (thùng)", 1]; })).concat([["Tổng thùng", 1], [""]]);
    return '<div class="card" id="m7pe"><h3 style="margin:0 0 6px">Sản lượng sữa bán trong buổi sampling</h3><p class="nt">Điền số thùng bán được của từng loại sữa trong buổi (Opao, Yogurt, HTS, STC, ADCA); tổng thùng là tổng 5 loại và dùng để tính thưởng KPI. Mỗi dòng là một buổi (hoặc nhiều buổi giống nhau nếu Số buổi &gt; 1). Có thể tải file PG ở dưới rồi điền tiếp tại đây.</p><div class="tw"><table class="kt">' + (R.length ? th(hd) : "") + "<tbody>" + R.map(function (r, i) {
      var inp = function (f, w, type) { return '<input' + (type === "n" ? ' type="number" min="0" step="any"' : "") + ' data-r="' + i + '" data-m="' + f + '" value="' + E(r[f] == null ? "" : r[f]) + '"' + (w ? ' style="width:' + w + 'px"' : "") + ">"; };
      return "<tr><td>" + inp("ngay", 110) + "</td><td>" + inp("ma", 80) + "</td><td>" + inp("ten", 120) + "</td><td>" + inp("vung", 100) + "</td><td>" + inp("npp", 100) + "</td><td>" + inp("tinh", 110) + '</td><td class="n">' + inp("buoi", 60, "n") + "</td>" + M.map(function (m) { return '<td class="n">' + inp(m[0], 70, "n") + "</td>"; }).join("") + '<td class="n" data-tot="' + i + '"><b>' + nd(C.pgThung(r)) + '</b></td><td><button class="m7px" data-i="' + i + '">✕</button></td></tr>'; }).join("") + '</tbody></table></div><div class="fl" style="margin-top:8px"><button id="m7padd">+ Thêm buổi sampling</button><button id="m7psave" class="pri">Lưu sản lượng</button>' + (R.length ? "" : '<span class="nt">Chưa có buổi nào — bấm Thêm hoặc tải file PG.</span>') + "</div></div>";
  }
  function viewPg() {
    var d = S.data, h = pgCfgCard() + pgEditor() + upload("m7f", "File PG tháng " + S.month + " (Mã PG | Tên PG | Miền | Vùng | Mã NPP | Tỉnh/Thành | Ngày | Số buổi | Opao | Yogurt | HTS | STC | ADCA; hoặc cột Thùng bán/buổi nếu không tách loại)", true) + (S.stage ? stageHtml("Xem trước file PG", S.stage.rows.length, S.stage.errors, "Lưu danh sách PG tháng " + S.month) : "");
    var cfg = d.pgcfg || C.DEFAULT_PG, res = C.calcPg(cfg, d.pg), tt = res.total, byV = C.groupBy(res.rows.map(function (r) { return { vung: r.vung, buoi: r.buoi, base: r.base, kpi: r.kpi, total: r.total }; }), "vung", ["buoi", "base", "kpi", "total"]); S._res = { pg: res, byV: byV };
    h += '<div class="kp"><div class="k"><span>Tổng lương + thưởng PG</span><b>' + nf(tt.total) + ' đ</b></div><div class="k"><span>Lương cơ bản</span><b>' + nf(tt.base) + ' đ</b></div><div class="k"><span>Thưởng KPI</span><b>' + nf(tt.kpi) + ' đ</b></div><div class="k"><span>Số PG / số buổi</span><b>' + tt.pg + " / " + nd(tt.buoi) + "</b></div></div>";
    var t = '<div class="tw"><table class="kt">' + th([["Mã PG"], ["Tên PG"], ["Vùng"], ["NPP"], ["Tỉnh/Thành"], ["Số buổi", 1], ["Thùng vượt", 1], ["Lương (đ)", 1], ["Thưởng KPI (đ)", 1], ["Tổng (đ)", 1]]) + "<tbody>" + res.rows.map(function (r) { return "<tr><td>" + E(r.ma) + "</td><td>" + E(r.ten) + "</td><td>" + E(r.vung) + "</td><td>" + E(r.npp) + "</td><td>" + E(r.tinh) + (r.high ? " ★" : "") + '</td><td class="n">' + nd(r.buoi) + '</td><td class="n">' + nd(r.thungVuot) + '</td><td class="n">' + nf(r.base) + '</td><td class="n">' + nf(r.kpi) + '</td><td class="n">' + nf(r.total) + "</td></tr>"; }).join("") +
      '<tr class="tot"><td colspan="5">Tổng</td><td class="n">' + nd(tt.buoi) + '</td><td class="n">' + nd(tt.thungVuot) + '</td><td class="n">' + nf(tt.base) + '</td><td class="n">' + nf(tt.kpi) + '</td><td class="n">' + nf(tt.total) + "</td></tr></tbody></table></div>";
    var t2 = '<h4 style="margin:12px 0 4px">Theo vùng</h4><div class="tw"><table class="kt">' + th([["Vùng"], ["Số buổi", 1], ["Lương (đ)", 1], ["Thưởng KPI (đ)", 1], ["Tổng (đ)", 1]]) + "<tbody>" + byV.map(function (r) { return "<tr><td>" + E(r.key) + '</td><td class="n">' + nd(r.buoi) + '</td><td class="n">' + nf(r.base) + '</td><td class="n">' + nf(r.kpi) + '</td><td class="n">' + nf(r.total) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return h + resCard("Lương PG sampling tháng " + S.month, warnHtml(res.warnings) + '<p class="nt">★ = khu vực mức cao. Thưởng KPI = số buổi × (thùng/buổi − ' + nd(cfg.kpiMin) + ") × " + nf(cfg.kpiRate) + " đ, chỉ khi thùng/buổi vượt ngưỡng.</p>" + '<div class="fl"><button id="m7x">⬇ Xuất Excel</button></div>' + t + t2);
  }
  function vpCfgCard() {
    var c = S.cfg.vp;
    return '<div class="card"><h3 style="margin:0 0 6px">Cấu hình vật phẩm' + (S.defVp ? ' <span class="nt">(đang dùng mặc định, chưa lưu cho tháng ' + E(S.month) + ")</span>" : "") + '</h3><div class="fl"><label>Tên ngành hàng vật phẩm trong BC 2.2<br><input class="w" style="width:260px" id="m7ng" value="' + E(c.nganh) + '"></label></div><div class="tw"><table class="kt" id="m7vg">' + th([["Nhóm vật phẩm"], ["Từ khóa trong tên sản phẩm (phân tách ;)"], ["Đơn giá (đ)", 1], [""]]) + "<tbody>" +
      c.groups.map(function (g, i) { return '<tr data-i="' + i + '"><td><input data-g="ten" value="' + E(g.ten) + '"></td><td><input class="w" style="width:260px" data-g="tuKhoa" value="' + E(g.tuKhoa) + '"></td><td><input type="number" min="0" step="any" data-g="gia" value="' + g.gia + '"></td><td><button class="m7gx" data-i="' + i + '">✕</button></td></tr>'; }).join("") + '</tbody></table></div><div class="fl" style="margin-top:8px"><button id="m7gadd">+ Thêm nhóm</button><button id="m7save" class="pri">Lưu cấu hình</button>' + (S.dirty ? '<span class="nt">Có thay đổi chưa lưu.</span>' : "") + "</div></div>";
  }
  function viewVp() {
    var d = S.data, cfg = d.vpcfg || C.DEFAULT_VP, h = vpCfgCard() + upload("m7f", "BC 2.2 Sell-Out (file cả tháng; lưu tất cả tháng có trong file, thay dữ liệu cũ của các tháng đó)", false) + (S.stage ? stageHtml("Xem trước BC 2.2 — dòng vật phẩm khuyến mãi", S.stage.rows.length, S.stage.errors, "Lưu vật phẩm KM (" + S.stage.months.join(", ") + ")") : "");
    var res = C.calcVp(cfg, d.vp), tt = res.total, gs = res.groups; S._res = { vp: res };
    h += '<div class="kp"><div class="k"><span>Tổng giá trị VPKM</span><b>' + nf(tt.value) + ' đ</b></div>' + gs.map(function (g) { return '<div class="k"><span>' + E(g.ten) + " × " + nf(g.gia) + 'đ</span><b>' + nd(tt.qty[g.ten] || 0) + "</b></div>"; }).join("") + "</div>";
    var t = '<div class="tw"><table class="kt">' + th([["Miền"], ["Vùng"], ["NPP"]].concat(gs.map(function (g) { return [g.ten, 1]; })).concat([["Giá trị (đ)", 1]])) + "<tbody>" + res.rows.map(function (r) { return "<tr><td>" + E(r.mien) + "</td><td>" + E(r.vung) + "</td><td>" + E(r.npp) + "</td>" + gs.map(function (g) { return '<td class="n">' + nd(r.qty[g.ten] || 0) + "</td>"; }).join("") + '<td class="n">' + nf(r.value) + "</td></tr>"; }).join("") + '<tr class="tot"><td colspan="3">Tổng</td>' + gs.map(function (g) { return '<td class="n">' + nd(tt.qty[g.ten] || 0) + "</td>"; }).join("") + '<td class="n">' + nf(tt.value) + "</td></tr></tbody></table></div>";
    return h + resCard("VPKM cho khách hàng tháng " + S.month, (d.vp.length ? "" : '<div class="warn">Chưa có dữ liệu BC 2.2 cho tháng ' + E(S.month) + ". Tải file BC 2.2 ở trên.</div>") + warnHtml(res.warnings) + '<div class="fl"><button id="m7x">⬇ Xuất Excel</button></div>' + t);
  }
  function render() {
    var k = KINDS[S.kind], h = '<div class="card"><h2 style="margin-top:0">' + E(k.t) + "</h2><p class=\"nt\">" + E(k.d) + "</p>" +
      '<div class="fl"><label>Tháng<br><input type="month" id="m7m" value="' + E(S.month || curM()) + '"></label><button id="m7r">↻ Tải lại</button></div>' + (S.busy ? '<p class="nt"><span class="sp2"></span>' + E(S.busy) + "</p>" : "") +
      (S.err ? '<div class="warn" style="color:var(--r)">' + E(S.err) + "</div>" : "") + (S.flash ? '<div class="nt" style="color:#1a7f4b" id="m7fl">' + E(S.flash) + "</div>" : "") + "</div>";
    if (S.data && !S.busy) h += S.kind === "hm" ? viewHm() : S.kind === "sp" ? viewSp() : S.kind === "pg" ? viewPg() : viewVp();
    sec.innerHTML = h;
  }

  /* ---------- Sự kiện ---------- */
  function setPath(o, p, v) { var a = p.split("."), i; for (i = 0; i < a.length - 1; i++) o = o[a[i]] = o[a[i]] || {}; o[a[a.length - 1]] = v; }
  sec.addEventListener("input", function (e) {
    var t = e.target, row = t.closest("tr[data-i]"), L;
    if (t.dataset.f && row) { L = S.cfg[S.kind].lines[+row.dataset.i]; setPath(L, t.dataset.f, t.type === "number" ? Number(t.value || 0) : t.value); S.dirty = true; }
    else if (t.dataset.m && t.dataset.r !== undefined) { var R = S.pgRows[+t.dataset.r], f = t.dataset.m; R[f] = t.type === "number" ? (t.value === "" ? 0 : Number(t.value)) : t.value; var c = q('[data-tot="' + t.dataset.r + '"]', sec); if (c) c.innerHTML = "<b>" + nd(C.pgThung(R)) + "</b>"; S.dirtyPe = true; }
    else if (t.dataset.p) { S.cfg.pg[t.dataset.p] = t.dataset.p === "areas" ? t.value.split(";").map(function (x) { return x.trim(); }).filter(Boolean) : Number(t.value || 0); S.dirty = true; }
    else if (t.dataset.g && row) { S.cfg.vp.groups[+row.dataset.i][t.dataset.g] = t.type === "number" ? Number(t.value || 0) : t.value; S.dirty = true; }
    else if (t.id === "m7ng") { S.cfg.vp.nganh = t.value; S.dirty = true; }
  });
  sec.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "m7m") { if (/^\d{4}-\d{2}$/.test(t.value)) { S.month = t.value; S.data = null; load(); } }
    else if (t.id === "m7lv") { S.level = t.value; render(); }
    else if (t.id === "m7f") onFile(t.files && t.files[0]);
    else if (t.dataset.f === "unit") { var row = t.closest("tr[data-i]"); S.cfg[S.kind].lines[+row.dataset.i].unit = t.value; S.dirty = true; }
  });
  function onFile(f) {
    if (!f) return; S.err = ""; S.flash = ""; S.busy = "Đang đọc file " + f.name + "..."; render();
    readAoa(f).then(function (aoa) {
      S.busy = ""; var r;
      if (S.kind === "hm") { r = C.parseStaffAoa(aoa); S.stage = { kind: "nv", rows: r.rows, errors: r.errors }; }
      else if (S.kind === "pg") { r = C.parsePgAoa(aoa); S.stage = { kind: "pg", rows: r.rows, errors: r.errors }; }
      else { r = C.parseSellOutAoa(aoa, S.cfg.vp); var ms = {}; r.rows.forEach(function (x) { ms[x.month] = 1; }); S.stage = { kind: "vp", rows: r.rows, errors: r.errors, months: Object.keys(ms).sort() }; }
      render();
    }).catch(function (e) { S.busy = ""; S.err = "Không đọc được file: " + e.message; render(); });
  }
  sec.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var kind = S.kind, cf = S.cfg[kind];
    if (b.id === "m7r") load();
    else if (b.id === "m7add") { cf.lines.push(kind === "hm" ? { sku: "", unit: "thung", q: { sm: 0, pss: 0, asm: 0, rsm: 0 } } : { sku: "", unit: "thung", sl: 0, note: "" }); S.dirty = true; render(); }
    else if (b.className === "m7x") { cf.lines.splice(+b.dataset.i, 1); S.dirty = true; render(); }
    else if (b.id === "m7cp") copyPrev(kind);
    else if (b.id === "m7gadd") { S.cfg.vp.groups.push({ ten: "", tuKhoa: "", gia: 0 }); S.dirty = true; render(); }
    else if (b.className === "m7gx") { S.cfg.vp.groups.splice(+b.dataset.i, 1); S.dirty = true; render(); }
    else if (b.id === "m7save") {
      if (kind === "hm" || kind === "sp") save(kind === "hm" ? "hmcfg" : "spcfg", [{ lines: cf.lines.filter(function (l) { return String(l.sku || "").trim(); }) }]);
      else if (kind === "pg") save("pgcfg", [cf]); else save("vpcfg", [cf]);
    }
    else if (b.id === "m7padd") { S.pgRows.push({ ngay: "", ma: "", ten: "", mien: "", vung: "", npp: "", tinh: "", buoi: 1, thung: 0, opao: 0, yogurt: 0, hts: 0, stc: 0, adca: 0 }); render(); }
    else if (b.className === "m7px") { S.pgRows.splice(+b.dataset.i, 1); render(); }
    else if (b.id === "m7psave") { var okRows = S.pgRows.filter(function (r) { return r.ma || r.ten; }); if (okRows.length !== S.pgRows.length) { S.err = "Mỗi dòng cần Mã PG hoặc Tên PG."; render(); return; } if (!okRows.length) { S.err = "Chưa có dòng nào để lưu."; render(); return; } save("pg", okRows.map(function (r) { var o = Object.assign({}, r); delete o.line; return o; })); }
    else if (b.id === "m7sno") { S.stage = null; render(); }
    else if (b.id === "m7sok" && S.stage) {
      var st = S.stage, items = st.rows.map(function (x) { var o = Object.assign({}, x); delete o.line; return o; });
      if (st.kind === "vp") { S.stage = null; save("vp", items); } else { S.stage = null; save(st.kind, items); }
    }
    else if (b.id === "m7tpl") {
      if (kind === "hm") xl([["Dinh bien", [["Miền", "Vùng", "Mã NPP", "Tên NPP", "SM", "PSS", "ASM", "RSM"], ["Miền Tây", "Tây 1", "WWG_GT_001", "NPP ví dụ", 5, 1, "", ""], ["Miền Tây", "Tây 1", "", "", "", "", 1, 1]]]], "Mau_dinh_bien_nhan_su");
      else xl([["PG", [["Mã PG", "Tên PG", "Miền", "Vùng", "Mã NPP", "Tỉnh/Thành", "Ngày", "Số buổi", "Opao", "Yogurt", "HTS", "STC", "ADCA"], ["PG001", "Nguyễn Văn A", "Miền Tây", "Tây 1", "WWG_GT_001", "Cần Thơ", "2026-12-03", 1, 1, 0.5, 1, 1, 1]]]], "Mau_PG_sampling");
    }
    else if (b.id === "m7x") exportXl();
  });
  function exportXl() {
    var r = S._res || {}, nm = "M7_" + S.kind + "_" + S.month;
    if (r.hm) { var g = C.groupHm(r.hm, "npp"); xl([["Theo NPP", [["Miền", "Vùng", "NPP", "SM", "PSS", "ASM", "RSM", "Giá trị"]].concat(g.map(function (x) { return [x.mien, x.vung, x.npp, x.heads.sm, x.heads.pss, x.heads.asm, x.heads.rsm, x.value]; }))], ["Theo sản phẩm", [["SKU", "Sản phẩm", "Đơn vị", "SL", "Giá trị"]].concat(r.hm.lines.map(function (l) { return [l.sku, l.name, l.unit === "le" ? "Lẻ" : "Thùng", l.qty, l.value]; }))]], nm); }
    else if (r.sp) xl([["Sampling", [["SKU", "Sản phẩm", "Đơn vị", "SL", "Giá NPP", "Giá trị", "Ghi chú"]].concat(r.sp.lines.map(function (l) { return [l.sku, l.name, l.unit === "le" ? "Lẻ" : "Thùng", l.qty, l.price, l.value, l.note]; }))]], nm);
    else if (r.pg) xl([["PG", [["Mã PG", "Tên PG", "Vùng", "NPP", "Tỉnh/Thành", "Số buổi", "Thùng vượt", "Lương", "Thưởng KPI", "Tổng"]].concat(r.pg.rows.map(function (x) { return [x.ma, x.ten, x.vung, x.npp, x.tinh, x.buoi, x.thungVuot, x.base, x.kpi, x.total]; }))], ["Theo vùng", [["Vùng", "Số buổi", "Lương", "Thưởng KPI", "Tổng"]].concat(r.byV.map(function (x) { return [x.key, x.buoi, x.base, x.kpi, x.total]; }))]], nm);
    else if (r.vp) { var gs = r.vp.groups, hd = ["Miền", "Vùng", "NPP"].concat(gs.map(function (x) { return x.ten; })).concat(["Giá trị"]); xl([["VPKM", [hd].concat(r.vp.rows.map(function (x) { return [x.mien, x.vung, x.npp].concat(gs.map(function (y) { return x.qty[y.ten] || 0; })).concat([x.value]); }))]], nm); }
  }
  window.M7 = { show: show, hide: hide, state: S };
})();
