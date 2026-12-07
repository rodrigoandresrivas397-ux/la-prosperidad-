const API_URL = `${window.APP_CONTEXT}/api/productos`;

const formulario = document.getElementById("formProducto");
const tabla = document.getElementById("tablaProductos");
const mensaje = document.getElementById("mensaje");
const tituloFormulario = document.getElementById("tituloFormulario");
const botonGuardar = document.getElementById("botonGuardar");
const botonCancelar = document.getElementById("botonCancelar");

const campoId = document.getElementById("productoId");
const campoNombre = document.getElementById("nombre");
const campoDescripcion = document.getElementById("descripcion");
const campoPrecio = document.getElementById("precio");
const campoCantidad = document.getElementById("cantidad");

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
        throw new Error(datos.error || datos.mensaje || "No fue posible completar la operación.");
    }

    return datos;
}

async function cargarProductos() {
    try {
        const productos = await solicitar(API_URL);

        if (!Array.isArray(productos)) {
            throw new Error("La API no devolvió un listado válido.");
        }

        pintarProductos(productos);
    } catch (error) {
        tabla.innerHTML = `
            <tr><td colspan="6" class="vacio">
                ${escapar(error.message)}
            </td></tr>`;
        mostrarMensaje(error.message, true);
    }
}

function pintarProductos(productos) {
    let unidades = 0;
    let valorInventario = 0;

    productos.forEach(producto => {
        unidades += Number(producto.cantidad) || 0;
        valorInventario += (Number(producto.precio) || 0) *
                          (Number(producto.cantidad) || 0);
    });

    document.getElementById("totalProductos").textContent = productos.length;
    document.getElementById("totalUnidades").textContent = unidades;
    document.getElementById("valorInventario").textContent =
        formatoDinero.format(valorInventario);

    if (productos.length === 0) {
        tabla.innerHTML = `
            <tr><td colspan="6" class="vacio">
                No hay productos registrados.
            </td></tr>`;
        return;
    }

    tabla.innerHTML = productos.map(producto => `
        <tr>
            <td>${Number(producto.id)}</td>
            <td><strong>${escapar(producto.nombre)}</strong></td>
            <td>${escapar(producto.descripcion)}</td>
            <td class="precio">${formatoDinero.format(Number(producto.precio))}</td>
            <td>${Number(producto.cantidad)}</td>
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

    formulario.scrollIntoView({ behavior: "smooth", block: "start" });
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

    const editando = Boolean(id);

    try {
        botonGuardar.disabled = true;
        botonGuardar.textContent = "Guardando...";

        await solicitar(editando ? `${API_URL}/${id}` : API_URL, {
            method: editando ? "PUT" : "POST",
            headers: { "Content-Type": "application/json; charset=UTF-8" },
            body: JSON.stringify(producto)
        });

        limpiarFormulario();
        await cargarProductos();
        mostrarMensaje(editando
            ? "Producto actualizado correctamente."
            : "Producto registrado correctamente.");
    } catch (error) {
        mostrarMensaje(error.message, true);
    } finally {
        botonGuardar.disabled = false;
        if (!campoId.value) {
            botonGuardar.textContent = "+ Registrar producto";
        } else {
            botonGuardar.textContent = "Guardar cambios";
        }
    }
});

tabla.addEventListener("click", async evento => {
    const boton = evento.target.closest("button[data-accion]");
    if (!boton) return;

    const id = boton.dataset.id;
    const accion = boton.dataset.accion;

    try {
        if (accion === "editar") {
            const producto = await solicitar(`${API_URL}/${id}`);
            prepararEdicion(producto);
        }

        if (accion === "eliminar") {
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

botonCancelar.addEventListener("click", limpiarFormulario);

cargarProductos();
