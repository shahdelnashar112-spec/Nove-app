import React, { useContext, useEffect, useState } from "react";
import { api } from "./api.js";
import { OrdersContext } from "./orders-context.js";
import { dateText, dateValue } from "./nova-data.js";

const money = amount => amount == null ? "—" : amount.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ج.م";

function filterOrders(orders, state) {
  const query = state.searchQuery.trim().toLowerCase();
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  if (state.dateFilter !== "all") since.setDate(since.getDate() - (Number(state.dateFilter) - 1));
  return orders.filter(order => {
    const match = [order.id, order.customer, order.products, ...order.skuList.map(item => item.sku)]
      .some(value => String(value).toLowerCase().includes(query));
    const dateMatch = state.dateFilter === "all" || dateValue(order.createdAt) >= since;
    return match && dateMatch;
  }).sort((a, b) => state.sort === "value" ? (b.value ?? 0) - (a.value ?? 0) : String(b.createdAt).localeCompare(String(a.createdAt)));
}

function OrderFilters({ state, updateState }) {
  return <>
    <select className="filter-select" aria-label="تاريخ الطلب" value={state.dateFilter} onChange={event => updateState({ dateFilter: event.target.value, listPage: 1 })}>
      <option value="all">كل التواريخ</option><option value="1">اليوم</option><option value="7">آخر 7 أيام</option>
    </select>
    <select className="filter-select" aria-label="ترتيب الطلبات" value={state.sort} onChange={event => updateState({ sort: event.target.value, listPage: 1 })}>
      <option value="newest">ترتيب حسب الأحدث</option><option value="value">الأعلى قيمة</option>
    </select>
  </>;
}

function OrderPagination({ total, page, updateState }) {
  const last = Math.max(1, Math.ceil(total / 10));
  const active = Math.min(last, page);
  return <div className="pagination-bar">
    <div>{total ? <>عرض {(active - 1) * 10 + 1}–{Math.min(active * 10, total)} من {total} طلب</> : "لا توجد طلبات مطابقة"}</div>
    <div className="page-btns">
      <button className="page-btn" type="button" aria-label="السابق" disabled={active === 1} onClick={() => updateState({ listPage: active - 1 })}>‹</button>
      <button className="page-btn active" type="button">{active}</button>
      <button className="page-btn" type="button" aria-label="التالي" disabled={active === last} onClick={() => updateState({ listPage: active + 1 })}>›</button>
    </div>
  </div>;
}

function pageOf(orders, page) {
  const start = (Math.min(page, Math.max(1, Math.ceil(orders.length / 10))) - 1) * 10;
  return orders.slice(start, start + 10);
}

function exportOrders(orders) {
  const sanitize = value => {
    const text = String(value ?? "");
    const safe = /^[=+@\-\t\r\n]/.test(text) ? "\x27" + text : text;
    return "\"" + safe.replaceAll("\"", "\"\"") + "\"";
  };
  const rows = [["رقم الطلب", "العميل", "المنتجات", "الحالة", "القيمة", "التاريخ"], ...orders.map(order => [order.id, order.customer, order.products, order.status, order.value, order.date])];
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map(row => row.map(sanitize).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "nova-orders.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AllOrders() {
  const { state, updateState, navigateTo } = useContext(OrdersContext);
  const counts = [1, 2, 3, 4, 5, 6].map(stage => state.orders.filter(order => order.stage === stage).length);
  const statuses = [...new Set(state.orders.map(order => order.status))];
  const requiresAttention = state.orders.filter(order => [1, 2].includes(order.stage) && order.waitingDays >= 2).length;
  const filtered = filterOrders(state.orders, state).filter(order =>
    (state.view !== "in-progress" || (order.stage > 1 && order.stage < 6)) &&
    (state.statusFilter === "الكل" || order.status === state.statusFilter) &&
    (!state.orderStageFilter || order.stage === state.orderStageFilter));
  const stageNames = ["طلب جديد", "قيد التجهيز", "جاهز للتسليم للمخزن", "تم استلامه بالمخزن", "قيد التوصيل", "مكتمل"];
  return (<>
    <div className="page-header-row">
      <div>
        <div className="breadcrumb">سوق العلامات / الطلبات</div>
        <h2 className="section-heading">{state.view === "in-progress" ? "الطلبات قيد التنفيذ" : "الطلبات"}</h2>
        <p className="section-desc">تابع طلبات منتجات علامتك التجارية وحالة تجهيزها.</p>
      </div>
      <div className="header-actions">
        <button className="btn" disabled={!filtered.length} onClick={() => exportOrders(filtered)}>⬇ تصدير الطلبات</button>
      </div>
    </div>

    <div className="stats-grid-5">
      <div className="stat-card highlight-gold" onClick={() => navigateTo('new-orders')}>
        <div className="stat-top"><span>طلبات جديدة</span><span className="stat-icon blue"><i className="fa-solid fa-file-invoice" aria-hidden="true" /></span></div>
        <div className="stat-value">{counts[0]}</div>
      </div>
      <div className="stat-card" onClick={() => updateState({ statusFilter: "قيد التجهيز", orderStageFilter: null, listPage: 1 })}>
        <div className="stat-top"><span>قيد التجهيز</span><span className="stat-icon"><i className="fa-regular fa-clock" aria-hidden="true" /></span></div>
        <div className="stat-value">{counts[1]}</div>
      </div>
      <div className="stat-card">
        <div className="stat-top"><span>جاهزة للتسليم للمخزن</span><span className="stat-icon"><i className="fa-solid fa-box-open" aria-hidden="true" /></span></div>
        <div className="stat-value">{counts[2]}</div>
      </div>
      <div className="stat-card">
        <div className="stat-top"><span>لدى المخزن</span><span className="stat-icon blue"><i className="fa-solid fa-warehouse" aria-hidden="true" /></span></div>
        <div className="stat-value">{counts[3]}</div>
      </div>
      <div className="stat-card" onClick={() => navigateTo('completed-orders')}>
        <div className="stat-top"><span>مكتملة</span><span className="stat-icon green"><i className="fa-solid fa-check" aria-hidden="true" /></span></div>
        <div className="stat-value">{counts[5]}</div>
      </div>
    </div>

    <div className="alert-banner">
      <span>⚠</span>
      <span>{requiresAttention} طلب يحتاج إلى متابعة — طلبات جديدة أو قيد التجهيز مر عليها يومان أو أكثر.</span>
    </div>

    <div style={{marginBottom: "12px"}}>
      <button className="btn" onClick={() => navigateTo('new-orders')}>عرض الطلبات الجديدة</button>
    </div>

    <div className="mini-chips-row">
      <span className="mini-chip">ملغي: {state.orders.filter(order => order.rawStatus === "cancelled").length}</span>
      <span className="mini-chip">مرتجع: {state.orders.filter(order => order.rawStatus === "returned").length}</span>
    </div>

    <div className="journey-card">
      <div className="journey-header">
        <div>
          <h3 className="panel-title" style={{marginBottom: "2px"}}>رحلة الطلب</h3>
          <p className="section-desc">تجهز أنت الطلب وتسلمه للمخزن، ثم يتولى المخزن والتوصيل بقية المراحل.</p>
        </div>
      </div>

      <div className="journey-groups">
        <div className="group-pill group-brand">✓ مسؤوليتك (1 - 3)</div>
        <div className="group-pill group-warehouse">⟳ يتم تنفيذها بواسطة المخزن والمنصة (4 - 6)</div>
      </div>

      <div className="steps-row">
        {stageNames.map((name, index) => (
          <button type="button" key={index + 1} className={"step-node " + (state.orderStageFilter === index + 1 ? "active" : "")} aria-pressed={state.orderStageFilter === index + 1} onClick={() => updateState({ orderStageFilter: state.orderStageFilter === index + 1 ? null : index + 1, statusFilter: "الكل", listPage: 1 })}>
            <div className="step-circle">{index + 1}</div>
            <div className="step-title">{name}</div>
            <div className="step-count">{counts[index]}</div>
          </button>
        ))}
      </div>
    </div>

    <div className="filters-bar">
      <input className="filter-input" type="text" placeholder="ابحث برقم الطلب أو اسم العميل..." value={state.searchQuery} onChange={event => updateState({ searchQuery: event.target.value, listPage: 1 })} />
      <select className="filter-select" aria-label="حالة الطلب" value={state.statusFilter} onChange={event => updateState({ statusFilter: event.target.value, orderStageFilter: null, listPage: 1 })}>
        <option value="الكل">الكل</option>
        {statuses.map(status => <option key={status} value={status}>{status}</option>)}
      </select>
      <OrderFilters state={state} updateState={updateState} />
    </div>

    <div className="table-card">
      <table>
        <thead>
          <tr>
            <th>رقم الطلب</th>
            <th>العميل</th>
            <th>المنتجات</th>
            <th>عدد المنتجات</th>
            <th>قيمة منتجات علامتي بدون الطلبات الأخرى</th>
            <th>تاريخ الطلب</th>
            <th>الحالة</th>
            <th>الإجراء</th>
          </tr>
        </thead>
        <tbody>
          {pageOf(filtered, state.listPage).map((o) => (
            <tr key={o.id}>
              <td><span className="order-id">{o.id}</span></td>
              <td>{o.customer}</td>
              <td>{o.products}</td>
              <td>{o.itemsCount}</td>
              <td><strong>{money(o.value)}</strong></td>
              <td>
                <div>{o.date}</div>
                <small style={{color: "var(--text-muted)"}}>{o.time}</small>
              </td>
              <td>
                <span className={"status-badge " + (o.status === "جديد" ? "badge-new" : "badge-prep") + ""}>
                  {o.status === "جديد" ? "+ جديد" : "⏱ " + o.status}
                </span>
                {o.stage >= 1 && o.stage <= 2 && o.waitingDays >= 2 && <span className="sub-warning">⚠ بانتظارك منذ {o.waitingDays === 2 ? "يومين" : o.waitingDays + " أيام"}</span>}
              </td>
              <td>
                <button className="btn" style={{padding: "5px 10px",fontSize: "12px"}} onClick={() => navigateTo('order-details', o.id)} title="عرض التفاصيل">⋮ تفاصيل</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <OrderPagination total={filtered.length} page={state.listPage} updateState={updateState} />
    </div>
  </>);
}

export function NewOrders() {
  const { state, updateState, navigateTo, openOrderDrawer } = useContext(OrdersContext);
  const newList = filterOrders(state.orders.filter(order => order.stage === 1), state);
  return (<>
    <div className="page-header-row">
      <div>
        <div className="breadcrumb">الرئيسية / الطلبات / الجديدة</div>
        <h2 className="section-heading">الطلبات الجديدة</h2>
        <p className="section-desc">الطلبات الجديدة التي تحتوي على منتجات من علامتك التجارية وتحتاج إلى التجهيز.</p>
      </div>
      <div className="header-actions">
        <button className="btn" onClick={() => navigateTo('all-orders')}>→ العودة إلى كل الطلبات</button>
      </div>
    </div>

    <div className="stats-grid-4">
      <div className="stat-card highlight-gold">
        <div className="stat-top"><span>طلبات جديدة</span><span className="stat-icon blue"><i className="fa-solid fa-file-invoice" aria-hidden="true" /></span></div>
        <div className="stat-value">{newList.length}</div>
        <div className="stat-sub">طلبات تحتاج إلى إجراء</div>
      </div>
      <div className="stat-card stat-card-wide" style={{display: "flex",alignItems: "center"}}>
        <div className="alert-banner" style={{margin: "0",width: "100%"}}>
          <span>ℹ</span>
          <span>تُعرض حالة الطلب حسب آخر تحديث على الخادم.</span>
        </div>
      </div>
    </div>

    <div className="filters-bar">
      <input className="filter-input" type="text" placeholder="ابحث برقم الطلب أو اسم العميل..." value={state.searchQuery} onChange={event => updateState({ searchQuery: event.target.value, listPage: 1 })} />
      <OrderFilters state={state} updateState={updateState} />
    </div>

    <div className="table-card">
      <table>
        <thead>
          <tr>
            <th>رقم الطلب</th>
            <th>العميل</th>
            <th>منتجات علامتي</th>
            <th>عدد المنتجات</th>
            <th>قيمة منتجات علامتي بدون الطلبات الأخرى</th>
            <th>تاريخ الطلب</th>
            <th>وقت الطلب</th>
            <th>الحالة</th>
            <th>الإجراء</th>
          </tr>
        </thead>
        <tbody>
          {pageOf(newList, state.listPage).map((o) => (
            <tr key={o.id}>
              <td><span className="order-id">{o.id}</span></td>
              <td>{o.customer}</td>
              <td>{o.products}</td>
              <td>{o.itemsCount}</td>
              <td><strong>{money(o.value)}</strong></td>
              <td>{o.date}</td>
              <td>{o.time}</td>
              <td><span className="status-badge badge-new">{o.status}</span></td>
              <td>
                <button className="btn" style={{padding: "5px 12px",fontSize: "12px"}} onClick={() => openOrderDrawer(o.id, 'new')}>عرض الطلب</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <OrderPagination total={newList.length} page={state.listPage} updateState={updateState} />
    </div>

  </>);
}

export function CompletedOrders() {
  const { state, updateState, navigateTo, openOrderDrawer } = useContext(OrdersContext);
  const completed = filterOrders(state.completedOrders, state);
  const total = state.completedOrders.reduce((sum, order) => sum + (order.value ?? 0), 0);
  const now = new Date();
  return (<>
    <div className="page-header-row">
      <div>
        <div className="breadcrumb">الرئيسية / الطلبات / المكتملة</div>
        <h2 className="section-heading">الطلبات المكتملة</h2>
        <p className="section-desc">استعرض الطلبات التي تم تسليمها وإكمالها بنجاح والتي تحتوي على منتجات من علامتك التجارية.</p>
      </div>
      <div className="header-actions">
        <button className="btn" onClick={() => navigateTo('all-orders')}>→ العودة إلى كل الطلبات</button>
      </div>
    </div>

    <div className="stats-grid-4">
      <div className="stat-card">
        <div className="stat-top"><span>الطلبات المكتملة</span><span className="stat-icon green"><i className="fa-solid fa-check" aria-hidden="true" /></span></div>
        <div className="stat-value">{state.completedOrders.length}</div>
      </div>
      <div className="stat-card">
        <div className="stat-top"><span>قيمة المبيعات</span><span className="stat-icon"><i className="fa-solid fa-coins" aria-hidden="true" /></span></div>
        <div className="stat-value">{money(total)}</div>
        <div className="stat-sub">قيمة مبيعات علامتك التجارية</div>
      </div>
      <div className="stat-card">
        <div className="stat-top"><span>متوسط قيمة الطلب</span><span className="stat-icon blue"><i className="fa-solid fa-chart-column" aria-hidden="true" /></span></div>
        <div className="stat-value">{money(state.completedOrders.length ? total / state.completedOrders.length : 0)}</div>
        <div className="stat-sub">متوسط قيمة منتجات العلامة في الطلب</div>
      </div>
      <div className="stat-card">
        <div className="stat-top"><span>مكتملة هذا الشهر</span><span className="stat-icon"><i className="fa-regular fa-calendar" aria-hidden="true" /></span></div>
        <div className="stat-value">{state.completedOrders.filter(order => { const date = dateValue(order.deliveredAt); return date?.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear(); }).length}</div>
      </div>
    </div>

    <div className="filters-bar">
      <input className="filter-input" type="text" placeholder="ابحث برقم الطلب أو اسم العميل..." value={state.searchQuery} onChange={event => updateState({ searchQuery: event.target.value, listPage: 1 })} />
      <OrderFilters state={state} updateState={updateState} />
    </div>

    <div className="table-card">
      <table>
        <thead>
          <tr>
            <th>رقم الطلب</th>
            <th>العميل</th>
            <th>منتجات علامتي</th>
            <th>عدد المنتجات</th>
            <th>قيمة منتجات علامتي بدون الطلبات الأخرى</th>
            <th>تاريخ الطلب</th>
            <th>تاريخ الإكمال</th>
            <th>الحالة</th>
            <th>الإجراء</th>
          </tr>
        </thead>
        <tbody>
          {pageOf(completed, state.listPage).map((o) => (
            <tr key={o.id}>
              <td><span className="order-id">{o.id}</span></td>
              <td>{o.customer}</td>
              <td>{o.products}</td>
              <td>{o.itemsCount}</td>
              <td><strong>{money(o.value)}</strong></td>
              <td>{o.orderDate}</td>
              <td>{o.doneDate}</td>
              <td><span className="status-badge badge-done">✓ مكتمل</span></td>
              <td>
                <button className="btn" style={{padding: "5px 12px",fontSize: "12px"}} onClick={() => openOrderDrawer(o.id, 'completed')}>عرض الطلب</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <OrderPagination total={completed.length} page={state.listPage} updateState={updateState} />
    </div>

  </>);
}

export function OrderDetails() {
  const { state, navigateTo, user } = useContext(OrdersContext);
  const order = state.orders.find((o) => o.id === state.selectedOrderId);
  if (!order) return null;
  const merchant = user?.role === "merchant";

  const stageNames = [
    "طلب جديد",
    "قيد التجهيز",
    "جاهز للتسليم للمخزن",
    "تم استلامه بالمخزن",
    "قيد التوصيل",
    "مكتمل"
  ];

  return (<>
    <div className="page-header-row">
      <div>
        <div className="breadcrumb">الرئيسية / الطلبات / تفاصيل الطلب</div>
        <div style={{display: "flex",alignItems: "center",gap: "10px",flexWrap: "wrap"}}>
          <h2 className="section-heading">تفاصيل الطلب {order.id}</h2>
          <span className={"status-badge " + (order.status === "جديد" ? "badge-new" : "badge-prep") + ""}>
            {order.status === "جديد" ? "+ جديد" : "⏱ " + order.status}
          </span>
        </div>
        <p className="section-desc">تاريخ الطلب: {order.date} — {order.time}</p>
      </div>
      <div className="header-actions">
        <button className="btn" onClick={() => navigateTo(user?.role === 'warehouse_manager' ? 'warehouse-home' : 'all-orders')}>→ العودة للطلبات</button>
      </div>
    </div>

    <div className="details-grid">
      {/* العمود الأيمن: بيانات العميل وسجل الطلب */}
      <div className="side-stack">
        <div className="panel-card">
          <h3 className="panel-title">بيانات العميل</h3>
          <div style={{marginBottom: "10px"}}>
            <small style={{color: "var(--text-muted)"}}>اسم العميل</small>
            <div style={{fontWeight: "700"}}>{order.customer}</div>
          </div>
          <div style={{marginBottom: "10px"}}>
            <small style={{color: "var(--text-muted)"}}>رقم الهاتف</small>
            <div style={{fontWeight: "700",direction: "ltr",textAlign: "right"}}>{order.phone}</div>
          </div>
          <div style={{marginBottom: "10px"}}>
            <small style={{color: "var(--text-muted)"}}>عنوان التوصيل</small>
            <div style={{fontWeight: "600"}}>{order.address}</div>
          </div>
          <small style={{color: "var(--text-muted)"}}>تُعرض هذه البيانات لغرض تجهيز الطلب فقط</small>
        </div>

        <div className="panel-card">
          <h3 className="panel-title">سجل الطلب</h3>
          <div className="timeline-list">
            <div className="timeline-item">
              <span className="tl-dot done">1</span>
              <div>
                <strong>طلب جديد</strong><br />
                <span style={{color: "var(--text-muted)"}}>تم استلام الطلب من العميل — {order.date} {order.time}</span>
              </div>
            </div>
            <div className="timeline-item">
              <span className={"tl-dot " + (order.stage >= 2 ? "done" : "") + ""}>2</span>
              <div>
                <strong>بدء تجهيز الطلب</strong><br />
                <span style={{color: "var(--text-muted)"}}>{order.stage >= 2 ? "تم البدء بالتجهيز" : "لم يتم بعد"}</span>
              </div>
            </div>
            <div className="timeline-item">
              <span className={"tl-dot " + (order.stage >= 3 ? "done" : "") + ""}>3</span>
              <div>
                <strong>المنتجات جاهزة للتسليم للمخزن</strong><br />
                <span style={{color: "var(--text-muted)"}}>{order.stage >= 3 ? "جاهزة للتسليم" : "لم يتم بعد"}</span>
              </div>
            </div>
            <div className="timeline-item">
              <span className={"tl-dot " + (order.stage >= 4 ? "done" : "") + ""}>4</span>
              <div>
                <strong>تم استلامه بالمخزن</strong><br />
                <span style={{color: "var(--text-muted)"}}>يحدثها المخزن تلقائياً</span>
              </div>
            </div>
            <div className="timeline-item">
              <span className={"tl-dot " + (order.stage >= 5 ? "done" : "") + ""}>5</span>
              <div>
                <strong>قيد التوصيل</strong><br />
                <span style={{color: "var(--text-muted)"}}>يحدثها المخزن تلقائياً</span>
              </div>
            </div>
            <div className="timeline-item">
              <span className={"tl-dot " + (order.stage >= 6 ? "done" : "") + ""}>6</span>
              <div>
                <strong>مكتمل</strong><br />
                <span style={{color: "var(--text-muted)"}}>يحدثها المخزن تلقائياً</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* العمود الأيسر: ملخص الطلب، المنتجات، التجهيز، والملاحظات */}
      <div className="side-stack">
        <div className="panel-card">
          <h3 className="panel-title">ملخص الطلب</h3>
          {order.payments.length > 0 && <p className="section-desc">المدفوعات: {order.payments.map(payment => money(Number(payment.amount)) + " (" + ({paid: "مدفوع", pending: "قيد الدفع", escrow_held: "مبلغ محتجز"}[payment.status] ?? payment.status) + ")").join("، ")}</p>}
          <div className="summary-row-4">
            <div>
              <small style={{color: "var(--text-muted)"}}>رقم الطلب</small>
              <div style={{fontWeight: "800"}}>{order.id}</div>
            </div>
            <div>
              <small style={{color: "var(--text-muted)"}}>تاريخ الطلب</small>
              <div style={{fontWeight: "700"}}>{order.date} — {order.time}</div>
            </div>
            <div>
              <small style={{color: "var(--text-muted)"}}>حالة طلب العلامة</small>
              <div><span className={"status-badge " + (order.status === "جديد" ? "badge-new" : "badge-prep") + ""}>{order.status === "جديد" ? "+ جديد" : order.status}</span></div>
            </div>
            <div>
              <small style={{color: "var(--text-muted)"}}>{merchant ? "قيمة منتجات علامتي" : "قيمة الطلب"}</small>
              <div style={{fontWeight: "800",fontSize: "16px"}}>{money(order.value)}</div>
            </div>
          </div>

          {merchant && <div className="info-box-gold">
            ℹ القيمة المعروضة تخص منتجات علامتك التجارية فقط. قد يحتوي الطلب على منتجات من علامات أخرى لا تظهر هنا. ويتولى المخزن تجميع الطلب الكامل.
          </div>}

          <div className="info-box-gold" style={{display: "flex",justifyContent: "space-between",alignItems: "center",flexWrap: "wrap",gap: "10px"}}>
            <div>
              <strong>الحالة الحالية: {order.status}</strong><br />
              <small>تُحدّث الحالة من النظام المسؤول عن الطلب.</small>
            </div>
            <StartOrderButton order={order} />
          </div>
        </div>

        <div className="panel-card">
          <h3 className="panel-title">{merchant ? "منتجات علامتي في هذا الطلب" : "منتجات الطلب"}</h3>
          <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>المنتج</th>
                <th>SKU</th>
                <th>الكمية</th>
                <th>سعر الوحدة</th>
                <th>الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {(order.skuList ?? []).map((item, index) => (
                <tr key={index}>
                  <td><strong>{item.name}</strong></td>
                  <td><span className="status-badge" style={{background: "var(--panel-muted)",color: "var(--text-dark)"}}>{item.sku}</span></td>
                  <td>{item.qty}</td>
                  <td>{money(item.price)}</td>
                  <td><strong>{money(item.price == null ? null : item.qty * item.price)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <div style={{display: "flex",justifyContent: "space-between",paddingTop: "14px",marginTop: "10px",borderTop: "1px solid var(--border-color)",fontWeight: "800"}}>
            <span>الإجمالي</span>
            <span>{money(order.value)}</span>
          </div>
        </div>

        <div className="panel-card">
          <h3 className="panel-title">حالة تجهيز منتجات العلامة</h3>
          <p className="section-desc" style={{marginBottom: "14px"}}>تُعرض مراحل الطلب حسب الحالة المسجلة.</p>

          {merchant && <div className="journey-groups">
            <div className="group-pill group-brand">✓ مسؤوليتك</div>
            <div className="group-pill group-warehouse">⟳ يتم تنفيذها بواسطة المخزن</div>
          </div>}

          <div className="steps-row">
            {stageNames.map((label, idx) => {
              const num = idx + 1;
              const isCurrent = order.stage === num;
              return (
                <div key={num} className={"step-node " + (isCurrent ? "active" : "") + ""} >
                  <div className="step-circle">{num}</div>
                  <div className="step-title">{label}</div>
                  
                </div>
              );
            })}
          </div>
        </div>

        <OrderNotes order={order} merchant={merchant} />
      </div>
    </div>
  </>);
}

function StartOrderButton({ order }) {
  const { user, startOrder, startingOrder } = useContext(OrdersContext);
  if (user?.role !== "merchant" || order.rawStatus !== "new") return null;
  return <button type="button" className="btn btn-primary" disabled={startingOrder !== null} onClick={() => startOrder(order)}>
    {startingOrder === order.id ? "جارٍ بدء التجهيز…" : "بدء تجهيز الطلب"}
  </button>;
}

function OrderNotes({ order, merchant }) {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(merchant);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!merchant) return;
    const controller = new AbortController();
    api.orderNotes(order.apiId, controller.signal).then(setNotes).catch(failure => {
      if (!controller.signal.aborted && failure.status !== 401) setError(failure.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [order.apiId, merchant, reload]);

  async function addNote(event) {
    event.preventDefault();
    if (!text.trim() || saving || loading) return;
    setSaving(true);
    setError("");
    try {
      const note = await api.addOrderNote(order.apiId, text.trim());
      setNotes(current => [note, ...current]);
      setText("");
    } catch (failure) {
      if (failure.status !== 401) setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  const displayedNotes = [...notes.map(note => ({ ...note, key: "note-" + note.id, time: dateText(note.created_at) })),
    ...order.notes.map(note => ({ ...note, key: "item-" + note.id }))];
  return <div className="panel-card">
    <h3 className="panel-title">ملاحظات الطلب</h3>
    {loading && <p role="status">جارٍ تحميل الملاحظات…</p>}
    {error && <p role="alert">{error}</p>}
    {error && !loading && !saving && <button type="button" className="btn" onClick={() => {
      setError(""); setLoading(true); setReload(value => value + 1);
    }}>إعادة تحميل الملاحظات</button>}
    {!loading && !error && !displayedNotes.length && <p className="section-desc">لا توجد ملاحظات على الطلب.</p>}
    {displayedNotes.map(note => <div key={note.key} className="note-item">
      <div style={{display: "flex", justifyContent: "space-between", marginBottom: "4px"}}>
        <strong>{note.author}</strong><small>{note.time}</small>
      </div>
      <div>{note.text}</div>
    </div>)}
    {merchant && <form onSubmit={addNote}>
      <label htmlFor="newNoteInput">إضافة ملاحظة</label>
      <textarea className="note-textarea" id="newNoteInput" maxLength={300} value={text} onChange={event => setText(event.target.value)} disabled={saving} />
      <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
        <button className="btn" disabled={!text.trim() || loading || saving}>{saving ? "جارٍ الحفظ…" : "+ إضافة ملاحظة"}</button>
        <span>{text.length}/300</span>
      </div>
    </form>}
  </div>;
}

export function WarehouseDashboard() {
  const { state, navigateTo, updateState } = useContext(OrdersContext);
  const scoped = filterOrders(state.orders, state);
  const shown = scoped.filter(order => !state.warehouseStage || order.stage === state.warehouseStage);
  const arrived = scoped.filter(order => order.stage === 4).length;
  const shipping = scoped.filter(order => order.stage === 5).length;
  const active = scoped.filter(order => order.stage > 0 && order.stage < 6).length;
  const attention = scoped.filter(order => order.stage > 0 && order.stage <= 3 && order.waitingDays >= 2).slice(0, 3);
  const percent = count => (scoped.length ? Math.round(count * 100 / scoped.length) : 0) + "%";
  return (<>
    <div className="page-header-row">
      <div>
        <h2 className="section-heading">مرحباً، مسؤول المخزن 👋</h2>
        <p className="section-desc">إليك ملخص عمليات المخزن اليوم</p>
      </div>
      <div>
        <span className="status-badge" style={{background: "var(--card-bg)",border: "1px solid var(--border-color)",padding: "6px 14px"}}>{dateText(new Date().toISOString())}</span>
      </div>
    </div>

    <div className="stats-grid-4">
      <div className="stat-card">
        <div className="stat-top"><span>الشحنات الواردة</span><span className="stat-icon"><i className="fa-solid fa-box-open" aria-hidden="true" /></span></div>
        <div className="stat-value">— <small style={{fontSize: "12px",color: "var(--text-muted)"}}>اليوم</small></div>
        <div style={{marginTop: "10px"}}>بيانات الشحنات غير متاحة</div>
      </div>

      <div className="stat-card">
        <div className="stat-top"><span>تحتاج إلى مراجعة</span><span className="stat-icon red"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /></span></div>
        <div className="stat-value">— <small style={{fontSize: "12px",color: "var(--text-muted)"}}>شحنات</small></div>
        <div style={{marginTop: "10px"}}>بيانات المراجعة غير متاحة</div>
      </div>

      <div className="stat-card">
        <div className="stat-top"><span>مستلمة في المخزن</span><span className="stat-icon blue"><i className="fa-solid fa-boxes-stacked" aria-hidden="true" /></span></div>
        <div className="stat-value">{arrived} <small style={{fontSize: "12px",color: "var(--text-muted)"}}>طلب</small></div>
        <div style={{marginTop: "10px"}}><button className="btn" style={{padding: "4px 10px",fontSize: "11.5px"}} onClick={() => navigateTo("warehouse-stage-4")}>عرض الطلبات</button></div>
      </div>

      <div className="stat-card">
        <div className="stat-top"><span>الشحن والتوصيل</span><span className="stat-icon green"><i className="fa-solid fa-truck" aria-hidden="true" /></span></div>
        <div className="stat-value">{shipping} <small style={{fontSize: "12px",color: "var(--text-muted)"}}>طلب</small></div>
        <div style={{marginTop: "10px"}}><button className="btn" style={{padding: "4px 10px",fontSize: "11.5px"}} onClick={() => navigateTo("warehouse-stage-5")}>عرض الطلبات</button></div>
      </div>
    </div>

    <div className="warehouse-grid-2">
      <div className="panel-card">
        <div style={{display: "flex",justifyContent: "space-between",alignItems: "center",marginBottom: "12px"}}>
          <h3 className="panel-title" style={{margin: "0"}}>يحتاج إلى انتباه</h3>
          <span className="status-badge" style={{background: "var(--red-soft)",color: "var(--red-text)"}}>{attention.length} •</span>
        </div>

        {attention.map(order => <div className="attention-card att-yellow" key={order.id}>
          <span>{order.id} — {order.status}</span>
          <button className="btn" onClick={() => navigateTo("order-details", order.id)}>عرض الطلب</button>
        </div>)}
        {!attention.length && <div className="attention-card att-blue">لا توجد طلبات متأخرة تحتاج إلى متابعة.</div>}
      </div>

      <div className="panel-card">
        <h3 className="panel-title">عمليات اليوم</h3>

        <div className="progress-row">
          <div className="progress-meta"><span>الشحنات الواردة</span><span>—</span></div>
          <div className="progress-track"><div className="progress-fill" style={{width: 0}}></div></div>
        </div>

        <div className="progress-row">
          <div className="progress-meta"><span>بانتظار التحقق</span><span>—</span></div>
          <div className="progress-track"><div className="progress-fill" style={{width: 0}}></div></div>
        </div>

        <div className="progress-row">
          <div className="progress-meta"><span>مستلمة في المخزن</span><span>{arrived}</span></div>
          <div className="progress-track"><div className="progress-fill" style={{width: percent(arrived)}}></div></div>
          <button className="btn" style={{border: "none",background: "none",padding: "2px 0",fontSize: "11.5px",color: "var(--blue-text)"}} onClick={() => navigateTo("warehouse-stage-4")}>عرض القائمة</button>
        </div>

        <div className="progress-row" style={{marginBottom: "0"}}>
          <div className="progress-meta"><span>الشحن والتوصيل</span><span>{shipping}</span></div>
          <div className="progress-track"><div className="progress-fill" style={{width: percent(shipping)}}></div></div>
          <button className="btn" style={{border: "none",background: "none",padding: "2px 0",fontSize: "11.5px",color: "var(--blue-text)"}} onClick={() => navigateTo("warehouse-stage-5")}>عرض القائمة</button>
        </div>
      </div>
    </div>

    <div className="panel-card" style={{marginBottom: "18px"}}>
      <h3 className="panel-title">حالة الطلبات</h3>
      <small style={{color: "var(--text-muted)"}}>إجمالي الطلبات النشطة: {active}</small>
    </div>

    <div className="warehouse-grid-2" style={{marginBottom: "0"}}>
      <div className="panel-card">
        <div style={{display: "flex",justifyContent: "space-between",alignItems: "center",marginBottom: "12px"}}>
          <h3 className="panel-title" style={{margin: "0"}}>آخر النشاطات</h3>
        </div>
        <ul style={{listStyle: "none",display: "flex",flexDirection: "column",gap: "10px",fontSize: "12.5px"}}>
          {scoped.slice(0, 4).map(order => <li key={order.id}>• {order.id} — {order.status} <small style={{color: "var(--text-muted)"}}>{order.updatedAt}</small></li>)}
          {!scoped.length && <li>لا توجد نشاطات.</li>}
        </ul>
      </div>

      <div className="panel-card">
        <div style={{display: "flex",justifyContent: "space-between",alignItems: "center",marginBottom: "12px"}}>
          <h3 className="panel-title" id="warehouseOrders" style={{margin: "0"}}>آخر الطلبات</h3>
          <button className="btn" style={{border: "none",background: "none",fontSize: "12px",color: "var(--blue-text)"}} onClick={() => updateState({ warehouseStage: null, listPage: 1, searchQuery: "" })}>عرض كل الطلبات</button>
        </div>
        <div className="table-responsive"><table>
          <thead>
            <tr>
              <th>رقم الطلب</th>
              <th>العميل</th>
              <th>عدد المنتجات</th>
              <th>العلامات التجارية</th>
              <th>حالة الطلب</th>
              <th>آخر تحديث</th>
              <th>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            {pageOf(shown, state.listPage).map(order => (
              <tr key={order.id}>
                <td><span className="order-id">{order.id}</span></td><td>{order.customer}</td><td>{order.itemsCount}</td>
                <td>{order.brandNames}</td><td><span className="status-badge badge-prep">{order.status}</span></td><td>{order.updatedAt}</td>
                <td><button className="btn" onClick={() => navigateTo("order-details", order.id)}>عرض</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        <OrderPagination total={shown.length} page={state.listPage} updateState={updateState} />
      </div>
    </div>
  </>);
}

export function OrderDrawer({ orderId, mode }) {
  const { state, closeDrawer, navigateTo } = useContext(OrdersContext);
  if (mode === "new") {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    return (<>
      <div>
        <div className="drawer-header">
          <div style={{display: "flex",alignItems: "center",gap: "8px"}}>
            <h3 style={{fontSize: "16px",fontWeight: "800"}}>طلب {order.id}</h3>
            <span className="status-badge badge-new">{order.status}</span>
          </div>
          <button className="btn" onClick={() => closeDrawer()}>✕</button>
        </div>

        <div style={{display: "grid",gridTemplateColumns: "1fr 1fr",gap: "12px",marginBottom: "16px",fontSize: "13px"}}>
          <div><small style={{color: "var(--text-muted)"}}>رقم الطلب</small><div style={{fontWeight: "800"}}>{order.id}</div></div>
          <div><small style={{color: "var(--text-muted)"}}>الحالة</small><div><span className="status-badge badge-new">{order.status}</span></div></div>
          <div><small style={{color: "var(--text-muted)"}}>العميل</small><div style={{fontWeight: "700"}}>{order.drawerCustomer || order.customer}</div></div>
          <div><small style={{color: "var(--text-muted)"}}>تاريخ الطلب</small><div style={{fontWeight: "700"}}>{order.date} — {order.time}</div></div>
        </div>

        <h4 style={{fontSize: "13.5px",fontWeight: "800",marginBottom: "8px"}}>منتجات علامتي</h4>
        {order.skuList.map((item, index) => (
          <div className="drawer-product-card" key={index}>
            <div><strong>{item.name}</strong><div style={{fontSize: "12px", color: "var(--text-muted)"}}>الكمية: {item.qty}</div></div>
            <strong>{money(item.price)}</strong>
          </div>
        ))}


        <div className="drawer-total-gold">
          <span>قيمة منتجات علامتي</span>
          <span>{money(order.value)}</span>
        </div>
        <p style={{fontSize: "11.5px",color: "var(--text-muted)"}}>قد يحتوي الطلب على منتجات من علامات أخرى لا تظهر هنا.</p>
      </div>

      <div className="drawer-footer">
        <button className="btn" onClick={() => { closeDrawer(); navigateTo('order-details', order.id) }}>عرض تفاصيل الطلب</button>
        <StartOrderButton order={order} />
      </div>
    </>);
  } else {
    const order = state.completedOrders.find((o) => o.id === orderId);
    if (!order) return null;
    return (<>
      <div>
        <div className="drawer-header">
          <div style={{display: "flex",alignItems: "center",gap: "8px"}}>
            <h3 style={{fontSize: "16px",fontWeight: "800"}}>طلب {order.id}</h3>
            <span className="status-badge badge-done">✓ مكتمل</span>
          </div>
          <button className="btn" onClick={() => closeDrawer()}>✕</button>
        </div>

        <div className="info-box-gold" style={{background: "var(--green-soft)",borderColor: "#bbf7d0",color: "var(--green-text)"}}>
          ✓ هذا الطلب مكتمل ولا يحتاج إجراء
        </div>

        <div className="panel-card" style={{marginBottom: "14px"}}>
          <h4 className="panel-title" style={{fontSize: "13.5px"}}>معلومات الطلب</h4>
          <div style={{display: "flex",justifyContent: "space-between",fontSize: "13px",marginBottom: "6px"}}><span>رقم الطلب</span><strong>{order.id}</strong></div>
          <div style={{display: "flex",justifyContent: "space-between",fontSize: "13px",marginBottom: "6px"}}><span>تاريخ الطلب</span><strong>{order.orderDate}</strong></div>
          <div style={{display: "flex",justifyContent: "space-between",fontSize: "13px",marginBottom: "6px"}}><span>تاريخ الإكمال</span><strong>{order.doneDate}</strong></div>
          <div style={{display: "flex",justifyContent: "space-between",fontSize: "13px"}}><span>الحالة</span><span className="status-badge badge-done">✓ مكتمل</span></div>
        </div>

        <div className="panel-card">
          <h4 className="panel-title" style={{fontSize: "13.5px"}}>بيانات العميل</h4>
          <div style={{fontSize: "13px",marginBottom: "6px"}}><strong>{order.customer}</strong></div>
          <div style={{fontSize: "13px",marginBottom: "6px",direction: "ltr",textAlign: "right"}}>{order.phone}</div>
          <div style={{fontSize: "13px",color: "var(--text-muted)"}}>{order.address}</div>
        </div>
      </div>

      <div className="drawer-footer" style={{gridTemplateColumns: "1fr"}}>
        <button className="btn" onClick={() => closeDrawer()}>إغلاق</button>
      </div>
    </>);
  }

}

