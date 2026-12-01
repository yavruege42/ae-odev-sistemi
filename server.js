const express = require('express');
const webpush = require('web-push');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// VAPID anahtarları (Web Push bildirimleri için)
const publicVapidKey = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
const privateVapidKey = 'DH4q58L42wN3_o619r0V6l7rQ87Z789hI091K2lM5o8'; 

webpush.setVapidDetails('mailto:destek@aeodev.com', publicVapidKey, privateVapidKey);

let subscriptions = [];
let homeworks = [];
let activeLiveLesson = null; // Canlı ders ve açık kitap PDF bilgisi

// Push bildirim aboneliği kaydı
app.post('/api/subscribe', (req, res) => {
    const subscription = req.body;
    if (!subscriptions.some(sub => sub.endpoint === subscription.endpoint)) {
        subscriptions.push(subscription);
    }
    res.status(201).json({ message: "Cihaz başarıyla kaydedildi." });
});

// Canlı ders ve aktif kitap bilgisini getir
app.get('/api/live-lesson', (req, res) => {
    res.json(activeLiveLesson);
});

// Canlı ders ve kitap PDF'ini yayınla / yukarıya sabitle
app.post('/api/live-lesson', (req, res) => {
    const { lesson, book, page, pdfUrl } = req.body;
    activeLiveLesson = { lesson, book, page, pdfUrl };

    const payload = JSON.stringify({
        title: `🔴 Ders Başladı: ${lesson}`,
        body: `📖 Kitap: ${book} (Sayfa: ${page})`
    });

    Promise.all(subscriptions.map(sub => 
        webpush.sendNotification(sub, payload).catch(err => console.error("Bildirim hatası:", err))
    ))
    .then(() => res.status(200).json({ success: true }))
    .catch(() => res.status(500).json({ error: "Bildirim gönderilemedi" }));
});

// Tüm ödev ve takip listesini getir
app.get('/api/homeworks', (req, res) => {
    res.json(homeworks);
});

// Yeni ödev veya kitap sayfası yayınla
app.post('/api/publish-homework', (req, res) => {
    const { title, subject, book, page, desc, status } = req.body;
    
    const newHomework = {
        id: Date.now(),
        subject,
        title,
        book,
        page,
        desc,
        status: status || 'yapti'
    };
    homeworks.unshift(newHomework);

    // Eğer ödevle birlikte kitap girildiyse aktif canlı ders/kitap alanını da güncelle
    if (book) {
        activeLiveLesson = {
            lesson: `${subject} — ${title}`,
            book,
            page: page || 'Belirtilmedi',
            pdfUrl: activeLiveLesson ? activeLiveLesson.pdfUrl : ''
        };
    }

    const payload = JSON.stringify({
        title: `📚 Yeni Ödev: ${subject}`,
        body: `${title} ${book ? `| 📖 ${book} S.${page}` : ''}`
    });

    Promise.all(subscriptions.map(sub => 
        webpush.sendNotification(sub, payload).catch(err => console.error("Bildirim hatası:", err))
    ))
    .then(() => res.status(200).json({ success: true }))
    .catch(() => res.status(500).json({ error: "Bildirim gönderilemedi" }));
});

// Öğrenci ödev durumunu güncelle (Yaptı, Yapmadı, Eksik vb.)
app.post('/api/update-status', (req, res) => {
    const { id, status } = req.body;
    const hw = homeworks.find(h => h.id === id);
    if(hw) {
        hw.status = status;
        res.json({ success: true });
    } else {
        res.status(404).json({ error: "Kayıt bulunamadı" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AE Ders Takip Sistemi ${PORT} portunda başarıyla çalışıyor...`));