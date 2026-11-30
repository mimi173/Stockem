package pe.edu.mimi.service;
import Utilidades.Conexion;import Clases.*;import java.sql.*;import java.util.*;import java.time.*;import static pe.edu.mimi.repository.Store.*;
/** Adaptación de VentaService original: transacción y precios calculados en servidor. */
public final class VentaService {
 public record Item(int codigo,int cantidad){}
 public record Pedido(long documento,String cliente,String razon,String correo,List<Item> items){}
 public static synchronized int registrar(Pedido p,long trabajador)throws SQLException{
  if(p==null||p.documento()<=0||p.cliente()==null||p.cliente().isBlank()||p.items()==null||p.items().isEmpty())throw new IllegalArgumentException("Complete cliente y artículos.");
  Map<Integer,Integer> cantidades=new LinkedHashMap<>();for(Item i:p.items()){if(i==null||i.codigo()<=0||i.cantidad()<=0)throw new IllegalArgumentException("Artículo inválido.");cantidades.merge(i.codigo(),i.cantidad(),Math::addExact);}
  Cliente cliente=new Cliente(p.documento(),p.cliente().strip(),p.razon()==null||p.razon().isBlank()?p.cliente():p.razon(),p.correo());
  try(Connection c=Conexion.Conectar()){c.setAutoCommit(false);try{
   update(c,"INSERT INTO TB_CLIENTE VALUES(?,?,?,?) ON CONFLICT(rucCli) DO UPDATE SET nombreCli=excluded.nombreCli,razonCli=excluded.razonCli,correoCli=excluded.correoCli",cliente.getCodigo(),cliente.getNombre(),cliente.getRazonSocial(),cliente.getCorreo());
   int id=((Number)query(c,"SELECT COALESCE(MAX(codFact),0)+1 AS id FROM TB_FACTURA").get(0).get("id")).intValue();
   Factura f=new Factura(id,LocalDateTime.now(ZoneId.of("America/Lima")).withNano(0).toString(),cliente.getCodigo(),trabajador);update(c,"INSERT INTO TB_FACTURA VALUES(?,?,?,?)",f.getCodigoFactura(),f.getFechaEmision(),f.getRucCli(),f.getIdTrabajador());
   for(var e:cantidades.entrySet()){var rows=query(c,"SELECT precioUPro FROM TB_PRODUCTO WHERE codPro=?",e.getKey());if(rows.isEmpty()||update(c,"UPDATE TB_PRODUCTO SET stockPro=stockPro-? WHERE codPro=? AND stockPro>=?",e.getValue(),e.getKey(),e.getValue())!=1)throw new IllegalArgumentException("Stock insuficiente: "+e.getKey());Venta v=new Venta(id,e.getKey(),e.getValue(),((Number)rows.get(0).get("precioUPro")).doubleValue());update(c,"INSERT INTO TB_VENTA_PRODUCTO VALUES(?,?,?,?)",v.getNumeroFactura(),v.getCodigoPro(),v.getCantidad(),v.getPrecioVenta());}c.commit();return id;
  }catch(SQLException|RuntimeException e){c.rollback();throw e;}}
 }
 public static synchronized void anular(long id)throws SQLException{try(Connection c=Conexion.Conectar()){c.setAutoCommit(false);try{if(query(c,"SELECT codFact FROM TB_FACTURA WHERE codFact=?",id).isEmpty())throw new IllegalArgumentException("Venta inexistente.");if(update(c,"INSERT INTO TB_VENTA_ANULADA VALUES(?) ON CONFLICT(codFact) DO NOTHING",id)!=1)throw new IllegalArgumentException("Venta ya anulada.");update(c,"UPDATE TB_PRODUCTO SET stockPro=stockPro+(SELECT cantidad FROM TB_VENTA_PRODUCTO WHERE codFac=? AND codProd=codPro) WHERE codPro IN (SELECT codProd FROM TB_VENTA_PRODUCTO WHERE codFac=?)",id,id);c.commit();}catch(SQLException|RuntimeException e){c.rollback();throw e;}}}
}
