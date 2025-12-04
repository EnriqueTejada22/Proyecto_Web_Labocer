// backend/db.js
const mysql = require('mysql2/promise');

// Configuración de la conexión a MariaDB (usando el servidor MySQL de XAMPP)
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Usuario por defecto de XAMPP
    password: '', // Contraseña por defecto de XAMPP (vacía)
    database: 'labocer_db', // El nombre de la base de datos que creaste
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;