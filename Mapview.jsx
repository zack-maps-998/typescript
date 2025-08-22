import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react'
import Map, { Source, Layer, Popup } from 'react-map-gl/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN

export default function MapView({ events, showHeatmap }) {
  const mapRef = useRef(null)

  // Keep camera in a ref (avoid setState loops on move)
  const viewRef = useRef({ longitude: -80.19, latitude: 25.76, zoom: 3, bearing: 0, pitch: 0 })
  const [cursor, setCursor] = useState('grab')
  const [popup, setPopup] = useState(null)

  // Build GeoJSON once per events change
  const geojson = useMemo(() => ({
    type: 'FeatureCollection',
    features: events.map(e => ({
      type: 'Feature',
      properties: {
        id: e.id, type: e.type, severity: Number(e.severity) || 1, ts: e.ts,
        deviceId: e.deviceId ?? '-', deviceType: e.deviceType ?? '-',
        region: e.region ?? '-', status: e.status ?? '-',
        tags: (e.tags || []).join(', ')
      },
      geometry: { type: 'Point', coordinates: [e.lon, e.lat] }
    }))
  }), [events])

  // ——— Make heatmap visible ———

  // 1) Projection swap (heatmap needs mercator)
  useEffect(() => {
    const map = mapRef.current?.getMap()
    if (!map) return
    try {
      map.setProjection(showHeatmap ? 'mercator' : 'globe')
      // Fog looks odd with heatmap
      if (showHeatmap) map.setFog(null); else map.setFog({})
    } catch {}
  }, [showHeatmap])

  // 2) Fit to data (on first data & after projection change)
  const didFitRef = useRef(false)
  useEffect(() => { didFitRef.current = false }, [showHeatmap]) // refit after projection swap
  useEffect(() => {
    const map = mapRef.current?.getMap()
    if (!map || events.length === 0 || didFitRef.current) return
    const minLon = Math.min(...events.map(e => e.lon))
    const maxLon = Math.max(...events.map(e => e.lon))
    const minLat = Math.min(...events.map(e => e.lat))
    const maxLat = Math.max(...events.map(e => e.lat))
    if ([minLon,maxLon,minLat,maxLat].every(Number.isFinite)) {
      map.fitBounds([[minLon, minLat], [maxLon, maxLat]], { padding: 60, duration: 0 })
      didFitRef.current = true
    }
  }, [events])

  // 3) Remount layer on toggle (keeps source id stable)
  const layerKey = showHeatmap ? 'heat' : 'points'

  // Handlers
  const onMove = useCallback((e) => { viewRef.current = e.viewState }, [])

  const onMouseMove = useCallback((e) => {
    if (showHeatmap) return setCursor('grab')
    const over = !!(e.features && e.features.length)
    setCursor(over ? 'pointer' : 'grab')
  }, [showHeatmap])
  
  const onClick = useCallback((e) => {
    if (showHeatmap) return
    const f = e.features && e.features[0]
    if (!f) { setPopup(null); return }
    const [lon, lat] = f.geometry.coordinates
    setPopup({ lon, lat, props: f.properties })
  }, [showHeatmap])

  return (
    <Map
      ref={mapRef}
      mapboxAccessToken={TOKEN}
      mapStyle="mapbox://styles/mapbox/light-v11"
      // projection prop is fine too, but we also call setProjection above to be explicit
      projection={showHeatmap ? 'mercator' : 'globe'}
      initialViewState={viewRef.current}
      onMove={onMove}
      style={{ width: '100%', height: '100%' }}
      interactiveLayerIds={showHeatmap ? [] : ['points']}
      onMouseMove={onMouseMove}
      onClick={onClick}
      cursor={cursor}
    >
      <Source id="events" type="geojson" data={geojson}>
        {showHeatmap ? (
          <Layer
            key={layerKey}
            id="heat"
            type="heatmap"
            paint={{
              // BIGGER base radius so it’s visible at global zoom
              'heatmap-radius': ['interpolate', ['linear'], ['zoom'],
                0, 6,   2, 10,   5, 20,   8, 35,   12, 60
              ],
              'heatmap-intensity': ['interpolate', ['linear'], ['zoom'],
                0, 0.4, 5, 0.9, 12, 1.2
              ],
              // Use severity as weight (must be numeric)
              'heatmap-weight': ['interpolate', ['linear'], ['get', 'severity'], 1, 0.2, 5, 1],
              'heatmap-color': [
                'interpolate', ['linear'], ['heatmap-density'],
                0, 'rgba(0,0,0,0)',
                0.2, '#2E7D32',
                0.4, '#F9A825',
                0.6, '#FB8C00',
                0.8, '#E53935',
                1, '#B71C1C'
              ],
              'heatmap-opacity': 0.9
            }}
          />
        ) : (
          <Layer
            key={layerKey}
            id="points"
            type="circle"
            paint={{
              'circle-radius': 5,
              'circle-stroke-width': 1,
              'circle-stroke-color': '#ffffff',
              'circle-color': ['interpolate', ['linear'], ['get', 'severity'],
                1, '#2e7d32', 3, '#f9a825', 5, '#d32f2f']
            }}
          />
        )}
      </Source>

      {/* Debug overlay: tells you if filters returned 0 points */}
      <div style={{
        position:'absolute', top:8, right:8, background:'rgba(255,255,255,0.8)',
        padding:'4px 8px', borderRadius:6, fontSize:12
      }}>
        {events.length} pts {showHeatmap ? '(heatmap)' : '(points)'}
      </div>

      {popup && !showHeatmap && (
        <Popup
          longitude={popup.lon}
          latitude={popup.lat}
          anchor="bottom"
          onClose={() => setPopup(null)}
          closeOnClick={false}
        >
          <div style={{minWidth: 220}}>
            <div><strong>{popup.props.type}</strong> • sev {popup.props.severity}</div>
            <div>Device: {popup.props.deviceId} ({popup.props.deviceType})</div>
            <div>Region: {popup.props.region}</div>
            {popup.props.status && <div>Status: {popup.props.status}</div>}
            {popup.props.tags && <div>Tags: {popup.props.tags}</div>}
            <div>Time: {new Date(popup.props.ts).toLocaleString()}</div>
          </div>
        </Popup>
      )}
    </Map>
  )
}
