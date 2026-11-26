// deviceDetection — capability checks used to choose renderer and quality tier.

export function detectDevice() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const inApp = /Snapchat|Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Line\/|WhatsApp/i.test(ua);
  const isSnapchat = /Snapchat/i.test(ua);
  const touch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const dpr = window.devicePixelRatio || 1;
  const mem = navigator.deviceMemory || 0;
  const cores = navigator.hardwareConcurrency || 0;
  const webgl = probeWebGL2();
  return { ua, isIOS, isAndroid, inApp, isSnapchat, touch, reducedMotion, dpr, mem, cores, ...webgl };
}

function probeWebGL2() {
  try {
    // Some phones / in-app WebViews flag a "performance caveat" although WebGL2 runs fine.
    // Prefer the full experience (on the low quality tier) over the flat 2D fallback.
    let caveat = false;
    let gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) {
      gl = document.createElement('canvas').getContext('webgl2');
      caveat = !!gl;
    }
    if (!gl) return { webgl2: false, gpu: '' };
    let gpu = '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) gpu = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '';
    else gpu = gl.getParameter(gl.RENDERER) || '';
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { webgl2: true, gpu: String(gpu), maxTex, caveat };
  } catch {
    return { webgl2: false, gpu: '' };
  }
}

export function readParams() {
  const q = new URLSearchParams(location.search);
  return {
    renderer: q.get('renderer'), // 'webgl' | '2d'
    quality: q.get('quality'), // 'high' | 'mid' | 'low'
    t: q.has('t') ? parseFloat(q.get('t')) : null, // jump to second t (debug)
    shot: q.get('shot'), // 'og' | 'icon' (social preview rendering)
    ui: q.get('ui') !== '0',
    debug: q.has('debug'),
    motion: q.get('motion'), // 'reduce' to force reduced motion
    fresh: q.has('fresh'), // ignore saved settings (tests)
  };
}
