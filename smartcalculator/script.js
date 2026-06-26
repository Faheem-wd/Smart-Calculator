/**
 * Smart Calculator Suite - Main Script
 * Organized into modular components for clarity and performance.
 */

// --- Constants & State ---
const AppConfig = {
    themeKey: 'smart_calc_theme',
    historyKey: 'smart_calc_history',
    maxHistory: 20,
    apiBase: 'https://open.er-api.com/v6/latest'
};

const State = {
    theme: localStorage.getItem(AppConfig.themeKey) || 'light',
    history: JSON.parse(localStorage.getItem(AppConfig.historyKey)) || [],
    currencyRates: {}
};

// --- Utility Functions ---
const Utils = {
    animate(element, start, end, duration, formatFn, easing = 'outExpo') {
        let startTimestamp = null;
        
        const easings = {
            outExpo: (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
            outBack: (t) => {
                const c1 = 1.70158;
                const c3 = c1 + 1;
                return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
            }
        };

        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const elapsed = timestamp - startTimestamp;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = (easings[easing] || easings.outExpo)(progress);
            const current = easedProgress * (end - start) + start;
            element.innerText = formatFn(current);
            if (progress < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
    },

    formatCurrency: (val) => `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    formatNumber: (val, decimals = 1) => val.toFixed(decimals),
    formatPercent: (val) => (val % 1 === 0 ? val.toFixed(0) : val.toFixed(2))
};

// --- History Manager ---
const HistoryManager = {
    save(type, desc, result) {
        const entry = {
            id: Date.now(),
            type, desc, result,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        State.history.unshift(entry);
        if (State.history.length > AppConfig.maxHistory) State.history.pop();
        localStorage.setItem(AppConfig.historyKey, JSON.stringify(State.history));
        this.render();
    },

    render() {
        const list = document.getElementById('history-list');
        if (!list) return;
        if (State.history.length === 0) {
            list.innerHTML = '<div class="empty-history">No calculations yet</div>';
            return;
        }
        list.innerHTML = State.history.map(item => `
            <div class="history-item">
                <span class="type">${item.type}</span>
                <div class="desc">${item.desc}</div>
                <div class="result">${item.result}</div>
                <span class="time">${item.time}</span>
            </div>
        `).join('');
    },

    clear() {
        State.history = [];
        localStorage.removeItem(AppConfig.historyKey);
        this.render();
    },

    async exportPDF() {
        if (State.history.length === 0) return alert("No history to export");
        const element = document.getElementById('history-list');
        const opt = {
            margin: 1,
            filename: 'calculator-history.pdf',
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        try {
            await html2pdf().set(opt).from(element).save();
        } catch (err) {
            console.error("PDF Export failed:", err);
        }
    }
};

// --- UI Controller ---
const UI = {
    init() {
        this.applyTheme(State.theme);
        this.setupEventListeners();
        HistoryManager.render();
        
        // Show the first calculator by default
        const firstNavItem = document.querySelector('.nav-item[data-target]');
        if (firstNavItem) {
            this.navigateTo(firstNavItem);
        }
    },

    setupEventListeners() {
        // Theme toggle listener
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) {
            themeBtn.onclick = (e) => {
                e.preventDefault();
                this.toggleTheme();
            };
        }
        
        // Navigation sidebar items
        document.querySelectorAll('.nav-item[data-target]').forEach(item => {
            item.onclick = (e) => {
                e.preventDefault();
                this.navigateTo(item);
            };
        });

        // History Panel
        const histToggle = document.getElementById('history-toggle');
        const histClose = document.getElementById('close-history');
        const histPanel = document.getElementById('history-panel');

        if (histToggle) histToggle.onclick = () => histPanel.classList.toggle('open');
        if (histClose) histClose.onclick = () => histPanel.classList.remove('open');

        // History Footer Buttons
        const clearBtn = document.getElementById('clear-history');
        const exportBtn = document.getElementById('export-history');

        if (clearBtn) clearBtn.onclick = () => HistoryManager.clear();
        if (exportBtn) exportBtn.onclick = () => HistoryManager.exportPDF();
    },

    toggleTheme() {
        const currentTheme = document.body.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(newTheme);
    },

    applyTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        State.theme = theme;
        localStorage.setItem(AppConfig.themeKey, theme);
        
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) {
            const icon = themeBtn.querySelector('i');
            if (icon) {
                icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
            }
        }
    },

    navigateTo(item) {
        const targetId = item.dataset.target;
        const targetEl = document.getElementById(targetId);
        
        if (!targetEl) return;

        // 1. Update Navigation UI
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        // 2. Switch Visibility (Tabbed Logic)
        const allCards = document.querySelectorAll('.calc-card');
        allCards.forEach(card => {
            card.classList.remove('active');
            card.style.display = 'none'; // Force hide
        });

        targetEl.style.display = 'flex'; // Force show
        // Small timeout to trigger animation
        setTimeout(() => targetEl.classList.add('active'), 10);
        
        // 3. Perfect Scroll to Top
        const header = document.querySelector('.main-header');
        const headerHeight = header ? header.offsetHeight : 0;
        
        // Scroll to the very top of the app wrapper to ensure no "empty space"
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

        // 4. Feedback
        targetEl.classList.add('card-highlight');
        setTimeout(() => targetEl.classList.remove('card-highlight'), 1000);
    },

    showLoader(cardId) {
        const card = document.getElementById(cardId);
        let loader = card.querySelector('.loading-overlay');
        if (!loader) {
            loader = document.createElement('div');
            loader.className = 'loading-overlay';
            loader.innerHTML = '<div class="spinner"></div>';
            card.appendChild(loader);
        }
        setTimeout(() => loader.classList.add('active'), 10);
        return loader;
    },

    hideLoader(loader) {
        if (loader) loader.classList.remove('active');
    }
};

// --- Calculator Modules ---

const SimpleCalc = {
    expression: '',
    display: '0',
    shouldResetScreen: false,

    appendNumber(num) {
        if (this.display === '0' || this.shouldResetScreen) {
            this.display = num;
            this.shouldResetScreen = false;
        } else {
            if (num === '.' && this.display.includes('.')) return;
            this.display += num;
        }
        this.updateDisplay();
    },

    appendOperator(op) {
        if (this.shouldResetScreen) this.shouldResetScreen = false;
        if (this.expression !== '' && this.display === '') return;
        
        this.expression += `${this.display} ${op} `;
        this.display = '0';
        this.updateDisplay();
    },

    clear() {
        this.expression = '';
        this.display = '0';
        this.updateDisplay();
    },

    delete() {
        if (this.display.length > 1) {
            this.display = this.display.slice(0, -1);
        } else {
            this.display = '0';
        }
        this.updateDisplay();
    },

    calculate() {
        if (this.expression === '') return;
        const fullExpr = this.expression + this.display;
        try {
            // Using Function instead of eval for slightly better safety
            const result = new Function(`return ${fullExpr.replace(/×/g, '*').replace(/÷/g, '/')}`)();
            const formattedResult = Number.isInteger(result) ? result : parseFloat(result.toFixed(8));
            
            HistoryManager.save('Simple', fullExpr, formattedResult.toString());
            
            this.display = formattedResult.toString();
            this.expression = '';
            this.shouldResetScreen = true;
            this.updateDisplay();
        } catch (e) {
            alert("Invalid Expression");
            this.clear();
        }
    },

    updateDisplay() {
        document.getElementById('simple-display').innerText = this.display;
        document.getElementById('simple-expression').innerText = this.expression;
    }
};

const SciCalc = {
    expression: '',
    display: '0',
    shouldResetScreen: false,

    appendNumber(num) {
        if (this.display === '0' || this.shouldResetScreen) {
            this.display = num;
            this.shouldResetScreen = false;
        } else {
            if (num === '.' && this.display.includes('.')) return;
            this.display += num;
        }
        this.updateDisplay();
    },

    appendOperator(op) {
        if (this.shouldResetScreen) this.shouldResetScreen = false;
        this.display += op;
        this.updateDisplay();
    },

    appendFunc(func) {
        if (this.display === '0' || this.shouldResetScreen) {
            this.display = func;
            this.shouldResetScreen = false;
        } else {
            this.display += func;
        }
        this.updateDisplay();
    },

    appendConst(c) {
        const val = c === 'pi' ? Math.PI.toFixed(6) : Math.E.toFixed(6);
        if (this.display === '0' || this.shouldResetScreen) {
            this.display = val;
            this.shouldResetScreen = false;
        } else {
            this.display += val;
        }
        this.updateDisplay();
    },

    clear() {
        this.expression = '';
        this.display = '0';
        this.updateDisplay();
    },

    delete() {
        if (this.display.length > 1) {
            this.display = this.display.slice(0, -1);
        } else {
            this.display = '0';
        }
        this.updateDisplay();
    },

    calculate() {
        let mathExpr = this.display
            .replace(/sin\(/g, 'Math.sin(')
            .replace(/cos\(/g, 'Math.cos(')
            .replace(/tan\(/g, 'Math.tan(')
            .replace(/log\(/g, 'Math.log10(')
            .replace(/ln\(/g, 'Math.log(')
            .replace(/sqrt\(/g, 'Math.sqrt(')
            .replace(/\^/g, '**')
            .replace(/π/g, 'Math.PI')
            .replace(/e/g, 'Math.E');

        try {
            const result = new Function(`return ${mathExpr}`)();
            const formattedResult = Number.isInteger(result) ? result : parseFloat(result.toFixed(8));
            
            HistoryManager.save('Scientific', this.display, formattedResult.toString());
            
            this.expression = this.display + ' =';
            this.display = formattedResult.toString();
            this.shouldResetScreen = true;
            this.updateDisplay();
        } catch (e) {
            alert("Invalid Expression");
            this.clear();
        }
    },

    updateDisplay() {
        document.getElementById('sci-display').innerText = this.display;
        document.getElementById('sci-expression').innerText = this.expression;
    }
};

const BMICalc = {
    heightUnit: 'cm',
    weightUnit: 'kg',

    init() {
        this.setupToggles();
    },

    setupToggles() {
        document.querySelectorAll('#height-unit-toggle button').forEach(btn => {
            btn.onclick = () => {
                this.heightUnit = btn.dataset.unit;
                document.querySelectorAll('#height-unit-toggle button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('height-cm-group').classList.toggle('hidden', this.heightUnit !== 'cm');
                document.getElementById('height-ft-group').classList.toggle('hidden', this.heightUnit === 'cm');
            };
        });

        document.querySelectorAll('#weight-unit-toggle button').forEach(btn => {
            btn.onclick = () => {
                this.weightUnit = btn.dataset.unit;
                document.querySelectorAll('#weight-unit-toggle button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('weight-kg-group').classList.toggle('hidden', this.weightUnit !== 'kg');
                document.getElementById('weight-lbs-group').classList.toggle('hidden', this.weightUnit === 'kg');
            };
        });
    },

    calculate() {
        let h, w;
        if (this.heightUnit === 'cm') {
            const cm = parseFloat(document.getElementById('bmi-height-cm').value);
            if (!cm || cm < 50 || cm > 300) return alert("Invalid Height");
            h = cm / 100;
        } else {
            const ft = parseFloat(document.getElementById('bmi-height-ft').value) || 0;
            const inch = parseFloat(document.getElementById('bmi-height-in').value) || 0;
            h = (ft * 12 + inch) * 0.0254;
        }

        if (this.weightUnit === 'kg') {
            w = parseFloat(document.getElementById('bmi-weight-kg').value);
        } else {
            w = parseFloat(document.getElementById('bmi-weight-lbs').value) * 0.453592;
        }

        if (!w || w < 20) return alert("Invalid Weight");
        const bmi = w / (h * h);
        this.display(bmi);
        HistoryManager.save('BMI', `${w.toFixed(1)}kg, ${h.toFixed(2)}m`, `BMI: ${bmi.toFixed(1)}`);
    },

    display(bmi) {
        const res = document.getElementById('bmi-result-box');
        res.classList.remove('hidden');
        Utils.animate(document.getElementById('bmi-value'), 0, bmi, 1000, (v) => v.toFixed(1), 'outExpo');
        
        let cat, cls, pct;
        if (bmi < 18.5) { cat = "Underweight"; cls = "cat-underweight"; pct = (bmi / 18.5) * 18.5; }
        else if (bmi < 25) { cat = "Normal"; cls = "cat-normal"; pct = 18.5 + ((bmi - 18.5) / 6.5) * 6.5; }
        else if (bmi < 30) { cat = "Overweight"; cls = "cat-overweight"; pct = 25 + ((bmi - 25) / 5) * 5; }
        else { cat = "Obese"; cls = "cat-obese"; pct = 30 + ((bmi - 30) / 10) * 10; }

        const catEl = document.getElementById('bmi-category');
        catEl.innerText = cat;
        catEl.className = `bmi-category ${cls}`;
        document.getElementById('bmi-pointer').style.left = `${Math.min(pct, 100)}%`;
    },

    clear() {
        document.querySelectorAll('#bmi-card input').forEach(i => i.value = '');
        document.getElementById('bmi-result-box').classList.add('hidden');
    }
};

const LoanCalc = {
    unit: 'years',

    init() {
        document.querySelectorAll('#tenure-unit-toggle button').forEach(btn => {
            btn.onclick = () => {
                this.unit = btn.dataset.unit;
                document.querySelectorAll('#tenure-unit-toggle button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('tenure-label').innerText = `Loan Tenure (${this.unit === 'years' ? 'Years' : 'Months'})`;
            };
        });
    },

    calculate() {
        const amt = parseFloat(document.getElementById('loan-amount').value);
        const rate = parseFloat(document.getElementById('loan-rate').value);
        const tenure = parseFloat(document.getElementById('loan-tenure').value);

        if (!amt || !rate || !tenure) return alert("Fill all fields");

        const mRate = rate / 12 / 100;
        const months = this.unit === 'years' ? tenure * 12 : tenure;
        const emi = (amt * mRate * Math.pow(1 + mRate, months)) / (Math.pow(1 + mRate, months) - 1);
        const total = emi * months;
        const interest = total - amt;

        document.getElementById('loan-result-box').classList.remove('hidden');
        Utils.animate(document.getElementById('loan-emi-value'), 0, emi, 1200, Utils.formatCurrency, 'outExpo');
        Utils.animate(document.getElementById('loan-total-interest'), 0, interest, 1200, Utils.formatCurrency, 'outExpo');
        Utils.animate(document.getElementById('loan-total-payment'), 0, total, 1200, Utils.formatCurrency, 'outExpo');

        const pPct = (amt / total) * 100;
        document.getElementById('bar-principal').style.width = `${pPct}%`;
        document.getElementById('bar-interest').style.width = `${100 - pPct}%`;
        
        HistoryManager.save('Loan', `$${amt.toLocaleString()} @ ${rate}%`, `EMI: $${emi.toFixed(2)}`);
    },

    clear() {
        document.querySelectorAll('#loan-card input').forEach(i => i.value = '');
        document.getElementById('loan-result-box').classList.add('hidden');
    }
};

const AgeCalc = {
    calculate() {
        const dobStr = document.getElementById('age-dob').value;
        if (!dobStr) return alert("Select DOB");
        const dob = new Date(dobStr);
        const now = new Date();
        if (dob > now) return alert("Invalid date");

        let y = now.getFullYear() - dob.getFullYear();
        let m = now.getMonth() - dob.getMonth();
        let d = now.getDate() - dob.getDate();

        if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
        if (m < 0) { y--; m += 12; }

        const totalDays = Math.floor((now - dob) / 86400000);
        const nextBday = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
        if (nextBday < now) nextBday.setFullYear(now.getFullYear() + 1);
        const toBday = Math.ceil((nextBday - now) / 86400000);

        document.getElementById('age-result-box').classList.remove('hidden');
        Utils.animate(document.getElementById('age-years'), 0, y, 1000, (v) => v.toFixed(0), 'outBack');
        Utils.animate(document.getElementById('age-months'), 0, m, 1000, (v) => v.toFixed(0), 'outBack');
        Utils.animate(document.getElementById('age-days'), 0, d, 1000, (v) => v.toFixed(0), 'outBack');
        Utils.animate(document.getElementById('age-total-days'), 0, totalDays, 1200, (v) => v.toFixed(0), 'outExpo');
        document.getElementById('age-next-birthday').innerText = `${toBday} Days`;

        HistoryManager.save('Age', `Born: ${dob.toLocaleDateString()}`, `${y}y ${m}m ${d}d`);
    },

    clear() {
        document.getElementById('age-dob').value = '';
        document.getElementById('age-result-box').classList.add('hidden');
    }
};

const PctCalc = {
    mode: 'basic',

    init() {
        document.querySelectorAll('#pct-mode-toggle button').forEach(btn => {
            btn.onclick = () => {
                this.mode = btn.dataset.mode;
                document.querySelectorAll('#pct-mode-toggle button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.querySelectorAll('.pct-mode-group').forEach(g => g.classList.add('hidden'));
                document.getElementById(`pct-mode-${this.mode}`).classList.remove('hidden');
                document.getElementById('pct-result-box').classList.add('hidden');
            };
        });
    },

    calculate() {
        let res = 0, txt = '', cls = '', desc = '';
        if (this.mode === 'basic') {
            const x = parseFloat(document.getElementById('pct-basic-x').value);
            const y = parseFloat(document.getElementById('pct-basic-y').value);
            res = (x / 100) * y;
            desc = `${x}% of ${y}`;
        } else if (this.mode === 'fraction') {
            const x = parseFloat(document.getElementById('pct-frac-x').value);
            const y = parseFloat(document.getElementById('pct-frac-y').value);
            res = (x / y) * 100; txt = '%';
            desc = `${x} is what % of ${y}`;
        } else {
            const x = parseFloat(document.getElementById('pct-change-x').value);
            const y = parseFloat(document.getElementById('pct-change-y').value);
            res = ((y - x) / Math.abs(x)) * 100;
            txt = res > 0 ? 'Increase' : (res < 0 ? 'Decrease' : 'No Change');
            cls = res > 0 ? 'status-increase' : (res < 0 ? 'status-decrease' : '');
            desc = `${x} to ${y}`;
        }

        if (isNaN(res)) return alert("Invalid inputs");
        
        document.getElementById('pct-result-box').classList.remove('hidden');
        Utils.animate(document.getElementById('pct-value'), 0, res, 1000, Utils.formatPercent, 'outExpo');
        const statusEl = document.getElementById('pct-status');
        statusEl.innerText = txt;
        statusEl.className = `pct-status ${cls}`;
        
        HistoryManager.save('Pct', desc, `${res.toFixed(2)}${this.mode !== 'basic' ? '%' : ''}`);
    },

    clear() {
        document.querySelectorAll('#pct-card input').forEach(i => i.value = '');
        document.getElementById('pct-result-box').classList.add('hidden');
    }
};

const CurrencyCalc = {
    async init() {
        try {
            const res = await fetch(`${AppConfig.apiBase}/USD`);
            const data = await res.json();
            State.currencyRates = data.rates;
            this.populateSelects();
            this.convert();
        } catch (err) {
            console.error("API Error", err);
        }
    },

    populateSelects() {
        const from = document.getElementById('curr-from');
        const to = document.getElementById('curr-to');
        const codes = Object.keys(State.currencyRates).sort();
        const html = codes.map(c => `<option value="${c}">${c}</option>`).join('');
        from.innerHTML = to.innerHTML = html;
        from.value = 'USD'; to.value = 'EUR';
    },

    async convert() {
        const amt = parseFloat(document.getElementById('curr-amount').value);
        const f = document.getElementById('curr-from').value;
        const t = document.getElementById('curr-to').value;
        if (!amt || amt <= 0) return;

        const loader = UI.showLoader('curr-card');
        try {
            const res = await fetch(`${AppConfig.apiBase}/${f}`);
            const data = await res.json();
            const rate = data.rates[t];
            const result = amt * rate;

            document.getElementById('curr-result-box').classList.remove('hidden');
            Utils.animate(document.getElementById('curr-value'), 0, result, 1200, (v) => `${v.toLocaleString(undefined, {minimumFractionDigits: 2})} ${t}`, 'outExpo');
            document.getElementById('curr-rate-info').innerText = `1 ${f} = ${rate.toFixed(4)} ${t}`;
            document.getElementById('curr-update-time').innerText = `Updated: ${new Date().toLocaleTimeString()}`;
            HistoryManager.save('Currency', `${amt} ${f} to ${t}`, `${result.toFixed(2)} ${t}`);
        } finally {
            UI.hideLoader(loader);
        }
    },

    swap() {
        const f = document.getElementById('curr-from');
        const t = document.getElementById('curr-to');
        [f.value, t.value] = [t.value, f.value];
        this.convert();
    }
};

// --- Initialization ---
window.onload = () => {
    UI.init();
    BMICalc.init();
    LoanCalc.init();
    PctCalc.init();
    CurrencyCalc.init();
    
    // Set default DOB
    document.getElementById('age-dob').valueAsDate = new Date(2000, 0, 1);
};
