/* ===== M9 · Biểu đồ lũy kế các tháng · Tỷ trọng nhóm hàng · Tỷ lệ CTKM (đầu mỗi tab) =====
 * Chỉ ĐỌC kết quả từng tháng do m6-budget.js (M6X) tính; không đổi công thức. Chỉ admin (ngân sách duyệt là số nhạy cảm).
 * Tải sau m6-budget.js, trước m5-nav.js. Tính thuần: m9-calc.js; vẽ biểu đồ: m9-charts.js. */
(function () {
  "use strict";
  if (typeof document === "undefined" || !window.M9CALC || !window.M9CHARTS) return;
  var Cc = window.M9CALC, Ch = window.M9CHARTS, main = document.querySelector("main") || document.body;
  var q = function (s, r) { return (r || document).querySelector(s); };
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var nf = function (n) { return n === null || n === undefined ? "–" : Math.round(Number(n)).toLocaleString("vi-VN"); };
  function cacheKey(){return (S.scope==="basic"?"basic|":"")+S.from+"|"+S.to}
  const basicNote="Đường xanh liền lấy thực chi Basic chia cho toàn bộ doanh số Frozen, Sữa và Jelly. Đường cam đứt lấy cùng chi phí chia cho doanh số ba ngành này trên các đơn nhận KM Basic. Mỗi điểm tính riêng một tháng. Hai tỷ lệ phía trên lấy tổng chi phí chia cho tổng doanh số tương ứng trong kỳ.";
  var pc = Ch.pct;
  var S = { scope: "", from: "", to: "", busy: "", err: "", raw: {}, months: [], open: true, tbl: false, running: false, at: null };
  var css = document.createElement("style");
  var tok = "--s1:#2a78d6;--s2:#eb6834;--s3:#1baf7a;--s4:#eda100;--s5:#e87ba4;--s6:#008300;--s7:#6250d6;--s8:#e34948;--so:#9aa5a0", tokD = "--s1:#3987e5;--s2:#d95926;--s3:#199e70;--s4:#c98500;--s5:#d55181;--s6:#0ca30c;--s7:#9085e9;--s8:#e66767;--so:#6b7a74";
  var ser = ""; for (var i = 1; i <= 8; i++) ser += "#m9 .bar.s" + i + "{fill:var(--s" + i + ")}#m9 .ln.s" + i + "{stroke:var(--s" + i + ")}#m9 .pt.s" + i + "{fill:var(--s" + i + ")}#m9 .seg.s" + i + "{stroke:var(--s" + i + ")}#m9 .dot.s" + i + "{background:var(--s" + i + ")}";
  css.textContent = "#m9{" + tok + "}@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) #m9{" + tokD + "}}:root[data-theme=\"dark\"] #m9{" + tokD + "}" + ser +
    "#m9 .seg.so{stroke:var(--so)}#m9 .dot.so{background:var(--so)}#m9{margin:0 0 12px}#m9 details.top>summary{cursor:pointer;font-weight:600;list-style:none;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between}#m9 details.top>summary::-webkit-details-marker{display:none}" +
    "#m9 .ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-weight:400;font-size:12.5px;color:var(--mute)}#m9 select{font:inherit;padding:4px 6px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}#m9 button{font:inherit;padding:4px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);cursor:pointer}" +
    "#m9 .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:10px 0}#m9 .kp .k{border:1px solid var(--line);border-radius:10px;padding:8px 10px}#m9 .kp .k span{display:block;font-size:12px;color:var(--mute)}#m9 .kp .k b{font-size:17px}#m9 .kp .k small{display:block;color:var(--mute);font-size:11.5px}" +
    "#m9 .cg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:10px}#m9 .cc{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--card);min-width:0}#m9 .cc h4{margin:0 0 6px;font-size:13.5px}#m9 .ch{width:100%;height:auto;display:block}" +
    "#m9 .gl{stroke:var(--line);stroke-width:1}#m9 .ax{fill:var(--mute);font-size:11px}#m9 .vl{fill:var(--ink);font-size:11px;font-weight:600}#m9 .ln{fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#m9 .pt{stroke:var(--card);stroke-width:2}#m9 .seg{fill:none;stroke-width:26}" +
    "#m9 .lgd span{display:inline-flex;align-items:center}#m9 .lgd{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--mute);margin-top:4px}#m9 .lgd i,#m9 .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:middle}" +
    "#m9 .dn{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center}#m9 .dnsvg{width:150px;height:150px;flex:none}#m9 .ctr1{fill:var(--ink);font-size:15px;font-weight:700}#m9 .ctr2{fill:var(--mute);font-size:10px}#m9 .lg{list-style:none;margin:0;padding:0;flex:1;min-width:150px}#m9 .lg li{display:flex;align-items:center;gap:6px;padding:3px 0;font-size:12.5px}#m9 .lg .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#m9 .lg .dot{display:inline-block;width:10px;height:10px;border-radius:3px;flex:none}#m9 .pl{border:1px solid var(--line);border-radius:8px;padding:1px 8px;font-weight:600}" +
    "#m9 .hb .hr{display:grid;grid-template-columns:minmax(70px,32%) 1fr auto;gap:8px;align-items:center;padding:3px 0;font-size:12.5px}#m9 .hk{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#m9 .ht{height:8px;border-radius:4px;background:var(--line);overflow:hidden}#m9 .ht i{display:block;height:100%;background:var(--s1);border-radius:4px}#m9 .hv small{color:var(--mute);font-weight:400}" +
    "#m9 .tw{overflow-x:auto}#m9 table.kt th.n,#m9 table.kt td.n{text-align:right;white-space:nowrap}#m9 .nt{font-size:12.5px;color:var(--mute);margin:3px 0}#m9 .empty{color:var(--mute);font-size:12.5px;padding:18px 0;text-align:center}#m9 details.tb{margin-top:10px}#m9 details.tb>summary{cursor:pointer;color:var(--mute);font-size:12.5px}";
  css.textContent += "@media(min-width:641px){#m5{position:sticky;top:0;z-index:30;background:var(--bg);padding:6px 0 4px;margin:0 0 8px}}table.kt{font-variant-numeric:tabular-nums}table.kt tbody tr:hover td{background:color-mix(in srgb,var(--acc) 7%,transparent)}.card{box-shadow:0 1px 2px rgba(0,0,0,.04)}";
  document.head.appendChild(css);
  var sec = document.createElement("section"); sec.id = "m9"; sec.hidden = true; main.insertBefore(sec, main.firstChild);

  function card(title, body, legend) { return '<div class="cc"><h4>' + E(title) + "</h4>" + body + (legend || "") + "</div>"; }
  function lgd(a) { return '<div class="lgd">' + a.map(function (x) { return '<span><i class="bar ' + x[1] + '" style="background:var(--' + x[1] + ')"></i>' + E(x[0]) + "</span>"; }).join("") + "</div>"; }
  /* biểu đồ gộp: cột Ngân sách duyệt / Thực chi (trục tiền) + đường Số suất đã duyệt (trục riêng, nằm phía trên, có nhãn từng điểm) */
  function combo(rows, slots) {
    var W = Math.max(420,rows.length*144), H = 286, L = 8, R = 8, top = 24, lineH = 62, gap = 22, base = 252, barTop = top + lineH + gap, bh = base - barTop, n = rows.length, cw = (W - L - R) / n, bw = Math.min(40, cw * 0.28);
    var vmax = Math.max.apply(null, rows.map(function (x) { return Math.max(x.budget || 0, x.actual || 0); }).concat([1])), sv = slots.map(function (x) { return x.v; }).filter(function (v) { return v !== null; }), smin = Math.min.apply(null, sv), smax = Math.max.apply(null, sv), span = smax - smin || 1;
    var nf = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
    var g = '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + base + '" y2="' + base + '" stroke="var(--line)"/>', pts = [], cx = function (i) { return L + cw * i + cw / 2; };
    rows.forEach(function (x, i) {
      var c = cx(i), b = x.budget || 0, a = x.actual === undefined ? null : x.actual, hb = b / vmax * (bh - 14), ha = a === null ? 0 : a / vmax * (bh - 14);
      if (b > 0) g += '<rect x="' + (c - bw - 1) + '" y="' + (base - hb) + '" width="' + bw + '" height="' + Math.max(hb, 1) + '" rx="3" fill="var(--s2)"><title>' + E(x.month + " · Ngân sách duyệt: " + nf(b) + " đ") + '</title></rect>';
      if (x.budget!=null) g+='<text x="'+(c-32)+'" y="'+(base-hb-6)+'" text-anchor="middle" font-weight="700" font-size="12" fill="var(--ink)">'+E(Ch.short(b))+'</text>';
      if (a !== null) { g += '<rect x="' + (c + 1) + '" y="' + (base - ha) + '" width="' + bw + '" height="' + Math.max(ha, 1) + '" rx="3" fill="var(--s1)"><title>' + E(x.month + " · Thực chi: " + nf(a) + " đ") + '</title></rect><text x="' + (c + 32) + '" y="' + (base - ha - 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">' + E(Ch.short(a)) + "</text>"; }
      g += '<text x="' + c + '" y="' + (base + 16) + '" text-anchor="middle" font-size="11" fill="var(--mute)">T' + x.month.slice(5) + "/" + x.month.slice(2, 4) + "</text>";
      var v = slots[i] ? slots[i].v : null; if(v===null)g+='<text x="'+c+'" y="52" text-anchor="middle" fill="var(--mute)" font-size="12">Thiếu số suất</text>';
      if (v !== null) pts.push({ i:i,x: c, y: top + 12 + (smax - v) / span * (lineH - 24), v: v, m: x.month });
    });
    g+='<path fill="none" stroke="var(--s5)" stroke-width="2.4" d="'+pts.map((p,i)=>(i&&pts[i-1].i===p.i-1?"L":"M")+p.x+" "+p.y).join(" ")+'"/>';
    pts.forEach(function (p) { g += '<circle cx="' + p.x + '" cy="' + p.y + '" r="4" fill="var(--s5)" stroke="var(--card,#fff)" stroke-width="1.5"><title>' + E(p.m + " · Số suất đã duyệt: " + nf(p.v)) + '</title></circle><text x="' + p.x + '" y="' + (p.y - 9) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">' + nf(p.v) + "</text>"; });
    return '<div style="overflow-x:auto"><div style="min-width:'+Math.ceil(W*.655)+'px"><svg preserveAspectRatio="none" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Thực chi và số suất được duyệt theo tháng" style="max-width:100%;height:auto">' + g + "</svg></div></div>";
  }
  function charts(r, sc) {
    var rows = r.rows, months = rows.map(function (x) { return x.month; }), c = "";
    var hasSlots = r.slotRows && r.slotRows.length;
    if (hasSlots) c += card("Thực chi và số suất được duyệt theo tháng", combo(rows, r.slotRows), lgd([["Ngân sách duyệt", "s2"], ["Thực chi", "s1"]]).replace("</div>", '<span><i style="background:none;border-top:3px solid var(--s5);height:0;border-radius:0;width:14px"></i>Suất duyệt</span></div>'));
    else c += card("Thực chi theo tháng", Ch.bars(rows.map(function (x) { return { month: x.month, budget: x.budget, actual: x.actual, missing: x.actual === undefined }; })), lgd([["Ngân sách duyệt", "s2"], ["Thực chi", "s1"]]));
    c += card("Lũy kế thực chi so với ngân sách", Ch.lines([{ name: "Lũy kế ngân sách", cls: "s2", dash: true, pts: rows.map(function (x) { return { v: x.actual === undefined ? null : x.cumBudget || null }; }) }, { name: "Lũy kế thực chi", cls: "s1", pts: rows.map(function (x) { return { v: x.actual === undefined ? null : x.cumActual }; }) }], months, Ch.short, false), lgd([["Ngân sách", "s2"], ["Thực chi", "s1"]]));
    if (!rows.some(x=>x.rDs!=null) && S.scope==="sua") c+=card("Chi phí / Doanh số theo tháng","Chưa có doanh số bằng đồng. Kiểm tra BC 5.8.","");
    if(S.scope==="basic"){
      c+=card("Chi phí / Doanh số Basic theo tháng",Ch.lines([
        {name:"Toàn ngành",cls:"s1",pts:rows.map(x=>({v:x.rDs??null}))},
        {name:"Đơn nhận KM",cls:"s2",dash:true,pts:rows.map(x=>({v:x.ratio2??null}))}
      ],months,Ch.pct,true),lgd([["Toàn ngành","s1"],["Đơn nhận KM","s2"]]));
    }else if (rows.some(function (x) { return x.rDs !== null && x.rDs !== undefined; })) c += card("Chi phí / " + (S.scope==="basic"?"DS toàn ngành":r.dsLabel || "Doanh số") + " theo tháng", Ch.lines([{ name: "Chi phí / " + (S.scope==="basic"?"DS toàn ngành":r.dsLabel || "Doanh số"), cls: "s3", pts: rows.map(function (x) { return { v: x.rDs === undefined ? null : x.rDs }; }) }, { name: "Lũy kế", cls: "s2", dash: true, pts: rows.map(function (x) { return { v: x.cumRDs === undefined ? null : x.cumRDs }; }) }], months, Ch.pct, true), lgd([["Theo tháng","s3"],["Lũy kế","s2"]]));
    const monthly=c;
    c="";
    if (sc.mix === false) c += card("Tỷ trọng thực chi theo nhóm ngân sách (lũy kế)", Ch.donut(r.byGroup.map(function (g) { return { key: g.n.replace(/^Chương trình /, ""), v: g.actual }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }), "đ", "thực chi") || '<div class="empty">Chưa có số liệu.</div>');
    else {
      c += card(r.mixUnit === "đ" ? "Doanh số theo nhóm hàng (lũy kế)" : "Sản lượng theo nhóm hàng (lũy kế)", Ch.donut(r.mixDsList, r.mixUnit, r.mixUnit === "đ" ? "doanh số" : "") || '<div class="empty">Chưa có số liệu theo nhóm hàng (tháng chưa tải đủ dữ liệu nguồn).</div>');
      if (r.mixCostList.length) c += card("Chi phí theo nhóm hàng (lũy kế)", Ch.donut(r.mixCostList, "đ", "chi phí"));
    }
    if (r.byVung.length) c += card("Thực chi theo vùng (lũy kế)", Ch.hbars(r.byVung, 10, Ch.short));
    const note=r.siMissing?.length ? '<div class="nt">Tháng thiếu Sell in không có điểm xanh. Đường cam giữ giá trị lũy kế trước đó.</div>' : "";
    return '<div class="cg monthly">'+monthly+'</div>'+note+(c?'<div class="cg breakdown">'+c+'</div>':"");
  }
  function tables(r) {
    var mx = Math.max.apply(null, r.rows.map(function (x) { return x.actual || 0; }).concat([0]));
    var h = '<div class="tw"><table class="kt"><thead><tr><th>Tháng</th><th class="n">Ngân sách (đ)</th><th class="n">Thực chi (đ)</th><th class="n">Thực chi / NS</th><th class="n">Lũy kế NS (đ)</th><th class="n">Lũy kế thực chi (đ)</th><th class="n">Lũy kế / NS</th><th class="n">' + (S.scope==="basic"?"DS toàn ngành":r.dsLabel || "Doanh số") + ' (đ)</th><th class="n">Chi phí / ' + (r.dsLabel === "Sell in" ? "Sell in" : "DS") + '</th><th class="n">Lũy kế CP / ' + (r.dsLabel === "Sell in" ? "Sell in" : "DS") + '</th>'+(S.scope==='basic'?'<th class="n">DS đơn nhận KM (đ)</th><th class="n">CP / DS đơn nhận KM</th>':'')+'</tr></thead><tbody>' +
      r.rows.map(function (x) { return "<tr><td>" + E(x.month) + (x.note ? '<div class="nt">' + E(x.note) + "</div>" : "") + '</td><td class="n">' + nf(x.budget) + '</td><td class="n">' + nf(x.actual) + '</td><td class="n">' + pc(x.use) + '</td><td class="n">' + nf(x.cumBudget) + '</td><td class="n">' + nf(x.cumActual) + '</td><td class="n">' + pc(x.cumUse) + '</td><td class="n">' + nf(x.ds) + '</td><td class="n">' + pc(x.rDs) + '</td><td class="n">' + pc(x.cumRDs) + "</td>"+(S.scope==="basic"?'<td class="n">'+nf(x.participant)+'</td><td class="n">'+pc(x.ratio2)+'</td>':'')+"</tr>"; }).join("") + "</tbody></table></div>";
    if (r.byGroup.length > 1) h += '<div class="tw" style="margin-top:8px"><table class="kt"><thead><tr><th>Nhóm ngân sách</th><th class="n">Ngân sách (đ)</th><th class="n">Thực chi (đ)</th><th class="n">Thực chi / NS</th><th class="n">Tỷ trọng thực chi</th></tr></thead><tbody>' + r.byGroup.map(function (g) { return "<tr><td>" + E(g.n) + '</td><td class="n">' + nf(g.budget) + '</td><td class="n">' + nf(g.actual) + '</td><td class="n">' + pc(g.use) + '</td><td class="n">' + pc(g.share) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    if (r.mix.length) h += '<div class="tw" style="margin-top:8px"><table class="kt"><thead><tr><th>Nhóm hàng</th><th class="n">Doanh số / sản lượng (' + E(r.mixUnit) + ')</th><th class="n">Tỷ trọng</th><th class="n">Chi phí (đ)</th><th class="n">Tỷ trọng chi phí</th><th class="n">CP / DS</th></tr></thead><tbody>' + r.mix.map(function (g) { return "<tr><td>" + E(g.key) + '</td><td class="n">' + nf(g.ds) + '</td><td class="n">' + pc(g.dsShare) + '</td><td class="n">' + nf(g.cost) + '</td><td class="n">' + pc(g.costShare) + '</td><td class="n">' + pc(g.ratio) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return h;
  }
  function render() {
    var sc = Cc.SCOPES[S.scope]; if (!sc) { sec.hidden = true; return; }
    var key = cacheKey(), out = S.raw[key], r = out ? Cc.build(S.scope, out) : null;
    var opt = function (v) { return S.months.map(function (m) { return '<option' + (m === v ? " selected" : "") + ">" + m + "</option>"; }).join(""); };
    var h = '<details class="card top" id="m9d"' + (S.open ? " open" : "") + '><summary><span>Biểu đồ lũy kế — ' + E(sc.t) + '</span><span class="ctl">Từ <select id="m9f">' + opt(S.from) + '</select> đến <select id="m9t">' + opt(S.to) + '</select> <button id="m9go" title="Đọc lại số liệu các tháng">↻ Tải lại</button>' + (r ? '<button id="m9x">⬇ Excel</button>' : "") + "</span></summary>";
    if (S.busy) h += '<p class="nt">' + E(S.busy) + "</p>"; else if (S.hist && S.scope === "basic") h += '<p class="nt">Đang đối chiếu doanh số đơn nhận KM của ' + S.hist + " tháng cũ (chạy nền, biểu đồ chính đã hiện)...</p>"; else if (S.took) h += '<p class="nt">Thời gian tải: ' + E(S.took) + "</p>"; if (S.err) h += '<div class="warn">' + E(S.err) + "</div>";
    if (r) {
      h += '<div class="kp"><div class="k"><span>Thực chi lũy kế</span><b>' + nf(r.cumActual) + ' đ</b><small>' + r.nMonths + " tháng có số liệu</small></div>" +
        '<div class="k"><span>Ngân sách duyệt lũy kế</span><b>' + nf(r.cumBudget) + ' đ</b><small>tháng có thực chi và ngân sách</small></div>' +
        '<div class="k"><span>Thực chi / Ngân sách</span><b>' + pc(r.rUse) + '</b><small>tháng có đủ cả hai số</small></div>' +
        (S.scope === "tb" && r.rDs === null ? '<div class="k"><span>Chi phí / thùng</span><b>' + (r.perUnit == null ? "–" : nf(r.perUnit) + " đ") + '</b><small>' + (r.qtyTotal ? "sản lượng " + nf(r.qtyTotal) + " thùng (BC 7.2)" : "chưa có sản lượng") + "</small></div>" :
          '<div class="k"><span>Chi phí / ' + (S.scope==="basic"?"DS toàn ngành":r.dsLabel || "Doanh số") + '</span><b>' + pc(r.rDs) + '</b><small>' + (r.rDs === null ? "chưa có doanh số cơ sở" : (r.incomplete.length && S.scope !== "dash" ? "chưa gồm " + r.incomplete.map(Ch.mlabel).join(", ") + " · " : "") + (r.siMonths ? "Sell in " : "DS ") + Ch.short(r.dsSum) + " đ") + "</small></div>") +
        (S.scope==="basic" ? '<div class="k"><span>Chi phí / DS đơn nhận KM</span><b>'+pc(r.ratio2)+'</b><small>'+(r.ds2?(r.estimated?"Ước tính · ":"")+"DS "+Ch.short(r.ds2)+" đ":"Chưa đủ đơn đối chiếu")+'</small></div></div>' :
        '<div class="k"><span>KH (buổi) đạt / tham gia</span><b>' + pc(r.rKh) + '</b><small>' + (r.rKh === null ? "chưa có số KH tham gia" : nf(r.khDat) + " / " + nf(r.khTong)) + "</small></div></div>");
      for(const msg of r.alerts)h+='<p role="status" style="border-left:3px solid var(--s2);padding:5px 10px">'+E(msg)+'</p>';
      if(S.scope==="basic"){
        h+='<p class="nt">'+E(basicNote)+'</p>';
        if(r.estimated)h+='<p class="nt">Cách 2 tạm tính từ đơn đã lưu. '+E(r.rows.filter(x=>x.estimated).map(x=>Ch.mlabel(x.month)+" còn "+nf(x.unmatched)+" / "+nf(x.orderCount)+" đơn chưa khớp").join(" · "))+'. Lưu lại BC 5.1 để tính trực tiếp.</p>';
      }
      if(S.scope==="tb")h+='<p class="nt">Chi phí / Doanh số tháng = tổng giá trị hàng trả thưởng trưng bày ÷ Sell in của tháng. Tháng chưa tải Sell in thì chưa có tỷ lệ.</p>';
      h += charts(r, sc) + '<details class="tb" id="m9tb"' + (S.tbl ? " open" : "") + "><summary>Bảng số liệu chi tiết</summary>" + tables(r) + "</details><p class=\"nt\">" + sc.note + "</p>" + (r.siMissing && r.siMissing.length ? '<div class="nt">Chưa tải Sell in: ' + E(r.siMissing.join(", ")) + " — các tháng này chưa tính Chi phí / Sell in (không đưa vào lũy kế tỷ lệ).</div>" : "") + (r.missing.length ? '<div class="nt">Tháng chưa có số liệu (không cộng vào lũy kế): ' + E(r.missing.join(", ")) + ".</div>" : "");
    } else if (!S.busy) h += '<p class="empty">Đang chuẩn bị số liệu...</p>';
    sec.innerHTML = h + "</details>"; sec.hidden = false;
  }
  /* Đối chiếu doanh số đơn nhận KM của các tháng cũ (rất nhiều yêu cầu) chạy NỀN, song song các tháng; biểu đồ chính hiện trước */
  function bgHistory(key, out) {
    if (!window.M6X.basicHistory) return;
    var pend = out.filter(function (x) { return x.groups; }).map(function (x) { return { m: x.month, g: x.groups.find(function (g) { return g.k === "hang"; }) }; }).filter(function (p) { return p.g && p.g.ex && p.g.ex.participant == null && p.g.actual > 0; });
    if (!pend.length) return;
    S.hist = (S.hist || 0) + pend.length; render();
    var q = pend.slice(); function nx() { var p = q.shift(); if (!p) return; Promise.resolve(window.M6X.basicHistory(p.m, p.g)).catch(function () {}).then(function () { S.hist = Math.max(0, (S.hist || 1) - 1); render(); nx(); }); } nx(); nx(); /* tối đa 2 tháng cùng lúc, tránh quá tải Apps Script */
  }
  function run(force) {
    if (!window.M6X || !S.scope) return; var from = S.from, to = S.to, basic=S.scope==="basic", key=cacheKey(); if (from > to) { S.err = "Tháng bắt đầu phải trước hoặc bằng tháng kết thúc."; render(); return; }
    if (S.raw[key] && !force && !(S.partial && S.partial[key])) { S.err = ""; render(); return; }
    if (S.running) { S.again = true; return; }
    S.running = true; S.err = ""; S.hist = 0; if (force) { window.M6X.clear(); } /* giữ số liệu đang hiện cho tới khi có số mới (không để trống màn hình) */
    var ms = Cc.range(from, to), cm = typeof window.curMonth === "function" ? window.curMonth() : null, out = [], chain = Promise.resolve(); if (window.M6X.resetTiming) window.M6X.resetTiming(); S.t0 = Date.now(); if (window.M6X.prefetch) window.M6X.prefetch(ms, S.scope); /* đọc song song mọi tháng, phần nạp màn cũ vẫn tuần tự */
    ms.forEach(function (m) { chain = chain.then(function () { S.busy = "Đang đọc số liệu tháng " + m + "..."; render(); return window.M6X.month(m, S.scope).then(async function (r) { out.push(r); if (!S.raw[key]) { S.raw[key] = out; S.partial = S.partial || {}; S.partial[key] = true; } /* hiện dần từng tháng khi đọc xong */ }, function () { out.push({ month: m, groups: null }); }); }); });
    chain.then(function () { /* tự thử lại 1 lần các tháng lỗi tải (không bị lưu đệm) */ var bad = out.filter(function (x) { return x.fail && x.fail.length; }), c2 = Promise.resolve(); bad.forEach(function (x) { c2 = c2.then(function () { return window.M6X.month(x.month, S.scope).then(function (r2) { var i = out.indexOf(x); if (i >= 0) out[i] = r2; }, function () {}); }); }); return c2; }).then(function () { return cm && (!window.M6X.needsOld || window.M6X.needsOld(S.scope)) ? window.M6X.restore(cm) : null; }).then(function () { S.raw[key] = out; S.at = new Date(); S.took = ((Date.now() - S.t0) / 1000).toFixed(1).replace(".", ",") + " giây" + (window.M6X.timing ? " · " + window.M6X.timing() : ""); S.partial = S.partial || {}; S.partial[key] = out.some(function (x) { return !x.groups || (x.fail && x.fail.length); }); }).catch(function (e) { S.err = "Không tính được: " + e.message; }).then(function () {
      S.busy = ""; S.running = false; render(); if (basic) bgHistory(key, out); if (S.refresh) { S.refresh = false; S.again = false; run(true); } else if (S.again) { S.again = false; run(false); }
    });
  }
  window.addEventListener("ctkm:changed", function () { if (window.M6X && window.M6X.clear) window.M6X.clear(); if (S.running) S.refresh = true; else if (!sec.hidden && S.scope && S.raw[cacheKey()]) run(true); else S.raw = {}; });
  sec.addEventListener("toggle", function (e) { if (e.target.id === "m9d") S.open = e.target.open; else if (e.target.id === "m9tb") S.tbl = e.target.open; }, true);
  sec.addEventListener("change", function (e) { if (e.target.id === "m9f") { S.from = e.target.value; S.pickF = true; run(false); } else if (e.target.id === "m9t") { S.to = e.target.value; S.pickT = true; run(false); } });
  sec.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; e.stopPropagation(); if (b.id === "m9go") { e.preventDefault(); run(true); } else if (b.id === "m9x") { e.preventDefault(); exportXl(); } });
  function exportXl() {
    var out = S.raw[cacheKey()]; if (!out) return; var r = Cc.build(S.scope, out), wb = XLSX.utils.book_new(), add = function (n, a) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(a), n); };
    if(S.scope==="basic")add("So sánh Basic",[[basicNote],[Cc.SCOPES.basic.note],["Tháng","Thực chi","DS ngành","CP/DS ngành","DS đơn nhận KM","CP/DS đơn nhận KM","Nguồn","Đơn chưa khớp","Tổng đơn"],...r.rows.map(x=>[x.month,x.actual,x.ds,x.rDs,x.participant,x.ratio2,x.estimated?"Ước tính":x.participant?"BC 5.1":"Thiếu",x.unmatched,x.orderCount]),["Lũy kế",r.cumActual,r.dsSum,r.rDs,r.ds2,r.ratio2,r.estimated?"Ước tính":""]]);
    if(r.alerts.length)add("Cảnh báo",r.alerts.map(x=>[x]));
    add("Theo tháng", [["Tháng", "Ngân sách", "Thực chi", "Thực chi/NS", "Lũy kế NS", "Lũy kế thực chi", "Lũy kế/NS", "Doanh số", "Chi phí/DS", "Lũy kế CP/DS"]].concat(r.rows.map(function (x) { return [x.month, x.budget, x.actual, x.use, x.cumBudget, x.cumActual, x.cumUse, x.ds, x.rDs, x.cumRDs]; })));
    add("Theo nhóm ngân sách", [["Nhóm", "Ngân sách", "Thực chi", "Thực chi/NS", "Tỷ trọng"]].concat(r.byGroup.map(function (g) { return [g.n, g.budget, g.actual, g.use, g.share]; })));
    add("Tỷ trọng nhóm hàng", [["Nhóm hàng", "Doanh số/SL (" + r.mixUnit + ")", "Tỷ trọng", "Chi phí", "Tỷ trọng CP", "CP/DS"]].concat(r.mix.map(function (g) { return [g.key, g.ds, g.dsShare, g.cost, g.costShare, g.ratio]; })));
    XLSX.writeFile(wb, "Luy-ke_" + S.scope + "_" + S.from + "_" + S.to + ".xlsx");
  }
  function place() { var n = q("#m5"); if (n && sec.previousElementSibling !== n) n.insertAdjacentElement("afterend", sec); }
  function show(scope) {
    if (!window.M6X || !Cc.SCOPES[scope]) { hide(); return; }
    S.scope = scope; place();
    window.M6X.ready().then(function (ok) {
      if (S.scope !== scope) return; if (!ok) { sec.hidden = true; return; }
      var ms = window.M6X.months(); S.months = ms; if (!ms.length) { sec.hidden = true; return; }
      var last = ms[ms.length - 1]; if (!S.pickT || ms.indexOf(S.to) < 0) S.to = last;
      if (!S.pickF || ms.indexOf(S.from) < 0) S.from = ms.indexOf("2026-10") >= 0 ? "2026-10" : ms[0];
      place(); render(); run(false);
    });
  }
  function hide() { S.scope = ""; sec.hidden = true; }
  window.M9 = { show: show, hide: hide };
})();
