// Global State
let cart = JSON.parse(localStorage.getItem('shopease-cart')) || [];
let wishlistCount = 0;
let orders = JSON.parse(localStorage.getItem('shopease-orders')) || [];

const ORDER_STORAGE_KEY = 'shopease-orders';
const TRACKING_STAGES = ['Payment Confirmed', 'Processing', 'Shipped', 'Delivered'];

// Initialize on load is handled at the bottom of the script.


// Navigation Toggle
function toggleMenu() {
    document.getElementById("navLinks").classList.toggle("active");
}

// Cart Sidebar Toggle
function toggleCart() {
    document.getElementById('cart-sidebar').classList.toggle('active');
}

// Add to Carts
function addToCart(name, price, image) {
    const existingItem = cart.find(item => item.name === name);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            name: name,
            price: price,
            image: image,
            quantity: 1
        });
    }

    saveCart();
    updateCartUI();
    showCartToast(name);

    // Open cart automatically when item added
    if (!document.getElementById('cart-sidebar').classList.contains('active')) {
        toggleCart();
    }
}

// Show Cart Toast Notification
function showCartToast(productName) {
    const toast = document.getElementById('cart-toast');
    const message = toast.querySelector('span');
    message.textContent = `${productName} added to cart successfully!`;

    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Change Quantity
function changeQuantity(name, amount) {
    const item = cart.find(item => item.name === name);
    if (item) {
        item.quantity += amount;
        if (item.quantity <= 0) {
            removeItem(name);
        } else {
            saveCart();
            updateCartUI();
        }
    }
}

// Remove Item
function removeItem(name) {
    cart = cart.filter(item => item.name !== name);
    saveCart();
    updateCartUI();
}

// Save Cart to LocalStorage
function saveCart() {
    localStorage.setItem('shopease-cart', JSON.stringify(cart));
}

function saveOrders() {
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
}

// Update UI
function updateCartUI() {
    const cartItemsContainer = document.getElementById('cart-items');
    const cartCountElement = document.getElementById('cart-count');
    const cartTotalPriceElement = document.getElementById('cart-total-price');

    // Clear container
    cartItemsContainer.innerHTML = '';

    let totalCount = 0;
    let totalPrice = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-msg">Your cart is empty.</p>';
    } else {
        cart.forEach(item => {
            totalCount += item.quantity;
            totalPrice += item.price * item.quantity;

            const itemElement = document.createElement('div');
            itemElement.className = 'cart-item';
            itemElement.innerHTML = `
                <img src="${item.image}" alt="${item.name}">
                <div class="item-details">
                    <h4>${item.name}</h4>
                    <p class="item-price">£${item.price.toFixed(2)}</p>
                    <div class="item-quantity">
                        <button onclick="changeQuantity('${item.name}', -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="changeQuantity('${item.name}', 1)">+</button>
                    </div>
                    <button class="remove-item" onclick="removeItem('${item.name}')">Remove</button>
                </div>
            `;
            cartItemsContainer.appendChild(itemElement);
        });
    }

    cartCountElement.textContent = totalCount;
    cartTotalPriceElement.textContent = `£${totalPrice.toFixed(2)}`;
}

function generateOrderId() {
    return `SE-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString().slice(-4)}`;
}

function getTrackingStage(order) {
    if (!order?.createdAt) return order?.status || TRACKING_STAGES[0];

    const elapsedHours = (Date.now() - new Date(order.createdAt).getTime()) / 36e5;
    if (elapsedHours >= 72) return 'Delivered';
    if (elapsedHours >= 24) return 'Shipped';
    if (elapsedHours >= 4) return 'Processing';
    return 'Payment Confirmed';
}

function getStageIndex(status) {
    const index = TRACKING_STAGES.indexOf(status);
    return index === -1 ? 0 : index;
}

function getOrderProgressMarkup(order) {
    const activeIndex = getStageIndex(getTrackingStage(order));
    return TRACKING_STAGES.map((stage, index) => {
        const isActive = index <= activeIndex;
        return `
            <div style="display:flex; gap:12px; align-items:flex-start;">
                <div style="width:28px; height:28px; border-radius:999px; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; background:${isActive ? '#10b981' : '#e2e8f0'}; color:${isActive ? '#fff' : '#64748b'};">${index + 1}</div>
                <div>
                    <div style="font-weight:700; color:#0f172a;">${stage}</div>
                    <div style="font-size:12px; color:#64748b;">${index === activeIndex ? 'Current order status' : index < activeIndex ? 'Completed' : 'Pending'}</div>
                </div>
            </div>
        `;
    }).join('<div style="width:2px; height:16px; background:#e2e8f0; margin:2px 0 2px 13px;"></div>');
}

function createOrderRecord() {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const cardNumber = document.getElementById('card-num')?.value || '';
    const order = {
        id: generateOrderId(),
        createdAt: new Date().toISOString(),
        customerName: document.getElementById('ship-name')?.value?.trim() || 'Customer',
        shippingAddress: [
            document.getElementById('ship-address')?.value?.trim(),
            document.getElementById('ship-city')?.value?.trim(),
            document.getElementById('ship-post')?.value?.trim()
        ].filter(Boolean).join(', '),
        paymentLast4: cardNumber.replace(/\s+/g, '').slice(-4),
        items: cart.map(item => ({ ...item })),
        total,
        status: TRACKING_STAGES[0]
    };

    orders.unshift(order);
    saveOrders();
    return order;
}

function injectTrackingModal() {
    if (document.getElementById('track-order-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'track-order-modal';
    modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:5000; background:rgba(15,23,42,0.72); padding:16px; align-items:center; justify-content:center;';
    modal.innerHTML = `
        <div style="width:min(100%, 720px); max-height:calc(100vh - 32px); overflow-y:auto; background:#fff; border-radius:24px; box-shadow:0 24px 60px rgba(15,23,42,0.25); padding:24px; position:relative;">
            <button type="button" onclick="closeTrackOrderModal()" aria-label="Close tracking modal" style="position:absolute; top:16px; right:16px; border:none; background:#f1f5f9; width:36px; height:36px; border-radius:999px; cursor:pointer; font-size:20px; line-height:1;">&times;</button>
            <div style="padding-right:44px;">
                <p style="margin:0; font-size:12px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:#f97316;">Track Order</p>
                <h2 style="margin:8px 0; font-size:28px; color:#0f172a;">Find your order status</h2>
                <p style="margin:0 0 18px; color:#64748b;">Search by order ID or open one of your recent orders.</p>
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:18px;">
                <input id="track-order-input" type="text" placeholder="Enter order ID e.g. SE-AB121234" style="flex:1 1 260px; min-width:0; border:1px solid #cbd5e1; border-radius:12px; padding:14px 16px; font-size:14px;">
                <button type="button" onclick="submitTrackOrderSearch()" style="border:none; border-radius:12px; background:#0f172a; color:#fff; padding:14px 20px; font-weight:700; cursor:pointer;">Track</button>
            </div>
            <div id="track-order-feedback" style="display:none; margin-bottom:14px; padding:12px 14px; border-radius:12px; background:#fff7ed; color:#9a3412; font-size:14px;"></div>
            <div id="track-order-recent" style="margin-bottom:18px;"></div>
            <div id="track-order-result"></div>
        </div>
    `;

    document.body.appendChild(modal);
}

function bindOrderLinks() {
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

        if (text === 'My Orders' && element.tagName === 'A' && element.getAttribute('href') === '#') {
            element.onclick = (event) => {
                event.preventDefault();
                openTrackOrder();
            };
        }
    });
}

function openTrackOrder(orderId = '') {
    const modal = document.getElementById('track-order-modal');
    if (!modal) return;

    modal.style.display = 'flex';
    renderRecentOrders();

    const input = document.getElementById('track-order-input');
    const feedback = document.getElementById('track-order-feedback');
    if (feedback) feedback.style.display = 'none';

    if (input) {
        input.value = orderId;
        input.focus();
    }

    if (orderId) {
        renderTrackedOrder(orderId);
        return;
    }

    const latestOrder = orders[0];
    document.getElementById('track-order-result').innerHTML = latestOrder
        ? renderTrackedOrder(latestOrder.id, true)
        : '<div style="border:1px dashed #cbd5e1; border-radius:18px; padding:20px; color:#64748b;">No orders found yet. Complete a checkout first, then you can track it here.</div>';
}

function closeTrackOrderModal() {
    const modal = document.getElementById('track-order-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function renderRecentOrders() {
    const container = document.getElementById('track-order-recent');
    if (!container) return;

    if (!orders.length) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <div style="margin-bottom:10px; font-size:13px; font-weight:700; color:#475569;">Recent orders</div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
            ${orders.slice(0, 4).map((order) => `
                <button type="button" onclick="renderTrackedOrder('${order.id}')" style="border:1px solid #e2e8f0; background:#fff; border-radius:999px; padding:10px 14px; cursor:pointer; font-weight:600; color:#0f172a;">
                    ${order.id}
                </button>
            `).join('')}
        </div>
    `;
}

function submitTrackOrderSearch() {
    const input = document.getElementById('track-order-input');
    if (input) {
        renderTrackedOrder(input.value);
    }
}

function renderTrackedOrder(orderId, silent = false) {
    const normalizedId = String(orderId || '').trim().toUpperCase();
    const order = orders.find((item) => item.id.toUpperCase() === normalizedId);
    const result = document.getElementById('track-order-result');
    const feedback = document.getElementById('track-order-feedback');

    if (!result || !feedback) return '';

    if (!order) {
        const message = normalizedId
            ? `No order found for "${normalizedId}". Check the ID and try again.`
            : 'Enter your order ID to track a shipment.';
        result.innerHTML = '<div style="border:1px dashed #cbd5e1; border-radius:18px; padding:20px; color:#64748b;">' + message + '</div>';
        feedback.style.display = silent ? 'none' : 'block';
        feedback.textContent = normalizedId ? 'Order ID not found.' : 'Enter an order ID.';
        return result.innerHTML;
    }

    const currentStatus = getTrackingStage(order);
    order.status = currentStatus;
    saveOrders();

    feedback.style.display = 'none';
    const itemSummary = order.items.map((item) => `${item.name} x${item.quantity}`).join(', ');
    result.innerHTML = `
        <div style="border:1px solid #e2e8f0; border-radius:22px; overflow:hidden;">
            <div style="padding:20px; background:linear-gradient(135deg, #0f172a, #1e293b); color:#fff;">
                <div style="display:flex; justify-content:space-between; gap:16px; flex-wrap:wrap;">
                    <div>
                        <div style="font-size:13px; opacity:0.72;">Order ID</div>
                        <div style="font-size:24px; font-weight:800; margin-top:4px;">${order.id}</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:13px; opacity:0.72;">Current status</div>
                        <div style="margin-top:6px; display:inline-flex; padding:8px 12px; border-radius:999px; background:rgba(255,255,255,0.12); font-weight:700;">${currentStatus}</div>
                    </div>
                </div>
            </div>
            <div style="padding:20px;">
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:14px; margin-bottom:22px;">
                    <div><div style="font-size:12px; color:#64748b; text-transform:uppercase; letter-spacing:0.06em;">Placed</div><div style="margin-top:6px; font-weight:700; color:#0f172a;">${new Date(order.createdAt).toLocaleString()}</div></div>
                    <div><div style="font-size:12px; color:#64748b; text-transform:uppercase; letter-spacing:0.06em;">Payment</div><div style="margin-top:6px; font-weight:700; color:#0f172a;">Card ending ${order.paymentLast4 || '0000'}</div></div>
                    <div><div style="font-size:12px; color:#64748b; text-transform:uppercase; letter-spacing:0.06em;">Total</div><div style="margin-top:6px; font-weight:700; color:#0f172a;">£${Number(order.total).toFixed(2)}</div></div>
                </div>
                <div style="margin-bottom:22px;">
                    <div style="font-size:12px; color:#64748b; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:10px;">Tracking progress</div>
                    <div>${getOrderProgressMarkup(order)}</div>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:16px;">
                    <div style="background:#f8fafc; border-radius:16px; padding:16px;">
                        <div style="font-size:12px; color:#64748b; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:10px;">Delivery address</div>
                        <div style="font-weight:700; color:#0f172a; margin-bottom:6px;">${order.customerName}</div>
                        <div style="color:#475569;">${order.shippingAddress || 'Address provided at checkout'}</div>
                    </div>
                    <div style="background:#f8fafc; border-radius:16px; padding:16px;">
                        <div style="font-size:12px; color:#64748b; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:10px;">Items</div>
                        <div style="color:#475569;">${itemSummary}</div>
                    </div>
                </div>
            </div>
        </div>
    `;

    return result.innerHTML;
}

// Wishlist Logic
function toggleWishlist(element) {
    element.classList.toggle("liked");

    // Toggle the heart icon color
    const icon = element.querySelector('i');
    if (icon) {
        if (element.classList.contains("liked")) {
            icon.style.color = "#fff";
        } else {
            icon.style.color = "";
        }
    }

    const toast = document.getElementById('wishlist-toast');

    if (element.classList.contains("liked")) {
        wishlistCount++;
        if (toast) {
            toast.textContent = "Item added to wishlist!";
        }
    } else {
        wishlistCount--;
        if (toast) {
            toast.textContent = "Item removed from wishlist!";
        }
    }

    // Show Toast if exists
    if (toast) {
        toast.classList.add('active');
        setTimeout(() => {
            toast.classList.remove('active');
        }, 2000);
    }

    // Update wishlist count if there's a badge (optional, adding ID if needed)
    const wishlistBadge = document.getElementById("wishlist-count");
    if (wishlistBadge) wishlistBadge.textContent = wishlistCount;
}

// Cookie Banner Functions
function acceptCookies() {
    localStorage.setItem("cookiesAccepted", true);
    const banner = document.getElementById("cookie-banner");
    if (banner) banner.style.display = "none";
}

function declineCookies() {
    const banner = document.getElementById("cookie-banner");
    if (banner) banner.style.display = "none";
}

// Auth State
let currentUser = JSON.parse(localStorage.getItem('shopease-user')) || null;
let users = JSON.parse(localStorage.getItem('shopease-users')) || [];

document.addEventListener('DOMContentLoaded', () => {
    updateCartUI();
    checkAuthState();
    injectTrackingModal();
    bindOrderLinks();
    if (localStorage.getItem("cookiesAccepted")) {
        const cb = document.getElementById("cookie-banner");
        if (cb) cb.style.display = "none";
    }
    // Render dynamic products if on Home page
    renderJustArrived();
    // initialize deals popup
    initDealPopup();
    // initialize countdown timers
    initCountdownTimers();
});

function renderJustArrived() {
    const grid = document.getElementById('dynamic-products-container');
    if (!grid) return;

    const adminProducts = JSON.parse(localStorage.getItem('shopease-products')) || [];
    if (adminProducts.length === 0) {
        grid.innerHTML = '<p class="empty-msg" style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8; font-style: italic;">New arrivals coming soon! Stay tuned.</p>';
        return;
    }

    grid.innerHTML = '';
    adminProducts.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="wishlist-icon" onclick="toggleWishlist(this)">❤</div>
            <img src="${product.image}" alt="${product.name}">
            <div class="product-info-wrap">
                <h3>${product.name}</h3>
                <p class="price">GHS ${product.price.toFixed(2)}</p>
                <button class="cart-btn" onclick="addToCart('${product.name}', ${product.price}, '${product.image}')">
                    Add to Cart
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Countdown Timer Functionality
function initCountdownTimers() {
    const timers = document.querySelectorAll('.countdown-timer');

    timers.forEach(timer => {
        // Get the end time from the data attribute or set a default
        let endTime = timer.getAttribute('data-endtime');

        if (!endTime) {
            // Default: 4 hours from now for demo purposes
            const date = new Date();
            date.setHours(date.getHours() + 4);
            endTime = date.toISOString();
            timer.setAttribute('data-endtime', endTime);
        }

        // Update immediately
        updateCountdown(timer, endTime);

        // Then update every second
        setInterval(() => {
            updateCountdown(timer, endTime);
        }, 1000);
    });
}

function updateCountdown(timer, endTime) {
    const hoursSpan = timer.querySelector('.hours');
    const minutesSpan = timer.querySelector('.minutes');
    const secondsSpan = timer.querySelector('.seconds');

    if (!hoursSpan || !minutesSpan || !secondsSpan) return;

    const end = new Date(endTime).getTime();
    const now = new Date().getTime();
    const distance = end - now;

    if (distance < 0) {
        // Deal has ended
        hoursSpan.textContent = '00';
        minutesSpan.textContent = '00';
        secondsSpan.textContent = '00';

        // Optionally disable the add to cart button
        const card = timer.closest('.flash-deal-card');
        if (card) {
            const btn = card.querySelector('.flash-add-btn');
            if (btn) {
                btn.textContent = 'Deal Ended';
                btn.disabled = true;
                btn.style.background = '#999';
            }
        }
        return;
    }

    // Calculate time components
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    // Update the display with leading zeros
    hoursSpan.textContent = hours.toString().padStart(2, '0');
    minutesSpan.textContent = minutes.toString().padStart(2, '0');
    secondsSpan.textContent = seconds.toString().padStart(2, '0');
}

// Auth Modal Functions
function openAuthModal(type) {
    const modal = document.getElementById('auth-modal');
    modal.classList.add('active');
    toggleAuthForms(type);
}

function closeAuthModal() {
    document.getElementById('auth-modal').classList.remove('active');
}

// Wholesale Modal Functions
function openWholesaleModal() {
    const modal = document.getElementById('wholesale-modal');
    modal.classList.add('active');
}

function closeWholesaleModal() {
    const modal = document.getElementById('wholesale-modal');
    modal.classList.remove('active');
    // Reset form
    document.getElementById('wholesale-form').reset();
}

function handleWholesaleSubmit(event) {
    event.preventDefault();

    // Get form values
    const application = {
        company: document.getElementById('wholesale-company').value,
        contact: document.getElementById('wholesale-contact').value,
        email: document.getElementById('wholesale-email').value,
        phone: document.getElementById('wholesale-phone').value,
        businessType: document.getElementById('wholesale-type').value,
        orderVolume: document.getElementById('wholesale-volume').value,
        address: document.getElementById('wholesale-address').value,
        comments: document.getElementById('wholesale-comments').value,
        submittedAt: new Date().toISOString()
    };

    // Save to localStorage
    let wholesaleApplications = JSON.parse(localStorage.getItem('shopease-wholesale-applications')) || [];
    wholesaleApplications.push(application);
    localStorage.setItem('shopease-wholesale-applications', JSON.stringify(wholesaleApplications));

    // Show processing then success
    showProcessing(() => {
        closeWholesaleModal();
        showSuccessPopup('Wholesale Application Submitted Successfully! We will contact you within 24-48 hours.');
    });
}

// Handle Direct Click on Account Icon
function handleAccountClick() {
    if (!currentUser) {
        openAuthModal('login');
    }
}

// Product Database for Search
const allProducts = [
    { name: 'Wireless Headphones', price: 59.99, image: 'https://pisces.bbystatic.com/image2/BestBuy_US/images/products/6572/6572447_sd.jpg' },
    { name: 'Smart Watch', price: 89.99, image: 'https://media.gqindia.com/wp-content/uploads/2016/04/Huawei-Android-Wear-smartwatch.jpg' },
    { name: 'Gaming Mouse', price: 39.99, image: 'https://png.pngtree.com/thumb_back/fw800/background/20240619/pngtree-gaming-mouse-with-rgb-led-light-creative-ai-image_15894643.jpg' },
    { name: 'Smartphone Pro', price: 699.99, image: 'https://static1.anpoimages.com/wordpress/wp-content/uploads/2024/08/google-pixel-9-pro.png' },
    { name: 'Noise Cancelling Headphones', price: 129.99, image: 'https://cdn.mos.cms.futurecdn.net/ThiXKkp4sA5QGWVKDWyt6g.jpg' },
    { name: 'Running Sneakers', price: 89.99, image: 'https://static.nike.com/a/images/t_PDP_1280_v1/f_auto,q_auto:eco/418ad1d1-1372-4464-be1a-686216972617/interact-run-womens-road-running-shoes-v5LlQl.png' },
    { name: 'Wireless Headset', price: 59.99, image: 'https://cdn.cs.1worldsync.com/syndication/mediaserverredirect/54cec9eb1da5087be62d69e1d6af0c61/original.png' },
    // More to Love Section Products
    { name: 'Wireless Earbuds Pro', price: 45.99, image: 'https://tse2.mm.bing.net/th/id/OIP.4aNKB7g4QRdYjHVVpJMWIQHaHa?rs=1&pid=ImgDetMain&o=7&rm=3' },
    { name: 'Smart Watch Ultra', price: 89.99, image: 'https://m.media-amazon.com/images/I/51ZYVQM81AL._SY300_SX300_QL70_ML2_.jpg' },
    { name: 'Car Diagnostic Tool', price: 67.99, image: 'https://www.woolichracing.co.uk/images/products/obd2-advanced-scanner.jpg' },
    { name: 'LED Strip Lights', price: 23.99, image: 'https://i5.walmartimages.com/asr/faa7c643-7cea-4098-af78-257a5fd4b747.50ab3e478aeaab18822e1bd9290985e1.jpeg?odnHeight=612&odnWidth=612&odnBg=FFFFFF' },
    { name: 'Phone Case Premium', price: 15.99, image: 'https://i.etsystatic.com/7787062/r/il/8ec92e/4779255959/il_570xN.4779255959_6mmv.jpg' },
    { name: 'Portable Charger', price: 34.99, image: 'https://m.media-amazon.com/images/I/71SqRoI8yAL._AC_SL1500_.jpg' },
    { name: 'Silicone Face Lifting', price: 26.29, image: 'https://tse3.mm.bing.net/th/id/OIP.SNCrO50-viGdjymVXJu9ogHaHa?rs=1&pid=ImgDetMain&o=7&rm=3' },
    { name: 'Women\'s Electric Shaver', price: 83.92, image: 'https://m.media-amazon.com/images/I/61gKFnbAYTL._AC_SX425_.jpg' },
    { name: 'Car Trunk Lighting', price: 74.32, image: 'https://www.automasterly.com/wp-content/uploads/2021/09/Best-LED-strip-light-for-car-boot-YIJINSHENG.jpg' }
];

// Combine hardcoded products with Admin products for search
function getSearchProducts() {
    const adminProducts = JSON.parse(localStorage.getItem('shopease-products')) || [];
    const normalizedAdmin = adminProducts.map(p => ({
        name: p.name,
        price: p.price,
        image: p.image || (p.images ? p.images[0] : '')
    }));
    return [...allProducts, ...normalizedAdmin];
}

// Search System
let searchTimeout;

function parseDisplayedPrice(text) {
    const match = String(text || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    return match ? Number(match[1]) : 0;
}

function getCurrentPageSearchItems() {
    const selectors = [
        'main .dynamic-product-card',
        'main .product-card',
        'main .flash-deal-card',
        'main .discount-product-card',
        'main .top-rated-product-card',
        'main .deal-item',
        'main .combo-card',
        '#category-products .product-card'
    ];

    return Array.from(document.querySelectorAll(selectors.join(', '))).map((element, index) => {
        const nameElement = element.querySelector('.dynamic-prod-title, .product-title, .deal-item-title, .flash-info h3, .discount-product-info h3, .combo-info h4, h3, h4');
        const priceElement = element.querySelector('.dynamic-prod-price, .product-price, .deal-item-price, .flash-current, .discounted-price, .curr-price, .buyer-item-price, .price');
        const imageElement = element.querySelector('img');
        const categoryElement = element.querySelector('.dynamic-prod-cat, .product-category, .category, .badge, .min-qty');
        const name = nameElement?.textContent?.trim();

        if (!name) return null;

        return {
            id: `dom-${index}`,
            name,
            price: parseDisplayedPrice(priceElement?.textContent),
            image: imageElement?.getAttribute('src') || '',
            category: categoryElement?.textContent?.trim() || '',
            element
        };
    }).filter(Boolean);
}

function applyPageSearchFilter(query) {
    const normalizedQuery = String(query || '').trim().toLowerCase();
    const items = getCurrentPageSearchItems();

    items.forEach((item) => {
        const haystack = `${item.name} ${item.category}`.toLowerCase();
        item.element.style.display = !normalizedQuery || haystack.includes(normalizedQuery) ? '' : 'none';
    });

    return items.filter((item) => `${item.name} ${item.category}`.toLowerCase().includes(normalizedQuery));
}

function focusSearchResult(item) {
    if (!item?.element) return;

    item.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    item.element.style.outline = '2px solid #10b981';
    item.element.style.outlineOffset = '4px';
    setTimeout(() => {
        item.element.style.outline = '';
        item.element.style.outlineOffset = '';
    }, 1800);
}

function handleSearch(query) {
    const resultsContainer = document.getElementById('search-results');

    // Clear previous timeout
    clearTimeout(searchTimeout);

    if (!query.trim()) {
        applyPageSearchFilter('');
        resultsContainer.classList.remove('active');
        return;
    }

    // Debounce for performance
    searchTimeout = setTimeout(() => {
        const filtered = applyPageSearchFilter(query).slice(0, 8);
        displaySearchResults(filtered, query);
    }, 300);
}

function displaySearchResults(results, query) {
    const container = document.getElementById('search-results');
    container.innerHTML = '';

    if (results.length === 0) {
        container.innerHTML = '<div class="no-results">No products found matching "' + query + '"</div>';
    } else {
        results.forEach(product => {
            const highlightedName = product.name.replace(
                new RegExp(query, 'gi'),
                match => `<span class="search-highlight">${match}</span>`
            );

            const item = document.createElement('div');
            item.className = 'search-item';
            item.innerHTML = `
                <img src="${product.image}" alt="${product.name}">
                <div class="search-item-info">
                    <h4>${highlightedName}</h4>
                    <p>£${product.price.toFixed(2)}</p>
                </div>
            `;
            item.onclick = () => {
                addToCart(product.name, product.price, product.image);
                container.classList.remove('active');
                document.getElementById('product-search').value = '';
            };
            container.appendChild(item);
        });
    }

    container.classList.add('active');
}

function performSearch() {
    const query = document.getElementById('product-search').value;
    if (query.trim()) {
        alert('Performing full search for: ' + query);
        document.getElementById('search-results').classList.remove('active');
    }
}

// Override the placeholder search flow with live on-page product filtering.
function handleSearch(query) {
    const resultsContainer = document.getElementById('search-results');
    if (!resultsContainer) return;

    clearTimeout(searchTimeout);

    if (!query.trim()) {
        applyPageSearchFilter('');
        resultsContainer.classList.remove('active');
        return;
    }

    searchTimeout = setTimeout(() => {
        const filtered = applyPageSearchFilter(query).slice(0, 8);
        displaySearchResults(filtered, query);
    }, 150);
}

function displaySearchResults(results, query) {
    const container = document.getElementById('search-results');
    if (!container) return;
    container.innerHTML = '';

    if (results.length === 0) {
        container.innerHTML = '<div class="no-results">No products found matching "' + query + '"</div>';
        container.classList.add('active');
        return;
    }

    results.forEach((product) => {
        const highlightedName = product.name.replace(
            new RegExp(query, 'gi'),
            (match) => `<span class="search-highlight">${match}</span>`
        );

        const item = document.createElement('div');
        item.className = 'search-item';
        item.innerHTML = `
            <img src="${product.image}" alt="${product.name}">
            <div class="search-item-info">
                <h4>${highlightedName}</h4>
                <p>${product.price ? `£${product.price.toFixed(2)}` : (product.category || 'Product match')}</p>
            </div>
        `;
        item.onclick = () => {
            focusSearchResult(product);
            container.classList.remove('active');
            document.getElementById('product-search').value = product.name;
        };
        container.appendChild(item);
    });

    container.classList.add('active');
}

function performSearch() {
    const input = document.getElementById('product-search');
    if (!input) return;

    const query = input.value;
    const filtered = applyPageSearchFilter(query);

    if (!query.trim()) {
        document.getElementById('search-results')?.classList.remove('active');
        return;
    }

    displaySearchResults(filtered.slice(0, 8), query);
    if (filtered[0]) {
        focusSearchResult(filtered[0]);
    }
}



function toggleAuthForms(type) {
    const loginForm = document.getElementById('login-form-container');
    const registerForm = document.getElementById('register-form-container');
    const progressContainer = document.getElementById('auth-progress-container');

    if (type === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        progressContainer.style.display = 'none';
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        progressContainer.style.display = 'block';
        setRegStep(1);
    }
}

// Multi-Step Registration Support
let currentRegStep = 1;

function nextRegStep(event) {
    if (event) event.preventDefault();
    setRegStep(2);
}

function prevRegStep() {
    setRegStep(1);
}

function setRegStep(step) {
    currentRegStep = step;
    const step1 = document.getElementById('reg-step-1');
    const step2 = document.getElementById('reg-step-2');
    const fill = document.getElementById('progress-fill');
    const dots = document.querySelectorAll('.step-dot');

    if (step === 1) {
        step1.style.display = 'block';
        step2.style.display = 'none';
        fill.style.width = '50%';
        dots[0].classList.add('active');
        dots[1].classList.remove('active');
    } else {
        step1.style.display = 'none';
        step2.style.display = 'block';
        fill.style.width = '100%';
        dots[0].classList.add('active');
        dots[1].classList.add('active');
    }
}

// Registration Logic
function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;

    if (users.find(u => u.email === email)) {
        alert('Email already registered!');
        return;
    }

    const newUser = { name, email, password };
    users.push(newUser);
    localStorage.setItem('shopease-users', JSON.stringify(users));

    // UI Feedback Sequence
    showProcessing(() => {
        loginUser(newUser);
        closeAuthModal();
        showSuccessPopup('Account Created Successfully!');
    });
}

// Login Logic
function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        showProcessing(() => {
            loginUser(user);
            closeAuthModal();
            showSuccessPopup('Welcome Back!');
        });
    } else {
        alert('Invalid email or password!');
    }
}

function showProcessing(callback) {
    const loader = document.getElementById('global-loader');
    loader.style.display = 'flex';
    setTimeout(() => {
        loader.style.display = 'none';
        callback();
    }, 2000);
}

function showSuccessPopup(msg) {
    const popup = document.getElementById('success-popup');
    document.getElementById('success-msg').textContent = msg;
    popup.style.display = 'flex';
    setTimeout(() => {
        popup.style.display = 'none';
    }, 3000);
}

function loginUser(user) {
    currentUser = user;
    localStorage.setItem('shopease-user', JSON.stringify(user));
    checkAuthState();
}

function logout() {
    currentUser = null;
    localStorage.removeItem('shopease-user');
    checkAuthState();
}

function checkAuthState() {
    const guestOptions = document.getElementById('guest-options');
    const userOptions = document.getElementById('user-options');
    const navName = document.getElementById('nav-user-name');

    if (currentUser) {
        guestOptions.style.display = 'none';
        userOptions.style.display = 'block';
        navName.textContent = currentUser.name.split(' ')[0];
        navName.style.display = 'block';
    } else {
        guestOptions.style.display = 'block';
        userOptions.style.display = 'none';
        navName.style.display = 'none';
    }

    bindOrderLinks();
}

// Checkout Logic
function openCheckout() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }
    toggleCart(); // Close sidebar
    document.getElementById('checkout-modal').classList.add('active');
    setCheckoutStep(1);
    updateCheckoutTotal();
}

function closeCheckout() {
    document.getElementById('checkout-modal').classList.remove('active');
}

function updateCheckoutTotal() {
    let totalPrice = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    document.getElementById('checkout-total').textContent = `£${totalPrice.toFixed(2)}`;
}

function nextCheckoutStep(event) {
    event.preventDefault();
    setCheckoutStep(2);
}

function prevCheckoutStep() {
    setCheckoutStep(1);
}

function setCheckoutStep(step) {
    const step1 = document.getElementById('checkout-step-1');
    const step2 = document.getElementById('checkout-step-2');
    const fill = document.getElementById('checkout-progress-fill');

    if (step === 1) {
        step1.style.display = 'block';
        step2.style.display = 'none';
        fill.style.width = '50%';
    } else {
        step1.style.display = 'none';
        step2.style.display = 'block';
        fill.style.width = '100%';
    }
}

function handlePayment(event) {
    event.preventDefault();
    const order = createOrderRecord();
    showProcessing(() => {
        cart = []; // Empty cart
        saveCart();
        updateCartUI();
        closeCheckout();
        showSuccessPopup(`Payment Successful! Order ${order.id} is on the way.`);
    });
}

/* Deals popup behavior */
function initDealPopup() {
    console.log('initDealPopup running');
    try {
        const forced = window.location.search.includes('showpopup');
        const dismissedAt = parseInt(localStorage.getItem('dealPopupDismissedAt') || '0', 10);
        const now = Date.now();
        const suppressUntil = dismissedAt || 0;

        console.log('popup suppression until', suppressUntil, 'now', now, 'forced', forced);
        // If suppressed and still in effect, do nothing (unless forced)
        if (!forced && suppressUntil > now) return;

        // Show popup after short delay
        setTimeout(() => {
            showDealPopup();
        }, 2500);
    } catch (e) { console.error(e); }
}

function showDealPopup() {
    const overlay = document.getElementById('deal-popup-overlay');
    if (!overlay) return;
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
}

function closeDealPopup() {
    const overlay = document.getElementById('deal-popup-overlay');
    if (!overlay) return;
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    // default: don't show again for 7 days
    dismissDealPopup(7);
}

function dismissDealPopup(days) {
    // days: number of days to suppress (1 = remind later, 7 = don't show for a week)
    const ms = (days || 1) * 24 * 60 * 60 * 1000;
    const until = Date.now() + ms;
    localStorage.setItem('dealPopupDismissedAt', String(until));
    closeDealPopupImmediate();
}

function closeDealPopupImmediate() {
    const overlay = document.getElementById('deal-popup-overlay');
    if (!overlay) return;
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
}

// Update Window onClick to close modals
window.onclick = function (event) {
    const authModal = document.getElementById('auth-modal');
    const checkoutModal = document.getElementById('checkout-modal');
    const successPopup = document.getElementById('success-popup');
    const searchResults = document.getElementById('search-results');
    const searchInput = document.getElementById('product-search');
    const bundleModal = document.getElementById('bundle-offers-modal');
    const trackModal = document.getElementById('track-order-modal');

    if (event.target === authModal) closeAuthModal();
    if (event.target === checkoutModal) closeCheckout();
    if (event.target === successPopup) successPopup.style.display = 'none';
    if (event.target === bundleModal) closeBundleOffers();
    if (event.target === trackModal) closeTrackOrderModal();

    // Close search if clicking outside
    if (searchInput && !searchInput.contains(event.target) && !searchResults.contains(event.target)) {
        searchResults.classList.remove('active');
    }
}

// Bundle Offers Functions
let selectedCombo = null;

function openBundleOffers() {
    const modal = document.getElementById('bundle-offers-modal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closeBundleOffers() {
    const modal = document.getElementById('bundle-offers-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

function addBundleToCart(products) {
    // Products is an array of strings in format "name|price|image"
    products.forEach(productStr => {
        const [name, price, image] = productStr.split('|');
        addToCart(name, parseFloat(price), image);
    });
    closeBundleOffers();
    showCartToast('Bundle added to cart!');
}

function selectCombo(comboType) {
    // Remove previous selection
    const allCombos = document.querySelectorAll('.combo-card');
    allCombos.forEach(card => card.classList.remove('selected'));

    // Select new combo
    const selectedCard = document.querySelector(`.combo-card[onclick="selectCombo('${comboType}')"]`);
    if (selectedCard) {
        selectedCard.classList.add('selected');
        selectedCombo = comboType;
    }
}

function addSelectedCombo() {
    if (!selectedCombo) {
        alert('Please select a bundle combination first!');
        return;
    }

    let products = [];

    switch (selectedCombo) {
        case 'electronics':
            products = [
                'Premium Headphones|49.99|https://images.unsplash.com/photo-1505740420928-5e560c06d30e',
                'Smart Watch Pro|89.99|https://images.unsplash.com/photo-1523275335684-37898b6baf30',
                'Digital Camera|119.99|https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f'
            ];
            break;
        case 'fashion':
            products = [
                'Red Nike Running Shoes|90.99|https://images.unsplash.com/photo-1542291026-7eec264c27ff',
                'Designer Sunglasses|99.99|https://images.unsplash.com/photo-1572635196237-14b3f281503f',
                'Luxury Perfume Set|43.99|https://images.unsplash.com/photo-1585386959984-a4155224a1ad'
            ];
            break;
        case 'fitness':
            products = [
                'Fitness Tracker|64.99|https://images.unsplash.com/photo-1546868871-7041f2a55e12',
                'Premium Water Bottle|19.99|https://mir-s3-cdn-cf.behance.net/project_modules/1400/64412f102341239.5f342fad4b812.jpg',
                'Travel Backpack Pro|67.49|https://asset.scott-sports.com/276/2767351561_1575524_png_zoom_5.jpg?signature=8d994516d8b2896c833b165ed6909b1dab1ae20f7a4efef654a11d3051ce6fdb'
            ];
            break;
    }

    addBundleToCart(products);
}

// Coupon Code Functions
let appliedPromoCode = null;

function applyPromoCode() {
    const promoInput = document.getElementById('promo-code');
    const messageDiv = document.getElementById('coupon-message');
    const promoCode = promoInput.value.trim().toUpperCase();

    const validCodes = {
        'SAVE10': { discount: 0.10, description: '10% off your order' },
        'SAVE20': { discount: 0.20, description: '20% off your order' },
        'DEAL50': { discount: 0.50, description: '50% off your order' },
        'WELCOME': { discount: 0.15, description: '15% off for new customers' }
    };

    if (appliedPromoCode) {
        messageDiv.innerHTML = '<span class="error">A promo code is already applied!</span>';
        return;
    }

    if (validCodes[promoCode]) {
        appliedPromoCode = { code: promoCode, ...validCodes[promoCode] };
        messageDiv.innerHTML = `<span class="success"><i class="fas fa-check-circle"></i> Code applied! ${validCodes[promoCode].description}</span>`;
        promoInput.value = '';

        // Update cart total with discount
        updateCartWithDiscount();
    } else {
        messageDiv.innerHTML = '<span class="error"><i class="fas fa-times-circle"></i> Invalid promo code. Try SAVE10, SAVE20, DEAL50, or WELCOME</span>';
    }
}

function updateCartWithDiscount() {
    if (!appliedPromoCode) return;

    const cartTotalElement = document.getElementById('cart-total-price');
    const currentTotal = parseFloat(cartTotalElement.textContent.replace('£', ''));
    const discount = currentTotal * appliedPromoCode.discount;
    const newTotal = currentTotal - discount;

    // Show discount message in cart
    const cartItems = document.getElementById('cart-items');
    const discountMessage = document.createElement('div');
    discountMessage.className = 'cart-discount-message';
    discountMessage.innerHTML = `<span>Promo Code (${appliedPromoCode.code}): -£${discount.toFixed(2)}</span>`;

    // Remove any existing discount message
    const existingDiscount = cartItems.querySelector('.cart-discount-message');
    if (existingDiscount) existingDiscount.remove();

    cartItems.appendChild(discountMessage);
}

// Deal Alerts Subscription
function subscribeToDealAlerts(event) {
    event.preventDefault();
    const email = document.getElementById('deal-alert-email').value;
    const pushEnabled = document.getElementById('push-notifications').checked;

    // Simulate subscription
    const emailField = event.target.querySelector('input');
    const button = event.target.querySelector('button');

    emailField.value = '';
    document.getElementById('push-notifications').checked = false;

    alert(`Thank you! You've been subscribed to deal alerts${pushEnabled ? ' and push notifications' : ''}.`);
}

// Quick View Functions
let quickViewProduct = null;

// Product Management Functions for Admin
// Load products from localStorage or use default
let products = JSON.parse(localStorage.getItem('shopease-products')) || [
    { id: 1, name: 'Wireless Headphones', category: 'electronics', price: 59.99, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e', description: 'High quality wireless headphones with noise cancellation', stock: 50, discount: 0 },
    { id: 2, name: 'Smart Watch', category: 'electronics', price: 89.99, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30', description: 'Feature-rich smart watch with health tracking', stock: 30, discount: 0 },
    { id: 3, name: 'Fitness Tracker', category: 'electronics', price: 64.99, image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12', description: 'Track your fitness goals with this advanced tracker', stock: 0, discount: 10 }
];

// Save products to localStorage
function saveProductsToStorage() {
    localStorage.setItem('shopease-products', JSON.stringify(products));
}

// Add New Product
function addNewProduct(event) {
    event.preventDefault();

    const name = document.getElementById('product-name').value;
    const price = parseFloat(document.getElementById('product-price').value);
    const category = document.getElementById('product-category').value;
    const image = document.getElementById('product-image').value;
    const description = document.getElementById('product-description').value;
    const stock = parseInt(document.getElementById('product-stock').value);
    const discount = parseInt(document.getElementById('product-discount').value) || 0;

    const newProduct = {
        id: products.length + 1,
        name: name,
        price: price,
        category: category,
        image: image,
        description: description,
        stock: stock,
        discount: discount
    };

    products.push(newProduct);

    // Save to localStorage
    saveProductsToStorage();

    // Show loading for 3 seconds then success
    const btn = document.querySelector('#add-product-form button[type="submit"]');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
    btn.disabled = true;

    setTimeout(() => {
        btn.innerHTML = '<i class="fas fa-plus"></i> Add Product';
        btn.disabled = false;
        showSuccessPopup('Product added successfully!');
        document.getElementById('add-product-form').reset();
        refreshProductsTable();
        updateAdminStats();
    }, 3000);
}

// Edit Product
function editProduct(id) {
    const product = products.find(p => p.id === id);
    if (product) {
        // Populate form with product data
        document.getElementById('product-name').value = product.name;
        document.getElementById('product-price').value = product.price;
        document.getElementById('product-category').value = product.category;
        document.getElementById('product-image').value = product.image;
        document.getElementById('product-description').value = product.description;
        document.getElementById('product-stock').value = product.stock;
        document.getElementById('product-discount').value = product.discount;

        // Scroll to form
        document.getElementById('add-product-form').scrollIntoView({ behavior: 'smooth' });

        // Change button to update
        const submitBtn = document.querySelector('#add-product-form button[type="submit"]');
        submitBtn.innerHTML = '<i class="fas fa-edit"></i> Update Product';
        submitBtn.onclick = function (event) {
            event.preventDefault();
            updateProduct(id);
        };
    }
}

// Update Product
function updateProduct(id) {
    const productIndex = products.findIndex(p => p.id === id);
    if (productIndex !== -1) {
        products[productIndex] = {
            id: id,
            name: document.getElementById('product-name').value,
            price: parseFloat(document.getElementById('product-price').value),
            category: document.getElementById('product-category').value,
            image: document.getElementById('product-image').value,
            description: document.getElementById('product-description').value,
            stock: parseInt(document.getElementById('product-stock').value),
            discount: parseInt(document.getElementById('product-discount').value) || 0
        };

        showSuccessPopup('Product updated successfully!');

        // Reset form
        document.getElementById('add-product-form').reset();

        // Reset button
        const submitBtn = document.querySelector('#add-product-form button[type="submit"]');
        submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Product';
        submitBtn.onclick = function (event) {
            addNewProduct(event);
        };

        refreshProductsTable();
        updateAdminStats();
    }
}

// Delete Product
function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        products = products.filter(p => p.id !== id);
        saveProductsToStorage();
        showSuccessPopup('Product deleted successfully!');
        showSuccessPopup('Product deleted successfully!');
        refreshProductsTable();
        updateAdminStats();
    }
}

// Refresh Products Table
function refreshProductsTable() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    tbody.innerHTML = products.map(product => `
        <tr>
            <td>#${String(product.id).padStart(3, '0')}</td>
            <td><img src="${product.image}" alt="${product.name}" class="product-thumb"></td>
            <td>${product.name}</td>
            <td>${product.category.charAt(0).toUpperCase() + product.category.slice(1)}</td>
            <td>£${product.price.toFixed(2)}</td>
            <td>${product.stock}</td>
            <td><span class="status ${product.stock > 0 ? 'delivered' : 'pending'}">${product.stock > 0 ? 'In Stock' : 'Out of Stock'}</span></td>
            <td>
                <button class="table-btn" onclick="editProduct(${product.id})"><i class="fas fa-edit"></i></button>
                <button class="table-btn btn-danger" onclick="deleteProduct(${product.id})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

// Update Admin Stats
function updateAdminStats() {
    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);

    // Update stat cards if they exist
    const statNumbers = document.querySelectorAll('.stat-number');
    if (statNumbers.length > 0) {
        statNumbers[0].textContent = totalProducts;
    }
}

// Show Success Popup
function showSuccessPopup(message) {
    const popup = document.getElementById('success-popup');
    const msgElement = document.getElementById('success-msg');

    if (popup && msgElement) {
        msgElement.textContent = message;
        popup.classList.add('active');

        setTimeout(() => {
            popup.classList.remove('active');
        }, 3000);
    }
}

// Show Processing
function showProcessing(callback) {
    const loader = document.getElementById('global-loader');
    if (loader) {
        loader.style.display = 'flex';
        setTimeout(() => {
            loader.style.display = 'none';
            if (callback) callback();
        }, 1500);
    } else if (callback) {
        callback();
    }
}

// Admin Add Product Modal Functions
function openAddProductModal() {
    const form = document.getElementById('add-product-form');
    if (form) {
        form.scrollIntoView({ behavior: 'smooth' });
        // Focus on the first input
        setTimeout(() => {
            document.getElementById('product-name').focus();
        }, 500);
    }
}

function closeAddProductModal() {
    // Reset form when closing
    const form = document.getElementById('add-product-form');
    if (form) {
        form.reset();
        // Reset button to original state
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Product';
        }
    }
}


function openQuickView(name, price, image, description) {
    quickViewProduct = { name, price, image, description };

    document.getElementById('quick-view-img').src = image;
    document.getElementById('quick-view-name').textContent = name;
    document.getElementById('quick-view-price').textContent = `£${price.toFixed(2)}`;
    document.getElementById('quick-view-desc').textContent = description || 'High-quality product with excellent features. Perfect for everyday use.';
    document.getElementById('quick-view-qty').value = 1;

    document.getElementById('quick-view-modal').classList.add('active');
}

function closeQuickView() {
    document.getElementById('quick-view-modal').classList.remove('active');
    quickViewProduct = null;
}

function quickViewAddToCart() {
    if (!quickViewProduct) return;

    const qty = parseInt(document.getElementById('quick-view-qty').value) || 1;

    for (let i = 0; i < qty; i++) {
        addToCart(quickViewProduct.name, quickViewProduct.price, quickViewProduct.image);
    }

    closeQuickView();
}

// Sticky Filter Sidebar (if needed)
// Sticky Header Logic
window.addEventListener('scroll', function () {
    const header = document.getElementById('header');
    if (header) {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    }

    const filterSidebar = document.querySelector('.filter-sidebar');
    if (filterSidebar) {
        const scrollPosition = window.scrollY;
        const sidebarTop = filterSidebar.offsetTop;

        if (scrollPosition > sidebarTop) {
            filterSidebar.classList.add('sticky');
        } else {
            filterSidebar.classList.remove('sticky');
        }
    }
});



