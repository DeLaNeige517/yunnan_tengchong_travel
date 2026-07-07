
(function(){
  const data = window.TRIP_DATA;
  const $ = (q, root=document) => root.querySelector(q);
  const $$ = (q, root=document) => Array.from(root.querySelectorAll(q));
  const mapById = new Map(data.maps.map(map => [map.id, map]));
  const mapTitle = id => mapById.get(id)?.title || "同日地点地图";
  const escapeHTML = (value="") => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

  // Build map gallery
  const gallery = $("#mapGrid");
  const mapTemplate = (m) => `
    <article class="map-card reveal" data-category="${m.cat}" data-title="${m.title}">
      <div class="map-thumb" data-img="assets/images/${m.id}.png" data-title="${m.title}" data-desc="${m.desc}">
        <img src="assets/images/${m.id}.png" alt="${m.title}">
      </div>
      <div class="map-meta">
        <span class="tag">${m.cat}</span>
        <h3>${m.title}</h3>
        <p>${m.desc}</p>
      </div>
    </article>`;
  gallery.innerHTML = data.maps.map(mapTemplate).join("");

  // Build timeline tabs and story chapters
  const timeline = $("#timelineTabs");
  const chapters = $("#chapters");
  timeline.innerHTML = data.days.map((d, idx)=>`
    <button class="day-tab ${idx===0?'active':''}" data-target="chapter-${idx+1}">
      <span class="day-dot">${d.day}</span>
      <span><strong>${d.title}</strong><small>${d.date} · ${d.kicker}</small></span>
    </button>
  `).join("");

  chapters.innerHTML = data.days.map((d, idx)=>`
    <article class="chapter reveal ${idx%2?'reverse':''}" id="chapter-${idx+1}" data-day="${d.day}">
      <div class="chapter-image">
        <img src="assets/images/${d.image}.png" alt="${d.title}">
      </div>
      <div class="chapter-body">
        <div class="chapter-kicker">${d.day} · ${d.date} · ${d.kicker}</div>
        <h3>${d.title}</h3>
        <p class="chapter-theme">${d.theme}</p>
        <p class="chapter-poem">${d.poem}</p>
        <div class="route-card"><strong>${d.route}</strong><span>${d.time}</span></div>
        <div class="detail-list">
          ${d.details.map(item=>`<div class="detail">${item}</div>`).join("")}
        </div>
      </div>
    </article>
  `).join("");

  // Build food guide
  const food = data.food;
  if(food){
    $("#foodUpdated").textContent = `更新时间：${food.updated} · 住宿：${food.base}`;
    $("#foodSource").textContent = food.source;

    $("#foodSummary").innerHTML = food.summary.map(item=>`
      <div class="food-summary-item">
        <strong>${escapeHTML(item.label)}</strong>
        <span>${escapeHTML(item.text)}</span>
      </div>
    `).join("");

    $("#foodTop").innerHTML = food.nearby.map(item=>`
      <article class="food-card reveal">
        <div class="food-card-head">
          <span class="food-level">${escapeHTML(item.level)}</span>
          <div>
            <h3>${escapeHTML(item.name)}</h3>
            <p>${escapeHTML(item.area)}</p>
          </div>
        </div>
        <div class="food-evidence">
          <span>${escapeHTML(item.evidence)}</span>
          <span>${escapeHTML(item.signal)}</span>
        </div>
        <div class="food-dishes">
          ${item.dishes.map(dish=>`<span>${escapeHTML(dish)}</span>`).join("")}
        </div>
        <p>${escapeHTML(item.note)}</p>
      </article>
    `).join("");

    $("#foodRoutes").innerHTML = food.routes.map(item=>`
      <article class="food-route-row">
        <div class="food-route-day">
          <span>${escapeHTML(item.day)}</span>
          <strong>${escapeHTML(item.level)}</strong>
        </div>
        <div class="food-route-main">
          <h4>${escapeHTML(item.title)}</h4>
          <p>${escapeHTML(item.route)}</p>
        </div>
        <div class="food-route-pick">
          <strong>${escapeHTML(item.pick)}</strong>
          <span>${escapeHTML(item.evidence)}</span>
        </div>
        <p class="food-route-note">${escapeHTML(item.note)}</p>
      </article>
    `).join("");

    $("#foodMaps").innerHTML = food.maps.map((item, idx)=>`
      <article class="food-map-card">
        <div class="food-map-visual" data-img="${escapeHTML(item.image)}" data-title="${escapeHTML(item.title)}" data-desc="${escapeHTML(item.desc)}">
          <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}">
        </div>
        <div class="food-map-meta">
          <span>${String(idx + 1).padStart(2, "0")} · ${escapeHTML(item.subtitle)}</span>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.desc)}</p>
        </div>
      </article>
    `).join("");

    $("#foodWarnings").innerHTML = food.warnings.map(item=>`
      <article class="food-warning reveal">
        <strong>${escapeHTML(item.title)}</strong>
        <p>${escapeHTML(item.text)}</p>
      </article>
    `).join("");
  }

  // Filter chips
  $$(".chip").forEach(chip=>{
    chip.addEventListener("click",()=>{
      $$(".chip").forEach(c=>c.classList.remove("active"));
      chip.classList.add("active");
      const cat = chip.dataset.filter;
      $$(".map-card").forEach(card=>{
        const show = cat==="全部" || card.dataset.category===cat;
        card.hidden = !show;
      });
    });
  });

  // Lightbox
  const lightbox = $("#lightbox");
  const lbImg = $("#lightboxImg");
  const lbTitle = $("#lightboxTitle");
  const lbDesc = $("#lightboxDesc");
  document.addEventListener("click", e=>{
    const thumb = e.target.closest(".map-thumb, .chapter-image, .food-map-visual");
    if(!thumb) return;
    let img, title, desc;
    if(thumb.classList.contains("chapter-image")){
      img = $("img", thumb)?.src;
      title = thumb.closest(".chapter")?.querySelector("h3")?.textContent || "手绘地图";
      desc = thumb.closest(".chapter")?.querySelector(".chapter-theme")?.textContent || "";
    } else if(thumb.classList.contains("food-map-visual")){
      img = thumb.dataset.img;
      title = thumb.dataset.title;
      desc = thumb.dataset.desc;
    } else {
      img = thumb.dataset.img;
      title = thumb.dataset.title;
      desc = thumb.dataset.desc;
    }
    if(!img) return;
    lbImg.src = img;
    lbTitle.textContent = title;
    lbDesc.textContent = desc;
    lightbox.classList.add("open");
    document.body.style.overflow="hidden";
  });
  $("#closeLightbox").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", e=>{ if(e.target===lightbox) closeLightbox(); });
  document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeLightbox(); });
  function closeLightbox(){
    lightbox.classList.remove("open");
    document.body.style.overflow="";
    lbImg.src="";
  }

  // Reveal and active nav/timeline/rail
  const revealObserver = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting) entry.target.classList.add("visible");
    });
  }, {threshold:.12});
  $$(".reveal").forEach(el=>revealObserver.observe(el));

  const sections = ["hero","maps","story","food","bookmarks","notes"].map(id=>$("#"+id)).filter(Boolean);
  const navLinks = $$(".topbar nav a");
  const railDots = $$(".rail-dot");
  const chapterObserver = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting) return;
      const id = entry.target.id;
      $$(".day-tab").forEach(t=>t.classList.toggle("active", t.dataset.target===id));
      const n = id.replace("chapter-","");
      railDots.forEach(dot=>dot.classList.toggle("active", dot.dataset.target===id));
      document.documentElement.style.setProperty("--progress-day", n);
    });
  }, {threshold:.45});
  $$(".chapter").forEach(c=>chapterObserver.observe(c));

  window.addEventListener("scroll", ()=>{
    let current = "hero";
    sections.forEach(sec=>{
      if(sec.getBoundingClientRect().top < 160) current = sec.id;
    });
    navLinks.forEach(a=>a.classList.toggle("active", a.getAttribute("href")==="#"+current));
  }, {passive:true});

  // Timeline and rail scroll
  document.addEventListener("click", e=>{
    const tab = e.target.closest(".day-tab, .rail-dot");
    if(!tab) return;
    const target = $("#"+tab.dataset.target);
    if(target) target.scrollIntoView({behavior:"smooth",block:"start"});
  });

  // Hero buttons
  $("#openStory")?.addEventListener("click",()=>$("#story").scrollIntoView({behavior:"smooth"}));
  $("#openMaps")?.addEventListener("click",()=>$("#maps").scrollIntoView({behavior:"smooth"}));

  // Mobile menu
  const menuBtn = $("#menuBtn");
  const mainNav = $("#mainNav");
  function setMenu(open){
    mainNav?.classList.toggle("open", open);
    menuBtn?.setAttribute("aria-expanded", String(open));
  }
  menuBtn?.addEventListener("click",()=>setMenu(!mainNav?.classList.contains("open")));
  $$("#mainNav a").forEach(link=>link.addEventListener("click",()=>setMenu(false)));
  document.addEventListener("keydown", e=>{
    if(e.key==="Escape") setMenu(false);
  });

  // PDF export
  const exportBtn = $("#exportPdf");
  const pdfRoot = $("#pdfExport");
  const imgPath = id => `assets/images/${escapeHTML(id)}.png`;
  const pdfFooter = label => `
    <div class="pdf-footer">
      <span>云南腾冲疗休养旅行志</span>
      <span>${escapeHTML(label)}</span>
    </div>`;
  const exportBookmarks = [
    ["交通", "上海浦东 T1 往返芒市，抵达后旅游大巴前往腾冲；返程从芒市夜航回上海。"],
    ["住宿", "全程入住腾冲世纪金源 B 座。每天回到同一张床，行李不用反复迁徙，身体也有时间慢慢适应滇西气候。"],
    ["用餐", "酒店含早，正餐按团队安排。若口味偏淡、忌辣或有饮食禁忌，提前告诉导游。"],
    ["门票", "部分景区门票与热海温泉浴谷为自理项目。想泡汤的话，把泳衣、拖鞋与换洗衣物提前放进随身包。"]
  ];
  const exportNotes = [
    ["高原慢行", "刚抵达的前两天放慢脚步，多喝水，少饮酒，把呼吸留给山风。"],
    ["衣物防晒", "早晚会凉，薄外套、舒适步行鞋、帽子、墨镜和防晒请随身。"],
    ["尊重当地", "经过寺庙、村寨与纪念空间时，轻声慢行，尊重当地生活方式。"],
    ["雨季准备", "雨季的腾冲常有小雨，伞和轻便雨衣放包里，遇到雨就把行程走成另一种风景。"]
  ];

  function buildPdfExport(){
    if(!pdfRoot) return;
    const daySummaries = data.days.map(d => `
      <article class="pdf-day-summary">
        <small>${escapeHTML(d.day)} · ${escapeHTML(d.date)} · ${escapeHTML(d.kicker)}</small>
        <strong>${escapeHTML(d.title)}</strong>
        <p>${escapeHTML(d.route)}｜${escapeHTML(d.time)}</p>
      </article>
    `).join("");

    const dayPages = data.days.map((d, idx) => `
      <article class="pdf-page pdf-day">
        <header class="pdf-day-head">
          <div class="pdf-day-index">${escapeHTML(d.day)}</div>
          <div>
            <p class="pdf-kicker">${escapeHTML(d.date)} · ${escapeHTML(d.kicker)}</p>
            <h2>${escapeHTML(d.title)}</h2>
            <div class="pdf-day-meta">${escapeHTML(d.route)}｜${escapeHTML(d.time)}</div>
          </div>
        </header>
        <div class="pdf-map-pair">
          <figure class="pdf-map-main">
            <img src="${imgPath(d.image)}" alt="${escapeHTML(mapTitle(d.image))}">
            <figcaption class="pdf-caption">${escapeHTML(mapTitle(d.image))}</figcaption>
          </figure>
        </div>
        <section class="pdf-day-copy">
          <div>
            <p>${escapeHTML(d.theme)}</p>
            <p class="pdf-quote">${escapeHTML(d.poem)}</p>
          </div>
          <div class="pdf-route-card">
            <strong>${escapeHTML(d.route)}</strong>
            <div>${escapeHTML(d.time)}</div>
            <ul class="pdf-detail-list">
              ${d.details.map(item => `<li>${escapeHTML(item)}</li>`).join("")}
            </ul>
          </div>
        </section>
        ${pdfFooter(`D${idx+1} / 6`)}
      </article>
    `).join("");

    const mapChunks = [];
    for(let i = 0; i < data.maps.length; i += 4){
      mapChunks.push(data.maps.slice(i, i + 4));
    }
    const mapPages = mapChunks.map((chunk, idx) => `
      <article class="pdf-page">
        <h2 class="pdf-section-title">手绘地图附录${mapChunks.length > 1 ? ` · ${idx + 1}` : ""}</h2>
        <section class="pdf-map-grid">
          ${chunk.map(m => `
            <article class="pdf-map-card">
              <img src="${imgPath(m.id)}" alt="${escapeHTML(m.title)}">
              <h3>${escapeHTML(m.title)}</h3>
              <p>${escapeHTML(m.cat)}｜${escapeHTML(m.desc)}</p>
            </article>
          `).join("")}
        </section>
        ${pdfFooter(`地图附录 ${idx + 1} / ${mapChunks.length}`)}
      </article>
    `).join("");

    const bookmarkCards = exportBookmarks.map(([title, text]) => `
      <article class="pdf-info-card">
        <strong>${escapeHTML(title)}</strong>
        <p>${escapeHTML(text)}</p>
      </article>
    `).join("");

    const noteCards = exportNotes.map(([title, text]) => `
      <article class="pdf-note-card">
        <strong>${escapeHTML(title)}</strong>
        <p>${escapeHTML(text)}</p>
      </article>
    `).join("");

    pdfRoot.innerHTML = `
      <article class="pdf-page pdf-cover">
        <header>
          <p class="pdf-kicker">${escapeHTML(data.dates)} · 上海出发 · 滇西六日</p>
          <h1 class="pdf-title">${escapeHTML(data.title)}</h1>
          <p class="pdf-subtitle">${escapeHTML(data.subtitle)}。路线：${escapeHTML(data.route)}。</p>
        </header>
        <figure class="pdf-cover-map">
          <img src="${imgPath("overview")}" alt="腾冲 6 日手绘总览地图">
        </figure>
        <section class="pdf-route-line">
          <div class="pdf-stat"><small>旅行天数</small><strong>6 日</strong></div>
          <div class="pdf-stat"><small>地图数量</small><strong>10 张</strong></div>
          <div class="pdf-stat"><small>目的地</small><strong>腾冲 · 芒市</strong></div>
          <div class="pdf-stat"><small>旅行气质</small><strong>慢养</strong></div>
        </section>
        ${pdfFooter("封面")}
      </article>

      <article class="pdf-page">
        <h2 class="pdf-section-title">六日行程总览</h2>
        <section class="pdf-overview-grid">${daySummaries}</section>
        ${pdfFooter("行程总览")}
      </article>

      ${dayPages}

      ${mapPages}

      <article class="pdf-page">
        <h2 class="pdf-section-title">行前书签与旅途边注</h2>
        <section class="pdf-info-grid">${bookmarkCards}</section>
        <h2 class="pdf-section-title pdf-reminder-title">温柔提醒</h2>
        <section class="pdf-info-grid">${noteCards}</section>
        <section class="pdf-weather-grid">
          ${["07/14","07/15","07/16","07/17","07/18","07/19"].map(day => `<div class="pdf-weather">${day}<br>小雨</div>`).join("")}
        </section>
        ${pdfFooter("行前与提醒")}
      </article>
    `;
  }

  function waitForPdfImages(){
    const images = $$("img", pdfRoot).filter(img => img.src);
    return Promise.all(images.map(img => {
      if(img.complete) return Promise.resolve();
      return new Promise(resolve => {
        const timer = setTimeout(resolve, 3000);
        const done = () => {
          clearTimeout(timer);
          resolve();
        };
        img.addEventListener("load", done, {once:true});
        img.addEventListener("error", done, {once:true});
      });
    }));
  }

  function resetPdfExportUi(){
    document.body.classList.remove("pdf-exporting");
    pdfRoot?.setAttribute("aria-hidden", "true");
    exportBtn?.classList.remove("is-loading");
    if(exportBtn) exportBtn.disabled = false;
  }

  async function preparePdfExport(){
    buildPdfExport();
    pdfRoot.setAttribute("aria-hidden", "false");
    await waitForPdfImages();
    document.body.classList.add("pdf-exporting");
    return {
      pageCount: $$(".pdf-page", pdfRoot).length,
      imageCount: $$("img", pdfRoot).length
    };
  }

  async function exportPdf(){
    if(!exportBtn || !pdfRoot) return;
    exportBtn.classList.add("is-loading");
    exportBtn.disabled = true;
    const exportState = await preparePdfExport();
    const previousTitle = document.title;
    document.title = "云南腾冲疗休养旅行志-2026-07-14-07-19";
    if(new URLSearchParams(window.location.search).has("pdfTest")){
      document.documentElement.dataset.pdfExportPages = String(exportState.pageCount);
      document.documentElement.dataset.pdfExportImages = String(exportState.imageCount);
      document.title = previousTitle;
      resetPdfExportUi();
      return;
    }
    const printEvent = new CustomEvent("tengchong:pdf-before-print", {
      cancelable: true,
      detail: exportState
    });
    if(!window.dispatchEvent(printEvent)){
      document.title = previousTitle;
      resetPdfExportUi();
      return;
    }
    requestAnimationFrame(() => {
      window.print();
      document.title = previousTitle;
    });
  }

  window.addEventListener("afterprint", () => {
    resetPdfExportUi();
  });
  exportBtn?.addEventListener("click", exportPdf);
  window.TENGCHONG_PDF_EXPORT = {
    build: buildPdfExport,
    prepare: preparePdfExport,
    cleanup: resetPdfExportUi
  };
  if(new URLSearchParams(window.location.search).has("pdfAuto")){
    preparePdfExport();
  }

})();
