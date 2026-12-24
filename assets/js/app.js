(function(){
  const data = window.TRIP_DATA;
  const $ = (q, root=document) => root.querySelector(q);
  const $$ = (q, root=document) => Array.from(root.querySelectorAll(q));
  const mapById = new Map(data.maps.map(map => [map.id, map]));
  const mapTitle = id => mapById.get(id)?.title || "同日地点地图";
  const mapDesc = id => mapById.get(id)?.desc || "";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const escapeHTML = (value="") => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

  const tierClass = (level="") => {
    const u = String(level).toUpperCase();
    if(u.startsWith("A")) return "tier-a";
    if(u.startsWith("C") || u.startsWith("D")) return "tier-c";
    return "tier-b";
  };

  // Food map deep-link keys matching food-maps.html & ai-food-maps.html
  const foodMapKeys = ["stay", "heshun", "scenic", "mangshi"];

  // 1. Build map gallery
  const gallery = $("#mapGrid");
  const mapTemplate = (m) => `
    <article class="map-card" data-category="${escapeHTML(m.cat)}" data-title="${escapeHTML(m.title)}">
      <div
        class="map-thumb"
        role="button"
        tabindex="0"
        data-lightbox-group="maps"
        data-map-id="${escapeHTML(m.id)}"
        data-img="assets/images/${escapeHTML(m.id)}.png"
        data-title="${escapeHTML(m.title)}"
        data-desc="${escapeHTML(m.desc)}"
        aria-label="放大查看 ${escapeHTML(m.title)}"
      >
        <img src="assets/images/${escapeHTML(m.id)}.png" alt="${escapeHTML(m.title)}" loading="lazy">
        <span class="thumb-hint" aria-hidden="true">点击放大</span>
      </div>
      <div class="map-meta">
        <span class="tag">${escapeHTML(m.cat)}</span>
        <h3>${escapeHTML(m.title)}</h3>
        <p>${escapeHTML(m.desc)}</p>
      </div>
    </article>`;
  gallery.innerHTML = data.maps.map(mapTemplate).join("");

  // 2. Build timeline tabs and story chapters (with interactive secondary map switcher)
  const timeline = $("#timelineTabs");
  const chapters = $("#chapters");
  timeline.innerHTML = data.days.map((d, idx)=>`
    <button class="day-tab ${idx===0?'active':''}" type="button" data-target="chapter-${idx+1}" aria-current="${idx===0?'true':'false'}">
      <span class="day-dot">${escapeHTML(d.day)}</span>
      <span><strong>${escapeHTML(d.title)}</strong><small>${escapeHTML(d.date)} · ${escapeHTML(d.kicker)}</small></span>
    </button>
  `).join("");

  chapters.innerHTML = data.days.map((d, idx)=>{
    const hasSecondary = Boolean(d.secondary && mapById.get(d.secondary));
    const primaryLabel = mapTitle(d.image);
    const secondaryLabel = hasSecondary ? mapTitle(d.secondary) : "";
    return `
      <article class="chapter ${idx%2?'reverse':''}" id="chapter-${idx+1}" data-day="${escapeHTML(d.day)}">
        <div class="chapter-media">
          <div
            class="chapter-image"
            role="button"
            tabindex="0"
            data-lightbox-group="chapters"
            data-map-id="${escapeHTML(d.image)}"
            data-img="assets/images/${escapeHTML(d.image)}.png"
            data-title="${escapeHTML(primaryLabel)}"
            data-desc="${escapeHTML(mapDesc(d.image) || d.theme)}"
            aria-label="放大查看 ${escapeHTML(primaryLabel)}"
          >
            <img src="assets/images/${escapeHTML(d.image)}.png" alt="${escapeHTML(primaryLabel)}" loading="${idx===0?'eager':'lazy'}">
            <span class="thumb-hint" aria-hidden="true">点击放大</span>
          </div>
          ${hasSecondary ? `
            <div class="chapter-map-switch" role="group" aria-label="${escapeHTML(d.day)} 手绘地图切换">
              <button class="chapter-map-btn active" type="button" data-map-id="${escapeHTML(d.image)}" aria-pressed="true">${escapeHTML(primaryLabel)}</button>
              <button class="chapter-map-btn" type="button" data-map-id="${escapeHTML(d.secondary)}" aria-pressed="false">${escapeHTML(secondaryLabel)}</button>
            </div>
          ` : ""}
        </div>
        <div class="chapter-body">
          <div class="chapter-kicker">${escapeHTML(d.day)} · ${escapeHTML(d.date)} · ${escapeHTML(d.kicker)}</div>
          <h3>${escapeHTML(d.title)}</h3>
          <p class="chapter-theme">${escapeHTML(d.theme)}</p>
          <p class="chapter-poem">${escapeHTML(d.poem)}</p>
          <div class="route-card"><strong>${escapeHTML(d.route)}</strong><span>${escapeHTML(d.time)}</span></div>
          <div class="detail-list">
            ${d.details.map(item=>`<div class="detail">${escapeHTML(item)}</div>`).join("")}
          </div>
        </div>
      </article>`;
  }).join("");

  // Secondary map switch inside story chapters
  chapters.addEventListener("click", e=>{
    const btn = e.target.closest(".chapter-map-btn");
    if(!btn || btn.classList.contains("active")) return;
    const switcher = btn.closest(".chapter-map-switch");
    const media = btn.closest(".chapter-media");
    const frame = $(".chapter-image", media);
    const imgEl = $("img", frame);
    const id = btn.dataset.mapId;
    if(!id || !frame || !imgEl) return;

    $$(".chapter-map-btn", switcher).forEach(b=>{
      const isTarget = b === btn;
      b.classList.toggle("active", isTarget);
      b.setAttribute("aria-pressed", String(isTarget));
    });

    const nextSrc = `assets/images/${id}.png`;
    const nextTitle = mapTitle(id);
    const nextDesc = mapDesc(id);
    frame.dataset.mapId = id;
    frame.dataset.img = nextSrc;
    frame.dataset.title = nextTitle;
    frame.dataset.desc = nextDesc;
    frame.setAttribute("aria-label", `放大查看 ${nextTitle}`);

    if(reducedMotion()){
      imgEl.src = nextSrc;
      imgEl.alt = nextTitle;
      return;
    }
    frame.classList.add("is-swapping");
    setTimeout(()=>{
      imgEl.src = nextSrc;
      imgEl.alt = nextTitle;
      const done = ()=> frame.classList.remove("is-swapping");
      if(imgEl.complete) done();
      else imgEl.addEventListener("load", done, {once:true});
    }, 110);
  });

  // 3. Build food guide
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

    $("#foodTop").innerHTML = food.nearby.map(item=>{
      const tier = tierClass(item.level);
      return `
        <article class="food-card ${tier}">
          <div class="food-card-head">
            <span class="food-level ${tier}">${escapeHTML(item.level)}</span>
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
        </article>`;
    }).join("");

    $("#foodRoutes").innerHTML = food.routes.map(item=>{
      const tier = tierClass(item.level);
      return `
        <article class="food-route-row ${tier}">
          <div class="food-route-day">
            <span>${escapeHTML(item.day)}</span>
            <strong class="${tier}">${escapeHTML(item.level)}</strong>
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
        </article>`;
    }).join("");

    $("#foodMaps").innerHTML = food.maps.map((item, idx)=>{
      const mapKey = foodMapKeys[idx] || "stay";
      return `
        <article class="food-map-card">
          <div
            class="food-map-visual"
            role="button"
            tabindex="0"
            data-lightbox-group="food-maps"
            data-img="${escapeHTML(item.image)}"
            data-title="${escapeHTML(item.title)}"
            data-desc="${escapeHTML(item.desc)}"
            aria-label="放大查看 ${escapeHTML(item.title)}"
          >
            <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" loading="lazy">
            <span class="thumb-hint" aria-hidden="true">点击缩放细看</span>
          </div>
          <div class="food-map-meta">
            <span class="food-map-meta-kicker">${String(idx + 1).padStart(2, "0")} · ${escapeHTML(item.subtitle)}</span>
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.desc)}</p>
            <div class="food-map-actions">
              <a class="food-map-link" href="food-maps.html?map=${mapKey}">手绘路线版</a>
              <a class="food-map-link" href="ai-food-maps.html?map=${mapKey}">AI 详图版</a>
            </div>
          </div>
        </article>`;
    }).join("");

    $("#foodWarnings").innerHTML = food.warnings.map(item=>`
      <article class="food-warning">
        <strong>${escapeHTML(item.title)}</strong>
        <p>${escapeHTML(item.text)}</p>
      </article>
    `).join("");
  }

  // 4. Filter chips with live count & smooth card settle
  const mapCount = $("#mapCount");
  const totalMaps = data.maps.length;
  $$(".chip").forEach(chip=>{
    chip.addEventListener("click", ()=>{
      $$(".chip").forEach(c=>{
        const isCurrent = c === chip;
        c.classList.toggle("active", isCurrent);
        c.setAttribute("aria-pressed", String(isCurrent));
      });
      const cat = chip.dataset.filter;
      let visibleCount = 0;
      $$(".map-card").forEach(card=>{
        const show = cat === "全部" || card.dataset.category === cat;
        const wasHidden = card.hidden;
        card.hidden = !show;
        if(show){
          visibleCount += 1;
          if(wasHidden && !reducedMotion()){
            card.classList.remove("is-entering");
            void card.offsetWidth;
            card.classList.add("is-entering");
          }
        }
      });
      if(mapCount) mapCount.textContent = `${visibleCount} / ${totalMaps} 张`;
    });
  });

  // 5. Tactile 3D pointer micro-tilt & warm specular sheen (desktop fine pointer only)
  if(window.matchMedia("(hover: hover) and (pointer: fine)").matches){
    const attachTilt = (el) => {
      let rafId = 0;
      el.addEventListener("pointermove", e=>{
        if(reducedMotion()) return;
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = ((0.5 - py) * 3.6).toFixed(2);
        const ry = ((px - 0.5) * 3.6).toFixed(2);
        if(rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(()=>{
          el.style.setProperty("--rx", `${rx}deg`);
          el.style.setProperty("--ry", `${ry}deg`);
          el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
          el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        });
      }, {passive:true});
      el.addEventListener("pointerleave", ()=>{
        if(rafId) cancelAnimationFrame(rafId);
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    };
    $$(".map-card, .food-map-card, .bookmark").forEach(attachTilt);
  }

  // 6. Interactive Lightbox with Zoom, Drag-Pan, Gallery Prev/Next, and strict Portal Bridge Escape semantics
  const lightbox = $("#lightbox");
  const lbStage = $("#lightboxStage");
  const lbImg = $("#lightboxImg");
  const lbTitle = $("#lightboxTitle");
  const lbDesc = $("#lightboxDesc");
  const lbCounter = $("#lightboxCounter");
  const lbPrev = $("#lightboxPrev");
  const lbNext = $("#lightboxNext");
  const lbZoom = $("#lightboxZoom");
  const lbClose = $("#closeLightbox");

  let activeItems = [];
  let activeIndex = 0;
  let lastTrigger = null;
  let zoomed = false;
  let panX = 0;
  let panY = 0;
  let dragStart = null;
  let didDrag = false;

  function applyZoomTransform(){
    lbImg.style.setProperty("--zoom", zoomed ? "1.85" : "1");
    lbImg.style.setProperty("--pan-x", `${panX}px`);
    lbImg.style.setProperty("--pan-y", `${panY}px`);
    lbStage.classList.toggle("is-zoomed", zoomed);
    lbZoom.setAttribute("aria-pressed", String(zoomed));
    lbZoom.textContent = zoomed ? "还原" : "放大";
  }

  function resetZoom(){
    zoomed = false;
    panX = 0;
    panY = 0;
    lbStage.classList.remove("is-dragging");
    applyZoomTransform();
  }

  function renderLightboxItem(){
    const item = activeItems[activeIndex];
    if(!item) return;
    resetZoom();
    lbImg.src = item.img;
    lbImg.alt = item.title || "地图预览";
    lbTitle.textContent = item.title || "";
    lbDesc.textContent = item.desc || "";
    const multi = activeItems.length > 1;
    lbCounter.textContent = `${activeIndex + 1} / ${activeItems.length}`;
    lbPrev.hidden = !multi;
    lbNext.hidden = !multi;
  }

  function collectGroupItems(trigger){
    const group = trigger.dataset.lightboxGroup;
    if(!group){
      return [{
        img: trigger.dataset.img || $("img", trigger)?.getAttribute("src"),
        title: trigger.dataset.title || "",
        desc: trigger.dataset.desc || ""
      }];
    }
    const selector = group === "maps"
      ? '.map-card:not([hidden]) .map-thumb'
      : `[data-lightbox-group="${group}"]`;
    const nodes = $$(selector);
    const items = [];
    const seen = new Set();
    // Put hero map cleanly if clicked
    if(!nodes.includes(trigger)){
      items.push({
        el: trigger,
        img: trigger.dataset.img,
        title: trigger.dataset.title,
        desc: trigger.dataset.desc
      });
      seen.add(trigger.dataset.img);
    }
    nodes.forEach(node=>{
      const img = node.dataset.img || $("img", node)?.getAttribute("src");
      if(!img || seen.has(img)) return;
      seen.add(img);
      items.push({
        el: node,
        img,
        title: node.dataset.title || "",
        desc: node.dataset.desc || ""
      });
    });
    return items;
  }

  function openLightbox(trigger){
    const items = collectGroupItems(trigger);
    const targetImg = trigger.dataset.img || $("img", trigger)?.getAttribute("src");
    if(!targetImg) return;
    lastTrigger = trigger;
    activeItems = items;
    const foundIdx = items.findIndex(it => it.el === trigger || it.img === targetImg);
    activeIndex = foundIdx >= 0 ? foundIdx : 0;
    renderLightboxItem();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(()=> lbClose?.focus({preventScroll:true}));
  }

  function closeLightbox(){
    if(!lightbox.classList.contains("open")) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    resetZoom();
    if(lastTrigger && typeof lastTrigger.focus === "function"){
      lastTrigger.focus({preventScroll:true});
    }
    lastTrigger = null;
  }

  function stepLightbox(delta){
    if(activeItems.length <= 1) return;
    activeIndex = (activeIndex + delta + activeItems.length) % activeItems.length;
    renderLightboxItem();
  }

  document.addEventListener("click", e=>{
    const thumb = e.target.closest(".hero-map, .map-thumb, .chapter-image, .food-map-visual");
    if(!thumb) return;
    openLightbox(thumb);
  });

  document.addEventListener("keydown", e=>{
    if(e.key === "Enter" || e.key === " "){
      const thumb = e.target.closest?.(".hero-map, .map-thumb, .chapter-image, .food-map-visual");
      if(thumb && e.target === thumb){
        e.preventDefault();
        openLightbox(thumb);
        return;
      }
    }
    if(lightbox.classList.contains("open")){
      if(e.key === "Escape"){
        closeLightbox();
      } else if(e.key === "ArrowLeft"){
        e.preventDefault();
        stepLightbox(-1);
      } else if(e.key === "ArrowRight"){
        e.preventDefault();
        stepLightbox(1);
      }
    }
  });

  lbPrev.addEventListener("click", ()=> stepLightbox(-1));
  lbNext.addEventListener("click", ()=> stepLightbox(1));
  lbClose.addEventListener("click", closeLightbox);
  lbZoom.addEventListener("click", ()=>{
    zoomed = !zoomed;
    if(!zoomed){ panX = 0; panY = 0; }
    applyZoomTransform();
  });

  // Focal click-to-zoom & drag pan inside lightbox
  lbStage.addEventListener("pointerdown", e=>{
    if(!zoomed || e.button !== 0) return;
    dragStart = { x: e.clientX - panX, y: e.clientY - panY, ox: e.clientX, oy: e.clientY };
    didDrag = false;
    lbStage.classList.add("is-dragging");
    lbStage.setPointerCapture?.(e.pointerId);
  });
  lbStage.addEventListener("pointermove", e=>{
    if(!dragStart) return;
    const dx = e.clientX - dragStart.ox;
    const dy = e.clientY - dragStart.oy;
    if(Math.hypot(dx, dy) > 5) didDrag = true;
    const maxPanX = Math.max(220, lbImg.clientWidth * 0.52);
    const maxPanY = Math.max(180, lbImg.clientHeight * 0.52);
    panX = Math.max(-maxPanX, Math.min(maxPanX, e.clientX - dragStart.x));
    panY = Math.max(-maxPanY, Math.min(maxPanY, e.clientY - dragStart.y));
    applyZoomTransform();
  });
  const endDrag = () => {
    dragStart = null;
    lbStage.classList.remove("is-dragging");
  };
  lbStage.addEventListener("pointerup", endDrag);
  lbStage.addEventListener("pointercancel", endDrag);

  lbImg.addEventListener("click", e=>{
    if(didDrag){
      didDrag = false;
      return;
    }
    if(zoomed){
      resetZoom();
      return;
    }
    const rect = lbImg.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    zoomed = true;
    panX = Math.round(-rx * rect.width * 0.55);
    panY = Math.round(-ry * rect.height * 0.55);
    applyZoomTransform();
  });

  lightbox.addEventListener("click", e=>{
    if(e.target === lightbox) closeLightbox();
  });

  // 7. Sliding Nav Indicator, Reading Progress, & Chapter Scrollsync
  const topbar = $("#topbar");
  const mainNav = $("#mainNav");
  const navIndicator = $("#navIndicator");
  const sections = ["hero","maps","story","food","bookmarks","notes"].map(id=>$("#"+id)).filter(Boolean);
  const navLinks = $$(".topbar nav a");
  const railDots = $$(".rail-dot");
  const dayProgressLabel = $("#dayProgressLabel");

  function positionNavIndicator(activeLink){
    if(!navIndicator || !mainNav || !activeLink || window.innerWidth <= 980){
      return;
    }
    const navRect = mainNav.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if(linkRect.width <= 0) return;
    const left = linkRect.left - navRect.left;
    navIndicator.style.width = `${Math.round(linkRect.width)}px`;
    navIndicator.style.transform = `translate3d(${Math.round(left)}px, 0, 0)`;
    navIndicator.classList.add("is-ready");
  }

  let activeSectionId = "hero";
  function updateNavActive(id){
    if(activeSectionId === id && navIndicator?.classList.contains("is-ready")) return;
    activeSectionId = id;
    let activeEl = null;
    navLinks.forEach(a=>{
      const match = a.getAttribute("href") === "#" + id;
      a.classList.toggle("active", match);
      if(match) activeEl = a;
    });
    if(activeEl) positionNavIndicator(activeEl);
  }

  let activeChapterId = "chapter-1";
  const chapterObserver = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting) return;
      const id = entry.target.id;
      if(id === activeChapterId) return;
      activeChapterId = id;
      let activeTab = null;
      $$(".day-tab").forEach(t=>{
        const match = t.dataset.target === id;
        t.classList.toggle("active", match);
        t.setAttribute("aria-current", String(match));
        if(match) activeTab = t;
      });
      railDots.forEach(dot=>dot.classList.toggle("active", dot.dataset.target === id));
      const n = id.replace("chapter-", "");
      document.documentElement.style.setProperty("--progress-day", n);
      if(dayProgressLabel) dayProgressLabel.textContent = `D${n} / D6`;
      // Keep active day tab smoothly visible in horizontal mobile strip
      if(activeTab && window.innerWidth <= 980){
        const container = $("#timelineTabs");
        if(container){
          const left = activeTab.offsetLeft - (container.clientWidth - activeTab.clientWidth) / 2;
          container.scrollTo({ left: Math.max(0, left), behavior: reducedMotion() ? "auto" : "smooth" });
        }
      }
    });
  }, {threshold:.38, rootMargin:"-10% 0px -30% 0px"});
  $$(".chapter").forEach(c=>chapterObserver.observe(c));

  let scrollRaf = 0;
  function onScrollFrame(){
    scrollRaf = 0;
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, scrollTop / maxScroll));
    document.documentElement.style.setProperty("--scroll-progress", progress.toFixed(4));
    topbar?.classList.toggle("is-scrolled", scrollTop > 28);

    let current = "hero";
    sections.forEach(sec=>{
      if(sec.getBoundingClientRect().top < 170) current = sec.id;
    });
    updateNavActive(current);
  }
  window.addEventListener("scroll", ()=>{
    if(!scrollRaf) scrollRaf = requestAnimationFrame(onScrollFrame);
  }, {passive:true});
  window.addEventListener("resize", ()=>{
    const cur = $(".topbar nav a.active") || navLinks[0];
    if(cur) positionNavIndicator(cur);
  }, {passive:true});
  requestAnimationFrame(()=>{
    onScrollFrame();
    positionNavIndicator($(".topbar nav a.active") || navLinks[0]);
  });

  // Timeline & Rail click scrolling
  document.addEventListener("click", e=>{
    const tab = e.target.closest(".day-tab, .rail-dot");
    if(!tab) return;
    const target = $("#" + tab.dataset.target);
    if(target) target.scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth", block:"start"});
  });

  // Hero action buttons
  $("#openStory")?.addEventListener("click",()=>$("#story").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"}));
  $("#openMaps")?.addEventListener("click",()=>$("#maps").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"}));

  // 8. Mobile Menu (keeps #mainNav.open semantics strictly intact for Portal Bridge Escape-first!)
  const menuBtn = $("#menuBtn");
  function setMenu(open, restoreFocus=false){
    if(!mainNav) return;
    const wasOpen = mainNav.classList.contains("open");
    mainNav.classList.toggle("open", open);
    menuBtn?.setAttribute("aria-expanded", String(open));
    if(menuBtn) menuBtn.textContent = open ? "收起" : "目录";
    if(!open && wasOpen && restoreFocus){
      menuBtn?.focus({preventScroll:true});
    }
  }
  menuBtn?.addEventListener("click", ()=> setMenu(!mainNav?.classList.contains("open")));
  $$("#mainNav a").forEach(link=> link.addEventListener("click", ()=> setMenu(false)));
  document.addEventListener("click", e=>{
    if(!mainNav?.classList.contains("open")) return;
    if(e.target.closest("#topbar")) return;
    setMenu(false);
  });
  document.addEventListener("keydown", e=>{
    if(e.key === "Escape" && mainNav?.classList.contains("open")){
      setMenu(false, true);
    }
  });

  // 9. Interactive Pre-trip Bookmark Checklist (scoped localStorage key)
  const PREP_KEY = "tengchong_2026_prep_v1";
  let prepState = {};
  try {
    prepState = JSON.parse(localStorage.getItem(PREP_KEY) || "{}") || {};
  } catch {
    prepState = {};
  }
  const bookmarkCards = $$(".bookmark[data-prep-id]");
  const prepMeter = $("#prepMeter");
  const prepMeterFill = $("#prepMeterFill");

  function syncPrepUi(){
    let doneCount = 0;
    bookmarkCards.forEach(card=>{
      const id = card.dataset.prepId;
      const checked = Boolean(prepState[id]);
      if(checked) doneCount += 1;
      card.classList.toggle("is-checked", checked);
      const btn = $(".prep-toggle", card);
      const label = $(".prep-label", card);
      if(btn) btn.setAttribute("aria-pressed", String(checked));
      if(label) label.textContent = checked ? "已核对" : "待核对";
    });
    const total = bookmarkCards.length || 4;
    if(prepMeter){
      const strong = $("strong", prepMeter);
      if(strong) strong.textContent = `${doneCount} / ${total}`;
    }
    if(prepMeterFill){
      prepMeterFill.style.transform = `scaleX(${doneCount / total})`;
    }
  }

  bookmarkCards.forEach(card=>{
    const btn = $(".prep-toggle", card);
    btn?.addEventListener("click", ()=>{
      const id = card.dataset.prepId;
      prepState[id] = !prepState[id];
      try {
        localStorage.setItem(PREP_KEY, JSON.stringify(prepState));
      } catch {
        // Ignore storage quota / privacy mode errors
      }
      syncPrepUi();
    });
  });
  syncPrepUi();

  // 10. PDF export (preserved 100%)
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
