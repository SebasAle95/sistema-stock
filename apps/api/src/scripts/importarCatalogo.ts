/**
 * REEMPLAZA el catálogo con un Excel de stock (columnas MARCA, PRENDA, DESCRIPCION, COLOR, TALLE,
 * CANTIDAD, EFECTIVO, LISTA). Pensado para dejar la base lista antes de empezar a usar el sistema.
 *
 *   npm run bella -- catalogo:importar "C:\ruta\STOCK.xlsx"                       → solo muestra qué haría
 *   npm run bella -- catalogo:importar "C:\ruta\STOCK.xlsx" confirmar usuario=sebao
 *
 * Con "confirmar": guarda un respaldo JSON junto al Excel y, en una sola transacción, BORRA
 * productos, modelos, categorías, ventas, cajas y movimientos de stock y de caja, y carga el Excel.
 * Los usuarios no se tocan. El stock inicial queda registrado a nombre de "usuario".
 *
 * Reglas:
 * - Modelo = MARCA + PRENDA + DESCRIPCIÓN, sin importar mayúsculas ni plurales ("PINZA" = "PINZAS").
 *   Se llama "PRENDA - DESCRIPCIÓN"; cada combinación, "PRENDA - DESCRIPCIÓN · COLOR · TALLE".
 * - Categoría = MARCA ("SIN MARCA" si falta).
 * - Precio de lista = LISTA; si LISTA está vacía, EFECTIVO es el precio único.
 *   Precio en efectivo = EFECTIVO, solo si es menor que el de lista.
 * - Una fila sin ningún precio no se carga (se informa).
 * - Sin talle ni color: producto suelto. Filas repetidas (mismo modelo, color y talle): se suman.
 * - Todos los productos reciben un código interno (EAN-13 con 21) para la etiqueta.
 */
import '../config/env';
import { nombreVariante, normalizarParaBusqueda } from '@stock/shared';
import { eq, sql } from 'drizzle-orm';
import ExcelJS from 'exceljs';
import fs from 'node:fs';
import path from 'node:path';
import { cerrarConexion, obtenerDb } from '../db/client';
import {
  cajas,
  categorias,
  modelos,
  movimientosCaja,
  movimientosStock,
  productos,
  usuarios,
  ventaItems,
  ventas,
} from '../db/schema';
import { generarCodigosInternos } from '../modules/productos/codigosInternos';

const COLUMNAS = ['MARCA', 'PRENDA', 'DESCRIPCION', 'COLOR', 'TALLE', 'CANTIDAD', 'EFECTIVO', 'LISTA'] as const;

interface Fila {
  fila: number;
  marca: string;
  prenda: string;
  descripcion: string;
  color: string | null;
  talle: string | null;
  cantidad: number;
  lista: number;
  efectivo: number | null;
}

interface Articulo {
  color: string | null;
  talle: string | null;
  cantidad: number;
  lista: number;
  efectivo: number | null;
  filas: number[];
}

interface Grupo {
  marca: string;
  nombre: string;
  articulos: Map<string, Articulo>;
}

const limpiar = (texto: string) => texto.trim().replace(/\s+/g, ' ');
/** Para agrupar: mayúsculas, sin acentos y sin la "S" final de cada palabra ("PINZAS" → "PINZA"). */
const claveDe = (texto: string) =>
  normalizarParaBusqueda(texto)
    .toUpperCase()
    .split(' ')
    .map((p) => (p.length > 3 ? p.replace(/S$/, '') : p))
    .join(' ');

function valorDeCelda(celda: ExcelJS.Cell): string | number {
  const v = celda.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'number' || typeof v === 'string') return v;
  if (typeof v === 'object' && 'result' in v) return (v.result as string | number | undefined) ?? '';
  if (typeof v === 'object' && 'richText' in v) return v.richText.map((t) => t.text).join('');
  return String(v);
}

function numero(valor: string | number): number {
  if (typeof valor === 'number') return valor;
  const limpio = valor.replace(/[$\s.]/g, '').replace(',', '.');
  return limpio === '' ? 0 : Number(limpio);
}

async function leerExcel(ruta: string): Promise<Fila[]> {
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.readFile(ruta);
  const hoja = libro.worksheets[0];
  if (!hoja) throw new Error('El Excel no tiene hojas');
  const encabezados = (hoja.getRow(1).values as unknown[]).map((v) => limpiar(String(v ?? '')).toUpperCase());
  const columna = Object.fromEntries(COLUMNAS.map((c) => [c, encabezados.indexOf(c)])) as Record<(typeof COLUMNAS)[number], number>;
  const faltan = COLUMNAS.filter((c) => columna[c] < 1);
  if (faltan.length > 0) throw new Error(`Al Excel le faltan las columnas: ${faltan.join(', ')}`);

  const filas: Fila[] = [];
  hoja.eachRow((fila, i) => {
    if (i === 1) return;
    const texto = (c: (typeof COLUMNAS)[number]) => limpiar(String(valorDeCelda(fila.getCell(columna[c]))));
    const r = {
      fila: i,
      marca: texto('MARCA').toUpperCase(),
      prenda: texto('PRENDA'),
      descripcion: texto('DESCRIPCION'),
      color: texto('COLOR') || null,
      talle: texto('TALLE').toUpperCase() || null,
      cantidad: numero(valorDeCelda(fila.getCell(columna.CANTIDAD))),
      lista: numero(valorDeCelda(fila.getCell(columna.LISTA))),
      efectivo: numero(valorDeCelda(fila.getCell(columna.EFECTIVO))) || null,
    };
    if (!r.marca && !r.prenda && !r.descripcion && !r.color && !r.talle) return;
    filas.push(r);
  });
  return filas;
}

/** Arma modelos y productos sueltos a partir de las filas, con lo que no se puede cargar aparte. */
function armar(filas: Fila[]) {
  const grupos = new Map<string, Grupo>();
  const sueltos = new Map<string, Grupo>();
  const descartadas: string[] = [];
  const avisos: string[] = [];

  for (const r of filas) {
    if (!Number.isInteger(r.cantidad) || r.cantidad < 0) {
      descartadas.push(`fila ${r.fila}: cantidad inválida (${r.cantidad})`);
      continue;
    }
    let lista = r.lista > 0 ? r.lista : (r.efectivo ?? 0);
    let efectivo = r.lista > 0 && r.efectivo !== null && r.efectivo < r.lista ? r.efectivo : null;
    if (!(lista > 0)) {
      descartadas.push(
        `fila ${r.fila}: ${[r.marca, r.prenda, r.descripcion, r.color, r.talle].filter(Boolean).join(' / ')} · sin precio`,
      );
      continue;
    }
    lista = Math.round(lista * 100) / 100;
    efectivo = efectivo === null ? null : Math.round(efectivo * 100) / 100;

    const nombre = [r.prenda, r.descripcion].filter(Boolean).join(' - ') || 'SIN NOMBRE';
    const marca = r.marca || 'SIN MARCA';
    const esSuelto = !r.color && !r.talle;
    const destino = esSuelto ? sueltos : grupos;
    const clave = [marca, r.prenda, r.descripcion].map(claveDe).join('|');
    let grupo = destino.get(clave);
    if (!grupo) {
      grupo = { marca, nombre, articulos: new Map() };
      destino.set(clave, grupo);
    } else if (grupo.nombre !== nombre && !avisos.some((a) => a.includes(nombre))) {
      avisos.push(`"${nombre}" (fila ${r.fila}) se unió con "${grupo.nombre}"`);
    }
    const claveArticulo = `${(r.color ?? '').toUpperCase()}|${r.talle ?? ''}`;
    const existente = grupo.articulos.get(claveArticulo);
    if (existente) {
      existente.cantidad += r.cantidad;
      existente.filas.push(r.fila);
    } else {
      grupo.articulos.set(claveArticulo, { color: r.color, talle: r.talle, cantidad: r.cantidad, lista, efectivo, filas: [r.fila] });
    }
  }
  return { grupos: [...grupos.values()], sueltos: [...sueltos.values()], descartadas, avisos };
}

/** El precio más repetido del modelo es el del modelo; las combinaciones con otro precio guardan el suyo. */
function precioDelModelo(articulos: Articulo[]) {
  const veces = new Map<string, { lista: number; efectivo: number | null; n: number }>();
  for (const a of articulos) {
    const clave = `${a.lista}|${a.efectivo}`;
    const actual = veces.get(clave) ?? { lista: a.lista, efectivo: a.efectivo, n: 0 };
    actual.n += 1;
    veces.set(clave, actual);
  }
  return [...veces.values()].sort((a, b) => b.n - a.n)[0]!;
}

async function main() {
  const [ruta, ...opciones] = process.argv.slice(2);
  const confirmar = opciones.includes('confirmar');
  const nombreUsuario = opciones.find((o) => o.startsWith('usuario='))?.slice('usuario='.length);
  if (!ruta || !fs.existsSync(ruta)) throw new Error('Indicá la ruta del Excel (entre comillas si tiene espacios).');

  const filas = await leerExcel(ruta);
  const { grupos, sueltos, descartadas, avisos } = armar(filas);
  const combinaciones = grupos.reduce((n, g) => n + g.articulos.size, 0);
  const todos = [...grupos, ...sueltos].flatMap((g) => [...g.articulos.values()]);
  const unidades = todos.reduce((n, a) => n + a.cantidad, 0);
  const marcas = new Set([...grupos, ...sueltos].map((g) => g.marca));

  console.log(`\n📄 ${path.basename(ruta)}: ${filas.length} filas`);
  console.log(`   ${grupos.length} modelos con ${combinaciones} combinaciones de talle y color`);
  console.log(`   ${sueltos.length} productos sueltos · ${unidades} unidades · ${marcas.size} marcas (categorías)`);
  console.log(`   ${todos.filter((a) => a.efectivo !== null).length} con precio en efectivo`);
  if (avisos.length) console.log(`\n🔗 Unidos:\n   ${avisos.join('\n   ')}`);
  if (descartadas.length) console.log(`\n⚠️  No se cargan (${descartadas.length}):\n   ${descartadas.join('\n   ')}`);

  const db = obtenerDb();
  const [actual] = await db.execute<{ productos: string; modelos: string; categorias: string; ventas: string; cajas: string; movimientos: string }>(sql`
    select (select count(*) from productos) productos, (select count(*) from modelos) modelos,
      (select count(*) from categorias) categorias, (select count(*) from ventas) ventas,
      (select count(*) from cajas) cajas, (select count(*) from movimientos_stock) movimientos`);
  console.log(
    `\n🗑️  Se borra lo que hay hoy: ${actual?.productos} productos, ${actual?.modelos} modelos, ${actual?.categorias} categorías, ` +
      `${actual?.ventas} ventas, ${actual?.cajas} cajas y ${actual?.movimientos} movimientos de stock. Los usuarios quedan.`,
  );

  if (!confirmar) {
    console.log('\nNo se cambió nada. Para hacerlo, agregá: confirmar usuario=<tu usuario>\n');
    return;
  }

  if (!nombreUsuario) throw new Error('Con "confirmar", indicá quién carga el stock: usuario=<tu usuario o correo>');
  const [responsable] = await db.select().from(usuarios).where(eq(usuarios.usuario, nombreUsuario.toLowerCase())).limit(1);
  if (!responsable) throw new Error(`No existe el usuario "${nombreUsuario}"`);

  // Respaldo de todo lo que se va a borrar, junto al Excel.
  const marca = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const rutaRespaldo = path.join(path.dirname(ruta), `respaldo-antes-de-importar-${marca}.json`);
  const respaldo = {
    fecha: new Date().toISOString(),
    categorias: await db.select().from(categorias),
    modelos: await db.select().from(modelos),
    productos: await db.select().from(productos),
    movimientosStock: await db.select().from(movimientosStock),
    cajas: await db.select().from(cajas),
    movimientosCaja: await db.select().from(movimientosCaja),
    ventas: await db.select().from(ventas),
    ventaItems: await db.select().from(ventaItems),
  };
  fs.writeFileSync(rutaRespaldo, JSON.stringify(respaldo, null, 1));
  console.log(`\n💾 Respaldo: ${rutaRespaldo}`);

  await db.transaction(async (tx) => {
    // Primero lo que apunta a otras tablas.
    await tx.delete(ventaItems);
    await tx.delete(movimientosStock);
    await tx.delete(ventas);
    await tx.delete(movimientosCaja);
    await tx.delete(cajas);
    await tx.delete(productos);
    await tx.delete(modelos);
    await tx.delete(categorias);
    // Sin ventas, cajas ni productos, la numeración y los códigos vuelven a empezar.
    await tx.execute(sql`alter table ventas alter column numero restart with 1`);
    await tx.execute(sql`alter table cajas alter column numero restart with 1`);
    await tx.execute(sql`alter sequence codigos_internos_seq restart with 1`);

    const creadas = await tx
      .insert(categorias)
      .values([...marcas].sort().map((nombre) => ({ nombre })))
      .returning({ id: categorias.id, nombre: categorias.nombre });
    const categoriaDe = new Map(creadas.map((c) => [c.nombre, c.id]));

    const codigos = await generarCodigosInternos(tx, todos.length);
    let siguiente = 0;
    const filasProductos: (typeof productos.$inferInsert)[] = [];

    for (const grupo of grupos) {
      const articulos = [...grupo.articulos.values()];
      const precio = precioDelModelo(articulos);
      const [modelo] = await tx
        .insert(modelos)
        .values({
          nombre: grupo.nombre,
          nombreBusqueda: normalizarParaBusqueda(grupo.nombre),
          categoriaId: categoriaDe.get(grupo.marca) ?? null,
          precioVenta: precio.lista,
          precioEfectivo: precio.efectivo,
        })
        .returning({ id: modelos.id });
      if (!modelo) throw new Error(`No se pudo crear el modelo ${grupo.nombre}`);
      for (const a of articulos) {
        const nombre = nombreVariante(grupo.nombre, a.color, a.talle);
        filasProductos.push({
          nombre,
          nombreBusqueda: normalizarParaBusqueda(nombre),
          codigoBarras: codigos[siguiente++],
          categoriaId: categoriaDe.get(grupo.marca) ?? null,
          precioVenta: a.lista,
          precioEfectivo: a.efectivo,
          stock: a.cantidad,
          modeloId: modelo.id,
          talle: a.talle,
          color: a.color,
        });
      }
    }
    for (const grupo of sueltos) {
      const a = [...grupo.articulos.values()][0]!;
      filasProductos.push({
        nombre: grupo.nombre,
        nombreBusqueda: normalizarParaBusqueda(grupo.nombre),
        codigoBarras: codigos[siguiente++],
        categoriaId: categoriaDe.get(grupo.marca) ?? null,
        precioVenta: a.lista,
        precioEfectivo: a.efectivo,
        stock: a.cantidad,
      });
    }

    const insertados = await tx
      .insert(productos)
      .values(filasProductos)
      .returning({ id: productos.id, stock: productos.stock });
    const movimientos = insertados
      .filter((p) => p.stock > 0)
      .map((p) => ({
        productoId: p.id,
        tipo: 'inicial' as const,
        cantidad: p.stock,
        stockResultante: p.stock,
        nota: `Importado de ${path.basename(ruta)}`,
        usuarioId: responsable.id,
      }));
    if (movimientos.length > 0) await tx.insert(movimientosStock).values(movimientos);
    console.log(`\n✅ Cargado: ${creadas.length} categorías, ${grupos.length} modelos y ${insertados.length} productos con código.`);
  });
}

main()
  .catch((error: unknown) => {
    console.error(`\n❌ ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => cerrarConexion());
