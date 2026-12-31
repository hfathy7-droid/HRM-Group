/* «أبطال العقول» — إضافات نسخة البيع: شراء واتساب + قسم ولي الأمر + نسبة HRM.
   لا يغيّر منطق اللعبة ولا نظام الأكواد؛ يضيف عناصر واجهة فقط. */
(function () {
  var WA = "https://wa.me/201205555459?text=";
  function waLink(title, price) {
    var msg = "أهلًا، عايز أشتري " + title + " من برنامج «أبطال العقول» بسعر " + price +
      " جنيه. إيه طريقة الدفع؟";
    return WA + encodeURIComponent(msg);
  }
  function waButton(title, price, label) {
    var a = document.createElement("a");
    a.className = "abtal-wa-btn";
    a.href = waLink(title, price);
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = label || "اشتري على واتساب";
    a.setAttribute("data-abtal-wa", "1");
    return a;
  }

  /* أسعار واضحة: لا نقطة زخرفية لاصقة في رقم السعر */
  function fixPriceDots(root) {
    root.querySelectorAll("h3, small, span, p, li").forEach(function (el) {
      if (el.children.length) return;
      var t = el.textContent;
      if (t && t.indexOf("·") !== -1 && /جنيه/.test(t)) {
        var nt = t.replace(/·\s*(50|75|250)\s*جنيه/g, "بسعر $1 جنيه");
        if (nt !== t) el.textContent = nt;
      }
    });
  }

  function enhance() {
    var root = document.getElementById("root");
    if (!root) return;
    fixPriceDots(root);

    /* زرار شراء لكل باك مقفول في صفحة فتح الباكات */
    root.querySelectorAll(".abtal-pack-row").forEach(function (row) {
      if (row.querySelector("[data-abtal-wa]")) return;
      var state = row.querySelector(".abtal-pack-state");
      if (!state || state.textContent.indexOf("مقفول") === -1) return;
      var titleEl = row.querySelector(".abtal-pack-main b");
      var priceEl = row.querySelector(".abtal-price");
      if (!titleEl || !priceEl) return;
      var price = (priceEl.textContent.match(/\d+/) || [])[0];
      if (!price) return;
      var side = row.querySelector(".abtal-pack-side") || row;
      side.appendChild(waButton(titleEl.textContent.trim(), price));
    });

    /* زرار شراء في لوحة القفل جوه الألعاب */
    root.querySelectorAll(".abtal-lock-panel").forEach(function (panel) {
      if (panel.querySelector("[data-abtal-wa]")) return;
      var h = panel.querySelector("h3");
      if (!h) return;
      var m = h.textContent.match(/^(.*?)\s*(?:·|بسعر)\s*(\d+)\s*جنيه/);
      if (!m) return;
      panel.appendChild(waButton(m[1].trim(), m[2], "اشتري الباك على واتساب"));
    });

    /* استبدال سطر Google Play بصياغة نسخة الويب الصريحة */
    root.querySelectorAll("p").forEach(function (p) {
      if (p.textContent.indexOf("Google Play") !== -1) {
        p.textContent = "كل كود مربوط برقم تليفون المشتري، وبيتفتح على الجهاز ده ويفضل مفتوح. " +
          "الشراء من زرار واتساب اللي جنب كل باك، والكود بيوصلك على واتساب بعد الدفع.";
      }
    });

    /* قسم ولي الأمر في صفحة فتح الباكات */
    var packList = root.querySelector(".abtal-pack-list");
    if (packList && !root.querySelector(".abtal-parent-sale")) {
      var sec = document.createElement("section");
      sec.className = "abtal-parent-sale";
      sec.innerHTML =
        "<h3>لولي الأمر: الشراء والفتح إزاي؟</h3>" +
        "<ol>" +
        "<li>دوس «اشتري على واتساب» جنب الباك اللي عايزه، هتفتح محادثة جاهزة باسم الباك وسعره.</li>" +
        "<li>نتفق على طريقة الدفع، وتبعت رقم التليفون اللي الكود هيتربط بيه.</li>" +
        "<li>يوصلك كود الفتح على واتساب، تدخّله هنا مع نفس رقم التليفون، والباك يفتح على الجهاز ويفضل مفتوح.</li>" +
        "</ol>" +
        "<p>الباك الواحد بسعر 50 جنيه، وباك الحكايات بسعر 75 جنيه، والباقة الكاملة بسعر 250 جنيه بدل 325 جنيه لو اشتريت الباكات لوحدها. " +
        "الكود مربوط برقمك، ولو شاركت الكود والرقم مع حد تاني ممكن يشتغل على جهازه، ومفيش إلغاء للكود من بعيد. " +
        "لو الكود ما اشتغلش معاك، كلمنا على واتساب وهنحلها معاك.</p>";
      sec.appendChild(waButton("الباقة الكاملة", "250", "اشتري الباقة الكاملة على واتساب"));
      packList.parentNode.insertBefore(sec, packList.nextSibling);
    }

    /* نسبة HRM Group أسفل الصفحة */
    if (!document.querySelector(".abtal-hrm-foot")) {
      var foot = document.createElement("div");
      foot.className = "abtal-hrm-foot";
      foot.innerHTML = "«أبطال العقول» من HRM Group · للشراء والمساعدة: " +
        '<a href="' + WA + encodeURIComponent("أهلًا، عندي سؤال عن برنامج «أبطال العقول».") +
        '" target="_blank" rel="noopener">واتساب 01205555459</a>';
      document.body.appendChild(foot);
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () { scheduled = false; enhance(); });
  }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("hashchange", schedule);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schedule);
  } else {
    schedule();
  }
})();
