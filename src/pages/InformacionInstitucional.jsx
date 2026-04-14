import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logoImg from "../assets/logo.png";
import API from "../api";
import "./InformacionInstitucional.css";

// ─── Helpers ──────────────────────────────────────────────────
const splitValores = (str) =>
  str ? str.split(",").map((v) => v.trim()).filter(Boolean) : [];

// ─── Componente principal ─────────────────────────────────────
const InformacionInstitucional = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await API.get("/institucional");
        setData(res.data.data);
      } catch (e) {
        setError("No se pudo cargar la información. Intenta más tarde.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="ii-loading">
        <div className="ii-spinner" />
        <span>Cargando información...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="ii-error-page">
        <p>{error || "Información no disponible."}</p>
        <button onClick={() => navigate("/home")}>Volver al inicio</button>
      </div>
    );
  }

  const valores = splitValores(data.valores);
  const iconosValores = ["⭐", "🤝", "✅", "💡", "🏆", "❤️", "🎯", "🌟"];

  return (
    <div className="ii-page">
      {/* ── Navbar ─────────────────────────────── */}
      <nav className="ii-nav">
        <div className="ii-nav__inner">
          <div className="ii-nav__logo" onClick={() => navigate("/home")}>
            <img src={logoImg} alt="Juguetería Martínez" />
          </div>
          <div className="ii-nav__links">
            <span onClick={() => navigate("/home")}>Inicio</span>
            <span onClick={() => navigate("/sobre-nosotros")}>Sobre Nosotros</span>
            <span className="ii-nav__active">Información</span>
            <span onClick={() => navigate("/contacto")}>Contacto</span>
            <button className="ii-nav__btn" onClick={() => navigate("/login")}>
              Iniciar Sesión
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────── */}
      <section className="ii-hero">
        <div className="ii-hero__bg" />
        <div className="ii-hero__content">
          <div className="ii-hero__badge">🏢 Información Institucional</div>
          <h1>{data.nombre_empresa}</h1>
          {data.slogan && <p className="ii-hero__slogan">"{data.slogan}"</p>}
          <div className="ii-hero__meta">
            {data.anio_fundacion && (
              <span>📅 Fundada en {data.anio_fundacion}</span>
            )}
            {data.razon_social && <span>🏛️ {data.razon_social}</span>}
          </div>
        </div>
        <div className="ii-hero__wave">
          <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
            <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="#fff" />
          </svg>
        </div>
      </section>

      {/* ── Contenido ──────────────────────────── */}
      <main className="ii-main">
        {/* Historia */}
        {data.historia && (
          <section className="ii-section ii-section--historia">
            <div className="ii-section__label">
              <span className="ii-label-dot" />
              Nuestra Historia
            </div>
            <div className="ii-historia__grid">
              <div className="ii-historia__icon">📖</div>
              <div className="ii-historia__text">
                {data.historia.split("\n").map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Misión y Visión */}
        {(data.mision || data.vision) && (
          <section className="ii-section">
            <div className="ii-section__label">
              <span className="ii-label-dot" />
              Misión y Visión
            </div>
            <div className="ii-mv__grid">
              {data.mision && (
                <div className="ii-mv__card ii-mv__card--mision">
                  <div className="ii-mv__icon">🎯</div>
                  <h3>Misión</h3>
                  <p>{data.mision}</p>
                </div>
              )}
              {data.vision && (
                <div className="ii-mv__card ii-mv__card--vision">
                  <div className="ii-mv__icon">🔭</div>
                  <h3>Visión</h3>
                  <p>{data.vision}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Valores */}
        {valores.length > 0 && (
          <section className="ii-section ii-section--valores">
            <div className="ii-section__label">
              <span className="ii-label-dot" />
              Nuestros Valores
            </div>
            <div className="ii-valores__grid">
              {valores.map((v, i) => (
                <div className="ii-valor__chip" key={i}>
                  <span className="ii-valor__icon">{iconosValores[i % iconosValores.length]}</span>
                  <span>{v}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Contacto */}
        {(data.telefono || data.email_contacto || data.direccion || data.horarios) && (
          <section className="ii-section">
            <div className="ii-section__label">
              <span className="ii-label-dot" />
              Contacto y Ubicación
            </div>
            <div className="ii-contacto__grid">
              {data.telefono && (
                <a href={`tel:${data.telefono}`} className="ii-contacto__card">
                  <span className="ii-contacto__icon">📞</span>
                  <div>
                    <strong>Teléfono</strong>
                    <span>{data.telefono}</span>
                  </div>
                </a>
              )}
              {data.email_contacto && (
                <a href={`mailto:${data.email_contacto}`} className="ii-contacto__card">
                  <span className="ii-contacto__icon">✉️</span>
                  <div>
                    <strong>Correo electrónico</strong>
                    <span>{data.email_contacto}</span>
                  </div>
                </a>
              )}
              {data.direccion && (
                <div className="ii-contacto__card">
                  <span className="ii-contacto__icon">📍</span>
                  <div>
                    <strong>Dirección</strong>
                    <span>{data.direccion}</span>
                  </div>
                </div>
              )}
              {data.horarios && (
                <div className="ii-contacto__card">
                  <span className="ii-contacto__icon">🕐</span>
                  <div>
                    <strong>Horarios</strong>
                    <span>{data.horarios}</span>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Redes Sociales */}
        {(data.facebook || data.instagram || data.whatsapp) && (
          <section className="ii-section ii-section--redes">
            <div className="ii-section__label">
              <span className="ii-label-dot" />
              Síguenos
            </div>
            <div className="ii-redes__grid">
              {data.facebook && (
                <a
                  href={data.facebook.startsWith("http") ? data.facebook : `https://facebook.com/${data.facebook}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ii-red__card ii-red__card--fb"
                >
                  <span className="ii-red__icon">📘</span>
                  <span>Facebook</span>
                </a>
              )}
              {data.instagram && (
                <a
                  href={data.instagram.startsWith("http") ? data.instagram : `https://instagram.com/${data.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ii-red__card ii-red__card--ig"
                >
                  <span className="ii-red__icon">📷</span>
                  <span>Instagram</span>
                </a>
              )}
              {data.whatsapp && (
                <a
                  href={`https://wa.me/${data.whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ii-red__card ii-red__card--wa"
                >
                  <span className="ii-red__icon">💬</span>
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="ii-cta">
          <h2>¿Listo para explorar nuestros productos?</h2>
          <p>Descubre juguetes de calidad para todas las edades</p>
          <div className="ii-cta__btns">
            <button className="ii-cta__primary" onClick={() => navigate("/home")}>
              Ver catálogo
            </button>
            <button className="ii-cta__secondary" onClick={() => navigate("/contacto")}>
              Contáctanos
            </button>
          </div>
        </section>
      </main>

      {/* ── Footer ─────────────────────────────── */}
      <footer className="ii-footer">
        <div className="ii-footer__inner">
          <div>
            <strong>{data.nombre_empresa}</strong>
            {data.anio_fundacion && (
              <p>Llevando sonrisas desde {data.anio_fundacion}</p>
            )}
          </div>
          <div className="ii-footer__links">
            <span onClick={() => navigate("/home")}>Inicio</span>
            <span onClick={() => navigate("/sobre-nosotros")}>Sobre Nosotros</span>
            <span onClick={() => navigate("/contacto")}>Contacto</span>
          </div>
        </div>
        <div className="ii-footer__bottom">
          <p>
            &copy; {new Date().getFullYear()} {data.nombre_empresa}. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default InformacionInstitucional;
