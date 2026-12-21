// تسجيل الـservice worker — بيخلي الموقع قابل للتثبيت كتطبيق على الموبايل
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
