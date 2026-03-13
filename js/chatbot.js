// Intelligent Chatbot Agent - Multi-Product Support
class PageBot {
    constructor() {
        this.products = ['crm', 'desk', 'bigin', 'canvas'];
        this.productData = {}; // { crm: [], desk: [], ... }
        this.productCategories = {}; // { crm: { live: [], redirected: [], ... }, ... }
        this.productNames = {}; // { crm: { developers: Set, ... }, ... }
        this.currentProduct = null;
        this.isLoaded = false;
        this.lastQueryResult = null;
    }

    async loadData() {
        try {
            // Detect current product from URL
            const urlParams = new URLSearchParams(window.location.search);
            this.currentProduct = urlParams.get('product')?.toLowerCase() || null;

            // Load all available product CSVs
            for (const product of this.products) {
                try {
                    const response = await fetch(`Marketing UI pages_${product.toUpperCase()}.csv`);
                    if (response.ok) {
                        const text = await response.text();
                        this.productData[product] = this.parseCSV(text);
                        this.productCategories[product] = this.categorizePages(this.productData[product]);
                        this.productNames[product] = this.indexNames(this.productData[product]);
                        console.log(`Loaded ${product.toUpperCase()}:`, this.productData[product].length, 'pages');
                    }
                } catch (e) {
                    // CSV not found for this product, skip
                }
            }

            this.isLoaded = Object.keys(this.productData).length > 0;
            console.log('Products loaded:', Object.keys(this.productData));
            console.log('Current product context:', this.currentProduct);
        } catch (error) {
            console.error('Error loading data:', error);
        }
    }

    parseCSV(csvText) {
        const lines = csvText.trim().split('\n');
        const headers = lines[0].split(',');
        const data = [];
        
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',');
            const row = {};
            headers.forEach((header, index) => {
                row[header.trim().toLowerCase().replace(' ', '_')] = values[index] ? values[index].trim() : '';
            });
            data.push(row);
        }
        return data;
    }

    // Categorize pages - SAME logic as app.js tabs
    categorizePages(data) {
        const categories = { live: [], redirected: [], webform: [], lp: [] };
        
        data.forEach(row => {
            const url = row.page_url || '';
            
            if (url.includes('/lp/')) {
                categories.lp.push(row);
            } else if (url.includes('request-demo') || url.includes('signup') || url.includes('contact-sales')) {
                categories.webform.push(row);
            } else if (url.includes('?zredirect') || url.includes('redirect')) {
                categories.redirected.push(row);
            } else {
                categories.live.push(row);
            }
        });
        
        return categories;
    }

    indexNames(data) {
        const names = { developers: new Set(), designers: new Set(), marketers: new Set() };
        data.forEach(row => {
            if (row.developer) names.developers.add(row.developer);
            if (row.designer) names.designers.add(row.designer);
            if (row.marketer) names.marketers.add(row.marketer);
        });
        return names;
    }

    // Get all names across all products or for specific product
    getAllNames(product = null) {
        const allNames = [];
        const productsToCheck = product ? [product] : Object.keys(this.productNames);
        
        productsToCheck.forEach(prod => {
            if (this.productNames[prod]) {
                Array.from(this.productNames[prod].developers).forEach(n => allNames.push({ name: n, role: 'Developer', product: prod }));
                Array.from(this.productNames[prod].designers).forEach(n => allNames.push({ name: n, role: 'Designer', product: prod }));
                Array.from(this.productNames[prod].marketers).forEach(n => allNames.push({ name: n, role: 'Marketer', product: prod }));
            }
        });
        
        // Remove duplicates
        const unique = [];
        const seen = new Set();
        allNames.forEach(item => {
            const key = `${item.name}-${item.role}`;
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(item);
            }
        });
        
        return unique;
    }

    // Detect product from query
    detectProduct(query) {
        const lowerQuery = query.toLowerCase();
        for (const product of this.products) {
            if (lowerQuery.includes(product)) {
                return product;
            }
        }
        // Fall back to current page product or null for all products
        return this.currentProduct;
    }

    // Get data for product(s)
    getData(product = null) {
        if (product && this.productData[product]) {
            return this.productData[product];
        }
        // Return all data if no product specified
        return Object.values(this.productData).flat();
    }

    // Get categories for product
    getCategories(product = null) {
        if (product && this.productCategories[product]) {
            return this.productCategories[product];
        }
        // Merge all categories if no product specified
        const merged = { live: [], redirected: [], webform: [], lp: [] };
        Object.values(this.productCategories).forEach(cats => {
            merged.live.push(...cats.live);
            merged.redirected.push(...cats.redirected);
            merged.webform.push(...cats.webform);
            merged.lp.push(...cats.lp);
        });
        return merged;
    }

    calculateSimilarity(str1, str2) {
        const s1 = str1.toLowerCase();
        const s2 = str2.toLowerCase();
        
        if (s1 === s2) return 100;
        if (s1.includes(s2) || s2.includes(s1)) return 90;
        
        const len1 = s1.length;
        const len2 = s2.length;
        const matrix = [];

        for (let i = 0; i <= len1; i++) matrix[i] = [i];
        for (let j = 0; j <= len2; j++) matrix[0][j] = j;

        for (let i = 1; i <= len1; i++) {
            for (let j = 1; j <= len2; j++) {
                const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
                matrix[i][j] = Math.min(
                    matrix[i - 1][j] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j - 1] + cost
                );
            }
        }

        const distance = matrix[len1][len2];
        const maxLen = Math.max(len1, len2);
        return Math.round((1 - distance / maxLen) * 100);
    }

    findMatchingNames(query, product = null) {
        const results = [];
        const allNamesList = this.getAllNames(product);

        const queryWords = query.toLowerCase().split(' ').filter(w => w.length > 2);
        const lowerQuery = query.toLowerCase();

        allNamesList.forEach(item => {
            const lowerName = item.name.toLowerCase();
            let maxSimilarity = 0;
            
            // Direct substring match (highest priority)
            if (lowerName.includes(lowerQuery) || lowerQuery.includes(lowerName)) {
                maxSimilarity = 95;
            }
            
            // Check if any query word is contained in name or vice versa
            queryWords.forEach(word => {
                if (lowerName.includes(word) || word.includes(lowerName.substring(0, 4))) {
                    maxSimilarity = Math.max(maxSimilarity, 90);
                }
                const similarity = this.calculateSimilarity(word, item.name);
                if (similarity > maxSimilarity) maxSimilarity = similarity;
            });
            
            const fullSimilarity = this.calculateSimilarity(query, item.name);
            maxSimilarity = Math.max(maxSimilarity, fullSimilarity);

            if (maxSimilarity >= 50) {
                results.push({ ...item, similarity: maxSimilarity });
            }
        });

        return results.sort((a, b) => b.similarity - a.similarity);
    }

    // Detect which tab/category user is asking about
    detectCategory(query) {
        const lowerQuery = query.toLowerCase();
        
        if (lowerQuery.includes('redirect')) return 'redirected';
        if (lowerQuery.includes('webform') || lowerQuery.includes('web form') || lowerQuery.includes('demo') || lowerQuery.includes('signup')) return 'webform';
        if (lowerQuery.includes(' lp ') || lowerQuery.includes('lp page') || lowerQuery.includes('landing page') || lowerQuery.match(/\blp\b/)) return 'lp';
        if (lowerQuery.includes('live page')) return 'live';
        
        return null; // No specific category
    }

    // Parse requested columns from query
    parseQueryColumns(query) {
        const lowerQuery = query.toLowerCase();
        const columns = [];
        
        const columnMappings = {
            'page_url': ['page url', 'pageurl', 'url', 'urls', 'page', 'pages', 'link', 'links'],
            'developer': ['developer', 'developers', 'dev', 'devs'],
            'designer': ['designer', 'designers', 'design'],
            'marketer': ['marketer', 'marketers', 'marketing'],
            'year': ['year', 'years']
        };

        for (const [column, keywords] of Object.entries(columnMappings)) {
            if (keywords.some(kw => lowerQuery.includes(kw))) {
                columns.push(column);
            }
        }

        return columns.length > 0 ? columns : null;
    }

    extractYear(query) {
        const yearMatch = query.match(/\b(2020|2021|2022|2023|2024|2025|2026)\b/);
        return yearMatch ? yearMatch[1] : null;
    }

    processQuery(query) {
        const lowerQuery = query.toLowerCase();
        
        if (this.isGreeting(lowerQuery)) return this.getGreetingResponse();
        if (lowerQuery.includes('help') || lowerQuery === '?') return this.getHelpResponse();
        
        // Detect product from query or use current page context
        const product = this.detectProduct(lowerQuery);
        const category = this.detectCategory(lowerQuery);
        const requestedColumns = this.parseQueryColumns(lowerQuery);
        const yearFilter = this.extractYear(lowerQuery);

        // Category-based search (tab queries)
        if (category) {
            return this.searchByCategory(category, requestedColumns, yearFilter, lowerQuery, product);
        }

        // Statistics
        if (lowerQuery.includes('how many') || lowerQuery.includes('count') || lowerQuery.includes('total') || lowerQuery.includes('statistic')) {
            return this.getStatistics(lowerQuery, product);
        }

        // Role listing
        if ((lowerQuery.includes('developer') || lowerQuery.includes('designer') || lowerQuery.includes('marketer')) &&
            (lowerQuery.includes('list') || lowerQuery.includes('all') || lowerQuery.includes('show')) &&
            !yearFilter && !lowerQuery.includes('page')) {
            return this.searchByRole(lowerQuery, product);
        }

        // Year search
        if (yearFilter) {
            return this.searchByYearWithColumns(yearFilter, requestedColumns, lowerQuery, product);
        }

        // Person search
        return this.smartSearch(lowerQuery, requestedColumns, product);
    }

    // Search within a specific tab/category
    searchByCategory(category, columns, year, query, product = null) {
        const categoryNames = {
            'live': 'Live Pages',
            'redirected': 'Redirected Pages',
            'webform': 'Webform Pages',
            'lp': 'LP Pages'
        };

        const categories = this.getCategories(product);
        let results = [...categories[category]];
        const productLabel = product ? ` in ${product.toUpperCase()}` : ' (All Products)';

        // Apply year filter if specified
        if (year) {
            results = results.filter(row => row.year === year);
        }

        // Apply person filter ONLY if query explicitly mentions a person name
        // Skip common words like "crm", "pages", "list", "show", etc.
        const skipWords = ['crm', 'desk', 'bigin', 'canvas', 'pages', 'page', 'list', 'show', 'the', 'all', 'in', 'of', 'under', 'redirected', 'redirect', 'webform', 'live', 'lp', 'landing'];
        const queryWords = query.toLowerCase().split(' ').filter(w => w.length > 2 && !skipWords.includes(w));
        
        if (queryWords.length > 0) {
            const matchingNames = this.findMatchingNames(queryWords.join(' '), product);
            if (matchingNames.length > 0 && matchingNames[0].similarity >= 85) {
                const name = matchingNames[0].name.toLowerCase();
                const filteredResults = results.filter(row => 
                    row.developer?.toLowerCase() === name ||
                    row.developer?.toLowerCase().includes(name) ||
                    row.designer?.toLowerCase() === name ||
                    row.designer?.toLowerCase().includes(name) ||
                    row.marketer?.toLowerCase().includes(name)
                );
                if (filteredResults.length > 0) {
                    results = filteredResults;
                }
            }
        }

        if (results.length === 0) {
            return {
                type: 'text',
                message: `No pages found in **${categoryNames[category]}**${productLabel}${year ? ` for ${year}` : ''}.`
            };
        }

        this.lastQueryResult = { data: results, columns: columns };

        return {
            type: 'table',
            message: `**${categoryNames[category]}**${productLabel} - Found **${results.length}** pages${year ? ` from ${year}` : ''}:`,
            data: results,
            columns: columns,
            downloadable: true
        };
    }

    searchByYearWithColumns(year, columns, query, product = null) {
        const data = this.getData(product);
        let results = data.filter(p => p.year === year);
        const productLabel = product ? ` in ${product.toUpperCase()}` : '';

        const matchingNames = this.findMatchingNames(query, product);
        if (matchingNames.length > 0 && matchingNames[0].similarity >= 70) {
            const name = matchingNames[0].name.toLowerCase();
            results = results.filter(row => 
                row.developer?.toLowerCase() === name ||
                row.designer?.toLowerCase() === name ||
                row.marketer?.toLowerCase().includes(name)
            );
        }

        if (results.length === 0) {
            return { type: 'text', message: `No pages found for **${year}**${productLabel}.` };
        }

        this.lastQueryResult = { data: results, columns: columns };

        return {
            type: 'table',
            message: `Found **${results.length}** pages from **${year}**${productLabel}:`,
            data: results,
            columns: columns,
            downloadable: true
        };
    }

    smartSearch(query, columns, product = null) {
        const matchingNames = this.findMatchingNames(query, product);
        const productLabel = product ? ` in ${product.toUpperCase()}` : '';
        
        if (matchingNames.length === 0) {
            return this.generalSearch(query, columns, product);
        }

        const exactMatches = matchingNames.filter(m => m.similarity >= 80);
        const relatedMatches = matchingNames.filter(m => m.similarity >= 50 && m.similarity < 80);

        if (exactMatches.length > 0) {
            const bestMatch = exactMatches[0];
            const results = this.findPagesByPerson(bestMatch.name, product);
            
            this.lastQueryResult = { data: results, columns: columns };

            let response = {
                type: 'table',
                message: `Found **${results.length}** pages for **${bestMatch.name}** (${bestMatch.role})${productLabel}:`,
                data: results,
                columns: columns,
                downloadable: true
            };

            if (relatedMatches.length > 0) {
                const suggestions = relatedMatches.slice(0, 5).map(m => 
                    `• ${m.name} (${m.role}) - ${m.similarity}% match`
                ).join('\n');
                response.relatedMessage = `\n\n**Related:**\n${suggestions}`;
            }

            return response;
        }

        if (relatedMatches.length > 0) {
            const suggestions = relatedMatches.slice(0, 8).map(m => ({
                name: m.name,
                role: m.role,
                similarity: m.similarity,
                count: this.findPagesByPerson(m.name, product).length
            }));

            return { type: 'suggestions', message: `Did you mean one of these?`, suggestions };
        }

        return this.generalSearch(query, columns, product);
    }

    isGreeting(query) {
        const greetings = ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'hii', 'hiii'];
        return greetings.some(g => query.trim() === g || query.startsWith(g + ' '));
    }

    getGreetingResponse() {
        const loadedProducts = Object.keys(this.productData);
        let statsMessage = '';
        
        if (loadedProducts.length === 0) {
            return { type: 'text', message: 'No product data loaded. Please ensure CSV files exist (e.g., Marketing UI pages_CRM.csv).' };
        }

        loadedProducts.forEach(prod => {
            const cats = this.productCategories[prod];
            const total = this.productData[prod].length;
            statsMessage += `\n\n**${prod.toUpperCase()}** (${total} pages):\n• Live: ${cats.live.length} • Redirected: ${cats.redirected.length} • Webform: ${cats.webform.length} • LP: ${cats.lp.length}`;
        });

        const contextMsg = this.currentProduct ? `\n\n📍 Current context: **${this.currentProduct.toUpperCase()}**` : '';

        return {
            type: 'text',
            message: `**Product Pages Database**${contextMsg}${statsMessage}\n\n**Query Examples:**\n• \`redirected pages in crm\` - Product specific\n• \`live pages in desk\` - Another product\n• \`marimuthu work in crm\` - Person in product\n• \`lp pages\` - Current product context\n• \`help\` - Full command list`
        };
    }

    getHelpResponse() {
        const products = Object.keys(this.productData).map(p => p.toUpperCase()).join(', ') || 'None loaded';
        return {
            type: 'text',
            message: `**Query Guide**\n\n**Available Products:** ${products}\n\n**By Product & Category:**\n• \`redirected pages in crm\`\n• \`live pages in desk\`\n• \`lp pages in bigin\`\n\n**By Person & Product:**\n• \`marimuthu work in crm\`\n• \`ragunath pages in desk\`\n\n**By Year:**\n• \`pages in 2024 in crm\`\n• \`2023 desk pages\`\n\n**Statistics:**\n• \`statistics\` - All products\n• \`crm statistics\`\n\n**Note:** If no product specified, uses current page context or searches all products.`
        };
    }

    getStatistics(query, product = null) {
        const matchingNames = this.findMatchingNames(query, product);
        const productLabel = product ? ` in ${product.toUpperCase()}` : '';
        
        if (matchingNames.length > 0 && matchingNames[0].similarity >= 70) {
            const name = matchingNames[0].name;
            const results = this.findPagesByPerson(name, product);
            return { type: 'text', message: `**${name}** (${matchingNames[0].role}) has contributed to **${results.length}** pages${productLabel}.` };
        }

        const data = this.getData(product);
        const yearMatch = query.match(/\b(2020|2021|2022|2023|2024)\b/);
        if (yearMatch) {
            const year = yearMatch[1];
            const results = data.filter(p => p.year === year);
            return { type: 'text', message: `**${year}**${productLabel}: ${results.length} pages recorded.` };
        }

        const devCounts = {};
        const designerCounts = {};
        data.forEach(row => {
            if (row.developer) devCounts[row.developer] = (devCounts[row.developer] || 0) + 1;
            if (row.designer) designerCounts[row.designer] = (designerCounts[row.designer] || 0) + 1;
        });

        const topDev = Object.entries(devCounts).sort((a, b) => b[1] - a[1])[0] || ['N/A', 0];
        const topDesigner = Object.entries(designerCounts).sort((a, b) => b[1] - a[1])[0] || ['N/A', 0];

        const categories = this.getCategories(product);
        const yearStats = ['2020', '2021', '2022', '2023', '2024'].map(y => 
            `• ${y}: ${data.filter(p => p.year === y).length}`
        ).join('\n');

        return {
            type: 'text',
            message: `**Database Overview${productLabel}**\n\n**Total:** ${data.length} pages\n\n**By Category:**\n• Live: ${categories.live.length}\n• Redirected: ${categories.redirected.length}\n• Webform: ${categories.webform.length}\n• LP: ${categories.lp.length}\n\n**By Year:**\n${yearStats}\n\n**Top Contributors:**\n• Developer: ${topDev[0]} (${topDev[1]})\n• Designer: ${topDesigner[0]} (${topDesigner[1]})`
        };
    }

    searchByRole(query, product = null) {
        let role = '', names = new Set();
        const productLabel = product ? ` in ${product.toUpperCase()}` : '';
        const productsToCheck = product ? [product] : Object.keys(this.productNames);
        
        productsToCheck.forEach(prod => {
            if (this.productNames[prod]) {
                if (query.includes('developer')) {
                    this.productNames[prod].developers.forEach(n => names.add(n));
                    role = 'Developers';
                } else if (query.includes('designer')) {
                    this.productNames[prod].designers.forEach(n => names.add(n));
                    role = 'Designers';
                } else if (query.includes('marketer')) {
                    this.productNames[prod].marketers.forEach(n => names.add(n));
                    role = 'Marketers';
                }
            }
        });

        const namesList = Array.from(names).map(n => {
            const count = this.findPagesByPerson(n, product).length;
            return `• **${n}** - ${count} pages`;
        }).join('\n');

        return { type: 'text', message: `**${role}${productLabel} (${names.size})**\n\n${namesList}` };
    }

    findPagesByPerson(name, product = null) {
        const lowerName = name.toLowerCase();
        const data = this.getData(product);
        return data.filter(row => 
            row.developer?.toLowerCase() === lowerName ||
            row.developer?.toLowerCase().includes(lowerName) ||
            lowerName.includes(row.developer?.toLowerCase() || '') ||
            row.designer?.toLowerCase() === lowerName ||
            row.designer?.toLowerCase().includes(lowerName) ||
            lowerName.includes(row.designer?.toLowerCase() || '') ||
            row.marketer?.toLowerCase().includes(lowerName) ||
            lowerName.includes(row.marketer?.toLowerCase() || '')
        );
    }

    generalSearch(query, columns, product = null) {
        const data = this.getData(product);
        const productLabel = product ? ` in ${product.toUpperCase()}` : '';
        
        const results = data.filter(row => {
            const searchText = `${row.page_url} ${row.developer} ${row.designer} ${row.marketer} ${row.year}`.toLowerCase();
            const keywords = query.split(' ').filter(w => w.length > 2);
            return keywords.some(keyword => searchText.includes(keyword));
        });

        if (results.length === 0) {
            return {
                type: 'text',
                message: `No results for "${query}".\n\n**Try:**\n• \`redirected pages\` - View by category\n• \`help\` - See all commands`
            };
        }

        this.lastQueryResult = { data: results.slice(0, 50), columns: columns };

        return {
            type: 'table',
            message: `Found **${results.length}** results:`,
            data: results.slice(0, 50),
            columns: columns,
            downloadable: true
        };
    }
}

// Chat UI with Theme Support
class ChatUI {
    constructor(bot) {
        this.bot = bot;
        this.isOpen = false;
        this.isMaximized = false;
        this.theme = localStorage.getItem('chatTheme') || 'dark';
        this.chatContainer = null;
        this.messagesContainer = null;
        this.input = null;
    }

    init() {
        this.createChatWidget();
        this.attachEventListeners();
        this.applyTheme(this.theme);
        this.bot.loadData();
    }

    createChatWidget() {
        const widget = document.createElement('div');
        widget.id = 'chat-widget';
        widget.className = `theme-${this.theme}`;
        widget.innerHTML = `
            <button class="chat-toggle" id="chatToggle" aria-label="Open chat">
                <svg class="chat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <svg class="close-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
            <div class="chat-container" id="chatContainer">
                <div class="chat-header">
                    <div class="chat-title">
                        <div class="bot-avatar">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                <rect x="3" y="4" width="18" height="14" rx="2"/>
                                <circle cx="9" cy="11" r="2"/><circle cx="15" cy="11" r="2"/>
                            </svg>
                        </div>
                        <div class="chat-title-text">
                            <span class="title-main">CRM Assistant</span>
                            <span class="title-status">Online</span>
                        </div>
                    </div>
                    <div class="chat-controls">
                        <button class="chat-control-btn" id="chatThemeToggle" title="Toggle theme">
                            <svg class="sun-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="5"/>
                                <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                                <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                            </svg>
                            <svg class="moon-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                            </svg>
                        </button>
                        <button class="chat-control-btn" id="chatMaximize" title="Maximize">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>
                                <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
                            </svg>
                        </button>
                        <button class="chat-control-btn" id="chatMinimize" title="Close">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="chat-messages" id="chatMessages">
                    <div class="message bot-message">
                        <div class="message-avatar">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                <rect x="3" y="4" width="18" height="14" rx="2"/>
                                <circle cx="9" cy="11" r="2"/><circle cx="15" cy="11" r="2"/>
                            </svg>
                        </div>
                        <div class="message-content">
                            <strong>CRM Pages Assistant</strong><br><br>
                            Query your page database by category, person, or year.<br><br>
                            <span class="cmd-example">redirected pages</span>
                            <span class="cmd-example">lp pages in 2024</span>
                            <span class="cmd-example">page url under redirected</span>
                            <span class="cmd-example">help</span>
                        </div>
                    </div>
                </div>
                <div class="chat-input-container">
                    <input type="text" id="chatInput" placeholder="Ask about pages, categories, people..." autocomplete="off">
                    <button id="chatSend" title="Send">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="22" y1="2" x2="11" y2="13"/>
                            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(widget);

        this.chatContainer = document.getElementById('chatContainer');
        this.messagesContainer = document.getElementById('chatMessages');
        this.input = document.getElementById('chatInput');
    }

    attachEventListeners() {
        document.getElementById('chatToggle').addEventListener('click', () => this.toggleChat());
        document.getElementById('chatMinimize').addEventListener('click', () => this.toggleChat());
        document.getElementById('chatMaximize').addEventListener('click', () => this.toggleMaximize());
        document.getElementById('chatThemeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('chatSend').addEventListener('click', () => this.sendMessage());
        
        this.input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        document.querySelector('.chat-header').addEventListener('dblclick', (e) => {
            if (!e.target.closest('.chat-controls')) this.toggleMaximize();
        });
    }

    toggleChat() {
        this.isOpen = !this.isOpen;
        const widget = document.getElementById('chat-widget');
        
        if (this.isOpen) {
            widget.classList.add('open');
            setTimeout(() => this.input.focus(), 300);
        } else {
            widget.classList.remove('open');
            if (this.isMaximized) {
                this.isMaximized = false;
                widget.classList.remove('maximized');
            }
        }
    }

    toggleMaximize() {
        this.isMaximized = !this.isMaximized;
        const widget = document.getElementById('chat-widget');
        const maxBtn = document.getElementById('chatMaximize');
        
        if (this.isMaximized) {
            widget.classList.add('maximized');
            maxBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/>
                <line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>
            </svg>`;
            maxBtn.title = 'Restore';
        } else {
            widget.classList.remove('maximized');
            maxBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>
                <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
            </svg>`;
            maxBtn.title = 'Maximize';
        }
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme(this.theme);
        localStorage.setItem('chatTheme', this.theme);
    }

    applyTheme(theme) {
        const widget = document.getElementById('chat-widget');
        widget.classList.remove('theme-dark', 'theme-light');
        widget.classList.add(`theme-${theme}`);
    }

    sendMessage() {
        const query = this.input.value.trim();
        if (!query) return;

        this.addMessage(query, 'user');
        this.input.value = '';
        this.showTyping();

        setTimeout(() => {
            this.hideTyping();
            const response = this.bot.processQuery(query);
            this.addBotResponse(response);
        }, 300);
    }

    showTyping() {
        const typing = document.createElement('div');
        typing.className = 'message bot-message typing-indicator';
        typing.id = 'typingIndicator';
        typing.innerHTML = `
            <div class="message-avatar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="4" width="18" height="14" rx="2"/>
                    <circle cx="9" cy="11" r="2"/><circle cx="15" cy="11" r="2"/>
                </svg>
            </div>
            <div class="message-content">
                <div class="typing-dots"><span></span><span></span><span></span></div>
            </div>
        `;
        this.messagesContainer.appendChild(typing);
        this.scrollToBottom();
    }

    hideTyping() {
        const typing = document.getElementById('typingIndicator');
        if (typing) typing.remove();
    }

    addMessage(text, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;
        
        if (type === 'user') {
            messageDiv.innerHTML = `
                <div class="message-content">${this.escapeHtml(text)}</div>
                <div class="message-avatar user-avatar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                    </svg>
                </div>
            `;
        }
        
        this.messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
    }

    addBotResponse(response) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';

        const avatarHtml = `
            <div class="message-avatar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="4" width="18" height="14" rx="2"/>
                    <circle cx="9" cy="11" r="2"/><circle cx="15" cy="11" r="2"/>
                </svg>
            </div>
        `;

        if (response.type === 'suggestions') {
            messageDiv.innerHTML = `
                ${avatarHtml}
                <div class="message-content">
                    ${this.formatMarkdown(response.message)}
                    <div class="suggestions-list">
                        ${response.suggestions.map(s => `
                            <button class="suggestion-btn" onclick="chatUI.quickSearch('${s.name}')">
                                <span class="suggestion-name">${s.name}</span>
                                <span class="suggestion-meta">${s.role} • ${s.count} pages</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;
        } else if (response.type === 'table' && response.data) {
            const columns = response.columns || ['page_url', 'developer', 'designer', 'marketer', 'year'];
            const columnLabels = {
                page_url: 'Page URL',
                developer: 'Developer',
                designer: 'Designer',
                marketer: 'Marketer',
                year: 'Year'
            };

            messageDiv.innerHTML = `
                ${avatarHtml}
                <div class="message-content">
                    ${this.formatMarkdown(response.message)}
                    ${response.relatedMessage ? `<div class="related-results">${this.formatMarkdown(response.relatedMessage)}</div>` : ''}
                    <div class="result-table">
                        <table>
                            <thead>
                                <tr>${columns.map(col => `<th>${columnLabels[col] || col}</th>`).join('')}</tr>
                            </thead>
                            <tbody>
                                ${response.data.map(row => `
                                    <tr>${columns.map(col => {
                                        if (col === 'page_url') {
                                            const url = row[col] || '';
                                            return `<td><a href="${url}" target="_blank" title="${url}">${url}</a></td>`;
                                        }
                                        return `<td>${row[col] || '-'}</td>`;
                                    }).join('')}</tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                    ${response.downloadable ? `
                        <div class="download-actions">
                            <button class="download-btn" onclick="chatUI.downloadCSV()">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                    <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                                </svg>
                                CSV
                            </button>
                            <button class="download-btn" onclick="chatUI.downloadJSON()">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                    <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                                </svg>
                                JSON
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
        } else {
            messageDiv.innerHTML = `
                ${avatarHtml}
                <div class="message-content">${this.formatMarkdown(response.message)}</div>
            `;
        }

        this.messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
    }

    downloadCSV() {
        if (!this.bot.lastQueryResult) return;
        
        const { data, columns } = this.bot.lastQueryResult;
        const cols = columns || ['page_url', 'developer', 'designer', 'marketer', 'year'];
        const columnLabels = { page_url: 'Page URL', developer: 'Developer', designer: 'Designer', marketer: 'Marketer', year: 'Year' };
        
        let csv = cols.map(c => columnLabels[c] || c).join(',') + '\n';
        csv += data.map(row => cols.map(col => `"${(row[col] || '').replace(/"/g, '""')}"`).join(',')).join('\n');
        
        this.downloadFile(csv, 'query-results.csv', 'text/csv');
    }

    downloadJSON() {
        if (!this.bot.lastQueryResult) return;
        
        const { data, columns } = this.bot.lastQueryResult;
        const cols = columns || ['page_url', 'developer', 'designer', 'marketer', 'year'];
        
        const filtered = data.map(row => {
            const obj = {};
            cols.forEach(col => obj[col] = row[col] || '');
            return obj;
        });
        
        this.downloadFile(JSON.stringify(filtered, null, 2), 'query-results.json', 'application/json');
    }

    downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    quickSearch(name) {
        this.input.value = `${name} pages`;
        this.sendMessage();
    }

    formatMarkdown(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    scrollToBottom() {
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
}

// Initialize
let pageBot, chatUI;

function initChatBot() {
    pageBot = new PageBot();
    chatUI = new ChatUI(pageBot);
    chatUI.init();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatBot);
} else {
    initChatBot();
}
