export type NpcLook = {
  name: string;
  rig: 'men' | 'women';
  outfit: string;
  top: 'tee' | 'overshirt' | 'hoodie' | 'polo' | 'cardigan' | 'denim-jacket';
  hair: 'crew' | 'curls' | 'cap' | 'sweep' | 'bun' | 'bob';
  skinColor: string;
  hairColor: string;
  topColor: string;
  layerColor: string;
  pantsColor: string;
  shoeColor: string;
  expression: 'smile' | 'neutral' | 'smirk';
};

export const roster = [
  {name:'Noah',rig:'men',outfit:'Navy tee · blue jeans · white sneakers',top:'tee',hair:'crew',
    skinColor:'#dfae86',hairColor:'#483124',topColor:'#263e61',layerColor:'#394f70',pantsColor:'#425e79',shoeColor:'#ebe9de',expression:'smile'},
  {name:'Mateo',rig:'men',outfit:'Rust overshirt · white tee · black jeans',top:'overshirt',hair:'curls',
    skinColor:'#ab6d48',hairColor:'#251a17',topColor:'#99503a',layerColor:'#ede6d7',pantsColor:'#272934',shoeColor:'#675043',expression:'smirk'},
  {name:'Kai',rig:'men',outfit:'Green hoodie · gray joggers · sneakers',top:'hoodie',hair:'cap',
    skinColor:'#ba825d',hairColor:'#242329',topColor:'#4b6750',layerColor:'#394a57',pantsColor:'#5c5b62',shoeColor:'#d3d8d9',expression:'neutral'},
  {name:'Owen',rig:'men',outfit:'Cream polo · olive chinos · brown shoes',top:'polo',hair:'sweep',
    skinColor:'#e3b98f',hairColor:'#a56f39',topColor:'#e1d7c0',layerColor:'#bcb19a',pantsColor:'#6a7050',shoeColor:'#7d4c36',expression:'smile'},
  {name:'Maya',rig:'women',outfit:'Purple cardigan · cream tee · tan trousers',top:'cardigan',hair:'bun',
    skinColor:'#875637',hairColor:'#251b20',topColor:'#8d708f',layerColor:'#eee5d7',pantsColor:'#ae8964',shoeColor:'#e2d9c8',expression:'smile'},
  {name:'Avery',rig:'women',outfit:'Denim jacket · striped tee · black jeans',top:'denim-jacket',hair:'bob',
    skinColor:'#ebba97',hairColor:'#6f3930',topColor:'#567291',layerColor:'#e5e0d6',pantsColor:'#2e2d35',shoeColor:'#47505b',expression:'smirk'},
  {name:'Brock',rig:'men',outfit:"Rex's big brother · red wrestling singlet · black shorts · wrestling shoes",top:'tee',hair:'crew',
    skinColor:'#e4b28c',hairColor:'#1d1a1c',topColor:'#b3262c',layerColor:'#8e1e24',pantsColor:'#1f1f25',shoeColor:'#b3262c',expression:'smirk'},
] as const satisfies readonly NpcLook[];
