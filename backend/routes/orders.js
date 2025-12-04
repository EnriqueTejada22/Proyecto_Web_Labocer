// backend/routes/orders.js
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

// ENDPOINT 1: POST /api/orders (Generar Pedido con Transacción)
router.post('/', checkVendedor, async (req, res) => { 
    const { cliente, direccion, telefono, ruc, productos } = req.body;
    
    // Obtener el ID del vendedor desde la sesión
    const vendedor_id = req.session.userId; 

    if (!cliente || !productos || productos.length === 0) {
        return res.status(400).json({ success: false, message: "Datos de cliente o productos incompletos." });
    }

    const connection = await db.getConnection(); 
    await connection.beginTransaction(); 

    try {
        // 1. Insertar Cabecera de Pedido
        const [result] = await connection.query(
            "INSERT INTO pedidos (vendedor_id, cliente, direccion, telefono, ruc, estado) VALUES (?, ?, ?, ?, ?, 'Pendiente')",
            [vendedor_id, cliente, direccion, telefono, ruc]
        );
        const numero_pedido = result.insertId;

        // 2. Insertar Detalle de Pedido
        const sql_detalle = "INSERT INTO detalle_pedido (pedido_numero, producto_id, cantidad, precio_unitario) VALUES ?";
        const values = productos.map(p => [
            numero_pedido, 
            p.producto_id, 
            p.cantidad, 
            p.precio_unitario
        ]);
        
        await connection.query(sql_detalle, [values]);

        await connection.commit(); 
        res.json({ success: true, numero: numero_pedido, message: "Pedido generado exitosamente." });

    } catch (error) {
        await connection.rollback(); 
        console.error('Error al generar pedido:', error); 
        res.status(500).json({ success: false, message: "Fallo al generar el pedido: " + error.message });
        
    } finally {
        connection.release();
    }
});


// ENDPOINT 2: GET /api/orders/pending (Cargar Pedido FIFO)
router.get('/pending', checkDespachador, async (req, res) => {
    const zona_despachador = req.session.userZone;

    try {
        const sql = `
            SELECT p.* FROM pedidos p
            JOIN usuarios u ON p.vendedor_id = u.id
            WHERE p.estado = 'Pendiente' AND u.zona = ?
            ORDER BY p.fecha_creacion ASC 
            LIMIT 1`; 
        
        const [rows] = await db.query(sql, [zona_despachador]);

        res.json({ success: true, pedido: rows.length ? rows[0] : null });

    } catch (error) {
        console.error('Error al cargar pedido FIFO:', error);
        res.status(500).json({ success: false, message: "Error interno del servidor." });
    }
});


// ENDPOINT 3: POST /api/orders/dispatch (Registrar Entrega)
router.post('/dispatch', checkDespachador, async (req, res) => {
    const { numero_factura, estado, observaciones } = req.body;
    
    if (!numero_factura || !estado) {
        return res.status(400).json({ success: false, message: "Datos incompletos para el despacho." });
    }
    
    try {
        const [result] = await db.query(
            "UPDATE pedidos SET estado = ?, observaciones = ? WHERE numero = ?", 
            [estado, observaciones, numero_factura]
        );
        
        if (result.affectedRows > 0) {
            res.json({ success: true, message: "Entrega registrada." });
        } else {
            res.status(404).json({ success: false, message: "Factura no encontrada o ya procesada." });
        }
    } catch (error) {
        console.error('Error al registrar entrega:', error);
        res.status(500).json({ success: false, message: "Error interno del servidor." });
    }
});

module.exports = router;