package pe.edu.mimi.repository;
import Utilidades.*;import java.sql.*;import java.util.*;import java.nio.charset.StandardCharsets;
public class Store {
 public static List<Map<String,Object>> query(Connection c,String sql,Object... args)throws SQLException{try(PreparedStatement p=c.prepareStatement(sql)){bind(p,args);try(ResultSet r=p.executeQuery()){List<Map<String,Object>> out=new ArrayList<>();var m=r.getMetaData();while(r.next()){Map<String,Object> row=new LinkedHashMap<>();for(int i=1;i<=m.getColumnCount();i++)row.put(m.getColumnLabel(i),r.getObject(i));out.add(row);}return out;}}}
 public static int update(Connection c,String sql,Object... args)throws SQLException{try(PreparedStatement p=c.prepareStatement(sql)){bind(p,args);return p.executeUpdate();}}
 private static void bind(PreparedStatement p,Object[] args)throws SQLException{for(int i=0;i<args.length;i++)p.setObject(i+1,args[i]);}
 public List<Map<String,Object>> query(String sql,Object... args)throws SQLException{try(Connection c=Conexion.Conectar()){return query(c,sql,args);}}
 public int update(String sql,Object... args)throws SQLException{try(Connection c=Conexion.Conectar()){return update(c,sql,args);}}
 public void initialize(String password,boolean demo)throws Exception{
  try(var in=Store.class.getResourceAsStream("/schema.sql");Connection c=Conexion.Conectar();Statement s=c.createStatement()){
   for(String sql:new String(Objects.requireNonNull(in).readAllBytes(),StandardCharsets.UTF_8).split(";"))if(!sql.isBlank())s.execute(sql);
   if(demo&&query(c,"SELECT idTbj FROM TB_TRABAJADOR LIMIT 1").isEmpty()){c.setAutoCommit(false);try{
    update(c,"INSERT INTO TB_TRABAJADOR VALUES(1,'Administrador demo','admin',?,'ADMIN')",Autenticacion.hash(password.toCharArray()));
    if(query(c,"SELECT codPro FROM TB_PRODUCTO LIMIT 1").isEmpty()){update(c,"INSERT INTO TB_PRODUCTO VALUES(101,'Cuaderno A5',8.50,24,'Papelería'),(102,'Lapicero gel',3.90,40,'Papelería'),(103,'Organizador',19.90,5,'Accesorios'),(104,'Agenda semanal',24.90,12,'Papelería')");update(c,"INSERT INTO TB_PROVEEDOR VALUES(1,'Distribuidora Demo',101)");}c.commit();}catch(Exception e){c.rollback();throw e;}}
  }
 }
 public Map<String,Object> login(String user,String pass)throws SQLException{if(Autenticacion.ingresar(user,pass.toCharArray())==null)return null;var r=query("SELECT idTbj AS id,nombreTbj AS nombre,usuarioTbj AS usuario,tipoTbj AS tipo FROM TB_TRABAJADOR WHERE usuarioTbj=?",user);return r.isEmpty()?null:r.get(0);}
 public List<Map<String,Object>> products()throws SQLException{return query("SELECT codPro AS codigo,descripPro AS nombre,precioUPro AS precio,stockPro AS stock,tipoPro AS tipo FROM TB_PRODUCTO ORDER BY codPro");}
 public List<Map<String,Object>> suppliers()throws SQLException{return query("SELECT s.codProve AS codigo,s.nombreProve AS nombre,s.codProd AS producto,p.descripPro AS nombreProducto FROM TB_PROVEEDOR s JOIN TB_PRODUCTO p ON p.codPro=s.codProd ORDER BY s.codProve");}
 public List<Map<String,Object>> sales()throws SQLException{return query("SELECT f.codFact AS codigo,f.fechaEFact AS fecha,c.rucCli AS documento,c.nombreCli AS cliente,c.razonCli AS razon,t.nombreTbj AS trabajador,CASE WHEN a.codFact IS NULL THEN 'Confirmada' ELSE 'Anulada' END AS estado,COALESCE(SUM(d.cantidad*d.precioVenta),0) AS total FROM TB_FACTURA f JOIN TB_CLIENTE c ON c.rucCli=f.rucClien JOIN TB_TRABAJADOR t ON t.idTbj=f.idTbja LEFT JOIN TB_VENTA_PRODUCTO d ON d.codFac=f.codFact LEFT JOIN TB_VENTA_ANULADA a ON a.codFact=f.codFact GROUP BY f.codFact ORDER BY f.codFact DESC");}
 public List<Map<String,Object>> details(long id)throws SQLException{return query("SELECT d.codProd AS codigo,p.descripPro AS nombre,d.cantidad AS cantidad,d.precioVenta AS precio,d.cantidad*d.precioVenta AS subtotal FROM TB_VENTA_PRODUCTO d JOIN TB_PRODUCTO p ON p.codPro=d.codProd WHERE d.codFac=? ORDER BY d.codProd",id);}
}
