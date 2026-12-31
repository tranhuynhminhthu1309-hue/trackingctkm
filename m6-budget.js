/* ===== M6 · Dashboard tổng quan ngân sách (9 nhóm): ngân sách duyệt, thực chi, chênh lệch, cảnh báo, drill-down, chốt số =====
 * Chỉ ĐỌC số liệu của các module (không đổi công thức). Cần: m6-calc.js, m4-calc.js (priceAt), m4-lib.js. Backend: m4.gs (act ns.*).
 * Tải sau m4km.js, trước m5-nav.js. Chỉ admin xem (ngân sách duyệt là số nhạy cảm). */
(function () {
  "use strict";
  if (typeof document === "undefined" || typeof API_URL === "undefined" || !window.M6CALC || !window.M4CALC || !window.M4LIB) return;
  var C = window.M6CALC, K = window.M4CALC, L = window.M4LIB;
  var q = function (s, r) { return (r || document).querySelector(s); }, qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var nf = function (n) { return Math.round(Number(n || 0)).toLocaleString("vi-VN"); }, pin = function () { var p = q("#pin"); return p ? p.value : ""; };
  var pc = function (x) { return x === null || x === undefined ? "–" : (Math.round(x * 1000) / 10).toLocaleString("vi-VN") + "%"; };
  var S = { month: "", view: "month", ns: null, gia: null, kmMonths: [], cache: {}, loadedPin: null, busy: "", err: "", flash: "", imp: null, res: null, open: {}, sin: null };
  var LV = { ok: ["✓", "Trong ngân sách", "ok"], warn: ["▲", "Gần hết (≥ 90%)", "wn"], over: ["✕", "Vượt ngân sách", "bad"], missing: ["…", "Chưa đủ dữ liệu", "mut"], nobudget: ["–", "Chưa có ngân sách duyệt", "mut"], later: ["⏳", "Tính sau", "mut"] };

  var css = document.createElement("style");
  css.textContent = "#m6 .fl{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:12px}#m6 .fl label{display:block;font-size:12.5px;color:var(--mute)}#m6 .fl select,#m6 input[type=text],#m6 input[type=number]{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:6px;padding:6px 8px}" +
    "#m6 table.kt th,#m6 table.kt td{white-space:normal;vertical-align:middle}#m6 table.kt th.n,#m6 table.kt td.n{text-align:right;white-space:nowrap}#m6 tr[data-g]{cursor:pointer}#m6 tr[data-g]:hover td{background:var(--bg)}#m6 .tw{overflow-x:auto}#m6 table.kt{min-width:760px}" +
    "#m6 .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 12px}#m6 .kp .k{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--card)}#m6 .kp .k span{display:block;font-size:12px;color:var(--mute)}#m6 .kp .k b{font-size:19px}" +
    "#m6 .chip{display:inline-block;padding:1px 8px;border-radius:99px;font-size:12px;border:1px solid var(--line);white-space:nowrap}#m6 .chip.ok{color:#1a7f4b;border-color:#1a7f4b}#m6 .chip.wn{color:#a35b00;border-color:#a35b00}#m6 .chip.bad{color:var(--r);border-color:var(--r)}#m6 .chip.mut{color:var(--mute)}" +
    "#m6 .mt{height:6px;border-radius:3px;background:var(--line);margin-top:4px;min-width:90px;overflow:hidden}#m6 .mt i{display:block;height:100%;background:var(--acc)}#m6 .mt.bad i{background:var(--r)}#m6 .mt.wn i{background:#a35b00}" +
    "#m6 ul.an{margin:4px 0 6px 18px;padding:0;font-size:13.5px;line-height:1.5}#m6 .nt{font-size:12.5px;color:var(--mute);margin:2px 0}#m6 .wl .warn{margin:4px 0}#m6 details.card{margin-top:12px}#m6 .sp2{display:inline-block;width:12px;height:12px;border:2px solid var(--line);border-top-color:var(--acc);border-radius:50%;animation:m6s 1s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes m6s{to{transform:rotate(360deg)}}" +
    "#m6 .cg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}#m6 .cg fieldset{border:1px solid var(--line);border-radius:8px;padding:8px 10px}#m6 .cg label{display:block;font-size:12.5px;color:var(--mute);margin-top:4px}#m6 .cg input,#m6 .cg select{width:100%;font:inherit;box-sizing:border-box}" +
    "#m6d{width:min(1000px,95vw)}#m6d table{min-width:620px}#m6d th,#m6d td{white-space:nowrap}#m6d td.t{white-space:normal}";
  document.head.appendChild(css);
  var sec = document.createElement("section"); sec.id = "m6"; sec.hidden = true; (q("#m4km") || q("#m4") || q("#m3") || q("main")).insertAdjacentElement("beforebegin", sec);
  var dlg = document.createElement("dialog"); dlg.id = "m6d"; document.body.appendChild(dlg);

  /* ---------- API ---------- */
  function chk(j) { if (j && j.authError && window.showLogin) window.showLogin(j.error); return j; }
  /* Giới hạn số yêu cầu chạy cùng lúc (Apps Script từ chối khi quá nhiều lần gọi song song → trước đây tháng đó bị coi là "chưa có số liệu") */
  var NET = { n: 0, q: [] };
  function net(url) {
    return new Promise(function (res, rej) {
      function go() { NET.n++; var t0 = Date.now(), mm = /[?&]act=([^&]+)/.exec(url) || /[?&]mod=([^&]+)/.exec(url); var ac = typeof AbortController === "function" ? new AbortController() : null, tmo = ac ? setTimeout(function () { ac.abort(); }, 90000) : 0; fetch(url, ac ? { cache: "no-store", signal: ac.signal } : { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { clearTimeout(tmo); return j; }, function (e) { clearTimeout(tmo); throw e; }).then(res, rej).then(function () { (S.tm = S.tm || []).push({ a: mm ? mm[1] : "?", ms: Date.now() - t0 }); NET.n--; var nx = NET.q.shift(); if (nx) nx(); }); }
      if (NET.n < 4) go(); else NET.q.push(go);
    });
  }
  var GC = {}; // bộ nhớ đệm 45 giây cho các lần đọc giống hệt nhau (ns.init, init, km.init, cn.get); xóa khi ghi dữ liệu hoặc bấm Tải lại
  function get(act, params, optional) {
    var key = (optional?"optional:":"")+act + "|" + (params || "") + "|" + pin(), c = GC[key]; if (c && Date.now() - c.at < 300000) return c.p;
    var p = net(API_URL + "?mod=m4&act=" + encodeURIComponent(act) + "&pin=" + encodeURIComponent(pin()) + (params || "") + "&t=" + Date.now()).then(optional?function(j){return j}:chk).then(function (j) { if (!j || j.ok === false) delete GC[key]; return j; }, function (e) { delete GC[key]; throw e; });
    GC[key] = { at: Date.now(), p: p }; return p;
  }
  function post(act, b) { GC = {}; GCT = {}; return fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ pin: pin(), mod: "m4", act: act }, b)) }).then(function (r) { return r.json(); }).then(chk); }
  var GCT = {};
  function getCttb(m) { var c = GCT[m]; if (c && Date.now() - c.at < 300000) return c.p; var p = getCttb0(m); GCT[m] = { at: Date.now(), p: p }; p.catch(function () { delete GCT[m]; }); return p; }
  function getCttb0(m) { return net(API_URL + "?mod=cttb&thang=" + encodeURIComponent(m) + "&pin=" + encodeURIComponent(pin()) + "&t=" + Date.now()).then(chk); }
  /* Đọc có thử lại 1 lần; vẫn lỗi thì ghi vào fail (KHÔNG coi là "tháng chưa có dữ liệu" và không lưu đệm tháng đó) */
  function soft(fail, label, mk) { return mk().catch(function () { return new Promise(function (ok) { setTimeout(ok, 900); }).then(mk); }).catch(function (e) { if (e && /đăng nhập/i.test(e.message || "")) throw e; fail.push(label); return null; }); }
  function readAoa(f) { return typeof window.readFile === "function" ? window.readFile(f) : f.arrayBuffer().then(function (b) { var wb = XLSX.read(b, { type: "array" }); return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" }); }); }
  function xl(sheets, name) { var wb = XLSX.utils.book_new(); sheets.forEach(function (s) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s[1]), String(s[0]).replace(/[\\\/?*\[\]:]/g, " ").slice(0, 31)); }); XLSX.writeFile(wb, name + ".xlsx"); }
  var G = function (k) { return window[k]; };

  /* ---------- Đọc số của màn cũ (On top, Shop sỉ, Shop sữa): nạp đúng tháng rồi chụp lại ROWS, không sửa công thức ---------- */
  function snapshotOld() {
    var T = null; try { if (typeof window.applySua === "function") window.applySua(); T = typeof window.suaTotals === "function" ? window.suaTotals() : null; } catch (e) { T = null; }
    var rows = (G("ROWS") || []).map(function (r) { return { loai: r.loai, key: r.key, vung: r.vung, tt: r.tt, ds: r.ds, ck: r.ck, vk: r.vk }; });
    /* số suất ĐÃ DUYỆT (cột "Đã duyệt" của CTTL Shop sỉ / Shop sữa ở màn Số suất), không phải Định biên */
    var sl = { si: 0, sua: 0, has: false }; rows.forEach(function (r) { if (r.loai === "CTTL" && (r.key === "si" || r.key === "sua")) { sl[r.key] += Number(r.tt) || 0; sl.has = true; } });
    return { rows: rows, names: G("NAMES") || {}, T: T ? { full: !!T.full } : { full: false }, slots: sl.has ? { si: sl.si, sua: sl.sua } : null };
  }
  /* Màn Số suất dùng biến toàn cục (ROWS, #fth): Tổng quan và Lũy kế cùng nạp sẽ giẫm lên nhau → tháng bị đọc ra rỗng và còn bị lưu đệm.
     Mọi lần nạp đi qua MỘT hàng đợi tuần tự; lỗi thật (không phải tháng chưa có dữ liệu) được ghi nhận để thử lại. */
  var OLDQ = Promise.resolve();
  function ensureOld(m, withQ) { var run = function () { return ensureOld0(m, withQ); }, p = OLDQ.then(run, run); OLDQ = p.then(function () {}, function () {}); return p; }
  function ensureOld0(m, withQ) {
    if (typeof window.loadServer !== "function" || typeof window.curMonth !== "function") return Promise.resolve(null);
    if (G("STAGE")) return Promise.resolve(window.curMonth() === m && (G("ROWS") || []).length ? snapshotOld() : null); // đang xem dữ liệu chưa lưu: không tự chuyển tháng
    var fth = q("#fth"), ok = function () { return fth && fth.value === m && (G("ROWS") || []).length > 0; };
    var attempt = function (force) {
      var step = window.curMonth() === m && ok() ? Promise.resolve() : Promise.resolve(window.loadServer(m, force));
      return step.then(function () { return ok() && withQ !== false && typeof window.loadQuarter === "function" ? window.loadQuarter() : null; }).then(function () { return ok() ? snapshotOld() : null; });
    };
    var empty = function () { return typeof window.getMonth === "function" ? Promise.resolve(window.getMonth(m)).then(function (j) { return !!(j && j.ok && (!j.thang || !(j.dinhbien || []).length)); }, function () { return false; }) : Promise.resolve(true); };
    return attempt(false).then(function (r) { if (r) return r; return empty().then(function (e) { if (e) return null; return new Promise(function (ok2) { setTimeout(ok2, 900); }).then(function () { return attempt(true); }).then(function (r2) { if (!r2) S.oldErrM = m; return r2; }); }); }).catch(function () { S.oldErrM = m; return null; });
  }

  /* ---------- Tải ---------- */
  /** Sell in của 1 tháng từ dữ liệu cache: {has, total, cfg, calc} (total = null nếu chưa tải Sell in) */
  function sellinOf(c) { var SI = window.M6SI; if (!SI || !c || !c.si || !(c.si.rows || []).length) return { has: false, total: null, cfg: (c && c.si && c.si.cfg) || null, calc: null }; var cl = SI.calc(c.si.rows, c.si.cfg || {}); return { has: cl.has, total: cl.total, cfg: c.si.cfg || null, calc: cl }; }
  function budgetsOf(m) { var o = {}; C.CATS.forEach(function (c) { o[c.k] = null; }); ((S.ns && S.ns.budgets) || []).forEach(function (b) { if (b.month !== m) return; C.CATS.forEach(function (c) { if (c.n === b.cat) o[c.k] = Number(b.budget); }); }); return o; }
  function closesOf(m) { var o = null; ((S.ns && S.ns.closes) || []).forEach(function (x) { if (x.month === m) { o = o || { ver: x.ver, at: x.at, by: x.by, byCat: {} }; C.CATS.forEach(function (c) { if (c.n === x.cat) o.byCat[c.k] = x; }); } }); return o; }
  /* Mỗi mục Lũy kế chỉ đọc đúng nguồn nó cần (trước đây mục nào cũng đọc đủ 5 nguồn cho mọi tháng) */
  var NEED_ALL = { km: 1, ct: 1, cn: 1, old: 1, q: 1, m7: 1 };
  var NEEDS = { dash: NEED_ALL, basic: { km: 1 }, candate: { km: 1 }, ontop: { old: 1 }, si: { cn: 1, old: 1 }, sua: { ct: 1, cn: 1, old: 1, q: 1, m7: 1 }, tb: { ct: 1, m7: 1 }, sampling: { m7: 1 } };
  function computeMonth(m, need) {
    need = need || NEED_ALL; var nk = need === NEED_ALL ? "" : Object.keys(need).join(","); S.cacheP = S.cacheP || {};
    if (S.cache[m]) return Promise.resolve(S.cache[m]);
    if (nk && S.cacheP[m + "|" + nk]) return Promise.resolve(S.cacheP[m + "|" + nk]);
    var fail = [], blocked = !!(G("STAGE") && typeof window.curMonth === "function" && window.curMonth() !== m), th = "&thang=" + encodeURIComponent(m);
    S.oldErrM = null;
    return Promise.all([need.km ? soft(fail, "CTKM Basic/Cận date", function () { return get("km.init", th); }) : null, need.ct ? soft(fail, "kết quả CTTB", function () { return getCttb(m); }) : null, need.cn ? soft(fail, "BC 5.8 theo nhóm hàng", function () { return get("cn.get", th); }) : null, need.old ? ensureOld(m, !!need.q) : null, need.m7 ? soft(fail, "Hàng mẫu/PG/VPKM/Sampling", function () { return get("m7.get", th); }) : null]).then(function (r) {
      var km = r[0] || {}, ct = r[1] || {}, old = r[3], cnr = r[2] && r[2].ok && r[2].month === m ? r[2].rows || [] : []; if (km.ok === false && km.authError) throw new Error(km.error || "Cần đăng nhập.");
      if (need.old && !old && S.oldErrM === m) fail.push("Số suất (Shop sỉ, On top)");
      var run = km.ok && km.run && km.month === m ? km.run : null, rows = ct.ok && ct.thang === m ? (ct.rows || []) : [];
      return (function () {
        var inp = { month: m, basic: { agg: run ? km.agg : [], run: run }, clear: { agg: run ? km.agg : [], run: run }, old: old, cttb: { rows: rows, has: rows.some(function (x) { return x[0] !== "META"; }) }, prices: S.gia || [], cfg: S.ns.cfg, priceAt: K.priceAt, quarter: false, cn: { rows: cnr }, m7: (window.M7CALC && r[4] && r[4].ok && r[4].month === m) ? C.m7Pack(window.M7CALC, r[4], { month: m, prices: S.gia || [], priceAt: K.priceAt }) : null };
        var res = C.monthResult(inp), ck = old ? C.oldGroups(old.rows, old.names, old.T).suaCk : null;
        var m7d = r[4] && r[4].ok && r[4].month === m ? r[4] : null;
        /* Ghi rõ nguyên nhân thiếu số: lỗi kết nối hoặc màn Số suất đang giữ dữ liệu chưa Lưu, thay vì báo chung "chưa có dữ liệu" */
        var AFF = { "CTKM Basic/Cận date": ["hang", "clear"], "kết quả CTTB": ["sua", "tb"], "BC 5.8 theo nhóm hàng": ["si", "sua"], "Số suất (Shop sỉ, On top)": ["ck", "si"], "Hàng mẫu/PG/VPKM/Sampling": ["sua", "hm", "vp", "sampling"] };
        fail.forEach(function (f) { (AFF[f] || []).forEach(function (k) { if (res[k]) { res[k].notes = ["Không tải được " + f + " tháng " + m + " (lỗi kết nối máy chủ). Bấm Tải lại."].concat(res[k].notes || []); } }); });
        if (need.old && blocked && !old) ["ck", "si"].forEach(function (k) { if (res[k]) res[k].notes = ["Màn Số suất đang giữ dữ liệu chưa Lưu của tháng " + window.curMonth() + " nên chưa đọc được tháng " + m + ". Lưu (hoặc tải lại trang) rồi bấm Tải lại."]; });
        var obj = { res: res, suaCk: ck, hasOld: !!old, slots: old ? old.slots : null, at: new Date(), si: m7d ? { rows: m7d.si || [], cfg: m7d.sicfg || null } : null, fail: fail.slice(), blocked: blocked && !old };
        if (!fail.length && !(need.old && blocked && !old)) { if (nk) S.cacheP[m + "|" + nk] = obj; else S.cache[m] = obj; } /* tháng lỗi/bị chặn không lưu đệm để lần sau đọc lại */
        return obj;
      })();
    });
  }
  function loadAll(force) {
    if (force) { S.cache = {}; GC = {}; GCT = {}; if (window.clearMonthCache) window.clearMonthCache(); }
    S.busy = "Đang tải số liệu..."; S.err = ""; S.loadedPin = pin(); render();
    return Promise.all([get("ns.init"), get("init"), get("km.init", "")]).then(function (r) {
      var ns = r[0], gi = r[1], km = r[2];
      if (!ns.ok) { S.busy = ""; S.ns = null; S.err = ns.error || "Không tải được dữ liệu ngân sách."; render(); return; }
      S.ns = ns; S.gia = gi && gi.ok ? (gi.gia || []).filter(function (x) { return !x.status || x.status === "active"; }) : []; S.kmMonths = km && km.ok ? km.months || [] : [];
      var all = {}; (ns.months || []).concat(S.kmMonths, G("THANGS") || []).forEach(function (m) { if (/^\d{4}-\d{2}$/.test(m)) all[m] = 1; }); S.months = Object.keys(all).sort().reverse();
      if (!S.month || !all[S.month]) S.month = (ns.months && ns.months[0]) || S.months[0] || "";
      return compute();
    }).catch(function (e) { S.busy = ""; S.err = "Không kết nối được máy chủ: " + e.message; render(); });
  }
  function analysisFor(pm, prevC) {
    var pg = prevC && prevC.hasOld ? C.withBudget(prevC.res, budgetsOf(pm)) : null, an = {};
    S.res.groups.forEach(function (g, i) { an[g.k] = C.analyze(g, pg ? pg[i] : null, pm); }); S.res.an = an; S.res.prevMonth = pm;
  }
  function compute() {
    if (!S.month) { S.busy = ""; S.res = null; render(); return Promise.resolve(); }
    S.busy = "Đang tính tháng " + S.month + "..."; render();
    var ms = S.view === "quarter" ? C.quarterOf(S.month) : [S.month], out = [], chain = Promise.resolve(), cur = S.month, pm = C.prevMonth(cur);
    ms.forEach(function (m) { // tải trước các lời gọi máy chủ của mọi tháng cùng lúc (đọc song song); phần nạp màn Số suất cũ vẫn tuần tự vì dùng chung biến của màn cũ
      get("km.init", "&thang=" + encodeURIComponent(m)).catch(function () {}); get("cn.get", "&thang=" + encodeURIComponent(m)).catch(function () {}); get("m7.get", "&thang=" + encodeURIComponent(m)).catch(function () {}); getCttb(m).catch(function () {}); });
    ms.forEach(function (m) { chain = chain.then(function () { S.busy = "Đang đọc số liệu tháng " + m + "..."; render(); return computeMonth(m); }).then(function (c) { out.push({ month: m, c: c }); }); });
    return chain.then(function () {
      var list = out.map(function (x) { return { month: x.month, groups: C.withBudget(x.c.res, budgetsOf(x.month)) }; });
      S.res = S.view === "quarter" ? { groups: C.combine(list, { suaCk: (out.filter(function (x) { return x.c.suaCk && x.c.suaCk.full; })[0] || { c: {} }).c.suaCk || null }), months: ms, hasOld: out.every(function (x) { return x.c.hasOld; }) } : { groups: list[0].groups, months: ms, hasOld: out[0].c.hasOld };
      S.res.sin = (function () { var mo = out.map(function (x) { var v = sellinOf(x.c); return { month: x.month, total: v.total, plan: v.cfg ? Number(v.cfg.plan) || 0 : 0, calc: v.calc, cfg: v.cfg, rows: x.c.si ? x.c.si.rows : [] }; }), have = mo.filter(function (x) { return x.total !== null; });
        return { months: mo, sell: have.length ? have.reduce(function (t, x) { return t + x.total; }, 0) : null, plan: mo.every(function (x) { return x.plan > 0; }) ? mo.reduce(function (t, x) { return t + x.plan; }, 0) : 0, complete: have.length === mo.length, calc: mo.length === 1 ? mo[0].calc : null, cfg: mo.length === 1 ? mo[0].cfg : null }; })();
      S.busy = "";
      if (S.view === "quarter") { render(); return; }
      var need = S.res.groups.some(function (g) { return g.level === "over" || g.level === "warn"; });
      if (!need) { analysisFor(pm, null); render(); return; } // không nhóm nào vượt/sát ngân sách: không cần đọc tháng trước
      S.res.an = {}; S.res.prevMonth = pm; S.res.anBusy = true; render(); // hiện kết quả ngay, phân tích điền sau
      return computeMonth(pm).then(function (c) { return c; }, function () { return null; }).then(function (pc) {
        return ensureOld(cur).then(function () { return pc; }); // đưa màn cũ về lại tháng đang xem
      }).then(function (pc) { if (S.month !== cur || S.view === "quarter" || !S.res) return; analysisFor(pm, pc); S.res.anBusy = false; render(); });
    }).catch(function (e) { S.busy = ""; S.err = "Không tính được: " + e.message; render(); });
  }

  /* ---------- Hiển thị ---------- */
  function totals(gs) { var b = 0, a = 0, hb = false, ha = false; gs.forEach(function (g) { if (g.state === "later") return; if (g.budget !== null) { b += g.budget; hb = true; } if (g.actual !== null) { a += g.actual; ha = true; } }); return { b: hb ? b : null, a: ha ? a : null }; }
  function anHtml(a, full) {
    if (!a) return "";
    var h = '<ul class="an">' + a.lines.map(function (x) { return "<li>" + E(x) + "</li>"; }).join("") + "</ul>";
    if (full) a.tables.forEach(function (t) {
      var u = t.unit === "đ" ? "" : " (" + E(t.unit) + ")";
      h += '<div class="tw"><table class="kt"><thead><tr><th>' + E(t.title) + '</th><th class="n">Tháng này' + u + '</th>' + (t.hasPrev ? '<th class="n">Tháng trước' + u + '</th><th class="n">Chênh' + u + '</th>' : "") + '<th class="n">' + (t.hasPrev ? "% mức tăng" : "% tổng") + "</th></tr></thead><tbody>" + t.rows.map(function (r) {
        return "<tr><td class=\"t\">" + E(r.key) + (r.isNew ? ' <span class="chip wn">mới</span>' : "") + '</td><td class="n">' + nf(r.cur) + "</td>" + (t.hasPrev ? '<td class="n">' + nf(r.prev) + '</td><td class="n"' + (r.delta > 0 ? ' style="color:var(--r)"' : "") + ">" + (r.delta > 0 ? "+" : r.delta < 0 ? "−" : "") + nf(Math.abs(r.delta)) + "</td>" : "") + '<td class="n">' + (r.share === null || r.share === undefined ? "–" : pc(r.share)) + "</td></tr>"; }).join("") + "</tbody></table></div>"; });
    return h;
  }
  function anPanel(gs) {
    if (S.view === "quarter") return '<div class="card"><b>Phân tích vượt ngân sách</b><p class="nt">Chỉ phân tích ở chế độ xem theo Tháng (so với tháng liền trước).</p></div>';
    var an = (S.res && S.res.an) || {}, bad = gs.filter(function (g) { return g.level === "over" || g.level === "warn"; });
    if (!bad.length) return '<div class="card"><b>Phân tích vượt ngân sách</b><p class="nt">Không có nhóm nào vượt hoặc sát ngân sách (≥ 90%) trong tháng này.</p></div>';
    return '<div class="card" id="m6an"><b>Phân tích vì sao vượt / sát ngân sách</b> <span class="nt">(so với tháng ' + E(S.res.prevMonth) + ')</span>' + bad.map(function (g) {
      var lv = LV[g.level] || LV.missing; return '<div style="margin-top:10px"><b>' + E(g.n) + '</b> <span class="chip ' + lv[2] + '">' + lv[0] + " " + lv[1] + "</span>" + (an[g.k] ? anHtml(an[g.k], false) : '<p class="nt"><span class="sp2"></span>Đang đọc số liệu tháng trước để phân tích...</p>') + '<button class="m6ad" data-g="' + g.k + '">Xem bảng chi tiết</button></div>'; }).join("") + "</div>";
  }
  function pct1(x) { return x === null || x === undefined ? "–" : (Math.round(x * 1000) / 10).toLocaleString("vi-VN") + "%"; }
  function siPanel(gs) {
    var v = S.res && S.res.sin, ed = !!(S.ns && S.ns.auth && S.ns.auth.canEdit), ic = function (n) { return window.UI ? window.UI.icon(n) : ""; };
    var h = '<div class="card" id="m6si"><b>' + ic("pie") + ' Chi phí khuyến mãi / Sell in</b> <span class="nt">· doanh số cơ sở = Sell in (SAP, chưa VAT), không dùng doanh số thực đạt BC 2.2</span>';
    if (!v || v.sell === null) return h + '<p class="nt">Chưa có dữ liệu Sell in' + (S.view === "quarter" ? " của các tháng trong quý" : " tháng " + E(S.month)) + '.' + (ed ? " Tải file Sell in ở mục <b>Sell in (SAP)</b> bên dưới." : "") + "</p></div>";
    var an = window.M6SI.analysis(gs, v.sell, v.plan), T = an.total, partial = !v.complete;
    h += '<div class="kp" style="margin-top:8px"><div class="k"><span>Sell in thực tế' + (partial ? " (chưa đủ tháng)" : "") + "</span><b>" + nf(v.sell) + ' đ</b></div><div class="k"><span>Sell in kế hoạch</span><b>' + (v.plan > 0 ? nf(v.plan) + " đ" : "–") + '</b></div>' +
      '<div class="k"><span>% chi phí kế hoạch</span><b>' + pct1(T.planPct) + '</b></div><div class="k' + (T.over ? " kr" : "") + '"><span>% chi phí thực tế</span><b' + (T.over ? ' style="color:var(--r)"' : "") + ">" + pct1(T.actPct) + "</b>" + (T.delta !== null ? '<span class="nt">' + (T.delta > 0 ? "+" : "") + (Math.round(T.delta * 10) / 10).toLocaleString("vi-VN") + " điểm % so với kế hoạch</span>" : "") + "</div></div>";
    if (!(v.plan > 0)) h += '<div class="warn">Chưa nhập <b>Sell in kế hoạch</b>' + (S.view === "quarter" ? " đủ cho các tháng" : "") + ": chưa so sánh được % chi phí kế hoạch / vượt hay không." + (ed ? " Nhập ở mục Sell in (SAP) bên dưới." : "") + "</div>";
    var mg = an.rows.filter(function (r) { return r.actual === null && r.budget !== null; }).map(function (r) { return r.n; });
    if (mg.length) h += '<div class="warn">Chưa có thực chi của: ' + E(mg.join(", ")) + ". % chi phí thực tế ở trên chưa gồm các nhóm này nên đang thấp hơn thực tế.</div>";
    if (partial) h += '<div class="warn">Quý này mới có Sell in của ' + v.months.filter(function (x) { return x.total !== null; }).length + "/" + v.months.length + " tháng: % chi phí thực tế có thể cao hơn thực tế.</div>";
    h += '<div class="tw"><table class="kt"><thead><tr><th>Nhóm ngân sách</th><th class="n">Ngân sách kế hoạch (đ)</th><th class="n">% CP kế hoạch</th><th class="n">Thực chi (đ)</th><th class="n">% CP thực tế</th><th class="n">+/- (điểm %)</th><th>Trạng thái</th><th>Ghi chú</th></tr></thead><tbody>' +
      an.rows.map(function (r) { return "<tr><td><b>" + E(r.n) + '</b></td><td class="n">' + (r.budget === null ? "–" : nf(r.budget)) + '</td><td class="n">' + pct1(r.planPct) + '</td><td class="n">' + (r.actual === null ? "–" : nf(r.actual)) + '</td><td class="n">' + pct1(r.actPct) + '</td><td class="n"' + (r.rateHi ? ' style="color:var(--r);font-weight:700"' : "") + ">" + (r.delta === null ? "–" : (r.delta > 0 ? "+" : "") + (Math.round(r.delta * 10) / 10).toLocaleString("vi-VN")) + "</td><td>" + (r.over === null ? '<span class="chip mut">Chưa đủ số</span>' : r.over ? '<span class="chip bad">Vượt</span>' : r.rateHi ? '<span class="chip wn">Tỷ lệ cao hơn KH</span>' : '<span class="chip ok">Không vượt</span>') + '</td><td class="nt" style="white-space:normal">' + E(r.why) + "</td></tr>"; }).join("") +
      '<tr class="gh"><td>Tổng ngân sách</td><td class="n">' + (T.budget === null ? "–" : nf(T.budget)) + '</td><td class="n">' + pct1(T.planPct) + '</td><td class="n">' + (T.actual === null ? "–" : nf(T.actual)) + '</td><td class="n">' + pct1(T.actPct) + '</td><td class="n"' + (T.rateHi ? ' style="color:var(--r);font-weight:700"' : "") + ">" + (T.delta === null ? "–" : (T.delta > 0 ? "+" : "") + (Math.round(T.delta * 10) / 10).toLocaleString("vi-VN")) + "</td><td>" + (T.over === null ? '<span class="chip mut">Chưa đủ số</span>' : T.over ? '<span class="chip bad">Vượt</span>' : T.rateHi ? '<span class="chip wn">Tỷ lệ cao hơn KH</span>' : '<span class="chip ok">Không vượt</span>') + "</td><td></td></tr></tbody></table></div>" +
      '<p class="nt">% CP kế hoạch = ngân sách duyệt ÷ Sell in kế hoạch; % CP thực tế = thực chi ÷ Sell in thực tế; <b>Vượt</b> khi thực chi lớn hơn ngân sách duyệt; <b>Tỷ lệ cao hơn KH</b> khi thực chi chưa vượt ngân sách nhưng % CP thực tế cao hơn kế hoạch quá 0,1 điểm % (thường do Sell in tháng chưa đủ).' + (v.calc ? " Sell in = hàng bán " + nf(v.calc.mts) + (v.calc.incFoc ? " + FOC " + nf(v.calc.foc) : " (không tính FOC)") + (v.calc.retSign === 1 ? " + " : " − ") + "trả hàng " + nf(v.calc.ret) + "." : "") + "</p>";
    if (v.calc && v.calc.byOffice.length) h += '<details style="margin-top:6px"><summary>Sell in theo khu vực bán hàng (SAP Sales Office)</summary><div class="tw"><table class="kt"><thead><tr><th>Sales Office</th><th class="n">Sell in (đ)</th><th class="n">Tỷ trọng</th></tr></thead><tbody>' + v.calc.byOffice.map(function (x) { return "<tr><td>" + E(x.key) + '</td><td class="n">' + nf(x.v) + '</td><td class="n">' + pct1(v.sell > 0 ? x.v / v.sell : null) + "</td></tr>"; }).join("") + "</tbody></table></div></details>";
    return h + "</div>";
  }
  function sinPanel() {
    var v = S.res && S.res.sin, cfg = (v && v.cfg) || {}, si = S.sinp, ic = function (n) { return window.UI ? window.UI.icon(n) : ""; };
    var plan = si && si.plan !== undefined ? si.plan : (cfg.plan || ""), inc = si && si.incFoc !== undefined ? si.incFoc : (cfg.incFoc === 0 ? 0 : 1), rs = si && si.retSign !== undefined ? si.retSign : (Number(cfg.retSign) === 1 ? 1 : -1);
    var h = '<details class="card" id="m6sid"' + (S.open.m6sid || si ? " open" : "") + '><summary><b>Sell in (SAP) — tải file và nhập kế hoạch</b></summary><div style="margin-top:10px"><p class="sub" style="margin:0 0 8px">Tải file Sell in (xuất từ SAP: Sales Order, Order Type, Net Value…). Web gộp theo loại đơn / nhóm bán hàng / khách và lưu cho tháng của file; tải lại tháng đã có sẽ thay bản cũ. Sell in kế hoạch nhập bằng đồng (ví dụ 7982000000).</p>' +
      '<div class="fl"><div><label>File Sell in</label><input type="file" id="m6sif" accept=".xlsx,.xls,.xlsb,.csv"></div><div><label>Sell in kế hoạch (đ)</label><input type="text" inputmode="numeric" id="m6sip" value="' + E(plan ? Number(plan).toLocaleString("vi-VN") : "") + '" placeholder="vd 7.982.000.000"></div>' +
      '<div><label>Hàng FOC</label><select id="m6sii"><option value="1"' + (inc ? " selected" : "") + '>Tính vào Sell in</option><option value="0"' + (inc ? "" : " selected") + '>Không tính</option></select></div><div><label>Trả hàng</label><select id="m6sir"><option value="-1"' + (rs === -1 ? " selected" : "") + '>Trừ khỏi Sell in</option><option value="1"' + (rs === 1 ? " selected" : "") + '>Cộng vào (như file báo cáo cũ)</option></select></div></div>';
    if (si && si.p) { h += '<div style="margin-top:8px"><b>' + E(si.fileName) + "</b>: " + (si.p.errors.length ? "" : si.p.stats.lines.toLocaleString("vi-VN") + " dòng, " + si.p.stats.orders + " đơn, " + si.p.stats.kh + " khách · tháng <b>" + E(si.p.month || "?") + "</b>. ");
      h += si.p.errors.map(function (x) { return '<div class="warn err">' + E(x) + "</div>"; }).join("") + si.p.warnings.map(function (x) { return '<div class="warn">' + E(x) + "</div>"; }).join("");
      if (!si.p.errors.length) { var pv = window.M6SI.calc(si.p.rows, { incFoc: inc, retSign: rs }); h += "Sell in theo cách tính đang chọn: <b>" + nf(pv.total) + " đ</b> (bán " + nf(pv.mts) + ", FOC " + nf(pv.foc) + ", trả hàng " + nf(pv.ret) + ")."; } h += "</div>"; }
    h += '<div class="fl" style="margin-top:10px"><button class="p" id="m6sis"' + (S.busy || (!(v && v.cfg) && !(si && si.p && !si.p.errors.length) && true) ? "" : "") + ">" + ic("up") + (si && si.p && !si.p.errors.length ? "Lưu Sell in tháng " + E(si.p.month || S.month) : "Lưu kế hoạch / cách tính tháng " + E(S.month)) + "</button></div></div></details>";
    return h;
  }
  function saveSin() {
    var si = S.sinp || {}, ok = si.p && !si.p.errors.length, mo = ok ? (si.p.month || S.month) : S.month, g = function (id) { var e = q("#" + id, sec); return e ? e.value : ""; };
    var plan = Number(String(g("m6sip")).replace(/[^\d]/g, "")) || 0, cfg = { plan: plan, incFoc: Number(g("m6sii")) === 0 ? 0 : 1, retSign: Number(g("m6sir")) === 1 ? 1 : -1 };
    if (!/^\d{4}-\d{2}$/.test(mo)) { S.err = "Không xác định được tháng của file Sell in."; render(); return; }
    S.busy = "Đang lưu Sell in..."; S.err = ""; render();
    var chain = ok ? post("m7.save", { kind: "si", thang: mo, items: si.p.rows }) : Promise.resolve({ ok: true });
    chain.then(function (r) { if (!r.ok) throw new Error(r.error || "Không lưu được Sell in."); return post("m7.save", { kind: "sicfg", thang: mo, items: [cfg] }); })
      .then(function (r) { if (!r.ok) throw new Error(r.error || "Không lưu được cấu hình."); S.sinp = null; S.cache = {}; GC = {}; S.month = mo; S.busy = ""; S.flash = "Đã lưu Sell in tháng " + mo + "."; return compute(); })
      .catch(function (e) { S.busy = ""; S.err = e.message; render(); });
  }
  function render() {
    var canEdit = !!(S.ns && S.ns.auth && S.ns.auth.canEdit), h = '<h2 style="margin:0 0 4px">Dashboard tổng quan ngân sách</h2><p class="sub" style="margin:0 0 12px">9 nhóm ngân sách: số được duyệt so với số thực chi tính từ các module (không đổi công thức). Số chưa chốt là <b>tạm tính</b>; bấm <b>Chốt số</b> để lưu ảnh chụp.</p>';
    if (S.busy) h += '<div class="card"><span class="sp2"></span>' + E(S.busy) + "</div>";
    if (S.err) h += '<div class="warn err">' + E(S.err) + "</div>";
    if (S.flash) h += '<div class="warn" style="border-color:var(--acc)">' + E(S.flash) + "</div>";
    if (S.ns) {
      var cl = closesOf(S.month), mo = S.months || [];
      h += '<div class="fl"><div><label for="m6m">Tháng</label><select id="m6m">' + mo.map(function (m) { return '<option' + (m === S.month ? " selected" : "") + ">" + E(m) + "</option>"; }).join("") + '</select></div>' +
        '<div><label for="m6v">Xem theo</label><select id="m6v"><option value="month"' + (S.view === "month" ? " selected" : "") + '>Tháng</option><option value="quarter"' + (S.view === "quarter" ? " selected" : "") + ">Quý (3 tháng)</option></select></div>" +
        '<button id="m6r">↻ Tải lại số liệu</button><button id="m6x"' + (S.res ? "" : " disabled") + ">⬇ Xuất Excel</button>" +
        '<span class="chip ' + (S.view === "month" ? (cl ? "ok" : "wn") : "mut") + '" id="m6st">' + (S.view === "quarter" ? "Xem tổng quý (" + E(C.quarterOf(S.month)[0].slice(5)) + "–" + E(C.quarterOf(S.month)[2].slice(5)) + ")" : cl ? "✓ Đã chốt lần " + cl.ver + " · " + E(cl.at) + " · " + E(cl.by) : "▲ Tạm tính (chưa chốt)") + "</span></div>";
      if (S.res) {
        var gs = S.res.groups, T = totals(gs), left = T.b !== null && T.a !== null ? T.b - T.a : null;
        var ic = function (n, c) { return '<span class="kic">' + (window.UI ? window.UI.icon(n) : "") + "</span>"; }, used = T.b > 0 && T.a !== null ? T.a / T.b : null, uc = used === null ? "" : used > 1 ? " kr" : used >= 0.9 ? " ky" : " kg";
        h += '<div class="kp"><div class="k ki">' + ic("wallet") + '<span>Ngân sách được duyệt</span><b>' + (T.b === null ? "–" : nf(T.b)) + ' đ</b></div><div class="k ki">' + ic("receipt") + '<span>Thực chi (8 nhóm, chưa gồm Sampling)</span><b>' + (T.a === null ? "–" : nf(T.a)) + ' đ</b></div>' +
          '<div class="k ki' + (left !== null && left < 0 ? " kr" : " kg") + '">' + ic("piggy") + '<span>' + (left !== null && left < 0 ? "Vượt ngân sách" : "Còn lại") + "</span><b" + (left !== null && left < 0 ? ' style="color:var(--r)"' : "") + ">" + (left === null ? "–" : nf(Math.abs(left))) + ' đ</b></div><div class="k ki' + uc + '">' + ic("pie") + '<span>% sử dụng</span><b>' + (used !== null ? pc(used) : "–") + "</b>" + (used !== null ? '<div class="meter" role="progressbar" aria-valuenow="' + Math.round(used * 100) + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + Math.min(100, Math.round(used * 100)) + "%;background:" + (used > 1 ? "var(--r)" : used >= 0.9 ? "var(--y)" : "var(--g)") + '"></i></div>' : "") + "</div></div>";
        var showCl = S.view === "month" && cl;
        h += '<div class="card tw"><table class="kt"><thead><tr><th>Nhóm ngân sách</th><th class="n">Duyệt (đ)</th><th class="n">Thực chi (đ)</th><th class="n">Chênh lệch (đ)</th><th>% sử dụng</th><th>Trạng thái</th>' + (showCl ? '<th class="n">Số đã chốt (đ)</th><th class="n">Lệch so với chốt</th>' : "") + "</tr></thead><tbody>" + gs.map(function (g) {
          var lv = LV[g.level] || LV.missing, w = g.pct === null ? 0 : Math.min(100, Math.round(g.pct * 100)), sn = showCl && cl.byCat[g.k] ? cl.byCat[g.k] : null, df = sn && g.actual !== null ? g.actual - sn.actual : null;
          return '<tr data-g="' + g.k + '"><td><b>' + E(g.n) + '</b><div class="nt">' + E(g.src) + "</div></td><td class=\"n\">" + (g.budget === null ? "–" : nf(g.budget)) + '</td><td class="n">' + (g.actual === null ? "–" : nf(g.actual)) + "</td>" +
            '<td class="n"' + (g.dev !== null && g.dev < 0 ? ' style="color:var(--r)"' : "") + ">" + (g.dev === null ? "–" : (g.dev < 0 ? "−" : "") + nf(Math.abs(g.dev))) + '</td><td>' + pc(g.pct) + '<div class="mt ' + lv[2] + '"><i style="width:' + w + '%"></i></div></td><td><span class="chip ' + lv[2] + '">' + lv[0] + " " + lv[1] + "</span>" + (g.state === "partial" ? ' <span class="chip wn">▲ Thiếu một phần</span>' : "") + "</td>" +
            (showCl ? '<td class="n">' + (sn ? nf(sn.actual) : "–") + '</td><td class="n"' + (df !== null && Math.abs(df) >= 1 ? ' style="color:var(--r);font-weight:700"' : "") + ">" + (df === null ? "–" : (df > 0 ? "+" : df < 0 ? "−" : "") + nf(Math.abs(df))) + "</td>" : "") + "</tr>"; }).join("") + "</tbody></table><p class=\"nt\">Bấm một nhóm để xem chi tiết.</p></div>";
        var ws = []; gs.forEach(function (g) { g.notes.forEach(function (n) { ws.push("<b>" + E(g.n) + ":</b> " + E(n)); }); if (g.budget === null && S.view === "month") ws.push("<b>" + E(g.n) + ":</b> chưa có ngân sách được duyệt của tháng này (tải file ngân sách bên dưới).");
          if (showCl && cl.byCat[g.k] && g.actual !== null && Math.abs(g.actual - cl.byCat[g.k].actual) >= 1) ws.push("<b>" + E(g.n) + ":</b> số tính lại hiện tại khác số đã chốt " + nf(g.actual - cl.byCat[g.k].actual) + " đ (dữ liệu nguồn hoặc bảng giá đã thay đổi sau khi chốt)."); });
        if (!S.res.hasOld) ws.push("Chưa nạp được dữ liệu <b>Số suất CTKM &amp; CTTL</b> của tháng này (On top, Shop sỉ, CK Shop sữa)." + (G("STAGE") ? " Đang có dữ liệu tải lên chưa lưu: hãy Lưu hoặc tải lại trang." : ""));
        if (S.view === "month" && !cl) ws.push("Tháng chưa chốt: số liệu là tạm tính và có thể thay đổi khi cập nhật dữ liệu.");
        h += siPanel(gs);
        h += anPanel(gs);
        h += '<div class="wl">' + ws.map(function (x) { return '<div class="warn">' + x + "</div>"; }).join("") + "</div>";
      }
      if (canEdit) h += adminPanels(cl) + sinPanel();
    }
    sec.innerHTML = h;
  }
  function adminPanels(cl) {
    var cfg = S.ns.cfg.gift, h = "";
    h += '<details class="card" id="m6imp"' + (S.imp || S.open.m6imp ? " open" : "") + '><summary><b>Ngân sách được duyệt (import từ file)</b></summary><div style="margin-top:10px"><p class="sub" style="margin:0 0 8px">File gồm các cột <b>Tháng | Nhóm ngân sách | Ngân sách được duyệt | Ghi chú</b> (nhiều tháng trong 1 file). Import lại tháng đã có sẽ thay bản cũ, bản cũ vẫn được giữ trong lịch sử.</p><input type="file" id="m6f" accept=".xlsx,.xls,.csv">' + impPanel() + histPanel() + "</div></details>";
    h += '<details class="card" id="m6cfg"' + (S.open.m6cfg ? " open" : "") + '><summary><b>Quy đổi giá quà Trưng bày (SKU × Bảng giá NPP)</b></summary><div style="margin-top:10px"><p class="sub" style="margin:0 0 8px">Mỗi chương trình trưng bày khai 1 SKU tham chiếu. Giá trị quà = SL quà × hệ số × giá lẻ (hoặc giá thùng) của SKU đó theo <b>NPP + ngày cuối tháng</b>. Thiếu giá thì để 0 và cảnh báo, không lấy giá NPP/SKU khác.' + (S.ns.cfgCustom ? "" : " Đang dùng cấu hình mặc định.") + '</p><div class="cg">' +
      ["sua", "fz", "ww"].map(function (k) { var c = cfg[k]; return '<fieldset><legend><b>' + E(C.TB_NAMES[k]) + '</b></legend><label>SKU tham chiếu<input type="text" data-cf="' + k + '.sku" value="' + E(c.sku) + '"></label><label>Cách tính<select data-cf="' + k + '.basis"><option value="unit"' + (c.basis === "unit" ? " selected" : "") + '>Giá lẻ (hộp/cây/túi) × hệ số</option><option value="case"' + (c.basis === "case" ? " selected" : "") + '>Giá thùng × hệ số</option></select></label><label>Hệ số (vd lốc ADCA = 4 hộp)<input type="number" step="any" min="0" data-cf="' + k + '.mult" value="' + E(c.mult) + '"></label></fieldset>'; }).join("") +
      '</div><div class="fl" style="margin-top:10px"><button class="p" id="m6cs">Lưu cấu hình</button></div></div></details>';
    h += '<details class="card" id="m6cl"' + (S.open.m6cl ? " open" : "") + '><summary><b>Chốt số</b></summary><div style="margin-top:10px"><p class="sub" style="margin:0 0 8px">Chốt số lưu ảnh chụp 9 nhóm của <b>tháng đang chọn</b> (ngân sách duyệt, thực chi, giá đã dùng). Sau khi chốt, nếu dữ liệu nguồn đổi, Dashboard báo chênh lệch so với số đã chốt. Chốt lại sẽ thay bản trước (bản cũ vẫn lưu trong lịch sử).</p>' +
      (S.view !== "month" ? '<div class="nt">Chọn xem theo Tháng để chốt số.</div>' : '<button class="p" id="m6c1"' + (S.res && !S.busy ? "" : " disabled") + ">" + (cl ? "Chốt lại tháng " : "Chốt số tháng ") + E(S.month) + "</button>" + (cl ? ' <button id="m6c2">Mở lại (bỏ chốt)</button>' : "")) + "</div></details>";
    return h;
  }
  function impPanel() {
    var i = S.imp; if (!i) return ""; var d = i.dry, h = '<div style="margin-top:10px"><b>' + E(i.fileName) + "</b>: " + i.records.length + " dòng. ";
    if (!d) return h + '<span class="sp2"></span>Đang kiểm tra...</div>';
    if (!d.ok && d.errors) h += '<div class="warn err">' + d.errors.slice(0, 20).map(function (x) { return "<div>" + (x.line ? "Dòng " + x.line + ": " : "") + E(x.msg) + "</div>"; }).join("") + (d.errors.length > 20 ? "<div>… và " + (d.errors.length - 20) + " lỗi khác</div>" : "") + "</div><p class=\"nt\">Chưa nhập gì. Sửa file rồi chọn lại.</p>";
    else { h += "Tháng " + E((d.info.months || []).join(", ")) + " · " + d.info.rows + " dòng" + (d.info.replacing ? " · <b>sẽ thay " + d.info.replacing + " dòng bản cũ</b>" : "") + ". " + (d.warnings || []).map(function (x) { return '<div class="warn">' + E(x.msg) + "</div>"; }).join("") + '<div class="fl" style="margin-top:8px"><button class="p" id="m6ok">' + (d.info.replacing ? "Thay thế và lưu" : "Nhập ngân sách") + '</button><button id="m6no">Hủy</button></div>'; }
    return h + "</div>";
  }
  function histPanel() {
    var im = (S.ns.imports || []).slice(0, 8); if (!im.length) return "";
    return '<div class="tw" style="margin-top:10px"><table class="kt"><thead><tr><th>Lần</th><th>Tháng</th><th>File</th><th>Người</th><th>Thời điểm</th><th class="n">Số dòng</th></tr></thead><tbody>' + im.map(function (x) { return "<tr><td>" + E(x.ver) + "</td><td>" + E(x.month) + '</td><td class="t">' + E(x.file) + "</td><td>" + E(x.by) + "</td><td>" + E(x.at) + '</td><td class="n">' + nf(x.rows) + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  function drill(k) {
    var g = S.res.groups.filter(function (x) { return x.k === k; })[0]; if (!g) return;
    var h = '<h3 style="margin-top:0">' + E(g.n) + ' <span class="chip ' + (LV[g.level] || LV.missing)[2] + '">' + (LV[g.level] || LV.missing)[1] + '</span></h3><p class="nt">Nguồn: ' + E(g.src) + ' · Duyệt ' + (g.budget === null ? "–" : nf(g.budget)) + " đ · Thực chi " + (g.actual === null ? "–" : nf(g.actual)) + " đ</p>" + g.notes.map(function (n) { return '<div class="warn">' + E(n) + "</div>"; }).join("");
    if (S.view !== "quarter" && S.res.an && S.res.an[g.k]) h += '<h4 style="margin:12px 0 4px">Phân tích so với tháng ' + E(S.res.prevMonth) + '</h4>' + anHtml(S.res.an[g.k], true);
    if (g.used && g.used.length) h += '<p class="nt">Giá đã dùng: ' + g.used.map(function (u) { return E(u.p + " · NPP " + u.mp + " · SKU " + u.sku + " · " + nf(u.unit) + " đ/" + (u.basis === "case" ? "thùng" : "lẻ")); }).slice(0, 12).join("; ") + (g.used.length > 12 ? "…" : "") + ".</p>";
    if (g.detail && g.detail.rows.length) { var N = g.detail.rows.length, per = 300; h += '<div class="tw"><table class="kt"><thead><tr>' + g.detail.head.map(function (x, i) { return "<th" + (typeof g.detail.rows[0][i] === "number" ? ' class="n"' : "") + ">" + E(x) + "</th>"; }).join("") + "</tr></thead><tbody>" + g.detail.rows.slice(0, per).map(function (r) { return "<tr>" + r.map(function (v) { return typeof v === "number" ? '<td class="n">' + nf(v) + "</td>" : '<td class="t">' + E(v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" + (N > per ? '<p class="nt">Hiện ' + per + "/" + N + " dòng đầu; xuất Excel để xem đủ.</p>" : ""); }
    else h += '<p class="nt">Chưa có dòng chi tiết.</p>';
    h += '<div class="fl" style="margin-top:10px"><button id="m6dx">⬇ Xuất Excel nhóm này</button><button id="m6dc">Đóng</button></div>'; dlg.innerHTML = h; dlg.dataset.k = k; if (!dlg.open) dlg.showModal();
  }
  function exportAll() {
    var gs = S.res.groups, sheets = [["Tổng quan", [["Ngân sách tháng " + S.month + (S.view === "quarter" ? " (xem theo quý)" : "")], ["Nhóm", "Nguồn số liệu", "Ngân sách duyệt (đ)", "Thực chi (đ)", "Chênh lệch (đ)", "% sử dụng", "Trạng thái", "Ghi chú"]].concat(gs.map(function (g) { return [g.n, g.src, g.budget, g.actual, g.dev, g.pct === null ? "" : Math.round(g.pct * 1000) / 10 + "%", (LV[g.level] || LV.missing)[1], g.notes.join(" | ")]; }))]];
    gs.forEach(function (g) { if (g.detail) sheets.push([g.n, [g.detail.head].concat(g.detail.rows)]); }); xl(sheets, "ngan-sach-" + S.month + (S.view === "quarter" ? "-quy" : ""));
  }

  /* ---------- Thao tác ---------- */
  /** Gọi từ màn Quản lý dữ liệu sau khi Lưu: lưu doanh số theo nhóm hàng (BC 5.8) để tính Shop sỉ - ngành nước. Không bao giờ chặn lưu chính; trả về chuỗi cảnh báo ("" nếu ổn). */
  function saveCn(T) {
    var src = (G("L58") || []).filter(function (x) { return (x.p === "si" || x.p === "sua") && x.g; }), by = {};
    if (!src.length) return Promise.resolve("");
    src.forEach(function (x) { var k = x.p + "|" + x.k, a = by[k]; if (!a) by[k] = { ct: x.p, kh: x.k, vung: x.vk || x.v || "", mp: x.mp, ds: Number(x.ds) || 0, g: x.g.map(Number) }; else { a.ds += Number(x.ds) || 0; x.g.forEach(function (v, i) { a.g[i] += Number(v) || 0; }); } });
    return post("cn.save", { month: T, rows: Object.keys(by).map(function (k) { return by[k]; }) }).then(function (r) {
      delete S.cache[T];
      if (r && r.ok) return "";
      return "chưa lưu doanh số theo nhóm hàng (Shop sỉ - ngành nước): " + ((r && (r.error || r.msg)) || "cập nhật Apps Script (m4_core.gs + m4.gs) rồi Lưu lại");
    }).catch(function () { return "chưa lưu doanh số theo nhóm hàng: không kết nối được máy chủ."; });
  }
  function flash(t) { S.flash = t; render(); }
  function doImport(replace) {
    var i = S.imp; if (!i) return; S.busy = "Đang lưu ngân sách..."; render();
    post("ns.import", { records: i.records, fileName: i.fileName, replace: !!replace }).then(function (r) {
      S.busy = ""; if (r.ok) { S.imp = null; S.flash = "Đã nhập ngân sách " + r.inserted + " dòng (tháng " + r.months.join(", ") + ")."; return loadAll(false); }
      S.err = r.needConfirm ? "Tháng đã có ngân sách, cần xác nhận thay thế." : (r.errors ? r.errors.map(function (x) { return x.msg; }).slice(0, 3).join(" · ") : r.error || "Không lưu được."); render();
    }).catch(function (e) { S.busy = ""; S.err = "Không kết nối được máy chủ: " + e.message; render(); });
  }
  function saveCfg() {
    var cfg = { gift: {} }; ["sua", "fz", "ww"].forEach(function (k) { cfg.gift[k] = { sku: (q('[data-cf="' + k + '.sku"]', sec) || {}).value, basis: (q('[data-cf="' + k + '.basis"]', sec) || {}).value, mult: Number((q('[data-cf="' + k + '.mult"]', sec) || {}).value), label: S.ns.cfg.gift[k].label }; });
    post("ns.cfg", { cfg: cfg }).then(function (r) { if (!r.ok) { S.err = (r.errors || []).map(function (x) { return x.msg; }).join(" · ") || r.error; render(); return; } S.ns.cfg = r.cfg; S.ns.cfgCustom = true; S.cache = {}; S.flash = "Đã lưu cấu hình quy đổi giá quà."; return compute(); }).catch(function (e) { S.err = e.message; render(); });
  }
  function closeMonth() {
    var gs = S.res.groups, bad = gs.filter(function (g) { return g.state !== "later" && (g.level === "missing" || g.state !== "ok"); });
    if (bad.length && !window.confirm("Còn " + bad.length + " nhóm chưa đủ dữ liệu hoặc thiếu một phần: " + bad.map(function (g) { return g.n; }).join(", ") + ".\nVẫn chốt số hiện có (nhóm thiếu tính bằng 0)?")) return;
    var items = gs.map(function (g) { return { cat: g.k, budget: g.budget || 0, actual: g.actual || 0, detail: { state: g.state, level: g.level, notes: g.notes, used: g.used || [], missing: g.missing || [], rows: g.detail ? g.detail.rows.length : 0, source: g.src, meta: g.meta || null } }; });
    S.busy = "Đang chốt số..."; render();
    post("ns.close", { month: S.month, items: items }).then(function (r) { S.busy = ""; if (!r.ok) { S.err = r.error || "Không chốt được."; render(); return; } S.flash = "Đã chốt số tháng " + S.month + " (lần " + r.ver + ")."; return loadAll(false); }).catch(function (e) { S.busy = ""; S.err = e.message; render(); });
  }
  function reopen() {
    if (!window.confirm("Mở lại tháng " + S.month + " (bỏ chốt số)? Dữ liệu đã chốt vẫn được giữ trong lịch sử.")) return;
    post("ns.reopen", { month: S.month }).then(function (r) { if (!r.ok) { S.err = r.error; render(); return; } S.flash = "Đã mở lại tháng " + S.month + "."; return loadAll(false); }).catch(function (e) { S.err = e.message; render(); });
  }
  sec.addEventListener("toggle", function (e) { if (e.target && e.target.id) S.open[e.target.id] = e.target.open; }, true);
  sec.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "m6m") { S.month = t.value; S.flash = ""; S.err = ""; compute(); }
    else if (t.id === "m6v") { S.view = t.value; S.flash = ""; compute(); }
    else if (t.id === "m6sif" && t.files[0]) { var sf = t.files[0]; S.err = ""; readAoa(sf).then(function (aoa) { var sp = window.M6SI.parse(aoa); S.sinp = Object.assign(S.sinp || {}, { fileName: sf.name, p: sp }); S.open.m6sid = true; render(); }).catch(function (er) { S.err = "Không đọc được file Sell in: " + er.message; render(); }); }
    else if (t.id === "m6sip" || t.id === "m6sii" || t.id === "m6sir") { S.sinp = Object.assign(S.sinp || {}, { plan: Number(String((q("#m6sip", sec) || {}).value || "").replace(/[^\d]/g, "")) || 0, incFoc: Number((q("#m6sii", sec) || {}).value) === 0 ? 0 : 1, retSign: Number((q("#m6sir", sec) || {}).value) === 1 ? 1 : -1 }); S.open.m6sid = true; render(); }
    else if (t.id === "m6f" && t.files[0]) { var f = t.files[0]; S.err = ""; S.flash = ""; readAoa(f).then(function (aoa) { var p = L.parseBudgetAoa(aoa); if (p.errors.length) { S.imp = { fileName: f.name, records: [], dry: { ok: false, errors: p.errors } }; render(); return; } S.imp = { fileName: f.name, records: p.records, dry: null }; render(); return post("ns.import", { records: p.records, fileName: f.name, dry: true }).then(function (d) { S.imp.dry = d; render(); }); }).catch(function (er) { S.err = "Không đọc được file: " + er.message; render(); }); }
  });
  sec.addEventListener("click", function (e) {
    var b = e.target.closest("button"), tr = e.target.closest("tr[data-g]");
    if (b) {
      if (b.id === "m6r") { S.flash = ""; loadAll(true); } else if (b.id === "m6x" && S.res) exportAll();
      else if (b.id === "m6ok") doImport(S.imp && S.imp.dry && S.imp.dry.info && S.imp.dry.info.replacing > 0);
      else if (b.id === "m6sis") saveSin();
      else if (b.id === "m6no") { S.imp = null; render(); } else if (b.id === "m6cs") saveCfg(); else if (b.id === "m6c1") closeMonth(); else if (b.id === "m6c2") reopen();
      else if (b.className === "m6ad" && S.res) drill(b.dataset.g);
      return;
    }
    if (tr && S.res) drill(tr.dataset.g);
  });
  dlg.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; if (b.id === "m6dc") dlg.close();
    else if (b.id === "m6dx") { var g = S.res.groups.filter(function (x) { return x.k === dlg.dataset.k; })[0]; if (g && g.detail) xl([[g.n, [g.detail.head].concat(g.detail.rows)]], "ngan-sach-" + dlg.dataset.k + "-" + S.month); }
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

  /* Cho module Lũy kế (m9-trend.js): đọc kết quả từng tháng bằng đúng hàm của Dashboard; chỉ admin (ns.init từ chối tài khoản khác). */
  async function monthSlots(m,fallback){
    if(typeof window.getMonth!=="function" || (G("STAGE")&&window.curMonth()===m))return fallback;
    try{
      const j=await window.getMonth(m);
      if(!j.ok||j.thang!==m)return fallback;
      const result={};
      for(const kind of ["si","sua"]){
        const keys=rows=>new Set(rows.filter(r=>r[1]===kind).map(r=>V(r[0])+"|"+r[2]));
        const count=keys(j.cttl||[]).size;
        const approved=keys((j.dangky||[]).filter(r=>r[7]==="appr")).size;
        result[kind]=count||approved||(fallback&&fallback[kind]!=null?fallback[kind]:null);
      }
      return result;
    }catch(e){return fallback}
  }
  // Các kỳ cũ chưa lưu riêng doanh số đơn Basic. Chỉ đối chiếu khi mở Basic.
  async function getRetry(act,p){let last;for(let i=0;i<3;i++){try{const j=await get(act,p);if(j&&j.ok)return j;last=j}catch(e){last=null;if(i===2)throw e}await new Promise(r=>setTimeout(r,800*(i+1)))}return last}
  async function basicHistory(m,group){
    const ex=group?.ex;
    if(!ex||ex.participant!=null||!(group.actual>0))return;
    const requestPin=pin(),base="&thang="+encodeURIComponent(m)+"&kind=basic";
    const codes=new Set(),orders=new Set();
    let amount=0;
    async function collect(filter,level){
      if(pin()!==requestPin)throw Error("Đã đổi tài khoản");
      const j=await getRetry("km.orders",base+filter);
      if(!j.ok||!Array.isArray(j.rows))throw Error("Không đọc được đơn");
      if(j.truncated||j.total>j.rows.length){
        if(level===0){
          const km=await get("km.init","&thang="+encodeURIComponent(m));
          for(const x of km.agg||[])if(x.lv==="npp"&&x.kind==="basic")codes.add(x.code);
          if(!codes.size)throw Error("Thiếu mã Basic");
          const queue=[...codes];
          async function next(){while(queue.length)await collect("&code="+encodeURIComponent(queue.shift()),1)}
          await Promise.all([next(),next()]);
          return;
        }
        if(level===1){
          const km=await get("km.init","&thang="+encodeURIComponent(m));
          const regions=new Set((km.agg||[]).filter(x=>x.lv==="npp"&&x.kind==="basic"&&filter==="&code="+encodeURIComponent(x.code)).map(x=>x.vung));
          for(const region of regions){
            if(!region)throw Error("Thiếu vùng");
            await collect(filter+"&vung="+encodeURIComponent(region),2);
          }
          return;
        }
        throw Error("Danh sách đơn bị giới hạn");
      }
      for(const x of j.rows)if((!x.kind||x.kind==="basic")&&x.giftQty>0&&x.order){
        amount+=Number(x.amount)||0;orders.add(String(x.order));
      }
    }
    try{
      await collect("",0);
      if(!orders.size||Math.abs(amount-group.actual)>1)throw Error("Tổng chi tiết chưa khớp thực chi");
      const raw=await window.getMonth(m);
      if(!raw.ok||raw.thang!==m||!raw.donhang)throw Error("Thiếu bảng đơn hàng");
      let total=0;ex.orderCount=orders.size;
      for(const r of raw.donhang){
        const date=String(r[1]||""),match=date.match(/^(\d\d)-\d\d-(\d{4})/);
        const period=match?match[2]+"-"+match[1]:/^\d{4}-\d\d/.test(date)?date.slice(0,7):null;
        if(period&&period!==m)continue;
        if(!orders.delete(String(r[0])))continue;
        const p=String(r[8]||"").split("|");
        total+=[r[6],r[7],p[0],p[1],p[2],p[6]].reduce((a,v)=>a+(+v||0),0);
      }
      ex.unmatched=orders.size;ex.estimated=true;
      if(total>0)ex.participant=total;
    }catch(e){ex.lookupError="Chưa đủ dữ liệu đối chiếu ("+(e&&e.message||"lỗi")+"). Tính và lưu lại BC 5.1 đúng tháng."}
  }
  window.M6X = {
    basicHistory,
    milkGroups: async function(m){
      const j=await get("cn.get","&thang="+encodeURIComponent(m),true);
      return j&&j.ok&&j.month===m?j.rows:[];
    },
    ready: function () { return S.ns && S.loadedPin === pin() ? Promise.resolve(true) : loadAll(false).then(function () { var ok = !!S.ns;  return ok; }, function () { return false; }); },
    months: function () { return (S.months || []).slice().sort(); },
    needsOld: function (scope) { return !!(NEEDS[scope] || NEED_ALL).old; },
    timing: function () { var t = S.tm || [], by = {}; t.forEach(function (x) { var o = by[x.a] = by[x.a] || { n: 0, max: 0 }; o.n++; if (x.ms > o.max) o.max = x.ms; }); return Object.keys(by).map(function (k) { return k + " ×" + by[k].n + " (lâu nhất " + (by[k].max / 1000).toFixed(1) + "s)"; }).join(" · "); },
    resetTiming: function () { S.tm = []; },
    month: function (m, scope) { var nd = NEEDS[scope] || NEED_ALL; return computeMonth(m, nd).then(async function (c) { var sv = sellinOf(c); return { month: m, groups: C.withBudget(c.res, budgetsOf(m)), suaCk: c.suaCk, hasOld: c.hasOld, slots: nd.old ? await monthSlots(m,c.slots || null) : null, sellin: sv.total, sellinPlan: sv.cfg ? Number(sv.cfg.plan) || 0 : 0, fail: c.fail || [] }; }); },
    restore: function (m) { return ensureOld(m); },
    clear: function () { window.clearMonthCache?.(); S.cache = {}; S.cacheP = {}; GC = {}; GCT = {}; },
    prefetch: function (ms, scope) { var nd = NEEDS[scope] || NEED_ALL, t = function (m) { return "&thang=" + encodeURIComponent(m); }; (ms || []).forEach(function (m) { var a = []; if (nd.km) a.push(get("km.init", t(m))); if (nd.cn) a.push(get("cn.get", t(m))); if (nd.m7) a.push(get("m7.get", t(m))); if (nd.ct) a.push(getCttb(m)); a.forEach(function (p) { p.catch(function () {}); }); }); if (nd.old && typeof window.getMonth === "function") { var wl = (ms || []).slice(); (function wn() { var m = wl.shift(); if (!m) return; try { window.getMonth(m).then(wn, wn); } catch (e) {} })(); } },
  };
  window.addEventListener("ctkm:changed", function () { S.cache = {}; GC = {}; GCT = {}; S.loadedPin = null; if (window.clearMonthCache) window.clearMonthCache(); });
  function show() { sec.hidden = false; if (!S.ns || S.loadedPin !== pin()) loadAll(false); else render(); }
  function hide() { sec.hidden = true; if (dlg.open) dlg.close(); }
  window.M6 = { show: show, hide: hide, state: S, saveCn: saveCn };
})();
