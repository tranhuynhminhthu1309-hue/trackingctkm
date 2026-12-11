/* M8 · Danh sách NPP (Mã NPP → tên viết tắt, tình trạng ON/OFF, tỉnh). Admin tải 1 lần ở "Quản lý dữ liệu"; mọi tài khoản đọc được.
 * Cung cấp window.nppInfo(mã) cho các bảng "Chi tiết tiền thưởng". Backend: m4.gs (npp.get / m7.save kind=npp). */
(function () {
  "use strict";
  var MAP = {}, N = 0, last = null;
  function pin() { var e = document.querySelector("#pin"); return e ? e.value : ""; }
  function key(v) { return String(v == null ? "" : v).trim().toUpperCase(); }
  function norm(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toUpperCase().replace(/\s+/g, " ").trim(); }
  window.nppInfo = function (ma) { return MAP[key(ma)] || null; };
  window.nppCount = function () { return N; };
  function set(list) { MAP = {}; N = 0; list.forEach(function (x) { if (x && x.ma) { MAP[key(x.ma)] = x; N++; } }); window.dispatchEvent(new Event("npp-loaded")); }
  function load() {
    if (typeof API_URL === "undefined") return Promise.resolve();
    last = pin();
    return fetch(API_URL + "?mod=m4&act=npp.get&pin=" + encodeURIComponent(last) + "&t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok && Array.isArray(j.npp)) set(j.npp); }).catch(function () {});
  }
  /* đọc file: tìm dòng tiêu đề có MÃ NPP + TÊN NPP VIẾT TẮT */
  function parse(aoa) {
    var hi = -1, h;
    for (var i = 0; i < Math.min(aoa.length, 15); i++) { h = (aoa[i] || []).map(norm); if (h.some(function (x) { return x === "MA NPP" || x === "MA NPP2"; }) && h.some(function (x) { return x.indexOf("VIET TAT") >= 0; })) { hi = i; break; } }
    if (hi < 0) return { err: "Không tìm thấy dòng tiêu đề có cột MÃ NPP và TÊN NPP VIẾT TẮT.", items: [] };
    h = aoa[hi].map(norm);
    var ix = function (f) { return h.findIndex(f); };
    var c = { ma: ix(function (x) { return x === "MA NPP" || x === "MA NPP2"; }), vt: ix(function (x) { return x.indexOf("VIET TAT") >= 0; }), ten: ix(function (x) { return x.indexOf("NHA PHAN PHOI") >= 0; }),
      tt: ix(function (x) { return x === "TINH TRANG" || x === "TRANG THAI"; }), mien: ix(function (x) { return x === "MIEN"; }), vung: ix(function (x) { return x === "VUNG"; }),
      tinh: ix(function (x) { return x.indexOf("TEN TINH") === 0 || x === "TINH"; }), huyen: ix(function (x) { return x.indexOf("TEN HUYEN") === 0; }) };
    var seen = {}, items = [];
    aoa.slice(hi + 1).forEach(function (r) {
      var g = function (k) { return c[k] >= 0 ? String(r[c[k]] == null ? "" : r[c[k]]).trim() : ""; }, ma = g("ma"); if (!ma || seen[key(ma)]) return; seen[key(ma)] = 1;
      items.push({ mien: g("mien"), vung: g("vung"), tinh: g("tinh"), huyen: g("huyen"), ma: ma, vt: g("vt"), ten: g("ten"), tt: g("tt").toUpperCase() });
    });
    return { items: items };
  }
  window.M8NPP = { parse: parse };
  function bind() {
    var up = document.querySelector("#upc .up"); if (!up || document.querySelector("#fnpp")) return;
    var lb = document.createElement("label");
    lb.innerHTML = '<input type="file" id="fnpp" accept=".xlsb,.xlsx,.xls,.csv"><b>Danh sách NPP (tên viết tắt, tình trạng)</b><span id="snpp">Không bắt buộc · tải 1 lần, dùng cho bảng Chi tiết tiền thưởng</span>';
    up.appendChild(lb);
    var st = lb.querySelector("#snpp");
    lb.querySelector("input").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      st.style.color = ""; st.textContent = "Đang đọc " + f.name + "...";
      window.readFile(f).then(function (aoa) {
        var r = parse(aoa); if (r.err) throw new Error(r.err); if (!r.items.length) throw new Error("File không có dòng NPP nào.");
        st.textContent = "Đang lưu " + r.items.length + " NPP lên Google Sheet...";
        return fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ pin: pin(), mod: "m4", act: "m7.save", kind: "npp", thang: "2000-01", items: r.items }) })
          .then(function (x) { return x.json(); }).then(function (j) {
            if (!j.ok) throw new Error(j.error || "Apps Script từ chối (cần dán lại m4_core.gs + m4.gs và Deploy bản mới).");
            var on = r.items.filter(function (x) { return x.tt === "ON"; }).length;
            set(r.items); st.textContent = f.name + " · đã lưu " + r.items.length + " NPP (" + on + " ON, " + (r.items.length - on) + " OFF/khác)";
          });
      }).catch(function (err) { st.style.color = "var(--r)"; st.textContent = "Lỗi: " + err.message; });
    });
  }
  bind();
  setTimeout(load, 900);
  setInterval(function () { if (pin() !== last) load(); }, 1500);
})();
