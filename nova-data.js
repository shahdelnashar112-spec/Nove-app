const statuses = {
  pending: [1, 'جديد'], new: [1, 'جديد'], confirmed: [1, 'مؤكد'],
  preparing: [2, 'قيد التجهيز'], ready_for_warehouse: [3, 'جاهز للتسليم للمخزن'],
  delivered_to_warehouse: [4, 'تم استلامه بالمخزن'], out_for_delivery: [5, 'قيد التوصيل'],
  ready_for_delivery: [5, 'جاهز للشحن'], completed: [6, 'مكتمل'], delivered: [6, 'تم التسليم'],
  cancelled: [0, 'ملغي'], returned: [0, 'مرتجع'],
};

export function recordId(value) {
  return typeof value === 'object' && value !== null ? value.id : value;
}

export function dateValue(value) {
  return value ? new Date(value.replace?.(' ', 'T') ?? value) : null;
}

export function dateText(value) {
  const date = dateValue(value);
  return date && !Number.isNaN(date.valueOf()) ? date.toLocaleDateString('ar-EG') : '—';
}

function timeText(value) {
  const date = dateValue(value);
  return date && !Number.isNaN(date.valueOf()) ? date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '—';
}

export function normalizeOrders(records, brands) {
  const brandNames = new Map(brands.map(brand => [String(brand.id), brand.name]));
  return records.map(raw => {
    const [stage, status] = statuses[raw.status] ?? [0, raw.status ?? '—'];
    const created = dateValue(raw.created_at);
    const items = (raw.order_items ?? []).map(item => {
      const product = item.product_id;
      return {
        id: item.id, name: product?.name ?? 'منتج #' + (recordId(product) ?? '—'),
        sku: product?.sku ?? '—', qty: Number(item.quantity ?? 0),
        price: item.unit_price == null ? null : Number(item.unit_price),
        brand: brandNames.get(String(recordId(product?.brand_id))),
        notes: item.customization_notes,
      };
    });
    const hasItemPrice = items.some(item => item.price !== null);
    const address = raw.delivery_address;
    const customer = raw.customer_id;
    return {
      id: String(raw.order_number ?? raw.id), apiId: raw.id, customer: customer?.name ?? (recordId(customer) ? 'عميل #' + recordId(customer) : '—'),
      phone: customer?.phone ?? (typeof address === 'object' ? address?.phone : null) ?? '—',
      address: (typeof address === 'object' && address !== null
        ? Object.values(address).filter(value => typeof value === 'string').join('، ') : address) || '—',
      products: items.map(item => item.name).join(' + ') || '—',
      value: hasItemPrice ? items.reduce((total, item) => total + item.qty * (item.price ?? 0), 0) : (raw.subtotal == null ? null : Number(raw.subtotal)),
      status, rawStatus: raw.status, stage, itemsCount: Number(raw.items_count ?? items.reduce((total, item) => total + item.qty, 0)),
      createdAt: raw.created_at, deliveredAt: raw.delivered_at, updatedAt: dateText(raw.updated_at),
      date: dateText(raw.created_at), orderDate: dateText(raw.created_at), time: timeText(raw.created_at), doneDate: dateText(raw.delivered_at),
      waitingDays: created && !Number.isNaN(created.valueOf()) ? Math.max(0, Math.floor((Date.now() - created) / 86400000)) : 0,
      skuList: items, brandNames: [...new Set(items.map(item => item.brand).filter(Boolean))].join('، ') || '—',
      notes: items.filter(item => typeof item.notes === 'string' && item.notes.trim()).map(item => ({ id: item.id, author: item.name, time: '', text: item.notes })),
      payments: raw.payments ?? [],
    };
  });
}

export function normalizeProduct(raw) {
  const stock = Number(raw.stock_quantity ?? 0);
  const threshold = raw.low_stock_threshold == null ? null : Number(raw.low_stock_threshold);
  const status = raw.status === 'inactive' || raw.status === 'draft' ? 'inactive'
    : raw.status === 'out_of_stock' || stock <= 0 ? 'out'
    : threshold !== null && stock <= threshold ? 'low' : 'active';
  return {
    id: raw.id, brandId: recordId(raw.brand_id), categoryId: recordId(raw.category_id), category: raw.category_id?.name ?? '',
    name: raw.name ?? '—', sku: raw.sku ?? '', description: raw.description ?? '', price: Number(raw.price ?? 0),
    oldPrice: raw.price_before_discount, discount: raw.discount_percentage, stock, reorderLevel: threshold,
    status, rawStatus: raw.status, prep: raw.prep_time,
    customizable: Boolean(Number(raw.is_customizable)),
    sizes: Array.isArray(raw.sizes) ? raw.sizes : [], colors: Array.isArray(raw.colors) ? raw.colors : [],
    images: Array.isArray(raw.images) ? raw.images.filter(image => typeof image === 'string' && /^(https?:\/\/|\/)/i.test(image)) : [],
    salesCount: Number(raw.sales_count ?? 0),
    updatedAt: dateText(raw.updated_at), createdAt: dateText(raw.created_at),
  };
}

export function dashboardSummary(orders, products, payments, days) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));
  const previous = new Date(since);
  previous.setDate(previous.getDate() - days);
  const inPeriod = value => dateValue(value) >= since;
  const paid = payments.filter(entry => entry.status === 'paid' && entry.paid_at);
  const sum = list => list.reduce((total, entry) => total + Number(entry.amount ?? 0), 0);
  const recent = paid.filter(entry => inPeriod(entry.paid_at));
  const previousTotal = sum(paid.filter(entry => dateValue(entry.paid_at) >= previous && dateValue(entry.paid_at) < since));
  const data = Array.from({ length: days }, () => 0);
  for (const entry of recent) {
    const date = dateValue(entry.paid_at);
    date.setHours(0, 0, 0, 0);
    const day = Math.round((date - since) / 86400000);
    if (day >= 0 && day < days) data[day] += Number(entry.amount);
  }
  const labels = data.map((_, i) => {
    const date = new Date(since);
    date.setDate(date.getDate() + i);
    return date.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
  });
  const periodOrders = orders.filter(order => inPeriod(order.createdAt));
  return {
    sales: sum(recent), trend: previousTotal ? (sum(recent) - previousTotal) / previousTotal * 100 : null,
    orderCount: periodOrders.length, completedCount: periodOrders.filter(order => order.stage === 6).length,
    lowCount: products.filter(product => product.status === 'low').length, productCount: products.length,
    activeCount: products.filter(product => product.rawStatus === 'active').length,
    chart: { labels, data },
  };
}

export function statusFilter(order) {
  if (order.stage === 1) return 'new';
  if (order.stage === 6) return 'completed';
  if (order.stage > 1) return 'processing';
  return order.rawStatus === 'cancelled' ? 'cancelled' : 'other';
}
