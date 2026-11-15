import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { lib, worker } from './pdfjsSource';

// Reads PDF text fully offline: pdf.js runs inside a hidden WebView.
function buildHtml(b64) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
<script>
window.__post = function (o) { window.ReactNativeWebView.postMessage(JSON.stringify(o)); };
window.onerror = function (m) { window.__post({ ok: false, error: 'page error: ' + m }); };
</script>
<script type="text/plain" id="w">${worker}</script>
<script>${lib}</script>
<script>
(async () => {
  const post = window.__post;
  try {
    if (typeof pdfjsLib === 'undefined') throw new Error('pdf.js did not load');
    try { (0, eval)(document.getElementById('w').textContent); } catch (e) {}
    if (window.pdfjsWorker) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.js';
    } else {
      pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
        new Blob([document.getElementById('w').textContent], { type: 'application/javascript' })
      );
    }
    const bin = atob("${b64}");
    const data = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    const lines = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const rows = [];
      for (const it of content.items) {
        if (!it.str) continue;
        const y = Math.round(it.transform[5]);
        let row = rows.find((r) => Math.abs(r.y - y) <= 2);
        if (!row) { row = { y, items: [] }; rows.push(row); }
        row.items.push({ x: it.transform[4], s: it.str });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const r of rows) {
        r.items.sort((a, b) => a.x - b.x);
        const t = r.items.map((i) => i.s).join(' ').replace(/\\s+/g, ' ').trim();
        if (t) lines.push(t);
      }
    }
    post({ ok: true, lines });
  } catch (e) {
    post({ ok: false, error: String((e && e.message) || e) });
  }
})();
</script></body></html>`;
}

// job = { b64, resolve, reject } or null
export default function PdfExtractor({ job }) {
  const [html, setHtml] = useState(null);

  useEffect(() => {
    if (!job) { setHtml(null); return; }
    try { setHtml(buildHtml(job.b64)); } catch (e) { job.reject(e); }
  }, [job]);

  if (!job || !html) return null;
  return (
    <View style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} pointerEvents="none">
      <WebView
        originWhitelist={['*']}
        javaScriptEnabled
        source={{ html }}
        onMessage={(e) => {
          const m = JSON.parse(e.nativeEvent.data);
          m.ok ? job.resolve(m.lines) : job.reject(new Error(m.error));
        }}
        onError={() => job.reject(new Error('The PDF reader could not start.'))}
      />
    </View>
  );
}