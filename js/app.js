// SVG Vector Icons
const icons = {
    crm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>`,
    desk: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/>
        <path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
    </svg>`,
    bigin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
        <circle cx="18" cy="8" r="2"/>
        <circle cx="12" cy="2" r="2"/>
        <circle cx="6" cy="12" r="2"/>
    </svg>`,
    canvas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 19l7-7 3 3-7 7-3-3z"/>
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>
        <path d="M2 2l7.586 7.586"/>
        <circle cx="11" cy="11" r="2"/>
    </svg>`,
    arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="5" y1="12" x2="19" y2="12"/>
        <polyline points="12 5 19 12 12 19"/>
    </svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="19" y1="12" x2="5" y2="12"/>
        <polyline points="12 19 5 12 12 5"/>
    </svg>`
};

// Product Data with CSV file references
const products = [
    {
        id: 'crm',
        name: 'CRM',
        icon: icons.crm,
        description: 'Customer Relationship Management - Manage leads, contacts, and sales pipeline.',
        color: '#e53e3e',
        csvFile: 'Marketing UI pages_CRM.csv'
    },
    {
        id: 'desk',
        name: 'Desk',
        icon: icons.desk,
        description: 'Help Desk Software - Handle customer support tickets and inquiries.',
        color: '#38a169',
        csvFile: null
    },
    {
        id: 'bigin',
        name: 'Bigin',
        icon: icons.bigin,
        description: 'Pipeline-centric CRM for small businesses and startups.',
        color: '#3182ce',
        csvFile: null
    },
    {
        id: 'canvas',
        name: 'Canvas',
        icon: icons.canvas,
        description: 'Design Studio - Create stunning custom views and layouts.',
        color: '#805ad5',
        csvFile: null
    }
];

// Parse CSV text to array of objects
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',');
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        const row = {};
        headers.forEach((header, index) => {
            row[header.trim()] = values[index] ? values[index].trim() : '';
        });
        data.push(row);
    }
    return data;
}

// Load CSV file
async function loadCSV(filename) {
    try {
        const response = await fetch(filename);
        if (!response.ok) throw new Error('File not found');
        const text = await response.text();
        return parseCSV(text);
    } catch (error) {
        console.error('Error loading CSV:', error);
        return [];
    }
}

// Categorize pages from CSV data into sheets
function categorizePages(data) {
    const live = [];
    const redirected = [];
    const webform = [];
    const lp = [];
    
    data.forEach(row => {
        const url = row['Page URL'] || '';
        const pageData = {
            url: url,
            developer: row['Developer'] || '',
            designer: row['Designer'] || '',
            marketer: row['Marketer'] || '',
            year: row['Year'] || ''
        };
        
        // Categorize based on URL patterns
        if (url.includes('/lp/')) {
            lp.push(pageData);
        } else if (url.includes('request-demo') || url.includes('signup') || url.includes('contact-sales')) {
            webform.push(pageData);
        } else if (url.includes('?zredirect') || url.includes('redirect')) {
            redirected.push(pageData);
        } else {
            live.push(pageData);
        }
    });
    
    return { live, redirected, webform, lp };
}

// Render product cards on the dashboard
function renderProductCards() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    
    grid.innerHTML = products.map(product => `
        <div class="product-card ${product.id}" onclick="goToProduct('${product.id}')">
            <div class="icon">${product.icon}</div>
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <span class="arrow">${icons.arrow}</span>
        </div>
    `).join('');
}

// Navigate to product page
function goToProduct(productId) {
    window.location.href = `product.html?product=${productId}`;
}

// Initialize the product sheets page
async function initProductPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('product') || 'crm';
    
    const product = products.find(p => p.id === productId);
    if (!product) {
        window.location.href = 'index.html';
        return;
    }
    
    // Set page title
    const titleElement = document.getElementById('productTitle');
    if (titleElement) {
        titleElement.textContent = `${product.name} - Page Sheets`;
    }
    
    // Set document title
    document.title = `${product.name} Sheets`;
    
    // Load data from CSV file
    if (product.csvFile) {
        const csvData = await loadCSV(product.csvFile);
        const sheets = categorizePages(csvData);
        renderAllSheets(sheets);
    }
    
    // Setup tab navigation
    setupTabs();
}

// Render all sheets from CSV data
function renderAllSheets(sheets) {
    renderLivePages(sheets.live);
    renderRedirectedPages(sheets.redirected);
    renderWebformPages(sheets.webform);
    renderLPPages(sheets.lp);
}

// Render Live Pages table
function renderLivePages(pages) {
    const table = document.getElementById('live-table');
    const count = document.getElementById('live-count');
    
    if (!table || !pages) return;
    
    count.textContent = `${pages.length} pages`;
    
    table.innerHTML = pages.map(page => `
        <tr>
            <td><a href="${page.url}" target="_blank">${page.url}</a></td>
            <td>${page.developer}</td>
            <td>${page.designer}</td>
            <td>${page.marketer}</td>
            <td>${page.year}</td>
        </tr>
    `).join('');
}

// Render Redirected Pages table
function renderRedirectedPages(pages) {
    const table = document.getElementById('redirected-table');
    const count = document.getElementById('redirected-count');
    
    if (!table || !pages) return;
    
    count.textContent = `${pages.length} pages`;
    
    table.innerHTML = pages.map(page => `
        <tr>
            <td><a href="${page.url}" target="_blank">${page.url}</a></td>
            <td>${page.developer}</td>
            <td>${page.designer}</td>
            <td>${page.marketer}</td>
            <td>${page.year}</td>
        </tr>
    `).join('');
}

// Render Webform Pages table
function renderWebformPages(pages) {
    const table = document.getElementById('webform-table');
    const count = document.getElementById('webform-count');
    
    if (!table || !pages) return;
    
    count.textContent = `${pages.length} pages`;
    
    table.innerHTML = pages.map(page => `
        <tr>
            <td><a href="${page.url}" target="_blank">${page.url}</a></td>
            <td>${page.developer}</td>
            <td>${page.designer}</td>
            <td>${page.marketer}</td>
            <td>${page.year}</td>
        </tr>
    `).join('');
}

// Render LP Pages table
function renderLPPages(pages) {
    const table = document.getElementById('lp-table');
    const count = document.getElementById('lp-count');
    
    if (!table || !pages) return;
    
    count.textContent = `${pages.length} pages`;
    
    table.innerHTML = pages.map(page => `
        <tr>
            <td><a href="${page.url}" target="_blank">${page.url}</a></td>
            <td>${page.developer}</td>
            <td>${page.designer}</td>
            <td>${page.marketer}</td>
            <td>${page.year}</td>
        </tr>`).join('');
}

// Setup tab navigation
function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.tab-panel');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            
            // Update active tab button
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update active panel
            panels.forEach(panel => {
                panel.classList.remove('active');
                if (panel.id === `${tabId}-panel`) {
                    panel.classList.add('active');
                }
            });
        });
    });
}

// Format date helper
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}
