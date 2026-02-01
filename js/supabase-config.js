/**
 * ==========================================
 * SUPABASE CONFIGURATION
 * ==========================================
 * 
 * INSTRUCCIONES PARA CONFIGURAR:
 * 1. Ve a https://supabase.com y crea una cuenta gratuita
 * 2. Crea un nuevo proyecto
 * 3. Ve a Settings > API
 * 4. Copia el "Project URL" y pégalo en SUPABASE_URL
 * 5. Copia el "anon public" key y pégalo en SUPABASE_ANON_KEY
 */

// ✅ Configuración del proyecto Supabase de Viajes Fran
// En desarrollo, estos valores vienen de js/dev-config.js
// En producción, deben ser inyectados o configurados en el build
const SUPABASE_URL = window.SUPABASE_URL || 'TU_SUPABASE_URL_AQUI';
const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || 'TU_SUPABASE_ANON_KEY_AQUI';

// Verificación de seguridad de carga
if (typeof window.supabase === 'undefined') {
    console.error('CRITICAL: Supabase SDK not loaded.');
    document.addEventListener('DOMContentLoaded', () => {
        const msg = document.getElementById('login-message');
        if(msg) {
            msg.textContent = 'Error: No se pudo cargar Supabase. Revisa tu conexión a internet o desbloqueadores de anuncios.';
            msg.className = 'login-message error';
        }
    });
} else {
    // Inicializar cliente Supabase
    try {
        const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        // Exportar para uso global
        window.supabaseClient = supabase;
        window.SUPABASE_URL = SUPABASE_URL;
        console.log('✅ Cliente Supabase creado.');
    } catch (e) {
        console.error('Error creando cliente Supabase:', e);
    }
}

