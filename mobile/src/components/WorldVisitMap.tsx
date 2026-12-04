import React, { useMemo } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, radius } from '../theme';

const GEOJSON_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson';

interface Props {
  /** ISO 3166-1 alpha-2 codes, e.g. ES, DE */
  visitedCountryCodes: string[];
  style?: ViewStyle;
}

/**
 * World map with visited countries shaded. Always shows the full globe, even when
 * {@code visitedCountryCodes} is empty.
 */
export function WorldVisitMap({ visitedCountryCodes, style }: Props) {
  const html = useMemo(
    () => buildHtml(visitedCountryCodes.map((c) => c.toUpperCase())),
    [visitedCountryCodes],
  );

  return (
    <View style={[styles.container, style]}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        androidLayerType="hardware"
      />
    </View>
  );
}

function buildHtml(visited: string[]): string {
  const visitedJson = JSON.stringify(visited);
  const visitedFill = colors.primary;
  const unvisitedFill = '#E5E7EB';
  const ocean = colors.surfaceMuted;

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <style>
      html, body, #map { height: 100%; margin: 0; background: ${ocean}; }
      .leaflet-control-attribution { font-size: 9px; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script>
      var visited = ${visitedJson};
      var map = L.map('map', {
        zoomControl: false,
        attributionControl: true,
        worldCopyJump: true,
        minZoom: 1,
        maxZoom: 5
      });
      map.setView([20, 0], 1);

      fetch(${JSON.stringify(GEOJSON_URL)})
        .then(function (r) { return r.json(); })
        .then(function (geo) {
          L.geoJSON(geo, {
            style: function (feature) {
              var code = feature.properties && feature.properties.ISO_A2;
              var hit = code && visited.indexOf(code) !== -1;
              return {
                fillColor: hit ? ${JSON.stringify(visitedFill)} : ${JSON.stringify(unvisitedFill)},
                fillOpacity: hit ? 0.85 : 1,
                color: '#ffffff',
                weight: 0.6
              };
            }
          }).addTo(map);
        })
        .catch(function () {});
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