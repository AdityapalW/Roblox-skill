const groups = [
  ['Episode 7', [["ep7-commander","Knight Commander","#40414a","#554f4c","#302b2a","ep7","commander","ep7"],["ep7-guard","Town guard","#a8b5bd","#554f4c","#302b2a","ep7","guard","ep7"],["ep7-knight","Ring Knight","#272635","#554f4c","#302b2a","ep7","knight","ep7"],["ep7-grandpa","Grandpa • sweeper","#837969","#554f4c","#302b2a","ep7","grandpa","ep7"],["ep7-liam","Liam • sweeper","#948878","#554f4c","#302b2a","ep7","liam","ep7"],["ep7-priest","Priest","#242631","#554f4c","#302b2a","ep7","priest","ep7"]]],
  ['Everyday', [
    ['streetwear','Modern streetwear','#859f8b','#778e7b','#d5ded0','hoodie','beanie','cargo','crossbody'],
    ['smart-casual','Smart casual','#263c5d','#b9a47f','#f6f3e8','sweater','','chinos','watch'],
    ['loungewear','Cozy loungewear','#c2b6a2','#9c9ea5','#c1b29c','fleece','headphones','joggers'],
    ['athleisure','Athleisure','#42464e','#343941','#8b959c','tank','sweatband','shorts','duffel'],
    ['preppy','Preppy college','#762a38','#b1a495','#382921','varsity','','skirt','tote'],
    ['senior','Senior casual','#886449','#9b9383','#554d43','cardigan','reading-glasses','chinos'],
  ]],
  ['Corporate, retail and service', [
    ['executive','Office executive','#23354f','#23354f','#232228','suit','','chinos','briefcase'],
    ['developer','Tech developer','#33383c','#355372','#858589','quarter-zip','','denim','laptop-pack'],
    ['barista','Barista','#777876','#333638','#262729','bib-apron','','chinos','name-tag'],
    ['cashier','Fast-food cashier','#b62d35','#26292d','#252429','waist-apron','visor','chinos'],
    ['courier','Delivery courier','#35618e','#313741','#665a46','courier-vest','','shorts','scanner'],
  ]],
  ['Emergency, medical and security', [
    ['police','Police officer','#21314a','#202c3f','#242831','police','police-cap','utility','duty-belt'],
    ['firefighter','Firefighter','#b39869','#b39869','#303234','bunker','fire-helmet','bunker','harness'],
    ['doctor','Doctor','#f1f0e8','#6f9ac2','#6089b3','lab-coat','','scrubs','stethoscope'],
    ['nurse','Nurse','#339e9c','#339e9c','#5e979b','scrubs','','scrubs','shears'],
    ['security','Security guard','#719abb','#20272d','#262b31','police','earpiece','utility','duty-belt'],
  ]],
  ['Trades and outdoor', [
    ['construction','Construction worker','#b24a3a','#4b6784','#a47741','construction','hard-hat','denim','tool-belt'],
    ['mechanic','Mechanic','#334457','#334457','#423d35','coverall','','utility','rag'],
    ['chef','Chef','#f1eee5','#575757','#28262a','chef','toque','houndstooth'],
    ['farmer','Farmer or rancher','#a64436','#4b7095','#775137','overalls','straw-hat','denim'],
  ]],
  ['Academic, legal and creative', [
    ['teacher','Teacher or professor','#80634b','#474748','#68472e','blazer','teacher-glasses','chinos','books'],
    ['judge','Judge','#292a30','#25272b','#27292c','robe','','chinos','gavel'],
    ['scientist','Scientist','#eeeee8','#494c53','#292e34','lab-coat','goggles','chinos','clipboard'],
    ['artist','Artist or designer','#467093','#303f56','#775536','denim-jacket','beret','denim','paint-palette'],
  ]],
];
export const castWardrobe = groups.flatMap(([category,items]) => items.map(
  ([key,label,top,pants,shoe,cut,headwear,bottom,accessory]) => Object.freeze({
    id:'look-'+key, label, category, top, pants, shoe, cut, headwear, bottom, accessory,
  }),
));
export const castLook = id => castWardrobe.find(look => look.id === id);
