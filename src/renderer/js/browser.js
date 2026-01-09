/**
 * Nova Browser - Advanced AI Agent (Perplexity/Atlas Style)
 * Features: Multi-step reasoning, Web search with grounding, Source citations,
 *           Streaming UI, Action cards, Follow-up suggestions, Rich markdown
 */

// ========================================
// State Management
// ========================================

const state = {
    tabs: [],
    activeTabId: null,
    bookmarks: [],
    history: [],
    downloads: [],
    passwords: [],
    sidebarOpen: false,
    agentPanelOpen: false,
    findBarOpen: false,
    splitScreenActive: false,
    splitTabId: null,
    currentZoom: 1.0,
    geminiApiKey: null,
    agentMessages: [],
    agentIsProcessing: false,
    onboardingComplete: false,
    currentOnboardingSlide: 0,
    conversationHistory: []
};

const DEFAULT_URL = 'nova://newtab';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent';
const TOTAL_ONBOARDING_SLIDES = 6;

// ========================================
// DOM Elements
// ========================================

const elements = {
    minimizeBtn: document.getElementById('minimizeBtn'),
    maximizeBtn: document.getElementById('maximizeBtn'),
    closeBtn: document.getElementById('closeBtn'),
    tabsContainer: document.getElementById('tabsContainer'),
    newTabBtn: document.getElementById('newTabBtn'),
    backBtn: document.getElementById('backBtn'),
    forwardBtn: document.getElementById('forwardBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    homeBtn: document.getElementById('homeBtn'),
    urlBar: document.getElementById('urlBar'),
    securityIndicator: document.getElementById('securityIndicator'),
    bookmarkBtn: document.getElementById('bookmarkBtn'),
    loadingBar: document.getElementById('loadingBar'),
    loadingProgress: document.getElementById('loadingProgress'),
    sidebar: document.getElementById('sidebar'),
    sidebarToggle: document.getElementById('sidebarToggle'),
    bookmarksList: document.getElementById('bookmarksList'),
    historyList: document.getElementById('historyList'),
    addBookmarkBtn: document.getElementById('addBookmarkBtn'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),
    agentPanel: document.getElementById('agentPanel'),
    agentToggle: document.getElementById('agentToggle'),
    agentClose: document.getElementById('agentClose'),
    agentNewChat: document.getElementById('agentNewChat'),
    agentMessages: document.getElementById('agentMessages'),
    agentInput: document.getElementById('agentInput'),
    agentSendBtn: document.getElementById('agentSendBtn'),
    agentAttachBtn: document.getElementById('agentAttachBtn'),
    agentContent: document.getElementById('agentContent'),
    webviewWrapper: document.getElementById('webviewWrapper'),
    webviewContainer: document.getElementById('webviewContainer'),
    splitWebviewContainer: document.getElementById('splitWebviewContainer'),
    toolsBtn: document.getElementById('toolsBtn'),
    toolsPanel: document.getElementById('toolsPanel'),
    closeToolsBtn: document.getElementById('closeToolsBtn'),
    splitScreenBtn: document.getElementById('splitScreenBtn'),
    passwordBtn: document.getElementById('passwordBtn'),
    passwordPanel: document.getElementById('passwordPanel'),
    closePasswordBtn: document.getElementById('closePasswordBtn'),
    passwordList: document.getElementById('passwordList'),
    passwordSearch: document.getElementById('passwordSearch'),
    addPasswordBtn: document.getElementById('addPasswordBtn'),
    generatePasswordBtn: document.getElementById('generatePasswordBtn'),
    addPasswordModal: document.getElementById('addPasswordModal'),
    passwordWebsite: document.getElementById('passwordWebsite'),
    passwordUsername: document.getElementById('passwordUsername'),
    passwordValue: document.getElementById('passwordValue'),
    togglePasswordVisibility: document.getElementById('togglePasswordVisibility'),
    generateModalPassword: document.getElementById('generateModalPassword'),
    savePassword: document.getElementById('savePassword'),
    cancelAddPassword: document.getElementById('cancelAddPassword'),
    downloadsBtn: document.getElementById('downloadsBtn'),
    downloadsPanel: document.getElementById('downloadsPanel'),
    downloadsList: document.getElementById('downloadsList'),
    closeDownloadsBtn: document.getElementById('closeDownloadsBtn'),
    menuBtn: document.getElementById('menuBtn'),
    menuDropdown: document.getElementById('menuDropdown'),
    contextMenu: document.getElementById('contextMenu'),
    findBar: document.getElementById('findBar'),
    findInput: document.getElementById('findInput'),
    findCount: document.getElementById('findCount'),
    findPrevBtn: document.getElementById('findPrevBtn'),
    findNextBtn: document.getElementById('findNextBtn'),
    findCloseBtn: document.getElementById('findCloseBtn'),
    onboardingOverlay: document.getElementById('onboardingOverlay'),
    onboardingApiKey: document.getElementById('onboardingApiKey'),
    onboardingSkip: document.getElementById('onboardingSkip'),
    onboardingNext: document.getElementById('onboardingNext'),
    qrModal: document.getElementById('qrModal'),
    qrCodeContainer: document.getElementById('qrCodeContainer'),
    qrCodeUrl: document.getElementById('qrCodeUrl'),
    closeQrModal: document.getElementById('closeQrModal'),
    screenshotToast: document.getElementById('screenshotToast')
};

// ========================================
// Utility Functions
// ========================================

function generateId() {
    return 'id_' + Math.random().toString(36).substr(2, 9);
}

function isValidUrl(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
        return /^[\w-]+(\.[\w-]+)+/.test(string);
    }
}

function normalizeUrl(input) {
    input = input.trim();
    if (input === '' || input === 'nova://newtab') return DEFAULT_URL;
    if (input.startsWith('nova://')) return input;
    if (isValidUrl(input)) {
        if (!input.startsWith('http://') && !input.startsWith('https://')) {
            return 'https://' + input;
        }
        return input;
    }
    return input;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function generatePassword(length = 16) {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
}

function showToast(message) {
    const toast = elements.screenshotToast;
    toast.innerHTML = `<span>${message}</span>`;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// Markdown parser
function parseMarkdown(text) {
    return text
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/^\- (.*$)/gim, '<li>$1</li>')
        .replace(/^\d+\. (.*$)/gim, '<li>$1</li>')
        .replace(/\n/g, '<br>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');
}

// ========================================
// Storage
// ========================================

function loadFromStorage() {
    try {
        const bookmarks = localStorage.getItem('nova_bookmarks');
        const history = localStorage.getItem('nova_history');
        const passwords = localStorage.getItem('nova_passwords');
        const apiKey = localStorage.getItem('nova_gemini_api_key');
        const onboardingComplete = localStorage.getItem('nova_onboarding_complete');

        if (bookmarks) state.bookmarks = JSON.parse(bookmarks);
        if (history) state.history = JSON.parse(history);
        if (passwords) state.passwords = JSON.parse(passwords);
        if (apiKey) state.geminiApiKey = apiKey;
        if (onboardingComplete === 'true') state.onboardingComplete = true;
    } catch (e) {
        console.error('Failed to load from storage:', e);
    }
}

function saveToStorage() {
    try {
        localStorage.setItem('nova_bookmarks', JSON.stringify(state.bookmarks));
        localStorage.setItem('nova_history', JSON.stringify(state.history));
        localStorage.setItem('nova_passwords', JSON.stringify(state.passwords));
        if (state.geminiApiKey) {
            localStorage.setItem('nova_gemini_api_key', state.geminiApiKey);
        }
        localStorage.setItem('nova_onboarding_complete', state.onboardingComplete.toString());
    } catch (e) {
        console.error('Failed to save to storage:', e);
    }
}

// ========================================
// Onboarding
// ========================================

function showOnboarding() {
    if (state.onboardingComplete) {
        elements.onboardingOverlay?.classList.add('hidden');
        return;
    }
    elements.onboardingOverlay?.classList.remove('hidden');
    updateOnboardingSlide(0);
}

function updateOnboardingSlide(index) {
    state.currentOnboardingSlide = index;
    document.querySelectorAll('.onboarding-slide').forEach((slide, i) => {
        slide.classList.toggle('active', i === index);
    });
    document.querySelectorAll('.onboarding-dots .dot').forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
    });
    if (elements.onboardingNext) {
        elements.onboardingNext.textContent = index === TOTAL_ONBOARDING_SLIDES - 1 ? 'Get Started' : 'Next';
    }
}

function nextOnboardingSlide() {
    if (state.currentOnboardingSlide === TOTAL_ONBOARDING_SLIDES - 1) {
        const apiKey = elements.onboardingApiKey?.value?.trim();
        if (apiKey) state.geminiApiKey = apiKey;
        completeOnboarding();
    } else {
        updateOnboardingSlide(state.currentOnboardingSlide + 1);
    }
}

function completeOnboarding() {
    state.onboardingComplete = true;
    saveToStorage();
    elements.onboardingOverlay?.classList.add('hidden');
}

// ========================================
// Advanced AI Agent
// ========================================

const Agent = {
    async processMessage(userMessage) {
        if (state.agentIsProcessing) return;
        state.agentIsProcessing = true;

        // Hide welcome, show user message
        this.hideWelcome();
        this.addUserMessage(userMessage);

        // Show thinking indicator
        const thinkingEl = this.showThinking();

        try {
            // Step 1: Analyze intent
            this.updateThinkingStep(thinkingEl, 0, 'active');
            await this.delay(500);

            const intent = this.parseIntent(userMessage);
            this.updateThinkingStep(thinkingEl, 0, 'done');

            // Step 2: Web search if needed
            this.updateThinkingStep(thinkingEl, 1, 'active');

            let context = '';
            let sources = [];

            if (intent.needsSearch) {
                const searchResults = await this.performWebSearch(userMessage);
                context = searchResults.context;
                sources = searchResults.sources;
            } else if (intent.action === 'summarize') {
                context = await this.getCurrentPageContent();
            }

            this.updateThinkingStep(thinkingEl, 1, 'done');

            // Step 3: Generate response
            this.updateThinkingStep(thinkingEl, 2, 'active');

            const response = await this.generateResponse(userMessage, context, intent);

            this.updateThinkingStep(thinkingEl, 2, 'done');
            await this.delay(300);

            // Remove thinking, show response
            thinkingEl.remove();
            this.addAgentMessage(response, sources, intent);

        } catch (error) {
            console.error('Agent error:', error);
            thinkingEl.remove();
            this.addErrorMessage(error.message);
        } finally {
            state.agentIsProcessing = false;
        }
    },

    parseIntent(message) {
        const lower = message.toLowerCase();

        if (lower.includes('summarize') && (lower.includes('page') || lower.includes('this'))) {
            return { action: 'summarize', needsSearch: false };
        }
        if (lower.startsWith('go to ') || lower.startsWith('open ') || lower.startsWith('navigate to ')) {
            return { action: 'navigate', target: message.replace(/^(go to |open |navigate to )/i, ''), needsSearch: false };
        }
        if (lower.includes('screenshot')) {
            return { action: 'screenshot', needsSearch: false };
        }
        // Most queries need web search
        return { action: 'search', needsSearch: true };
    },

    async performWebSearch(query) {
        // Use Gemini with Google Search grounding
        if (!state.geminiApiKey) {
            throw new Error('Please set your Gemini API key in settings');
        }

        const response = await fetch(`${GEMINI_API_URL}?key=${state.geminiApiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: query }] }],
                tools: [{ googleSearch: {} }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
            })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || 'Search failed');
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const grounding = data.candidates?.[0]?.groundingMetadata;

        // Extract sources
        const sources = [];
        if (grounding?.groundingChunks) {
            grounding.groundingChunks.slice(0, 5).forEach(chunk => {
                if (chunk.web) {
                    sources.push({
                        title: chunk.web.title || 'Source',
                        url: chunk.web.uri
                    });
                }
            });
        }

        return { context: text, sources };
    },

    async getCurrentPageContent() {
        const webview = getActiveWebview();
        if (!webview) return '';
        try {
            return await webview.executeJavaScript('document.body.innerText.substring(0, 8000)');
        } catch {
            return '';
        }
    },

    async generateResponse(query, context, intent) {
        if (!state.geminiApiKey) {
            throw new Error('Please set your Gemini API key');
        }

        // For direct actions
        if (intent.action === 'navigate') {
            navigate(intent.target);
            return `✅ Navigating to **${intent.target}**`;
        }
        if (intent.action === 'screenshot') {
            await takeScreenshot();
            return '✅ Screenshot captured and saved!';
        }

        // For search/summarize, context already has the answer from grounded search
        if (context) return context;

        // Fallback to basic query
        const response = await fetch(`${GEMINI_API_URL}?key=${state.geminiApiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: query }] }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
            })
        });

        if (!response.ok) throw new Error('Failed to generate response');
        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';
    },

    hideWelcome() {
        const welcome = elements.agentMessages?.querySelector('.agent-welcome');
        if (welcome) welcome.style.display = 'none';
    },

    addUserMessage(text) {
        const div = document.createElement('div');
        div.className = 'agent-message user';
        div.innerHTML = `<div class="agent-message-content">${escapeHtml(text)}</div>`;
        elements.agentMessages?.appendChild(div);
        this.scrollToBottom();
    },

    addAgentMessage(text, sources = [], intent = {}) {
        const div = document.createElement('div');
        div.className = 'agent-message agent';

        let html = `<div class="agent-message-content">${parseMarkdown(text)}</div>`;

        // Add sources if available
        if (sources.length > 0) {
            html += `
                <div class="agent-sources">
                    <div class="agent-sources-header">📚 Sources</div>
                    <div class="agent-sources-list">
                        ${sources.map(s => `
                            <a href="${s.url}" class="agent-source-item" onclick="navigate('${s.url}'); return false;">
                                <img class="agent-source-favicon" src="https://www.google.com/s2/favicons?domain=${new URL(s.url).hostname}&sz=32" onerror="this.style.display='none'">
                                <span class="agent-source-title">${escapeHtml(s.title)}</span>
                            </a>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // Add follow-up suggestions
        const followups = this.generateFollowups(intent);
        if (followups.length > 0) {
            html += `
                <div class="agent-followups">
                    ${followups.map(f => `<button class="agent-followup" data-query="${escapeHtml(f)}">${escapeHtml(f)}</button>`).join('')}
                </div>
            `;
        }

        div.innerHTML = html;

        // Add click handlers for follow-ups
        div.querySelectorAll('.agent-followup').forEach(btn => {
            btn.addEventListener('click', () => this.processMessage(btn.dataset.query));
        });

        elements.agentMessages?.appendChild(div);
        this.scrollToBottom();
    },

    addErrorMessage(text) {
        const div = document.createElement('div');
        div.className = 'agent-message agent';
        div.innerHTML = `<div class="agent-message-content" style="color: #ef4444;">❌ ${escapeHtml(text)}</div>`;
        elements.agentMessages?.appendChild(div);
        this.scrollToBottom();
    },

    showThinking() {
        const div = document.createElement('div');
        div.className = 'agent-thinking';
        div.innerHTML = `
            <div class="agent-thinking-header">
                <div class="agent-thinking-spinner"></div>
                <span>Thinking...</span>
            </div>
            <div class="agent-thinking-steps">
                <div class="agent-thinking-step" data-step="0">
                    <span class="agent-thinking-step-icon">○</span>
                    <span>Understanding your question</span>
                </div>
                <div class="agent-thinking-step" data-step="1">
                    <span class="agent-thinking-step-icon">○</span>
                    <span>Searching the web</span>
                </div>
                <div class="agent-thinking-step" data-step="2">
                    <span class="agent-thinking-step-icon">○</span>
                    <span>Generating response</span>
                </div>
            </div>
        `;
        elements.agentMessages?.appendChild(div);
        this.scrollToBottom();
        return div;
    },

    updateThinkingStep(container, stepIndex, status) {
        const step = container.querySelector(`[data-step="${stepIndex}"]`);
        if (!step) return;

        step.classList.remove('active', 'done');
        step.classList.add(status);

        const icon = step.querySelector('.agent-thinking-step-icon');
        if (icon) {
            icon.textContent = status === 'done' ? '✓' : status === 'active' ? '●' : '○';
        }
    },

    generateFollowups(intent) {
        if (intent.action === 'search') {
            return ['Tell me more', 'Give me examples', 'What are the alternatives?'];
        }
        if (intent.action === 'summarize') {
            return ['What are the key points?', 'Who wrote this?', 'Find related articles'];
        }
        return [];
    },

    scrollToBottom() {
        if (elements.agentMessages) {
            elements.agentMessages.scrollTop = elements.agentMessages.scrollHeight;
        }
    },

    clearChat() {
        if (elements.agentMessages) {
            elements.agentMessages.innerHTML = `
                <div class="agent-welcome">
                    <div class="agent-welcome-icon">
                        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                            <circle cx="24" cy="24" r="20" stroke="url(#welcomeGrad)" stroke-width="3"/>
                            <circle cx="24" cy="24" r="8" fill="url(#welcomeGrad)"/>
                            <defs>
                                <linearGradient id="welcomeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" style="stop-color:#ec4899"/>
                                    <stop offset="100%" style="stop-color:#8b5cf6"/>
                                </linearGradient>
                            </defs>
                        </svg>
                    </div>
                    <h2>What can I help you with?</h2>
                    <p>I can search the web, analyze pages, and help you with research.</p>
                    <div class="agent-suggestions">
                        <button class="agent-suggestion" data-query="What's the latest news today?">📰 Latest news</button>
                        <button class="agent-suggestion" data-query="Summarize this page">📄 Summarize page</button>
                        <button class="agent-suggestion" data-query="Compare iPhone 16 vs Samsung S24">📱 Compare products</button>
                        <button class="agent-suggestion" data-query="Explain quantum computing">🧠 Explain a topic</button>
                    </div>
                </div>
            `;
            this.initSuggestions();
        }
    },

    initSuggestions() {
        document.querySelectorAll('.agent-suggestion').forEach(btn => {
            btn.addEventListener('click', () => this.processMessage(btn.dataset.query));
        });
    },

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
};

function toggleAgentPanel() {
    state.agentPanelOpen = !state.agentPanelOpen;
    elements.agentPanel?.classList.toggle('open', state.agentPanelOpen);
    elements.agentToggle?.classList.toggle('active', state.agentPanelOpen);
}

// ========================================
// Tab Management
// ========================================

function createTab(url = DEFAULT_URL, makeActive = true) {
    const id = generateId();
    const tab = { id, url, title: 'New Tab', favicon: null, loading: false };
    state.tabs.push(tab);

    const tabElement = document.createElement('div');
    tabElement.className = 'tab';
    tabElement.id = id;
    tabElement.innerHTML = `
        <div class="tab-favicon-placeholder"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" stroke="currentColor" fill="none"/></svg></div>
        <span class="tab-title">New Tab</span>
        <button class="tab-close" title="Close"><svg width="10" height="10" viewBox="0 0 10 10"><path d="M1 1L9 9M9 1L1 9" stroke="currentColor" stroke-width="1.5"/></svg></button>
    `;

    tabElement.addEventListener('click', (e) => {
        if (!e.target.closest('.tab-close')) switchToTab(id);
    });
    tabElement.querySelector('.tab-close').addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(id);
    });

    elements.tabsContainer?.appendChild(tabElement);

    const webview = document.createElement('webview');
    webview.id = `webview_${id}`;
    webview.setAttribute('allowpopups', 'true');
    webview.setAttribute('webpreferences', 'contextIsolation=yes');
    webview.src = url === DEFAULT_URL ? getNewTabPageDataUrl() : url;

    webview.addEventListener('did-start-loading', () => updateTabLoading(id, true));
    webview.addEventListener('did-stop-loading', () => updateTabLoading(id, false));
    webview.addEventListener('page-title-updated', (e) => updateTabTitle(id, e.title));
    webview.addEventListener('page-favicon-updated', (e) => {
        if (e.favicons?.length) updateTabFavicon(id, e.favicons[0]);
    });
    webview.addEventListener('did-navigate', (e) => {
        const t = state.tabs.find(tab => tab.id === id);
        if (t) {
            t.url = e.url;
            if (id === state.activeTabId && !e.url.startsWith('data:')) {
                updateUrlBar(e.url);
                addToHistory(e.url, t.title);
            } else if (e.url.startsWith('data:')) {
                updateUrlBar('');
            }
        }
        updateNavigationState();
    });
    webview.addEventListener('new-window', (e) => createTab(e.url, true));

    elements.webviewContainer?.appendChild(webview);
    if (makeActive) switchToTab(id);
    return id;
}

function getNewTabPageDataUrl() {
    const html = `<!DOCTYPE html><html><head><style>@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@600&family=Plus+Jakarta+Sans:wght@400;500&display=swap');*{margin:0;padding:0;box-sizing:border-box}body{height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fff;font-family:'Plus Jakarta Sans',sans-serif;color:#1c1917}.logo{display:flex;flex-direction:column;align-items:center;gap:16px;margin-bottom:40px}.logo svg{width:64px;height:64px}.logo h1{font-family:'Outfit',sans-serif;font-size:32px;font-weight:600}.badge{display:flex;align-items:center;gap:6px;padding:6px 12px;background:#f5f5f4;border-radius:999px;font-size:12px;color:#78716c;margin-bottom:20px}.badge span{color:#ec4899}.search{width:100%;max-width:560px;position:relative;margin-bottom:40px}.search input{width:100%;height:52px;border:1px solid #e7e5e4;border-radius:999px;padding:0 56px 0 24px;font-size:15px;outline:none;transition:all .2s}.search input:focus{border-color:#1c1917;box-shadow:0 4px 12px rgba(0,0,0,0.08)}.search button{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:40px;height:40px;border:none;background:#1c1917;border-radius:50%;cursor:pointer;color:white;display:flex;align-items:center;justify-content:center}.search button:hover{background:#333}.shortcuts{display:grid;grid-template-columns:repeat(4,90px);gap:16px}.shortcut{display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px;border:1px solid #f5f5f4;border-radius:16px;cursor:pointer;text-decoration:none;color:inherit;transition:all .2s}.shortcut:hover{border-color:#e7e5e4;transform:translateY(-3px);box-shadow:0 8px 16px rgba(0,0,0,0.05)}.shortcut-icon{width:40px;height:40px;background:#fafafa;border-radius:12px;display:flex;align-items:center;justify-content:center;overflow:hidden}.shortcut-icon img{width:24px;height:24px}.shortcut-title{font-size:12px;font-weight:500;color:#78716c}</style></head><body><div class="logo"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#1c1917" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="#1c1917"/></svg><h1>Nova</h1></div><div class="badge"><span>✨</span> AI-Powered Browser</div><div class="search"><input type="text" id="search" placeholder="Search with AI or enter URL..." autofocus><button id="searchBtn"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" stroke-width="2"/><path d="M12 12L16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div class="shortcuts"><a class="shortcut" href="https://google.com"><div class="shortcut-icon"><img src="https://www.google.com/s2/favicons?domain=google.com&sz=64" alt="Google"></div><span class="shortcut-title">Google</span></a><a class="shortcut" href="https://youtube.com"><div class="shortcut-icon"><img src="https://www.google.com/s2/favicons?domain=youtube.com&sz=64" alt="YouTube"></div><span class="shortcut-title">YouTube</span></a><a class="shortcut" href="https://github.com"><div class="shortcut-icon"><img src="https://www.google.com/s2/favicons?domain=github.com&sz=64" alt="GitHub"></div><span class="shortcut-title">GitHub</span></a><a class="shortcut" href="https://twitter.com"><div class="shortcut-icon"><img src="https://www.google.com/s2/favicons?domain=twitter.com&sz=64" alt="Twitter"></div><span class="shortcut-title">Twitter</span></a></div><script>const input=document.getElementById('search');const btn=document.getElementById('searchBtn');function search(){const q=input.value.trim();if(q){if(q.match(/^https?:\\/\\//i)||q.match(/^[\\w-]+(\\.[\\w-]+)+/)){location.href=q.match(/^https?:\\/\\//)?q:'https://'+q}else{location.href='https://google.com/search?q='+encodeURIComponent(q)}}}input.addEventListener('keydown',e=>{if(e.key==='Enter')search()});btn.addEventListener('click',search)</script></body></html>`;
    return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}


function switchToTab(id) {
    state.activeTabId = id;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === id));
    document.querySelectorAll('.webview-container webview').forEach(wv => wv.classList.toggle('active', wv.id === `webview_${id}`));
    const tab = state.tabs.find(t => t.id === id);
    if (tab) {
        updateUrlBar(tab.url?.startsWith('data:') ? '' : tab.url);
        updateNavigationState();
        updateBookmarkButton();
    }
}

function closeTab(id) {
    const index = state.tabs.findIndex(t => t.id === id);
    if (index === -1) return;
    if (state.tabs.length === 1) createTab(DEFAULT_URL, true);
    if (id === state.activeTabId) {
        const newIndex = index === 0 ? 1 : index - 1;
        switchToTab(state.tabs[newIndex].id);
    }
    state.tabs.splice(index, 1);
    document.getElementById(id)?.remove();
    document.getElementById(`webview_${id}`)?.remove();
}

function updateTabTitle(id, title) {
    const tab = state.tabs.find(t => t.id === id);
    if (tab) {
        tab.title = title || 'Untitled';
        const el = document.getElementById(id);
        if (el) el.querySelector('.tab-title').textContent = tab.title;
    }
}

function updateTabFavicon(id, faviconUrl) {
    const tabElement = document.getElementById(id);
    if (tabElement) {
        const placeholder = tabElement.querySelector('.tab-favicon-placeholder');
        if (placeholder) {
            const img = document.createElement('img');
            img.className = 'tab-favicon';
            img.src = faviconUrl;
            placeholder.replaceWith(img);
        }
    }
}

function updateTabLoading(id, isLoading) {
    if (id === state.activeTabId) {
        elements.loadingBar?.classList.toggle('loading', isLoading);
    }
}

// ========================================
// Navigation
// ========================================

function navigate(url) {
    const webview = getActiveWebview();
    if (!webview) return;
    const normalizedUrl = normalizeUrl(url);
    if (!isValidUrl(normalizedUrl) && !normalizedUrl.startsWith('nova://')) {
        if (!state.agentPanelOpen) toggleAgentPanel();
        Agent.processMessage(normalizedUrl);
        return;
    }
    webview.src = normalizedUrl === DEFAULT_URL ? getNewTabPageDataUrl() : normalizedUrl;
}

function goBack() { getActiveWebview()?.goBack(); }
function goForward() { getActiveWebview()?.goForward(); }
function refresh() { getActiveWebview()?.reload(); }
function goHome() { const wv = getActiveWebview(); if (wv) { wv.src = getNewTabPageDataUrl(); updateUrlBar(''); } }

function getActiveWebview() {
    return state.activeTabId ? document.getElementById(`webview_${state.activeTabId}`) : null;
}

function updateNavigationState() {
    const webview = getActiveWebview();
    if (elements.backBtn) elements.backBtn.disabled = !webview?.canGoBack();
    if (elements.forwardBtn) elements.forwardBtn.disabled = !webview?.canGoForward();
}

function updateUrlBar(url) {
    if (elements.urlBar) {
        elements.urlBar.value = (url === DEFAULT_URL || url?.startsWith('data:')) ? '' : (url || '');
    }
}

// ========================================
// Bookmarks & History
// ========================================

function addBookmark(url, title) {
    if (!url || url === DEFAULT_URL || url.startsWith('data:')) return;
    if (state.bookmarks.some(b => b.url === url)) return;
    state.bookmarks.unshift({ id: generateId(), url, title: title || url, createdAt: Date.now() });
    saveToStorage();
    renderBookmarks();
    updateBookmarkButton();
}

function removeBookmark(url) {
    state.bookmarks = state.bookmarks.filter(b => b.url !== url);
    saveToStorage();
    renderBookmarks();
    updateBookmarkButton();
}

function isBookmarked(url) { return state.bookmarks.some(b => b.url === url); }

function updateBookmarkButton() {
    const tab = state.tabs.find(t => t.id === state.activeTabId);
    elements.bookmarkBtn?.classList.toggle('bookmarked', tab && isBookmarked(tab.url));
}

function toggleBookmark() {
    const tab = state.tabs.find(t => t.id === state.activeTabId);
    if (!tab || tab.url === DEFAULT_URL || tab.url?.startsWith('data:')) return;
    isBookmarked(tab.url) ? removeBookmark(tab.url) : addBookmark(tab.url, tab.title);
}

function renderBookmarks() {
    if (!elements.bookmarksList) return;
    if (state.bookmarks.length === 0) {
        elements.bookmarksList.innerHTML = '<div class="sidebar-empty">No bookmarks</div>';
        return;
    }
    elements.bookmarksList.innerHTML = state.bookmarks.map(b => `
        <div class="sidebar-item" data-url="${escapeHtml(b.url)}">
            <span class="sidebar-item-text">${escapeHtml(b.title)}</span>
            <button class="sidebar-item-remove" data-url="${escapeHtml(b.url)}">×</button>
        </div>
    `).join('');
    elements.bookmarksList.querySelectorAll('.sidebar-item').forEach(item => {
        item.addEventListener('click', e => { if (!e.target.classList.contains('sidebar-item-remove')) navigate(item.dataset.url); });
    });
    elements.bookmarksList.querySelectorAll('.sidebar-item-remove').forEach(btn => {
        btn.addEventListener('click', e => { e.stopPropagation(); removeBookmark(btn.dataset.url); });
    });
}

function addToHistory(url, title) {
    if (!url || url === DEFAULT_URL || url.startsWith('data:')) return;
    state.history = state.history.filter(h => h.url !== url);
    state.history.unshift({ id: generateId(), url, title: title || url, visitedAt: Date.now() });
    if (state.history.length > 100) state.history = state.history.slice(0, 100);
    saveToStorage();
    renderHistory();
}

function renderHistory() {
    if (!elements.historyList) return;
    if (state.history.length === 0) {
        elements.historyList.innerHTML = '<div class="sidebar-empty">No history</div>';
        return;
    }
    elements.historyList.innerHTML = state.history.slice(0, 20).map(h => `
        <div class="sidebar-item" data-url="${escapeHtml(h.url)}"><span class="sidebar-item-text">${escapeHtml(h.title)}</span></div>
    `).join('');
    elements.historyList.querySelectorAll('.sidebar-item').forEach(item => {
        item.addEventListener('click', () => navigate(item.dataset.url));
    });
}

// ========================================
// Tools, Password Manager, etc.
// ========================================

function toggleToolsPanel() { elements.toolsPanel?.classList.toggle('open'); }
function togglePasswordPanel() { elements.passwordPanel?.classList.toggle('open'); if (elements.passwordPanel?.classList.contains('open')) renderPasswords(); }
function toggleSidebar() { state.sidebarOpen = !state.sidebarOpen; elements.sidebar?.classList.toggle('open', state.sidebarOpen); }

async function takeScreenshot() {
    const webview = getActiveWebview();
    if (!webview) return;
    try {
        const image = await webview.capturePage();
        const link = document.createElement('a');
        link.href = image.toDataURL();
        link.download = `nova-screenshot-${Date.now()}.png`;
        link.click();
        showToast('📸 Screenshot saved!');
    } catch (e) { showToast('Screenshot failed'); }
}

function handleTool(tool) {
    elements.toolsPanel?.classList.remove('open');
    const webview = getActiveWebview();
    switch (tool) {
        case 'screenshot': takeScreenshot(); break;
        case 'pip': webview?.executeJavaScript('document.querySelector("video")?.requestPictureInPicture()'); break;
        case 'reading': webview?.executeJavaScript('document.body.style.maxWidth="700px";document.body.style.margin="0 auto";document.body.style.fontSize="18px";document.body.style.lineHeight="1.8"'); showToast('Reading mode'); break;
        case 'translate': const tab = state.tabs.find(t => t.id === state.activeTabId); if (tab?.url) navigate(`https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(tab.url)}`); break;
        case 'fullscreen': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); break;
    }
}

function renderPasswords(filter = '') {
    if (!elements.passwordList) return;
    const filtered = state.passwords.filter(p => p.website.toLowerCase().includes(filter.toLowerCase()) || p.username.toLowerCase().includes(filter.toLowerCase()));
    if (filtered.length === 0) {
        elements.passwordList.innerHTML = '<div class="password-empty"><div class="password-empty-icon">🔐</div><p>No passwords</p></div>';
        return;
    }
    elements.passwordList.innerHTML = filtered.map((p, i) => `
        <div class="password-item" data-index="${i}">
            <div class="password-item-icon">🔑</div>
            <div class="password-item-info"><div class="password-item-site">${escapeHtml(p.website)}</div><div class="password-item-user">${escapeHtml(p.username)}</div></div>
            <div class="password-item-actions"><button class="password-item-btn" data-action="copy">📋</button><button class="password-item-btn" data-action="delete">🗑️</button></div>
        </div>
    `).join('');
    elements.passwordList.querySelectorAll('.password-item-btn').forEach(btn => {
        btn.addEventListener('click', e => {
            e.stopPropagation();
            const index = parseInt(btn.closest('.password-item').dataset.index);
            if (btn.dataset.action === 'copy') { navigator.clipboard.writeText(state.passwords[index].password); showToast('Copied!'); }
            else { state.passwords.splice(index, 1); saveToStorage(); renderPasswords(filter); }
        });
    });
}

// ========================================
// Event Listeners
// ========================================

function initEventListeners() {
    elements.minimizeBtn?.addEventListener('click', () => window.electronAPI?.minimizeWindow());
    elements.maximizeBtn?.addEventListener('click', () => window.electronAPI?.maximizeWindow());
    elements.closeBtn?.addEventListener('click', () => window.electronAPI?.closeWindow());
    elements.newTabBtn?.addEventListener('click', () => createTab(DEFAULT_URL, true));
    elements.backBtn?.addEventListener('click', goBack);
    elements.forwardBtn?.addEventListener('click', goForward);
    elements.refreshBtn?.addEventListener('click', refresh);
    elements.homeBtn?.addEventListener('click', goHome);
    elements.urlBar?.addEventListener('keydown', e => { if (e.key === 'Enter') { navigate(elements.urlBar.value); elements.urlBar.blur(); } });
    elements.urlBar?.addEventListener('focus', () => elements.urlBar?.select());
    elements.bookmarkBtn?.addEventListener('click', toggleBookmark);
    elements.addBookmarkBtn?.addEventListener('click', toggleBookmark);
    elements.clearHistoryBtn?.addEventListener('click', () => { state.history = []; saveToStorage(); renderHistory(); });
    elements.sidebarToggle?.addEventListener('click', toggleSidebar);
    elements.agentToggle?.addEventListener('click', toggleAgentPanel);
    elements.agentClose?.addEventListener('click', toggleAgentPanel);
    elements.agentNewChat?.addEventListener('click', () => Agent.clearChat());
    elements.agentInput?.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            const msg = elements.agentInput.value.trim();
            if (msg) { elements.agentInput.value = ''; Agent.processMessage(msg); }
        }
    });
    elements.agentSendBtn?.addEventListener('click', () => {
        const msg = elements.agentInput?.value.trim();
        if (msg) { elements.agentInput.value = ''; Agent.processMessage(msg); }
    });
    elements.agentAttachBtn?.addEventListener('click', () => { if (!state.agentPanelOpen) toggleAgentPanel(); Agent.processMessage('Summarize this page'); });
    elements.toolsBtn?.addEventListener('click', toggleToolsPanel);
    elements.closeToolsBtn?.addEventListener('click', () => elements.toolsPanel?.classList.remove('open'));
    elements.splitScreenBtn?.addEventListener('click', () => { elements.splitWebviewContainer.style.display = elements.splitWebviewContainer.style.display === 'none' ? 'flex' : 'none'; showToast('Split screen toggled'); });
    elements.passwordBtn?.addEventListener('click', togglePasswordPanel);
    elements.closePasswordBtn?.addEventListener('click', () => elements.passwordPanel?.classList.remove('open'));
    elements.passwordSearch?.addEventListener('input', e => renderPasswords(e.target.value));
    elements.downloadsBtn?.addEventListener('click', () => elements.downloadsPanel?.classList.toggle('open'));
    elements.closeDownloadsBtn?.addEventListener('click', () => elements.downloadsPanel?.classList.remove('open'));
    elements.menuBtn?.addEventListener('click', e => { e.stopPropagation(); elements.menuDropdown?.classList.toggle('open'); });
    document.querySelectorAll('.tool-item').forEach(item => item.addEventListener('click', () => handleTool(item.dataset.tool)));
    document.querySelectorAll('.menu-item').forEach(item => item.addEventListener('click', () => { elements.menuDropdown?.classList.remove('open'); handleMenuAction(item.dataset.action); }));
    document.addEventListener('click', e => { if (!e.target.closest('.menu-dropdown') && !e.target.closest('.menu-btn')) elements.menuDropdown?.classList.remove('open'); });
    elements.onboardingSkip?.addEventListener('click', completeOnboarding);
    elements.onboardingNext?.addEventListener('click', nextOnboardingSlide);
    document.querySelectorAll('.onboarding-dots .dot').forEach(dot => dot.addEventListener('click', () => updateOnboardingSlide(parseInt(dot.dataset.slide))));
    document.addEventListener('keydown', e => {
        const ctrl = e.ctrlKey || e.metaKey;
        if (ctrl && e.key === 't') { e.preventDefault(); createTab(DEFAULT_URL, true); }
        else if (ctrl && e.key === 'w') { e.preventDefault(); if (state.activeTabId) closeTab(state.activeTabId); }
        else if (ctrl && e.key === 'l') { e.preventDefault(); elements.urlBar?.focus(); elements.urlBar?.select(); }
        else if (ctrl && e.key === 'r' || e.key === 'F5') { e.preventDefault(); refresh(); }
        else if (e.key === 'F12') { e.preventDefault(); getActiveWebview()?.openDevTools(); }
    });
    Agent.initSuggestions();
}

function handleMenuAction(action) {
    switch (action) {
        case 'new-tab': createTab(DEFAULT_URL, true); break;
        case 'split-screen': elements.splitWebviewContainer.style.display = elements.splitWebviewContainer.style.display === 'none' ? 'flex' : 'none'; break;
        case 'tools': toggleToolsPanel(); break;
        case 'passwords': togglePasswordPanel(); break;
        case 'bookmarks': case 'history': elements.sidebar?.classList.add('open'); state.sidebarOpen = true; break;
        case 'downloads': elements.downloadsPanel?.classList.toggle('open'); break;
        case 'devtools': getActiveWebview()?.openDevTools(); break;
    }
}

// ========================================
// Initialize
// ========================================

function init() {
    loadFromStorage();
    showOnboarding();
    renderBookmarks();
    renderHistory();
    initEventListeners();
    createTab(DEFAULT_URL, true);
    console.log('Nova Browser initialized with Advanced AI Agent');
}

document.addEventListener('DOMContentLoaded', init);
