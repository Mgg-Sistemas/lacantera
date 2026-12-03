begin;
alter table public.articulos
  add constraint articulos_categoria_especifica
  check (categoria is not null and upper(btrim(categoria)) not in ('', 'GENERAL'));

alter table public.categorias_articulo
  add constraint categorias_articulo_nombre_especifico
  check (upper(btrim(codigo)) not in ('', 'GENERAL') and upper(btrim(etiqueta)) not in ('', 'GENERAL'));
commit;
