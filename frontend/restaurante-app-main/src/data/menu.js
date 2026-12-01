const API_URL = "http://127.0.0.1:8000/api";

// Busca la foto y descripción correcta aunque el nombre en Django tenga paréntesis o mayúsculas distintas
function obtenerVisual(nombreProducto) {
  const nombre = nombreProducto.toLowerCase();

  if (nombre.includes("promo") && nombre.includes("completo")) {
    return { detalle: "Promoción especial con completo italiano, bebida y papas fritas.", imagen: "img/promo-completo.webp" };
  }
  if (nombre.includes("promo") && nombre.includes("hamburguesa")) {
    return { detalle: "Promoción especial con hamburguesa clásica, bebida y papas fritas.", imagen: "img/promo-hamburguesa.jpg" };
  }
  if (nombre.includes("hamburguesa")) {
    return { detalle: "Hamburguesa de vacuno con queso, lechuga y tomate.", imagen: "img/hamburguesa-clasica.jfif" };
  }
  if (nombre.includes("papas")) {
    return { detalle: "Porción de 200g de papas crujientes.", imagen: "img/papas-fritas.webp" };
  }
  if (nombre.includes("bebida")) {
    return { detalle: "Lata de 350ml.", imagen: "img/latas-bebida.webp" };
  }
  if (nombre.includes("churrasco")) {
    return { detalle: "Churrasco con palta, tomate y mayo.", imagen: "img/churrasco.jfif" };
  }
  if (nombre.includes("completo")) {
    return { detalle: "Completo italiano con palta, tomate y mayo.", imagen: "img/completo.webp" };
  }
  if (nombre.includes("empanada")) {
    return { detalle: "Porción de 4 empanadas de queso.", imagen: "img/empanadas-queso.jpg" };
  }
  if (nombre.includes("agua")) {
    return { detalle: "Botella de 500ml.", imagen: "img/agua.jpg" };
  }

  return {
    detalle: "Producto disponible en La Picada de la doble F.",
    imagen: "img/portada.avif",
  };
}

// 1. GET: Traer productos y categorías reales desde Django
export async function pedirDatos() {
  const [resProductos, resCategorias] = await Promise.all([
    fetch(`${API_URL}/productos/`),
    fetch(`${API_URL}/categorias/`),
  ]);

  if (!resProductos.ok || !resCategorias.ok) {
    throw new Error("Error al conectar con la API de Django");
  }

  const productosDB = await resProductos.json();
  const categoriasDB = await resCategorias.json();

  return productosDB.map((prod) => {
    const catEncontrada = categoriasDB.find((c) => c.id === prod.categoria);
    let nombreCategoria = catEncontrada ? catEncontrada.nombre : "Otros";

    // Normaliza "Promos" / "Promociones" para que coincida con el filtro de React
    if (nombreCategoria.toLowerCase().includes("promo")) {
      nombreCategoria = "Promociones";
    }

    const visual = obtenerVisual(prod.nombre);

    return {
      id: prod.id,
      nombre: prod.nombre,
      precio: prod.precio,
      categoria: nombreCategoria,
      detalle: visual.detalle,
      imagen: visual.imagen,
    };
  });
}

// 2. POST: Crear el Pedido y sus DetallePedido en Django
export async function enviarPedido(carrito) {
  const resPedido = await fetch(`${API_URL}/pedidos/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completado: false }),
  });

  if (!resPedido.ok) {
    throw new Error("No se pudo crear el pedido en el servidor");
  }

  const pedidoCreado = await resPedido.json();

  for (const item of carrito) {
    const resDetalle = await fetch(`${API_URL}/detalles/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pedido: pedidoCreado.id,
        producto: item.id,
        cantidad: item.cantidad,
      }),
    });

    if (!resDetalle.ok) {
      throw new Error(`Error al guardar el detalle de ${item.nombre}`);
    }
  }

  const resFinal = await fetch(`${API_URL}/pedidos/${pedidoCreado.id}/`);
  return await resFinal.json();
}