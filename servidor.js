const express = require('express');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const app = express();
const PORT = 3000;
const ARCHIVO_EXCEL = 'codigos_productos.xlsx';
const ARCHIVO_FAMILIAS = 'familias.txt';

function leerFamilias() {
    if (!fs.existsSync(ARCHIVO_FAMILIAS)) {
        const contenido = 'familia,codigo,nombre\nALIM,ALIM,Alimentos\nELEC,ELEC,Electrónica\nROPA,ROPA,Ropa\nHOGA,HOGA,Hogar\nDEPO,DEPO,Deportes';
        fs.writeFileSync(ARCHIVO_FAMILIAS, contenido);
    }
    const lineas = fs.readFileSync(ARCHIVO_FAMILIAS, 'utf-8').split('\n');
    const familias = [];
    for (let i = 1; i < lineas.length; i++) {
        const partes = lineas[i].split(',');
        if (partes.length >= 3 && partes[1]) {
            familias.push({ codigo: partes[1].trim(), nombre: partes[2].trim() });
        }
    }
    return familias;
}

function guardarFamilias(familias) {
    let contenido = 'familia,codigo,nombre\n';
    familias.forEach(f => {
        contenido += `${f.codigo},${f.codigo},${f.nombre}\n`;
    });
    fs.writeFileSync(ARCHIVO_FAMILIAS, contenido);
}

app.use(express.json());
app.use(express.static(__dirname));

app.get('/api/codigos', async (req, res) => {
    try {
        if (!fs.existsSync(ARCHIVO_EXCEL)) {
            const workbook = new ExcelJS.Workbook();
            workbook.addWorksheet('Códigos');
            workbook.addWorksheet('Config');
            const ws = workbook.getWorksheet('Códigos');
            ws.addRow(['Familia', 'Código', 'Nombre Producto', 'Fecha/Hora']);
            await workbook.xlsx.writeFile(ARCHIVO_EXCEL);
            
            const wsConfig = workbook.getWorksheet('Config');
            wsConfig.addRow(['familia', 'codigo', 'nombre']);
            wsConfig.addRow(['ALIM', 'ALIM', 'Alimentos']);
            wsConfig.addRow(['ELEC', 'ELEC', 'Electrónica']);
            wsConfig.addRow(['ROPA', 'ROPA', 'Ropa']);
            wsConfig.addRow(['HOGA', 'HOGA', 'Hogar']);
            wsConfig.addRow(['DEPO', 'DEPO', 'Deportes']);
            await workbook.xlsx.writeFile(ARCHIVO_EXCEL);
        }

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(ARCHIVO_EXCEL);

        const ws = workbook.getWorksheet('Códigos');
        const codigos = [];
        
        ws.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                codigos.push({
                    familia: row.getCell(1).value,
                    codigo: row.getCell(2).value,
                    producto: row.getCell(3).value,
                    fechaHora: row.getCell(4).value
                });
            }
        });

        const familias = leerFamilias();

        res.json({ codigos, familias });
    } catch (error) {
        console.error('Error leyendo Excel:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/codigos', async (req, res) => {
    try {
        const { familia, codigo, producto } = req.body;

        if (!familia || !codigo || !producto) {
            return res.status(400).json({ error: 'Faltan datos requeridos' });
        }

        const workbook = new ExcelJS.Workbook();
        
        if (fs.existsSync(ARCHIVO_EXCEL)) {
            await workbook.xlsx.readFile(ARCHIVO_EXCEL);
        } else {
            workbook.addWorksheet('Códigos');
            workbook.addWorksheet('Config');
        }

        const ws = workbook.getWorksheet('Códigos');
        
        if (ws.rowCount === 0) {
            ws.addRow(['Familia', 'Código', 'Nombre Producto', 'Fecha/Hora']);
        }

        const fecha = new Date();
        const fechaHora = fecha.toLocaleDateString() + ' ' + fecha.toLocaleTimeString();

        ws.addRow([familia, codigo, producto, fechaHora]);

        await workbook.xlsx.writeFile(ARCHIVO_EXCEL);

        res.json({ success: true, mensaje: 'Código guardado correctamente' });
    } catch (error) {
        console.error('Error guardando:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/familias', async (req, res) => {
    try {
        const { accion, codigo, nombre } = req.body;
        let familias = leerFamilias();

        if (accion === 'agregar') {
            familias.push({ codigo: codigo.toUpperCase(), nombre: nombre });
            guardarFamilias(familias);
        } else if (accion === 'eliminar') {
            familias = familias.filter(f => f.codigo !== codigo);
            guardarFamilias(familias);
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/codigos', async (req, res) => {
    try {
        const { codigo } = req.body;

        if (!codigo) {
            return res.status(400).json({ error: 'Código requerido' });
        }

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(ARCHIVO_EXCEL);

        const ws = workbook.getWorksheet('Códigos');
        const header = ['Familia', 'Código', 'Nombre Producto', 'Fecha/Hora'];
        const filasAMantener = [];

        ws.eachRow((row, rowNumber) => {
            if (rowNumber > 1 && row.getCell(2).value !== codigo) {
                filasAMantener.push([
                    row.getCell(1).value,
                    row.getCell(2).value,
                    row.getCell(3).value,
                    row.getCell(4).value
                ]);
            }
        });

        // Reconstruir la hoja desde cero
        workbook.removeWorksheet(ws.id);
        const nuevaWs = workbook.addWorksheet('Códigos');
        nuevaWs.addRow(header);
        filasAMantener.forEach(fila => nuevaWs.addRow(fila));

        await workbook.xlsx.writeFile(ARCHIVO_EXCEL);

        res.json({ success: true, mensaje: 'Código eliminado' });
    } catch (error) {
        console.error('Error eliminando:', error);
        res.status(500).json({ error: error.message });
    }
});

const server = app.listen(PORT, async () => {
    console.log(`Servidor iniciado en http://localhost:${PORT}`);
    
    const { exec } = require('child_process');
    exec(`start http://localhost:${PORT}`);
    
    const readline = require('readline');
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    rl.on('close', () => {
        server.close();
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    server.close();
    process.exit(0);
});
