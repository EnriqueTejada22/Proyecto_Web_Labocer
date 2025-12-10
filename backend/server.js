const express = require('express');
const session = require('express-session');
const cors = require('cors');

const app = express();
const port = 3000;

// --- 1. MIDDLEWARE Y SEGURIDAD ---

// Configuración de CORS: Permite la comunicación entre el frontend (Apache/puerto 80) y el backend (Node.js/puerto 3000)
app.use(cors({
    origin: ['http://localhost', 'http://127.0.0.1','http://192.168.215.171','http://10.227.247.207'], 
    credentials: true // Crucial para que las cookies de sesión funcionen correctamente
}));

// Para parsear JSON en el cuerpo de las peticiones POST (necesario para login y pedidos)
app.use(express.json());

// Configuración de Sesiones
app.use(session({
    secret: 'CLAVE_SECRETA_LABOCER_12345', // 
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // 
}));

// --- 2. INCLUSIÓN DE RUTAS (API ENDPOINTS) ---


const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const historyRoutes = require('./routes/history');

app.use('/api/auth', authRoutes);     // Endpoint para el Login
app.use('/api/products', productRoutes); // Endpoint para el Catálogo de Productos
app.use('/api/orders', orderRoutes);   // Endpoints para Generar, Cargar FIFO y Despachar Pedidos
app.use('/api/history', historyRoutes); // Endpoints para Historiales

const db = require('./db'); 

app.get('/api/test-insert', async (req, res) => {
    try {
        const vendedor_id = 1;
        const cliente = 'Cliente Test';
        const direccion = 'Direccion Test';
        const telefono = '123456';
        const ruc = '9999999';

        // Solo intenta insertar la cabecera
        const [result] = await db.query(
            "INSERT INTO pedidos (vendedor_id, cliente, direccion, telefono, ruc, estado) VALUES (?, ?, ?, ?, ?, 'Pendiente')",
            [vendedor_id, cliente, direccion, telefono, ruc]
        );
        res.send('Inserción de prueba exitosa. ID: ' + result.insertId);
    } catch (error) {

        console.error('ERROR CRÍTICO SQL DE PRUEBA:', error);
        res.status(500).send('Fallo la inserción. Verifique la Terminal.');
    }
});

// --- 3. INICIAR EL SERVIDOR ---
app.listen(port, () => {
    console.log(`Node.js API REST de Labocer corriendo en http://localhost:${port}`);
});