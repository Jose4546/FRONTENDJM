import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Administrador from "./pages/Administrador";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import CatalogoProductos from "./pages/Catalogo_Productos";
import UserProfile from "./pages/UserProfile";
import VerifyEmail from "./pages/VerifyEmail";
import ProtectedRoute from "./pages/ProtectedRoute";
import RegistrarProducto from "./pages/RegistrarProducto";
import EditarProducto from "./pages/EditarProducto";
import GestionClientes from "./pages/GestionClientes";
import NuevaVenta from "./pages/NuevaVenta";



// 🆕 IMPORTAR PÁGINAS DE ERROR
import NotFound from "./pages/NotFound";
import BadRequest from "./pages/BadRequest";
import ServerError from "./pages/ServerError";
import Apartados from "./pages/Apartados";
import HistorialVentas from "./pages/HistorialVentas";
import SobreNosotros from "./pages/SobreNosotros";
import Contacto from "./pages/Contacto";
import MensajesContacto from "./pages/MensajesContacto";
import Inventario from "./pages/Inventario";
import DBMonitor from "./pages/Dbmonitor";
import Empleado from "./pages/Empleado";
import EmpleadoApartados from "./pages/EmpleadoApartados";
import EmpleadoClientes from "./pages/EmpleadoClientes";
import EmpleadoInventario from "./pages/EmpleadoInventario";
import EmpleadoPedidos from "./pages/EmpleadoPedidos";
import EmpleadoReportes from "./pages/EmpleadoReportes";
import InformacionInstitucional from "./pages/InformacionInstitucional";
import AdminInstitucional from "./pages/AdminInstitucional";


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route path="/home" element={<Home />} />
        <Route path="/sobre-nosotros" element={<SobreNosotros />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/informacion-institucional" element={<InformacionInstitucional />} />
        <Route path="/register" element={<Register />} />
        
        {/* Rutas protegidas */}
        <Route 
          path="/profile" 
          element={
            <ProtectedRoute>
              <UserProfile />
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute allowedRoles={[1]}>
              <Administrador />
            </ProtectedRoute>
          } 
        />

        <Route 
          path="/admin/productos" 
          element={
            <ProtectedRoute allowedRoles={[1]}>
              <CatalogoProductos />
            </ProtectedRoute>
        } 
        />

        <Route 
          path="/admin/productos/nuevo" 
          element={
            <ProtectedRoute allowedRoles={[1]}>
              <RegistrarProducto />
            </ProtectedRoute>
        } 
        />
        <Route 
          path="/admin/productos/editar/:id" 
          element={
            <ProtectedRoute allowedRoles={[1]}>
              <EditarProducto />
            </ProtectedRoute>
        } 
        />

        {/* Rutas del panel de administrador */}
        <Route 
          path="/admin/apartados" 
          element={
            <ProtectedRoute allowedRoles={[1]}>
              <Apartados />
            </ProtectedRoute>
       } 
      />

      <Route 
        path="/admin/ventas" 
        element={
          <ProtectedRoute allowedRoles={[1]}>
            <HistorialVentas />
        </ProtectedRoute>
      } 
      />

      <Route 
        path="/admin/ventas/nueva" 
        element={
          <ProtectedRoute allowedRoles={[1]}>
            <NuevaVenta />
          </ProtectedRoute>
        } 
      />

      <Route 
        path="/admin/clientes" 
        element={
          <ProtectedRoute allowedRoles={[1]}>
            <GestionClientes />
          </ProtectedRoute>
       } 
      />

      <Route 
  path="/admin/inventario" 
  element={
    <ProtectedRoute allowedRoles={[1]}>
      <Inventario />
    </ProtectedRoute>
  } 
/>

      <Route
        path="/admin/db-monitor"
        element={
          <ProtectedRoute allowedRoles={[1]}>
            <DBMonitor />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/informacion-institucional"
        element={
          <ProtectedRoute allowedRoles={[1]}>
            <AdminInstitucional />
          </ProtectedRoute>
        }
      />

      <Route 
      path="/admin/mensajes-contacto" 
      element={
        <ProtectedRoute requiredRole={1}>
          <MensajesContacto />
        </ProtectedRoute>
      } 
    />
        
        <Route 
        path="/catalogo" 
        element={
          <ProtectedRoute allowedRoles={[1, 3]}>
            <CatalogoProductos />
        </ProtectedRoute>
      } 
      />
        
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* ── MÓDULO EMPLEADO ── */}
        <Route path="/empleado" element={<ProtectedRoute allowedRoles={[2]}><Empleado /></ProtectedRoute>} />
        <Route path="/empleado/apartados" element={<ProtectedRoute allowedRoles={[2]}><EmpleadoApartados /></ProtectedRoute>} />
        <Route path="/empleado/clientes" element={<ProtectedRoute allowedRoles={[2]}><EmpleadoClientes /></ProtectedRoute>} />
        <Route path="/empleado/inventario" element={<ProtectedRoute allowedRoles={[2]}><EmpleadoInventario /></ProtectedRoute>} />
        <Route path="/empleado/pedidos" element={<ProtectedRoute allowedRoles={[2]}><EmpleadoPedidos /></ProtectedRoute>} />
        <Route path="/empleado/reportes" element={<ProtectedRoute allowedRoles={[2]}><EmpleadoReportes /></ProtectedRoute>} />
        {/* Punto de venta reutiliza NuevaVenta con allowedRoles ampliado */}
        <Route path="/empleado/venta" element={<ProtectedRoute allowedRoles={[2]}><NuevaVenta /></ProtectedRoute>} />
        
        {/* 🆕 RUTAS DE ERROR */}
        <Route path="/400" element={<BadRequest />} />
        <Route path="/500" element={<ServerError />} />
        
        {/* 🆕 RUTA 404 - DEBE IR AL FINAL */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;