// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../db'); // Conexión a MariaDB


router.post('/login', async (req, res) => {
    // 1. Obtener datos del body (enviados por app.js)
    const { usuario, clave } = req.body;

    if (!usuario || !clave) {
        return res.status(400).json({ success: false, message: "Faltan usuario o clave." });
    }

    try {
        // 2. Consultar la base de datos
        const [rows] = await db.query(
            "SELECT id, tipo, zona FROM usuarios WHERE usuario = ? AND clave = ?", 
            [usuario, clave]
        );

        if (rows.length === 1) {
            const user = rows[0];
            
            // 3. Crear la Sesión (para autenticar peticiones futuras)
            req.session.userId = user.id;
            req.session.userType = user.tipo;
            req.session.userZone = user.zona;
            
            // 4. Devolver éxito y tipo de usuario para redirigir el frontend
            res.json({ success: true, tipo: user.tipo });
        } else {
            res.json({ success: false, message: "Usuario o contraseña incorrectos." });
        }
    } catch (error) {
        console.error('Error de login:', error);
        res.status(500).json({ success: false, message: "Error interno del servidor." });
    }
});

module.exports = router;