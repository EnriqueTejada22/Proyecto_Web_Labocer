// backend/routes/history.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// Middleware para verificar que el usuario sea VENDEDOR
function checkVendedor(req, res, next) {
    if (!req.session.userId || req.session.userType !== 'vendedor') {
        return res.status(401).json({ success: false, message: "Acceso no autorizado para vendedor." });
    }
    next();
}

// Middleware para verificar que el usuario sea DESPACHADOR
function checkDespachador(req, res, next) {
    if (!req.session.userId || req.session.userType !== 'despachador') {
        return res.status(401).json({ success: false, message: "Acceso no autorizado para despachador." });
    }
    next();
}


// Muestra el historial de pedidos creados por el Vendedor actual.
router.get('/vendedor', checkVendedor, async (req, res) => {
    // El ID del usuario se obtiene de la sesión (establecida en el login)
    const vendedor_id = req.session.userId; 

    try {
        // Selecciona todos los pedidos asociados al ID del vendedor
        const [rows] = await db.query(
            "SELECT * FROM pedidos WHERE vendedor_id = ? ORDER BY fecha_creacion DESC",
            [vendedor_id]
        );
        // Devuelve el array de resultados. Si no hay, devuelve un array vacío.
        res.json(rows);
    } catch (error) {
        console.error('Error al cargar historial de vendedor:', error);
        res.status(500).json({ success: false, message: "Error interno del servidor." });
    }
});

// --- ENDPOINT 2: GET /api/history/despachador ---
// Muestra el historial de pedidos de la ZONA del Despachador (procesados o pendientes).
router.get('/despachador', checkDespachador, async (req, res) => {
    // La zona del usuario se obtiene de la sesión (establecida en el login)
    const zona_despachador = req.session.userZone; 

    try {
        // Selecciona pedidos de la zona del despachador, independientemente de su estado (Entregado, Anulado, Pendiente)
        const sql = `
            SELECT p.* FROM pedidos p
            JOIN usuarios u ON p.vendedor_id = u.id
            WHERE u.zona = ?
            ORDER BY p.fecha_creacion DESC`;
        
        const [rows] = await db.query(sql, [zona_despachador]);
        
        // Devuelve el array de resultados
        res.json(rows);

    } catch (error) {
        console.error('Error al cargar historial de despachador:', error);
        res.status(500).json({ success: false, message: "Error interno del servidor." });
    }
});

module.exports = router;