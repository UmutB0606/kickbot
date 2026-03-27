# ⚡ KickBot Dashboard

Kick kanalın için komut botu + canlı chat + analitik panel.

---

## 🚀 KURULUM (Lokal Test)

### 1. Node.js kur
https://nodejs.org adresine git → "LTS" versiyonu indir ve kur.

### 2. Bağımlılıkları yükle
Klasörü aç, terminalde şunu çalıştır:
```
npm install
```

### 3. Başlat
```
npm start
```

### 4. Tarayıcıda aç
```
http://localhost:3000
```

---

## ☁️ DEPLOY (Railway — ÜCRETSİZ)

> Vercel WebSocket desteklemez. Railway hem ücretsiz hem WebSocket destekler.

### Adım 1: GitHub'a yükle
1. GitHub'da yeni repo aç (örn: `kickbot`)
2. Bu klasördeki tüm dosyaları yükle
   - `server.js`
   - `package.json`
   - `public/index.html`
   - `.gitignore`

### Adım 2: Railway'e deploy et
1. https://railway.app adresine git
2. "Start a New Project" → "Deploy from GitHub repo"
3. GitHub hesabını bağla → `kickbot` reposunu seç
4. Railway otomatik deploy eder
5. "Settings" → "Networking" → "Generate Domain" tıkla
6. Sana bir link verir: `kickbot-xxx.up.railway.app`

**Bitti!** O linkten paneline her yerden girebilirsin.

---

## ⚙️ KANAL DEĞİŞTİRME

`server.js` dosyasında şu satırı bul:
```js
let channelName = process.env.KICK_CHANNEL || "sheblyss";
```

Railway'de "Variables" sekmesine git:
- Key: `KICK_CHANNEL`
- Value: senin kick kullanıcı adın

---

## 📋 ÖZELLİKLER

- ✅ Komut ekle / sil / düzenle — anında aktif
- ✅ Kick chat'i gerçek zamanlı okur
- ✅ Komut kullanım sayacı
- ✅ İzleyici sayısı ve peak takibi
- ✅ Bot aç/kapat düğmesi
- 🔜 Chat'e gerçek mesaj gönderme (Kick OAuth — yakında)
