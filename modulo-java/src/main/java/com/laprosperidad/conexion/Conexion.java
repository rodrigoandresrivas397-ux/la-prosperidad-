package com.laprosperidad.conexion;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Conexion {

    private static final String URL = normalizarURL(
        obtenerVariable(
            "DB_URL",
            "jdbc:postgresql://localhost:5432/prosperidad_db"
        )
    );

    private static final String USER = obtenerVariable(
        "DB_USER",
        "postgres"
    );

    private static final String PASSWORD =
        System.getenv("DB_PASSWORD");

    private static String obtenerVariable(
            String nombre, String valorPredeterminado) {

        String valor = System.getenv(nombre);

        return (valor == null || valor.isBlank())
                ? valorPredeterminado
                : valor;
    }

    private static String normalizarURL(String url) {
        if (url.startsWith("postgresql://")) {
            return "jdbc:" + url;
        }

        if (url.startsWith("postgres://")) {
            return "jdbc:postgresql://" + url.substring("postgres://".length());
        }

        return url;
    }

    public static Connection conectar() throws SQLException {

        if (PASSWORD == null || PASSWORD.isBlank()) {
            throw new SQLException(
                "No se ha configurado la variable DB_PASSWORD"
            );
        }

        try {
            Class.forName("org.postgresql.Driver");
        } catch (ClassNotFoundException e) {
            throw new SQLException(
                "Driver de PostgreSQL no encontrado", e
            );
        }

        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}