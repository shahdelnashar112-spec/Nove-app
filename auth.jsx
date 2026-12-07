import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api.js';
import './auth.css';

const config = new URLSearchParams(location.search);
const warehouse = config.get('role') === 'warehouse_manager';
const titles = ['بيانات الحساب', 'بيانات العلامة', 'مراجعة وإرسال'];
const governorates = ['القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحر الأحمر', 'البحيرة', 'الفيوم', 'الغربية', 'الإسماعيلية', 'المنوفية', 'المنيا', 'القليوبية', 'الوادي الجديد', 'السويس', 'أسوان', 'أسيوط', 'بني سويف', 'بورسعيد', 'دمياط', 'الشرقية', 'جنوب سيناء', 'كفر الشيخ', 'مطروح', 'الأقصر', 'قنا', 'شمال سيناء', 'سوهاج'];
const accountDefaults = { name: '', email: '', phone: '', password: '', confirmation: '', consent: false };
const brandDefaults = { name: '', category_id: '', description: '', phone: '', email: '', governorate: '', city: '', address: '', instagram_url: '', facebook_url: '' };
const milestones = ['تم استلام بيانات الحساب', 'مراجعة البيانات من فريق المنصة', 'اعتماد الحساب وإتاحة تسجيل الدخول'];
const screen = () => ['login', 'register'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'welcome';
const Icon = ({ name, regular = false }) => <i className={(regular ? 'fa-regular' : 'fa-solid') + ' fa-' + name} aria-hidden="true" />;

function destination(role) {
  const allowed = ['../', '../index.html', './abdelrahmen.html', './shahd.html'].map(path => new URL(path, location.href));
  try {
    const requested = config.get('returnTo');
    const target = requested && new URL(requested, location.origin);
    if (target && allowed.some(url => target.origin === url.origin && target.pathname === url.pathname)
      && !target.username && !target.password) return target.href;
  } catch {
    // Use the dashboard associated with the authenticated account.
  }
  return new URL(role === 'warehouse_manager' ? '../index.html' : './shahd.html', location.href).href;
}

function readRememberedEmail() {
  try { return localStorage.getItem('nova.rememberedEmail') || ''; } catch { return ''; }
}

function rememberEmail(email) {
  try {
    if (email) localStorage.setItem('nova.rememberedEmail', email);
    else localStorage.removeItem('nova.rememberedEmail');
  } catch {
    // Remembering an email is optional.
  }
}

function Brand({ label = 'بوابة أصحاب العلامات التجارية' }) {
  return <a className="auth-brand" href="#" aria-label="سوق العلامات، صفحة الترحيب">
    <span className="auth-logo" aria-hidden="true">س</span>
    <span><strong>سوق العلامات</strong><small>{label}</small></span>
  </a>;
}

function Header({ register = false }) {
  return <header className="auth-header">
    <Brand />
    {register && <span className="auth-muted">لديك حساب بالفعل؟ <a href="#login">تسجيل الدخول</a></span>}
  </header>;
}

function Welcome() {
  return <div className="auth-shell">
    <Header />
    <main className="auth-center">
      <section className="auth-card welcome-card">
        <span className="auth-logo welcome-logo" aria-hidden="true">س</span>
        <h1>مرحباً بك <span aria-hidden="true">👋</span></h1>
        <p className="auth-muted">هل لديك حساب بالفعل؟</p>
        <div className="welcome-options">
          <a className="welcome-option primary" href="#login">
            <span className="option-icon"><Icon name="right-to-bracket" /></span>
            <span><strong>لديّ حساب بالفعل</strong><small>سجّل دخولك للوصول إلى لوحة تحكم حسابك.</small></span>
            <span className="option-arrow"><Icon name="chevron-left" /></span>
          </a>
          <a className="welcome-option" href="#register">
            <span className="option-icon"><Icon name="user-plus" /></span>
            <span><strong>ليس لديّ حساب</strong><small>أنشئ حساباً وقدّم طلب تسجيل علامتك التجارية.</small></span>
            <span className="option-arrow"><Icon name="chevron-left" /></span>
          </a>
        </div>
        <div className="welcome-footer">أنت تمثل علامة تجارية وترغب في البيع عبر المنصة؟<br /><a href="#register">ابدأ الآن بإضافة علامتك التجارية</a></div>
      </section>
    </main>
    <footer className="public-footer">© {new Date().getFullYear()} سوق العلامات المحلية</footer>
  </div>;
}

function SplitPage({ children }) {
  return <div className="auth-split">
    <main className="split-main">
      <header><Brand label={warehouse ? 'إدارة المخزون' : 'بوابة لوحة التحكم'} /></header>
      <div className="auth-center">{children}</div>
      <footer className="split-footer"><span>© {new Date().getFullYear()} سوق العلامات المحلية</span><a href="#">صفحة الترحيب</a></footer>
    </main>
    <aside className="warehouse-panel" aria-label="نظام إدارة المخزون">
      <p className="panel-label"><Icon name="layer-group" /> نظام إدارة المخزون</p>
      <div className="panel-copy">
        <h2>كل طلب يصل <em>كاملاً</em> إلى عميله،<br />من أكثر من علامة تجارية.</h2>
        <p>استلم الشحنات، وراجعها، وجهّز الطلبات وغلّفها وسلّمها للمندوب من مكان واحد.</p>
      </div>
      <ul className="warehouse-steps">
        {[['truck', 'استلام'], ['layer-group', 'تجميع'], ['box', 'تغليف'], ['paper-plane', 'شحن']].map(([icon, label]) =>
          <li key={label}><Icon name={icon} /><span>{label}</span></li>)}
      </ul>
    </aside>
  </div>;
}

function Password({ id, label, value, onChange, invalid, autoComplete, hint }) {
  const [visible, setVisible] = useState(false);
  return <div className="auth-field">
    <label htmlFor={id}>{label}</label>
    <div className="auth-input icon-input">
      <Icon name="lock" />
      <input id={id} type={visible ? 'text' : 'password'} value={value} autoComplete={autoComplete}
        onChange={event => onChange(event.target.value)} aria-invalid={Boolean(invalid)} required
        placeholder={autoComplete === 'current-password' ? 'أدخل كلمة المرور' : 'أدخل كلمة مرور قوية'} />
      <button type="button" className="icon-button" aria-label={visible ? 'إخفاء ' + label : 'إظهار ' + label}
        aria-pressed={visible} onClick={() => setVisible(current => !current)}><Icon name={visible ? 'eye-slash' : 'eye'} regular /></button>
    </div>
    {hint && <small className="field-error">{hint}</small>}
  </div>;
}

function Login({ onPending }) {
  const [email, setEmail] = useState(readRememberedEmail);
  const [remember, setRemember] = useState(() => Boolean(readRememberedEmail()));
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [credentialsError, setCredentialsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const pending = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setCredentialsError(false);
    try {
      const account = await api.login({ email: email.trim(), password });
      if (!['merchant', 'warehouse_manager'].includes(account?.role)) throw new Error('الحساب غير متاح للوحة التحكم.');
      rememberEmail(remember ? email.trim() : '');
      location.replace(destination(account.role));
    } catch (failure) {
      if (failure.details?.code === 'account_pending') {
        rememberEmail(remember ? email.trim() : '');
        onPending({ email: email.trim(), registration_code: failure.details.registration_code });
        return;
      }
      setCredentialsError(failure.status === 401);
      setError(failure.status === 401 ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' : failure.message);
    } finally {
      setPassword('');
      pending.current = false;
      setBusy(false);
    }
  }

  return <SplitPage>
    <section className="auth-card login-card">
      <span className="auth-badge">{warehouse ? 'بوابة موظفي المخزن' : 'بوابة لوحة التحكم'}</span>
      <h1>تسجيل الدخول</h1>
      <p className="auth-intro">سجّل الدخول إلى حسابك للوصول إلى لوحة التحكم.</p>
      {error && <div className="auth-notice error" role="alert"><Icon name="circle-exclamation" /><div><strong>{error}</strong>{credentialsError && <small>تحقق من بيانات حسابك وحاول مرة أخرى.</small>}</div></div>}
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-field">
          <label htmlFor="login-email">البريد الإلكتروني</label>
          <div className="auth-input icon-input">
            <Icon name="envelope" regular />
            <input id="login-email" type="email" value={email} onChange={event => setEmail(event.target.value)}
              autoComplete="username" placeholder="name@company.com" aria-invalid={credentialsError} required maxLength={100} />
          </div>
          {credentialsError && <small className="field-error">تحقق من البريد الإلكتروني</small>}
        </div>
        <Password id="login-password" label="كلمة المرور" value={password} onChange={setPassword} invalid={credentialsError}
          autoComplete="current-password" hint={credentialsError && 'تحقق من كلمة المرور'} />
        <div className="login-options">
          <label className="check-label"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} /> تذكّر بريدي</label>
          <button type="button" className="text-action" aria-expanded={help} onClick={() => setHelp(value => !value)}>نسيت كلمة المرور؟</button>
        </div>
        {help && <div className="auth-notice info"><Icon name="circle-info" /><div>تواصل مع مسؤول المنصة لإعادة تعيين كلمة المرور.</div></div>}
        <button className="auth-button" type="submit" disabled={busy}>{busy ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}</button>
      </form>
      <div className="login-note">تسجّل علامتك لأول مرة؟ <a href="#register">إنشاء حساب</a></div>
    </section>
  </SplitPage>;
}

function StatusCard({ record, submitted, onLogin }) {
  const submittedDate = record.submitted_at && new Date(record.submitted_at);
  return <section className={'auth-card status-card ' + (submitted ? 'submitted-card' : '')}>
    <div className={'status-icon ' + (submitted ? 'success' : '')}><Icon name={submitted ? 'check' : 'hourglass-half'} /></div>
    <h1>{submitted ? 'تم إرسال طلب التسجيل' : 'الحساب قيد المراجعة'}</h1>
    <p className="auth-intro">{submitted ? 'استلمنا طلب تسجيل علامتك التجارية. يمكنك تسجيل الدخول بعد اعتماد الحساب.' : 'تم استلام بيانات الحساب. سيُتاح تسجيل الدخول بعد مراجعة الحساب واعتماده.'}</p>
    {submitted && <dl className="status-summary">
      <div><dt>رقم طلب التسجيل</dt><dd dir="ltr">{record.registration_code}</dd></div>
      <div><dt>حالة الطلب</dt><dd><span className="auth-badge">● قيد المراجعة</span></dd></div>
    </dl>}
    <ol className="status-steps">
      {milestones.map((label, index) => <li key={label} aria-current={index === 1 ? 'step' : undefined}>
        <span className={'step-indicator state-' + index}>{index === 0 ? <Icon name="check" /> : index + 1}</span>
        <span>{index === 0 && submittedDate && !Number.isNaN(submittedDate.valueOf())
          ? 'تم إرسال الطلب في ' + submittedDate.toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo', dateStyle: 'long' }) : label}</span>
        {!submitted && index === 1 && <small>قيد التنفيذ</small>}
      </li>)}
    </ol>
    <button type="button" className={'auth-button ' + (submitted ? '' : 'secondary')} onClick={onLogin}>العودة إلى تسجيل الدخول</button>
    {!submitted && <p className="auth-muted status-account">الحساب <bdi>{record.email}</bdi>{record.registration_code && <> · <bdi>{record.registration_code}</bdi></>}</p>}
  </section>;
}

function Progress({ step }) {
  return <ol className="registration-progress" aria-label="تقدّم التسجيل">
    {titles.map((label, index) => <li key={label} className={index <= step ? 'reached' : ''} aria-current={index === step ? 'step' : undefined}>
      <span className={'step-indicator ' + (index < step ? 'state-0' : index === step ? 'state-1' : 'state-2')}>
        {index < step ? <Icon name="check" /> : index + 1}
      </span>
      <span>{label}</span>
    </li>)}
  </ol>;
}

function Field({ name, label, values, change, optional, hint, type = 'text', maxLength, placeholder, children, wide, autoComplete }) {
  const id = 'field-' + name;
  return <div className={'auth-field' + (wide ? ' wide' : '')}>
    <label htmlFor={id}>{label} {optional ? <small>(اختياري)</small> : <span className="required-mark">*</span>}</label>
    {children || <div className={'auth-input' + (type === 'tel' ? ' phone-input' : '')}>
      <input id={id} type={type} value={values[name]} onChange={event => change(name, event.target.value)}
        autoComplete={autoComplete} maxLength={maxLength} placeholder={placeholder} required={!optional} />
      {type === 'tel' && <span aria-hidden="true" dir="ltr">+20</span>}
    </div>}
    {hint && <small>{hint}</small>}
  </div>;
}

function RegistrationSection({ number, title, children }) {
  return <section className="registration-section">
    <h2><span>{number}</span>{title}</h2>
    {children}
  </section>;
}

function passwordRules(password) {
  return [password.length >= 12 && new TextEncoder().encode(password).length <= 72, /[A-Z]/.test(password) && /[a-z]/.test(password), /[0-9]/.test(password)];
}

function normalizePhone(text) {
  const value = text.trim().replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660)).replace(/[\s()-]/g, '');
  if (/^01[0-9]{9}$/.test(value)) return '+20' + value.slice(1);
  if (/^1[0-9]{9}$/.test(value)) return '+20' + value;
  return value;
}

const validPhone = value => /^\+?[0-9]{7,19}$/.test(normalizePhone(value));

function AccountStep({ account, change, next, error }) {
  const rules = passwordRules(account.password);
  const fields = { values: account, change };
  return <section className="auth-card registration-card account-card">
    <span className="auth-badge">مالك علامة تجارية</span>
    <h1>إنشاء حساب</h1>
    <p className="auth-intro">أنشئ حسابك للبدء في تسجيل علامتك وإدارة طلباتك من مكان واحد.</p>
    <form className="auth-form" onSubmit={next}>
      <div className="field-grid">
        <Field {...fields} name="name" label="الاسم بالكامل" autoComplete="name" maxLength={100} placeholder="مثال: أحمد محمود عبد الله" wide />
        <Field {...fields} name="email" label="البريد الإلكتروني" type="email" autoComplete="email" maxLength={100} placeholder="name@brand.com" />
        <Field {...fields} name="phone" label="رقم الهاتف" type="tel" autoComplete="tel" maxLength={24} placeholder="01012345678" />
        <Password id="new-password" label="كلمة المرور" value={account.password} onChange={value => change('password', value)} autoComplete="new-password" />
        <Password id="confirm-password" label="تأكيد كلمة المرور" value={account.confirmation} onChange={value => change('confirmation', value)} autoComplete="new-password" />
      </div>
      <div className="password-meter" aria-hidden="true">{rules.map((met, index) => <span key={index} className={met ? 'met' : ''} />)}</div>
      <ul className="password-rules">
        {['12 حرفاً على الأقل وبحد أقصى 72 بايت', 'حرف إنجليزي كبير وحرف صغير', 'رقم واحد على الأقل'].map((rule, index) =>
          <li key={rule} className={rules[index] ? 'met' : ''}><Icon name={rules[index] ? 'circle-check' : 'circle'} regular /> {rule}</li>)}
      </ul>
      <label className="check-label consent"><input type="checkbox" checked={account.consent} onChange={event => change('consent', event.target.checked)} required /> أوافق على استخدام بياناتي لمراجعة طلب التسجيل.</label>
      {error && <p role="alert" className="auth-notice error">{error}</p>}
      <button className="auth-button" type="submit">متابعة إلى بيانات العلامة</button>
    </form>
    <p className="auth-muted account-footer">لديك حساب بالفعل؟ <a href="#login">تسجيل الدخول</a></p>
  </section>;
}

function BrandStep({ brand, change, categories, categoriesError, reloadCategories, logo, setLogo, back, next, error }) {
  const fields = { values: brand, change };
  const [fileError, setFileError] = useState('');
  const [readingLogo, setReadingLogo] = useState(false);
  const reader = useRef(null);
  useEffect(() => () => { if (reader.current?.readyState === FileReader.LOADING) reader.current.abort(); }, []);

  function pickLogo(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (reader.current?.readyState === FileReader.LOADING) reader.current.abort();
    setReadingLogo(false);
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setFileError('اختر صورة PNG أو JPG بحجم أقصاه 2 ميجابايت.');
      return;
    }
    setFileError('');
    setReadingLogo(true);
    const upload = new FileReader();
    reader.current = upload;
    upload.onload = () => { setLogo({ name: file.name, data: upload.result }); setReadingLogo(false); };
    upload.onerror = () => { setFileError('تعذرت قراءة الصورة. حاول مرة أخرى.'); setReadingLogo(false); };
    upload.readAsDataURL(file);
  }

  return <section className="auth-card registration-card">
    <h1>بيانات العلامة التجارية</h1>
    <p className="auth-intro">عرّفنا بعلامتك لربطها بحسابك ومراجعة طلبك.</p>
    <form className="auth-form" onSubmit={next}>
      <RegistrationSection number="1" title="هوية العلامة">
        <div className="field-grid">
          <Field {...fields} name="name" label="اسم العلامة التجارية" maxLength={100} placeholder="مثال: علامة للجلود" />
          <Field {...fields} name="category_id" label="نوع النشاط / التصنيف">
            <div className="auth-input"><select id="field-category_id" value={brand.category_id} onChange={event => change('category_id', event.target.value)} disabled={!categories.length} required>
              <option value="">{categories.length ? 'اختر التصنيف' : categoriesError ? 'التصنيفات غير متاحة' : 'جارٍ تحميل التصنيفات…'}</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select></div>
          </Field>
          {categoriesError && <div className="auth-notice error wide" role="alert">{categoriesError} <button type="button" className="text-action" onClick={reloadCategories}>إعادة المحاولة</button></div>}
          <Field {...fields} name="description" label="وصف مختصر للعلامة" hint={brand.description.length + '/300'} wide>
            <div className="auth-input"><textarea id="field-description" value={brand.description} maxLength={300} rows={3} required
              onChange={event => change('description', event.target.value)} placeholder="اكتب نبذة عن علامتك ومنتجاتها." /></div>
          </Field>
          <div className="auth-field wide">
            <label htmlFor="brand-logo">شعار العلامة <small>(اختياري)</small></label>
            <label className="upload-logo" htmlFor="brand-logo">
              <span className="upload-preview">{logo ? <img src={logo.data} alt="معاينة الشعار" /> : <Icon name="arrow-up-from-bracket" />}</span>
              <span><strong>{logo ? logo.name : 'ارفع شعار علامتك'}</strong><small>PNG أو JPG حتى 2 ميجابايت</small></span>
            </label>
            <input className="visually-hidden" id="brand-logo" type="file" accept="image/png,image/jpeg" onChange={pickLogo} />
            {logo && <button type="button" className="text-action" onClick={() => { if (readingLogo) reader.current.abort(); setReadingLogo(false); setLogo(null); setFileError(''); }}>إزالة الشعار</button>}
            {fileError && <small role="alert" className="field-error">{fileError}</small>}
          </div>
        </div>
      </RegistrationSection>
      <RegistrationSection number="2" title="بيانات التواصل">
        <div className="field-grid">
          <Field {...fields} name="phone" label="رقم الهاتف الخاص بالعلامة" type="tel" maxLength={24} placeholder="01012345678" />
          <Field {...fields} name="email" label="البريد الإلكتروني الخاص بالعلامة" type="email" maxLength={100} placeholder="hello@brand.com" />
        </div>
      </RegistrationSection>
      <RegistrationSection number="3" title="الموقع">
        <div className="field-grid">
          <Field {...fields} name="governorate" label="المحافظة">
            <div className="auth-input"><select id="field-governorate" value={brand.governorate} onChange={event => change('governorate', event.target.value)} required>
              <option value="">اختر المحافظة</option>{governorates.map(name => <option key={name}>{name}</option>)}
            </select></div>
          </Field>
          <Field {...fields} name="city" label="المدينة / المنطقة" maxLength={50} placeholder="مثال: المعادي" />
          <Field {...fields} name="address" label="عنوان العلامة التجارية" maxLength={255} placeholder="الشارع، رقم المبنى، المنطقة" wide />
        </div>
      </RegistrationSection>
      <RegistrationSection number="4" title="حسابات التواصل الاجتماعي">
        <div className="field-grid">
          <Field {...fields} name="instagram_url" label="رابط Instagram" type="url" maxLength={255} placeholder="https://instagram.com/yourbrand" optional />
          <Field {...fields} name="facebook_url" label="رابط Facebook" type="url" maxLength={255} placeholder="https://facebook.com/yourbrand" optional />
        </div>
      </RegistrationSection>
      {error && <p role="alert" className="auth-notice error">{error}</p>}
      <div className="step-actions"><button className="auth-button secondary" type="button" onClick={back}>رجوع</button>
        <button className="auth-button" type="submit" disabled={readingLogo || !categories.length}>متابعة</button></div>
    </form>
  </section>;
}

function Review({ account, brand, category, logo, move, submit, busy, error }) {
  const sections = [
    ['بيانات الحساب', [['الاسم', account.name], ['البريد الإلكتروني', account.email], ['رقم الهاتف', normalizePhone(account.phone)]]],
    ['بيانات العلامة التجارية', [['اسم العلامة', brand.name], ['التصنيف', category], ['الموقع', [brand.governorate, brand.city, brand.address].join('، ')],
      ['الوصف', brand.description], ['هاتف العلامة', normalizePhone(brand.phone)], ['بريد العلامة', brand.email],
      ...(logo ? [['الشعار', logo.name]] : []), ...(brand.instagram_url ? [['Instagram', brand.instagram_url]] : []),
      ...(brand.facebook_url ? [['Facebook', brand.facebook_url]] : [])]],
  ];
  return <section className="auth-card registration-card">
    <h1>مراجعة بيانات التسجيل</h1>
    <p className="auth-intro">تأكّد من صحة بياناتك قبل إرسال الطلب.</p>
    <div className="auth-notice info"><Icon name="circle-info" /><div><strong>ستخضع بياناتك لمراجعة فريق المنصة</strong><small>سيظهر رقم الطلب بعد الإرسال، ويُتاح تسجيل الدخول بعد اعتماد الحساب.</small></div></div>
    <div className="review-sections">
      {sections.map(([label, entries], index) => <RegistrationSection key={label} number={index + 1} title={label}>
        <button type="button" className="text-action edit-review" disabled={busy} onClick={() => move(index)}>تعديل</button>
        <dl className="review-data">{entries.map(([key, value]) => <div key={key}><dt>{key}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
      </RegistrationSection>)}
    </div>
    {error && <p role="alert" className="auth-notice error">{error}</p>}
    <div className="step-actions"><button type="button" className="auth-button secondary" disabled={busy} onClick={() => move(1)}>تعديل البيانات</button>
      <button type="button" className="auth-button" disabled={busy} onClick={submit}>{busy ? 'جارٍ إرسال الطلب…' : 'إرسال طلب التسجيل'}</button></div>
  </section>;
}

function Registration({ onLogin }) {
  const [step, setStep] = useState(0);
  const [account, setAccount] = useState(accountDefaults);
  const [brand, setBrand] = useState(brandDefaults);
  const [logo, setLogo] = useState(null);
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState('');
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const pending = useRef(false);
  const heading = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api.registrationCategories(controller.signal).then(records => {
      setCategories(records);
      if (!records.length) setCategoriesError('لا توجد تصنيفات متاحة للتسجيل حالياً.');
    }).catch(failure => {
      if (!controller.signal.aborted) setCategoriesError(failure.status === 404 ? 'مسار تصنيفات التسجيل غير متاح على الخادم.' : failure.message);
    });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    const current = heading.current?.querySelector('h1');
    if (current) {
      current.tabIndex = -1;
      current.focus({ preventScroll: true });
    }
  }, [step, submitted]);

  function move(next) {
    setError('');
    setStep(next);
    window.scrollTo(0, 0);
  }

  function nextAccount(event) {
    event.preventDefault();
    if (!account.name.trim() || !validPhone(account.phone)) { setError('أدخل الاسم ورقم الهاتف الصحيحين.'); return; }
    if (!passwordRules(account.password).every(Boolean) || account.password.includes('\0')) { setError('استوفِ شروط كلمة المرور قبل المتابعة.'); return; }
    if (account.password !== account.confirmation) { setError('كلمة المرور وتأكيدها غير متطابقين.'); return; }
    setBrand(current => ({ ...current, email: current.email || account.email, phone: current.phone || account.phone }));
    move(1);
  }

  function nextBrand(event) {
    event.preventDefault();
    if (![brand.name, brand.description, brand.city, brand.address].every(value => value.trim())
      || !validPhone(brand.phone) || !categories.some(category => String(category.id) === brand.category_id)) {
      setError('أكمل بيانات العلامة واختر التصنيف وتحقق من رقم الهاتف.');
      return;
    }
    move(2);
  }

  async function submit() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await api.register({
        name: account.name.trim(), email: account.email.trim(), phone: normalizePhone(account.phone), password: account.password,
        brand: { ...Object.fromEntries(Object.entries(brand).map(([key, value]) => [key, value.trim()])),
          phone: normalizePhone(brand.phone), ...(logo && { logo: logo.data }) },
      });
      if (result?.account_status !== 'pending' || !result.registration_code || !result.brand_id) throw new Error('تعذر تأكيد رقم طلب التسجيل من الخادم.');
      setSubmitted(result);
      setAccount(accountDefaults);
      setBrand(brandDefaults);
      setLogo(null);
      window.scrollTo(0, 0);
    } catch (failure) {
      setError(failure.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <div className="auth-shell">
    <Header register={!submitted} />
    <main className="registration-main" ref={heading}>
      {submitted ? <StatusCard record={submitted} submitted onLogin={onLogin} /> : <>
        <Progress step={step} />
        {step === 0 && <AccountStep account={account} change={(key, value) => setAccount(current => ({ ...current, [key]: value }))} next={nextAccount} error={error} />}
        {step === 1 && <BrandStep brand={brand} change={(key, value) => setBrand(current => ({ ...current, [key]: value }))} categories={categories}
          categoriesError={categoriesError} reloadCategories={() => { setCategoriesError(''); setReload(value => value + 1); }}
          logo={logo} setLogo={setLogo} next={nextBrand} back={() => move(0)} error={error} />}
        {step === 2 && <Review account={account} brand={brand} category={categories.find(category => String(category.id) === brand.category_id)?.name}
          logo={logo} move={move} submit={submit} busy={busy} error={error} />}
      </>}
    </main>
  </div>;
}

function Auth() {
  const [page, setPage] = useState(screen);
  const [underReview, setUnderReview] = useState(null);
  useEffect(() => {
    const change = () => { setPage(screen()); setUnderReview(null); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const login = () => { setUnderReview(null); location.hash = 'login'; };
  if (page === 'register') return <Registration onLogin={login} />;
  if (page === 'login') return underReview
    ? <SplitPage><StatusCard record={underReview} onLogin={login} /></SplitPage>
    : <Login onPending={setUnderReview} />;
  return <Welcome />;
}

createRoot(document.getElementById('root')).render(<Auth />);
