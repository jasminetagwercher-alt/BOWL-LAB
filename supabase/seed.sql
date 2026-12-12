-- In psql inject the JSON array from data.js as a quoted variable (see README).
begin;
create temporary table raw_data as select :'catalog'::jsonb as j;
insert into food_items select f->>0,f->>1,'MRI BLS 4.0 (2025)' from raw_data, lateral jsonb_array_elements(j->1) f;
insert into food_nutrients select f->>0,n,(f->>(idx::int+1))::numeric from raw_data,lateral jsonb_array_elements(j->1) f,lateral jsonb_array_elements_text(j->0) with ordinality as labels(n,idx);
commit;
