// --- 1. INITIALIZATION & GLOBAL STATE ---
let currentProduct = null;
window.currentCategory    = 'All';
window.currentSubcategory = null;

// Escape user-supplied text before inserting into innerHTML, to prevent
// stored XSS via product name/location/description fields set by sellers.
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
}

// Returns a product's specs as a { lowercasekey: value } object.
// Prefers the structured `specs` jsonb column (new listings). Falls back to
// parsing the old "--- Specs ---" / "--- Job Details ---" / "--- Service
// Details ---" free-text block for listings created before that column
// existed, so old listings keep displaying correctly without a data migration.
function getProductSpecs(p) {
    if (p.specs && typeof p.specs === 'object' && Object.keys(p.specs).length) {
        const out = {};
        Object.entries(p.specs).forEach(([k, v]) => { out[String(k).trim().toLowerCase()] = v; });
        return out;
    }
    const desc = p.description || '';
    const block = desc.split('--- Job Details ---')[1]
               || desc.split('--- Service Details ---')[1]
               || desc.split('--- Specs ---')[1]
               || '';
    const specs = {};
    block.split('\n').forEach(l => {
        const m = l.match(/^[-\s]*([^:]+):\s*(.+)$/);
        if (m) specs[m[1].trim().toLowerCase()] = m[2].trim();
    });
    return specs;
}

// Escape text embedded inside a single-quoted JS string within an inline
// onclick="..." attribute — HTML-escaping alone isn't enough there since
// entities decode back before the browser parses the attribute as JS.
function escapeJsAttr(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '&quot;')
        .replace(/\n/g, '\\n')
        .replace(/</g, '\\x3C');
}

// Lightweight, privacy-minimal "unique visitor" tracking for the admin
// dashboard's Site Reach number. Each browser gets a random ID stored in
// localStorage on first visit; we log one row per page load tagged with
// that ID. No cookies, no fingerprinting, no personal data collected.
function logSiteVisit() {
    try {
        if (typeof _supabase === 'undefined') return;
        const KEY = 'wg_visitor_id';
        let visitorId = localStorage.getItem(KEY);
        if (!visitorId) {
            visitorId = (crypto.randomUUID ? crypto.randomUUID() : 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2));
            localStorage.setItem(KEY, visitorId);
        }
        _supabase.from('site_visits').insert([{
            visitor_id: visitorId,
            page: location.pathname,
            referrer: document.referrer || null,
            user_agent: navigator.userAgent
        }]).then(() => {}).catch(() => {});
    } catch (e) {
        // Never let analytics break the page
    }
}

// Brand-new accounts (created in the last 10 minutes) that have no "signup_source" yet get tagged with the
// site they are on. Old accounts are never re-tagged.
async function tagSignupSource(source) {
    try {
        const { data } = await _supabase.auth.getUser();
        const u = data && data.user;
        if (!u || (u.user_metadata && u.user_metadata.signup_source)) return;
        if (Date.now() - new Date(u.created_at).getTime() > 10 * 60 * 1000) return;
        await _supabase.auth.updateUser({ data: { signup_source: source } });
    } catch (e) {}
}

document.addEventListener('DOMContentLoaded', async () => {
    console.log("🚀 WanaGebya System Initializing...");
    logSiteVisit(); // fire-and-forget, never blocks page load
    tagSignupSource('market'); // marks brand-new accounts (e.g. Google sign-ups) with where they registered
    await window.updateUIForUser();
    window.updateCartBadge();
    window.fetchProducts();
    window.loadSponsor();
    window.initGoogleOneTap(); // fire-and-forget; no-op if user is already signed in

    const now = new Date();
    const hour = now.getHours();
    const dot = document.querySelector('.online-dot');
    if (dot) {
        dot.style.display = (hour >= 8 && hour < 20) ? 'block' : 'none';
    }

    setTimeout(() => {
        const toast = document.getElementById('chatToast');
        if (toast && !document.getElementById('chatMenu').classList.contains('active')) {
            toast.style.display = 'block';
        }
    }, 5000);

    const searchInput = document.getElementById('headerSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => filterSearch(e.target.value.toLowerCase()));
    }
});

// --- 2. DATA FETCHING ---
window.fetchProducts = async (category) => {
    // Guard: if called with no/undefined arg (e.g. from sort/location change), use currentCategory
    if (!category || category === 'undefined') category = window.currentCategory || 'All';

    // If a subcategory is active, delegate to subcategory fetcher
    if (window.currentSubcategory && category !== 'All') {
        return window.fetchProductsBySubcat(category, window.currentSubcategory);
    }
    const grid = document.getElementById('productGrid');
    if (grid) grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-circle-notch fa-spin"></i> Loading...</div>';


    
    const sortOrder = document.getElementById('sortSelect')?.value || 'newest';
    const locationFilter = document.getElementById('locationSelect')?.value || 'all';

    let query = _supabase
        .from('products')
        .select(`*, profiles:user_id (is_verified, full_name, avatar_url)`)
        .eq('status', 'approved');

    if (category !== 'All') query = query.eq('category', category);
    if (locationFilter !== 'all') query = query.ilike('location', `%${locationFilter}%`);

    if (sortOrder === 'price_low') {
        query = query.order('price', { ascending: true });
    } else if (sortOrder === 'price_high') {
        query = query.order('price', { ascending: false });
    } else {
        query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;

    if (!error) {
        renderProducts(data);
    } else {
        console.error("Fetch error:", error.message);
        if (grid) {
            grid.innerHTML = `
                <div style="text-align:center; grid-column:1/-1; padding:50px; color:#ff4757; background:#fff; border-radius:12px; border:1px solid #ff4757;">
                    <i class="fas fa-exclamation-triangle" style="font-size:30px; margin-bottom:10px;"></i>
                    <h3>Database Error</h3>
                    <p>${error.message}</p>
                    <p style="font-size:0.8rem; color:#666; margin-top:10px;">Check your Supabase RLS policies or Table relationships.</p>
                </div>`;
        }
    }
};

window.filterSponsored = async () => {
    const grid = document.getElementById('productGrid');
    if (grid) grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-circle-notch fa-spin"></i> Loading...</div>';

    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.sponsor-filter').classList.add('active');

    const { data, error } = await _supabase
        .from('products')
        .select(`*, profiles:user_id (is_verified, full_name, avatar_url)`)
        .eq('status', 'approved')
        .or('is_sponsored.eq.true,is_featured.eq.true')
        .order('created_at', { ascending: false });

    if (!error) renderProducts(data);
    else console.error("Fetch error:", error.message);
};

// --- 3. WISHLIST LOGIC ---
window.toggleWishlist = function(id, btnElement) {
    try {
        let saved = JSON.parse(localStorage.getItem('golem_saved') || '[]');
        const icon = btnElement.querySelector('i');
        if (saved.includes(id)) {
            saved = saved.filter(itemId => itemId !== id);
            btnElement.classList.remove('active');
            if (icon) { icon.classList.remove('fas'); icon.classList.add('far'); }
        } else {
            saved.push(id);
            btnElement.classList.add('active');
            if (icon) { icon.classList.remove('far'); icon.classList.add('fas'); }
        }
        localStorage.setItem('golem_saved', JSON.stringify(saved));
        window.updateCartBadge();
    } catch (e) { console.error("Wishlist error:", e); }
};

window.addToCartFromModal = function() {
    if (!currentProduct) return;
    let saved = JSON.parse(localStorage.getItem('golem_saved') || '[]');
    if (!saved.includes(currentProduct.id)) {
        saved.push(currentProduct.id);
        localStorage.setItem('golem_saved', JSON.stringify(saved));
        window.updateCartBadge();
        alert("🛒 Added to your Cart!");
    } else {
        alert("This item is already in your Cart!");
    }
};

window.updateCartBadge = function() {
    const saved = JSON.parse(localStorage.getItem('golem_saved') || '[]');
    const badge = document.getElementById('cartBadge');
    if (badge) {
        badge.innerText = saved.length;
        badge.style.display = saved.length > 0 ? 'flex' : 'none';
    }
};

// --- 4. RENDERING ENGINE ---
function renderProducts(products) {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    if (!products || products.length === 0) {
        grid.innerHTML = `<div style="text-align:center; grid-column:1/-1; padding:60px; color:#888;">No items found in this category.</div>`;
        return;
    }

    const savedItems = JSON.parse(localStorage.getItem('golem_saved') || '[]');
    const now = new Date();

    grid.innerHTML = products.map(p => {
        // FIX: Replaced single quotes with URL encoding to prevent HTML breaking
        const safeData = encodeURIComponent(JSON.stringify(p)).replace(/'/g, "%27");
        
        const isVerified = p.profiles?.is_verified === true;
        const isSold = p.status === 'sold';
        const isSaved = savedItems.includes(p.id);
        const isSponsored = p.is_sponsored && p.sponsored_until && new Date(p.sponsored_until) > now;
        const isFeatured = p.is_featured;

        const rawPhone = (p.seller_phone || "").replace(/\D/g, '');
        const cleanPhone = rawPhone.startsWith('0') ? '251' + rawPhone.substring(1) : rawPhone;
        const tgUser = (p.telegram_username || "").replace('@', '');

        // ═══════════════════════════════════════════════════════
        // JOB CARD — uses .job-card CSS classes from index.html
        // ═══════════════════════════════════════════════════════
        if (p.category === 'Jobs') {
            const desc = p.description || '';
            const specs = getProductSpecs(p);
            const mainDesc = desc.split('\n\n--- Job Details ---')[0].split('\n\n--- Specs ---')[0];

            const jobType = specs['job type'] || '';
            const industry = specs['industry'] || '';
            const exp = specs['experience required'] || '';
            const edu = specs['education level'] || '';
            const deadline = specs['application deadline'] || specs['deadline'] || '';
            const salary = specs['salary'] || (p.price ? p.price.toLocaleString() + ' ETB' : 'Negotiable');

            return `
            <div class="job-card" onclick="window.openProductDetailsSafe('${safeData}')">
                <button type="button" aria-label="Save item" class="job-wishlist-btn ${isSaved ? 'active' : ''}"
                    onclick="event.stopPropagation(); window.toggleWishlist('${p.id}', this)">
                    <i class="fas fa-shopping-cart"></i>
                </button>

                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                    ${jobType  ? `<span class="job-type-badge"><i class="fas fa-briefcase" style="font-size:9px;"></i>${escapeHtml(jobType)}</span>` : ''}
                    ${industry ? `<span class="job-tag blue">${escapeHtml(industry)}</span>` : ''}
                    <span style="margin-left:auto; font-size:11px; color:${isVerified ? '#2ed573' : '#aaa'}; display:flex; align-items:center; gap:3px;">
                        <i class="fas fa-check-circle"></i>${isVerified ? 'Verified' : 'Community'}
                    </span>
                </div>

                <div class="job-title">${escapeHtml(p.name)}</div>
                <div class="job-company">
                    <i class="fas fa-map-marker-alt" style="color:#ff4757; font-size:11px;"></i>
                    ${escapeHtml(p.location || 'Addis Ababa')}
                </div>

                <p class="job-snippet">${escapeHtml(mainDesc || desc.substring(0, 120))}</p>

                <div class="job-tags">
                    ${exp      ? `<span class="job-tag green"><i class="fas fa-clock" style="font-size:9px;"></i>${escapeHtml(exp)}</span>` : ''}
                    ${edu      ? `<span class="job-tag purple"><i class="fas fa-graduation-cap" style="font-size:9px;"></i>${escapeHtml(edu)}</span>` : ''}
                    ${deadline ? `<span class="job-tag red"><i class="fas fa-calendar-times" style="font-size:9px;"></i>Deadline: ${escapeHtml(deadline)}</span>` : ''}
                </div>

                <div class="job-meta-row">
                    <div>
                        <div style="font-size:10px; color:#aaa; text-transform:uppercase; letter-spacing:.08em; margin-bottom:2px;">Salary</div>
                        <div class="job-salary">${escapeHtml(String(salary))}</div>
                    </div>
                </div>

                <div class="job-actions">
                    <a href="tel:+${cleanPhone}" class="job-btn job-btn-primary" onclick="event.stopPropagation()">
                        <i class="fas fa-phone"></i> Call / Apply
                    </a>
                    <a href="https://wa.me/${cleanPhone}" target="_blank" aria-label="Chat on WhatsApp" class="job-btn job-btn-wa" onclick="event.stopPropagation()">
                        <i class="fab fa-whatsapp"></i>
                    </a>
                    <a href="https://t.me/${escapeHtml(tgUser) || '+' + cleanPhone}" target="_blank" aria-label="Message on Telegram" class="job-btn job-btn-tg" onclick="event.stopPropagation()">
                        <i class="fab fa-telegram-plane"></i>
                    </a>
                </div>
            </div>`;
        }

        // ═══════════════════════════════════════════════════════
        // SERVICE CARD — uses .service-card CSS classes from index.html
        // ═══════════════════════════════════════════════════════
        if (p.category === 'Services') {
            const desc = p.description || '';
            const specs = getProductSpecs(p);
            const mainDesc = desc.split('\n\n--- Service Details ---')[0].split('\n\n--- Specs ---')[0];

            const svcType = specs['service type'] || specs['service category'] || 'Service';
            const exp      = specs['experience'] || '';
            const avail    = specs['availability'] || '';
            const response = specs['response time'] || '';
            const pricing  = specs['pricing model'] || '';
            const area     = specs['service area'] || '';
            const priceStr = p.price && p.price > 0 ? p.price.toLocaleString() + ' ETB' : 'Negotiable';

            return `
            <div class="service-card" onclick="window.openProductDetailsSafe('${safeData}')">
                <div class="service-banner">
                    ${p.image
                        ? `<img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy">`
                        : `<span class="service-banner-fallback">🛠</span>`}
                    <span class="service-type-badge">
                        <i class="fas fa-tools" style="font-size:9px;"></i>${escapeHtml(svcType)}
                    </span>
                    ${exp ? `<span class="service-rating"><i class="fas fa-star"></i>${escapeHtml(exp)}</span>` : ''}
                    <button type="button" aria-label="Save item" class="service-wishlist-btn ${isSaved ? 'active' : ''}"
                        onclick="event.stopPropagation(); window.toggleWishlist('${p.id}', this)">
                        <i class="fas fa-shopping-cart"></i>
                    </button>
                </div>

                <div class="service-body">
                    <div class="service-name">${escapeHtml(p.name)}</div>
                    <div class="service-provider">
                        <i class="fas fa-map-marker-alt" style="color:#ff4757; font-size:11px;"></i>
                        ${escapeHtml(p.location || 'Addis Ababa')}
                        <span style="margin-left:auto; font-size:11px; color:${isVerified ? '#2ed573' : '#aaa'};">
                            <i class="fas fa-check-circle"></i> ${isVerified ? 'Verified' : 'Community'}
                        </span>
                    </div>
                    <div class="service-highlights">
                        ${response ? `<span class="svc-tag pink"><i class="fas fa-bolt" style="font-size:9px;"></i>${escapeHtml(response)}</span>` : ''}
                        ${avail    ? `<span class="svc-tag amber"><i class="fas fa-calendar" style="font-size:9px;"></i>${escapeHtml(avail)}</span>` : ''}
                        ${area     ? `<span class="svc-tag teal"><i class="fas fa-map-pin" style="font-size:9px;"></i>${escapeHtml(area)}</span>` : ''}
                        ${pricing  ? `<span class="svc-tag purple">${escapeHtml(pricing)}</span>` : ''}
                    </div>
                    ${mainDesc ? `<p class="service-snippet">${escapeHtml(mainDesc)}</p>` : ''}
                </div>

                <div class="service-footer">
                    <div>
                        <div class="service-price">${priceStr}</div>
                        <div class="service-price-label">${escapeHtml(pricing || 'Per Project')}</div>
                    </div>
                    <div class="service-actions">
                        <a href="tel:+${cleanPhone}" class="svc-btn svc-btn-primary" onclick="event.stopPropagation()">
                            <i class="fas fa-phone"></i> Call
                        </a>
                        <a href="https://wa.me/${cleanPhone}" target="_blank" aria-label="Chat on WhatsApp" class="svc-btn svc-btn-outline" onclick="event.stopPropagation()">
                            <i class="fab fa-whatsapp"></i>
                        </a>
                    </div>
                </div>
            </div>`;
        }
        // ═══════════════════════════════════════════════════════
        // END SPECIAL CARDS
        // ═══════════════════════════════════════════════════════

        // Regular product card
        let statusBadge = '';
        if (isSponsored) {
            statusBadge = `<div class="badge sponsor-badge"><i class="fas fa-ad"></i> Sponsored</div>`;
        } else if (isFeatured) {
            statusBadge = `<div class="badge feature-badge"><i class="fas fa-star"></i> Featured</div>`;
        }

        return `
        <div class="product-card ${isSold ? 'is-sold' : ''}">
            <div class="card-img-container">
                ${isSold ? '<div class="sold-watermark">SOLD</div>' : ''}
                ${statusBadge}
                <button type="button" aria-label="Save item" class="wishlist-btn ${isSaved ? 'active' : ''}" onclick="window.toggleWishlist('${p.id}', this)">
                    <i class="fas fa-shopping-cart"></i>
                </button>
                <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" width="400" height="300"
                    style="cursor:pointer; width:100%; display:block;"
                    onclick="window.openProductDetailsSafe('${safeData}')">
                <div class="image-overlay">
                    <button class="view-btn" onclick="window.openProductDetailsSafe('${safeData}')">Quick View</button>
                </div>
            </div>

            <div class="product-info">
                <h3 class="product-title">
                    ${escapeHtml(p.name)}
                    <span class="verification-wrapper" style="display:inline-flex; align-items:center; gap:5px; font-size:0.8rem; margin-left:5px;">
                        <i class="fas fa-check-circle" style="color:${isVerified ? '#2ed573' : '#ccc'};"></i>
                        <span style="color:${isVerified ? '#2ed573' : '#888'}; font-weight:normal;">
                            ${isVerified ? 'Verified' : 'Community'}
                        </span>
                    </span>
                </h3>

                <div class="product-price">${p.price?.toLocaleString()} ETB</div>

                <div class="product-location" style="display:flex; align-items:center; gap:5px; font-size:0.85rem; color:#666; margin-top:5px;">
                    <i class="fas fa-map-marker-alt" style="color:#ff4757;"></i>
                    <span>${escapeHtml(p.location || 'Addis Ababa')}</span>
                </div>

                <div class="quick-contact-bar" style="margin-top:12px; display:flex; gap:7px;">
                    <a href="tel:+${cleanPhone}"
                        style="flex:1; display:flex; align-items:center; justify-content:center; gap:5px; padding:10px 6px; border-radius:10px; background:#333; color:#fff; text-decoration:none; font-size:12px; font-weight:600;">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/></svg>
                        Call
                    </a>
                    <a href="https://wa.me/${cleanPhone}?text=${encodeURIComponent('Interested in ' + p.name + ' on WanaGebya')}" target="_blank"
                        style="flex:1; display:flex; align-items:center; justify-content:center; gap:5px; padding:10px 6px; border-radius:10px; background:#25d366; color:#fff; text-decoration:none; font-size:12px; font-weight:600;">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
                        WA
                    </a>
                    <a href="https://t.me/${escapeHtml(tgUser) || '+' + cleanPhone}" target="_blank"
    style="flex:1; display:flex; align-items:center; justify-content:center; gap:5px; padding:10px 6px; border-radius:10px; background:#0088cc; color:#fff; text-decoration:none; font-size:12px; font-weight:600;">
    <i class="fab fa-telegram-plane" style="font-size:13px;"></i>
    TG
</a>
                </div>

                <div class="product-actions" style="margin-top:15px;">
                    <button class="buy-btn" onclick="window.openProductDetailsSafe('${safeData}')" style="width:100%; padding:10px; border-radius:8px; cursor:pointer; background:#F5A623; color:#1a1a1a; border:none; font-weight:700;">
                        Full Details
                    </button>
                </div>
            </div>
        </div>`;
    }).join('');

    // Keyboard access: whole-card click targets become focusable and respond to Enter/Space
    grid.querySelectorAll(':scope > div[onclick]').forEach(card => {
        card.setAttribute('role', 'link');
        card.setAttribute('tabindex', '0');
        card.addEventListener('keydown', e => {
            if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); card.click(); }
        });
    });
}

// --- 5. SPONSORSHIP, FILTERING & SEARCH ---
window.loadSponsor = async () => {
    try {
        const now = new Date().toISOString();

        // Fetch sponsored (with active until) AND featured items separately
        const [{ data: sponsored }, { data: featured }] = await Promise.all([
            _supabase
                .from('products')
                .select('*')
                .eq('is_sponsored', true)
                .gt('sponsored_until', now)
                .eq('status', 'approved')
                .order('sponsored_until', { ascending: true })  // soonest expiry first
                .limit(2),
            _supabase
                .from('products')
                .select('*')
                .eq('is_featured', true)
                .eq('status', 'approved')
                .order('featured_until', { ascending: true, nullsFirst: false })
                .limit(2)
        ]);

        // Merge: sponsored takes priority; fill remaining slot(s) with featured
        const sponsoredList = sponsored || [];
        const featuredList  = (featured || []).filter(f =>
            !sponsoredList.find(s => s.id === f.id)
        );
        const products = [...sponsoredList, ...featuredList].slice(0, 2);

        const sponsorSection = document.getElementById('mainSponsor');
        if (!products.length || !sponsorSection) return;

        // Clear any previous countdown intervals
        if (window._sponsorCountdownTimers) {
            window._sponsorCountdownTimers.forEach(clearInterval);
        }
        window._sponsorCountdownTimers = [];

        let anyVisible = false;

        products.forEach((product, i) => {
            const slot    = i + 1;
            const card    = document.getElementById('sponsorCard' + slot);
            const imgEl   = document.getElementById('sponsorImg'  + slot);
            const titleEl = document.getElementById('sponsorTitle' + slot);
            const descEl  = document.getElementById('sponsorDesc' + slot);
            const linkEl  = document.getElementById('sponsorLink' + slot);
            const cntEl   = document.getElementById('sponsorCountdown' + slot);
            const badgeEl = card ? card.querySelector('.sponsor-badge') : null;
            if (!card) return;

            // Determine type
            const isSponsored = product.is_sponsored && product.sponsored_until;
            const endDateRaw  = isSponsored ? product.sponsored_until : (product.featured_until || null);

            // Badge label
            if (badgeEl) {
                badgeEl.innerHTML = '<span class="sponsor-live-dot"></span>'
                    + (isSponsored ? 'Sponsored' : 'Featured Partner');
            }

            // Store product reference for whole-card click
            window._sponsorProducts = window._sponsorProducts || {};
            window._sponsorProducts[slot] = product;

            imgEl.src = product.image || '';
            titleEl.innerText = product.name;
            const _clean = (product.description || '').split(/\n*---/)[0].trim();
            descEl.innerText = _clean.length > 100 ? _clean.substring(0, 100).trim() + '...' : _clean;
            linkEl.onclick = (e) => { e.preventDefault(); window.openProductModal(product); };
            card.style.display = 'block';
            anyVisible = true;

            // ── Live countdown ──
            if (cntEl) {
                const spanEl  = cntEl.querySelector('span');
                const iconEl  = cntEl.querySelector('i');

                if (!endDateRaw) {
                    // Featured with no end date — show "Always On"
                    if (iconEl) iconEl.className = 'fas fa-infinity';
                    spanEl.textContent = 'Always On';
                    cntEl.style.color  = '#2ed573';
                    cntEl.style.background    = 'rgba(46,213,115,0.08)';
                    cntEl.style.borderColor   = 'rgba(46,213,115,0.3)';
                    return;
                }

                const endTime = new Date(endDateRaw).getTime();

                // Show total duration bar data
                const startTime = product.created_at ? new Date(product.created_at).getTime() : (endTime - 86400000 * 7);
                const totalDuration = endTime - startTime;

                function updateCountdown() {
                    const diff = endTime - Date.now();
                    if (diff <= 0) {
                        spanEl.textContent = 'Expired';
                        cntEl.classList.add('urgent');
                        clearInterval(timer);
                        // Auto-hide the card after 3s
                        setTimeout(() => { card.style.display = 'none'; window.loadSponsor(); }, 3000);
                        return;
                    }

                    const days = Math.floor(diff / 86400000);
                    const hrs  = Math.floor((diff % 86400000) / 3600000);
                    const mins = Math.floor((diff % 3600000)  / 60000);
                    const secs = Math.floor((diff % 60000)    / 1000);

                    if (days > 0) {
                        spanEl.textContent = days + 'd ' + hrs + 'h ' + mins + 'm';
                    } else if (hrs > 0) {
                        spanEl.textContent = hrs + 'h ' + mins + 'm ' + secs + 's';
                    } else {
                        spanEl.textContent = mins + 'm ' + secs + 's';
                    }

                    // Urgency levels
                    if (diff < 3600000) {          // under 1 hour — red flash
                        cntEl.classList.add('urgent');
                    } else if (diff < 86400000) {  // under 1 day — amber
                        cntEl.classList.remove('urgent');
                        cntEl.style.color       = '#F5A623';
                        cntEl.style.background  = 'rgba(245,166,35,0.08)';
                        cntEl.style.borderColor = 'rgba(245,166,35,0.4)';
                    } else {
                        cntEl.classList.remove('urgent');
                    }

                    // Progress bar fill
                    const progressEl = document.getElementById('sponsorProgress' + slot);
                    if (progressEl && totalDuration > 0) {
                        const pct = Math.max(0, Math.min(100, (diff / totalDuration) * 100));
                        progressEl.style.width = pct + '%';
                        progressEl.style.background = diff < 3600000 ? '#e53935'
                            : diff < 86400000 ? '#F5A623' : '#2ed573';
                    }
                }

                updateCountdown();
                const timer = setInterval(updateCountdown, 1000);
                window._sponsorCountdownTimers.push(timer);
            }
        });

        // Slots label
        const slotsLabel = document.querySelector('.sponsor-slots-label');
        if (slotsLabel) {
            const n = products.length;
            slotsLabel.textContent = n + ' Slot' + (n > 1 ? 's' : '') + ' Active';
        }

        if (anyVisible) sponsorSection.style.display = 'block';

    } catch (err) { console.error('Sponsor load error', err); }
};

// Whole-card click handler for Featured Partner slots
window._sponsorClick = function(slot) {
    const product = window._sponsorProducts && window._sponsorProducts[slot];
    if (product) window.openProductModal(product);
};

window.filterCategory = (category, button) => {
    window.currentCategory    = category;
    window.currentSubcategory = null; // reset subcategory when switching category
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    window.fetchProducts(category);
};

// Filter by both category AND subcategory
window.fetchProductsBySubcat = async (category, subcategory) => {
    const grid = document.getElementById('productGrid');
    if (grid) grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-circle-notch fa-spin"></i> Loading...</div>';

    window.currentSubcategory = subcategory;

    const sortOrder     = document.getElementById('sortSelect')?.value     || 'newest';
    const locationFilter = document.getElementById('locationSelect')?.value || 'all';

    let query = _supabase
        .from('products')
        .select(`*, profiles:user_id (is_verified, full_name, avatar_url)`)
        .eq('status', 'approved')
        .eq('category', category)
        .eq('subcategory', subcategory);

    if (locationFilter !== 'all') query = query.ilike('location', `%${locationFilter}%`);

    if (sortOrder === 'price_low')       query = query.order('price', { ascending: true });
    else if (sortOrder === 'price_high') query = query.order('price', { ascending: false });
    else                                 query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    if (!error) renderProducts(data);
    else console.error('Subcategory fetch error:', error.message);
};

function filterSearch(term) {
    // If search is cleared, re-fetch so sort+location filters are re-applied properly
    if (!term || term.trim() === '') {
        window.fetchProducts();
        return;
    }
    document.querySelectorAll('#productGrid > div').forEach(card => {
        const text = card.innerText.toLowerCase();
        card.style.display = text.includes(term) ? '' : 'none';
    });
}

// --- 6. MODAL & VIEW LOGIC ---
// --- 6. MODAL & VIEW LOGIC ---
window.openProductDetailsSafe = (encodedData) => {
    try {
        const product = JSON.parse(decodeURIComponent(encodedData));
        window.openProductModal(product);
    } catch (e) { console.error("Error parsing product", e); }
};

// ── STOCK STATUS BADGE HELPER ──
function getStockBadge(stockStatus, quantity) {
    if (!stockStatus || stockStatus === 'in_stock') {
        const qty = quantity ? ' &nbsp;·&nbsp; <strong>' + quantity + ' left</strong>' : '';
        return '<div style="display:inline-flex;align-items:center;gap:6px;background:#e8fdf5;border:1.5px solid #2ed573;border-radius:20px;padding:5px 14px;font-size:0.78rem;font-weight:700;color:#1a9c5c;margin-bottom:10px;">'
             + '<i class="fas fa-check-circle"></i> In Stock' + qty + '</div>';
    } else if (stockStatus === 'out_of_stock') {
        return '<div style="display:inline-flex;align-items:center;gap:6px;background:#fff0f0;border:1.5px solid #ff4757;border-radius:20px;padding:5px 14px;font-size:0.78rem;font-weight:700;color:#ff4757;margin-bottom:10px;">'
             + '<i class="fas fa-times-circle"></i> Out of Stock &nbsp;·&nbsp; <span style="font-weight:400;font-size:0.75rem;">Contact seller for availability</span></div>';
    } else if (stockStatus === 'limited') {
        const qty = quantity ? ' &nbsp;·&nbsp; <strong>Only ' + quantity + ' left!</strong>' : '';
        return '<div style="display:inline-flex;align-items:center;gap:6px;background:#fff8e1;border:1.5px solid #F5A623;border-radius:20px;padding:5px 14px;font-size:0.78rem;font-weight:700;color:#F5A623;margin-bottom:10px;">'
             + '<i class="fas fa-exclamation-triangle"></i> Limited Stock' + qty + '</div>';
    }
    return '';
}

// ── SPEC CARD HELPERS ──
function specCell(icon, label, value) {
    return '<div class="anim-spec-cell" style="padding:13px 16px;border-right:1px solid rgba(255,255,255,0.06);border-bottom:1px solid rgba(255,255,255,0.06);">'
         + '<div style="width:24px;height:24px;border-radius:6px;background:rgba(26,143,255,0.15);display:flex;align-items:center;justify-content:center;margin-bottom:6px;">'
         + '<i class="' + icon + '" style="font-size:0.7rem;color:#F5A623;"></i></div>'
         + '<div style="font-size:0.65rem;font-weight:700;letter-spacing:0.1em;color:#6b7280;text-transform:uppercase;margin-bottom:2px;">' + label + '</div>'
         + '<div class="anim-spec-value" style="font-size:0.9rem;font-weight:600;color:#e2e8f0;">' + (value || '—') + '</div>'
         + '</div>';
}
function miniBar(label, value) {
    return '<div style="flex:1;padding:10px 16px;border-right:1px solid rgba(255,255,255,0.06);">'
         + '<div style="font-size:0.62rem;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;">' + label + '</div>'
         + '<div style="font-size:0.82rem;font-weight:600;color:#c8e6c9;margin-top:2px;">' + (value || '—') + '</div>'
         + '</div>';
}

// ── MULTI-PHOTO GALLERY HELPERS ──
function getProductGalleryImages(product) {
    const imgs = Array.isArray(product.images) && product.images.length
        ? product.images.filter(Boolean)
        : (product.image ? [product.image] : []);
    return imgs;
}
function buildThumbStrip(images, mainImgId, opts) {
    opts = opts || {};
    if (!images || images.length <= 1) return '';
    const bg = opts.bg || 'transparent';
    const vertical = !!opts.vertical;
    const pad = opts.padding || (vertical ? '0' : '8px 20px');
    const size = opts.size || (vertical ? 64 : 46);
    const containerStyle = vertical
        ? 'display:flex;flex-direction:column;gap:8px;padding:' + pad + ';overflow-y:auto;background:' + bg + ';flex-shrink:0;'
        : 'display:flex;gap:6px;padding:' + pad + ';overflow-x:auto;background:' + bg + ';';
    return '<div style="' + containerStyle + '">'
        + images.map(function (url, i) {
            return '<img src="' + url + '" data-gallery-thumb data-idx="' + i + '" '
                + 'onclick="document.getElementById(\'' + mainImgId + '\').src=this.src; document.getElementById(\'' + mainImgId + '\').dataset.idx=this.dataset.idx; this.parentElement.querySelectorAll(\'img\').forEach(function(t){t.style.borderColor=\'transparent\';}); this.style.borderColor=\'#F5A623\';" '
                + 'style="width:' + size + 'px;height:' + size + 'px;object-fit:cover;border-radius:8px;cursor:pointer;flex-shrink:0;border:2px solid ' + (i === 0 ? '#F5A623' : 'transparent') + ';">';
        }).join('')
        + '</div>';
}

// ── SIDE-WINDOW (SIDE-BY-SIDE) ZOOM (desktop/mouse only) ──
function attachMagnifierLens(wrap, img, opts) {
    opts = opts || {};
    // Selection box drawn on top of the thumbnail image
    let selector = wrap.querySelector('.zoom-selector');
    if (!selector) {
        selector = document.createElement('div');
        selector.className = 'zoom-selector';
        wrap.appendChild(selector);
    }

    // Larger preview box shown beside the image; lives on <body> (position:fixed)
    // so it floats above the modal instead of being clipped by it.
    let pane = document.body.querySelector('.zoom-pane[data-for="' + (wrap.id || '') + '"]');
    if (!pane) {
        pane = document.createElement('div');
        pane.className = 'zoom-pane';
        if (wrap.id) pane.setAttribute('data-for', wrap.id);
        document.body.appendChild(pane);
    }

    const ZOOM = opts.zoom || 2.2;      // magnification factor
    const GAP  = 16;                     // gap (px) between the image and the zoom pane
    const MAX_W = opts.maxWidth || 380;  // cap on pane width (no longer tied to thumbnail width)
    const MAX_H = opts.maxHeight || null; // cap on pane height; null = match thumbnail height

    function hideZoom() {
        selector.style.display = 'none';
        pane.style.display = 'none';
    }

    function moveZoom(e) {
        const imgRect = img.getBoundingClientRect();

        const x = e.clientX - imgRect.left;
        const y = e.clientY - imgRect.top;
        if (x < 0 || y < 0 || x > imgRect.width || y > imgRect.height) {
            hideZoom();
            return;
        }

        const spaceRight = window.innerWidth - imgRect.right - GAP - 8;
        const spaceLeft  = imgRect.left - GAP - 8;
        const bestSpace  = Math.max(spaceRight, spaceLeft, 200);

        const paneW = Math.min(MAX_W, bestSpace);
        const paneH = MAX_H ? Math.min(MAX_H, window.innerHeight - 20) : imgRect.height;

        let paneLeft;
        if (spaceRight >= paneW + GAP) {
            paneLeft = imgRect.right + GAP;
        } else if (spaceLeft >= paneW + GAP) {
            paneLeft = imgRect.left - paneW - GAP;
        } else {
            paneLeft = Math.max(8, window.innerWidth - paneW - 8); // squeeze into whatever room exists
        }

        const selW = Math.min(imgRect.width, paneW / ZOOM);
        const selH = Math.min(imgRect.height, paneH / ZOOM);

        const selX = Math.max(0, Math.min(x - selW / 2, imgRect.width - selW));
        const selY = Math.max(0, Math.min(y - selH / 2, imgRect.height - selH));

        selector.style.display = 'block';
        selector.style.width  = selW + 'px';
        selector.style.height = selH + 'px';
        selector.style.left   = selX + 'px';
        selector.style.top    = selY + 'px';

        let paneTop = imgRect.top;
        if (paneTop + paneH > window.innerHeight - 10) {
            paneTop = Math.max(10, window.innerHeight - paneH - 10);
        }

        pane.style.display = 'block';
        pane.style.width  = paneW + 'px';
        pane.style.height = paneH + 'px';
        pane.style.left   = paneLeft + 'px';
        pane.style.top    = paneTop + 'px';
        pane.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
        pane.style.backgroundSize = (imgRect.width * ZOOM) + 'px ' + (imgRect.height * ZOOM) + 'px';
        pane.style.backgroundPosition = (-(selX * ZOOM)) + 'px ' + (-(selY * ZOOM)) + 'px';
    }

    wrap.onmousemove = moveZoom;
    wrap.onmouseleave = hideZoom;
}
function initModalMagnifier() {
    if (!window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) return; // skip on touch devices

    const maxSize = { maxWidth: 900, maxHeight: 720 };

    const jcWrap = document.getElementById('jcPhotoWrap'), jcImg = document.getElementById('jcMainPhoto');
    if (jcWrap && jcImg) attachMagnifierLens(jcWrap, jcImg, maxSize);

    const elecWrap = document.getElementById('elecPhotoWrap'), elecImg = document.getElementById('elecMainPhoto');
    if (elecWrap && elecImg) attachMagnifierLens(elecWrap, elecImg, maxSize);

    const stdWrap = document.getElementById('stdPhotoWrap'), stdImg = document.getElementById('stdMainPhoto');
    if (stdWrap && stdImg) attachMagnifierLens(stdWrap, stdImg, maxSize);
}

// ── FULLSCREEN TAP-TO-ZOOM LIGHTBOX (mobile pinch/swipe + desktop click) ──
function ensureWgLightboxStyles() {
    if (document.getElementById('wg-lightbox-styles')) return;
    const style = document.createElement('style');
    style.id = 'wg-lightbox-styles';
    style.innerHTML = `
    .wg-lightbox { position:fixed; inset:0; background:rgba(0,0,0,0.95); z-index:999999; display:none; align-items:center; justify-content:center; touch-action:none; }
    .wg-lightbox.open { display:flex; }
    .wg-lightbox-imgwrap { width:100%; height:100%; display:flex; align-items:center; justify-content:center; overflow:hidden; }
    .wg-lightbox-img { max-width:100%; max-height:100%; touch-action:none; user-select:none; -webkit-user-drag:none; }
    .wg-lightbox-close { position:absolute; top:16px; right:16px; width:40px; height:40px; border-radius:50%; background:rgba(255,255,255,0.15); color:#fff; border:none; font-size:1.6rem; line-height:1; display:flex; align-items:center; justify-content:center; z-index:2; cursor:pointer; }
    .wg-lightbox-counter { position:absolute; top:20px; left:50%; transform:translateX(-50%); color:#fff; font-size:0.82rem; font-weight:600; background:rgba(255,255,255,0.12); padding:5px 14px; border-radius:20px; }
    .wg-lightbox-nav { position:absolute; top:50%; transform:translateY(-50%); width:42px; height:42px; border-radius:50%; background:rgba(255,255,255,0.15); color:#fff; border:none; font-size:1.1rem; display:flex; align-items:center; justify-content:center; z-index:2; cursor:pointer; }
    .wg-lightbox-prev { left:10px; }
    .wg-lightbox-next { right:10px; }
    .wg-lightbox-hint { position:absolute; bottom:18px; left:50%; transform:translateX(-50%); color:rgba(255,255,255,0.55); font-size:0.7rem; }
    .wg-tap-badge { position:absolute; bottom:10px; right:10px; width:32px; height:32px; border-radius:50%; background:rgba(0,0,0,0.55); color:#fff; display:flex; align-items:center; justify-content:center; font-size:0.8rem; pointer-events:none; z-index:15; }
    `;
    document.head.appendChild(style);
}

let _wgLightboxEl = null;
function buildWgLightbox() {
    if (_wgLightboxEl) return _wgLightboxEl;
    ensureWgLightboxStyles();
    const el = document.createElement('div');
    el.className = 'wg-lightbox';
    el.innerHTML =
        '<button class="wg-lightbox-close" aria-label="Close">&times;</button>' +
        '<div class="wg-lightbox-counter"></div>' +
        '<button class="wg-lightbox-nav wg-lightbox-prev" aria-label="Previous">&#10094;</button>' +
        '<div class="wg-lightbox-imgwrap"><img class="wg-lightbox-img" alt=""></div>' +
        '<button class="wg-lightbox-nav wg-lightbox-next" aria-label="Next">&#10095;</button>' +
        '<div class="wg-lightbox-hint">Double-tap or pinch to zoom</div>';
    document.body.appendChild(el);
    _wgLightboxEl = el;
    return el;
}

window.openWgLightbox = function (images, startIndex) {
    images = (images || []).filter(Boolean);
    if (!images.length) return;
    const el = buildWgLightbox();
    const imgEl = el.querySelector('.wg-lightbox-img');
    const counterEl = el.querySelector('.wg-lightbox-counter');
    const prevBtn = el.querySelector('.wg-lightbox-prev');
    const nextBtn = el.querySelector('.wg-lightbox-next');
    const closeBtn = el.querySelector('.wg-lightbox-close');

    let idx = Math.max(0, Math.min(startIndex || 0, images.length - 1));
    let scale = 1, tx = 0, ty = 0;
    let startDist = 0, startScale = 1;
    let lastTap = 0;
    let dragging = false, dragStartX = 0, dragStartY = 0, dragOrigTx = 0, dragOrigTy = 0;
    let swipeStartX = 0, swipeStartTime = 0;

    function resetTransform() {
        scale = 1; tx = 0; ty = 0;
        imgEl.style.transform = 'translate(0px, 0px) scale(1)';
    }
    function applyTransform() {
        imgEl.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + scale + ')';
    }
    function render() {
        imgEl.src = images[idx];
        counterEl.textContent = images.length > 1 ? (idx + 1) + ' / ' + images.length : '';
        prevBtn.style.display = images.length > 1 ? 'flex' : 'none';
        nextBtn.style.display = images.length > 1 ? 'flex' : 'none';
        resetTransform();
    }
    function go(delta) {
        idx = (idx + delta + images.length) % images.length;
        render();
    }
    function onKeydown(e) {
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') go(-1);
        else if (e.key === 'ArrowRight') go(1);
    }
    function close() {
        el.classList.remove('open');
        document.body.style.overflow = document.getElementById('productModal') && document.getElementById('productModal').style.display === 'flex' ? 'hidden' : '';
        el.removeEventListener('touchstart', onTouchStart);
        el.removeEventListener('touchmove', onTouchMove);
        el.removeEventListener('touchend', onTouchEnd);
        document.removeEventListener('keydown', onKeydown);
        el.onclick = null;
    }
    function dist(t1, t2) {
        const dx = t1.clientX - t2.clientX, dy = t1.clientY - t2.clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }
    function onTouchStart(e) {
        if (e.touches.length === 2) {
            startDist = dist(e.touches[0], e.touches[1]);
            startScale = scale;
            dragging = false;
        } else if (e.touches.length === 1) {
            const now = Date.now();
            if (now - lastTap < 300) {
                if (scale > 1) resetTransform(); else { scale = 2.4; applyTransform(); }
                lastTap = 0;
                return;
            }
            lastTap = now;
            if (scale > 1) {
                dragging = true;
                dragStartX = e.touches[0].clientX;
                dragStartY = e.touches[0].clientY;
                dragOrigTx = tx; dragOrigTy = ty;
            } else {
                swipeStartX = e.touches[0].clientX;
                swipeStartTime = Date.now();
            }
        }
    }
    function onTouchMove(e) {
        if (e.touches.length === 2) {
            e.preventDefault();
            const d = dist(e.touches[0], e.touches[1]);
            scale = Math.max(1, Math.min(4, startScale * (d / startDist)));
            applyTransform();
        } else if (e.touches.length === 1 && dragging) {
            e.preventDefault();
            tx = dragOrigTx + (e.touches[0].clientX - dragStartX);
            ty = dragOrigTy + (e.touches[0].clientY - dragStartY);
            applyTransform();
        }
    }
    function onTouchEnd(e) {
        if (scale <= 1) {
            resetTransform();
            if (e.changedTouches && e.changedTouches.length === 1 && !dragging) {
                const dx = e.changedTouches[0].clientX - swipeStartX;
                const dt = Date.now() - swipeStartTime;
                if (Math.abs(dx) > 60 && dt < 600) {
                    if (dx < 0) go(1); else go(-1);
                }
            }
        }
        dragging = false;
    }

    closeBtn.onclick = close;
    prevBtn.onclick = function (e) { e.stopPropagation(); go(-1); };
    nextBtn.onclick = function (e) { e.stopPropagation(); go(1); };
    el.onclick = function (e) { if (e.target === el) close(); };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: false });
    document.addEventListener('keydown', onKeydown);

    render();
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
};

function initModalLightbox(product) {
    ensureWgLightboxStyles();
    const pairs = [['jcPhotoWrap', 'jcMainPhoto'], ['elecPhotoWrap', 'elecMainPhoto'], ['stdPhotoWrap', 'stdMainPhoto']];
    for (let i = 0; i < pairs.length; i++) {
        const wrap = document.getElementById(pairs[i][0]);
        const img = document.getElementById(pairs[i][1]);
        if (wrap && img) {
            const gallery = getProductGalleryImages(product);
            if (!img.dataset.idx) img.dataset.idx = '0';
            if (!wrap.querySelector('.wg-tap-badge')) {
                const badge = document.createElement('div');
                badge.className = 'wg-tap-badge';
                badge.innerHTML = '<i class="fas fa-expand"></i>';
                wrap.appendChild(badge);
            }
            wrap.style.cursor = 'zoom-in';
            wrap.onclick = function () {
                openWgLightbox(gallery, parseInt(img.dataset.idx || '0', 10));
            };
            break;
        }
    }
}

window.openProductModal = async (product) => {
    currentProduct = product;
    const modal = document.getElementById('productModal');
    if (!modal) return;

    // 1. Inject CSS for the Custom Job/Service Card dynamically
    if (!document.getElementById('jc-custom-styles')) {
        const style = document.createElement('style');
        style.id = 'jc-custom-styles';
        style.innerHTML = `
        :root { --jc-accent: #e8321a; --jc-accent2: #f97316; --jc-accent-light: #fff4f2; --jc-dark-header: #1a1a1a; --jc-border: #e2e8f0; --jc-green: #2ed573; }
        .jc-card { width: 100%; background: #fff; border-radius: 18px; overflow: hidden; position: relative; text-align: left; font-family: 'Poppins', sans-serif;}
        .jc-watermark { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; z-index: 10; overflow: hidden; transform: rotate(-25deg); }
        .jc-watermark-text { font-weight: 800; white-space: nowrap; font-size: 62px; color: rgba(232, 50, 26, 0.05); }
        .jc-photo-wrap { background: #1a1a1a; border-bottom: 1px solid #1a1a1a; display: flex; align-items: center; justify-content: center; min-height: 56px; position: relative; overflow: hidden; }
        .jc-photo-wrap.has-photo { min-height: 200px; }
        .zoom-selector { position: absolute; border: 2px solid #F5A623; background: rgba(245, 166, 35, 0.15); pointer-events: none; display: none; z-index: 20; }
        .zoom-pane { position: fixed; display: none; background-color: #0e0e0e; background-repeat: no-repeat; border: 1px solid #333; border-radius: 10px; box-shadow: 0 10px 34px rgba(0,0,0,0.45); z-index: 99999; pointer-events: none; }
        @media (any-hover: hover) and (any-pointer: fine) { .jc-photo-wrap, .elec-photo-wrap, .modal-img-wrapper { cursor: zoom-in; } }
        .jc-card-photo { width: 100%; max-height: 250px; object-fit: contain; background:#0e0e0e; display: block; }
        .jc-no-photo-msg { font-size: 10px; color: #3a3530; padding: 16px; text-transform: uppercase; font-weight: 600; }
        .jc-card-header { background: var(--jc-dark-header); padding: 18px 22px 20px; position: relative; }
        .jc-header-top { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 10px; gap: 10px; }
        .jc-badge-stock { color: #4ade80; border: 1px solid rgba(74,222,128,0.4); background: rgba(74,222,128,0.08); font-size: 10.5px; font-weight: 700; padding: 4px 10px; border-radius: 6px; letter-spacing: 0.05em; }
        .jc-price-block { text-align: right; }
        .jc-price-old { font-size: 12px; color: #555; font-weight: 500; text-decoration: line-through; }
        .jc-price-new { font-size: 1.05rem; font-weight: 700; color: #e53935; line-height: 1; font-variant-numeric: tabular-nums; }
        .jc-price-currency { font-size: 10px; color: #666; font-weight: 600; margin-top: 2px; }
        .jc-product-name { font-size: 22px; font-weight: 800; color: #fff; line-height: 1.1; margin-bottom: 5px; }
        .jc-product-sub { font-size: 12px; color: #8899aa; font-weight: 400; }
        .jc-highlight-bar { background: linear-gradient(90deg, var(--jc-accent) 0%, var(--jc-accent2) 100%); padding: 10px 22px; display: flex; align-items: center; justify-content: space-between; }
        .jc-highlight-item { display: flex; flex-direction: column; align-items: center; flex: 1; }
        .jc-highlight-item + .jc-highlight-item { border-left: 1px solid rgba(255,255,255,0.2); }
        .jc-highlight-value { font-size: 14px; font-weight: 800; color: white; text-align: center; }
        .jc-highlight-label { font-size: 9px; font-weight: 700; color: rgba(255,255,255,0.75); text-transform: uppercase; margin-top: 2px; }
        .jc-specs-grid { display: grid; grid-template-columns: 1fr 1fr; background: white; }
        .jc-spec-cell { padding: 13px 20px; border-bottom: 1px solid var(--jc-border); display: flex; flex-direction: column; gap: 2px; }
        .jc-spec-cell:nth-child(odd) { border-right: 1px solid var(--jc-border); }
        .jc-spec-cell:nth-last-child(-n+2) { border-bottom: none; }
        .jc-spec-icon-wrap { width: 26px; height: 26px; border-radius: 6px; background: var(--jc-accent-light); display: flex; align-items: center; justify-content: center; margin-bottom: 7px; color: var(--jc-accent); font-size:12px; }
        .jc-spec-label { font-size: 9px; font-weight: 700; color: #94a3b8; text-transform: uppercase; }
        .jc-spec-value { font-size: 13.5px; font-weight: 700; color: #12100e; }
        .jc-desc-area { padding: 15px 20px; font-size: 13px; color: #444; background: #fff; border-bottom: 1px solid var(--jc-border); line-height: 1.5; white-space: pre-wrap;}
        .jc-card-footer { padding: 13px 20px; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--jc-border); background: white; flex-wrap: wrap; gap:10px;}
        .jc-availability { display: flex; align-items: center; gap: 7px; font-size: 12px; color: #6b7280; font-weight: 500; }
        .jc-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--jc-green); box-shadow: 0 0 6px rgba(34,197,94,0.5); }
        .jc-cta-btn { background: var(--jc-accent); color: white; font-size: 13px; font-weight: 700; padding: 10px 15px; border-radius: 9px; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; border: none; cursor: pointer; flex: 1; justify-content: center;}
        `;
        document.head.appendChild(style);
    }

    // 2. Data Preparation
    const rawPhone = (product.seller_phone || "").replace(/\D/g, '');
    const intPhone = rawPhone.startsWith('0') ? '251' + rawPhone.substring(1) : rawPhone;
    const tgUser = (product.telegram_username || "").replace('@', '');

    const profile = product.profiles || {};
    const isVerified = profile.is_verified === true;
    const sellerName = profile.full_name || product.seller_name || "Community Member";
    const avatarUrl = profile.avatar_url || "https://ui-avatars.com/api/?name=Seller&background=1a8fff&color=fff";
    const modalContent = modal.querySelector('.modal-content');

    // 3. Conditional Layout Rendering
    if (product.category === 'Jobs' || product.category === 'Services') {
        const isJob = product.category === 'Jobs';
        
        // Specs: structured column first, legacy text-parsing fallback
        const specs = getProductSpecs(product);
        const cleanDesc = (product.description || '').split('--- Specs ---')[0].trim();

        const type = specs['job type'] || specs['service category'] || (isJob ? 'Full-Time' : 'Service');
        const exp = specs['experience required'] || specs['experience'] || '-';
        const h3Label = isJob ? 'Gender' : 'Response';
        const h3Val = isJob ? (specs['gender'] || 'Both') : (specs['response time'] || 'Fast');

        const company = specs['company'] || specs['provider name'] || sellerName;

        let priceOld = 'Fixed Rate';
        let priceNew = product.price ? product.price.toLocaleString() : 'Open';
        if (specs['salary min'] && specs['salary max']) {
            priceOld = specs['salary min'];
            priceNew = specs['salary max'];
        } else if (!product.price) {
            priceOld = ''; priceNew = 'Negotiable';
        }

        // Wipe standard padding to fit custom card seamlessly
        modalContent.style.padding = '0';
        modalContent.style.background = 'transparent';
        
        modalContent.innerHTML = `
            <button class="close-modal-btn" onclick="window.closeProductModal()" style="z-index: 50; position:absolute; top:15px; right:15px; background:rgba(255,255,255,0.2); color:white; border-radius:50%; width:30px; height:30px; display:flex; align-items:center; justify-content:center; border:none; cursor:pointer;">&times;</button>
            <div class="jc-card">
                <div class="jc-watermark"><span class="jc-watermark-text amharic">ዋና ገበያ</span></div>
                <div class="jc-photo-wrap ${product.image ? 'has-photo' : ''}" id="jcPhotoWrap">
                    ${product.image ? `<img id="jcMainPhoto" src="${product.image}" class="jc-card-photo">` : `<span class="jc-no-photo-msg">No Image Attached</span>`}
                </div>
                ${buildThumbStrip(getProductGalleryImages(product), 'jcMainPhoto', { bg: '#1a1a1a', padding: '8px 22px' })}
                <div class="jc-card-header">
                    <div class="jc-header-top">
                        <div class="jc-badges">
                            <span class="jc-badge-stock">${isJob ? 'OPEN VACANCY' : 'AVAILABLE NOW'}</span>
                            ${!isJob && product.stock_status === 'out_of_stock' ? '<span style="background:#ff4757;color:white;font-size:0.65rem;font-weight:800;padding:3px 9px;border-radius:10px;margin-left:5px;letter-spacing:0.05em;">OUT OF STOCK</span>' : ''}
                            ${!isJob && product.stock_status === 'limited' ? '<span style="background:#F5A623;color:white;font-size:0.65rem;font-weight:800;padding:3px 9px;border-radius:10px;margin-left:5px;letter-spacing:0.05em;">LIMITED' + (product.quantity ? ': ' + product.quantity + ' LEFT' : '') + '</span>' : ''}
                        </div>
                        <div class="jc-price-block">
                            <div class="jc-price-old">${priceOld}</div>
                            <div class="jc-price-new">${priceNew}</div>
                            <div class="jc-price-currency">${isJob ? 'Monthly (ETB)' : 'ETB'}</div>
                        </div>
                    </div>
                    <div class="jc-product-name">${escapeHtml(product.name)}</div>
                    <div class="jc-product-sub">${escapeHtml(company)}</div>
                </div>

                <div class="jc-highlight-bar">
                    <div class="jc-highlight-item"><div class="jc-highlight-value">${type}</div><div class="jc-highlight-label">${isJob ? 'Type' : 'Category'}</div></div>
                    <div class="jc-highlight-item"><div class="jc-highlight-value">${exp}</div><div class="jc-highlight-label">Experience</div></div>
                    <div class="jc-highlight-item"><div class="jc-highlight-value" style="font-size:11px; display:flex; align-items:center; height:100%;">${h3Val}</div><div class="jc-highlight-label">${h3Label}</div></div>
                </div>

                <div class="jc-specs-grid">
                    <div class="jc-spec-cell">
                        <div class="jc-spec-icon-wrap"><i class="fas fa-graduation-cap"></i></div>
                        <div class="jc-spec-label">${isJob ? 'Education' : 'Service Area'}</div>
                        <div class="jc-spec-value">${specs['education level'] || specs['service area'] || '-'}</div>
                    </div>
                    <div class="jc-spec-cell">
                        <div class="jc-spec-icon-wrap"><i class="fas fa-calendar-alt"></i></div>
                        <div class="jc-spec-label">${isJob ? 'Deadline' : 'Availability'}</div>
                        <div class="jc-spec-value">${specs['deadline'] || specs['availability'] || 'Open'}</div>
                    </div>
                    <div class="jc-spec-cell">
                        <div class="jc-spec-icon-wrap"><i class="fas fa-tools"></i></div>
                        <div class="jc-spec-label">${isJob ? 'Required Skills' : 'Highlights'}</div>
                        <div class="jc-spec-value" style="font-size:11px;">${specs['key skills'] || specs['service highlights'] || '-'}</div>
                    </div>
                    <div class="jc-spec-cell">
                        <div class="jc-spec-icon-wrap"><i class="fas fa-users"></i></div>
                        <div class="jc-spec-label">${isJob ? 'Vacancy Qty' : 'Payment'}</div>
                        <div class="jc-spec-value">${specs['positions available'] || specs['payment methods'] || '-'}</div>
                    </div>
                </div>

                ${cleanDesc ? `<div class="jc-desc-area"><div class="anim-desc-inner">${cleanDesc.replace(/\n/g, '<br>')}</div></div>` : ''}

                <div class="jc-card-footer">
                    <div class="jc-availability"><span class="jc-dot"></span> ${isJob ? 'Hiring Now' : 'Active'}</div>
                    <div style="display:flex; gap:8px;">
                        <a href="https://t.me/${tgUser || '+'+intPhone}" target="_blank" class="jc-cta-btn" style="background:#0088cc;"><i class="fab fa-telegram-plane"></i></a>
                        <a href="https://wa.me/${intPhone}?text=${encodeURIComponent("I'm inquiring about: " + product.name)}" target="_blank" class="jc-cta-btn" style="background:#25d366;"><i class="fab fa-whatsapp"></i></a>
                        <a href="tel:+${intPhone}" class="jc-cta-btn"><i class="fas fa-phone"></i> ${isJob ? 'Apply' : 'Call'}</a>
                    </div>
                </div>
                <div style="background: #1a1a1a; padding: 9px 22px; display: flex; align-items: center; justify-content: center; border-top: 1px solid #1a1a1a; border-radius: 0 0 18px 18px;">
                    <span style="font-size: 11px; color: #555570; letter-spacing: 0.06em;">wanagebya.com</span>
                </div>
            </div>`;

    } else if (
        product.subcategory === 'Computers & Laptops' ||
        product.subcategory === 'Computer' ||
        product.subcategory === 'Laptop' ||
        product.subcategory === 'Laptops' ||
        product.subcategory === 'Desktop Computer' ||
        product.subcategory === 'Desktop Computers' ||
        product.subcategory === 'Tablet' ||
        product.subcategory === 'Tablets' ||
        product.subcategory === 'Mobile Phones' ||
        product.subcategory === 'Mobile Phone' ||
        product.subcategory === 'Phone' ||
        product.subcategory === 'Smartphone' ||
        (product.category === 'Electronics' && product.subcategory)
    ) {
        // ── ELECTRONICS / COMPUTER SPEC CARD ──
        modalContent.style.padding = '0';
        modalContent.style.background = 'transparent';

        const specs = getProductSpecs(product);
        const hasStructuredSpecs = product.specs && typeof product.specs === 'object' && Object.keys(product.specs).length > 0;
        const introLines = [];
        if (hasStructuredSpecs) {
            // New listings: description is pure free text, no spec lines mixed in
            (product.description || '').split('\n').forEach(line => {
                if (line.trim()) introLines.push(line.trim());
            });
        } else {
            // Legacy listings: specs were mixed into the description as "key: value" lines
            (product.description || '').split('\n').forEach(line => {
                const m = line.match(/^[-\s]*([^:]+):\s*(.+)$/);
                if (!m && line.trim() && !line.trim().startsWith('-')) introLines.push(line.trim());
            });
        }

        const PHONE_SUBS = ['Mobile Phones','Mobile Phone','Phone','Smartphone'];
        const isMobile = PHONE_SUBS.includes(product.subcategory);

        // Computer/Laptop/Desktop only — taller photo area + no bottom
        // fade, since that gradient was darkening/hiding the lower part
        // of laptop photos. Every other subcategory (phones, tablets,
        // other electronics) keeps the original 260px + gradient look.
        const COMPUTER_SUBS = ['Computer','Computers & Laptops','Laptop','Laptops','Desktop Computer','Desktop Computers'];
        const isComputerSub = COMPUTER_SUBS.includes(product.subcategory);
        const photoHeight = isComputerSub ? 320 : 260;

        const brand    = specs['brand'] || '';
        const model    = specs['model'] || '';
        const cpu      = specs['processor'] || specs['cpu'] || '-';
        const ram      = specs['ram'] || specs['memory'] || '-';
        const storage  = specs['storage'] || '-';
        const display  = specs['display'] || specs['screen size'] || '-';
        const gpu      = specs['graphics'] || specs['gpu'] || '-';
        const battery  = specs['battery life'] || specs['battery'] || '-';
        const os       = specs['operating system'] || specs['os'] || '-';
        const warranty = specs['warranty'] || '-';
        const features = specs['features'] || '';
        const condition= specs['condition'] || product.status_condition || '-';
        const camera   = specs['camera'] || specs['main camera'] || '-';
        const network  = specs['network'] || specs['connectivity'] || '-';
        const simSlots = specs['sim slots'] || specs['sim'] || '-';
        const color    = specs['color'] || specs['colour'] || '';
        const subtitle = (brand ? brand + ' · ' : '') + (model ? model + ' · ' : '') + (product.subcategory || product.category);

        const stockColor = (!product.stock_status || product.stock_status === 'in_stock') ? '#2ed573'
            : product.stock_status === 'limited' ? '#F5A623' : '#ef4444';
        const stockLabel = (!product.stock_status || product.stock_status === 'in_stock') ? 'IN STOCK'
            : product.stock_status === 'limited' ? 'LIMITED STOCK' : 'OUT OF STOCK';

        // ── MEDIA COLUMN: photo + thumbnails ──
        const elecMediaHTML =
            '<div id="elecPhotoWrap" class="elec-photo-wrap" style="position:relative;height:' + photoHeight + 'px;background:#131e2e;overflow:hidden;display:flex;align-items:center;justify-content:center;">'
          + (product.image ? '<img id="elecMainPhoto" src="' + product.image + '" style="width:100%;height:100%;object-fit:contain;display:block;">' : '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#334;font-size:2rem;">🖥️</div>')
          + (isComputerSub ? '' : '<div style="position:absolute;left:0;right:0;bottom:0;height:60px;background:linear-gradient(transparent,rgba(15,22,35,0.85));pointer-events:none;"></div>')
          + '</div>'
          + buildThumbStrip(getProductGalleryImages(product), 'elecMainPhoto', { bg: '#0f1623', padding: '8px 20px' });

        // ── INFO COLUMN: header, seller, specs, description, actions ──
        const elecInfoHTML =
            '<div style="padding:18px 20px 14px;border-bottom:1px solid rgba(255,255,255,0.07);">'
          + '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:8px;">'
          + '<span style="display:inline-flex;align-items:center;gap:5px;background:' + stockColor + '22;border:1px solid ' + stockColor + ';border-radius:20px;padding:3px 10px;font-size:0.65rem;font-weight:800;color:' + stockColor + ';">'
          + '<span style="width:6px;height:6px;border-radius:50%;background:' + stockColor + ';"></span>' + stockLabel + '</span>'
          + '<div style="text-align:right;">'
          + (product.price ? '<div style="font-size:1.05rem;font-weight:700;color:#e53935;font-variant-numeric:tabular-nums;">' + product.price.toLocaleString() + ' <span style="font-size:0.9rem;color:#e53935;">ETB</span></div>' : '<div style="font-size:1.05rem;color:#e53935;font-weight:700;">Negotiable</div>')
          + '</div></div>'
          + '<div style="font-size:1.1rem;font-weight:700;color:white;margin-bottom:3px;">' + product.name + '</div>'
          + '<div style="font-size:0.8rem;color:#6b7280;">' + subtitle + '</div>'
          + '</div>'
          + '<div style="display:flex;align-items:center;gap:10px;padding:12px 20px;border-bottom:1px solid rgba(255,255,255,0.06);">'
          + '<img src="' + avatarUrl + '" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid #F5A623;flex-shrink:0;" onerror="this.src=&quot;https://ui-avatars.com/api/?name=Seller&background=1a8fff&color=fff&quot;">'
          + '<div><div style="font-size:0.82rem;font-weight:700;color:#e2e8f0;">' + sellerName + '</div>'
          + '<div style="font-size:0.72rem;color:#4a90d9;">📞 +' + intPhone + '</div></div>'
          + (isVerified ? '<span style="margin-left:auto;font-size:0.68rem;color:#2ed573;background:rgba(34,197,94,0.1);border:1px solid #2ed573;border-radius:20px;padding:2px 8px;font-weight:700;"><i class="fas fa-check-circle"></i> Verified</span>' : '')
          + '</div>'
          + (!isMobile ? '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;">'
          + specCell('fas fa-microchip', 'Processor', cpu)
          + specCell('fas fa-hdd', 'Storage', storage)
          + specCell('fas fa-memory', 'RAM', ram)
          + specCell('fas fa-desktop', 'Display', display)
          + specCell('fas fa-th-large', 'Graphics', gpu)
          + specCell('fas fa-shield-alt', 'Warranty', warranty)
          + '</div>' : '')
          + (isMobile ? '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;">'
          + specCell('fas fa-camera', 'Camera', camera)
          + specCell('fas fa-hdd', 'Storage', storage)
          + specCell('fas fa-memory', 'RAM', ram)
          + specCell('fas fa-mobile-alt', 'Display', display)
          + specCell('fas fa-battery-full', 'Battery', battery)
          + specCell('fas fa-shield-alt', 'Warranty', warranty)
          + '</div>' : '')
          + (isMobile && (network !== '-' || simSlots !== '-') ? '<div style="display:grid;grid-template-columns:1fr 1fr;">'
          + specCell('fas fa-wifi', 'Network', network)
          + specCell('fas fa-sim-card', 'SIM Slots', simSlots)
          + '</div>' : '')
          + (features ? '<div style="padding:12px 20px;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;flex-wrap:wrap;gap:6px;">'
          + features.split(',').map(function(f){ return '<span style="background:rgba(26,143,255,0.12);border:1px solid rgba(26,143,255,0.3);color:#c8e6c9;border-radius:20px;padding:3px 10px;font-size:0.7rem;font-weight:600;">' + f.trim() + '</span>'; }).join('')
          + '</div>' : '')
          + '<div style="display:flex;border-bottom:1px solid rgba(255,255,255,0.06);">'
          + miniBar('OS', os)
          + (isMobile && color ? miniBar('Color', color) : miniBar('Condition', condition))
          + miniBar('Location', product.location || '-')
          + '</div>'
          + (isMobile ? '<div style="display:flex;border-bottom:1px solid rgba(255,255,255,0.06);">'
          + miniBar('Condition', condition)
          + miniBar('Warranty', warranty)
          + miniBar('OS', os)
          + '</div>' : '')
          + (introLines.length ? '<div style="padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.06);">'
          + '<div style="font-size:0.68rem;font-weight:700;color:#6b7280;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:6px;">Description</div>'
          + '<div class="anim-desc-wrap dark"><p class="anim-desc-inner" style=\\"font-size:0.82rem;color:#cbd5e1;line-height:1.6;margin:0;white-space:pre-wrap;\\">' + escapeHtml(introLines.join('\\n')) + '</p></div>'
          + '</div>' : '')
          + '<div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);">'
          + window.orderBtnHTML(product, true)
          + '<button onclick="window.addToCartFromModal()" style="width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;background:#F5A623;color:#1a1a1a;border:none;border-radius:12px;font-size:0.88rem;font-weight:800;cursor:pointer;font-family:Poppins,Arial,sans-serif;"><i class="fas fa-cart-plus"></i> Add to Cart</button>'
          + '</div>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;">'
          + '<a href="tel:+' + intPhone + '" style="display:flex;align-items:center;justify-content:center;gap:6px;padding:15px 10px;background:#1a1a1a;color:white;text-decoration:none;font-weight:700;font-size:0.82rem;border-right:1px solid rgba(255,255,255,0.07);"><i class="fas fa-phone"></i> Call</a>'
          + '<a href="https://wa.me/' + intPhone + '" target="_blank" style="display:flex;align-items:center;justify-content:center;gap:6px;padding:15px 10px;background:#075e54;color:white;text-decoration:none;font-weight:700;font-size:0.82rem;border-right:1px solid rgba(255,255,255,0.07);"><i class="fab fa-whatsapp"></i> WhatsApp</a>'
          + '<a href="https://t.me/' + (tgUser || '+' + intPhone) + '" target="_blank" style="display:flex;align-items:center;justify-content:center;gap:6px;padding:15px 10px;background:#0088cc;color:white;text-decoration:none;font-weight:700;font-size:0.82rem;"><i class="fab fa-telegram-plane"></i> Telegram</a>'
          + '</div>';

        modalContent.innerHTML =
            '<button onclick="window.closeProductModal()" style="position:absolute;top:14px;right:14px;z-index:99;background:rgba(255,255,255,0.15);border:none;color:white;width:34px;height:34px;border-radius:50%;font-size:1.3rem;cursor:pointer;display:flex;align-items:center;justify-content:center;">&times;</button>'
          + '<div style="background:#0f1623;border-radius:18px;overflow:hidden;font-family:Poppins,Arial,sans-serif;">'
          + '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:0;opacity:0.04;">'
          + '<div style="font-size:3.5rem;font-weight:900;color:white;">ዋና ገበያ</div>'
          + '<div style="font-size:1.2rem;color:white;">wanagebya.com</div>'
          + '</div>'
          + '<div class="elec-flex-wrap">'
          + '<div class="elec-info-col">' + elecInfoHTML + '</div>'
          + '<div class="elec-media-col">' + elecMediaHTML + '</div>'
          + '</div>'
          + '<div style="text-align:center;padding:8px;background:#0a0f1a;">'
          + '<span style="font-size:0.65rem;color:#334155;letter-spacing:0.1em;">ዋና ገበያ · wanagebya.com</span>'
          + '</div>'
          + '</div>';

    } else {
        // Restore standard modal layout & styles
        modalContent.style.padding = '';
        modalContent.style.background = '#fff';

        modalContent.innerHTML = `
            <button class="close-modal-btn" onclick="window.closeProductModal()">&times;</button>
            <div class="std-modal-photo-row" style="display:flex; gap:10px; align-items:flex-start; min-width:0;">
                ${buildThumbStrip(getProductGalleryImages(product), 'stdMainPhoto', { bg: 'transparent', vertical: true })}
                <div class="modal-img-wrapper" id="stdPhotoWrap" style="position:relative; flex:1; min-width:0; height:260px; background:#f7f8f6; border-radius:10px; overflow:hidden; display:flex; align-items:center; justify-content:center;">
                    <img id="stdMainPhoto" src="${product.image || ''}" alt="Product" style="border-radius: 10px; width: 100%; height: 100%; object-fit: contain;">
                </div>
            </div>
            <div class="modal-body" style="padding: 20px 0 0; min-width: 0;">
                <h2 style="font-size: 1.2rem; margin-bottom: 5px;">${escapeHtml(product.name)}</h2>
                
                <div class="seller-details-wrapper" style="margin: 15px 0; padding: 10px; background: #f9f9f9; border-radius: 12px; display: flex; align-items: center; gap: 10px; border: 1px solid #eee;">
                    <img src="${avatarUrl}" alt="Seller avatar" style="width: 45px; height: 45px; border-radius: 50%; object-fit: cover; border: 2px solid #0A291A;" onerror="this.onerror=null;this.src='https://ui-avatars.com/api/?name=Seller&background=1a8fff&color=fff';">
                    <div style="flex: 1;">
                        <h4 style="margin: 0; color: #333; font-size: 0.95rem; font-weight: 600;">Seller: ${sellerName}</h4>
                        <div style="margin-top:5px; font-size:0.8rem;">
                            ${isVerified 
                                ? `<span style="color:#2ed573; font-weight:bold;"><i class="fas fa-check-circle"></i> Verified Seller</span>` 
                                : `<span style="color:#888;"><i class="fas fa-shield-alt"></i> Community Seller</span>`}
                        </div>
                    </div>
                </div>

                <div class="modal-price" style="font-size: 1.05rem; color: #e53935; font-weight:700; margin-bottom:10px; font-variant-numeric:tabular-nums;">
                    ${product.price ? product.price.toLocaleString() : 'Negotiable'} ETB
                </div>

                <div style="margin-bottom:4px;">${getStockBadge(product.stock_status, product.quantity)}</div>
                
                <div class="anim-desc-wrap"><p class="anim-desc-inner modal-description" style="font-size: 0.9rem; line-height: 1.5; color:#555; white-space: pre-wrap; margin:0;">${escapeHtml(product.description) || "No description available."}</p></div>

                <div class="modal-flex-actions" style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap;">
                    <a href="tel:+${intPhone}" class="contact-btn" style="flex:1; text-align:center; padding:10px; background:#333; color:white; border-radius:8px; text-decoration:none;"><i class="fas fa-phone"></i> Call</a>
                    <a href="https://wa.me/${intPhone}?text=${encodeURIComponent('I am interested in ' + product.name + " on WanaGebya")}" target="_blank" class="contact-btn" style="flex:1; text-align:center; padding:10px; background:#25d366; color:white; border-radius:8px; text-decoration:none;"><i class="fab fa-whatsapp"></i> WhatsApp</a>
                    <a href="https://t.me/${tgUser || '+'+intPhone}" target="_blank" class="contact-btn" style="flex:1; text-align:center; padding:10px; background:#0088cc; color:white; border-radius:8px; text-decoration:none;"><i class="fab fa-telegram-plane"></i> Message</a>
                    <button onclick="window.shareProductFromModal('${product.id}', '${escapeJsAttr(product.name)}')" class="contact-btn" style="flex:1; text-align:center; padding:10px; background:#ffffff; color:#111; border:1.5px solid #ddd; border-radius:8px; cursor:pointer; font-weight:600;"><i class="fas fa-share-alt"></i> Share</button>
                    ${window.orderBtnHTML(product)}
                    <button onclick="window.addToCartFromModal()" class="contact-btn save-btn" style="width: 100%; text-align:center; padding:10px; background:#F5A623; color:#1a1a1a; border-radius:8px; border:none; cursor:pointer; font-weight:bold; margin-top:5px;"><i class="fas fa-shopping-cart"></i> Add to Cart</button>
                </div>
            </div>`;
    }

    modal.style.display = 'flex';
    document.body.style.overflow = "hidden";
    initModalMagnifier();
    initModalLightbox(product);

    // Computer/Laptop/Desktop only: size the photo box to the actual
    // image's own aspect ratio so the full picture fills the space
    // edge-to-edge, instead of rendering small inside a taller fixed
    // box with empty space around it. Every other subcategory keeps
    // the original fixed-height box untouched.
    (function fitComputerPhoto() {
        const COMPUTER_SUBS = ['Computer','Computers & Laptops','Laptop','Laptops','Desktop Computer','Desktop Computers'];
        if (!COMPUTER_SUBS.includes(product.subcategory)) return;
        const wrapEl = document.getElementById('elecPhotoWrap');
        const imgEl = document.getElementById('elecMainPhoto');
        if (!wrapEl || !imgEl) return;
        const fit = () => {
            if (!imgEl.naturalWidth || !imgEl.naturalHeight) return;
            const w = wrapEl.clientWidth;
            if (!w) return;
            const h = Math.max(220, Math.min(480, Math.round(w * imgEl.naturalHeight / imgEl.naturalWidth)));
            wrapEl.style.height = h + 'px';
        };
        imgEl.onload = fit; // also re-fits when a thumbnail swaps the main photo
        if (imgEl.complete && imgEl.naturalWidth) fit();
    })();
};

window.closeProductModal = () => {
    const modal = document.getElementById('productModal');
    if (modal) modal.style.display = 'none';
    if (_wgLightboxEl) _wgLightboxEl.classList.remove('open');
    document.body.style.overflow = "auto";
};

window.shareProductFromModal = (productId, productName) => {
    const baseUrl = window.location.href.split('?')[0].split('#')[0].replace('index.html', '');
    const shareUrl = `${baseUrl}product.html?id=${productId}`;
    const shareText = `Check out this ${productName} on WanaGebya Marketplace!`;

    if (navigator.share) {
        navigator.share({ title: productName, text: shareText, url: shareUrl }).catch(() => {});
    } else {
        window.open(
            'https://t.me/share/url?url=' + encodeURIComponent(shareUrl) + '&text=' + encodeURIComponent(shareText),
            '_blank'
        );
    }
};

// --- 7. AUTHENTICATION SYSTEM ---
let isSignUpMode = false;
let authMethod   = 'email'; // 'email' | 'phone'

// Supabase has no free phone/OTP auth without an SMS provider (Twilio, cost per
// message). To let people sign in with just a phone + password, we normalize
// the phone number and use it to build a fake internal email address, which
// becomes the real identifier Supabase Auth stores under the hood. The user
// never sees this email; profiles.phone_number keeps the real number.
function normalizeEthPhone(raw) {
    let p = String(raw || '').trim().replace(/[^\d+]/g, '');
    p = p.replace(/^\+/, '');
    if (p.startsWith('0') && p.length === 10)                     p = '251' + p.slice(1);
    else if (p.length === 9 && /^[79]/.test(p))                   p = '251' + p;
    return p; // expected shape: 251[79]XXXXXXXX (9 = Ethio Telecom, 7 = Safaricom Ethiopia)
}
function isValidEthPhone(p) {
    return /^251[79]\d{8}$/.test(p);
}
function phoneToPseudoEmail(p) {
    return p + '@phone.wanagebya.com';
}

// Switch between Email and Phone as the sign-in/sign-up identifier
window.switchAuthMethod = function(method) {
    authMethod = method;
    const btnEmail        = document.getElementById('authMethodEmail');
    const btnPhone        = document.getElementById('authMethodPhone');
    const label           = document.getElementById('authIdentifierLabel');
    const icon            = document.getElementById('authIdentifierIcon');
    const input           = document.getElementById('authEmail');
    const hint            = document.getElementById('authPhoneHint');
    const regPhoneField   = document.getElementById('regPhoneField');
    const forgotWrap      = document.getElementById('forgotPwdWrap');
    const phoneResetHint  = document.getElementById('phoneResetHint');

    const activePill   = "flex:1; padding:9px 6px; font-size:12.5px; font-weight:700; font-family:'Poppins',sans-serif; border:none; border-radius:8px; cursor:pointer; background:#fff; color:#0A291A; box-shadow:0 1px 3px rgba(0,0,0,0.08); transition:all 0.15s;";
    const inactivePill = "flex:1; padding:9px 6px; font-size:12.5px; font-weight:700; font-family:'Poppins',sans-serif; border:none; border-radius:8px; cursor:pointer; background:transparent; color:#6b7280; transition:all 0.15s;";
    if (btnEmail) btnEmail.style.cssText = (method === 'email') ? activePill : inactivePill;
    if (btnPhone) btnPhone.style.cssText = (method === 'phone') ? activePill : inactivePill;

    if (method === 'phone') {
        if (label) label.textContent   = 'Phone Number';
        if (icon)  icon.className      = 'fas fa-phone';
        if (input) { input.type = 'tel'; input.placeholder = '09XX XXX XXX'; }
        if (hint)  hint.style.display  = 'block';
        if (regPhoneField)  regPhoneField.style.display  = 'none';
        if (forgotWrap)     forgotWrap.style.display      = 'none';
        if (phoneResetHint) phoneResetHint.style.display  = 'block';
    } else {
        if (label) label.textContent   = 'Email Address';
        if (icon)  icon.className      = 'fas fa-envelope';
        if (input) { input.type = 'email'; input.placeholder = 'you@example.com'; }
        if (hint)  hint.style.display  = 'none';
        if (regPhoneField)  regPhoneField.style.display  = 'block';
        if (forgotWrap)     forgotWrap.style.display      = '';
        if (phoneResetHint) phoneResetHint.style.display  = 'none';
    }
    const toast = document.getElementById('authToast');
    if (toast) toast.style.display = 'none';
};

// Show inline toast inside the auth modal
function authToast(msg, type) {
    const t = document.getElementById('authToast');
    if (!t) return;
    t.style.display = 'block';
    t.style.background = type === 'error' ? '#fee2e2' : '#dcfce7';
    t.style.color     = type === 'error' ? '#991b1b' : '#166534';
    t.textContent = msg;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.display = 'none'; }, 4000);
}

// Switch between Sign In / Create Account tabs
window.switchAuthTab = function(mode) {
    isSignUpMode = (mode === 'signup');
    const tabLogin  = document.getElementById('authTabLogin');
    const tabSignup = document.getElementById('authTabSignup');
    const regFields = document.getElementById('registerFields');
    const submitBtn = document.getElementById('authSubmitBtn');
    const emailLabel = document.querySelector('#authPanelLogin label');

    const activeStyle   = 'flex:1; padding:14px 10px; font-size:13px; font-weight:600; font-family:Poppins,sans-serif; border:none; background:transparent; color:#0A291A; border-bottom:2.5px solid #F5A623; cursor:pointer;';
    const inactiveStyle = 'flex:1; padding:14px 10px; font-size:13px; font-weight:600; font-family:Poppins,sans-serif; border:none; background:transparent; color:#9ca3af; border-bottom:2.5px solid transparent; cursor:pointer;';

    if (isSignUpMode) {
        if (tabLogin)  tabLogin.style.cssText  = inactiveStyle;
        if (tabSignup) tabSignup.style.cssText = activeStyle;
        if (regFields) regFields.style.display = 'block';
        if (submitBtn) submitBtn.textContent   = 'Create My Account';
    } else {
        if (tabLogin)  tabLogin.style.cssText  = activeStyle;
        if (tabSignup) tabSignup.style.cssText = inactiveStyle;
        if (regFields) regFields.style.display = 'none';
        if (submitBtn) submitBtn.textContent   = 'Sign In to WanaGebya';
    }
    const toast = document.getElementById('authToast');
    if (toast) toast.style.display = 'none';
};

// Keep old toggleAuthMode as alias for scripts that call it
window.toggleAuthMode = function() {
    window.switchAuthTab(isSignUpMode ? 'login' : 'signup');
};

window.handleAuth = async function(e) {
    e.preventDefault();
    const identifierRaw = document.getElementById('authEmail').value.trim();
    const password       = document.getElementById('authPassword').value;
    const btn            = document.getElementById('authSubmitBtn');

    if (!identifierRaw || !password) { authToast('Please fill in all fields.', 'error'); return; }

    let email      = identifierRaw;
    let realPhone  = '';

    if (authMethod === 'phone') {
        const normalized = normalizeEthPhone(identifierRaw);
        if (!isValidEthPhone(normalized)) {
            authToast('Please enter a valid Ethiopian phone number, e.g. 0912345678.', 'error');
            return;
        }
        realPhone = '+' + normalized;
        email     = phoneToPseudoEmail(normalized); // internal identifier only, never shown to the user
    }

    const origText = btn.textContent;
    btn.disabled   = true;
    btn.textContent = 'Please wait…';

    if (isSignUpMode) {
        const fullName = document.getElementById('regName')?.value || '';
        const phone    = authMethod === 'phone' ? realPhone : (document.getElementById('regPhone')?.value || '');
        const location = document.getElementById('regLocation')?.value || '';
        const bio      = document.getElementById('regBio')?.value || '';

        const { data, error } = await _supabase.auth.signUp({
            email, password,
            options: { data: { full_name: fullName, phone_number: phone, location, bio, signup_source: 'market' } }
        });
        if (error) { authToast(error.message, 'error'); }
        else if (data && data.session) {
            // "Confirm email" is off in Supabase, so signUp already returns a live session —
            // the account is fully created and the person is logged in right now.
            authToast(`✓ Welcome to WanaGebya, ${fullName || 'there'}! Your account is ready.`, 'success');
            await window.updateUIForUser();
            setTimeout(() => window.toggleModal(), 2000);
        } else if (authMethod === 'phone') {
            authToast('✓ Account created! You can sign in now.', 'success');
            setTimeout(() => window.toggleModal(), 2500);
        } else {
            authToast('✓ Account created! Check your email to confirm.', 'success');
            setTimeout(() => window.toggleModal(), 2500);
        }
    } else {
        const { error } = await _supabase.auth.signInWithPassword({ email, password });
        if (error) {
            if (authMethod === 'phone' && /Invalid login credentials/i.test(error.message)) {
                authToast('No account found with that phone number, or the password is wrong.', 'error');
            } else if (authMethod === 'phone' && /Email not confirmed/i.test(error.message)) {
                authToast('Sign-in blocked: turn off "Confirm email" in Supabase Auth settings for phone accounts to work.', 'error');
            } else {
                authToast(error.message, 'error');
            }
        }
        else { window.toggleModal(); await window.updateUIForUser(); }
    }

    btn.disabled    = false;
    btn.textContent = origText;
};

// Ensure a `profiles` row exists for this user. Email/password sign-ups
// send full_name/phone/location through signUp()'s `options.data`, which a
// DB trigger normally turns into a profiles row. Google sign-ins skip that
// path entirely, so without this, Google users never get a profiles row
// and never show up in Admin > Registered Users. Safe to call on every
// page load: it's a no-op once the row exists.
window.ensureProfileExists = async function(user) {
    if (!user) return;
    try {
        const { data: existing } = await _supabase
            .from('profiles')
            .select('id')
            .eq('id', user.id)
            .maybeSingle();
        if (existing) return;

        const meta = user.user_metadata || {};
        await _supabase.from('profiles').upsert({
            id: user.id,
            email: user.email,
            full_name: meta.full_name || meta.name || (user.email ? user.email.split('@')[0] : 'New User'),
            avatar_url: meta.avatar_url || meta.picture || null,
            phone_number: meta.phone_number || meta.phone || null,
            location: meta.location || null,
            bio: meta.bio || null
        }, { onConflict: 'id', ignoreDuplicates: true });
    } catch (err) {
        console.warn('ensureProfileExists failed:', err);
    }
};

// Google One Tap — shows the native Google "Continue as [Name]" popup in the
// top-right corner for anonymous visitors. Uses Google Identity Services
// (loaded via the accounts.google.com/gsi/client script tag in index.html)
// plus Supabase's signInWithIdToken flow. A nonce is generated and hashed
// per Supabase/Google's recommended pattern so the ID token can't be replayed.
const GOOGLE_ONE_TAP_CLIENT_ID = '272992224183-q8enj9nbbrcno23e775fiavmc5mclvl4.apps.googleusercontent.com';

async function generateOneTapNonce() {
    const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
    const encoded = new TextEncoder().encode(raw);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hashed = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    return [raw, hashed];
}

window.handleGoogleOneTapResponse = async function(response) {
    try {
        const { data, error } = await _supabase.auth.signInWithIdToken({
            provider: 'google',
            token: response.credential,
            nonce: window.__oneTapNonce
        });
        if (error) {
            console.warn('Google One Tap sign-in failed:', error.message);
            return;
        }
        if (data?.user) {
            await window.ensureProfileExists(data.user);
            await window.updateUIForUser();
        }
    } catch (err) {
        console.warn('Google One Tap sign-in error:', err);
    }
};

window.initGoogleOneTap = async function() {
    // Don't prompt users who are already signed in.
    const { data: { session } } = await _supabase.auth.getSession();
    if (session) return;

    // The GSI script loads with async/defer, so it may not be ready yet
    // when DOMContentLoaded fires — poll briefly for it.
    let attempts = 0;
    while (!(window.google && window.google.accounts && window.google.accounts.id) && attempts < 20) {
        await new Promise(r => setTimeout(r, 250));
        attempts++;
    }
    if (!(window.google && window.google.accounts && window.google.accounts.id)) return;

    const [nonce, hashedNonce] = await generateOneTapNonce();
    window.__oneTapNonce = nonce;

    google.accounts.id.initialize({
        client_id: GOOGLE_ONE_TAP_CLIENT_ID,
        callback: window.handleGoogleOneTapResponse,
        nonce: hashedNonce,
        auto_select: false,
        cancel_on_tap_outside: true,
        use_fedcm_for_prompt: true
    });

    google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed()) {
            console.warn('[One Tap] not displayed — reason:', notification.getNotDisplayedReason());
        } else if (notification.isSkippedMoment()) {
            console.warn('[One Tap] skipped — reason:', notification.getSkippedReason());
        } else if (notification.isDismissedMoment()) {
            console.warn('[One Tap] dismissed — reason:', notification.getDismissedReason());
        }
    });
};

window.updateUIForUser = async function() {
    const { data: { user } } = await _supabase.auth.getUser();
    const signInBtn = document.getElementById('signInBtn');
    const userWelcome = document.getElementById('userWelcome');
    const userNameElem = document.getElementById('userName');
    const signOutBtn = document.getElementById('signOutBtn');
    const adminLink = document.getElementById('adminNavLink');

if (user) {
    if (signInBtn) signInBtn.style.display = 'none';
    if (userWelcome) userWelcome.style.display = 'flex';
    if (signOutBtn) signOutBtn.style.display = 'block';

    await window.ensureProfileExists(user);

    const { data: profile } = await _supabase
        .from('profiles')
        .select('full_name, is_admin')
        .eq('id', user.id)
        .maybeSingle();

    if (userNameElem) userNameElem.innerText = profile?.full_name ? profile.full_name.split(' ')[0] : "Member";
    if (adminLink && profile?.is_admin) adminLink.style.display = 'flex';
    if (mobileAdminLink && profile?.is_admin) mobileAdminLink.style.display = 'flex';
} else {
    if (signInBtn) signInBtn.style.display = 'block';
    if (userWelcome) userWelcome.style.display = 'none';
    if (signOutBtn) signOutBtn.style.display = 'none';
    if (adminLink) adminLink.style.display = 'none';
    if (mobileAdminLink) mobileAdminLink.style.display = 'none';
}
};

window.checkAuthToSell = async function(event) {
    if(event) event.preventDefault();
    const { data: { user } } = await _supabase.auth.getUser();
    if (user) { window.location.href = "sell.html"; }
    else { window.toggleModal(); }
};

window.handleSignOut = async function() {
    await _supabase.auth.signOut();
    window.location.href = 'index.html';
};

window.toggleModal = () => {
    const modal = document.getElementById('authModal');
    if (modal) {
        const isFlex = modal.style.display === 'flex';
        modal.style.display = isFlex ? 'none' : 'flex';
        document.body.style.overflow = isFlex ? 'auto' : 'hidden';
        if (!isFlex) {
            // Reset to Sign In tab every time modal opens
            window.switchAuthTab('login');
            const toast = document.getElementById('authToast');
            if (toast) toast.style.display = 'none';
        }
    }
};

// --- 8. ADMIN & USER MGMT ---
window.loadUsers = async function() {
    const list = document.getElementById('userList');
    if (!list) return;
    list.innerHTML = "<div class='loading-spinner'><i class='fas fa-sync fa-spin'></i> Syncing...</div>";

    const { data: users, error } = await _supabase.rpc('admin_list_profiles');

    if (error || !users) {
        list.innerHTML = `<p style="color:#ff4757; padding:20px;">Error: ${error?.message || 'Unauthorized'}</p>`;
        return;
    }

    list.innerHTML = `
        <div style="overflow-x:auto;">
            <table style="width:100%; border-collapse:collapse;">
                <thead>
                    <tr style="text-align:left; border-bottom:2px solid #f7f8f6; color:#888;">
                        <th style="padding:15px;">USER INFO</th>
                        <th style="padding:15px;">LOCATION</th>
                        <th style="padding:15px;">JOINED</th>
                        <th style="padding:15px;">ROLE</th>
                        <th style="padding:15px;">STATUS</th>
                        <th style="padding:15px; text-align:right;">ACTIONS</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(u => `
                        <tr style="border-bottom:1px solid #f7f8f6;">
                            <td style="padding:10px 15px;"><strong>${u.full_name || 'Member'}</strong><br><small style="color:#888;">${u.email || 'N/A'}</small></td>
                            <td style="padding:10px 15px; font-size:0.85rem;">${u.location || 'Addis Ababa'}</td>
                            <td style="padding:10px 15px; font-size:0.85rem;">${u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}</td>
                            <td style="padding:10px 15px;">${u.is_admin ? 'Admin 🛡️' : 'User 👤'}</td>
                            <td style="padding:10px 15px;">${u.is_verified ? '<span style="color:#2ed573; font-weight:bold;">VERIFIED</span>' : '<span style="color:#888;">GUEST</span>'}</td>
                            <td style="padding:10px 15px; text-align:right;">
                                <button onclick="window.toggleVerification('${u.id}', ${u.is_verified})" style="padding:5px 10px; background:#F5A623; color:#1a1a1a; border:none; border-radius:4px; cursor:pointer;">Toggle Verify</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>`;
};

window.deleteUser = async function(userId, identifier) {
    if (!confirm(`⚠️ DANGER: Are you sure you want to permanently delete ${identifier}?`)) return;
    try {
        const { error } = await _supabase.from('profiles').delete().eq('id', userId);
        if (error) throw error;
        alert("User deleted successfully.");
        await window.loadUsers();
    } catch (err) {
        alert("Failed to delete user: " + err.message);
    }
};

window.toggleVerification = async (userId, currentStatus) => {
    if (!confirm(`Are you sure you want to ${currentStatus ? 'unverify' : 'verify'} this seller?`)) return;
    const { error } = await _supabase.from('profiles').update({ is_verified: !currentStatus }).eq('id', userId);
    if (error) { alert("Verification update failed: " + error.message); return; }
    alert(`Seller successfully ${currentStatus ? 'unverified' : 'verified'}!`);
    window.loadUsers();
};

// --- 9. PROFILE MANAGEMENT ---
window.loadUserProfile = async function() {
    const { data: { user } } = await _supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await _supabase.from('profiles').select('id, full_name, is_admin, created_at, last_seen, bio, avatar_url, location, is_owner, phone_number, is_verified, updated_at, phone, role').eq('id', user.id).maybeSingle();
    if (profile) {
        const nameElem = document.getElementById('profileName');
        const emailElem = document.getElementById('profileEmail');
        const avatarElem = document.getElementById('profileAvatar');
        const badgeElem = document.getElementById('verificationBadge');
        if (nameElem) nameElem.innerText = profile.full_name || "Member";
        if (emailElem) emailElem.innerText = user.email;
        if (avatarElem) avatarElem.src = profile.avatar_url || '';
        if (badgeElem) {
            badgeElem.innerText = profile.is_verified ? "Verified Seller" : "Community Seller";
            badgeElem.style.background = profile.is_verified ? "#2ed573" : "#888";
        }
    }
};

window.updateProfileInfo = async function(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const fileInput = document.getElementById('editAvatar');
    const file = fileInput ? fileInput.files[0] : null;
    btn.disabled = true; btn.innerText = "Processing...";
    const { data: { user } } = await _supabase.auth.getUser();
    let avatarUrl = null;
    if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}/avatar_${Date.now()}.${fileExt}`;
        const { error: uploadError } = await _supabase.storage.from('avatars').upload(fileName, file);
        if (!uploadError) {
            const { data } = _supabase.storage.from('avatars').getPublicUrl(fileName);
            avatarUrl = data.publicUrl;
        }
    }
    const updates = {
        full_name: document.getElementById('editFullName').value,
        phone: document.getElementById('editPhone').value,
    };
    if (avatarUrl) updates.avatar_url = avatarUrl;
    const { error } = await _supabase.from('profiles').update(updates).eq('id', user.id);
    if (!error) { alert("Profile Updated!"); location.reload(); }
    else { alert("Error: " + error.message); }
    btn.disabled = false;
};

// --- 10. SUPPORT & MISC LOGIC ---
window.toggleSupportModal = function() {
    const modal = document.getElementById('supportModal');
    if (!modal) return;
    const isHidden = modal.style.display === 'none' || modal.style.display === '';
    modal.style.display = isHidden ? 'flex' : 'none';
};

window.handleSupportSubmit = async function(event) {
    event.preventDefault();
    const email = document.getElementById('supportEmail').value;
    const subject = document.getElementById('supportSubject').value;
    const message = document.getElementById('supportMessage').value;
    const submitBtn = event.target.querySelector('button');
    const originalText = submitBtn.innerText;
    submitBtn.innerText = "Sending..."; submitBtn.disabled = true;
    try {
        const { error } = await _supabase.from('support_tickets').insert([{ user_email: email, subject, message, is_resolved: false }]);
        if (error) throw error;
        alert("Thank you! Your message has been sent to WanaGebya Support.");
        event.target.reset();
        window.toggleSupportModal();
    } catch (err) {
        alert("Failed to send message: " + err.message);
    } finally {
        submitBtn.innerText = originalText; submitBtn.disabled = false;
    }
};

window.shareToWhatsApp = function() {
    const text = encodeURIComponent("Check out WanaGebya - The best place to buy & sell in Ethiopia! " + window.location.href);
    window.open(`https://wa.me/?text=${text}`, '_blank');
};

window.shareToFacebook = function() {
    const url = encodeURIComponent(window.location.href);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
};

window.shareToTelegram = function() {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent("Check out this awesome find on WanaGebya!");
    window.open(`https://t.me/share/url?url=${url}&text=${text}`, '_blank');
};

let isAmharic = false;

// ── Full translation map (English ↔ Amharic) ──
const TRANSLATIONS = {
    en: {
        // Nav
        'Home': 'Home', 'Sell Item': 'Sell Item', 'My Items': 'My Items',
        'Cart': 'Cart', 'Admin': 'Admin', 'Sell': 'Sell', 'Items': 'Items',
        // Filters
        'All': 'All', 'Featured': 'Featured',
        // Sort
        '🆕 Newest First': '🆕 Newest First',
        '💰 Price: Low to High': '💰 Price: Low to High',
        '💎 Price: High to Low': '💎 Price: High to Low',
        '🌍 All Locations': '🌍 All Locations',
        // Buttons & labels
        'Contact Us': 'Contact Us', 'Call Now': 'Call Now',
        'Full Details': 'Full Details', 'Share': 'Share',
        'Add to Cart': 'Add to Cart', 'Save': 'Save',
        'Call': 'Call', 'Message': 'Message', 'WhatsApp': 'WhatsApp',
        'Send Message': 'Send Message', 'Sign In': 'Sign In',
        'Sign Out': 'Sign Out', 'Welcome Back': 'Welcome Back',
        'Featured Partner': 'Featured Partner',
        'View Details': 'View Details',
        'Back to Catalog': 'Back to Catalog',
        'Copy Link': 'Copy Link',
        '✓ Link copied to clipboard!': '✓ Link copied to clipboard!',
        'Share this item': 'Share this item',
        'Verified Merchant': 'Verified Merchant', 'Member': 'Member',
        'Loading...': 'Loading...',
        '👋 Hello! Welcome! Need help with buying or selling?': '👋 Hello! Welcome! Need help with buying or selling?',
        'Contact WanaGebya Support': 'Contact WanaGebya Support',
        'Join Telegram Channel': 'Join Telegram Channel',
        'Share on Telegram': 'Share on Telegram',
        'Share on WhatsApp': 'Share on WhatsApp',
        'Share on Facebook': 'Share on Facebook',
        'No description provided.': 'No description provided.',
        'Call Seller': 'Call Seller',
        'Message on Telegram': 'Message on Telegram',
        'Message on WhatsApp': 'Message on WhatsApp',
    },
    am: {
        // Nav
        'Home': 'መነሻ', 'Sell Item': 'ይሽጡ', 'My Items': 'እቃዎቼ',
        'Cart': 'ጋሪ', 'Admin': 'አስተዳዳሪ', 'Sell': 'ይሽጡ', 'Items': 'እቃዎቼ',
        // Filters
        'All': 'ሁሉም', 'Featured': 'ልዩ',
        // Sort
        '🆕 Newest First': '🆕 አዲስ መጀመሪያ',
        '💰 Price: Low to High': '💰 ዋጋ፡ ከዝቅ ወደ ከፍ',
        '💎 Price: High to Low': '💎 ዋጋ፡ ከከፍ ወደ ዝቅ',
        '🌍 All Locations': '🌍 ሁሉም ቦታዎች',
        // Buttons & labels
        'Contact Us': 'ያግኙን', 'Call Now': 'አሁን ይደውሉ',
        'Full Details': 'ሙሉ ዝርዝር', 'Share': 'አጋሩ',
        'Add to Cart': 'ወደ ጋሪ ጨምር', 'Save': 'አስቀምጥ',
        'Call': 'ይደውሉ', 'Message': 'መልዕክት', 'WhatsApp': 'ዋትስአፕ',
        'Send Message': 'መልዕክት ይላኩ', 'Sign In': 'ይግቡ',
        'Sign Out': 'ይውጡ', 'Welcome Back': 'እንኳን ደህና መጡ',
        'Featured Partner': 'ልዩ አጋር',
        'View Details': 'ዝርዝር ይመልከቱ',
        'Back to Catalog': 'ወደ ዝርዝር ተመለስ',
        'Copy Link': 'ሊንክ ቅዱ',
        '✓ Link copied to clipboard!': '✓ ሊንክ ተቀድቷል!',
        'Share this item': 'ይህን እቃ አጋሩ',
        'Verified Merchant': 'የተረጋገጠ ነጋዴ', 'Member': 'አባል',
        'Loading...': 'በመጫን ላይ...',
        '👋 Hello! Welcome! Need help with buying or selling?': '👋 ሰላም! እንኳን ደህና መጡ! ለመግዛት ወይም ለመሸጥ እርዳታ ይፈልጋሉ?',
        'Contact WanaGebya Support': 'የWanaGebya ድጋፍ ያግኙ',
        'Join Telegram Channel': 'ቴሌግራም ቻናል ይቀላቀሉ',
        'Share on Telegram': 'በቴሌግራም አጋሩ',
        'Share on WhatsApp': 'በዋትስአፕ አጋሩ',
        'Share on Facebook': 'በፌስቡክ አጋሩ',
        'No description provided.': 'መግለጫ አልቀረበም።',
        'Call Seller': 'ሻጩን ይደውሉ',
        'Message on Telegram': 'በቴሌግራም ይላኩ',
        'Message on WhatsApp': 'በዋትስአፕ ይላኩ',
    }
};

window.toggleLanguage = function() {
    isAmharic = !isAmharic;
    const lang = isAmharic ? 'am' : 'en';
    const t = TRANSLATIONS[lang];

    // Update lang toggle button label
    const langTextEl = document.getElementById('langText');
    if (langTextEl) langTextEl.innerText = isAmharic ? 'English' : 'አማርኛ';

    // Translate all [data-am] elements (legacy support)
    document.querySelectorAll('[data-am]').forEach(el => {
        const currentText = el.innerText.trim();
        const stored = el.getAttribute('data-am');
        el.innerText = stored;
        el.setAttribute('data-am', currentText);
    });

    // Translate text nodes using the map
    document.querySelectorAll('[data-translate]').forEach(el => {
        const key = el.getAttribute('data-translate');
        if (t[key]) el.innerText = t[key];
    });

    // Translate placeholders
    document.querySelectorAll('[data-am-placeholder]').forEach(el => {
        const amPh = el.getAttribute('data-am-placeholder');
        const enPh = el.getAttribute('data-en-placeholder') || el.placeholder;
        if (!el.getAttribute('data-en-placeholder')) el.setAttribute('data-en-placeholder', el.placeholder);
        el.placeholder = isAmharic ? amPh : el.getAttribute('data-en-placeholder');
    });

    // Translate select option text
    document.querySelectorAll('option[data-am]').forEach(opt => {
        const cur = opt.textContent.trim();
        const am = opt.getAttribute('data-am');
        opt.textContent = am;
        opt.setAttribute('data-am', cur);
    });

    // Store preference
    localStorage.setItem('wg_lang', lang);
    document.documentElement.lang = isAmharic ? 'am' : 'en';
};

// Auto-apply saved language on page load
window.applyStoredLanguage = function() {
    const saved = localStorage.getItem('wg_lang');
    if (saved === 'am') window.toggleLanguage();
};


async function postToSocialMedia(product) {
    // Secure path: bot token lives only in Supabase Edge Function secrets.
    // Supports a single image field or an array — adjust the field names
    // below if your `products` table uses different column names.
    let images = [];
    if (Array.isArray(product.images)) {
        images = product.images.filter(Boolean);
    } else if (typeof product.images === 'string') {
        try { images = JSON.parse(product.images); } catch (_) { images = [product.images]; }
    } else if (product.image) {
        images = [product.image];
    }

    await _supabase.functions.invoke('telegram-announce', {
        body: {
            name: product.name,
            price: product.price,
            location: product.location,
            category: product.category,
            description: product.description,
            id: product.id,
            images
        }
    }).catch(err => console.log("Telegram notification silently failed", err));
}


// --- UPDATE THIS IN script.js ---
window.generateItemHTML = function(item) {
    // 1. PROFESSIONAL JOB LISTING VIEW
    if (item.category === 'Jobs') {
        return `
            <div class="job-card" onclick="showProductDetails('${item.id}')">
                <div class="job-badge"><i class="fas fa-briefcase"></i> ${escapeHtml(item.job_type) || 'Full-Time'}</div>
                <h3 class="job-title">${escapeHtml(item.title)}</h3>
                <div class="job-meta">
                    <span><i class="fas fa-building"></i> ${escapeHtml(item.company) || 'Private Employer'}</span>
                    <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(item.location)}</span>
                </div>
                <div class="job-footer">
                    <span class="job-salary">${item.price} ETB / Month</span>
                    <button class="job-apply-btn">Details</button>
                </div>
            </div>`;
    } 
    
    // 2. PROFESSIONAL SERVICE PROVIDER VIEW
    if (item.category === 'Services') {
        return `
            <div class="service-card" onclick="showProductDetails('${item.id}')">
                <div class="service-image-container">
                    <img src="${item.image_url}" onerror="this.src='https://via.placeholder.com/300x150?text=Service'">
                    <div class="service-status">Verified</div>
                </div>
                <div class="service-info">
                    <h3 class="service-title">${escapeHtml(item.title)}</h3>
                    <p class="service-price">Starting: <strong>${item.price} ETB</strong></p>
                </div>
            </div>`;
    }

    // 3. STANDARD PRODUCT VIEW (Electronics, Furniture, etc.)
    return `
        <div class="product-card" onclick="showProductDetails('${item.id}')">
            <div class="product-image-container">
                <img src="${item.image_url}" alt="${escapeHtml(item.title)}">
            </div>
            <div class="product-info">
                <h3>${escapeHtml(item.title)}</h3>
                <p class="price">${item.price} ETB</p>
                <p class="location"><i class="fas fa-map-marker-alt"></i> ${item.location}</p>
            </div>
        </div>`;
};


// Auto-popup inviting people to join the Telegram channel — shows once
// per visitor (tracked via localStorage), 3 seconds after page load.
function showTGPopupAuto() {
    if (!localStorage.getItem('tg_popup_seen')) {
        setTimeout(() => {
            document.getElementById('tg-popup')?.classList.add('tg-popup-show');
        }, 3000);
    }
}

function closeTGPopup() {
    document.getElementById('tg-popup')?.classList.remove('tg-popup-show');
    localStorage.setItem('tg_popup_seen', 'true');
}

window.onload = showTGPopupAuto;




// ── PRODUCT PHOTO FRAMES: blurred fill behind the photo in the detail view ──
// The whole photo stays visible (never cropped); the empty bands beside a tall or wide
// photo are filled with a blurred, darkened copy of the same picture.
(function () {
    function setup(wrap, img) {
        if (!wrap || !img || wrap.querySelector(':scope > .pm-blur')) return;
        const blur = document.createElement('div');
        blur.className = 'pm-blur';
        blur.setAttribute('aria-hidden', 'true');
        wrap.insertBefore(blur, wrap.firstChild);
        const sync = () => {
            const src = img.currentSrc || img.getAttribute('src') || '';
            blur.style.backgroundImage = src ? 'url("' + src.replace(/"/g, '%22') + '")' : 'none';
        };
        sync();
        new MutationObserver(sync).observe(img, { attributes: true, attributeFilter: ['src'] });
        img.addEventListener('load', sync);
    }
    function enhance() {
        const modal = document.getElementById('productModal');
        if (!modal) return;
        setup(modal.querySelector('#stdPhotoWrap'), modal.querySelector('#stdMainPhoto'));
        setup(modal.querySelector('#elecPhotoWrap'), modal.querySelector('#elecMainPhoto'));
    }
    function init() {
        const modal = document.getElementById('productModal');
        if (!modal) return;
        new MutationObserver(enhance).observe(modal, { childList: true, subtree: true });
        enhance();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();


/* ============================================================
   ORDERS — "Place order" button + order form (saved in the
   marketplace_orders table, then sent to the seller on WhatsApp)
   ============================================================ */
(function () {
    'use strict';

    window.orderBtnHTML = function (product, dark) {
        injectStyles();
        if (!product || product.category === 'Jobs' || product.category === 'Services') return '';
        const out = product.stock_status === 'out_of_stock';
        const cls = 'order-now-btn' + (dark ? ' dark' : '');
        if (out) {
            return '<button type="button" class="' + cls + '" disabled><i class="fas fa-ban"></i> Out of stock</button>';
        }
        return '<button type="button" class="' + cls + '" onclick="window.openOrderForm()">' +
               '<i class="fas fa-shopping-bag"></i> <span>ትዕዛዝ ያስገቡ / Place order</span></button>';
    };

    function money(n) {
        return 'Br' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    function sellerPhone(p) {
        const raw = String(p.seller_phone || '').replace(/\D/g, '');
        if (!raw) return '';
        return raw.startsWith('0') ? '251' + raw.substring(1) : raw;
    }
    function loadSaved() {
        try { return JSON.parse(localStorage.getItem('wana_order_info') || '{}') || {}; } catch (e) { return {}; }
    }
    function saveInfo(o) {
        try { localStorage.setItem('wana_order_info', JSON.stringify(o)); } catch (e) {}
    }
    function uuid() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
        });
    }

    function injectStyles() {
        if (document.getElementById('order-form-styles')) return;
        const st = document.createElement('style');
        st.id = 'order-form-styles';
        st.textContent = `
        .order-now-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:13px 14px;margin-top:5px;background:#922b27;color:#fff;border:none;border-radius:8px;font:700 .95rem 'Poppins','Noto Sans Ethiopic',Arial,sans-serif;cursor:pointer;box-shadow:0 2px 0 rgba(0,0,0,.12);transition:background .15s,transform .05s}
        .order-now-btn:hover{background:#7d221f}
        .order-now-btn:active{transform:translateY(1px)}
        .order-now-btn:disabled{background:#c9c9c9;color:#555;cursor:not-allowed;box-shadow:none}
        .order-now-btn.dark{width:100%;margin:0 0 8px;border-radius:12px;padding:13px}
        #productModal .modal-flex-actions .order-now-btn{order:-2}
        #productModal .modal-flex-actions .save-btn{order:-1}
        #orderOverlay{position:fixed;inset:0;z-index:100050;background:rgba(15,15,15,.55);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;-webkit-overflow-scrolling:touch}
        #orderOverlay .ord-sheet{background:#fff;color:#1a1a1a;width:100%;max-width:560px;max-height:calc(100vh - 32px);overflow-y:auto;border-radius:14px;padding:22px 22px 20px;position:relative;font-family:'Poppins','Noto Sans Ethiopic',Arial,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.35)}
        #orderOverlay .ord-x{position:absolute;top:14px;right:14px;width:34px;height:34px;border:none;background:transparent;font-size:1.7rem;line-height:1;color:#333;cursor:pointer;border-radius:50%}
        #orderOverlay .ord-x:hover{background:#f1f1f1}
        #orderOverlay h2{margin:0 36px 4px 0;font-size:1.15rem;font-weight:700;line-height:1.35}
        #orderOverlay .ord-sub{margin:0 0 14px;font-size:.84rem;color:#555;line-height:1.5}
        #orderOverlay .ord-item{display:flex;gap:12px;align-items:center;padding:14px 0;border-top:1px solid #e5e5e5;border-bottom:1px solid #e5e5e5;margin-bottom:14px}
        #orderOverlay .ord-thumb{position:relative;flex:0 0 auto;width:64px;height:64px}
        #orderOverlay .ord-thumb img{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #e5e5e5;background:#f4f4f4}
        #orderOverlay .ord-thumb b{position:absolute;top:-7px;right:-7px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#666;color:#fff;font-size:.72rem;display:flex;align-items:center;justify-content:center}
        #orderOverlay .ord-info{flex:1;min-width:0}
        #orderOverlay .ord-info strong{display:block;font-size:.92rem;line-height:1.3;overflow-wrap:anywhere}
        #orderOverlay .ord-info small{display:block;color:#777;font-size:.78rem;margin-top:2px}
        #orderOverlay .ord-price{font-weight:700;font-size:.95rem;white-space:nowrap}
        #orderOverlay .ord-qty{display:inline-flex;align-items:center;margin-top:6px;border:1px solid #d6d6d6;border-radius:8px;overflow:hidden}
        #orderOverlay .ord-qty button{width:32px;height:30px;border:none;background:#fff;font-size:1.05rem;cursor:pointer}
        #orderOverlay .ord-qty button:hover{background:#f1f1f1}
        #orderOverlay .ord-qty span{min-width:30px;text-align:center;font-weight:700;font-size:.88rem}
        #orderOverlay .ord-total{border:1px solid #e0e0e0;border-radius:8px;padding:12px 14px;margin-bottom:16px}
        #orderOverlay .ord-total div{display:flex;justify-content:space-between;align-items:baseline;font-size:.9rem}
        #orderOverlay .ord-total .grand{margin-top:8px;padding-top:8px;border-top:1px solid #e8e8e8;font-weight:700;font-size:1.05rem}
        #orderOverlay .ord-row{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;margin-bottom:12px}
        #orderOverlay .ord-row label{font-weight:700;font-size:.86rem;line-height:1.3}
        #orderOverlay .ord-row label i{color:#d93025;font-style:normal;margin-left:2px}
        #orderOverlay .ord-row input{width:100%;box-sizing:border-box;padding:12px 12px;border:1px solid #d3d3d3;border-radius:8px;font:400 .92rem 'Poppins','Noto Sans Ethiopic',Arial,sans-serif;background:#fff;min-width:0}
        #orderOverlay .ord-row input:focus{outline:2px solid #922b27;outline-offset:0;border-color:#922b27}
        #orderOverlay .ord-row input.bad{border-color:#d93025;background:#fff6f5}
        #orderOverlay .ord-note{background:#f2ece4;border-left:4px solid #b5352f;border-radius:6px;padding:12px 14px;margin:4px 0 16px;font-size:.82rem;line-height:1.6}
        #orderOverlay .ord-err{display:none;background:#fff0ef;border:1px solid #f1b9b5;color:#a3201a;border-radius:8px;padding:10px 12px;margin-bottom:12px;font-size:.84rem}
        #orderOverlay .ord-go{width:100%;border:none;border-radius:8px;background:#161616;color:#fff;padding:14px 12px;cursor:pointer;font-family:'Poppins','Noto Sans Ethiopic',Arial,sans-serif;line-height:1.45}
        #orderOverlay .ord-go b{display:block;font-size:.98rem}
        #orderOverlay .ord-go small{display:block;opacity:.85;font-size:.8rem}
        #orderOverlay .ord-go:disabled{opacity:.6;cursor:wait}
        #orderOverlay .ord-done{text-align:center;padding:10px 4px 4px}
        #orderOverlay .ord-done .tick{width:64px;height:64px;border-radius:50%;background:#e7f8ee;color:#1fa95a;font-size:1.9rem;display:flex;align-items:center;justify-content:center;margin:6px auto 12px}
        #orderOverlay .ord-done h2{margin:0 0 6px}
        #orderOverlay .ord-ref{display:inline-block;margin:6px 0 12px;padding:4px 12px;background:#f1f1f1;border-radius:20px;font-weight:700;font-size:.84rem;letter-spacing:.04em}
        #orderOverlay .ord-wa{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;padding:13px;border-radius:8px;background:#25d366;color:#fff;font-weight:700;text-decoration:none;margin-bottom:8px}
        #orderOverlay .ord-ghost{width:100%;padding:12px;border-radius:8px;border:1.5px solid #ddd;background:#fff;font-weight:600;cursor:pointer;font-family:inherit}
        @media (max-width:520px){
          #orderOverlay{padding:0;align-items:flex-end}
          #orderOverlay .ord-sheet{max-width:none;max-height:94vh;border-radius:16px 16px 0 0;padding:20px 16px 18px}
          #orderOverlay .ord-row{grid-template-columns:1fr;gap:5px}
        }
        /* The detail view shows the WHOLE description: no auto-scrolling, no 90px clip */
        #productModal .anim-desc-wrap{max-height:none!important;overflow:visible!important}
        #productModal .anim-desc-wrap::after{display:none!important}
        #productModal .anim-desc-inner{animation:none!important;transform:none!important}
        `;
        document.head.appendChild(st);
    }

    window.closeOrderForm = function () {
        const o = document.getElementById('orderOverlay');
        if (o) o.remove();
        document.removeEventListener('keydown', onKey);
    };
    function onKey(e) { if (e.key === 'Escape') window.closeOrderForm(); }

    window.openOrderForm = function () {
        const product = (typeof currentProduct !== 'undefined') ? currentProduct : null;
        if (!product) return;
        if (product.stock_status === 'out_of_stock') return;
        injectStyles();
        window.closeOrderForm();

        const saved = loadSaved();
        const maxQty = Math.max(1, Math.min(10, parseInt(product.quantity, 10) || 10));
        const price = Number(product.price) > 0 ? Number(product.price) : null;
        const sub = product.subcategory || product.category || '';
        let qty = 1;

        const ov = document.createElement('div');
        ov.id = 'orderOverlay';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-labelledby', 'ordTitle');
        ov.innerHTML = `
          <div class="ord-sheet">
            <button type="button" class="ord-x" aria-label="Close" data-close>&times;</button>
            <div id="ordForm">
              <h2 id="ordTitle">ትዕዛዝዎን ይላኩልን <span style="font-weight:500;color:#666;font-size:.9rem;display:block">Send your order</span></h2>
              <p class="ord-sub">መረጃዎን ይሙሉ፤ ሻጩ ትዕዛዝዎን ለማረጋገጥ ይደውልልዎታል። <br>Fill in your details and the seller will call you to confirm.</p>
              <div class="ord-item">
                <div class="ord-thumb"><img src="${escapeHtml(product.image || '')}" alt="" onerror="this.style.visibility='hidden'"><b id="ordBadge">1</b></div>
                <div class="ord-info">
                  <strong>${escapeHtml(product.name)}</strong>
                  <small>${escapeHtml(sub)}</small>
                  <div class="ord-qty" aria-label="Quantity"><button type="button" data-q="-1" aria-label="Less">−</button><span id="ordQty">1</span><button type="button" data-q="1" aria-label="More">+</button></div>
                </div>
                <div class="ord-price">${price ? money(price) : 'Negotiable'}</div>
              </div>
              <div class="ord-total">
                <div><span>Subtotal</span><span id="ordSub">${price ? money(price) : '—'}</span></div>
                <div class="grand"><span>Total</span><span id="ordTot">${price ? money(price) : 'Seller will confirm'}</span></div>
              </div>
              <div class="ord-row"><label for="ordName">ስም/Name<i>*</i></label><input id="ordName" type="text" maxlength="100" autocomplete="name" placeholder="ስም/Name" value="${escapeHtml(saved.name || '')}"></div>
              <div class="ord-row"><label for="ordPhone">ስልክ/Phone<i>*</i></label><input id="ordPhone" type="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="ሊደወልልዎት የሚችል ቁጥር" value="${escapeHtml(saved.phone || '')}"></div>
              <div class="ord-row"><label for="ordCity">ከተማ/City<i>*</i></label><input id="ordCity" type="text" maxlength="100" autocomplete="address-level2" placeholder="ለምሳሌ፦ አዲስ አበባ / አዳማ" value="${escapeHtml(saved.city || '')}"></div>
              <div class="ord-row"><label for="ordAddr">ሰፈር / አቅራቢያ ያለ ታዋቂ ቦታ<i>*</i></label><input id="ordAddr" type="text" maxlength="300" autocomplete="street-address" placeholder="ለምሳሌ፦ ቦሌ፣ ከመድኃኒዓለም አጠገብ" value="${escapeHtml(saved.address || '')}"></div>
              <div class="ord-note">ሻጩ ትዕዛዝዎን ለማረጋገጥ ይደውልልዎታል። እቃውን ሳያዩ ክፍያ አይፈጽሙ።<br><span style="color:#666">The seller will contact you to confirm. Don't pay before you have seen the item.</span></div>
              <div class="ord-err" id="ordErr" role="alert"></div>
              <button type="button" class="ord-go" id="ordGo"><b>ትዕዛዝን ላክ / Send order</b><small>ሻጩ ለማረጋገጥ ይደውልልዎታል</small></button>
            </div>
          </div>`;
        document.body.appendChild(ov);
        document.addEventListener('keydown', onKey);

        const $ = (id) => ov.querySelector('#' + id);
        ov.addEventListener('click', (e) => {
            if (e.target === ov || e.target.hasAttribute('data-close')) window.closeOrderForm();
            const q = e.target.getAttribute && e.target.getAttribute('data-q');
            if (q) {
                qty = Math.min(maxQty, Math.max(1, qty + parseInt(q, 10)));
                $('ordQty').textContent = qty; $('ordBadge').textContent = qty;
                if (price) { $('ordSub').textContent = money(price * qty); $('ordTot').textContent = money(price * qty); }
            }
        });
        setTimeout(() => { const f = $('ordName'); if (f && !f.value) f.focus(); }, 60);
        ov.addEventListener('input', (e) => { if (e.target.classList) e.target.classList.remove('bad'); const x = ov.querySelector('#ordErr'); if (x) x.style.display = 'none'; });

        const err = (msg) => { const e = $('ordErr'); e.textContent = msg; e.style.display = msg ? 'block' : 'none'; };

        $('ordGo').addEventListener('click', async () => {
            err('');
            const vals = { name: $('ordName').value.trim(), phone: $('ordPhone').value.trim(), city: $('ordCity').value.trim(), address: $('ordAddr').value.trim() };
            const ids = { name: 'ordName', phone: 'ordPhone', city: 'ordCity', address: 'ordAddr' };
            Object.values(ids).forEach(i => $(i).classList.remove('bad'));
            const digits = vals.phone.replace(/\D/g, '');
            let bad = null;
            if (vals.name.length < 2) bad = 'name';
            else if (digits.length < 9 || digits.length > 15) bad = 'phone';
            else if (vals.city.length < 2) bad = 'city';
            else if (vals.address.length < 2) bad = 'address';
            if (bad) {
                $(ids[bad]).classList.add('bad'); $(ids[bad]).focus();
                err(bad === 'phone' ? 'Please enter a phone number the seller can call (9–15 digits). / ትክክለኛ ስልክ ቁጥር ያስገቡ።' : 'Please fill in all fields marked *. / እባክዎ ሁሉንም ኮከብ (*) ያላቸውን ቦታዎች ይሙሉ።');
                return;
            }

            const go = $('ordGo'); go.disabled = true;
            go.innerHTML = '<b><i class="fas fa-circle-notch fa-spin"></i> Sending…</b>';
            saveInfo(vals);

            // Open the WhatsApp tab inside the tap itself, so phone browsers do not block it
            const phone = sellerPhone(product);
            let waWin = null;
            if (phone) { try { waWin = window.open('', '_blank'); } catch (e) { waWin = null; } }

            const orderId = uuid();
            let saved = true, msg = '';
            try {
                const { error } = await _supabase.from('marketplace_orders').insert({
                    id: orderId, product_id: product.id, quantity: qty,
                    buyer_name: vals.name, buyer_phone: vals.phone, city: vals.city, address: vals.address
                });
                if (error) { throw error; }
            } catch (e) {
                // P0001 = our own friendly validation message (stock, rate limit, bad field): show it and stop
                if (e && e.code === 'P0001') { msg = e.message; }
                else { saved = false; console.warn('Order not saved:', e); }
            }
            if (msg) {
                if (waWin) try { waWin.close(); } catch (e) {}
                err(msg);
                go.disabled = false; go.innerHTML = '<b>ትዕዛዝን ላክ / Send order</b><small>ሻጩ ለማረጋገጥ ይደውልልዎታል</small>';
                return;
            }

            const ref = orderId.slice(0, 8).toUpperCase();
            const base = location.href.split('?')[0].split('#')[0].replace(/[^/]*$/, '');
            const lines = [
                'New order from WanaGebya' + (saved ? ' (#' + ref + ')' : ''),
                'Item: ' + product.name,
                'Quantity: ' + qty,
                price ? 'Total: ' + (price * qty).toLocaleString() + ' ETB' : 'Price: Negotiable',
                'Name: ' + vals.name,
                'Phone: ' + vals.phone,
                'City: ' + vals.city,
                'Address: ' + vals.address,
                'Link: ' + base + 'product.html?id=' + product.id
            ];
            const waUrl = phone ? 'https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\n')) : '';
            if (!saved && !waUrl) {
                err('Could not send your order. Please try again, or call the seller. / ትዕዛዙ አልተላከም፤ እባክዎ እንደገና ይሞክሩ ወይም ሻጩን ይደውሉ።');
                go.disabled = false; go.innerHTML = '<b>ትዕዛዝን ላክ / Send order</b><small>ሻጩ ለማረጋገጥ ይደውልልዎታል</small>';
                return;
            }
            if (waWin && waUrl) { try { waWin.location.href = waUrl; } catch (e) { waWin = null; } }

            $('ordForm').innerHTML = `
              <div class="ord-done">
                <div class="tick"><i class="fas fa-check"></i></div>
                <h2>${saved ? 'ትዕዛዝዎ ተልኳል! <span style="display:block;font-weight:500;color:#666;font-size:.9rem">Your order was sent</span>' : 'Almost done'}</h2>
                ${saved ? '<div class="ord-ref">#' + ref + '</div>' : ''}
                <p class="ord-sub">${saved
                    ? 'ሻጩ ትዕዛዝዎን ለማረጋገጥ ይደውልልዎታል።<br>The seller will call you to confirm your order.'
                    : 'We could not save the order on the site, so please send it to the seller on WhatsApp below.'}</p>
                ${waUrl ? '<a class="ord-wa" href="' + waUrl + '" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> ' + (waWin ? 'Send again on WhatsApp' : 'Send to seller on WhatsApp') + '</a>' : ''}
                <button type="button" class="ord-ghost" data-close>Continue shopping</button>
              </div>`;
        });
    };
})();
