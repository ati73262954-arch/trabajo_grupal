let listaCotizacion = [];

$(document).ready(function() {
    console.log("[PC COMPANY] Sistema Comercial inicializado.");

    // =========================================================================
    // SESIÓN 26: CARGA DINÁMICA DEL CATÁLOGO DESDE JSON Y CÁLCULO DE KPIS
    // =========================================================================
    function inicializarCatalogoJSON() {
        console.log("[Ajax JSON] Solicitando archivo data/productos.json...");

        $.getJSON("data/productos.json", function(datosJSON) {
            // Demostración explícita de serialización y parseo JSON
            const textoJSON = JSON.stringify(datosJSON);
            const listaProductos = JSON.parse(textoJSON);
            console.log("[Ajax JSON] Productos parseados correctamente:", listaProductos.length);

            const contenedorCatalogo = $("#catalogo-productos");
            contenedorCatalogo.empty();

            let sumaCapitalTotal = 0;
            let sumaUnidadesTotal = 0;
            let componenteCritico = null;

            $.each(listaProductos, function(indice, prod) {
                sumaCapitalTotal += prod.precio * prod.stock;
                sumaUnidadesTotal += prod.stock;

                if (componenteCritico === null || prod.stock < componenteCritico.stock) {
                    componenteCritico = prod;
                }

                contenedorCatalogo.append(`
                    <article class="tarjeta-prod" data-categoria="${prod.categoria}">
                        <span class="badge-categoria">${prod.etiqueta} | ${prod.marca}</span>
                        <h3 class="nombre-hardware">${prod.nombre}</h3>
                        <p class="specs-hardware">${prod.specs}</p>
                        <div class="pie-tarjeta">
                            <span class="precio-hardware">S/ ${prod.precio.toLocaleString("es-PE")}</span>
                            <span class="stock-info">Stock: ${prod.stock} unidades</span>
                        </div>
                        <button class="btn-accion-rojo btn-agregar-cotizacion"
                                data-id="${prod.id}"
                                data-nombre="${prod.nombre}"
                                data-precio="${prod.precio.toFixed(2)}">
                            + Agregar a Cotización
                        </button>
                    </article>
                `);
            });

            // Actualizamos el Tablero Administrativo de Reportes
            $("#kpi-modelos").text(listaProductos.length);
            $("#kpi-unidades").text(sumaUnidadesTotal + " un.");
            $("#kpi-capital").text("S/ " + sumaCapitalTotal.toLocaleString("es-PE", { minimumFractionDigits: 2 }));

            if (componenteCritico) {
                $("#kpi-critico").text(`${componenteCritico.nombre} (${componenteCritico.stock} un.)`);
            }

            console.log("[Tablero KPI] Inventario valorizado en S/ " + sumaCapitalTotal.toFixed(2));
        }).fail(function(jqxhr, textStatus, error) {
            console.error("[Ajax JSON] Error al cargar data/productos.json:", textStatus, error);
            $("#catalogo-productos").html('<p style="color:#E50914; font-weight:bold;">No se pudo cargar el catálogo JSON. Verifica que uses un servidor (Live Server o InfinityFree).</p>');
        });
    }

    // Ejecutamos la carga JSON al iniciar la web
    inicializarCatalogoJSON();

    // =========================================================================
    // SESIÓN 22: MOTOR DE SELECTORES Y FILTRADO DE CATEGORÍAS
    // =========================================================================
    $(".btn-filtro").on("click", function() {
        $(".btn-filtro").removeClass("activo");
        $(this).addClass("activo");

        const categoriaSeleccionada = $(this).attr("data-categoria");
        console.log("-> Categoría seleccionada:", categoriaSeleccionada);

        $(".tarjeta-prod").each(function() {
            const categoriaDeEstaTarjeta = $(this).attr("data-categoria");
            if (categoriaSeleccionada === "todos" || categoriaDeEstaTarjeta === categoriaSeleccionada) {
                $(this).fadeIn(300);
            } else {
                $(this).fadeOut(200);
            }
        });
    });

    // =========================================================================
    // SESIÓN 23: CARRITO DE COTIZACIONES Y CÁLCULO DE IGV (18%)
    // =========================================================================
    $("#btn-cotizador-top").on("click", function() {
        $("#panel-carrito").addClass("activo");
    });

    $("#btn-cerrar-carrito").on("click", function() {
        $("#panel-carrito").removeClass("activo");
    });

    $(document).on("click", ".btn-agregar-cotizacion", function() {
        const idProd = $(this).attr("data-id");
        const nombreProd = $(this).attr("data-nombre");
        const precioProd = parseFloat($(this).attr("data-precio"));

        const productoExistente = listaCotizacion.find(item => item.id === idProd);

        if (productoExistente) {
            productoExistente.cantidad++;
        } else {
            listaCotizacion.push({
                id: idProd,
                nombre: nombreProd,
                precio: precioProd,
                cantidad: 1
            });
        }

        actualizarPantallaCarrito();
        $("#panel-carrito").addClass("activo");
        console.log("-> Producto agregado a la cotización:", nombreProd);
    });

    function actualizarPantallaCarrito() {
        const contenedorLista = $("#lista-carrito-items");
        contenedorLista.empty();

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

        $.each(listaCotizacion, function(indice, item) {
            const costoPorItem = item.precio * item.cantidad;
            montoSubtotal += costoPorItem;
            totalUnidades += item.cantidad;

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

        const montoIgv = montoSubtotal * 0.18;
        const granTotal = montoSubtotal + montoIgv;

        $("#lbl-subtotal").text("S/ " + montoSubtotal.toFixed(2));
        $("#lbl-igv").text("S/ " + montoIgv.toFixed(2));
        $("#lbl-total").text("S/ " + granTotal.toFixed(2));
        $("#contador-articulos").text(totalUnidades);
    }

    // =========================================================================
    // SESIÓN 24: LECTURA DE GARANTÍAS XML MEDIANTE AJAX (GET)
    // =========================================================================
    $("#btn-cargar-xml").on("click", function() {
        console.log("[Ajax XML] Solicitando data/garantias.xml...");

        $.ajax({
            type: "GET",
            url: "data/garantias.xml",
            dataType: "xml",
            success: function(xml) {
                console.log("[Ajax XML] Archivo XML recibido correctamente.");
                const cuerpoTabla = $("#tabla-garantias tbody");
                cuerpoTabla.empty();

                $(xml).find("item").each(function() {
                    const comp = $(this).find("componente").text();
                    const meses = $(this).find("meses").text();
                    const cob = $(this).find("cobertura").text();

                    cuerpoTabla.append(`
                        <tr>
                            <td><strong>${comp}</strong></td>
                            <td>${meses} meses</td>
                            <td>${cob}</td>
                        </tr>
                    `);
                });

                $("#tabla-garantias").fadeIn(400);
                $("#btn-cargar-xml").text("Garantías actualizadas").prop("disabled", true);
            },
            error: function(xhr, status, error) {
                console.error("[Ajax XML] Error al cargar XML:", error);
                alert("No se pudo leer data/garantias.xml.");
            }
        });
    });

    // =========================================================================
    // SESIÓN 25: MODAL DE ORDEN Y ENVÍO CON LAS 4 FASES DE AJAX (POST)
    // =========================================================================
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

    $("#form-pedido-cliente").on("submit", function(e) {
        e.preventDefault();

        const datosSerializados = $(this).serialize();
        console.log("[Ajax] Paquete de datos serializados:", datosSerializados);

        $.ajax({
            type: "POST",
            url: "https://httpbin.org/post",
            data: datosSerializados,
            beforeSend: function() {
                console.log("[Ajax Fase 1: beforeSend] Iniciando conexión segura...");
                $("#loader-orden").show();
                $("#btn-enviar-orden").prop("disabled", true).text("Transmitiendo...");
            },
            success: function(respuestaServidor) {
                console.log("[Ajax Fase 2: success] Recepción confirmada:", respuestaServidor);
                alert("¡Orden de compra recibida con éxito en PC COMPANY! Código: PCC-" + Math.floor(Math.random() * 90000 + 10000));

                $("#modal-orden").fadeOut(200);
                $("#form-pedido-cliente")[0].reset();
                listaCotizacion = [];
                actualizarPantallaCarrito();
                $("#panel-carrito").removeClass("activo");
            },
            error: function(xhr, status, error) {
                console.error("[Ajax Fase 3: error] Código HTTP " + xhr.status + ":", error);
                alert("Hubo un problema de conexión al registrar la orden. Intente nuevamente.");
            },
            complete: function() {
                console.log("[Ajax Fase 4: complete] Ciclo de vida asíncrono finalizado.");
                $("#loader-orden").hide();
                $("#btn-enviar-orden").prop("disabled", false).text("Confirmar y Emitir");
            }
        });
    });
});
