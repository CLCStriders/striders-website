<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import 'leaflet/dist/leaflet.css'

interface GpxPoint {
  lat: number
  lon: number
  ele: number | null
}

interface MapLatLng {
  lat: number
  lng: number
}

interface HoverMarker {
  setLatLng: (latLng: [number, number]) => HoverMarker
  addTo: (map: unknown) => HoverMarker
  remove: () => HoverMarker
  getTooltip: () => { update: () => void } | undefined
}

interface Props {
  src: string
  title?: string
  height?: number
  lineColor?: string
  lineWeight?: number
  showMarkers?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: 'GPX route map',
  height: 420,
  lineColor: '#234c18',
  lineWeight: 4,
  showMarkers: true,
})

const mapEl = ref<HTMLElement | null>(null)
const mapWrapEl = ref<HTMLElement | null>(null)
const loadError = ref('')
const isFullscreen = ref(false)
const isPseudoFullscreen = ref(false)
let mapInstance: { remove: () => void; invalidateSize: () => void } | null = null

const METRES_PER_MILE = 1609.344
// Fixed so a full-screen map can leave exactly this much room for the profile.
const PROFILE_HEIGHT = 144

const points = shallowRef<GpxPoint[]>([])
// Distance along the route to each point, in metres.
const distances = shallowRef<number[]>([])
// The point being inspected, shared by the map and the elevation profile.
const hoverIndex = ref<number | null>(null)
const showElevation = ref(false)
const plotEl = ref<HTMLElement | null>(null)
let hoverMarker: HoverMarker | null = null
let hoverTooltip: { distance: HTMLElement; detail: HTMLElement } | null = null

const totalDistance = computed(() => distances.value[distances.value.length - 1] ?? 0)
const hasElevation = computed(() => points.value.length > 1 && points.value.every(point => point.ele !== null))
const isProfileOpen = computed(() => showElevation.value && hasElevation.value)

const distanceBetween = (a: GpxPoint, b: GpxPoint) => {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const dLat = toRadians(b.lat - a.lat)
  const dLon = toRadians(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h))
}

const cumulativeDistances = (route: GpxPoint[]) => {
  let total = 0
  return route.map((point, index) => {
    const previous = route[index - 1]
    if (previous) {
      total += distanceBetween(previous, point)
    }
    return total
  })
}

// Some exports write `NaN` for a point's elevation. Fill such gaps from the known points either
// side, weighted by distance; a route missing more than 10% of its elevations gets no profile.
const fillElevationGaps = (route: GpxPoint[], along: number[]) => {
  const knownIndexes = route.flatMap((point, index) => (point.ele === null ? [] : [index]))
  if (knownIndexes.length < route.length * 0.9) {
    return route
  }

  return route.map((point, index) => {
    if (point.ele !== null) {
      return point
    }

    const before = knownIndexes.findLast(known => known < index)
    const after = knownIndexes.find(known => known > index)
    const beforeEle = before === undefined ? null : route[before]?.ele ?? null
    const afterEle = after === undefined ? null : route[after]?.ele ?? null
    if (beforeEle === null || afterEle === null || before === undefined || after === undefined) {
      return { ...point, ele: beforeEle ?? afterEle }
    }

    const span = (along[after] ?? 0) - (along[before] ?? 0)
    const fraction = span > 0 ? ((along[index] ?? 0) - (along[before] ?? 0)) / span : 0
    return { ...point, ele: beforeEle + (afterEle - beforeEle) * fraction }
  })
}

const formatMiles =(metres: number) => `${(metres / METRES_PER_MILE).toFixed(2)} mi`

const formatDetail = (index: number) => {
  const km = `${((distances.value[index] ?? 0) / 1000).toFixed(2)} km`
  const elevation = points.value[index]?.ele
  return typeof elevation === 'number' ? `${km} · ${Math.round(elevation)} m` : km
}

// Index of the point closest to a distance along the route (distances are sorted).
const indexAtDistance = (target: number) => {
  const list = distances.value
  let low = 0
  let high = list.length - 1
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if ((list[middle] ?? 0) < target) {
      low = middle + 1
    } else {
      high = middle
    }
  }
  const before = low - 1
  if (before >= 0 && target - (list[before] ?? 0) < (list[low] ?? 0) - target) {
    return before
  }
  return low
}

// Index of the route point closest to a map position.
const indexNearest = (latLng: MapLatLng) => {
  const cosLat = Math.cos((latLng.lat * Math.PI) / 180)
  let nearest = 0
  let nearestDistance = Infinity
  points.value.forEach((point, index) => {
    const dx = (point.lon - latLng.lng) * cosLat
    const dy = point.lat - latLng.lat
    const distance = dx * dx + dy * dy
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearest = index
    }
  })
  return nearest
}

const elevationScale = computed(() => {
  const elevations = points.value.map(point => point.ele ?? 0)
  const min = elevations.length ? Math.min(...elevations) : 0
  const max = elevations.length ? Math.max(...elevations) : 0
  // Keep at least 30 m of range so a flat route doesn't look hilly.
  const middle = (min + max) / 2
  const span = Math.max(max - min, 30)
  return {
    min,
    max,
    low: Math.floor((middle - span / 2) / 10) * 10,
    high: Math.ceil((middle + span / 2) / 10) * 10,
  }
})

// Positions on the profile, as percentages of its width and height.
const xAt = (index: number) => ((distances.value[index] ?? 0) / (totalDistance.value || 1)) * 100
const yAt = (index: number) => {
  const { low, high } = elevationScale.value
  return (1 - ((points.value[index]?.ele ?? low) - low) / (high - low)) * 100
}

const profilePaths = computed(() => {
  const count = points.value.length
  if (count < 2 || !hasElevation.value) {
    return { line: '', area: '' }
  }

  // A few hundred vertices are plenty for a profile that is at most ~1000px wide.
  const step = Math.max(1, Math.floor(count / 600))
  const coordinates: string[] = []
  for (let index = 0; index < count; index += step) {
    coordinates.push(`${xAt(index).toFixed(2)},${yAt(index).toFixed(2)}`)
  }
  if ((count - 1) % step !== 0) {
    coordinates.push(`${xAt(count - 1).toFixed(2)},${yAt(count - 1).toFixed(2)}`)
  }

  const line = `M${coordinates.join('L')}`
  return { line, area: `${line}L100,100L0,100Z` }
})

const elevationTicks = computed(() => {
  const { low, high } = elevationScale.value
  return [high, (low + high) / 2, low].map((value, index) => ({ value, top: index * 50 }))
})

const distanceTicks = computed(() => {
  const total = totalDistance.value
  const miles = total / METRES_PER_MILE
  const step = miles > 10 ? 2 : 1
  const ticks: { label: string; left: number }[] = []
  for (let mile = 0; mile <= miles; mile += step) {
    ticks.push({ label: mile === 0 ? '0' : `${mile} mi`, left: ((mile * METRES_PER_MILE) / total) * 100 })
  }
  return ticks
})

const hover = computed(() => {
  const index = hoverIndex.value
  if (index === null) {
    return null
  }

  return {
    x: xAt(index),
    y: yAt(index),
    distance: formatMiles(distances.value[index] ?? 0),
    detail: formatDetail(index),
  }
})

const profileLabel = computed(() => {
  const { min, max } = elevationScale.value
  return `Elevation profile, ${Math.round(min)} to ${Math.round(max)} m over ${formatMiles(totalDistance.value)}. Use the arrow keys to move along the route.`
})

const onPlotPointer = (event: PointerEvent) => {
  const rect = plotEl.value?.getBoundingClientRect()
  if (!rect?.width) {
    return
  }

  const fraction = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
  hoverIndex.value = indexAtDistance(fraction * totalDistance.value)
}

const onPlotKeydown = (event: KeyboardEvent) => {
  const current = distances.value[hoverIndex.value ?? 0] ?? 0
  const step = totalDistance.value / 100
  const targets: Record<string, number> = {
    ArrowRight: current + step,
    ArrowLeft: current - step,
    Home: 0,
    End: totalDistance.value,
  }
  const target = targets[event.key]
  if (target === undefined || points.value.length < 2) {
    return
  }

  event.preventDefault()
  hoverIndex.value = indexAtDistance(target)
}

const updateHoverMarker = (index: number | null) => {
  if (!hoverMarker || !hoverTooltip || !mapInstance) {
    return
  }

  const point = index === null ? undefined : points.value[index]
  if (index === null || !point) {
    hoverMarker.remove()
    return
  }

  hoverTooltip.distance.textContent = formatMiles(distances.value[index] ?? 0)
  hoverTooltip.detail.textContent = formatDetail(index)
  hoverMarker.setLatLng([point.lat, point.lon]).addTo(mapInstance)
  hoverMarker.getTooltip()?.update()
}

const fullscreenSupported = computed(() => {
  if (!import.meta.client) {
    return false
  }

  const doc = document as Document & { webkitFullscreenEnabled?: boolean }
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

  return Boolean(
    document.fullscreenEnabled
    || doc.webkitFullscreenEnabled
    || typeof root.requestFullscreen === 'function'
    || typeof root.webkitRequestFullscreen === 'function',
  )
})

const isMapFullscreen = computed(() => isFullscreen.value || isPseudoFullscreen.value)
const mapHeight = computed(() => {
  if (!isMapFullscreen.value) {
    return `${props.height}px`
  }

  return isProfileOpen.value ? `calc(100vh - ${PROFILE_HEIGHT}px)` : '100vh'
})

const applyPageScrollLock = () => {
  if (!import.meta.client) {
    return
  }

  const overflowValue = isMapFullscreen.value ? 'hidden' : ''
  document.documentElement.style.overflow = overflowValue
  document.body.style.overflow = overflowValue
}

const updateFullscreenState = () => {
  if (!import.meta.client) {
    return
  }

  const doc = document as Document & { webkitFullscreenElement?: Element | null }
  const activeElement = document.fullscreenElement || doc.webkitFullscreenElement || null

  isFullscreen.value = Boolean(mapWrapEl.value && activeElement === mapWrapEl.value)

  if (isFullscreen.value) {
    isPseudoFullscreen.value = false
  }

  applyPageScrollLock()
  setTimeout(() => mapInstance?.invalidateSize(), 50)
}

const requestFullscreen = async (element: HTMLElement) => {
  const target = element as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

  if (target.requestFullscreen) {
    await target.requestFullscreen()
    return
  }

  if (target.webkitRequestFullscreen) {
    await target.webkitRequestFullscreen()
    return
  }

  throw new Error('Fullscreen is not supported on this device.')
}

const exitFullscreen = async () => {
  const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void }

  if (document.exitFullscreen) {
    await document.exitFullscreen()
    return
  }

  if (doc.webkitExitFullscreen) {
    await doc.webkitExitFullscreen()
    return
  }

  throw new Error('Fullscreen is not supported on this device.')
}

const toggleFullscreen = async () => {
  if (!import.meta.client || !mapWrapEl.value) {
    return
  }

  if (!fullscreenSupported.value) {
    isPseudoFullscreen.value = !isPseudoFullscreen.value
    applyPageScrollLock()
    setTimeout(() => mapInstance?.invalidateSize(), 50)
    return
  }

  // Mobile Safari may report fullscreen as unsupported for generic elements.
  // Fall back to pseudo-fullscreen if no fullscreen methods are present.
  const canRequestFullscreen = Boolean(
    mapWrapEl.value.requestFullscreen
    || (mapWrapEl.value as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }).webkitRequestFullscreen,
  )

  if (!canRequestFullscreen) {
    isPseudoFullscreen.value = !isPseudoFullscreen.value
    applyPageScrollLock()
    setTimeout(() => mapInstance?.invalidateSize(), 50)
    return
  }

  try {
    if (isPseudoFullscreen.value) {
      isPseudoFullscreen.value = false
      applyPageScrollLock()
      setTimeout(() => mapInstance?.invalidateSize(), 50)
      return
    }

    if (isFullscreen.value) {
      await exitFullscreen()
      return
    }

    await requestFullscreen(mapWrapEl.value)
  } catch {
    // If native fullscreen fails, fallback to pseudo fullscreen on this map container.
    isPseudoFullscreen.value = !isPseudoFullscreen.value
    applyPageScrollLock()
    setTimeout(() => mapInstance?.invalidateSize(), 50)
  }
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isPseudoFullscreen.value) {
    isPseudoFullscreen.value = false
    applyPageScrollLock()
    setTimeout(() => mapInstance?.invalidateSize(), 50)
  }
}

const parsePoints = (xmlText: string): GpxPoint[] => {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Invalid GPX file format.')
  }

  const extractPoints = (tagName: string) => {
    // GPX files often use a default XML namespace. Query by namespace/local name
    // first, then fallback to non-namespaced lookup for broader compatibility.
    const namespaced = Array.from(doc.getElementsByTagNameNS('*', tagName))
    const plain = Array.from(doc.getElementsByTagName(tagName))
    const source = namespaced.length ? namespaced : plain

    return source
      .map((node) => {
        const lat = Number(node.getAttribute('lat'))
        const lon = Number(node.getAttribute('lon'))

        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
          return null
        }

        const eleNode = node.getElementsByTagNameNS('*', 'ele')[0] ?? node.getElementsByTagName('ele')[0]
        const eleText = eleNode?.textContent?.trim()
        const ele = eleText ? Number(eleText) : Number.NaN

        return { lat, lon, ele: Number.isFinite(ele) ? ele : null }
      })
      .filter((point): point is GpxPoint => point !== null)
  }

  const trackPoints = extractPoints('trkpt')
  if (trackPoints.length) {
    return trackPoints
  }

  const routePoints = extractPoints('rtept')
  if (routePoints.length) {
    return routePoints
  }

  throw new Error('No route points found in GPX file.')
}

onMounted(async () => {
  if (import.meta.client) {
    document.addEventListener('fullscreenchange', updateFullscreenState)
    document.addEventListener('webkitfullscreenchange', updateFullscreenState as EventListener)
    document.addEventListener('keydown', handleKeydown)
  }

  try {
    await nextTick()

    if (!mapEl.value) {
      throw new Error('Map container was not mounted.')
    }

    // @ts-expect-error Leaflet runtime import is valid; local typing may be unavailable in editor cache.
    const leafletModule = await import('leaflet')
    const leaflet = (leafletModule as { default?: unknown }).default || leafletModule

    const response = await fetch(props.src)
    if (!response.ok) {
      throw new Error(`Failed to load GPX file (${response.status}).`)
    }

    const gpxText = await response.text()
    const parsed = parsePoints(gpxText)
    const along = cumulativeDistances(parsed)
    const route = fillElevationGaps(parsed, along)
    points.value = route
    distances.value = along

    const map = leaflet.map(mapEl.value, {
      scrollWheelZoom: false,
      zoomControl: true,
    })

    leaflet
      .tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      })
      .addTo(map)

    const latLngs = route.map((point) => leaflet.latLng(point.lat, point.lon))
    const routeLine = leaflet.polyline(latLngs, {
      color: props.lineColor,
      weight: props.lineWeight,
    }).addTo(map)

    const bounds = routeLine.getBounds()
    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.06))
    }

    // A wide, invisible copy of the route so the pointer doesn't have to land on the 4px line.
    const hitLine = leaflet.polyline(latLngs, {
      weight: 24,
      opacity: 0,
      bubblingMouseEvents: false,
      className: 'gpx-hit-line',
    }).addTo(map)
    hitLine.on('mousemove click', (event: { latlng: MapLatLng }) => {
      hoverIndex.value = indexNearest(event.latlng)
    })
    hitLine.on('mouseout', () => {
      hoverIndex.value = null
    })
    map.on('click', () => {
      hoverIndex.value = null
    })

    const tooltipEl = document.createElement('div')
    tooltipEl.className = 'gpx-hover-readout'
    const tooltipDistance = document.createElement('strong')
    const tooltipDetail = document.createElement('span')
    tooltipEl.append(tooltipDistance, tooltipDetail)
    hoverTooltip = { distance: tooltipDistance, detail: tooltipDetail }
    hoverMarker = leaflet.circleMarker(latLngs[0], {
      radius: 6,
      weight: 2,
      color: '#ffffff',
      fillColor: props.lineColor,
      fillOpacity: 1,
      interactive: false,
    }).bindTooltip(tooltipEl, {
      permanent: true,
      direction: 'top',
      offset: [0, -8],
      className: 'gpx-hover-tooltip',
    })

    if (props.showMarkers && latLngs.length) {
      leaflet.circleMarker(latLngs[0], {
        radius: 6,
        weight: 2,
        color: '#166534',
        fillColor: '#22c55e',
        fillOpacity: 0.95,
      }).addTo(map).bindTooltip('Start')

      const lastPoint = latLngs[latLngs.length - 1]
      if (lastPoint) {
        leaflet.circleMarker(lastPoint, {
          radius: 6,
          weight: 2,
          color: '#991b1b',
          fillColor: '#ef4444',
          fillOpacity: 0.95,
        }).addTo(map).bindTooltip('Finish')
      }
    }

    mapInstance = map
    setTimeout(() => map.invalidateSize(), 0)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Could not render GPX map.'
  }
})

onBeforeUnmount(() => {
  if (import.meta.client) {
    document.removeEventListener('fullscreenchange', updateFullscreenState)
    document.removeEventListener('webkitfullscreenchange', updateFullscreenState as EventListener)
    document.removeEventListener('keydown', handleKeydown)
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''
  }

  mapInstance?.remove()
  mapInstance = null
  hoverMarker = null
  hoverTooltip = null
})

watch(isPseudoFullscreen, () => {
  applyPageScrollLock()
})

watch(hoverIndex, updateHoverMarker)

watch(isProfileOpen, async () => {
  await nextTick()
  mapInstance?.invalidateSize()
})
</script>

<template>
  <div class="not-prose my-6">
    <p v-if="loadError" class="text-red-600 dark:text-red-400">{{ loadError }}</p>

    <figure
      v-if="!loadError"
      ref="mapWrapEl"
      class="gpx-map-wrap"
      :class="{ 'is-fullscreen': isFullscreen, 'is-pseudo-fullscreen': isPseudoFullscreen }"
    >
      <div class="gpx-map-controls">
        <button
          v-if="hasElevation"
          type="button"
          class="gpx-map-button"
          :class="{ 'is-active': showElevation }"
          :aria-pressed="showElevation"
          :aria-label="showElevation ? 'Hide elevation profile' : 'Show elevation profile'"
          :title="showElevation ? 'Hide elevation profile' : 'Show elevation profile'"
          @click="showElevation = !showElevation"
        >
          <Icon name="lucide:mountain" class="size-4" />
        </button>
        <button
          type="button"
          class="gpx-map-button"
          :aria-label="isFullscreen ? 'Exit full screen' : 'Open full screen'"
          :title="isFullscreen ? 'Exit full screen' : 'Open full screen'"
          @click="toggleFullscreen"
        >
          <Icon :name="isFullscreen ? 'lucide:minimize-2' : 'lucide:maximize-2'" class="size-4" />
        </button>
      </div>

      <div
        ref="mapEl"
        class="gpx-map"
        :style="{ height: mapHeight }"
        :aria-label="title"
      />

      <div v-if="isProfileOpen" class="gpx-profile" :style="{ height: `${PROFILE_HEIGHT}px` }">
        <div class="gpx-profile-y" aria-hidden="true">
          <span v-for="tick in elevationTicks" :key="tick.top" :style="{ top: `${tick.top}%` }">
            {{ tick.value }} m
          </span>
        </div>

        <div
          ref="plotEl"
          class="gpx-profile-plot"
          tabindex="0"
          role="group"
          :aria-label="profileLabel"
          @pointerdown="onPlotPointer"
          @pointermove="onPlotPointer"
          @pointerleave="hoverIndex = null"
          @keydown="onPlotKeydown"
          @blur="hoverIndex = null"
        >
          <div
            v-for="tick in elevationTicks"
            :key="tick.top"
            class="gpx-profile-grid"
            :style="{ top: `${tick.top}%` }"
          />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path :d="profilePaths.area" class="gpx-profile-area" />
            <path :d="profilePaths.line" class="gpx-profile-line" vector-effect="non-scaling-stroke" />
          </svg>

          <template v-if="hover">
            <div class="gpx-profile-crosshair" :style="{ left: `${hover.x}%` }" />
            <div class="gpx-profile-dot" :style="{ left: `${hover.x}%`, top: `${hover.y}%` }" />
            <div
              class="gpx-profile-tooltip"
              :class="{ 'is-flipped': hover.x > 60 }"
              :style="{ left: `${hover.x}%` }"
            >
              <strong>{{ hover.distance }}</strong>
              <span>{{ hover.detail }}</span>
            </div>
          </template>
        </div>

        <div class="gpx-profile-x" aria-hidden="true">
          <span
            v-for="tick in distanceTicks"
            :key="tick.label"
            :class="{ 'is-start': tick.left === 0, 'is-end': tick.left > 92 }"
            :style="{ left: `${tick.left}%` }"
          >
            {{ tick.label }}
          </span>
        </div>

        <span class="sr-only" aria-live="polite">{{ hover ? `${hover.distance}, ${hover.detail}` : '' }}</span>
      </div>
    </figure>
  </div>
</template>

<style scoped>
.gpx-map-wrap {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  background: var(--surface);
}

.gpx-map {
  width: 100%;
}

.gpx-map-controls {
  position: absolute;
  top: max(8px, env(safe-area-inset-top));
  right: 8px;
  z-index: 500;
  display: flex;
  gap: 8px;
}

.gpx-map-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--line);
  border-radius: 8px;
  width: 32px;
  height: 32px;
  color: var(--ink);
  background: var(--surface);
  cursor: pointer;
  transition: background-color 150ms var(--ease-out), color 150ms var(--ease-out);
}

.gpx-map-button:hover {
  background: var(--raised);
}

.gpx-map-button.is-active {
  color: var(--accent-ink);
  background: var(--raised);
}

.gpx-map-wrap.is-fullscreen {
  border-radius: 0;
}

.gpx-map-wrap.is-pseudo-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 1200;
  border-radius: 0;
}

.gpx-map-wrap :deep(.gpx-hit-line) {
  cursor: crosshair;
}

/* Leaflet builds this tooltip itself, so it is styled through :deep. */
.gpx-map-wrap :deep(.gpx-hover-tooltip) {
  padding: 4px 8px;
  border: 0;
  border-radius: 6px;
  color: var(--ink-2);
  background: var(--surface);
  box-shadow: 0 0 0 1px var(--line), 0 4px 12px rgb(0 0 0 / 0.12);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.gpx-map-wrap :deep(.gpx-hover-readout) {
  display: flex;
  gap: 8px;
  align-items: baseline;
}

.gpx-map-wrap :deep(.gpx-hover-tooltip strong) {
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
}

.gpx-map-wrap :deep(.gpx-hover-tooltip.leaflet-tooltip-top::before) {
  border-top-color: var(--surface);
}

.gpx-profile {
  display: grid;
  grid-template-columns: 40px 1fr;
  grid-template-rows: 1fr 20px;
  column-gap: 8px;
  padding: 12px 16px 8px 8px;
  border-top: 1px solid var(--line);
  background: var(--surface);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--ink-3);
}

.gpx-profile-y {
  position: relative;
}

.gpx-profile-y span {
  position: absolute;
  right: 0;
  line-height: 16px;
  transform: translateY(-50%);
  white-space: nowrap;
}

.gpx-profile-plot {
  position: relative;
  cursor: crosshair;
  touch-action: pan-y;
  border-radius: 4px;
}

.gpx-profile-plot:focus-visible {
  outline: 2px solid var(--color-club-green-500);
  outline-offset: 4px;
}

.gpx-profile-plot svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.gpx-profile-grid {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px solid var(--line);
}

.gpx-profile-area {
  fill: var(--accent-ink);
  fill-opacity: 0.1;
}

.gpx-profile-line {
  fill: none;
  stroke: var(--accent-ink);
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.gpx-profile-crosshair {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--ink-3);
  pointer-events: none;
}

.gpx-profile-dot {
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent-ink);
  box-shadow: 0 0 0 2px var(--surface);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.gpx-profile-tooltip {
  position: absolute;
  top: 0;
  display: flex;
  gap: 8px;
  align-items: baseline;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--surface);
  box-shadow: 0 0 0 1px var(--line), 0 4px 12px rgb(0 0 0 / 0.08);
  white-space: nowrap;
  color: var(--ink-2);
  transform: translateX(8px);
  pointer-events: none;
}

.gpx-profile-tooltip.is-flipped {
  transform: translateX(calc(-100% - 8px));
}

.gpx-profile-tooltip strong {
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
}

.gpx-profile-x {
  position: relative;
  grid-column: 2;
}

.gpx-profile-x span {
  position: absolute;
  bottom: 0;
  line-height: 16px;
  transform: translateX(-50%);
  white-space: nowrap;
}

.gpx-profile-x span.is-start {
  transform: none;
}

.gpx-profile-x span.is-end {
  transform: translateX(-100%);
}
</style>
