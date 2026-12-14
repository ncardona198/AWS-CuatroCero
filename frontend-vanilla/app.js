/* =========================
   Trámite Fácil — Lógica
   Vanilla JS (sin build, sin dependencias)
   ========================= */

(() => {
  /* ---------- Datos de ejemplo (modo demo, funciona sin internet) ---------- */
  const EJEMPLO = {
    titulo_documento: "Solicitud de Beca o Apoyo Económico",
    resumen_facil:
      "Este documento sirve para pedir apoyo económico para tus estudios. Te piden tus datos personales, demostrar tus notas y explicar por qué necesitas el apoyo.",
    tiempo_estimado: "5 minutos",
    pasos: [
      {
        numero: 1,
        titulo_paso: "¿Tienes tu clasificación socioeconómica (SISFOH)?",
        explicacion_facil:
          "El Estado necesita saber si tu hogar tiene pocos recursos. No tienes que sacar ningún papel nuevo si ya estás registrado en tu municipalidad.",
        ejemplo: "Ejemplo: Estar registrado como 'Pobre' o 'Pobre Extremo' en el sistema del SISFOH.",
        requiere_respuesta: true,
        placeholder: "Escribe aquí si ya tienes SISFOH o tu distrito",
      },
      {
        numero: 2,
        titulo_paso: "Firma la hoja de compromiso (Anexo N° 03)",
        explicacion_facil:
          "Es una hoja al final de este documento donde juras que no recibes otra ayuda económica del Estado al mismo tiempo.",
        ejemplo: "Ejemplo: Imprimes la última página, pones tu nombre, DNI y firma.",
        requiere_respuesta: false,
        placeholder: "",
      },
      {
        numero: 3,
        titulo_paso: "Consigue tu certificado de notas",
        explicacion_facil:
          "Te piden demostrar que te fue bien en el colegio. Sirve el certificado oficial de estudios de los últimos años de secundaria.",
        ejemplo: "Ejemplo: Pedir en la dirección de tu colegio el certificado de 3.° y 4.° de secundaria.",
        requiere_respuesta: true,
        placeholder: "Escribe tu promedio o si ya tienes el certificado",
      },
      {
        numero: 4,
        titulo_paso: "Cuenta por qué necesitas el apoyo",
        explicacion_facil:
          "En pocas líneas, explica la situación de tu familia y para qué usarías la beca. No hace falta lenguaje formal: escribe como hablas.",
        ejemplo:
          'Ejemplo: "Mi mamá sostiene sola la casa y la beca me permitiría pagar pasajes y materiales."',
        requiere_respuesta: true,
        placeholder: "Escribe aquí tu motivo con tus propias palabras",
      },
      {
        numero: 5,
        titulo_paso: "Entrega todo antes de la fecha límite",
        explicacion_facil:
          "Junta tu DNI, el certificado de notas y la hoja de compromiso firmada, y preséntalos en la oficina o la página web que indica el documento.",
        requiere_respuesta: true,
        placeholder: "Anota dónde y qué día lo vas a entregar",
      },
    ],
  };

  /* ---------- Estado de la aplicación ---------- */
  const estado = {
    pantalla: "inicio", // inicio | analizando | guia | resumen | error
    guia: null,
    pasoActual: 0,
    respuestas: {},
    letraGrande: 1, // 1 | 1.25 | 1.5
    vozSintetizadora: null,
    hablaActiva: false,
  };

  const LS_RESPUESTAS = "tramitefacil_respuestas";
  const LS_LETRA = "tramitefacil_letra";
  const SS_ULTIMO = "tramitefacil_ultimo";

  /* ---------- Referencias al DOM ---------- */
  const $ = (id) => document.getElementById(id);

  const pantallas = {
    inicio: $("pantalla-inicio"),
    analizando: $("pantalla-analizando"),
    guia: $("pantalla-guia"),
    resumen: $("pantalla-resumen"),
    error: $("pantalla-error"),
  };

  const $inputArchivo = $("input-archivo");
  const $inputTexto = $("input-texto");
  const $btnAnalizar = $("btn-analizar");
  const $btnEjemplo = $("btn-ejemplo");
  const $btnCancelar = $("btn-cancelar");
  const $zonaCarga = $("zona-carga");
  const $textoZonaCarga = $("texto-zona-carga");

  const $mensajeCarga = $("mensaje-carga");
  const $contadorPaso = $("contador-paso");
  const $numPasoActual = $("num-paso-actual");
  const $totalPasos = $("total-pasos");
  const $rellenoProgreso = $("relleno-progreso");

  const $chipPaso = $("chip-paso");
  const $tituloPaso = $("titulo-paso");
  const $explicacionPaso = $("explicacion-paso");
  const $cajaEjemplo = $("caja-ejemplo");
  const $textoEjemplo = $("texto-ejemplo");
  const $campoRespuesta = $("campo-respuesta");
  const $labelRespuesta = $("label-respuesta");
  const $inputRespuesta = $("input-respuesta");
  const $ayudaRespuesta = $("ayuda-respuesta");

  const $btnAnterior = $("btn-anterior");
  const $btnSiguiente = $("btn-siguiente");
  const $btnVerResumen = $("btn-ver-resumen");
  const $btnVoz = $("btn-voz");
  const $btnLetraGrande = $("btn-letra-grande");

  const $btnCopiar = $("btn-copiar");
  const $btnEscucharResumen = $("btn-escuchar-resumen");
  const $btnImprimir = $("btn-imprimir");
  const $btnEmpezarNuevo = $("btn-empezar-nuevo");
  const $btnReintentar = $("btn-reintentar");
  const $btnUsarEjemploError = $("btn-usar-ejemplo-error");

  const $fechaResumen = $("fecha-resumen");
  const $tituloResumen = $("titulo-resumen");
  const $resumenFacilFinal = $("resumen-facil-final");
  const $tiempoFinal = $("tiempo-final");
  const $listaResumenPasos = $("lista-resumen-pasos");
  const $mensajeError = $("mensaje-error");
  const $textoResumenGuia = $("texto-resumen-guia");
  const $tiempoGuia = $("tiempo-guia");
  const $listaPasos = $("lista-pasos");
  const $tarjetaResumenGuia = $("tarjeta-resumen-guia");

  /* ---------- Utilidades ---------- */

  function mostrarPantalla(nombre) {
    Object.values(pantallas).forEach((p) => p.classList.remove("activa"));
    Object.values(pantallas).forEach((p) => p.classList.add("oculto"));
    const p = pantallas[nombre];
    if (p) {
      p.classList.remove("oculto");
      p.classList.add("activa");
    }
    estado.pantalla = nombre;
    detenerVoz();

    // Enfocar elemento útil al entrar
    if (nombre === "inicio") {
      $inputArchivo.focus();
    } else if (nombre === "guia") {
      $btnSiguiente.focus();
    } else if (nombre === "resumen") {
      $btnCopiar.focus();
    }
  }

  function irAPaso(index) {
    if (!estado.guia || !estado.guia.pasos) return;
    if (index < 0) index = 0;
    if (index >= estado.guia.pasos.length) index = estado.guia.pasos.length - 1;
    estado.pasoActual = index;
    renderPaso();
  }

  function siguientePaso() {
    irAPaso(estado.pasoActual + 1);
  }

  function anteriorPaso() {
    irAPaso(estado.pasoActual - 1);
  }

  /* ---------- Letra grande ---------- */

  const NIVELES_LETRA = [1, 1.25, 1.5];

  function cargarLetraGuardada() {
    try {
      const guardado = localStorage.getItem(LS_LETRA);
      if (guardado) {
        const n = parseFloat(guardado);
        if (NIVELES_LETRA.includes(n)) {
          estado.letraGrande = n;
        }
      }
    } catch (e) {
      /* ignore */
    }
    document.documentElement.setAttribute("data-letra-grande", estado.letraGrande);
    actualizarBtnLetra();
  }

  function cicloLetraGrande() {
    const idx = NIVELES_LETRA.indexOf(estado.letraGrande);
    const siguiente = (idx + 1) % NIVELES_LETRA.length;
    estado.letraGrande = NIVELES_LETRA[siguiente];
    document.documentElement.setAttribute("data-letra-grande", estado.letraGrande);
    try {
      localStorage.setItem(LS_LETRA, String(estado.letraGrande));
    } catch (e) {
      /* ignore */
    }
    actualizarBtnLetra();
    anunciar(`Letra grande al ${Math.round(estado.letraGrande * 100)} por ciento`);
  }

  function actualizarBtnLetra() {
    const pct = Math.round(estado.letraGrande * 100);
    $btnLetraGrande.textContent = `A ${pct}%`;
    $btnLetraGrande.title = `Letra grande al ${pct} por ciento`;
  }

  /* ---------- Voz (Web Speech API) ---------- */

  function sintetizador() {
    if (!estado.vozSintetizadora && "speechSynthesis" in window) {
      estado.vozSintetizadora = window.speechSynthesis;
    }
    return estado.vozSintetizadora;
  }

  function obtenerVozEspanol() {
    const voces = window.speechSynthesis.getVoices();
    return (
      voces.find((v) => v.lang.startsWith("es")) ||
      voces.find((v) => v.lang.startsWith("ES")) ||
      null
    );
  }

  function hablar(texto) {
    if (!("speechSynthesis" in window)) return;
    detenerVoz();
    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = "es-ES";
    utterance.rate = 0.95;
    const voz = obtenerVozEspanol();
    if (voz) utterance.voice = voz;
    utterance.onstart = () => {
      estado.hablaActiva = true;
      $btnVoz.textContent = "🔊 Detener";
    };
    utterance.onend = () => {
      estado.hablaActiva = false;
      $btnVoz.textContent = "🔊 Escuchar";
    };
    utterance.onerror = () => {
      estado.hablaActiva = false;
      $btnVoz.textContent = "🔊 Escuchar";
    };
    sintetizador().speak(utterance);
  }

  function detenerVoz() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    estado.hablaActiva = false;
    $btnVoz.textContent = "🔊 Escuchar";
  }

  function anunciar(texto) {
    const anuncio = document.createElement("div");
    anuncio.setAttribute("aria-live", "polite");
    anuncio.setAttribute("aria-atomic", "true");
    anuncio.style.position = "absolute";
    anuncio.style.left = "-9999px";
    anuncio.textContent = texto;
    document.body.appendChild(anuncio);
    setTimeout(() => anuncio.remove(), 1000);
  }

  /* ---------- Persistencia de respuestas ---------- */

  function cargarRespuestasGuardadas() {
    try {
      const g = localStorage.getItem(LS_RESPUESTAS);
      if (g) estado.respuestas = JSON.parse(g);
    } catch (e) {
      estado.respuestas = {};
    }
  }

  function guardarRespuestaPaso(paso, texto) {
    if (!estado.guia) return;
    estado.respuestas[String(paso.numero)] = texto;
    try {
      localStorage.setItem(LS_RESPUESTAS, JSON.stringify(estado.respuestas));
    } catch (e) {
      /* ignore */
    }
  }

  function obtenerRespuestaPaso(paso) {
    return estado.respuestas[String(paso.numero)] || "";
  }

  /* ---------- Renderizado ---------- */

  function renderPaso() {
    const paso = estado.guia.pasos[estado.pasoActual];
    const total = estado.guia.pasos.length;

    $numPasoActual.textContent = paso.numero;
    $totalPasos.textContent = total;
    $chipPaso.textContent = `Paso ${paso.numero}`;
    $tituloPaso.textContent = paso.titulo_paso;
    $explicacionPaso.textContent = paso.explicacion_facil;

    const porcentaje = Math.round(((estado.pasoActual + 1) / total) * 100);
    $rellenoProgreso.style.width = `${porcentaje}%`;

    // Ejemplo
    if (paso.ejemplo && paso.ejemplo.trim()) {
      $cajaEjemplo.hidden = false;
      $textoEjemplo.textContent = paso.ejemplo;
    } else {
      $cajaEjemplo.hidden = true;
    }

    // Campo de respuesta
    if (paso.requiere_respuesta) {
      $campoRespuesta.hidden = false;
      $labelRespuesta.textContent = paso.titulo_paso;
      $inputRespuesta.placeholder = paso.placeholder || "Escribe tu respuesta aquí";
      $inputRespuesta.value = obtenerRespuestaPaso(paso);
      $ayudaRespuesta.textContent = paso.placeholder || "";
    } else {
      $campoRespuesta.hidden = true;
    }

    // Botones navegación
    $btnAnterior.disabled = estado.pasoActual === 0;
    const esUltimo = estado.pasoActual === total - 1;
    $btnSiguiente.hidden = esUltimo;
    $btnVerResumen.hidden = !esUltimo;

    // Resaltar paso en la lista lateral
    renderListaPasos();

    // Anunciar cambio de paso para lectores de pantalla
    anunciar(`Paso ${paso.numero} de ${total}: ${paso.titulo_paso}`);
  }

  function renderListaPasos() {
    if (!$listaPasos) return;
    $listaPasos.innerHTML = "";
    estado.guia.pasos.forEach((paso, i) => {
      const item = document.createElement("div");
      item.className = "paso-item";
      if (i === estado.pasoActual) item.classList.add("actual");
      if (estado.respuestas[String(paso.numero)]) item.classList.add("completado");

      const circulo = document.createElement("span");
      circulo.className = "numero-paso";
      circulo.textContent = paso.numero;

      const texto = document.createElement("span");
      texto.className = "texto-paso";
      texto.textContent = paso.titulo_paso;

      item.appendChild(circulo);
      item.appendChild(texto);
      item.addEventListener("click", () => irAPaso(i));
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          irAPaso(i);
        }
      });
      item.tabIndex = 0;
      $listaPasos.appendChild(item);
    });
  }

  function renderResumenGuia() {
    $textoResumenGuia.textContent = estado.guia.resumen_facil;
    $tiempoGuia.textContent = `Tiempo estimado: ${estado.guia.tiempo_estimado}`;
  }

  function renderPantallaResumen() {
    const g = estado.guia;
    const hoy = new Date().toLocaleDateString("es-PE", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    $fechaResumen.textContent = hoy;
    $tituloResumen.textContent = g.titulo_documento;
    $resumenFacilFinal.textContent = g.resumen_facil;
    $tiempoFinal.textContent = `Tiempo estimado: ${g.tiempo_estimado}`;

    $listaResumenPasos.innerHTML = "";
    g.pasos.forEach((paso, i) => {
      const li = document.createElement("li");
      const num = document.createElement("span");
      num.className = "numero-resumen";
      num.textContent = `${paso.numero}.`;

      const titulo = document.createElement("span");
      titulo.className = "titulo-resumen-paso";
      titulo.textContent = paso.titulo_paso;

      const respuestaTexto = obtenerRespuestaPaso(paso) || "";
      const resp = document.createElement("span");
      resp.className = respuestaTexto ? "respuesta-paso" : "respuesta-vacia";
      resp.textContent = respuestaTexto
        ? `Respuesta: ${respuestaTexto}`
        : "Sin completar";

      li.appendChild(num);
      li.appendChild(titulo);
      li.appendChild(resp);
      $listaResumenPasos.appendChild(li);
    });

    // Guardar último resultado en sessionStorage
    try {
      sessionStorage.setItem(SS_ULTIMO, JSON.stringify({ guia: g, respuestas: estado.respuestas, fecha: hoy }));
    } catch (e) {
      /* ignore */
    }
  }

  /* ---------- Modo demo ---------- */

  function iniciarDemo() {
    estado.guia = JSON.parse(JSON.stringify(EJEMPLO));
    estado.pasoActual = 0;
    cargarRespuestasGuardadas();
    renderResumenGuia();
    renderPaso();
    mostrarPantalla("guia");
  }

  /* ---------- Conexión backend (placeholder, se activa después) ---------- */

  /**
   * Esta función está preparada para conectar al backend FastAPI.
   * Por ahora el modo demo usa EJEMPLO. Cuando quieran conectar:
   *   1. Desplegar el backend y anotar su URL (ej. https://api.tuapp.com)
   *   2. Reemplazar el cuerpo de esta función con un fetch a
   *      POST {URL}/api/analizar-documento con FormData (archivo y/o texto)
   *   3. Normalizar la respuesta y asignarla a estado.guia
   */
  async function analizarEnBackend(archivo, texto) {
    // TODO: conectar aquí al endpoint real del backend.
    // Ejemplo:
    // const formData = new FormData();
    // if (archivo) formData.append("archivo", archivo);
    // if (texto) formData.append("texto", texto);
    // const resp = await fetch("https://tu-backend.com/api/analizar-documento", {
    //   method: "POST",
    //   body: formData,
    // });
    // const data = await resp.json();
    // estado.guia = data;
    throw new Error("Backend no conectado aún. Usá el modo ejemplo.");
  }

  /* ---------- Eventos ---------- */

  // Validación simple de archivo (para cuando se conecte al backend real)
  function archivoValido(archivo) {
    const extValida = /\.(pdf|png|jpe?g)$/i.test(archivo.name);
    const tipoValido = ["application/pdf", "image/png", "image/jpeg"].includes(archivo.type);
    const tamanoValido = archivo.size <= 10 * 1024 * 1024;
    return extValida && (tipoValido || !archivo.type) && tamanoValido;
  }

  function habilitarAnalizar() {
    const tieneArchivo = $inputArchivo.files && $inputArchivo.files.length > 0;
    const tieneTexto = $inputTexto.value.trim().length > 0;
    $btnAnalizar.disabled = !(tieneArchivo || tieneTexto);
  }

  $inputArchivo.addEventListener("change", () => {
    if ($inputArchivo.files.length > 0) {
      const archivo = $inputArchivo.files[0];
      $textoZonaCarga.textContent = `Seleccionado: ${archivo.name}`;
      if (!archivoValido(archivo)) {
        anunciar("Ese archivo no es válido. Usá PDF, PNG o JPG de hasta 10 MB.");
      }
    }
    habilitarAnalizar();
  });

  $inputTexto.addEventListener("input", habilitarAnalizar);

  // Drag & Drop visual
  $zonaCarga.addEventListener("dragover", (e) => {
    e.preventDefault();
    $zonaCarga.classList.add("drag-over");
  });
  $zonaCarga.addEventListener("dragleave", () => {
    $zonaCarga.classList.remove("drag-over");
  });
  $zonaCarga.addEventListener("drop", (e) => {
    e.preventDefault();
    $zonaCarga.classList.remove("drag-over");
    const dt = e.dataTransfer;
    if (dt.files.length) {
      $inputArchivo.files = dt.files;
      $textoZonaCarga.textContent = `Seleccionado: ${dt.files[0].name}`;
      habilitarAnalizar();
    }
  });

  $btnAnalizar.addEventListener("click", async () => {
    const archivo = $inputArchivo.files.length ? $inputArchivo.files[0] : null;
    const texto = $inputTexto.value.trim();

    if (!archivo && !texto) return;

    mostrarPantalla("analizando");

    const mensajes = ["Leyendo tu documento…", "Quitando la jerga legal…", "Armando tu guía…"];
    let i = 0;
    const intervalo = setInterval(() => {
      $mensajeCarga.textContent = mensajes[i % mensajes.length];
      i++;
    }, 2000);

    try {
      // Modo demo: usar ejemplo. Cuando conecten el backend, descomentar:
      // await analizarEnBackend(archivo, texto);
      await new Promise((r) => setTimeout(r, 1500)); // simula red
      iniciarDemo();
    } catch (err) {
      clearInterval(intervalo);
      $mensajeError.textContent = err.message || "No se pudo analizar el documento.";
      mostrarPantalla("error");
    } finally {
      clearInterval(intervalo);
    }
  });

  $btnEjemplo.addEventListener("click", () => {
    iniciarDemo();
  });

  $btnCancelar.addEventListener("click", () => {
    detenerVoz();
    mostrarPantalla("inicio");
  });

  // Navegación pasos
  $btnAnterior.addEventListener("click", anteriorPaso);
  $btnSiguiente.addEventListener("click", siguientePaso);
  $btnVerResumen.addEventListener("click", () => {
    renderPantallaResumen();
    mostrarPantalla("resumen");
  });

  // Respuesta del paso actual
  $inputRespuesta.addEventListener("input", () => {
    const paso = estado.guia.pasos[estado.pasoActual];
    guardarRespuestaPaso(paso, $inputRespuesta.value);
    renderListaPasos();
  });

  // Teclado en guía
  document.addEventListener("keydown", (e) => {
    if (estado.pantalla !== "guia") return;
    if (e.key === "ArrowRight") siguientePaso();
    if (e.key === "ArrowLeft") anteriorPaso();
    if (e.key === "Escape") detenerVoz();
  });

  // Acciones paso
  $btnVoz.addEventListener("click", () => {
    if (estado.hablaActiva) {
      detenerVoz();
    } else {
      const paso = estado.guia.pasos[estado.pasoActual];
      const texto = `${paso.titulo_paso}. ${paso.explicacion_facil}${paso.ejemplo ? ". " + paso.ejemplo : ""}`;
      hablar(texto);
    }
  });

  $btnLetraGrande.addEventListener("click", cicloLetraGrande);

  // Resumen
  $btnCopiar.addEventListener("click", async () => {
    const g = estado.guia;
    const lineas = [];
    lineas.push(`Trámite: ${g.titulo_documento}`);
    lineas.push(`Fecha: ${new Date().toLocaleDateString("es-PE")}`);
    lineas.push(`Resumen: ${g.resumen_facil}`);
    lineas.push(`Tiempo estimado: ${g.tiempo_estimado}`);
    lineas.push("");
    g.pasos.forEach((p) => {
      const r = obtenerRespuestaPaso(p) || "Sin completar";
      lineas.push(`${p.numero}. ${p.titulo_paso}`);
      lineas.push(`   Respuesta: ${r}`);
      lineas.push("");
    });
    const textoPlano = lineas.join("\n");
    try {
      await navigator.clipboard.writeText(textoPlano);
      $btnCopiar.textContent = "✅ Copiado";
      setTimeout(() => ($btnCopiar.textContent = "Copiar todo"), 1500);
      anunciar("Resumen copiado al portapapeles");
    } catch (err) {
      anunciar("No se pudo copiar el resumen");
    }
  });

  $btnEscucharResumen.addEventListener("click", () => {
    if (estado.hablaActiva) {
      detenerVoz();
      return;
    }
    const g = estado.guia;
    let texto = `${g.titulo_documento}. ${g.resumen_facil}. `;
    g.pasos.forEach((p) => {
      const r = obtenerRespuestaPaso(p);
      texto += `Paso ${p.numero}: ${p.titulo_paso}. ${r ? "Respuesta: " + r : "Sin completar. "}`;
    });
    hablar(texto);
  });

  $btnImprimir.addEventListener("click", () => {
    window.print();
  });

  $btnEmpezarNuevo.addEventListener("click", () => {
    estado.respuestas = {};
    try {
      localStorage.removeItem(LS_RESPUESTAS);
    } catch (e) {
      /* ignore */
    }
    mostrarPantalla("inicio");
  });

  // Error
  $btnReintentar.addEventListener("click", () => {
    mostrarPantalla("inicio");
  });
  $btnUsarEjemploError.addEventListener("click", () => {
    iniciarDemo();
  });

  /* ---------- Inicialización ---------- */

  function init() {
    cargarLetraGuardada();
    cargarRespuestasGuardadas();

    // Si hay último resultado en sessionStorage, opcionalmente restaurarlo
    try {
      const ultimo = sessionStorage.getItem(SS_ULTIMO);
      if (ultimo) {
        const datos = JSON.parse(ultimo);
        // No restauramos automáticamente; el usuario decide con "Empezar de nuevo"
      }
    } catch (e) {
      /* ignore */
    }

    mostrarPantalla("inicio");
    habilitarAnalizar();

    // Voces pueden cargar de forma asíncrona en algunos navegadores
    if ("speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        // voces disponibles ahora
      };
    }
  }

  init();
})();