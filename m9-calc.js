/* ===== M9 · tính Lũy kế / Tỷ trọng / Tỷ lệ CTKM (thuần, không DOM). Nhập: kết quả từng tháng của Dashboard (groups từ withBudget, có g.ex). ===== */
(function (root) {
  "use strict";
  var ALL = ["hang", "ck", "clear", "si", "sua", "tb", "hm", "vp", "sampling"];
  var SCOPES = {
    dash: { t: "Tổng quan", groups: ALL, mix: false, note: "Chi phí / Sell in tính bằng tổng thực chi 9 nhóm chia cho Sell in của các tháng đã tải Sell in." },
    basic: { t: "CTKM Basic", groups: ["hang"], mix: true, note: "Cả hai cách dùng thực chi KM Basic theo giá NPP. Doanh số ngành gồm Frozen, Sữa và Jelly trên BC 5.1, đã tính hàng trả. Mỗi đơn nhận KM chỉ tính doanh số một lần, kể cả khi có nhiều mã Basic. Lũy kế bằng tổng chi phí chia tổng doanh số của cùng kỳ." },
    candate: { t: "CTKM Cận date", groups: ["clear"], mix: true, note: "Doanh số = doanh số các đơn có mã Cận date (cần lưu kèm doanh số Cận date); chi phí theo nhóm hàng = giá trị hàng KM quy theo “Loại hàng” trong Bảng giá." },
    ontop: { t: "CTKM On top", groups: ["ck"], mix: true, note: "Doanh số = doanh số của khách thuộc từng chương trình On top (màn Số suất); chi phí = tiền chiết khấu On top; nhóm hàng = từng chương trình On top." },
    si: { t: "Shop sỉ", groups: ["si"], mix: true, note: "Thực chi = CK Shop sỉ phần ngành nước; Chi phí/Doanh số = thực chi ÷ doanh số ngành nước (Frozen, Thạch, TUDD, TUDD-Yogurt). Tỷ trọng nhóm hàng theo doanh số BC 5.8 của khách Shop sỉ (cần đã Lưu); chi phí phân bổ theo doanh số từng nhóm nước." },
    sua: { t: "Shop sữa (CTTL, CTTB)", groups: ["sua"], mix: true, note: "Chi phí gồm thưởng trưng bày, hàng mẫu Sampling, PG và CK tích lũy vào tháng cuối quý nếu đủ dữ liệu. Chia cho doanh số sữa TUDD và Yogurt của khách trong danh sách CTTB theo tháng. Doanh số mỗi tháng chỉ cộng một lần. Mục chi tiết trưng bày chỉ tính riêng thưởng CTTB." },
    tb: { t: "CTTB", groups: ["tb"], mix: true, note: "CTTB tính chi phí hàng trả thưởng theo giá NPP. Chi phí / Doanh số = tổng giá trị hàng trả thưởng trưng bày ÷ Sell in của tháng (admin tải ở mục Sell in)." },
    sampling: { t: "Sampling", groups: ["sampling"], mix: true, note: "Doanh số = doanh số BC 2.2 của buổi đạt; Tỷ lệ 3 = buổi đạt / tổng buổi Check-in; tỷ trọng nhóm hàng theo thùng bán của buổi đạt, chi phí theo sản phẩm hàng mẫu." }
  };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function range(a, b) { var o = [], y = +a.slice(0, 4), m = +a.slice(5, 7), ey = +b.slice(0, 4), em = +b.slice(5, 7); while (y < ey || (y === ey && m <= em)) { o.push(y + "-" + pad(m)); if (++m > 12) { m = 1; y++; } } return o; }
  function num(x) { x = Number(x); return isNaN(x) ? 0 : x; }
  function div(a, b) { return b > 0 ? a / b : null; }
  function build(scope, out) {
    var sc = SCOPES[scope], rows = [], missing = [], cumA = 0, cumB = 0, cumDs = 0, cumC = 0, useA = 0, useB = 0, dsSum = 0, dsCost = 0, khD = 0, khT = 0, nM = 0, bg = {}, mixD = {}, mixC = {}, vmap = {}, unit = "đ", unitSet = false, siN = 0, siMissing = [], siOnly = scope === "dash" && out.some(function (o) { return num(o.sellin) > 0; });
    sc.groups.forEach(function (k) { bg[k] = { k: k, n: k, budget: 0, actual: 0, hasB: false }; });
    const incomplete=[],volume=[],alerts=[];var tbQ=0,tbC=0;
    out.forEach(function (o) {
      var mo = o.month, by = {}; (o.groups || []).forEach(function (g) { by[g.k] = g; });
      const basic=by.hang?.ex;
      const invalid=by.sua?.ex?.invalid||by.tb?.ex?.invalid;
      if(by.tb?.ex?.warning&&["tb","dash"].includes(scope))alerts.push(mo+" · "+by.tb.ex.warning);
      if(invalid&&["sua","tb","dash"].includes(scope))alerts.push(mo+" · "+invalid+" Chưa tính thưởng trưng bày. Thực chi và tỷ lệ chỉ tạm tính.");
      var act = null, bud = null, ds = null, dc = 0, extraNote = "", ckqNow = 0, lack = [], volQ = 0;
      sc.groups.forEach(function (k) {
        var g = by[k]; if (!g) return; bg[k].n = g.n || k;
        if (g.actual === null || g.actual === undefined || g.level === "missing") return;
        act = (act || 0) + num(g.actual); bg[k].actual += num(g.actual);
        if (g.budget !== null && g.budget !== undefined) { bud = (bud || 0) + num(g.budget); bg[k].budget += num(g.budget); bg[k].hasB = true; }
        var dv = (g.drivers || []).filter(function (d) { return /^Vùng/.test(d.title); })[0]; if (dv) dv.rows.forEach(function (x) { vmap[x.key] = (vmap[x.key] || 0) + num(x.cur); });
        if(scope==="tb")volume.push({month:mo,qty:g.ex?.cartons||0,cost:num(g.actual)});
        var ex = g.ex; if (!ex) return;
        if(k==="sua"&&ex.lack&&ex.lack.length)lack=ex.lack;
        if(scope==="tb")volQ+=num(ex.cartons);
        if(k==="sua"&&ex.ckq&&+mo.slice(5,7)%3===0){
          act+=num(ex.ckq.actual);bg[k].actual+=num(ex.ckq.actual);ckqNow=num(ex.ckq.actual);
        }
        /* Chi phí/Doanh số của THÁNG không gồm CK tích lũy quý (khoản của cả quý, chia cho doanh số 1 tháng sẽ cao gấp ~3 lần). CK quý chỉ vào lũy kế khi kỳ xem đủ 3 tháng của quý. */
        if (ex.ds !== null && ex.ds !== undefined) { ds = (ds || 0) + num(ex.ds); dc += k==="sua"?num(g.actual):num(ex.dsCost??g.actual); }
        if (ex.kh) { khD += num(ex.kh.dat); khT += num(ex.kh.tong); }
        if (ex.unit && !unitSet) { unit = ex.unit; unitSet = true; }
        if (sc.mix) { (ex.mixDs || []).forEach(function (x) { mixD[x.key] = (mixD[x.key] || 0) + num(x.v); }); (ex.mixCost || []).forEach(function (x) { mixC[x.key] = (mixC[x.key] || 0) + num(x.v); }); }
      });
      /* Tổng quan: nếu có ít nhất 1 tháng đã tải Sell in → chỉ dùng Sell in làm mẫu số (chi phí = tổng thực chi 9 nhóm). Tháng chưa có Sell in KHÔNG quay về doanh số sell-out (tránh lẫn 2 cơ sở) mà bỏ khỏi tỷ lệ. */
      if ((siOnly || scope === "tb") && act !== null) { if (num(o.sellin) > 0) { ds = num(o.sellin); dc = act; siN++; } else { ds = null; dc = 0; siMissing.push(mo); } }
      if(o.fail&&o.fail.length){
        var AFF={"CTKM Basic/Cận date":["hang","clear"],"kết quả CTTB":["sua","tb"],"BC 5.8 theo nhóm hàng":["si","sua"],"Số suất (Shop sỉ, On top)":["ck","si"],"Hàng mẫu/PG/VPKM/Sampling":["sua","hm","vp","sampling"]};
        var fl=o.fail.filter(function(f){return (AFF[f]||[]).some(function(k){return sc.groups.indexOf(k)>=0})});
        if(fl.length)alerts.push(mo+" · Không tải được "+fl.join(", ")+" (lỗi kết nối). Số liệu tháng này có thể thiếu, bấm Tải lại.");
      }
      if (act === null) {
        if(scope!=="dash")incomplete.push(mo);
        const planned=sc.groups.map(k=>by[k]?.budget).filter(v=>v!=null);
        missing.push(mo); rows.push({ month: mo, budget:planned.length?planned.reduce((a,b)=>a+num(b),0):null, note: "Chưa có số liệu" }); return; }
      if(scope!=="dash"&&!(ds>0)){incomplete.push(mo);extraNote=scope==="tb"?"Chưa có Sell in tháng":"Thiếu doanh số"}
      if(lack.length&&["sua","dash"].includes(scope)){extraNote+=(extraNote?" · ":"")+"Chưa gồm "+lack.join(", ");alerts.push(mo+" · Chưa có "+lack.join(", ")+" nên chi phí tháng này có thể thấp hơn thực tế.")}
      var ckqIn=0;
      if(ckqNow>0){
        var qm=+mo.slice(5,7),qs=[qm-2,qm-1,qm].map(function(x){return mo.slice(0,4)+"-"+pad(x)});
        var have=qs.every(function(x){return out.some(function(y){return y.month===x&&y.groups})});
        if(have&&ds!==null)ckqIn=ckqNow;
        extraNote+=(extraNote?" · ":"")+"Gồm CK tích lũy quý"+(ckqIn?" (đã tính vào lũy kế Chi phí/Doanh số)":" (kỳ xem chưa đủ 3 tháng của quý nên chưa tính vào Chi phí/Doanh số)");
      }
      if(invalid&&["sua","dash"].includes(scope))extraNote+=" · Tạm tính, thiếu CTTB";
      if(scope==="basic"&&basic?.lookupError)alerts.push(mo+" · "+basic.lookupError);
      if(scope==="dash"&&!siOnly){ds=null;dc=0}
      const participant=scope==="basic"?basic?.participant:null;
      nM++; cumA += act; if (bud !== null) { cumB += bud; useA += act; useB += bud; } if (ds !== null) { cumDs += ds; cumC += dc + ckqIn; dsSum += ds; dsCost += dc + ckqIn; }
      if(scope==="tb"){tbQ+=volQ;tbC+=volQ>0?act:0}
      rows.push({ participant,ratio2:participant>0?act/participant:null,estimated:!!basic?.estimated,unmatched:basic?.unmatched,orderCount:basic?.orderCount,month: mo, note: extraNote, budget: bud, actual: act, use: bud > 0 ? act / bud : null, cumBudget: cumB, cumActual: cumA, cumUse: cumB > 0 ? cumA / cumB : null, ds: ds, rDs: ds !== null ? div(dc, ds) : null, cumRDs: cumDs > 0 ? cumC / cumDs : null, qty: scope==="tb"?volQ:undefined, perUnit: scope==="tb"&&volQ>0?act/volQ:null });
    });
    var tot = 0; Object.keys(bg).forEach(function (k) { tot += bg[k].actual; });
    var byGroup = sc.groups.map(function (k) { var g = bg[k]; return { k: k, n: g.n, budget: g.hasB ? g.budget : null, actual: g.actual, use: g.hasB && g.budget > 0 ? g.actual / g.budget : null, share: tot > 0 ? g.actual / tot : null }; });
    var keys = {}; Object.keys(mixD).concat(Object.keys(mixC)).forEach(function (k) { keys[k] = 1; });
    var td = 0, tc = 0; Object.keys(mixD).forEach(function (k) { td += mixD[k]; }); Object.keys(mixC).forEach(function (k) { tc += mixC[k]; });
    var mix = Object.keys(keys).map(function (k) { var d = mixD[k] || 0, c = mixC[k] || 0; return { key: k, ds: d, dsShare: td > 0 ? d / td : null, cost: c, costShare: tc > 0 ? c / tc : null, ratio: unit === "đ" && d > 0 && c > 0 ? c / d : null }; }).sort(function (a, b) { return (b.ds || b.cost) - (a.ds || a.cost); });
    var slotKey = scope === "si" ? "si" : scope === "sua" ? "sua" : null, slotRows = slotKey ? out.map(function (o) { return { month: o.month, v: o.slots && o.slots[slotKey] != null ? Number(o.slots[slotKey]) : null }; }) : null;
    const ds2=scope==="basic"&&rows.length&&rows.every(r=>r.participant>0)?rows.reduce((a,r)=>a+r.participant,0):null;
    return { alerts,ds2,ratio2:ds2?cumA/ds2:null,estimated:rows.some(r=>r.estimated),incomplete,volume,slotRows: slotRows, rows: rows, missing: missing, nMonths: nM, cumActual: nM ? cumA : null, cumBudget: cumB > 0 ? cumB : null, rUse: useB > 0 ? useA / useB : null, rDs: dsSum > 0 ? dsCost / dsSum : null, dsMonths: rows.filter(function(x){return x.ds!=null&&x.ds>0}).length, perUnit: tbQ>0?tbC/tbQ:null, qtyTotal: tbQ, dsSum: dsSum, siMonths: siN, siMissing: siMissing, dsLabel: scope==="dash" ? "Sell in" : "Doanh số", rKh: khT > 0 ? khD / khT : null, khDat: khD, khTong: khT, byGroup: byGroup, mix: mix, mixUnit: unit, mixDsList: Object.keys(mixD).map(function (k) { return { key: k, v: mixD[k] }; }).sort(function (a, b) { return b.v - a.v; }), mixCostList: Object.keys(mixC).map(function (k) { return { key: k, v: mixC[k] }; }).sort(function (a, b) { return b.v - a.v; }), byVung: Object.keys(vmap).map(function (k) { return { key: k, v: vmap[k] }; }).sort(function (a, b) { return b.v - a.v; }) };
  }
  var API = { SCOPES: SCOPES, range: range, build: build };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.M9CALC = API;
})(typeof window !== "undefined" ? window : this);
