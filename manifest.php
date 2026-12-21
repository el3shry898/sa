<?php
// مانيفست سند — بيتقدّم من PHP عشان نوع المحتوى يبقى مظبوط (استضافة InfinityFree بتحط تحدي على الملفات الثابتة)
header('Content-Type: application/manifest+json; charset=utf-8');
header('Cache-Control: public, max-age=600');
?>
{
  "id": "./",
  "name": "سَنَد — منصة الدعم الطلابي",
  "short_name": "سَنَد",
  "description": "سَنَد: منصة تربط الطلاب اللي محتاجين دعم بالداعمين — اطلب دعم أو اساند طالب.",
  "lang": "ar",
  "dir": "rtl",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#f7f9fd",
  "theme_color": "#14264b",
  "icons": [
    {
      "src": "/img/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/img/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/img/icon-512-maskable.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ]
}
