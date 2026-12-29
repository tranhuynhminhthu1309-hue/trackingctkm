/* ===== M9 · tính Lũy kế / Tỷ trọng / Tỷ lệ CTKM (thuần, không DOM). Nhập: kết quả từng tháng của Dashboard (groups từ withBudget, có g.ex). ===== */
(function (root) {
  "use strict";
  var ALL = ["hang", "ck", "clear", "si", "sua", "tb", "hm", "vp", "sampling"];
  var SCOPES = {
    dash: { t: "Tổng quan", groups: ALL, mix: false, note: "Tháng đã tải Sell in: Chi phí/Doanh số = tổng thực chi 9 nhóm ÷ Sell in của tháng. Tổng quan: thực chi và ngân sách của cả 9 nhóm; Chi phí/Doanh số chỉ tính trên các nhóm có doanh số làm cơ sở (Basic, Cận date, On top, Shop sỉ ngành nước, CTTB Shop sữa, Trưng bày, Sampling)." },
    basic: { t: "CTKM Basic", groups: ["hang"], mix: true, note: "Doanh số = doanh số ngành Frozen/Sữa/Jelly trong tháng (BC 5.1, Hàng Bán + KH Trả Hàng Bán), tỷ trọng theo nhóm hàng; chi phí theo nhóm hàng = giá trị hàng KM của SKU quy theo “Loại hàng” trong Bảng giá." },
    candate: { t: "CTKM Cận date", groups: ["clear"], mix: true, note: "Doanh số = doanh số các đơn có mã Cận date (cần lưu kèm doanh số Cận date); chi phí theo nhóm hàng = giá trị hàng KM quy theo “Loại hàng” trong Bảng giá." },
    ontop: { t: "CTKM On top", groups: ["ck"], mix: true, note: "Doanh số = doanh số của khách thuộc từng chương trình On top (màn Số suất); chi phí = tiền chiết khấu On top; nhóm hàng = từng chương trình On top." },
    si: { t: "Shop sỉ", groups: ["si"], mix: true, note: "Thực chi = CK Shop sỉ phần ngành nước; Chi phí/Doanh số = thực chi ÷ doanh số ngành nước (Frozen, Thạch, TUDD, TUDD-Yogurt). Tỷ trọng nhóm hàng theo doanh số BC 5.8 của khách Shop sỉ (cần đã Lưu); chi phí phân bổ theo doanh số từng nhóm nước." },
    sua: { t: "Shop sữa (CTTL, CTTB)", groups: ["sua"], mix: true, note: "Thực chi gồm CTTB Shop sữa + Hàng mẫu Sampling + PG sampling, cộng CK tích lũy quý vào tháng cuối quý (khi đủ 3 tháng). Chi phí/Doanh số = (thưởng CTTB Shop sữa + CK quý) ÷ doanh số khách CTTB Shop sữa (+ doanh số tích lũy quý). Tỷ trọng nhóm hàng theo doanh số BC 5.8 của khách Shop sữa." },
    tb: { t: "CTTB", groups: ["tb"], mix: true, note: "CTTB tính chi phí quà theo giá NPP. Tỷ lệ chỉ tính khi có doanh số VNĐ từ BC 7.2. Sản lượng từng chương trình tính bằng thùng." },
    sampling: { t: "Sampling", groups: ["sampling"], mix: true, note: "Doanh số = doanh số BC 2.2 của buổi đạt; Tỷ lệ 3 = buổi đạt / tổng buổi Check-in; tỷ trọng nhóm hàng theo thùng bán của buổi đạt, chi phí theo sản phẩm hàng mẫu." }
  };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function range(a, b) { var o = [], y = +a.slice(0, 4), m = +a.slice(5, 7), ey = +b.slice(0, 4), em = +b.slice(5, 7); while (y < ey || (y === ey && m <= em)) { o.push(y + "-" + pad(m)); if (++m > 12) { m = 1; y++; } } return o; }
  function num(x) { x = Number(x); return isNaN(x) ? 0 : x; }
  function div(a, b) { return b > 0 ? a / b : null; }
  function build(scope, out) {
    var sc = SCOPES[scope], rows = [], missing = [], cumA = 0, cumB = 0, cumDs = 0, cumC = 0, useA = 0, useB = 0, dsSum = 0, dsCost = 0, khD = 0, khT = 0, nM = 0, bg = {}, mixD = {}, mixC = {}, vmap = {}, unit = "đ", unitSet = false, siN = 0, siMissing = [], siOnly = scope === "dash" && out.some(function (o) { return num(o.sellin) > 0; });
    sc.groups.forEach(function (k) { bg[k] = { k: k, n: k, budget: 0, actual: 0, hasB: false }; });
    const incomplete=[],volume=[];
    out.forEach(function (o) {
      var mo = o.month, by = {}; (o.groups || []).forEach(function (g) { by[g.k] = g; });
      var act = null, bud = null, ds = null, dc = 0, extraNote = "";
      sc.groups.forEach(function (k) {
        var g = by[k]; if (!g) return; bg[k].n = g.n || k;
        if (g.actual === null || g.actual === undefined || g.level === "missing") return;
        act = (act || 0) + num(g.actual); bg[k].actual += num(g.actual);
        if (g.budget !== null && g.budget !== undefined) { bud = (bud || 0) + num(g.budget); bg[k].budget += num(g.budget); bg[k].hasB = true; }
        var dv = (g.drivers || []).filter(function (d) { return /^Vùng/.test(d.title); })[0]; if (dv) dv.rows.forEach(function (x) { vmap[x.key] = (vmap[x.key] || 0) + num(x.cur); });
        if(scope==="tb")volume.push({month:mo,qty:g.ex?.cartons||0,cost:num(g.actual)});
        var ex = g.ex; if (!ex) return;
        if (ex.ds !== null && ex.ds !== undefined) { ds = (ds || 0) + num(ex.ds); dc += ex.dsCost !== null && ex.dsCost !== undefined ? num(ex.dsCost) : num(g.actual); }
        if (ex.kh) { khD += num(ex.kh.dat); khT += num(ex.kh.tong); }
        if (ex.unit && !unitSet) { unit = ex.unit; unitSet = true; }
        if (sc.mix) { (ex.mixDs || []).forEach(function (x) { mixD[x.key] = (mixD[x.key] || 0) + num(x.v); }); (ex.mixCost || []).forEach(function (x) { mixC[x.key] = (mixC[x.key] || 0) + num(x.v); }); }
        if (k === "sua" && ex.ckq && +mo.slice(5, 7) % 3 === 0) { act += num(ex.ckq.actual); bg[k].actual += num(ex.ckq.actual); if (ex.ckq.ds) { ds = (ds || 0) + num(ex.ckq.ds); dc += num(ex.ckq.actual); } extraNote = "gồm CK tích lũy quý"; }
      });
      /* Tổng quan: nếu có ít nhất 1 tháng đã tải Sell in → chỉ dùng Sell in làm mẫu số (chi phí = tổng thực chi 9 nhóm). Tháng chưa có Sell in KHÔNG quay về doanh số sell-out (tránh lẫn 2 cơ sở) mà bỏ khỏi tỷ lệ. */
      if (siOnly && act !== null) { if (num(o.sellin) > 0) { ds = num(o.sellin); dc = act; siN++; } else { ds = null; dc = 0; siMissing.push(mo); } }
      if (act === null) {
        if(scope==="tb")incomplete.push(mo);
        const planned=sc.groups.map(k=>by[k]?.budget).filter(v=>v!=null);
        missing.push(mo); rows.push({ month: mo, budget:planned.length?planned.reduce((a,b)=>a+num(b),0):null, note: "Chưa có số liệu" }); return; }
      if(scope==="tb"&&!(ds>0)){incomplete.push(mo);extraNote="Thiếu doanh số VNĐ"}
      nM++; cumA += act; if (bud !== null) { cumB += bud; useA += act; useB += bud; } if (ds !== null) { cumDs += ds; cumC += dc; dsSum += ds; dsCost += dc; }
      rows.push({ month: mo, note: extraNote, budget: bud, actual: act, use: bud > 0 ? act / bud : null, cumBudget: cumB, cumActual: cumA, cumUse: cumB > 0 ? cumA / cumB : null, ds: ds, rDs: ds !== null ? div(dc, ds) : null, cumRDs: !incomplete.length && cumDs > 0 ? cumC / cumDs : null });
    });
    var tot = 0; Object.keys(bg).forEach(function (k) { tot += bg[k].actual; });
    var byGroup = sc.groups.map(function (k) { var g = bg[k]; return { k: k, n: g.n, budget: g.hasB ? g.budget : null, actual: g.actual, use: g.hasB && g.budget > 0 ? g.actual / g.budget : null, share: tot > 0 ? g.actual / tot : null }; });
    var keys = {}; Object.keys(mixD).concat(Object.keys(mixC)).forEach(function (k) { keys[k] = 1; });
    var td = 0, tc = 0; Object.keys(mixD).forEach(function (k) { td += mixD[k]; }); Object.keys(mixC).forEach(function (k) { tc += mixC[k]; });
    var mix = Object.keys(keys).map(function (k) { var d = mixD[k] || 0, c = mixC[k] || 0; return { key: k, ds: d, dsShare: td > 0 ? d / td : null, cost: c, costShare: tc > 0 ? c / tc : null, ratio: unit === "đ" && d > 0 && c > 0 ? c / d : null }; }).sort(function (a, b) { return (b.ds || b.cost) - (a.ds || a.cost); });
    var slotKey = scope === "si" ? "si" : scope === "sua" ? "sua" : null, slotRows = slotKey ? out.map(function (o) { return { month: o.month, v: o.slots && o.slots[slotKey] != null ? Number(o.slots[slotKey]) : null }; }) : null;
    return { incomplete,volume,slotRows: slotRows, rows: rows, missing: missing, nMonths: nM, cumActual: nM ? cumA : null, cumBudget: cumB > 0 ? cumB : null, rUse: useB > 0 ? useA / useB : null, rDs: !incomplete.length && dsSum > 0 ? dsCost / dsSum : null, dsSum: dsSum, siMonths: siN, siMissing: siMissing, dsLabel: siOnly ? "Sell in" : "Doanh số", rKh: khT > 0 ? khD / khT : null, khDat: khD, khTong: khT, byGroup: byGroup, mix: mix, mixUnit: unit, mixDsList: Object.keys(mixD).map(function (k) { return { key: k, v: mixD[k] }; }).sort(function (a, b) { return b.v - a.v; }), mixCostList: Object.keys(mixC).map(function (k) { return { key: k, v: mixC[k] }; }).sort(function (a, b) { return b.v - a.v; }), byVung: Object.keys(vmap).map(function (k) { return { key: k, v: vmap[k] }; }).sort(function (a, b) { return b.v - a.v; }) };
  }
  var API = { SCOPES: SCOPES, range: range, build: build };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.M9CALC = API;
})(typeof window !== "undefined" ? window : this);
