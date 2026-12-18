const { createApp, ref, onMounted, watch } = Vue;

createApp({
  setup() {
    const user = ref(null);
    const loginForm = ref({ kullanici_adi: '', sifre_hash: '', rol: 'yonetici' });
    const currentView = ref('urunler');

    const urunler = ref([]);
    const stoklar = ref([]);
    const kritikStoklar = ref([]);

    const searchQuery = ref('');
    const searchResult = ref(null);

    const showAddProduct = ref(false);
    const newProduct = ref({ model_kodu: '', isim: '', kumas_turu: '' });

    const showAddStock = ref(false);
    const newStock = ref({ urun_id: '', beden: '', adet: 0, lokasyon: '' });

    const loading = ref(false);

    onMounted(() => {
      const savedUser = localStorage.getItem('depoUser');
      if (savedUser) {
        user.value = JSON.parse(savedUser);
        fetchData();
      }
    });

    watch(currentView, () => {
      if (user.value) fetchData();
    });

    const login = async () => {
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(loginForm.value),
        });
        const data = await res.json();
        if (res.ok) {
          user.value = data.user;
          localStorage.setItem('depoUser', JSON.stringify(data.user));
          fetchData();
        } else {
          alert(data.hata || 'Giriş başarısız!');
        }
      } catch (err) {
        alert('Sunucuya bağlanılamadı!');
      }
    };

    const logout = () => {
      user.value = null;
      localStorage.removeItem('depoUser');
    };

    const fetchData = async () => {
      loading.value = true;
      try {
        if (currentView.value === 'urunler') {
          const res = await fetch('/api/urunler');
          urunler.value = await res.json();
        } else if (currentView.value === 'stoklar') {
          const res = await fetch('/api/stok');
          stoklar.value = await res.json();
        } else if (currentView.value === 'kritik') {
          const res = await fetch('/api/stok/kritik');
          const data = await res.json();
          kritikStoklar.value = data.kritikStoklar || [];
        }

        // Dropdown için ürünleri her zaman çek (Stok eklerken lazım)
        if (urunler.value.length === 0) {
          const res = await fetch('/api/urunler');
          urunler.value = await res.json();
        }
      } catch (err) {
        console.error('Veri çekme hatası', err);
      } finally {
        loading.value = false;
      }
    };

    const searchProduct = async () => {
      if (!searchQuery.value) return;
      loading.value = true;
      try {
        const res = await fetch(`/api/urunler/ara/${searchQuery.value}`);
        if (res.ok) {
          searchResult.value = await res.json();
        } else {
          alert('Ürün bulunamadı!');
          searchResult.value = null;
        }
      } catch (err) {
        alert('Arama sırasında hata oluştu!');
      } finally {
        loading.value = false;
      }
    };

    const addProduct = async () => {
      try {
        const res = await fetch('/api/urunler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newProduct.value),
        });
        if (res.ok) {
          showAddProduct.value = false;
          newProduct.value = { model_kodu: '', isim: '', kumas_turu: '' };
          fetchData();
        } else {
          const err = await res.json();
          alert(err.hata || 'Ürün eklenirken hata oluştu.');
        }
      } catch (e) {
        alert('Bağlantı hatası.');
      }
    };

    const addStock = async () => {
      try {
        const res = await fetch('/api/stok', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newStock.value),
        });
        if (res.ok) {
          showAddStock.value = false;
          newStock.value = { urun_id: '', beden: '', adet: 0, lokasyon: '' };
          fetchData();
        } else {
          alert('Stok güncellenirken hata oluştu.');
        }
      } catch (e) {
        alert('Bağlantı hatası.');
      }
    };

    const deleteProduct = async (id) => {
      if (!confirm('Bu ürünü ve tüm stoklarını silmek istediğinize emin misiniz?')) return;
      await fetch(`/api/urunler/${id}`, { method: 'DELETE' });
      fetchData();
    };

    const deleteStock = async (id) => {
      if (!confirm('Bu stok kaydını silmek istediğinize emin misiniz?')) return;
      await fetch(`/api/stok/${id}`, { method: 'DELETE' });
      fetchData();
    };

    return {
      user,
      loginForm,
      login,
      logout,
      currentView,
      urunler,
      stoklar,
      kritikStoklar,
      searchQuery,
      searchProduct,
      searchResult,
      loading,
      showAddProduct,
      newProduct,
      addProduct,
      deleteProduct,
      showAddStock,
      newStock,
      addStock,
      deleteStock,
    };
  },
}).mount('#app');
