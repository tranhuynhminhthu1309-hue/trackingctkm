/* ===== M9 · Lũy kế các tháng · Tỷ trọng nhóm hàng · Tỷ lệ CTKM (khối dùng chung cuối các tab) =====
 * Chỉ ĐỌC kết quả từng tháng do m6-budget.js (M6X) tính; không đổi công thức. Chỉ admin (ngân sách duyệt là số nhạy cảm).
 * Tải sau m6-budget.js, trước m5-nav.js. Logic thuần ở m9-calc.js (M9CALC). */
(function () {
  "use strict";
  if (typeof document === "undefined" || !window.M9CALC) return;
  var Cc = window.M9CALC, main = document.querySelector("main") || document.body;
  var q = function (s, r) { return (r || document).querySelector(s); };
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var nf = function (n) { return n === null || n === undefined ? "–" : Math.round(Number(n)).toLocaleString("vi-VN"); };
  var pc = function (x) { return x === null || x === undefined ? "–" : (Math.round(x * 1000) / 10).toLocaleString("vi-VN") + "%"; };
  var S = { scope: "", from: "", to: "", busy: "", err: "", data: null, months: [], ok: null };
  var css = document.createElement("style");
  css.textContent = "#m9{margin-top:14px}#m9 .fl{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:8px 0}#m9 .fl label{display:block;font-size:12.5px;color:var(--mute)}#m9 select{font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}" +
    "#m9 .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:10px 0}#m9 .kp .k{border:1px solid var(--line);border-radius:10px;padding:10px 12px}#m9 .kp .k span{display:block;font-size:12.5px;color:var(--mute)}#m9 .kp .k b{font-size:18px}#m9 .kp .k small{display:block;color:var(--mute);font-size:12px}" +
    "#m9 .tw{overflow-x:auto}#m9 table.kt th.n,#m9 table.kt td.n{text-align:right;white-space:nowrap}#m9 .mt{height:6px;border-radius:3px;background:var(--line);margin-top:3px;min-width:80px;overflow:hidden}#m9 .mt i{display:block;height:100%;background:var(--acc)}#m9 .mt.c i{background:#a35b00}#m9 .nt{font-size:12.5px;color:var(--mute);margin:3px 0}#m9 h4{margin:14px 0 4px}";
  document.head.appendChild(css);
  var sec = document.createElement("section"); sec.id = "m9"; sec.hidden = true; main.appendChild(sec);

  function bar(v, mx, cls) { return '<div class="mt ' + (cls || "") + '"><i style="width:' + (mx > 0 && v > 0 ? Math.min(100, Math.round(v / mx * 100)) : 0) + '%"></i></div>'; }
  function render() {
    var sc = Cc.SCOPES[S.scope]; if (!sc) { sec.hidden = true; return; }
    var h = '<details class="card" id="m9d"' + (S.open ? " open" : "") + '><summary><b>Lũy kế các tháng · Tỷ trọng nhóm hàng · Tỷ lệ CTKM — ' + E(sc.t) + "</b></summary>";
    var opt = function (v) { return S.months.map(function (m) { return '<option' + (m === v ? " selected" : "") + ">" + m + "</option>"; }).join(""); };
    h += '<div class="fl"><label>Từ tháng<br><select id="m9f">' + opt(S.from) + '</select></label><label>Đến tháng<br><select id="m9t">' + opt(S.to) + '</select></label><button id="m9go" class="pri">Tính lũy kế</button>' + (S.data ? '<button id="m9x">⬇ Xuất Excel</button>' : "") + "</div>";
    if (S.busy) h += '<p class="nt">' + E(S.busy) + "</p>"; if (S.err) h += '<div class="warn">' + E(S.err) + "</div>";
    if (!S.data) h += '<p class="nt">Bấm “Tính lũy kế” để đọc số từng tháng (mặc định từ T10/2026 đến tháng mới nhất có dữ liệu). Khi tính, màn hình số suất cũ tạm nạp từng tháng rồi tự trả về tháng đang xem.</p>';
    else {
      var d = S.data, r = d.res;
      h += '<div class="kp"><div class="k"><span>Thực chi lũy kế</span><b>' + nf(r.cumActual) + ' đ</b><small>' + r.nMonths + " tháng có số liệu</small></div>" +
        '<div class="k"><span>Ngân sách duyệt lũy kế</span><b>' + nf(r.cumBudget) + ' đ</b><small>các tháng đã có ngân sách</small></div>' +
        '<div class="k"><span>Tỷ lệ 1 · Thực chi / Ngân sách</span><b>' + pc(r.rUse) + '</b><small>chỉ cộng tháng có đủ cả hai số</small></div>' +
        '<div class="k"><span>Tỷ lệ 2 · Chi phí / Doanh số</span><b>' + pc(r.rDs) + '</b><small>' + (r.rDs === null ? "chưa có doanh số làm cơ sở" : "doanh số " + nf(r.dsSum) + " đ") + "</small></div>" +
        '<div class="k"><span>Tỷ lệ 3 · KH (buổi) đạt / tham gia</span><b>' + pc(r.rKh) + '</b><small>' + (r.rKh === null ? "chương trình này chưa có số KH tham gia" : nf(r.khDat) + " / " + nf(r.khTong)) + "</small></div></div>";
      var mx = Math.max.apply(null, r.rows.map(function (x) { return x.actual || 0; }).concat([0])), mb = Math.max.apply(null, r.rows.map(function (x) { return x.budget || 0; }).concat([0])), mm = Math.max(mx, mb);
      h += '<h4>Theo tháng và lũy kế</h4><div class="tw"><table class="kt"><thead><tr><th>Tháng</th><th class="n">Ngân sách (đ)</th><th class="n">Thực chi (đ)</th><th class="n">Thực chi / NS</th><th class="n">Lũy kế NS (đ)</th><th class="n">Lũy kế thực chi (đ)</th><th class="n">Lũy kế / NS</th><th class="n">Doanh số (đ)</th><th class="n">Chi phí / DS</th><th class="n">Lũy kế CP / DS</th></tr></thead><tbody>' +
        r.rows.map(function (x) { return "<tr><td>" + E(x.month) + (x.note ? '<div class="nt">' + E(x.note) + "</div>" : "") + '</td><td class="n">' + nf(x.budget) + '</td><td class="n">' + nf(x.actual) + bar(x.actual, mm) + '</td><td class="n">' + pc(x.use) + '</td><td class="n">' + nf(x.cumBudget) + '</td><td class="n">' + nf(x.cumActual) + bar(x.cumActual, r.cumActual || 0, "c") + '</td><td class="n">' + pc(x.cumUse) + '</td><td class="n">' + nf(x.ds) + '</td><td class="n">' + pc(x.rDs) + '</td><td class="n">' + pc(x.cumRDs) + "</td></tr>"; }).join("") + "</tbody></table></div>";
      if (r.byGroup.length > 1) h += '<h4>Tỷ trọng theo nhóm ngân sách (lũy kế)</h4><div class="tw"><table class="kt"><thead><tr><th>Nhóm</th><th class="n">Ngân sách (đ)</th><th class="n">Thực chi (đ)</th><th class="n">Thực chi / NS</th><th class="n">Tỷ trọng thực chi</th></tr></thead><tbody>' + r.byGroup.map(function (g) { return "<tr><td>" + E(g.n) + '</td><td class="n">' + nf(g.budget) + '</td><td class="n">' + nf(g.actual) + '</td><td class="n">' + pc(g.use) + '</td><td class="n">' + pc(g.share) + bar(g.share, 1) + "</td></tr>"; }).join("") + "</tbody></table></div>";
      if (r.mix.length) h += '<h4>Tỷ trọng nhóm hàng (lũy kế)</h4><div class="tw"><table class="kt"><thead><tr><th>Nhóm hàng</th><th class="n">Doanh số / sản lượng (' + E(r.mixUnit) + ')</th><th class="n">Tỷ trọng</th><th class="n">Chi phí (đ)</th><th class="n">Tỷ trọng chi phí</th><th class="n">CP / DS</th></tr></thead><tbody>' + r.mix.map(function (g) { return "<tr><td>" + E(g.key) + '</td><td class="n">' + nf(g.ds) + '</td><td class="n">' + pc(g.dsShare) + bar(g.dsShare, 1) + '</td><td class="n">' + nf(g.cost) + '</td><td class="n">' + pc(g.costShare) + '</td><td class="n">' + pc(g.ratio) + "</td></tr>"; }).join("") + "</tbody></table></div>";
      else h += '<p class="nt">Chưa có số liệu theo nhóm hàng cho chương trình này (hoặc tháng chưa tải đủ dữ liệu nguồn).</p>';
      h += '<p class="nt">' + sc.note + "</p>" + (r.missing.length ? '<div class="warn">Tháng chưa có số liệu (không cộng vào lũy kế): ' + E(r.missing.join(", ")) + ".</div>" : "");
    }
    sec.innerHTML = h + "</details>"; sec.hidden = false;
  }
  function run() {
    if (!window.M6X) return; var from = S.from, to = S.to; if (from > to) { S.err = "Tháng bắt đầu phải trước hoặc bằng tháng kết thúc."; render(); return; }
    var ms = Cc.range(from, to), cm = typeof window.curMonth === "function" ? window.curMonth() : null, out = [], sc = S.scope; S.err = ""; S.busy = "Đang đọc số liệu..."; S.open = true; render();
    var chain = Promise.resolve();
    ms.forEach(function (m) { chain = chain.then(function () { S.busy = "Đang đọc số liệu tháng " + m + "..."; render(); return window.M6X.month(m).then(function (r) { out.push(r); }, function () { out.push({ month: m, groups: null }); }); }); });
    chain.then(function () { return cm ? window.M6X.restore(cm) : null; }).then(function () {
      if (S.scope !== sc) return; S.busy = ""; S.data = { res: Cc.build(sc, out) }; render();
    }).catch(function (e) { S.busy = ""; S.err = "Không tính được: " + e.message; render(); });
  }
  function exportXl() {
    var r = S.data.res, sc = Cc.SCOPES[S.scope], wb = XLSX.utils.book_new(), add = function (n, a) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(a), n); };
    add("Theo tháng", [["Tháng", "Ngân sách", "Thực chi", "Thực chi/NS", "Lũy kế NS", "Lũy kế thực chi", "Lũy kế/NS", "Doanh số", "Chi phí/DS", "Lũy kế CP/DS"]].concat(r.rows.map(function (x) { return [x.month, x.budget, x.actual, x.use, x.cumBudget, x.cumActual, x.cumUse, x.ds, x.rDs, x.cumRDs]; })));
    add("Theo nhóm ngân sách", [["Nhóm", "Ngân sách", "Thực chi", "Thực chi/NS", "Tỷ trọng"]].concat(r.byGroup.map(function (g) { return [g.n, g.budget, g.actual, g.use, g.share]; })));
    add("Tỷ trọng nhóm hàng", [["Nhóm hàng", "Doanh số/SL (" + r.mixUnit + ")", "Tỷ trọng", "Chi phí", "Tỷ trọng CP", "CP/DS"]].concat(r.mix.map(function (g) { return [g.key, g.ds, g.dsShare, g.cost, g.costShare, g.ratio]; })));
    XLSX.writeFile(wb, "Luy-ke_" + S.scope + "_" + S.from + "_" + S.to + ".xlsx");
  }
  sec.addEventListener("toggle", function (e) { if (e.target.id === "m9d") S.open = e.target.open; }, true);
  sec.addEventListener("change", function (e) { if (e.target.id === "m9f") S.from = e.target.value; else if (e.target.id === "m9t") S.to = e.target.value; });
  sec.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.id === "m9go") run(); else if (b.id === "m9x") exportXl(); });
  function show(scope) {
    if (!window.M6X || !Cc.SCOPES[scope]) { hide(); return; }
    var changed = S.scope !== scope; S.scope = scope; if (changed) { S.data = null; S.err = ""; S.open = false; }
    window.M6X.ready().then(function (ok) {
      if (S.scope !== scope) return; if (!ok) { sec.hidden = true; return; }
      var ms = window.M6X.months(); S.months = ms.length ? ms : []; if (!S.months.length) { sec.hidden = true; return; }
      var last = S.months[S.months.length - 1]; if (!S.to || S.months.indexOf(S.to) < 0) S.to = last;
      if (!S.from || S.months.indexOf(S.from) < 0) S.from = S.months.indexOf("2026-10") >= 0 ? "2026-10" : S.months[0];
      render();
    });
  }
  function hide() { S.scope = ""; sec.hidden = true; }
  window.M9 = { show: show, hide: hide };
})();
