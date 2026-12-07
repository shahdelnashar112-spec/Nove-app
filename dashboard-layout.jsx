import React, { useState } from "react";
import { MobileNavToggle } from "./mobile-nav-toggle.jsx";

export function DashboardLayout({ page, title, navigateTo, toggleMenu, menuClass, children, user, brands, notifications, readNotification, onLogin, onLogout, onSearch, orderCount, lowCount }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  function goTo(event, next) {
    event.preventDefault();
    navigateTo(next);
  }

  function navClass(base, target) {
    const selected = page === "product-details" ? "products" : page;
    return selected === target ? base + " active" : base;
  }

  const brandName = brands.length === 1 ? brands[0].name : "سوق العلامات";
  const unread = notifications.filter(item => !item.is_read).length;

  return (
  <div className="dashboard-wrapper">
    {/* القائمة الجانبية */}
    <aside className={mobileNavOpen ? "sidebar mobile-open" : "sidebar"} id="dashboardSidebar"
      onClick={event => { if (event.target.closest("button, a")) setMobileNavOpen(false); }}>
      <div className="sidebar-header">
        <div className="logo-box">س</div>
        <span className="logo-text">سوق العلامات</span>
      </div>

      <nav className="sidebar-nav">
        <a href="#" className={navClass("nav-item", "home")} data-page="home" onClick={event => goTo(event, "home")}>
          <i className="fa-solid fa-house"></i>
          <span>الرئيسية</span>
        </a>

        <div className="nav-group-title">إدارة المتجر</div>

        <div className="nav-group-wrapper">
          <a href="#" className={["products", "add-product", "product-details"].includes(page) ? "nav-item has-sub active" : "nav-item has-sub"} id="productsParentBtn" onClick={event => goTo(event, "products")}>
            <div className="nav-right">
              <i className="fa-solid fa-box-open"></i>
              <span>المنتجات</span>
            </div>
            <i className="fa-solid fa-chevron-down arrow"></i>
          </a>
          <div className={["products", "add-product", "product-details"].includes(page) ? "sub-menu open" : "sub-menu"} id="productsSubMenu">
            <a href="#" className={navClass("sub-item", "products")} data-page="products" onClick={event => goTo(event, "products")}>كل المنتجات</a>
            {user?.role === "merchant" && <a href="#" className={navClass("sub-item", "add-product")} data-page="add-product" onClick={event => goTo(event, "add-product")}>إضافة منتج</a>}
          </div>
        </div>

        <a href="#" className="nav-item" onClick={event => goTo(event, "orders")}>
          <div className="nav-right">
            <i className="fa-solid fa-clipboard-list"></i>
            <span>الطلبات</span>
          </div>
          <div className="nav-left">
            <span className="badge yellow">{orderCount}</span>
            <i className="fa-solid fa-chevron-down arrow"></i>
          </div>
        </a>

        <a href="#inventory" className={navClass("nav-item", "inventory")} onClick={event => goTo(event, "inventory")}>
          <div className="nav-right">
            <i className="fa-solid fa-cubes"></i>
            <span>المخزون</span>
          </div>
          <span className="badge gray">{lowCount}</span>
        </a>

        {user?.role === "merchant" && <><div className="nav-group-title">الأداء</div>
        <a href="#sales" className="nav-item" onClick={event => goTo(event, "sales")}>
          <i className="fa-solid fa-coins"></i>
          <span>المبيعات</span>
        </a></>}

        <div className="nav-group-title">النظام</div>
        <a href="#" className="nav-item" onClick={event => { event.preventDefault(); toggleMenu(event, "notif"); }}>
          <div className="nav-right">
            <i className="fa-regular fa-bell"></i>
            <span>الإشعارات</span>
          </div>
          <span className="badge yellow">{unread}</span>
        </a>
      </nav>

      <div className="sidebar-footer">
        <div className="brand-card">
          <div className="brand-avatar">{brandName[0]}</div>
          <div className="brand-info">
            <span className="brand-name">{brandName}</span>
            <span className="brand-status">{user?.role === "warehouse_manager" ? "مسؤول المخزن" : user ? "لوحة التاجر" : "لوحة التحكم"}</span>
          </div>
        </div>
      </div>
    </aside>

    {/* المحتوى الرئيسي */}
    <main className="main-content">
      {/* الشريط العلوي المشترك */}
      <header className="topbar">
        <div className="topbar-right">
          <h1 className="page-title" id="topPageTitle">{title}</h1>
          <div className="search-box">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="globalSearch" onKeyDown={event => { if (event.key === "Enter") onSearch(event.currentTarget.value.trim()); }} placeholder="ابحث عن طلب أو منتج أو عميل" />
          </div>
        </div>

        <div className="topbar-left">
          <MobileNavToggle open={mobileNavOpen} onToggle={() => setMobileNavOpen(open => !open)} />
          <div className="dropdown-wrapper">
            <button className="icon-btn" id="notifBtn" aria-label="الإشعارات" onClick={event => user ? toggleMenu(event, "notif") : onLogin()}>
              <i className="fa-regular fa-bell"></i>
              <span className="notif-dot">{unread}</span>
            </button>
            <div className={menuClass("notif")} id="notifMenu">
              {notifications.map(notification => (
                <div className={"notif-item " + (notification.is_read ? "info" : "warning")} key={notification.id}
                  role="button" tabIndex={0} onClick={event => { event.stopPropagation(); readNotification(notification); }}
                  onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); readNotification(notification); } }}>
                  <i className="fa-regular fa-bell" />
                  <div><p>{notification.title}</p><span>{notification.body}</span></div>
                </div>
              ))}
              {!notifications.length && <div className="notif-item info">لا توجد إشعارات</div>}
            </div>
          </div>

          <div className="dropdown-wrapper">
            <button className="profile-btn" id="profileBtn" onClick={event => user ? toggleMenu(event, "profile") : onLogin()}>
              <div className="profile-avatar">{brandName[0]}</div>
              <div className="profile-text">
                <span className="p-brand">{brandName}</span>
                <span className="p-user">{user?.name ?? "تسجيل الدخول"}</span>
              </div>
              <i className="fa-solid fa-chevron-down"></i>
            </button>
            <div className={menuClass("profile")} id="profileMenu">
              <a href="#" onClick={event => { event.preventDefault(); window.alert([user?.name, user?.email].filter(Boolean).join("\n")); }}><i className="fa-regular fa-user"></i> حسابي</a>
              <hr />
              <a href="#" className="logout" onClick={event => { event.preventDefault(); onLogout(); }}><i className="fa-solid fa-arrow-right-from-bracket"></i> تسجيل الخروج</a>
            </div>
          </div>
        </div>
      </header>

      {children}
    </main>
  </div>
  );
}
