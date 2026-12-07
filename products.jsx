import React, { useState } from 'react';

const statusBadges = {
  active: ['green', 'fa-solid fa-check', 'نشط'],
  low: ['yellow', 'fa-solid fa-triangle-exclamation', 'منخفض المخزون'],
  out: ['red', 'fa-solid fa-xmark', 'غير متوفر'],
  inactive: ['gray-pill', 'fa-regular fa-circle-pause', 'غير نشط'],
};

function ProductRow({ product, openProduct }) {
  const [badgeClass, badgeIcon, statusLabel] = statusBadges[product.status] ?? statusBadges.active;
  const stockClass = product.status === 'low' ? 'text-warning' : product.status === 'out' ? 'text-danger' : undefined;
  return (
    <tr className="clickable-row" data-category={product.category} data-status={product.status} data-product-id={product.id} onClick={() => openProduct(product)}>
      <td>
        <div className="prod-cell">
          <div className={'prod-thumb ' + (product.thumbColor || 'yellow')}><i className={product.icon || 'fa-solid fa-box-open'} /></div>
          <div>
            <div className="prod-title">{product.name}</div>
            {product.colorLabel && <div className="prod-color">{product.colorLabel}</div>}
          </div>
        </div>
      </td>
      <td><span className="sku-badge">{product.sku}</span></td>
      <td>{product.category || "—"}</td>
      <td className="price">{product.price.toLocaleString('en-US')} ج.م</td>
      <td>
        <div className="stock-cell">
          <span className={stockClass}>{product.stock}</span>
          <div className="mini-bar"><span style={{ width: product.stockBar || Math.min(100, product.stock) + '%', background: product.stockBarColor }} /></div>
        </div>
      </td>
      <td><span className={'pill ' + badgeClass}><i className={badgeIcon} /> {statusLabel}</span></td>
      <td>{product.updatedAt}</td>
      <td><button type="button" className="btn-view" onClick={event => { event.stopPropagation(); openProduct(product); }}>عرض</button></td>
    </tr>
  );
}

export function Products({ active, inventory, products, categories, query, setQuery, openProduct, navigateTo, role }) {
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState("newest");
  const [pagination, setPagination] = useState({ query, page: 1 });
  const page = pagination.query === query ? pagination.page : 1;
  const setPage = next => setPagination({ query, page: next });
  const filteredProducts = products.filter(product => {
    const searchable = [product.name, product.colorLabel, product.sku, product.category, product.price, product.stock,
      statusBadges[product.status]?.[2], product.updatedAt].join(' ').toLowerCase();
    return searchable.includes(query.toLowerCase()) && (category === 'all' || category === String(product.categoryId))
      && (status === 'all' || (status === 'active' ? product.rawStatus === 'active' : status === product.status));
  });
  if (sort === "price-high") filteredProducts.sort((a, b) => b.price - a.price);
  if (sort === "stock-low") filteredProducts.sort((a, b) => a.stock - b.stock);
  const lastPage = Math.max(1, Math.ceil(filteredProducts.length / 10));
  const currentPage = Math.min(page, lastPage);
  const start = (currentPage - 1) * 10;

  return (
      <div id="page-products" className={active ? "page-section active" : "page-section"}>
        <section className="welcome-bar">
          <div>
            <div className="breadcrumb">سوق العلامات / {inventory ? "المخزون" : "المنتجات"}</div>
            <h2 className="welcome-title">{inventory ? "المخزون" : "المنتجات"}</h2>
            <p className="welcome-sub">{inventory ? "تابع الكميات المتاحة والمنتجات منخفضة المخزون." : "إدارة المنتجات ومتابعة حالتها ومخزونها."}</p>
          </div>
          {role === "merchant" && !inventory && <button className="btn-dark-primary" onClick={() => navigateTo('add-product')}>
            <i className="fa-solid fa-plus"></i> إضافة منتج
          </button>}
        </section>

        <section className="products-kpi-grid">
          <div className="kpi-card">
            <div className="kpi-top">
              <span>إجمالي المنتجات</span>
              <span className="kpi-icon olive"><i className="fa-solid fa-box"></i></span>
            </div>
            <div className="kpi-value">{products.length}</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>المنتجات النشطة</span>
              <span className="kpi-icon green-soft"><i className="fa-solid fa-check"></i></span>
            </div>
            <div className="kpi-value">{products.filter(product => product.rawStatus === "active").length}</div>
          </div>

          <div className="kpi-card border-yellow">
            <div className="kpi-top">
              <span>منخفضة المخزون</span>
              <span className="kpi-icon yellow"><i className="fa-solid fa-triangle-exclamation"></i></span>
            </div>
            <div className="kpi-value">{products.filter(product => product.status === "low").length}</div>
          </div>

          <div className="kpi-card border-red">
            <div className="kpi-top">
              <span>غير متوفرة</span>
              <span className="kpi-icon red-soft"></span>
            </div>
            <div className="kpi-value">{products.filter(product => product.status === "out").length}</div>
          </div>
        </section>

        <section className="card filter-bar-card">
          <div className="filter-controls">
            <div className="search-box full-search">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="productSearchInput" value={query} onChange={event => { setPage(1); setQuery(event.target.value); }} placeholder="ابحث باسم المنتج أو SKU..." />
            </div>

              <select className="filter-select" id="categoryFilter" aria-label="التصنيف" value={category} onChange={event => { setPage(1); setCategory(event.target.value); }}>
              <option value="all">كل التصنيفات</option>
              {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>

            <select className="filter-select" id="statusFilter" value={status} onChange={event => { setPage(1); setStatus(event.target.value); }}>
              <option value="all">كل الحالات</option>
              <option value="active">نشط</option>
              <option value="low">منخفض المخزون</option>
              <option value="out">غير متوفر</option>
              <option value="inactive">غير نشط</option>
            </select>

            <select className="filter-select" id="sortFilter" value={sort} onChange={event => { setPage(1); setSort(event.target.value); }}>
              <option value="newest">ترتيب حسب: الأحدث</option>
              <option value="price-high">السعر: من الأعلى للأقل</option>
              <option value="stock-low">المخزون: الأقل أولاً</option>
            </select>
          </div>
        </section>

        <section className="card">
          <div className="table-responsive">
            <table className="orders-table products-table">
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>SKU</th>
                  <th>التصنيف</th>
                  <th>السعر</th>
                  <th>المخزون</th>
                  <th>الحالة</th>
                  <th>آخر تحديث</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody id="productsTableBody">
                {filteredProducts.slice(start, start + 10).map(product => <ProductRow key={product.id} product={product} openProduct={openProduct} />)}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <span className="table-info">{filteredProducts.length ? <>عرض {start + 1}–{Math.min(start + 10, filteredProducts.length)} من {filteredProducts.length} منتج</> : "لا توجد منتجات مطابقة"}</span>
            <div className="pagination-btns">
              <button className="page-btn" aria-label="الصفحة السابقة" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><i className="fa-solid fa-chevron-right" /></button>
              <button className="page-btn active">{currentPage}</button>
              {currentPage < lastPage && <button className="page-btn" onClick={() => setPage(currentPage + 1)}>{currentPage + 1}</button>}
              {currentPage + 1 < lastPage && <><span>...</span><button className="page-btn" onClick={() => setPage(lastPage)}>{lastPage}</button></>}
              <button className="page-btn" aria-label="الصفحة التالية" disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}><i className="fa-solid fa-chevron-left" /></button>
            </div>
          </div>
        </section>
      </div>
  );
}
