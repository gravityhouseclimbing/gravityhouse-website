/**
 * Shared script for Gravity House job pages.
 *
 * Handles:
 *  - mobile nav toggle
 *  - application form submit, sent in parallel to:
 *      1. Web3Forms  → email notification to the gym inbox
 *      2. /api/apply → row in the Notion "Job Applications" database
 *    Email is the critical path; a Notion failure never blocks the applicant.
 */

// Mobile nav toggle
const toggle = document.getElementById('nav-toggle');
const links  = document.getElementById('nav-links');

toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});

links.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  });
});

// Application form
const applyForm    = document.getElementById('apply-form');
const applySuccess = document.getElementById('apply-success');

if (applyForm) {
  applyForm.querySelectorAll('[required]').forEach(field => {
    field.addEventListener('input', () => field.classList.remove('field-error'));
  });

  applyForm.addEventListener('submit', async e => {
    e.preventDefault();

    let valid = true;
    applyForm.querySelectorAll('[required]').forEach(field => {
      const ok = field.value.trim() !== '';
      field.classList.toggle('field-error', !ok);
      if (!ok) valid = false;
    });
    if (!valid) {
      applyForm.querySelector('.field-error')?.focus();
      return;
    }

    const btn      = applyForm.querySelector('.btn-form-submit');
    const original = btn.textContent;
    btn.textContent = 'Sending…';
    btn.disabled    = true;

    const formData  = new FormData(applyForm);
    const firstName = (formData.get('first_name') || '').trim();
    const lastName  = (formData.get('last_name')  || '').trim();
    const position  = formData.get('position') || 'General expression of interest';
    formData.set('name', `${firstName} ${lastName}`.trim());
    formData.set('subject', `Job application: ${position} — ${firstName} ${lastName}`.trim());

    // Payload for /api/apply → Notion Job Applications database
    const notionPayload = {
      first_name: firstName,
      last_name:  lastName,
      email:      formData.get('email')    || '',
      phone:      formData.get('phone')    || '',
      suburb:     formData.get('suburb')   || '',
      position:   position,
      cv_link:    formData.get('cv_link')  || '',
      message:    formData.get('message')  || '',
    };

    try {
      const [w3fRes] = await Promise.all([

        // 1. Web3Forms — email notification to inbox
        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          body:   formData,
        }),

        // 2. Notion via serverless function (fire & forget)
        fetch('/api/apply', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(notionPayload),
        }).catch(() => {}), // swallow — don't block the applicant on Notion errors

      ]);

      const json = await w3fRes.json();

      if (json.success) {
        applyForm.style.display = 'none';
        applySuccess.style.display = 'block';
        applySuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        throw new Error(json.message || 'Submission failed');
      }
    } catch (err) {
      console.error('Application form error:', err.message);
      btn.textContent = original;
      btn.disabled    = false;
      alert(err.message || 'Something went wrong. Please try again, or email us directly at hello@gravityhouse.com.au');
    }
  });
}
