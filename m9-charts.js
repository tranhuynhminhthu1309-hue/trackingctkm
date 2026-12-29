/* ===== M9 · Biểu đồ SVG/HTML thuần (không thư viện): cột, đường, vành khuyên, thanh ngang. Trả về chuỗi HTML; màu theo biến --s1..--s8 (xem m9-trend.js). ===== */
(function (root) {
  "use strict";
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function vn(x, d) { return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString("vi-VN"); }
  /** Số tiền ngắn: 1,23 tỷ / 456 tr / 12.345 */
  function short(n) { if (n === null || n === undefined || isNaN(n)) return "–"; var a = Math.abs(n); if (a >= 1e9) return vn(n / 1e9, 2) + " tỷ"; if (a >= 1e6) return vn(n / 1e6, 1) + " tr"; return vn(n, 0); }
  function pct(x) { return x === null || x === undefined ? "–" : vn(x * 100, 1) + "%"; }
  function mlabel(m) { return "T" + m.slice(5, 7) + "/" + m.slice(2, 4); }
  function nice(mx) { if (!(mx > 0)) return 1; var p = Math.pow(10, Math.floor(Math.log(mx) / Math.LN10)), f = mx / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  var W = 420, H = 200, L = 44, R = 10, T = 20, B = 28, PW = W - L - R, PH = H - T - B;
  function frame(ymax, ticks, labels, xs, W0, H0, L0) {
    var W=W0||420,H=H0||200,L=L0||44;
    var h = '<svg class="ch" viewBox="0 0 ' + W + " " + H + '" role="img" preserveAspectRatio="xMidYMid meet">';
    for (var i = 0; i <= ticks; i++) { var v = ymax * i / ticks, y = T + PH - PH * i / ticks; h += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + E(labels(v)) + "</text>"; }
    xs.forEach(function (x) { h += '<text class="ax" x="' + x.x + '" y="' + (192) + '" text-anchor="middle">' + E(x.t) + "</text>"; });
    return h;
  }
  /** Cột đôi theo tháng: rows = [{month, budget, actual, missing}] */
  function bars(rows) {
    if (!rows.length) return "";
    var mx = nice(Math.max.apply(null, rows.map(function (r) { return Math.max(r.budget || 0, r.actual || 0); }).concat([0]))), n = rows.length;
    const lengths=rows.flatMap(r=>[r.budget,r.actual]).map(v=>short(v).length);
    const half=Math.max(53,Math.max(...lengths)*7+8);
    const left=Math.max(52,...[0,1,2,3,4].map(i=>short(mx*i/4).length*7+10));
    const width=Math.max(390,left+R+n*half*2),slot=(width-left-R)/n,bw=38;
    const xs=rows.map((r,i)=>({x:left+slot*(i+.5),t:mlabel(r.month)}));
    var h = frame(mx,4,short,xs,width,H,left);
    rows.forEach(function (r, i) {
      var cx = xs[i].x;
      if (r.missing && r.budget==null) { h += '<text class="ax" x="' + cx + '" y="' + (T + PH - 6) + '" text-anchor="middle">chưa có</text>'; return; }
      [[r.budget, "s2", cx - half/2 - bw/2, "Ngân sách"], [r.actual, "s1", cx + half/2 - bw/2, "Thực chi"]].forEach(function (b) {
        const value=b[0],hh=value==null?0:Math.max(0,PH*value/mx),y=T+PH-hh,rr=Math.min(4,bw/2,hh);
        h+='<text class="vl" x="'+(b[2]+bw/2)+'" y="'+(y-6)+'" text-anchor="middle">'+E(short(value))+'</text>';
        if(value==null)return;
        h += '<path class="bar ' + b[1] + '" d="M' + b[2] + " " + (T + PH) + "V" + (y + rr) + "Q" + b[2] + " " + y + " " + (b[2] + rr) + " " + y + "H" + (b[2] + bw - rr) + "Q" + (b[2] + bw) + " " + y + " " + (b[2] + bw) + " " + (y + rr) + "V" + (T + PH) + 'Z"><title>' + E(mlabel(r.month) + " · " + b[3] + ": " + vn(b[0], 0) + " đ") + "</title></path>";
      });
    });
    return '<div style="overflow-x:auto"><div style="min-width:'+Math.ceil(width*.72)+'px">'+h+'</svg></div></div>';
  }
  /** Đường: series = [{name, cls, dash, pts:[{m, v}]}] ; fmt = định dạng nhãn; labelAll = ghi nhãn mọi điểm */
  function lines(series, months, fmt, labelAll, ticksFmt) {
    var vals = []; series.forEach(function (s) { s.pts.forEach(function (p) { if (p.v !== null && p.v !== undefined) vals.push(p.v); }); });
    if (!vals.length) return "";
    var mx = nice(Math.max.apply(null, vals.concat([0]))), n = months.length;
    var axis = ticksFmt || fmt, left = 48, slot = 62;
    for(var k=0;k<=4;k++) left=Math.max(left,axis(mx*k/4).length*8+14);
    vals.forEach(function(v){slot=Math.max(slot,fmt(v).length*8+14)});
    var width=Math.max(390,left+R+slot*n), height=204+20*series.length;
    slot=(width-left-R)/n;
    var xs=months.map(function(m,i){return {x:left+slot*(i+.5),t:mlabel(m)}});
    var h=frame(mx,4,axis,xs,width,height,left).replace('viewBox="0 0 '+width+' '+height,'viewBox="0 -20 '+width+' '+(height+20));
    var labels="";
    xs.forEach(function(x,i){
      var ceiling=Infinity;
      series.map(function(s){return {v:s.pts[i].v,cls:s.cls}}).filter(function(p){return p.v!=null})
        .sort(function(a,b){return a.v-b.v}).forEach(function(p){
          var y=Math.min(ceiling,T+PH-PH*p.v/mx-10);
          ceiling=y-17;
          labels+='<text x="'+x.x+'" y="'+y+'" text-anchor="middle" font-size="12" font-weight="700" style="paint-order:stroke;stroke:var(--card);stroke-width:3px;fill:var(--'+p.cls+')">'+E(fmt(p.v))+'</text>';
        });
    });
    series.forEach(function (s,idx) {
      var rowY=213+20*idx;
      h+='<circle class="pt '+s.cls+'" cx="'+(left-13)+'" cy="'+(rowY-4)+'" r="6"/>';
      var d = "", last = -1; s.pts.forEach(function (p, i) { if (p.v === null || p.v === undefined) return; var y = T + PH - PH * p.v / mx; d += (d && last === i - 1 ? "L" : "M") + xs[i].x + " " + y; last = i; });
      h += '<path class="ln ' + s.cls + '"' + (s.dash ? ' stroke-dasharray="5 4"' : "") + ' d="' + d + '"/>';
      s.pts.forEach(function (p, i) {
        h += '<text class="vl" x="'+xs[i].x+'" y="'+rowY+'" text-anchor="middle">'+(p.v==null?"—":E(fmt(p.v)))+'</text>';
        if(p.v==null)return;
        var y=T+PH-PH*p.v/mx;
        h += '<circle class="pt ' + s.cls + '" cx="' + xs[i].x + '" cy="' + y + '" r="4"><title>' + E(s.name + " · " + mlabel(months[i]) + ": " + fmt(p.v)) + "</title></circle>";
      });
    });
    return '<div style="overflow-x:auto"><div style="min-width:'+Math.ceil(width*.81)+'px">'+h+labels+'</svg></div></div>';
  }
  /** Vành khuyên + chú giải: items = [{key, v}] đã sắp giảm dần; tối đa 7 mục + "Khác" */
  function donut(items, unit, centerLabel) {
    var tot = 0; items.forEach(function (x) { tot += x.v; }); if (!(tot > 0)) return "";
    var top = items.slice(0, 7), rest = items.slice(7).reduce(function (s, x) { return s + x.v; }, 0); if (rest > 0) top.push({ key: "Khác", v: rest, other: true });
    var r = 60, C = 2 * Math.PI * r, off = 0, h = '<div class="dn"><svg class="dnsvg" viewBox="0 0 160 160" role="img"><g transform="rotate(-90 80 80)">';
    top.forEach(function (x, i) { var len = C * x.v / tot, gap = top.length > 1 ? Math.min(2, len / 3) : 0; h += '<circle class="seg ' + (x.other ? "so" : "s" + (i + 1)) + '" cx="80" cy="80" r="' + r + '" stroke-dasharray="' + Math.max(0, len - gap) + " " + (C - Math.max(0, len - gap)) + '" stroke-dashoffset="' + (-off) + '"><title>' + E(x.key + ": " + pct(x.v / tot)) + "</title></circle>"; off += len; });
    h += '</g><text class="ctr1" x="80" y="78" text-anchor="middle">' + E(unit === "đ" ? short(tot) : vn(tot, 0)) + '</text><text class="ctr2" x="80" y="95" text-anchor="middle">' + E(centerLabel || (unit === "đ" ? "" : unit)) + "</text></svg><ul class=\"lg\">";
    top.forEach(function (x, i) { h += '<li><i class="dot ' + (x.other ? "so" : "s" + (i + 1)) + '"></i><span class="nm">' + E(x.key) + '</span><b class="pl">' + pct(x.v / tot) + "</b></li>"; });
    return h + "</ul></div>";
  }
  /** Thanh ngang (HTML): items = [{key, v}] ; max mục = n */
  function hbars(items, n, fmt) {
    var it = items.filter(function (x) { return x.v > 0; }).slice(0, n || 10); if (!it.length) return "";
    var mx = it[0].v, tot = 0; items.forEach(function (x) { if (x.v > 0) tot += x.v; });
    return '<div class="hb">' + it.map(function (x) { return '<div class="hr"><span class="hk" title="' + E(x.key) + '">' + E(x.key) + '</span><span class="ht"><i style="width:' + Math.max(1, Math.round(x.v / mx * 100)) + '%"></i></span><b class="hv">' + E(fmt(x.v)) + ' <small>' + pct(x.v / tot) + "</small></b></div>"; }).join("") + "</div>";
  }
  var API = { short: short, pct: pct, mlabel: mlabel, bars: bars, lines: lines, donut: donut, hbars: hbars };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.M9CHARTS = API;
})(typeof window !== "undefined" ? window : this);
