// backend/routes/products.js
const express = require('express');
const router = express.Router();
const db = require('../db'); // Importa la conexión a MariaDB (db.js)

// Endpoint: GET / (que se traduce a /api/products)
router.get('/', async (req, res) => {
    try {

        const [rows] = await db.query("SELECT id, nombre, precio FROM productos ORDER BY nombre ASC");
        
        // Devuelve el array de productos como una respuesta JSON.
        res.json(rows);

    } catch (error) {
        console.error('Error al obtener productos:', error);
        res.status(500).json([]); 
    }
});

// Exporta el router para que server.js pueda usarlo
module.exports = router;