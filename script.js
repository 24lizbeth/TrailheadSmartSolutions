/* ============================================================
   Trailhead SMART SOLUTIONS — WEBSITE SETTINGS
   Replace the placeholders here before publishing the site.
   Use the reCAPTCHA v2 PUBLIC SITE key, never the secret key.
   Configure the matching secret key and CAPTCHA in Formspree.
   ============================================================ */
const SITE_CONFIG = {
    formspreeEndpoint: 'https://formspree.io/f/YOUR_FORM_ID',
    recaptchaSiteKey: 'YOUR_RECAPTCHA_SITE_KEY',
    googleReviews: '',
    facebook: '',
    instagram: ''
};

/* 01. Navigation: transparent at the top, translucent on scroll */
const header = document.querySelector('.site-header');
const mobileToggle = document.querySelector('.mobile-toggle');
const mobileMenu = document.querySelector('.mobile-menu');

function updateHeader() {
    header?.classList.toggle('is-scrolled', window.scrollY > 24);
}

function closeMobileMenu() {
    if (!mobileMenu || !mobileToggle) return;
    mobileMenu.hidden = true;
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileToggle.setAttribute('aria-label', 'Open menu');
    header?.classList.remove('menu-open');
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });
mobileToggle?.addEventListener('click', () => {
    if (!mobileMenu.hidden) {
        closeMobileMenu();
        return;
    }
    mobileMenu.hidden = false;
    mobileToggle.setAttribute('aria-expanded', 'true');
    mobileToggle.setAttribute('aria-label', 'Close menu');
    header?.classList.add('menu-open');
});

mobileMenu?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMobileMenu);
});
window.matchMedia('(min-width: 761px)').addEventListener('change', event => {
    if (event.matches) closeMobileMenu();
});

/* 02. Desktop dropdowns: hover, click and keyboard access */
const groups = document.querySelectorAll('.nav-group');

function setDropdown(group, open) {
    group.classList.toggle('is-open', open);
    group.classList.toggle('force-closed', !open);
    group.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', String(open));
}

function closeDropdowns(except = null) {
    groups.forEach(group => {
        if (group !== except) setDropdown(group, false);
    });
}

groups.forEach(group => {
    const toggle = group.querySelector('.dropdown-toggle');
    if (!toggle) return;

    group.addEventListener('mouseenter', () => {
        closeDropdowns(group);
        setDropdown(group, true);
    });
    group.addEventListener('mouseleave', () => {
        if (!group.contains(document.activeElement)) setDropdown(group, false);
    });
    group.addEventListener('focusin', () => {
        closeDropdowns(group);
        setDropdown(group, true);
    });
    group.addEventListener('focusout', event => {
        if (!group.contains(event.relatedTarget)) setDropdown(group, false);
    });
    toggle.addEventListener('click', event => {
        event.stopPropagation();
        // Hover or keyboard focus already opens the menu; clicking keeps it open.
        closeDropdowns(group);
        setDropdown(group, true);
    });
    group.querySelectorAll('.dropdown a').forEach(link => {
        link.addEventListener('click', () => setDropdown(group, false));
    });
});

document.addEventListener('click', event => {
    if (!event.target.closest('.nav-group')) closeDropdowns();
    if (!event.target.closest('.site-header')) closeMobileMenu();
});
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const activeGroup = document.activeElement?.closest('.nav-group');
    if (activeGroup) activeGroup.querySelector('.dropdown-toggle')?.focus();
    closeDropdowns();
    if (mobileMenu && !mobileMenu.hidden) {
        closeMobileMenu();
        mobileToggle?.focus();
    }
});

/* 03. Reviews and social links — safe placeholders until configured */
document.querySelectorAll('[data-link]').forEach(link => {
    const url = SITE_CONFIG[link.dataset.link];
    if (typeof url === 'string' && /^https:\/\//i.test(url)) {
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
    } else {
        link.addEventListener('click', event => {
            event.preventDefault();
            const status = link.closest('.review-action, .footer-brand')?.querySelector('.link-status');
            if (status) status.textContent = 'This link will be available once the profile is connected.';
        });
    }
});

/* 04. Formspree and reCAPTCHA v2 */
const forms = document.querySelectorAll('[data-intake]');
const formReady = /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(SITE_CONFIG.formspreeEndpoint);
const captchaReady = Boolean(SITE_CONFIG.recaptchaSiteKey && SITE_CONFIG.recaptchaSiteKey !== 'YOUR_RECAPTCHA_SITE_KEY');
const captchaWidgets = new WeakMap();

function showFormStatus(form, message, type = '') {
    const status = form.querySelector('.form-status');
    status.textContent = message;
    status.className = `form-status ${type}`.trim();
}

// Explicit rendering supports a single shared site key across all pages.
window.trailHeadCaptchaLoaded = function () {
    forms.forEach(form => {
        const container = form.querySelector('[data-captcha]');
        if (!container || captchaWidgets.has(form)) return;
        const id = window.grecaptcha.render(container, {
            sitekey: SITE_CONFIG.recaptchaSiteKey,
            theme: 'dark',
            size: 'normal'
        });
        captchaWidgets.set(form, id);
        form.querySelector('[data-captcha-note]').hidden = true;
        resizeCaptcha(form);
    });
};

function resizeCaptcha(form) {
    const widget = form.querySelector('[data-captcha]');
    if (!widget || !captchaWidgets.has(form)) return;
    const ratio = Math.min(1, widget.parentElement.clientWidth / 304);
    widget.style.transform = `scale(${ratio})`;
    widget.style.transformOrigin = 'left top';
    widget.style.height = `${78 * ratio}px`;
}

if (captchaReady && forms.length) {
    const captchaScript = document.createElement('script');
    captchaScript.src = 'https://www.google.com/recaptcha/api.js?onload=trailHeadCaptchaLoaded&render=explicit';
    captchaScript.async = true;
    captchaScript.defer = true;
    captchaScript.onerror = () => {
        forms.forEach(form => {
            form.querySelector('[data-captcha-note]').textContent = 'Verification could not load. Please refresh or call us.';
        });
    };
    document.head.appendChild(captchaScript);
}
window.addEventListener('resize', () => forms.forEach(resizeCaptcha), { passive: true });

forms.forEach(form => {
    if (formReady) form.action = SITE_CONFIG.formspreeEndpoint;
    form.querySelector('[name="source_page"]').value = window.location.pathname.split('/').pop() || 'index.html';
    const serviceChecks = [...form.querySelectorAll('input[name="service"]')];
    const phone = form.querySelector('[name="phone"]');
    const button = form.querySelector('[type="submit"]');
    const originalButton = button.innerHTML;

    function validateService() {
        const valid = serviceChecks.some(check => check.checked);
        serviceChecks[0].setCustomValidity(valid ? '' : 'Please choose at least one service.');
        return valid;
    }
    serviceChecks.forEach(check => check.addEventListener('change', validateService));
    validateService();
    phone.addEventListener('input', () => phone.setCustomValidity(''));
    phone.addEventListener('blur', () => {
        const digits = phone.value.replace(/\D/g, '');
        phone.setCustomValidity(!phone.value || (digits.length >= 10 && digits.length <= 15) ? '' : 'Please enter a valid phone number.');
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!validateService()) {
            serviceChecks[0].reportValidity();
            return;
        }
        const digits = phone.value.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 15) {
            phone.setCustomValidity('Please enter a valid phone number.');
            phone.reportValidity();
            return;
        }
        // Never pretend that a placeholder form submitted successfully.
        if (!formReady || !captchaReady) {
            showFormStatus(form, 'The online form is not connected yet. Please call (970) 615-0611 to request service.', 'error');
            return;
        }
        const widgetId = captchaWidgets.get(form);
        if (widgetId === undefined || !window.grecaptcha?.getResponse(widgetId)) {
            showFormStatus(form, 'Please complete the reCAPTCHA verification.', 'error');
            return;
        }
        button.disabled = true;
        button.textContent = 'Sending request…';
        showFormStatus(form, '');
        try {
            const data = new FormData(form);
            const response = await fetch(form.action, {
                method: 'POST',
                body: data,
                headers: { Accept: 'application/json' }
            });
            if (!response.ok) throw new Error('Submission unsuccessful');
            form.reset();
            validateService();
            showFormStatus(form, 'Thank you! Your request has been sent. We will contact you about your project.', 'success');
        } catch (error) {
            showFormStatus(form, 'Your request could not be sent. Please try again or call (970) 615-0611.', 'error');
        } finally {
            window.grecaptcha?.reset(widgetId);
            button.disabled = false;
            button.innerHTML = originalButton;
        }
    });
});

/* 05. Copyright year */
document.querySelectorAll('[data-year]').forEach(element => {
    element.textContent = new Date().getFullYear();
});
