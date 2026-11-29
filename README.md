# Inspiramy V3.2 — Etapa 1: Inicio de sesión Supabase

Esta entrega incorpora pantalla de acceso mediante Supabase Auth y verifica que el usuario autenticado esté activo en `public.usuarios`. No se requiere SQL adicional para la cuenta de administrador que ya se creó.

**IMPORTANTE: Esta etapa NO sincroniza datos.** Las clientas, citas y cobros siguen guardándose en `localStorage` como en V3.1.1. No utilizar todavía para datos reales compartidos entre dispositivos. La siguiente etapa implementará persistencia y sincronización con las siete tablas.

### Prueba
1. Subir los archivos sueltos al repositorio GitHub (no el ZIP).
2. Esperar despliegue de Render; abrir Inspiramy.
3. Ingresar correo y contraseña del usuario ya autorizado en Supabase Authentication y public.usuarios.
4. Verificar que se abra el portal, que los formularios sigan funcionando y que el botón Cerrar sesión vuelva al acceso.
5. Probar una contraseña incorrecta y verificar que no permita entrar.

El código utiliza exclusivamente la publishable key y nunca una clave secreta. La sesión se guarda en sessionStorage, no en localStorage. Se necesita conexión a internet para iniciar sesión.
