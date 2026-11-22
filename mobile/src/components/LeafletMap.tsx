import React, { useMemo } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, radius } from '../theme';

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
  /** Shown inside the pin; the itinerary uses the stop number. */
  glyph?: string;
  color?: string;
}

export interface MapLine {
  from: { latitude: number; longitude: number };
  to: { latitude: number; longitude: number };
  color?: string;
}

interface Props {
  markers: MapMarker[];
  lines?: MapLine[];
  style?: ViewStyle;
  /** Stops the map zooming all the way in when there is only one marker. */
  maxZoom?: number;
  onMarkerPress?: (id: string) => void;
}

/**
 * An OpenStreetMap map, drawn by Leaflet inside a WebView.
 *
 * This avoids `react-native-maps`, which would mean a Google Maps API key and a custom native
 * build; the WebView approach runs as-is in Expo Go and looks identical on both platforms.
 */
export function LeafletMap({ markers, lines = [], style, maxZoom = 11, onMarkerPress }: Props) {
  const html = useMemo(
    () => buildHtml({ markers, lines, maxZoom }),
    [markers, lines, maxZoom],
  );

  return (
    <View style={[styles.container, style]}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        scrollEnabled={false}
        nestedScrollEnabled
        javaScriptEnabled
        domStorageEnabled
        androidLayerType="hardware"
        onMessage={(event) => onMarkerPress?.(event.nativeEvent.data)}
      />
    </View>
  );
}

function buildHtml(data: { markers: MapMarker[]; lines: MapLine[]; maxZoom: number }): string {
  const payload = JSON.stringify({
    markers: data.markers.map((marker) => ({
      ...marker,
      color: marker.color ?? colors.primary,
    })),
    lines: data.lines.map((line) => ({ ...line, color: line.color ?? '#2563EB' })),
    maxZoom: data.maxZoom,
  });

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <style>
      html, body, #map { height: 100%; margin: 0; background: ${colors.surfaceMuted}; }
      .pin {
        display: flex; align-items: center; justify-content: center;
        width: 28px; height: 28px; border-radius: 14px;
        border: 2px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,.35);
        color: #fff; font: 600 12px -apple-system, Roboto, sans-serif;
      }
      .leaflet-container { font-family: -apple-system, Roboto, sans-serif; }
      .leaflet-control-attribution { font-size: 9px; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script>
      var data = ${payload};
      var map = L.map('map', { zoomControl: false, attributionControl: true });
      L.control.zoom({ position: 'bottomright' }).addTo(map);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      var bounds = [];

      data.lines.forEach(function (line) {
        var points = [[line.from.latitude, line.from.longitude], [line.to.latitude, line.to.longitude]];
        L.polyline(points, { color: line.color, weight: 2, opacity: 0.8, dashArray: '6 6' }).addTo(map);
        points.forEach(function (p) { bounds.push(p); });
      });

      data.markers.forEach(function (marker) {
        var icon = L.divIcon({
          className: '',
          html: '<div class="pin" style="background:' + marker.color + '">' + (marker.glyph || '') + '</div>',
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        var pin = L.marker([marker.latitude, marker.longitude], { icon: icon }).addTo(map);
        var popup = '<strong>' + escapeHtml(marker.title) + '</strong>';
        if (marker.subtitle) { popup += '<br/>' + escapeHtml(marker.subtitle); }
        pin.bindPopup(popup);
        pin.on('click', function () {
          if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(marker.id); }
        });
        bounds.push([marker.latitude, marker.longitude]);
      });

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: data.maxZoom });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], data.maxZoom);
      } else {
        map.setView([20, 10], 2);
      }

      function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, function (c) {
          return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
      }
    </script>
  </body>
</html>`;
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  webview: { flex: 1, backgroundColor: 'transparent' },
});
