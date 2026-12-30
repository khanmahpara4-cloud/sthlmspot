/* =========================================================
   SthlmSpot — App Logic (Beginner-Friendly Vanilla JS)
   ========================================================= */

// 1. APP STATE — remembers active filters, theme, location & saved data
const state = {
  weather: "all",       // "all" | "sunny" | "rainy"
  category: "all",      // "all" | "viewpoint" | "museum" | "cafe" | "park-swim"
  vibe: "all",          // "all" | "sunset" | "laptop" | "date" | "solo" | "hidden-gem"
  area: "all",          // "all" or neighborhood name
  search: "",
  freeOnly: false,
  favoritesOnly: false,
  view: "cards",        // "cards" | "map"
  sortByDistance: false,
  userCoords: null,     // { lat, lng } when user clicks "Near me"
  liveMood: "all",      // detected live Stockholm weather mood ("sunny" | "rainy")
  theme: loadFromStorage("sthlm_theme", "light"),
  favorites: loadFromStorage("sthlm_favorites", []),
  customSpots: loadFromStorage("sthlm_custom_spots", [])
};

const CATEGORY_INFO = {
  viewpoint: { label: "Viewpoint", emoji: "🌅" },
  museum: { label: "Museum", emoji: "🏛️" },
  cafe: { label: "Café", emoji: "☕" },
  "park-swim": { label: "Park & Swim", emoji: "🏊" }
};

const WEATHER_LABELS = {
  sunny: "☀️ Sunny",
  rainy: "🌧️ Rainy",
  both: "🌤️ Rain or shine"
};

// 2. GRAB HTML ELEMENTS
const spotsGrid = document.getElementById("spotsGrid");
const emptyState = document.getElementById("emptyState");
const resultsCount = document.getElementById("resultsCount");
const nearMeStatus = document.getElementById("nearMeStatus");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const emptyResetBtn = document.getElementById("emptyResetBtn");
const searchInput = document.getElementById("searchInput");
const areaSelect = document.getElementById("areaSelect");
const nearMeBtn = document.getElementById("nearMeBtn");
const freeToggleBtn = document.getElementById("freeToggleBtn");
const favToggleBtn = document.getElementById("favToggleBtn");
const favCountEl = document.getElementById("favCount");
const surpriseBtn = document.getElementById("surpriseBtn");
const planDayBtn = document.getElementById("planDayBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const liveWeatherIcon = document.getElementById("liveWeatherIcon");
const liveWeatherText = document.getElementById("liveWeatherText");
const liveWeatherSub = document.getElementById("liveWeatherSub");
const refreshWeatherBtn = document.getElementById("refreshWeatherBtn");
const cardsViewBtn = document.getElementById("cardsViewBtn");
const mapViewBtn = document.getElementById("mapViewBtn");
const mapSection = document.getElementById("mapSection");
const stockholmMapEl = document.getElementById("stockholmMap");
const topPicksSection = document.getElementById("topPicksSection");
const topPicksTrack = document.getElementById("topPicksTrack");
const picksPrevBtn = document.getElementById("picksPrevBtn");
const picksNextBtn = document.getElementById("picksNextBtn");
const toastEl = document.getElementById("toast");

// Detail modal elements
const detailModal = document.getElementById("detailModal");
const closeDetailBtn = document.getElementById("closeDetailBtn");
const modalPhoto = document.getElementById("modalPhoto");
const modalTags = document.getElementById("modalTags");
const modalTitle = document.getElementById("modalTitle");
const modalArea = document.getElementById("modalArea");
const modalDesc = document.getElementById("modalDesc");
const modalVibes = document.getElementById("modalVibes");
const modalTransit = document.getElementById("modalTransit");
const modalCost = document.getElementById("modalCost");
const modalDuration = document.getElementById("modalDuration");
const modalTip = document.getElementById("modalTip");
const modalMapLink = document.getElementById("modalMapLink");
const modalFavBtn = document.getElementById("modalFavBtn");
const modalShareBtn = document.getElementById("modalShareBtn");

// Plan My Day modal elements
const planModal = document.getElementById("planModal");
const closePlanBtn = document.getElementById("closePlanBtn");
const closePlanFooterBtn = document.getElementById("closePlanFooterBtn");
const shufflePlanBtn = document.getElementById("shufflePlanBtn");
const planSubtitle = document.getElementById("planSubtitle");
const planTimeline = document.getElementById("planTimeline");

// Add spot modal elements
const addModal = document.getElementById("addModal");
const openAddModalBtn = document.getElementById("openAddModalBtn");
const closeAddBtn = document.getElementById("closeAddBtn");
const cancelAddBtn = document.getElementById("cancelAddBtn");
const addSpotForm = document.getElementById("addSpotForm");

let activeDetailSpot = null;
let userPickedWeatherManually = false;
let mapInstance = null;
let tileLayer = null;
let markersLayer = null;
let toastTimer = null;

// 3. STORAGE & UTILITY HELPERS
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors in private browsing mode
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2600);
}

function getHeartSvg(filled) {
  return filled
    ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
}

function getSpotImage(spot) {
  return spot.image || CATEGORY_DEFAULT_IMAGES[spot.category] || "images/hero-stockholm.jpg";
}

function getSpotCoords(spot) {
  if (typeof spot.lat === "number" && typeof spot.lng === "number") {
    return [spot.lat, spot.lng];
  }
  const fallback = (typeof AREA_COORDS !== "undefined" && AREA_COORDS[spot.area]) || {
    lat: 59.3293,
    lng: 18.0686
  };
  return [fallback.lat, fallback.lng];
}

// Haversine formula: calculates real distance in kilometers between two GPS points
function getDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}

// 4. DARK MODE ("STOCKHOLM NIGHT")
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  themeToggleBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  themeToggleBtn.title = theme === "dark" ? "Switch to Light Mode" : "Switch to Stockholm Night Mode";
  saveToStorage("sthlm_theme", theme);

  // Also switch the Leaflet map tiles to match light/dark mode!
  if (mapInstance) {
    updateMapTileLayer();
  }
}

// 5. FILTERING & SORTING SPOTS
function getAllSpots() {
  return [...state.customSpots, ...DEFAULT_SPOTS];
}

function getFilteredSpots() {
  const query = state.search.trim().toLowerCase();

  const matches = getAllSpots().filter((spot) => {
    if (state.weather !== "all") {
      if (spot.weather !== state.weather && spot.weather !== "both") return false;
    }

    if (state.category !== "all" && spot.category !== state.category) return false;

    if (state.vibe !== "all") {
      const spotVibes = spot.vibes || [];
      if (!spotVibes.includes(state.vibe)) return false;
    }

    if (state.area !== "all" && spot.area !== state.area) return false;

    if (state.freeOnly && spot.price !== "free") return false;

    if (state.favoritesOnly && !state.favorites.includes(spot.id)) return false;

    if (query) {
      const searchableText = [
        spot.name,
        spot.area,
        spot.description,
        spot.transit,
        spot.tip || ""
      ]
        .join(" ")
        .toLowerCase();
      if (!searchableText.includes(query)) return false;
    }

    return true;
  });

  // Sort closest-first if "Near me" is enabled
  if (state.sortByDistance && state.userCoords) {
    matches.sort((a, b) => {
      const [aLat, aLng] = getSpotCoords(a);
      const [bLat, bLng] = getSpotCoords(b);
      const distA = getDistanceKm(state.userCoords.lat, state.userCoords.lng, aLat, aLng);
      const distB = getDistanceKm(state.userCoords.lat, state.userCoords.lng, bLat, bLng);
      return distA - distB;
    });
  }

  return matches;
}

function hasActiveFilters() {
  return (
    state.weather !== "all" ||
    state.category !== "all" ||
    state.vibe !== "all" ||
    state.area !== "all" ||
    state.search.trim() !== "" ||
    state.freeOnly ||
    state.favoritesOnly
  );
}

// 6. RENDER TOP PICKS CAROUSEL, EDITORIAL CARDS & MAP
function renderTopPicks() {
  // Show Top Picks strip on Cards view when user isn't mid-search or filtering Saved only
  const showStrip =
    state.view === "cards" &&
    state.search.trim() === "" &&
    !state.favoritesOnly;

  if (!showStrip) {
    topPicksSection.classList.add("hidden");
    return;
  }

  // Prefer featured spots matching the current weather filter, then fill with other featured picks
  const featuredAll = getAllSpots().filter((s) => s.featured);
  const weatherMatched = featuredAll.filter((s) => {
    if (state.weather === "all") return true;
    return s.weather === state.weather || s.weather === "both";
  });

  const picks = weatherMatched.length >= 4 ? weatherMatched : featuredAll;
  topPicksSection.classList.remove("hidden");
  topPicksTrack.innerHTML = "";

  picks.forEach((spot) => {
    const card = document.createElement("article");
    card.className = "pick-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Top pick: ${spot.name}`);

    card.innerHTML = `
      <img class="pick-card-img" src="${escapeHtml(getSpotImage(spot))}" alt="${escapeHtml(spot.name)}" loading="lazy" />
      <div class="pick-card-scrim"></div>
      <span class="pick-badge">${escapeHtml(spot.pickBadge || "✨ Top Pick")}</span>
      <div class="pick-card-info">
        <span class="pick-card-area">${escapeHtml(spot.area)}</span>
        <h3 class="pick-card-title">${escapeHtml(spot.name)}</h3>
        <span class="pick-card-meta">${escapeHtml(spot.costLabel)} · ${escapeHtml(spot.duration || "1 hour")}</span>
      </div>
    `;

    card.addEventListener("click", () => openDetailModal(spot));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDetailModal(spot);
      }
    });

    topPicksTrack.appendChild(card);
  });
}

function render() {
  renderTopPicks();
  const filtered = getFilteredSpots();
  favCountEl.textContent = state.favorites.length;

  const total = getAllSpots().length;
  resultsCount.textContent =
    filtered.length === total
      ? `Exploring all ${total} Stockholm spots`
      : `Showing ${filtered.length} of ${total} spots`;

  resetFiltersBtn.classList.toggle("hidden", !hasActiveFilters());

  if (state.sortByDistance && state.userCoords) {
    nearMeStatus.textContent = "Sorted closest to you";
    nearMeStatus.classList.remove("hidden");
  } else {
    nearMeStatus.classList.add("hidden");
  }

  if (filtered.length === 0) {
    spotsGrid.innerHTML = "";
    spotsGrid.classList.add("hidden");
    mapSection.classList.add("hidden");
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  if (state.view === "map") {
    spotsGrid.classList.add("hidden");
    mapSection.classList.remove("hidden");
    renderMap(filtered);
    return;
  }

  mapSection.classList.add("hidden");
  spotsGrid.classList.remove("hidden");
  spotsGrid.innerHTML = "";

  filtered.forEach((spot, index) => {
    const isFav = state.favorites.includes(spot.id);
    const catInfo = CATEGORY_INFO[spot.category] || { label: "Spot", emoji: "📍" };
    const imgSrc = getSpotImage(spot);

    let distanceHtml = "";
    if (state.userCoords) {
      const [lat, lng] = getSpotCoords(spot);
      const km = getDistanceKm(state.userCoords.lat, state.userCoords.lng, lat, lng);
      distanceHtml = `<span class="card-distance-pill">🧭 ${formatDistance(km)}</span>`;
    }

    const vibesHtml = (spot.vibes || [])
      .slice(0, 3)
      .map((v) => `<span class="mini-vibe">${VIBE_LABELS[v] || v}</span>`)
      .join("");

    const card = document.createElement("article");
    card.className = "spot-card";
    card.style.animationDelay = `${Math.min(index * 35, 280)}ms`;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View details for ${spot.name}`);

    card.innerHTML = `
      <div class="card-media">
        <img class="card-photo" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(spot.name)}" loading="lazy" />
        <div class="card-media-gradient"></div>
        <div class="card-top-overlay">
          <div class="card-floating-badges">
            <span class="glass-badge ${spot.price === "free" ? "glass-badge-free" : ""}">
              ${escapeHtml(spot.costLabel)}
            </span>
            <span class="glass-badge">${WEATHER_LABELS[spot.weather] || "🌤️ Any"}</span>
          </div>
          <button
            class="fav-btn ${isFav ? "is-fav" : ""}"
            type="button"
            aria-label="${isFav ? "Remove from saved" : "Save spot"}"
            title="${isFav ? "Remove from saved" : "Save spot"}"
          >
            ${getHeartSvg(isFav)}
          </button>
        </div>
        ${distanceHtml}
      </div>

      <div class="card-content">
        <div class="card-eyebrow">
          <span>${escapeHtml(spot.area)} · ${catInfo.label}</span>
          <span class="card-duration">${escapeHtml(spot.duration || "1 hour")}</span>
        </div>
        <h3 class="card-title">${escapeHtml(spot.name)}</h3>
        <p class="card-desc">${escapeHtml(spot.description)}</p>
        ${vibesHtml ? `<div class="card-vibes">${vibesHtml}</div>` : ""}
        <div class="card-footer">
          <span>🚇 ${escapeHtml(spot.transit)}</span>
          <span class="card-cta">Explore →</span>
        </div>
      </div>
    `;

    card.querySelector(".fav-btn").addEventListener("click", (event) => {
      event.stopPropagation();
      toggleFavorite(spot.id);
    });

    card.addEventListener("click", () => openDetailModal(spot));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDetailModal(spot);
      }
    });

    spotsGrid.appendChild(card);
  });
}

// 7. FAVORITES & NEAR ME GEOLOCATION
function toggleFavorite(spotId) {
  if (state.favorites.includes(spotId)) {
    state.favorites = state.favorites.filter((id) => id !== spotId);
    showToast("Removed from saved spots");
  } else {
    state.favorites.push(spotId);
    showToast("Saved to your Stockholm list ❤️");
  }
  saveToStorage("sthlm_favorites", state.favorites);
  render();

  if (activeDetailSpot && activeDetailSpot.id === spotId) {
    updateModalFavButton(spotId);
  }
}

function updateModalFavButton(spotId) {
  const isFav = state.favorites.includes(spotId);
  modalFavBtn.textContent = isFav ? "❤️ Saved" : "🤍 Save";
}

function toggleNearMe() {
  if (state.sortByDistance) {
    state.sortByDistance = false;
    nearMeBtn.classList.remove("active");
    nearMeBtn.setAttribute("aria-pressed", "false");
    render();
    return;
  }

  if (!navigator.geolocation) {
    showToast("Location isn't supported by this browser");
    return;
  }

  nearMeBtn.textContent = "🧭 Locating...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      state.sortByDistance = true;
      nearMeBtn.textContent = "🧭 Near me";
      nearMeBtn.classList.add("active");
      nearMeBtn.setAttribute("aria-pressed", "true");
      showToast("Sorted by distance from you");
      render();
    },
    () => {
      nearMeBtn.textContent = "🧭 Near me";
      showToast("Allow location access to sort by distance");
    },
    { timeout: 8000 }
  );
}

// 8. DETAIL MODAL & SHARE
function openDetailModal(spot) {
  activeDetailSpot = spot;
  const catInfo = CATEGORY_INFO[spot.category] || { label: "Spot", emoji: "📍" };

  modalPhoto.src = getSpotImage(spot);
  modalPhoto.alt = spot.name;

  modalTags.innerHTML = `
    <span class="glass-badge ${spot.price === "free" ? "glass-badge-free" : ""}">${escapeHtml(spot.costLabel)}</span>
    <span class="glass-badge">${WEATHER_LABELS[spot.weather] || "🌤️ Any weather"}</span>
    <span class="glass-badge">${catInfo.emoji} ${catInfo.label}</span>
  `;

  modalArea.textContent = `${spot.area}, Stockholm`;
  modalTitle.textContent = spot.name;
  modalDesc.textContent = spot.description;
  modalTransit.textContent = spot.transit;
  modalCost.textContent = spot.costLabel;
  modalDuration.textContent = spot.duration || "1 hour";
  modalTip.textContent = spot.tip || "Enjoy exploring this part of Stockholm!";

  modalVibes.innerHTML = (spot.vibes || [])
    .map((v) => `<span class="mini-vibe">${VIBE_LABELS[v] || v}</span>`)
    .join("");

  const query = encodeURIComponent(spot.mapsQuery || `${spot.name}, ${spot.area}, Stockholm`);
  modalMapLink.href = `https://www.google.com/maps/search/?api=1&query=${query}`;

  updateModalFavButton(spot.id);
  detailModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeDetailModal() {
  activeDetailSpot = null;
  detailModal.classList.add("hidden");
  document.body.style.overflow = "";
}

async function shareActiveSpot() {
  if (!activeDetailSpot) return;
  const text = `${activeDetailSpot.name} (${activeDetailSpot.area}, Stockholm) — ${activeDetailSpot.costLabel}. Nearest stop: ${activeDetailSpot.transit}.`;

  if (navigator.share) {
    try {
      await navigator.share({ title: activeDetailSpot.name, text });
      return;
    } catch {
      // Fall back to clipboard if cancelled
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    showToast("Spot details copied to clipboard 🔗");
  } catch {
    showToast("Ready to share: " + activeDetailSpot.name);
  }
}

// 9. "PLAN MY DAY" 3-STOP ITINERARY BUILDER
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function buildDayPlan() {
  const all = getAllSpots();
  // Match active weather filter, or live Stockholm weather, or default all
  const targetMood = state.weather !== "all" ? state.weather : state.liveMood;

  const weatherFriendly = all.filter((s) => {
    if (targetMood === "all") return true;
    return s.weather === targetMood || s.weather === "both";
  });

  const pool = weatherFriendly.length >= 3 ? weatherFriendly : all;

  // Step 1: Morning fika / café
  const cafes = pool.filter((s) => s.category === "cafe");
  const morningSpot = pickRandom(cafes.length ? cafes : all.filter((s) => s.category === "cafe"));

  // Step 2: Afternoon museum (rainy) or park/walk (sunny)
  const afternoonCandidates = pool.filter(
    (s) =>
      s.id !== morningSpot.id &&
      (targetMood === "rainy" ? s.category === "museum" : s.category === "park-swim" || s.category === "museum")
  );
  const afternoonSpot = pickRandom(afternoonCandidates.length ? afternoonCandidates : pool.filter((s) => s.id !== morningSpot.id));

  // Step 3: Golden hour viewpoint or evening culture
  const eveningCandidates = pool.filter(
    (s) =>
      s.id !== morningSpot.id &&
      s.id !== afternoonSpot.id &&
      (s.category === "viewpoint" || s.slot === "evening")
  );
  const eveningSpot = pickRandom(
    eveningCandidates.length
      ? eveningCandidates
      : pool.filter((s) => s.id !== morningSpot.id && s.id !== afternoonSpot.id)
  );

  const stops = [
    { time: "10:30 · Morning Fika", spot: morningSpot },
    { time: "13:30 · Afternoon Explore", spot: afternoonSpot },
    { time: "17:30 · Golden Hour / Evening", spot: eveningSpot }
  ];

  const moodLabel =
    targetMood === "rainy"
      ? "Cozy rainy-day itinerary built for Stockholm's current weather"
      : targetMood === "sunny"
      ? "Sun-soaked Stockholm itinerary built for clear skies"
      : "Balanced rain-or-shine Stockholm day itinerary";

  planSubtitle.textContent = moodLabel;
  planTimeline.innerHTML = "";

  stops.forEach(({ time, spot }) => {
    const el = document.createElement("div");
    el.className = "plan-step";
    el.innerHTML = `
      <img class="plan-step-img" src="${escapeHtml(getSpotImage(spot))}" alt="${escapeHtml(spot.name)}" />
      <div class="plan-step-body">
        <span class="plan-step-time">${time}</span>
        <h3>${escapeHtml(spot.name)}</h3>
        <p class="plan-step-meta">📍 ${escapeHtml(spot.area)} · ${escapeHtml(spot.costLabel)} · 🚇 ${escapeHtml(spot.transit)}</p>
      </div>
    `;
    el.addEventListener("click", () => {
      closePlanModal();
      openDetailModal(spot);
    });
    planTimeline.appendChild(el);
  });
}

function openPlanModal() {
  buildDayPlan();
  planModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closePlanModal() {
  planModal.classList.add("hidden");
  document.body.style.overflow = "";
}

// 10. ADD SPOT MODAL
function openAddModal() {
  addModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  document.getElementById("spotName").focus();
}

function closeAddModal() {
  addModal.classList.add("hidden");
  document.body.style.overflow = "";
  addSpotForm.reset();
}

// 11. INTERACTIVE SLEEK MAP (CartoDB Voyager / Dark Matter via Leaflet)
function setView(viewName) {
  state.view = viewName;
  const isMap = viewName === "map";
  cardsViewBtn.classList.toggle("active", !isMap);
  cardsViewBtn.setAttribute("aria-pressed", String(!isMap));
  mapViewBtn.classList.toggle("active", isMap);
  mapViewBtn.setAttribute("aria-pressed", String(isMap));
  render();
}

function updateMapTileLayer() {
  if (!mapInstance || typeof L === "undefined") return;
  if (tileLayer) return;

  // Free OpenStreetMap tiles (no API key required; Dark Mode is styled via CSS filter)
  tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(mapInstance);
}

function initMapIfNeeded() {
  if (mapInstance) return true;

  if (typeof L === "undefined") {
    stockholmMapEl.innerHTML = `
      <div class="map-offline-msg">
        <div>
          <p style="font-size: 2rem; margin: 0 0 8px;">🗺️</p>
          <strong>Map needs an internet connection</strong>
          <p style="margin: 6px 0 0;">Connect to the internet and refresh to explore Stockholm's interactive map.</p>
        </div>
      </div>
    `;
    return false;
  }

  mapInstance = L.map("stockholmMap", { zoomControl: true }).setView([59.3293, 18.0686], 12);
  updateMapTileLayer();
  markersLayer = L.layerGroup().addTo(mapInstance);
  return true;
}

function renderMap(filteredSpots) {
  if (!initMapIfNeeded()) return;

  markersLayer.clearLayers();
  const bounds = [];

  filteredSpots.forEach((spot) => {
    const coords = getSpotCoords(spot);
    bounds.push(coords);

    const catInfo = CATEGORY_INFO[spot.category] || { label: "Spot", emoji: "📍" };
    const pinIcon = L.divIcon({
      className: "custom-map-pin-wrapper",
      html: `<div class="map-pin cat-${spot.category}" title="${escapeHtml(spot.name)}">${catInfo.emoji}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -18]
    });

    const popupEl = document.createElement("div");
    popupEl.innerHTML = `
      <img class="map-popup-img" src="${escapeHtml(getSpotImage(spot))}" alt="${escapeHtml(spot.name)}" />
      <div class="map-popup-body">
        <h3>${escapeHtml(spot.name)}</h3>
        <p class="map-popup-meta">📍 ${escapeHtml(spot.area)} · ${escapeHtml(spot.costLabel)}</p>
        <p class="map-popup-transit">🚇 ${escapeHtml(spot.transit)}</p>
        <button type="button" class="map-popup-btn">View full guide →</button>
      </div>
    `;

    popupEl.querySelector(".map-popup-btn").addEventListener("click", () => {
      openDetailModal(spot);
    });

    L.marker(coords, { icon: pinIcon }).bindPopup(popupEl).addTo(markersLayer);
  });

  setTimeout(() => {
    mapInstance.invalidateSize();
    if (bounds.length === 1) {
      mapInstance.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      mapInstance.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
    }
  }, 50);
}

// 12. RESET FILTERS & WEATHER HELPER
function setWeatherFilter(mood) {
  state.weather = mood;
  document.querySelectorAll(".pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.weather === mood);
  });
  render();
}

function resetAllFilters() {
  userPickedWeatherManually = true;
  state.weather = "all";
  state.category = "all";
  state.vibe = "all";
  state.area = "all";
  state.search = "";
  state.freeOnly = false;
  state.favoritesOnly = false;

  searchInput.value = "";
  areaSelect.value = "all";
  freeToggleBtn.classList.remove("active");
  freeToggleBtn.setAttribute("aria-pressed", "false");
  favToggleBtn.classList.remove("active");
  favToggleBtn.setAttribute("aria-pressed", "false");

  document.querySelectorAll(".pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.weather === "all");
  });
  document.querySelectorAll(".category-chips .chip").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === "all");
  });
  document.querySelectorAll(".vibe-chip").forEach((btn) => {
    btn.classList.remove("active");
  });

  render();
}

// 13. LIVE STOCKHOLM WEATHER (Free Open-Meteo API)
const STOCKHOLM_WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=59.3293&longitude=18.0686&current=temperature_2m,weather_code,is_day&timezone=Europe/Stockholm";

function interpretWeatherCode(code, isDay) {
  if (code === 0) return { label: "Clear sky", emoji: isDay ? "☀️" : "🌙", mood: "sunny" };
  if (code === 1 || code === 2) return { label: "Partly cloudy", emoji: isDay ? "🌤️" : "🌙", mood: "sunny" };
  if (code === 3) return { label: "Cloudy & dry", emoji: "☁️", mood: "sunny" };
  if (code === 45 || code === 48) return { label: "Foggy", emoji: "🌫️", mood: "rainy" };
  if (code >= 51 && code <= 67) return { label: "Rainy", emoji: "🌧️", mood: "rainy" };
  if (code >= 71 && code <= 77) return { label: "Snowy", emoji: "❄️", mood: "rainy" };
  if (code >= 80 && code <= 82) return { label: "Rain showers", emoji: "🌦️", mood: "rainy" };
  if (code >= 85 && code <= 86) return { label: "Snow showers", emoji: "🌨️", mood: "rainy" };
  if (code >= 95) return { label: "Thunderstorm", emoji: "⛈️", mood: "rainy" };
  return { label: "Mixed weather", emoji: "🌤️", mood: "all" };
}

async function fetchLiveStockholmWeather(forceApply = false) {
  refreshWeatherBtn.disabled = true;
  liveWeatherText.textContent = "Checking live Stockholm weather...";

  try {
    const response = await fetch(STOCKHOLM_WEATHER_URL);
    if (!response.ok) throw new Error("Weather request failed");

    const data = await response.json();
    const current = data.current;
    const temp = Math.round(current.temperature_2m);
    const info = interpretWeatherCode(current.weather_code, current.is_day === 1);

    state.liveMood = info.mood;
    liveWeatherIcon.textContent = info.emoji;
    liveWeatherText.textContent = `Stockholm right now: ${temp}°C · ${info.label}`;
    liveWeatherSub.textContent =
      info.mood === "rainy"
        ? "Auto-matched to Rainy & cozy spots"
        : info.mood === "sunny"
        ? "Auto-matched to Sunny & clear spots"
        : "Showing all Stockholm spots";

    if (forceApply || !userPickedWeatherManually) {
      setWeatherFilter(info.mood);
    }
  } catch {
    liveWeatherIcon.textContent = "📡";
    liveWeatherText.textContent = "Live Stockholm weather unavailable";
    liveWeatherSub.textContent = "Choose a weather mood below to explore";
  } finally {
    refreshWeatherBtn.disabled = false;
  }
}

// 14. WIRE UP ALL EVENT LISTENERS
themeToggleBtn.addEventListener("click", () => {
  applyTheme(state.theme === "dark" ? "light" : "dark");
});

document.querySelectorAll(".pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    userPickedWeatherManually = true;
    setWeatherFilter(btn.dataset.weather);
  });
});

refreshWeatherBtn.addEventListener("click", () => fetchLiveStockholmWeather(true));
cardsViewBtn.addEventListener("click", () => setView("cards"));
mapViewBtn.addEventListener("click", () => setView("map"));
nearMeBtn.addEventListener("click", toggleNearMe);

picksPrevBtn.addEventListener("click", () => {
  topPicksTrack.scrollBy({ left: -280, behavior: "smooth" });
});
picksNextBtn.addEventListener("click", () => {
  topPicksTrack.scrollBy({ left: 280, behavior: "smooth" });
});

document.querySelectorAll(".category-chips .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.category = btn.dataset.category;
    document.querySelectorAll(".category-chips .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    render();
  });
});

document.querySelectorAll(".vibe-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const clickedVibe = btn.dataset.vibe;
    state.vibe = state.vibe === clickedVibe ? "all" : clickedVibe;
    document.querySelectorAll(".vibe-chip").forEach((b) => {
      b.classList.toggle("active", b.dataset.vibe === state.vibe);
    });
    render();
  });
});

areaSelect.addEventListener("change", () => {
  state.area = areaSelect.value;
  render();
});

searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  render();
});

freeToggleBtn.addEventListener("click", () => {
  state.freeOnly = !state.freeOnly;
  freeToggleBtn.classList.toggle("active", state.freeOnly);
  freeToggleBtn.setAttribute("aria-pressed", String(state.freeOnly));
  render();
});

favToggleBtn.addEventListener("click", () => {
  state.favoritesOnly = !state.favoritesOnly;
  favToggleBtn.classList.toggle("active", state.favoritesOnly);
  favToggleBtn.setAttribute("aria-pressed", String(state.favoritesOnly));
  render();
});

resetFiltersBtn.addEventListener("click", resetAllFilters);
emptyResetBtn.addEventListener("click", resetAllFilters);

surpriseBtn.addEventListener("click", () => {
  const pool = getFilteredSpots();
  const list = pool.length > 0 ? pool : getAllSpots();
  openDetailModal(pickRandom(list));
});

planDayBtn.addEventListener("click", openPlanModal);
closePlanBtn.addEventListener("click", closePlanModal);
closePlanFooterBtn.addEventListener("click", closePlanModal);
shufflePlanBtn.addEventListener("click", buildDayPlan);
planModal.addEventListener("click", (e) => {
  if (e.target === planModal) closePlanModal();
});

closeDetailBtn.addEventListener("click", closeDetailModal);
detailModal.addEventListener("click", (e) => {
  if (e.target === detailModal) closeDetailModal();
});
modalFavBtn.addEventListener("click", () => {
  if (activeDetailSpot) toggleFavorite(activeDetailSpot.id);
});
modalShareBtn.addEventListener("click", shareActiveSpot);

openAddModalBtn.addEventListener("click", openAddModal);
closeAddBtn.addEventListener("click", closeAddModal);
cancelAddBtn.addEventListener("click", closeAddModal);
addModal.addEventListener("click", (e) => {
  if (e.target === addModal) closeAddModal();
});

addSpotForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const priceVal = document.getElementById("spotPrice").value;
  const nameVal = document.getElementById("spotName").value.trim();
  const areaVal = document.getElementById("spotArea").value;
  const catVal = document.getElementById("spotCategory").value;
  const baseCoords = (typeof AREA_COORDS !== "undefined" && AREA_COORDS[areaVal]) || {
    lat: 59.3293,
    lng: 18.0686
  };

  const newSpot = {
    id: `custom-${Date.now()}`,
    name: nameVal,
    category: catVal,
    area: areaVal,
    lat: Number((baseCoords.lat + (Math.random() - 0.5) * 0.004).toFixed(4)),
    lng: Number((baseCoords.lng + (Math.random() - 0.5) * 0.004).toFixed(4)),
    weather: document.getElementById("spotWeather").value,
    price: priceVal,
    costLabel: priceVal === "free" ? "Free" : "~50–100 SEK",
    duration: "1 hour",
    vibes: ["hidden-gem"],
    image: CATEGORY_DEFAULT_IMAGES[catVal] || "images/hero-stockholm.jpg",
    transit: document.getElementById("spotTransit").value.trim(),
    description: document.getElementById("spotDesc").value.trim(),
    tip: document.getElementById("spotTip").value.trim(),
    mapsQuery: `${nameVal}, ${areaVal}, Stockholm`,
    isCustom: true
  };

  state.customSpots.unshift(newSpot);
  saveToStorage("sthlm_custom_spots", state.customSpots);
  closeAddModal();
  resetAllFilters();
  showToast(`Added "${nameVal}" to SthlmSpot!`);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!detailModal.classList.contains("hidden")) closeDetailModal();
    if (!planModal.classList.contains("hidden")) closePlanModal();
    if (!addModal.classList.contains("hidden")) closeAddModal();
  }
});

// 15. INITIALIZE THEME, RENDER & LIVE WEATHER ON LOAD
applyTheme(state.theme);
render();
fetchLiveStockholmWeather();
