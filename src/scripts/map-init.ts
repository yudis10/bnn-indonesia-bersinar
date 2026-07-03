import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// ----------------------------------------------------------------------------
// Types
// ----------------------------------------------------------------------------
type Status = 'AMAN' | 'SIAGA' | 'WASPADA' | 'BAHAYA'

type Satker = {
  name: string
  kabupaten: string
  kecamatan: string
  desa: string
  alamat: string
  status: Status
}

type ProvinceData = { satker: Satker[] }

type StatusColor = { fill: string; text: string; dot: string }

type DataFile = {
  meta: {
    labels: Record<Status, string>
    colors: Record<Status, StatusColor>
  }
  provinces: Record<string, ProvinceData>
}

// ----------------------------------------------------------------------------
// Init
// ----------------------------------------------------------------------------
async function initBnnMap() {
  const mapEl = document.getElementById('bnn-map')
  if (!mapEl || (mapEl as any)._leaflet_id) return

  // URLs are configured via data-* attributes on #bnn-map so they can be
  // swapped to a CDN endpoint without touching this script.
  const GEOJSON_URL = mapEl.dataset.geojsonUrl
  const STATUS_URL = mapEl.dataset.statusUrl

  const loadingEl = document.getElementById('bnn-map-loading')
  const errorEl = document.getElementById('bnn-map-error')

  function showError() {
    if (loadingEl) loadingEl.hidden = true
    if (errorEl) errorEl.hidden = false
  }

  function hideLoading() {
    if (!loadingEl) return
    loadingEl.classList.add('is-fading')
    // Remove from DOM after the fade completes
    window.setTimeout(() => {
      loadingEl.hidden = true
    }, 350)
  }

  if (!GEOJSON_URL || !STATUS_URL) {
    console.warn('[BNN Map] Missing data-geojson-url or data-status-url on #bnn-map')
    showError()
    return
  }

  const [geoData, dataJson] = await Promise.all([
    fetch(GEOJSON_URL).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).catch(() => null),
    fetch(STATUS_URL).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).catch(() => null),
  ])

  if (!geoData || !dataJson) {
    console.warn('[BNN Map] Failed to load data')
    showError()
    return
  }

  const data: DataFile = dataJson

  // ---- Leaflet map ---------------------------------------------------------
  const map = L.map('bnn-map', {
    zoomControl: false,
    attributionControl: false,
    scrollWheelZoom: false,
    dragging: true,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    minZoom: 3,
    maxZoom: 8,
  })

  // ---- Custom zoom controls (wire to existing buttons) ---------------------
  document.getElementById('bnn-zoom-in')?.addEventListener('click', () => map.zoomIn())
  document.getElementById('bnn-zoom-out')?.addEventListener('click', () => map.zoomOut())

  // ---- State + styling -----------------------------------------------------
  const DEFAULT_FILL = '#b9dfc8'
  const ACTIVE_FILL = '#5fb18a'
  const STROKE = '#ffffff'

  let activeLayer: L.Path | null = null

  function styleDefault(layer: any) {
    layer.setStyle({
      fillColor: DEFAULT_FILL,
      weight: 1,
      color: STROKE,
      fillOpacity: 0.85,
    })
  }
  function styleActive(layer: any) {
    layer.setStyle({
      fillColor: ACTIVE_FILL,
      weight: 1.5,
      color: STROKE,
      fillOpacity: 1,
    })
  }
  function styleHover(layer: any) {
    layer.setStyle({
      fillColor: '#8acbac',
      weight: 1.5,
      color: STROKE,
      fillOpacity: 0.95,
    })
  }

  // ---- GeoJSON layer -------------------------------------------------------
  const geoLayer = L.geoJSON(geoData, {
    style: () => ({
      fillColor: DEFAULT_FILL,
      weight: 1,
      color: STROKE,
      fillOpacity: 0.85,
    }),
    onEachFeature: (feature, layer) => {
      const name: string = feature.properties.NAME_1

      // Permanent province label at polygon center
      const center = (layer as any).getBounds().getCenter()
      L.tooltip({
        permanent: true,
        direction: 'center',
        className: 'province-label',
        opacity: 1,
      })
        .setContent(name)
        .setLatLng(center)
        .addTo(map)

      // Hover (don't override active)
      layer.on('mouseover', (e: L.LeafletMouseEvent) => {
        if (e.target !== activeLayer) styleHover(e.target)
      })
      layer.on('mouseout', (e: L.LeafletMouseEvent) => {
        if (e.target !== activeLayer) styleDefault(e.target)
      })

      // Click → select province + update table
      layer.on('click', (e: L.LeafletMouseEvent) => {
        if (activeLayer && activeLayer !== e.target) styleDefault(activeLayer)
        styleActive(e.target)
        activeLayer = e.target
        showProvince(name)
      })
    },
  }).addTo(map)

  // Mobile uses a fixed close-in view (z=5); desktop fits the full archipelago
  const isMobile = window.innerWidth < 640
  if (isMobile) {
    map.setView([-2.5, 118], 5)
  } else {
    map.fitBounds(geoLayer.getBounds(), { padding: [10, 10] })
  }

  // Map is ready — fade out the loading overlay
  requestAnimationFrame(() => hideLoading())

  // ---- Table population ----------------------------------------------------
  const provinceLabelEl = document.getElementById('bnn-current-province')
  const tbody = document.getElementById('bnn-satker-tbody')

  const buildingIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
  <g clip-path="url(#clip0_411_4303)">
    <path d="M4 14.6666V2.66659C4 2.31296 4.14048 1.97382 4.39052 1.72378C4.64057 1.47373 4.97971 1.33325 5.33333 1.33325H10.6667C11.0203 1.33325 11.3594 1.47373 11.6095 1.72378C11.8595 1.97382 12 2.31296 12 2.66659V14.6666H4Z" stroke="url(#paint0_linear_411_4303)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M3.99967 8H2.66634C2.31272 8 1.97358 8.14048 1.72353 8.39052C1.47348 8.64057 1.33301 8.97971 1.33301 9.33333V13.3333C1.33301 13.687 1.47348 14.0261 1.72353 14.2761C1.97358 14.5262 2.31272 14.6667 2.66634 14.6667H3.99967" stroke="url(#paint1_linear_411_4303)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12 6H13.3333C13.687 6 14.0261 6.14048 14.2761 6.39052C14.5262 6.64057 14.6667 6.97971 14.6667 7.33333V13.3333C14.6667 13.687 14.5262 14.0261 14.2761 14.2761C14.0261 14.5262 13.687 14.6667 13.3333 14.6667H12" stroke="url(#paint2_linear_411_4303)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.66699 4H9.33366" stroke="url(#paint3_linear_411_4303)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.66699 6.66675H9.33366" stroke="url(#paint4_linear_411_4303)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.66699 9.33325H9.33366" stroke="url(#paint5_linear_411_4303)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.66699 12H9.33366" stroke="url(#paint6_linear_411_4303)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <defs>
    <linearGradient id="paint0_linear_411_4303" x1="3.73333" y1="0.888807" x2="15.4582" y2="3.50892" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <linearGradient id="paint1_linear_411_4303" x1="1.24412" y1="7.77778" x2="5.25848" y2="8.37583" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <linearGradient id="paint2_linear_411_4303" x1="11.9111" y1="5.71111" x2="15.9614" y2="6.17526" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <linearGradient id="paint3_linear_411_4303" x1="6.5781" y1="3.96667" x2="8.64386" y2="6.01835" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <linearGradient id="paint4_linear_411_4303" x1="6.5781" y1="6.63341" x2="8.64386" y2="8.68509" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <linearGradient id="paint5_linear_411_4303" x1="6.5781" y1="9.29992" x2="8.64386" y2="11.3516" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <linearGradient id="paint6_linear_411_4303" x1="6.5781" y1="11.9667" x2="8.64386" y2="14.0183" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <clipPath id="clip0_411_4303">
      <rect width="16" height="16" fill="white"/>
    </clipPath>
  </defs>
</svg>`
  const pinIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
  <path d="M8.40099 14.5326C9.64099 13.4619 13.3337 9.99525 13.3337 6.66659C13.3337 5.2521 12.7718 3.89554 11.7716 2.89535C10.7714 1.89516 9.41481 1.33325 8.00033 1.33325C6.58584 1.33325 5.22928 1.89516 4.22909 2.89535C3.2289 3.89554 2.66699 5.2521 2.66699 6.66659C2.66699 9.99525 6.35966 13.4619 7.59966 14.5326C7.71518 14.6194 7.85579 14.6664 8.00033 14.6664C8.14486 14.6664 8.28548 14.6194 8.40099 14.5326Z" stroke="url(#paint0_linear_411_4349)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M8 8.66675C9.10457 8.66675 10 7.77132 10 6.66675C10 5.56218 9.10457 4.66675 8 4.66675C6.89543 4.66675 6 5.56218 6 6.66675C6 7.77132 6.89543 8.66675 8 8.66675Z" stroke="url(#paint1_linear_411_4349)" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
  <defs>
    <linearGradient id="paint0_linear_411_4349" x1="2.31144" y1="0.888813" x2="17.3869" y2="5.38067" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
    <linearGradient id="paint1_linear_411_4349" x1="5.86667" y1="4.53341" x2="11.272" y2="6.54662" gradientUnits="userSpaceOnUse">
      <stop stop-color="#01CDDB"/>
      <stop offset="1" stop-color="#8D4BE6"/>
    </linearGradient>
  </defs>
</svg>`

  function escapeHtml(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function rowHtml(s: Satker): string {
    return `
      <tr>
        <td>
          <span class="satker-row-icon">
            ${buildingIcon}
            <span class="satker-name">${escapeHtml(s.name)}</span>
          </span>
        </td>
        <td>${escapeHtml(s.kabupaten)}</td>
        <td>${escapeHtml(s.kecamatan)}</td>
        <td>${escapeHtml(s.desa)}</td>
        <td>
          <span class="alamat-cell">
            ${pinIcon}
            <span>${escapeHtml(s.alamat)}</span>
          </span>
        </td>
        <td style="text-align:center;">
          <span class="status-badge" data-status="${s.status}">
            <span class="status-dot"></span>
            ${data.meta.labels[s.status] || s.status}
          </span>
        </td>
      </tr>
    `
  }

  function showProvince(name: string) {
    if (provinceLabelEl) provinceLabelEl.textContent = name

    const prov = data.provinces[name]
    if (!tbody) return

    if (!prov || prov.satker.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="padding:32px 16px; text-align:center; color:#94a3b8;">
            Belum ada data untuk provinsi ini
          </td>
        </tr>`
      return
    }

    tbody.innerHTML = prov.satker.map(rowHtml).join('')
  }

  // ---- Default selection ---------------------------------------------------
  // Auto-select Aceh on load (matches the Figma initial state)
  const DEFAULT_PROVINCE = 'Aceh'
  geoLayer.eachLayer((l: any) => {
    if (l.feature?.properties?.NAME_1 === DEFAULT_PROVINCE) {
      styleActive(l)
      activeLayer = l
      showProvince(DEFAULT_PROVINCE)
    }
  })
}

// Run on load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBnnMap)
} else {
  initBnnMap()
}
