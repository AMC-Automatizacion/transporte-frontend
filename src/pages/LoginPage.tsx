/**
 * App: Cuadro de Colores
 * Módulo: Acceso
 * Feature: Ingreso al sistema
 * Archivo: LoginPage.tsx
 * Responsabilidad: Presentar la pantalla de ingreso mientras no exista identidad real.
 * Desarrollador: Johan Freire · adaptado por Steven Matute
 * Fecha: 2026-08-04
 */

import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

/**
 * PROVISIONAL. El microservicio de identidad contra Active Directory está en
 * desarrollo; hasta que llegue, el perfil se elige con SelectorRolPruebas y esta
 * pantalla solo da paso al armazón. La autenticación real es la etapa E12.
 * Ver docs/FASE4-arquitectura-tecnica.md §9.
 */
const LoginPage = () => {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");

  const ingresar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    navigate("/home");
  };

  return (
    <div className="hero">
      <div className="hero-content flex-row">
        <div className="text-left">
          <h1 className="text-5xl font-bold text-white">
            Sistema de Gestión Orden y Control
          </h1>
          <p className="py-6"></p>
        </div>
        <div className="card bg-base-100 w-full max-w-sm shrink-0 shadow-2xl">
          <div className="card-body">
            <form
              className="fieldset"
              onSubmit={ingresar}
            >
              <label
                className="label"
                htmlFor="correo"
              >
                Correo
              </label>
              <input
                id="correo"
                name="correo"
                type="email"
                autoComplete="username"
                className="input"
                placeholder="Correo electrónico"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
              <label
                className="label"
                htmlFor="clave"
              >
                Contraseña
              </label>
              <input
                id="clave"
                name="clave"
                type="password"
                autoComplete="current-password"
                className="input"
                placeholder="Contraseña"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary mt-4"
              >
                Ingresar
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
