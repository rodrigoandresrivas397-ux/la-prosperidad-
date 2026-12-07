const API_URL = "https://la-prosperidad-backend.onrender.com/api/productos";

const formulario = document.querySelector("#formProducto");
const tabla = document.querySelector("#tablaProductos");
const mensaje = document.querySelector("#mensaje");
const campoId = document.querySelector("#productoId");
const campoNombre = document.querySelector("#nombre");
const campoDescripcion = document.querySelector("#descripcion");
const campoPrecio = document.querySelector("#precio");
const campoCantidad = document.querySelector("#cantidad");
const buscarProducto = document.querySelector("#buscarProducto");
const botonLimpiar = document.querySelector("#limpiarBusqueda");
const botonVolver = document.querySelector("#volverInicio");
const botonGuardar = document.querySelector("#botonGuardar");
const botonCancelar = document.querySelector("#botonCancelar");
const tituloFormulario = document.querySelector("#tituloFormulario");

let productos = [];

const formatoDinero = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 2
});

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function mostrarMensaje(texto, error = false) {
    mensaje.textContent = texto;
    mensaje.style.display = "block";
    mensaje.style.background = error ? "#fcebea" : "#e8f2ed";
    mensaje.style.color = error ? "#a52e2a" : "#174d3b";
}

async function solicitar(url, opciones = {}) {
    const respuesta = await fetch(url, opciones);
    const texto = await respuesta.text();
    let datos = {};

    try {
        datos = texto ? JSON.parse(texto) : {};
    } catch {
        throw new Error("El servidor devolvió una respuesta no válida.");
    }

    if (!respuesta.ok) {
        throw new Error(datos.error || datos.mensaje ||
            "No fue posible completar la operación.");
    }

    return datos;
}

async function cargarProductos() {
    try {
        productos = await solicitar(API_URL);

        if (!Array.isArray(productos)) {
            throw new Error("La API no devolvió un listado válido.");
        }

        pintarProductos(productos);
    } catch (error) {
        tabla.innerHTML = `<tr><td colspan="6" class="vacio">
            ${escapar(error.message)}</td></tr>`;
        mostrarMensaje(error.message, true);
    }
}

function actualizarResumen(lista) {
    const unidades = lista.reduce(
        (total, producto) => total + (Number(producto.cantidad) || 0), 0
    );

    const valor = lista.reduce(
        (total, producto) => total +
            (Number(producto.precio) || 0) *
            (Number(producto.cantidad) || 0), 0
    );

    document.querySelector("#totalProductos").textContent = lista.length;
    document.querySelector("#totalUnidades").textContent = unidades;
    document.querySelector("#valorInventario").textContent =
        formatoDinero.format(valor);
}

function pintarProductos(lista) {
    actualizarResumen(productos);

    if (lista.length === 0) {
        tabla.innerHTML = `<tr><td colspan="6" class="vacio">
            No se encontraron productos.</td></tr>`;
        return;
    }

    tabla.innerHTML = lista.map(producto => `
        <tr>
            <td>${Number(producto.id)}</td>
            <td><strong>${escapar(producto.nombre)}</strong></td>
            <td>${escapar(producto.descripcion)}</td>
            <td>${formatoDinero.format(Number(producto.precio) || 0)}</td>
            <td>${Number(producto.cantidad) || 0}</td>
            <td>
                <div class="acciones">
                    <button type="button" class="editar"
                        data-accion="editar" data-id="${Number(producto.id)}">
                        Editar
                    </button>
                    <button type="button" class="eliminar"
                        data-accion="eliminar" data-id="${Number(producto.id)}">
                        Eliminar
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
}

function filtrarProductos() {
    const termino = buscarProducto.value.trim().toLowerCase();

    const resultado = productos.filter(producto =>
        String(producto.nombre || "").toLowerCase().includes(termino) ||
        String(producto.descripcion || "").toLowerCase().includes(termino)
    );

    pintarProductos(resultado);
}

function limpiarFormulario() {
    formulario.reset();
    campoId.value = "";
    tituloFormulario.textContent = "Nuevo producto";
    botonGuardar.textContent = "+ Registrar producto";
    botonCancelar.style.display = "none";
}

function prepararEdicion(producto) {
    campoId.value = producto.id;
    campoNombre.value = producto.nombre || "";
    campoDescripcion.value = producto.descripcion || "";
    campoPrecio.value = producto.precio;
    campoCantidad.value = producto.cantidad;

    tituloFormulario.textContent = "Editar producto";
    botonGuardar.textContent = "Guardar cambios";
    botonCancelar.style.display = "inline-block";

    formulario.scrollIntoView({ behavior: "smooth" });
}

formulario.addEventListener("submit", async evento => {
    evento.preventDefault();

    const id = campoId.value;
    const producto = {
        nombre: campoNombre.value.trim(),
        descripcion: campoDescripcion.value.trim(),
        precio: Number(campoPrecio.value),
        cantidad: Number(campoCantidad.value)
    };

    if (!producto.nombre || !Number.isFinite(producto.precio) ||
        !Number.isInteger(producto.cantidad) ||
        producto.precio < 0 || producto.cantidad < 0) {
        mostrarMensaje("Verifica el nombre, el precio y la cantidad.", true);
        return;
    }

    try {
        botonGuardar.disabled = true;
        botonGuardar.textContent = "Guardando...";

        await solicitar(id ? `${API_URL}/${id}` : API_URL, {
            method: id ? "PUT" : "POST",
            headers: { "Content-Type": "application/json; charset=UTF-8" },
            body: JSON.stringify(producto)
        });

        limpiarFormulario();
        await cargarProductos();
        mostrarMensaje(id ? "Producto actualizado correctamente." :
            "Producto registrado correctamente.");
    } catch (error) {
        mostrarMensaje(error.message, true);
    } finally {
        botonGuardar.disabled = false;
        botonGuardar.textContent = campoId.value ?
            "Guardar cambios" : "+ Registrar producto";
    }
});

tabla.addEventListener("click", async evento => {
    const boton = evento.target.closest("button[data-accion]");
    if (!boton) return;

    const id = boton.dataset.id;

    try {
        if (boton.dataset.accion === "editar") {
            const producto = await solicitar(`${API_URL}/${id}`);
            prepararEdicion(producto);
        }

        if (boton.dataset.accion === "eliminar") {
            if (!confirm("¿Deseas eliminar este producto?")) return;

            await solicitar(`${API_URL}/${id}`, { method: "DELETE" });
            await cargarProductos();
            limpiarFormulario();
            mostrarMensaje("Producto eliminado correctamente.");
        }
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
});

buscarProducto.addEventListener("input", filtrarProductos);

botonLimpiar.addEventListener("click", () => {
    buscarProducto.value = "";
    filtrarProductos();
});

botonCancelar.addEventListener("click", limpiarFormulario);

botonVolver.addEventListener("click", () => {
    window.location.href = "index.html";
});

cargarProductos();
