/* ===== M6 · Dashboard ngân sách: lõi tính (thuần JS, chạy được bằng Node) =====
 * Chỉ ĐỌC số liệu đã có của các module (Basic/Cận date đã lưu, On top & CTTL của màn cũ, CTTB đã lưu) rồi gộp theo 6 nhóm ngân sách.
 * Không sửa công thức module nào. Tiền: cộng đủ số lẻ, làm tròn đồng một lần ở cấp tổng. */
(function (root) {
  "use strict";
  var CATS = [
    { k: "hang", n: "Khuyến mãi bằng hàng", src: "CTKM Basic (đã lưu)" }, { k: "ck", n: "Khuyến mãi chiết khấu", src: "CTKM On top" },
    { k: "clear", n: "Chương trình clear date", src: "CTKM Cận date (đã lưu)" }, { k: "si", n: "Chương trình Shop sỉ", src: "CTTL Shop sỉ" },
    { k: "sua", n: "Chương trình Shop sữa", src: "CTTB Shop sữa + CK tích lũy quý" }, { k: "tb", n: "Chương trình trưng bày", src: "CTTB Sữa, Frozen, Tủ đông Want Want × Bảng giá NPP" }];
  var TB_NAMES = { sua: "Trưng bày Sữa (lốc ADCA)", fz: "Frozen thường (thùng Frozen 201ml)", ww: "Tủ đông Want Want (thùng Frozen 201ml)" };
  function rnd(x) { return Math.round(x); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function monthEnd(mo) { var y = +mo.slice(0, 4), m = +mo.slice(5, 7); return mo + "-" + pad(new Date(Date.UTC(y, m, 0)).getUTCDate()); }
  /** Quý dương lịch chứa tháng: ["2026-10","2026-11","2026-12"] */
  function quarterOf(mo) { var y = mo.slice(0, 4), m = +mo.slice(5, 7), q0 = Math.floor((m - 1) / 3) * 3; return [1, 2, 3].map(function (i) { return y + "-" + pad(q0 + i); }); }
  function sumBy(rows, keyFn, fields) { var o = {}; rows.forEach(function (r) { var k = keyFn(r), a = o[k] = o[k] || { key: k }; fields.forEach(function (f) { a[f] = (a[f] || 0) + (Number(r[f]) || 0); }); }); return o; }
  function sorted(o, f) { return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return (b[f] || 0) - (a[f] || 0); }); }

  /** KM bằng hàng / Clear date: từ dòng tổng hợp đã lưu của KMTongHop (cấp npp). kind: basic | clear_date. run = lần tính đang dùng (null nếu chưa lưu). */
  function kmGroup(agg, run, kind, label) {
    if (!run) return { state: "missing", actual: null, notes: ["Chưa lưu kết quả " + label + " của tháng này (vào menu CTKM rồi tính và lưu)."], detail: null };
    var rows = (agg || []).filter(function (x) { return x.lv === "npp" && x.kind === kind; }), amt = 0, gq = 0; rows.forEach(function (x) { amt += Number(x.amount) || 0; gq += Number(x.giftQty) || 0; });
    var by = sumBy(rows, function (x) { return x.code; }, ["orders", "suat", "giftQty", "amount"]);
    var notes = []; if (run.missOrders > 0) notes.push(run.missOrders + " đơn thiếu giá NPP nên chưa có giá trị tiền.");
    return { state: run.missOrders > 0 ? "partial" : "ok", actual: rnd(amt), notes: notes, qty: gq, meta: { ver: run.ver, at: run.at },
      detail: { head: ["Mã CTKM", "Số đơn", "Số suất", "SL hàng KM", "Giá trị (đ)"], rows: sorted(by, "amount").map(function (x) { return [x.key, x.orders, x.suat, x.giftQty, rnd(x.amount)]; }) } };
  }

  /** Đọc số của màn cũ. rows = ROWS của màn Số suất (đã build); names = NAMES (mã -> tên chương trình). T = kết quả suaTotals() hoặc null. */
  function oldGroups(rows, names, T) {
    names = names || {};
    var ck = rows.filter(function (r) { return r.loai === "CTKM"; }), si = rows.filter(function (r) { return r.key === "si"; }), sua = rows.filter(function (r) { return r.key === "sua"; });
    var ckAmt = 0; ck.forEach(function (r) { ckAmt += Number(r.ck) || 0; });
    var byP = sumBy(ck, function (r) { return r.key; }, ["tt", "ds", "ck"]);
    var siAmt = 0; si.forEach(function (r) { siAmt += Number(r.ck) || 0; });
    var byV = sumBy(si, function (r) { return r.vung; }, ["tt", "ds", "ck"]);
    var full = !!(T && T.full), suaCk = 0, byS = {};
    if (full) { sua.forEach(function (r) { suaCk += Number(r.ck) || 0; }); byS = sumBy(sua, function (r) { return r.vung; }, ["tt", "ds", "ck"]); }
    return {
      ck: { state: "ok", actual: rnd(ckAmt), notes: [], detail: { head: ["Chương trình On top", "Số đơn", "Doanh số (đ)", "Tiền CK (đ)"], rows: sorted(byP, "ck").map(function (x) { return [names[x.key] || x.key, x.tt, rnd(x.ds), rnd(x.ck)]; }) } },
      si: { state: "ok", actual: rnd(siAmt), notes: [], detail: { head: ["Vùng", "Số KH", "Doanh số thực đạt (đ)", "Tiền CK (đ)"], rows: sorted(byV, "ck").map(function (x) { return [x.key, x.tt, rnd(x.ds), rnd(x.ck)]; }) } },
      suaCk: { full: full, actual: full ? rnd(suaCk) : null, detail: full ? { head: ["Vùng", "Số KH", "Doanh số tích lũy quý (đ)", "Tiền CK quý (đ)"], rows: sorted(byS, "ck").map(function (x) { return [x.key, x.tt, rnd(x.ds), rnd(x.ck)]; }) } : null }
    };
  }

  /** Dòng CTTB đã lưu (bỏ cột Tháng): [p,mien,vung,mp,np,kh,kn,dk,td,ds,dsTxt,dsCond,flags,kq,ly,muc,qua,...]. Chỉ lấy KH đạt, bỏ KH nằm ngoài danh sách. */
  function cttbWin(rows) {
    return (rows || []).filter(function (r) { return r[0] !== "META" && String(r[13]) === "1" && String(r[12] || "").charAt(3) !== "1"; }).map(function (r) { return { p: String(r[0]), mien: r[1], vung: r[2], mp: String(r[3]), np: r[4], kh: r[5], qua: Number(r[16]) || 0, muc: r[15] }; });
  }
  function shopGroup(cttbRows, hasCttb) {
    if (!hasCttb) return { amount: null, notes: ["Chưa lưu kết quả CTTB của tháng này (vào menu CTTB, tính và Lưu)."], rows: [] };
    var w = cttbWin(cttbRows).filter(function (r) { return r.p === "shop"; }), amt = 0; w.forEach(function (r) { amt += r.qua; });
    var by = sumBy(w.map(function (r) { return { vung: r.vung, kh: 1, qua: r.qua }; }), function (r) { return r.vung; }, ["kh", "qua"]);
    return { amount: rnd(amt), kh: w.length, notes: [], rows: sorted(by, "qua").map(function (x) { return [x.key, x.kh, rnd(x.qua)]; }) };
  }
  /** Quà trưng bày quy ra tiền: SL quà × hệ số × giá (lẻ hoặc thùng) của SKU tham chiếu, theo NPP + ngày cuối tháng. Thiếu giá: tiền 0 và đưa vào cảnh báo (KHÔNG lấy giá NPP/SKU khác). */
  function tbGroup(cttbRows, hasCttb, prices, cfg, month, priceAt) {
    if (!hasCttb) return { state: "missing", actual: null, notes: ["Chưa lưu kết quả CTTB của tháng này (vào menu CTTB, tính và Lưu)."], detail: null };
    var w = cttbWin(cttbRows).filter(function (r) { return r.p === "sua" || r.p === "fz" || r.p === "ww"; }), date = monthEnd(month), tot = 0, miss = {}, by = {}, used = {}, nm = 0;
    w.forEach(function (r) {
      var c = (cfg && cfg.gift && cfg.gift[r.p]) || {}, pr = priceAt(prices || [], r.mp, c.sku, date), unit = 0, amt = 0;
      if (pr && pr.price) { unit = Number(c.basis === "case" ? pr.price.priceCase : pr.price.priceUnit) * Number(c.mult); }
      if (!(unit > 0)) { var mk = r.p + "|" + r.mp; miss[mk] = miss[mk] || { p: r.p, mp: r.mp, np: r.np, qty: 0, sku: c.sku }; miss[mk].qty += r.qua; nm += r.qua; }
      else { amt = r.qua * unit; used[r.p + "|" + r.mp] = { p: r.p, mp: r.mp, sku: c.sku, basis: c.basis, mult: c.mult, unit: Math.round(unit * 10000) / 10000 }; }
      tot += amt;
      var k = r.p + "|" + r.mp, a = by[k] = by[k] || { p: r.p, mp: r.mp, np: r.np, vung: r.vung, kh: 0, qty: 0, amount: 0 }; a.kh++; a.qty += r.qua; a.amount += amt;
    });
    var notes = [], ml = Object.keys(miss).map(function (k) { return miss[k]; });
    if (ml.length) notes.push("Thiếu giá NPP cho " + ml.length + " (NPP, chương trình) — " + nm + " quà chưa quy ra tiền: " + ml.slice(0, 6).map(function (x) { return x.mp + " (" + x.p + ", SKU " + x.sku + ")"; }).join("; ") + (ml.length > 6 ? "…" : "") + ". Không dùng giá của NPP/SKU khác.");
    var prog = sumBy(Object.keys(by).map(function (k) { return by[k]; }), function (r) { return r.p; }, ["kh", "qty", "amount"]);
    return { state: ml.length ? "partial" : "ok", actual: rnd(tot), notes: notes, missing: ml, used: Object.keys(used).map(function (k) { return used[k]; }), byProg: prog,
      detail: { head: ["Chương trình", "NPP", "Vùng", "Số KH đạt", "SL quà", "Giá trị (đ)"], rows: Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.amount - a.amount; }).map(function (x) { return [TB_NAMES[x.p] || x.p, x.mp + (x.np ? " - " + x.np : ""), x.vung, x.kh, x.qty, rnd(x.amount)]; }) } };
  }

  /** Gộp 6 nhóm của 1 tháng. in: {month, budgets:{k:số|null}, basic:{agg,run}, clear:{agg,run}, old:{rows,names,T}|null, cttb:{rows,has}, prices, cfg, priceAt, quarter:boolean} */
  function monthResult(inp) {
    var out = {}, old = inp.old ? oldGroups(inp.old.rows || [], inp.old.names, inp.old.T) : null;
    out.hang = kmGroup(inp.basic && inp.basic.agg, inp.basic && inp.basic.run, "basic", "CTKM Basic");
    out.clear = kmGroup(inp.clear && inp.clear.agg, inp.clear && inp.clear.run, "clear_date", "CTKM Cận date");
    var noOld = { state: "missing", actual: null, notes: ["Chưa tải được dữ liệu Số suất CTKM & CTTL của tháng này (tải 3 file ở Quản lý dữ liệu và Lưu)."], detail: null };
    out.ck = old ? old.ck : noOld; out.si = old ? old.si : noOld;
    var shop = shopGroup(inp.cttb && inp.cttb.rows, inp.cttb && inp.cttb.has), notes = shop.notes.slice(), act = shop.amount, st = shop.amount === null ? "missing" : "ok", ckq = old ? old.suaCk : null;
    if (inp.quarter) {
      if (ckq && ckq.full) { act = (act || 0) + ckq.actual; if (shop.amount === null) st = "partial"; }
      else { notes.push("Chưa đủ dữ liệu 3 tháng của quý để tính CK tích lũy Shop sữa."); if (st === "ok") st = "partial"; }
    } else notes.push("CK tích lũy 3 tháng của Shop sữa được ghi nhận ở chế độ xem theo Quý (không cộng vào tháng).");
    out.sua = { state: st, actual: act === null ? null : rnd(act), notes: notes, ckQuarter: ckq && ckq.full ? ckq.actual : null,
      detail: { head: ["Vùng", "Số KH đạt", "Thưởng trưng bày Shop sữa (đ)"], rows: shop.rows, extra: ckq && ckq.detail && inp.quarter ? ckq.detail : null } };
    out.tb = tbGroup(inp.cttb && inp.cttb.rows, inp.cttb && inp.cttb.has, inp.prices, inp.cfg, inp.month, inp.priceAt);
    return out;
  }
  /** Gắn ngân sách duyệt + trạng thái sử dụng vào kết quả. */
  function withBudget(res, budgets) {
    return CATS.map(function (c) {
      var g = res[c.k], b = budgets && budgets[c.k] != null ? budgets[c.k] : null, a = g.actual;
      var pct = b > 0 && a !== null ? a / b : null, dev = b !== null && a !== null ? b - a : null, lvl = "na";
      if (g.state === "missing" || a === null) lvl = "missing"; else if (b === null) lvl = "nobudget"; else if (a > b) lvl = "over"; else if (pct >= 0.9) lvl = "warn"; else lvl = "ok";
      return { k: c.k, n: c.n, src: c.src, budget: b, actual: a, dev: dev, pct: pct, level: lvl, state: g.state, notes: g.notes || [], detail: g.detail, qty: g.qty, meta: g.meta, missing: g.missing, used: g.used, ckQuarter: g.ckQuarter };
    });
  }
  /** Cộng nhiều tháng (xem theo Quý): mỗi nhóm cộng ngân sách + thực chi; thiếu dữ liệu 1 tháng => nhóm đó 'partial' kèm nêu tháng thiếu. */
  function combine(list, opts) { // list: [{month, groups: withBudget(...)}]; opts.suaCk = {full, actual, detail} của quý (cộng ĐÚNG MỘT LẦN vào Shop sữa)
    return CATS.map(function (c, i) {
      var b = 0, hasB = false, a = 0, hasA = false, notes = [], lv = "ok", rows = [], head = null, state = "ok", miss = [];
      list.forEach(function (x) {
        var g = x.groups[i]; if (g.budget !== null) { b += g.budget; hasB = true; }
        if (g.actual !== null) { a += g.actual; hasA = true; } else miss.push(x.month);
        if (g.state === "partial") state = "partial"; g.notes.forEach(function (n) { if (notes.indexOf(n) < 0) notes.push(n); });
        if (g.detail) { head = g.detail.head; g.detail.rows.forEach(function (r) { rows.push([x.month].concat(r)); }); }
      });
      if (c.k === "sua") {
        var q = opts && opts.suaCk;
        if (q && q.full) { a += q.actual; hasA = true; if (q.detail) q.detail.rows.forEach(function (r) { rows.push(["CK quý"].concat(r.slice(0, 1), r.slice(1))); }); if (!head && q.detail) head = q.detail.head; notes.push("Đã gồm CK tích lũy quý " + q.actual.toLocaleString("vi-VN") + " đ (tính một lần cho cả quý)."); }
        else { notes.push("Chưa đủ dữ liệu 3 tháng của quý để tính CK tích lũy Shop sữa: chưa gồm khoản này."); if (state === "ok") state = "partial"; }
      }
      if (miss.length) { state = hasA ? "partial" : "missing"; notes.push("Thiếu dữ liệu tháng " + miss.join(", ") + "."); }
      var bb = hasB ? b : null, aa = hasA ? a : null, pct = bb > 0 && aa !== null ? aa / bb : null;
      if (aa === null) lv = "missing"; else if (bb === null) lv = "nobudget"; else if (aa > bb) lv = "over"; else if (pct >= 0.9) lv = "warn";
      return { k: c.k, n: c.n, src: c.src, budget: bb, actual: aa, dev: bb !== null && aa !== null ? bb - aa : null, pct: pct, level: lv, state: state, notes: notes, detail: head ? { head: ["Tháng"].concat(head), rows: rows } : null };
    });
  }
  root.M6CALC = { CATS: CATS, TB_NAMES: TB_NAMES, monthEnd: monthEnd, quarterOf: quarterOf, kmGroup: kmGroup, oldGroups: oldGroups, cttbWin: cttbWin, shopGroup: shopGroup, tbGroup: tbGroup, monthResult: monthResult, withBudget: withBudget, combine: combine };
  if (typeof module !== "undefined" && module.exports) module.exports = root.M6CALC;
})(typeof window !== "undefined" ? window : globalThis);
