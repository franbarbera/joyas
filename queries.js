import { pool } from "./db.js";

const validCampos = ["id", "nombre", "categoria", "metal", "precio", "stock"];
const validDirecciones = ["ASC", "DESC"];

export const getJoyas = async (limits = 5, page = 1, order_by = "id_ASC") => {
  const [campo, direccionRaw] = order_by.split("_");
  const direccion = direccionRaw ? direccionRaw.toUpperCase() : "ASC";

  if (!validCampos.includes(campo) || !validDirecciones.includes(direccion)) {
    throw new Error("Parámetro order_by inválido");
  }

  const offset = (page - 1) * limits;

  const totalResult = await pool.query("SELECT COUNT(*) FROM inventario");
  const totalItems = parseInt(totalResult.rows[0].count);
  const totalPages = Math.ceil(totalItems / limits);

  const query = `
    SELECT * FROM inventario
    ORDER BY ${campo} ${direccion}
    LIMIT $1 OFFSET $2
  `;
  const { rows } = await pool.query(query, [limits, offset]);

  const baseUrl = "/joyas";

  return {
    data: rows.map((j) => ({
      id: j.id,
      nombre: j.nombre,
      categoria: j.categoria,
      metal: j.metal,
      precio: j.precio,
      stock: j.stock,
      href: `${baseUrl}/${j.id}`,
    })),
    links: {
      self: `${baseUrl}?limits=${limits}&page=${page}&order_by=${order_by}`,
      next:
        page < totalPages
          ? `${baseUrl}?limits=${limits}&page=${page + 1}&order_by=${order_by}`
          : null,
      prev:
        page > 1
          ? `${baseUrl}?limits=${limits}&page=${page - 1}&order_by=${order_by}`
          : null,
    },
    meta: {
      totalItems,
      totalPages,
      currentPage: page,
    },
  };
};

export const getJoyasFiltradas = async ({
  precio_min,
  precio_max,
  categoria,
  metal,
}) => {
  let query = "SELECT * FROM inventario WHERE 1=1";
  const values = [];
  let count = 1;

  if (precio_min) {
    query += ` AND precio >= $${count++}`;
    values.push(Number(precio_min));
  }
  if (precio_max) {
    query += ` AND precio <= $${count++}`;
    values.push(Number(precio_max));
  }
  if (categoria) {
    query += ` AND categoria = $${count++}`;
    values.push(categoria);
  }
  if (metal) {
    query += ` AND metal = $${count++}`;
    values.push(metal);
  }

  const { rows } = await pool.query(query, values);
  return rows;
};
