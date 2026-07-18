// ================================================================
//  RODINA STORE - APPLICATION LOGIC
//  منطق التطبيق الرئيسي
// ================================================================

// ================================================================
//  STATE
// ================================================================
let allBooks = BOOKS;
let filteredBooks = [...allBooks];
let currentFilter = 'all';
let currentBookId = null;
let wishlist = JSON.parse(localStorage.getItem('rodina_wishlist')) || [];
let currentLang = 'ar';
let currentView = 'grid';
let currentSort = 'popular';
let isListening = false;

// ================================================================
//  DOM REFS
// ================================================================
const grid = document.getElementById('booksGrid');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const voiceBtn = document.getElementById('voiceBtn');
const suggestions = document.getElementById('searchSuggestions');
const noResults = document.getElementById('noResults');
const modal = document.getElementById('pdfModal');
const closeModalBtn = document.getElementById('closeModal');
const modalTitle = document.getElementById('modalTitle');
const modalAuthor = document.getElementById('modalAuthor');
const modalCategory = document.getElementById('modalCategory');
const modalDesc = document.getElementById('modalDesc');
const modalStars = document.getElementById('modalStars');
const modalRatingText = document.getElementById('modalRatingText');
const modalPdfLink = document.getElementById('modalPdfLink');
const modalReadBtn = document.getElementById('modalReadBtn');
const modalWishlistBtn = document.getElementById('modalWishlistBtn');
const pdfViewer = document.getElementById('pdfViewer');
const pdfFrame = document.getElementById('pdfFrame');
const totalBooksStat = document.getElementById('totalBooksStat');
const totalAuthorsStat = document.getElementById('totalAuthorsStat');
const totalCatsStat = document.getElementById('totalCatsStat');
const totalDownloadsStat = document.getElementById('totalDownloadsStat');
const totalReadersStat = document.getElementById('totalReadersStat');
const booksCount = document.getElementById('booksCount');
const sectionTitle = document.getElementById('sectionTitle');
const wishlistCount = document.getElementById('wishlistCount');
const heroDesc = document.getElementById('heroDesc');
const heroBadgeText = document.getElementById('heroBadgeText');
const themeToggle = document.getElementById('themeToggle');
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');
const langToggle = document.getElementById('langToggle');

// ================================================================
//  i18n HELPER
// ================================================================
function t(key) {
    return TRANSLATIONS[currentLang]?.[key] || TRANSLATIONS['ar'][key] || key;
}

function updateI18n() {
    // Update all elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const text = t(key);
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
            el.placeholder = text;
        } else {
            el.textContent = text;
        }
    });
    
    // Update placeholder for search input specifically
    searchInput.placeholder = t('search_placeholder');
}

// ================================================================
//  RENDER BOOKS
// ================================================================
function renderBooks(books) {
    if (!books || books.length === 0) {
        grid.innerHTML = '';
        noResults.style.display = 'block';
        document.querySelector('#noResults h3').textContent = t('no_results');
        document.querySelector('#noResults p').textContent = t('no_results_desc');
        booksCount.textContent = '0 ' + t('books');
        return;
    }
    noResults.style.display = 'none';

    // Sort
    let sorted = [...books];
    if (currentSort === 'popular') {
        sorted.sort((a, b) => b.readers - a.readers);
    } else if (currentSort === 'new') {
        sorted.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (currentSort === 'rating') {
        sorted.sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating));
    }

    grid.className = 'books-grid' + (currentView === 'list' ? ' list-view' : '');

    grid.innerHTML = sorted.map((book, i) => {
        const inWishlist = wishlist.includes(book.id);
        const stars = '★'.repeat(Math.floor(book.rating)) + '☆'.repeat(5 - Math.floor(book.rating));
        const progress = book.readProgress || 0;

        return `
            <div class="book-card" style="animation-delay: ${(i % 15) * 0.03}s">
                <button class="wishlist-btn ${inWishlist ? 'active' : ''}" 
                        onclick="toggleWishlist(${book.id}); event.stopPropagation();">
                    <i class="fas fa-heart"></i>
                </button>
                <div class="read-progress">
                    <div class="progress-bar" style="width: ${progress}%;"></div>
                </div>
                <div class="book-cover" style="background: linear-gradient(135deg, ${book.color || '#4a2a6a'}, ${book.color ? book.color + 'dd' : '#2a1a4a'});">
                    <div class="cover-icon"><i class="fas fa-book"></i></div>
                    <div class="cover-title">${book.title}</div>
                    <div class="cover-author">${book.author}</div>
                    <span class="cover-badge">${book.category}</span>
                    <span class="pdf-badge"><i class="fas fa-file-pdf"></i> PDF</span>
                    <span class="download-count"><i class="fas fa-download"></i> ${book.downloads.toLocaleString()}</span>
                    <span class="cover-rating"><i class="fas fa-star"></i> ${book.rating}</span>
                </div>
                <div class="book-info">
                    <h3>${book.title}</h3>
                    <div class="info-author">✍️ ${book.author}</div>
                    <div class="info-meta">
                        <span class="stars">${stars}</span>
                        <span class="meta-text">(${book.rating}) · ${book.readers.toLocaleString()} ${t('reading')}</span>
                        <span class="category-tag">${book.category}</span>
                    </div>
                    <div class="info-desc">${book.description || 'No description'}</div>
                    <div class="book-actions">
                        <button class="btn-download" onclick="openBook(${book.id})">
                            <i class="fas fa-file-pdf"></i> ${t('download_pdf')}
                        </button>
                        <button class="btn-share" onclick="shareBook(${book.id})">
                            <i class="fas fa-share-alt"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    booksCount.textContent = sorted.length + ' ' + t('books');
}

// ================================================================
//  OPEN BOOK
// ================================================================
function openBook(bookId) {
    const book = allBooks.find(b => b.id === bookId);
    if (!book) {
        showToast('⚠️ ' + (currentLang === 'ar' ? 'الكتاب غير موجود' : 'Book not found'), 'error');
        return;
    }

    currentBookId = bookId;
    modalTitle.textContent = book.title;
    modalAuthor.textContent = '✍️ ' + book.author;
    modalCategory.textContent = '📌 ' + book.category;

    const stars = '★'.repeat(Math.floor(book.rating)) + '☆'.repeat(5 - Math.floor(book.rating));
    modalStars.textContent = stars;
    modalRatingText.textContent = `(${book.rating}) · ${book.downloads.toLocaleString()} downloads · ${book.readers.toLocaleString()} ${t('reading')}`;

    modalDesc.textContent = book.description || 'No description';
    modalPdfLink.href = book.pdfLink || '#';

    const inWishlist = wishlist.includes(book.id);
    modalWishlistBtn.classList.toggle('active', inWishlist);
    modalWishlistBtn.querySelector('span').textContent = inWishlist ? '❤️ ' + t('wishlist') : '🤍 ' + t('wishlist');

    modalWishlistBtn.onclick = function() {
        toggleWishlist(book.id);
        const updated = wishlist.includes(book.id);
        this.classList.toggle('active', updated);
        this.querySelector('span').textContent = updated ? '❤️ ' + t('wishlist') : '🤍 ' + t('wishlist');
    };

    pdfViewer.classList.remove('show');
    pdfFrame.src = '';

    modalReadBtn.onclick = function() {
        if (book.pdfLink && book.pdfLink !== '#') {
            pdfViewer.classList.add('show');
            pdfFrame.src = book.pdfLink;
            showToast('📖 ' + t('loading_preview'));
        } else {
            showToast('⚠️ ' + t('book_not_available'), 'error');
        }
    };

    // Update stats
    book.readers += 1;
    updateStats();

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modal.classList.remove('show');
    pdfViewer.classList.remove('show');
    pdfFrame.src = '';
    document.body.style.overflow = 'auto';
}

// ================================================================
//  WISHLIST
// ================================================================
function toggleWishlist(bookId) {
    const index = wishlist.indexOf(bookId);
    if (index > -1) {
        wishlist.splice(index, 1);
        showToast('📚 ' + t('removed_from_wishlist'));
    } else {
        wishlist.push(bookId);
        showToast('❤️ ' + t('added_to_wishlist'));
    }
    localStorage.setItem('rodina_wishlist', JSON.stringify(wishlist));
    wishlistCount.textContent = wishlist.length;
    renderBooks(filteredBooks);
}

// ================================================================
//  SHARE
// ================================================================
function shareBook(bookId) {
    const book = allBooks.find(b => b.id === bookId);
    if (!book) return;
    const text = `📚 ${book.title} - ${book.author}`;
    if (navigator.share) {
        navigator.share({ title: book.title, text, url: window.location.href }).catch(() => {});
    } else {
        navigator.clipboard.writeText(text + '\n' + window.location.href).then(() => {
            showToast('📋 ' + t('copied'));
        }).catch(() => {
            alert(text + '\n' + window.location.href);
        });
    }
}

function shareCurrent(platform) {
    const book = allBooks.find(b => b.id === currentBookId);
    if (!book) return;
    const text = `📚 ${book.title} - ${book.author}`;
    const url = window.location.href;

    switch (platform) {
        case 'facebook':
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
                '_blank');
            break;
        case 'twitter':
            window.open(
                `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
                '_blank');
            break;
        case 'whatsapp':
            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text + '\n' + url)}`, '_blank');
            break;
        case 'telegram':
            window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
                '_blank');
            break;
        case 'copy':
            navigator.clipboard.writeText(text + '\n' + url).then(() => {
                showToast('📋 ' + t('copied'));
            }).catch(() => {
                alert(text + '\n' + url);
            });
            break;
    }
}

// ================================================================
//  SEARCH WITH SUGGESTIONS
// ================================================================
function searchBooks() {
    const query = searchInput.value.trim().toLowerCase();
    if (query === '') {
        applyFilter(currentFilter);
        suggestions.classList.remove('show');
        return;
    }

    const results = allBooks.filter(b =>
        b.title.toLowerCase().includes(query) ||
        b.author.toLowerCase().includes(query) ||
        b.category.includes(query)
    );

    // Show suggestions
    if (results.length > 0 && query.length > 1) {
        suggestions.innerHTML = results.slice(0, 8).map(b =>
            `<div class="suggestion-item" onclick="searchInput.value='${b.title}'; searchBooks();">
                <i class="fas fa-book"></i> ${b.title} - ${b.author}
            </div>`
        ).join('');
        suggestions.classList.add('show');
    } else {
        suggestions.classList.remove('show');
    }

    filteredBooks = results;
    renderBooks(filteredBooks);
    updateStats();
}

// ================================================================
//  VOICE SEARCH
// ================================================================
function initVoiceSearch() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        voiceBtn.style.display = 'none';
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    const langMap = { ar: 'ar-EG', en: 'en-US', fr: 'fr-FR' };
    recognition.lang = langMap[currentLang] || 'ar-EG';
    recognition.continuous = false;
    recognition.interimResults = true;

    voiceBtn.addEventListener('click', () => {
        if (isListening) {
            recognition.stop();
            return;
        }
        recognition.lang = langMap[currentLang] || 'ar-EG';
        recognition.start();
        isListening = true;
        voiceBtn.classList.add('active');
        voiceBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        showToast('🎤 ' + (currentLang === 'ar' ? 'استمع... تحدث الآن' : 'Listening... Speak now'));
    });

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        searchInput.value = transcript;
        if (event.results[0].isFinal) {
            searchBooks();
            recognition.stop();
        }
    };

    recognition.onend = () => {
        isListening = false;
        voiceBtn.classList.remove('active');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
    };

    recognition.onerror = () => {
        isListening = false;
        voiceBtn.classList.remove('active');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        showToast('⚠️ ' + (currentLang === 'ar' ? 'لم يتم التعرف على الصوت' : 'Voice not recognized'), 'error');
    };
}

// ================================================================
//  FILTER
// ================================================================
function applyFilter(filter, element) {
    currentFilter = filter;

    document.querySelectorAll('.nav-links a').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.cat-item').forEach(el => el.classList.remove('active'));

    if (element) {
        element.classList.add('active');
    } else {
        const target = document.querySelector(`.nav-links a[data-filter="${filter}"]`);
        if (target) target.classList.add('active');
        const catTarget = document.querySelector(`.cat-item[data-cat="${filter}"]`);
        if (catTarget) catTarget.classList.add('active');
    }

    if (filter === 'all') {
        filteredBooks = [...allBooks];
        sectionTitle.textContent = t('all_books');
    } else if (filter === 'wishlist') {
        filteredBooks = allBooks.filter(b => wishlist.includes(b.id));
        sectionTitle.textContent = t('wishlist');
    } else {
        filteredBooks = allBooks.filter(b => b.category === filter);
        sectionTitle.textContent = filter;
    }

    renderBooks(filteredBooks);
    updateStats();
    navLinks.classList.remove('open');
    suggestions.classList.remove('show');
}

// ================================================================
//  SORT
// ================================================================
function setSort(sort) {
    currentSort = sort;
    document.querySelectorAll('.header-actions button').forEach(el => el.classList.remove('active'));
    const btn = document.getElementById('sort' + sort.charAt(0).toUpperCase() + sort.slice(1));
    if (btn) btn.classList.add('active');
    renderBooks(filteredBooks);
}

// ================================================================
//  STATS
// ================================================================
function updateStats() {
    const uniqueAuthors = new Set(filteredBooks.map(b => b.author));
    const uniqueCats = new Set(filteredBooks.map(b => b.category));
    const totalDownloads = filteredBooks.reduce((sum, b) => sum + b.downloads, 0);
    const totalReaders = filteredBooks.reduce((sum, b) => sum + b.readers, 0);

    totalBooksStat.textContent = filteredBooks.length;
    totalAuthorsStat.textContent = uniqueAuthors.size;
    totalCatsStat.textContent = uniqueCats.size;
    totalDownloadsStat.textContent = totalDownloads.toLocaleString();
    totalReadersStat.textContent = totalReaders.toLocaleString();
    wishlistCount.textContent = wishlist.length;
}

// ================================================================
//  TOAST
// ================================================================
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    toastMessage.textContent = message;
    toast.className = 'toast' + (type === 'error' ? ' error' : '') + (type === 'warning' ? ' warning' : '');
    toast.classList.add('show');

    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3500);
}

// ================================================================
//  LANGUAGE TOGGLE - 3 Languages
// ================================================================
function toggleLanguage(lang) {
    if (lang) {
        currentLang = lang;
    } else {
        const langs = ['ar', 'en', 'fr'];
        const idx = langs.indexOf(currentLang);
        currentLang = langs[(idx + 1) % langs.length];
    }

    document.querySelectorAll('.hero-controls .toggle-group:first-child button').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-lang') === currentLang);
    });

    // Update RTL/LTR
    document.body.dir = currentLang === 'ar' ? 'rtl' : 'ltr';

    // Update i18n
    updateI18n();
    
    // Update specific elements
    heroBadgeText.textContent = t('hero_badge');
    heroDesc.textContent = t('hero_desc');
    sectionTitle.textContent = t('all_books');
    searchInput.placeholder = t('search_placeholder');

    // Update sort buttons
    document.getElementById('sortPopular').title = t('sort_popular');
    document.getElementById('sortNew').title = t('sort_new');
    document.getElementById('sortRating').title = t('sort_rating');

    // Update modal buttons
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (el.tagName === 'BUTTON' || el.tagName === 'A') {
            const span = el.querySelector('span');
            if (span) span.textContent = t(key);
        }
    });

    renderBooks(filteredBooks);
    updateStats();
}

// ================================================================
//  VIEW TOGGLE
// ================================================================
function setView(view) {
    currentView = view;
    document.querySelectorAll('.hero-controls .toggle-group:last-child button').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-view') === view);
    });
    renderBooks(filteredBooks);
}

// ================================================================
//  THEME TOGGLE
// ================================================================
function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    if (current === 'dark') {
        document.documentElement.removeAttribute('data-theme');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
    localStorage.setItem('rodina_theme', current === 'dark' ? 'light' : 'dark');
}

// ================================================================
//  LOADER
// ================================================================
function hideLoader() {
    setTimeout(() => {
        document.getElementById('loader').classList.add('hidden');
    }, 1000);
}

// ================================================================
//  EVENTS & INIT
// ================================================================

// Modal
closeModalBtn.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// Search
searchBtn.addEventListener('click', searchBooks);
searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') searchBooks();
    else searchBooks();
});
document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
        suggestions.classList.remove('show');
    }
});

// Theme
themeToggle.addEventListener('click', toggleTheme);

// Language
langToggle.addEventListener('click', () => toggleLanguage());
document.querySelectorAll('.hero-controls .toggle-group:first-child button').forEach(el => {
    el.addEventListener('click', () => {
        const lang = el.getAttribute('data-lang');
        if (lang !== currentLang) toggleLanguage(lang);
    });
});

// View
document.querySelectorAll('.hero-controls .toggle-group:last-child button').forEach(el => {
    el.addEventListener('click', () => {
        const view = el.getAttribute('data-view');
        if (view !== currentView) setView(view);
    });
});

// Sort buttons
document.getElementById('sortPopular').addEventListener('click', () => setSort('popular'));
document.getElementById('sortNew').addEventListener('click', () => setSort('new'));
document.getElementById('sortRating').addEventListener('click', () => setSort('rating'));

// Menu toggle
menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
});

// Navigation links
document.querySelectorAll('.nav-links a').forEach(el => {
    el.addEventListener('click', (e) => {
        e.preventDefault();
        const filter = el.getAttribute('data-filter');
        applyFilter(filter, el);
    });
});

// Category items
document.querySelectorAll('.cat-item').forEach(el => {
    el.addEventListener('click', () => {
        const filter = el.getAttribute('data-cat');
        applyFilter(filter, el);
    });
});

// Footer links
document.querySelectorAll('.footer-col a[data-filter]').forEach(el => {
    el.addEventListener('click', (e) => {
        e.preventDefault();
        const filter = el.getAttribute('data-filter');
        applyFilter(filter);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
});

// Wishlist toggle button
document.getElementById('wishlistToggle').addEventListener('click', () => {
    applyFilter('wishlist');
    document.querySelector('.cat-item[data-cat="all"]')?.classList.remove('active');
    document.querySelector('.nav-links a.active')?.classList.remove('active');
});

// ================================================================
//  INIT
// ================================================================

// Restore theme
const savedTheme = localStorage.getItem('rodina_theme');
if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
}

// Restore language
const savedLang = localStorage.getItem('rodina_lang') || 'ar';
if (savedLang !== 'ar') {
    toggleLanguage(savedLang);
}

wishlistCount.textContent = wishlist.length;

initVoiceSearch();
updateI18n();
renderBooks(allBooks);
updateStats();
hideLoader();

console.log('🌍 Rodina Store - Ultimate World Edition');
console.log('📚 Total Books: ' + allBooks.length);
console.log('❤️ Wishlist: ' + wishlist.length + ' books');
console.log('🌐 Language: ' + currentLang.toUpperCase());
console.log('🎤 Voice search: ' + ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window));
console.log('📊 Categories: ' + new Set(allBooks.map(b => b.category)).size);