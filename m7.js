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
    pg: { t: "PG sampling", d: "Lương PG = chi phí vật dụng 40.000 đ/điểm bán/tháng + 120.000 đ/buổi (vùng Hà Nội 1, Hà Nội 2, TP Hồ Chí Minh 1, TP Hồ Chí Minh 2: 140.000 đ) + thưởng KPI: buổi đạt từ 3 thùng thì 5.000 đ × toàn bộ số thùng của buổi đó. Các mức chỉnh được trong cấu hình tháng." },
    sb: { t: "Chương trình Sampling", d: "Buổi Sampling lấy từ file Check-in; hàng bán và doanh số lấy từ BC 2.2 đúng khách hàng + ngày. Buổi đạt = đủ giờ tối thiểu và có doanh số. Ngân sách Sampling = giá trị hàng mẫu (theo loại hình Sampling điểm bán / tập trung) của các buổi đạt, tính theo giá NPP." },
    vp: { t: "VPKM cho KH", d: "Số lượng áo thun, balo, khay đá, túi tote lấy từ BC 2.2 (ngành hàng vật phẩm khuyến mãi, Hàng KM trừ KH Trả Hàng KM) × đơn giá vật phẩm." }
  };
  var S = { kind: "hm", month: "", data: null, gia: [], loadedPin: null, busy: "", err: "", flash: "", cfg: {}, dirty: false, level: "vung", prev: null, stage: null, open: {} };
  var css = document.createElement("style");
  css.textContent = "#m7 .fl{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:12px}#m7 .fl label{display:block;font-size:12.5px;color:var(--mute)}#m7 input,#m7 select{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-width:0}#m7 input[type=number]{width:96px;text-align:right}#m7 input.w{width:200px}" +
    "#m7 table.kt{border-collapse:collapse;width:100%;font-size:13.5px}#m7 table.kt th,#m7 table.kt td{padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:middle}#m7 table.kt th.n,#m7 table.kt td.n{text-align:right;white-space:nowrap}#m7 .tw{overflow-x:auto}#m7 tr.tot td{font-weight:700;background:var(--bg)}#m7 tr.miss td{color:#a35b00}" +
    "#m7 .nt{font-size:12.5px;color:var(--mute);margin:4px 0}#m7 .card{margin-top:12px}#m7 .warn{margin:4px 0}#m7 .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 12px}#m7 .kp .k{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--card)}#m7 .kp .k span{display:block;font-size:12px;color:var(--mute)}#m7 .kp .k b{font-size:20px}" +
    "#m7 .sp2{display:inline-block;width:12px;height:12px;border:2px solid var(--line);border-top-color:var(--acc);border-radius:50%;animation:m7s 1s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes m7s{to{transform:rotate(360deg)}}";
  var css2 = document.createElement("style");
  css2.textContent = "#m7 .pgt{max-height:560px;overflow:auto;border:1px solid var(--line);border-radius:8px}#m7 .pgt table.kt{font-size:12.5px;min-width:1250px}#m7 .pgt th{position:sticky;top:0;background:var(--card);z-index:2;white-space:nowrap;box-shadow:0 1px 0 var(--line)}#m7 .pgt thead tr:nth-child(2) th{top:29px}#m7 table.kt th,#m7 table.kt td{text-align:left}#m7 table.kt th.n,#m7 table.kt td.n{text-align:right}#m7 .pgt th.g1{background:#eef3f0}#m7 .pgt th.g2{background:#fbf3df}#m7 .pgt th.g3{background:#e6f1ee}" +
    "#m7 .pgt td{padding:4px 6px}#m7 .pgt input[type=number]{width:54px;padding:4px 5px;text-align:right;-moz-appearance:textfield}#m7 .pgt input::-webkit-outer-spin-button,#m7 .pgt input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}#m7 .pgt input[type=text],#m7 .pgt input:not([type]){padding:4px 6px;width:110px}#m7 .pgt tr:nth-child(even) td{background:rgba(0,0,0,.02)}" +
    "#m7 .pgt td.dat{color:#1a7f4b;font-weight:700;text-align:center}#m7 .pgt td.mk{background:#fbf3df55}#m7 .ok{color:#1a7f4b;font-weight:600}#m7 details.dt{margin:8px 0}#m7 details.dt>summary{cursor:pointer;font-weight:600;padding:4px 0}";
  document.head.appendChild(css2);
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
      S.cfg = { hm: clone(d.hmcfg) || { lines: [] }, sp: clone(d.spcfg) || { lines: [] }, pg: Object.assign(clone(C.DEFAULT_PG), clone(d.pgcfg) || {}), vp: clone(d.vpcfg) || clone(C.DEFAULT_VP), sb: Object.assign(clone(C.DEFAULT_SB), clone(d.sbcfg) || {}) };
      S.sbRows = clone(d.sb) || []; S.defSb = !d.sbcfg; S.sbDirty = false; S.sbMsg = "";
      S.pgRows = clone(d.pg) || []; S.defPg = !d.pgcfg; S.defVp = !d.vpcfg; S.dirty = false; S.busy = ""; render();
      if (S.kind === "vp" && !(d.vp || []).length) useStored22(true); /* chưa có vật phẩm KM tháng này: tự lấy BC 2.2 đã tải ở Quản lý dữ liệu */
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
    var key = kind === "hm" ? "hmcfg" : kind === "sb" ? "sbcfg" : "spcfg", pm = prevMonth(S.month);
    S.busy = "Đang đọc cấu hình tháng " + pm + "..."; render();
    return get("m7.get", "&thang=" + pm).then(function (d) {
      S.busy = ""; if (!d || !d.ok || !d[key] || (kind !== "sb" && !d[key].lines.length)) { S.err = "Tháng " + pm + " chưa có cấu hình để sao chép."; render(); return; }
      S.err = ""; S.cfg[kind] = kind === "sb" ? Object.assign(clone(C.DEFAULT_SB), clone(d[key])) : clone(d[key]); S.dirty = true; S.flash = "Đã sao chép từ tháng " + pm + " — bấm Lưu cấu hình để áp dụng cho tháng " + S.month + "."; render();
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
    var c = S.cfg.pg, inp = function (k, lbl, step) { return '<label>' + lbl + '<br><input type="number" min="0" step="' + (step || 1) + '" data-p="' + k + '" value="' + (c[k] == null ? 0 : c[k]) + '"></label>'; };
    return '<details class="card"' + (S.defPg || S.dirty || S.cfgOpen ? " open" : "") + '><summary><b>Cấu hình tính lương tháng ' + E(S.month) + "</b>" + (S.defPg ? ' <span class="nt">(đang dùng mức mặc định, chưa lưu)</span>' : "") + '</summary><div class="fl" id="m7pc" style="margin-top:10px">' +
      inp("vatDung", "Chi phí vật dụng (đ/điểm bán/tháng)") + inp("base", "Lương / buổi (đ)") + inp("high", "Lương / buổi khu vực mức cao (đ)") + '<label>Khu vực mức cao (phân tách bằng ;)<br><input class="w" style="width:240px" data-p="areas" value="' + E((c.areas || []).join("; ")) + '"></label>' +
      inp("kpiMin", "KPI: đạt từ (thùng/buổi)", "any") + inp("kpiRate", "KPI: thưởng (đ/thùng)") + '<button id="m7save" class="pri">Lưu cấu hình</button></div>' + (S.dirty ? '<span class="nt">Có thay đổi chưa lưu.</span>' : "") +
      '<p class="nt">Khu vực mức cao xác định theo cột Tỉnh có chứa các từ trên (không có cột Tỉnh mới dùng Vùng/Tên NPP). Thưởng KPI: buổi đạt từ ngưỡng thì tính cho toàn bộ số thùng của buổi (ví dụ bán 2 thùng: không thưởng; bán 10 thùng: 10 × 5.000 đ).</p></details>';
  }
  function pgEditor() {
    var R = S.pgRows || [], M = C.MILK, f = S.pgf || (S.pgf = { ten: "", vung: "" }), kmin = (S.cfg.pg && Number(S.cfg.pg.kpiMin)) || 0;
    var opt = function (arr, cur, all) { return '<option value="">' + all + "</option>" + arr.map(function (x) { return '<option value="' + E(x) + '"' + (x === cur ? " selected" : "") + ">" + E(x) + "</option>"; }).join(""); };
    var uniq = function (k) { var m = {}; R.forEach(function (r) { if (r[k]) m[r[k]] = 1; }); return Object.keys(m).sort(); };
    var hd = '<thead><tr><th colspan="6" class="g1">Thông tin PG &amp; NPP</th><th colspan="4" class="g1">Điểm bán &amp; buổi sampling</th><th colspan="' + (M.length + 1) + '" class="g2">Sữa bán trong buổi (thùng)</th><th class="g3" colspan="2"></th></tr><tr>' +
      ["Tên PG", "Miền", "Vùng", "Tỉnh", "Mã NPP", "Tên NPP", "Mã điểm bán", "Tên điểm bán", "Ngày", "Số buổi"].map(function (x) { return "<th>" + x + "</th>"; }).join("") + M.map(function (m) { return '<th class="n">' + E(m[1]) + "</th>"; }).join("") + '<th class="n">Tổng</th><th>KPI</th><th></th></tr></thead>';
    var shown = 0, body = R.map(function (r, i) {
      if ((f.ten && r.ten !== f.ten) || (f.vung && r.vung !== f.vung)) return ""; shown++;
      var nw = !!r._new, tx = function (k, w) { return nw ? '<td><input data-r="' + i + '" data-m="' + k + '" value="' + E(r[k] || "") + '" style="width:' + (w || 110) + 'px"></td>' : "<td>" + E(r[k] || "") + "</td>"; };
      var th0 = C.pgThung(r), dat = th0 > 0 && th0 >= kmin - 1e-9;
      return "<tr>" + tx("ten", 130) + tx("mien", 90) + tx("vung", 90) + tx("tinh", 90) + tx("npp", 90) + tx("nppTen", 140) + tx("diem", 90) + tx("diemTen", 140) +
        (nw ? '<td><input type="date" data-r="' + i + '" data-m="ngay" value="' + E(C.dateIso(r.ngay)) + '" style="width:130px"></td>' : '<td style="white-space:nowrap">' + E(C.dateVn(r.ngay)) + "</td>") +
        '<td class="n"><input type="number" min="0" step="any" data-r="' + i + '" data-m="buoi" value="' + E(r.buoi == null ? 1 : r.buoi) + '" style="width:44px"></td>' +
        M.map(function (m) { return '<td class="n mk"><input type="number" min="0" step="any" data-r="' + i + '" data-m="' + m[0] + '" value="' + E(r[m[0]] ? r[m[0]] : "") + '" placeholder="0"></td>'; }).join("") +
        '<td class="n" data-tot="' + i + '"><b>' + nd(th0) + '</b></td><td class="dat" data-dat="' + i + '">' + (dat ? "✓" : "") + '</td><td><button class="m7px" data-i="' + i + '" title="Xóa dòng">✕</button></td></tr>';
    }).join("");
    return '<div class="card" id="m7pe"><h3 style="margin:0 0 6px">Danh sách buổi sampling &amp; sản lượng sữa</h3><p class="nt">Bố cục giống file Excel mẫu. Mỗi dòng là một buổi; điền số thùng từng loại sữa bán được trong buổi (cột vàng). Cột KPI hiện ✓ khi buổi đạt từ ' + nd(kmin) + ' thùng. Có thể tải file PG ở dưới rồi chỉnh số tại đây.</p>' +
      '<div class="fl"><label>PG<br><select id="m7pf" data-k="ten">' + opt(uniq("ten"), f.ten, "Tất cả PG") + '</select></label><label>Vùng<br><select id="m7pv" data-k="vung">' + opt(uniq("vung"), f.vung, "Tất cả vùng") + '</select></label><span class="nt">' + shown + " / " + R.length + " dòng</span></div>" +
      (R.length ? '<div class="pgt"><table class="kt">' + hd + "<tbody>" + body + "</tbody></table></div>" : '<p class="nt">Chưa có buổi nào — tải file PG hoặc bấm Thêm.</p>') +
      '<div class="fl" style="margin-top:8px"><button id="m7padd">+ Thêm buổi sampling</button><button id="m7psave" class="pri">Lưu sản lượng</button></div></div>';
  }
  function viewPg() {
    var d = S.data, cfg = Object.assign({}, C.DEFAULT_PG, d.pgcfg || {}), res = C.calcPg(cfg, d.pg), tt = res.total;
    if ((d.pg || []).length && d.pg.every(function (r) { return !("diem" in r); })) res.warnings.unshift({ level: "error", msg: "Dữ liệu PG đang lưu theo cấu trúc cũ (thiếu Tên NPP, Mã/Tên điểm bán, STC cam/Berry, ADCA Yougurt/Dâu) vì Apps Script chưa cập nhật bản mới. Dán lại file m4_core.gs vào Apps Script, Deploy → New version, rồi tải lại file PG và Lưu." });
    var byV = C.groupBy(res.rows.map(function (r) { return { vung: r.vung, pg: 1, soDiem: r.soDiem, buoi: r.buoi, thung: r.thung, vatDung: r.vatDung, base: r.base, kpi: r.kpi, total: r.total }; }), "vung", ["pg", "soDiem", "buoi", "thung", "vatDung", "base", "kpi", "total"]); S._res = { pg: res, byV: byV, cfg: cfg };
    var h = '<div class="kp"><div class="k"><span>Tổng chi phí PG</span><b>' + nf(tt.total) + ' đ</b></div><div class="k"><span>Chi phí vật dụng (' + nd(tt.soDiem) + ' điểm bán)</span><b>' + nf(tt.vatDung) + ' đ</b></div><div class="k"><span>Lương theo buổi (' + nd(tt.buoi) + ' buổi)</span><b>' + nf(tt.base) + ' đ</b></div><div class="k"><span>Thưởng KPI (' + nd(tt.buoiDat) + ' buổi đạt · ' + nd(tt.thungDat) + ' thùng)</span><b>' + nf(tt.kpi) + ' đ</b></div><div class="k"><span>Số PG · tổng thùng bán</span><b>' + tt.pg + " · " + nd(tt.thung) + "</b></div></div>";
    var t = '<div class="tw"><table class="kt">' + th([["Tên PG"], ["Vùng"], ["Tỉnh"], ["NPP"], ["Điểm bán", 1], ["Số buổi", 1], ["Tổng thùng", 1], ["Buổi đạt KPI", 1], ["Vật dụng (đ)", 1], ["Lương buổi (đ)", 1], ["Thưởng KPI (đ)", 1], ["Tổng (đ)", 1]]) + "<tbody>" + res.rows.map(function (r) { return "<tr><td>" + E(r.ten) + "</td><td>" + E(r.vung) + "</td><td>" + E(r.tinh) + (r.high ? " ★" : "") + "</td><td>" + E(r.nppTen || r.npp) + '</td><td class="n">' + nd(r.soDiem) + '</td><td class="n">' + nd(r.buoi) + '</td><td class="n">' + nd(r.thung) + '</td><td class="n">' + nd(r.buoiDat) + '</td><td class="n">' + nf(r.vatDung) + '</td><td class="n">' + nf(r.base) + '</td><td class="n">' + nf(r.kpi) + '</td><td class="n"><b>' + nf(r.total) + "</b></td></tr>"; }).join("") +
      '<tr class="tot"><td colspan="4">Tổng</td><td class="n">' + nd(tt.soDiem) + '</td><td class="n">' + nd(tt.buoi) + '</td><td class="n">' + nd(tt.thung) + '</td><td class="n">' + nd(tt.buoiDat) + '</td><td class="n">' + nf(tt.vatDung) + '</td><td class="n">' + nf(tt.base) + '</td><td class="n">' + nf(tt.kpi) + '</td><td class="n">' + nf(tt.total) + "</td></tr></tbody></table></div>";
    var t2 = '<h4 style="margin:12px 0 4px">Theo vùng</h4><div class="tw"><table class="kt">' + th([["Vùng"], ["PG", 1], ["Điểm bán", 1], ["Số buổi", 1], ["Vật dụng (đ)", 1], ["Lương buổi (đ)", 1], ["Thưởng KPI (đ)", 1], ["Tổng (đ)", 1]]) + "<tbody>" + byV.map(function (r) { return "<tr><td>" + E(r.key) + '</td><td class="n">' + nd(r.pg) + '</td><td class="n">' + nd(r.soDiem) + '</td><td class="n">' + nd(r.buoi) + '</td><td class="n">' + nf(r.vatDung) + '</td><td class="n">' + nf(r.base) + '</td><td class="n">' + nf(r.kpi) + '</td><td class="n">' + nf(r.total) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    var t3 = '<details class="dt"><summary>Chi tiết từng buổi (để kiểm tra thưởng KPI)</summary><div class="pgt"><table class="kt" style="min-width:700px">' + th([["Tên PG"], ["Ngày"], ["Điểm bán"], ["Số buổi", 1], ["Thùng/buổi", 1], ["Đạt KPI"], ["Thưởng (đ)", 1]]) + "<tbody>" + res.rows.map(function (r) { return r.ss.map(function (x) { return "<tr><td>" + E(r.ten) + '</td><td style="white-space:nowrap">' + E(C.dateVn(x.ngay)) + "</td><td>" + E(x.diemTen || x.diem) + '</td><td class="n">' + nd(x.buoi) + '</td><td class="n">' + nd(x.thung) + "</td><td>" + (x.dat ? '<span class="ok">✓ đạt</span>' : "—") + '</td><td class="n">' + nf(x.kpi) + "</td></tr>"; }).join(""); }).join("") + "</tbody></table></div></details>";
    h += resCard("Lương PG sampling tháng " + S.month, warnHtml(res.warnings) + '<p class="nt">★ = khu vực mức cao. Tổng = Vật dụng (' + nf(cfg.vatDung) + " đ × số điểm bán PG làm trong tháng) + Lương buổi + Thưởng KPI (buổi đạt từ " + nd(cfg.kpiMin) + " thùng: " + nf(cfg.kpiRate) + ' đ × toàn bộ thùng của buổi).</p><div class="fl"><button id="m7x">⬇ Xuất Excel</button></div>' + t + t2 + t3);
    return h + pgEditor() + upload("m7f", "File PG tháng " + S.month + " theo mẫu: Tên PG | Miền | Vùng | Tỉnh | Mã NPP | Tên NPP | Mã điểm bán | Tên điểm bán | Ngày | Số buổi | HTS | STC cam | STC Berry | Opao | Yogurt | ADCA Yougurt | ADCA Dâu", true) + (S.stage ? stageHtml("Xem trước file PG", S.stage.rows.length, S.stage.errors, "Lưu danh sách PG tháng " + S.month) : "") + pgCfgCard();
  }
  function vpCfgCard() {
    var c = S.cfg.vp;
    return '<div class="card"><h3 style="margin:0 0 6px">Cấu hình vật phẩm' + (S.defVp ? ' <span class="nt">(đang dùng mặc định, chưa lưu cho tháng ' + E(S.month) + ")</span>" : "") + '</h3><div class="fl"><label>Tên ngành hàng vật phẩm trong BC 2.2<br><input class="w" style="width:260px" id="m7ng" value="' + E(c.nganh) + '"></label></div><div class="tw"><table class="kt" id="m7vg">' + th([["Nhóm vật phẩm"], ["Từ khóa trong tên sản phẩm (phân tách ;)"], ["Đơn giá (đ)", 1], [""]]) + "<tbody>" +
      c.groups.map(function (g, i) { return '<tr data-i="' + i + '"><td><input data-g="ten" value="' + E(g.ten) + '"></td><td><input class="w" style="width:260px" data-g="tuKhoa" value="' + E(g.tuKhoa) + '"></td><td><input type="number" min="0" step="any" data-g="gia" value="' + g.gia + '"></td><td><button class="m7gx" data-i="' + i + '">✕</button></td></tr>'; }).join("") + '</tbody></table></div><div class="fl" style="margin-top:8px"><button id="m7gadd">+ Thêm nhóm</button><button id="m7save" class="pri">Lưu cấu hình</button>' + (S.dirty ? '<span class="nt">Có thay đổi chưa lưu.</span>' : "") + "</div></div>";
  }
  function viewVp() {
    var d = S.data, cfg = d.vpcfg || C.DEFAULT_VP, h = vpCfgCard() + '<div class="card"><div class="fl"><button id="m7u22" class="pri">Dùng BC 2.2 đã tải ở Quản lý dữ liệu</button><span class="nt">Không cần tải lại file; hoặc chọn file khác bên dưới.</span></div></div>' + upload("m7f", "BC 2.2 Sell-Out (file cả tháng; lưu tất cả tháng có trong file, thay dữ liệu cũ của các tháng đó)", false) + (S.stage ? stageHtml("Xem trước BC 2.2 — dòng vật phẩm khuyến mãi", S.stage.rows.length, S.stage.errors, "Lưu vật phẩm KM (" + S.stage.months.join(", ") + ")") : "");
    var res = C.calcVp(cfg, d.vp), tt = res.total, gs = res.groups; S._res = { vp: res };
    h += '<div class="kp"><div class="k"><span>Tổng giá trị VPKM</span><b>' + nf(tt.value) + ' đ</b></div>' + gs.map(function (g) { return '<div class="k"><span>' + E(g.ten) + " × " + nf(g.gia) + 'đ</span><b>' + nd(tt.qty[g.ten] || 0) + "</b></div>"; }).join("") + "</div>";
    var t = '<div class="tw"><table class="kt">' + th([["Miền"], ["Vùng"], ["NPP"]].concat(gs.map(function (g) { return [g.ten, 1]; })).concat([["Giá trị (đ)", 1]])) + "<tbody>" + res.rows.map(function (r) { return "<tr><td>" + E(r.mien) + "</td><td>" + E(r.vung) + "</td><td>" + E(r.npp) + "</td>" + gs.map(function (g) { return '<td class="n">' + nd(r.qty[g.ten] || 0) + "</td>"; }).join("") + '<td class="n">' + nf(r.value) + "</td></tr>"; }).join("") + '<tr class="tot"><td colspan="3">Tổng</td>' + gs.map(function (g) { return '<td class="n">' + nd(tt.qty[g.ten] || 0) + "</td>"; }).join("") + '<td class="n">' + nf(tt.value) + "</td></tr></tbody></table></div>";
    return h + resCard("VPKM cho khách hàng tháng " + S.month, (d.vp.length ? "" : '<div class="warn">Chưa có dữ liệu BC 2.2 cho tháng ' + E(S.month) + ". Tải file BC 2.2 ở trên.</div>") + warnHtml(res.warnings) + '<div class="fl"><button id="m7x">⬇ Xuất Excel</button></div>' + t);
  }
  /* ---------- Sampling (điểm bán / tập trung) ---------- */
  function sbLines(t) {
    var L = S.cfg.sb[t] || (S.cfg.sb[t] = []);
    return '<div class="tw"><table class="kt">' + th([["Mã SKU"], ["Đơn vị"], ["SL / buổi", 1], [""]]) + "<tbody>" + L.map(function (l, i) {
      var nm = ""; for (var j = 0; j < S.gia.length; j++) if (S.gia[j].sku === l.sku) { nm = S.gia[j].name || ""; break; }
      return '<tr data-st="' + t + '" data-si="' + i + '"><td><input class="w" list="m7sku" data-sf="sku" value="' + E(l.sku) + '" placeholder="Mã SKU"><div class="nt">' + E(nm) + '</div></td><td><select data-sf="unit"><option value="thung"' + (l.unit !== "le" ? " selected" : "") + '>Thùng</option><option value="le"' + (l.unit === "le" ? " selected" : "") + '>Lẻ</option></select></td><td><input type="number" min="0" step="any" data-sf="sl" value="' + (l.sl != null ? l.sl : 0) + '"></td><td><button class="m7sx" data-st="' + t + '" data-si="' + i + '">✕</button></td></tr>';
    }).join("") + '</tbody></table></div><div class="fl" style="margin-top:6px"><button class="m7sa" data-st="' + t + '">+ Thêm sản phẩm</button></div>';
  }
  function sbCfgCard() {
    var c = S.cfg.sb;
    return '<details class="card"' + (S.defSb || S.dirty || S.cfgOpen ? " open" : "") + '><summary><b>Cấu hình Sampling tháng ' + E(S.month) + "</b>" + (S.defSb ? ' <span class="nt">(đang dùng mặc định, chưa lưu)</span>' : "") + '</summary>' +
      '<div class="fl" style="margin-top:10px"><label>Số giờ tối thiểu / buổi (giờ chụp ảnh cuối − đầu)<br><input type="number" min="0" step="any" data-sc="gioMin" value="' + (c.gioMin == null ? 2 : c.gioMin) + '"></label><label>Doanh số tối thiểu / buổi (đ, phải lớn hơn)<br><input type="number" min="0" step="any" style="width:130px" data-sc="dsMin" value="' + (c.dsMin || 0) + '"></label></div>' +
      '<h4 style="margin:10px 0 4px">Nhóm sản phẩm hàng bán (BC 2.2) — từ khóa trong tên sản phẩm, phân tách bằng ;</h4><div class="tw"><table class="kt">' + th([["Nhóm"], ["Từ khóa"], [""]]) + "<tbody>" + (c.groups || []).map(function (g, i) { return '<tr data-sgi="' + i + '"><td><input data-sg="ten" value="' + E(g.ten) + '"></td><td><input class="w" style="width:260px" data-sg="tuKhoa" value="' + E(g.tuKhoa) + '"></td><td><button class="m7sgx" data-sgi="' + i + '">✕</button></td></tr>'; }).join("") + '</tbody></table></div><div class="fl" style="margin-top:6px"><button id="m7sga">+ Thêm nhóm</button></div>' +
      '<h4 style="margin:10px 0 4px">Hàng mẫu mỗi buổi — Sampling điểm bán</h4>' + sbLines("dd") + '<h4 style="margin:10px 0 4px">Hàng mẫu mỗi buổi — Sampling tập trung</h4>' + sbLines("tt") + skuList() +
      '<div class="fl" style="margin-top:8px"><button id="m7sbcp">Sao chép từ tháng ' + E(prevMonth(S.month)) + '</button><button id="m7sbsave" class="pri">Lưu cấu hình</button>' + (S.dirty ? '<span class="nt">Có thay đổi chưa lưu — kết quả bên dưới vẫn là số đã lưu.</span>' : "") + '</div><p class="nt">Giá hàng mẫu tra theo NPP của buổi + SKU + ngày hiệu lực trong Bảng giá; thiếu giá thì cảnh báo và tính 0.</p></details>';
  }
  function viewSb() {
    var d = S.data, rows = S.sbRows || [], cfgSaved = d.sbcfg || C.DEFAULT_SB, res = C.calcSb(cfgSaved, rows, opts()), tt = res.total, gn = (cfgSaved.groups || []).map(function (g) { return g.ten; }).concat(["Khác"]);
    S._res = { sb: res, gn: gn };
    var h = sbCfgCard() + '<div class="card"><h3 style="margin:0 0 6px">Dữ liệu buổi Sampling</h3><p class="nt">Bước 1: tải file Check-in (buổi, điểm bán, giờ chụp). Bước 2: tải BC 2.2 (cả tháng) để lấy hàng bán và doanh số đúng KH + ngày của từng buổi. Sau đó bấm Lưu danh sách buổi.</p><div class="fl"><label>1. File Check-in<br><input type="file" id="m7fc" accept=".xlsx,.xls,.xlsb,.csv"></label><label>2. BC 2.2<br><input type="file" id="m7f22" accept=".xlsx,.xls,.xlsb,.csv"></label><button id="m7sb22s">2. Dùng BC 2.2 đã tải ở Quản lý dữ liệu</button><button id="m7sbrows" class="pri"' + (S.sbDirty && rows.length ? "" : " disabled") + '>Lưu danh sách buổi</button></div>' + (S.sbMsg ? '<div class="nt">' + S.sbMsg + "</div>" : "") + (S.sbDirty ? '<div class="nt">Có thay đổi chưa lưu.</div>' : "") + "</div>";
    h += '<div class="kp"><div class="k"><span>Ngân sách Sampling (hàng mẫu buổi đạt)</span><b>' + nf(tt.hm) + ' đ</b></div><div class="k"><span>Buổi đạt / tổng buổi</span><b>' + tt.dat + " / " + tt.buoi + '</b></div><div class="k"><span>Doanh số các buổi (BC 2.2)</span><b>' + nf(tt.ds) + " đ</b></div></div>";
    var lvl = S.level === "mien" || S.level === "vung" || S.level === "npp" ? S.level : "vung", key = lvl === "npp" ? "nppTen" : lvl;
    var by = C.groupBy(res.rows.map(function (r) { return { mien: r.mien, vung: r.vung, nppTen: (r.npp ? r.npp + " - " : "") + r.nppTen, buoi: 1, dat: r.dat, ds: r.ds, hm: r.hm }; }), key, ["buoi", "dat", "ds", "hm"]);
    var seg = '<div class="fl"><label>Xem theo<br><select id="m7lv">' + [["mien", "Miền"], ["vung", "Vùng"], ["npp", "NPP"]].map(function (x) { return '<option value="' + x[0] + '"' + (lvl === x[0] ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + '</select></label><button id="m7x">⬇ Xuất Excel</button></div>';
    var t1 = '<div class="tw"><table class="kt">' + th([[lvl === "mien" ? "Miền" : lvl === "vung" ? "Vùng" : "NPP"], ["Số buổi", 1], ["Buổi đạt", 1], ["Doanh số (đ)", 1], ["Hàng mẫu (đ)", 1]]) + "<tbody>" + by.map(function (r) { return "<tr><td>" + E(r.key) + '</td><td class="n">' + nd(r.buoi) + '</td><td class="n">' + nd(r.dat) + '</td><td class="n">' + nf(r.ds) + '</td><td class="n">' + nf(r.hm) + "</td></tr>"; }).join("") + '<tr class="tot"><td>Tổng</td><td class="n">' + tt.buoi + '</td><td class="n">' + tt.dat + '</td><td class="n">' + nf(tt.ds) + '</td><td class="n">' + nf(tt.hm) + "</td></tr></tbody></table></div>";
    var t2 = '<h4 style="margin:12px 0 4px">Hàng mẫu theo sản phẩm (buổi đạt)</h4><div class="tw"><table class="kt">' + th([["Loại hình"], ["Mã SKU"], ["Sản phẩm"], ["Đơn vị"], ["Số lượng", 1], ["Giá trị (đ)", 1]]) + "<tbody>" + res.bySku.map(function (l) { return "<tr><td>" + (l.loai === "tt" ? "Tập trung" : "Điểm bán") + "</td><td>" + E(l.sku) + "</td><td>" + E(l.name) + "</td><td>" + (l.unit === "le" ? "Lẻ" : "Thùng") + '</td><td class="n">' + nd(l.qty) + '</td><td class="n">' + nf(l.value) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    var shown = res.rows.slice().sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : 0; });
    var t3 = '<h4 style="margin:12px 0 4px">Chi tiết từng buổi (' + shown.length + ' buổi — khung cuộn, tải Excel để xem đủ)</h4><div class="pgt" style="max-height:520px"><table class="kt" style="min-width:1300px">' + th([["Ngày"], ["Loại hình"], ["Miền"], ["Vùng"], ["NPP"], ["Mã điểm bán"], ["Tên điểm bán"], ["Vào"], ["Ra"], ["Giờ", 1]].concat(gn.map(function (g) { return [g + " (thùng)", 1]; })).concat([["Doanh số (đ)", 1], ["Kết quả"], ["Hàng mẫu (đ)", 1]])) + "<tbody>" + shown.map(function (r) {
      return "<tr><td style=\"white-space:nowrap\">" + E(C.dateVn(r.ngay)) + "</td><td>" + (r.loai === "tt" ? "Tập trung" : "Điểm bán") + "</td><td>" + E(r.mien) + "</td><td>" + E(r.vung) + "</td><td>" + E(r.nppTen || r.npp) + "</td><td>" + E(r.diem) + "</td><td>" + E(r.diemTen) + "</td><td>" + E(r.vao) + "</td><td>" + E(r.ra) + '</td><td class="n">' + nd(r.gio) + "</td>" + gn.map(function (g) { return '<td class="n">' + nd((r.g || {})[g] || 0) + "</td>"; }).join("") + '<td class="n">' + nf(r.ds) + "</td><td>" + (r.dat ? '<span class="ok">✓ đạt</span>' : '<span class="nt">' + E(r.why) + "</span>") + '</td><td class="n">' + nf(r.hm) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return h + resCard("Chương trình Sampling tháng " + S.month, (rows.length ? "" : '<div class="warn">Chưa có danh sách buổi Sampling cho tháng ' + E(S.month) + ". Tải file Check-in và BC 2.2 ở trên.</div>") + warnHtml(res.warnings) + seg + t1 + t2 + t3);
  }
  function sbWanted(rows) { var w = {}; rows.forEach(function (b) { w[C.norm(b.diem) + "|" + b.ngay] = 1; }); return w; }
  function readSheets(f) {
    return f.arrayBuffer().then(function (b) { var wb = XLSX.read(b, { type: "array", cellDates: true }); return wb.SheetNames.map(function (n) { return { name: n, aoa: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: "" }) }; }); });
  }
  /* BC 2.2 đã tải ở Quản lý dữ liệu (File doanh số sell-out): dùng lại, không phải tải lần nữa */
  function stored22() { return window.M3FILES ? window.M3FILES.get("fso") : Promise.resolve(null); }
  function stageVp(aoa, name, auto) {
    var r = C.parseSellOutAoa(aoa, S.cfg.vp), ms = {}; r.rows.forEach(function (x) { ms[x.month] = 1; });
    if (auto && !r.rows.length) return false; S.stage = { kind: "vp", rows: r.rows, errors: r.errors, months: Object.keys(ms).sort(), src: name }; return true;
  }
  function useStored22(auto) {
    return stored22().then(function (f) {
      if (!f) { if (!auto) { S.err = "Chưa có BC 2.2 ở Quản lý dữ liệu (mục Dữ liệu trưng bày → File doanh số). Tải file đó một lần là dùng được cho mọi màn."; render(); } return; }
      S.busy = ""; if (stageVp(f.rows, f.name, auto)) { S.flash = "Đã lấy BC 2.2 từ Quản lý dữ liệu: " + f.name + ". Kiểm tra bản xem trước rồi bấm lưu."; } render();
    });
  }
  function onSbFile(f, which) {
    if (!f) return; S.err = ""; S.flash = ""; S.busy = "Đang đọc file " + f.name + "..."; render();
    readSheets(f).then(function (sheets) { onSbSheets(sheets, which); }).catch(function (e) { S.busy = ""; S.err = "Không đọc được file: " + e.message; render(); });
  }
  function onSbSheets(sheets, which) {
    try {
      S.busy = "";
      var aoa = sheets[0].aoa, hit = null, firstErr = null;
      for (var q = 0; q < sheets.length && !hit; q++) {
        if (which === "ci") { var pr = C.parseCheckinAoa(sheets[q].aoa, S.month); if (pr.rows.length) hit = { aoa: sheets[q].aoa, pr: pr }; else if (!firstErr) firstErr = pr; }
        else { var ps = C.parseSampling22(sheets[q].aoa, S.cfg.sb.groups, sbWanted(S.sbRows || [])); if (ps.errors.length === 0 || Object.keys(ps.sales).length) hit = { aoa: sheets[q].aoa, ps: ps }; else if (!firstErr) firstErr = ps; }
      }
      if (hit) aoa = hit.aoa;
      if (which === "ci") {
        var r = hit ? hit.pr : firstErr; if (r.errors.length && !r.rows.length) { S.err = r.errors[0].msg + (sheets.length > 1 ? " (đã thử " + sheets.length + " sheet trong file)" : ""); render(); return; }
        var old = {}; (S.sbRows || []).forEach(function (b) { old[C.norm(b.diem || b.diemTen) + "|" + b.ngay] = b; });
        r.rows.forEach(function (b) { var o = old[C.norm(b.diem || b.diemTen) + "|" + b.ngay]; if (o && o.k22) { b.k22 = 1; b.ds = o.ds; b.g = o.g; } });
        S.sbRows = r.rows; S.sbDirty = true;
        S.sbMsg = "Đọc được <b>" + r.rows.length + "</b> buổi (" + r.rows.filter(function (x) { return x.loai === "dd"; }).length + " điểm bán, " + r.rows.filter(function (x) { return x.loai === "tt"; }).length + " tập trung)" + (r.ignored ? "; bỏ " + r.ignored + " ảnh ngoài tháng " + E(S.month) : "") + (r.errors.length ? "; <b style=\"color:var(--r)\">" + r.errors.length + " dòng lỗi</b> (dòng " + r.errors[0].line + ": " + E(r.errors[0].msg) + ")" : "") + ". Tiếp theo tải BC 2.2.";
      } else {
        if (!(S.sbRows || []).length) { S.err = "Tải file Check-in trước (cần danh sách buổi để ghép BC 2.2)."; render(); return; }
        var s = hit ? hit.ps : firstErr; if (s.errors.length && !Object.keys(s.sales).length) { S.err = s.errors[0].msg; render(); return; }
        var n = C.attachSales(S.sbRows, s.sales); S.sbDirty = true;
        S.sbMsg = "BC 2.2: ghép được <b>" + n + " / " + S.sbRows.length + "</b> buổi có hàng bán" + (s.extra ? "; có " + s.extra + " KH kênh Sampling có đơn nhưng không nằm trong file Check-in (không tính)" : "") + (s.errors.length ? "; " + s.errors.length + " dòng lỗi" : "") + ". Buổi không ghép được (Sampling tập trung ở chợ chưa có mã KH, hoặc không có đơn) sẽ không đạt.";
      }
      render();
    } catch (e) { S.busy = ""; S.err = "Không đọc được file: " + e.message; render(); }
  }
  function render() {
    var k = KINDS[S.kind], h = '<div class="card"><h2 style="margin-top:0">' + E(k.t) + "</h2><p class=\"nt\">" + E(k.d) + "</p>" +
      '<div class="fl"><label>Tháng<br><input type="month" id="m7m" value="' + E(S.month || curM()) + '"></label><button id="m7r">↻ Tải lại</button></div>' + (S.busy ? '<p class="nt"><span class="sp2"></span>' + E(S.busy) + "</p>" : "") +
      (S.err ? '<div class="warn" style="color:var(--r)">' + E(S.err) + "</div>" : "") + (S.flash ? '<div class="nt" style="color:#1a7f4b" id="m7fl">' + E(S.flash) + "</div>" : "") + "</div>";
    if (S.data && !S.busy) h += S.kind === "hm" ? viewHm() : S.kind === "sp" ? viewSp() : S.kind === "pg" ? viewPg() : S.kind === "sb" ? viewSb() : viewVp();
    sec.innerHTML = h;
  }

  /* ---------- Sự kiện ---------- */
  function setPath(o, p, v) { var a = p.split("."), i; for (i = 0; i < a.length - 1; i++) o = o[a[i]] = o[a[i]] || {}; o[a[a.length - 1]] = v; }
  sec.addEventListener("input", function (e) {
    var t = e.target, row = t.closest("tr[data-i]"), L;
    if (t.dataset.f && row) { L = S.cfg[S.kind].lines[+row.dataset.i]; setPath(L, t.dataset.f, t.type === "number" ? Number(t.value || 0) : t.value); S.dirty = true; }
    else if (t.dataset.m && t.dataset.r !== undefined) { var R = S.pgRows[+t.dataset.r], f = t.dataset.m; R[f] = t.type === "number" ? (t.value === "" ? 0 : Number(t.value)) : t.value; var c = q('[data-tot="' + t.dataset.r + '"]', sec); if (c) c.innerHTML = "<b>" + nd(C.pgThung(R)) + "</b>"; var dk = q('[data-dat="' + t.dataset.r + '"]', sec), tv = C.pgThung(R); if (dk) dk.textContent = tv > 0 && tv >= (Number(S.cfg.pg.kpiMin) || 0) - 1e-9 ? "✓" : ""; S.dirtyPe = true; }
    else if (t.dataset.p) { S.cfg.pg[t.dataset.p] = t.dataset.p === "areas" ? t.value.split(";").map(function (x) { return x.trim(); }).filter(Boolean) : Number(t.value || 0); S.dirty = true; }
    else if (t.dataset.g && row) { S.cfg.vp.groups[+row.dataset.i][t.dataset.g] = t.type === "number" ? Number(t.value || 0) : t.value; S.dirty = true; }
    else if (t.dataset.sc) { S.cfg.sb[t.dataset.sc] = Number(t.value || 0); S.dirty = true; }
    else if (t.dataset.sg) { S.cfg.sb.groups[+t.closest("tr").dataset.sgi][t.dataset.sg] = t.value; S.dirty = true; }
    else if (t.dataset.sf) { var sr = t.closest("tr"); setPath(S.cfg.sb[sr.dataset.st][+sr.dataset.si], t.dataset.sf, t.type === "number" ? Number(t.value || 0) : t.value); S.dirty = true; }
    else if (t.id === "m7ng") { S.cfg.vp.nganh = t.value; S.dirty = true; }
  });
  sec.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "m7m") { if (/^\d{4}-\d{2}$/.test(t.value)) { S.month = t.value; S.data = null; load(); } }
    else if (t.id === "m7lv") { S.level = t.value; render(); }
    else if (t.id === "m7pf" || t.id === "m7pv") { (S.pgf = S.pgf || {})[t.dataset.k] = t.value; render(); }
    else if (t.id === "m7f") onFile(t.files && t.files[0]);
    else if (t.id === "m7fc") onSbFile(t.files && t.files[0], "ci");
    else if (t.id === "m7f22") onSbFile(t.files && t.files[0], "22");
    else if (t.dataset.sf === "unit") { var sr = t.closest("tr"); S.cfg.sb[sr.dataset.st][+sr.dataset.si].unit = t.value; S.dirty = true; }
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
    else if (b.id === "m7cp" || b.id === "m7sbcp") copyPrev(kind);
    else if (b.className === "m7sa") { (cf[b.dataset.st] = cf[b.dataset.st] || []).push({ sku: "", unit: "thung", sl: 0 }); S.dirty = true; S.cfgOpen = true; render(); }
    else if (b.className === "m7sx") { cf[b.dataset.st].splice(+b.dataset.si, 1); S.dirty = true; S.cfgOpen = true; render(); }
    else if (b.id === "m7sga") { cf.groups.push({ ten: "", tuKhoa: "" }); S.dirty = true; S.cfgOpen = true; render(); }
    else if (b.className === "m7sgx") { cf.groups.splice(+b.dataset.sgi, 1); S.dirty = true; S.cfgOpen = true; render(); }
    else if (b.id === "m7sbsave") { S.cfgOpen = true; save("sbcfg", [{ gioMin: cf.gioMin, dsMin: cf.dsMin, groups: cf.groups.filter(function (g) { return String(g.ten || "").trim(); }), dd: (cf.dd || []).filter(function (l) { return String(l.sku || "").trim(); }), tt: (cf.tt || []).filter(function (l) { return String(l.sku || "").trim(); }) }]); }
    else if (b.id === "m7sbrows") { var rr = (S.sbRows || []).map(function (x) { var o = Object.assign({}, x); delete o.line; return o; }); if (!rr.length) { S.err = "Chưa có buổi nào để lưu."; render(); return; } save("sb", rr); }
    else if (b.id === "m7gadd") { S.cfg.vp.groups.push({ ten: "", tuKhoa: "", gia: 0 }); S.dirty = true; render(); }
    else if (b.className === "m7gx") { S.cfg.vp.groups.splice(+b.dataset.i, 1); S.dirty = true; render(); }
    else if (b.id === "m7save") { S.cfgOpen = true;
      if (kind === "hm" || kind === "sp") save(kind === "hm" ? "hmcfg" : "spcfg", [{ lines: cf.lines.filter(function (l) { return String(l.sku || "").trim(); }) }]);
      else if (kind === "pg") save("pgcfg", [cf]); else save("vpcfg", [cf]);
    }
    else if (b.id === "m7padd") { S.pgf = { ten: "", vung: "" }; S.pgRows.push({ _new: 1, ngay: "", ma: "", ten: "", mien: "", vung: "", npp: "", nppTen: "", diem: "", diemTen: "", tinh: "", buoi: 1, thung: 0, hts: 0, stcCam: 0, stcBerry: 0, opao: 0, yogurt: 0, adcaYo: 0, adcaDau: 0 }); render(); var sc = q("#m7pe .pgt"); if (sc) sc.scrollTop = sc.scrollHeight; }
    else if (b.className === "m7px") { S.pgRows.splice(+b.dataset.i, 1); render(); }
    else if (b.id === "m7psave") { var okRows = S.pgRows.filter(function (r) { return r.ma || r.ten; }); if (okRows.length !== S.pgRows.length) { S.err = "Mỗi dòng cần Tên PG."; render(); return; } if (!okRows.length) { S.err = "Chưa có dòng nào để lưu."; render(); return; } save("pg", okRows.map(function (r) { var o = Object.assign({}, r); delete o.line; delete o._new; o.ngay = C.dateIso(o.ngay); return o; })); }
    else if (b.id === "m7u22") { S.err = ""; S.busy = "Đang đọc BC 2.2..."; render(); useStored22(false); }
    else if (b.id === "m7sb22s") { S.err = ""; if (!(S.sbRows || []).length) { S.err = "Tải file Check-in trước (cần danh sách buổi để ghép BC 2.2)."; render(); return; } S.busy = "Đang đọc BC 2.2..."; render(); stored22().then(function (f) { if (!f) { S.busy = ""; S.err = "Chưa có BC 2.2 ở Quản lý dữ liệu (File doanh số)."; render(); return; } onSbSheets([{ name: "", aoa: f.rows }], "22"); }); }
    else if (b.id === "m7sno") { S.stage = null; render(); }
    else if (b.id === "m7sok" && S.stage) {
      var st = S.stage, items = st.rows.map(function (x) { var o = Object.assign({}, x); delete o.line; return o; });
      if (st.kind === "vp") { S.stage = null; save("vp", items); } else { S.stage = null; save(st.kind, items); }
    }
    else if (b.id === "m7tpl") {
      if (kind === "hm") xl([["Dinh bien", [["Miền", "Vùng", "Mã NPP", "Tên NPP", "SM", "PSS", "ASM", "RSM"], ["Miền Tây", "Tây 1", "WWG_GT_001", "NPP ví dụ", 5, 1, "", ""], ["Miền Tây", "Tây 1", "", "", "", "", 1, 1]]]], "Mau_dinh_bien_nhan_su");
      else xl([["PG", [["Tên PG", "Miền", "Vùng", "Tỉnh", "Mã NPP", "Tên NPP", "Mã điểm bán (ghi theo DMS)", "Tên điểm bán thực hiện sampling", "Ngày", "Số buổi", "HTS", "STC cam", "STC Berry", "Opao", "Yogurt", "ADCA Yougurt", "ADCA Dâu"], ["NGUYỄN VĂN A", "MIỀN TÂY 1", "TÂY NAM BỘ 1", "CẦN THƠ", "WWG_GT_001", "NPP VÍ DỤ - CẦN THƠ", "CTH000001", "Tạp hóa B", "2026-12-03", 1, 1, 0, 1, 0, 1, 1, 0]]]], "Mau_PG_sampling");
    }
    else if (b.id === "m7x") exportXl();
  });
  function exportXl() {
    var r = S._res || {}, nm = "M7_" + S.kind + "_" + S.month;
    if (r.hm) { var g = C.groupHm(r.hm, "npp"); xl([["Theo NPP", [["Miền", "Vùng", "NPP", "SM", "PSS", "ASM", "RSM", "Giá trị"]].concat(g.map(function (x) { return [x.mien, x.vung, x.npp, x.heads.sm, x.heads.pss, x.heads.asm, x.heads.rsm, x.value]; }))], ["Theo sản phẩm", [["SKU", "Sản phẩm", "Đơn vị", "SL", "Giá trị"]].concat(r.hm.lines.map(function (l) { return [l.sku, l.name, l.unit === "le" ? "Lẻ" : "Thùng", l.qty, l.value]; }))]], nm); }
    else if (r.sp) xl([["Sampling", [["SKU", "Sản phẩm", "Đơn vị", "SL", "Giá NPP", "Giá trị", "Ghi chú"]].concat(r.sp.lines.map(function (l) { return [l.sku, l.name, l.unit === "le" ? "Lẻ" : "Thùng", l.qty, l.price, l.value, l.note]; }))]], nm);
    else if (r.pg) xl([["PG", [["Tên PG", "Miền", "Vùng", "Tỉnh", "Mã NPP", "Tên NPP", "Số điểm bán", "Số buổi", "Tổng thùng", "Buổi đạt KPI", "Thùng tính thưởng", "Chi phí vật dụng", "Lương buổi", "Thưởng KPI", "Tổng"]].concat(r.pg.rows.map(function (x) { return [x.ten, x.mien, x.vung, x.tinh, x.npp, x.nppTen, x.soDiem, x.buoi, x.thung, x.buoiDat, x.thungDat, x.vatDung, x.base, x.kpi, x.total]; }))], ["Theo vùng", [["Vùng", "PG", "Điểm bán", "Số buổi", "Vật dụng", "Lương buổi", "Thưởng KPI", "Tổng"]].concat(r.byV.map(function (x) { return [x.key, x.pg, x.soDiem, x.buoi, x.vatDung, x.base, x.kpi, x.total]; }))], ["Chi tiết buổi", [["Tên PG", "Ngày", "Mã điểm bán", "Tên điểm bán", "Số buổi", "Thùng/buổi", "Đạt KPI", "Thưởng KPI"]].concat([].concat.apply([], r.pg.rows.map(function (g) { return g.ss.map(function (x) { return [g.ten, C.dateVn(x.ngay), x.diem, x.diemTen, x.buoi, x.thung, x.dat ? "Đạt" : "", x.kpi]; }); })))]], nm);
    else if (r.sb) { var gn = r.gn, by = C.groupBy(r.sb.rows.map(function (x) { return { vung: x.vung, buoi: 1, dat: x.dat, ds: x.ds, hm: x.hm }; }), "vung", ["buoi", "dat", "ds", "hm"]);
      xl([["Theo vùng", [["Vùng", "Số buổi", "Buổi đạt", "Doanh số", "Hàng mẫu"]].concat(by.map(function (x) { return [x.key, x.buoi, x.dat, x.ds, x.hm]; }))], ["Theo sản phẩm", [["Loại hình", "SKU", "Sản phẩm", "Đơn vị", "SL", "Giá trị"]].concat(r.sb.bySku.map(function (l) { return [l.loai === "tt" ? "Tập trung" : "Điểm bán", l.sku, l.name, l.unit === "le" ? "Lẻ" : "Thùng", l.qty, l.value]; }))],
        ["Chi tiết buổi", [["Ngày", "Loại hình", "Miền", "Vùng", "Mã NPP", "Tên NPP", "Mã điểm bán", "Tên điểm bán", "Vào", "Ra", "Giờ"].concat(gn.map(function (g) { return g + " (thùng)"; })).concat(["Doanh số", "Kết quả", "Lý do", "Hàng mẫu"])].concat(r.sb.rows.map(function (x) { return [C.dateVn(x.ngay), x.loai === "tt" ? "Tập trung" : "Điểm bán", x.mien, x.vung, x.npp, x.nppTen, x.diem, x.diemTen, x.vao, x.ra, x.gio].concat(gn.map(function (g) { return (x.g || {})[g] || 0; })).concat([x.ds, x.dat ? "Đạt" : "Không đạt", x.why, x.hm]); }))]], nm); }
    else if (r.vp) { var gs = r.vp.groups, hd = ["Miền", "Vùng", "NPP"].concat(gs.map(function (x) { return x.ten; })).concat(["Giá trị"]); xl([["VPKM", [hd].concat(r.vp.rows.map(function (x) { return [x.mien, x.vung, x.npp].concat(gs.map(function (y) { return x.qty[y.ten] || 0; })).concat([x.value]); }))]], nm); }
  }
  window.M7 = { show: show, hide: hide, state: S };
})();
