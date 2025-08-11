import express from "express";
import { pool } from "./db.js";
import dotenv from "dotenv";
import { getJoyas, getJoyasFiltradas } from "./queries.js";

dotenv.config();
const app = express();

app.use((req, res, next) => {
  console.log(
    `[REPORT] Ruta consultada: ${req.method} ${
      req.originalUrl
    } - ${new Date().toISOString()}`
  );
  next();
});

app.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM inventario");
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Error interno: " + error.message });
  }
});

app.get("/joyas", async (req, res) => {
  try {
    const limits = req.query.limits ? Number(req.query.limits) : 5;
    const page = req.query.page ? Number(req.query.page) : 1;
    const order_by = req.query.order_by || "id_ASC";

    if (isNaN(limits) || limits <= 0) {
      return res
        .status(400)
        .json({ error: "limits debe ser un número positivo" });
    }
    if (isNaN(page) || page <= 0) {
      return res
        .status(400)
        .json({ error: "page debe ser un número positivo" });
    }

    const validCampos = [
      "id",
      "nombre",
      "categoria",
      "metal",
      "precio",
      "stock",
    ];
    const validDirecciones = ["ASC", "DESC"];
    const [campo, direccionRaw] = order_by.split("_");
    const direccion = direccionRaw ? direccionRaw.toUpperCase() : null;

    if (
      !campo ||
      !direccion ||
      !validCampos.includes(campo) ||
      !validDirecciones.includes(direccion)
    ) {
      return res.status(400).json({
        error: `order_by debe tener formato campo_ASC o campo_DESC con campos válidos: ${validCampos.join(
          ", "
        )}`,
      });
    }

    const data = await getJoyas(limits, page, order_by);
    res.json(data);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Error interno del servidor: " + error.message });
  }
});

app.get("/joyas/filtros", async (req, res) => {
  try {
    const { precio_min, precio_max, categoria, metal } = req.query;

    if (precio_min && isNaN(Number(precio_min))) {
      return res.status(400).json({ error: "precio_min debe ser un número" });
    }
    if (precio_max && isNaN(Number(precio_max))) {
      return res.status(400).json({ error: "precio_max debe ser un número" });
    }

    const joyasFiltradas = await getJoyasFiltradas({
      precio_min,
      precio_max,
      categoria,
      metal,
    });

    res.json({
      data: joyasFiltradas,
      filtersApplied: { precio_min, precio_max, categoria, metal },
      totalItems: joyasFiltradas.length,
    });
  } catch (error) {
    res.status(500).json({ error: "Error interno al consultar filtros" });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Servidor corriendo en puerto ${process.env.PORT}`);
});
