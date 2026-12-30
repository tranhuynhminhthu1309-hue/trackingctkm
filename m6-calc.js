/* ===== M6 · Dashboard ngân sách: lõi tính (thuần JS, chạy được bằng Node) =====
 * Chỉ ĐỌC số liệu đã có của các module (Basic/Cận date đã lưu, On top & CTTL của màn cũ, CTTB đã lưu) rồi gộp theo 6 nhóm ngân sách.
 * Không sửa công thức module nào. Tiền: cộng đủ số lẻ, làm tròn đồng một lần ở cấp tổng. */
(function (root) {
  "use strict";
  var CATS = [
    { k: "hang", n: "Khuyến mãi bằng hàng", src: "CTKM Basic (đã lưu)" }, { k: "ck", n: "Khuyến mãi chiết khấu", src: "CTKM On top" },
    { k: "clear", n: "Chương trình clear date", src: "CTKM Cận date (đã lưu)" }, { k: "si", n: "Chương trình Shop sỉ", src: "CTTL Shop sỉ" },
    { k: "sua", n: "Chương trình Shop sữa", src: "CTTB Shop sữa + CK tích lũy quý + Hàng mẫu Sampling + PG sampling" }, { k: "tb", n: "Chương trình trưng bày", src: "CTTB Sữa, Frozen, Tủ đông Want Want × Bảng giá NPP" },
    { k: "hm", n: "Hàng mẫu (CTKM)", src: "Hàng mẫu CTKM (SL phân bổ × giá NPP)" }, { k: "vp", n: "KM cho người tiêu dùng", src: "VPKM cho KH Shop sữa (BC 2.2 × đơn giá vật phẩm)" },
    { k: "sampling", n: "Chương trình Sampling", src: "Hàng mẫu các buổi Sampling đạt (Check-in + BC 2.2)" }];
  var TB_NAMES = { sua: "Trưng bày Sữa (lốc ADCA)", fz: "Frozen thường (thùng Frozen 201ml)", ww: "Tủ đông Want Want (thùng Frozen 201ml)" };
  function rnd(x) { return Math.round(x); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function monthEnd(mo) { var y = +mo.slice(0, 4), m = +mo.slice(5, 7); return mo + "-" + pad(new Date(Date.UTC(y, m, 0)).getUTCDate()); }
  /** Quý dương lịch chứa tháng: ["2026-10","2026-11","2026-12"] */
  function prevMonth(mo) { var y = +mo.slice(0, 4), m = +mo.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } return y + "-" + pad(m); }
  function quarterOf(mo) { var y = mo.slice(0, 4), m = +mo.slice(5, 7), q0 = Math.floor((m - 1) / 3) * 3; return [1, 2, 3].map(function (i) { return y + "-" + pad(q0 + i); }); }
  function sumBy(rows, keyFn, fields) { var o = {}; rows.forEach(function (r) { var k = keyFn(r), a = o[k] = o[k] || { key: k }; fields.forEach(function (f) { a[f] = (a[f] || 0) + (Number(r[f]) || 0); }); }); return o; }
  function nk(x) { return String(x == null ? "" : x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toUpperCase().replace(/\s+/g, " ").trim(); }
  var CN_GROUPS = ["Bánh gạo", "Snack", "Kẹo", "Bánh ngọt", "Đông lạnh (Frozen)", "Thạch", "TUDD (sữa)", "TUDD - Yogurt", "Combo", "BGC"], CN_WATER = [4, 5, 6, 7];
  function drv(title, rows, unit) { return { title: title, unit: unit || "đ", rows: rows.map(function (r) { return { key: r.key, cur: r.cur }; }) }; }
  function sorted(o, f) { return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return (b[f] || 0) - (a[f] || 0); }); }

  /** KM bằng hàng / Clear date: từ dòng tổng hợp đã lưu của KMTongHop (cấp npp). kind: basic | clear_date. run = lần tính đang dùng (null nếu chưa lưu). */
  function kmGroup(agg, run, kind, label) {
    if (!run) return { state: "missing", actual: null, notes: ["Chưa lưu kết quả " + label + " của tháng này (vào menu CTKM rồi tính và lưu)."], detail: null };
    var rows = (agg || []).filter(function (x) { return x.lv === "npp" && x.kind === kind; }), amt = 0, gq = 0; rows.forEach(function (x) { amt += Number(x.amount) || 0; gq += Number(x.giftQty) || 0; });
    var by = sumBy(rows, function (x) { return x.code; }, ["orders", "suat", "giftQty", "amount"]);
    var notes = []; if (run.missOrders > 0) notes.push(run.missOrders + " đơn thiếu giá NPP nên chưa có giá trị tiền.");
    var bySku = sumBy((agg || []).filter(function (x) { return x.lv === "sku" && x.kind === kind; }), function (x) { return x.key; }, ["amount"]), byVung = sumBy(rows, function (x) { return x.vung; }, ["amount"]);
    var dr = [drv("Chương trình (mã CTKM)", sorted(by, "amount").map(function (x) { return { key: x.key, cur: x.amount }; })), drv("Sản phẩm hàng KM (SKU)", sorted(bySku, "amount").map(function (x) { return { key: x.key, cur: x.amount }; })), drv("Vùng", sorted(byVung, "amount").map(function (x) { return { key: x.key, cur: x.amount }; }))];
    return { state: run.missOrders > 0 ? "partial" : "ok", actual: rnd(amt), notes: notes, qty: gq, meta: { ver: run.ver, at: run.at }, drivers: dr,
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
      ck: { state: "ok", actual: rnd(ckAmt), ex: { ds: rnd(ck.reduce(function (t, r) { return t + (Number(r.ds) || 0); }, 0)) || null, mixDs: mixList(Object.keys(byP).reduce(function (o, k) { o[names[k] || k] = byP[k].ds || 0; return o; }, {})), mixCost: mixList(Object.keys(byP).reduce(function (o, k) { o[names[k] || k] = byP[k].ck || 0; return o; }, {})), unit: "đ", kh: null }, notes: [], drivers: [drv("Chương trình On top", sorted(byP, "ck").map(function (x) { return { key: names[x.key] || x.key, cur: x.ck }; })), drv("Vùng", sorted(sumBy(ck, function (r) { return r.vung; }, ["ck"]), "ck").map(function (x) { return { key: x.key, cur: x.ck }; }))], detail: { head: ["Chương trình On top", "Số đơn", "Doanh số (đ)", "Tiền CK (đ)"], rows: sorted(byP, "ck").map(function (x) { return [names[x.key] || x.key, x.tt, rnd(x.ds), rnd(x.ck)]; }) } },
      si: { state: "ok", actual: rnd(siAmt), total: rnd(siAmt), byV: byV, vk: si.reduce(function (o, r) { o[r.vung] = r.vk; return o; }, {}), dsRows: rnd(si.reduce(function (t, r) { return t + (Number(r.ds) || 0); }, 0)), notes: [], detail: { head: ["Vùng", "Số KH", "Doanh số thực đạt (đ)", "Tiền CK (đ)"], rows: sorted(byV, "ck").map(function (x) { return [x.key, x.tt, rnd(x.ds), rnd(x.ck)]; }) } },
      suaCk: { full: full, actual: full ? rnd(suaCk) : null, ds: full ? rnd(sua.reduce(function (t, r) { return t + (Number(r.ds) || 0); }, 0)) : null, kh: full ? sua.length : null, detail: full ? { head: ["Vùng", "Số KH", "Doanh số tích lũy quý (đ)", "Tiền CK quý (đ)"], rows: sorted(byS, "ck").map(function (x) { return [x.key, x.tt, rnd(x.ds), rnd(x.ck)]; }) } : null }
    };
  }


  /** Shop sỉ - ngành nước = tổng CK Shop sỉ × (DS ngành nước của KH Shop sỉ ÷ tổng DS các KH Shop sỉ). Ngành nước = Đông lạnh (Frozen các loại) + TUDD + TUDD-Yogurt (sữa các loại) + Thạch (Jelly).
   *  si = kết quả oldGroups().si (tổng CK), cn = [{ct, kh, vung, ds, g[10]}] từ BC 5.8 đã lưu (CTTLNhom). Thiếu doanh số nhóm hàng: không đoán, trả missing. */
  function siWater(si, cn) {
    var rows = (cn || []).filter(function (x) { return x.ct === "si"; });
    if (!rows.length) return { state: "missing", actual: null, notes: ["Chưa có doanh số theo nhóm hàng của Shop sỉ tháng này nên chưa tính được ngành nước: vào Quản lý dữ liệu, tải lại BC 5.8 rồi bấm Lưu."], detail: null, drivers: [], meta: null };
    var dsAll = 0, water = 0, gs = []; for (var i = 0; i < 10; i++) gs.push(0);
    var perV = {};
    rows.forEach(function (x) { var w = 0; CN_WATER.forEach(function (j) { w += Number(x.g[j]) || 0; }); dsAll += Number(x.ds) || 0; water += w; for (var i = 0; i < 10; i++) gs[i] += Number(x.g[i]) || 0; var k = nk(x.vung), a = perV[k] = perV[k] || { vung: x.vung, kh: 0, ds: 0, w: 0 }; a.kh++; a.ds += Number(x.ds) || 0; a.w += w; });
    var ratio = dsAll > 0 ? water / dsAll : 0, ckTot = si.total || 0, act = rnd(ckTot * ratio), notes = [];
    if (si.dsRows > 0 && Math.abs(dsAll - si.dsRows) / si.dsRows > 0.01) notes.push("Doanh số theo nhóm hàng (" + rnd(dsAll).toLocaleString("vi-VN") + " đ) lệch doanh số Shop sỉ ở màn Số suất (" + si.dsRows.toLocaleString("vi-VN") + " đ): kiểm tra BC 5.8 đã Lưu cùng đợt.");
    var ckV = {}; Object.keys(si.byV || {}).forEach(function (v) { ckV[nk(v)] = si.byV[v].ck || 0; });
    var drows = Object.keys(perV).map(function (k) { return perV[k]; }).sort(function (a, b) { return b.w - a.w; });
    var tr = drows.map(function (a) { var ck = ckV[nk(a.vung)] || 0; return [a.vung, a.kh, rnd(a.ds), rnd(a.w), a.ds > 0 ? Math.round(a.w / a.ds * 1000) / 10 + "%" : "–", rnd(ck), rnd(ck * ratio)]; });
    tr.push(["Tổng", rows.length, rnd(dsAll), rnd(water), Math.round(ratio * 1000) / 10 + "%", rnd(ckTot), act]);
    var siMd = {}, siMc = {}; gs.forEach(function (v, i) { if (CN_WATER.indexOf(i) < 0) return; siMd[CN_GROUPS[i]] = v; if (dsAll > 0) siMc[CN_GROUPS[i]] = ckTot * v / dsAll; });
    return { state: "ok", actual: act, ex: { ds: rnd(water) || null, mixDs: mixList(siMd), mixCost: mixList(siMc), unit: "đ", kh: null, note: "CK ngành nước phân bổ theo doanh số từng nhóm nước" }, notes: notes, meta: { ratio: ratio, ckTotal: rnd(ckTot), water: rnd(water), dsAll: rnd(dsAll), kh: rows.length },
      drivers: [drv("Nhóm sản phẩm ngành nước (doanh số khách Shop sỉ)", gs.map(function (v, i) { return { key: CN_GROUPS[i], cur: v, w: CN_WATER.indexOf(i) >= 0 }; }).filter(function (x) { return x.w; }).sort(function (a, b) { return b.cur - a.cur; })), drv("Vùng (CK ngành nước phân bổ theo tỷ lệ chung)", drows.map(function (a) { return { key: a.vung, cur: (ckV[nk(a.vung)] || 0) * ratio }; }).sort(function (a, b) { return b.cur - a.cur; }))],
      detail: { head: ["Vùng", "Số KH", "DS thực đạt (đ)", "DS ngành nước (đ)", "Tỷ lệ nước", "CK Shop sỉ (đ)", "CK ngành nước (đ)"], rows: tr } };
  }

  /** Dòng CTTB đã lưu (bỏ cột Tháng): [p,mien,vung,mp,np,kh,kn,dk,td,ds,dsTxt,dsCond,flags,kq,ly,muc,qua,...]. Chỉ lấy KH đạt, bỏ KH nằm ngoài danh sách. */
  function cttbWin(rows) {
    return (rows || []).filter(function (r) { return r[0] !== "META" && String(r[13]) === "1" && String(r[12] || "").charAt(3) !== "1"; }).map(function (r) { return { p: String(r[0]), mien: r[1], vung: r[2], mp: String(r[3]), np: r[4], kh: r[5], qua: Number(r[16]) || 0, muc: r[15] }; });
  }
  function shopGroup(cttbRows, hasCttb) {
    if (!hasCttb) return { amount: null, notes: ["Chưa lưu kết quả CTTB của tháng này (vào menu CTTB, tính và Lưu)."], rows: [] };
    var w = cttbWin(cttbRows).filter(function (r) { return r.p === "shop"; }), amt = 0; w.forEach(function (r) { amt += r.qua; });
    var by = sumBy(w.map(function (r) { return { vung: r.vung, kh: 1, qua: r.qua }; }), function (r) { return r.vung; }, ["kh", "qua"]);
    return { amount: rnd(amt), kh: w.length, notes: [], rows: sorted(by, "qua").map(function (x) { return [x.key, x.kh, rnd(x.qua)]; }), drivers: [drv("Vùng (thưởng Shop sữa)", sorted(by, "qua").map(function (x) { return { key: x.key, cur: x.qua }; })), drv("Số KH đạt theo vùng", sorted(by, "kh").map(function (x) { return { key: x.key, cur: x.kh }; }), "KH")] };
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
    var byN = sumBy(Object.keys(by).map(function (k) { return by[k]; }), function (r) { return r.mp + (r.np ? " - " + r.np : ""); }, ["amount"]);
    var tdrv = [drv("Chương trình trưng bày", sorted(prog, "amount").map(function (x) { return { key: TB_NAMES[x.key] || x.key, cur: x.amount }; })), drv("NPP", sorted(byN, "amount").map(function (x) { return { key: x.key, cur: x.amount }; })), drv("SL quà theo chương trình", sorted(prog, "qty").map(function (x) { return { key: TB_NAMES[x.key] || x.key, cur: x.qty }; }), "quà")];
    return { state: ml.length ? "partial" : "ok", actual: rnd(tot), notes: notes, drivers: tdrv, missing: ml, used: Object.keys(used).map(function (k) { return used[k]; }), byProg: prog,
      detail: { head: ["Chương trình", "NPP", "Vùng", "Số KH đạt", "SL quà", "Giá trị (đ)"], rows: Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.amount - a.amount; }).map(function (x) { return [TB_NAMES[x.p] || x.p, x.mp + (x.np ? " - " + x.np : ""), x.vung, x.kh, x.qty, rnd(x.amount)]; }) } };
  }

  /** Gói số liệu Phase 6 (Hàng mẫu CTKM, Hàng mẫu Sampling, PG sampling, VPKM) của 1 tháng cho Dashboard.
   *  M = M7CALC; d = kết quả m7.get của tháng (null nếu không đọc được); opts = {month, prices, priceAt}. Chỉ ĐỌC, dùng đúng hàm tính của các trang Phase 6. */
  function m7Pack(M, d, opts) {
    if (!d || d.ok === false) return null;
    var hm = M.calcHm(d.hmcfg || { lines: [] }, d.nv || [], opts), sp = M.calcSp(d.spcfg || { lines: [] }, opts), pg = M.calcPg(Object.assign({}, M.DEFAULT_PG, d.pgcfg || {}), d.pg || []), vp = M.calcVp(d.vpcfg || M.DEFAULT_VP, d.vp || []), sb = M.calcSb(d.sbcfg || M.DEFAULT_SB, d.sb || [], opts);
    var byV = M.groupHm(hm, "vung"), vv = M.groupBy(vp.rows.map(function (r) { return { vung: r.vung, value: r.value }; }), "vung", ["value"]);
    var sbV = M.groupBy(sb.rows.map(function (r) { return { vung: r.vung, hm: r.hm }; }), "vung", ["hm"]);
    return {
      sb: { ex: (function () { var gm = {}, ds = 0; sb.rows.forEach(function (r) { if (!r.dat) return; ds += Number(r.ds) || 0; Object.keys(r.g || {}).forEach(function (k) { gm[k] = (gm[k] || 0) + (Number(r.g[k]) || 0); }); }); return { ds: ds > 0 ? Math.round(ds) : null, mixDs: mixList(gm), mixCost: mixList(sb.bySku.reduce(function (o, l) { o[((l.loai === "tt" ? "Tập trung " : "Điểm bán ") + l.sku + " " + (l.name || "")).trim()] = l.value; return o; }, {})), unit: "thùng", kh: sb.total.buoi ? { dat: sb.total.dat, tong: sb.total.buoi } : null }; })(), has: (d.sb || []).length > 0, total: sb.total.hm, buoi: sb.total.buoi, dat: sb.total.dat, warnings: sb.warnings || [], byVung: sbV.map(function (x) { return { key: x.key || "(không vùng)", cur: x.hm }; }), byLine: sb.bySku.map(function (l) { return { key: ((l.loai === "tt" ? "Tập trung " : "Điểm bán ") + l.sku + " " + (l.name || "")).trim(), cur: l.value }; }) },
      hm: { has: (hm.lines || []).length > 0 && (hm.rows || []).length > 0, total: hm.total, warnings: hm.warnings || [], byVung: byV.map(function (x) { return { key: x.vung || "(không vùng)", cur: x.value }; }), byLine: (hm.lines || []).map(function (l) { return { key: (l.sku + " " + (l.name || "")).trim(), cur: l.value }; }) },
      sp: { has: (sp.lines || []).length > 0, total: sp.total, warnings: sp.warnings || [], byLine: (sp.lines || []).map(function (l) { return { key: (l.sku + " " + (l.name || "")).trim(), cur: l.value }; }) },
      pg: { has: (pg.rows || []).length > 0, total: pg.total.total, warnings: pg.warnings || [], parts: { vatDung: pg.total.vatDung, base: pg.total.base, kpi: pg.total.kpi }, byVung: M.groupBy(pg.rows.map(function (r) { return { vung: r.vung, t: r.total }; }), "vung", ["t"]).map(function (x) { return { key: x.key || "(không vùng)", cur: x.t }; }) },
      vp: { has: (vp.rows || []).length > 0, total: vp.total.value, warnings: vp.warnings || [], byVung: vv.map(function (x) { return { key: x.key || "(không vùng)", cur: x.value }; }), byItem: vp.groups.map(function (g) { return { key: g.ten, cur: Math.round((vp.total.qty[g.ten] || 0) * g.gia) }; }) }
    };
  }
  function warnNotes(w) { return (w || []).filter(function (x) { return x.level !== "info"; }).slice(0, 3).map(function (x) { return x.msg; }); }
  /** Gộp các nhóm của 1 tháng. in: {month, budgets:{k:số|null}, basic:{agg,run}, clear:{agg,run}, old:{rows,names,T}|null, cttb:{rows,has}, prices, cfg, priceAt, quarter:boolean} */
  /** Chỉ số phụ cho Lũy kế / Tỷ trọng / Tỷ lệ CTKM (không đổi số thực chi): ds = doanh số cơ sở của chương trình, dsCost = chi phí tương ứng với doanh số đó,
   *  mixDs / mixCost = tỷ trọng theo nhóm hàng (unit: đ hoặc thùng), kh = {dat, tong} khi có đủ hai số. Thiếu nguồn: để null (không đoán). */
  function mixList(o) { return Object.keys(o).map(function (k) { return { key: k, v: o[k] }; }).filter(function (x) { return x.v; }).sort(function (a, b) { return b.v - a.v; }); }
  function kmEx(agg, run, kind, prices) {
    if (!run) return null;
    var participant=null,pfx = "CD|", ds = 0, md = {}, mc = {}, grp = {}; (prices || []).forEach(function (p) { if (p.sku && p.group && !grp[p.sku]) grp[p.sku] = p.group; });
    (agg || []).forEach(function (x) {
      if (x.lv === "ds") { var cd = String(x.code).indexOf(pfx) === 0; if (String(x.code).indexOf("SN|") === 0) return; if ((kind === "clear_date") !== cd) return; var g = cd ? String(x.code).slice(pfx.length) : x.code; if(String(g).startsWith("BP|")){participant=(participant||0)+Number(x.sales||0);g=g.slice(3)}
      ds += Number(x.sales) || 0; md[g] = (md[g] || 0) + (Number(x.sales) || 0); }
      else if (x.lv === "sku" && x.kind === kind) { var gg = grp[x.key] || "(Chưa có nhóm hàng)"; mc[gg] = (mc[gg] || 0) + (Number(x.amount) || 0); }
    });
    return { participant, ds: ds > 0 ? rnd(ds) : null, mixDs: mixList(md), mixCost: mixList(mc), unit: "đ", kh: null };
  }
  function periodError(rows,month){
    const meta=(rows||[]).find(r=>r[0]==="META");
    if(!meta)return "";
    let info;
    try{info=JSON.parse(meta[22])}catch(e){return "Không đọc được thông tin kỳ CTTB"}
    if(info.ky&&month&&info.ky!==month)return "BC 7.2 khác kỳ lưu "+month;
    return (info.W||[]).find(w=>/BC 7\.2 là kỳ .*file doanh số chỉ có tháng/i.test(w))||"";
  }
  function monthResult(inp) {
    const invalid=periodError(inp.cttb?.rows,inp.month);
    if(invalid)inp={...inp,cttb:{...inp.cttb,has:false}};
    var out = {}, old = inp.old ? oldGroups(inp.old.rows || [], inp.old.names, inp.old.T) : null;
    out.hang = kmGroup(inp.basic && inp.basic.agg, inp.basic && inp.basic.run, "basic", "CTKM Basic"); out.hang.ex = kmEx(inp.basic && inp.basic.agg, inp.basic && inp.basic.run, "basic", inp.prices);
    out.clear = kmGroup(inp.clear && inp.clear.agg, inp.clear && inp.clear.run, "clear_date", "CTKM Cận date"); out.clear.ex = kmEx(inp.clear && inp.clear.agg, inp.clear && inp.clear.run, "clear_date", inp.prices);
    var noOld = { state: "missing", actual: null, notes: ["Chưa tải được dữ liệu Số suất CTKM & CTTL của tháng này (tải 3 file ở Quản lý dữ liệu và Lưu)."], detail: null };
    out.ck = old ? old.ck : noOld; out.si = old ? siWater(old.si, inp.cn && inp.cn.rows) : noOld;
    if (old && out.si.state === "missing" && !(inp.cn && inp.cn.rows && inp.cn.rows.length)) out.si.ckTotal = old.si.total;
    var shop = shopGroup(inp.cttb && inp.cttb.rows, inp.cttb && inp.cttb.has), notes = shop.notes.slice(), act = shop.amount, st = shop.amount === null ? "missing" : "ok", ckq = old ? old.suaCk : null;
    if (inp.quarter) {
      if (ckq && ckq.full) { act = (act || 0) + ckq.actual; if (shop.amount === null) st = "partial"; }
      else { notes.push("Chưa đủ dữ liệu 3 tháng của quý để tính CK tích lũy Shop sữa."); if (st === "ok") st = "partial"; }
    } else notes.push("CK tích lũy 3 tháng của Shop sữa được ghi nhận ở chế độ xem theo Quý (không cộng vào tháng).");
    var m7 = inp.m7 || null, parts = [], miss7 = [];
    parts.push({ key: "CTTB Shop sữa", cur: shop.amount === null ? 0 : shop.amount });
    if (inp.quarter) parts.push({ key: "CK tích lũy quý", cur: ckq && ckq.full ? ckq.actual : 0 });
    if (!m7) { notes.push("Chưa đọc được Hàng mẫu Sampling và PG sampling của tháng " + inp.month + " (cần quyền admin hoặc chưa kết nối): chưa gồm hai khoản này."); if (st === "ok") st = "partial"; }
    else {
      if (m7.sp.has) { act = (act || 0) + m7.sp.total; parts.push({ key: "Hàng mẫu Sampling", cur: m7.sp.total }); if (st === "missing") st = "partial"; notes = notes.concat(warnNotes(m7.sp.warnings)); } else miss7.push("Hàng mẫu Sampling");
      if (m7.pg.has) { act = (act || 0) + m7.pg.total; parts.push({ key: "PG sampling", cur: m7.pg.total }); if (st === "missing") st = "partial"; notes = notes.concat(warnNotes(m7.pg.warnings)); } else miss7.push("PG sampling");
      if (miss7.length) notes.push("Chưa nhập " + miss7.join(", ") + " tháng " + inp.month + " (tính 0).");
    }
    if(invalid)notes.unshift(invalid);
    var sd = (shop.drivers || []).slice(); if (m7 && (m7.sp.has || m7.pg.has)) sd.unshift(drv("Cấu phần ngân sách Shop sữa", parts));
    out.sua = { state: st, actual: act === null ? null : rnd(act), notes: notes, drivers: sd, ckQuarter: ckq && ckq.full ? ckq.actual : null, parts: parts,
      detail: { head: ["Vùng", "Số KH đạt", "Thưởng trưng bày Shop sữa (đ)"], rows: shop.rows, extra: ckq && ckq.detail && inp.quarter ? ckq.detail : null } };
    var shopRows = (inp.cttb && inp.cttb.rows || []).filter(function (r) { return r[0] === "shop" && String(r[12] || "").charAt(3) !== "1"; }), shopDs = 0, shopDat = 0, cnSua = ((inp.cn && inp.cn.rows) || []).filter(function (x) { return x.ct === "sua"; }), cnMd = {};
    // Cột 9 là số thùng. Lấy doanh số đồng từ BC 5.8 hoặc bản lưu CTTB.
    var milkByCode = Object.create(null);
    const code=v=>String(v??"").replace(/\s+/g,"").toUpperCase().replace(/^(\d+)\.0+$/,"$1");
    cnSua.forEach(function(x){
      if(x.g && x.g.length >= 8) milkByCode[code(x.kh)]=(milkByCode[code(x.kh)]||0)+(+x.g[6]||0)+(+x.g[7]||0);
    });
    shopRows.forEach(function (r) {
      var current=milkByCode[code(r[5])];
      shopDs += current==null ? (Number(String(r[22]||"").split("\u241F")[3])||0) : current;
       if (String(r[13]) === "1") shopDat++; });
    cnSua.forEach(function (x) { for (var i = 0; i < 10; i++) if (CN_WATER.indexOf(i) >= 0) cnMd[CN_GROUPS[i]] = (cnMd[CN_GROUPS[i]] || 0) + (Number(x.g && x.g[i]) || 0); });
    out.sua.ex = { ds: shopDs > 0 ? rnd(shopDs) : null, invalid, lack: (!m7 ? ["Hàng mẫu Sampling", "PG sampling"] : miss7.slice()), dsCost: act, mixDs: mixList(cnMd), mixCost: [], unit: "đ", kh: !invalid&&shopRows.length ? { dat: shopDat, tong: shopRows.length } : null, ckq: ckq && ckq.full ? { actual: ckq.actual, ds: ckq.ds, kh: ckq.kh } : null };
    out.hm = !m7 ? { state: "missing", actual: null, notes: ["Chưa đọc được dữ liệu Hàng mẫu CTKM của tháng " + inp.month + " (cần quyền admin hoặc chưa kết nối)."], detail: null }
      : !m7.hm.has ? { state: "missing", actual: null, notes: ["Chưa nhập Hàng mẫu CTKM tháng " + inp.month + " (chọn sản phẩm/số lượng và tải định biên nhân sự ở CTKM → Hàng mẫu)."].concat(warnNotes(m7.hm.warnings)), detail: null }
      : { state: (m7.hm.warnings || []).some(function (w) { return /giá/i.test(w.msg); }) ? "partial" : "ok", actual: rnd(m7.hm.total), notes: warnNotes(m7.hm.warnings), drivers: [drv("Vùng", m7.hm.byVung), drv("Sản phẩm", m7.hm.byLine)], detail: { head: ["Vùng", "Thành tiền (đ)"], rows: m7.hm.byVung.map(function (x) { return [x.key, rnd(x.cur)]; }) } };
    out.vp = !m7 ? { state: "missing", actual: null, notes: ["Chưa đọc được dữ liệu VPKM của tháng " + inp.month + " (cần quyền admin hoặc chưa kết nối)."], detail: null }
      : !m7.vp.has ? { state: "missing", actual: null, notes: ["Chưa tải BC 2.2 cho VPKM tháng " + inp.month + " (Shop sữa → VPKM cho KH)."].concat(warnNotes(m7.vp.warnings)), detail: null }
      : { state: "ok", actual: rnd(m7.vp.total), notes: warnNotes(m7.vp.warnings), drivers: [drv("Vùng", m7.vp.byVung), drv("Vật phẩm", m7.vp.byItem)], detail: { head: ["Vùng", "Thành tiền (đ)"], rows: m7.vp.byVung.map(function (x) { return [x.key, rnd(x.cur)]; }) } };
    out.sampling = !m7 ? { state: "missing", actual: null, notes: ["Chưa đọc được dữ liệu Sampling của tháng " + inp.month + " (cần quyền admin hoặc chưa kết nối)."], detail: null }
      : !(m7.sb && m7.sb.has) ? { state: "missing", actual: null, notes: ["Chưa tải Check-in và BC 2.2 cho chương trình Sampling tháng " + inp.month + " (menu Sampling)."].concat(warnNotes(m7.sb && m7.sb.warnings)), detail: null }
      : { state: (m7.sb.warnings || []).some(function (w) { return /giá|Chưa chọn/i.test(w.msg); }) ? "partial" : "ok", actual: rnd(m7.sb.total), notes: ["Ngân sách Sampling = giá trị hàng mẫu của " + m7.sb.dat + " / " + m7.sb.buoi + " buổi đạt (có check-in đủ giờ và có doanh số BC 2.2)."].concat(warnNotes(m7.sb.warnings)), drivers: [drv("Vùng", m7.sb.byVung), drv("Sản phẩm", m7.sb.byLine)], detail: { head: ["Vùng", "Hàng mẫu (đ)"], rows: m7.sb.byVung.map(function (x) { return [x.key, rnd(x.cur)]; }) } };
    out.tb = tbGroup(inp.cttb && inp.cttb.rows, inp.cttb && inp.cttb.has, inp.prices, inp.cfg, inp.month, inp.priceAt);
    var tbRows = (inp.cttb && inp.cttb.rows || []).filter(function (r) { return r[0] !== "META" && (r[0] === "sua" || r[0] === "fz" || r[0] === "ww") && String(r[12] || "").charAt(3) !== "1"; }), tbDs = 0, tbMoney=0, complete=true, tbDat = 0, tbMd = {};
    tbRows.forEach(function (r) {
      const fields=String(r[22]||"").split("\u241F");
      if(fields[1]==="VND"&&fields[2]&&Number.isFinite(+fields[2]))tbMoney+=Number(fields[2]);
      else if(+r[9]>0)complete=false;
      var d = Number(r[9]) || 0; tbDs += d; tbMd[TB_NAMES[r[0]] || r[0]] = (tbMd[TB_NAMES[r[0]] || r[0]] || 0) + d; if (String(r[13]) === "1") tbDat++; });
    out.tb.ex = tbRows.length ? { ds: tbDs > 0 ? rnd(tbDs) : null, cartons:tbDs, mixDs: mixList(tbMd), mixCost: mixList((out.tb.drivers && out.tb.drivers[0] ? out.tb.drivers[0].rows : []).reduce(function (o, r) { o[r.key] = r.cur; return o; }, {})), unit: "thùng", kh: { dat: tbDat, tong: tbRows.length } } : null;
    const meta=inp.cttb?.rows?.find(r=>r[0]==="META");
    if(!invalid&&meta&&out.tb.ex){
      const warning=JSON.parse(meta[22]).W?.find(w=>w.includes("Chưa có danh sách tủ đông"));
      if(warning){out.tb.ex.warning=warning;out.tb.notes.push(warning)}
    }
    if(invalid){out.tb.ex={invalid};out.tb.notes=[invalid]}
    if (out.sampling && out.sampling.actual !== null && m7 && m7.sb) out.sampling.ex = m7.sb.ex || null;
    return out;
  }
  /** Gắn ngân sách duyệt + trạng thái sử dụng vào kết quả. */
  function withBudget(res, budgets) {
    return CATS.map(function (c) {
      var g = res[c.k], b = budgets && budgets[c.k] != null ? budgets[c.k] : null, a = g.actual;
      var pct = b > 0 && a !== null ? a / b : null, dev = b !== null && a !== null ? b - a : null, lvl = "na";
      if (g.state === "later") lvl = "later"; else if (g.state === "missing" || a === null) lvl = "missing"; else if (b === null) lvl = "nobudget"; else if (a > b) lvl = "over"; else if (pct >= 0.9) lvl = "warn"; else lvl = "ok";
      return { k: c.k, n: c.n, src: c.src, budget: b, actual: a, dev: dev, pct: pct, level: lvl, state: g.state, notes: g.notes || [], detail: g.detail, qty: g.qty, meta: g.meta, missing: g.missing, used: g.used, ckQuarter: g.ckQuarter, drivers: g.drivers || [], ex: g.ex || null };
    });
  }
  /** Cộng nhiều tháng (xem theo Quý): mỗi nhóm cộng ngân sách + thực chi; thiếu dữ liệu 1 tháng => nhóm đó 'partial' kèm nêu tháng thiếu. */
  function combine(list, opts) { // list: [{month, groups: withBudget(...)}]; opts.suaCk = {full, actual, detail} của quý (cộng ĐÚNG MỘT LẦN vào Shop sữa)
    return CATS.map(function (c, i) {
      var later = false, b = 0, hasB = false, a = 0, hasA = false, notes = [], lv = "ok", rows = [], head = null, state = "ok", miss = [];
      list.forEach(function (x) {
        var g = x.groups[i]; if (g.budget !== null) { b += g.budget; hasB = true; }
        if (g.actual !== null) { a += g.actual; hasA = true; } else if (g.state !== "later") miss.push(x.month);
        if (g.state === "later") later = true;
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
      if (later) { lv = "later"; state = "later"; } else if (aa === null) lv = "missing"; else if (bb === null) lv = "nobudget"; else if (aa > bb) lv = "over"; else if (pct >= 0.9) lv = "warn";
      return { k: c.k, n: c.n, src: c.src, budget: bb, actual: aa, dev: bb !== null && aa !== null ? bb - aa : null, pct: pct, level: lv, state: state, notes: notes, detail: head ? { head: ["Tháng"].concat(head), rows: rows } : null };
    });
  }


  /** Phân tích nguyên nhân chi tiêu của 1 nhóm: so với tháng trước (nếu có), chỉ ra mục đóng góp tăng/giảm nhiều nhất theo từng chiều (chương trình, SKU, vùng, nhóm sản phẩm...). Thuần đọc số, không suy đoán ngoài dữ liệu. */
  function fm(n) { return Math.round(n).toLocaleString("vi-VN"); }
  function fp(x) { return (Math.round(x * 1000) / 10).toLocaleString("vi-VN") + "%"; }
  function analyze(g, prev, prevMonth) {
    var out = { k: g.k, n: g.n, level: g.level, lines: [], tables: [], hasPrev: !!(prev && prev.actual !== null) };
    if (g.actual === null) { out.lines.push("Chưa có số thực chi nên chưa phân tích được."); return out; }
    if (g.budget !== null) {
      if (g.actual > g.budget) out.lines.push("Thực chi " + fm(g.actual) + " đ, vượt ngân sách duyệt " + fm(g.budget) + " đ là " + fm(g.actual - g.budget) + " đ (đạt " + fp(g.actual / g.budget) + ").");
      else out.lines.push("Thực chi " + fm(g.actual) + " đ, bằng " + fp(g.budget > 0 ? g.actual / g.budget : 0) + " ngân sách duyệt " + fm(g.budget) + " đ" + (g.budget - g.actual < g.budget * 0.1 ? " (còn " + fm(g.budget - g.actual) + " đ)." : "."));
    } else out.lines.push("Thực chi " + fm(g.actual) + " đ; chưa có ngân sách duyệt để so sánh.");
    var pv = out.hasPrev ? prev : null;
    if (pv) {
      var d = g.actual - pv.actual, tr = pv.actual > 0 ? " (" + (d >= 0 ? "+" : "−") + fp(Math.abs(d) / pv.actual) + ")" : "";
      var line = "So với tháng " + prevMonth + ": chi " + (d > 0 ? "tăng " : d < 0 ? "giảm " : "không đổi ") + (d ? fm(Math.abs(d)) + " đ" + tr : "");
      if (g.budget !== null && pv.budget !== null) { var bd = g.budget - pv.budget; line += "; ngân sách duyệt " + (bd > 0 ? "tăng " + fm(bd) + " đ" : bd < 0 ? "giảm " + fm(-bd) + " đ" : "không đổi"); if (g.actual > g.budget && pv.actual <= pv.budget) line += "; tháng trước chưa vượt"; else if (g.actual > g.budget && pv.actual > pv.budget) line += "; tháng trước cũng vượt"; }
      out.lines.push(line + ".");
    } else out.lines.push("Chưa có số tháng " + (prevMonth || "trước") + " để so sánh; chỉ nêu cơ cấu của tháng này.");
    if (g.k === "si" && g.meta && g.meta.ratio != null) out.lines.push("Tỷ lệ doanh số ngành nước của khách Shop sỉ: " + fp(g.meta.ratio) + " (" + fm(g.meta.water) + " / " + fm(g.meta.dsAll) + " đ) × tổng CK Shop sỉ " + fm(g.meta.ckTotal) + " đ" + (pv && pv.meta && pv.meta.ratio != null ? "; tháng trước tỷ lệ " + fp(pv.meta.ratio) + ", tổng CK " + fm(pv.meta.ckTotal) + " đ" : "") + ".");
    (g.drivers || []).forEach(function (d) {
      if (!d.rows.length) return;
      var pd = pv ? (pv.drivers || []).filter(function (x) { return x.title === d.title; })[0] : null, pm = {}, keys = {}, cm = {}, tot = 0, up = 0;
      if (pd) pd.rows.forEach(function (r) { pm[r.key] = r.cur; keys[r.key] = 1; }); d.rows.forEach(function (r) { cm[r.key] = r.cur; keys[r.key] = 1; tot += r.cur; });
      var rows = Object.keys(keys).map(function (k) { var c = cm[k] || 0, p = pd ? (pm[k] || 0) : null; return { key: k, cur: c, prev: p, delta: p === null ? null : c - p, isNew: p !== null && p === 0 && c > 0 }; });
      if (pd) { rows.forEach(function (r) { if (r.delta > 0) up += r.delta; }); rows.sort(function (a, b) { return Math.abs(b.delta) - Math.abs(a.delta); }); } else rows.sort(function (a, b) { return b.cur - a.cur; });
      rows.forEach(function (r) { r.share = pd ? (r.delta > 0 && up > 0 ? r.delta / up : null) : (tot > 0 ? r.cur / tot : null); });
      var u = d.unit === "đ" ? " đ" : " " + d.unit, f = function (r) { return r.key + " " + (pd ? "+" + fm(r.delta) + u : fm(r.cur) + u) + (r.isNew ? " (mới phát sinh)" : "") + (r.share !== null && r.share >= 0.01 ? ", " + fp(r.share) + (pd ? " mức tăng" : " tổng") : ""); };
      if (pd) {
        var inc = rows.filter(function (r) { return r.delta > 0; }).slice(0, 3), dec = rows.filter(function (r) { return r.delta < 0; }).sort(function (a, b) { return a.delta - b.delta; }).slice(0, 2);
        if (inc.length) out.lines.push(d.title + " — tăng nhiều nhất: " + inc.map(f).join("; ") + ".");
        if (dec.length) out.lines.push(d.title + " — giảm: " + dec.map(function (r) { return r.key + " −" + fm(-r.delta) + u; }).join("; ") + ".");
        if (!inc.length && !dec.length) out.lines.push(d.title + " — không đổi so với tháng trước.");
      } else if (rows.length) out.lines.push(d.title + " — lớn nhất: " + rows.slice(0, 3).map(f).join("; ") + ".");
      out.tables.push({ title: d.title, unit: d.unit, hasPrev: !!pd, rows: rows.slice(0, 10) });
    });
    return out;
  }

  root.M6CALC = { periodError, analyze: analyze, siWater: siWater, prevMonth: prevMonth, CATS: CATS, TB_NAMES: TB_NAMES, monthEnd: monthEnd, quarterOf: quarterOf, kmGroup: kmGroup, oldGroups: oldGroups, cttbWin: cttbWin, shopGroup: shopGroup, tbGroup: tbGroup, monthResult: monthResult, m7Pack: m7Pack, withBudget: withBudget, combine: combine };
  if (typeof module !== "undefined" && module.exports) module.exports = root.M6CALC;
})(typeof window !== "undefined" ? window : globalThis);
