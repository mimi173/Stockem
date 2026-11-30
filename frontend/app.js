'use strict';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), money=n=>new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(Number(n)||0);
let products=[],suppliers=[],sales=[],cart=new Map(),page='home',user=null;
async function api(path,method='GET',body){let r=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json','X-Mimi-Client':'web'},credentials:'same-origin',...(body===undefined?{}:{body:JSON.stringify(body)})});let d=await r.json().catch(()=>({}));if(!r.ok){if(r.status===401&&path!='/login')showLogin();throw Error(d.message||'No se pudo conectar con el servidor.');}return d;}
function showLogin(){user=null;cart.clear();$('app').classList.add('hidden');$('login').classList.remove('hidden');}
function notify(message,bad=false){$('notice').innerHTML=`<div class="notice ${bad?'bad':''}">${esc(message)}</div>`;}
async function refresh(){[products,suppliers,sales]=await Promise.all([api('/products'),api('/suppliers'),api('/sales')]);}
const titles={home:'Panel general',products:'Inventario',shop:'Tienda',suppliers:'Proveedores',sales:'Registros de ventas',reports:'Reportes'};
async function enter(u){user=u;$('username').textContent=u.nombre;$('login').classList.add('hidden');$('app').classList.remove('hidden');await navigate('home');}
async function navigate(p){page=p;$('title').textContent=titles[p];$('crumb').textContent='STOCKEM / '+titles[p].toUpperCase();$('notice').innerHTML='';document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===p));try{await refresh();render();}catch(e){notify(e.message,true);}}
function render(){({home,products:inventory,shop,suppliers:supplierPage,sales:records,reports}[page])();}
function table(headers,rows){return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${headers.length}" class="empty">No hay registros.</td></tr>`}</tbody></table></div>`;}
const tr=(...cells)=>`<tr>${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`;
const tag=(s,c='')=>`<span class="tag ${c}">${esc(s)}</span>`;
const btn=(label,action,id,cls='')=>`<button class="${cls}" data-action="${action}" data-id="${Number(id)}">${esc(label)}</button>`;
function metric(t,v){return `<div class="metric"><small>${esc(t)}</small><strong>${esc(v)}</strong></div>`;}
function confirmed(){return sales.filter(s=>s.estado==='Confirmada');}
function home(){let low=products.filter(p=>p.stock<=5);$('content').innerHTML=`<div class="hero"><small class="eyebrow">GESTIÓN INTELIGENTE / 2.0</small><h2>Todo tu negocio, en un solo lugar.</h2><p>Consulta existencias y administra tus ventas en tiempo real.</p></div><div class="metrics">${metric('Productos',products.length)}${metric('Unidades en stock',products.reduce((a,p)=>a+p.stock,0))}${metric('Ventas confirmadas',confirmed().length)}${metric('Ingresos registrados',money(confirmed().reduce((a,s)=>a+s.total,0)))}</div><div class="two"><section class="panel"><div class="panel-head"><h2>Stock bajo</h2>${tag('≤ 5 unidades','low')}</div>${table(['Producto','Stock'],low.map(p=>tr(esc(p.nombre),tag(p.stock,'low'))))}</section><section class="panel"><div class="panel-head"><h2>Últimas ventas</h2></div>${table(['N.º','Cliente','Total'],sales.slice(0,5).map(s=>tr(s.codigo,esc(s.cliente),money(s.total))))}</section></div>`;}
function inventory(){ $('content').innerHTML=`<section class="panel"><div class="panel-head"><div><h2>Catálogo de productos</h2><p>Controla precios, categorías y existencias.</p></div>${btn('+ Nuevo producto','productEdit',0,'primary')}</div><div class="toolbar"><input id="productSearch" placeholder="Buscar por código, nombre o tipo" aria-label="Buscar productos"></div><div id="productTable"></div></section>`;productRows();$('productSearch').oninput=productRows;}
function productRows(){let q=$('productSearch').value.toLowerCase();$('productTable').innerHTML=table(['Código','Producto','Categoría','Precio','Stock','Acciones'],products.filter(p=>`${p.codigo} ${p.nombre} ${p.tipo}`.toLowerCase().includes(q)).map(p=>tr(p.codigo,esc(p.nombre),esc(p.tipo),money(p.precio),tag(p.stock,p.stock<=5?'low':'good'),`<div class="actions">${btn('Editar','productEdit',p.codigo)}${btn('Eliminar','productDelete',p.codigo,'danger')}</div>`)));}
function openModal(html){$('modalContent').innerHTML=html;$('modal').showModal();}
function field(n,t,v='',type='text',extra=''){return `<label>${esc(t)}<input name="${n}" type="${type}" value="${esc(v)}" ${extra}></label>`;}
/* ==========================================
   STOCKEM | REGISTRO Y EDICIÓN DE PRODUCTOS
   ========================================== */

function productEdit(id) {

    const p = products.find(x => x.codigo === id) || {};

    // 01. GENERAR CÓDIGO AUTOMÁTICO

    const siguienteCodigo = Math.max(
        99,
        ...products.map(x => Number(x.codigo) || 0)
    ) + 1;

    const codigoProducto = id
        ? p.codigo
        : siguienteCodigo;


    // 02. OBTENER CATEGORÍAS EXISTENTES

    const categoriasBase = [
        'Tecnología',
        'Útiles escolares',
        'Accesorios',
        'Papelería',
        'Hogar',
        'Otros'
    ];

    const categorias = [...new Set([
        ...categoriasBase,
        ...products.map(x => String(x.tipo || '').trim())
    ].filter(Boolean))];

    categorias.sort((a, b) =>
        a.localeCompare(b, 'es')
    );


    // 03. CREAR FORMULARIO

    openModal(`

        <h2>${id ? 'Editar producto' : 'Nuevo producto'}</h2>

        <p>
            ${id
        ? 'Actualiza la información del producto.'
        : 'Registra un nuevo artículo en Stockem ✦'}
        </p>

        <form id="editForm" class="form-grid">


            <!-- CÓDIGO AUTOMÁTICO -->

            <label>

                Código del producto

                <input
                    name="codigo"
                    type="number"
                    value="${codigoProducto}"
                    min="${id ? 1 : 100}"
                    step="1"
                    required
                    ${id ? 'readonly' : ''}
                >

                <small class="code-hint">
                    ${id
        ? 'Código del producto registrado'
        : '✦ Código sugerido automáticamente'}
                </small>

            </label>


            <!-- NOMBRE -->

            ${field(
        'nombre',
        'Nombre del producto',
        p.nombre,
        'text',
        'required maxlength="150"'
    )}


            <!-- PRECIO -->

            ${field(
        'precio',
        'Precio (S/)',
        p.precio,
        'number',
        'required min="0" step="0.01"'
    )}


            <!-- STOCK -->

            ${field(
        'stock',
        'Stock',
        p.stock,
        'number',
        'required min="0" step="1"'
    )}


            <!-- COMBOBOX DE CATEGORÍAS -->

            <label class="span">

                Categoría

                <select
                    name="tipo"
                    id="categoriaSelect"
                    required
                >

                    <option value="">
                        Seleccionar categoría
                    </option>

                    ${categorias.map(categoria => `

                        <option
                            value="${esc(categoria)}"
                            ${p.tipo === categoria
        ? 'selected'
        : ''}
                        >
                            ${esc(categoria)}
                        </option>

                    `).join('')}

                    <option value="__nueva__">
                        + Añadir nueva categoría
                    </option>

                </select>

            </label>


            <!-- NUEVA CATEGORÍA -->

            <label
                id="nuevaCategoriaBox"
                class="span hidden"
            >

                Nombre de la nueva categoría

                <input
                    type="text"
                    id="nuevaCategoria"
                    name="nuevaCategoria"
                    placeholder="Ejemplo: Electrodomésticos"
                    maxlength="100"
                    disabled
                >

            </label>


            <!-- GUARDAR -->

            <button
                type="submit"
                class="primary span"
            >
                ${id
        ? 'Guardar cambios'
        : 'Guardar producto'}
            </button>

        </form>

        <p id="modalError" class="error"></p>

    `);


    // 04. MOSTRAR CAMPO DE NUEVA CATEGORÍA

    const select = $('categoriaSelect');
    const caja = $('nuevaCategoriaBox');
    const nuevaCategoria = $('nuevaCategoria');

    select.onchange = () => {

        const agregarNueva =
            select.value === '__nueva__';

        caja.classList.toggle(
            'hidden',
            !agregarNueva
        );

        nuevaCategoria.required = agregarNueva;
        nuevaCategoria.disabled = !agregarNueva;

        if (agregarNueva) {
            nuevaCategoria.focus();
        } else {
            nuevaCategoria.value = '';
        }

    };


    // 05. VALIDAR Y GUARDAR PRODUCTO

    bindSave(id, 'products', d => {

        const codigo = Number(d.codigo);

        const repetido = products.some(
            x => Number(x.codigo) === codigo
                && Number(x.codigo) !== Number(id)
        );

        if (repetido) {
            throw Error(
                'Este código ya pertenece a otro producto.'
            );
        }

        if (
            !Number.isSafeInteger(codigo) ||
            codigo < (id ? 1 : 100)
        ) {
            throw Error('Ingresa un código válido.');
        }

        let categoria = d.tipo === '__nueva__'
            ? (d.nuevaCategoria || '').trim()
            : d.tipo;

        if (!categoria || categoria.length > 100) {
            throw Error(
                'Ingresa una categoría válida.'
            );
        }

        // Reutilizar una categoría si ya existe
        // con diferente uso de mayúsculas.

        const existente = categorias.find(
            x => x.localeCompare(
                categoria,
                'es',
                { sensitivity: 'base' }
            ) === 0
        );

        categoria = existente || categoria;


        // Enviar los campos que reconoce el backend.

        return {
            codigo: codigo,
            nombre: d.nombre.trim(),
            precio: Number(d.precio),
            stock: Number(d.stock),
            tipo: categoria
        };

    });

}

function bindSave(id,path,transform){$('editForm').onsubmit=async e=>{e.preventDefault();let b=e.submitter;b.disabled=true;try{await api('/'+path+(id?'/'+id:''),id?'PUT':'POST',transform(Object.fromEntries(new FormData(e.target))));$('modal').close();await refresh();render();notify('Cambios guardados.');}catch(err){$('modalError').textContent=err.message;}finally{b.disabled=false;}};}
function supplierPage(){$('content').innerHTML=`<section class="panel"><div class="panel-head"><div><h2>Directorio de proveedores</h2><p>Relaciona cada proveedor con un producto del catálogo.</p></div>${btn('+ Nuevo proveedor','supplierEdit',0,'primary')}</div>${table(['Código','Proveedor','Producto asociado','Acciones'],suppliers.map(p=>tr(p.codigo,esc(p.nombre),esc(p.nombreProducto),`<div class="actions">${btn('Editar','supplierEdit',p.codigo)}${btn('Eliminar','supplierDelete',p.codigo,'danger')}</div>`)))}</section>`;}
function supplierEdit(id){let p=suppliers.find(x=>x.codigo===id)||{};openModal(`<h2>${id?'Editar':'Nuevo'} proveedor</h2><form id="editForm">${field('codigo','Código',p.codigo,'number','min="1" required '+(id?'readonly':''))}${field('nombre','Nombre',p.nombre,'text','required maxlength="150"')}<label>Producto<select name="producto" required><option value="">Seleccionar</option>${products.map(x=>`<option value="${x.codigo}" ${p.producto===x.codigo?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select></label><button class="primary">Guardar proveedor</button></form><p class="error" id="modalError"></p>`);bindSave(id,'suppliers',d=>({...d,codigo:+d.codigo,producto:+d.producto}));}
function shop(){$('content').innerHTML=`<div class="two"><section class="panel"><h2>Productos disponibles</h2><p>Añade artículos al pedido.</p><div class="toolbar"><input id="shopSearch" placeholder="Buscar producto" aria-label="Buscar producto"></div><div id="shopTable"></div></section><section class="panel"><h2>Nueva venta</h2><p>Registra al cliente y confirma los artículos.</p><form id="saleForm" class="form-grid">${field('documento','DNI (8) / RUC (11)','','text','required pattern="([0-9]{8}|[0-9]{11})" inputmode="numeric"')}${field('cliente','Nombre del cliente','','text','required maxlength="150"')}${field('razon','Razón social (opcional)','','text','maxlength="150"')}${field('correo','Correo (opcional)','','email')}<div class="span" id="cart"></div><button class="primary span">Confirmar venta</button></form></section></div>`;shopRows();renderCart();$('shopSearch').oninput=shopRows;$('saleForm').onsubmit=async e=>{e.preventDefault();if(!cart.size){notify('Agrega al menos un producto.',true);return;}let b=e.submitter;b.disabled=true;try{let d=Object.fromEntries(new FormData(e.target));let result=await api('/sales','POST',{...d,documento:+d.documento,items:[...cart].map(([codigo,cantidad])=>({codigo,cantidad}))});cart.clear();await refresh();shop();notify('Venta confirmada. Stock actualizado.');await receipt(result.codigo);}catch(err){notify(err.message,true);}finally{b.disabled=false;}};}
function shopRows(){let q=$('shopSearch').value.toLowerCase();$('shopTable').innerHTML=table(['Producto','Precio','Stock',''],products.filter(p=>`${p.codigo} ${p.nombre}`.toLowerCase().includes(q)).map(p=>tr(esc(p.nombre),money(p.precio),p.stock,`<button data-action="cartAdd" data-id="${p.codigo}" ${p.stock<=0?'disabled':''}>+</button>`)));}
function renderCart(){let total=0;let rows=[...cart].flatMap(([id,n])=>{let p=products.find(x=>x.codigo===id);if(!p)return [];total+=p.precio*n;return [tr(esc(p.nombre),`<input aria-label="Cantidad de ${esc(p.nombre)}" type="number" min="1" max="${p.stock}" value="${n}" data-qty="${id}" style="width:74px">`,money(p.precio*n),btn('×','cartRemove',id,'danger'))];});$('cart').innerHTML=table(['Producto','Cant.','Subtotal',''],rows)+`<div class="panel-head"><b>Total estimado</b><span class="total">${money(total)}</span></div>`;}
function records(){$('content').innerHTML=`<section class="panel"><div class="panel-head"><div><h2>Historial de operaciones</h2><p>Consulta boletas y facturas de demostración; anula operaciones si corresponde.</p></div><button id="export">Exportar CSV</button></div><div class="toolbar"><input id="salesSearch" placeholder="Buscar cliente, razón social, DNI/RUC o número" aria-label="Buscar ventas"><input id="productFilter" type="number" min="1" placeholder="Código de producto (opcional)" aria-label="Código de producto"></div><div id="salesTable"></div></section>`;salesRows();$('salesSearch').oninput=salesRows;$('productFilter').oninput=salesRows;$('export').onclick=()=>exportCSV(filteredSales);}
let filterRun=0, filteredSales=[];async function salesRows(){let run=++filterRun,q=$('salesSearch').value.toLowerCase(),pid=+$('productFilter').value;let list=sales.filter(s=>`${s.codigo} ${s.documento} ${s.cliente} ${s.razon ?? ''}`.toLowerCase().includes(q));if(pid){try{let ds=await Promise.all(list.map(s=>api('/sales/'+s.codigo)));list=list.filter((s,i)=>ds[i].items.some(x=>x.codigo===pid));}catch(e){notify(e.message,true);return;}}if(run!==filterRun||!$('salesTable'))return;filteredSales=list;$('salesTable').innerHTML=table(['N.º','Fecha','Cliente','Total','Estado','Acciones'],list.map(s=>tr(s.codigo,esc(s.fecha),esc(s.cliente),money(s.total),tag(s.estado,s.estado==='Confirmada'?'good':'low'),`<div class="actions">${btn('Comprobante','receipt',s.codigo)}${s.estado==='Confirmada'?btn('Anular','cancel',s.codigo,'danger'):''}</div>`)));}
async function receipt(id) {
    const {sale: s, items} = await api('/sales/' + id);

    // Datos ficticios del emisor para la demostración académica.
    const empresa = 'Comercial Ejemplo Sociedad Anónima (S.A.C)';
    const rucEmpresa = '00000000000';
    const documento = String(s.documento ?? ' 00000000');
    const numero = String(s.codigo).padStart(8, '0');

    openModal(`
        <h2>Comprobante de venta</h2>
        <label>Tipo de comprobante
            <select id="receiptType">
                <option value="boleta">Boleta de venta</option>
                <option value="factura">Factura</option>
            </select>
        </label>
        <br>
        <div id="receiptPreview"></div>
        <br>
        <button type="button" class="primary" id="print">
            Imprimir / guardar PDF
        </button>
    `);

    function actualizarComprobante() {
        const factura = $('receiptType').value === 'factura';
        const tipo = factura ? 'FACTURA' : 'BOLETA DE VENTA';
        const serie = factura ? 'F001' : 'B001';
        const rucCliente = /^\d{11}$/.test(documento);
        const razonCliente = String(s.razon ?? '').trim();
        const datosCliente = factura
            ? `<p><b>Razón social del cliente:</b> ${esc(razonCliente || 'No registrada')}</p>
               <p><b>RUC del cliente:</b> ${esc(rucCliente ? documento : 'No registrado')}</p>`
            : `<p><b>Cliente:</b> ${esc(s.cliente)}</p>
               <p><b>${rucCliente ? 'RUC' : 'DNI / documento'}:</b> ${esc(documento || 'No registrado')}</p>
               ${razonCliente ? `<p><b>Razón social:</b> ${esc(razonCliente)}</p>` : ''}`;

        $('receiptPreview').innerHTML = `
            <div style="text-align:center">
                <h2>Stockem &#10022;</h2>
                <p><b>${esc(empresa)}</b></p>
                <p>RUC de ejemplo: ${esc(rucEmpresa)}</p>
                <p>Lima, Perú</p>
            </div>
            <hr>
            <div style="text-align:center">
                <h3>${tipo}</h3>
                <p><b>${serie}-${esc(numero)}</b></p>
                <p>MODELO DE DEMOSTRACIÓN</p>
            </div>
            <hr>
            <p><b>Fecha:</b> ${esc(s.fecha)}</p>
            <p><b>Estado:</b> ${esc(s.estado)}</p>
            ${datosCliente}
            ${factura && (!rucCliente || !razonCliente) ? '<p class="error">Datos de facturación incompletos. Solo modelo de demostración.</p>' : ''}
            <p><b>Atendido por:</b> ${esc(s.trabajador)}</p>
            <p><b>Moneda:</b> Soles (PEN)</p>
            <hr>
            ${table(['Concepto / descripción', 'Cant.', 'Precio unit.', 'Importe'],
            items.map(x => tr(esc(x.nombre), x.cantidad,
                money(x.precio), money(x.subtotal))))}
            <p class="total" style="text-align:right">TOTAL: ${money(s.total)}</p>
            <hr>
            <div style="text-align:center">
                <p>¡Gracias por su compra!</p>
                <small>Documento interno de demostración. RUC ficticio. Sin validez tributaria ni emisión SUNAT.</small>
            </div>
        `;
    }

    $('receiptType').onchange = actualizarComprobante;
    $('print').onclick = () => {
        $('printArea').innerHTML = $('receiptPreview').innerHTML;
        window.print();
    };
    actualizarComprobante();
}
function reports(){let c=confirmed(),total=c.reduce((a,s)=>a+s.total,0),cats=Object.create(null);for(let p of products)cats[p.tipo]=(cats[p.tipo]||0)+p.stock;let max=Math.max(1,...Object.values(cats));$('content').innerHTML=`<div class="metrics">${metric('Ventas confirmadas',c.length)}${metric('Ingresos',money(total))}${metric('Ticket promedio',money(c.length?total/c.length:0))}${metric('Ventas anuladas',sales.length-c.length)}</div><div class="two"><section class="panel"><h2>Unidades por categoría</h2>${Object.entries(cats).map(([k,v])=>`<p>${esc(k)} · ${v}</p><div class="bar"><span style="width:${v/max*100}%"></span></div>`).join('')||'<p>No hay productos.</p>'}</section><section class="panel"><h2>Valor del inventario a precio de venta</h2><p class="total">${money(products.reduce((a,p)=>a+p.stock*p.precio,0))}</p><p>No equivale a utilidad ni costo de adquisición.</p><button id="exportReport">Descargar ventas CSV</button></section></div>`;$('exportReport').onclick=()=>exportCSV(c);}
function exportCSV(list){let keys=['codigo','fecha','cliente','documento','total','estado'];let cell=v=>'"'+String(v??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';let csv=[keys.join(','),...list.map(x=>keys.map(k=>cell(x[k])).join(','))].join('\r\n');let u=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=u;a.download='stockem-ventas.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('loginForm').onsubmit=async e=>{e.preventDefault();let b=e.submitter;b.disabled=true;$('loginError').textContent='';try{await enter(await api('/login','POST',Object.fromEntries(new FormData(e.target))));e.target.reset();}catch(err){$('loginError').textContent=err.message;}finally{b.disabled=false;}};
$('nav').onclick=e=>{let b=e.target.closest('[data-page]');if(b)navigate(b.dataset.page);};$('logout').onclick=async()=>{try{await api('/logout','POST');showLogin();}catch(e){notify(e.message,true);}};$('closeModal').onclick=()=>$('modal').close();
$('content').addEventListener('change',e=>{if(e.target.dataset.qty){let id=+e.target.dataset.qty,p=products.find(x=>x.codigo===id),n=+e.target.value;if(p&&Number.isInteger(n)&&n>=1&&n<=p.stock)cart.set(id,n);else notify('Cantidad fuera del stock disponible.',true);renderCart();}});
$('content').addEventListener('click',async e=>{let b=e.target.closest('[data-action]');if(!b)return;let id=+b.dataset.id,a=b.dataset.action;try{if(a==='productEdit')productEdit(id);else if(a==='supplierEdit')supplierEdit(id);else if(a==='receipt')await receipt(id);else if(a==='cartAdd'){let p=products.find(x=>x.codigo===id),n=(cart.get(id)||0)+1;if(n>p.stock)throw Error('Stock insuficiente.');cart.set(id,n);renderCart();}else if(a==='cartRemove'){cart.delete(id);renderCart();}else if(a==='productDelete'||a==='supplierDelete'){if(!confirm('¿Eliminar este registro?'))return;await api('/'+(a==='productDelete'?'products':'suppliers')+'/'+id,'DELETE');await refresh();render();notify('Registro eliminado.');}else if(a==='cancel'){if(!confirm('¿Anular la venta y devolver las unidades al inventario?'))return;await api('/sales/'+id+'/cancel','POST');await refresh();render();notify('Venta anulada y stock restaurado.');}}catch(err){notify(err.message,true);}});
api('/me').then(enter).catch(()=>showLogin());