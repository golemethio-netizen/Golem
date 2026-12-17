/* WanaGebya photo cropper.
 *   WanaCrop.open(fileOrUrl)  ->  Promise<File | null>
 * Opens a crop box over the photo (ratio presets: Free, Square, 4:3, 3:4, 16:9).
 * Resolves with a new JPEG File when the person taps "Crop & use", or null when they cancel.
 * Works with a File (new photo) or an image URL (a photo that is already uploaded).
 * Works with mouse and touch. Used by sell.html and my-items.html. */
(function () {
  "use strict";
  if (window.WanaCrop) return;

  var am = false;
  try { am = localStorage.getItem("wg_lang") === "am"; } catch (e) {}
  var T = am ? {
    title: "ፎቶ ቁረጥ", free: "ነጻ", square: "ካሬ", reset: "መልስ", cancel: "ሰርዝ", ok: "ቁረጥ እና ተጠቀም",
    tip: "ሳጥኑን ይጎትቱ ለማንቀሳቀስ፣ ማዕዘኑን ይጎትቱ መጠኑን ለመቀየር። ዕቃው በሳጥኑ ውስጥ ይሁን።",
    fail: "ይህን ፎቶ ማስከፈት አልተቻለም። እባክዎ ያስወግዱት እና እንደገና ያክሉት።", close: "ዝጋ"
  } : {
    title: "Crop photo", free: "Free", square: "Square", reset: "Reset", cancel: "Cancel", ok: "Crop & use",
    tip: "Drag the box to move it, drag a corner to resize. Keep the whole item inside the box.",
    fail: "Couldn't open this photo for cropping. Please remove it and add it again.", close: "Close"
  };

  var MAX_SIDE = 1600;   // longest side of the cropped photo
  var MIN = 44;          // smallest crop box, in screen pixels
  var RATIOS = [["free", null], ["1:1", 1], ["4:3", 4 / 3], ["3:4", 3 / 4], ["16:9", 16 / 9]];

  function addStyle() {
    if (document.getElementById("wc-style")) return;
    var s = document.createElement("style");
    s.id = "wc-style";
    s.textContent =
      ".wc-ov{position:fixed;inset:0;z-index:100000;background:rgba(10,20,15,.74);display:flex;align-items:center;justify-content:center;padding:12px;font-family:'Poppins','Noto Sans Ethiopic',Arial,sans-serif}" +
      ".wc-box{background:#fff;border-radius:16px;width:100%;max-width:660px;max-height:calc(100vh - 24px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.4)}" +
      ".wc-head{display:flex;justify-content:space-between;align-items:center;padding:13px 16px;border-bottom:1px solid #eee}" +
      ".wc-head b{font-size:1rem;color:#1a1a1a}" +
      ".wc-x{border:0;background:none;font-size:1.25rem;line-height:1;cursor:pointer;color:#6b7280;padding:6px 8px;border-radius:8px}" +
      ".wc-ratios{display:flex;gap:6px;padding:10px 16px 0;flex-wrap:wrap}" +
      ".wc-r{border:1px solid #d1d5db;background:#fff;border-radius:999px;padding:6px 13px;font:600 .78rem 'Poppins','Noto Sans Ethiopic',Arial,sans-serif;cursor:pointer;color:#374151}" +
      ".wc-r.on{background:#0A291A;color:#F5A623;border-color:#0A291A}" +
      ".wc-work{display:flex;justify-content:center;align-items:flex-start;padding:20px 20px;background:#f3f4f6;margin-top:10px;overflow:auto;flex:1;min-height:0}" +
      ".wc-stage{position:relative;touch-action:none;user-select:none;-webkit-user-select:none;flex:none;line-height:0}" +
      ".wc-stage img{width:100%;height:100%;display:block;pointer-events:none;-webkit-user-drag:none}" +
      ".wc-crop{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.55);cursor:move;touch-action:none;box-sizing:border-box;outline:none}" +
      ".wc-crop:focus-visible{border-color:#F5A623}" +
      ".wc-crop::before{content:'';position:absolute;left:33.33%;right:33.33%;top:0;bottom:0;border-left:1px solid rgba(255,255,255,.5);border-right:1px solid rgba(255,255,255,.5);pointer-events:none}" +
      ".wc-crop::after{content:'';position:absolute;top:33.33%;bottom:33.33%;left:0;right:0;border-top:1px solid rgba(255,255,255,.5);border-bottom:1px solid rgba(255,255,255,.5);pointer-events:none}" +
      ".wc-h{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;background:#F5A623;border:2px solid #fff;border-radius:50%;box-sizing:border-box;touch-action:none;z-index:2}" +
      ".wc-h::after{content:'';position:absolute;inset:-12px}" +
      ".wc-h.nw{left:0;top:0;cursor:nwse-resize}.wc-h.ne{left:100%;top:0;cursor:nesw-resize}.wc-h.sw{left:0;top:100%;cursor:nesw-resize}.wc-h.se{left:100%;top:100%;cursor:nwse-resize}" +
      ".wc-info{display:flex;justify-content:space-between;gap:10px;padding:8px 16px 0;font-size:.74rem;color:#6b7280}.wc-size{white-space:nowrap;flex:none}" +
      ".wc-foot{display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-top:1px solid #eee;margin-top:10px}" +
      ".wc-b{border:0;border-radius:10px;padding:11px 18px;font:700 .85rem 'Poppins','Noto Sans Ethiopic',Arial,sans-serif;cursor:pointer}" +
      ".wc-ok{background:#F5A623;color:#1a1a1a}.wc-ok:hover{background:#E09400}" +
      ".wc-cancel{background:#f3f4f6;color:#374151}.wc-reset{background:none;color:#6b7280;margin-right:auto;padding-left:4px}" +
      ".wc-b:focus-visible,.wc-r:focus-visible,.wc-x:focus-visible{outline:2px solid #F5A623;outline-offset:2px}" +
      "@media (max-width:520px){.wc-ov{padding:0;align-items:flex-end}.wc-box{border-radius:16px 16px 0 0;max-height:96vh}.wc-work{padding:18px 16px}}";
    document.head.appendChild(s);
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function loadBlob(src) {
    if (src && typeof src === "object") return Promise.resolve(src);              // File / Blob
    return fetch(src, { mode: "cors" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.blob();
    });
  }

  function open(src) {
    addStyle();
    return new Promise(function (resolve, reject) {
      var objUrl = null, finished = false, prevFocus = document.activeElement, prevOverflow = document.body.style.overflow;
      var origName = (src && src.name) ? src.name : "photo.jpg";

      loadBlob(src).then(function (blob) {
        objUrl = URL.createObjectURL(blob);
        var img = new Image();
        img.onload = function () { build(img); };
        img.onerror = function () { cleanupUrl(); reject(new Error("image")); };
        img.src = objUrl;
      }).catch(function (err) { cleanupUrl(); reject(err); });

      function cleanupUrl() { if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch (e) {} objUrl = null; } }

      function build(img) {
        var nw = img.naturalWidth, nh = img.naturalHeight;
        var ov = document.createElement("div");
        ov.className = "wc-ov";
        ov.setAttribute("role", "dialog");
        ov.setAttribute("aria-modal", "true");
        ov.setAttribute("aria-label", T.title);

        var ratioBtns = RATIOS.map(function (r) {
          var label = r[0] === "free" ? T.free : (r[0] === "1:1" ? T.square + " 1:1" : r[0]);
          return '<button type="button" class="wc-r" data-r="' + r[0] + '">' + label + "</button>";
        }).join("");
        ov.innerHTML =
          '<div class="wc-box">' +
            '<div class="wc-head"><b>' + T.title + '</b><button type="button" class="wc-x" aria-label="' + T.close + '">&#10005;</button></div>' +
            '<div class="wc-ratios">' + ratioBtns + "</div>" +
            '<div class="wc-work"><div class="wc-stage"><div class="wc-crop" tabindex="0">' +
              '<i class="wc-h nw" data-c="nw"></i><i class="wc-h ne" data-c="ne"></i><i class="wc-h sw" data-c="sw"></i><i class="wc-h se" data-c="se"></i>' +
            "</div></div></div>" +
            '<div class="wc-info"><span class="wc-tip">' + T.tip + '</span><span class="wc-size"></span></div>' +
            '<div class="wc-foot"><button type="button" class="wc-b wc-reset">' + T.reset + '</button>' +
              '<button type="button" class="wc-b wc-cancel">' + T.cancel + '</button>' +
              '<button type="button" class="wc-b wc-ok">' + T.ok + "</button></div>" +
          "</div>";
        document.body.appendChild(ov);
        document.body.style.overflow = "hidden";

        var work = ov.querySelector(".wc-work"), stage = ov.querySelector(".wc-stage"), crop = ov.querySelector(".wc-crop");
        var sizeLbl = ov.querySelector(".wc-size");
        stage.insertBefore(img, crop);
        img.removeAttribute("width"); img.removeAttribute("height");

        var dispW = 0, dispH = 0, c = { x: 0, y: 0, w: 0, h: 0 }, ratio = null, ratioKey = "free";

        function layout(keep) {
          var oldW = dispW || 1;
          var maxW = Math.max(160, work.clientWidth - 40);
          var maxH = Math.max(180, Math.min(window.innerHeight - 290, 520));
          var k = Math.min(maxW / nw, maxH / nh);
          dispW = Math.max(40, Math.round(nw * k)); dispH = Math.max(40, Math.round(nh * k));
          stage.style.width = dispW + "px"; stage.style.height = dispH + "px";
          if (keep) { var f = dispW / oldW; c.x *= f; c.y *= f; c.w *= f; c.h *= f; }
          render();
        }
        function render() {
          c.w = clamp(c.w, 1, dispW); c.h = clamp(c.h, 1, dispH);
          c.x = clamp(c.x, 0, dispW - c.w); c.y = clamp(c.y, 0, dispH - c.h);
          crop.style.left = c.x + "px"; crop.style.top = c.y + "px"; crop.style.width = c.w + "px"; crop.style.height = c.h + "px";
          var k = nw / dispW;
          sizeLbl.textContent = Math.round(c.w * k) + " \u00D7 " + Math.round(c.h * k) + " px";
        }
        function full() {
          var inset = Math.round(Math.min(dispW, dispH) * 0.04);
          c = { x: inset, y: inset, w: dispW - inset * 2, h: dispH - inset * 2 };
        }
        function setRatio(key) {
          ratioKey = key;
          var r = RATIOS.filter(function (x) { return x[0] === key; })[0];
          ratio = r ? r[1] : null;
          Array.prototype.forEach.call(ov.querySelectorAll(".wc-r"), function (b) { b.classList.toggle("on", b.getAttribute("data-r") === key); });
          if (ratio) {
            var cx = c.x + c.w / 2, cy = c.y + c.h / 2;
            var w = Math.min(dispW, dispH * ratio), h = w / ratio;
            c = { x: clamp(cx - w / 2, 0, dispW - w), y: clamp(cy - h / 2, 0, dispH - h), w: w, h: h };
          }
          render();
        }

        /* ── drag to move / resize (mouse and touch) ── */
        var drag = null;
        function local(e) {
          var r = stage.getBoundingClientRect();
          return { x: clamp(e.clientX - r.left, 0, dispW), y: clamp(e.clientY - r.top, 0, dispH) };
        }
        crop.addEventListener("pointerdown", function (e) {
          var corner = e.target.getAttribute && e.target.getAttribute("data-c");
          var p = local(e);
          if (corner) {
            // the opposite corner stays fixed while the dragged corner moves
            var ox = (corner.indexOf("w") > -1) ? c.x + c.w : c.x;
            var oy = (corner.indexOf("n") > -1) ? c.y + c.h : c.y;
            drag = { mode: "resize", ox: ox, oy: oy };
          } else {
            drag = { mode: "move", dx: p.x - c.x, dy: p.y - c.y };
          }
          try { e.target.setPointerCapture(e.pointerId); } catch (x) {}
          e.preventDefault(); e.stopPropagation();
        });
        crop.addEventListener("pointermove", function (e) {
          if (!drag) return;
          var p = local(e);
          if (drag.mode === "move") {
            c.x = clamp(p.x - drag.dx, 0, dispW - c.w); c.y = clamp(p.y - drag.dy, 0, dispH - c.h);
          } else {
            var ox = drag.ox, oy = drag.oy;
            var availW = p.x < ox ? ox : dispW - ox, availH = p.y < oy ? oy : dispH - oy;
            var w = Math.abs(p.x - ox), h = Math.abs(p.y - oy);
            if (ratio) {
              w = Math.max(w, h * ratio);
              w = Math.min(w, availW, availH * ratio);
              w = Math.max(w, Math.min(MIN * Math.max(1, ratio), availW, availH * ratio));
              h = w / ratio;
            } else {
              w = clamp(w, Math.min(MIN, availW), availW); h = clamp(h, Math.min(MIN, availH), availH);
            }
            c.w = w; c.h = h; c.x = p.x < ox ? ox - w : ox; c.y = p.y < oy ? oy - h : oy;
          }
          render();
        });
        function endDrag() { drag = null; }
        crop.addEventListener("pointerup", endDrag);
        crop.addEventListener("pointercancel", endDrag);
        crop.addEventListener("keydown", function (e) {
          var step = e.shiftKey ? 20 : 4, used = true;
          if (e.key === "ArrowLeft") c.x -= step; else if (e.key === "ArrowRight") c.x += step;
          else if (e.key === "ArrowUp") c.y -= step; else if (e.key === "ArrowDown") c.y += step; else used = false;
          if (used) { e.preventDefault(); render(); }
        });

        /* ── buttons ── */
        Array.prototype.forEach.call(ov.querySelectorAll(".wc-r"), function (b) {
          b.addEventListener("click", function () { setRatio(b.getAttribute("data-r")); });
        });
        ov.querySelector(".wc-reset").addEventListener("click", function () { full(); setRatio("free"); });
        ov.querySelector(".wc-cancel").addEventListener("click", function () { finish(null); });
        ov.querySelector(".wc-x").addEventListener("click", function () { finish(null); });
        ov.addEventListener("pointerdown", function (e) { if (e.target === ov) finish(null); });
        ov.querySelector(".wc-ok").addEventListener("click", function () { doCrop(); });
        function onKey(e) {
          if (e.key === "Escape") { e.preventDefault(); finish(null); }
          else if (e.key === "Enter" && e.target && e.target.tagName !== "BUTTON") { e.preventDefault(); doCrop(); }
        }
        document.addEventListener("keydown", onKey);
        function onResize() { layout(true); }
        window.addEventListener("resize", onResize);

        function doCrop() {
          var k = nw / dispW;
          var sx = Math.round(c.x * k), sy = Math.round(c.y * k);
          var sw = Math.max(1, Math.min(nw - sx, Math.round(c.w * k))), sh = Math.max(1, Math.min(nh - sy, Math.round(c.h * k)));
          var scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
          var out = document.createElement("canvas");
          out.width = Math.max(1, Math.round(sw * scale)); out.height = Math.max(1, Math.round(sh * scale));
          var ctx = out.getContext("2d");
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, out.width, out.height);
          out.toBlob(function (blob) {
            if (!blob) { finish(null); return; }
            var base = origName.replace(/\.[^.]+$/, "") || "photo";
            finish(new File([blob], base + ".jpg", { type: "image/jpeg", lastModified: Date.now() }));
          }, "image/jpeg", 0.95);
        }

        function finish(result) {
          if (finished) return; finished = true;
          document.removeEventListener("keydown", onKey);
          window.removeEventListener("resize", onResize);
          if (ov.parentNode) ov.parentNode.removeChild(ov);
          document.body.style.overflow = prevOverflow;
          cleanupUrl();
          try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {}
          resolve(result);
        }

        layout(false); full(); setRatio("free");
        crop.focus();
      }
    });
  }

  window.WanaCrop = { open: open, messages: T };
})();
