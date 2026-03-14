document.addEventListener('DOMContentLoaded', () => {

    // --- State & Elements ---
    // Initialize users array from local storage, add default admin if empty
    let users = JSON.parse(localStorage.getItem('contabilidadUsers')) || [];
    if (users.length === 0) {
        users.push({ username: 'admin', password: '123', isDefault: true });
        localStorage.setItem('contabilidadUsers', JSON.stringify(users));
    }

    // Sections
    const loginSection = document.getElementById('login-section');
    const registerSection = document.getElementById('register-section');
    const changePwdSection = document.getElementById('change-password-section');

    // Forms
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const changePwdForm = document.getElementById('change-password-form');

    // Toggles
    const goToRegisterBtn = document.getElementById('go-to-register');
    const goToLoginBtn = document.getElementById('go-to-login');

    // Elements
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');
    const changePwdError = document.getElementById('change-pwd-error');
    const toast = document.getElementById('toast');

    // --- Helper Functions ---
    const showSection = (sectionEl) => {
        [loginSection, registerSection, changePwdSection].forEach(sec => {
            if (sec) sec.classList.remove('active');
        });
        setTimeout(() => {
            if (sectionEl) sectionEl.classList.add('active');
        }, 300); // small delay for smoother transition
    };

    const showToast = (message, icon = 'ri-notification-3-line') => {
        toast.innerHTML = `<i class="${icon}"></i> <span>${message}</span>`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    };

    // --- Auto Login Check & "Remember Username" ---
    if (localStorage.getItem('isLoggedIn') === 'true') {
        const storedUserHTML = localStorage.getItem('contabilidadUser');
        if (storedUserHTML) {
            const currentUserSession = JSON.parse(storedUserHTML);
            if (currentUserSession.isDefault) {
                showSection(changePwdSection);
            } else {
                window.location.href = 'dashboard.html';
            }
        }
    } else {
        // If not logged in, but we remembered the last user, fill the input
        const rememberedUser = localStorage.getItem('lastUsername');
        if (rememberedUser) {
            document.getElementById('login-username').value = rememberedUser;
        }
    }

    // --- Toggles ---
    if (goToRegisterBtn) {
        goToRegisterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showSection(registerSection);
        });
    }

    if (goToLoginBtn) {
        goToLoginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showSection(loginSection);
        });
    }

    // --- Login Logic ---
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const userVal = document.getElementById('login-username').value.trim();
            const passVal = document.getElementById('login-password').value;

            const existingUser = users.find(u => u.username === userVal && u.password === passVal);

            if (existingUser) {
                loginError.innerText = '';
                localStorage.setItem('isLoggedIn', 'true');
                localStorage.setItem('contabilidadUser', JSON.stringify(existingUser));
                // Remember username for next time
                localStorage.setItem('lastUsername', existingUser.username);

                if (existingUser.isDefault) {
                    showSection(changePwdSection);
                    showToast('Por favor, actualiza tu contraseña predeterminada.', 'ri-shield-keyhole-line');
                } else {
                    window.location.href = 'dashboard.html';
                }
            } else {
                loginError.innerText = 'Usuario o contraseña incorrectos';
            }
        });
    }

    // --- Register Logic ---
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const usernameVal = document.getElementById('reg-username').value.trim();
            const pwdVal = document.getElementById('reg-password').value;
            const confirmVal = document.getElementById('reg-confirm').value;

            if (usernameVal.length < 3) {
                registerError.innerText = 'El usuario debe tener al menos 3 caracteres';
                return;
            }

            if (pwdVal.length < 4) {
                registerError.innerText = 'La contraseña debe tener al menos 4 caracteres';
                return;
            }

            if (pwdVal !== confirmVal) {
                registerError.innerText = 'Las contraseñas no coinciden';
                return;
            }

            // Check if user already exists
            const existingUser = users.find(u => u.username === usernameVal);
            if (existingUser) {
                registerError.innerText = 'Este usuario ya existe';
                return;
            }

            // Create new user (not default, ready to use)
            const newUser = { username: usernameVal, password: pwdVal, isDefault: false };
            users.push(newUser);
            localStorage.setItem('contabilidadUsers', JSON.stringify(users));

            // Log them in immediately
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('contabilidadUser', JSON.stringify(newUser));
            
            registerError.innerText = '';
            showToast('¡Cuenta creada con éxito! 🎉', 'ri-user-smile-fill');

            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        });
    }

    // --- Change Password Logic ---
    if (changePwdForm) {
        changePwdForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newPwd = document.getElementById('new-password').value;
            const confirmPwd = document.getElementById('confirm-password').value;

            if (newPwd.length < 4) {
                changePwdError.innerText = 'La contraseña debe tener al menos 4 caracteres';
                return;
            }

            if (newPwd !== confirmPwd) {
                changePwdError.innerText = 'Las contraseñas no coinciden';
                return;
            }

            // Update user in session
            let currentUserSession = JSON.parse(localStorage.getItem('contabilidadUser'));
            currentUserSession.password = newPwd;
            currentUserSession.isDefault = false;
            localStorage.setItem('contabilidadUser', JSON.stringify(currentUserSession));

            // Update user in users array
            let userIndex = users.findIndex(u => u.username === currentUserSession.username);
            if (userIndex !== -1) {
                users[userIndex].password = newPwd;
                users[userIndex].isDefault = false;
                localStorage.setItem('contabilidadUsers', JSON.stringify(users));
            }

            changePwdError.innerText = '';
            showToast('Contraseña actualizada con éxito ✨', 'ri-check-double-line');
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        });
    }

});
