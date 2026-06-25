// Genban Marketing Site — Shared JS

document.addEventListener('DOMContentLoaded', () => {
  // FAQ toggle already handled by inline onclick
  // Mobile menu (placeholder for future)
});

function toggleFaq(btn) {
  btn.parentElement.classList.toggle('open');
}

function switchPricing(type, btn) {
  document.querySelectorAll('.pricing-toggle button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('monthly-prices').style.display = type === 'monthly' ? '' : 'none';
  document.getElementById('yearly-prices').style.display = type === 'yearly' ? '' : 'none';
}

function switchLang() {
  window.location.href = '/en/';
}
