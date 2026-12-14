import { Articulo } from "./articulo.js";
import {
  anadir,
  buscarPorTexto,
  diasDesde,
  fechaLegible,
  Gestora,
  ordenar,
} from "./logica.js";

let articulos = [];
let gestora = null;

const PATRON_TITULO = /^[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñü0-9 ]{2,59}$/;

let textoBuscado = "";
let criterio = "titulo";
const dias = 30;
let idEditando = null;

// Guarda una cookie con una duración expresada en días.
function guardarCookie(nombre, valor, dias) {
  const segundos = dias * 24 * 60 * 60;
  const texto = encodeURIComponent(valor);
  document.cookie = `${nombre}=${texto}; max-age=${segundos}; path=/`;
}

// Busca una cookie por nombre y devuelve su valor, o null si no existe.
function leerCookie(nombre) {
  const partes = document.cookie.split("; ");
  for (const parte of partes) {
    const [clave, valor] = parte.split("=");
    if (clave === nombre) {
      return decodeURIComponent(valor);
    }
  }
  return null;
}

// Crea un botón con su acción y el id del artículo.
function crearBoton(texto, accion, id) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = texto;
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  return boton;
}

// Dibuja en el catálogo las fichas de los artículos recibidos.
function pintar(lista) {
  const catalogo = document.querySelector("#catalogo");
  catalogo.replaceChildren();

  for (const articulo of lista) {
    const ficha = document.createElement("article");
    const tituloElemento = document.createElement("h2");
    const detalles = document.createElement("p");
    const fecha = document.createElement("p");

    fecha.classList.add("fecha");
    fecha.textContent = fechaLegible(articulo.fechaLanzamiento);
    tituloElemento.textContent = articulo.titulo;
    detalles.textContent = articulo.descripcion();

    const diasTranscurridos = diasDesde(articulo.fechaLanzamiento);
    if (diasTranscurridos >= 0 && diasTranscurridos <= dias) {
      ficha.classList.add("reciente");
    }

    ficha.append(
      tituloElemento,
      detalles,
      fecha,
      crearBoton("Editar", "editar", articulo.id),
      crearBoton("Eliminar", "eliminar", articulo.id)
    );
    catalogo.append(ficha);
  }
}

// Copia los datos de un artículo en el formulario para editarlos.
function prepararEdicion(id) {
  const articulo = articulos.find((elemento) => elemento.id === id);

  if (!articulo) {
    return;
  }

  idEditando = id;
  document.querySelector("#nuevoTitulo").value = articulo.titulo;
  document.querySelector("#nuevoGenero").value = articulo.genero;
  document.querySelector("#nuevaFecha").value = articulo.fechaLanzamiento;
  document.querySelector("#nuevaSinopsis").value = articulo.sinopsis;
  document.querySelector("#nuevoTipo").value = articulo.tipo;
  document.querySelector("#nuevaDuracion").value = articulo.duracion;
  document.querySelector("#formAnadir button[type='submit']").textContent =
    "Guardar cambios";
  document.querySelector("#nuevoTitulo").focus();
}

// El contenedor escucha los botones de todas las tarjetas.
document.querySelector("#catalogo").addEventListener("click", (evento) => {
  const boton = evento.target.closest("button[data-accion]");

  if (!boton) {
    return;
  }

  const id = Number(boton.dataset.id);

  if (boton.dataset.accion === "editar") {
    prepararEdicion(id);
    return;
  }

  if (boton.dataset.accion === "eliminar" && gestora.eliminar(id)) {
    idEditando = null;
    document.querySelector("#formAnadir").reset();
    document.querySelector("#formAnadir button[type='submit']").textContent =
      "Añadir";
    document.querySelector("#mensaje").textContent =
      "Elemento eliminado correctamente.";
    actualizar();
  }
});

// Pinta las estadísticas devueltas por el método de la clase gestora.
function pintarEstadisticas() {
  const panel = document.querySelector("#estadisticas");
  const resumen = gestora.estadisticas();
  panel.replaceChildren();

  if (resumen === null) {
    const aviso = document.createElement("li");
    aviso.textContent = "No hay elementos en la videoteca.";
    panel.append(aviso);
    return;
  }

  const lineas = [
    `Duración total: ${resumen.totalMinutos} min`,
    `Duración media: ${resumen.mediaMinutos.toFixed(1)} min`,
    `Más larga: ${resumen.masLarga.titulo} (${resumen.masLarga.duracion} min)`,
    `Películas: ${resumen.peliculas}`,
    `Series: ${resumen.series}`,
    `Títulos: ${resumen.titulos.join(", ")}`,
  ];

  lineas.forEach((linea) => {
    const elemento = document.createElement("li");
    elemento.textContent = linea;
    panel.append(elemento);
  });
}

// Oculta el aviso cuando hay resultados y lo muestra cuando no los hay.
function pintarResumen(encontrados) {
  document.querySelector("#sinResultados").hidden = encontrados.length > 0;
}

// Busca, ordena y actualiza las distintas partes de la página.
function actualizar() {
  if (gestora === null) {
    return;
  }

  const encontrados = buscarPorTexto(articulos, textoBuscado);
  pintarResumen(encontrados);
  pintar(ordenar(encontrados, criterio));
  document.querySelector("#contador").textContent =
    `${encontrados.length} elemento${encontrados.length === 1 ? "" : "s"}`;
  pintarEstadisticas();
}

// Lee el texto del buscador y actualiza los resultados.
function buscar() {
  textoBuscado = document.querySelector("#buscador").value;
  actualizar();
}

// Cambia el orden elegido, lo recuerda en una cookie y actualiza la página.
function elegirOrden(nuevo) {
  criterio = nuevo;
  guardarCookie("orden", criterio, dias);
  actualizar();
}

document.querySelector("#buscador").addEventListener("input", buscar);
// Selecciona el orden alfabético al pulsar el botón correspondiente.
document
  .querySelector("#ordenNombre")
  .addEventListener("click", () => elegirOrden("titulo"));
// Selecciona el orden por duración al pulsar el botón correspondiente.
document
  .querySelector("#ordenNumero")
  .addEventListener("click", () => elegirOrden("duracion"));
// Selecciona el orden por fecha al pulsar el botón correspondiente.
document
  .querySelector("#ordenFecha")
  .addEventListener("click", () => elegirOrden("fecha"));

const ordenGuardado = leerCookie("orden");
if (
  ordenGuardado === "titulo" ||
  ordenGuardado === "duracion" ||
  ordenGuardado === "fecha"
) {
  criterio = ordenGuardado;
}
actualizar();

// Valida el formulario y añade o modifica un artículo del catálogo.
document.querySelector("#formAnadir").addEventListener("submit", (evento) => {
  evento.preventDefault();

  if (gestora === null) {
    return;
  }

  const nuevoTitulo = document.querySelector("#nuevoTitulo").value.trim();
  const nuevaDuracion = Number(document.querySelector("#nuevaDuracion").value);
  const aviso = document.querySelector("#avisoTitulo");

  if (!PATRON_TITULO.test(nuevoTitulo)) {
    aviso.textContent =
      "Título no válido: empieza en mayúscula, de 3 a 60 caracteres, sin símbolos";
    aviso.style.color = "red";
    return;
  }

  if (Number.isNaN(nuevaDuracion) || nuevaDuracion <= 0) {
    aviso.textContent = "La duración debe ser un número mayor que 0";
    aviso.style.color = "red";
    return;
  }

  aviso.textContent = "";

  const datos = {
    titulo: nuevoTitulo,
    genero: document.querySelector("#nuevoGenero").value,
    fechaLanzamiento: document.querySelector("#nuevaFecha").value,
    sinopsis: document.querySelector("#nuevaSinopsis").value,
    tipo: document.querySelector("#nuevoTipo").value,
    duracion: nuevaDuracion,
  };

  if (idEditando !== null) {
    if (gestora.editar(idEditando, datos)) {
      document.querySelector("#mensaje").textContent =
        "Elemento actualizado correctamente.";
    }
  } else {
    anadir(articulos, new Articulo(datos));
    document.querySelector("#mensaje").textContent =
      "Elemento añadido correctamente.";
  }

  document.querySelector("#formAnadir").reset();
  document.querySelector("#formAnadir button[type='submit']").textContent =
    "Añadir";
  idEditando = null;
  actualizar();
});

// Carga los datos de la videoteca y comprueba que la respuesta sea correcta.
async function cargarArticulos() {
  const respuesta = await fetch("datos/videoteca.json");

  if (!respuesta.ok) {
    throw new Error("Error " + respuesta.status);
  }

  return await respuesta.json();
}

// Inicia la aplicación cuando los datos se hayan cargado.
async function iniciar() {
  const estadoCarga = document.querySelector("#estadoCarga");
  estadoCarga.textContent = "Cargando...";

  try {
    const lista = await cargarArticulos();
    articulos = lista.map((dato) => new Articulo(dato));
    gestora = new Gestora(articulos);
    estadoCarga.textContent = "";
    actualizar();
  } catch (error) {
    console.error(error);
    estadoCarga.textContent =
      "No se pudieron cargar los elementos de la videoteca.";
  }
}

iniciar();
