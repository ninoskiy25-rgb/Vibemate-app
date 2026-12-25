// Real HTML5 Video/Audio + Web Audio Analyser playback engine for Vibemate
window.VibemateMediaEngine = (() => {
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let activeObjectUrl = null;
  let mediaEl = null; // points to <video> or <audio>
  let animFrame = null;
  let fallbackPhase = 0;
  let loadToken = 0;

  const callbacks = {
    onTimeUpdate: () => {},
    onStateChange: () => {},
    onSourceReady: () => {},
    onError: () => {},
  };

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        freqData = new Uint8Array(analyser.frequencyBinCount);
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function revokeActiveUrl() {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
  }

  function stopVisualizer() {
    cancelAnimationFrame(animFrame);
    animFrame = null;
  }

  function startVisualizer(canvas, isVideoMode) {
    stopVisualizer();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const render = () => {
      if (isVideoMode && mediaEl && mediaEl.tagName === 'VIDEO' && !mediaEl.hidden) {
        animFrame = requestAnimationFrame(render);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#160508');
      bg.addColorStop(0.55, '#590a13');
      bg.addColorStop(1, '#b51524');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const orb = ctx.createRadialGradient(w * 0.78, h * 0.25, 10, w * 0.78, h * 0.25, 130);
      orb.addColorStop(0, 'rgba(255, 65, 75, 0.45)');
      orb.addColorStop(1, 'rgba(255, 65, 75, 0)');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, w, h);

      const isPlaying = mediaEl && !mediaEl.paused && !mediaEl.ended;
      let hasSpectrum = false;
      if (analyser && freqData && isPlaying) {
        analyser.getByteFrequencyData(freqData);
        hasSpectrum = freqData.some((v) => v > 2);
      }

      const bars = 28;
      const gap = 4;
      const barW = (w - 48 - gap * (bars - 1)) / bars;

      for (let i = 0; i < bars; i++) {
        let energy = 0.12;
        if (hasSpectrum) {
          energy = Math.max(0.08, freqData[i % freqData.length] / 255);
        } else if (isPlaying) {
          energy = Math.abs(
            Math.sin(fallbackPhase * 1.4 + i * 0.45) *
              Math.cos(fallbackPhase * 0.7 - i * 0.2)
          );
        }

        const barH = 12 + energy * (h * 0.56);
        const x = 24 + i * (barW + gap);
        const y = h - 22 - barH;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 3);
        ctx.fill();
      }

      if (isPlaying) fallbackPhase += 0.06;
      animFrame = requestAnimationFrame(render);
    };

    animFrame = requestAnimationFrame(render);
  }

  function connectMediaToAnalyser(element) {
    try {
      ensureAudioContext();
      if (!audioCtx || !analyser || element._vmSourceConnected) return;
      const src = audioCtx.createMediaElementSource(element);
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      element._vmSourceConnected = true;
    } catch {
      // Cross-origin streams without CORS still play cleanly without analyser
    }
  }

  async function loadAndPlay(item, { videoEl, audioEl, canvasEl, volume = 0.85, rate = 1 }) {
    const token = ++loadToken;
    // Pause previous element
    if (mediaEl) {
      mediaEl.pause();
    }
    revokeActiveUrl();
    ensureAudioContext();

    // Determine source: 1) IndexedDB offline blob, 2) remote URL, 3) built-in synthesized WAV blob
    const cached = await window.VibemateStorage.getBlobRecord(item.id);
    if (token !== loadToken) return;
    let srcUrl = '';
    let isVideo = false;
    let sourceOrigin = 'Built-in Synth';

    if (cached && cached.blob) {
      activeObjectUrl = URL.createObjectURL(cached.blob);
      srcUrl = activeObjectUrl;
      isVideo = (cached.mimeType || '').startsWith('video/');
      sourceOrigin = 'Offline Vault';
    } else if (item.mediaUrl) {
      srcUrl = item.mediaUrl;
      isVideo = item.mediaKind === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(item.mediaUrl);
      sourceOrigin = 'Stream';
    } else {
      const wavBlob = window.VibemateStorage.synthesizeWavBlob(item, 24);
      activeObjectUrl = URL.createObjectURL(wavBlob);
      srcUrl = activeObjectUrl;
      isVideo = false;
      sourceOrigin = 'Vibemate Audio';
    }

    videoEl.hidden = !isVideo;
    canvasEl.hidden = isVideo;

    mediaEl = isVideo ? videoEl : audioEl;
    if (isVideo) {
      audioEl.removeAttribute('src');
      audioEl.load();
    } else {
      videoEl.removeAttribute('src');
      videoEl.load();
    }

    mediaEl.src = srcUrl;
    mediaEl.volume = volume;
    mediaEl.playbackRate = rate;
    mediaEl.loop = !item.mediaUrl && !cached; // loop built-in synth smoothly

    // Wire events once per element
    [videoEl, audioEl].forEach((el) => {
      if (el._vmBound) return;
      el._vmBound = true;
      el.addEventListener('timeupdate', () => {
        if (el === mediaEl) {
          callbacks.onTimeUpdate(el.currentTime || 0, el.duration || 0);
        }
      });
      el.addEventListener('loadedmetadata', () => {
        if (el === mediaEl) {
          callbacks.onTimeUpdate(el.currentTime || 0, el.duration || 0);
        }
      });
      el.addEventListener('play', () => {
        if (el === mediaEl) callbacks.onStateChange(true);
      });
      el.addEventListener('pause', () => {
        if (el === mediaEl) callbacks.onStateChange(false);
      });
      el.addEventListener('ended', () => {
        if (el === mediaEl) callbacks.onStateChange(false);
      });
      el.addEventListener('error', () => {
        if (el === mediaEl) callbacks.onError(el.error);
      });
    });

    if (sourceOrigin !== 'Stream') {
      connectMediaToAnalyser(mediaEl);
    }

    startVisualizer(canvasEl, isVideo);
    callbacks.onSourceReady({ isVideo, sourceOrigin });

    try {
      await mediaEl.play();
    } catch (error) {
      callbacks.onStateChange(false);
      callbacks.onError(error);
    }
  }

  function togglePlay() {
    if (!mediaEl) return false;
    ensureAudioContext();
    if (mediaEl.paused || mediaEl.ended) {
      mediaEl.play().catch(() => {});
      return true;
    }
    mediaEl.pause();
    return false;
  }

  function seekTo(seconds) {
    if (!mediaEl || !Number.isFinite(mediaEl.duration)) return;
    mediaEl.currentTime = Math.max(0, Math.min(mediaEl.duration, seconds));
  }

  function skipBy(deltaSeconds) {
    if (!mediaEl) return;
    const dur = Number.isFinite(mediaEl.duration) ? mediaEl.duration : 0;
    mediaEl.currentTime = Math.max(0, Math.min(dur || Infinity, (mediaEl.currentTime || 0) + deltaSeconds));
  }

  function setVolume(vol) {
    if (mediaEl) mediaEl.volume = Math.max(0, Math.min(1, vol));
  }

  function setMuted(muted) {
    if (mediaEl) mediaEl.muted = Boolean(muted);
  }

  function setPlaybackRate(rate) {
    if (mediaEl) mediaEl.playbackRate = rate;
  }

  function getSnapshot() {
    if (!mediaEl) return { currentTime: 0, duration: 0, isPlaying: false };
    return {
      currentTime: mediaEl.currentTime || 0,
      duration: Number.isFinite(mediaEl.duration) ? mediaEl.duration : 0,
      isPlaying: !mediaEl.paused && !mediaEl.ended,
    };
  }

  function setCallbacks(handlers) {
    Object.assign(callbacks, handlers);
  }

  return {
    loadAndPlay,
    togglePlay,
    seekTo,
    skipBy,
    setVolume,
    setMuted,
    setPlaybackRate,
    getSnapshot,
    setCallbacks,
  };
})();
