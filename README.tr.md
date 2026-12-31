<div align="center">

<img src="public/logo.svg" alt="DolphinPM logosu" width="112" height="112">

# DolphinPM

**GitHub repoların için kendi sunucunda çalışan proje yöneticisi.**

Takip etmek istediğin repoları seç; gidişatını, görevlerini, notlarını, pull request'lerini ve commit'lerini tek panoda gör.<br>
Gidişatı AI agent'ların güncel tutsun.

[![npm](https://img.shields.io/npm/v/dolphinpm?style=flat-square&label=npx%20dolphinpm&color=0e7490)](https://www.npmjs.com/package/dolphinpm)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-0e7490?style=flat-square)](LICENSE)
![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)

[English](README.md) · **Türkçe**

[Web sitesi](https://yunusemretopcu.com/dolphinpm) · [Özellikler](#özellikler) · [AI agent'lar](#ai-agent-ile-proje-takibi) · [Hızlı başlangıç](#hızlı-başlangıç) · [Docker](#docker) · [Geliştirme](docs/DEVELOPMENT.md)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/tr/dashboard-dark.webp">
  <img src="docs/screenshots/tr/dashboard.webp" alt="Repoları ilerleme, şu anki iş, açık görev ve not sayılarıyla listeleyen DolphinPM panosu" width="900">
</picture>

</div>

## Neden DolphinPM?

Birden çok repoyla çalışırken kod GitHub'da durur ama gerisi dağılır: en son ne yapıyordun, ne engellendi, o kararı neden almıştın? DolphinPM bunları ilgili reponun yanında toplar.

- **Tüm projeler tek panoda.** İlerleme, şu anki iş, engellenen işler ve açık görevler bir bakışta görünür.
- **Durumu sen yazmazsın.** AI agent'lar ilerlemeyi depodaki bir dosyaya işler, DolphinPM oradan okur.
- **Verin sende kalır.** Kendi bilgisayarında veya sunucunda çalışır, her şeyi tek bir SQLite dosyasında saklar.

## Özellikler

<table>
<tr>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/tr/todos-dark.webp">
  <img src="docs/screenshots/tr/todos.webp" alt="Solda proje görevleri, sağda kişisel görevlerin olduğu Görevler sekmesi">
</picture>
<h3>Görevler</h3>
Bir yanda agent'ın yazdığı proje görevleri, diğer yanda öncelik verdiğin kendi görevlerin. Proje görevini panodan tamamla, kendi görevlerini toplu düzenle veya birinden GitHub issue'su aç.
</td>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/tr/notes-dark.webp">
  <img src="docs/screenshots/tr/notes.webp" alt="Sabitlenmiş bir Markdown notu gösteren Notlar sekmesi">
</picture>
<h3>Notlar</h3>
Tablo, liste ve kod bloğu destekleyen Markdown notları, ait olduğu reponun yanında durur. Önemlileri başa sabitle.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/tr/history-dark.webp">
  <img src="docs/screenshots/tr/history.webp" alt="main dalının commit'lerini listeleyen Geçmiş sekmesi">
</picture>
<h3>Commit geçmişi</h3>
Commit'leri dal dal gez. Birini açınca tam mesajını, istatistiklerini ve dosya bazında diff'ini gör.
</td>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/tr/palette-dark.webp">
  <img src="docs/screenshots/tr/palette.webp" alt="Aramayla eşleşen not, issue ve görevleri gösteren komut paleti">
</picture>
<h3>Komut paleti</h3>
<kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> ile projelerde, notlarda, görevlerde, issue ve pull request'lerde birlikte ara.
</td>
</tr>
</table>

**Ayrıca**

- **İlgilenmen gerekenler.** Tüm projelerdeki engellenen görevler, geciken kilometre taşları ve eskimiş durum dosyaları panonun en üstünde
- **Clone adresleri** (HTTPS ve SSH) proje sayfasında tek tıkla kopyalanır
- Etiketleri, yorum sayıları ve açık/kapalı filtresiyle **pull request ve issue listesi**
- Organizasyonlarındakiler dahil **public ve private repolar**
- **Güvenli arşiv.** Seçimden çıkardığın repo, notları ve görevleriyle arşive gider ve onlarla geri gelir. Kalıcı silme için reponun adını yazman istenir.
- **Açık ve koyu tema**, Türkçe ve İngilizce arayüz
- **Uygulama olarak yüklenebilir** (PWA)

## AI agent ile proje takibi

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/tr/progress-dark.webp">
  <img src="docs/screenshots/tr/progress.webp" alt="Tamamlanma yüzdesi, sıradaki işler, kilometre taşları, riskler ve kararlarla Gidişat sekmesi">
</picture>

Agent'ın, projenin durumunu depodaki `.dolphin.yml` dosyasına yazar. DolphinPM bu dosyayı varsayılan daldan okuyup tamamlanma yüzdesini, sıradaki işleri, engelleri, kilometre taşlarını, riskleri ve kararları gösterir.

**1. Repoya ekle.** Proje klasöründe çalıştır:

```bash
npx dolphinpm init            # dosyaları yazar, commit atmaz
npx dolphinpm init --dry-run  # yalnızca neyin değişeceğini gösterir
```

Ya da Gidişat sekmesindeki **Dolphin'i bu depoya kur** düğmesine bas. Bu düğme bir pull request açar, ana dala doğrudan yazmaz.

**2. Agent'ından dosyayı doldurmasını iste:**

> dolphin skill'ini kullanarak .dolphin.yml dosyasını doldur

**3. Commit atıp varsayılan dala push et.** Projeyi bir sonraki açışında durum görünür.

Sonrasında `AGENTS.md` ve `CLAUDE.md` dosyalarındaki kısa hatırlatma, agent'a her iş bitiminde dosyayı güncellemesini söyler. Kurulum, Claude Code için `.claude/skills`, ortak klasörü okuyan diğer agent'lar için `.agents/skills` altına bir skill ekler.

<details>
<summary>Örnek <code>.dolphin.yml</code></summary>

```yaml
version: 1
updated_at: 2026-01-15T10:00:00Z
status: active
phase: MVP
focus: E-posta bildirimleri
milestones:
  - id: m1
    title: İlk sürüm
    status: in_progress
    due: 2026-02-01
tasks:
  - id: t1
    title: Giriş ekranı
    status: done
    milestone: m1
  - id: t2
    title: E-posta bildirimleri
    status: blocked
    milestone: m1
    blocked_by: SMTP bilgileri bekleniyor
decisions:
  - id: d1
    title: SQLite kullanılacak
    reason: Tek sunucu, kolay yedek
```

Biçimin tamamı [skill dosyasında](.agents/skills/dolphin/SKILL.md).
</details>

## Hızlı başlangıç

[Node.js](https://nodejs.org) 22 veya üstü ve bir GitHub hesabı gerekir.

**1. Kodu al**

```bash
git clone https://github.com/ynsmrtpc/dolphin-project-manager.git
cd dolphin-project-manager
npm install
cp .env.example .env
```

> C++ derleyicisi olmadığı için `npm install` bir `node-gyp` hatasıyla durursa `npm install --ignore-scripts` çalıştır. Windows, macOS ve Linux (x64 ve arm64) için hazır SQLite ikilileri paketle birlikte gelir.

**2. GitHub OAuth App oluştur:** [github.com/settings/developers](https://github.com/settings/developers) → **New OAuth App**

| Alan | Değer |
| --- | --- |
| Application name | DolphinPM |
| Homepage URL | `http://localhost:3000` |
| Authorization callback URL | `http://localhost:3000/api/auth/callback` |

Client ID'yi ve oluşturduğun client secret'ı `.env` dosyasına `GITHUB_CLIENT_ID` ve `GITHUB_CLIENT_SECRET` olarak yaz.

**3. Derle ve başlat**

```bash
npm run build
npm run start
```

<http://localhost:3000> adresini aç, GitHub ile giriş yap ve repolarını seç. Veritabanı ilk çalıştırmada oluşur.

## Docker

Depoda bir `Dockerfile` var. `.env` dosyasını yukarıdaki gibi doldurduktan sonra:

```bash
docker build -t dolphinpm .
docker run -d --name dolphinpm -p 3000:3000 --env-file .env -v dolphinpm-data:/app/data dolphinpm
```

`/app/data` volume'unu koru: veritabanın ve `ENCRYPTION_KEY` vermediysen üretilen anahtar oradadır.

Bir alan adında yayınlıyorsan `APP_URL` değerini `https://` adresin yap ve OAuth App'teki callback adresinde de aynı adresi kullan.

## Ayarlar

Tüm ayarlar `.env` dosyasındadır.

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | yok | OAuth App bilgileri. Zorunlu. |
| `APP_URL` | `http://localhost:3000` | Uygulamanın dış adresi. OAuth callback adresiyle tutarlı olmalı. |
| `PORT` | `3000` | `npm run dev` ve `npm run start` komutlarının kullandığı port |
| `DATABASE_PATH` | `./data/dolphin.db` | SQLite dosyası |
| `ENCRYPTION_KEY` | üretilir | GitHub token'larını şifreleyen anahtar. Değişirse herkesin yeniden giriş yapması gerekir. |
| `DOLPHIN_SYNC_TTL_MINUTES` | `10` | Okunan `.dolphin.yml` dosyasının tazelik süresi |
| `ISSUE_SYNC_TTL_MINUTES` | `360` | Issue ve pull request önbelleğinin tazelik süresi |
| `REPO_SYNC_TTL_MINUTES` | `720` | Repo bilgilerinin (yıldız, açıklama, son push) tazelik süresi |
| `ARCHIVE_RETENTION_DAYS` | `30` | Arşivdeki reponun, notları ve görevleriyle birlikte kalıcı silinmesine kadar geçen gün. `0` otomatik silmeyi kapatır. |

Arka planda çalışan zamanlanmış iş yoktur. Veri, önbellek eskidiğinde sayfa açılınca veya **Yenile** düğmesine basınca tazelenir.

## Güvenlik ve gizlilik

- Notlar, görevler ve GitHub'dan önbelleğe alınan veriler kendi SQLite dosyanda durur.
- GitHub erişim token'ları AES-256-GCM ile şifrelenir. Canlı ortamda `ENCRYPTION_KEY` tanımla ki anahtar veritabanının yanında durmasın.
- DolphinPM `repo`, `read:user` ve `read:org` izinlerini ister. GitHub'ın OAuth App'lerde private repolar için salt okunur bir izni olmadığından `repo` yazma yetkisi de verir. Uygulama GitHub'a yalnızca sen onayladığında yazar: issue açarken, kurulum pull request'i açarken veya bir proje görevini tamamlarken. Görev tamamlamak, varsayılan daldaki `.dolphin.yml` dosyasına commit atar.
- Uygulamaya erişebilen ve GitHub hesabı olan herkes giriş yapabilir; her kullanıcı yalnızca kendi verisini görür. Yalnızca kendin kullanacaksan erişimi ağ veya ters vekil düzeyinde kısıtla.

## Geliştirme

```bash
npm run dev    # geliştirme sunucusu
npm test       # testler
npm run lint   # ESLint
```

Mimari, veri modeli, testler ve marka dosyaları [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) içinde (İngilizce). Hata bildirimi ve önerilerini [Issues](https://github.com/ynsmrtpc/dolphin-project-manager/issues) sayfasına yazabilirsin.

## Lisans

[MIT](LICENSE)

<sub>Ekran görüntülerinde örnek veri kullanılmıştır. DolphinPM bağımsız bir projedir, GitHub ile bağlantısı yoktur.</sub>
