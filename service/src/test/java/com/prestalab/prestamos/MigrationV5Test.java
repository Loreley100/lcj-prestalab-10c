package com.prestalab.prestamos;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Verifica V5 sobre una base existente en V4 y sobre una base vacia.
 * Se ejecuta solo cuando se indica una URL raiz de MySQL de pruebas, por ejemplo:
 * PRESTALAB_MIGRATION_ROOT_URL=jdbc:mysql://prestamos-db:3306
 * PRESTALAB_MIGRATION_ROOT_USER=root
 * PRESTALAB_MIGRATION_ROOT_PASSWORD=...
 */
@EnabledIfEnvironmentVariable(named = "PRESTALAB_MIGRATION_ROOT_URL", matches = ".+")
class MigrationV5Test {

    private static final String ROOT_URL = System.getenv("PRESTALAB_MIGRATION_ROOT_URL");
    private static final String ROOT_USER = valor("PRESTALAB_MIGRATION_ROOT_USER", "root");
    private static final String ROOT_PASSWORD = valor("PRESTALAB_MIGRATION_ROOT_PASSWORD", "");
    private static final String DB_EXISTENTE = "prestalab_mig_existente_test";
    private static final String DB_VACIA = "prestalab_mig_vacia_test";

    @Test
    void migraBaseExistenteEnV4SinAlterarDatosHistoricos() throws Exception {
        crearBase(DB_EXISTENTE);
        try {
            flyway(DB_EXISTENTE, MigrationVersion.fromVersion("4")).migrate();

            try (Connection connection = conectar(DB_EXISTENTE); Statement st = connection.createStatement()) {
                st.executeUpdate("INSERT INTO prestamos (id, equipo, responsable, estado, registrado_por) VALUES "
                        + "(1, 'Proyector A', 'Prueba local', 'PRESTADO', 'superadmin'),"
                        + "(2, 'Microscopio B', 'Usuario Prueba', 'DEVUELTO', NULL),"
                        + "(3, 'Monitor C', 'Usuario Web', 'PRESTADO', 'encargado')");
            }

            flyway(DB_EXISTENTE, null).migrate();

            try (Connection connection = conectar(DB_EXISTENTE); Statement st = connection.createStatement()) {
                try (ResultSet rs = st.executeQuery(
                        "SELECT id, equipo, responsable, estado, status, issued_at, returned_at, "
                                + "equipment_id_external, borrower_id, created_by FROM prestamos ORDER BY id")) {
                    List<String> filas = new ArrayList<>();
                    while (rs.next()) {
                        filas.add(rs.getLong("id") + "|" + rs.getString("equipo") + "|"
                                + rs.getString("responsable") + "|" + rs.getString("estado") + "|"
                                + rs.getString("status") + "|" + rs.getObject("issued_at") + "|"
                                + rs.getObject("returned_at") + "|" + rs.getObject("equipment_id_external")
                                + "|" + rs.getObject("borrower_id") + "|" + rs.getString("created_by"));
                    }
                    assertThat(filas).containsExactly(
                            "1|Proyector A|Prueba local|PRESTADO|ACTIVE|null|null|null|null|superadmin",
                            "2|Microscopio B|Usuario Prueba|DEVUELTO|RETURNED|null|null|null|null|null",
                            "3|Monitor C|Usuario Web|PRESTADO|ACTIVE|null|null|null|null|encargado");
                }

                try (ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM borrowers")) {
                    rs.next();
                    assertThat(rs.getInt(1)).isZero();
                }
                try (ResultSet rs = st.executeQuery(
                        "SELECT version, success FROM flyway_schema_history WHERE version = '5'")) {
                    assertThat(rs.next()).isTrue();
                    assertThat(rs.getBoolean("success")).isTrue();
                }
            }
        } finally {
            borrarBase(DB_EXISTENTE);
        }
    }

    @Test
    void migraBaseVaciaHastaV5YCreaEstructuraCompleta() throws Exception {
        crearBase(DB_VACIA);
        try {
            flyway(DB_VACIA, null).migrate();

            try (Connection connection = conectar(DB_VACIA); Statement st = connection.createStatement()) {
                try (ResultSet rs = st.executeQuery(
                        "SELECT COUNT(*) FROM information_schema.tables "
                                + "WHERE table_schema = '" + DB_VACIA + "' AND table_name IN "
                                + "('usuarios','prestamos','categorias','equipos','borrowers')")) {
                    rs.next();
                    assertThat(rs.getInt(1)).isEqualTo(5);
                }
                try (ResultSet rs = st.executeQuery(
                        "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = '"
                                + DB_VACIA + "' AND table_name = 'prestamos' AND column_name IN "
                                + "('borrower_id','equipment_id_external','equipment_code','equipment_name',"
                                + "'issued_at','due_at','returned_at','created_by','status')")) {
                    rs.next();
                    assertThat(rs.getInt(1)).isEqualTo(9);
                }
                try (ResultSet rs = st.executeQuery(
                        "SELECT COUNT(*) FROM flyway_schema_history WHERE success = 1")) {
                    rs.next();
                    assertThat(rs.getInt(1)).isEqualTo(5);
                }
                try (ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM borrowers")) {
                    rs.next();
                    assertThat(rs.getInt(1)).isZero();
                }
            }
        } finally {
            borrarBase(DB_VACIA);
        }
    }

    private Flyway flyway(String database, MigrationVersion target) {
        var config = Flyway.configure()
                .dataSource(ROOT_URL + "/" + database, ROOT_USER, ROOT_PASSWORD)
                .locations("classpath:db/migration")
                .cleanDisabled(false);
        if (target != null) {
            config.target(target);
        }
        return config.load();
    }

    private void crearBase(String database) throws Exception {
        borrarBase(database);
        try (Connection connection = DriverManager.getConnection(ROOT_URL, ROOT_USER, ROOT_PASSWORD);
             Statement st = connection.createStatement()) {
            st.executeUpdate("CREATE DATABASE `" + database
                    + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci");
        }
    }

    private void borrarBase(String database) {
        try (Connection connection = DriverManager.getConnection(ROOT_URL, ROOT_USER, ROOT_PASSWORD);
             Statement st = connection.createStatement()) {
            st.executeUpdate("DROP DATABASE IF EXISTS `" + database + "`");
        } catch (Exception ignored) {
            // La limpieza no debe ocultar el resultado de la prueba.
        }
    }

    private Connection conectar(String database) throws Exception {
        return DriverManager.getConnection(ROOT_URL + "/" + database, ROOT_USER, ROOT_PASSWORD);
    }

    private static String valor(String nombre, String porDefecto) {
        String valor = System.getenv(nombre);
        return valor == null || valor.isBlank() ? porDefecto : valor;
    }
}
