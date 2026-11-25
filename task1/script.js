// ---------- Data ----------
const images = [
  { id: 10,   title: "Forest Path",     category: "nature" },
  { id: 1015, title: "River Valley",    category: "nature" },
  { id: 1018, title: "Mountain Peaks",  category: "nature" },
  { id: 1039, title: "Waterfall",       category: "nature" },
  { id: 1025, title: "Sleepy Pug",      category: "animals" },
  { id: 1074, title: "Lion",            category: "animals" },
  { id: 237,  title: "Black Puppy",     category: "animals" },
  { id: 1003, title: "Deer",            category: "animals" },
  { id: 1011, title: "Boat Ride",       category: "people" },
  { id: 1012, title: "Quiet Moment",    category: "people" },
  { id: 64,   title: "Portrait",        category: "people" },
  { id: 65,   title: "Smile",           category: "people" },
].map(img => ({
  ...img,
  thumb: `https://picsum.photos/id/${img.id}/600/450`,
  full:  `https://picsum.photos/id/${img.id}/1400/1000`,
}));

// ---------- Elements ----------
const gallery  = document.getElementById("gallery");
const lightbox = document.getElementById("lightbox");
const lbImg    = document.getElementById("lbImg");
const lbCap    = document.getElementById("lbCaption");
const lbPrev   = document.getElementById("lbPrev");
const lbNext   = document.getElementById("lbNext");
const lbClose  = document.getElementById("lbClose");
const filterBtns = document.querySelectorAll(".filter-btn");

let visible = [...images]; // images in the current filter
let current = 0;           // index within `visible`

// ---------- Render gallery ----------
function render() {
  gallery.innerHTML = "";
  visible.forEach((img, i) => {
    const el = document.createElement("figure");
    el.className = "item";
    el.style.animationDelay = `${i * 60}ms`;
    el.tabIndex = 0;
    el.innerHTML = `
      <img src="${img.thumb}" alt="${img.title}" loading="lazy" />
      <figcaption class="overlay">
        <h3>${img.title}</h3>
        <span>${img.category}</span>
      </figcaption>`;
    el.addEventListener("click", () => openLightbox(i));
    el.addEventListener("keydown", e => { if (e.key === "Enter") openLightbox(i); });
    gallery.appendChild(el);
  });
}

// ---------- Filters ----------
filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const f = btn.dataset.filter;
    visible = f === "all" ? [...images] : images.filter(img => img.category === f);
    render();
  });
});

// ---------- Lightbox ----------
function showImage() {
  const img = visible[current];
  lbImg.classList.add("swap");
  setTimeout(() => {
    lbImg.src = img.full;
    lbImg.alt = img.title;
    lbCap.textContent = `${img.title}  •  ${current + 1} / ${visible.length}`;
    lbImg.onload = () => lbImg.classList.remove("swap");
  }, 150);
}

function openLightbox(index) {
  current = index;
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  showImage();
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function next() { current = (current + 1) % visible.length; showImage(); }
function prev() { current = (current - 1 + visible.length) % visible.length; showImage(); }

lbNext.addEventListener("click", next);
lbPrev.addEventListener("click", prev);
lbClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", e => { if (e.target === lightbox) closeLightbox(); });

// Keyboard navigation
document.addEventListener("keydown", e => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "ArrowRight") next();
  if (e.key === "ArrowLeft") prev();
  if (e.key === "Escape") closeLightbox();
});

// Touch swipe
let touchStartX = 0;
lightbox.addEventListener("touchstart", e => { touchStartX = e.changedTouches[0].screenX; });
lightbox.addEventListener("touchend", e => {
  const diff = e.changedTouches[0].screenX - touchStartX;
  if (Math.abs(diff) > 50) (diff < 0 ? next() : prev());
});

// ---------- Init ----------
render();
