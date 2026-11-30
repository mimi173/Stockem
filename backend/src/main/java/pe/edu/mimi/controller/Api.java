package pe.edu.mimi.controller;
import pe.edu.mimi.repository.Store;import pe.edu.mimi.service.VentaService;import jakarta.servlet.http.*;import org.springframework.web.bind.annotation.*;import org.springframework.http.*;import org.springframework.web.server.ResponseStatusException;import java.sql.SQLException;import java.util.*;
@RestController @RequestMapping("/api") public class Api {
 private final Store store;public Api(Store store){this.store=store;}
 record Login(String usuario,String clave){} record Product(int codigo,String nombre,double precio,int stock,String tipo){} record Supplier(int codigo,String nombre,int producto){}
 private Map<?,?> user(HttpServletRequest r){var s=r.getSession(false);if(s==null||s.getAttribute("user")==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Inicia sesión");return (Map<?,?>)s.getAttribute("user");}
 private void write(HttpServletRequest r){if(!"web".equals(r.getHeader("X-Mimi-Client")))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Solicitud no permitida");}
 @GetMapping("/health") public Map<String,String> health(){return Map.of("status","ok");}
 @PostMapping("/login") public Object login(@RequestBody Login l,HttpServletRequest r)throws SQLException{write(r);if(l.usuario()==null||l.clave()==null)throw new IllegalArgumentException("Completa tus credenciales");var u=store.login(l.usuario(),l.clave());if(u==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Credenciales incorrectas");var old=r.getSession(false);if(old!=null)old.invalidate();r.getSession(true).setAttribute("user",u);return u;}
 @GetMapping("/me") public Object me(HttpServletRequest r){return user(r);}
 @PostMapping("/logout") public Object logout(HttpServletRequest r){write(r);var s=r.getSession(false);if(s!=null)s.invalidate();return Map.of("ok",true);}
 @GetMapping("/products") public Object products(HttpServletRequest r)throws SQLException{user(r);return store.products();}
 private void validate(Product p){if(p.codigo()<=0||p.nombre()==null||p.nombre().isBlank()||p.tipo()==null||p.tipo().isBlank()||!Double.isFinite(p.precio())||p.precio()<0||p.stock()<0)throw new IllegalArgumentException("Datos del producto inválidos");}
 private Map<String,Boolean> ok(int n){if(n==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Registro no encontrado");return Map.of("ok",true);}
 @PostMapping("/products") public Object add(@RequestBody Product p,HttpServletRequest r)throws SQLException{user(r);write(r);validate(p);return ok(store.update("INSERT INTO TB_PRODUCTO VALUES(?,?,?,?,?)",p.codigo(),p.nombre().strip(),p.precio(),p.stock(),p.tipo().strip()));}
 @PutMapping("/products/{id}") public Object edit(@PathVariable int id,@RequestBody Product p,HttpServletRequest r)throws SQLException{user(r);write(r);validate(p);return ok(store.update("UPDATE TB_PRODUCTO SET descripPro=?,precioUPro=?,stockPro=?,tipoPro=? WHERE codPro=?",p.nombre().strip(),p.precio(),p.stock(),p.tipo().strip(),id));}
 @DeleteMapping("/products/{id}") public Object delete(@PathVariable int id,HttpServletRequest r)throws SQLException{user(r);write(r);return ok(store.update("DELETE FROM TB_PRODUCTO WHERE codPro=?",id));}
 @GetMapping("/suppliers") public Object suppliers(HttpServletRequest r)throws SQLException{user(r);return store.suppliers();}
 private void validate(Supplier s){if(s.codigo()<=0||s.nombre()==null||s.nombre().isBlank()||s.producto()<=0)throw new IllegalArgumentException("Datos del proveedor inválidos");}
 @PostMapping("/suppliers") public Object addSupplier(@RequestBody Supplier s,HttpServletRequest r)throws SQLException{user(r);write(r);validate(s);return ok(store.update("INSERT INTO TB_PROVEEDOR VALUES(?,?,?)",s.codigo(),s.nombre().strip(),s.producto()));}
 @PutMapping("/suppliers/{id}") public Object editSupplier(@PathVariable int id,@RequestBody Supplier s,HttpServletRequest r)throws SQLException{user(r);write(r);validate(s);return ok(store.update("UPDATE TB_PROVEEDOR SET nombreProve=?,codProd=? WHERE codProve=?",s.nombre().strip(),s.producto(),id));}
 @DeleteMapping("/suppliers/{id}") public Object deleteSupplier(@PathVariable int id,HttpServletRequest r)throws SQLException{user(r);write(r);return ok(store.update("DELETE FROM TB_PROVEEDOR WHERE codProve=?",id));}
 @GetMapping("/sales") public Object sales(HttpServletRequest r)throws SQLException{user(r);return store.sales();}
 @GetMapping("/sales/{id}") public Object details(@PathVariable long id,HttpServletRequest r)throws SQLException{user(r);var sale=store.sales().stream().filter(s->((Number)s.get("codigo")).longValue()==id).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Venta no encontrada"));return Map.of("sale",sale,"items",store.details(id));}
 @PostMapping("/sales") public Object sell(@RequestBody VentaService.Pedido p,HttpServletRequest r)throws SQLException{var u=user(r);write(r);return Map.of("codigo",VentaService.registrar(p,((Number)u.get("id")).longValue()));}
 @PostMapping("/sales/{id}/cancel") public Object cancel(@PathVariable long id,HttpServletRequest r)throws SQLException{user(r);write(r);VentaService.anular(id);return Map.of("ok",true);}
 @ExceptionHandler(IllegalArgumentException.class) public ResponseEntity<?> invalid(IllegalArgumentException e){return ResponseEntity.badRequest().body(Map.of("message",e.getMessage()==null?"Datos inválidos":e.getMessage()));}
 @ExceptionHandler(SQLException.class) public ResponseEntity<?> db(SQLException e){return ResponseEntity.status(409).body(Map.of("message","No se pudo guardar. Revisa códigos duplicados, relaciones o datos inválidos."));}
 @ExceptionHandler(ResponseStatusException.class) public ResponseEntity<?> status(ResponseStatusException e){return ResponseEntity.status(e.getStatusCode()).body(Map.of("message",e.getReason()==null?"Error":e.getReason()));}
}
