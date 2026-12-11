/* ===== M5 · Tải file dùng chung =====
 * BC 5.1: dùng cho CTKM Basic, On top, Cận date -> chọn ở "Quản lý dữ liệu" (#f51) hoặc ở khung "Tính từ BC 5.1" (#kcf) đều được, chỉ cần một lần.
 * BC 5.4: dùng cho CTTL (#f54) và trưng bày Shop sữa (#m3f54) -> chọn ở một nơi, nơi kia tự có.
 * Bấm "Kiểm tra file" ở Quản lý dữ liệu cũng tính CTKM Basic / Cận date; bấm "Lưu lên Google Sheet" cũng lưu kết quả đó.
 * Không đọc/ghi dữ liệu của các module cũ; chỉ chuyển cùng một File sang các ô chọn file còn lại. Tải sau m5-nav.js. */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var $ = function (id) { return document.getElementById(id); };
  var GROUPS = { "51": ["f51", "kcf"], "54": ["f54", "m3f54"] };
  var st = document.createElement("div"); st.id = "m5share"; st.className = "sub"; st.hidden = true;
  var anchor = $("m5dnote") || $("upc"); if (anchor) anchor.insertAdjacentElement($("m5dnote") ? "afterend" : "beforebegin", st);
  function say(t, bad) { st.hidden = !t; st.textContent = t || ""; st.style.color = bad ? "var(--r)" : ""; }
  function setFile(d, f) { try { var dt = new DataTransfer(); dt.items.add(f); d.files = dt.files; d.__m5 = 1; d.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {} finally { d.__m5 = 0; } }
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || t.type !== "file" || t.__m5 || !t.files || !t.files[0]) return; var f = t.files[0];
    Object.keys(GROUPS).forEach(function (k) {
      if (GROUPS[k].indexOf(t.id) < 0) return;
      GROUPS[k].forEach(function (id) { if (id === t.id || id === "kcf") return; var d = $(id); if (d) setFile(d, f); });
      if (k === "51" && t.id !== "kcf" && window.M4KM && window.M4KM.shared) window.M4KM.shared.setFile(f);
    });
  }, true);
  /* ---- Một nơi tải file cho mọi chương trình: Quản lý dữ liệu ----
   * File CTTB (BC 7.2, doanh số, tủ đông Want Want) được chuyển (không nhân đôi) từ màn CTTB sang khung riêng ngay dưới khung tải chung.
   * Ô chọn file giữ nguyên id/handler cũ nên tính toán CTTB không đổi; màn CTKM/CTTB chỉ còn dòng nhắc + trạng thái. */
  var up = $("upc"), m3up = $("m3up"), hold = null;
  if (up && m3up) {
    hold = document.createElement("div"); hold.id = "m5cttb"; hold.className = "card";
    hold.innerHTML = '<b>Dữ liệu trưng bày (CTTB)</b><p class="sub" style="margin:4px 0 10px">BC 7.2, file doanh số và danh sách tủ đông Want Want: tải một lần, dùng cho Frozen, Tủ đông Want Want, Sữa và Shop sữa (BC 5.4 dùng chung ở khung bên trên). Tải lại file mới sẽ <b>thay</b> kết quả cũ của cùng kỳ, không cộng dồn.</p><div class="up" id="m5cup"></div><div id="m5cbar"></div><p class="sub" id="m5c54" style="margin:8px 0 0"></p><p class="sub" id="m5cst" style="margin:4px 0 0"></p>';
    up.insertAdjacentElement("afterend", hold);
    var box = hold.querySelector("#m5cup");
    ["m3f72", "m3fso", "m3fww"].forEach(function (id) { var i = $(id), l = i && i.closest("label"); if (l) box.appendChild(l); });
    var bar = $("m3go") && $("m3go").parentNode; if (bar) hold.querySelector("#m5cbar").appendChild(bar);
    var l54 = $("m3f54") && $("m3f54").closest("label"); if (l54) l54.hidden = true; // BC 5.4 chỉ chọn một lần ở khung trên
    var note = document.createElement("p"); note.id = "m3dnote"; note.className = "sub";
    note.innerHTML = 'Dữ liệu CTTB (BC 7.2, doanh số, BC 5.4, tủ đông Want Want) được tải <b>một lần</b> ở mục <a href="#data" id="m3dgo">Quản lý dữ liệu</a> và dùng chung cho cả 4 chương trình. <span id="m3dst"></span>';
    (m3up.closest("#m3main") || m3up.parentNode).appendChild(note); // ghi chú xuống cuối trang
    var css = document.createElement("style");
    css.textContent = "#m3up{display:none!important}#m5cttb{display:none}body.m5data #m5cttb{display:block}#m5cttb .up{display:grid;gap:10px}";
    document.head.appendChild(css);
    var sync = function () {
      var t = ["m3s72", "m3sso", "m3s54", "m3sww"].map(function (id) { var e = $(id); return e ? e.textContent : ""; });
      var n = ["BC 7.2", "Doanh số", "BC 5.4", "Tủ đông WW"], on = [];
      t.forEach(function (x, i) { if (x.indexOf("chưa chọn") < 0 && x) on.push(n[i]); });
      var s54 = $("m3s54"), l = $("m5c54"); if (l && s54) { l.textContent = "BC 5.4 (Shop sữa, nhận từ ô BC 5.4 ở khung trên): " + s54.textContent; l.style.color = s54.className === "ok" || s54.textContent.indexOf("chưa chọn") >= 0 ? "" : "var(--r)"; }
      var d = $("m3dst"); if (d) d.textContent = on.length ? "Đã có: " + on.join(", ") + "." : "Chưa tải file nào.";
      var c = $("m5cst"), m = $("m3msg"), sm = $("m3smsg"); if (c) c.textContent = ((m && m.textContent) || "") + ((sm && sm.textContent) ? " " + sm.textContent : "");
    };
    if (window.MutationObserver) { var mo = new MutationObserver(sync); ["m3s72", "m3sso", "m3s54", "m3sww", "m3msg", "m3smsg"].forEach(function (id) { var e = $(id); if (e) mo.observe(e, { childList: true, characterData: true, subtree: true }); }); }
    sync();
    var g = $("m3dgo"); if (g) g.addEventListener("click", function (e) { e.preventDefault(); var b = document.querySelector('#m5 [data-k="data"]'); if (b) b.click(); });
    /* tài khoản chỉ xem: không có nơi tải nên ẩn dòng nhắc */
    var ro = function () { note.hidden = !!up.hidden; }; ro(); if (window.MutationObserver) new MutationObserver(ro).observe(up, { attributes: true, attributeFilter: ["hidden"] });
  }
  var go = $("go"), sv = $("save");
  if (go) go.addEventListener("click", function () {
    var K = window.M4KM && window.M4KM.shared; if (!K || !K.hasFile()) return;
    say("Đang tính CTKM Basic / Cận date từ cùng file BC 5.1...");
    K.calc().then(function (r) { say((r.ok ? "✓ " : "✗ ") + r.msg + (r.ok ? " Sẽ được lưu cùng khi bấm Lưu lên Google Sheet." : ""), !r.ok); });
  });
  if (sv) sv.addEventListener("click", function () {
    var K = window.M4KM && window.M4KM.shared; if (!K || !K.hasCalc()) return;
    say("Đang lưu CTKM Basic / Cận date...");
    K.save().then(function (r) { say((r.ok ? "✓ " : "✗ ") + r.msg, !r.ok); });
  });
})();
