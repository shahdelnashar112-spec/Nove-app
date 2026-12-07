import React, { useState } from "react";
import { dashboardSummary, statusFilter } from "./nova-data.js";
import { SalesChart } from "./sales-chart.jsx";

const dateLabels = { 7: "آخر 7 أيام", 30: "آخر 30 يوم", 90: "آخر 3 أشهر" };

function RecentOrders({ orders, openOrder }) {
  return orders.map(order => (
    <tr key={order.id} data-status={order.status}>
      <td className="order-id">{order.id}</td>
      <td>{order.customer}</td>
      <td>{order.items}</td>
      <td>{order.date}</td>
      <td className="price">{order.value == null ? "—" : order.value.toLocaleString("en-US") + " ج.م"}</td>
      <td><span className={"pill " + (order.statusColor || "blue")}>• {order.statusLabel}</span></td>
      <td><button className="btn-view" onClick={() => openOrder(order.apiId)}>عرض</button></td>
    </tr>
  ));
}

export function DashboardHome({ active, navigateTo, toggleMenu, menuClass, orders, products, payments, openOrder, openProduct, notifications, user }) {
  const [range, setRange] = useState("30");
  const [days, setDays] = useState("30");
  const [orderFilter, setOrderFilter] = useState("all");
  const summary = dashboardSummary(orders, products, payments, Number(range));
  const chart = dashboardSummary(orders, products, payments, Number(days));
  const stages = [1, 2, 4, 6].map(stage => orders.filter(order => order.stage === stage).length);
  const percent = count => (orders.length ? Math.round(count * 100 / orders.length) : 0) + "%";
  const money = amount => amount.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const merchant = user?.role === "merchant";
  const trend = value => value == null ? "—" : value.toFixed(1) + "% " + (value >= 0 ? "↗" : "↘");
  const recentOrders = orders.filter(order => orderFilter === "all" || statusFilter(order) === orderFilter).slice(0, 5).map(order => ({ ...order,
    status: statusFilter(order), statusLabel: order.status, items: order.itemsCount + " منتجات",
    statusColor: ["gray-pill", "blue", "yellow", "purple", "purple", "purple", "green"][order.stage],
  }));
  const orderCount = filter => orders.filter(order => statusFilter(order) === filter).length;
  const ranking = products.filter(product => product.salesCount > 0).sort((a, b) => b.salesCount - a.salesCount).slice(0, 5);
  const low = products.filter(product => ["low", "out"].includes(product.status)).slice(0, 3);
  const attention = [...low.map(product => ({ key: "product-" + product.id, title: product.name, text: "المخزون: " + product.stock, action: () => openProduct(product) })),
    ...notifications.slice(0, Math.max(0, 3 - low.length)).map(item => ({ key: "notice-" + item.id, title: item.title, text: item.body }))];
  return (
      <div id="page-home" className={active ? "page-section active" : "page-section"}>
        <section className="welcome-bar">
          <div>
            <div className="breadcrumb">سوق العلامات / الرئيسية</div>
            <h2 className="welcome-title">مرحباً{user ? "، " + user.name : ""} 👋</h2>
            <p className="welcome-sub">إليك ملخص أداء علامتك التجارية اليوم</p>
          </div>

          <div className="dropdown-wrapper">
            <button className="date-filter-btn" id="dateFilterBtn" onClick={event => toggleMenu(event, "date")}>
              <i className="fa-regular fa-calendar"></i>
              <span id="selectedDateText">{dateLabels[range]}</span>
              <i className="fa-solid fa-chevron-down"></i>
            </button>
            <div className={menuClass("date")} id="dateMenu">
              <button className={range === "7" ? "date-option active" : "date-option"} data-range="7" onClick={() => setRange("7")}>{dateLabels[7]}{range === "7" && <> <i className="fa-solid fa-check" /></>}</button>
              <button className={range === "30" ? "date-option active" : "date-option"} data-range="30" onClick={() => setRange("30")}>{dateLabels[30]}{range === "30" && <> <i className="fa-solid fa-check" /></>}</button>
              <button className={range === "90" ? "date-option active" : "date-option"} data-range="90" onClick={() => setRange("90")}>{dateLabels[90]}{range === "90" && <> <i className="fa-solid fa-check" /></>}</button>
            </div>
          </div>
        </section>

        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-top">
              <span>المبيعات</span>
              <span className="kpi-icon yellow"><i className="fa-solid fa-coins"></i></span>
            </div>
            <div className="kpi-value">{merchant ? money(summary.sales) : "—"} <small>ج.م</small></div>
            <div className="kpi-footer">
              <span>{dateLabels[range]}</span>
              <span className={summary.trend < 0 ? "trend down" : "trend up"}>{trend(summary.trend)}</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>الطلبات الجديدة</span>
              <span className="kpi-icon blue"><i className="fa-solid fa-file-invoice"></i></span>
            </div>
            <div className="kpi-value">{stages[0]}</div>
            <div className="kpi-footer">
              <span>بحسب الحالة الحالية</span>
              <span className="trend up">—</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>الطلبات قيد التنفيذ</span>
              <span className="kpi-icon orange"><i className="fa-regular fa-clock"></i></span>
            </div>
            <div className="kpi-value">{orders.filter(order => order.stage > 1 && order.stage < 6).length}</div>
            <div className="kpi-footer">
              <span>تشمل قيد التجهيز</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>منتجات منخفضة المخزون</span>
              <span className="kpi-icon red"><i className="fa-solid fa-triangle-exclamation"></i></span>
            </div>
            <div className="kpi-value">{summary.lowCount}</div>
            <div className="kpi-footer">
              <span>تحتاج لإعادة التوفير</span>
              <span className="trend down">—</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>إجمالي المنتجات</span>
              <span className="kpi-icon olive"><i className="fa-solid fa-box"></i></span>
            </div>
            <div className="kpi-value">{summary.productCount}</div>
            <div className="kpi-footer">
              <span>{summary.activeCount} منتج نشط</span>
            </div>
          </div>
        </section>

        <section className="middle-grid">
          <div className="card chart-card" id="salesOverview">
            <div className="card-header">
              <div>
                <h3>نظرة عامة على المبيعات</h3>
                <span className="sub-text">{dateLabels[days]}</span>
                <div className="chart-total">
                  <strong>{merchant ? money(chart.sales) + " ج.م" : "—"}</strong>
                  <span className={chart.trend < 0 ? "trend down" : "trend up"}>{trend(chart.trend)}</span>
                  <span className="sub-text">مقارنة بالفترة السابقة</span>
                </div>
              </div>
              <div className="chart-tabs">
                <button className={days === "7" ? "chart-tab active" : "chart-tab"} data-days="7" onClick={() => setDays("7")}>7 أيام</button>
                <button className={days === "30" ? "chart-tab active" : "chart-tab"} data-days="30" onClick={() => setDays("30")}>30 يوم</button>
                <button className={days === "90" ? "chart-tab active" : "chart-tab"} data-days="90" onClick={() => setDays("90")}>3 أشهر</button>
              </div>
            </div>
            <div className="chart-container">
              {merchant ? <SalesChart sales={chart.chart} /> : <p>بيانات المبيعات متاحة للتاجر.</p>}
            </div>
          </div>

          <div className="card attention-card">
            <div className="card-header">
              <h3>يحتاج إلى انتباهك</h3>
              <span className="badge red">{attention.length} •</span>
            </div>

            <div className="alert-list">
              {attention.map((item, index) => <div className={"alert-box " + ["yellow", "pink", "gray"][index]} key={item.key}>
                <div className="alert-content"><i className="fa-solid fa-circle-info" /><div><h4>{item.title}</h4><p>{item.text}</p></div></div>
                {item.action && <button className="btn-outline" onClick={item.action}>عرض المنتج</button>}
              </div>)}
              {!attention.length && <div className="alert-box gray">لا توجد عناصر تحتاج إلى انتباه.</div>}
            </div>
          </div>
        </section>

        <section className="order-status-section">
          <div className="section-head">
            <div>
              <h3>حالة الطلبات</h3>
              <p>تابع رحلة طلباتك من الاستلام وحتى الإكمال</p>
            </div>
            <a href="../index.html" className="link-btn">عرض كل الطلبات</a>
          </div>

          <div className="status-grid">
            <div className="status-card">
              <div className="status-top">
                <span>طلبات جديدة</span>
                <span className="status-icon blue"><i className="fa-regular fa-file-lines"></i></span>
              </div>
              <div className="status-num">{stages[0]}</div>
              <div className="progress-bar"><span style={{width: percent(stages[0]),background: "#3b82f6"}}></span></div>
              <small>بانتظار قبولك</small>
            </div>

            <div className="status-card">
              <div className="status-top">
                <span>قيد التجهيز</span>
                <span className="status-icon yellow"><i className="fa-regular fa-clock"></i></span>
              </div>
              <div className="status-num">{stages[1]}</div>
              <div className="progress-bar"><span style={{width: percent(stages[1]),background: "#eab308"}}></span></div>
              <small>جارٍ تجهيزها</small>
            </div>

            <div className="status-card">
              <div className="status-top">
                <span>تم تسليمها للمخزن</span>
                <span className="status-icon purple"><i className="fa-solid fa-truck-fast"></i></span>
              </div>
              <div className="status-num">{stages[2]}</div>
              <div className="progress-bar"><span style={{width: percent(stages[2]),background: "#8b5cf6"}}></span></div>
              <small>في عهدة مخزن المنصة</small>
            </div>

            <div className="status-card">
              <div className="status-top">
                <span>مكتملة</span>
                <span className="status-icon green"><i className="fa-solid fa-check"></i></span>
              </div>
              <div className="status-num">{stages[3]}</div>
              <div className="progress-bar"><span style={{width: percent(stages[3]),background: "#10b981"}}></span></div>
              <small>تم تسليمها للعملاء</small>
            </div>
          </div>
        </section>

        <section className="bottom-grid">
          <div className="card orders-table-card">
            <div className="card-header">
              <h3>آخر الطلبات</h3>
              <a href="../index.html" className="link-btn">عرض كل الطلبات</a>
            </div>

            <div className="table-tabs" id="orderTabs">
              <button className={orderFilter === "all" ? "tab-btn active" : "tab-btn"} data-filter="all" onClick={() => setOrderFilter("all")}>الكل <span>{orders.length}</span></button>
              <button className={orderFilter === "new" ? "tab-btn active" : "tab-btn"} data-filter="new" onClick={() => setOrderFilter("new")}>جديدة <span>{orderCount("new")}</span></button>
              <button className={orderFilter === "processing" ? "tab-btn active" : "tab-btn"} data-filter="processing" onClick={() => setOrderFilter("processing")}>قيد التنفيذ <span>{orderCount("processing")}</span></button>
              <button className={orderFilter === "completed" ? "tab-btn active" : "tab-btn"} data-filter="completed" onClick={() => setOrderFilter("completed")}>مكتملة <span>{orderCount("completed")}</span></button>
              <button className={orderFilter === "cancelled" ? "tab-btn active" : "tab-btn"} data-filter="cancelled" onClick={() => setOrderFilter("cancelled")}>ملغية <span>{orderCount("cancelled")}</span></button>
            </div>

            <div className="table-responsive">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>رقم الطلب</th>
                    <th>العميل</th>
                    <th>المنتجات</th>
                    <th>التاريخ</th>
                    <th>الإجمالي</th>
                    <th>الحالة</th>
                    <th>الإجراء</th>
                  </tr>
                </thead>
                <tbody id="ordersBody">
                  <RecentOrders orders={recentOrders} openOrder={openOrder} />
                </tbody>
              </table>
            </div>
            <div className="table-footer">{recentOrders.length ? "آخر الطلبات المعروضة: " + recentOrders.length : "لا توجد طلبات مطابقة"}</div>
          </div>

          <div className="side-widgets">
            <div className="card">
              <div className="card-header">
                <h3>أفضل المنتجات مبيعاً</h3>
              </div>
              <div className="top-products-list">
                {ranking.map((product, index) => (
                  <div className="product-row" key={product.id}>
                    <div className="prod-right"><span className="rank">{index + 1}</span><div className="prod-icon"><i className="fa-solid fa-box-open" /></div><div><h4>{product.name}</h4><small>{product.salesCount} وحدة مباعة</small></div></div>
                    <strong className="prod-price">{money(product.price)} ج.م</strong>
                  </div>
                ))}
                {!ranking.length && <div className="product-row">لا توجد بيانات منتجات</div>}
              </div>
            </div>

            <div className="card quick-actions-card">
              <h3>إجراءات سريعة</h3>
              {merchant && <button className="quick-btn primary" onClick={() => navigateTo('add-product')}><i className="fa-solid fa-plus"></i> إضافة منتج</button>}
              <button className="quick-btn" onClick={() => navigateTo('products')}><i className="fa-regular fa-file-lines"></i> عرض المنتجات</button>
              <button className="quick-btn" onClick={() => navigateTo('inventory')}><i className="fa-solid fa-cubes"></i> إدارة المخزون</button>
            </div>
          </div>
        </section>
      </div>
  );
}
