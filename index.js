document.addEventListener('DOMContentLoaded', () => {
  const animeEl = document.getElementById("anime-list");
  const searchEl = document.getElementById("search-input");
  const submitBtn = document.querySelector('.input__wrapper button') || document.querySelector('button[type="submit"]');

  if (!animeEl || !searchEl) {
    console.warn('Required DOM elements not found: anime-list or search-input');
    return;
  }

  // Check for search query in URL params (e.g., from home.html)
  const urlParams = new URLSearchParams(window.location.search);
  const initialSearch = urlParams.get('search');
  if (initialSearch) {
    searchEl.value = initialSearch; // populate the input
  }

  // paging & sort state
  let allResults = [];
  let currentIndex = 0;
  const PAGE_SIZE = 8;
  let currentSort = 'none'; // 'none' | 'az'
  let sortSelect = null;

  // create load-more button and place after anime list
  const loadMoreBtn = document.createElement('button');
  loadMoreBtn.className = 'load-more-btn';
  loadMoreBtn.textContent = 'Load more';
  loadMoreBtn.style.display = 'none';
  loadMoreBtn.addEventListener('click', (e) => { e.preventDefault(); renderNext(); });
  animeEl.insertAdjacentElement('afterend', loadMoreBtn);

  // add sort select next to the search input (hidden until search)
  const inputWrapper = document.querySelector('.input__wrapper');
  if (inputWrapper) {
    sortSelect = document.createElement('select');
    sortSelect.className = 'sort-select';
    sortSelect.innerHTML = '<option value="none">Sort: Default</option><option value="az">A → Z</option>';
    sortSelect.style.display = 'none';
    const btn = inputWrapper.querySelector('button');
    inputWrapper.insertBefore(sortSelect, btn);
    sortSelect.addEventListener('change', () => {
      currentSort = sortSelect.value;
      if (allResults && allResults.length) {
        sortAllResults();
        currentIndex = 0;
        animeEl.innerHTML = '';
        renderNext();
      }
    });
  }

  // If there's an initial search from URL, perform it
  if (initialSearch) {
    performSearch(initialSearch);
  }

  async function performSearch(searchString) {
    if (!searchString) {
      animeEl.innerHTML = '<p>Please enter a search term.</p>';
      loadMoreBtn.style.display = 'none';
      if (sortSelect) sortSelect.style.display = 'none';
      return;
    }

    try {
      const res = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(searchString)}`);
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = await res.json();
      console.log(data);

      if (!data.data || data.data.length === 0) {
        animeEl.innerHTML = `<p>No results found for "${escapeHtml(searchString)}".</p>`;
        loadMoreBtn.style.display = 'none';
        return;
      }

      allResults = data.data;
      if (currentSort !== 'none') sortAllResults();
      currentIndex = 0;
      animeEl.innerHTML = '';
      // show sort control now that we have results
      if (sortSelect) sortSelect.style.display = 'inline-block';
      renderNext();
    } catch (err) {
      console.error(err);
      animeEl.innerHTML = `<p>Error: ${err.message || err}</p>`;
      loadMoreBtn.style.display = 'none';
    }
  }

  function renderNext() {
    const next = allResults.slice(currentIndex, currentIndex + PAGE_SIZE);
    if (!next || next.length === 0) {
      loadMoreBtn.style.display = 'none';
      return;
    }

    const cards = next.map(item => {
      item.synopsis = truncateText(item.synopsis || 'No synopsis available.', 200);
      return generateAnimeCard(item);
    }).join('');

    if (currentIndex === 0) animeEl.innerHTML = cards; else animeEl.insertAdjacentHTML('beforeend', cards);

    currentIndex += next.length;

    if (currentIndex < allResults.length) loadMoreBtn.style.display = 'inline-block'; else loadMoreBtn.style.display = 'none';
  }

  function sortAllResults() {
    if (!allResults || !allResults.length) return;
    if (currentSort === 'az') {
      allResults.sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' }));
    }
  }

  // attach handlers: button click and Enter key on input
  if (submitBtn) {
    submitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      performSearch(searchEl.value.trim());
    });
  }

  searchEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      performSearch(searchEl.value.trim());
    }
  });

  function generateAnimeCard(anime) {
    return `
      <div class="anime-card">
        <div class="anime-image">
          <img src="${anime.images?.jpg?.large_image_url || ''}" class="anime-img" alt="${escapeHtml(anime.title || 'Anime')}">
        </div>
        <div class="anime-details">
          <h3 class="anime-title">${escapeHtml(anime.title || '')}</h3>
          <span class="anime-type">${escapeHtml(anime.type || '')}</span>
          <p class="anime-description">${escapeHtml(anime.synopsis || '')}</p>
          <p class="anime-rating">${escapeHtml(anime.rating || 'N/A')}</p>
          <p class="anime-year">${escapeHtml(anime.year ? anime.year.toString() : 'N/A')}</p>
        </div>
      </div>
    `;
  }

  function truncateText(text, maxLength) {
    if (!text) return '';
    return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
});