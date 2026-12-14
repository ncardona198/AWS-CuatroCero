/**
 * Respuesta de muestra con la misma forma que devuelve el servidor.
 * Se usa en el modo demo y con el botón "Probar con un ejemplo".
 */
export const RESPUESTA_EJEMPLO = {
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
      ejemplo:
        "Ejemplo: Pedir en la dirección de tu colegio el certificado de 3.°, 4.° y 5.° de secundaria.",
      requiere_respuesta: true,
      placeholder: "Escribe tu promedio o si ya tienes el certificado",
    },
    {
      numero: 4,
      titulo_paso: "Cuenta por qué necesitas el apoyo",
      explicacion_facil:
        "En pocas líneas, explica la situación de tu familia y para qué usarías la beca. No hace falta lenguaje formal: escribe como hablas.",
      ejemplo:
        "Ejemplo: \"Mi mamá sostiene sola la casa y la beca me permitiría pagar pasajes y materiales.\"",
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
