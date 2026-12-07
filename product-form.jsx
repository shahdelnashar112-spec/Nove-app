import React, { useRef, useState } from 'react';
import { ActionDialog } from './session.jsx';

const defaultVariants = [
  { id: 'size', name: 'المقاس', values: ['صغير', 'متوسط', 'كبير'] },
  { id: 'color', name: 'اللون', values: ['أبيض', 'أسود', 'بيج'] },
];

function ProductVariant({ variant, update, remove }) {
  const [tag, setTag] = useState('');
  const id = variant.id;
  function addTag() {
    const value = tag.trim();
    if (!value || variant.values.includes(value)) return;
    update({ values: [...variant.values, value] });
    setTag('');
  }
  return (
    <div className="variant-card" id={id && id + 'VariantBox'}>
      <div className="variant-top">
        <strong>{variant.name}</strong>
        {variant.values.length > 0 && <button type="button" className="remove-variant-btn" onClick={remove}>حذف القيم</button>}
      </div>
      <div className="tags-container" id={id && id + 'Tags'}>
        {variant.values.map((value, index) => (
          <span className="tag-pill" key={index}>{value} <button type="button" onClick={() => update({ values: variant.values.filter((_, item) => item !== index) })}>×</button></span>
        ))}
        <div className="add-tag-box">
          <input type="text" aria-label={variant.name + " الجديد"} placeholder="قيمة جديدة" value={tag} onChange={event => setTag(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addTag(); } }} />
          <button type="button" onClick={addTag}>إضافة</button>
        </div>
      </div>
    </div>
  );
}

export function ProductForm({ active, navigateTo, onSave, product, role, categories, brands }) {
  const manager = role === "warehouse_manager";
  const [chooseBrand, setChooseBrand] = useState(null);
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [prep, setPrep] = useState(product?.prep ?? '');
  const [status, setStatus] = useState(product?.status === 'inactive' ? 'inactive' : 'active');
  const [variants, setVariants] = useState(() => defaultVariants.map(variant => ({
    ...variant, values: product ? (variant.id === "size" ? product.sizes : product.colors) : [],
  })));
  const originalImages = (product?.images ?? []).join('\n');
  const [imageLinks, setImageLinks] = useState(originalImages);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const imageUrls = imageLinks.split(/\r?\n/).map(url => url.trim()).filter(Boolean);
  const validImage = url => /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]+)$/i.test(url);
  const previewImages = imageUrls.filter(validImage);

  function updateVariant(id, changes) {
    setVariants(current => current.map(variant => variant.id === id ? { ...variant, ...changes } : variant));
  }

  async function persist(payload) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      await onSave(payload);
      setChooseBrand(null);
    } catch (error) {
      if (error.status !== 401) setError(error.message);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  function saveProduct(event) {
    event.preventDefault();
    if (pending.current || chooseBrand) return;
    const draft = event.nativeEvent.submitter?.id === "saveDraftBtn";
    const values = new FormData(event.currentTarget);
    const field = key => String(values.get(key) ?? "").trim();
    const number = key => field(key) === "" ? null : Number(field(key));
    if (manager) {
      const stock = number("stock");
      const threshold = number("reorderLevel");
      if (stock === null) { setError("أدخل كمية المخزون."); return; }
      const payload = { stock_quantity: stock };
      if (threshold !== null) payload.low_stock_threshold = threshold;
      void persist(payload);
      return;
    }
    if (!name.trim() || !field("sku") || price === "") { setError("أدخل اسم المنتج ورمز SKU والسعر."); return; }
    if (imageLinks !== originalImages && (imageUrls.length > 5 || imageUrls.some(url => !validImage(url)))) {
      setError("أدخل حتى 5 روابط صور صالحة، كل رابط في سطر.");
      return;
    }
    const payload = {
      name: name.trim(), sku: field("sku"), price: Number(price), description,
      price_before_discount: number("oldPrice"), discount_percentage: number("discount") ?? 0,
      status: draft ? "inactive" : product?.rawStatus === "out_of_stock" && status === "active" ? "out_of_stock" : status,
      category_id: field("category") || null, sizes: variants.find(variant => variant.id === "size")?.values ?? [],
      colors: variants.find(variant => variant.id === "color")?.values ?? [],
      is_customizable: values.has("customizable"), prep_time: prep || null,
      ...(imageLinks !== originalImages ? { images: imageUrls } : {}),
    };
    if (product) { void persist(payload); return; }
    if (!brands.length) { setError("لا توجد علامة تجارية متاحة لإنشاء المنتج."); return; }
    if (brands.length === 1) { void persist({ ...payload, brand_id: brands[0].id }); return; }
    setChooseBrand(payload);
  }

  function confirmBrand(event) {
    event.preventDefault();
    const brand = new FormData(event.currentTarget).get("brand");
    if (!brand || !chooseBrand) return;
    void persist({ ...chooseBrand, brand_id: brand });
  }
  if (manager) return (
    <div className="page-section active">
      <section className="welcome-bar">
        <div><h2 className="welcome-title">تحديث المخزون</h2><p>{product?.name} • {product?.sku}</p></div>
        <button type="button" className="btn-outline-sm" disabled={saving} onClick={() => navigateTo('inventory')}>العودة للمخزون</button>
      </section>
      <form className="card form-section" onSubmit={saveProduct}>
        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="newProdStock">الكمية المتاحة</label>
            <input type="number" id="newProdStock" name="stock" defaultValue={product?.stock} min="0" max="2147483647" required />
          </div>
          <div className="form-group">
            <label htmlFor="newProdReorder">حد تنبيه المخزون</label>
            <input type="number" id="newProdReorder" name="reorderLevel" defaultValue={product?.reorderLevel ?? ''} min="0" max="2147483647" />
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="btn-dark-primary" disabled={saving}>{saving ? 'جارٍ الحفظ…' : 'حفظ المخزون'}</button>
      </form>
    </div>
  );
  return (<>
      <div id="page-add-product" className={active ? "page-section active" : "page-section"}>
        <section className="welcome-bar">
          <div>
            <div className="breadcrumb">سوق العلامات / المنتجات</div>
            <h2 className="welcome-title">{product ? "تعديل المنتج" : "إضافة منتج"}</h2>
          </div>
          <button className="btn-outline-sm" onClick={() => navigateTo('products')}>العودة للمنتجات</button>
        </section>

        <form id="addProductForm" onSubmit={saveProduct} className="add-product-layout">
          {/* العمود الأيمن: الأقسام الرئيسية */}
          <div className="form-main-col">
            {/* 1. معلومات المنتج */}
            <div className="card form-section">
              <div className="form-sec-header">
                <span className="step-num">1</span>
                <h3>معلومات المنتج</h3>
              </div>

              <div className="form-group">
                <label htmlFor="newProdName">اسم المنتج <span className="req">*</span></label>
                <input type="text" id="newProdName" value={name} onChange={event => setName(event.target.value)} placeholder="مثال: حقيبة قماش مطرزة" maxLength={100} required />
                <small className="hint">اسم واضح يساعد العملاء على إيجاد منتجك</small>
              </div>

              <div className="form-group">
                <label htmlFor="newProdDesc">وصف المنتج</label>
                <textarea id="newProdDesc" value={description} onChange={event => setDescription(event.target.value)} rows="4" maxLength="500" placeholder="اكتب وصفاً مفصلاً للمنتج، الخامات، المقاسات، طريقة الصنع، وما يميزه..."></textarea>
                <div className="char-counter"><span id="descCharCount">{description.length}</span>/500</div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="newProdCategory">التصنيف</label>
                  <select id="newProdCategory" name="category" defaultValue={product?.categoryId ?? ""}>
                    <option value="">اختر التصنيف</option>
                    {product?.categoryId && !categories.some(category => String(category.id) === String(product.categoryId))
                      && <option value={product.categoryId}>{product.category || "التصنيف الحالي"}</option>}
                    {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="newProdSku">SKU <span className="req">*</span></label>
                  <input type="text" id="newProdSku" name="sku" required maxLength={30} defaultValue={product?.sku ?? ""} placeholder="مثال: LB-BAG-001" />
                </div>
              </div>
            </div>

            {/* 2. صور المنتج */}
            <div className="card form-section">
              <div className="form-sec-header">
                <span className="step-num">2</span>
                <h3>صور المنتج</h3>
                <span className="limit-tag">حتى 5 صور</span>
              </div>

              <div className="form-group">
                <label htmlFor="productImageLinks">روابط الصور</label>
                <textarea id="productImageLinks" dir="ltr" rows={3} value={imageLinks} onChange={event => setImageLinks(event.target.value)} />
                <small className="hint">ضع رابطاً واحداً في كل سطر. الرابط الأول للصورة الرئيسية.</small>
              </div>

              <div className="uploaded-label">معاينة الصور <span id="uploadedCountText">{imageUrls.length}/5</span></div>
              <div className="uploaded-slots" id="uploadedSlots">
                {Array.from({ length: 5 }, (_, index) => (
                  <div className={index === 0 ? "slot-box main-slot" : "slot-box"} key={index}>
                    {previewImages[index] && <img src={previewImages[index]} alt={"صورة " + (index + 1)} />}
                    {index === 0 && <span className="slot-badge">الصورة الرئيسية</span>}
                    {!previewImages[index] && <i className="fa-regular fa-image" />}
                  </div>
                ))}
              </div>
            </div>

            {/* 3. السعر */}
            <div className="card form-section">
              <div className="form-sec-header">
                <span className="step-num">3</span>
                <h3>السعر</h3>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label>السعر <span className="req">*</span></label>
                  <div className="input-unit">
                    <input type="number" id="newProdPrice" required value={price} onChange={event => setPrice(event.target.value)} placeholder="0.00" min="0" max="99999999.99" step="0.01" />
                    <span>ج.م</span>
                  </div>
                  <small className="hint">سعر البيع للعميل</small>
                </div>

                <div className="form-group">
                  <label>السعر قبل الخصم <span className="opt">(اختياري)</span></label>
                  <div className="input-unit">
                    <input type="number" id="newProdOldPrice" name="oldPrice" defaultValue={product?.oldPrice ?? ""} placeholder="0.00" min="0" max="99999999.99" step="0.01" />
                    <span>ج.م</span>
                  </div>
                </div>

                <div className="form-group">
                  <label>الخصم <span className="opt">(اختياري)</span></label>
                  <div className="input-unit">
                    <input type="number" id="newProdDiscount" name="discount" defaultValue={product?.discount ?? "0"} min="0" max="100" step="0.01" />
                    <span>%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. المخزون */}
            {product && <div className="card form-section">
              <div className="form-sec-header">
                <span className="step-num">4</span>
                <h3>المخزون</h3>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="newProdStock">الكمية المتاحة</label>
                  <div className="input-unit">
                    <input type="number" id="newProdStock" defaultValue={product.stock} readOnly />
                    <span>قطعة</span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="newProdReorder">حد إعادة الطلب</label>
                  <div className="input-unit">
                    <input type="number" id="newProdReorder" defaultValue={product.reorderLevel ?? ""} readOnly />
                    <span>قطعة</span>
                  </div>
                  <small className="hint">سيظهر تنبيه عندما يصل المخزون إلى حد إعادة الطلب.</small>
                </div>
              </div>
            </div>}

            {/* 5. خيارات المنتج */}
            <div className="card form-section">
              <div className="form-sec-header">
                <span className="step-num">5</span>
                <h3>خيارات المنتج</h3>
                <span className="opt-pill">اختياري</span>
              </div>
              <p className="sec-desc">أضف خيارات مثل المقاس أو اللون إن كان المنتج متوفراً بأكثر من شكل.</p>

              {variants.map(variant => (
                <ProductVariant key={variant.id} variant={variant} update={changes => updateVariant(variant.id, changes)} remove={() => updateVariant(variant.id, { values: [] })} />
              ))}
            </div>

            {/* 6. التخصيص */}
            <div className="card form-section">
              <div className="form-sec-header">
                <span className="step-num">6</span>
                <h3>التخصيص</h3>
                <span className="opt-pill">اختياري</span>
              </div>

              <div className="toggle-box">
                <div>
                  <strong>هذا المنتج قابل للتخصيص</strong>
                  <p>فعلها إذا كان العميل يستطيع طلب تعديلات (نقش اسم، لون خاص...)</p>
                </div>
                <label className="switch">
                  <input type="checkbox" id="customizableToggle" name="customizable" defaultChecked={product?.customizable} />
                  <span className="slider"></span>
                </label>
              </div>

              <div className="form-group">
                <label>مدة التجهيز</label>
                <div className="prep-options" id="prepOptions">
                  <button type="button" className={(!prep || prep === "جاهز") ? "prep-btn active" : "prep-btn"} data-prep="جاهز" onClick={() => setPrep("جاهز")}>✓ جاهز</button>
                  <button type="button" className={prep === "1–3 أيام" ? "prep-btn active" : "prep-btn"} data-prep="1–3 أيام" onClick={() => setPrep("1–3 أيام")}>1–3 أيام</button>
                  <button type="button" className={prep === "4–7 أيام" ? "prep-btn active" : "prep-btn"} data-prep="4–7 أيام" onClick={() => setPrep("4–7 أيام")}>4–7 أيام</button>
                  <button type="button" className={prep === "أكثر من 7 أيام" ? "prep-btn active" : "prep-btn"} data-prep="أكثر من 7 أيام" onClick={() => setPrep("أكثر من 7 أيام")}>أكثر من 7 أيام</button>
                </div>
                <small className="hint">مهمة للمنتجات اليدوية أو المصنوعة حسب الطلب.</small>
              </div>
            </div>
          </div>

          {/* العمود الأيسر: معاينة المنتج وحالة المنتج */}
          <div className="form-side-col">
            <div className="card preview-card">
              <div className="preview-header">
                <h3>معاينة المنتج</h3>
                <span className="preview-badge">معاينة فقط</span>
              </div>

              <div className="preview-img-box" id="livePreviewImg">
                {previewImages[0] ? <img src={previewImages[0]} alt="معاينة" /> : <i className="fa-regular fa-image" />}
              </div>

              <div className="preview-title" id="livePreviewName">{name.trim() || "اسم المنتج"}</div>
              <div className="preview-price" id="livePreviewPrice">{price ? Number(price).toLocaleString() + " ج.م" : "— ج.م"}</div>

              <div className="preview-meta">
                <span className={status === "active" ? "pill green" : "pill gray-pill"} id="livePreviewStatus">{status === "active" ? <><i className="fa-solid fa-check" /> نشط</> : "• غير نشط"}</span>
                <span className="prep-chip" id="livePreviewPrep">التجهيز: {prep || "جاهز"}</span>
              </div>
            </div>

            <div className="card status-selector-card">
              <div className="form-sec-header">
                <span className="step-num">7</span>
                <h3>حالة المنتج</h3>
              </div>

              <label className={status === "active" ? "status-radio-card active" : "status-radio-card"} id="statusActiveCard">
                <input type="radio" name="prodStatus" value="نشط" checked={status === "active"} onChange={() => setStatus("active")} />
                <div>
                  <div className="radio-title"><i className="fa-solid fa-check"></i> مفعل • نشط</div>
                  <small>المنتج نشط يمكن عرضه وطلبه من العملاء.</small>
                </div>
              </label>

              <label className={status === "inactive" ? "status-radio-card active" : "status-radio-card"} id="statusInactiveCard">
                <input type="radio" name="prodStatus" value="غير نشط" checked={status === "inactive"} onChange={() => setStatus("inactive")} />
                <div>
                  <div className="radio-title">• غير نشط</div>
                  <small>يبقى محفوظاً لديك ولا يظهر للعملاء.</small>
                </div>
              </label>
            </div>
          </div>

          {/* شريط الحفظ السفلي */}
          <div className="form-footer-bar">
            <button type="button" className="btn-cancel" disabled={saving} onClick={() => navigateTo('products')}>إلغاء</button>
            {error && !chooseBrand && <p role="alert">{error}</p>}
            <div className="footer-actions-left">
              <button type="submit" disabled={saving} className="btn-dark-primary">{saving ? "جارٍ الحفظ…" : "حفظ المنتج"}</button>
              <button type="submit" className="btn-draft" id="saveDraftBtn" disabled={saving}>حفظ كمسودة</button>
            </div>
          </div>
        </form>
      </div>
      <ActionDialog open={Boolean(chooseBrand)} title="اختر العلامة التجارية" onClose={() => { if (!saving) setChooseBrand(null); }}>
        <form onSubmit={confirmBrand}>
          <label>العلامة التجارية<select name="brand" defaultValue="" required><option value="">اختر العلامة</option>{brands.map(brand => <option value={brand.id} key={brand.id}>{brand.name}</option>)}</select></label>
          {error && <p role="alert">{error}</p>}
          <div className="nova-dialog-actions"><button type="submit" disabled={saving}>حفظ</button><button type="button" disabled={saving} onClick={() => setChooseBrand(null)}>إلغاء</button></div>
        </form>
      </ActionDialog>
  </>);
}
