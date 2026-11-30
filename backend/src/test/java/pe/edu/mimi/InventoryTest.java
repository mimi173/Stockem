package pe.edu.mimi;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import java.nio.file.Path;
import java.util.List;
import pe.edu.mimi.repository.Store;
import pe.edu.mimi.service.VentaService;
import pe.edu.mimi.service.VentaService.*;
import static org.junit.jupiter.api.Assertions.*;
class InventoryTest {
 @TempDir Path temp; Store store;
 @BeforeEach void setup() throws Exception {System.setProperty("mimi.db",temp.resolve("test.db").toString());store=new Store();store.initialize("test-password",true);}
 @AfterEach void cleanup(){System.clearProperty("mimi.db");}
 int stock(int id)throws Exception{return ((Number)store.query("SELECT stockPro AS stock FROM TB_PRODUCTO WHERE codPro=?",id).get(0).get("stock")).intValue();}
 Pedido pedido(Item... items){return new Pedido(12345678L,"Cliente prueba","Cliente prueba","",List.of(items));}
 @Test void login()throws Exception{assertNotNull(store.login("admin","test-password"));assertNull(store.login("admin","invalid"));}
 @Test void ventaConsolidaYDescuenta()throws Exception{int before=stock(101);int id=VentaService.registrar(pedido(new Item(101,2),new Item(101,3)),1);assertEquals(before-5,stock(101));assertEquals(1,store.details(id).size());assertEquals(5,((Number)store.details(id).get(0).get("cantidad")).intValue());}
 @Test void rollbackSiFaltaStock()throws Exception{int before=stock(101);assertThrows(IllegalArgumentException.class,()->VentaService.registrar(pedido(new Item(101,2),new Item(102,999)),1));assertEquals(before,stock(101));assertTrue(store.sales().isEmpty());assertTrue(store.query("SELECT * FROM TB_CLIENTE").isEmpty());}
 @Test void anularUnaSolaVez()throws Exception{int before=stock(101);int id=VentaService.registrar(pedido(new Item(101,2)),1);VentaService.anular(id);assertEquals(before,stock(101));assertThrows(IllegalArgumentException.class,()->VentaService.anular(id));assertEquals(before,stock(101));assertEquals("Anulada",store.sales().get(0).get("estado"));}
 @Test void proveedorNoPuedeReferirProductoInexistente(){assertThrows(java.sql.SQLException.class,()->store.update("INSERT INTO TB_PROVEEDOR VALUES(99,'Prueba',999999)"));}
}
