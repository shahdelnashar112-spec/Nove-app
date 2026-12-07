import React, { useState } from "react";


export function ProductDetails({ active, product, editProduct, toggleStatus, canToggle, savingStatus, backToProducts, detailPending }) {
  const [imageIndex, setImageIndex] = useState(0);
  const images = product?.images ?? [];
  const captions = images.length ? images.map((_, index) => "صورة " + (index + 1)) : ["لا توجد صور"];
  const available = (product?.stock ?? 0) > 0;
  const inactive = product?.status === "inactive";
  const status = { inactive: "غير نشط", out: "غير متوفر", low: "منخفض المخزون", active: "نشط" }[product?.status] ?? "—";
  const prep = product?.prep ?? "—";
  const slide = offset => setImageIndex(index => (index + offset + captions.length) % captions.length);
  return (
      <div id="page-product-details" className={active ? "page-section active" : "page-section"}>
        <section className="welcome-bar">
          <div>
            <div className="breadcrumb">سوق العلامات / المنتجات / تفاصيل المنتج</div>
            <div className="details-title-row">
              <h2 className="welcome-title" id="detailProdTitle">{product?.name ?? "—"}</h2>
              <span className={status === "نشط" ? "pill green" : "pill gray-pill"}>{status === "نشط" && <><i className="fa-solid fa-check" /> </>}{status}</span>
            </div>
            <div className="detail-sku-line">
              <span className="sku-badge" id="detailProdSku">{product?.sku ?? "—"}</span>
              <span className="sub-text">SKU</span>
            </div>
          </div>

          <div className="details-top-btns">
            <button className="btn-outline-sm" onClick={backToProducts}>العودة للقائمة</button>
            <button className="btn-outline-sm" onClick={editProduct} disabled={!product || detailPending || savingStatus}>{canToggle ? "تعديل المنتج" : "تحديث المخزون"}</button>
            {canToggle && <button className="btn-outline-danger" id="toggleProductStateBtn" onClick={toggleStatus} disabled={!product || detailPending || savingStatus}>{inactive ? "تفعيل المنتج" : "إيقاف المنتج"}</button>}
          </div>
        </section>

        <div className="details-layout">
          {/* العمود الأيمن */}
          <div className="details-main-col">
            <div className="card">
              <h3 className="card-sub-heading">نظرة عامة على المنتج</h3>
              <div className="overview-split">
                <div className="overview-specs">
                  <div className="spec-row">
                    <span>اسم المنتج</span>
                    <strong id="specName">{product?.name ?? "—"}</strong>
                  </div>
                  <div className="spec-row">
                    <span>التصنيف</span>
                    <span className="cat-chip" id="specCategory">{product?.category || "—"}</span>
                  </div>
                  <div className="spec-row">
                    <span>السعر</span>
                    <strong id="specPrice">{product ? product.price + " ج.م" : "—"}</strong>
                  </div>
                  <div className="spec-row">
                    <span>المخزون</span>
                    <strong id="specStock">{product ? product.stock + " قطعة" : "—"}</strong>
                  </div>
                  <div className="spec-row">
                    <span>حالة المنتج</span>
                    <span className={status === "نشط" ? "pill green" : "pill gray-pill"}>{status === "نشط" && <><i className="fa-solid fa-check" /> </>}{status}</span>
                  </div>
                  <div className="spec-row">
                    <span>مدة التجهيز</span>
                    <strong id="specPrep">{prep}</strong>
                  </div>
                  <div className="spec-row">
                    <span>التخصيص</span>
                    <span className={product?.customizable ? "pill green" : "pill gray-pill"}>{product?.customizable ? "✓ متاح" : "غير متاح"}</span>
                  </div>
                </div>

                <div className="overview-gallery">
                  <div className="main-gallery-frame">
                    {images.length > 1 && <button type="button" className="gallery-nav prev" aria-label="الصورة السابقة" onClick={() => slide(-1)}><i className="fa-solid fa-chevron-right"></i></button>}
                    <div className="gallery-placeholder" id="mainGalleryBox">
                      {images[imageIndex] ? <img src={images[imageIndex]} alt={captions[imageIndex]} style={{maxWidth: "100%", maxHeight: 180, objectFit: "contain"}} /> : <i className="fa-solid fa-bag-shopping" />}
                      <span id="galleryCaption">{captions[imageIndex]}</span>
                    </div>
                    {images.length > 1 && <button type="button" className="gallery-nav next" aria-label="الصورة التالية" onClick={() => slide(1)}><i className="fa-solid fa-chevron-left"></i></button>}
                    <span className="gallery-counter" id="galleryCounter">{images.length ? (imageIndex + 1) + " / " + images.length : "0 / 0"}</span>
                  </div>

                  <div className="thumbs-strip" id="galleryThumbs">
                    {images.length > 1 && captions.map((caption, index) => <button key={index} type="button" aria-label={caption} className={imageIndex === index ? "thumb-item active" : "thumb-item"} onClick={() => setImageIndex(index)}><i className="fa-solid fa-bag-shopping" /></button>)}
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="card-sub-heading">وصف المنتج</h3>
              <p className="desc-text" id="detailProdDesc">
                {product?.description || "—"}
              </p>
            </div>

            <div className="card">
              <h3 className="card-sub-heading">خيارات المنتج</h3>
              <div className="option-group-block">
                <span className="opt-label">المقاسات</span>
                <div className="chip-group">{product?.sizes.length ? product.sizes.map((item, index) => <span className="opt-chip" key={index}>{item}</span>) : "—"}</div>
              </div>
              <div className="option-group-block">
                <span className="opt-label">الألوان</span>
                <div className="chip-group">{product?.colors.length ? product.colors.map((item, index) => <span className="opt-chip" key={index}>{item}</span>) : "—"}</div>
              </div>
            </div>

            <div className="card">
              <h3 className="card-sub-heading">التخصيص</h3>
              <div className="spec-row">
                <span>الحالة</span>
                <span className={product?.customizable ? "pill green" : "pill gray-pill"}>{product?.customizable ? "✓ متاح" : "غير متاح"}</span>
              </div>
              <div className="spec-row">
                <span>مدة التجهيز</span>
                <strong>{prep}</strong>
              </div>
              <div className="spec-row">
                <span>خيارات التخصيص</span>
                <strong>{product?.customizable ? "حسب تفاصيل المنتج" : "—"}</strong>
              </div>
            </div>
          </div>

          {/* العمود الأيسر */}
          <div className="details-side-col">
            <div className="card">
              <h3 className="card-sub-heading">ملخص المخزون</h3>
              <div className="stock-summary-nums">
                <div>
                  <small>المخزون الحالي</small>
                  <div className="big-num" id="summaryCurrentStock">{product?.stock ?? "—"}</div>
                </div>
                <div className="text-left">
                  <small>حد إعادة الطلب</small>
                  <div className="med-num">{product?.reorderLevel ?? "—"}</div>
                </div>
                <span className={available ? "pill green" : "pill red"}>{available ? "✓ متوفر" : "غير متوفر"}</span>
              </div>
              <div className="progress-bar"><span style={{width: (product?.stock ? Math.min(100, 100 * product.stock / Math.max(product.reorderLevel ?? 0, product.stock)) : 0) + "%",background: "#10b981"}}></span></div>
              <div className="scale-labels">
                <span>0</span>
                <span>▲ حد إعادة الطلب</span>
              </div>
            </div>

            <div className="card">
              <h3 className="card-sub-heading">نشاط المنتج</h3>
              <div className="spec-row">
                <span>آخر تحديث</span>
                <strong>{product?.updatedAt ?? "—"}</strong>
              </div>
              <div className="spec-row">
                <span>تم إنشاء المنتج</span>
                <strong>{product?.createdAt ?? "—"}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
