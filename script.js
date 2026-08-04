let historial = [];
let familias = [];
let familiaSeleccionada = '';
let productoPendiente = null;
let familiaPendiente = null;

async function cargarDatos() {
    try {
        const response = await fetch('/api/codigos');
        const data = await response.json();

        familias = data.familias || [];
        historial = data.codigos || [];

        actualizarListaFamilias();
        actualizarTabla();

        document.getElementById('btnGenerar').disabled = false;
    } catch (error) {
        console.error('Error cargando datos:', error);
        showNotification('Error al cargar datos', true);
    }
}

function abrirModalFamilia() {
    document.getElementById('modalFamilia').classList.add('show');
    actualizarListaFamilias();
}

function cerrarModalFamilia() {
    document.getElementById('modalFamilia').classList.remove('show');
}

function seleccionarFamilia(codigo, nombre) {
    familiaSeleccionada = codigo;
    document.getElementById('familia').value = codigo;
    document.getElementById('familiaMostrada').value = `${codigo} - ${nombre}`;
    document.getElementById('familiaActual').textContent = `${codigo} - ${nombre}`;
    cerrarModalFamilia();
}

function cerrarModalRepetido() {
    document.getElementById('modalRepetidoMismaFamilia').classList.remove('show');
}

function cerrarModalDiferenteFamilia() {
    document.getElementById('modalRepetidoDiferenteFamilia').classList.remove('show');
    productoPendiente = null;
    familiaPendiente = null;
}

function confirmarDiferenteFamilia() {
    if (productoPendiente && familiaPendiente) {
        const producto = productoPendiente;
        const familia = familiaPendiente;

        document.getElementById('modalRepetidoDiferenteFamilia').classList.remove('show');
        productoPendiente = null;
        familiaPendiente = null;

        generarCodigo(true, producto, familia);
    } else {
        document.getElementById('modalRepetidoDiferenteFamilia').classList.remove('show');
    }
}

function obtenerNombreFamilia(codigo) {
    const fam = familias.find(f => f.codigo === codigo);
    return fam ? fam.nombre : codigo;
}

function mostrarModalRepetidoMismaFamilia(producto, registro) {
    const nombreFamilia = obtenerNombreFamilia(registro.familia);
    const mensaje = `El producto "${producto}" ya existe en la familia ${nombreFamilia}`;
    const info = `#${registro.numero} | Familia: ${nombreFamilia} | Producto: ${registro.producto}`;

    document.getElementById('mensajeRepetidoMismaFamilia').textContent = mensaje;
    document.getElementById('infoRepetidoMismaFamilia').textContent = info;
    document.getElementById('modalRepetidoMismaFamilia').classList.add('show');
}

function mostrarModalRepetidoDiferenteFamilia(producto, nuevaFamilia, registro) {
    const mensaje = `El producto "${producto}" ya existe en ${registro.familia}. ¿Desea agregarlo en ${nuevaFamilia}?`;
    const info = `#${registro.numero} | Familia: ${registro.familia} | Producto: ${registro.producto}`;

    document.getElementById('mensajeRepetidoDiferenteFamilia').textContent = mensaje;
    document.getElementById('infoRepetidoDiferenteFamilia').textContent = info;
    productoPendiente = producto;
    familiaPendiente = nuevaFamilia;
    document.getElementById('modalRepetidoDiferenteFamilia').classList.add('show');
}

function actualizarListaFamilias() {
    const container = document.getElementById('listaFamilias');

    if (familias.length === 0) {
        container.innerHTML = '<p>No hay familias configuradas</p>';
        return;
    }

    container.innerHTML = familias.map(f => `
        <div class="familia-item ${familiaSeleccionada === f.codigo ? 'selected' : ''}"
            onclick="seleccionarFamilia('${f.codigo}', '${f.nombre}')">
            <span>${f.codigo} - ${f.nombre}</span>
            <button class="btn btn-danger btn-small" onclick="event.stopPropagation(); eliminarFamilia('${f.codigo}')">Eliminar</button>
        </div>
    `).join('');

    if (familiaSeleccionada) {
        const fam = familias.find(f => f.codigo === familiaSeleccionada);
        if (fam) {
            document.getElementById('familiaActual').textContent = `${fam.codigo} - ${fam.nombre}`;
        }
    }
}

function buscarProductos() {
    const texto = document.getElementById('buscador').value.toLowerCase().trim();
    actualizarTabla(texto);
}

function actualizarTabla(busqueda = '') {
    const tbody = document.getElementById('historialBody');
    const emptyMessage = document.getElementById('emptyMessage');
    const historyList = document.getElementById('historyList');
    const loading = document.getElementById('loading');
    const stats = document.getElementById('stats');

    loading.style.display = 'none';

    let historialFiltrado = historial;
    if (busqueda) {
        historialFiltrado = historial.filter(h =>
            h.producto.toLowerCase().includes(busqueda) ||
            h.familia.toLowerCase().includes(busqueda) ||
            h.codigo.toLowerCase().includes(busqueda)
        );
    }

    stats.textContent = `Total: ${historial.length} códigos`;

    if (historialFiltrado.length === 0) {
        tbody.innerHTML = '';
        historyList.style.display = 'block';
        emptyMessage.style.display = 'block';
        return;
    }

    emptyMessage.style.display = 'none';
    historyList.style.display = 'block';

    const historialOrdenado = [...historialFiltrado].reverse();
    tbody.innerHTML = historialOrdenado.map((reg, index) => `
        <tr>
            <td>${historialFiltrado.length - index}</td>
            <td>${reg.familia}</td>
            <td class="code-cell">${reg.codigo}</td>
            <td>${reg.producto}</td>
            <td>${reg.fechaHora}</td>
            <td>
                <button class="btn btn-danger btn-small" onclick="eliminarCodigo('${reg.codigo}', ${historialFiltrado.length - index})">Eliminar</button>
            </td>
        </tr>
    `).join('');
}

function generarCodigoAleatorio(familia) {
    const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const longitudFamilia = familia.length;
    const longitudAleatoria = 9 - longitudFamilia;

    let codigo = '';
    for (let i = 0; i < longitudAleatoria; i++) {
        codigo += letras.charAt(Math.floor(Math.random() * letras.length));
    }
    return familia + codigo;
}

function obtenerCodigoUnico(familia) {
    const codigosExistentes = historial.map(h => h.codigo);
    let codigo;
    let intentos = 0;
    const maxIntentos = 100;

    do {
        codigo = generarCodigoAleatorio(familia);
        intentos++;
    } while (codigosExistentes.includes(codigo) && intentos < maxIntentos);

    if (intentos >= maxIntentos) {
        return null;
    }

    return codigo;
}

function buscarProductoExistente(producto, familia) {
    const productoLower = producto.toLowerCase();

    for (let i = 0; i < historial.length; i++) {
        if (historial[i].producto.toLowerCase() === productoLower) {
            return {
                encontrado: true,
                mismoFamilia: historial[i].familia === familia,
                registro: {
                    ...historial[i],
                    numero: i + 1
                }
            };
        }
    }

    return { encontrado: false };
}

async function generarCodigo(confirmarDuplicado = false, productoForzado = null, familiaForzada = null) {
    const familiaInput = familiaForzada || document.getElementById('familia').value;
    const productoTextarea = productoForzado || document.getElementById('producto').value;
    const productos = productoTextarea.split('\n').map(p => p.trim()).filter(p => p.length > 0);
    const alert = document.getElementById('alert');
    const alertInfo = document.getElementById('alertInfo');

    alert.style.display = 'none';
    alertInfo.style.display = 'none';

    if (!familiaInput) {
        alert.textContent = 'Selecciona una familia';
        alert.style.display = 'block';
        return;
    }

    if (productos.length === 0) {
        alert.textContent = 'Ingresa al menos un producto';
        alert.style.display = 'block';
        return;
    }

    if (!confirmarDuplicado) {
        for (const productoInput of productos) {
            const resultado = buscarProductoExistente(productoInput, familiaInput);

            if (resultado.encontrado && resultado.mismoFamilia) {
                mostrarModalRepetidoMismaFamilia(productoInput, resultado.registro);
                return;
            }

            if (resultado.encontrado && !resultado.mismoFamilia) {
                mostrarModalRepetidoDiferenteFamilia(productoInput, familiaInput, resultado.registro);
                return;
            }
        }
    }

    const codigosGenerados = [];

    for (const productoInput of productos) {
        const codigo = obtenerCodigoUnico(familiaInput);

        if (!codigo) {
            showNotification('No se pudo generar un código único', true);
            return;
        }

        try {
            const response = await fetch('/api/codigos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ familia: familiaInput, codigo, producto: productoInput })
            });

            const result = await response.json();

            if (result.success) {
                codigosGenerados.push({ codigo, producto: productoInput });
            } else {
                showNotification(result.error || 'Error al guardar', true);
                return;
            }
        } catch (error) {
            showNotification('Error de conexión', true);
            return;
        }
    }

    await cargarDatos();

    if (codigosGenerados.length === 1) {
        document.getElementById('codigoGenerado').textContent = codigosGenerados[0].codigo;
        document.getElementById('preview').style.display = 'block';
    } else {
        mostrarMultiplesCodigos(codigosGenerados);
    }

    document.getElementById('producto').value = '';
    showNotification(`${codigosGenerados.length} códigos generados y guardados`);
}

function mostrarMultiplesCodigos(codigos) {
    const preview = document.getElementById('preview');
    const codigoGenerado = document.getElementById('codigoGenerado');

    let html = '<div class="multiples-codigos">';
    html += '<h3>CÓDIGOS GENERADOS</h3>';
    html += '<div class="codigos-lista">';
    codigos.forEach(item => {
        html += `<div class="codigo-item">
            <span class="codigo-valor">${item.codigo}</span>
            <span class="codigo-producto">${item.producto}</span>
        </div>`;
    });
    html += '</div></div>';

    codigoGenerado.innerHTML = html;
    preview.style.display = 'block';
}

async function agregarFamilia() {
    const codigo = document.getElementById('nuevaFamiliaCodigo').value.trim().toUpperCase();
    const nombre = document.getElementById('nuevaFamiliaNombre').value.trim();

    if (!codigo || !nombre) {
        showNotification('Ingresa código y nombre', true);
        return;
    }

    if (codigo.length > 6) {
        showNotification('El código máximo 6 caracteres', true);
        return;
    }

    try {
        const response = await fetch('/api/familias', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accion: 'agregar', codigo, nombre })
        });

        const result = await response.json();

        if (result.success) {
            document.getElementById('nuevaFamiliaCodigo').value = '';
            document.getElementById('nuevaFamiliaNombre').value = '';
            await cargarDatos();
            actualizarListaFamilias();
            showNotification('Familia agregada');
        }
    } catch (error) {
        showNotification('Error al agregar familia', true);
    }
}

async function eliminarFamilia(codigo) {
    if (!confirm(`¿Eliminar familia ${codigo}?`)) {
        return;
    }

    try {
        const response = await fetch('/api/familias', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accion: 'eliminar', codigo })
        });

        const result = await response.json();

        if (result.success) {
            if (familiaSeleccionada === codigo) {
                familiaSeleccionada = '';
                document.getElementById('familia').value = '';
                document.getElementById('familiaMostrada').value = '';
            }
            await cargarDatos();
            actualizarListaFamilias();
            showNotification('Familia eliminada');
        }
    } catch (error) {
        showNotification('Error al eliminar familia', true);
    }
}

async function eliminarCodigo(codigo, numero) {
    if (!confirm(`¿Eliminar el código #${numero} (${codigo})?`)) {
        return;
    }

    try {
        const response = await fetch('/api/codigos', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ codigo })
        });

        const result = await response.json();

        if (result.success) {
            await cargarDatos();
            document.getElementById('buscador').value = '';
            showNotification('Código eliminado');
        } else {
            showNotification(result.error || 'Error al eliminar', true);
        }
    } catch (error) {
        showNotification('Error de conexión', true);
    }
}

function showNotification(mensaje, esError = false, esAdvertencia = false) {
    const notification = document.getElementById('notification');
    const content = document.getElementById('notificationContent');
    const buttons = document.getElementById('notificationButtons');

    content.textContent = mensaje;
    buttons.innerHTML = '';

    notification.className = 'notification show';
    if (esError) {
        notification.classList.add('error');
    } else if (esAdvertencia) {
        notification.classList.add('warning');
    }

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

cargarDatos();
