import express from 'express';
import { PrismaClient } from '@prisma/client';
import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

// Veritabanı bağlantısını ve web sunucusunu başlatma
const prisma = new PrismaClient();
const app = express();
const port = 3000;

// Swagger (OpenAPI 3.0) Konfigürasyonu
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Tekstil Depo Yönetim Sistemi API',
      version: '1.0.0',
      description:
        'Node.js, Express, TypeScript ve Prisma ORM (SQLite) ile geliştirilmiş tekstil depo ve envanter yönetim API dokümantasyonu.',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Local development server',
      },
    ],
    tags: [
      { name: 'Health', description: 'Sunucu durum kontrolü' },
      { name: 'Auth', description: 'Kullanıcı girişi ve rol doğrulama (demo)' },
      { name: 'Products', description: 'Tekstil ürün modeli CRUD ve arama işlemleri' },
      { name: 'Stock', description: 'Beden/lokasyon bazlı stok yönetimi ve kritik stok uyarıları' },
    ],
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            kullanici_adi: { type: 'string', example: 'admin' },
            rol: { type: 'string', enum: ['yonetici', 'calisan'], example: 'yonetici' },
          },
        },
        Product: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            model_kodu: { type: 'string', example: 'TSH-2026-01' },
            isim: { type: 'string', example: 'Oversize Pamuk Tişört' },
            kumas_turu: { type: 'string', nullable: true, example: '%100 Pamuk' },
            eklenme_tarihi: { type: 'string', format: 'date-time' },
          },
        },
        Stock: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 10 },
            urun_id: { type: 'integer', example: 1 },
            beden: { type: 'string', example: 'M' },
            parti_no: { type: 'integer', nullable: true, example: 104 },
            adet: { type: 'integer', example: 25 },
            lokasyon: { type: 'string', nullable: true, example: 'Raf A3' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            hata: { type: 'string', example: 'İşlem sırasında bir hata oluştu.' },
          },
        },
      },
    },
  },
  apis: ['./index.ts'],
};

const swaggerDocs = swaggerJSDoc(swaggerOptions);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Gelen JSON formatındaki verileri okuyacak
app.use(express.json());

// FRONTEND DOSYALARINI SUNMAK İÇİN
app.use(express.static('public'));

/**
 * @swagger
 * /api/test:
 *   get:
 *     summary: Sunucu sağlık kontrolü
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Backend sunucusu aktif ve çalışıyor.
 */
app.get('/api/test', (req, res) => {
  res.send('Tekstil Depo Backend Sistemi Başarıyla Çalışıyor!');
});

/**
 * @swagger
 * /api/login:
 *   post:
 *     summary: Kullanıcı girişi yapar (demo modunda ilk girişte kayıt oluşturur)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [kullanici_adi, sifre_hash, rol]
 *             properties:
 *               kullanici_adi:
 *                 type: string
 *                 example: admin
 *               sifre_hash:
 *                 type: string
 *                 example: demo1234
 *               rol:
 *                 type: string
 *                 enum: [yonetici, calisan]
 *                 example: yonetici
 *     responses:
 *       200:
 *         description: Giriş başarılı.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mesaj:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Şifre veya rol hatalı.
 *       500:
 *         description: Sunucu hatası.
 */
app.post('/api/login', async (req, res) => {
  try {
    const { kullanici_adi, sifre_hash, rol } = req.body;
    let user = await prisma.user.findFirst({
      where: { kullanici_adi },
    });

    // Test : Eğer kullanıcı yoksa hemen oluştur
    if (!user) {
      user = await prisma.user.create({
        data: { kullanici_adi, sifre_hash, rol },
      });
    }

    if (user.sifre_hash === sifre_hash && user.rol === rol) {
      res.json({ mesaj: 'Giriş başarılı', user });
    } else {
      res.status(401).json({ hata: 'Şifre veya rol hatalı!' });
    }
  } catch (error) {
    res.status(500).json({ hata: 'Giriş yapılırken hata oluştu.' });
  }
});

/**
 * @swagger
 * /api/urunler/ara/{kodu}:
 *   get:
 *     summary: Model koduna göre ürün ve bağlı stokları getirir
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: kodu
 *         required: true
 *         schema:
 *           type: string
 *         description: Benzersiz ürün model kodu
 *     responses:
 *       200:
 *         description: Ürün ve ilişkili stok kayıtları bulundu.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       404:
 *         description: Ürün bulunamadı.
 *       500:
 *         description: Arama hatası.
 */
app.get('/api/urunler/ara/:kodu', async (req, res) => {
  try {
    const { kodu } = req.params;
    const urun = await prisma.product.findUnique({
      where: { model_kodu: kodu },
      include: { stocks: true },
    });
    if (urun) res.json(urun);
    else res.status(404).json({ hata: 'Ürün bulunamadı' });
  } catch (error) {
    res.status(500).json({ hata: 'Arama hatası' });
  }
});

/**
 * @swagger
 * /api/urunler:
 *   post:
 *     summary: Yeni tekstil ürünü ekler
 *     tags: [Products]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [model_kodu, isim]
 *             properties:
 *               model_kodu:
 *                 type: string
 *                 example: TSH-2026-01
 *               isim:
 *                 type: string
 *                 example: Oversize Pamuk Tişört
 *               kumas_turu:
 *                 type: string
 *                 example: "%100 Pamuk"
 *     responses:
 *       201:
 *         description: Ürün başarıyla oluşturuldu.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       500:
 *         description: Ürün eklenirken hata oluştu (model kodu benzersiz olmalı).
 */
app.post('/api/urunler', async (req, res) => {
  try {
    const { model_kodu, isim, kumas_turu } = req.body;

    const yeniUrun = await prisma.product.create({
      data: {
        model_kodu: model_kodu,
        isim: isim,
        kumas_turu: kumas_turu,
      },
    });

    res.status(201).json(yeniUrun);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ hata: 'Ürün eklenirken bir hata oluştu. Model kodu benzersiz olmalı!' });
  }
});

/**
 * @swagger
 * /api/urunler:
 *   get:
 *     summary: Tüm ürünleri listeler
 *     description: Depodaki kayıtlı tüm tekstil ürünlerini getirir.
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: Başarılı ürün listesi.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 *       500:
 *         description: Ürünler getirilirken hata oluştu.
 */
app.get('/api/urunler', async (req, res) => {
  try {
    const urunler = await prisma.product.findMany();
    res.json(urunler);
  } catch (error) {
    console.error(error);
    res.status(500).json({ hata: 'Ürünler getirilirken bir hata oluştu.' });
  }
});

/**
 * @swagger
 * /api/urunler/{id}:
 *   put:
 *     summary: Ürün bilgilerini günceller
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Güncellenecek ürün ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               isim:
 *                 type: string
 *               kumas_turu:
 *                 type: string
 *     responses:
 *       200:
 *         description: Ürün başarıyla güncellendi.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       500:
 *         description: Ürün güncellenirken hata oluştu.
 */
app.put('/api/urunler/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { isim, kumas_turu } = req.body;

    const guncelUrun = await prisma.product.update({
      where: { id: parseInt(id) },
      data: { isim, kumas_turu },
    });

    res.json(guncelUrun);
  } catch (error) {
    res.status(500).json({ hata: 'Ürün güncellenirken bir hata oluştu.' });
  }
});

/**
 * @swagger
 * /api/urunler/{id}:
 *   delete:
 *     summary: Ürünü ve ilişkili stok kayıtlarını (cascade) siler
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Silinecek ürün ID'si
 *     responses:
 *       200:
 *         description: Ürün depodan başarıyla silindi.
 *       500:
 *         description: Ürün silinirken hata oluştu.
 */
app.delete('/api/urunler/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.product.delete({
      where: { id: parseInt(id) },
    });

    res.json({ mesaj: 'Ürün depodan başarıyla silindi!' });
  } catch (error) {
    res.status(500).json({ hata: 'Ürün silinirken bir hata oluştu.' });
  }
});

/**
 * @swagger
 * /api/stok:
 *   post:
 *     summary: Yeni stok ekler veya aynı ürün+beden mevcutsa miktarı artırır (upsert)
 *     tags: [Stock]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [urun_id, beden, adet]
 *             properties:
 *               urun_id:
 *                 type: integer
 *                 example: 1
 *               beden:
 *                 type: string
 *                 example: M
 *               adet:
 *                 type: integer
 *                 example: 25
 *               lokasyon:
 *                 type: string
 *                 example: Raf A3
 *     responses:
 *       201:
 *         description: Stok eklendi veya güncellendi.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Stock'
 *       500:
 *         description: Stok güncellenirken hata oluştu.
 */
app.post('/api/stok', async (req, res) => {
  try {
    const { urun_id, beden, adet, lokasyon } = req.body;

    // Önce bu ürünün bu bedeninde daha önce stok açılmış mı bakar
    const mevcutStok = await prisma.stock.findFirst({
      where: {
        urun_id: urun_id,
        beden: beden,
      },
    });

    let sonucStok;

    if (mevcutStok) {
      // Varsa miktar üzerine eklenir (lokasyon da güncellenir)
      sonucStok = await prisma.stock.update({
        where: { id: mevcutStok.id },
        data: {
          adet: mevcutStok.adet + adet,
          lokasyon: lokasyon || mevcutStok.lokasyon,
        },
      });
    } else {
      // Yoksa yeni stok kaydı açar
      sonucStok = await prisma.stock.create({
        data: {
          urun_id: urun_id,
          beden: beden,
          adet: adet,
          lokasyon: lokasyon,
        },
      });
    }

    res.status(201).json(sonucStok);
  } catch (error: any) {
    console.error('YAKALANAN HATA DETAYI:', error.message || error);
    res.status(500).json({ hata: 'Stok güncellenirken bir hata oluştu.', ayrinti: error.message });
  }
});

/**
 * @swagger
 * /api/stok:
 *   get:
 *     summary: Tüm stok kayıtlarını ürün bilgileriyle birlikte listeler
 *     tags: [Stock]
 *     responses:
 *       200:
 *         description: Stok listesi döndürüldü.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Stock'
 *       500:
 *         description: Stoklar getirilemedi.
 */
app.get('/api/stok', async (req, res) => {
  try {
    const stoklar = await prisma.stock.findMany({
      include: { product: true },
    });
    res.json(stoklar);
  } catch (error) {
    res.status(500).json({ hata: 'Stoklar getirilemedi.' });
  }
});

/**
 * @swagger
 * /api/stok/{id}:
 *   put:
 *     summary: Belirli bir stok kaydının adedini günceller
 *     tags: [Stock]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Güncellenecek stok kaydı ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [adet]
 *             properties:
 *               adet:
 *                 type: integer
 *                 example: 40
 *     responses:
 *       200:
 *         description: Stok adedi güncellendi.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Stock'
 *       500:
 *         description: Stok güncellenirken hata oluştu.
 */
app.put('/api/stok/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { adet } = req.body;

    const guncelStok = await prisma.stock.update({
      where: { id: parseInt(id) },
      data: { adet: adet },
    });

    res.json(guncelStok);
  } catch (error) {
    res.status(500).json({ hata: 'Stok güncellenirken bir hata oluştu.' });
  }
});

/**
 * @swagger
 * /api/stok/{id}:
 *   delete:
 *     summary: Belirli bir stok kaydını siler
 *     tags: [Stock]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Silinecek stok kaydı ID'si
 *     responses:
 *       200:
 *         description: Stok kaydı başarıyla silindi.
 *       500:
 *         description: Stok silinirken hata oluştu.
 */
app.delete('/api/stok/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.stock.delete({
      where: { id: parseInt(id) },
    });

    res.json({ mesaj: 'Stok kaydı başarıyla silindi!' });
  } catch (error) {
    res.status(500).json({ hata: 'Stok silinirken bir hata oluştu.' });
  }
});

/**
 * @swagger
 * /api/urunler/{id}/stoklar:
 *   get:
 *     summary: Belirli bir ürünün detaylarını ve tüm beden stoklarını getirir
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Ürün ID'si
 *     responses:
 *       200:
 *         description: Ürün ve ilişkili stok listesi.
 *       404:
 *         description: Ürün bulunamadı.
 *       500:
 *         description: Ürün stok detayları getirilemedi.
 */
app.get('/api/urunler/:id/stoklar', async (req, res) => {
  try {
    const { id } = req.params;

    const urunVeStoklari = await prisma.product.findUnique({
      where: { id: parseInt(id) },
      include: { stocks: true },
    });

    if (!urunVeStoklari) {
      return res.status(404).json({ hata: 'Böyle bir ürün bulunamadı.' });
    }

    res.json(urunVeStoklari);
  } catch (error) {
    res.status(500).json({ hata: 'Ürün stok detayları getirilemedi.' });
  }
});

/**
 * @swagger
 * /api/stok/kritik:
 *   get:
 *     summary: Kritik seviyedeki (10 adet ve altı) stokları listeler
 *     tags: [Stock]
 *     responses:
 *       200:
 *         description: Kritik stok uyarı listesi ve toplam kritik ürün sayısı.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 uyari:
 *                   type: string
 *                 kritikUrunSayisi:
 *                   type: integer
 *                 kritikStoklar:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Stock'
 *       500:
 *         description: Kritik stoklar listelenirken hata oluştu.
 */
app.get('/api/stok/kritik', async (req, res) => {
  try {
    const kritikStoklar = await prisma.stock.findMany({
      where: {
        adet: {
          lte: 10,
        },
      },
      include: { product: true },
    });

    res.json({
      uyari: 'Dikkat! Aşağıdaki ürünlerin stoğu kritik seviyededir.',
      kritikUrunSayisi: kritikStoklar.length,
      kritikStoklar,
    });
  } catch (error) {
    res.status(500).json({ hata: 'Kritik stoklar listelenirken bir hata oluştu.' });
  }
});

// Sunucuyu başlatma
app.listen(port, () => {
  console.log(`Sunucu http://localhost:${port} adresinde ayağa kalktı.`);
});
