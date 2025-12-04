/********************************************
 * UTILERÍAS GLOBALES Y CONFIGURACIÓN BASE
 ********************************************/

// ** Base URL de la API de Node.js **
const API_URL = 'http://localhost:3000/api';
let productosDisponibles = [];


/********************************************
 * SISTEMA DE LOGIN (CONEXIÓN A NODE.JS/EXPRESS)
 ********************************************/

if (document.getElementById("btnLogin")) {
    document.getElementById("btnLogin").addEventListener("click", async () => {
        const user = document.getElementById("usuario").value.trim();
        const pass = document.getElementById("clave").value.trim();

        if (user === "" || pass === "") {
            alert("Ingrese usuario y contraseña.");
            return;
        }

        try {
            // Llama al endpoint de autenticación en Node.js
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                // Habilitar credenciales para que las sesiones funcionen con CORS
                credentials: 'include', 
                body: JSON.stringify({ usuario: user, clave: pass })
            });

            const resultado = await response.json();

            if (resultado.success) {
                if (resultado.tipo === "vendedor") {
                    window.location.href = "panel-vendedor.html";
                } else if (resultado.tipo === "despachador") {
                    window.location.href = "panel-despachador.html";
                }
            } else {
                alert(resultado.message);
            }

        } catch (error) {
            console.error('Error de conexión o servidor:', error);
            alert("Error al intentar iniciar sesión. Verifique que el servidor Node.js esté activo en el puerto 3000.");
        }
    });
}


/********************************************
 * PANEL VENDEDOR: REGISTRO DE PEDIDOS
 ********************************************/

if (document.getElementById("formVendedor")) {
    const btnAgregar = document.getElementById("btnAgregarProducto");
    const btnGenerar = document.getElementById("btnGenerarPedido");
    const contenedorProd = document.getElementById("contenedorProductos");

    function crearComboboxProducto() {
        let options = productosDisponibles.map(p => 
            `<option value="${p.id}" data-precio="${p.precio}">${p.nombre} (P: ${p.precio})</option>`
        ).join('');
        
        return `
            <select class="prodId" required>
                <option value="">-- Seleccione un producto --</option>
                ${options}
            </select>
            <input type="number" class="prodCantidad" placeholder="Cantidad" min="1" value="1" required>
        `;
    }
    
    // Carga inicial de productos desde la API REST
    const cargarProductos = async () => {
        try {
            // Llama al endpoint de productos
            const response = await fetch(`${API_URL}/products`); 
            productosDisponibles = await response.json();
            
            if (productosDisponibles.length > 0) {
                contenedorProd.innerHTML = `<div class="productoItem">${crearComboboxProducto()}</div>`;
            } else {
                contenedorProd.innerHTML = "<p>No hay productos disponibles para registrar pedidos.</p>";
            }

        } catch (error) {
            console.error('Error al cargar productos:', error);
            alert("No se pudo cargar el catálogo de productos.");
        }
    };
    
    btnAgregar.addEventListener("click", () => {
        const div = document.createElement("div");
        div.classList.add("productoItem");
        div.innerHTML = crearComboboxProducto();
        contenedorProd.appendChild(div);
    });

    btnGenerar.addEventListener("click", async () => {
        // ... (Validaciones de cliente y productos)
        let cliente = document.getElementById("clienteNombre").value.trim();
        let direccion = document.getElementById("clienteDireccion").value.trim();
        let telefono = document.getElementById("clienteTelefono").value.trim();
        let ruc = document.getElementById("clienteRuc").value.trim();

        if (cliente === "" || direccion === "" || telefono === "" || ruc === "") {
            alert("Complete todos los datos del cliente.");
            return;
        }
        if (!/^[0-9]+$/.test(telefono)) {
            alert("El teléfono solo puede tener números.");
            return;
        }
        if (!/^[0-9]+$/.test(ruc)) {
            alert("DNI/RUC solo puede tener números.");
            return;
        }
        
        let productos = [];
        const items = document.querySelectorAll(".productoItem");
        let productosValidos = true;

        for (let it of items) {
            let id = it.querySelector(".prodId").value;
            let cantidad = it.querySelector(".prodCantidad").value.trim();

            if (id === "" || cantidad === "" || parseInt(cantidad) <= 0) {
                alert("Debe seleccionar un producto y especificar una cantidad válida.");
                productosValidos = false;
                break;
            }

            if (!/^[0-9]+$/.test(cantidad)) {
                alert("La cantidad debe ser un número entero positivo.");
                productosValidos = false;
                break;
            }
            
            const productoInfo = productosDisponibles.find(p => p.id == id);

            productos.push({
                producto_id: parseInt(id),
                cantidad: parseInt(cantidad),
                precio_unitario: parseFloat(productoInfo.precio)
            });
        }
        
        if (!productosValidos) return;

        const pedidoData = {
            cliente,
            direccion,
            telefono,
            ruc,
            productos
        };
        
        try {
            // Llama al endpoint de creación de pedidos
            const response = await fetch(`${API_URL}/orders`, { 
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include', // Incluir la cookie de sesión
                body: JSON.stringify(pedidoData)
            });

            const resultado = await response.json();

            if (resultado.success) {
                alert("Pedido generado correctamente. Factura #" + resultado.numero);
                location.reload(); 
            } else {
                alert("Error al generar el pedido: " + resultado.message);
            }

        } catch (error) {
            console.error('Error de conexión o servidor:', error);
            alert("Error al comunicarse con el servidor Node.js.");
        }
    });

    cargarProductos();
}


//PANEL DESPACHADOR

if (document.getElementById("formDespacho")) {
    const facturaInput = document.getElementById("facturaActual");
    const clienteInput = document.getElementById("clienteActual");
    const btnGuardar = document.getElementById("btnGuardarEntrega");
    let pedidoPendiente = null; 

    // Cargar la siguiente factura (FIFO de la zona)
    const cargarFactura = async () => {
        try {
            // Llama al endpoint FIFO
            const response = await fetch(`${API_URL}/orders/pending`, { 
                credentials: 'include' // Incluir la cookie de sesión
            }); 
            const resultado = await response.json();

            if (resultado.success && resultado.pedido) {
                pedidoPendiente = resultado.pedido;
                facturaInput.value = "Factura #" + pedidoPendiente.numero;
                clienteInput.value = pedidoPendiente.cliente;
            } else {
                facturaInput.value = "";
                clienteInput.value = "No hay pedidos pendientes";
                pedidoPendiente = null;
            }
        } catch (error) {
            console.error('Error al cargar factura pendiente:', error);
            alert("Error al intentar cargar la cola de pedidos.");
        }
    };

    cargarFactura();

    btnGuardar.addEventListener("click", async () => {

        if (!pedidoPendiente) {
            alert("No hay facturas por procesar.");
            return;
        }

        const estado = document.querySelector("input[name='estado']:checked").value;
        const obs = document.getElementById("observaciones").value.trim();

        if ((estado === "Anulado" || estado === "Reprogramado") && obs === "") {
            alert("Debe explicar por qué fue anulado o reprogramado.");
            return;
        }

        const despachoData = {
            numero_factura: pedidoPendiente.numero,
            estado: estado,
            observaciones: obs
        };

        try {
            // Llama al endpoint de registro de entrega
            const response = await fetch(`${API_URL}/orders/dispatch`, { 
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include', // Incluir la cookie de sesión
                body: JSON.stringify(despachoData)
            });

            const resultado = await response.json();

            if (resultado.success) {
                alert("Factura procesada correctamente.");
                location.reload();
            } else {
                alert("Error al procesar la factura: " + resultado.message);
            }
        } catch (error) {
            console.error('Error de conexión o servidor:', error);
            alert("Error al comunicarse con el servidor.");
        }
    });
}




const cargarHistorial = async (endpoint, containerId) => {
    const cont = document.getElementById(containerId);
    if (!cont) return;

    try {
        const response = await fetch(`${API_URL}/history/${endpoint}`, {
            credentials: 'include' // Incluir la cookie de sesión
        }); 
        const historial = await response.json(); 

        if (historial.length === 0) {
            cont.innerHTML = "<p>No hay registros en el historial o no tiene permisos para verlos.</p>";
            return;
        }
        
        historial.forEach(f => {
            let obsHtml = containerId === 'historialDespachador' ? 
                `<p><strong>Obs:</strong> ${f.observaciones || "Ninguna"}</p>` : '';

            let div = document.createElement("div");
            div.classList.add("card"); 
            div.innerHTML = `
                <h3>Factura #${f.numero}</h3>
                <p><strong>Cliente:</strong> ${f.cliente}</p>
                <p><strong>Estado:</strong> ${f.estado}</p>
                ${obsHtml}
                <hr>
            `;
            cont.appendChild(div);
        });

    } catch (error) {
        console.error('Error al cargar historial:', error);
        cont.innerHTML = "<p>Error al cargar los datos del historial.</p>";
    }
};


// Historial vendedor
cargarHistorial('vendedor', 'historialVendedor');

// Historial despachador
cargarHistorial('despachador', 'historialDespachador');

