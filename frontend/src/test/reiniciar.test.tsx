import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { TramiteFacilApp } from "@/components/TramiteFacilApp";

const botonBarra = () => screen.getByRole("button", { name: /^empezar de nuevo$/i });
const logo = () => screen.getByRole("button", { name: /trámite fácil: empezar de nuevo/i });
const cajaTexto = () => screen.getByPlaceholderText(/pega aquí el texto/i);

describe("Empezar de nuevo", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("el botón de la barra está desactivado si no hay nada que borrar", () => {
    render(<TramiteFacilApp />);
    expect(botonBarra()).toBeDisabled();
  });

  it("el botón de la barra borra el texto pegado", () => {
    render(<TramiteFacilApp />);
    fireEvent.change(cajaTexto(), { target: { value: "Requisitos para la beca" } });
    fireEvent.click(botonBarra());
    expect(cajaTexto()).toHaveValue("");
  });

  it("el logo también borra el texto pegado", () => {
    render(<TramiteFacilApp />);
    fireEvent.change(cajaTexto(), { target: { value: "Requisitos para la beca" } });
    fireEvent.click(logo());
    expect(cajaTexto()).toHaveValue("");
  });

  it("con una guía abierta, el logo pide confirmación y vuelve al inicio", async () => {
    render(<TramiteFacilApp />);
    fireEvent.click(screen.getByRole("button", { name: /probar con un ejemplo/i }));
    await waitFor(() => expect(screen.queryByPlaceholderText(/pega aquí el texto/i)).toBeNull());

    fireEvent.click(logo());
    fireEvent.click(await screen.findByRole("button", { name: /sí, empezar de nuevo/i }));

    expect(await screen.findByPlaceholderText(/pega aquí el texto/i)).toBeInTheDocument();
    expect(window.sessionStorage.getItem("tramite-facil:guia")).toBeNull();
  });

  it("con una guía abierta, cancelar mantiene la guía", async () => {
    render(<TramiteFacilApp />);
    fireEvent.click(screen.getByRole("button", { name: /probar con un ejemplo/i }));
    await waitFor(() => expect(screen.queryByPlaceholderText(/pega aquí el texto/i)).toBeNull());

    fireEvent.click(botonBarra());
    fireEvent.click(await screen.findByRole("button", { name: /no, seguir aquí/i }));

    expect(screen.queryByPlaceholderText(/pega aquí el texto/i)).toBeNull();
  });
});
