"use strict";

const formulario = document.querySelector("#busqueda");
const campo = document.querySelector("#nombre");
const limpiar = document.querySelector("#limpiar");
const otraBusqueda = document.querySelector("#otra-busqueda");
const estado = document.querySelector("#estado");
const resultados = document.querySelector("#resultados");
const confirmacion = document.querySelector("#confirmacion");
const invitadoConfirmado = document.querySelector("#invitado-confirmado");
const mesaConfirmada = document.querySelector("#mesa-confirmada");

const maximoVisible = 6;
const esperaBusqueda = 200;
const mensajeInicial = "Escribe al menos dos caracteres para consultar tu mesa.";
let invitados;
let temporizador;

function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ");
}

function crearResultado({ nombre, mesa }) {
  const tarjeta = document.createElement("li");
  const nombreInvitado = document.createElement("span");
  const asignacion = document.createElement("span");
  const etiqueta = document.createElement("span");
  const numero = document.createElement("strong");
  nombreInvitado.textContent = nombre;
  asignacion.className = "mesa-resultado";
  etiqueta.textContent = "Mesa";
  numero.textContent = mesa;
  asignacion.append(etiqueta, numero);
  tarjeta.append(nombreInvitado, asignacion);
  return tarjeta;
}

function mostrarResultados(coincidencias, mensaje) {
  const total = coincidencias.length;
  const unica = total === 1;
  resultados.hidden = total < 2;
  resultados.replaceChildren(...(total > 1
    ? coincidencias.slice(0, maximoVisible).map(crearResultado)
    : []));
  if (unica) {
    invitadoConfirmado.textContent = coincidencias[0].nombre;
    mesaConfirmada.textContent = coincidencias[0].mesa;
  }
  confirmacion.hidden = !unica;
  estado.classList.toggle("solo-lectores", unica);
  estado.textContent = mensaje;
}

function buscar() {
  clearTimeout(temporizador);
  if (!invitados) return;

  const consulta = normalizar(campo.value);
  if (!consulta) {
    mostrarResultados([], mensajeInicial);
    return;
  }
  if (consulta.length < 2) {
    mostrarResultados([], "Escribe un carácter más para buscar.");
    return;
  }

  const palabras = consulta.split(" ");
  const coincidencias = invitados.filter(({ nombreNormalizado }) =>
    palabras.every(palabra => nombreNormalizado.includes(palabra))
  );

  const total = coincidencias.length;
  let mensaje;
  if (total === 0) {
    mensaje = "No encontramos coincidencias. Prueba con otro nombre o apellido.";
  } else if (total === 1) {
    const { nombre, mesa } = coincidencias[0];
    mensaje = `Una coincidencia: ${nombre}, mesa ${mesa}.`;
  } else if (total > maximoVisible) {
    mensaje = `Mostramos ${maximoVisible} de ${total} coincidencias. Escribe un nombre más completo para acotar la búsqueda.`;
  } else {
    mensaje = `${total} coincidencias.`;
  }
  mostrarResultados(coincidencias, mensaje);
}

function programarBusqueda() {
  limpiar.hidden = campo.value.length === 0;
  clearTimeout(temporizador);
  temporizador = setTimeout(buscar, esperaBusqueda);
}

function reiniciarBusqueda() {
  campo.value = "";
  limpiar.hidden = true;
  campo.focus();
  buscar();
}

async function cargarInvitados() {
  const respuesta = await fetch("./data/invitados.json", { cache: "no-cache" });
  if (!respuesta.ok) throw new Error("No se pudo descargar el listado.");

  const datos = await respuesta.json();
  if (!Array.isArray(datos) || !datos.every(invitado =>
    invitado && typeof invitado.nombre === "string" && invitado.nombre.trim() &&
    Number.isInteger(invitado.mesa) && invitado.mesa > 0
  )) {
    throw new Error("El listado tiene un formato inválido.");
  }

  return datos.map(invitado => ({
    ...invitado,
    nombreNormalizado: normalizar(invitado.nombre)
  }));
}

async function iniciar() {
  formulario.addEventListener("submit", evento => {
    evento.preventDefault();
    buscar();
  });
  campo.addEventListener("input", evento => {
    if (!evento.isComposing) programarBusqueda();
  });
  campo.addEventListener("compositionstart", () => clearTimeout(temporizador));
  campo.addEventListener("compositionend", programarBusqueda);
  limpiar.addEventListener("click", reiniciarBusqueda);
  otraBusqueda.addEventListener("click", reiniciarBusqueda);

  try {
    invitados = await cargarInvitados();
    campo.disabled = false;
    limpiar.hidden = campo.value.length === 0;
    buscar();
  } catch {
    estado.textContent = "No pudimos cargar los invitados. Recarga la página para intentarlo de nuevo.";
  }
}

iniciar();
