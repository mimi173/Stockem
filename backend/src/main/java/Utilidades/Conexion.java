package Utilidades;
import java.sql.*;import java.nio.file.*;
public final class Conexion {
 private Conexion(){}
 public static Connection Conectar() throws SQLException {
  Path p=Path.of(System.getProperty("mimi.db",System.getenv().getOrDefault("MIMI_DB","data/tecpro.db"))).toAbsolutePath();
  try{Files.createDirectories(p.getParent());}catch(java.io.IOException e){throw new SQLException(e);}
  Connection c=DriverManager.getConnection("jdbc:sqlite:"+p);try(Statement s=c.createStatement()){s.execute("PRAGMA foreign_keys=ON");s.execute("PRAGMA busy_timeout=5000");}catch(SQLException e){c.close();throw e;}return c;
 }
}
