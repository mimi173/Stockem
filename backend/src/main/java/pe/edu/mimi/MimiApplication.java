package pe.edu.mimi;
import org.springframework.boot.SpringApplication;import org.springframework.boot.autoconfigure.SpringBootApplication;import org.springframework.context.annotation.Bean;import org.springframework.boot.ApplicationRunner;import pe.edu.mimi.repository.Store;
@SpringBootApplication public class MimiApplication {
 public static void main(String[] args){SpringApplication.run(MimiApplication.class,args);}
 @Bean Store store(){return new Store();}
 @Bean ApplicationRunner init(Store s){return args->s.initialize(System.getenv().getOrDefault("MIMI_DEMO_PASSWORD","MimiDemo2026!"),Boolean.parseBoolean(System.getenv().getOrDefault("MIMI_SEED_DEMO","true")));}
}
