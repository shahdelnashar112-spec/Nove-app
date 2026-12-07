import React, { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { normalizeOrders } from './nova-data.js';
import { OrdersContext } from './orders-context.js';
import { AllOrders, NewOrders, CompletedOrders, OrderDetails, WarehouseDashboard, OrderDrawer } from './order-views.jsx';
import { OrdersLayout } from './orders-layout.jsx';
import { ActionDialog, useSession } from './session.jsx';

const titles = {
  'all-orders': 'الطلبات', 'new-orders': 'الطلبات الجديدة', 'completed-orders': 'الطلبات المكتملة',
  'order-details': 'تفاصيل الطلب', 'warehouse-home': 'مرحباً، مسؤول المخزن',
  'in-progress': 'الطلبات قيد التنفيذ',
};

const views = {
  'new-orders': NewOrders, 'completed-orders': CompletedOrders,
  'order-details': OrderDetails, 'warehouse-home': WarehouseDashboard,
};

const initial = {
  view: 'all-orders', selectedOrderId: null,
  searchQuery: '', statusFilter: 'الكل', orders: [],
  dateFilter: 'all', sort: 'newest', listPage: 1, warehouseStage: null,
  notifications: [], brands: [], warehouses: [],
};

export function OrdersApp() {
  const session = useSession();
  const { user } = session;
  const [state, setState] = useState(initial);
  const [drawer, setDrawer] = useState(null);
  const [toast, setToast] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(0);
  const [startingOrder, setStartingOrder] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const toastTimer = useRef(null);
  const detailRequest = useRef(null);
  const currentAccount = useRef(null);
  const isBrand = user?.role !== 'warehouse_manager';
  const view = !isBrand && state.view !== 'order-details' ? 'warehouse-home' : state.view;
  const View = views[view] || AllOrders;

  const updateState = changes => setState(current => ({ ...current, ...changes }));

  function showToast(message) {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(''), 3600);
  }

  useEffect(() => {
    const controller = new AbortController();
    currentAccount.current = controller;
    setState(initial);
    setDrawer(null);
    setNotificationsOpen(false);
    setNotificationError('');
    setToast('');
    setLoadError('');
    setStartingOrder(null);
    setLoading(Boolean(user));
    if (!user) return;
    const { signal } = controller;
    async function load() {
      const report = error => { if (error.name !== "AbortError" && error.status !== 401) showToast(error.message); };
      let records = [];
      let selected;
      try {
        records = await api.orders(user, signal);
        if (signal.aborted) return;
        const orders = normalizeOrders(records, []);
        const route = new URLSearchParams(window.location.search);
        selected = orders.find(order => String(order.apiId) === route.get("order"));
        updateState({ orders, searchQuery: route.get("q") || "",
          ...(selected ? { view: "order-details", selectedOrderId: selected.id } : {}),
        });
        if (route.has("order") && !selected) showToast("الطلب المطلوب غير متاح لهذا الحساب.");
        if (selected) loadOrder(selected);
      } catch (error) {
        if (!signal.aborted && error.status !== 401) setLoadError(error.message);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
      if (signal.aborted) return;
      try {
        const brands = await api.brands(signal);
        if (signal.aborted) return;
        const orders = new Map(normalizeOrders(records, brands).map(order => [String(order.apiId), order]));
        setState(current => ({
          ...current, brands,
          orders: current.orders.map(order => ({ ...order, brandNames: orders.get(String(order.apiId))?.brandNames ?? order.brandNames })),
        }));
      } catch (error) {
        report(error);
      }
      if (signal.aborted) return;
      try {
        const warehouses = await api.warehouses(signal);
        if (!signal.aborted) updateState({ warehouses });
      } catch (error) { report(error); }
      if (signal.aborted) return;
      try {
        const notifications = await api.notifications(signal);
        if (!signal.aborted) updateState({ notifications });
      } catch (error) { report(error); }
    }
    void load();
    return () => {
      controller.abort();
      detailRequest.current?.abort();
      clearTimeout(toastTimer.current);
    };
  }, [user, reload]);

  function loadOrder(order) {
    if (!order || !user) return;
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    api.order(order.apiId, user, controller.signal).then(raw => {
      if (controller.signal.aborted) return;
      setState(current => {
        const [updated] = normalizeOrders([raw], current.brands);
        return { ...current, orders: current.orders.map(item => String(item.apiId) === String(updated.apiId) ? updated : item) };
      });
    }).catch(error => { if (error.name !== 'AbortError' && error.status !== 401) showToast(error.message); });
  }

  async function startOrder(order) {
    if (user?.role !== 'merchant' || order.rawStatus !== 'new' || startingOrder !== null) return;
    const account = currentAccount.current;
    setStartingOrder(order.id);
    try {
      await api.startOrder(order.apiId);
      if (account.signal.aborted) return;
      detailRequest.current?.abort();
      setState(current => ({
        ...current,
        orders: current.orders.map(item => item.id === order.id
          ? { ...item, stage: 2, rawStatus: 'preparing', status: 'قيد التجهيز' }
          : item),
      }));
      loadOrder(order);
      showToast('بدأ تجهيز الطلب.');
    } catch (error) {
      if (!account.signal.aborted && error.status !== 401) {
        if (error.status === 409) loadOrder(order);
        showToast(error.message);
      }
    } finally {
      if (!account.signal.aborted) setStartingOrder(null);
    }
  }

  function navigateTo(next, orderId) {
    if (next === 'home' || next === 'products' || next === 'inventory' || next === 'sales') {
      const prefix = window.location.pathname.endsWith('/abdelrahmen.html') ? './' : './frontend/';
      const section = { products: '#products', inventory: '#inventory', sales: '#sales' }[next] ?? '';
      window.location.assign(prefix + 'shahd.html' + section);
      return;
    }
    if (next === 'notifications') {
      setNotificationError('');
      if (user) setNotificationsOpen(true);
      else session.openLogin();
      return;
    }
    if (next.startsWith('warehouse-stage-')) {
      updateState({ view: 'warehouse-home', warehouseStage: Number(next.split('-').at(-1)), listPage: 1 });
      requestAnimationFrame(() => document.getElementById('warehouseOrders')?.scrollIntoView({ behavior: 'smooth' }));
      return;
    }
    if (!titles[next]) { showToast('هذا القسم غير متاح حالياً'); return; }
    updateState({ view: next, listPage: 1, orderStageFilter: null,
      ...(next === 'all-orders' || next === 'in-progress' ? { statusFilter: 'الكل' } : {}),
      ...(next === 'warehouse-home' ? { warehouseStage: null } : {}),
      ...(orderId ? { selectedOrderId: orderId } : {}),
    });
    if (orderId) loadOrder(state.orders.find(item => item.id === orderId));
  }

  async function readNotification(notification) {
    const account = currentAccount.current;
    setNotificationError('');
    try {
      await api.markNotificationRead(notification.id);
      if (account.signal.aborted) return;
      setState(current => ({
        ...current, notifications: current.notifications.map(item => item.id === notification.id ? { ...item, is_read: true } : item),
      }));
    } catch (error) {
      if (!account.signal.aborted && error.status !== 401) setNotificationError(error.message);
    }
  }

  function switchRole(role) {
    const wanted = role === 'brand' ? 'merchant' : 'warehouse_manager';
    if (user?.role !== wanted) { session.openLogin(wanted); return; }
    updateState({ view: role === 'brand' ? 'all-orders' : 'warehouse-home' });
    setDrawer(null);
  }

  function handleGlobalSearch(value) {
    updateState({ searchQuery: value, listPage: 1, ...(isBrand
      ? { view: 'all-orders', statusFilter: 'الكل', orderStageFilter: null }
      : { view: 'warehouse-home', warehouseStage: null }) });
  }

  const closeDrawer = () => setDrawer(null);
  function openOrderDrawer(orderId, mode) {
    setDrawer({ orderId, mode });
    loadOrder(state.orders.find(item => item.id === orderId));
  }

  const completedOrders = state.orders.filter(order => order.stage === 6);
  return (
    <OrdersContext.Provider value={{ state: { ...state, completedOrders }, updateState, navigateTo, showToast, openOrderDrawer, closeDrawer, user, startOrder, startingOrder }}>
      <OrdersLayout
        isBrand={isBrand} view={view} title={titles[view] || 'الطلبات'}
        switchRole={switchRole} navigateTo={navigateTo} handleGlobalSearch={handleGlobalSearch}
        drawer={drawer && <OrderDrawer {...drawer} />} closeDrawer={closeDrawer} toast={toast}
        user={user} brands={state.brands} warehouses={state.warehouses} orders={state.orders} searchQuery={state.searchQuery}
        notificationCount={state.notifications.filter(item => !item.is_read).length}
        onAccount={() => { if (!user) session.openLogin(); else if (window.confirm('تسجيل الخروج من لوحة التحكم؟')) void session.signOut(); }}
      >
        {session.checking || loading ? <p role="status">جارٍ تحميل الطلبات…</p>
          : !user ? <>{session.sessionError && <p role="alert">{session.sessionError}</p>}<button className="btn btn-primary" onClick={() => session.openLogin()}>سجّل الدخول لعرض الطلبات</button></>
          : loadError ? <div role="alert"><p>{loadError}</p><button className="btn" onClick={() => setReload(value => value + 1)}>إعادة المحاولة</button></div>
          : <View key={view === 'order-details' ? state.selectedOrderId : view} />}
      </OrdersLayout>
      <ActionDialog open={notificationsOpen} title="الإشعارات" onClose={() => setNotificationsOpen(false)}>
        {notificationError && <p role="alert">{notificationError}</p>}
        {!state.notifications.length && <p>لا توجد إشعارات</p>}
        {state.notifications.map(notification => <article className="note-item" key={notification.id}>
          <strong>{notification.title}</strong>
          <p>{notification.body}</p>
          {!notification.is_read && <button type="button" className="btn" onClick={() => readNotification(notification)}>تحديد كمقروء</button>}
        </article>)}
        <button type="button" className="btn" onClick={() => setNotificationsOpen(false)}>إغلاق</button>
      </ActionDialog>
    </OrdersContext.Provider>
  );
}
