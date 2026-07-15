//DOM REFERENCES
const header        = document.getElementById('siteHeader');

const banner         = document.getElementById('banner');
const bannerImg      = document.getElementById('bannerImg');
const bannerText     = document.getElementById('bannerText');

const showingInfo    = document.getElementById('showingInfo');
const perPageSelect  = document.getElementById('perPageSelect');
const sortSelect     = document.getElementById('sortSelect');
const postsGrid      = document.getElementById('postsGrid');

const pageList       = document.getElementById('pageList');
const firstPageBtn   = document.getElementById('firstPageBtn');
const prevPageBtn    = document.getElementById('prevPageBtn');
const nextPageBtn    = document.getElementById('nextPageBtn');
const lastPageBtn    = document.getElementById('lastPageBtn');


/*DUMMY DATA
   Nanti kalau API sudah dipakai, generateDummyPosts() ini
   tinggal diganti fetch() ke:
   https://suitmedia-backend.suitdev.com/api/ideas*/
const TOTAL_DUMMY_ITEMS = 100;

const POST_TEMPLATES = [
  {
    title: "Kenali Tingkatan Influencers berdasarkan Jumlah Followers",
    imageSeed: "ideaA"
  },
  {
    title: "Jangan Asal Pilih Influencer, Berikut Cara Menyusun Strategi Influencer",
    imageSeed: "ideaB"
  }
];

function generateDummyPosts(total) {
  const posts = [];
  const baseDate = new Date('2026-09-05T00:00:00');

  for (let i = 0; i < total; i++) {
    const template = POST_TEMPLATES[Math.floor(i / 2) % POST_TEMPLATES.length];
    const date = new Date(baseDate);
    date.setDate(date.getDate() - i);

    posts.push({
      id: i + 1,
      title: template.title,
      imageSeed: template.imageSeed,
      published_at: date.toISOString()
    });
  }

  return posts;
}

const allPosts = generateDummyPosts(TOTAL_DUMMY_ITEMS);


//STATE <-> URL
const VALID_PER_PAGE = [10, 20, 50];
const VALID_SORT = ['-published_at', 'published_at'];

const DEFAULT_STATE = {
  page: 1,
  perPage: 10,
  sort: '-published_at'
};

function getStateFromURL() {
  const params = new URLSearchParams(window.location.search);

  const page = parseInt(params.get('page'), 10);
  const perPage = parseInt(params.get('perPage'), 10);
  const sort = params.get('sort');

  return {
    page: Number.isInteger(page) && page > 0 ? page : DEFAULT_STATE.page,
    perPage: VALID_PER_PAGE.includes(perPage) ? perPage : DEFAULT_STATE.perPage,
    sort: VALID_SORT.includes(sort) ? sort : DEFAULT_STATE.sort
  };
}

function syncStateToURL() {
  const params = new URLSearchParams();
  params.set('page', state.page);
  params.set('perPage', state.perPage);
  params.set('sort', state.sort);

  const newURL = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(state, '', newURL);
}

let state = getStateFromURL();
let totalPages = 1;


//SORT & PAGINATION (helper murni, tidak sentuh DOM)
function sortPosts(posts, sortOrder) {
  const sorted = [...posts];

  sorted.sort((a, b) => {
    const timeA = new Date(a.published_at).getTime();
    const timeB = new Date(b.published_at).getTime();
    return sortOrder === '-published_at' ? timeB - timeA : timeA - timeB;
  });

  return sorted;
}

function paginatePosts(posts, page, perPage) {
  const start = (page - 1) * perPage;
  return posts.slice(start, start + perPage);
}

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function formatDateID(date) {
  return `${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}


//RENDER
function renderPosts(items) {
  postsGrid.innerHTML = '';

  if (items.length === 0) {
    postsGrid.innerHTML =
      '<p style="grid-column:1/-1;text-align:center;color:var(--color-text-muted);">Belum ada post untuk ditampilkan.</p>';
    return;
  }

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const dateObj = new Date(item.published_at);
    const card = document.createElement('article');
    card.className = 'post-card';

    const thumb = document.createElement('div');
    thumb.className = 'post-thumb';
    const img = document.createElement('img');
    img.src = `https://picsum.photos/seed/${item.imageSeed}${item.id}/400/300`;
    img.alt = item.title;
    img.loading = 'lazy';
    thumb.appendChild(img);

    const body = document.createElement('div');
    body.className = 'post-body';

    const timeEl = document.createElement('time');
    timeEl.className = 'post-date';
    timeEl.dateTime = dateObj.toISOString().slice(0, 10);
    timeEl.textContent = formatDateID(dateObj);

    const titleEl = document.createElement('h3');
    titleEl.className = 'post-title';
    titleEl.textContent = item.title;

    titleEl.style.color = '#222';
    titleEl.style.fontSize = '1rem';
    titleEl.style.position = 'relative';
    titleEl.style.zIndex = '2';
    titleEl.style.marginTop = '8px';

    body.appendChild(timeEl);
    body.appendChild(titleEl);

    card.appendChild(thumb);
    card.appendChild(body);

    fragment.appendChild(card);
  });

  postsGrid.appendChild(fragment);
}

function updateShowingInfo(totalItems) {
  if (totalItems === 0) {
    showingInfo.textContent = 'Showing 0 of 0';
    return;
  }

  const start = (state.page - 1) * state.perPage + 1;
  const end = Math.min(state.page * state.perPage, totalItems);
  showingInfo.textContent = `Showing ${start} - ${end} of ${totalItems}`;
}

function getPageNumbers(current, total) {
  const delta = 2;
  const range = [];
  const withDots = [];
  let last;

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      range.push(i);
    }
  }

  range.forEach((i) => {
    if (last) {
      if (i - last === 2) {
        withDots.push(last + 1);
      } else if (i - last > 1) {
        withDots.push('...');
      }
    }
    withDots.push(i);
    last = i;
  });

  return withDots;
}

function renderPagination() {
  pageList.innerHTML = '';

  getPageNumbers(state.page, totalPages).forEach((p) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'page-btn';

    if (p === '...') {
      btn.textContent = '…';
      btn.disabled = true;
    } else {
      btn.textContent = p;
      if (p === state.page) {
        btn.classList.add('is-active');
        btn.setAttribute('aria-current', 'page');
      }
      btn.addEventListener('click', () => goToPage(p));
    }

    li.appendChild(btn);
    pageList.appendChild(li);
  });

  firstPageBtn.disabled = state.page === 1;
  prevPageBtn.disabled = state.page === 1;
  nextPageBtn.disabled = state.page === totalPages;
  lastPageBtn.disabled = state.page === totalPages;
}


//MAIN UPDATE
function update() {
  const sorted = sortPosts(allPosts, state.sort);
  const totalItems = sorted.length;

  totalPages = Math.max(1, Math.ceil(totalItems / state.perPage));
  state.page = Math.min(Math.max(1, state.page), totalPages);

  const pageItems = paginatePosts(sorted, state.page, state.perPage);

  console.log(pageItems);
  renderPosts(pageItems);
  renderPagination();
  updateShowingInfo(totalItems);
  syncStateToURL();
}

function goToPage(page) {
  const target = Math.min(Math.max(1, page), totalPages);
  if (target === state.page) return;

  state.page = target;
  update();
  scrollToListTop();
}

function scrollToListTop() {
  const toolbar = document.querySelector('.list-toolbar');
  if (!toolbar) return;

  const offset = header.offsetHeight + 16;
  const targetY = toolbar.getBoundingClientRect().top + window.scrollY - offset;

  window.scrollTo({ top: targetY, behavior: 'smooth' });
}


//EVENT BINDING — kontrol sort & per-page
perPageSelect.addEventListener('change', (e) => {
  state.perPage = parseInt(e.target.value, 10);
  state.page = 1;
  update();
});

sortSelect.addEventListener('change', (e) => {
  state.sort = e.target.value;
  state.page = 1;
  update();
});

firstPageBtn.addEventListener('click', () => goToPage(1));
prevPageBtn.addEventListener('click', () => goToPage(state.page - 1));
nextPageBtn.addEventListener('click', () => goToPage(state.page + 1));
lastPageBtn.addEventListener('click', () => goToPage(totalPages));


//HEADER SCROLL + BANNER PARALLAX
let lastScrollY = window.scrollY;
let scrollTicking = false;
const SCROLL_THRESHOLD = 6;

function handleHeaderOnScroll(currentScrollY) {
  if (currentScrollY <= 10) {
    header.classList.remove('is-hidden', 'is-transparent');
    return;
  }

  const delta = currentScrollY - lastScrollY;

  if (delta > SCROLL_THRESHOLD) {
    header.classList.add('is-hidden');
  } else if (delta < -SCROLL_THRESHOLD) {
    header.classList.remove('is-hidden');
    header.classList.add('is-transparent');
  }
}

function handleBannerParallax(currentScrollY) {
  const rect = banner.getBoundingClientRect();

  if (rect.bottom < 0 || rect.top > window.innerHeight) return;

  bannerImg.style.transform = `translateY(${currentScrollY * 0.3}px)`;
  bannerText.style.transform = `translateY(${currentScrollY * 0.15}px)`;
}


//SCROLL LISTENER
function onScroll() {
  const currentScrollY = window.scrollY;

  handleHeaderOnScroll(currentScrollY);
  handleBannerParallax(currentScrollY);

  lastScrollY = currentScrollY;
  scrollTicking = false;
}

window.addEventListener('scroll', () => {
  if (!scrollTicking) {
    window.requestAnimationFrame(onScroll);
    scrollTicking = true;
  }
}, { passive: true });


//INIT
function init() {
  perPageSelect.value = state.perPage;
  sortSelect.value = state.sort;
  update();
}

init();