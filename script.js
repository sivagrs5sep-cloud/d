let ledger = JSON.parse(localStorage.getItem('ledger') || '[]');
let dealerMap = JSON.parse(localStorage.getItem('dealerMap') || '{}');
let dealerNames = JSON.parse(localStorage.getItem('dealerNames') || '[]');
let currentlyEditingId = null;
let activeModalCloseCallback = null;
const APP_PASSWORD = '2002';
let passwordPromiseResolver = null;


document.addEventListener('DOMContentLoaded', () => {
    show('shopBalance');
    updateDealerList();
    addPurchaseRow();
    addSalesRow();
    refreshViews();

    if (window.innerWidth > 1024) {
      document.querySelector('.sidebar').classList.add('is-open');
    }

    document.getElementById('pForm').addEventListener('submit', savePurchases);
    document.getElementById('sForm').addEventListener('submit', saveSales);
    
    document.getElementById('purchaseRows').addEventListener('input', handleFormInput);
    document.getElementById('salesRows').addEventListener('input', handleFormInput);

    document.getElementById('purchaseRows').addEventListener('click', handleRowButtonClick);
    document.getElementById('salesRows').addEventListener('click', handleRowButtonClick);
    document.getElementById('fullSummaryTable')?.addEventListener('click', handleSummaryActions);

    // Sidebar event listeners
    document.getElementById('menu-toggle').addEventListener('click', () => {
        document.querySelector('.sidebar').classList.toggle('is-open');
    });

    document.querySelectorAll('.nav-group-toggle').forEach(toggle => {
        toggle.addEventListener('click', () => {
            toggle.parentElement.classList.toggle('open');
        });
    });

    // Modal listeners
    const feedbackModal = document.getElementById('feedbackModal');
    feedbackModal.querySelector('.close-button').addEventListener('click', () => hideFeedbackModal());
    window.addEventListener('click', (event) => {
        if (event.target == feedbackModal) {
            hideFeedbackModal();
        }
    });

    const downloadModal = document.getElementById('downloadModal');
    downloadModal.querySelector('.close-button').addEventListener('click', hideDownloadModal);
    window.addEventListener('click', (event) => {
        if (event.target == downloadModal) {
            hideDownloadModal();
        }
    });
    document.getElementById('downloadLink').addEventListener('click', () => {
        setTimeout(hideDownloadModal, 100);
    });

    // Password Modal Listeners
    const passwordModal = document.getElementById('passwordModal');
    const passwordForm = document.getElementById('passwordForm');
    const passwordInput = document.getElementById('passwordInput');
    const passwordError = document.getElementById('passwordError');

    function closePasswordModal(result) {
        passwordModal.style.display = 'none';
        if (passwordPromiseResolver) {
            passwordPromiseResolver(result);
            passwordPromiseResolver = null;
        }
    }

    passwordModal.querySelector('.close-button').addEventListener('click', () => closePasswordModal(false));
    window.addEventListener('click', (event) => {
        if (event.target == passwordModal) {
            closePasswordModal(false);
        }
    });
    
    passwordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (passwordInput.value === APP_PASSWORD) {
            closePasswordModal(true);
        } else {
            passwordError.textContent = 'Incorrect password.';
            passwordInput.select();
        }
    });
});

// --- Security ---
function requestPassword() {
    return new Promise(resolve => {
        const modal = document.getElementById('passwordModal');
        const input = document.getElementById('passwordInput');
        const error = document.getElementById('passwordError');

        passwordPromiseResolver = resolve;
        
        input.value = '';
        error.textContent = '';
        modal.style.display = 'block';
        input.focus();
    });
}

// --- Modal Functions ---
function showFeedbackModal(title, message, details = '') {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').innerHTML = message;
    const detailsEl = document.getElementById('modalDetails');
    detailsEl.textContent = details;
    detailsEl.style.display = details ? 'block' : 'none';
    document.getElementById('feedbackModal').style.display = 'block';
}

function hideFeedbackModal() {
    document.getElementById('feedbackModal').style.display = 'none';
}

function showDownloadModal(url, filename, onClose) {
    const modal = document.getElementById('downloadModal');
    const link = document.getElementById('downloadLink');
    link.href = url;
    link.download = filename;
    activeModalCloseCallback = onClose;
    modal.style.display = 'block';
}

function hideDownloadModal() {
    const modal = document.getElementById('downloadModal');
    modal.style.display = 'none';
    if (activeModalCloseCallback) {
        activeModalCloseCallback();
        activeModalCloseCallback = null;
    }
}


// --- Helper Functions ---
const today = () => new Date().toISOString().split('T')[0];
const formatNumber = (num, decimals = 3) => parseFloat(num) ? parseFloat(parseFloat(num).toFixed(decimals)) : 0;
const formatDisplay = (num, decimals = 3) => (formatNumber(num, decimals)).toFixed(decimals);

const formatDate = (isoDate) => {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
};

const formatMonth = (monthStr) => {
    if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return monthStr || '';
    const [year, month] = monthStr.split('-');
    return `${month}/${year}`;
};


// --- Core UI and Navigation ---

function resetEditingState() {
    if (!currentlyEditingId) return;
    currentlyEditingId = null;

    // Reset purchase form
    const pButton = document.querySelector('#pForm button[type="submit"]');
    if (pButton) pButton.textContent = 'Save Purchase';
    const pForm = document.getElementById('pForm');
    if(pForm) {
        pForm.reset();
        document.getElementById('purchaseRows').innerHTML = '';
        addPurchaseRow();
        updatePurchaseTotals();
    }
    
    // Reset sales form
    const sButton = document.querySelector('#sForm button[type="submit"]');
    if (sButton) sButton.textContent = 'Save Sales';
    const sForm = document.getElementById('sForm');
    if(sForm) {
        sForm.reset();
        document.getElementById('salesRows').innerHTML = '';
        addSalesRow();
        updateSalesTotals();
    }
}

function show(id) {
    // Reset editing state if navigating away from forms
    if (currentlyEditingId && id !== 'purchase' && id !== 'sales') {
        resetEditingState();
    }
    document.querySelectorAll('main > section').forEach(s => s.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
    
    // Update active state in the new sidebar
    document.querySelectorAll('.sidebar-nav a').forEach(a => {
        a.classList.toggle('active', a.dataset.section === id);
    });

    // Close mobile menu on selection
    if (window.innerWidth <= 1024) {
      document.querySelector('.sidebar')?.classList.remove('is-open');
    }

    const drawFunction = window[`draw${id.charAt(0).toUpperCase() + id.slice(1)}`];
    if (typeof drawFunction === 'function') drawFunction();
}

function refreshViews() {
    const activeSection = document.querySelector('section.active')?.id || 'shopBalance';
    drawShopBalance();
    drawPartyPurchase();
    drawDealerPaymentsReport();
    drawMonthly();
    drawFullSummary();
    show(activeSection);
}

// --- Dealer Management ---

function normalizeDealer(raw) {
    const k = raw.trim().toLowerCase();
    return dealerMap[k] || raw.trim();
}

function saveDealerName(raw) {
    const properName = raw.trim();
    if (!properName) return;
    const k = properName.toLowerCase();
    if (!dealerMap[k]) {
        dealerMap[k] = properName;
        dealerNames.push(properName);
        dealerNames.sort();
        localStorage.setItem('dealerMap', JSON.stringify(dealerMap));
        localStorage.setItem('dealerNames', JSON.stringify(dealerNames));
        // Note: updateDealerList() is now called once after imports for efficiency
    }
}

function updateDealerList() {
    const dl = document.getElementById('dealerList');
    if (dl) {
        dl.innerHTML = dealerNames.map(n => `<option value="${n}">`).join('');
    }
}

// --- Form Handling & Calculations ---

function handleFormInput(e) {
    if (e.target.tagName === 'INPUT') {
        const parentId = e.currentTarget.id;
        if (parentId === 'purchaseRows') updatePurchaseTotals();
        else if (parentId === 'salesRows') updateSalesTotals();
    }
    if (e.target.classList.contains('p_dealer') || e.target.classList.contains('s_dealer')) {
        handleDealerInput(e.target);
    }
}

function handleRowButtonClick(e) {
    if (e.target.classList.contains('remove-btn')) {
        if (!currentlyEditingId) { // Don't allow removing the only row in edit mode
            e.target.closest('.form-row').remove();
        }
        const parentId = e.currentTarget.id;
        if (parentId === 'purchaseRows') updatePurchaseTotals();
        else if (parentId === 'salesRows') updateSalesTotals();
    } else if (e.target.classList.contains('auto-btn')) {
        autoFill999Weight(e.target);
    }
}

function handleDealerInput(input) {
    const value = input.value.toLowerCase();
    const match = dealerNames.find(p => p.toLowerCase() === value);
    if (match) input.value = match;
}

// --- Purchase Logic ---

function addPurchaseRow() {
    const container = document.getElementById('purchaseRows');
    if (!container) return;
    const row = document.createElement('div');
    row.className = 'form-row';
    row.innerHTML = `
        <input type="date" class="p_date" value="${today()}"/>
        <input list="dealerList" class="p_dealer" placeholder="Dealer"/>
        <input class="p_item" placeholder="Item"/>
        <input type="number" step="0.001" class="p_weight" placeholder="Weight"/>
        <input type="number" step="0.01" class="p_touch" placeholder="Touch"/>
        Pure: <span class="p_pure">0.000</span>
        <button type="button" class="remove-btn">✖️</button>
    `;
    container.appendChild(row);
}

function updatePurchaseTotals() {
    let totalWeight = 0, totalPure = 0;
    document.querySelectorAll('#purchaseRows .form-row').forEach(row => {
        const weight = formatNumber(row.querySelector('.p_weight').value, 3);
        const touch = formatNumber(row.querySelector('.p_touch').value, 2);
        const pure = weight * touch / 100;
        row.querySelector('.p_pure').textContent = formatDisplay(pure, 3);
        totalWeight += weight;
        totalPure += pure;
    });
    document.getElementById('purchaseTotals').innerHTML = `
        <strong>Total Weight:</strong> ${formatDisplay(totalWeight, 3)} | 
        <strong>Total Pure:</strong> ${formatDisplay(totalPure, 3)}
    `;
}

function savePurchases(e) {
    e.preventDefault();
    if (currentlyEditingId) {
        const row = document.querySelector('#purchaseRows .form-row');
        const dealer = normalizeDealer(row.querySelector('.p_dealer').value);
        const weight = formatNumber(row.querySelector('.p_weight').value, 3);
        
        if (!dealer || !weight) {
            alert('Dealer and Weight are required to update.');
            return;
        }
        
        saveDealerName(row.querySelector('.p_dealer').value);
        updateDealerList();
        const touch = formatNumber(row.querySelector('.p_touch').value, 2);
        
        const updatedTx = {
            id: currentlyEditingId,
            type: 'purchase',
            date: row.querySelector('.p_date').value || today(),
            dealer: dealer,
            item: row.querySelector('.p_item').value,
            weight: weight,
            touch: touch,
            pure: weight * touch / 100,
        };

        const index = ledger.findIndex(tx => tx.id === currentlyEditingId);
        if (index > -1) {
            ledger[index] = updatedTx;
            localStorage.setItem('ledger', JSON.stringify(ledger));
        }

        resetEditingState();
        show('fullSummary');
    } else {
        let savedCount = 0;
        document.querySelectorAll('#purchaseRows .form-row').forEach(row => {
            const dealer = normalizeDealer(row.querySelector('.p_dealer').value);
            const weight = formatNumber(row.querySelector('.p_weight').value, 3);
            if (dealer && weight > 0) {
                saveDealerName(row.querySelector('.p_dealer').value);
                const touch = formatNumber(row.querySelector('.p_touch').value, 2);
                ledger.push({
                    id: Date.now() + Math.random(), type: 'purchase',
                    date: row.querySelector('.p_date').value || today(), dealer: dealer,
                    item: row.querySelector('.p_item').value, weight: weight,
                    touch: touch, pure: weight * touch / 100,
                });
                savedCount++;
            }
        });
        if (savedCount > 0) {
            localStorage.setItem('ledger', JSON.stringify(ledger));
            updateDealerList();
            document.getElementById('pForm').reset();
            document.getElementById('purchaseRows').innerHTML = '';
            addPurchaseRow();
            updatePurchaseTotals();
            show('fullSummary');
        }
    }
}

// --- Sales Logic ---

function addSalesRow() {
    const container = document.getElementById('salesRows');
    if (!container) return;
    const row = document.createElement('div');
    row.className = 'form-row';
    row.innerHTML = `
        <input type="date" class="s_date" value="${today()}"/>
        <input list="dealerList" class="s_dealer" placeholder="Dealer"/>
        <input class="s_item" placeholder="Item"/>
        <input type="number" step="0.001" class="s_weight" placeholder="Weight"/>
        <input type="number" step="0.01" class="s_touch" placeholder="Touch"/>
        <input type="number" step="0.01" class="s_999" placeholder="Purity %" style="display: none;"/>
        <button type="button" class="auto-btn">Auto</button>
        <input type="number" step="0.01" class="s_cash" placeholder="Cash"/>
        <input type="number" step="0.01" class="s_rate" placeholder="Rate"/>
        Pure: <span class="s_pure">0.000</span>
        <button type="button" class="remove-btn">✖️</button>
    `;
    container.appendChild(row);
}

function updateSalesTotals() {
    let totalWeight = 0, totalPure = 0, totalCash = 0;
    document.querySelectorAll('#salesRows .form-row').forEach(row => {
        const weight = formatNumber(row.querySelector('.s_weight').value, 3);
        const touch = formatNumber(row.querySelector('.s_touch').value, 2);
        const purityPercent = formatNumber(row.querySelector('.s_999').value, 2);
        const cash = formatNumber(row.querySelector('.s_cash').value, 2);
        const rate = formatNumber(row.querySelector('.s_rate').value, 2);
        
        let currentPure = 0;
        if (purityPercent > 0) {
            const pureFromItem = weight * touch / 100;
            currentPure = pureFromItem * purityPercent / 100;
        } else {
            const pureFromItem = (weight > 0 && touch > 0) ? (weight * touch / 100) : 0;
            const pureFromCash = (cash > 0 && rate > 0) ? (cash / rate) : 0;
            currentPure = pureFromItem + pureFromCash;
        }
        
        row.querySelector('.s_pure').textContent = formatDisplay(currentPure, 3);
        totalWeight += weight;
        totalPure += currentPure;
        totalCash += cash;
    });

    document.getElementById('salesTotals').innerHTML = `
        <strong>Total Wt:</strong> ${formatDisplay(totalWeight, 3)} | 
        <strong>Total Pure:</strong> ${formatDisplay(totalPure, 3)} |
        <strong>Total Cash:</strong> ${formatDisplay(totalCash, 2)}
    `;
}

function autoFill999Weight(button) {
    const row = button.closest('.form-row');
    const purityPercentInput = row.querySelector('.s_999');
    
    purityPercentInput.style.display = '';
    purityPercentInput.value = '99.9';
    purityPercentInput.dispatchEvent(new Event('input', { bubbles: true }));
}

function saveSales(e) {
    e.preventDefault();
    if (currentlyEditingId) {
        const row = document.querySelector('#salesRows .form-row');
        const dealer = normalizeDealer(row.querySelector('.s_dealer').value);
        const weight = formatNumber(row.querySelector('.s_weight').value, 3);
        const purityPercent = formatNumber(row.querySelector('.s_999').value, 2);
        const cash = formatNumber(row.querySelector('.s_cash').value, 2);
        
        if (!dealer || (!weight && !cash)) {
             alert('Dealer and either Weight or Cash are required to update.');
             return;
        }
        
        saveDealerName(row.querySelector('.s_dealer').value);
        updateDealerList();
        const item = row.querySelector('.s_item').value;
        const touch = formatNumber(row.querySelector('.s_touch').value, 2);
        const rate = formatNumber(row.querySelector('.s_rate').value, 2);
        
        let finalPure = 0;
        if (purityPercent > 0) {
            const pureFromItem = weight * touch / 100;
            finalPure = (pureFromItem * purityPercent / 100);
        } else {
            const pureFromItem = (weight > 0 && touch > 0) ? (weight * touch / 100) : 0;
            const pureFromCash = (cash > 0 && rate > 0) ? (cash / rate) : 0;
            finalPure = pureFromItem + pureFromCash;
        }
        
        const updatedTx = {
            id: currentlyEditingId, type: 'sales',
            date: row.querySelector('.s_date').value || today(), dealer: dealer,
            item: item,
            weight: weight, touch: touch, pure999: purityPercent, cash: cash,
            rate: rate,
            pure: formatNumber(finalPure, 3)
        };
        
        const index = ledger.findIndex(tx => tx.id === currentlyEditingId);
        if (index > -1) {
            ledger[index] = updatedTx;
            localStorage.setItem('ledger', JSON.stringify(ledger));
        }
        
        resetEditingState();
        show('fullSummary');
    } else {
        let savedCount = 0;
        document.querySelectorAll('#salesRows .form-row').forEach(row => {
            const dealer = normalizeDealer(row.querySelector('.s_dealer').value);
            const weight = formatNumber(row.querySelector('.s_weight').value, 3);
            const purityPercent = formatNumber(row.querySelector('.s_999').value, 2);
            const cash = formatNumber(row.querySelector('.s_cash').value, 2);
            
            if (dealer && (weight > 0 || cash > 0)) {
                saveDealerName(row.querySelector('.s_dealer').value);
                const item = row.querySelector('.s_item').value;
                const touch = formatNumber(row.querySelector('.s_touch').value, 2);
                const rate = formatNumber(row.querySelector('.s_rate').value, 2);

                let finalPure = 0;
                if (purityPercent > 0) {
                    const pureFromItem = weight * touch / 100;
                    finalPure = (pureFromItem * purityPercent / 100);
                } else {
                    const pureFromItem = (weight > 0 && touch > 0) ? (weight * touch / 100) : 0;
                    const pureFromCash = (cash > 0 && rate > 0) ? (cash / rate) : 0;
                    finalPure = pureFromItem + pureFromCash;
                }
                
                ledger.push({
                    id: Date.now() + Math.random(), type: 'sales',
                    date: row.querySelector('.s_date').value || today(), dealer: dealer,
                    item: item,
                    weight: weight, touch: touch, pure999: purityPercent, cash: cash,
                    rate: rate,
                    pure: formatNumber(finalPure, 3)
                });
                savedCount++;
            }
        });
        if (savedCount > 0) {
            localStorage.setItem('ledger', JSON.stringify(ledger));
            updateDealerList();
            document.getElementById('sForm').reset();
            document.getElementById('salesRows').innerHTML = '';
            addSalesRow();
            updateSalesTotals();
            show('fullSummary');
        }
    }
}

// --- Data Drawing ---
function drawShopBalance() {
    const target = document.getElementById('shopBalanceTable');
    if (!target) return;

    const summary = dealerNames.reduce((acc, dealer) => {
        acc[dealer] = { pPure: 0, sPure: 0 };
        return acc;
    }, {});

    ledger.forEach(tx => {
        if (summary[tx.dealer]) {
            if (tx.type === 'purchase') {
                summary[tx.dealer].pPure += tx.pure;
            } else { // sales
                summary[tx.dealer].sPure += tx.pure;
            }
        }
    });

    let totalOutstanding = 0;
    const rows = Object.entries(summary).map(([dealer, data]) => {
        const pureBal = data.pPure - data.sPure;
        totalOutstanding += pureBal;
        if (Math.abs(pureBal) < 0.0005) return ''; // Don't show dealers with zero balance
        return `
            <tr>
                <td>${dealer}</td>
                <td class="${pureBal >= 0 ? 'positive' : 'negative'}">${formatDisplay(pureBal, 3)}</td>
            </tr>
        `;
    }).join('');

    target.innerHTML = `
        <table>
            <thead>
                <tr><th>Dealer</th><th>Pure Balance</th></tr>
            </thead>
            <tbody>${rows}</tbody>
            <tfoot>
                <tr>
                    <th>Total Outstanding:</th>
                    <th class="${totalOutstanding >= 0 ? 'positive' : 'negative'}">${formatDisplay(totalOutstanding, 3)}</th>
                </tr>
            </tfoot>
        </table>
    `;
    const controls = document.getElementById('shopBalanceControls');
    controls.innerHTML = `<button onclick="exportShopBalance(event)" class="export-btn">📤 Export Shop Balance</button>`;
}

function drawDealerReport(type, sectionId) {
    const section = document.getElementById(sectionId);
    if (!section) return;

    const selectId = `${type}DealerSelect`;
    const searchId = `${type}Search`;
    const fromDateId = `${type}FromDate`;
    const toDateId = `${type}ToDate`;

    // Retrieve current values from the form, preserving state between redraws
    const selectedDealer = document.getElementById(selectId)?.value;
    const searchTerm = document.getElementById(searchId)?.value?.toLowerCase() || '';
    const fromDate = document.getElementById(fromDateId)?.value || '';
    const toDate = document.getElementById(toDateId)?.value || '';

    // Build controls HTML
    const dealerSelect = `<select id="${selectId}" onchange="drawDealerReport('${type}', '${sectionId}')">
        <option value="">-- Select Dealer --</option>
        ${dealerNames.map(p => `<option value="${p}" ${selectedDealer === p ? 'selected' : ''}>${p}</option>`).join('')}
    </select>`;

    const fromDateInput = `<input type="date" id="${fromDateId}" value="${fromDate}">`;
    const toDateInput = `<input type="date" id="${toDateId}" value="${toDate}">`;
    const searchInput = `<input type="search" id="${searchId}" placeholder="Search..." value="${searchTerm.replace(/"/g, '&quot;')}">`;
    const searchButton = `<button onclick="drawDealerReport('${type}', '${sectionId}')">Search</button>`;

    const reportName = type === 'purchase' ? 'Purchase' : 'Payments';
    
    let controlsHtml = `<div class="report-controls">
        ${dealerSelect}
        <label>From:</label> ${fromDateInput}
        <label>To:</label> ${toDateInput}
        ${searchInput}
        ${searchButton}`;
    let reportContent = '';

    if (selectedDealer) {
        controlsHtml += ` <button onclick="exportDealerReport(event, '${type}', '${selectedDealer}')" class="export-btn">📤 Export Report</button>`;

        let dealerTxs = ledger.filter(tx => {
            if (tx.dealer !== selectedDealer || tx.type !== type) {
                return false;
            }
            const dateMatch = (!fromDate || tx.date >= fromDate) && (!toDate || tx.date <= toDate);
            if (!dateMatch) {
                return false;
            }
            if (searchTerm) {
                return JSON.stringify(tx).toLowerCase().includes(searchTerm);
            }
            return true;
        });
        
        const headers = type === 'purchase'
            ? '<th>Date</th><th>Item</th><th>Weight</th><th>Touch</th><th>Pure</th>'
            : '<th>Date</th><th>Item</th><th>Wt</th><th>Touch</th><th>Purity %</th><th>Cash</th><th>Rate</th><th>Total Pure</th>';
        
        let totalWeight = 0, totalPure = 0, totalCash = 0;

        const rows = dealerTxs.map(tx => {
            totalWeight += tx.weight || 0;
            totalPure += tx.pure || 0;
            totalCash += tx.cash || 0;
            return type === 'purchase'
                ? `<tr><td>${formatDate(tx.date)}</td><td>${tx.item}</td><td>${formatDisplay(tx.weight)}</td><td>${formatDisplay(tx.touch, 2)}</td><td>${formatDisplay(tx.pure)}</td></tr>`
                : `<tr><td>${formatDate(tx.date)}</td><td>${tx.item || ''}</td><td>${formatDisplay(tx.weight)}</td><td>${formatDisplay(tx.touch, 2)}</td><td>${formatDisplay(tx.pure999, 2)}</td><td>${formatDisplay(tx.cash, 2)}</td><td>${formatDisplay(tx.rate, 2)}</td><td>${formatDisplay(tx.pure, 3)}</td></tr>`;
        }).join('');

        const footer = type === 'purchase'
            ? `<tr><th>Total</th><th></th><th>${formatDisplay(totalWeight)}</th><th></th><th>${formatDisplay(totalPure)}</th></tr>`
            : `<tr><th>Total</th><th></th><th>${formatDisplay(totalWeight)}</th><th></th><th></th><th>${formatDisplay(totalCash, 2)}</th><th></th><th>${formatDisplay(totalPure, 3)}</th></tr>`;

        reportContent = `
            <div class="table-container">
                <table>
                    <thead><tr>${headers}</tr></thead>
                    <tbody>${rows}</tbody>
                    <tfoot>${footer}</tfoot>
                </table>
            </div>`;
    }
    
    controlsHtml += '</div>';

    const sectionTitle = `Dealer-wise ${reportName} Report`;

    section.innerHTML = `
        <div class="section-header"><h2>${sectionTitle}</h2></div>
        ${controlsHtml}
        ${reportContent}
    `;
}

const drawPartyPurchase = () => drawDealerReport('purchase', 'partyPurchase');
const drawDealerPaymentsReport = () => drawDealerReport('sales', 'dealerPayments');


function drawMonthly() {
    const monthlyData = {};
    ledger.forEach(tx => {
        const month = tx.date.substring(0, 7);
        if (!monthlyData[month]) {
            monthlyData[month] = { pPure: 0, sPure: 0, sCash: 0 };
        }
        if (tx.type === 'purchase') {
            monthlyData[month].pPure += tx.pure;
        } else {
            monthlyData[month].sPure += tx.pure;
            monthlyData[month].sCash += tx.cash;
        }
    });

    const rows = Object.keys(monthlyData).sort().map(month => {
        const data = monthlyData[month];
        const pureBal = data.pPure - data.sPure;
        return `<tr>
            <td>${formatMonth(month)}</td>
            <td>${formatDisplay(data.pPure, 3)}</td>
            <td>${formatDisplay(data.sPure, 3)}</td>
            <td class="${pureBal > 0 ? 'positive' : 'negative'}">${formatDisplay(pureBal, 3)}</td>
            <td>${formatDisplay(data.sCash, 2)}</td>
        </tr>`;
    }).join('');

    document.getElementById('monthlyTable').innerHTML = `
        <table>
            <thead><tr><th>Month</th><th>Purchase Pure</th><th>Sales Pure</th><th>Pure Balance</th><th>Cash Balance</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
    `;
}

function getFilteredLedger() {
    const from = document.getElementById('fullFrom').value;
    const to = document.getElementById('fullTo').value;
    const search = document.getElementById('fullSearch').value.toLowerCase();

    return ledger.filter(tx => {
        const dateMatch = (!from || tx.date >= from) && (!to || tx.date <= to);
        const searchMatch = !search || JSON.stringify(tx).toLowerCase().includes(search);
        return dateMatch && searchMatch;
    });
}

function drawFullSummary() {
    const filtered = getFilteredLedger();

    let totalPurchasePure = 0;
    let totalSalesPure = 0;
    filtered.forEach(tx => {
        if (tx.type === 'purchase') {
            totalPurchasePure += tx.pure || 0;
        } else if (tx.type === 'sales') {
            totalSalesPure += tx.pure || 0;
        }
    });
    const outstandingPure = totalPurchasePure - totalSalesPure;
    
    document.getElementById('fullSummaryStats').innerHTML = `
        🧮 <strong>Purchase:</strong> ${formatDisplay(totalPurchasePure, 3)}&thinsp;g | 
        <strong>Sales:</strong> ${formatDisplay(totalSalesPure, 3)}&thinsp;g | 
        <strong>Outstanding:</strong> <span class="${outstandingPure >= 0 ? 'positive' : 'negative'}">${formatDisplay(outstandingPure, 3)}&thinsp;g</span>
    `;

    const rows = filtered.map(tx => `
        <tr class="${tx.type}-row">
            <td>${formatDate(tx.date)}</td>
            <td>${tx.type}</td>
            <td>${tx.dealer}</td>
            <td>${tx.item || ''}</td>
            <td>${formatDisplay(tx.weight || 0)}</td>
            <td>${formatDisplay(tx.touch || 0, 2)}</td>
            <td>${tx.type === 'sales' ? formatDisplay(tx.pure999 || 0, 2) : ''}</td>
            <td>${formatDisplay(tx.cash || 0, 2)}</td>
            <td>${formatDisplay(tx.rate || 0, 2)}</td>
            <td>${formatDisplay(tx.pure || 0, 3)}</td>
            <td class="actions-cell">
                <button class="action-btn edit-btn" data-id="${tx.id}" title="Edit">✏️</button>
                <button class="action-btn delete-btn" data-id="${tx.id}" title="Delete">🗑️</button>
            </td>
        </tr>
    `).join('');

    document.getElementById('fullSummaryTable').innerHTML = `
        <thead>
            <tr><th>Date</th><th>Type</th><th>Dealer</th><th>Item</th><th>Weight</th><th>Touch</th><th>Purity %</th><th>Cash</th><th>Rate</th><th>Pure</th><th class="actions-header">Actions</th></tr>
        </thead>
        <tbody>${rows}</tbody>
    `;

    const controlsContainer = document.getElementById('fullSummaryControlsContainer');
    controlsContainer.innerHTML = `
        <button onclick="promptAndImport()" class="export-btn">📥 Import to Summary</button>
        <button onclick="exportFullSummary(event)" class="export-btn">📤 Export Full Summary</button>
        <button onclick="printFullSummary()" class="export-btn">🖨️ Print Summary</button>
    `;
}

function printFullSummary() {
    window.print();
}

// --- Transaction Actions ---

async function handleSummaryActions(e) {
    const button = e.target.closest('.action-btn');
    if (!button) return;
    
    const id = parseFloat(button.dataset.id);
    if (button.classList.contains('edit-btn')) {
        await editTransaction(id);
    } else if (button.classList.contains('delete-btn')) {
        await deleteTransaction(id);
    }
}

async function deleteTransaction(id) {
    const hasPassword = await requestPassword();
    if (!hasPassword) return;

    if (confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) {
        const index = ledger.findIndex(tx => tx.id === id);
        if (index > -1) {
            ledger.splice(index, 1);
            localStorage.setItem('ledger', JSON.stringify(ledger));
            refreshViews();
        }
    }
}

async function editTransaction(id) {
    const hasPassword = await requestPassword();
    if (!hasPassword) return;

    const tx = ledger.find(tx => tx.id === id);
    if (!tx) return;

    resetEditingState(); 
    currentlyEditingId = id;

    if (tx.type === 'purchase') {
        const container = document.getElementById('purchaseRows');
        container.innerHTML = '';
        addPurchaseRow();
        const row = container.querySelector('.form-row');
        
        row.querySelector('.p_date').value = tx.date;
        row.querySelector('.p_dealer').value = tx.dealer;
        row.querySelector('.p_item').value = tx.item || '';
        row.querySelector('.p_weight').value = tx.weight || '';
        row.querySelector('.p_touch').value = tx.touch || '';

        document.querySelector('#pForm button[type="submit"]').textContent = 'Update Purchase';
        updatePurchaseTotals();
        show('purchase');

    } else if (tx.type === 'sales') {
        const container = document.getElementById('salesRows');
        container.innerHTML = '';
        addSalesRow();
        const row = container.querySelector('.form-row');
        
        row.querySelector('.s_date').value = tx.date;
        row.querySelector('.s_dealer').value = tx.dealer;
        row.querySelector('.s_item').value = tx.item || '';
        row.querySelector('.s_weight').value = tx.weight || '';
        row.querySelector('.s_touch').value = tx.touch || '';
        row.querySelector('.s_cash').value = tx.cash || '';
        row.querySelector('.s_rate').value = tx.rate || '';
        
        const purityInput = row.querySelector('.s_999');
        if (tx.pure999 && tx.pure999 > 0) {
            purityInput.style.display = 'inline-block';
            purityInput.value = tx.pure999;
        } else {
            purityInput.style.display = 'none';
            purityInput.value = '';
        }
        
        document.querySelector('#sForm button[type="submit"]').textContent = 'Update Payment';
        updateSalesTotals();
        show('sales');
    }
}

// --- Excel Exporting ---

function exportToExcel(data, filename, triggerButton) {
    if (typeof XLSX === 'undefined') {
        alert('Could not export. XLSX library is missing.');
        return;
    }

    const originalText = triggerButton.innerHTML;
    triggerButton.innerHTML = 'Generating...';
    triggerButton.disabled = true;

    setTimeout(() => {
        try {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
            
            const wbout = XLSX.write(wb, {bookType:'xlsx', type:'array'});
            const blob = new Blob([wbout], {type:"application/octet-stream"});
            const url = URL.createObjectURL(blob);

            showDownloadModal(url, `${filename}.xlsx`, () => {
                triggerButton.innerHTML = originalText;
                triggerButton.disabled = false;
                URL.revokeObjectURL(url);
            });

        } catch (error) {
            console.error("Error generating Excel file:", error);
            showFeedbackModal('Export Error', 'Could not generate the Excel file.', error.message);
            triggerButton.innerHTML = originalText;
            triggerButton.disabled = false;
        }
    }, 10);
}

function exportShopBalance(event) {
    const triggerButton = event.currentTarget;
    const summary = dealerNames.reduce((acc, dealer) => {
        acc[dealer] = { pPure: 0, sPure: 0 };
        return acc;
    }, {});

    ledger.forEach(tx => {
        if (summary[tx.dealer]) {
            if (tx.type === 'purchase') summary[tx.dealer].pPure += tx.pure;
            else summary[tx.dealer].sPure += tx.pure;
        }
    });
    
    let totalOutstanding = 0;
    const exportData = Object.entries(summary)
        .map(([dealer, data]) => {
            const pureBal = data.pPure - data.sPure;
            totalOutstanding += pureBal;
            return {
                'Dealer': dealer,
                'Pure Balance': formatNumber(pureBal, 3)
            };
        })
        .filter(item => Math.abs(item['Pure Balance']) >= 0.0005);

    exportData.push({}); // separator row
    exportData.push({
        'Dealer': 'Total Outstanding',
        'Pure Balance': formatNumber(totalOutstanding, 3)
    });

    exportToExcel(exportData, 'Shop_Balance_Export', triggerButton);
}

function exportDealerReport(event, type, dealer) {
    const triggerButton = event.currentTarget;
    if (!dealer) return;

    const dealerTxs = ledger.filter(tx => tx.dealer === dealer && tx.type === type);
    let exportData = [];
    let filename;

    if (type === 'purchase') {
        let totalWeight = 0, totalPure = 0;
        exportData = dealerTxs.map(tx => {
            totalWeight += tx.weight || 0;
            totalPure += tx.pure || 0;
            return {
                Date: formatDate(tx.date),
                Item: tx.item || '',
                Weight: formatNumber(tx.weight),
                Touch: formatNumber(tx.touch, 2),
                Pure: formatNumber(tx.pure)
            };
        });
        exportData.push({});
        exportData.push({
            Date: 'Total',
            Weight: formatNumber(totalWeight),
            Pure: formatNumber(totalPure)
        });
    } else { // sales
        let totalWeight = 0, totalPure = 0, totalCash = 0;
        exportData = dealerTxs.map(tx => {
            totalWeight += tx.weight || 0;
            totalPure += tx.pure || 0;
            totalCash += tx.cash || 0;
            return {
                Date: formatDate(tx.date),
                Item: tx.item || '',
                Weight: formatNumber(tx.weight),
                Touch: formatNumber(tx.touch, 2),
                'Purity %': formatNumber(tx.pure999, 2),
                Cash: formatNumber(tx.cash, 2),
                Rate: formatNumber(tx.rate, 2),
                'Total Pure': formatNumber(tx.pure, 3)
            };
        });
        exportData.push({});
        exportData.push({
            Date: 'Total',
            Weight: formatNumber(totalWeight),
            Cash: formatNumber(totalCash, 2),
            'Total Pure': formatNumber(totalPure, 3)
        });
    }
    const reportType = type === 'purchase' ? 'Purchase' : 'Payments';
    filename = `${dealer.replace(/ /g, '_')}_${reportType}_Report`;
    exportToExcel(exportData, filename, triggerButton);
}

function exportFullSummary(event) {
    const triggerButton = event.currentTarget;
    const filtered = getFilteredLedger();
    const exportData = filtered.map(tx => ({
        Date: formatDate(tx.date),
        Type: tx.type,
        Dealer: tx.dealer,
        Item: tx.item || '',
        Weight: formatNumber(tx.weight || 0),
        Touch: formatNumber(tx.touch || 0, 2),
        'Purity %': tx.type === 'sales' ? formatNumber(tx.pure999 || 0, 2) : null,
        Cash: formatNumber(tx.cash || 0, 2),
        Rate: formatNumber(tx.rate || 0, 2),
        Pure: formatNumber(tx.pure || 0, 3),
    }));
    exportToExcel(exportData, 'Full_Summary_Export', triggerButton);
}


// --- Data Management ---

async function clearLedger() {
    const hasPassword = await requestPassword();
    if (!hasPassword) return;

    if (confirm('Are you absolutely sure you want to permanently delete all data? This is the final confirmation.')) {
        localStorage.clear();
        ledger = [];
        dealerMap = {};
        dealerNames = [];
        location.reload();
    }
}

async function promptAndImport() {
    const hasPassword = await requestPassword();
    if (hasPassword) {
        document.getElementById('importer').click();
    }
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) {
        event.target.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const json = XLSX.utils.sheet_to_json(worksheet, { raw: false, defval: null });

            if (json.length === 0) {
                showFeedbackModal('Import Failed', 'No data rows were found in the Excel file.');
                event.target.value = '';
                return;
            }

            let importedCount = 0;
            let skippedCount = 0;
            const skippedRowDetails = [];
            const newDealerNames = new Set();

            const getVal = (row, keys) => {
                for (const key of keys) {
                    const rowKey = Object.keys(row).find(k => k.trim().toLowerCase() === key.toLowerCase());
                    if (rowKey && row[rowKey] !== undefined && row[rowKey] !== null) {
                        return row[rowKey];
                    }
                }
                return null;
            };

            const parseDate = (dateValue) => {
                if (!dateValue) return null;
                
                // Handle 4-digit 'DDMM' format for current year. E.g., '2002' becomes '20/02/current_year'
                const strVal = String(dateValue).trim();
                if (/^\d{4}$/.test(strVal)) {
                    const day = parseInt(strVal.substring(0, 2), 10);
                    const month = parseInt(strVal.substring(2, 4), 10);
                    if (day > 0 && day <= 31 && month > 0 && month <= 12) {
                        const year = new Date().getFullYear();
                        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    }
                }

                if (dateValue instanceof Date && !isNaN(dateValue)) {
                   const d = dateValue;
                   return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                }
                if (typeof dateValue === 'string') {
                    const parts = dateValue.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
                    if (parts) {
                        let [, day, month, year] = parts;
                        if (year.length === 2) {
                            year = parseInt(year, 10) > 50 ? '19' + year : '20' + year;
                        }
                        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    }
                    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return dateValue;
                }
                if (typeof dateValue === 'number' && dateValue > 1 && dateValue < 2958466) {
                    const d = new Date(Math.round((dateValue - 25569) * 86400 * 1000));
                    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                }
                return null;
            };

            json.forEach((row, index) => {
                const rowNum = index + 2;
                
                if (Object.values(row).every(v => v === null || String(v).trim() === '')) {
                    return;
                }
                
                const dealerName = getVal(row, ['Dealer', 'Party']);
                const typeStr = getVal(row, ['Type']);
                const type = typeStr ? String(typeStr).trim().toLowerCase() : null;
                const isoDate = parseDate(getVal(row, ['Date']));

                if (!isoDate || !type || !dealerName) {
                    skippedCount++;
                    skippedRowDetails.push(`Row ${rowNum}: Skipped. Missing required value (Date, Type, or Party/Dealer).`);
                    return;
                }
                
                let newEntry = {
                    id: Date.now() + Math.random() * (index + 1),
                    date: isoDate,
                    type: type,
                    dealer: dealerName,
                    item: getVal(row, ['Item']) || '',
                };

                const weight = formatNumber(getVal(row, ['Weight (g)', 'Weight']));
                const touch = formatNumber(getVal(row, ['Touch']), 2);
                
                if (type === 'purchase') {
                    let pure = formatNumber(getVal(row, ['Pure (g)', 'Pure']));
                    if (pure <= 0) {
                        if (weight > 0 && touch >= 0) {
                            pure = weight * touch / 100;
                        } else {
                             skippedCount++;
                             skippedRowDetails.push(`Row ${rowNum}: Skipped purchase. Cannot calculate Pure value. Need either [Weight and Touch] or a [Pure] column.`);
                             return;
                        }
                    }
                    Object.assign(newEntry, { weight, touch, pure: formatNumber(pure) });
                
                } else if (type === 'sell' || type === 'sales') {
                    newEntry.type = 'sales';
                    const cash = formatNumber(getVal(row, ['Cash']), 2);
                    const rate = formatNumber(getVal(row, ['Rate']), 2);
                    const purityPercent = formatNumber(getVal(row, ['Purity %', 'pure999']), 2);
                    
                    let finalPure = formatNumber(getVal(row, ['Pure (g)', 'Pure']));
                    if (finalPure <= 0) {
                        if (purityPercent > 0) {
                            finalPure = (weight * touch / 100) * purityPercent / 100;
                        } else {
                            const pureFromItem = (weight > 0 && touch > 0) ? (weight * touch / 100) : 0;
                            const pureFromCash = (cash > 0 && rate > 0) ? (cash / rate) : 0;
                            finalPure = pureFromItem + pureFromCash;
                        }
                    }

                    if (finalPure <= 0) {
                        skippedCount++;
                        skippedRowDetails.push(`Row ${rowNum}: Skipped sale. Cannot calculate Pure value. Need [Weight/Touch], or [Cash/Rate], or [Weight/Touch/Purity %], or a valid [Pure] column.`);
                        return;
                    }
                    Object.assign(newEntry, { weight, touch, pure999: purityPercent, cash, rate, pure: formatNumber(finalPure, 3) });
                } else {
                    skippedCount++;
                    skippedRowDetails.push(`Row ${rowNum}: Skipped. Unknown Type: "${typeStr}". Must be 'Purchase' or 'Sell'/'Sales'.`);
                    return;
                }

                newDealerNames.add(dealerName);
                newEntry.dealer = normalizeDealer(dealerName);
                ledger.push(newEntry);
                importedCount++;
            });

            if (importedCount > 0) {
                newDealerNames.forEach(name => saveDealerName(name));
                localStorage.setItem('ledger', JSON.stringify(ledger));
                updateDealerList();
                 // Clear filters and navigate to summary page
                document.getElementById('fullFrom').value = '';
                document.getElementById('fullTo').value = '';
                document.getElementById('fullSearch').value = '';
                show('fullSummary');
            }

            const message = `
                <p><strong>Successfully merged:</strong> ${importedCount} records.</p>
                <p><strong>Skipped:</strong> ${skippedCount} records.</p>
                ${skippedCount > 0 ? `<p>See details below for skipped rows. Common issues are missing required columns or data needed for calculations.</p>` : ''}
            `;
            showFeedbackModal('Import Complete', message, skippedRowDetails.join('\n\n'));

        } catch (error) {
            console.error('Error importing from Excel:', error);
            showFeedbackModal('Import Error', 'An error occurred during import. Please check the file format and console for details.', error.message);
        } finally {
            event.target.value = ''; // Reset file input
        }
    };
    reader.readAsArrayBuffer(file);
}