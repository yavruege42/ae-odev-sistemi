const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

let homeworks = [];
let pairRooms = {}; // { roomCode: { page, activeBook, updatedAt } }

app.get('/api/homeworks', (req, res) => {
    res.json(homeworks);
});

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
    res.status(200).json({ success: true, homework: newHomework });
});

app.post('/api/update-status', (req, res) => {
    const { id, status } = req.body;
    const hw = homeworks.find(h => h.id === id);
    if (hw) {
        hw.status = status;
        res.json({ success: true });
    } else {
        res.status(404).json({ error: "Kayıt bulunamadı" });
    }
});

// Telefon Eşleme Odası Oluştur / Güncelle
app.post('/api/pair/sync', (req, res) => {
    const { code, page, activeBook } = req.body;
    if (!code) return res.status(400).json({ error: "Kod gerekli" });
    pairRooms[code] = {
        code,
        page: page || 1,
        activeBook: activeBook || '',
        updatedAt: Date.now()
    };
    res.json({ success: true, room: pairRooms[code] });
});

// Telefon / İstemci Oda Durumunu Çek
app.get('/api/pair/:code', (req, res) => {
    const room = pairRooms[req.params.code];
    if (!room) return res.status(404).json({ error: "Eşleme odası bulunamadı" });
    res.json(room);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AE Ders Takip Sistemi ${PORT} portunda çalışıyor...`));
