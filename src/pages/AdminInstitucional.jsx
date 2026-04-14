import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import "./AdminInstitucional.css";

// ─── Toast de notificación ─────────────────────────────────────
const Toast = ({ message, type, onClose }) => (
  <div className={`ai-toast ai-toast--${type}`}>
    <span>{type === "success" ? "✅" : "❌"}</span>
    <span>{message}</span>
    <button onClick={onClose}>×</button>
  </div>
);

// ─── Campo de formulario reutilizable ──────────────────────────
const Field = ({ label, name, value, onChange, type = "text", placeholder, hint, textarea, rows = 4 }) => (
  <div className="ai-field">
    <label className="ai-field__label" htmlFor={name}>
      {label}
    </label>
    {textarea ? (
      <textarea
        id={name}
        name={name}
        value={value || ""}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        className="ai-field__input ai-field__textarea"
      />
    ) : (
      <input
        id={name}
        name={name}
        type={type}
        value={value || ""}
        onChange={onChange}
        placeholder={placeholder}
        className="ai-field__input"
      />
    )}
    {hint && <p className="ai-field__hint">{hint}</p>}
  </div>
);

// ─── Componente principal ──────────────────────────────────────
const AdminInstitucional = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [original, setOriginal] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [toast, setToast]       = useState(null);
  const [activeTab, setActiveTab] = useState("general");
  const [hasChanges, setHasChanges] = useState(false);

  // ── Carga inicial ────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get("/institucional/admin");
      const d = res.data.data;
      setForm(d);
      setOriginal(JSON.stringify(d));
    } catch (e) {
      showToast("No se pudo cargar la información. Verifica tu sesión.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Detectar cambios ─────────────────────────────────────────
  useEffect(() => {
    if (form && original) {
      setHasChanges(JSON.stringify(form) !== original);
    }
  }, [form, original]);

  // ── Handlers ─────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await API.put("/institucional", form);
      showToast("Información actualizada correctamente.", "success");
      setOriginal(JSON.stringify(form));
      setHasChanges(false);
    } catch (err) {
      const msg = err.response?.data?.error || "Error al guardar los cambios.";
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (original) setForm(JSON.parse(original));
    setHasChanges(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // ── Tabs config ───────────────────────────────────────────────
  const tabs = [
    { id: "general",  label: "🏢 Datos Generales" },
    { id: "contenido",label: "📖 Historia y Filosofía" },
    { id: "contacto", label: "📞 Contacto" },
    { id: "redes",    label: "🌐 Redes Sociales" },
  ];

  // ── Render ────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="admin-body">
        <div className="ai-loading">
          <div className="ai-spinner" />
          <span>Cargando información institucional...</span>
        </div>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="admin-body">
        <div className="ai-error-page">
          <p>No se pudo cargar la información. Verifica tu sesión de administrador.</p>
          <button onClick={fetchData}>Reintentar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-body">
      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* ── Header ─────────────────────────────────────────── */}
      <header className="admin-header">
        <div className="header-container">
          <div className="header-left">
            <div className="logo-circle">JM</div>
            <div>
              <h1 className="header-title">Juguetería Martínez</h1>
              <p className="header-subtitle">Panel Administrativo</p>
            </div>
          </div>
          <div className="header-right">
            <div className="header-user">
              <span>Admin</span>
              <div className="user-avatar" />
            </div>
            <button onClick={handleLogout} className="logout-button" title="Cerrar Sesión">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div className="admin-container">
        {/* ── Sidebar ──────────────────────────────────────── */}
        <aside className="sidebar">
          <nav>
            <Link to="/admin">📊 Dashboard</Link>
            <Link to="/admin/productos">📦 Productos</Link>
            <Link to="/admin/productos/nuevo" style={{ paddingLeft: "2rem", fontSize: "0.9rem", color: "#6b7280" }}>
              ➕ Nuevo Producto
            </Link>
            <Link to="/admin/ventas">💰 Ventas</Link>
            <Link to="/admin/inventario">📋 Inventario</Link>
            <Link to="/admin/apartados">🔖 Apartados</Link>
            <Link to="/admin/clientes">👥 Clientes</Link>
            <Link to="/admin/mensajes-contacto">📧 Mensajes</Link>
            <Link to="/admin/reportes">📈 Reportes</Link>
            <Link to="/admin/db-monitor">🗄️ Base de Datos</Link>
            <Link to="/admin/informacion-institucional" className="active">🏢 Info Institucional</Link>
          </nav>
        </aside>

        {/* ── Main ─────────────────────────────────────────── */}
        <main className="main-content">
          {/* Encabezado de sección */}
          <div className="ai-page-header">
            <div>
              <h2 className="ai-page-title">🏢 Información Institucional</h2>
              <p className="ai-page-subtitle">
                Gestiona los datos públicos de la empresa: historia, misión, contacto y redes sociales.
              </p>
            </div>
            <div className="ai-header-actions">
              {hasChanges && (
                <span className="ai-unsaved-badge">● Cambios sin guardar</span>
              )}
              <a
                href="/informacion-institucional"
                target="_blank"
                rel="noopener noreferrer"
                className="ai-btn ai-btn--outline"
              >
                👁️ Ver página pública
              </a>
            </div>
          </div>

          {/* Meta info */}
          {form.updated_at && (
            <div className="ai-meta-bar">
              <span>
                🕐 Última actualización:{" "}
                {new Date(form.updated_at).toLocaleString("es-MX")}
              </span>
              {form.username && (
                <span>
                  👤 Por: <strong>{form.first_name} {form.last_name}</strong> (@{form.username})
                </span>
              )}
            </div>
          )}

          {/* ── Formulario ─────────────────────────────────── */}
          <form onSubmit={handleSave} noValidate>
            {/* Tabs */}
            <div className="ai-tabs">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`ai-tab ${activeTab === t.id ? "ai-tab--active" : ""}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Panel: Datos Generales */}
            {activeTab === "general" && (
              <div className="ai-panel">
                <div className="ai-panel__header">
                  <h3>Datos Generales de la Empresa</h3>
                  <p>Información básica que aparece en la página pública.</p>
                </div>
                <div className="ai-fields-grid">
                  <Field
                    label="Nombre de la empresa *"
                    name="nombre_empresa"
                    value={form.nombre_empresa}
                    onChange={handleChange}
                    placeholder="Ej: Juguetería y Novedades Martínez"
                    hint="Nombre que aparece en la cabecera del sitio."
                  />
                  <Field
                    label="Slogan"
                    name="slogan"
                    value={form.slogan}
                    onChange={handleChange}
                    placeholder="Ej: Haciendo felices a las familias..."
                  />
                  <Field
                    label="Año de fundación"
                    name="anio_fundacion"
                    type="number"
                    value={form.anio_fundacion}
                    onChange={handleChange}
                    placeholder="Ej: 2019"
                    hint="Solo el año numérico (YYYY)."
                  />
                  <Field
                    label="RFC"
                    name="rfc"
                    value={form.rfc}
                    onChange={handleChange}
                    placeholder="Ej: MARG190412XYZ"
                    hint="El RFC no se muestra en la página pública."
                  />
                  <div className="ai-field--full">
                    <Field
                      label="Razón Social"
                      name="razon_social"
                      value={form.razon_social}
                      onChange={handleChange}
                      placeholder="Ej: Juguetería y Novedades Martínez S.A. de C.V."
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Panel: Historia y Filosofía */}
            {activeTab === "contenido" && (
              <div className="ai-panel">
                <div className="ai-panel__header">
                  <h3>Historia y Filosofía Empresarial</h3>
                  <p>Texto que se muestra en la sección "Sobre Nosotros" e Información Institucional.</p>
                </div>
                <div className="ai-fields-stack">
                  <Field
                    label="Historia de la empresa"
                    name="historia"
                    value={form.historia}
                    onChange={handleChange}
                    textarea
                    rows={6}
                    placeholder="Escribe la historia de cómo surgió la empresa..."
                    hint="Puedes usar saltos de línea para separar párrafos."
                  />
                  <Field
                    label="Misión"
                    name="mision"
                    value={form.mision}
                    onChange={handleChange}
                    textarea
                    rows={4}
                    placeholder="¿Cuál es el propósito de la empresa?"
                  />
                  <Field
                    label="Visión"
                    name="vision"
                    value={form.vision}
                    onChange={handleChange}
                    textarea
                    rows={4}
                    placeholder="¿A dónde quiere llegar la empresa?"
                  />
                  <Field
                    label="Valores"
                    name="valores"
                    value={form.valores}
                    onChange={handleChange}
                    placeholder="Calidad, Compromiso, Honestidad, Innovación..."
                    hint="Separa los valores con comas. Se mostrarán como etiquetas individuales."
                  />
                  {/* Preview de valores */}
                  {form.valores && (
                    <div className="ai-valores-preview">
                      <p className="ai-valores-preview__label">Vista previa de valores:</p>
                      <div className="ai-valores-preview__chips">
                        {form.valores.split(",").map((v, i) =>
                          v.trim() ? (
                            <span key={i} className="ai-valor-chip">
                              {v.trim()}
                            </span>
                          ) : null
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Panel: Contacto */}
            {activeTab === "contacto" && (
              <div className="ai-panel">
                <div className="ai-panel__header">
                  <h3>Información de Contacto</h3>
                  <p>Datos que aparecen en la sección de contacto de la página pública.</p>
                </div>
                <div className="ai-fields-grid">
                  <Field
                    label="Teléfono"
                    name="telefono"
                    type="tel"
                    value={form.telefono}
                    onChange={handleChange}
                    placeholder="Ej: 8110131113"
                    hint="Sin guiones ni espacios."
                  />
                  <Field
                    label="Correo electrónico de contacto"
                    name="email_contacto"
                    type="email"
                    value={form.email_contacto}
                    onChange={handleChange}
                    placeholder="Ej: contacto@jugueteria.mx"
                  />
                  <div className="ai-field--full">
                    <Field
                      label="Dirección"
                      name="direccion"
                      value={form.direccion}
                      onChange={handleChange}
                      textarea
                      rows={3}
                      placeholder="Calle, número, colonia, ciudad, estado, CP"
                    />
                  </div>
                  <div className="ai-field--full">
                    <Field
                      label="Horarios de atención"
                      name="horarios"
                      value={form.horarios}
                      onChange={handleChange}
                      placeholder="Ej: Lunes a Viernes 9:00-18:00 | Sábados 10:00-14:00"
                      hint="Puedes usar '|' como separador de diferentes horarios."
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Panel: Redes Sociales */}
            {activeTab === "redes" && (
              <div className="ai-panel">
                <div className="ai-panel__header">
                  <h3>Redes Sociales</h3>
                  <p>Se mostrarán como enlaces directos en la página pública.</p>
                </div>
                <div className="ai-fields-stack">
                  <div className="ai-red-field ai-red-field--fb">
                    <span className="ai-red-field__icon">📘</span>
                    <Field
                      label="Facebook"
                      name="facebook"
                      value={form.facebook}
                      onChange={handleChange}
                      placeholder="https://facebook.com/tuempresa  o solo el username"
                      hint="URL completa o solo el nombre de usuario."
                    />
                  </div>
                  <div className="ai-red-field ai-red-field--ig">
                    <span className="ai-red-field__icon">📷</span>
                    <Field
                      label="Instagram"
                      name="instagram"
                      value={form.instagram}
                      onChange={handleChange}
                      placeholder="https://instagram.com/tuempresa  o solo el username"
                    />
                  </div>
                  <div className="ai-red-field ai-red-field--wa">
                    <span className="ai-red-field__icon">💬</span>
                    <Field
                      label="WhatsApp"
                      name="whatsapp"
                      type="tel"
                      value={form.whatsapp}
                      onChange={handleChange}
                      placeholder="Ej: 8110131113 (solo números, con código de país si aplica)"
                      hint="Solo el número. Se generará el enlace wa.me/ automáticamente."
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── Barra de acciones ──────────────────────── */}
            <div className="ai-action-bar">
              <button
                type="button"
                className="ai-btn ai-btn--ghost"
                onClick={handleReset}
                disabled={!hasChanges || saving}
              >
                ↩ Descartar cambios
              </button>
              <button
                type="submit"
                className="ai-btn ai-btn--primary"
                disabled={saving || !hasChanges}
              >
                {saving ? (
                  <>
                    <span className="ai-btn-spinner" /> Guardando...
                  </>
                ) : (
                  "💾 Guardar cambios"
                )}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
};

export default AdminInstitucional;
