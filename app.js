// API Base URL
const API_URL = 'http://localhost:8080';

// App State via LocalStorage (for current user only)
function loadState() {
    const saved = localStorage.getItem('appState');
    if (saved) return JSON.parse(saved);
    return {
        currentUser: null,
        currentBookingDetails: null
    };
}

function saveState() {
    localStorage.setItem('appState', JSON.stringify(state));
}

const state = loadState();

// Utils
function generateId(prefix = 'ID', length = 12) {
    const chars = '0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `${prefix}-${result}`;
}

function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');
    if (!container) return;
    const notif = document.createElement('div');
    notif.className = `notification ${type}`;
    notif.innerText = message;
    container.appendChild(notif);

    setTimeout(() => {
        notif.style.animation = 'fadeOut 0.3s ease-out forwards';
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

function triggerConfetti() {
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
    }
}

function showLoader() {
    const overlay = document.getElementById('loader-overlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        overlay.style.opacity = '1';
    }
}

function hideLoader() {
    const overlay = document.getElementById('loader-overlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => overlay.classList.add('hidden'), 500);
    }
}

function navigate(url) {
    window.location.href = url;
}

document.addEventListener('DOMContentLoaded', () => {
    // Shared Sidebar logic
    const dashboardLayout = document.getElementById('dashboard-layout');
    const sidebarNav = document.getElementById('sidebar-nav');
    const navUser = document.getElementById('nav-username');
    const logoutBtn = document.getElementById('logout-btn');

    if (dashboardLayout && sidebarNav && navUser && logoutBtn) {
        if (!state.currentUser) {
            dashboardLayout.classList.add('hidden');
        } else {
            dashboardLayout.classList.remove('hidden');
            navUser.innerText = state.currentUser.name;

            const currentPath = window.location.pathname;
            const isActive = (path) => currentPath.includes(path) ? 'active' : '';

            let linksHtml = `<a href="home.html" class="${isActive('home.html')}"><i class="fa-solid fa-house"></i> Dashboard</a>`;

            const role = (state.currentUser.role || '').toLowerCase();
            if (role === 'customer') {
                linksHtml += `
                    <a href="booking.html" class="${isActive('booking.html')}"><i class="fa-solid fa-plus-square"></i> Book Shipment</a>
                    <a href="tracking.html" class="${isActive('tracking.html')}"><i class="fa-solid fa-location-crosshairs"></i> Tracking</a>
                    <a href="history.html" class="${isActive('history.html')}"><i class="fa-solid fa-clock-rotate-left"></i> History</a>
                    <a href="support.html" class="${isActive('support.html')}"><i class="fa-solid fa-headset"></i> Support</a>
                `;
            } else if (role === 'officer') {
                linksHtml += `
                    <a href="tracking.html" class="${isActive('tracking.html')}"><i class="fa-solid fa-map-location-dot"></i> Live Tracking</a>
                    <a href="delivery-status.html" class="${isActive('delivery-status.html')}"><i class="fa-solid fa-truck-ramp-box"></i> Logistics Map</a>
                    <a href="pickup-scheduling.html" class="${isActive('pickup-scheduling.html')}"><i class="fa-solid fa-calendar-check"></i> Scheduling</a>
                    <a href="history.html" class="${isActive('history.html')}"><i class="fa-solid fa-folder-open"></i> All Shipments</a>
                    <a href="payments.html" class="${isActive('payments.html')}"><i class="fa-solid fa-receipt"></i> Payments</a>
                `;
            }
            sidebarNav.innerHTML = linksHtml;

            logoutBtn.addEventListener('click', () => {
                state.currentUser = null;
                saveState();
                showNotification('Logged out successfully', 'success');
                setTimeout(() => navigate('login.html'), 500);
            });
        }
    }

    // --- Page Specific Logic ---

    // Login
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        let mode = 'customer';
        document.getElementById('tab-customer').addEventListener('click', (e) => {
            mode = 'customer';
            e.target.classList.add('active');
            document.getElementById('tab-officer').classList.remove('active');
            document.getElementById('login-register-link').style.display = 'block';
        });
        document.getElementById('tab-officer').addEventListener('click', (e) => {
            mode = 'officer';
            e.target.classList.add('active');
            document.getElementById('tab-customer').classList.remove('active');
            document.getElementById('login-register-link').style.display = 'none';
        });

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const u = document.getElementById('username').value;
            const p = document.getElementById('password').value;
            const err = document.getElementById('login-error');
            err.classList.add('hidden');

            const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^a-zA-Z0-9]).{1,30}$/;
            if (!pwdRegex.test(p)) {
                err.innerText = "Invalid password format.";
                err.classList.remove('hidden');
                return;
            }

            try {
                const response = await fetch(`${API_URL}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: u, password: p })
                });

                if (response.ok) {
                    const user = await response.json();
                    if (user && user.role === mode) {
                        state.currentUser = user;
                        saveState();
                        navigate('home.html');
                    } else {
                        err.innerText = "Invalid Username or Password for selected role.";
                        err.classList.remove('hidden');
                    }
                } else {
                    err.innerText = "Invalid Username or Password";
                    err.classList.remove('hidden');
                }
            } catch (error) {
                err.innerText = "Error connecting to server. Make sure the backend is running.";
                err.classList.remove('hidden');
            }
        });
    }

    // Register
    const regForm = document.getElementById('reg-form');
    if (regForm) {
        const usernameInput = document.getElementById('reg-username');
        const usernameStatus = document.getElementById('username-status');

        if (usernameInput) {
            usernameInput.addEventListener('blur', async (e) => {
                const val = e.target.value.trim();
                if (val.length < 5) {
                    if (usernameStatus) usernameStatus.innerText = '';
                    return;
                }
                try {
                    const res = await fetch(`${API_URL}/check-username/${val}`);
                    if (res.ok) {
                        const exists = await res.json();
                        if (exists && usernameStatus) {
                            usernameStatus.innerText = 'Username is already taken';
                            usernameStatus.style.color = 'var(--error-color)';
                            usernameInput.setCustomValidity('Username taken');
                        } else if (usernameStatus) {
                            usernameStatus.innerText = 'Username is available';
                            usernameStatus.style.color = 'var(--success-color)';
                            usernameInput.setCustomValidity('');
                        }
                    }
                } catch (e) { }
            });
        }

        regForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const pwd = document.getElementById('reg-pass').value;
            const confirmPwd = document.getElementById('reg-pass-confirm').value;
            const err = document.getElementById('reg-err');
            err.classList.add('hidden');

            const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^a-zA-Z0-9]).{8,30}$/;
            if (!pwdRegex.test(pwd)) {
                err.innerText = "Password must contain at least 1 uppercase, 1 lowercase, 1 special character/number, and be at least 8 characters long.";
                err.classList.remove('hidden');
                return;
            }

            if (pwd !== confirmPwd) {
                err.innerText = "Passwords do not match.";
                err.classList.remove('hidden');
                return;
            }

            showLoader();

            const username = document.getElementById('reg-username').value;
            const name = document.getElementById('reg-customer-name').value;
            const email = document.getElementById('reg-customer-email').value;

            const newUser = {
                userId: username,
                password: pwd,
                name: name,
                email: email,
                role: 'customer'
            };

            try {
                const response = await fetch(`${API_URL}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newUser)
                });

                if (response.ok) {
                    const result = await response.json();
                    if (result === 1) {
                        setTimeout(() => {
                            hideLoader();
                            triggerConfetti();
                            regForm.classList.add('hidden');
                            const successDiv = document.getElementById('reg-success');
                            successDiv.classList.remove('hidden');
                            document.getElementById('reg-user-id').innerText = username;
                            document.getElementById('reg-name').innerText = name;
                            document.getElementById('reg-email').innerText = email;
                        }, 2500); // Wait for truck animation
                    } else {
                        hideLoader();
                        err.innerText = "Username already exists or registration failed.";
                        err.classList.remove('hidden');
                    }
                }
            } catch (error) {
                hideLoader();
                err.innerText = "Error connecting to server.";
                err.classList.remove('hidden');
            }
        });
    }

    // Home
    const homeContainer = document.getElementById('home-container');
    if (homeContainer && state.currentUser) {
        if (state.currentUser.role === 'customer') {
            homeContainer.innerHTML = `
                <div class="mb-3">
                    <h2>Welcome back, ${state.currentUser.name.split(' ')[0]}!</h2>
                    <p class="text-muted">Welcome back! It's your personalized portal.</p>
                </div>
                <div class="split-layout" style="grid-template-columns: 1fr 1fr; gap:1.5rem; margin-bottom: 2rem;">
                    <div class="card" style="display:flex; align-items:center; gap:1.5rem;">
                        <div style="font-size:3rem; font-weight:700; color:var(--primary-dark);">3</div>
                        <div>
                            <h4 style="margin:0;">Active Shipments</h4>
                            <p class="text-muted" style="font-size:0.875rem;">Currently in transit</p>
                        </div>
                    </div>
                    <div class="card" style="display:flex; align-items:center; gap:1.5rem;">
                        <div style="font-size:3rem; font-weight:700; color:var(--primary-dark);">5</div>
                        <div>
                            <h4 style="margin:0;">Past Orders</h4>
                            <p class="text-muted" style="font-size:0.875rem;">Successfully delivered</p>
                        </div>
                    </div>
                </div>
            `;
            const mkt = document.getElementById('home-marketing-section');
            if (mkt) mkt.classList.remove('hidden');
        } else {
            homeContainer.innerHTML = `
                <div class="mb-3">
                    <h2>System Alerts & Overview</h2>
                    <p class="text-muted">Officer Dashboard. Monitor network status.</p>
                </div>
                <div class="split-layout mb-3">
                    <div class="card">
                        <h3>Logistics Map</h3>
                        <div style="height: 250px; background: rgba(255,255,255,0.1); border-radius: var(--radius-sm); display:flex; align-items:center; justify-content:center; color: var(--text-muted);">
                            <i class="fa-solid fa-map-location-dot" style="font-size: 4rem; opacity:0.5;"></i>
                        </div>
                    </div>
                    <div class="card">
                        <h3>System Alerts</h3>
                        <div class="mt-2" style="background:#FEF3C7; color:#D97706; padding:1rem; border-radius:var(--radius-sm); margin-bottom:1rem; display:flex; gap:0.5rem; align-items:start;">
                            <i class="fa-solid fa-triangle-exclamation" style="margin-top:0.2rem;"></i>
                            <div>
                                <strong>Southwood area delay</strong><br>
                                <span style="font-size:0.875rem;">Routing adjustments active.</span>
                            </div>
                        </div>
                        <div style="background:#D1FAE5; color:#059669; padding:1rem; border-radius:var(--radius-sm); display:flex; gap:0.5rem; align-items:start;">
                            <i class="fa-solid fa-check-circle" style="margin-top:0.2rem;"></i>
                            <div>
                                <strong>Real-time sync operational</strong><br>
                                <span style="font-size:0.875rem;">All systems go.</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    } else if (homeContainer && !state.currentUser) {
        navigate('login.html');
    }

    // Pricing Calculator
    const calcWeight = document.getElementById('calc-weight');
    const calcSpeed = document.getElementById('calc-speed');
    const calcPack = document.getElementById('calc-pack');
    const calcResult = document.getElementById('calc-result');

    if (calcWeight && calcSpeed && calcPack && calcResult) {
        const updateCalc = () => {
            const w = parseFloat(calcWeight.value) || 0;
            const s = calcSpeed.value;
            const p = calcPack.value;
            let c = 50 + (w * 20);
            if (s === 'Express') c += 100;
            if (p === 'Premium') c += 50;
            calcResult.innerText = '₹' + c.toFixed(2);
        };
        calcWeight.addEventListener('input', updateCalc);
        calcSpeed.addEventListener('change', updateCalc);
        calcPack.addEventListener('change', updateCalc);
        updateCalc();
    }

    // Booking
    const bookingForm = document.getElementById('booking-form');
    if (bookingForm && state.currentUser) {
        if (state.currentUser.role === 'customer') {
            document.getElementById('bk-sender-name').value = state.currentUser.name;
            document.getElementById('bk-sender-name').readOnly = true;
            document.getElementById('bk-sender-contact').value = state.currentUser.email || state.currentUser.mobile || '';
            document.getElementById('bk-sender-contact').readOnly = true;
            document.getElementById('bk-sender-address').value = state.currentUser.address || 'Default Address from profile';
            document.getElementById('bk-sender-address').readOnly = true;
        }

        const updateCost = () => {
            const speed = document.getElementById('bk-speed').value;
            const pack = document.getElementById('bk-pack').value;
            const wt = parseFloat(document.getElementById('bk-size-wt').value) || 0;

            let c = 50 + (wt * 20);
            if (speed === 'Express') c += 100;
            if (pack !== 'Standard') c += 50;
            document.getElementById('bk-cost').innerText = c.toFixed(2);
        };
        bookingForm.addEventListener('input', updateCost);
        updateCost(); // Initial call

        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const bookingId = generateId('BOK', 12);
            state.currentBookingDetails = {
                bookingId,
                customerId: state.currentUser.userId,
                customerName: state.currentUser.name,
                customerAddr: state.currentUser.address || 'N/A',
                recName: document.getElementById('bk-recv-name').value,
                recAddress: document.getElementById('bk-recv-address').value,
                recPin: document.getElementById('bk-recv-pin').value,
                recMobile: document.getElementById('bk-recv-contact').value,
                weight: parseFloat(document.getElementById('bk-size-wt').value),
                content: document.getElementById('bk-desc').value,
                deliveryType: document.getElementById('bk-speed').value,
                packingPref: document.getElementById('bk-pack').value,
                cost: parseFloat(document.getElementById('bk-cost').innerText),
                status: 'Payment Pending'
            };
            saveState();
            showNotification('Booking saved, redirecting to payment...', 'success');
            setTimeout(() => navigate('pay-bill.html'), 1000);
        });
    }

    // Pay Bill
    const paymentForm = document.getElementById('payment-form');
    if (paymentForm && state.currentBookingDetails) {
        document.getElementById('pay-booking-ref').innerText = state.currentBookingDetails.bookingId;
        document.getElementById('pay-amount').innerText = '₹' + state.currentBookingDetails.cost;

        const payTabs = document.querySelectorAll('.pay-tab');
        payTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                payTabs.forEach(t => {
                    t.style.border = '1px solid var(--border-color)';
                    t.style.color = 'var(--text-muted)';
                    t.style.fontWeight = 'normal';
                    t.querySelector('input').checked = false;
                });
                tab.style.border = '2px solid var(--primary-green)';
                tab.style.color = 'var(--primary-dark)';
                tab.style.fontWeight = '600';
                tab.querySelector('input').checked = true;
            });
        });

        const cardNumInput = document.getElementById('card-num');
        if (cardNumInput) {
            cardNumInput.addEventListener('input', (e) => {
                let val = e.target.value.replace(/\D/g, '');
                if (val.length > 16) val = val.substring(0, 16);
                let formatted = val.match(/.{1,4}/g);
                e.target.value = formatted ? formatted.join(' ') : val;
            });
        }

        paymentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const b = state.currentBookingDetails;

            try {
                // Now submit the final booking to the server
                const response = await fetch(`${API_URL}/booking`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(b)
                });

                if (response.ok) {
                    const savedBooking = await response.json();
                    state.currentBookingDetails = savedBooking; // use server-generated data (e.g. paymentTime)
                    saveState();
                    showNotification('Payment Successful! Booking ID: ' + savedBooking.bookingId, 'success');
                    triggerConfetti();
                    setTimeout(() => navigate('invoice.html'), 2500);
                } else {
                    showNotification('Error saving booking to server', 'error');
                }
            } catch (error) {
                showNotification('Error connecting to server', 'error');
            }
        });
    } else if (document.getElementById('pay-bill-container') && !state.currentBookingDetails) {
        navigate('home.html');
    }

    // Invoice
    const invoiceCard = document.getElementById('invoice-card');
    if (invoiceCard) {
        // invoice.html has its own loader script that handles both modes
        // (query param ?bookingId= OR localStorage). Nothing to do here.
    }


    // Tracking
    const trackForm = document.getElementById('track-form');
    if (trackForm && state.currentUser) {
        const isOfficer = (state.currentUser.role || '').toLowerCase() === 'officer';
        if (isOfficer) {
            const label = document.getElementById('track-search-label');
            if (label) label.innerText = 'Search by Booking ID';
            const panel = document.getElementById('officer-track-panel');

            // Load some recent bookings for officer
            fetch(`${API_URL}/bookings`).then(res => res.json()).then(bookings => {
                let rowsHtml = bookings.slice(0, 5).map(b => `
                    <tr>
                        <td style="padding:0.5rem; border:1px solid rgba(255,255,255,0.1);"><a href="#" onclick="document.getElementById('track-id').value='${b.bookingId}'; document.getElementById('track-form').dispatchEvent(new Event('submit', {cancelable: true, bubbles: true})); return false;">${b.bookingId}</a></td>
                        <td style="padding:0.5rem; border:1px solid rgba(255,255,255,0.1);">${b.customerId}</td>
                        <td style="padding:0.5rem; border:1px solid rgba(255,255,255,0.1); color:var(${b.status === 'Delivered' ? '--success-color' : '--primary-green'})">${b.status}</td>
                    </tr>
                `).join('');
                panel.innerHTML = `
                    <div class="card mt-3" style="max-width: 600px; margin: 0 auto;">
                        <h3>Latest Packages</h3>
                        <table style="width:100%; border-collapse: collapse; margin-top:1rem;" class="mt-2">
                            <thead><tr style="background:rgba(255,255,255,0.05); text-align:left;"><th style="padding:0.5rem; border:1px solid rgba(255,255,255,0.1);">Booking ID</th><th style="padding:0.5rem; border:1px solid rgba(255,255,255,0.1);">Customer ID</th><th style="padding:0.5rem; border:1px solid rgba(255,255,255,0.1);">Status</th></tr></thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>
                `;
            }).catch(e => console.error(e));
        }

        trackForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const term = document.getElementById('track-id').value.trim();
            const resDiv = document.getElementById('track-result');

            try {
                const response = await fetch(`${API_URL}/booking/${term}`);
                if (response.ok) {
                    const text = await response.text();
                    if (!text) {
                        resDiv.innerHTML = `<div class="error-text">No packages found for this ID.</div>`;
                        return;
                    }
                    const b = JSON.parse(text);
                    if (!isOfficer && b.customerId !== state.currentUser.userId) {
                        resDiv.innerHTML = `<div class="error-text">You do not have permission to view this package.</div>`;
                        return;
                    }

                    let s1 = '', s2 = '', s3 = '', s4 = '';
                    let t1 = '', t2 = '', t3 = '', t4 = '';

                    // Order Confirmed
                    s1 = 'completed'; t1 = b.paymentTime ? new Date(b.paymentTime).toLocaleString() : 'N/A';

                    // In Transit
                    if (b.status === 'Picked Up' || b.status === 'In Transit' || b.status === 'Delivered') {
                        s2 = 'completed'; t2 = b.pickupTime ? new Date(b.pickupTime).toLocaleString() : 'N/A';
                    } else if (b.status === 'Booked' || b.status === 'Payment Pending') {
                        s2 = 'active';
                    }

                    // Arrived at Facility
                    if (b.status === 'Delivered') {
                        s3 = 'completed';
                        t3 = b.dropoffTime ? new Date(b.dropoffTime).toLocaleString() : 'N/A'; // Mock facility time
                    } else if (b.status === 'Picked Up' || b.status === 'In Transit') {
                        s3 = 'active';
                    }

                    // Delivered
                    if (b.status === 'Delivered') {
                        s4 = 'completed'; t4 = b.dropoffTime ? new Date(b.dropoffTime).toLocaleString() : 'N/A';
                    }

                    resDiv.innerHTML = `
                        <div class="card animate-slide-up" style="padding:2rem; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
                            <div>
                                <!-- Horizontal Stepper -->
                                <div class="tracking-status-stepper">
                                    <div class="track-step ${s1}">
                                        <div class="track-icon-wrapper"><i class="fa-solid fa-check"></i></div>
                                        <span>Order Confirmed</span>
                                    </div>
                                    <div class="track-step ${s2}">
                                        <div class="track-icon-wrapper"><i class="fa-solid fa-truck-fast"></i></div>
                                        <span>In Transit ${s2 === 'active' ? '(Current)' : ''}</span>
                                    </div>
                                    <div class="track-step ${s3}">
                                        <div class="track-icon-wrapper"><i class="fa-solid fa-building"></i></div>
                                        <span>Arrived at Facility ${s3 === 'active' ? '(Current)' : ''}</span>
                                    </div>
                                    <div class="track-step ${s4}">
                                        <div class="track-icon-wrapper"><i class="fa-solid fa-box-open"></i></div>
                                        <span>Delivered</span>
                                    </div>
                                </div>
                                
                                <hr style="border:0; border-top:1px solid var(--border-color); margin: 2rem 0;">
                                
                                <h4>Current Status</h4>
                                <div class="timeline-vertical mt-2">
                                    <div class="timeline-vertical-item ${s4 === 'completed' ? 'active' : ''}">
                                        <strong style="display:block;">${s4 === 'completed' ? 'Delivered' : 'Delivery Pending'}</strong>
                                        <small class="text-muted">${t4 || 'Estimated: 2-3 Days'}</small>
                                    </div>
                                    <div class="timeline-vertical-item ${s3 === 'completed' ? 'active' : ''}">
                                        <strong style="display:block;">Arrived at Facility</strong>
                                        <small class="text-muted">${t3 || 'Pending'}</small>
                                    </div>
                                    <div class="timeline-vertical-item ${s2 === 'completed' ? 'active' : ''}">
                                        <strong style="display:block;">In Transit</strong>
                                        <small class="text-muted">${t2 || 'Pending'}</small>
                                    </div>
                                    <div class="timeline-vertical-item ${s1 === 'completed' ? 'active' : ''}">
                                        <strong style="display:block;">Order Confirmed</strong>
                                        <small class="text-muted">${t1}</small>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                } else {
                    resDiv.innerHTML = `<div class="error-text">No packages found for this ID.</div>`;
                }
            } catch (err) {
                resDiv.innerHTML = `<div class="error-text">Error fetching package details.</div>`;
            }
        });
    }

    // Pickup Scheduling
    const pickupSearchForm = document.getElementById('pickup-search-form');
    if (pickupSearchForm && state.currentUser && state.currentUser.role === 'officer') {
        let currentSelBooking = null;
        pickupSearchForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('pickup-id').value.trim();
            try {
                const res = await fetch(`${API_URL}/booking/${id}`);
                if (res.ok && (await res.clone().text())) {
                    const b = await res.json();
                    currentSelBooking = b;
                    document.getElementById('pickup-details').classList.remove('hidden');
                    document.getElementById('pk-cust').innerText = b.customerId;
                    document.getElementById('pk-addr').innerText = b.recAddress || 'N/A';
                    document.getElementById('pk-status').innerText = b.status || 'Pending';
                } else {
                    showNotification('Booking not found', 'error');
                }
            } catch (e) {
                showNotification('Error fetching booking', 'error');
            }
        });

        document.getElementById('pickup-save-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!currentSelBooking) return;

            try {
                const res = await fetch(`${API_URL}/booking/${currentSelBooking.bookingId}/status?status=Picked Up`, {
                    method: 'PUT'
                });
                if (res.ok) {
                    showNotification('Pickup marked successfully', 'success');
                    setTimeout(() => navigate('home.html'), 1500);
                } else {
                    showNotification('Failed to update status', 'error');
                }
            } catch (e) {
                showNotification('Error updating status', 'error');
            }
        });
    }

    // Delivery Status
    const delSearchForm = document.getElementById('del-search-form');
    if (delSearchForm && state.currentUser && state.currentUser.role === 'officer') {
        let currentSelBooking = null;
        delSearchForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('del-id').value.trim();
            try {
                const res = await fetch(`${API_URL}/booking/${id}`);
                if (res.ok && (await res.clone().text())) {
                    const b = await res.json();
                    currentSelBooking = b;
                    document.getElementById('del-details').classList.remove('hidden');
                    document.getElementById('dl-status').innerText = b.status || 'Pending';
                    document.getElementById('dl-timeline').innerHTML = `<div>Booked on ${new Date(b.paymentTime).toLocaleString()}</div>`;
                } else {
                    showNotification('Booking not found', 'error');
                }
            } catch (e) {
                showNotification('Error fetching booking', 'error');
            }
        });

        document.getElementById('del-save-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!currentSelBooking) return;
            const ns = document.getElementById('dl-new-status').value;
            try {
                const res = await fetch(`${API_URL}/booking/${currentSelBooking.bookingId}/status?status=${ns}`, {
                    method: 'PUT'
                });
                if (res.ok) {
                    showNotification('Delivery status updated to ' + ns, 'success');
                    setTimeout(() => navigate('tracking.html'), 1500);
                } else {
                    showNotification('Failed to update status', 'error');
                }
            } catch (e) {
                showNotification('Error updating status', 'error');
            }
        });
    }

    // History
    const histBody = document.getElementById('hist-body');
    if (histBody && state.currentUser) {
        const isOfficer = state.currentUser.role === 'officer';
        const renderTable = (data) => {
            if (data.length === 0) {
                histBody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding:1rem;">No bookings found.</td></tr>`;
                return;
            }
            histBody.innerHTML = data.map(b => `
                <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                    <td style="padding:0.75rem;">${b.customerId}</td>
                    <td style="padding:0.75rem;">${b.bookingId}</td>
                    <td style="padding:0.75rem;">${new Date(b.paymentTime).toLocaleDateString()}</td>
                    <td style="padding:0.75rem;">${b.recName || 'Unknown'}</td>
                    <td style="padding:0.75rem;">${b.recAddress || 'N/A'}</td>
                    <td style="padding:0.75rem; font-weight:600;">₹${b.cost || '0.00'}</td>
                    <td style="padding:0.75rem;">
                        <span style="display:inline-block; padding:0.25rem 0.5rem; border-radius:1rem; font-size:0.8rem; font-weight:600; background: ${b.status === 'Delivered' ? '#d1fae5' : '#FFF1EE'}; color:${b.status === 'Delivered' ? '#059669' : 'var(--primary-green)'};">
                            ${b.status || 'Pending'}
                        </span>
                    </td>
                </tr>
            `).join('');
        };

        const loadBookings = async (filters = {}) => {
            try {
                let url = new URL(`${API_URL}/bookings/search`);
                if (!isOfficer) {
                    url.searchParams.append('customerId', state.currentUser.userId);
                }
                if (filters.query) url.searchParams.append('query', filters.query);
                if (filters.location) url.searchParams.append('location', filters.location);
                if (filters.serviceType) url.searchParams.append('serviceType', filters.serviceType);
                if (filters.status) url.searchParams.append('status', filters.status);

                const response = await fetch(url.toString());
                if (response.ok) {
                    const data = await response.json();
                    renderTable(data);
                }
            } catch (err) {
                histBody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding:1rem;">Error loading history.</td></tr>`;
            }
        };

        const hsQuery = document.getElementById('hs-query');
        const hsLocation = document.getElementById('hs-location');
        const hsService = document.getElementById('hs-service');
        const hsStatus = document.getElementById('hs-status');

        const applyFilters = () => {
            loadBookings({
                query: hsQuery ? hsQuery.value : null,
                location: hsLocation ? hsLocation.value : null,
                serviceType: hsService ? hsService.value : null,
                status: hsStatus ? hsStatus.value : null
            });
        };

        if (hsQuery) hsQuery.addEventListener('input', () => { clearTimeout(window.filterTimeout); window.filterTimeout = setTimeout(applyFilters, 500); });
        if (hsLocation) hsLocation.addEventListener('change', applyFilters);
        if (hsService) hsService.addEventListener('change', applyFilters);
        if (hsStatus) hsStatus.addEventListener('change', applyFilters);

        loadBookings();
    }

    // ── Payments Page ─────────────────────────────────────────────────────────
    const paymentsBody = document.getElementById('payments-body');
    if (paymentsBody && state.currentUser) {
        const isOfficerPay = (state.currentUser.role || '').toLowerCase() === 'officer';
        const payUrl = isOfficerPay
            ? `${API_URL}/payments`
            : `${API_URL}/payments/customer/${state.currentUser.userId}`;

        const renderPayments = (data) => {
            if (!data || data.length === 0) {
                paymentsBody.innerHTML = `<tr><td colspan="7" style="padding:1.5rem; text-align:center; color:var(--text-muted);">No payment records found.</td></tr>`;
                return;
            }
            paymentsBody.innerHTML = data.map(p => {
                const bookingId = p.bookingId || 'N/A';
                const custId = p.customerId || 'N/A';
                const time = p.paymentTime ? new Date(p.paymentTime).toLocaleString() : 'N/A';
                const amt = p.amount ? '₹' + parseFloat(p.amount).toFixed(2) : '₹0.00';
                const method = p.method || 'CARD';
                return `
                    <tr style="border-bottom:1px solid var(--border-color); transition: background 0.2s;" onmouseover="this.style.background='rgba(255,140,0,0.05)'" onmouseout="this.style.background=''">
                        <td style="padding:0.85rem 1rem;">${p.paymentId || ''}</td>
                        <td style="padding:0.85rem 1rem; font-weight:600; color:var(--primary-dark);">${bookingId}</td>
                        <td style="padding:0.85rem 1rem;">${custId}</td>
                        <td style="padding:0.85rem 1rem; font-weight:700; color:#16a34a;">${amt}</td>
                        <td style="padding:0.85rem 1rem;">
                            <span style="padding:0.2rem 0.6rem; border-radius:1rem; font-size:0.78rem; font-weight:600; background:#dbeafe; color:#1e40af;">${method}</span>
                        </td>
                        <td style="padding:0.85rem 1rem;">${time}</td>
                        <td style="padding:0.85rem 1rem;">
                            <a href="invoice.html?bookingId=${bookingId}" class="btn btn-sm btn-outline" style="font-size:0.8rem; padding:0.3rem 0.8rem;">
                                <i class="fa-solid fa-file-invoice"></i> Invoice
                            </a>
                        </td>
                    </tr>
                `;
            }).join('');
        };

        // Search/filter logic
        const paySearch = document.getElementById('pay-search');
        let allPayments = [];

        const filterPayments = () => {
            const q = (paySearch ? paySearch.value : '').toLowerCase();
            const filtered = allPayments.filter(p => {
                const bookingId = (p.bookingId || '').toLowerCase();
                const custId = (p.customerId || '').toLowerCase();
                return !q || bookingId.includes(q) || custId.includes(q);
            });
            renderPayments(filtered);
        };

        if (paySearch) paySearch.addEventListener('input', () => { clearTimeout(window.payTimeout); window.payTimeout = setTimeout(filterPayments, 300); });

        fetch(payUrl)
            .then(res => res.json())
            .then(data => { allPayments = data; renderPayments(data); })
            .catch(() => {
                paymentsBody.innerHTML = `<tr><td colspan="7" style="padding:1.5rem; text-align:center; color:red;">Error loading payments.</td></tr>`;
            });
    }
});
