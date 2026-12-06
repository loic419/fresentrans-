const menuToggle = document.querySelector('.menu-toggle');
const navPanel = document.querySelector('#primary-menu');

const closeMenu = () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
    navPanel.classList.remove('is-open');
};

menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Ouvrir le menu' : 'Fermer le menu');
    navPanel.classList.toggle('is-open', !isOpen);
});

navPanel.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
});

const staggeredServiceCards = [...document.querySelectorAll('.service-card')];
staggeredServiceCards.forEach((card, index) => {
    card.style.setProperty('--reveal-delay', `${(index % 3) * 140}ms`);
});

const staggeredFaqItems = [...document.querySelectorAll('.faq-list details')];
staggeredFaqItems.forEach((item, index) => {
    item.style.setProperty('--reveal-delay', `${index * 70}ms`);
});

const motionTargets = [
    '.about h2',
    '.about-grid',
    '.leadership-copy',
    '.director-photo',
    '.services > h2',
    '.expertise-image',
    '.expertise-card',
    '.partners h2',
    '.partner-row',
    '.faq-intro',
    '.contact-info',
    '.contact-form',
    '.footer-columns',
    '.footer-brand',
    '.footer-bottom'
].map((selector) => document.querySelector(selector)).filter(Boolean)
    .concat(staggeredServiceCards, staggeredFaqItems);

motionTargets.forEach((element) => {
    element.classList.add('reveal-on-scroll');
});

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('motion-ready');
    const motionObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });
    motionTargets.forEach((element) => motionObserver.observe(element));
} else {
    motionTargets.forEach((element) => element.classList.add('is-visible'));
}

const privacyModal = document.querySelector('#privacy-modal');
const privacyDialog = privacyModal.querySelector('.privacy-dialog');
const privacyAccept = document.querySelector('#privacy-accept');
const privacyPass = document.querySelector('#privacy-pass');
const contactForm = document.querySelector('#contact-form');
const privacyConsentKey = 'fresen-trans-privacy-consent-v1';
let privacyConsentGranted = false;
let pendingPrivacyAction = null;
let privacyReturnFocus = null;

const hasPrivacyConsent = () => {
    if (privacyConsentGranted) return true;
    try {
        return sessionStorage.getItem(privacyConsentKey) === 'accepted';
    } catch {
        return false;
    }
};

const closePrivacyModal = (restoreFocus = true) => {
    privacyModal.hidden = true;
    document.body.style.overflow = '';
    pendingPrivacyAction = null;
    if (restoreFocus && privacyReturnFocus instanceof HTMLElement) privacyReturnFocus.focus();
};

const openPrivacyModal = (action) => {
    pendingPrivacyAction = action;
    if (!privacyModal.hidden) return;
    privacyReturnFocus = document.activeElement;
    privacyModal.hidden = false;
    document.body.style.overflow = 'hidden';
    privacyAccept.focus();
};

privacyPass.addEventListener('click', () => closePrivacyModal());

privacyAccept.addEventListener('click', () => {
    privacyConsentGranted = true;
    try {
        sessionStorage.setItem(privacyConsentKey, 'accepted');
    } catch {
        // The current page view still honors consent when browser storage is disabled.
    }
    const continueAction = pendingPrivacyAction;
    closePrivacyModal(false);
    if (continueAction) continueAction();
});

privacyModal.addEventListener('click', (event) => {
    if (event.target === privacyModal) closePrivacyModal();
});

privacyModal.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        event.preventDefault();
        closePrivacyModal();
        return;
    }
    if (event.key === 'Tab') {
        const focusable = [...privacyModal.querySelectorAll('a[href], button:not([disabled])')];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
});

document.querySelectorAll('[data-privacy-required]').forEach((link) => {
    link.addEventListener('click', (event) => {
        if (hasPrivacyConsent()) return;
        event.preventDefault();
        openPrivacyModal(() => link.click());
    });
});

contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!hasPrivacyConsent()) {
        openPrivacyModal(() => contactForm.requestSubmit());
        return;
    }

    const formStatus = document.querySelector('#contact-form-status');
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const formData = Object.fromEntries(new FormData(contactForm).entries());
    formData._replyto = formData.email;
    formStatus.hidden = false;
    formStatus.dataset.state = 'pending';
    formStatus.textContent = 'Envoi de votre message...';
    submitButton.disabled = true;

    try {
        const response = await fetch('https://formsubmit.co/ajax/fresentrans@gmail.com', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        const result = await response.json();
        if (!response.ok || String(result.success).toLowerCase() !== 'true') {
            throw new Error(result.message || 'Le service de messagerie a refusé la demande.');
        }

        contactForm.reset();
        formStatus.dataset.state = 'success';
        formStatus.textContent = 'Votre message a été envoyé. Merci de nous avoir contactés.';
    } catch (error) {
        formStatus.dataset.state = 'error';
        formStatus.textContent = 'L’envoi a échoué. Vérifiez votre connexion et réessayez.';
    } finally {
        submitButton.disabled = false;
    }
});
