import React, { useState } from "react";
import { MobileNavToggle } from "./mobile-nav-toggle.jsx";

export function OrdersLayout({ isBrand, view, title, switchRole, navigateTo, handleGlobalSearch, closeDrawer, drawer, toast, children, user, brands, warehouses, notificationCount, onAccount, orders, searchQuery }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const businessName = isBrand ? (brands.length === 1 ? brands[0].name : "سوق العلامات") : (warehouses.length === 1 ? warehouses[0].name : "إدارة المخزن");
  const newCount = orders.filter(order => order.stage === 1).length;
  const inProgress = orders.filter(order => order.stage > 1 && order.stage < 6).length;
  return (<>
  <div className="dashboard-wrapper orders-shell">
    {/* القائمة الجانبية اليمنى */}
    <aside className={mobileNavOpen ? "sidebar mobile-open" : "sidebar"} id="dashboardSidebar"
      onClick={event => { if (event.target.closest("button, a")) setMobileNavOpen(false); }}>
      <div className="sidebar-header">
        <div className="logo-box">س</div>
        <div>
          <div className="logo-text">سوق العلامات</div>
          <div className="brand-status" id="roleBadgeText">{isBrand ? "لوحة العلامة التجارية" : "مسؤول المخزن"}</div>
        </div>
      </div>

      <div className="role-switcher">
        <button className={isBrand ? "role-btn active" : "role-btn"} id="btnBrandRole" onClick={() => switchRole('brand')}>العلامة التجارية</button>
        <button className={!isBrand ? "role-btn active" : "role-btn"} id="btnWarehouseRole" onClick={() => switchRole('warehouse')}>مسؤول المخزن</button>
      </div>

      {/* قائمة العلامة التجارية */}
      <nav className={isBrand ? "sidebar-nav" : "sidebar-nav hidden"} id="brandNav">
        <div className="nav-group-title">إدارة المتجر</div>
        <button className={view === "home" ? "nav-item active" : "nav-item"} data-view="home" onClick={() => navigateTo('home')}>
          <span className="nav-right"><i className="fa-solid fa-house" aria-hidden="true" />الرئيسية</span>
        </button>
        <button className={view === "products" ? "nav-item active" : "nav-item"} data-view="products" onClick={() => navigateTo('products')}>
          <span className="nav-right"><i className="fa-solid fa-box-open" aria-hidden="true" />المنتجات</span>
        </button>

        <div className="nav-group-open">
          <button className={view === "all-orders" ? "nav-item active" : "nav-item"} data-view="all-orders" onClick={() => navigateTo('all-orders')}>
            <span className="nav-right"><i className="fa-solid fa-clipboard-list" aria-hidden="true" />الطلبات</span>
            <span className="badge yellow">{newCount}</span>
          </button>
          <div className="sub-menu open">
            <button className={view === "all-orders" ? "sub-item active" : "sub-item"} data-view="all-orders" onClick={() => navigateTo('all-orders')}>كل الطلبات</button>
            <button className={view === "new-orders" ? "sub-item active" : "sub-item"} data-view="new-orders" onClick={() => navigateTo('new-orders')}>
              <span>الجديدة</span>
              <span className="sub-badge">{newCount}</span>
            </button>
            <button className={view === "in-progress" ? "sub-item active" : "sub-item"} data-view="in-progress" onClick={() => navigateTo('in-progress')}>
              <span>قيد التنفيذ</span>
              <span className="sub-badge">{inProgress}</span>
            </button>
            <button className={view === "completed-orders" ? "sub-item active" : "sub-item"} data-view="completed-orders" onClick={() => navigateTo('completed-orders')}>المكتملة</button>
          </div>
        </div>

        <button className={view === "inventory" ? "nav-item active" : "nav-item"} data-view="inventory" onClick={() => navigateTo('inventory')}>
          <span className="nav-right"><i className="fa-solid fa-cubes" aria-hidden="true" />المخزون</span>
        </button>

        <div className="nav-group-title">الأداء</div>
        <button className={view === "sales" ? "nav-item active" : "nav-item"} data-view="sales" onClick={() => navigateTo('sales')}><span className="nav-right"><i className="fa-solid fa-coins" aria-hidden="true" />المبيعات</span></button>

        <div className="nav-group-title">النظام</div>
        <button className={view === "notifications" ? "nav-item active" : "nav-item"} data-view="notifications" onClick={() => navigateTo('notifications')}>
          <span className="nav-right"><i className="fa-regular fa-bell" aria-hidden="true" />الإشعارات</span>
          <span className="badge yellow">{notificationCount}</span>
        </button>
      </nav>

      {/* قائمة مسؤول المخزن */}
      <nav className={isBrand ? "sidebar-nav hidden" : "sidebar-nav"} id="warehouseNav">
        <button className={view === "warehouse-home" ? "nav-item active" : "nav-item"} data-view="warehouse-home" onClick={() => navigateTo('warehouse-home')}><span className="nav-right"><i className="fa-solid fa-house" aria-hidden="true" />الرئيسية</span></button>
        <div className="nav-group-title">الطلبات</div>
        <button className="nav-item" onClick={() => navigateTo("warehouse-stage-1")}>قيد الانتظار</button>
        <button className="nav-item" onClick={() => navigateTo("warehouse-stage-4")}>داخل المخزن</button>
        <button className="nav-item" onClick={() => navigateTo("warehouse-stage-5")}>الشحن والتوصيل</button>
        <button className="nav-item" onClick={() => navigateTo("warehouse-stage-6")}>مكتملة</button>
        <button className="nav-item" onClick={() => navigateTo("inventory")}>المخزون</button>
      </nav>

      <div className="sidebar-footer">
        <div className="brand-card">
          <div className="brand-avatar">{businessName[0]}</div>
          <div className="brand-info">
            <span className="brand-name" id="footerTitle">{businessName}</span>
            <span className="brand-status" id="footerSub">{user?.name ?? "تسجيل الدخول"}</span>
          </div>
        </div>
      </div>
    </aside>

    {/* المحتوى الرئيسي */}
    <div className="main-content">
      {/* الشريط العلوي */}
      <header className="topbar">
        <div className="topbar-right">
          <h1 className="page-title" id="topbarTitle">{title}</h1>
          <div className="search-box">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input type="text" id="globalSearchInput" value={searchQuery} placeholder="ابحث عن طلب أو منتج أو عميل..." onChange={event => handleGlobalSearch(event.target.value)} />
          </div>
        </div>

        <div className="topbar-left">
          <MobileNavToggle open={mobileNavOpen} onToggle={() => setMobileNavOpen(open => !open)} />
          <button className="icon-btn" aria-label="الإشعارات" onClick={() => navigateTo('notifications')}>
            <i className="fa-regular fa-bell" aria-hidden="true" /> <span className="notif-dot">{notificationCount}</span>
          </button>
          <button type="button" className="profile-btn" title={user ? "تسجيل الخروج" : "تسجيل الدخول"} onClick={onAccount}>
            <span className="profile-avatar">{businessName[0]}</span>
            <span className="profile-text">
              <span className="p-brand" id="topUserName">{businessName}</span>
              <span className="p-user" id="topUserRole">{user?.name ?? "تسجيل الدخول"}</span>
            </span>
            <i className={user ? "fa-solid fa-arrow-right-from-bracket" : "fa-solid fa-arrow-right-to-bracket"} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* منطقة عرض الصفحات */}
      <main className="content-area" id="contentArea">{children}</main>
    </div>
  </div>

  {/* نافذة جانبية سريعة (Drawer) لمعاينة طلب جديد أو مكتمل */}
  <div className={drawer ? "drawer-backdrop" : "drawer-backdrop hidden"} id="drawerBackdrop" onClick={() => closeDrawer()}></div>
  <aside className={drawer ? "drawer" : "drawer hidden"} id="orderDrawer">{drawer}</aside>

  {/* رسالة إشعار سريعة (Toast) */}
  <div className={toast ? "toast" : "toast hidden"} id="toastBox" role="status">{toast}</div>
  </>);
}
