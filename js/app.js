$(document).ready(function() {
    console.log("[PC COMPANY] Sesión 22: Motor de Selectores y Filtrado activo.");

    // PASO 1: Escuchamos el clic en cualquiera de los botones de filtro
    $(".btn-filtro").on("click", function() {
        
        // A. Manejo de estado visual con $(this):
        // Quitamos la clase 'activo' a todos los botones y se la ponemos solo al botón pulsado
        $(".btn-filtro").removeClass("activo");
        $(this).addClass("activo");

        // B. Leemos la categoría guardada en el atributo data-categoria del botón pulsado
        const categoriaSeleccionada = $(this).attr("data-categoria");
        console.log("-> Categoría seleccionada por el cliente:", categoriaSeleccionada);

        // C. Usamos .each() para visitar cada tarjeta de producto del catálogo
        $(".tarjeta-prod").each(function() {
            
            // Leemos la categoría propia de esta tarjeta específica con $(this)
            const categoriaDeEstaTarjeta = $(this).attr("data-categoria");

            // Si el cliente eligió 'todos', mostramos todas las tarjetas.
            // Si eligió una específica, comparamos si coincide:
            if (categoriaSeleccionada === "todos" || categoriaDeEstaTarjeta === categoriaSeleccionada) {
                $(this).fadeIn(300); // Aparece suavemente en 300 milisegundos
            } else {
                $(this).fadeOut(200); // Desaparece suavemente en 200 milisegundos
            }
        });
    });

    console.log("[INFO] Motor de filtros vinculado al catálogo dinámico.");
});

/* === SESIÓN 26: CARGA DE JSON Y GENERACIÓN DE REPORTES === */
function inicializarCatalogoJSON() {
    console.log("[JSON] Cargando base de datos data/productos.json...");

    $.getJSON("data/productos.json", function(datosJSON) {
        // getJSON ya convierte el texto recibido en objeto JavaScript.
        // stringify/parse permiten demostrar explícitamente la serialización y el parseo.
        const textoJSON = JSON.stringify(datosJSON);
        const listaProductos = JSON.parse(textoJSON);
        console.log("[JSON] Datos recibidos y parseados. Cantidad:", listaProductos.length);

        const contenedorCatalogo = $("#catalogo-productos");
        contenedorCatalogo.empty();

        let sumaCapitalTotal = 0;
        let sumaUnidadesTotal = 0;
        let componenteCritico = null;

        $.each(listaProductos, function(indice, producto) {
            sumaCapitalTotal += producto.precio * producto.stock;
            sumaUnidadesTotal += producto.stock;

            if (componenteCritico === null || producto.stock < componenteCritico.stock) {
                componenteCritico = producto;
            }

            contenedorCatalogo.append(`
                <article class="tarjeta-prod" data-categoria="${producto.categoria}">
                    <span class="badge-categoria">${producto.categoria}</span>
                    <h3 class="nombre-hardware">${producto.nombre}</h3>
                    <p class="specs-hardware">Marca oficial: ${producto.marca}</p>
                    <div class="pie-tarjeta">
                        <span class="precio-hardware">S/ ${producto.precio.toFixed(2)}</span>
                        <span class="stock-info">Stock: ${producto.stock} unidades</span>
                    </div>
                    <button class="btn-accion-rojo btn-agregar-cotizacion"
                            data-id="${producto.id}"
                            data-nombre="${producto.nombre}"
                            data-precio="${producto.precio}">
                        + Agregar a Cotización
                    </button>
                </article>
            `);
        });

        $("#kpi-modelos").text(listaProductos.length);
        $("#kpi-unidades").text(sumaUnidadesTotal + " un.");
        $("#kpi-capital").text("S/ " + sumaCapitalTotal.toLocaleString("es-PE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }));
        $("#kpi-critico").text(componenteCritico.nombre + " (" + componenteCritico.stock + " un.)");
        console.log("[JSON] Tablero administrativo actualizado.");
    }).fail(function() {
        console.error("[JSON] Error al leer data/productos.json. Verifique la ruta y la sintaxis.");
        $("#catalogo-productos").html(
            '<p class="specs-hardware">No fue posible cargar el catálogo JSON.</p>'
        );
    });
}

inicializarCatalogoJSON();

/* === ARCHIVO: js/app.js (Lógica completa de eventos y cálculo) === */
// Arreglo en memoria RAM para almacenar la lista de componentes elegidos:
let listaCotizacion = [];

$(document).ready(function() {
    console.log("[PC COMPANY] Sesión 23: Módulo de Eventos y Carrito inicializado.");

    // 1. EVENTO: Abrir el carrito al hacer clic en el botón superior
    $("#btn-cotizador-top").on("click", function() {
        $("#panel-carrito").addClass("activo");
    });

    // 2. EVENTO: Cerrar el carrito con el botón de cruz (✕)
    $("#btn-cerrar-carrito").on("click", function() {
        $("#panel-carrito").removeClass("activo");
    });

    $("#btn-finalizar-pedido").on("click", function() {
        if (listaCotizacion.length === 0) {
            alert("Agregue componentes a su cotización antes de confirmar la orden.");
            return;
        }

        $("#modal-orden").fadeIn(200);
    });

    $("#btn-cancelar-modal").on("click", function() {
        $("#modal-orden").fadeOut(200);
    });

    // 3. EVENTO DELEGADO: Agregar producto a la cotización
    $(document).on("click", ".btn-agregar-cotizacion", function() {
        // Leemos los atributos data del botón presionado
        const idProd = $(this).attr("data-id");
        const nombreProd = $(this).attr("data-nombre");
        const precioProd = parseFloat($(this).attr("data-precio"));

        // Verificamos si este producto ya estaba en el carrito
        const productoExistente = listaCotizacion.find(item => item.id === idProd);

        if (productoExistente) {
            // Si ya existe, solo incrementamos su cantidad
            productoExistente.cantidad++;
        } else {
            // Si es nuevo, lo agregamos al arreglo
            listaCotizacion.push({
                id: idProd,
                nombre: nombreProd,
                precio: precioProd,
                cantidad: 1
            });
        }

        // Actualizamos la vista del carrito y lo abrimos automáticamente para dar respuesta visual
        actualizarPantallaCarrito();
        $("#panel-carrito").addClass("activo");
        console.log("-> Producto agregado a la cotización:", nombreProd);
    });

    // 4. FUNCIÓN MATEMÁTICA: Recalcular Subtotal, IGV y Gran Total
    function actualizarPantallaCarrito() {
        const contenedorLista = $("#lista-carrito-items");
        contenedorLista.empty(); // Limpiamos la lista previa

        if (listaCotizacion.length === 0) {
            contenedorLista.html('<li class="carrito-vacio">No hay componentes en su cotización.</li>');
            $("#lbl-subtotal").text("S/ 0.00");
            $("#lbl-igv").text("S/ 0.00");
            $("#lbl-total").text("S/ 0.00");
            $("#contador-articulos").text("0");
            return;
        }

        let montoSubtotal = 0;
        let totalUnidades = 0;

        // Recorremos cada componente del arreglo con $.each
        $.each(listaCotizacion, function(indice, item) {
            const costoPorItem = item.precio * item.cantidad;
            montoSubtotal += costoPorItem;
            totalUnidades += item.cantidad;

            // Inyectamos el elemento visual en la lista
            contenedorLista.append(`
                <li class="item-carrito">
                    <div class="item-info">
                        <strong>${item.nombre}</strong>
                        <span>S/ ${item.precio.toFixed(2)} x ${item.cantidad} un.</span>
                    </div>
                    <span class="item-subtotal">S/ ${costoPorItem.toFixed(2)}</span>
                </li>
            `);
        });

        // Cálculo de impuestos oficiales peruanos (18% de IGV)
        const montoIgv = montoSubtotal * 0.18;
        const granTotal = montoSubtotal + montoIgv;

        // Escribimos los montos en la interfaz formateados a 2 decimales
        $("#lbl-subtotal").text("S/ " + montoSubtotal.toFixed(2));
        $("#lbl-igv").text("S/ " + montoIgv.toFixed(2));
        $("#lbl-total").text("S/ " + granTotal.toFixed(2));
        $("#contador-articulos").text(totalUnidades);
    }
});

// Funcion lectura de archivo XML mediante Ajax con jQuery

$("#btn-cargar-xml").on("click", function() {
    console.log("[Ajax] Solicitando Archivo data/garantias.xml");

    $.ajax({
        type: "GET",
        url: "data/garantias.xml", 
        dataType: "xml",
        success: function(xml) {
            console.log("[Ajax] Archivo XML recibido correctamente.");
            const cuerpoTabla = $("#tabla-garantias tbody");
            cuerpoTabla.empty();

            $(xml).find("item").each(function() {
                const comp = $(this).find("componente").text();
                const meses = $(this).find("meses").text();
                const cob = $(this).find("cobertura").text();

                cuerpoTabla.append(`
                    <tr>
                        <td><strong>${comp}</strong></td>
                        <td>${meses}</td>
                        <td><strong>${cob}</strong></td>
                    </tr>
                `);
            });

            // Mostrar la tabla en pantalla
            $("#tabla-garantias").fadeIn(400);
            
            // CORRECCIÓN: Se cambió "disable" por "disabled"
            $("#btn-cargar-xml").text("Garantias actualizadas").prop("disabled", true);
        },
        
        error: function(xhr, status, error) {
            console.error("[Ajax] Error al cargar el archivo XML.", error);
            alert("No se pudo leer el archivo XML. Verifica que exista en la ruta 'data/garantias.xml'");
        }
    });
});

// ENVÍO DE FORMULARIO CON LAS 4 FASES DE AJAX
$("#form-pedido-cliente").on("submit", function(e) {
    e.preventDefault(); // Evitamos que la página se recargue

    // Serializamos todos los campos del formulario en un paquete de texto:
    const datosSerializados = $(this).serialize();
    console.log("[Ajax] Paquete de datos del cliente preparado:", datosSerializados);

    $.ajax({
        type: "POST",
        url: "https://httpbin.org/post", // Servidor público de eco que responde exitosamente
        data: datosSerializados,
        beforeSend: function() {
            // FASE 1: Se ejecuta antes de salir. Mostramos animación y bloqueamos botón
            console.log("[Ajax Fase 1: beforeSend] Iniciando conexión segura...");
            $("#loader-orden").show();
            $("#btn-enviar-orden").prop("disabled", true).text("Transmitiendo...");
        },
        success: function(respuestaServidor) {
            // FASE 2: Se ejecuta al recibir respuesta exitosa (HTTP 200)
            console.log("[Ajax Fase 2: success] El servidor confirmó la recepción:", respuestaServidor);
            alert("¡Orden de compra recibida con éxito en PC COMPANY! Código de orden: PCC-" + Math.floor(Math.random() * 90000 + 10000));

            // Cerramos modal, limpiamos formulario y vaciamos el carrito
            $("#modal-orden").fadeOut(200);
            $("#form-pedido-cliente")[0].reset();
            listaCotizacion = [];
            $("#lista-carrito-items").html('<li class="carrito-vacio">No hay componentes en su cotización.</li>');
            $("#lbl-subtotal").text("S/ 0.00");
            $("#lbl-igv").text("S/ 0.00");
            $("#lbl-total").text("S/ 0.00");
            $("#contador-articulos").text("0");
            $("#panel-carrito").removeClass("activo");
        },
        error: function(xhr, status, error) {
            // FASE 3: Se ejecuta si la conexión falló
            console.error("[Ajax Fase 3: error] Código de fallo HTTP " + xhr.status + ":", error);
            alert("Hubo un problema de conexión al registrar la orden. Por favor intente nuevamente.");
        },
        complete: function() {
            // FASE 4: Se ejecuta SIEMPRE al final de todo
            console.log("[Ajax Fase 4: complete] Ciclo de vida asíncrono finalizado.");
            $("#loader-orden").hide();
            $("#btn-enviar-orden").prop("disabled", false).text("Confirmar y Emitir");
        }
    });
});
