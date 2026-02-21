document.addEventListener('DOMContentLoaded', () => {
    // === EmailJS configuration (replace with your IDs) ===
    const EMAILJS_USER_ID = 'kVpZiHj1UgwpTApN_';
    const EMAILJS_SERVICE_ID = 'service_p7uytdd';
    const EMAILJS_TEMPLATE_ID = 'template_contact_ja';
    
    // === Spam Prevention Configuration ===
    const SPAM_PREVENTION = {
        // Rate limit: max submissions per time window (IP-based via localStorage simulation)
        MAX_SUBMISSIONS_PER_HOUR: 5,
        // Check interval for submission attempts
        SUBMISSION_CHECK_KEY: 'form_submissions',
        // Minimum time between submissions (seconds)
        MIN_TIME_BETWEEN_SUBMISSIONS: 3,
        // Form field validation patterns
        PATTERNS: {
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            phone: /^[\d\s\-()＋+]*$/,
            name: /^[a-zA-Z0-9ぁ-んァ-ヴー一-龥々ー\s\-！？。、・（）「」『』×÷・ 、。，．・：；''"（）}{≧≦＝≠≈≡∴∧∨¬∃∀∈∉∪∩⊆⊂⊇⊃]+$/
        }
    };
    
    // Helper: check spam submission rate
    function checkSubmissionRate() {
        const now = Date.now();
        const submissions = JSON.parse(localStorage.getItem(SPAM_PREVENTION.SUBMISSION_CHECK_KEY) || '[]');
        
        // Remove submissions older than 1 hour
        const oneHourAgo = now - (60 * 60 * 1000);
        const recentSubmissions = submissions.filter(time => time > oneHourAgo);
        
        if (recentSubmissions.length >= SPAM_PREVENTION.MAX_SUBMISSIONS_PER_HOUR) {
            return { allowed: false, reason: '申し訳ございません。送信回数の上限に達しました。しばらく経ってからお試しください。' };
        }
        
        // Check minimum time between submissions
        const lastSubmission = recentSubmissions[recentSubmissions.length - 1];
        if (lastSubmission && (now - lastSubmission) < (SPAM_PREVENTION.MIN_TIME_BETWEEN_SUBMISSIONS * 1000)) {
            return { allowed: false, reason: '送信が速すぎます。数秒待ってからお試しください。' };
        }
        
        return { allowed: true };
    }
    
    // Helper: record submission
    function recordSubmission() {
        const submissions = JSON.parse(localStorage.getItem(SPAM_PREVENTION.SUBMISSION_CHECK_KEY) || '[]');
        submissions.push(Date.now());
        localStorage.setItem(SPAM_PREVENTION.SUBMISSION_CHECK_KEY, JSON.stringify(submissions));
    }
    
    // Helper: validate form fields
    function validateFormFields(form) {
        const errors = [];
        
        // Check honeypot field (spambot trap)
        const honeypot = form.website.value.trim();
        if (honeypot) {
            console.warn('[spam-prevention] Honeypot field filled - likely spam');
            return { valid: false, errors: ['フォーム送信エラー'] };
        }
        
        // Validate name
        const name = form.name.value.trim();
        if (!name) {
            errors.push('お名前を入力してください。');
        } else if (name.length > 100) {
            errors.push('お名前は100文字以内で入力してください。');
        }
        
        // Validate email
        const email = form.email.value.trim();
        if (!email) {
            errors.push('メールアドレスを入力してください。');
        } else if (!SPAM_PREVENTION.PATTERNS.email.test(email)) {
            errors.push('有効なメールアドレスを入力してください。');
        } else if (email.length > 254) {
            errors.push('メールアドレスが長すぎます。');
        }
        
        // Validate phone (optional but validate if provided)
        const phone = form.phone.value.trim();
        if (phone && !SPAM_PREVENTION.PATTERNS.phone.test(phone)) {
            errors.push('電話番号の形式が正しくありません。');
        }
        
        // Validate message
        const message = form.message.value.trim();
        if (message.length > 5000) {
            errors.push('相談内容は5000文字以内で入力してください。');
        }
        
        return { 
            valid: errors.length === 0, 
            errors: errors 
        };
    }
    
    // Helper: display form error
    function showFormError(errorMessage) {
        const errorElement = document.getElementById('formError');
        if (errorElement) {
            errorElement.textContent = errorMessage;
            errorElement.hidden = false;
            errorElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }
    
    // Helper: clear form error
    function clearFormError() {
        const errorElement = document.getElementById('formError');
        if (errorElement) {
            errorElement.hidden = true;
            errorElement.textContent = '';
        }
    }
    
    // Helper: ensure EmailJS SDK is loaded (returns Promise)
    function ensureEmailJSSDK() {
        return new Promise((resolve, reject) => {
            if (window.emailjs) return resolve(window.emailjs);
            // If script tag already present, wait for load
            const existing = document.querySelector('script[src*="cdn.emailjs.com"]');
            if (existing) {
                if (existing.dataset.loaded === 'true' && window.emailjs) return resolve(window.emailjs);
                existing.addEventListener('load', () => resolve(window.emailjs));
                existing.addEventListener('error', () => reject(new Error('EmailJS SDK failed to load')));
                return;
            }
            // Otherwise inject the SDK script dynamically
            const s = document.createElement('script');
            s.src = 'https://cdn.emailjs.com/sdk/3.2/email.min.js';
            s.async = true;
            s.addEventListener('load', () => { s.dataset.loaded = 'true'; resolve(window.emailjs); });
            s.addEventListener('error', () => reject(new Error('EmailJS SDK failed to load')));
            document.head.appendChild(s);
        });
    }
    // Smooth scroll for anchor links (skip links that open the modal)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            if (this.classList.contains('open-form-btn')) return;
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // Mobile menu toggle
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    if (mobileBtn && mobileNav) {
        mobileBtn.addEventListener('click', () => {
            mobileBtn.classList.toggle('active');
            mobileNav.classList.toggle('active');
            const expanded = mobileNav.classList.contains('active');
            mobileNav.setAttribute('aria-hidden', String(!expanded));
        });
        // Close mobile nav when a link is clicked
        mobileNav.querySelectorAll('a').forEach(a => {
            a.addEventListener('click', () => {
                mobileBtn.classList.remove('active');
                mobileNav.classList.remove('active');
                mobileNav.setAttribute('aria-hidden', 'true');
            });
        });
    }

    // Modal form
    const contactModal = document.getElementById('contactModal');
    const modalClose = document.getElementById('modalClose');
    const modalOverlay = document.getElementById('modalOverlay');
    const modalCancel = document.getElementById('modalCancel');
    const openButtons = document.querySelectorAll('.open-form-btn');
    const form = document.getElementById('contactForm');
    const formSuccess = document.getElementById('formSuccess');

    function openModal() {
        if (!contactModal) return;
        contactModal.setAttribute('aria-hidden', 'false');
        contactModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        const first = form.querySelector('input, textarea, select');
        if (first) first.focus();
    }

    function closeModal() {
        if (!contactModal) return;
        contactModal.setAttribute('aria-hidden', 'true');
        contactModal.classList.remove('active');
        document.body.style.overflow = '';
        formSuccess.hidden = true;
        form.reset();
    }

    openButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            openModal();
        });
    });

    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalOverlay) modalOverlay.addEventListener('click', closeModal);
    if (modalCancel) modalCancel.addEventListener('click', closeModal);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && contactModal && contactModal.classList.contains('active')) {
            closeModal();
        }
    });

    // Form submit: try EmailJS if configured, otherwise fallback to simulated send
    if (form) {
        console.log('[debug] contactForm element found');
        form.addEventListener('submit', async (e) => {
            console.log('[debug] submit handler start');
            e.preventDefault();
            clearFormError();
            
            // === Spam Prevention Checks ===
            // 1. Check submission rate
            const rateCheck = checkSubmissionRate();
            if (!rateCheck.allowed) {
                showFormError(rateCheck.reason);
                console.warn('[spam-prevention] Rate limit exceeded');
                return;
            }
            
            // 2. Validate form fields
            const fieldValidation = validateFormFields(form);
            if (!fieldValidation.valid) {
                const errorMsg = fieldValidation.errors.join('\n');
                showFormError(fieldValidation.errors.length === 1 ? fieldValidation.errors[0] : '入力内容を確認してください。\n\n' + errorMsg);
                form.name.focus();
                return;
            }
            const name = form.name.value.trim();
            const email = form.email.value.trim();

            const idsConfigured = EMAILJS_SERVICE_ID.indexOf('REPLACE') === -1 && EMAILJS_TEMPLATE_ID.indexOf('REPLACE') === -1 && EMAILJS_USER_ID.indexOf('REPLACE') === -1;

            // If EmailJS IDs are not configured, show demo fallback
            if (!idsConfigured) {
                formSuccess.hidden = false;
                Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = true);
                setTimeout(() => {
                    Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = false);
                    alert('（デモ送信）EmailJSは未設定です。\nscript.js の EMAILJS_USER_ID / EMAILJS_SERVICE_ID / EMAILJS_TEMPLATE_ID を設定してください。');
                }, 1200);
                return;
            }

            // Prepare params
            const params = {
                to_email: (form.querySelector('input[name="to_email"]') || {}).value || 'kabumtr0205@gmail.com',
                from_name: name,
                from_email: email,
                phone: (form.phone && form.phone.value) ? form.phone.value.trim() : '',
                contact_method: (form.contactMethod && form.contactMethod.value) ? form.contactMethod.value : '',
                message: (form.message && form.message.value) ? form.message.value.trim() : '',
                subject: `【無料相談】 ${name}`,
                site: window.location.hostname || ''
            };

            // Try to load SDK and send
            try {
                await ensureEmailJSSDK();
                try { emailjs.init(EMAILJS_USER_ID); } catch (e) { /* ignore */ }

                Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = true);
                console.log('[debug] EmailJS send start', { service: EMAILJS_SERVICE_ID, template: EMAILJS_TEMPLATE_ID, params });
                await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, params);
                console.log('[debug] EmailJS send success');
                
                // === Record submission for rate limiting ===
                recordSubmission();
                
                formSuccess.hidden = false;
            } catch (err) {
                console.error('EmailJS send error or SDK load failed:', err);
                // Display user-friendly error message
                showFormError('送信に失敗しました。申し訳ございませんが、後ほどお試しください。');
            } finally {
                Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = false);
            }
        })
        // Also attach a document-level submit listener to help debug cases where the form's handler isn't firing
        document.addEventListener('submit', (ev) => {
            if (ev.target && ev.target.id === 'contactForm') {
                console.log('[debug] document captured contactForm submit event');
            }
        }, true);
    }
});
