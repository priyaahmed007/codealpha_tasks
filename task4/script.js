// ---------- Playlist ----------
// Demo tracks (royalty-free, need internet). Use "Add songs" to play your own files.
const tracks = [
  { title: "Sunrise Drive",  artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",  hue: 265 },
  { title: "Neon Nights",    artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",  hue: 330 },
  { title: "Ocean Breeze",   artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",  hue: 195 },
  { title: "Golden Hour",    artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",  hue: 28 },
  { title: "Midnight Echo",  artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3", hue: 150 },
];

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);
const audio = $("audio"), player = $("player");
const playBtn = $("play"), prevBtn = $("prev"), nextBtn = $("next");
const shuffleBtn = $("shuffle"), repeatBtn = $("repeat"), muteBtn = $("mute");
const volume = $("volume"), bar = $("bar"), barFill = $("barFill"), barKnob = $("barKnob");
const curEl = $("current"), durEl = $("duration");
const titleEl = $("title"), artistEl = $("artist"), artLetter = $("artLetter");
const listEl = $("playlist"), countEl = $("count"), fileInput = $("file");
const canvas = $("viz"), ctx = canvas.getContext("2d");

let index = 0;
let shuffle = false;
let repeat = "off"; // off | all | one
let lastVolume = 0.8;
let dragging = false;

audio.volume = 0.8;

// ---------- Helpers ----------
const fmt = (s) => {
  if (!isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};
const grad = (h) => `linear-gradient(135deg, hsl(${h} 85% 60%), hsl(${(h + 50) % 360} 85% 58%))`;
const setAccent = (h) => {
  const r = document.documentElement.style;
  r.setProperty("--accent", `hsl(${h} 85% 60%)`);
  r.setProperty("--accent2", `hsl(${(h + 50) % 360} 85% 58%)`);
};

// ---------- Render ----------
function renderList() {
  listEl.innerHTML = "";
  tracks.forEach((t, i) => {
    const li = document.createElement("li");
    li.className = i === index ? "active" : "";
    li.innerHTML = `
      <div class="thumb" style="background:${grad(t.hue)}">${t.title[0].toUpperCase()}
        <div class="eq"><i></i><i></i><i></i></div>
      </div>
      <div class="info"><b></b><small></small></div>
      <span class="dur">${t.duration ? fmt(t.duration) : ""}</span>
      <button class="remove" title="Remove" aria-label="Remove">×</button>`;
    li.querySelector("b").textContent = t.title;
    li.querySelector("small").textContent = t.artist;
    li.addEventListener("click", () => { load(i); play(); });
    li.querySelector(".remove").addEventListener("click", (e) => { e.stopPropagation(); removeTrack(i); });
    listEl.appendChild(li);
  });
  countEl.textContent = tracks.length;
}

function load(i) {
  if (!tracks.length) return;
  index = (i + tracks.length) % tracks.length;
  const t = tracks[index];
  audio.src = t.src;
  titleEl.textContent = t.title;
  artistEl.textContent = t.artist;
  artLetter.textContent = t.title[0].toUpperCase();
  document.title = `${t.title} · Wavely`;
  setAccent(t.hue);
  barFill.style.width = "0%";
  barKnob.style.left = "0%";
  curEl.textContent = "0:00";
  durEl.textContent = "0:00";
  [...listEl.children].forEach((li, n) => li.classList.toggle("active", n === index));
  const active = listEl.children[index];
  if (active) active.scrollIntoView({ block: "nearest", behavior: "smooth" });
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist });
  }
}

// ---------- Playback ----------
function play() {
  audio.play().catch(() => {});
}
function pause() { audio.pause(); }
function toggle() { audio.paused ? play() : pause(); }

function nextIndex(dir) {
  if (shuffle && tracks.length > 1) {
    let r;
    do { r = Math.floor(Math.random() * tracks.length); } while (r === index);
    return r;
  }
  return index + dir;
}
function next() { load(nextIndex(1)); play(); }
function prev() {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  load(nextIndex(-1)); play();
}

function removeTrack(i) {
  const wasCurrent = i === index;
  tracks.splice(i, 1);
  if (!tracks.length) {
    audio.removeAttribute("src"); audio.load();
    titleEl.textContent = "Add some songs"; artistEl.textContent = "—";
    player.classList.remove("playing"); renderList(); return;
  }
  if (i < index) index--;
  renderList();
  if (wasCurrent) { load(Math.min(i, tracks.length - 1)); }
}

audio.addEventListener("play", () => { player.classList.add("playing"); playBtn.setAttribute("aria-label", "Pause"); });
audio.addEventListener("pause", () => { player.classList.remove("playing"); playBtn.setAttribute("aria-label", "Play"); });
audio.addEventListener("loadedmetadata", () => {
  durEl.textContent = fmt(audio.duration);
  const t = tracks[index];
  if (t && !t.duration) {
    t.duration = audio.duration;
    const d = listEl.children[index]?.querySelector(".dur");
    if (d) d.textContent = fmt(audio.duration);
  }
});
audio.addEventListener("timeupdate", () => {
  if (dragging || !audio.duration) return;
  const p = (audio.currentTime / audio.duration) * 100;
  barFill.style.width = p + "%";
  barKnob.style.left = p + "%";
  curEl.textContent = fmt(audio.currentTime);
});
audio.addEventListener("ended", () => {
  if (repeat === "one") { audio.currentTime = 0; play(); }
  else if (repeat === "off" && index === tracks.length - 1 && !shuffle) { pause(); load(0); }
  else next();
});

// ---------- Seek ----------
function seekFrom(e) {
  const rect = bar.getBoundingClientRect();
  const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
  const p = Math.min(1, Math.max(0, x / rect.width));
  barFill.style.width = p * 100 + "%";
  barKnob.style.left = p * 100 + "%";
  if (audio.duration) {
    curEl.textContent = fmt(p * audio.duration);
    return p * audio.duration;
  }
}
bar.addEventListener("pointerdown", (e) => {
  dragging = true; bar.classList.add("drag");
  bar.setPointerCapture(e.pointerId);
  seekFrom(e);
});
bar.addEventListener("pointermove", (e) => { if (dragging) seekFrom(e); });
bar.addEventListener("pointerup", (e) => {
  if (!dragging) return;
  const t = seekFrom(e);
  if (t !== undefined) audio.currentTime = t;
  dragging = false; bar.classList.remove("drag");
});

// ---------- Buttons ----------
playBtn.onclick = toggle;
nextBtn.onclick = next;
prevBtn.onclick = prev;

shuffleBtn.onclick = () => { shuffle = !shuffle; shuffleBtn.classList.toggle("on", shuffle); };
repeatBtn.onclick = () => {
  repeat = repeat === "off" ? "all" : repeat === "all" ? "one" : "off";
  repeatBtn.classList.toggle("on", repeat !== "off");
  repeatBtn.classList.toggle("one", repeat === "one");
  repeatBtn.title = `Repeat: ${repeat}`;
};

function updateVolumeUI() {
  volume.style.setProperty("--v", audio.volume * 100 + "%");
  volume.value = audio.volume;
  player.classList.toggle("muted", audio.volume === 0);
}
volume.addEventListener("input", () => {
  audio.volume = +volume.value;
  if (audio.volume > 0) lastVolume = audio.volume;
  updateVolumeUI();
});
muteBtn.onclick = () => {
  audio.volume = audio.volume === 0 ? lastVolume : 0;
  updateVolumeUI();
};

// ---------- Add local files ----------
fileInput.addEventListener("change", () => {
  const files = [...fileInput.files];
  if (!files.length) return;
  const wasEmpty = tracks.length === 0;
  const firstNew = tracks.length;
  files.forEach((f, n) => {
    const name = f.name.replace(/\.[^.]+$/, "");
    const parts = name.split(" - ");
    tracks.push({
      title: parts.length > 1 ? parts.slice(1).join(" - ").trim() : name,
      artist: parts.length > 1 ? parts[0].trim() : "Local file",
      src: URL.createObjectURL(f),
      hue: Math.floor(Math.random() * 360),
      local: true,
    });
  });
  renderList();
  if (wasEmpty || audio.paused) { load(firstNew); play(); }
  fileInput.value = "";
});

// ---------- Keyboard ----------
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" && e.target.type !== "range") return;
  switch (e.code) {
    case "Space": e.preventDefault(); toggle(); break;
    case "ArrowRight": e.shiftKey ? (audio.currentTime += 10) : next(); break;
    case "ArrowLeft": e.shiftKey ? (audio.currentTime -= 10) : prev(); break;
    case "ArrowUp": e.preventDefault(); audio.volume = Math.min(1, audio.volume + 0.05); updateVolumeUI(); break;
    case "ArrowDown": e.preventDefault(); audio.volume = Math.max(0, audio.volume - 0.05); updateVolumeUI(); break;
    case "KeyM": muteBtn.click(); break;
    case "KeyS": shuffleBtn.click(); break;
    case "KeyR": repeatBtn.click(); break;
  }
});

if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", play);
  navigator.mediaSession.setActionHandler("pause", pause);
  navigator.mediaSession.setActionHandler("previoustrack", prev);
  navigator.mediaSession.setActionHandler("nexttrack", next);
}

// ---------- Visualizer ----------
// Real audio analysis for local files; smooth simulated bars for streamed demo tracks
// (remote files can't be analysed without CORS permission).
let actx, analyser, source, freq;
function setupAnalyser() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = actx.createAnalyser();
    analyser.fftSize = 128;
    source = actx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(actx.destination);
    freq = new Uint8Array(analyser.frequencyBinCount);
  } catch (e) { actx = null; }
}
audio.addEventListener("play", () => {
  if (tracks[index]?.local) { setupAnalyser(); actx && actx.state === "suspended" && actx.resume(); }
});

const BARS = 48;
const levels = new Array(BARS).fill(0);
let phase = 0;

function draw() {
  requestAnimationFrame(draw);
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const playing = !audio.paused;
  const useReal = analyser && tracks[index]?.local && playing;
  if (useReal) analyser.getByteFrequencyData(freq);
  phase += 0.06;

  const gap = 5, bw = (w - gap * (BARS - 1)) / BARS;
  const style = getComputedStyle(document.documentElement);
  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, style.getPropertyValue("--accent"));
  g.addColorStop(1, style.getPropertyValue("--accent2"));
  ctx.fillStyle = g;

  for (let i = 0; i < BARS; i++) {
    let target;
    if (useReal) {
      target = freq[Math.floor((i / BARS) * freq.length * 0.8)] / 255;
    } else if (playing) {
      target = 0.25 + 0.35 * Math.abs(Math.sin(phase + i * 0.35)) * (0.6 + 0.4 * Math.sin(phase * 0.7 + i)) + Math.random() * 0.12;
    } else {
      target = 0.04;
    }
    levels[i] += (target - levels[i]) * 0.22;
    const bh = Math.max(4, levels[i] * h);
    const x = i * (bw + gap), y = h - bh;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, bw / 2);
    ctx.fill();
  }
}

// ---------- Init ----------
renderList();
load(0);
updateVolumeUI();
draw();
