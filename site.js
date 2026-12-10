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

const setupFormSubmit = (form, statusId, pendingMessage, successMessage) => {
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!hasPrivacyConsent()) {
            openPrivacyModal(() => form.requestSubmit());
            return;
        }

        const formStatus = document.querySelector(statusId);
        const submitButton = form.querySelector('button[type="submit"]');
        const formData = Object.fromEntries(new FormData(form).entries());
        if (formData.email) formData._replyto = formData.email;
        formStatus.hidden = false;
        formStatus.dataset.state = 'pending';
        formStatus.textContent = pendingMessage;
        submitButton.disabled = true;
        const slowRequestNotice = window.setTimeout(() => {
            if (formStatus.dataset.state === 'pending') {
                formStatus.textContent = 'Le service d’envoi prend plus de temps que prévu. Veuillez patienter...';
            }
        }, 10000);

        try {
            let response;
            try {
                response = await fetch('https://formsubmit.co/ajax/fresentrans@gmail.com', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json'
                    },
                    body: new URLSearchParams(formData)
                });
            } catch {
                throw new Error(navigator.onLine
                    ? 'Impossible de joindre le service d’envoi. Vérifiez votre connexion ou réessayez plus tard.'
                    : 'Votre appareil semble hors connexion. Rétablissez la connexion puis réessayez.');
            }

            let result;
            try {
                result = await response.json();
            } catch {
                throw new Error(`Le service d’envoi a renvoyé une réponse illisible (HTTP ${response.status}).`);
            }
            if (!response.ok || String(result?.success).toLowerCase() !== 'true') {
                throw new Error(typeof result?.message === 'string' && result.message
                    ? result.message
                    : `Le service d’envoi a refusé la demande (HTTP ${response.status}).`);
            }

            form.reset();
            formStatus.dataset.state = 'success';
            formStatus.textContent = successMessage;
        } catch (error) {
            formStatus.dataset.state = 'error';
            formStatus.textContent = error instanceof Error
                ? `L’envoi a échoué : ${error.message}`
                : 'L’envoi a échoué pour une raison inconnue. Réessayez plus tard.';
        } finally {
            window.clearTimeout(slowRequestNotice);
            submitButton.disabled = false;
        }
    });
};

setupFormSubmit(
    contactForm,
    '#contact-form-status',
    'Envoi de votre message...',
    'Votre message a été envoyé. Merci de nous avoir contactés.'
);
