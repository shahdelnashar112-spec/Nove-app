const hostedOrigin = 'https://nova-brands-api.ct.ws';
const localProxy = import.meta.env.DEV && import.meta.env.VITE_NOVA_DEV_PROXY === 'true';
const base = (localProxy ? '/nova-api' : import.meta.env.VITE_NOVA_DASHBOARD_URL ||
  (window.location.origin === hostedOrigin ? '/dashboard_api.php' : hostedOrigin + '/dashboard_api.php')).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal, retry = 0 } = {}) {
  let response;
  try {
    response = await fetch(base + path, {
      method, signal, credentials: 'include',
      headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'تعذر الاتصال بخادم NŌVA. افتح الواجهة من نطاق الـ API أو استخدم خادم PHP المحلي.');
  }
  if (method === "GET" && response.status >= 500 && retry < 2) {
    await new Promise(resolve => setTimeout(resolve, 500 * (retry + 1)));
    return request(path, { method, signal, retry: retry + 1 });
  }
  const text = await response.text();
  let data;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      const contentType = response.headers.get('content-type') || '';
      const isHtml = /text\/html/i.test(contentType) || /^\s*(?:<!doctype html|<html|<script|<body)/i.test(text);
      if (isHtml) {
        const isChallenge = /\/aes\.js|__test=|This site requires Javascript to work/i.test(text);
        throw new ApiError(response.status, isChallenge
          ? 'أعادت الاستضافة صفحة تحقق بدلاً من بيانات الـ API. اطلب من مزود الاستضافة تعطيل التحقق عن مسار dashboard_api.php أو انقل الـ API إلى استضافة PHP أخرى.'
          : 'أعاد عنوان الـ API صفحة HTML بدلاً من JSON. تحقق من VITE_NOVA_DASHBOARD_URL ومسار PHP.',
        { contentType, url: response.url });
      }
      throw new ApiError(response.status, 'أعاد خادم الاستضافة استجابة غير صالحة؛ المتوقع بيانات JSON.');
    }
  }
  if (!response.ok) {
    if (response.status === 401 && !['/login', '/me', '/logout', '/register', '/registration-categories'].includes(path)) {
      window.dispatchEvent(new Event('nova-session-expired'));
    }
    throw new ApiError(response.status, data?.message || 'تعذر تنفيذ الطلب.', data);
  }
  return data;
}

async function records(table, { joins = [], order, signal } = {}) {
  const query = new URLSearchParams();
  joins.forEach(join => query.append('join', join));
  if (order) query.append('order', order);
  query.append('order', 'id,desc');
  const list = [];
  for (let page = 1; page <= 100; page += 1) {
    query.set('page', page + ',50');
    const result = await request('/records/' + table + '?' + query, { signal });
    if (!Array.isArray(result?.records)) throw new ApiError(0, 'صيغة قائمة الخادم غير متوقعة.');
    list.push(...result.records);
    if (result.records.length < 50 || (result.results != null && list.length >= Number(result.results))) return list;
  }
  throw new ApiError(0, 'تجاوزت القائمة الحد الذي يسمح به خادم لوحة التحكم.');
}

function readOne(table, id, { joins = [], signal } = {}) {
  const query = new URLSearchParams();
  joins.forEach(join => query.append('join', join));
  return request('/records/' + table + '/' + encodeURIComponent(id) + (query.size ? '?' + query : ''), { signal });
}

function update(table, id, body) {
  return request('/records/' + table + '/' + encodeURIComponent(id), { method: 'PUT', body });
}

const orderJoins = ['customers', 'order_items,products'];
export const api = {
  me: signal => request('/me', { signal }),
  login: body => request('/login', { method: 'POST', body }),
  register: body => request('/register', { method: 'POST', body }),
  registrationCategories: async signal => {
    const result = await request('/registration-categories', { signal });
    if (!Array.isArray(result?.records)) throw new ApiError(0, 'تعذر تحميل تصنيفات العلامات.');
    return result.records;
  },
  logout: () => request('/logout', { method: 'POST' }),
  orders: (session, signal) => records('orders', {
    joins: session.role === 'merchant' ? orderJoins : ['order_items,products'],
    order: 'created_at,desc', signal,
  }),
  order: (id, session, signal) => readOne('orders', id, {
    joins: session.role === 'merchant' ? [...orderJoins, 'payments'] : ['order_items,products'], signal,
  }),
  startOrder: id => update('orders', id, { status: 'preparing' }),
  orderNotes: async (id, signal) => {
    const result = await request('/orders/' + encodeURIComponent(id) + '/notes', { signal });
    if (!Array.isArray(result?.records)) throw new ApiError(0, 'تعذر قراءة ملاحظات الطلب.');
    return result.records;
  },
  addOrderNote: (id, text) => request('/orders/' + encodeURIComponent(id) + '/notes', { method: 'POST', body: { text } }),
  products: signal => records('products', { joins: ['categories'], order: 'created_at,desc', signal }),
  product: (id, signal) => readOne('products', id, { joins: ['categories'], signal }),
  categories: signal => records('categories', { signal }),
  brands: signal => records('brands', { signal }),
  warehouses: signal => records('warehouses', { signal }),
  payments: signal => records('payments', { signal }),
  notifications: signal => records('app_notifications', { order: 'created_at,desc', signal }),
  markNotificationRead: id => update('app_notifications', id, { is_read: true }),
  createProduct: body => request('/records/products', { method: 'POST', body }),
  updateProduct: (id, body) => update('products', id, body),
};
