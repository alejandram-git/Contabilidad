document.addEventListener('DOMContentLoaded', () => {

    const checkAuth = () => {
        const storedUser = localStorage.getItem('contabilidadUser');
        const isLoggedIn = localStorage.getItem('isLoggedIn');
        let isDefaultPassword = true;

        if (storedUser) {
            const currentUser = JSON.parse(storedUser);
            isDefaultPassword = currentUser.isDefault !== undefined ? currentUser.isDefault : false;
        }

        if (isLoggedIn !== 'true' || isDefaultPassword) {
            window.location.href = 'index.html';
        }

        return storedUser ? JSON.parse(storedUser) : null;
    };

    const currentUser = checkAuth();
    if (!currentUser) return;

    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

    // Elements
    const transactionForm = document.getElementById('transaction-form');
    const totalBalanceEl = document.getElementById('total-balance');
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    const transactionsList = document.getElementById('transactions-list');
    const logoutBtn = document.getElementById('logout-btn');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const currentDateEl = document.getElementById('current-date');
    const toast = document.getElementById('toast');
    const displayUsername = document.getElementById('display-username');

    // Navigation Elements
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');
    const viewTitle = document.getElementById('view-title');

    // Chart Variables
    let flowChartInstance = null;
    let trendChartInstance = null;

    // --- Helper Functions ---
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const showToast = (message, icon = 'ri-notification-3-line') => {
        toast.innerHTML = `<i class="${icon}"></i> <span>${message}</span>`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    };

    const updateDate = () => {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        currentDateEl.innerText = new Date().toLocaleDateString('es-ES', options);
    };

    // --- Logout ---
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('isLoggedIn');
        showToast('Sesión cerrada', 'ri-logout-circle-line');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    });

    // --- Navigation Logic ---
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetViewId = item.getAttribute('data-view');
            if (!targetViewId) return;

            // Update active state on nav
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            // Find all view sections and hide them
            viewSections.forEach(sec => {
                sec.style.display = 'none';
                sec.classList.remove('active');
            });

            // Show target view
            const targetView = document.getElementById(targetViewId);
            if (targetView) {
                targetView.style.display = 'flex';
                // slight delay for transition
                setTimeout(() => targetView.classList.add('active'), 10);
                
                // Update Title
                viewTitle.innerText = item.innerText.trim() === 'Resumen' ? 'Panel de Control' : 'Reportes y Gráficos';

                // If going to reports, update charts to ensure sizing is fully updated
                if (targetViewId === 'view-reportes') {
                    updateCharts();
                }
            }
        });
    });

    // --- Dashboard Logic ---
    const updateSummary = () => {
        const income = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
        const expense = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
        const balance = income - expense;

        totalIncomeEl.innerText = formatCurrency(income);
        totalExpenseEl.innerText = formatCurrency(expense);
        totalBalanceEl.innerText = formatCurrency(balance);
    };

    const renderTransactions = () => {
        transactionsList.innerHTML = '';
        
        if (transactions.length === 0) {
            transactionsList.innerHTML = `
                <div class="empty-state">
                    <i class="ri-heart-3-line"></i>
                    <p>¡Aún no hay movimientos!</p>
                </div>
            `;
            return;
        }

        // Descending order
        const sortedTrans = [...transactions].sort((a, b) => b.id - a.id);

        sortedTrans.forEach(t => {
            const isIncome = t.type === 'income';
            const icon = isIncome ? 'ri-arrow-right-up-line' : 'ri-arrow-right-down-line';
            const sign = isIncome ? '+' : '-';
            
            // Method badge
            let methodBadge = '';
            if (t.method) {
                let methodIcon = 'ri-money-dollar-circle-line';
                let methodName = 'Efectivo';
                
                if (t.method === 'tarjeta') {
                    methodIcon = 'ri-bank-card-line';
                    methodName = 'Tarjeta';
                } else if (t.method === 'transferencia') {
                    methodIcon = 'ri-arrow-left-right-line';
                    methodName = 'Transf.';
                }
                
                methodBadge = `<span style="font-size: 0.75rem; background: rgba(0,0,0,0.05); padding: 2px 6px; border-radius: 4px; margin-left: 5px;"><i class="${methodIcon}"></i> ${methodName}</span>`;
            }
            
            const div = document.createElement('div');
            div.className = `transaction-item trans-item-${t.type}`;
            div.innerHTML = `
                <div class="trans-left">
                    <div class="trans-icon"><i class="${icon}"></i></div>
                    <div class="trans-details">
                        <h4>${t.desc}</h4>
                        <small>${t.date} ${methodBadge}</small>
                    </div>
                </div>
                <div class="trans-right">
                    <div class="trans-amount">${sign} ${formatCurrency(t.amount)}</div>
                    <button class="btn-icon delete-btn" data-id="${t.id}"><i class="ri-delete-bin-line"></i></button>
                </div>
            `;
            transactionsList.appendChild(div);
        });

        // Add delete listeners
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.getAttribute('data-id'));
                deleteTransaction(id);
            });
        });
    };

    const updateCharts = () => {
        const flowCtx = document.getElementById('flowChart');
        const trendCtx = document.getElementById('trendChart');
        if (!flowCtx || !trendCtx) return;

        const incomeTotal = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
        const expenseTotal = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);

        // Handle empty state for Doughnut
        if (incomeTotal === 0 && expenseTotal === 0) {
            flowCtx.style.display = 'none';
            document.getElementById('chart-empty-state-doughnut').style.display = 'flex';
        } else {
            flowCtx.style.display = 'block';
            document.getElementById('chart-empty-state-doughnut').style.display = 'none';
            
            if (flowChartInstance) flowChartInstance.destroy();
            flowChartInstance = new Chart(flowCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Ingresos', 'Egresos'],
                    datasets: [{
                        data: [incomeTotal, expenseTotal],
                        backgroundColor: ['#10ac84', '#ee5253'],
                        borderWidth: 0,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            });
        }

        // Handle Trend Line Chart
        if (transactions.length === 0) {
            trendCtx.style.display = 'none';
            document.getElementById('chart-empty-state-line').style.display = 'flex';
        } else {
            trendCtx.style.display = 'block';
            document.getElementById('chart-empty-state-line').style.display = 'none';

            // Extract Oldest first
            const sorted = [...transactions].sort((a, b) => a.id - b.id); 
            const dateMap = {};
            sorted.forEach(t => {
                if (!dateMap[t.date]) dateMap[t.date] = { income: 0, expense: 0 };
                dateMap[t.date][t.type] += t.amount;
            });

            const labels = Object.keys(dateMap);
            const incomeData = labels.map(l => dateMap[l].income);
            const expenseData = labels.map(l => dateMap[l].expense);

            if (trendChartInstance) trendChartInstance.destroy();
            trendChartInstance = new Chart(trendCtx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Ingresos',
                            data: incomeData,
                            borderColor: '#10ac84',
                            backgroundColor: 'rgba(16, 172, 132, 0.1)',
                            borderWidth: 2,
                            fill: true,
                            tension: 0.4
                        },
                        {
                            label: 'Egresos',
                            data: expenseData,
                            borderColor: '#ee5253',
                            backgroundColor: 'rgba(238, 82, 83, 0.1)',
                            borderWidth: 2,
                            fill: true,
                            tension: 0.4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'top' }
                    },
                    scales: {
                        y: { beginAtZero: true }
                    }
                }
            });
        }
    };

    transactionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const type = document.querySelector('input[name="type"]:checked').value;
        const method = document.querySelector('input[name="payment_method"]:checked').value;
        const desc = document.getElementById('desc').value.trim();
        const amount = parseFloat(document.getElementById('amount').value);

        if (!desc || isNaN(amount) || amount <= 0) {
            showToast('Por favor, ingresa datos válidos', 'ri-error-warning-line');
            return;
        }

        const newTrans = {
            id: Date.now(),
            type,
            method,
            desc,
            amount,
            date: new Date().toLocaleDateString('es-ES')
        };

        transactions.push(newTrans);
        localStorage.setItem('transactions', JSON.stringify(transactions));
        
        transactionForm.reset();
        renderTransactions();
        updateSummary();
        updateCharts();
        showToast('Movimiento registrado 💖', 'ri-magic-line');
    });

    const deleteTransaction = (id) => {
        transactions = transactions.filter(t => t.id !== id);
        localStorage.setItem('transactions', JSON.stringify(transactions));
        renderTransactions();
        updateSummary();
        updateCharts();
        showToast('Movimiento eliminado', 'ri-delete-bin-line');
    };

    clearHistoryBtn.addEventListener('click', () => {
        if (transactions.length === 0) return;
        if (confirm('¿Estás segura de que deseas limpiar todo el historial?')) {
            transactions = [];
            localStorage.setItem('transactions', JSON.stringify(transactions));
            renderTransactions();
            updateSummary();
            updateCharts();
            showToast('Historial limpio ✨', 'ri-sparkling-fill');
        }
    });

    // Initialize Dashboard
    updateDate();
    displayUsername.innerText = currentUser.username.charAt(0).toUpperCase() + currentUser.username.slice(1);
    renderTransactions();
    updateSummary();
    updateCharts();

});
