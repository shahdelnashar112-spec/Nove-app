import React, { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { DashboardLayout } from './dashboard-layout.jsx';
import { DashboardHome } from './dashboard-home.jsx';
import { Products } from './products.jsx';
import { ProductForm } from './product-form.jsx';
import { ProductDetails } from './product-details.jsx';
import { normalizeOrders, normalizeProduct } from './nova-data.js';
import { useSession } from './session.jsx';

const titles = { home: 'الرئيسية', products: 'المنتجات', inventory: 'المخزون', 'add-product': 'إضافة منتج', 'product-details': 'تفاصيل المنتج' };
const empty = { rawOrders: [], payments: [], products: [], categories: [], brands: [], notifications: [] };

function dashboardSection() {
  const section = window.location.hash.slice(1);
  return ['products', 'inventory', 'sales'].includes(section) ? section : 'home';
}

export function Dashboard() {
  const session = useSession();
  const { user } = session;
  const [page, setPage] = useState(() => {
    const section = dashboardSection();
    return section === 'sales' ? 'home' : section;
  });
  const [menu, setMenu] = useState(null);
  const [data, setData] = useState(empty);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(0);
  const [showSales, setShowSales] = useState(window.location.hash === '#sales');
  const detailRequest = useRef(null);
  const accountRequest = useRef(null);
  const role = user?.role;
  const orders = normalizeOrders(data.rawOrders, data.brands);

  useEffect(() => {
    const closeMenu = () => setMenu(null);
    function followSectionLink() {
      const section = dashboardSection();
      setPage(section === 'sales' ? 'home' : section);
      setShowSales(section === 'sales');
      setNotice('');
    }
    document.addEventListener('click', closeMenu);
    window.addEventListener('hashchange', followSectionLink);
    return () => {
      document.removeEventListener('click', closeMenu);
      window.removeEventListener('hashchange', followSectionLink);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    accountRequest.current = controller;
    setData(empty);
    setSelectedProduct(null);
    setEditing(false);
    setErrors({});
    setNotice('');
    setMenu(null);
    setSavingStatus(false);
    setDetailLoading(false);
    setLoading(Boolean(user));
    if (!user) {
      setPage(current => ['add-product', 'product-details'].includes(current) ? 'products' : current);
      return;
    }
    const { signal } = controller;
    const loads = {
      products: () => api.products(signal).then(records => records.map(normalizeProduct)),
      rawOrders: () => api.orders(user, signal), categories: () => api.categories(signal),
      brands: () => api.brands(signal), notifications: () => api.notifications(signal),
      ...(user.role === "merchant" ? { payments: () => api.payments(signal) } : {}),
    };
    async function load() {
      for (const [key, request] of Object.entries(loads)) {
        if (signal.aborted) return;
        try {
          const value = await request();
          if (!signal.aborted) setData(current => ({ ...current, [key]: value }));
        } catch (error) {
          if (signal.aborted || error.status === 401) return;
          setErrors(current => ({ ...current, [key]: error.message }));
        }
      }
    }
    void load().finally(() => { if (!signal.aborted) setLoading(false); });
    return () => {
      controller.abort();
      detailRequest.current?.abort();
    };
  }, [user, reload]);

  useEffect(() => {
    if (!showSales || !user || loading || page !== 'home') return;
    document.getElementById('salesOverview')?.scrollIntoView({ behavior: 'smooth' });
    setShowSales(false);
  }, [showSales, user, loading, page]);

  function alertError(error) {
    if (error.status !== 401) window.alert(error.message);
  }

  function goToOrders(orderId, query) {
    const params = new URLSearchParams();
    if (orderId) params.set('order', orderId);
    if (query) params.set('q', query);
    window.location.assign('../index.html' + (params.size ? '?' + params : ''));
  }

  function search(value) {
    const query = value.toLowerCase();
    const matchingProducts = query && data.products.some(product => [product.name, product.sku].some(field => String(field ?? '').toLowerCase().includes(query)));
    if (query && !matchingProducts && orders.some(order => [order.id, order.customer, order.products].some(field => String(field).toLowerCase().includes(query)))) {
      goToOrders(null, value);
      return;
    }
    setProductSearch(value);
    navigateTo("products");
  }

  function navigateTo(next) {
    setNotice('');
    if (next === 'orders') { goToOrders(); return; }
    if (['home', 'products', 'inventory', 'sales'].includes(next)) {
      const url = new URL(window.location.href);
      url.hash = next === 'home' ? '' : next;
      window.history.replaceState(window.history.state, '', url);
    }
    if (next === 'sales') {
      setPage('home');
      setShowSales(true);
      return;
    }
    if (next === 'add-product') {
      if (!user) { session.openLogin('merchant'); return; }
      if (role !== 'merchant') { window.alert('إضافة المنتجات متاحة للتاجر.'); return; }
      setEditing(false);
      setFormVersion(version => version + 1);
    }
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleMenu(event, key) {
    event.stopPropagation();
    setMenu(current => current === key ? null : key);
  }

  function menuClass(key) {
    return 'dropdown-menu ' + key + '-menu' + (menu === key ? ' show' : '');
  }

  function openProduct(product) {
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    setErrors(current => ({ ...current, detail: '' }));
    setDetailLoading(true);
    setSelectedProduct(product);
    navigateTo('product-details');
    api.product(product.id, controller.signal).then(raw => {
      if (!controller.signal.aborted) setSelectedProduct(normalizeProduct(raw));
    })
      .catch(error => {
        if (!controller.signal.aborted && error.status !== 401) setErrors(current => ({ ...current, detail: error.message }));
      }).finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
  }

  function editProduct() {
    if (!selectedProduct || !user) return;
    setEditing(true);
    setFormVersion(version => version + 1);
    setPage('add-product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function syncProduct(product) {
    setSelectedProduct(current => String(current?.id) === String(product.id) ? product : current);
    setData(current => ({
      ...current,
      products: current.products.some(item => String(item.id) === String(product.id))
        ? current.products.map(item => String(item.id) === String(product.id) ? product : item)
        : [product, ...current.products],
    }));
  }

  async function saveProduct(payload) {
    const account = accountRequest.current;
    const created = editing ? null : await api.createProduct(payload);
    const id = editing ? selectedProduct.id : created?.id ?? created;
    if (editing) await api.updateProduct(id, payload);
    if (!id || typeof id === 'object') throw new Error('الخادم لم يُرجع معرّف المنتج الجديد.');
    try {
      const product = normalizeProduct(await api.product(id, account.signal));
      if (!account.signal.aborted) syncProduct(product);
    } catch (error) {
      if (!account.signal.aborted) setErrors(current => ({ ...current, products: 'تم الحفظ وتعذر تحديث القائمة. أعد تحميل البيانات لعرض النتيجة.' }));
    }
    if (!account.signal.aborted) {
      navigateTo(role === 'warehouse_manager' ? 'inventory' : 'products');
      setNotice(role === 'warehouse_manager' ? 'تم حفظ المخزون.' : 'تم حفظ المنتج.');
    }
  }

  async function toggleProductStatus() {
    if (savingStatus || role !== 'merchant' || !selectedProduct) return;
    const id = selectedProduct.id;
    const account = accountRequest.current;
    const status = ['inactive', 'draft'].includes(selectedProduct.rawStatus) ? 'active' : 'inactive';
    setSavingStatus(true);
    try {
      await api.updateProduct(id, { status });
      const product = normalizeProduct(await api.product(id, account.signal));
      if (account.signal.aborted) return;
      if (product.rawStatus !== status) throw new Error("لم يحفظ الخادم حالة المنتج المطلوبة.");
      syncProduct(product);
    } catch (error) {
      if (!account.signal.aborted) alertError(error);
    } finally {
      if (!account.signal.aborted) setSavingStatus(false);
    }
  }

  async function readNotification(notification) {
    if (notification.is_read) return;
    const account = accountRequest.current;
    try {
      await api.markNotificationRead(notification.id);
      if (account.signal.aborted) return;
      setData(current => ({ ...current, notifications: current.notifications.map(item =>
        item.id === notification.id ? { ...item, is_read: true } : item) }));
    } catch (error) {
      if (!account.signal.aborted) alertError(error);
    }
  }

  const error = page === 'product-details' ? errors.detail : errors.products || errors.categories || errors.brands || errors.notifications
    || (page === 'home' && (errors.rawOrders || errors.payments));
  const title = page === 'add-product' && editing ? (role === 'warehouse_manager' ? 'تحديث المخزون' : 'تعديل المنتج') : titles[page];
  return (
    <>
      <DashboardLayout page={page} title={title} navigateTo={navigateTo} toggleMenu={toggleMenu} menuClass={menuClass}
        user={user} brands={data.brands} notifications={data.notifications} readNotification={readNotification}
        onLogin={session.openLogin} onLogout={session.signOut} onSearch={search}
        orderCount={orders.filter(order => order.stage === 1).length} lowCount={data.products.filter(product => product.status === "low").length}>
        {session.checking || loading ? <p role="status">جارٍ تحميل بيانات لوحة التحكم…</p>
          : !user ? <>{session.sessionError && <p role="alert">{session.sessionError}</p>}<button className="btn-dark-primary" onClick={() => session.openLogin()}>سجّل الدخول لعرض لوحة التحكم</button></>
          : <>
        {error && <div role="alert"><p>{error}</p><button className="btn-outline-sm" onClick={() => {
          if (page === 'product-details' && selectedProduct) openProduct(selectedProduct);
          else { setPage(page === 'add-product' ? 'products' : page); setReload(value => value + 1); }
        }}>إعادة المحاولة</button></div>}
        {notice && <p role="status">{notice}</p>}
        <DashboardHome active={page === 'home'} navigateTo={navigateTo} toggleMenu={toggleMenu}
          menuClass={menuClass} orders={orders} products={data.products} payments={data.payments}
          openOrder={goToOrders} openProduct={openProduct} notifications={data.notifications} user={user} />
        <Products active={page === 'products' || page === 'inventory'} inventory={page === 'inventory'} products={data.products} categories={data.categories} role={role}
          query={productSearch} setQuery={setProductSearch} openProduct={openProduct} navigateTo={navigateTo} />
        {page === 'add-product' && <ProductForm key={formVersion} active navigateTo={navigateTo} onSave={saveProduct}
          product={editing ? selectedProduct : null} role={role} categories={data.categories} brands={data.brands} />}
        <ProductDetails key={selectedProduct?.id} active={page === 'product-details'} product={selectedProduct}
          editProduct={editProduct} toggleStatus={toggleProductStatus} canToggle={role === 'merchant'} savingStatus={savingStatus}
          backToProducts={() => navigateTo(role === 'warehouse_manager' ? 'inventory' : 'products')} detailPending={detailLoading || Boolean(errors.detail)} />
        </>}
      </DashboardLayout>
    </>
  );
}
