/**
 * HubMart - Shared Business Logic
 * Handles Cart, Orders, Auth, Messages and Help Center across all pages.
 */

// --- Global State Management ---
let cart = JSON.parse(localStorage.getItem('hubmart_cart')) || [];
let myOrders = JSON.parse(localStorage.getItem('hubmart_orders')) || [];
let currentUser = JSON.parse(localStorage.getItem('hubmart_user')) || null;
const HUBMART_TRACKING_STAGES = ['Payment Confirmed', 'Processing', 'Shipped', 'Delivered'];

// --- Initialize Page ---
window.addEventListener('DOMContentLoaded', () => {
    injectModals();
    initMobileMenu();
    updateHeaderUI();
    updateCartUI();
    bindTrackOrderLinks();
    initHubmartSearch();
    
    // Refresh Lucide icons after injection
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});

function initMobileMenu() {
    const navBottom = document.querySelector('.nav-bottom');
    const navList = document.querySelector('.nav-list');
    const headerInner = document.querySelector('.header-inner');
    const logo = document.querySelector('.logo');
    const navBottomInner = document.querySelector('.nav-bottom-inner');

    if (!navBottom || !navList || !navBottomInner || !headerInner || !logo) return;
    if (document.getElementById('mobileMenuToggle')) return;

    let headerTopRow = headerInner.querySelector('.header-top-row');
    if (!headerTopRow) {
        headerTopRow = document.createElement('div');
        headerTopRow.className = 'header-top-row';
        headerInner.insertBefore(headerTopRow, headerInner.firstChild);
        headerTopRow.appendChild(logo);
    }

    const links = Array.from(navList.querySelectorAll('a'));
    if (links.length === 0) return;

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'mobileMenuToggle';
    toggleBtn.className = 'mobile-menu-toggle';
    toggleBtn.setAttribute('aria-label', 'Open navigation menu');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.innerHTML = '<i data-lucide="menu"></i><span>Menu</span>';
    headerTopRow.appendChild(toggleBtn);

    const drawer = document.createElement('div');
    drawer.id = 'mobileNavDrawer';
    drawer.className = 'mobile-nav-drawer';

    const inner = document.createElement('nav');
    inner.className = 'mobile-nav-inner';
    inner.setAttribute('aria-label', 'Mobile navigation');
    inner.innerHTML = links.map((link) => `
        <a class="mobile-nav-link${link.classList.contains('active') ? ' active' : ''}" href="${link.getAttribute('href') || '#'}">
            <span>${link.textContent.trim()}</span>
            <i data-lucide="chevron-right"></i>
        </a>
    `).join('');

    drawer.appendChild(inner);
    navBottom.insertAdjacentElement('afterend', drawer);

    const closeMenu = () => {
        drawer.classList.remove('active');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.innerHTML = '<i data-lucide="menu"></i><span>Menu</span>';
        if (typeof lucide !== 'undefined') lucide.createIcons();
    };

    toggleBtn.addEventListener('click', () => {
        const isOpen = drawer.classList.toggle('active');
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
        toggleBtn.innerHTML = isOpen
            ? '<i data-lucide="x"></i><span>Close Menu</span>'
            : '<i data-lucide="menu"></i><span>Menu</span>';
        if (typeof lucide !== 'undefined') lucide.createIcons();
    });

    drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMenu);
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            closeMenu();
        }
    });
}

// --- Modal Injection ---
function injectModals() {
    if (document.getElementById('authModal')) return; // Already exists

    const modalHTML = `
        <!-- Authentication Modal -->
        <div class="checkout-modal-overlay" id="authModal">
            <div class="auth-modal-card">
                <i data-lucide="x" class="close-auth" onclick="closeAuth()" style="position: absolute; top: 20px; right: 20px; cursor: pointer;"></i>
                <div class="auth-header">
                    <h2 class="checkout-title" id="authTitle" style="margin-top: 10px;">Welcome Back</h2>
                    <p id="authSubtitle" class="auth-subtitle">Please enter your details to continue</p>
                </div>
                <div class="auth-tabs" style="display: flex; gap: 20px; padding: 0 20px; border-bottom: 1px solid #eee; margin-bottom: 20px;">
                    <div class="auth-tab active" id="tabLogin" onclick="switchAuth('login')" style="padding: 10px; cursor: pointer; font-weight: 700;">Log In</div>
                    <div class="auth-tab" id="tabSignup" onclick="switchAuth('signup')" style="padding: 10px; cursor: pointer; font-weight: 700;">Sign Up</div>
                </div>
                <div class="auth-body" style="padding: 20px;">
                    <form id="loginForm" class="auth-form" onsubmit="handleAuthSubmit(event, 'login')">
                        <input type="email" class="form-control" placeholder="Email Address" required style="margin-bottom: 10px;">
                        <input type="password" class="form-control" placeholder="Password" required style="margin-bottom: 10px;">
                        <button type="submit" class="confirm-btn" style="width: 100%;">Log In</button>
                    </form>
                    <form id="signupForm" class="auth-form" onsubmit="handleAuthSubmit(event, 'signup')" style="display: none;">
                        <input type="text" class="form-control" placeholder="Full Name" required style="margin-bottom: 10px;">
                        <input type="email" class="form-control" placeholder="Email Address" required style="margin-bottom: 10px;">
                        <input type="password" class="form-control" placeholder="Password" required style="margin-bottom: 10px;">
                        <button type="submit" class="confirm-btn" style="width: 100%;">Create Account</button>
                    </form>
                    <div style="text-align: center; margin: 20px 0; font-size: 0.8rem; color: #94a3b8;">OR CONTINUE WITH</div>
                    <div style="display: flex; gap: 10px;">
                        <button class="confirm-btn" style="flex: 1; background: #fff; color: #334155; border: 1px solid #e2e8f0;" onclick="handleSocialAuth('Google')">Google</button>
                        <button class="confirm-btn" style="flex: 1; background: #1877f2; color: #fff;" onclick="handleSocialAuth('Facebook')">Facebook</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Cart Panel -->
        <div class="cart-panel-overlay" id="cartPanel">
            <div class="cart-header">
                <h3>Shopping Cart</h3>
                <i data-lucide="x" class="close-msg" onclick="closeCart()"></i>
            </div>
            <div class="cart-body" id="cartItemsContainer" style="flex: 1; overflow-y: auto; padding: 20px;"></div>
            <div class="cart-footer" style="padding: 20px; background: #f8fafc; border-top: 1px solid #eee;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 15px; font-weight: 700;">
                    <span>Total:</span>
                    <span id="cartTotalAmount">$0.00</span>
                </div>
                <button class="confirm-btn" style="width: 100%;" onclick="openCheckout()">Checkout Now</button>
            </div>
        </div>

        <!-- Checkout Modal -->
        <div class="checkout-modal-overlay" id="checkoutModal">
            <div class="checkout-card">
                <i data-lucide="x" class="close-checkout" onclick="closeCheckout()" style="position: absolute; top: 20px; right: 20px; color: #fff;"></i>
                <div class="checkout-summary">
                    <h3 class="checkout-title">Order Summary</h3>
                    <div id="checkoutSummaryItems"></div>
                    <div class="checkout-total-line checkout-final-line">
                        <span>Total</span>
                        <span id="checkoutTotalFinal">$0.00</span>
                    </div>
                </div>
                <div class="checkout-form-side">
                    <div id="checkoutFormContent">
                        <h3 class="checkout-title">Shipping & Payment</h3>
                        <input type="text" class="form-control" placeholder="Full Name" style="margin-bottom: 10px;">
                        <input type="text" class="form-control" placeholder="Address" style="margin-bottom: 15px;">
                        <button class="confirm-btn" onclick="processOrder()" style="width: 100%;">Place Order</button>
                    </div>
                    <div id="successOverlay" class="success-overlay" style="display: none; text-align: center; padding: 40px;">
                        <div class="success-icon" style="background: #22c55e; color: #fff; width: 60px; height: 60px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px;">
                            <i data-lucide="check"></i>
                        </div>
                        <h2>Order Successful!</h2>
                        <p id="checkoutSuccessMessage">Your order has been placed.</p>
                        <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                            <button class="confirm-btn" onclick="openTrackOrder()">Track Order</button>
                            <button class="confirm-btn" onclick="closeCheckout()" style="background: #0f172a;">Return to Store</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- My Orders Modal -->
        <div class="checkout-modal-overlay" id="ordersModal">
            <div class="checkout-card orders-modal-card" style="padding: 30px; max-width: 600px; display: block;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                    <h2 class="checkout-title" style="margin: 0;">My Orders</h2>
                    <i data-lucide="x" onclick="closeOrders()" style="cursor: pointer;"></i>
                </div>
                <div id="ordersContainer"></div>
            </div>
        </div>

        <!-- Track Order Modal -->
        <div class="checkout-modal-overlay" id="trackOrderModal">
            <div class="checkout-card orders-modal-card" style="padding: 30px; max-width: 720px; display: block;">
                <div style="display: flex; justify-content: space-between; gap: 20px; margin-bottom: 20px; align-items: flex-start;">
                    <div>
                        <p style="margin: 0; font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--premium-orange);">Track Order</p>
                        <h2 class="checkout-title" style="margin: 8px 0 6px;">Follow your shipment</h2>
                        <p style="margin: 0; color: #64748b;">Search by order ID or choose a recent order.</p>
                    </div>
                    <i data-lucide="x" onclick="closeTrackOrder()" style="cursor: pointer;"></i>
                </div>
                <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px;">
                    <input type="text" id="trackOrderInput" class="form-control" placeholder="Enter order ID" style="flex: 1 1 260px;">
                    <button class="confirm-btn" type="button" onclick="submitTrackOrderSearch()">Track</button>
                </div>
                <div id="trackOrderRecent" style="margin-bottom: 16px;"></div>
                <div id="trackOrderFeedback" style="display: none; margin-bottom: 16px; padding: 12px 14px; border-radius: 12px; background: #fff7ed; color: #9a3412;"></div>
                <div id="trackOrderResult"></div>
            </div>
        </div>

        <!-- Messages Panel -->
        <div class="msg-panel" id="msgPanel">
            <div class="msg-header">
                <h3 style="margin: 0;">Messages</h3>
                <i data-lucide="x" onclick="closeMessages()" style="cursor: pointer;"></i>
            </div>
            <div class="msg-body" id="msgContainer" style="flex: 1; overflow-y: auto;"></div>
            <div style="padding: 20px; border-top: 1px solid #eee;">
                <button class="confirm-btn" style="width: 100%;" onclick="openMessages()">New Conversation</button>
            </div>
        </div>

        <!-- Help Modal -->
        <div class="checkout-modal-overlay" id="helpModal">
            <div class="help-modal-card" style="width: 600px;">
                <i data-lucide="x" onclick="closeHelp()" style="position: absolute; top: 20px; right: 20px; color: #fff; cursor: pointer; z-index: 10;"></i>
                <div class="help-hero">
                    <h2>How can we help?</h2>
                    <input type="text" class="form-control" id="helpSearchInput" placeholder="Search for help..." oninput="handleHelpSearch(this.value)" style="border-radius: 30px; margin-top: 15px;">
                </div>
                <div id="helpSearchContent" style="padding: 20px; max-height: 400px; overflow-y: auto; display: none;"></div>
                <div id="helpMainContent" style="padding: 20px;">
                    <div class="help-grid">
                        <div class="help-cat" style="text-align: center; cursor: pointer;" onclick="openOrders()">
                            <i data-lucide="package"></i>
                            <p>Orders</p>
                        </div>
                        <div class="help-cat" style="text-align: center;">
                            <i data-lucide="refresh-cw"></i>
                            <p>Returns</p>
                        </div>
                        <div class="help-cat" style="text-align: center;">
                            <i data-lucide="credit-card"></i>
                            <p>Payments</p>
                        </div>
                        <div class="help-cat" style="text-align: center;">
                            <i data-lucide="user-cog"></i>
                            <p>Account</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const div = document.createElement('div');
    div.innerHTML = modalHTML;
    document.body.appendChild(div);
}

// --- Cart Actions ---
function addToCart(name, price, img) {
    const existing = cart.find(item => item.name === name);
    if (existing) {
        existing.qty++;
        if (img) existing.img = img; // Update image if provided
    } else {
        cart.push({ name, price, img, qty: 1 });
    }
    saveState();
    updateCartUI();
    openCart();
}

function removeFromCart(name) {
    cart = cart.filter(item => item.name !== name);
    saveState();
    updateCartUI();
}

function saveState() {
    localStorage.setItem('hubmart_cart', JSON.stringify(cart));
    localStorage.setItem('hubmart_orders', JSON.stringify(myOrders));
    localStorage.setItem('hubmart_user', JSON.stringify(currentUser));
}

function bindTrackOrderLinks() {
    document.querySelectorAll('a, button').forEach((element) => {
        const text = element.textContent?.trim();
        if (!text) return;

        if (/^(Track Order|Order Tracking)$/i.test(text)) {
            element.onclick = (event) => {
                event.preventDefault();
                openTrackOrder();
            };
            if (element.tagName === 'A') {
                element.setAttribute('href', '#');
            }
        }
    });
}

function parseHubmartPrice(text) {
    const match = String(text || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    return match ? Number(match[1]) : 0;
}

function getHubmartSearchItems() {
    const selectors = [
        'main .product-card',
        'main .dynamic-product-card',
        'main .cat-card',
        'main .promo-card',
        'main .service-card',
        'main .deal-card',
        'main .readiness-card',
        'main .offer-card',
        'main .cx-service-card'
    ];

    return Array.from(document.querySelectorAll(selectors.join(', '))).map((element, index) => {
        const titleElement = element.querySelector('.product-title, .dynamic-prod-title, .cat-overlay h4, .promo-card h4, .service-card h4, .deal-card h3, .readiness-card h3, .offer-card h3, h2, h3, h4');
        const priceElement = element.querySelector('.product-price, .dynamic-prod-price, .current-price, .price, .offer-price');
        const categoryElement = element.querySelector('.product-category, .dynamic-prod-cat, .cat-overlay p, .section-tag, .offer-tag, p');
        const imageElement = element.querySelector('img');
        const name = titleElement?.textContent?.trim();

        if (!name) return null;

        return {
            id: `hubmart-${index}`,
            name,
            price: parseHubmartPrice(priceElement?.textContent),
            category: categoryElement?.textContent?.trim() || '',
            image: imageElement?.getAttribute('src') || '',
            element
        };
    }).filter(Boolean);
}

function applyHubmartSearchFilter(query) {
    const normalizedQuery = String(query || '').trim().toLowerCase();
    const items = getHubmartSearchItems();

    items.forEach((item) => {
        const haystack = `${item.name} ${item.category}`.toLowerCase();
        item.element.style.display = !normalizedQuery || haystack.includes(normalizedQuery) ? '' : 'none';
    });

    return items.filter((item) => `${item.name} ${item.category}`.toLowerCase().includes(normalizedQuery));
}

function focusHubmartSearchResult(item) {
    if (!item?.element) return;

    item.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    item.element.style.outline = '2px solid var(--premium-orange)';
    item.element.style.outlineOffset = '4px';
    setTimeout(() => {
        item.element.style.outline = '';
        item.element.style.outlineOffset = '';
    }, 1800);
}

function renderHubmartSearchResults(results, query) {
    const container = document.getElementById('searchResults');
    if (!container) return;
    container.innerHTML = '';

    if (!results.length) {
        container.innerHTML = `<div class="no-results">No products found matching "${query}"</div>`;
        container.classList.add('active');
        return;
    }

    container.innerHTML = results.map((item) => `
        <div class="search-result-item" data-search-id="${item.id}">
            <div class="result-thumb">${item.image ? `<img src="${item.image}" alt="${item.name}" style="width:100%; height:100%; object-fit:cover; border-radius:8px;">` : '<i data-lucide="package"></i>'}</div>
            <div class="result-info">
                <span class="result-name">${item.name}</span>
                <span class="result-category">${item.price ? `$${item.price.toFixed(2)}` : item.category || 'Product match'}</span>
            </div>
        </div>
    `).join('');

    container.querySelectorAll('.search-result-item').forEach((node) => {
        node.addEventListener('click', () => {
            const item = results.find((entry) => entry.id === node.dataset.searchId);
            if (!item) return;
            focusHubmartSearchResult(item);
            container.classList.remove('active');
            const input = document.getElementById('searchInput');
            if (input) input.value = item.name;
        });
    });

    container.classList.add('active');
    if (window.lucide) lucide.createIcons();
}

function initHubmartSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const searchResults = document.getElementById('searchResults');
    if (!searchInput || !searchResults) return;

    let debounceId;

    searchInput.addEventListener('input', (event) => {
        clearTimeout(debounceId);
        const query = event.target.value;

        if (!query.trim()) {
            applyHubmartSearchFilter('');
            searchResults.classList.remove('active');
            return;
        }

        debounceId = setTimeout(() => {
            const filtered = applyHubmartSearchFilter(query).slice(0, 8);
            renderHubmartSearchResults(filtered, query);
        }, 150);
    });

    searchBtn?.addEventListener('click', () => {
        const filtered = applyHubmartSearchFilter(searchInput.value);
        if (!searchInput.value.trim()) {
            searchResults.classList.remove('active');
            return;
        }
        renderHubmartSearchResults(filtered.slice(0, 8), searchInput.value);
        if (filtered[0]) {
            focusHubmartSearchResult(filtered[0]);
        }
    });

    searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            searchBtn?.click();
        }
    });
}

function getHubmartTrackingStage(order) {
    if (!order?.createdAt) return order?.status || HUBMART_TRACKING_STAGES[0];

    const elapsedHours = (Date.now() - new Date(order.createdAt).getTime()) / 36e5;
    if (elapsedHours >= 72) return 'Delivered';
    if (elapsedHours >= 24) return 'Shipped';
    if (elapsedHours >= 4) return 'Processing';
    return 'Payment Confirmed';
}

function getHubmartProgressMarkup(order) {
    const activeIndex = Math.max(HUBMART_TRACKING_STAGES.indexOf(getHubmartTrackingStage(order)), 0);
    return HUBMART_TRACKING_STAGES.map((stage, index) => {
        const isActive = index <= activeIndex;
        return `
            <div style="display:flex; gap:12px; align-items:flex-start;">
                <div style="width:28px; height:28px; border-radius:999px; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; background:${isActive ? '#22c55e' : '#e2e8f0'}; color:${isActive ? '#fff' : '#64748b'};">${index + 1}</div>
                <div>
                    <div style="font-weight:700; color:#0f172a;">${stage}</div>
                    <div style="font-size:12px; color:#64748b;">${index === activeIndex ? 'Current order status' : index < activeIndex ? 'Completed' : 'Pending'}</div>
                </div>
            </div>
        `;
    }).join('<div style="width:2px; height:16px; background:#e2e8f0; margin:2px 0 2px 13px;"></div>');
}

function renderTrackOrderRecent() {
    const container = document.getElementById('trackOrderRecent');
    if (!container) return;

    if (!myOrders.length) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <div style="margin-bottom: 10px; font-size: 13px; font-weight: 700; color: #475569;">Recent orders</div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            ${myOrders.slice(0, 4).map((order) => `
                <button type="button" class="confirm-btn" onclick="renderTrackedHubmartOrder('${order.id}')" style="background: #fff; color: #0f172a; border: 1px solid #e2e8f0; width: auto;">
                    ${order.id}
                </button>
            `).join('')}
        </div>
    `;
}

function openTrackOrder(orderId = '') {
    const modal = document.getElementById('trackOrderModal');
    if (!modal) return;

    renderTrackOrderRecent();
    modal.classList.add('active');
    const input = document.getElementById('trackOrderInput');
    const feedback = document.getElementById('trackOrderFeedback');
    if (feedback) feedback.style.display = 'none';
    if (input) {
        input.value = orderId;
        input.focus();
    }

    if (orderId) {
        renderTrackedHubmartOrder(orderId);
    } else if (myOrders[0]) {
        renderTrackedHubmartOrder(myOrders[0].id, true);
    } else {
        const result = document.getElementById('trackOrderResult');
        if (result) {
            result.innerHTML = '<div style="border: 1px dashed #cbd5e1; border-radius: 18px; padding: 20px; color: #64748b;">No orders found yet. Place an order first to track it here.</div>';
        }
    }
}

function closeTrackOrder() {
    const modal = document.getElementById('trackOrderModal');
    if (modal) modal.classList.remove('active');
}

function submitTrackOrderSearch() {
    const input = document.getElementById('trackOrderInput');
    if (input) {
        renderTrackedHubmartOrder(input.value);
    }
}

function renderTrackedHubmartOrder(orderId, silent = false) {
    const normalizedId = String(orderId || '').trim().toUpperCase();
    const order = myOrders.find((item) => item.id.toUpperCase() === normalizedId);
    const result = document.getElementById('trackOrderResult');
    const feedback = document.getElementById('trackOrderFeedback');

    if (!result || !feedback) return;

    if (!order) {
        result.innerHTML = `<div style="border: 1px dashed #cbd5e1; border-radius: 18px; padding: 20px; color: #64748b;">${normalizedId ? `No order found for "${normalizedId}".` : 'Enter an order ID to start tracking.'}</div>`;
        feedback.style.display = silent ? 'none' : 'block';
        feedback.textContent = normalizedId ? 'Order ID not found.' : 'Enter an order ID.';
        return;
    }

    const currentStatus = getHubmartTrackingStage(order);
    order.status = currentStatus;
    saveState();
    feedback.style.display = 'none';

    result.innerHTML = `
        <div style="border: 1px solid #e2e8f0; border-radius: 22px; overflow: hidden;">
            <div style="padding: 20px; background: linear-gradient(135deg, #0f172a, #1e293b); color: #fff;">
                <div style="display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap;">
                    <div>
                        <div style="font-size: 13px; opacity: 0.72;">Order ID</div>
                        <div style="font-size: 24px; font-weight: 800; margin-top: 4px;">${order.id}</div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 13px; opacity: 0.72;">Current status</div>
                        <div style="margin-top: 6px; display: inline-flex; padding: 8px 12px; border-radius: 999px; background: rgba(255,255,255,0.12); font-weight: 700;">${currentStatus}</div>
                    </div>
                </div>
            </div>
            <div style="padding: 20px;">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 22px;">
                    <div><div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">Placed</div><div style="margin-top: 6px; font-weight: 700; color: #0f172a;">${new Date(order.createdAt || Date.now()).toLocaleString()}</div></div>
                    <div><div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">Customer</div><div style="margin-top: 6px; font-weight: 700; color: #0f172a;">${order.customerName || 'Customer'}</div></div>
                    <div><div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">Total</div><div style="margin-top: 6px; font-weight: 700; color: #0f172a;">$${Number(order.total).toFixed(2)}</div></div>
                </div>
                <div style="margin-bottom: 22px;">
                    <div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px;">Tracking progress</div>
                    <div>${getHubmartProgressMarkup(order)}</div>
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
                    <div style="background: #f8fafc; border-radius: 16px; padding: 16px;">
                        <div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px;">Delivery address</div>
                        <div style="color: #475569;">${order.shippingAddress || 'Address provided at checkout'}</div>
                    </div>
                    <div style="background: #f8fafc; border-radius: 16px; padding: 16px;">
                        <div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px;">Items</div>
                        <div style="color: #475569;">${order.items.map((item) => `${item.name} x${item.qty}`).join(', ')}</div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function updateCartUI() {
    const counter = document.getElementById('cartCounter');
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    if (counter) {
        counter.innerText = totalQty;
        counter.classList.toggle('active', totalQty > 0);
    }

    const container = document.getElementById('cartItemsContainer');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = '<div style="text-align: center; color: #94a3b8; padding-top: 50px;">Your cart is empty</div>';
        document.getElementById('cartTotalAmount').innerText = '$0.00';
        return;
    }

    let total = 0;
    container.innerHTML = cart.map(item => {
        total += item.price * item.qty;
        return `
            <div style="display: flex; gap: 15px; margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #f1f5f9; align-items: center;">
                <img src="${item.img}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;">
                <div style="flex: 1;">
                    <h5 style="margin: 0; font-size: 0.9rem;">${item.name}</h5>
                    <div style="color: var(--premium-orange); font-weight: 700;">$${item.price.toFixed(2)}</div>
                    <div style="font-size: 0.8rem; color: #64748b;">Qty: ${item.qty}</div>
                </div>
                <div style="cursor: pointer; color: #94a3b8; transition: color 0.2s;" onclick="removeFromCart('${item.name.replace(/'/g, "\\'")}')" onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#94a3b8'">
                    <i data-lucide="trash-2" style="width: 18px; height: 18px;"></i>
                </div>
            </div>
        `;
    }).join('');
    document.getElementById('cartTotalAmount').innerText = `$${total.toFixed(2)}`;
    
    // Refresh Icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function openCart() {
    const panel = document.getElementById('cartPanel');
    if (panel) panel.classList.add('active');
}

function closeCart() {
    const panel = document.getElementById('cartPanel');
    if (panel) panel.classList.remove('active');
}

// --- Checkout ---
function openCheckout() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    
    closeCart();
    
    const summary = document.getElementById('checkoutSummaryItems');
    if (!summary) return;

    let total = 0;
    summary.innerHTML = cart.map(item => {
        total += item.price * item.qty;
        return `
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.85rem;">
                <span>${item.name} x ${item.qty}</span>
                <span>$${(item.price * item.qty).toFixed(2)}</span>
            </div>
        `;
    }).join('');
    
    document.getElementById('checkoutTotalFinal').innerText = `$${total.toFixed(2)}`;
    document.getElementById('checkoutModal').classList.add('active');
    if (window.lucide) lucide.createIcons();
}

function closeCheckout() {
    const modal = document.getElementById('checkoutModal');
    if (modal) {
        modal.classList.remove('active');
        document.getElementById('successOverlay').style.display = 'none';
        document.getElementById('checkoutFormContent').style.display = 'block';
    }
}

function processOrder() {
    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const checkoutInputs = document.querySelectorAll('#checkoutFormContent input');
    const order = {
        id: 'ORD-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
        date: new Date().toLocaleDateString(),
        createdAt: new Date().toISOString(),
        total: total,
        items: [...cart],
        status: HUBMART_TRACKING_STAGES[0],
        customerName: checkoutInputs[0]?.value?.trim() || currentUser?.name || 'Customer',
        shippingAddress: checkoutInputs[1]?.value?.trim() || ''
    };
    
    myOrders.unshift(order);
    cart = [];
    saveState();
    updateCartUI();
    
    document.getElementById('checkoutFormContent').style.display = 'none';
    document.getElementById('successOverlay').style.display = 'flex';
    document.getElementById('successOverlay').style.flexDirection = 'column';
    document.getElementById('checkoutSuccessMessage').textContent = `Your order ${order.id} has been placed successfully.`;
    renderTrackOrderRecent();
    if (window.lucide) lucide.createIcons();
}

// --- Auth ---
function openAuth(mode = 'login') {
    const modal = document.getElementById('authModal');
    if (modal) {
        modal.classList.add('active');
        switchAuth(mode);
    }
}

function closeAuth() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('active');
}

function switchAuth(mode) {
    const isLogin = mode === 'login';
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const tabLogin = document.getElementById('tabLogin');
    const tabSignup = document.getElementById('tabSignup');

    if (loginForm) loginForm.style.display = isLogin ? 'block' : 'none';
    if (signupForm) signupForm.style.display = isLogin ? 'none' : 'block';
    if (tabLogin) tabLogin.style.borderBottom = isLogin ? '2px solid var(--premium-orange)' : 'none';
    if (tabSignup) tabSignup.style.borderBottom = isLogin ? 'none' : '2px solid var(--premium-orange)';
}

function handleAuthSubmit(e, mode) {
    e.preventDefault();
    currentUser = { name: 'User' };
    saveState();
    updateHeaderUI();
    closeAuth();
    alert(mode === 'login' ? 'Logged in!' : 'Registered!');
}

function handleSocialAuth(provider) {
    const btn = event.currentTarget;
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
        <div style="width: 14px; height: 14px; border: 2px solid rgba(0,0,0,0.1); border-top-color: currentColor; border-radius: 50%; animation: sharedSpin 1s linear infinite;"></div>
        Connecting...
    </div>`;
    
    if (!document.getElementById('sharedSpinnerStyle')) {
        const style = document.createElement('style');
        style.id = 'sharedSpinnerStyle';
        style.innerHTML = '@keyframes sharedSpin { to { transform: rotate(360deg); } }';
        document.head.appendChild(style);
    }

    setTimeout(() => {
        currentUser = { name: provider + ' User' };
        saveState();
        updateHeaderUI();
        closeAuth();
        alert('Successfully connected with ' + provider);
    }, 2000);
}

function updateHeaderUI() {
    const topLinks = document.querySelector('.top-links');
    if (!topLinks) return;

    if (currentUser) {
        topLinks.innerHTML = `
            <a href="#" onclick="openHelp()">Help Center</a>
            <span style="color: var(--premium-orange); font-weight: 700;">Welcome, ${currentUser.name}</span>
            <a href="#" onclick="logout()">Log Out</a>
            <a href="#" onclick="openOrders()">My Orders</a>
            <a href="#" onclick="openMessages()">Messages</a>
        `;
    }
    
    // Add cart trigger if it doesn't have one
    const cartIcon = document.getElementById('cartCounter')?.parentElement;
    if (cartIcon) {
        cartIcon.onclick = (e) => { e.preventDefault(); openCart(); };
    }

    bindTrackOrderLinks();
}

function logout() {
    currentUser = null;
    saveState();
    location.reload();
}

// --- Orders ---
function openOrders() {
    const container = document.getElementById('ordersContainer');
    if (!container) return;

    if (myOrders.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 40px;">No orders yet.</p>';
    } else {
        container.innerHTML = myOrders.map(o => `
            <div class="order-card" style="border: 1px solid #eee; padding: 15px; margin-bottom: 10px; border-radius: 8px;">
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #eee; padding-bottom: 10px; margin-bottom: 10px;">
                    <strong>${o.id}</strong>
                    <span>${o.date}</span>
                </div>
                <div style="font-size: 0.85rem; color: #64748b;">${o.items.map(i => i.name + ' x' + i.qty).join(', ')}</div>
                <div style="display: flex; justify-content: space-between; margin-top: 10px; font-weight: 700;">
                    <span>$${o.total.toFixed(2)}</span>
                    <span style="color: #ea580c; font-size: 0.8rem; background: #fff7ed; padding: 2px 8px; border-radius: 10px;">${o.status}</span>
                </div>
                <button class="confirm-btn" type="button" onclick="openTrackOrder('${o.id}')" style="margin-top: 12px; width: 100%;">Track This Order</button>
            </div>
        `).join('');
    }
    const modal = document.getElementById('ordersModal');
    if (modal) modal.classList.add('active');
}

function closeOrders() {
    const modal = document.getElementById('ordersModal');
    if (modal) modal.classList.remove('active');
}

// --- Messages ---
function openMessages() {
    const container = document.getElementById('msgContainer');
    if (!container) return;
    
    const messages = JSON.parse(localStorage.getItem('hubmart_messages')) || [
        { from: 'HubMart Support', text: 'Welcome to HubMart! How can we help you today?', time: 'Recently', unread: true }
    ];

    container.innerHTML = `
        <div style="padding: 15px; background: #fffbeb; border-bottom: 1px solid #fef3c7; font-size: 0.8rem; color: #92400e;">
            <i data-lucide="info" style="width: 14px; height: 14px; vertical-align: middle; margin-right: 5px;"></i>
            Verified B2B Communication Channel
        </div>
        <div id="msgList" style="flex: 1; overflow-y: auto;">
            ${messages.map((m, i) => `
                <div class="msg-item ${m.unread ? 'unread' : ''}" style="padding: 15px; border-bottom: 1px solid #f1f5f9; cursor: pointer;">
                    <strong>${m.from}</strong>
                    <p style="margin: 5px 0; font-size: 0.85rem; color: #64748b;">${m.text}</p>
                    <span style="font-size: 0.7rem; color: #94a3b8;">${m.time}</span>
                </div>
            `).join('')}
        </div>
        <div style="padding: 15px; border-top: 1px solid #eee; background: #fff;">
            <div style="display: flex; gap: 10px;">
                <input type="text" id="newMsgInput" class="form-control" placeholder="Type a message..." style="flex: 1; font-size: 0.9rem;">
                <button class="confirm-btn" onclick="sendMessage()" style="padding: 8px 15px;"><i data-lucide="send" style="width: 18px; height: 18px;"></i></button>
            </div>
        </div>
    `;
    const panel = document.getElementById('msgPanel');
    if (panel) panel.classList.add('active');
    if (window.lucide) lucide.createIcons();
}

function sendMessage() {
    const input = document.getElementById('newMsgInput');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    const messages = JSON.parse(localStorage.getItem('hubmart_messages')) || [
        { from: 'HubMart Support', text: 'Welcome to HubMart! How can we help you today?', time: 'Recently', unread: true }
    ];

    messages.push({ from: currentUser ? currentUser.name : 'Guest', text: text, time: 'Just now', unread: false });
    localStorage.setItem('hubmart_messages', JSON.stringify(messages));
    input.value = '';
    openMessages();

    // Mock auto-reply
    setTimeout(() => {
        messages.push({ from: 'HubMart Support', text: 'Thank you for your message. A representative will contact you shortly.', time: 'Just now', unread: true });
        localStorage.setItem('hubmart_messages', JSON.stringify(messages));
        if (document.getElementById('msgPanel').classList.contains('active')) {
            openMessages();
        }
    }, 2000);
}

function closeMessages() {
    const panel = document.getElementById('msgPanel');
    if (panel) panel.classList.remove('active');
}

// --- Help ---
function openHelp() {
    const modal = document.getElementById('helpModal');
    if (modal) modal.classList.add('active');
}

function closeHelp() {
    const modal = document.getElementById('helpModal');
    if (modal) modal.classList.remove('active');
}

function handleHelpSearch(q) {
    const res = document.getElementById('helpSearchContent');
    const main = document.getElementById('helpMainContent');
    if (!res || !main) return;

    const query = q.toLowerCase();

    if (query.trim().length > 0) {
        main.style.display = 'none';
        res.style.display = 'block';

        let resultsHTML = '';

        if (query.includes('order')) {
            resultsHTML += `
                <div class="procedure-card">
                    <h4><i data-lucide="package"></i> How to Check Your Order</h4>
                    <div class="procedure-step"><span class="step-number">1</span><p>Go to <strong>My Orders</strong> in the top menu.</p></div>
                    <div class="procedure-step"><span class="step-number">2</span><p>Find your Order ID (starts with ORD-).</p></div>
                    <div class="procedure-step"><span class="step-number">3</span><p>The status badge shows if it's "Processing", "Shipped", or "Delivered".</p></div>
                </div>
            `;
        }
        
        if (query.includes('payment') || query.includes('return')) {
            resultsHTML += `
                <div class="procedure-card">
                    <h4><i data-lucide="refresh-cw"></i> Returns & Payments</h4>
                    <div class="procedure-step"><span class="step-number">1</span><p>Payments are processed securely via encrypted gateway.</p></div>
                    <div class="procedure-step"><span class="step-number">2</span><p>For returns, contact the supplier within 14 days of receipt.</p></div>
                    <div class="procedure-step"><span class="step-number">3</span><p>Refunds are credited back to the original payment method.</p></div>
                </div>
            `;
        }

        if (query.includes('account')) {
            resultsHTML += `
                <div class="procedure-card">
                    <h4><i data-lucide="user-cog"></i> Account Management</h4>
                    <div class="procedure-step"><span class="step-number">1</span><p>Click "Sign In" to access your profile.</p></div>
                    <div class="procedure-step"><span class="step-number">2</span><p>B2B users can upgrade to Elite in the <strong>Ready to Ship</strong> page.</p></div>
                    <div class="procedure-step"><span class="step-number">3</span><p>Update your business name and email in settings.</p></div>
                </div>
            `;
        }

        if (!resultsHTML) {
            resultsHTML = '<div style="padding: 20px; text-align: center; color: #64748b;">No matching articles. Try searching for "order", "payment", or "account".</div>';
        }

        res.innerHTML = resultsHTML;
        if (window.lucide) lucide.createIcons();
    } else {
        main.style.display = 'block';
        res.style.display = 'none';
    }
}
// --- Country Selector ---
window.toggleCountryDropdown = function(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('countryDropdown');
    if (dropdown) dropdown.classList.toggle('active');
};

window.selectCountry = function(code, text) {
    const flag = document.getElementById('currentFlag');
    const country = document.getElementById('currentCountry');
    if (flag) flag.src = `https://flagcdn.com/w20/${code}.png`;
    if (country) country.innerText = text;
    const dropdown = document.getElementById('countryDropdown');
    if (dropdown) dropdown.classList.remove('active');
};

// --- Global Click Outside Listener ---
document.addEventListener('click', (e) => {
    const trackModal = document.getElementById('trackOrderModal');
    if (trackModal && e.target === trackModal) {
        closeTrackOrder();
    }

    // Close country dropdown
    const countryContainer = document.getElementById('countrySelectorContainer');
    const countryDropdown = document.getElementById('countryDropdown');
    if (countryContainer && countryDropdown && !countryContainer.contains(e.target)) {
        countryDropdown.classList.remove('active');
    }

    // Close search results
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    if (searchInput && searchResults && !searchInput.contains(e.target) && !searchResults.contains(e.target)) {
        searchResults.classList.remove('active');
    }
});
